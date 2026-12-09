import type { Cache } from './cache';
import type { fetchContributors, runAnalysis } from './github';
import {
  PORT_NAME,
  type HealthSignals,
  type RepoResult,
  type ClientMessage,
  type ContributorsResponse,
  type RuntimeMessage,
  type ServerMessage,
  type Settings,
} from './messages';
import { isContentScriptSender, type SenderLike } from './sender';

export type BackgroundDeps = {
  extensionId: string | undefined;
  openOptionsPage(): void;
  sendToTab(tabId: number, m: RuntimeMessage): Promise<unknown>;
  injectScript(tabId: number): Promise<unknown>;
  readSettings(): Promise<Settings>;
  fetchContributors: typeof fetchContributors;
  runAnalysis: typeof runAnalysis;
  cache: Cache;
  now?(): number;
};

const HOUR_MS = 3_600_000;

export type PortLike = {
  name: string;
  postMessage(m: ServerMessage): void;
  onDisconnect: { addListener(cb: () => void): void };
  onMessage: { addListener(cb: (m: ClientMessage) => unknown): void };
};

const isValidRepoKey = (key: string) =>
  /^[\w.-]+\/[\w.-]+$/.test(key) && key.split('/').every((part) => part !== '.' && part !== '..');

export function createBackgroundHandlers(deps: BackgroundDeps) {
  const now = deps.now ?? Date.now;

  async function onActionClicked(tab: { id?: number; url?: string }) {
    if (tab.id == null) return;
    let host = '';
    try { host = new URL(tab.url ?? '').hostname; } catch { /* no usable url */ }
    if (host === 'github.com') {
      try {
        await deps.sendToTab(tab.id, { type: 'run' } satisfies RuntimeMessage);
        return;
      } catch { /* content script not loaded yet; inject below */ }
    }
    try {
      await deps.injectScript(tab.id);
    } catch { /* page cannot be scripted (e.g. browser pages) */ }
  }

  function onMessage(m: RuntimeMessage, sender: SenderLike, sendResponse: (r: ContributorsResponse) => void) {
    if (m?.type === 'open-settings') {
      if (isContentScriptSender(sender, deps.extensionId)) deps.openOptionsPage();
      return;
    }
    if (m?.type === 'contributors') {
      if (!isContentScriptSender(sender, deps.extensionId)) {
        sendResponse({ count: null } satisfies ContributorsResponse);
        return;
      }
      deps
        .readSettings()
        .then(async (s) => {
          if (!s.pat || !isValidRepoKey(m.key)) return null;
          const maxAge = s.cacheHours * HOUR_MS;
          if (maxAge > 0) {
            const hit = await deps.cache.get<number>('contributors', [m.key], maxAge).catch(() => null);
            const cached = hit?.get(m.key);
            if (cached != null) return cached;
          }
          const count = await deps.fetchContributors(m.key, s.pat);
          if (maxAge > 0 && count != null) {
            await deps.cache.set('contributors', [[m.key, count]]).catch(() => {});
          }
          return count;
        })
        .catch(() => null)
        .then((count) => sendResponse({ count } satisfies ContributorsResponse));
      return true;
    }
  }

  function onConnect(port: PortLike) {
    if (port.name !== PORT_NAME) return;
    const controller = new AbortController();
    port.onDisconnect.addListener(() => controller.abort());
    const send = (m: ServerMessage) => {
      if (!controller.signal.aborted) port.postMessage(m);
    };
    port.onMessage.addListener(async (m: ClientMessage) => {
      if (m?.type !== 'start') return;
      const settings = await deps.readSettings();
      if (!settings.pat) return send({ type: 'error', kind: 'no-token' });
      const { pat, ...snapshot } = settings;
      send({ type: 'settings', settings: snapshot });
      const started = now();
      const maxAge = settings.cacheHours * HOUR_MS;
      const total = m.repos.length;
      let hits = new Map<string, HealthSignals>();
      if (maxAge > 0) {
        hits = await deps.cache.get<HealthSignals>('repo', m.repos, maxAge).catch(() => hits);
      }
      const cachedItems: RepoResult[] = [...hits].map(([key, signals]) => ({ key, status: 'ok', signals }));
      if (cachedItems.length) {
        send({ type: 'results', items: cachedItems });
        send({ type: 'progress', done: cachedItems.length, total });
      }
      const misses = m.repos.filter((k) => !hits.has(k));
      const cachedCount = cachedItems.length;
      const r = misses.length === 0
        ? { outcome: 'done' as const, rateLimited: false }
        : await deps
            .runAnalysis(
              misses,
              pat,
              {
                onResults: (items) => {
                  send({ type: 'results', items });
                  if (maxAge > 0) {
                    const ok = items.flatMap((i): Array<[string, HealthSignals]> =>
                      i.status === 'ok' ? [[i.key, i.signals]] : []);
                    deps.cache.set('repo', ok).catch(() => {});
                  }
                },
                onProgress: (done) => send({ type: 'progress', done: cachedCount + done, total }),
              },
              { signal: controller.signal },
            )
            .catch(() => null);
      if (!r) return;
      if (r.outcome === 'bad-token') send({ type: 'error', kind: 'bad-token' });
      else send({ type: 'end', durationMs: now() - started, rateLimited: r.rateLimited });
    });
  }

  return { onActionClicked, onMessage, onConnect };
}
