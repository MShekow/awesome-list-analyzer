export type RepoRef = { owner: string; name: string };

export type HealthSignals = {
  resolved: string;
  archived: boolean;
  lastCommit: string | null;
  stars: number;
  openIssues: number;
  openPRs: number;
  latestRelease: { tag: string; publishedAt: string } | null;
  contributors?: number;
};

export type RepoResult = { key: string } & (
  | { status: 'ok'; signals: HealthSignals }
  | { status: 'unknown'; reason: 'not-found' | 'network' | 'rate-limit' }
);

export type Verdict = {
  health: 'healthy' | 'aging' | 'dead' | 'unknown';
  popularity: 1 | 2 | 3 | 4 | 5 | null;
};

export type HideMode = 'show' | 'dim' | 'hide';

export type Hiding = {
  health: { mode: HideMode; from: 'aging' | 'dead' };
  popularity: { mode: HideMode; upTo: 1 | 2 | 3 | 4 };
  notAnalyzed: { mode: HideMode };
};

export type Settings = {
  version: 1;
  pat: string | null;
  health: { healthyMaxDays: number; agingMaxDays: number };
  popularity: { thresholds: [number, number, number, number] };
  showStarCounts: boolean;
  hiding: Hiding;
  hidingAppliesToToplist: boolean;
  cacheHours: number;
};

export const SETTINGS_KEY = 'ala:settings';
export const PORT_NAME = 'ala-run';

export const DEFAULT_SETTINGS: Settings = {
  version: 1,
  pat: null,
  health: { healthyMaxDays: 89, agingMaxDays: 270 },
  popularity: { thresholds: [100, 1000, 10000, 50000] },
  showStarCounts: false,
  hidingAppliesToToplist: false,
  hiding: {
    health: { mode: 'show', from: 'aging' },
    popularity: { mode: 'show', upTo: 1 },
    notAnalyzed: { mode: 'show' },
  },
  cacheHours: 24,
};

export type ClientMessage = { type: 'start'; repos: string[] };

export type ServerMessage =
  | { type: 'settings'; settings: Omit<Settings, 'pat'> }
  | { type: 'progress'; done: number; total: number }
  | { type: 'results'; items: RepoResult[] }
  | { type: 'end'; durationMs: number; rateLimited: boolean }
  | { type: 'error'; kind: 'no-token' | 'bad-token' };

export type RuntimeMessage =
  | { type: 'open-settings' }
  | { type: 'run' }
  | { type: 'contributors'; key: string };

export type ContributorsResponse = { count: number | null };
