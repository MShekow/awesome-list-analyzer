import { describe, expect, it, vi } from 'vitest';
import { createCache } from './cache';
import { createBackgroundHandlers, type BackgroundDeps, type PortLike } from './background';
import { DEFAULT_SETTINGS, PORT_NAME, type ClientMessage, type ServerMessage, type Settings } from './messages';

const EXT = 'ext-id';
const good = { id: EXT, tab: { id: 1 } };
const PAT = 'ghp_secret';
const withPat: Settings = { ...DEFAULT_SETTINGS, pat: PAT };

function memCache(fail = false) {
  const store: Record<string, unknown> = {};
  const storage = {
    get: async (keys: string[] | null) => {
      if (fail) throw new Error('x');
      return keys === null ? { ...store } : Object.fromEntries(keys.filter((k) => k in store).map((k) => [k, store[k]]));
    },
    set: async (i: Record<string, unknown>) => { if (fail) throw new Error('x'); Object.assign(store, i); },
    remove: async (keys: string[]) => void keys.forEach((k) => delete store[k]),
  };
  return createCache(storage, () => 0);
}

const sig = (n: number) => ({ resolved: 'a/b', archived: false, lastCommit: null, stars: n, openIssues: 0, openPRs: 0, latestRelease: null });
const ok = (key: string, n = 1) => ({ key, status: 'ok' as const, signals: sig(n) });

function setup(over: Partial<BackgroundDeps> = {}) {
  const deps = {
    cache: memCache(),
    extensionId: EXT,
    openOptionsPage: vi.fn(),
    sendToTab: vi.fn(async () => undefined),
    injectScript: vi.fn(async () => undefined),
    readSettings: vi.fn(async () => withPat),
    fetchContributors: vi.fn(async () => 7),
    runAnalysis: vi.fn(async () => ({ outcome: 'done' as const, rateLimited: false })),
    ...over,
  };
  return { deps, h: createBackgroundHandlers(deps as unknown as BackgroundDeps) };
}

function fakePort(name = PORT_NAME) {
  let onMsg: (m: ClientMessage) => unknown = () => {};
  let onDisc: () => void = () => {};
  const posted: ServerMessage[] = [];
  const port: PortLike = {
    name,
    postMessage: (m) => void posted.push(m),
    onDisconnect: { addListener: (cb) => void (onDisc = cb) },
    onMessage: { addListener: (cb) => void (onMsg = cb) },
  };
  return { port, posted, send: (m: any) => onMsg(m), disconnect: () => onDisc() };
}

describe('onMessage open-settings', () => {
  it('opens for a content-script sender', () => {
    const { h, deps } = setup();
    h.onMessage({ type: 'open-settings' }, good, vi.fn());
    expect(deps.openOptionsPage).toHaveBeenCalledOnce();
  });
  it('ignores foreign senders', () => {
    const { h, deps } = setup();
    h.onMessage({ type: 'open-settings' }, { id: EXT }, vi.fn());
    h.onMessage({ type: 'open-settings' }, { id: 'other', tab: {} }, vi.fn());
    expect(deps.openOptionsPage).not.toHaveBeenCalled();
  });
});

describe('onMessage contributors', () => {
  it('foreign sender gets null without reading settings or fetching', () => {
    const { h, deps } = setup();
    const respond = vi.fn();
    const r = h.onMessage({ type: 'contributors', key: 'a/b' }, { id: EXT }, respond);
    expect(r).toBeUndefined();
    expect(respond).toHaveBeenCalledWith({ count: null });
    expect(deps.readSettings).not.toHaveBeenCalled();
    expect(deps.fetchContributors).not.toHaveBeenCalled();
  });
  it('no PAT gives null', async () => {
    const { h, deps } = setup({ readSettings: vi.fn(async () => DEFAULT_SETTINGS) });
    const respond = vi.fn();
    expect(h.onMessage({ type: 'contributors', key: 'a/b' }, good, respond)).toBe(true);
    await vi.waitFor(() => expect(respond).toHaveBeenCalledWith({ count: null }));
    expect(deps.fetchContributors).not.toHaveBeenCalled();
  });
  it.each(['a/b/c', 'a b/c', 'a/b/', '../x', 'a/..', './x'])('bad key %s gives null', async (key) => {
    const { h, deps } = setup();
    const respond = vi.fn();
    h.onMessage({ type: 'contributors', key }, good, respond);
    await vi.waitFor(() => expect(respond).toHaveBeenCalledWith({ count: null }));
    expect(deps.fetchContributors).not.toHaveBeenCalled();
  });
  it('good key and PAT returns the count', async () => {
    const { h, deps } = setup();
    const respond = vi.fn();
    expect(h.onMessage({ type: 'contributors', key: 'owner/repo' }, good, respond)).toBe(true);
    await vi.waitFor(() => expect(respond).toHaveBeenCalledWith({ count: 7 }));
    expect(deps.fetchContributors).toHaveBeenCalledWith('owner/repo', PAT);
  });
  it('fetch rejection gives null', async () => {
    const { h } = setup({ fetchContributors: vi.fn(async () => { throw new Error('x'); }) });
    const respond = vi.fn();
    h.onMessage({ type: 'contributors', key: 'owner/repo' }, good, respond);
    await vi.waitFor(() => expect(respond).toHaveBeenCalledWith({ count: null }));
  });
});

describe('onConnect', () => {
  it('ignores other port names', () => {
    const { h } = setup();
    const p = { name: 'other', postMessage: vi.fn(), onDisconnect: { addListener: vi.fn() }, onMessage: { addListener: vi.fn() } };
    h.onConnect(p);
    expect(p.onDisconnect.addListener).not.toHaveBeenCalled();
    expect(p.onMessage.addListener).not.toHaveBeenCalled();
  });
  it('ignores non-start messages', async () => {
    const { h, deps } = setup();
    const f = fakePort();
    h.onConnect(f.port);
    await f.send({ type: 'nope' });
    expect(deps.readSettings).not.toHaveBeenCalled();
    expect(f.posted).toEqual([]);
  });
  it('no PAT sends no-token only', async () => {
    const { h, deps } = setup({ readSettings: vi.fn(async () => DEFAULT_SETTINGS) });
    const f = fakePort();
    h.onConnect(f.port);
    await f.send({ type: 'start', repos: ['a/b'] });
    expect(f.posted).toEqual([{ type: 'error', kind: 'no-token' }]);
    expect(deps.runAnalysis).not.toHaveBeenCalled();
  });
  it('sends settings without pat; PAT goes only to runAnalysis', async () => {
    const { h, deps } = setup();
    const f = fakePort();
    h.onConnect(f.port);
    await f.send({ type: 'start', repos: ['a/b'] });
    const first = f.posted[0] as any;
    expect(first.type).toBe('settings');
    expect('pat' in first.settings).toBe(false);
    expect(JSON.stringify(f.posted)).not.toContain(PAT);
    expect((vi.mocked(deps.runAnalysis as any).mock.calls[0] as any[])[1]).toBe(PAT);
  });
  it('bad-token sends error and no end', async () => {
    const { h } = setup({ runAnalysis: vi.fn(async () => ({ outcome: 'bad-token' as const, rateLimited: false })) });
    const f = fakePort();
    h.onConnect(f.port);
    await f.send({ type: 'start', repos: ['a/b'] });
    expect(f.posted.map((m) => m.type)).toEqual(['settings', 'error']);
    expect(f.posted[1]).toEqual({ type: 'error', kind: 'bad-token' });
  });
  it('done sends end with rateLimited and duration', async () => {
    let t = 1000;
    const { h } = setup({
      now: () => (t += 50),
      runAnalysis: vi.fn(async () => ({ outcome: 'done' as const, rateLimited: true })),
    });
    const f = fakePort();
    h.onConnect(f.port);
    await f.send({ type: 'start', repos: ['a/b'] });
    const end = f.posted[1] as any;
    expect(end.type).toBe('end');
    expect(end.rateLimited).toBe(true);
    expect(typeof end.durationMs).toBe('number');
  });
  it('runAnalysis rejection sends nothing more', async () => {
    const { h } = setup({ runAnalysis: vi.fn(async () => { throw new Error('x'); }) });
    const f = fakePort();
    h.onConnect(f.port);
    await f.send({ type: 'start', repos: ['a/b'] });
    expect(f.posted.map((m) => m.type)).toEqual(['settings']);
  });
  it('forwards results/progress and aborts on disconnect', async () => {
    let signal: AbortSignal | undefined;
    const { h } = setup({
      runAnalysis: vi.fn(async (_k: string[], _t: string, handlers: any, d: any) => {
        signal = d.signal;
        handlers.onProgress(1, 2);
        f.disconnect();
        handlers.onProgress(2, 2);
        handlers.onResults([]);
        return { outcome: 'done' as const, rateLimited: false };
      }) as any,
    });
    const f = fakePort();
    h.onConnect(f.port);
    await f.send({ type: 'start', repos: ['a/b'] });
    expect(signal?.aborted).toBe(true);
    expect(f.posted.map((m) => m.type)).toEqual(['settings', 'progress']);
  });
});

describe('cache', () => {
  const run = (over: Partial<BackgroundDeps>, repos: string[]) => {
    const { h, deps } = setup(over);
    const f = fakePort();
    h.onConnect(f.port);
    return { deps, f, go: () => f.send({ type: 'start', repos }) };
  };
  const analysis = () =>
    vi.fn(async (keys: string[], _t: string, hd: any) => {
      hd.onResults(keys.map((k) => (k === 'bad/one' ? { key: k, status: 'unknown', reason: 'not-found' } : ok(k))));
      hd.onProgress(keys.length, keys.length);
      return { outcome: 'done' as const, rateLimited: false };
    });

  it('C1/C2/C5: second run fetches only misses; failures not cached', async () => {
    const cache = memCache();
    const ra = analysis();
    const first = run({ cache, runAnalysis: ra as any }, ['a/b', 'bad/one']);
    await first.go();
    const rb = analysis();
    const second = run({ cache, runAnalysis: rb as any }, ['a/b', 'bad/one', 'c/d']);
    await second.go();
    expect(rb.mock.calls[0]![0]).toEqual(['bad/one', 'c/d']);
    const progress = second.f.posted.filter((m) => m.type === 'progress') as any[];
    expect(progress.map((p) => [p.done, p.total])).toEqual([[1, 3], [3, 3]]);
    const third = run({ cache, runAnalysis: vi.fn(async () => ({ outcome: 'done' as const, rateLimited: false })) as any }, ['a/b', 'c/d']);
    await third.go();
    expect(third.deps.runAnalysis).not.toHaveBeenCalled();
    expect(third.f.posted.map((m) => m.type)).toEqual(['settings', 'results', 'progress', 'end']);
  });
  it('C3: expired entry is refetched', async () => {
    let t = 0;
    const store: Record<string, unknown> = {};
    const cache = createCache({
      get: async (k) => (k === null ? { ...store } : Object.fromEntries(k.filter((x) => x in store).map((x) => [x, store[x]]))),
      set: async (i) => void Object.assign(store, i),
      remove: async () => {},
    }, () => t);
    await run({ cache, runAnalysis: analysis() as any }, ['a/b']).go();
    t = 25 * 3_600_000;
    const ra = analysis();
    await run({ cache, runAnalysis: ra as any }, ['a/b']).go();
    expect(ra).toHaveBeenCalledOnce();
  });
  it('C4: cacheHours 0 never touches the cache', async () => {
    const cache = { get: vi.fn(), set: vi.fn(), clear: vi.fn() };
    const ra = analysis();
    await run({ cache: cache as any, runAnalysis: ra as any, readSettings: vi.fn(async () => ({ ...withPat, cacheHours: 0 })) }, ['a/b']).go();
    expect(ra).toHaveBeenCalledOnce();
    expect(cache.get).not.toHaveBeenCalled();
    expect(cache.set).not.toHaveBeenCalled();
  });
  it('C6: storage failure runs uncached', async () => {
    const ra = analysis();
    const r = run({ cache: memCache(true), runAnalysis: ra as any }, ['a/b']);
    await r.go();
    expect(ra).toHaveBeenCalledOnce();
    expect(r.f.posted.at(-1)!.type).toBe('end');
  });
  it('C7: contributors served from cache, null not cached', async () => {
    const cache = memCache();
    const fc = vi.fn(async () => 7);
    const { h } = setup({ cache, fetchContributors: fc as any });
    const ask = async () => {
      const respond = vi.fn();
      h.onMessage({ type: 'contributors', key: 'o/r' }, good, respond);
      await vi.waitFor(() => expect(respond).toHaveBeenCalled());
      return respond.mock.calls[0]![0];
    };
    expect(await ask()).toEqual({ count: 7 });
    expect(await ask()).toEqual({ count: 7 });
    expect(fc).toHaveBeenCalledOnce();
    const nul = vi.fn(async () => null);
    const s2 = setup({ cache: memCache(), fetchContributors: nul as any });
    for (let i = 0; i < 2; i++) {
      const respond = vi.fn();
      s2.h.onMessage({ type: 'contributors', key: 'o/r' }, good, respond);
      await vi.waitFor(() => expect(respond).toHaveBeenCalled());
    }
    expect(nul).toHaveBeenCalledTimes(2);
  });
});

describe('onActionClicked', () => {
  it('github.com: messages tab, no inject on success', async () => {
    const { h, deps } = setup();
    await h.onActionClicked({ id: 3, url: 'https://github.com/x/y' });
    expect(deps.sendToTab).toHaveBeenCalledWith(3, { type: 'run' });
    expect(deps.injectScript).not.toHaveBeenCalled();
  });
  it('github.com: injects when message fails', async () => {
    const { h, deps } = setup({ sendToTab: vi.fn(async () => { throw new Error('no receiver'); }) });
    await h.onActionClicked({ id: 3, url: 'https://github.com/x/y' });
    expect(deps.injectScript).toHaveBeenCalledWith(3);
  });
  it('other host: inject only', async () => {
    const { h, deps } = setup();
    await h.onActionClicked({ id: 3, url: 'https://example.com/' });
    expect(deps.sendToTab).not.toHaveBeenCalled();
    expect(deps.injectScript).toHaveBeenCalledWith(3);
  });
  it('invalid url: inject only', async () => {
    const { h, deps } = setup();
    await h.onActionClicked({ id: 3, url: 'not a url' });
    expect(deps.sendToTab).not.toHaveBeenCalled();
    expect(deps.injectScript).toHaveBeenCalledOnce();
  });
  it('no tab id: nothing', async () => {
    const { h, deps } = setup();
    await h.onActionClicked({ url: 'https://github.com/' });
    expect(deps.sendToTab).not.toHaveBeenCalled();
    expect(deps.injectScript).not.toHaveBeenCalled();
  });
  it('swallows inject failure', async () => {
    const { h } = setup({ injectScript: vi.fn(async () => { throw new Error('x'); }) });
    await expect(h.onActionClicked({ id: 3, url: 'https://example.com/' })).resolves.toBeUndefined();
  });
});
