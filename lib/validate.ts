export type TuningInput = {
  healthyMaxMonths: unknown;
  agingMaxMonths: unknown;
  knownMinStars: unknown;
  popularMinStars: unknown;
};

export type Tuning = {
  health: { healthyMaxMonths: number; agingMaxMonths: number };
  popularity: { knownMinStars: number; popularMinStars: number };
};

export type TuningError = { field: string; message: string };

const LABELS = {
  healthyMaxMonths: 'Healthy months',
  agingMaxMonths: 'Aging months',
  knownMinStars: 'Known from (stars)',
  popularMinStars: 'Popular stars',
} as const;

function toInt(v: unknown): number | null {
  if (typeof v === 'number') return Number.isInteger(v) && v > 0 ? v : null;
  if (typeof v === 'string' && /^\s*\d+\s*$/.test(v)) {
    const n = Number(v);
    return n > 0 ? n : null;
  }
  return null;
}

export function validateTuning(input: TuningInput): Tuning | TuningError {
  const out = {} as Record<keyof typeof LABELS, number>;
  for (const k of Object.keys(LABELS) as Array<keyof typeof LABELS>) {
    const n = toInt(input[k]);
    if (n === null) return { field: LABELS[k], message: `${LABELS[k]} must be a positive whole number.` };
    out[k] = n;
  }
  if (out.agingMaxMonths <= out.healthyMaxMonths) {
    return { field: LABELS.agingMaxMonths, message: `${LABELS.agingMaxMonths} must be greater than ${LABELS.healthyMaxMonths}.` };
  }
  if (out.popularMinStars <= out.knownMinStars) {
    return { field: LABELS.popularMinStars, message: `${LABELS.popularMinStars} must be greater than ${LABELS.knownMinStars}.` };
  }
  return {
    health: { healthyMaxMonths: out.healthyMaxMonths, agingMaxMonths: out.agingMaxMonths },
    popularity: { knownMinStars: out.knownMinStars, popularMinStars: out.popularMinStars },
  };
}
