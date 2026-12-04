import { browser } from 'wxt/browser';
import { classify } from './classify';
import { extractLinks, repoKey } from './extract';
import {
  DEFAULT_SETTINGS, PORT_NAME,
  type ClientMessage, type RepoResult, type ServerMessage, type Settings, type Verdict,
} from './messages';

const MARK = 'data-ala';
let running = false;

function clearMarks(doc: Document) {
  doc.querySelectorAll(`[${MARK}]`).forEach((n) => n.remove());
  doc.querySelectorAll('[class*="ala-"]').forEach((n) => {
    [...n.classList].forEach((c) => c.startsWith('ala-') && n.classList.remove(c));
  });
}

function mark(link: HTMLElement, text: string, kind: string): HTMLElement {
  const span = link.ownerDocument.createElement('span');
  span.setAttribute(MARK, kind);
  span.className = 'ala-marker';
  span.textContent = ` ${text}`;
  link.after(span);
  return span;
}

function banner(doc: Document): HTMLElement {
  const el = doc.createElement('div');
  el.setAttribute(MARK, 'status');
  el.className = 'ala-status';
  el.style.cssText =
    'position:fixed;top:8px;right:8px;z-index:2147483647;background:#fff;color:#000;border:1px solid #888;padding:6px 10px;font:13px sans-serif';
  doc.body.append(el);
  return el;
}

function showError(el: HTMLElement, text: string, withSettings: boolean) {
  el.textContent = text;
  if (!withSettings) return;
  el.append(' ');
  const a = el.ownerDocument.createElement('a');
  a.href = '#';
  a.textContent = 'Open settings';
  a.addEventListener('click', (e) => {
    e.preventDefault();
    browser.runtime.sendMessage({ type: 'open-settings' });
  });
  el.append(a);
}

const verdictText = (v: Verdict) => (v.popularity ? `${v.health} · ${v.popularity}` : v.health);

export function runOnPage(doc: Document = document, loc: Location = location): void {
  if (running) return;
  clearMarks(doc);
  const status = banner(doc);
  const links = extractLinks(doc, loc);
  const byRepo = new Map<string, HTMLAnchorElement[]>();
  for (const { el, repo } of links) {
    if (!repo) mark(el, 'not analyzed', 'not-analyzed');
    else {
      const k = repoKey(repo);
      byRepo.set(k, [...(byRepo.get(k) ?? []), el]);
    }
  }
  if (!byRepo.size) {
    status.textContent = 'No GitHub repos found';
    return;
  }

  running = true;
  const now = new Date();
  let settings: Settings = DEFAULT_SETTINGS;
  const port = browser.runtime.connect({ name: PORT_NAME });
  const finish = () => { running = false; port.disconnect(); };
  status.textContent = `0 / ${byRepo.size}`;

  const apply = (r: RepoResult) => {
    const text =
      r.status === 'ok' ? verdictText(classify(r.signals, settings, now)) : 'unknown';
    for (const a of byRepo.get(r.key) ?? []) mark(a, text, r.status);
  };

  port.onMessage.addListener((m: ServerMessage) => {
    switch (m.type) {
      case 'settings': settings = { ...DEFAULT_SETTINGS, ...m.settings, pat: null }; break;
      case 'progress': status.textContent = `${m.done} / ${m.total}`; break;
      case 'results': m.items.forEach(apply); break;
      case 'end':
        status.textContent = `Done in ${(m.durationMs / 1000).toFixed(1)} s${m.rateLimited ? ' (rate limit reached)' : ''}`;
        finish();
        break;
      case 'error':
        showError(status, m.kind === 'no-token' ? 'No GitHub token saved.' : 'GitHub rejected the token.', true);
        finish();
        break;
    }
  });
  port.onDisconnect.addListener(() => { running = false; });
  port.postMessage({ type: 'start', repos: [...byRepo.keys()] } satisfies ClientMessage);
}
