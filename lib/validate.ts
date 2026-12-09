export type TuningInput = {
  healthyMaxDays: unknown;
  agingMaxDays: unknown;
  starUppers: unknown[];
};

export type Tuning = {
  health: { healthyMaxDays: number; agingMaxDays: number };
  popularity: { thresholds: [number, number, number, number] };
};

export type TuningError = { field: string; message: string };

export const HEALTH_LABELS = ['Healthy upper limit', 'Aging upper limit'] as const;
export const STAR_LABELS = ['★ upper limit', '★★ upper limit', '★★★ upper limit', '★★★★ upper limit'] as const;

function toInt(v: unknown): number | null {
  if (typeof v === 'number') return Number.isInteger(v) && v >= 0 ? v : null;
  if (typeof v === 'string' && /^\s*\d+\s*$/.test(v)) return Number(v);
  return null;
}

function checkRow(values: unknown[], labels: readonly string[]): number[] | TuningError {
  const out: number[] = [];
  for (let i = 0; i < labels.length; i++) {
    const n = toInt(values[i]);
    const name = labels[i]!;
    if (n === null) return { field: name, message: `${name} must be a whole number.` };
    const lower = i === 0 ? 0 : out[i - 1]! + 1;
    if (n <= lower) {
      return { field: name, message: `${name} must be greater than its lower limit (${lower}).` };
    }
    out.push(n);
  }
  return out;
}

export function validateTuning(input: TuningInput): Tuning | TuningError {
  const h = checkRow([input.healthyMaxDays, input.agingMaxDays], HEALTH_LABELS);
  if ('field' in h) return h;
  const s = checkRow(input.starUppers, STAR_LABELS);
  if ('field' in s) return s;
  return {
    health: { healthyMaxDays: h[0]!, agingMaxDays: h[1]! },
    popularity: { thresholds: s.map((n) => n + 1) as [number, number, number, number] },
  };
}

export function validateCacheHours(v: unknown): { hours: number } | { message: string } {
  const n = toInt(v);
  if (n === null || n > 720) return { message: 'Cache hours must be a whole number from 0 to 720.' };
  return { hours: n };
}
