import { describe, expect, it, vi } from 'vitest';
import { buildQuery, fetchBatch, fetchContributors, runAnalysis } from './github';

const repo = (name: string) => ({
  nameWithOwner: name, isArchived: false, stargazerCount: 5, issues: { totalCount: 1 },
  pullRequests: { totalCount: 2 }, latestRelease: null,
  defaultBranchRef: { target: { committedDate: '2026-12-01T00:00:00Z' } },
});
const json = (body: unknown, init: ResponseInit = {}) =>
  new Response(JSON.stringify(body), { status: 200, ...init });
const sleep = async () => {};

describe('github client', () => {
  it('query has no mutation and uses committedDate', () => {
    const q = buildQuery(3);
    expect(q).not.toMatch(/mutation/i);
    expect(q).toContain('committedDate');
    expect(q).not.toContain('pushedAt');
  });

  it('maps ok, NOT_FOUND and null default branch', async () => {
    const f = vi.fn(async () =>
      json({
        data: { r0: repo('A/B'), r1: null, r2: { ...repo('c/d'), defaultBranchRef: null } },
        errors: [{ type: 'NOT_FOUND', path: ['r1'] }],
      }),
    );
    const out: any = await fetchBatch(['a/b', 'x/y', 'c/d'], 'tok', { fetchImpl: f as any, sleep });
    expect(out.items[0].signals.resolved).toBe('a/b');
    expect(out.items[1]).toEqual({ key: 'x/y', status: 'unknown', reason: 'not-found' });
    expect(out.items[2].signals.lastCommit).toBeNull();
  });

  it('REQ-23: a renamed repo resolves to its new location', async () => {
    const f = vi.fn(async () => json({ data: { r0: repo('NewOwner/New-Name') } }));
    const out: any = await fetchBatch(['oldowner/old-name'], 'tok', { fetchImpl: f as any, sleep });
    const [, init] = f.mock.calls[0] as any;
    expect(JSON.parse(init.body).variables).toMatchObject({ o0: 'oldowner', n0: 'old-name' });
    expect(out.items).toHaveLength(1);
    expect(out.items[0]).toMatchObject({ key: 'oldowner/old-name', status: 'ok' });
    expect(out.items[0].signals.resolved).toBe('newowner/new-name');
  });

  it('INV-1/INV-2: every request is POST /graphql to api.github.com with query only', async () => {
    const f = vi.fn(async () => json({ data: { r0: repo('a/b') } }));
    await fetchBatch(['a/b'], 'tok', { fetchImpl: f as any, sleep });
    const [url, init] = f.mock.calls[0] as any;
    expect(new URL(url).host).toBe('api.github.com');
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body).query).not.toMatch(/mutation/i);
  });

  it('401 stops the run', async () => {
    const f = vi.fn(async () => new Response('', { status: 401 }));
    const results = vi.fn();
    const r = await runAnalysis(['a/b'], 't', { onResults: results, onProgress: vi.fn() }, { fetchImpl: f as any, sleep });
    expect(r.outcome).toBe('bad-token');
    expect(results).not.toHaveBeenCalled();
  });

  it('rate limit after batch 1 keeps batch 1, rest unknown', async () => {
    const keys = Array.from({ length: 120 }, (_, i) => `o/r${i}`);
    let calls = 0;
    const f = vi.fn(async () => {
      calls++;
      if (calls === 1) return json({ data: Object.fromEntries(Array.from({ length: 50 }, (_, i) => [`r${i}`, repo(`o/r${i}`)])) });
      return new Response('', { status: 403, headers: { 'x-ratelimit-remaining': '0' } });
    });
    const seen: any[] = [];
    const r = await runAnalysis(keys, 't', { onResults: (i) => seen.push(...i), onProgress: vi.fn() }, { fetchImpl: f as any, sleep });
    expect(r.rateLimited).toBe(true);
    expect(seen.filter((s) => s.status === 'ok').length).toBe(50);
    expect(seen.filter((s) => s.reason === 'rate-limit').length).toBe(70);
  });

  it('retries once on 5xx then unknown(network)', async () => {
    const f = vi.fn(async () => new Response('', { status: 502 }));
    const out: any = await fetchBatch(['a/b'], 't', { fetchImpl: f as any, sleep });
    expect(f).toHaveBeenCalledTimes(2);
    expect(out.items[0].reason).toBe('network');
  });

  it('batches of 50 for 300 repos', async () => {
    const keys = Array.from({ length: 300 }, (_, i) => `o/r${i}`);
    const f = vi.fn(async (_u: any, init: any) => {
      const v = JSON.parse(init.body).variables;
      const n = Object.keys(v).length / 2;
      return json({ data: Object.fromEntries(Array.from({ length: n }, (_, i) => [`r${i}`, repo('o/x')])) });
    });
    await runAnalysis(keys, 't', { onResults: vi.fn(), onProgress: vi.fn() }, { fetchImpl: f as any, sleep });
    expect(f).toHaveBeenCalledTimes(6);
  });
});

describe('fetchContributors', () => {
  it('REQ-18/AD-6: GET to api.github.com, count from Link last page', async () => {
    const f = vi.fn(async () => new Response('[{}]', {
      headers: { link: '<https://api.github.com/repositories/1/contributors?per_page=1&anon=1&page=42>; rel="last"' },
    }));
    expect(await fetchContributors('a/b', 'tok', { fetchImpl: f as any })).toBe(42);
    const [url, init] = f.mock.calls[0] as any;
    expect(url).toBe('https://api.github.com/repos/a/b/contributors?per_page=1&anon=1');
    expect(init.method).toBe('GET');
  });
  it('falls back to body length, and null on failure', async () => {
    expect(await fetchContributors('a/b', 't', { fetchImpl: (async () => new Response('[{}]')) as any })).toBe(1);
    expect(await fetchContributors('a/b', 't', { fetchImpl: (async () => new Response('', { status: 500 })) as any })).toBeNull();
    expect(await fetchContributors('a/b', 't', { fetchImpl: (async () => { throw new Error('x'); }) as any })).toBeNull();
  });
});
