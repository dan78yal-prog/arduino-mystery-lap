import type React from 'react';
import { COMPONENT_SPECS, getPinStrokeColor } from '../data/components';
import type { ComponentPin, WorkspaceComponent } from '../types';

interface CircuitComponentSvgProps {
  component: WorkspaceComponent;
  isSelected: boolean;
  isSimulating: boolean;
  isLedOn: boolean;
  isBuzzerOn: boolean;
  pendingPin: { instanceId: string; pinId: string } | null;
  highlightedPinIds?: Set<string>;
  challengePinIds?: Set<string>;
  connectedPinIds?: Set<string>;
  hoveredPinKey?: string | null;
  onPinHoverChange?: (pinKey: string | null) => void;
  onComponentPointerDown: (
    instanceId: string,
    e: React.PointerEvent<SVGGElement>
  ) => void;
  onPinPointerDown: (
    instanceId: string,
    pinId: string,
    e: React.PointerEvent<SVGGElement>
  ) => void;
  onPinPointerUp: (
    instanceId: string,
    pinId: string,
    e: React.PointerEvent<SVGGElement>
  ) => void;
}

export function CircuitComponentSvg({
  component,
  isSelected,
  isSimulating,
  isLedOn,
  isBuzzerOn,
  pendingPin,
  highlightedPinIds,
  challengePinIds,
  connectedPinIds,
  hoveredPinKey,
  onPinHoverChange,
  onComponentPointerDown,
  onPinPointerDown,
  onPinPointerUp,
}: CircuitComponentSvgProps) {
  const spec = COMPONENT_SPECS[component.kind];
  const cx = spec.width / 2;
  const cy = spec.height / 2;

  const transform =
    component.rotation === 90
      ? `translate(${component.x}, ${component.y}) rotate(90, ${cx}, ${cy})`
      : `translate(${component.x}, ${component.y})`;

  const renderPin = (pin: ComponentPin) => {
    const key = `${component.instanceId}:${pin.id}`;
    const isPending =
      pendingPin?.instanceId === component.instanceId &&
      pendingPin?.pinId === pin.id;
    const isHinted = highlightedPinIds?.has(key);
    const isChallengeTarget =
      component.kind === 'arduino_uno'
        ? challengePinIds?.has(pin.id) ?? false
        : true;
    const isConnected = connectedPinIds?.has(key) ?? false;
    const isHovered = hoveredPinKey === key;

    const roleStroke = getPinStrokeColor(pin.role);
    const dimUnusedUnoPin =
      component.kind === 'arduino_uno' && !isChallengeTarget && !isConnected;

    return (
      <g
        key={pin.id}
        transform={`translate(${pin.dx}, ${pin.dy})`}
        onPointerEnter={() => onPinHoverChange?.(key)}
        onPointerLeave={() => onPinHoverChange?.(null)}
        onPointerDown={(e) => {
          e.stopPropagation();
          onPinPointerDown(component.instanceId, pin.id, e);
        }}
        onPointerUp={(e) => {
          e.stopPropagation();
          onPinPointerUp(component.instanceId, pin.id, e);
        }}
        className="cursor-crosshair"
        opacity={dimUnusedUnoPin ? 0.55 : 1}
      >
        {/* Tablet hit target calibrated to avoid overlapping adjacent Uno pins */}
        <circle
          r={component.kind === 'arduino_uno' ? 10.5 : 16}
          fill="transparent"
        />

        {/* Active challenge pin subtle guide halo */}
        {component.kind === 'arduino_uno' &&
          isChallengeTarget &&
          !isConnected &&
          !isPending &&
          !isHinted && (
            <circle
              r={8.5}
              fill="none"
              stroke={roleStroke}
              strokeWidth={1.3}
              strokeOpacity={0.55}
              strokeDasharray="3 2"
            />
          )}

        {/* Hint, hover, or pending ring */}
        {(isPending || isHinted || isHovered) && (
          <circle
            r={10.5}
            fill={isPending ? 'rgba(56,189,248,0.18)' : 'rgba(251,191,36,0.14)'}
            stroke={isPending ? '#38bdf8' : isHinted ? '#fbbf24' : '#e0f2fe'}
            strokeWidth={2.2}
            opacity={0.98}
          />
        )}

        {/* Metallic solder socket */}
        <circle
          r={5.8}
          fill={
            isPending
              ? '#38bdf8'
              : isConnected
              ? '#022c22'
              : '#0f172a'
          }
          stroke={
            isPending
              ? '#e0f2fe'
              : isConnected
              ? '#34d399'
              : roleStroke
          }
          strokeWidth={2}
        />
        <circle
          r={2.2}
          fill={
            isPending ? '#ffffff' : isConnected ? '#34d399' : '#e2e8f0'
          }
        />
      </g>
    );
  };

  return (
    <g
      transform={transform}
      onPointerDown={(e) => onComponentPointerDown(component.instanceId, e)}
      className="cursor-grab active:cursor-grabbing select-none"
    >
      {/* Selection outline */}
      {isSelected && (
        <rect
          x={-6}
          y={-6}
          width={spec.width + 12}
          height={spec.height + 12}
          rx={12}
          fill="none"
          stroke="#38bdf8"
          strokeWidth={1.5}
          strokeDasharray="5 4"
        />
      )}

      {/* Arduino Uno Board */}
      {component.kind === 'arduino_uno' && (
        <g>
          {/* Main PCB */}
          <rect
            x={16}
            y={4}
            width={318}
            height={208}
            rx={11}
            fill="#0b6b76"
            stroke="#14b8a6"
            strokeOpacity={0.5}
            strokeWidth={1.6}
          />
          {/* USB Type-B Port */}
          <rect
            x={0}
            y={32}
            width={46}
            height={44}
            rx={4}
            fill="#cbd5e1"
            stroke="#64748b"
            strokeWidth={1.5}
          />
          <rect x={4} y={39} width={22} height={30} rx={2} fill="#94a3b8" />
          {/* DC Barrel Jack */}
          <rect
            x={2}
            y={146}
            width={44}
            height={38}
            rx={4}
            fill="#1e293b"
            stroke="#475569"
            strokeWidth={1.2}
          />
          {/* Reset button */}
          <rect x={28} y={14} width={20} height={12} rx={2} fill="#e2e8f0" />
          <circle cx={38} cy={20} r={3.5} fill="#ef4444" />

          {/* Top Digital Header Strip */}
          <rect x={64} y={6} width={254} height={17} rx={4} fill="#0f172a" />
          {/* Bottom Power & Analog Header Strip */}
          <rect x={95} y={193} width={221} height={17} rx={4} fill="#0f172a" />

          {/* Silkscreen pin labels (top) */}
          {spec.pins
            .filter((p) => p.dy < 50)
            .map((p) => {
              const isTarget = challengePinIds?.has(p.id);
              return (
                <g key={p.id}>
                  {isTarget && (
                    <rect
                      x={p.dx - 9.5}
                      y={24.5}
                      width={19}
                      height={13}
                      rx={3}
                      fill="rgba(56, 189, 248, 0.2)"
                      stroke="rgba(56, 189, 248, 0.45)"
                      strokeWidth={0.8}
                    />
                  )}
                  <text
                    x={p.dx}
                    y={34}
                    textAnchor="middle"
                    fill={isTarget ? '#7dd3fc' : '#cbd5e1'}
                    fontSize={isTarget ? 8.5 : 7.5}
                    fontFamily="IBM Plex Mono, monospace"
                    fontWeight={isTarget ? 700 : 600}
                  >
                    {p.id === 'GND_TOP' ? 'GND' : p.label.replace('D', '')}
                  </text>
                </g>
              );
            })}

          {/* Clear "DIGITAL (D)" subtitle right under top numbers */}
          <text
            x={200}
            y={47}
            textAnchor="middle"
            fill="#99f6e4"
            fontSize={7.5}
            fontWeight={700}
            fontFamily="IBM Plex Mono, monospace"
          >
            DIGITAL PINS (D2 – D13)
          </text>

          {/* Silkscreen pin labels (bottom) */}
          {spec.pins
            .filter((p) => p.dy > 150)
            .map((p) => {
              const isTarget = challengePinIds?.has(p.id);
              const is5v = p.id === '5V';
              return (
                <g key={p.id}>
                  {isTarget && (
                    <rect
                      x={p.dx - 10}
                      y={174}
                      width={20}
                      height={13}
                      rx={3}
                      fill={
                        is5v
                          ? 'rgba(239, 68, 68, 0.26)'
                          : 'rgba(226, 232, 240, 0.16)'
                      }
                      stroke={
                        is5v
                          ? 'rgba(248, 113, 113, 0.6)'
                          : 'rgba(203, 213, 225, 0.45)'
                      }
                      strokeWidth={0.8}
                    />
                  )}
                  <text
                    x={p.dx}
                    y={184}
                    textAnchor="middle"
                    fill={
                      is5v ? '#fca5a5' : isTarget ? '#ffffff' : '#cbd5e1'
                    }
                    fontSize={isTarget ? 8.5 : 8}
                    fontFamily="IBM Plex Mono, monospace"
                    fontWeight={isTarget ? 700 : 600}
                  >
                    {p.label}
                  </text>
                </g>
              );
            })}

          {/* Microcontroller IC ATmega328P */}
          <rect
            x={124}
            y={108}
            width={142}
            height={34}
            rx={3}
            fill="#111827"
            stroke="#334155"
            strokeWidth={1.2}
          />
          <text
            x={195}
            y={128}
            textAnchor="middle"
            fill="#94a3b8"
            fontSize={9.5}
            fontFamily="IBM Plex Mono, monospace"
          >
            ATMEGA328P
          </text>

          {/* Crystal Oscillator */}
          <rect
            x={68}
            y={76}
            width={24}
            height={11}
            rx={5}
            fill="#cbd5e1"
            stroke="#64748b"
          />

          {/* Board Branding */}
          <text
            x={194}
            y={74}
            textAnchor="middle"
            fill="#ffffff"
            fontSize={15}
            fontWeight={700}
            fontFamily="IBM Plex Mono, monospace"
            letterSpacing={1}
          >
            ARDUINO UNO
          </text>
          <text
            x={194}
            y={89}
            textAnchor="middle"
            fill="#99f6e4"
            fontSize={8}
            fontFamily="IBM Plex Mono, monospace"
          >
            POWER (5V / GND) · ANALOG IN
          </text>

          {/* Onboard ON Power LED */}
          <circle
            cx={296}
            cy={70}
            r={5}
            fill={isSimulating ? '#22c55e' : '#14532d'}
          />
          {isSimulating && (
            <circle
              cx={296}
              cy={70}
              r={10}
              fill="#22c55e"
              opacity={0.35}
            />
          )}
          <text
            x={296}
            y={84}
            textAnchor="middle"
            fill="#cbd5e1"
            fontSize={8}
            fontFamily="IBM Plex Mono, monospace"
          >
            ON
          </text>
        </g>
      )}

      {/* LED (Red, Green, Yellow) */}
      {(component.kind === 'led_red' ||
        component.kind === 'led_green' ||
        component.kind === 'led_yellow') &&
        (() => {
          const palette =
            component.kind === 'led_red'
              ? { base: '#991b1b', bright: '#ef4444', glow: '#f87171' }
              : component.kind === 'led_green'
              ? { base: '#166534', bright: '#22c55e', glow: '#4ade80' }
              : { base: '#a16207', bright: '#eab308', glow: '#fde047' };

          return (
            <g>
              {/* Glowing halo when active */}
              {isLedOn && (
                <g>
                  <circle
                    cx={38}
                    cy={34}
                    r={38}
                    fill={palette.glow}
                    opacity={0.3}
                  />
                  <circle
                    cx={38}
                    cy={34}
                    r={25}
                    fill={palette.bright}
                    opacity={0.5}
                  />
                </g>
              )}

              {/* Legs */}
              <path
                d="M 24 62 L 24 92"
                stroke="#cbd5e1"
                strokeWidth={3.2}
                strokeLinecap="round"
              />
              <path
                d="M 52 62 L 52 92"
                stroke="#cbd5e1"
                strokeWidth={3.2}
                strokeLinecap="round"
              />

              {/* LED dome */}
              <path
                d="M 20 56 L 20 34 A 18 18 0 0 1 56 34 L 56 56 Z"
                fill={isLedOn ? palette.bright : palette.base}
                stroke={isLedOn ? '#ffffff' : palette.glow}
                strokeOpacity={isLedOn ? 0.85 : 0.5}
                strokeWidth={1.6}
              />
              {/* Base rim */}
              <rect
                x={16}
                y={54}
                width={44}
                height={9}
                rx={2}
                fill={isLedOn ? palette.bright : palette.base}
                stroke="#0f172a"
                strokeWidth={1}
              />
              {/* Specular reflection */}
              <path
                d="M 27 26 A 10 10 0 0 1 36 20"
                fill="none"
                stroke="#ffffff"
                strokeOpacity={0.55}
                strokeWidth={2}
                strokeLinecap="round"
              />
              {/* Clear polarity pills */}
              <rect x={4} y={71} width={14} height={15} rx={4} fill="#1e293b" />
              <text
                x={11}
                y={82}
                textAnchor="middle"
                fill="#cbd5e1"
                fontSize={12}
                fontWeight={700}
                fontFamily="IBM Plex Mono, monospace"
              >
                -
              </text>
              <rect x={58} y={71} width={14} height={15} rx={4} fill="#450a0a" />
              <text
                x={65}
                y={82}
                textAnchor="middle"
                fill="#fca5a5"
                fontSize={12}
                fontWeight={700}
                fontFamily="IBM Plex Mono, monospace"
              >
                +
              </text>
            </g>
          );
        })()}

      {/* 220 Ohm Resistor */}
      {component.kind === 'resistor_220' && (
        <g>
          {/* Leads */}
          <line
            x1={12}
            y1={26}
            x2={104}
            y2={26}
            stroke="#cbd5e1"
            strokeWidth={3.2}
            strokeLinecap="round"
          />
          {/* Ceramic Body */}
          <rect
            x={28}
            y={14}
            width={60}
            height={24}
            rx={8}
            fill="#e6ccb2"
            stroke="#b08968"
            strokeWidth={1.5}
          />
          {/* 220Ω Color Bands: Red, Red, Brown, Gold */}
          <rect x={37} y={14.5} width={6} height={23} fill="#dc2626" />
          <rect x={48} y={14.5} width={6} height={23} fill="#dc2626" />
          <rect x={59} y={14.5} width={6} height={23} fill="#78350f" />
          <rect x={74} y={14.5} width={5} height={23} fill="#eab308" />

          <text
            x={58}
            y={9}
            textAnchor="middle"
            fill="#fcd34d"
            fontSize={9.5}
            fontWeight={700}
            fontFamily="IBM Plex Mono, monospace"
          >
            220Ω
          </text>
          <text
            x={12}
            y={46}
            textAnchor="middle"
            fill="#94a3b8"
            fontSize={7.5}
            fontWeight={600}
          >
            ط1
          </text>
          <text
            x={104}
            y={46}
            textAnchor="middle"
            fill="#94a3b8"
            fontSize={7.5}
            fontWeight={600}
          >
            ط2
          </text>
        </g>
      )}

      {/* HC-SR04 Ultrasonic Sensor */}
      {component.kind === 'ultrasonic_hcsr04' && (
        <g>
          {/* Blue PCB */}
          <rect
            x={6}
            y={10}
            width={172}
            height={80}
            rx={8}
            fill="#1d4ed8"
            stroke="#60a5fa"
            strokeOpacity={0.55}
            strokeWidth={1.5}
          />
          {/* Left Transducer (T) */}
          <circle
            cx={48}
            cy={46}
            r={27}
            fill="#cbd5e1"
            stroke="#475569"
            strokeWidth={2}
          />
          <circle
            cx={48}
            cy={46}
            r={20}
            fill="#1e293b"
            stroke="#94a3b8"
            strokeWidth={1}
          />
          <circle cx={48} cy={46} r={9} fill="#334155" />

          {/* Right Transducer (R) */}
          <circle
            cx={136}
            cy={46}
            r={27}
            fill="#cbd5e1"
            stroke="#475569"
            strokeWidth={2}
          />
          <circle
            cx={136}
            cy={46}
            r={20}
            fill="#1e293b"
            stroke="#94a3b8"
            strokeWidth={1}
          />
          <circle cx={136} cy={46} r={9} fill="#334155" />

          {/* Center Crystal */}
          <rect
            x={83}
            y={18}
            width={18}
            height={10}
            rx={4}
            fill="#e2e8f0"
            stroke="#64748b"
          />
          <text
            x={92}
            y={50}
            textAnchor="middle"
            fill="#ffffff"
            fontSize={8.5}
            fontWeight={700}
            fontFamily="IBM Plex Mono, monospace"
          >
            HC-SR04
          </text>

          {/* Pin Legs + High-Contrast Labels */}
          {spec.pins.map((p) => (
            <g key={p.id}>
              <line
                x1={p.dx}
                y1={90}
                x2={p.dx}
                y2={106}
                stroke="#eab308"
                strokeWidth={2.8}
              />
              <text
                x={p.dx}
                y={84}
                textAnchor="middle"
                fill={p.id === 'VCC' ? '#fecaca' : '#ffffff'}
                fontSize={7.8}
                fontWeight={700}
                fontFamily="IBM Plex Mono, monospace"
              >
                {p.id}
              </text>
            </g>
          ))}

          {/* Ultrasonic Waves when simulating */}
          {isSimulating && (
            <g opacity={0.75}>
              <path
                d="M 70 4 A 24 12 0 0 1 114 4"
                fill="none"
                stroke="#38bdf8"
                strokeWidth={2}
                strokeLinecap="round"
              />
              <path
                d="M 58 -6 A 38 18 0 0 1 126 -6"
                fill="none"
                stroke="#38bdf8"
                strokeWidth={1.5}
                strokeDasharray="4 3"
                strokeLinecap="round"
              />
            </g>
          )}
        </g>
      )}

      {/* Piezo Buzzer */}
      {component.kind === 'buzzer' && (
        <g>
          {/* Sound rings when active */}
          {isBuzzerOn && (
            <g>
              <circle
                cx={46}
                cy={40}
                r={37}
                fill="none"
                stroke="#f59e0b"
                strokeWidth={2}
                opacity={0.75}
              />
              <circle
                cx={46}
                cy={40}
                r={45}
                fill="none"
                stroke="#fbbf24"
                strokeWidth={1.5}
                strokeDasharray="5 4"
                opacity={0.6}
              />
            </g>
          )}

          {/* Leads */}
          <line
            x1={30}
            y1={66}
            x2={30}
            y2={86}
            stroke="#cbd5e1"
            strokeWidth={3.2}
          />
          <line
            x1={62}
            y1={66}
            x2={62}
            y2={86}
            stroke="#cbd5e1"
            strokeWidth={3.2}
          />

          {/* Cylindrical Body */}
          <circle
            cx={46}
            cy={40}
            r={30}
            fill="#1e293b"
            stroke={isBuzzerOn ? '#f59e0b' : '#475569'}
            strokeWidth={2}
          />
          <circle
            cx={46}
            cy={40}
            r={22}
            fill="#0f172a"
            stroke="#334155"
            strokeWidth={1}
          />
          {/* Sound Hole */}
          <circle cx={46} cy={40} r={7} fill="#020617" />
          <text
            x={21}
            y={44}
            textAnchor="middle"
            fill="#fca5a5"
            fontSize={12}
            fontWeight={700}
            fontFamily="IBM Plex Mono, monospace"
          >
            +
          </text>
          <text
            x={71}
            y={44}
            textAnchor="middle"
            fill="#cbd5e1"
            fontSize={12}
            fontWeight={700}
            fontFamily="IBM Plex Mono, monospace"
          >
            -
          </text>
          <text
            x={19}
            y={81}
            textAnchor="middle"
            fill="#fca5a5"
            fontSize={10}
            fontWeight={700}
            fontFamily="IBM Plex Mono, monospace"
          >
            +
          </text>
          <text
            x={73}
            y={81}
            textAnchor="middle"
            fill="#cbd5e1"
            fontSize={10}
            fontWeight={700}
            fontFamily="IBM Plex Mono, monospace"
          >
            -
          </text>
        </g>
      )}

      {/* Interactive Pin Terminals */}
      {spec.pins.map(renderPin)}
    </g>
  );
}
