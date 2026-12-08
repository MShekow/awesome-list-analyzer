import { browser } from 'wxt/browser';
import { fetchContributors, runAnalysis } from '../lib/github';
import { PORT_NAME, type ClientMessage, type ContributorsResponse, type RuntimeMessage, type ServerMessage } from '../lib/messages';
import { isContentScriptSender } from '../lib/sender';
import { readSettings } from '../lib/settings';

export default defineBackground(() => {
  const action = (browser as any).action ?? (browser as any).browserAction;
  action?.onClicked.addListener(async (tab: { id?: number; url?: string }) => {
    if (tab.id == null) return;
    let host = '';
    try { host = new URL(tab.url ?? '').hostname; } catch { /* no usable url */ }
    if (host === 'github.com') {
      try {
        await browser.tabs.sendMessage(tab.id, { type: 'run' } satisfies RuntimeMessage);
        return;
      } catch { /* content script not loaded yet; inject below */ }
    }
    try {
      await browser.scripting.executeScript({
        target: { tabId: tab.id },
        files: ['/content-scripts/inject.js'],
      });
    } catch { /* page cannot be scripted (e.g. browser pages) */ }
  });

  browser.runtime.onMessage.addListener((m: RuntimeMessage, sender, sendResponse) => {
    if (m?.type === 'open-settings') {
      if (isContentScriptSender(sender, browser.runtime.id)) browser.runtime.openOptionsPage();
      return;
    }
    if (m?.type === 'contributors') {
      if (!isContentScriptSender(sender, browser.runtime.id)) {
        sendResponse({ count: null } satisfies ContributorsResponse);
        return;
      }
      readSettings()
        .then((s) => (s.pat && /^[\w.-]+\/[\w.-]+$/.test(m.key) ? fetchContributors(m.key, s.pat) : null))
        .catch(() => null)
        .then((count) => sendResponse({ count } satisfies ContributorsResponse));
      return true;
    }
  });

  browser.runtime.onConnect.addListener((port) => {
    if (port.name !== PORT_NAME) return;
    const controller = new AbortController();
    port.onDisconnect.addListener(() => controller.abort());
    const send = (m: ServerMessage) => {
      if (!controller.signal.aborted) port.postMessage(m);
    };
    port.onMessage.addListener(async (m: ClientMessage) => {
      if (m?.type !== 'start') return;
      const settings = await readSettings();
      if (!settings.pat) return send({ type: 'error', kind: 'no-token' });
      const { pat, ...snapshot } = settings;
      send({ type: 'settings', settings: snapshot });
      const started = Date.now();
      const r = await runAnalysis(
        m.repos,
        pat,
        {
          onResults: (items) => send({ type: 'results', items }),
          onProgress: (done, total) => send({ type: 'progress', done, total }),
        },
        { signal: controller.signal },
      ).catch(() => null);
      if (!r) return;
      if (r.outcome === 'bad-token') send({ type: 'error', kind: 'bad-token' });
      else send({ type: 'end', durationMs: Date.now() - started, rateLimited: r.rateLimited });
    });
  });
});
