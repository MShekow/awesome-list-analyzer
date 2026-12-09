import { classify } from './classify';
import { truncateWords } from './format';
import { entryMode } from './hiding';
import type { HideMode, RepoResult, Settings, Verdict } from './messages';

export type ToplistRow = {
  key: string;
  mode: HideMode;
  description: string | null;
  url: string;
  analyzed: boolean;
  health: Verdict['health'];
  stars: number | null;
  lastCommit: string | null;
  lastCommitDays: number | null;
  openIssues: number | null;
  openPRs: number | null;
  release: { tag: string; publishedAt: string } | null;
  releaseDays: number | null;
};

export type SortKey = 'repo' | 'health' | 'stars' | 'lastCommit' | 'openIssues' | 'openPRs' | 'release' | 'description';
export type Sort = { key: SortKey; dir: 'asc' | 'desc' };

export const DEFAULT_SORT: Sort = { key: 'stars', dir: 'desc' };

export const COLUMNS: { key: SortKey; label: string; numeric: boolean }[] = [
  { key: 'repo', label: 'Repo', numeric: false },
  { key: 'description', label: 'Description', numeric: false },
  { key: 'stars', label: 'Stars', numeric: true },
  { key: 'lastCommit', label: 'Last commit', numeric: false },
  { key: 'health', label: 'Health', numeric: false },
  { key: 'openIssues', label: 'Open issues', numeric: true },
  { key: 'openPRs', label: 'Open PRs', numeric: true },
  { key: 'release', label: 'Latest release', numeric: false },
];

const daysAgo = (iso: string, now: Date) =>
  Math.max(0, Math.floor((now.getTime() - new Date(iso).getTime()) / 86_400_000));
const ageText = (days: number, iso: string, extra = '') =>
  `${days} ${days === 1 ? 'day' : 'days'} (${iso.slice(0, 10)}${extra})`;

const HEALTH_RANK = { healthy: 0, aging: 1, dead: 2, unknown: 3 } as const;

export function buildRows(
  results: Iterable<RepoResult>, settings: Settings, now: Date, descriptions: ReadonlyMap<string, string | null> = new Map(),
): ToplistRow[] {
  const rows: ToplistRow[] = [];
  for (const r of results) {
    const url = `https://github.com/${r.key}`;
    const description = descriptions.get(r.key) ?? null;
    const applyHiding = (v: Verdict): HideMode => (settings.hidingAppliesToToplist ? entryMode(v, settings.hiding) : 'show');
    if (r.status === 'ok') {
      const s = r.signals;
      const v = classify(s, settings, now);
      rows.push({
        key: r.key, mode: applyHiding(v), description, url, analyzed: true, health: v.health,
        stars: s.stars, lastCommit: s.lastCommit,
        lastCommitDays: s.lastCommit ? daysAgo(s.lastCommit, now) : null, openIssues: s.openIssues, openPRs: s.openPRs,
        release: s.latestRelease,
        releaseDays: s.latestRelease ? daysAgo(s.latestRelease.publishedAt, now) : null,
      });
    } else {
      rows.push({
        key: r.key, mode: applyHiding({ health: 'unknown', popularity: null }), description, url, analyzed: false, health: 'unknown', stars: null, lastCommit: null, lastCommitDays: null,
        openIssues: null, openPRs: null, release: null, releaseDays: null,
      });
    }
  }
  return rows;
}

function value(row: ToplistRow, key: SortKey): string | number | null {
  switch (key) {
    case 'repo': return row.key.toLowerCase();
    case 'health': return HEALTH_RANK[row.health];
    case 'stars': return row.stars;
    case 'lastCommit': return row.lastCommit?.slice(0, 10) ?? null;
    case 'openIssues': return row.openIssues;
    case 'openPRs': return row.openPRs;
    case 'release': return row.release?.publishedAt.slice(0, 10) ?? null;
    case 'description': return row.description?.toLowerCase() ?? null;
  }
}

const cmp = (a: string | number, b: string | number) => (a < b ? -1 : a > b ? 1 : 0);

// Rows that could not be fetched always come last, then rows missing the sorted value.
// Dates compare by calendar day, as displayed. Ties break on stars (high first), then repo name.
export function sortRows(rows: ToplistRow[], sort: Sort): ToplistRow[] {
  const sign = sort.dir === 'asc' ? 1 : -1;
  return [...rows].sort((a, b) => {
    if (a.analyzed !== b.analyzed) return a.analyzed ? -1 : 1;
    const va = value(a, sort.key);
    const vb = value(b, sort.key);
    if ((va == null) !== (vb == null)) return va == null ? 1 : -1;
    if (va != null && vb != null) {
      const c = cmp(va, vb);
      if (c) return c * sign;
    }
    const sa = a.stars ?? -1;
    const sb = b.stars ?? -1;
    return sb - sa || cmp(a.key.toLowerCase(), b.key.toLowerCase());
  });
}

export function nextSort(current: Sort, key: SortKey): Sort {
  if (current.key === key) return { key, dir: current.dir === 'asc' ? 'desc' : 'asc' };
  const numeric = COLUMNS.find((c) => c.key === key)!.numeric || key === 'lastCommit' || key === 'release';
  return { key, dir: numeric ? 'desc' : 'asc' };
}

export type ToplistHandle = {
  update(rows: ToplistRow[]): void;
  setOpener(el: HTMLElement): void;
  isOpen(): boolean;
  close(): void;
};

const HEALTH_ICON = { healthy: '✓', aging: '◐', dead: '✕', unknown: '?' } as const;

export type ToplistHooks = {
  openSettings?: () => void;
  canLocate?: (key: string) => boolean;
  locate?: (key: string) => void;
};

export const SCROLL_LOCK = 'ala-scroll-lock';
const FOCUSABLE = 'button:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])';

export function openToplist(
  doc: Document, initial: ToplistRow[], initialOpener?: HTMLElement, hooks: ToplistHooks = {},
): ToplistHandle {
  const { openSettings } = hooks;
  let rows = initial;
  let sort = DEFAULT_SORT;
  let opener = initialOpener;

  const text = (tag: string, cls: string, t: string) => {
    const e = doc.createElement(tag);
    if (cls) e.className = cls;
    e.textContent = t;
    return e;
  };

  const backdrop = doc.createElement('div');
  backdrop.className = 'ala-modal-backdrop';
  backdrop.setAttribute('data-ala', 'toplist');
  const dialog = doc.createElement('div');
  dialog.className = 'ala-modal';
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-label', 'Toplist');
  dialog.tabIndex = -1;
  const head = doc.createElement('div');
  head.className = 'ala-modal-head';
  const closeBtn = text('button', 'ala-modal-close', '×');
  closeBtn.setAttribute('type', 'button');
  closeBtn.setAttribute('aria-label', 'Close');
  const title = text('span', 'ala-bar-title', 'Toplist');
  head.append(title, closeBtn);
  const scroll = doc.createElement('div');
  scroll.className = 'ala-modal-body';
  const table = doc.createElement('table');
  table.className = 'ala-table';
  scroll.append(table);
  const tip = doc.createElement('div');
  tip.className = 'ala-card ala-tooltip';
  tip.id = 'ala-toplist-tip';
  tip.setAttribute('role', 'tooltip');
  dialog.append(head, scroll, tip);
  backdrop.append(dialog);

  const showTip = (target: HTMLElement, full: string) => {
    tip.textContent = full;
    tip.classList.add('ala-show');
    target.setAttribute('aria-describedby', tip.id);
    const r = target.getBoundingClientRect();
    const view = doc.defaultView;
    const w = view?.innerWidth ?? 1024;
    const h = view?.innerHeight ?? 768;
    const left = Math.max(8, Math.min(r.left, w - tip.offsetWidth - 8));
    const below = r.bottom + 4;
    const top = below + tip.offsetHeight > h - 8 ? Math.max(8, r.top - tip.offsetHeight - 4) : below;
    tip.style.left = `${left}px`;
    tip.style.top = `${top}px`;
  };
  const hideTip = () => tip.classList.remove('ala-show');
  scroll.addEventListener('scroll', hideTip);

  const render = () => {
    hideTip();
    table.textContent = '';
    const tr = doc.createElement('tr');
    for (const c of COLUMNS) {
      const th = doc.createElement('th');
      th.setAttribute('scope', 'col');
      if (c.numeric) th.className = 'ala-num';
      const active = sort.key === c.key;
      th.setAttribute('aria-sort', active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none');
      const b = text('button', 'ala-sort', c.label);
      b.append(text('span', active ? 'ala-arrow' : 'ala-arrow ala-arrow-idle', active ? (sort.dir === 'asc' ? '▲' : '▼') : '↕'));
      b.setAttribute('type', 'button');
      b.addEventListener('click', () => {
        sort = nextSort(sort, c.key);
        render();
        table.querySelector<HTMLElement>(`th:nth-child(${COLUMNS.indexOf(c) + 1}) button`)?.focus();
      });
      th.append(b);
      tr.append(th);
    }
    const thead = doc.createElement('thead');
    thead.append(tr);
    const tbody = doc.createElement('tbody');
    const hidden = rows.filter((r) => r.mode === 'hide').length;
    const shown = rows.length - hidden;
    title.textContent = `Toplist · ${shown} ${shown === 1 ? 'repo' : 'repos'}${hidden ? ` (${hidden} hidden)` : ''}`;
    if (!shown) {
      const row = doc.createElement('tr');
      const td = doc.createElement('td');
      td.colSpan = COLUMNS.length;
      td.className = 'ala-empty';
      td.append(`All ${hidden} ${hidden === 1 ? 'repo is' : 'repos are'} hidden by your entry hiding rules. `);
      if (openSettings) {
        const a = text('a', '', 'Open settings') as HTMLAnchorElement;
        a.href = '#';
        a.addEventListener('click', (e) => { e.preventDefault(); openSettings(); });
        td.append(a);
      }
      row.append(td);
      tbody.append(row);
    }
    for (const r of sortRows(rows, sort)) {
      if (r.mode === 'hide') continue;
      const row = doc.createElement('tr');
      if (r.mode === 'dim') row.className = 'ala-dimmed';
      const cell = (content: string | Node, cls = '') => {
        const td = doc.createElement('td');
        if (cls) td.className = cls;
        td.append(content);
        row.append(td);
      };
      const a = text('a', '', r.key) as HTMLAnchorElement;
      a.href = r.url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      const repoCell = doc.createElement('span');
      repoCell.className = 'ala-repo';
      repoCell.append(a);
      if (hooks.locate) {
        const can = hooks.canLocate?.(r.key) ?? true;
        const loc = text('button', 'ala-locate', 'Locate') as HTMLButtonElement;
        loc.setAttribute('type', 'button');
        loc.setAttribute('aria-label', `Show ${r.key} on the page`);
        loc.disabled = !can;
        if (!can) loc.title = 'This entry is hidden on the page by your hiding rules.';
        loc.addEventListener('click', () => {
          close();
          hooks.locate!(r.key);
        });
        repoCell.append(loc);
      }
      cell(repoCell);
      const desc = r.description ? truncateWords(r.description, 10) : '–';
      if (r.description && desc !== r.description) {
        const full = r.description;
        const span = text('span', 'ala-truncated', desc);
        span.tabIndex = 0;
        span.addEventListener('mouseenter', () => showTip(span, full));
        span.addEventListener('focus', () => showTip(span, full));
        span.addEventListener('mouseleave', hideTip);
        span.addEventListener('blur', hideTip);
        cell(span, 'ala-desc');
      } else cell(desc, 'ala-desc');
      const n = (v: number | null) => (v == null ? '–' : v.toLocaleString('en-US'));
      cell(n(r.stars), 'ala-num');
      cell(r.lastCommit && r.lastCommitDays != null
        ? ageText(r.lastCommitDays, r.lastCommit)
        : '–');
      const label = r.analyzed ? r.health[0]!.toUpperCase() + r.health.slice(1) : 'Not fetched';
      const pill = text('span', `ala-pill ala-${r.health}`, `${r.analyzed ? HEALTH_ICON[r.health] : '?'} ${label}`);
      cell(pill);
      cell(n(r.openIssues), 'ala-num');
      cell(n(r.openPRs), 'ala-num');
      cell(r.release && r.releaseDays != null
        ? ageText(r.releaseDays, r.release.publishedAt, `, ${r.release.tag}`)
        : '–');
      tbody.append(row);
    }
    table.append(thead, tbody);
  };

  const close = () => {
    doc.documentElement.classList.remove(SCROLL_LOCK);
    if (!backdrop.isConnected) return;
    backdrop.remove();
    if (opener?.isConnected) opener.focus();
  };
  closeBtn.addEventListener('click', close);
  backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(); });
  dialog.addEventListener('keydown', (e) => {
    const k = e as KeyboardEvent;
    if (k.key === 'Escape') {
      e.stopPropagation();
      close();
    } else if (k.key === 'Tab') {
      const items = [...dialog.querySelectorAll<HTMLElement>(FOCUSABLE)];
      if (!items.length) return;
      const first = items[0]!;
      const last = items[items.length - 1]!;
      const active = doc.activeElement;
      if (k.shiftKey && (active === first || active === dialog)) {
        e.preventDefault();
        last.focus();
      } else if (!k.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  render();
  doc.body.append(backdrop);
  doc.documentElement.classList.add(SCROLL_LOCK);
  dialog.focus();
  return {
    update(next) {
      rows = next;
      render();
      if (!dialog.contains(doc.activeElement)) dialog.focus();
    },
    setOpener(el) { opener = el; },
    isOpen: () => backdrop.isConnected,
    close,
  };
}
