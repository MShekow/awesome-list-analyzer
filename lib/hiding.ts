import { DEFAULT_SETTINGS, type HideMode, type Hiding, type Verdict } from './messages';

const MODES: HideMode[] = ['show', 'dim', 'hide'];
const RANK = { healthy: 0, aging: 1, dead: 2 } as const;

export const strongest = (a: HideMode, b: HideMode): HideMode =>
  MODES.indexOf(a) >= MODES.indexOf(b) ? a : b;

export function entryMode(entry: Verdict, hiding: Hiding): HideMode {
  let mode: HideMode = 'show';
  if (entry.health === 'unknown') return hiding.notAnalyzed.mode;
  if (RANK[entry.health] >= RANK[hiding.health.from]) mode = strongest(mode, hiding.health.mode);
  if (entry.popularity != null && entry.popularity <= hiding.popularity.upTo) {
    mode = strongest(mode, hiding.popularity.mode);
  }
  return mode;
}

export function normalizeHiding(v: unknown): Hiding {
  const d = DEFAULT_SETTINGS.hiding;
  const h = v as Partial<Record<keyof Hiding, any>> | null | undefined;
  const mode = (x: unknown): x is HideMode => MODES.includes(x as HideMode);
  if (!h || typeof h !== 'object') return d;
  const { health, popularity, notAnalyzed } = h;
  if (
    !mode(health?.mode) || (health.from !== 'aging' && health.from !== 'dead') ||
    !mode(popularity?.mode) || ![1, 2, 3, 4].includes(popularity.upTo) ||
    !mode(notAnalyzed?.mode)
  ) return d;
  return {
    health: { mode: health.mode, from: health.from },
    popularity: { mode: popularity.mode, upTo: popularity.upTo },
    notAnalyzed: { mode: notAnalyzed.mode },
  };
}
