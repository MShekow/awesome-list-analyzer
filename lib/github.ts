import type { HealthSignals, RepoResult } from './messages';

export const API_ORIGIN = 'https://api.github.com';
export const GRAPHQL_URL = `${API_ORIGIN}/graphql`;
export const BATCH_SIZE = 50;
export const MAX_IN_FLIGHT = 3;

const FIELDS = `
  nameWithOwner
  isArchived
  stargazerCount
  issues(states: OPEN) { totalCount }
  pullRequests(states: OPEN) { totalCount }
  latestRelease { tagName publishedAt }
  defaultBranchRef { target { ... on Commit { committedDate } } }`;

export function buildQuery(count: number): string {
  const vars = Array.from({ length: count }, (_, i) => `$o${i}: String!, $n${i}: String!`).join(', ');
  const body = Array.from(
    { length: count },
    (_, i) => `r${i}: repository(owner: $o${i}, name: $n${i}) {${FIELDS}\n  }`,
  ).join('\n');
  return `query(${vars}) {\n${body}\n}`;
}

type Deps = {
  fetchImpl?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
  signal?: AbortSignal;
};

type BatchOutcome =
  | { kind: 'ok'; items: RepoResult[]; rateLimited: boolean }
  | { kind: 'bad-token' }
  | { kind: 'rate-limit' };

function toSignals(r: any): HealthSignals {
  return {
    resolved: String(r.nameWithOwner).toLowerCase(),
    archived: !!r.isArchived,
    lastCommit: r.defaultBranchRef?.target?.committedDate ?? null,
    stars: r.stargazerCount ?? 0,
    openIssues: r.issues?.totalCount ?? 0,
    openPRs: r.pullRequests?.totalCount ?? 0,
    latestRelease: r.latestRelease
      ? { tag: r.latestRelease.tagName, publishedAt: r.latestRelease.publishedAt }
      : null,
  };
}

const defaultSleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

async function attempt(keys: string[], token: string, d: Deps): Promise<BatchOutcome | 'retry'> {
  const f = d.fetchImpl ?? fetch;
  const variables: Record<string, string> = {};
  keys.forEach((k, i) => {
    const [o = '', n = ''] = k.split('/');
    variables[`o${i}`] = o;
    variables[`n${i}`] = n;
  });
  let res: Response;
  try {
    res = await f(GRAPHQL_URL, {
      method: 'POST',
      headers: { Authorization: `bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: buildQuery(keys.length), variables }),
      signal: d.signal,
    });
  } catch (e) {
    if (d.signal?.aborted) throw e;
    return 'retry';
  }
  if (res.status === 401) return { kind: 'bad-token' };
  if (
    (res.status === 403 || res.status === 429) &&
    res.headers.get('x-ratelimit-remaining') === '0'
  ) {
    return { kind: 'rate-limit' };
  }
  if (!res.ok) return 'retry';
  let json: any;
  try {
    json = await res.json();
  } catch {
    return 'retry';
  }
  const errors: any[] = json.errors ?? [];
  if (errors.some((e) => e.type === 'RATE_LIMITED')) return { kind: 'rate-limit' };
  const data = json.data ?? {};
  const items: RepoResult[] = keys.map((key, i) => {
    const r = data[`r${i}`];
    if (r) return { key, status: 'ok', signals: toSignals(r) };
    const notFound = errors.some((e) => e.path?.[0] === `r${i}` && e.type === 'NOT_FOUND');
    return { key, status: 'unknown', reason: notFound || !json.data ? 'not-found' : 'network' };
  });
  if (!json.data) return 'retry';
  return { kind: 'ok', items, rateLimited: false };
}

export async function fetchBatch(keys: string[], token: string, d: Deps = {}): Promise<BatchOutcome> {
  let out = await attempt(keys, token, d);
  if (out === 'retry') {
    await (d.sleep ?? defaultSleep)(2000);
    out = await attempt(keys, token, d);
  }
  if (out === 'retry') {
    return {
      kind: 'ok',
      rateLimited: false,
      items: keys.map((key) => ({ key, status: 'unknown', reason: 'network' as const })),
    };
  }
  return out;
}

export type RunHandlers = {
  onResults: (items: RepoResult[]) => void;
  onProgress: (done: number, total: number) => void;
};

export async function runAnalysis(
  keys: string[],
  token: string,
  h: RunHandlers,
  d: Deps = {},
): Promise<{ outcome: 'done' | 'bad-token'; rateLimited: boolean }> {
  const batches: string[][] = [];
  for (let i = 0; i < keys.length; i += BATCH_SIZE) batches.push(keys.slice(i, i + BATCH_SIZE));
  let next = 0;
  let done = 0;
  let rateLimited = false;
  let badToken = false;
  const handled = new Set<string>();

  const worker = async () => {
    while (!rateLimited && !badToken && !d.signal?.aborted && next < batches.length) {
      const batch = batches[next++]!;
      const out = await fetchBatch(batch, token, d);
      if (out.kind === 'bad-token') {
        badToken = true;
      } else if (out.kind === 'rate-limit') {
        rateLimited = true;
      } else {
        batch.forEach((k) => handled.add(k));
        done += batch.length;
        h.onResults(out.items);
        h.onProgress(done, keys.length);
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(MAX_IN_FLIGHT, batches.length) }, worker));

  if (badToken) return { outcome: 'bad-token', rateLimited };
  const rest = keys.filter((k) => !handled.has(k));
  if (rest.length && !d.signal?.aborted) {
    h.onResults(rest.map((key) => ({ key, status: 'unknown', reason: 'rate-limit' as const })));
    h.onProgress(keys.length, keys.length);
  }
  return { outcome: 'done', rateLimited };
}

export async function fetchContributors(key: string, token: string, d: Deps = {}): Promise<number | null> {
  const f = d.fetchImpl ?? fetch;
  try {
    const res = await f(`${API_ORIGIN}/repos/${key}/contributors?per_page=1&anon=1`, {
      method: 'GET',
      headers: { Authorization: `bearer ${token}`, Accept: 'application/vnd.github+json' },
      signal: d.signal,
    });
    if (!res.ok) return null;
    const link = res.headers.get('link') ?? '';
    const last = /<[^>]*[?&]page=(\d+)[^>]*>;\s*rel="last"/.exec(link);
    if (last) return Number(last[1]);
    const body = await res.json();
    return Array.isArray(body) ? body.length : null;
  } catch {
    return null;
  }
}
