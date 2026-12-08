import type { fetchContributors, runAnalysis } from './github';
import {
  PORT_NAME,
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
  now?(): number;
};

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
        .then((s) => (s.pat && isValidRepoKey(m.key) ? deps.fetchContributors(m.key, s.pat) : null))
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
      const r = await deps
        .runAnalysis(
          m.repos,
          pat,
          {
            onResults: (items) => send({ type: 'results', items }),
            onProgress: (done, total) => send({ type: 'progress', done, total }),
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
