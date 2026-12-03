import type { ComponentKind, ComponentSpec, PinRole, WireColor } from '../types';

export const COMPONENT_SPECS: Record<ComponentKind, ComponentSpec> = {
  arduino_uno: {
    kind: 'arduino_uno',
    nameAr: 'لوحة Arduino Uno',
    shortDescAr: 'المتحكم الدقيق الرئيسي لتشغيل الأوامر والمنافذ',
    width: 340,
    height: 216,
    pins: [
      { id: 'GND_TOP', label: 'GND', dx: 76, dy: 14, role: 'ground' },
      { id: 'D13', label: 'D13', dx: 96, dy: 14, role: 'digital' },
      { id: 'D12', label: 'D12', dx: 115, dy: 14, role: 'digital' },
      { id: 'D11', label: 'D11', dx: 134, dy: 14, role: 'digital' },
      { id: 'D10', label: 'D10', dx: 153, dy: 14, role: 'digital' },
      { id: 'D9', label: 'D9', dx: 172, dy: 14, role: 'digital' },
      { id: 'D8', label: 'D8', dx: 191, dy: 14, role: 'digital' },
      { id: 'D7', label: 'D7', dx: 210, dy: 14, role: 'digital' },
      { id: 'D6', label: 'D6', dx: 229, dy: 14, role: 'digital' },
      { id: 'D5', label: 'D5', dx: 248, dy: 14, role: 'digital' },
      { id: 'D4', label: 'D4', dx: 267, dy: 14, role: 'digital' },
      { id: 'D3', label: 'D3', dx: 286, dy: 14, role: 'digital' },
      { id: 'D2', label: 'D2', dx: 305, dy: 14, role: 'digital' },
      { id: '5V', label: '5V', dx: 108, dy: 202, role: 'power_5v' },
      { id: 'GND_1', label: 'GND', dx: 132, dy: 202, role: 'ground' },
      { id: 'GND_2', label: 'GND', dx: 156, dy: 202, role: 'ground' },
      { id: 'A0', label: 'A0', dx: 192, dy: 202, role: 'analog' },
      { id: 'A1', label: 'A1', dx: 214, dy: 202, role: 'analog' },
      { id: 'A2', label: 'A2', dx: 236, dy: 202, role: 'analog' },
      { id: 'A3', label: 'A3', dx: 258, dy: 202, role: 'analog' },
      { id: 'A4', label: 'A4', dx: 280, dy: 202, role: 'analog' },
      { id: 'A5', label: 'A5', dx: 302, dy: 202, role: 'analog' },
    ],
  },
  led_red: {
    kind: 'led_red',
    nameAr: 'مصباح LED أحمر',
    shortDescAr: 'مصدر ضوئي؛ الطرف الطويل (+) موجب والقصير (-) سالب',
    width: 76,
    height: 104,
    pins: [
      { id: 'cathode', label: 'السالب (-)', dx: 24, dy: 92, role: 'cathode' },
      { id: 'anode', label: 'الموجب (+)', dx: 52, dy: 92, role: 'anode' },
    ],
  },
  led_green: {
    kind: 'led_green',
    nameAr: 'مصباح LED أخضر',
    shortDescAr: 'مصدر ضوئي أخضر؛ الطرف (+) موجب والطرف (-) سالب',
    width: 76,
    height: 104,
    pins: [
      { id: 'cathode', label: 'السالب (-)', dx: 24, dy: 92, role: 'cathode' },
      { id: 'anode', label: 'الموجب (+)', dx: 52, dy: 92, role: 'anode' },
    ],
  },
  led_yellow: {
    kind: 'led_yellow',
    nameAr: 'مصباح LED أصفر',
    shortDescAr: 'مصدر ضوئي أصفر؛ الطرف (+) موجب والطرف (-) سالب',
    width: 76,
    height: 104,
    pins: [
      { id: 'cathode', label: 'السالب (-)', dx: 24, dy: 92, role: 'cathode' },
      { id: 'anode', label: 'الموجب (+)', dx: 52, dy: 92, role: 'anode' },
    ],
  },
  resistor_220: {
    kind: 'resistor_220',
    nameAr: 'مقاومة 220 أوم',
    shortDescAr: 'تحمي مصباح LED من التيار الكهربائي الزائد',
    width: 116,
    height: 52,
    pins: [
      { id: 'a', label: 'طرف 1', dx: 12, dy: 26, role: 'resistor_a' },
      { id: 'b', label: 'طرف 2', dx: 104, dy: 26, role: 'resistor_b' },
    ],
  },
  ultrasonic_hcsr04: {
    kind: 'ultrasonic_hcsr04',
    nameAr: 'حساس المسافة HC-SR04',
    shortDescAr: 'يقيس المسافة باستخدام الموجات فوق الصوتية',
    width: 184,
    height: 118,
    pins: [
      { id: 'VCC', label: 'VCC (5V)', dx: 48, dy: 106, role: 'vcc' },
      { id: 'TRIG', label: 'TRIG (D9)', dx: 76, dy: 106, role: 'trig' },
      { id: 'ECHO', label: 'ECHO (D10)', dx: 106, dy: 106, role: 'echo' },
      { id: 'GND', label: 'GND', dx: 136, dy: 106, role: 'ground' },
    ],
  },
  buzzer: {
    kind: 'buzzer',
    nameAr: 'جرس إنذار Buzzer',
    shortDescAr: 'يصدر صوت تنبيه عند تفعيل المنفذ المتصل به',
    width: 92,
    height: 98,
    pins: [
      { id: 'pos', label: 'الموجب (+)', dx: 30, dy: 86, role: 'buzzer_pos' },
      { id: 'neg', label: 'السالب (-)', dx: 62, dy: 86, role: 'buzzer_neg' },
    ],
  },
};

export const WIRE_COLORS: { color: WireColor; nameAr: string; roleHintAr: string }[] = [
  { color: '#ef4444', nameAr: 'أحمر', roleHintAr: '5V / موجب' },
  { color: '#0f172a', nameAr: 'أسود', roleHintAr: 'GND / سالب' },
  { color: '#0ea5e9', nameAr: 'سماوي', roleHintAr: 'إشارة D' },
  { color: '#f59e0b', nameAr: 'كهرماني', roleHintAr: 'تنبيه / Echo' },
  { color: '#10b981', nameAr: 'أخضر', roleHintAr: 'LED أخضر' },
  { color: '#a855f7', nameAr: 'بنفسجي', roleHintAr: 'Trig / إضافي' },
];

export function getPinStrokeColor(role: PinRole): string {
  switch (role) {
    case 'power_5v':
    case 'vcc':
      return '#f87171';
    case 'ground':
    case 'cathode':
    case 'buzzer_neg':
      return '#cbd5e1';
    case 'digital':
    case 'anode':
    case 'buzzer_pos':
    case 'trig':
    case 'echo':
      return '#38bdf8';
    case 'resistor_a':
    case 'resistor_b':
      return '#fbbf24';
    default:
      return '#64748b';
  }
}

export function getAbsolutePinPosition(
  comp: { kind: ComponentKind; x: number; y: number; rotation: 0 | 90 },
  pinId: string
): { x: number; y: number } | null {
  const spec = COMPONENT_SPECS[comp.kind];
  const pin = spec.pins.find((p) => p.id === pinId);
  if (!pin) return null;

  if (comp.rotation === 0) {
    return { x: comp.x + pin.dx, y: comp.y + pin.dy };
  }

  // Rotate 90deg clockwise around component center
  const cx = spec.width / 2;
  const cy = spec.height / 2;
  const rx = pin.dx - cx;
  const ry = pin.dy - cy;
  return {
    x: comp.x + cx - ry,
    y: comp.y + cy + rx,
  };
}
