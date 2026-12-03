import "dotenv/config";
import crypto from "crypto";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, Modality } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === "production";

const app = express();
app.use(express.json({ limit: "1mb" }));

// Persistent disk + memory cache so Saudi TTS clips never repeat API calls
const TTS_CACHE_DIR = path.resolve(__dirname, ".tts-cache");
try {
  fs.mkdirSync(TTS_CACHE_DIR, { recursive: true });
} catch {
  // Ignore if read-only filesystem
}

const ttsCache = new Map<string, string>();
const inFlightTts = new Map<string, Promise<string>>();
let ttsCooldownUntil = 0;
let lastApiKeyUsed = "";

// Persistent Hall of Heroes leaderboard storage
const HEROES_DATA_DIR = path.resolve(__dirname, ".data");
const HEROES_FILE_PATH = path.resolve(HEROES_DATA_DIR, "heroes.json");

interface ServerHeroRecord {
  studentId: string;
  name: string;
  totalScore: number;
  completedCount: number;
  totalChallenges: number;
  totalTimeSeconds: number;
  latestBadge: string;
  updatedAt: number;
}

try {
  fs.mkdirSync(HEROES_DATA_DIR, { recursive: true });
} catch {
  // Ignore if read-only filesystem
}

function loadHeroesFromDisk(): ServerHeroRecord[] {
  try {
    if (!HEROES_FILE_PATH.startsWith(HEROES_DATA_DIR + path.sep)) {
      return [];
    }
    if (!fs.existsSync(HEROES_FILE_PATH)) {
      return [];
    }
    const raw = fs.readFileSync(HEROES_FILE_PATH, "utf8");
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is ServerHeroRecord =>
        item &&
        typeof item === "object" &&
        typeof item.studentId === "string" &&
        typeof item.name === "string" &&
        typeof item.totalScore === "number"
    );
  } catch {
    return [];
  }
}

let heroesStore: ServerHeroRecord[] = loadHeroesFromDisk();

function saveHeroesToDisk(records: ServerHeroRecord[]): void {
  try {
    if (!HEROES_FILE_PATH.startsWith(HEROES_DATA_DIR + path.sep)) return;
    fs.mkdirSync(HEROES_DATA_DIR, { recursive: true });
    fs.writeFileSync(HEROES_FILE_PATH, JSON.stringify(records, null, 2), "utf8");
  } catch {
    // Ignore disk write error
  }
}

function getSortedHeroes(records: ServerHeroRecord[]): ServerHeroRecord[] {
  return [...records].sort((a, b) => {
    if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
    if (b.completedCount !== a.completedCount) {
      return b.completedCount - a.completedCount;
    }
    return a.updatedAt - b.updatedAt;
  });
}

function sanitizePlainText(input: unknown, maxLen: number): string {
  if (typeof input !== "string") return "";
  return input
    .replace(/[\u0000-\u001F\u007F<>]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
}

function getTtsDiskPath(text: string): string {
  const hash = crypto.createHash("sha256").update(`sa-v3:${text}`).digest("hex");
  return path.join(TTS_CACHE_DIR, `${hash}.b64`);
}

function readCachedTts(text: string): string | null {
  const mem = ttsCache.get(text);
  if (mem) return mem;
  try {
    const file = getTtsDiskPath(text);
    if (fs.existsSync(file)) {
      const data = fs.readFileSync(file, "utf8");
      if (data) {
        ttsCache.set(text, data);
        return data;
      }
    }
  } catch {
    // Ignore disk read error
  }
  return null;
}

function writeCachedTts(text: string, base64Audio: string): void {
  if (ttsCache.size > 120) {
    const oldestKey = ttsCache.keys().next().value;
    if (oldestKey) ttsCache.delete(oldestKey);
  }
  ttsCache.set(text, base64Audio);
  try {
    fs.writeFileSync(getTtsDiskPath(text), base64Audio, "utf8");
  } catch {
    // Ignore disk write error
  }
}

function pcmToWavBuffer(
  pcm: Buffer,
  sampleRate = 24000,
  channels = 1,
  bitsPerSample = 16
): Buffer {
  const header = Buffer.alloc(44);
  const byteRate = (sampleRate * channels * bitsPerSample) / 8;
  const blockAlign = (channels * bitsPerSample) / 8;
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  if (apiKey !== lastApiKeyUsed) {
    lastApiKeyUsed = apiKey;
    ttsCooldownUntil = 0;
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion: "v1beta",
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

async function synthesizeWithTtsModel(
  ai: GoogleGenAI,
  modelName: string,
  rawText: string
): Promise<string> {
  const response = await ai.models.generateContent({
    model: modelName,
    contents: [
      {
        role: "user",
        parts: [
          {
            text: rawText,
            speechMetadata: {
              speaker: "المهندس الذكي",
              style:
                "Warm, friendly Saudi male STEM teacher speaking in a natural, relaxed conversational Saudi Arabic accent (White Saudi / Najdi dialect), clear and encouraging, human cadence and intonation, never robotic or stiff.",
            },
          },
        ],
      },
    ],
    config: {
      responseModalities: ["AUDIO"],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: "Charon" },
        },
      },
    },
  });

  const base64Audio =
    response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!base64Audio) {
    throw new Error("Empty audio payload from TTS model");
  }
  return base64Audio;
}

async function synthesizeWithLiveAudio(
  ai: GoogleGenAI,
  rawText: string
): Promise<string> {
  const pcmChunks: Buffer[] = [];
  let sessionRef: { close: () => void } | null = null;

  await new Promise<void>((resolve, reject) => {
    let settled = false;
    const finish = (err?: Error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      try {
        sessionRef?.close();
      } catch {
        // ignore close errors
      }
      if (err) reject(err);
      else resolve();
    };

    const timeout = setTimeout(() => {
      if (pcmChunks.length > 0) {
        finish();
      } else {
        finish(new Error("Live audio synthesis timeout"));
      }
    }, 15000);

    ai.live
      .connect({
        model: "gemini-3.8-live",
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: "Charon" },
            },
          },
          systemInstruction:
            "You are a Saudi Arabic text-to-speech voice actor named المهندس الذكي. Read ONLY the exact Arabic sentence inside the quotes aloud in a warm, natural, friendly Saudi Najdi male accent. Do NOT add greetings, answers, comments, or extra words. Speak ONLY the exact text provided.",
        },
        callbacks: {
          onmessage: (msg) => {
            const parts = msg.serverContent?.modelTurn?.parts ?? [];
            for (const part of parts) {
              if (part.inlineData?.data) {
                pcmChunks.push(Buffer.from(part.inlineData.data, "base64"));
              }
            }
            if (msg.serverContent?.turnComplete) {
              finish();
            }
          },
          onerror: (err) => {
            const message =
              err instanceof Error ? err.message : "Live audio error";
            finish(new Error(message));
          },
        },
      })
      .then((session) => {
        sessionRef = session;
        if (settled) {
          session.close();
          return;
        }
        session.sendClientContent({
          turns: [
            {
              role: "user",
              parts: [{ text: `"${rawText}"` }],
            },
          ],
          turnComplete: true,
        });
      })
      .catch((err) => {
        finish(err instanceof Error ? err : new Error(String(err)));
      });
  });

  if (pcmChunks.length === 0) {
    throw new Error("No audio chunks returned from gemini-3.8-live");
  }

  const wavBuffer = pcmToWavBuffer(Buffer.concat(pcmChunks), 24000, 1, 16);
  return wavBuffer.toString("base64");
}

function isQuotaError(err: unknown): boolean {
  const message = err instanceof Error ? err.message : String(err ?? "");
  return (
    message.includes("429") ||
    message.includes("RESOURCE_EXHAUSTED") ||
    message.toLowerCase().includes("quota")
  );
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.get("/api/heroes", (_req, res) => {
  const sorted = getSortedHeroes(heroesStore);
  res.json({
    totalStudents: sorted.length,
    completedAllCount: sorted.filter(
      (h) => h.completedCount >= h.totalChallenges
    ).length,
    heroes: sorted.slice(0, 100),
  });
});

app.post("/api/heroes", (req, res) => {
  const rawId = sanitizePlainText(req.body?.studentId, 64);
  const safeName = sanitizePlainText(req.body?.name, 40);

  if (!rawId || !/^[a-zA-Z0-9_-]{6,64}$/.test(rawId)) {
    res.status(400).json({ error: "Invalid studentId" });
    return;
  }
  if (!safeName || safeName.length < 2) {
    res.status(400).json({ error: "Student name must be at least 2 characters" });
    return;
  }

  const totalScoreRaw = Number(req.body?.totalScore);
  const completedCountRaw = Number(req.body?.completedCount);
  const totalChallengesRaw = Number(req.body?.totalChallenges);
  const totalTimeRaw = Number(req.body?.totalTimeSeconds);

  const totalScore = Number.isFinite(totalScoreRaw)
    ? Math.max(0, Math.min(1000, Math.round(totalScoreRaw)))
    : 0;
  const totalChallenges = Number.isFinite(totalChallengesRaw)
    ? Math.max(1, Math.min(10, Math.round(totalChallengesRaw)))
    : 5;
  const completedCount = Number.isFinite(completedCountRaw)
    ? Math.max(0, Math.min(totalChallenges, Math.round(completedCountRaw)))
    : 0;
  const totalTimeSeconds = Number.isFinite(totalTimeRaw)
    ? Math.max(0, Math.min(36000, Math.round(totalTimeRaw)))
    : 0;
  const latestBadge = sanitizePlainText(req.body?.latestBadge, 60) || "مشارك في المختبر";

  const idx = heroesStore.findIndex((h) => h.studentId === rawId);
  const nextRecord: ServerHeroRecord = {
    studentId: rawId,
    name: safeName,
    totalScore:
      idx >= 0 ? Math.max(heroesStore[idx].totalScore, totalScore) : totalScore,
    completedCount:
      idx >= 0
        ? Math.max(heroesStore[idx].completedCount, completedCount)
        : completedCount,
    totalChallenges,
    totalTimeSeconds:
      idx >= 0
        ? Math.max(heroesStore[idx].totalTimeSeconds, totalTimeSeconds)
        : totalTimeSeconds,
    latestBadge,
    updatedAt: Date.now(),
  };

  if (idx >= 0) {
    heroesStore[idx] = nextRecord;
  } else {
    heroesStore.push(nextRecord);
  }

  // Keep store bounded
  if (heroesStore.length > 500) {
    heroesStore = getSortedHeroes(heroesStore).slice(0, 500);
  }
  saveHeroesToDisk(heroesStore);

  const sorted = getSortedHeroes(heroesStore);
  res.json({
    totalStudents: sorted.length,
    completedAllCount: sorted.filter(
      (h) => h.completedCount >= h.totalChallenges
    ).length,
    heroes: sorted.slice(0, 100),
  });
});

app.post("/api/tts", async (req, res) => {
  try {
    const rawText =
      typeof req.body?.text === "string" ? req.body.text.trim() : "";
    if (!rawText) {
      res.status(400).json({ error: "Missing text for speech synthesis" });
      return;
    }

    if (rawText.length > 600) {
      res.status(400).json({ error: "Text too long for single speech clip" });
      return;
    }

    const cached = readCachedTts(rawText);
    if (cached) {
      res.json({ audioBase64: cached, mimeType: "audio/wav", cached: true });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res
        .status(503)
        .json({ error: "Gemini API key not configured", fallback: true });
      return;
    }

    let pending = inFlightTts.get(rawText);
    if (!pending) {
      pending = (async () => {
        // Try dedicated TTS models first when not cooling down from 429
        if (Date.now() >= ttsCooldownUntil) {
          try {
            const audio = await synthesizeWithTtsModel(
              ai,
              "gemini-3.8-flash-tts",
              rawText
            );
            writeCachedTts(rawText, audio);
            return audio;
          } catch (primaryErr) {
            if (isQuotaError(primaryErr)) {
              ttsCooldownUntil = Date.now() + 5 * 60 * 1000;
              try {
                const liteAudio = await synthesizeWithTtsModel(
                  ai,
                  "gemini-3.8-flash-lite-tts",
                  rawText
                );
                writeCachedTts(rawText, liteAudio);
                return liteAudio;
              } catch (liteErr) {
                if (!isQuotaError(liteErr)) {
                  console.warn(
                    "Lite TTS failed, switching to Gemini Live audio:",
                    liteErr instanceof Error ? liteErr.message : liteErr
                  );
                }
              }
            } else {
              console.warn(
                "Primary TTS failed, switching to Gemini Live audio:",
                primaryErr instanceof Error ? primaryErr.message : primaryErr
              );
            }
          }
        }

        // Seamless Saudi Live Audio fallback (always outputs 24kHz WAV)
        const liveAudio = await synthesizeWithLiveAudio(ai, rawText);
        writeCachedTts(rawText, liveAudio);
        return liveAudio;
      })().finally(() => {
        inFlightTts.delete(rawText);
      });

      inFlightTts.set(rawText, pending);
    }

    const base64Audio = await pending;
    res.json({ audioBase64: base64Audio, mimeType: "audio/wav", cached: false });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "TTS synthesis failed";
    if (isQuotaError(error)) {
      res.status(429).json({
        error:
          "تم استنفاد الحصة اليومية المجانية لخدمة Gemini الصوتية. يرجى الترقية إلى مفتاح مدفوع عبر Settings > Secrets.",
        quotaExceeded: true,
        fallback: true,
      });
      return;
    }

    console.warn("TTS synthesis unavailable, using client fallback:", message);
    res.status(500).json({ error: message, fallback: true });
  }
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get("*", (req, res) => {
        if (req.path.startsWith("/api/")) {
          res.status(404).json({ error: "Not found" });
          return;
        }
        res.sendFile(path.join(distDir, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
