export function formatStars(n: number): string {
  if (n < 1000) return String(n);
  if (n < 1_000_000) return `${Math.floor(n / 1000)}k`;
  const m = Math.floor(n / 100_000) / 10;
  return `${Number.isInteger(m) ? m.toFixed(0) : m.toFixed(1)}M`;
}

export function levelRangeText(level: number, thresholds: readonly number[]): string {
  const f = (n: number) => n.toLocaleString('en-US');
  const idx = level - 1;
  if (idx === 0) return `Fewer than ${f(thresholds[0]!)} stars.`;
  if (idx >= thresholds.length) return `${f(thresholds[thresholds.length - 1]!)} stars or more.`;
  return `${f(thresholds[idx - 1]!)} to ${f(thresholds[idx]! - 1)} stars.`;
}

export function truncateWords(text: string, max: number): string {
  const words = text.trim().split(/\s+/);
  return words.length <= max ? words.join(' ') : `${words.slice(0, max).join(' ')}…`;
}
