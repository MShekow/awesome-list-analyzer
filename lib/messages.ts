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
  popularity: 'niche' | 'known' | 'popular' | null;
};

export type Settings = {
  version: 1;
  pat: string | null;
  health: { healthyMaxMonths: number; agingMaxMonths: number };
  popularity: { knownMinStars: number; popularMinStars: number };
  deadDisplay: 'normal' | 'dimmed' | 'hidden';
};

export const SETTINGS_KEY = 'ala:settings';
export const PORT_NAME = 'ala-run';

export const DEFAULT_SETTINGS: Settings = {
  version: 1,
  pat: null,
  health: { healthyMaxMonths: 3, agingMaxMonths: 9 },
  popularity: { knownMinStars: 100, popularMinStars: 1001 },
  deadDisplay: 'normal',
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
