import { browser } from 'wxt/browser';
import { classify } from './classify';
import { entryMode, normalizeHiding } from './hiding';
import { formatStars, levelRangeText } from './format';
import { buildRows, openToplist, SCROLL_LOCK, type ToplistHandle } from './toplist';
import { entryDescription, extractLinks, findScope, repoKey } from './extract';
import {
  DEFAULT_SETTINGS, PORT_NAME, SETTINGS_KEY,
  type ClientMessage, type ContributorsResponse, type HealthSignals, type RepoResult,
  type ServerMessage, type Settings, type Verdict,
} from './messages';

const MARK = 'data-ala';
let running = false;
const runListeners = new Set<(running: boolean) => void>();
type Entry = { targets: HTMLElement[]; verdict: Verdict };
let hiding: Settings['hiding'] = DEFAULT_SETTINGS.hiding;
let repoEntries: Entry[] = [];
let naEntries: Entry[] = [];
let onSettingsChange: ((next: Partial<Settings>) => void) | null = null;

const hasNestedEntry = (li: Element) => li.querySelector('li') != null;
let watching = false;

export const isRunning = () => running;
export function onRunState(cb: (running: boolean) => void): () => void {
  runListeners.add(cb);
  return () => runListeners.delete(cb);
}
function setRunning(v: boolean) {
  if (running === v) return;
  running = v;
  runListeners.forEach((cb) => cb(v));
}

const CSS = `
html{--ala-accent:#5b3df5;--ala-fg:#1f2328;--ala-bg:#fff;--ala-healthy-fg:#116329;--ala-healthy-bg:#dafbe1;--ala-aging-fg:#7d4e00;--ala-aging-bg:#fff1c2;--ala-dead-fg:#a0111f;--ala-dead-bg:#ffe1e0;--ala-unknown-fg:#4b5563;--ala-unknown-bg:#eceff3;--ala-pop-fg:#4a2fc4;--ala-pop-bg:#efeaff;--ala-surface:#f6f8fa;--ala-border:#d1d9e0;--ala-muted:#59636e}
html[data-color-mode="dark"]{--ala-fg:#e6edf3;--ala-bg:#0d1117;--ala-healthy-fg:#7ee787;--ala-healthy-bg:#12361f;--ala-aging-fg:#f2cc60;--ala-aging-bg:#3a2d0a;--ala-dead-fg:#ff9492;--ala-dead-bg:#4a1519;--ala-unknown-fg:#b6bec8;--ala-unknown-bg:#262d36;--ala-pop-fg:#b9a8ff;--ala-pop-bg:#2a2352;--ala-surface:#151b23;--ala-border:#3d444d;--ala-muted:#9198a1}
@media (prefers-color-scheme:dark){html:not([data-color-mode]){--ala-fg:#e6edf3;--ala-bg:#0d1117;--ala-healthy-fg:#7ee787;--ala-healthy-bg:#12361f;--ala-aging-fg:#f2cc60;--ala-aging-bg:#3a2d0a;--ala-dead-fg:#ff9492;--ala-dead-bg:#4a1519;--ala-unknown-fg:#b6bec8;--ala-unknown-bg:#262d36;--ala-pop-fg:#b9a8ff;--ala-pop-bg:#2a2352;--ala-surface:#151b23;--ala-border:#3d444d;--ala-muted:#9198a1}}
.ala-marker{display:inline-flex;gap:6px;margin-left:6px;vertical-align:middle}
.ala-pill{position:relative;display:inline-flex;align-items:center;gap:3px;padding:0 7px;border-radius:999px;font-family:inherit;font-size:11px;font-weight:600;line-height:18px;white-space:nowrap;cursor:default}
.ala-pill:focus-visible{outline:2px solid var(--ala-accent);outline-offset:2px}
.ala-healthy{color:var(--ala-healthy-fg);background:var(--ala-healthy-bg)}
.ala-aging{color:var(--ala-aging-fg);background:var(--ala-aging-bg)}
.ala-dead{color:var(--ala-dead-fg);background:var(--ala-dead-bg)}
.ala-unknown{color:var(--ala-unknown-fg);background:var(--ala-unknown-bg)}
.ala-popularity{color:var(--ala-pop-fg);background:var(--ala-pop-bg)}
.ala-not-analyzed{color:var(--ala-muted);background:none;border:1px dashed var(--ala-border)}
.ala-card{display:none;position:absolute;left:0;top:100%;z-index:2147483647;min-width:220px;max-width:320px;margin-top:4px;padding:8px 10px;white-space:normal;text-align:left;font-family:inherit;font-size:12px;font-weight:400;line-height:1.5;font-style:normal;color:var(--ala-fg);background:var(--ala-bg);border:1px solid var(--ala-border);border-radius:8px;box-shadow:0 8px 24px rgba(0,0,0,.25)}
.ala-pill:hover>.ala-card,.ala-pill:focus>.ala-card,.ala-pill:focus-within>.ala-card{display:block}
.ala-pill.ala-closed>.ala-card{display:none}
.ala-card-meaning{display:block;font-weight:600;margin-bottom:4px}
.ala-card-row{display:block}
.ala-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:8px 0 16px;padding:8px 12px;border:1px solid var(--ala-border);border-left:4px solid var(--ala-accent);border-radius:6px;background:var(--ala-surface);font-size:14px;line-height:1.5}
.ala-bar-title{font-weight:600;margin-right:4px}
.ala-bar-duration{color:var(--ala-muted)}
.ala-bar-row{flex-basis:100%}
.ala-bar .ala-pill{margin:0}
.ala-bar a{color:var(--ala-accent)}
.ala-warning{display:block;width:100%;color:var(--ala-aging-fg);background:var(--ala-aging-bg);padding:2px 6px;border-radius:4px}
.ala-error{border-left-color:var(--ala-dead-fg)}
.ala-tip{position:relative;display:inline-block}
.ala-tip .ala-card{left:auto;right:0;width:260px}
.ala-tip:hover>.ala-card,.ala-tip:focus-within>.ala-card{display:block}
.ala-card-title{display:block;font-weight:600}
.ala-button{display:inline-flex;white-space:nowrap;align-items:center;gap:8px;font-family:inherit;font-size:14px;line-height:20px;padding:4px 12px;border:0;border-radius:6px;background:var(--ala-accent,#5b3df5);color:#fff;font-weight:600;cursor:pointer}
.ala-button:disabled{opacity:.7;cursor:default}
.ala-spinner{display:none;width:12px;height:12px;box-sizing:border-box;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;animation:ala-spin .8s linear infinite}
.ala-button.ala-running .ala-spinner{display:inline-block}
@keyframes ala-spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.ala-spinner{animation-duration:2.4s}}
.ala-button:focus-visible{outline:2px solid var(--ala-accent,#5b3df5);outline-offset:2px}
.ala-toplist{font-family:inherit;font-size:12px;font-weight:600;line-height:18px;padding:0 10px;border:1px solid var(--ala-accent);border-radius:999px;background:none;color:var(--ala-accent);cursor:pointer}
.ala-toplist:focus-visible,.ala-sort:focus-visible,.ala-modal-close:focus-visible,.ala-modal:focus-visible{outline:2px solid var(--ala-accent);outline-offset:2px}
.ala-modal-backdrop{position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.5)}
.ala-modal{display:flex;flex-direction:column;width:90vw;max-height:85vh;color:var(--ala-fg);background:var(--ala-bg);border:1px solid var(--ala-border);border-radius:8px;box-shadow:0 8px 24px rgba(0,0,0,.35);font-family:inherit;font-size:14px}
.ala-modal-head{display:flex;align-items:center;justify-content:space-between;padding:10px 16px;border-bottom:1px solid var(--ala-border)}
.ala-modal-close{border:0;background:none;color:var(--ala-muted);font-size:22px;line-height:1;padding:8px 12px;margin:-8px -12px -8px 0;border-radius:6px;cursor:pointer}
.ala-modal-close:hover{color:var(--ala-fg)}
.ala-modal-body{overflow:auto}
.ala-table{width:100%;border-collapse:collapse}
.ala-table th,.ala-table td{padding:6px 12px;text-align:left;white-space:nowrap;border-bottom:1px solid var(--ala-border)}
.ala-table th{position:sticky;top:0;z-index:1;background:var(--ala-surface)}
.ala-table td a{color:var(--ala-accent)}
.ala-table td.ala-desc{white-space:normal;min-width:260px;color:var(--ala-muted)}
.ala-table .ala-num{text-align:right;font-variant-numeric:tabular-nums}
.ala-sort{font:inherit;font-weight:600;color:inherit;background:none;border:0;padding:0;cursor:pointer}
html.ala-scroll-lock{overflow:hidden!important}
.ala-repo{display:inline-flex;align-items:center;gap:8px}
.ala-locate{font:inherit;font-size:11px;font-weight:600;line-height:16px;padding:0 8px;border:1px solid var(--ala-border);border-radius:999px;background:none;color:var(--ala-muted);cursor:pointer}
.ala-locate:hover:not(:disabled){color:var(--ala-accent);border-color:var(--ala-accent)}
.ala-locate:disabled{opacity:.4;cursor:default}
.ala-locate:focus-visible,.ala-truncated:focus-visible{outline:2px solid var(--ala-accent);outline-offset:2px}
.ala-truncated{cursor:help}
.ala-card.ala-tooltip{position:fixed;margin:0;z-index:2147483647}
.ala-card.ala-tooltip.ala-show{display:block}
@keyframes ala-flash{0%,60%{outline-color:var(--ala-accent);background:var(--ala-pop-bg)}100%{outline-color:transparent;background:transparent}}
.ala-flash{outline:3px solid var(--ala-accent);outline-offset:3px;border-radius:4px;animation:ala-flash 2.4s ease-out forwards}
.ala-sort:hover{text-decoration:underline}
.ala-arrow{display:inline-block;width:1.2em;text-align:center;font-size:11px}
.ala-arrow-idle{opacity:.35}
.ala-sort:hover .ala-arrow-idle{opacity:.7}
.ala-table th.ala-num{text-align:right}
.ala-table td.ala-empty{padding:24px 12px;text-align:center;white-space:normal;color:var(--ala-muted)}
.ala-dimmed{color:color-mix(in srgb,currentColor 45%,transparent)}
.ala-dimmed a:not(.ala-pill),a.ala-dimmed{opacity:.45}
.ala-dimmed .ala-pill-label{opacity:.45}
.ala-dimmed .ala-healthy{background:color-mix(in srgb,var(--ala-healthy-bg) 45%,transparent)}
.ala-dimmed .ala-aging{background:color-mix(in srgb,var(--ala-aging-bg) 45%,transparent)}
.ala-dimmed .ala-dead{background:color-mix(in srgb,var(--ala-dead-bg) 45%,transparent)}
.ala-dimmed .ala-unknown{background:color-mix(in srgb,var(--ala-unknown-bg) 45%,transparent)}
.ala-dimmed .ala-popularity{background:color-mix(in srgb,var(--ala-pop-bg) 45%,transparent)}
.ala-dimmed .ala-not-analyzed{border-color:color-mix(in srgb,var(--ala-border) 45%,transparent)}
.ala-hidden{display:none!important}
`;

const cache = new Map<string, Promise<number | null>>();

function clearMarks(doc: Document) {
  doc.querySelectorAll(`[${MARK}]:not([${MARK}="button"]):not([${MARK}="tip"])`).forEach((n) => n.remove());
  doc.querySelectorAll('[class*="ala-"]').forEach((n) => {
    if (n.closest(`[${MARK}="button"], [${MARK}="tip"]`)) return;
    [...n.classList].forEach((c) => c.startsWith('ala-') && n.classList.remove(c));
  });
  doc.documentElement.classList.remove(SCROLL_LOCK);
  repoEntries = [];
  naEntries = [];
}

export function ensureStyle(doc: Document) {
  if (doc.querySelector('style[data-ala="style"]')) return;
  (doc.head ?? doc.documentElement).append(el(doc, 'style', 'style', 'ala-style', CSS));
}

function el(doc: Document, tag: string, kind: string | null, cls: string, text?: string): HTMLElement {
  const e = doc.createElement(tag);
  if (kind) e.setAttribute(MARK, kind);
  e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

const fmt = (n: number) => n.toLocaleString('en-US');
const date = (iso: string | null) => (iso ? iso.slice(0, 10) : 'none');

function healthMeaning(h: Verdict['health'], s: Settings): string {
  const { healthyMaxDays: a, agingMaxDays: b } = s.health;
  if (h === 'healthy') return `Last commit within ${a} days.`;
  if (h === 'aging') return `Last commit ${a + 1}–${b} days ago.`;
  if (h === 'dead') return `Archived, or last commit over ${b} days ago.`;
  return 'No commits found on the default branch.';
}

const REASONS: Record<string, string> = {
  'rate-limit': 'GitHub rate limit was reached before this repo was fetched. Run again later.',
  'not-found': 'Repo is private, deleted, or not visible to your token.',
  network: 'GitHub could not be reached for this repo. Run again later.',
};

function pill(doc: Document, cls: string, icon: string, word: string, meaning: string, label?: string): HTMLElement {
  const p = el(doc, 'span', 'pill', `ala-pill ${cls}`);
  p.tabIndex = 0;
  p.setAttribute('aria-label', `${label ?? word}. ${meaning}`);
  p.append(el(doc, 'span', 'pill-label', 'ala-pill-label', label ?? `${icon} ${word}`));
  const card = el(doc, 'span', 'card', 'ala-card');
  card.setAttribute('role', 'tooltip');
  card.append(el(doc, 'span', null, 'ala-card-meaning', meaning));
  p.append(card);
  p.addEventListener('keydown', (e) => {
    if ((e as KeyboardEvent).key === 'Escape') p.classList.add('ala-closed');
  });
  const reopen = () => p.classList.remove('ala-closed');
  p.addEventListener('mouseenter', reopen);
  p.addEventListener('focus', reopen);
  return p;
}

function addSignals(
  doc: Document, p: HTMLElement, signals: HealthSignals, contributors: () => Promise<number | null>,
) {
  const card = p.querySelector('.ala-card')!;
  const row = (t: string) => {
    const r = el(doc, 'span', null, 'ala-card-row', t);
    card.append(r);
    return r;
  };
  row(`Last commit: ${date(signals.lastCommit)}`);
  row(`Stars: ${fmt(signals.stars)}`);
  row(`Open issues / PRs: ${fmt(signals.openIssues)} / ${fmt(signals.openPRs)}`);
  row(`Latest release: ${signals.latestRelease ? `${signals.latestRelease.tag} (${date(signals.latestRelease.publishedAt)})` : 'none'}`);
  const c = row('Contributors: …');
  let asked = false;
  const load = () => {
    if (asked) return;
    asked = true;
    contributors().then((n) => { c.textContent = `Contributors: ${n == null ? 'unavailable' : fmt(n)}`; });
  };
  p.addEventListener('mouseenter', load);
  p.addEventListener('focus', load);
}

function applyHiding() {
  for (const { targets, verdict } of [...naEntries, ...repoEntries]) {
    const mode = entryMode(verdict, hiding);
    for (const t of targets) {
      t.classList.remove('ala-dimmed', 'ala-hidden');
      if (mode === 'dim') t.classList.add('ala-dimmed');
      else if (mode === 'hide') t.classList.add('ala-hidden');
    }
  }
}

function settingsLink(doc: Document): HTMLElement {
  const a = doc.createElement('a');
  a.href = '#';
  a.setAttribute(MARK, 'settings-link');
  a.textContent = 'Extension settings';
  a.addEventListener('click', (e) => {
    e.preventDefault();
    browser.runtime.sendMessage({ type: 'open-settings' });
  });
  const row = doc.createElement('div');
  row.className = 'ala-bar-row';
  row.append(a);
  return row;
}

function setBar(bar: HTMLElement, text: string) {
  bar.textContent = text;
  bar.append(settingsLink(bar.ownerDocument));
}

function entryTargets(a: HTMLElement, marker: HTMLElement, linksPerLi: Map<Element, number>): HTMLElement[] {
  const li = a.closest('li');
  if (li && linksPerLi.get(li) === 1 && !hasNestedEntry(li)) return [li];
  if (li) return [a, marker];
  return [(a.parentElement ?? a) as HTMLElement];
}

function showBar(scope: ParentNode, doc: Document): HTMLElement {
  const bar = el(doc, 'div', 'status', 'ala-bar');
  bar.setAttribute('role', 'status');
  if (scope === doc) doc.body.prepend(bar);
  else (scope as Element).prepend(bar);
  return bar;
}

function showError(bar: HTMLElement, text: string) {
  bar.classList.add('ala-error');
  bar.setAttribute('role', 'alert');
  bar.textContent = `${text} `;
  const a = bar.ownerDocument.createElement('a');
  a.href = '#';
  a.textContent = 'Open settings';
  a.addEventListener('click', (e) => {
    e.preventDefault();
    browser.runtime.sendMessage({ type: 'open-settings' });
  });
  bar.append(a);
}

function watchSettings() {
  if (watching) return;
  watching = true;
  (browser.storage as any)?.onChanged?.addListener((changes: any, area: string) => {
    if (area !== 'local') return;
    const next = changes?.[SETTINGS_KEY]?.newValue as Partial<Settings> | undefined;
    if (!next) return;
    if (next.hiding) {
      hiding = normalizeHiding(next.hiding);
      applyHiding();
    }
    onSettingsChange?.(next);
  });
}

export function runOnPage(doc: Document = document, loc: Location = location): void {
  if (running) return;
  clearMarks(doc);
  onSettingsChange = null;
  watchSettings();
  ensureStyle(doc);
  const scope = findScope(doc, loc);
  const bar = showBar(scope, doc);
  const links = extractLinks(doc, loc);
  const byRepo = new Map<string, HTMLAnchorElement[]>();
  const descriptions = new Map<string, string | null>();
  const linksPerLi = new Map<Element, number>();
  const counts = { healthy: 0, aging: 0, dead: 0, unknown: 0, notAnalyzed: 0 };
  for (const { el: a } of links) {
    const li = a.closest('li');
    if (li) linksPerLi.set(li, (linksPerLi.get(li) ?? 0) + 1);
  }
  for (const { el: a, repo } of links) {
    if (!repo) {
      const m = el(doc, 'span', 'not-analyzed', 'ala-marker');
      m.append(pill(doc, 'ala-not-analyzed', '⊘', 'not analyzed', 'This link does not point to a GitHub repo, so it was skipped.'));
      a.after(m);
      counts.notAnalyzed++;
      naEntries.push({ targets: entryTargets(a, m, linksPerLi), verdict: { health: 'unknown', popularity: null } });
    } else {
      const k = repoKey(repo);
      byRepo.set(k, [...(byRepo.get(k) ?? []), a]);
      if (!descriptions.get(k)) descriptions.set(k, entryDescription(a));
    }
  }
  if (!byRepo.size) {
    setBar(bar, 'No GitHub repos found');
    hiding = DEFAULT_SETTINGS.hiding;
    applyHiding();
    return;
  }

  setRunning(true);
  hiding = DEFAULT_SETTINGS.hiding;
  applyHiding();
  const now = new Date();
  let settings: Settings = DEFAULT_SETTINGS;
  const port = browser.runtime.connect({ name: PORT_NAME });
  const finish = () => { setRunning(false); port.disconnect(); };
  setBar(bar, `0 / ${byRepo.size} repos`);

  const contributors = (key: string) => {
    if (!cache.has(key)) {
      cache.set(
        key,
        Promise.resolve(browser.runtime.sendMessage({ type: 'contributors', key }))
          .then((r: ContributorsResponse | undefined) => r?.count ?? null)
          .catch(() => null),
      );
    }
    return cache.get(key)!;
  };

  const results = new Map<string, RepoResult>();
  let resultMarkers: HTMLElement[] = [];
  let lastEnd: Extract<ServerMessage, { type: 'end' }> | null = null;
  let toplist: ToplistHandle | null = null;
  const rows = () => buildRows(results.values(), settings, now, descriptions);

  const apply = (r: RepoResult) => {
    results.set(r.key, r);
    for (const a of byRepo.get(r.key) ?? []) {
      const marker = el(doc, 'span', 'unknown', 'ala-marker');
      let health: Verdict['health'] = 'unknown';
      let popularity: Verdict['popularity'] = null;
      if (r.status === 'ok') {
        const v = classify(r.signals, settings, now);
        health = v.health;
        popularity = v.popularity;
        const hp = pill(
          doc, `ala-${health}`, { healthy: '✓', aging: '◐', dead: '✕', unknown: '?' }[health],
          health === 'unknown' ? 'Unknown' : health[0]!.toUpperCase() + health.slice(1),
          healthMeaning(health, settings),
        );
        addSignals(doc, hp, r.signals, () => contributors(r.key));
        marker.append(hp);
        if (v.popularity) {
          const stars = '★'.repeat(v.popularity);
          const label = settings.showStarCounts ? `${stars} (${formatStars(r.signals.stars)})` : stars;
          const pp = pill(
            doc, 'ala-popularity', '', stars,
            levelRangeText(v.popularity, settings.popularity.thresholds), label,
          );
          addSignals(doc, pp, r.signals, () => contributors(r.key));
          marker.append(pp);
        }
        if (health !== 'unknown') marker.setAttribute(MARK, 'ok');
      } else {
        marker.append(pill(doc, 'ala-unknown', '?', 'Unknown', REASONS[r.reason] ?? REASONS.network!));
      }
      counts[health]++;
      a.after(marker);
      resultMarkers.push(marker);
      repoEntries.push({
        targets: entryTargets(a, marker, linksPerLi),
        verdict: { health, popularity },
      });
    }
    applyHiding();
  };

  const showDone = (m: Extract<ServerMessage, { type: 'end' }>) => {
    lastEnd = m;
    const secs = `${(m.durationMs / 1000).toFixed(1)} s`;
    const analyzed = counts.healthy + counts.aging + counts.dead + counts.unknown;
    bar.textContent = '';
    bar.append(el(doc, 'span', null, 'ala-bar-title', `${analyzed} analyzed`));
    const count = (cls: string, icon: string, n: number, word: string) =>
      bar.append(el(doc, 'span', 'count', `ala-pill ${cls}`, `${icon} ${n} ${word}`));
    count('ala-healthy', '✓', counts.healthy, 'healthy');
    count('ala-aging', '◐', counts.aging, 'aging');
    count('ala-dead', '✕', counts.dead, 'dead');
    count('ala-unknown', '?', counts.unknown, 'unknown');
    count('ala-not-analyzed', '⊘', counts.notAnalyzed, 'not analyzed');
    bar.append(el(doc, 'span', null, 'ala-bar-duration', m.rateLimited ? `Stopped after ${secs}` : `Done in ${secs}`));
    if (m.rateLimited) {
      bar.append(el(doc, 'span', 'warning', 'ala-warning',
        'GitHub rate limit reached. Repos not fetched yet are marked Unknown. Run again later.'));
    }
    if (results.size) {
      const tl = el(doc, 'button', 'toplist-button', 'ala-pill ala-toplist', 'Toplist') as HTMLButtonElement;
      tl.type = 'button';
      tl.addEventListener('click', () => {
        if (!toplist?.isOpen()) toplist = openToplist(doc, rows(), tl, {
          openSettings: () => browser.runtime.sendMessage({ type: 'open-settings' }),
          canLocate: (key) => {
            const a = byRepo.get(key)?.[0];
            return !!a?.isConnected && !a.closest('.ala-hidden');
          },
          locate: (key) => {
            const a = byRepo.get(key)?.[0];
            if (!a?.isConnected) return;
            a.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
            a.classList.add('ala-flash');
            setTimeout(() => a.classList.remove('ala-flash'), 2400);
          },
        });
      });
      const row = el(doc, 'div', null, 'ala-bar-row');
      row.append(tl);
      bar.append(row);
      if (toplist?.isOpen()) {
        toplist.setOpener(tl);
        toplist.update(rows());
      }
    }
    bar.append(settingsLink(doc));
  };

  onSettingsChange = (next) => {
    if (!results.size) return;
    settings = { ...settings, ...next, hiding, pat: null };
    resultMarkers.forEach((m) => m.remove());
    resultMarkers = [];
    repoEntries = [];
    counts.healthy = counts.aging = counts.dead = counts.unknown = 0;
    results.forEach(apply);
    if (lastEnd) showDone(lastEnd);
  };

  port.onMessage.addListener((m: ServerMessage) => {
    switch (m.type) {
      case 'settings':
        settings = { ...DEFAULT_SETTINGS, ...m.settings, pat: null };
        settings.hiding = hiding = normalizeHiding(settings.hiding);
        applyHiding();
        break;
      case 'progress': setBar(bar, `${m.done} / ${m.total} repos`); break;
      case 'results': m.items.forEach(apply); break;
      case 'end': showDone(m); finish(); break;
      case 'error':
        showError(bar, m.kind === 'no-token' ? 'Add a GitHub token to analyze.' : 'GitHub rejected your token.');
        finish();
        break;
    }
  });
  port.onDisconnect.addListener(() => setRunning(false));
  port.postMessage({ type: 'start', repos: [...byRepo.keys()] } satisfies ClientMessage);
}
