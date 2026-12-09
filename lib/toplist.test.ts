import { beforeEach, describe, expect, it } from 'vitest';
import { buildRows, nextSort, openToplist, SCROLL_LOCK, sortRows, type ToplistRow } from './toplist';
import { DEFAULT_SETTINGS, type HealthSignals, type RepoResult } from './messages';

const ok = (key: string, stars: number, extra: Partial<HealthSignals> = {}): RepoResult => ({
  key, status: 'ok',
  signals: {
    resolved: key, archived: false, lastCommit: '2026-12-01T00:00:00Z', stars, openIssues: 1, openPRs: 2,
    latestRelease: null, ...extra,
  },
});
const failed = (key: string): RepoResult => ({ key, status: 'unknown', reason: 'network' });
const NOW = new Date('2026-12-09T00:00:00Z');
const rows = (rs: RepoResult[]) => buildRows(rs, DEFAULT_SETTINGS, NOW);
const keys = (r: ToplistRow[]) => r.map((x) => x.key);

describe('sortRows', () => {
  const data = rows([ok('b/b', 50), ok('a/a', 50), ok('c/c', 900), failed('z/z'), ok('d/d', 10, { lastCommit: null })]);

  it('TL-2: default is stars descending, ties by repo name, unfetched last', () => {
    expect(keys(sortRows(data, { key: 'stars', dir: 'desc' }))).toEqual(['c/c', 'a/a', 'b/b', 'd/d', 'z/z']);
  });

  it('TL-3: ascending reverses the primary order but unfetched stay last', () => {
    expect(keys(sortRows(data, { key: 'stars', dir: 'asc' }))).toEqual(['d/d', 'a/a', 'b/b', 'c/c', 'z/z']);
  });

  it('TL-3: a clicked column is primary, ties break on stars then name', () => {
    expect(keys(sortRows(data, { key: 'openIssues', dir: 'asc' }))).toEqual(['c/c', 'a/a', 'b/b', 'd/d', 'z/z']);
  });

  it('TL-4: missing values sort after present ones in both directions', () => {
    for (const dir of ['asc', 'desc'] as const) {
      const out = keys(sortRows(data, { key: 'lastCommit', dir }));
      expect(out.slice(-2)).toEqual(['d/d', 'z/z']);
    }
  });

  it('sorts dates by calendar day so same-day commits tie and fall back to stars', () => {
    const d = rows([
      ok('a/a', 10, { lastCommit: '2026-12-09T08:00:00Z' }),
      ok('b/b', 900, { lastCommit: '2026-12-09T01:00:00Z' }),
      ok('c/c', 500, { lastCommit: '2026-12-09T20:00:00Z' }),
      ok('d/d', 5000, { lastCommit: '2026-12-01T20:00:00Z' }),
    ]);
    expect(keys(sortRows(d, { key: 'lastCommit', dir: 'desc' }))).toEqual(['b/b', 'c/c', 'a/a', 'd/d']);
    expect(keys(sortRows(d, { key: 'lastCommit', dir: 'asc' }))).toEqual(['d/d', 'b/b', 'c/c', 'a/a']);
  });

  it('sorts health by severity and repo alphabetically', () => {
    const h = rows([ok('x/x', 1, { archived: true }), ok('y/y', 1)]);
    expect(keys(sortRows(h, { key: 'health', dir: 'asc' }))).toEqual(['y/y', 'x/x']);
    expect(keys(sortRows(h, { key: 'repo', dir: 'desc' }))).toEqual(['y/y', 'x/x']);
  });

  it('does not mutate its input', () => {
    const copy = [...data];
    sortRows(data, { key: 'repo', dir: 'asc' });
    expect(data).toEqual(copy);
  });
});

describe('nextSort', () => {
  it('toggles direction on the same column and picks a sensible start on a new one', () => {
    expect(nextSort({ key: 'stars', dir: 'desc' }, 'stars')).toEqual({ key: 'stars', dir: 'asc' });
    expect(nextSort({ key: 'stars', dir: 'desc' }, 'repo')).toEqual({ key: 'repo', dir: 'asc' });
    expect(nextSort({ key: 'repo', dir: 'asc' }, 'openPRs')).toEqual({ key: 'openPRs', dir: 'desc' });
  });
});

describe('openToplist', () => {
  beforeEach(() => { document.body.innerHTML = '<button id="o">open</button>'; });
  const names = () => [...document.querySelectorAll('.ala-table tbody tr td:first-child')].map((t) => t.textContent);

  it('TL-2: opens an accessible dialog with one row per repo', () => {
    openToplist(document, rows([ok('a/a', 1), failed('b/b')]));
    expect(document.querySelector('[role="dialog"][aria-modal="true"]')).not.toBeNull();
    expect(names()).toEqual(['a/a', 'b/b']);
    expect(document.querySelector('.ala-table a')?.getAttribute('href')).toBe('https://github.com/a/a');
  });

  it('TL-3: clicking a header sorts and sets aria-sort', () => {
    openToplist(document, rows([ok('b/b', 1), ok('a/a', 2)]));
    expect(document.querySelector('th[aria-sort="descending"]')?.textContent).toContain('Stars');
    document.querySelector<HTMLElement>('th button')!.click();
    expect(names()).toEqual(['a/a', 'b/b']);
    expect(document.querySelector('th[aria-sort="ascending"]')?.textContent).toContain('Repo');
    document.querySelector<HTMLElement>('th button')!.click();
    expect(names()).toEqual(['b/b', 'a/a']);
  });

  it('TL-6: close button, backdrop and Escape close it and refocus the opener', () => {
    const opener = document.getElementById('o')!;
    for (const how of ['button', 'backdrop', 'escape']) {
      openToplist(document, rows([ok('a/a', 1)]), opener);
      if (how === 'button') document.querySelector<HTMLElement>('.ala-modal-close')!.click();
      if (how === 'backdrop') document.querySelector<HTMLElement>('.ala-modal-backdrop')!.click();
      if (how === 'escape') {
        document.querySelector('.ala-modal')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      }
      expect(document.querySelector('.ala-modal-backdrop')).toBeNull();
      expect(document.activeElement).toBe(opener);
    }
  });

  it('shows columns in the agreed order and last commit as days then date', () => {
    openToplist(document, rows([ok('a/a', 1234, { lastCommit: '2026-12-04T00:00:00Z' })]));
    expect([...document.querySelectorAll('th')].map((t) => t.textContent?.replace(/\s*[▲▼↕]/, ''))).toEqual(
      ['Repo', 'Description', 'Stars', 'Last commit', 'Health', 'Open issues', 'Open PRs', 'Latest release'],
    );
    const cells = [...document.querySelectorAll('tbody td')].map((t) => t.textContent);
    expect(cells.slice(0, 5)).toEqual(['a/a', '–', '1,234', '5 days (2026-12-04)', '✓ Healthy']);
  });

  it('shows the description from the page entry, or a dash', () => {
    const d = new Map([['a/a', 'A fast thing.']]);
    openToplist(document, buildRows([ok('a/a', 1), ok('b/b', 1)], DEFAULT_SETTINGS, NOW, d));
    expect([...document.querySelectorAll('td.ala-desc')].map((t) => t.textContent)).toEqual(['A fast thing.', '–']);
  });

  it('shows the latest release as days, date and tag', () => {
    const latestRelease = { tag: 'v1.2.0', publishedAt: '2026-12-08T00:00:00Z' };
    openToplist(document, rows([ok('a/a', 1, { latestRelease }), ok('b/b', 1)]));
    const cells = [...document.querySelectorAll('tbody tr')].map((r) => r.children[7]!.textContent);
    expect(cells).toEqual(['1 day (2026-12-08, v1.2.0)', '–']);
  });

  it('hides and dims rows by the hiding rules only when the setting is on', () => {
    const data = [ok('old/old', 1, { archived: true }), ok('new/new', 1), ok('mid/mid', 1, { lastCommit: '2026-05-01T00:00:00Z' })];
    const hiding = { ...DEFAULT_SETTINGS.hiding, health: { mode: 'hide' as const, from: 'dead' as const } };
    const on = { ...DEFAULT_SETTINGS, hiding, hidingAppliesToToplist: true };
    openToplist(document, buildRows(data, DEFAULT_SETTINGS, NOW));
    expect(names().sort()).toEqual(['mid/mid', 'new/new', 'old/old']);
    document.body.innerHTML = '';
    openToplist(document, buildRows(data, { ...on, hiding }, NOW));
    expect(names().sort()).toEqual(['mid/mid', 'new/new']);
    document.body.innerHTML = '';
    const dim = { ...on, hiding: { ...hiding, health: { mode: 'dim' as const, from: 'aging' as const } } };
    openToplist(document, buildRows(data, dim, NOW));
    expect(document.querySelectorAll('tbody tr.ala-dimmed')).toHaveLength(2);
  });

  it('shows the count in the title and an empty state with a settings link when everything is hidden', () => {
    const hide = { ...DEFAULT_SETTINGS, hidingAppliesToToplist: true, hiding: { ...DEFAULT_SETTINGS.hiding, health: { mode: 'hide' as const, from: 'aging' as const } } };
    let opened = 0;
    openToplist(document, buildRows([ok('a/a', 1, { archived: true }), ok('b/b', 1, { archived: true })], hide, NOW), undefined, { openSettings: () => opened++ });
    expect(document.querySelector('.ala-bar-title')?.textContent).toBe('Toplist · 0 repos (2 hidden)');
    expect(document.querySelector('td.ala-empty')?.textContent).toContain('All 2 repos are hidden');
    document.querySelector<HTMLElement>('td.ala-empty a')!.click();
    expect(opened).toBe(1);
  });

  it('reports the shown count and right-aligns numeric headers', () => {
    openToplist(document, rows([ok('a/a', 1), ok('b/b', 1)]));
    expect(document.querySelector('.ala-bar-title')?.textContent).toBe('Toplist · 2 repos');
    expect([...document.querySelectorAll('th.ala-num')].map((t) => t.textContent?.replace(/\s*[▲▼↕]/, ''))).toEqual(['Stars', 'Open issues', 'Open PRs']);
  });

  it('marks idle columns with a sort hint and the active one with an arrow', () => {
    openToplist(document, rows([ok('a/a', 1)]));
    expect(document.querySelectorAll('.ala-arrow-idle')).toHaveLength(7);
    expect(document.querySelector('th[aria-sort="descending"] .ala-arrow')?.textContent).toBe('▼');
  });

  it('locates an entry: closes the modal and calls back; disabled when the entry cannot be shown', () => {
    const located: string[] = [];
    openToplist(document, rows([ok('a/a', 2), ok('b/b', 1)]), undefined, {
      canLocate: (k) => k !== 'b/b',
      locate: (k) => located.push(k),
    });
    const [first, second] = [...document.querySelectorAll<HTMLButtonElement>('.ala-locate')];
    expect(second!.disabled).toBe(true);
    first!.click();
    expect(located).toEqual(['a/a']);
    expect(document.querySelector('.ala-modal-backdrop')).toBeNull();
  });

  it('locks page scrolling while open and releases it on close', () => {
    const t = openToplist(document, rows([ok('a/a', 1)]));
    expect(document.documentElement.classList.contains(SCROLL_LOCK)).toBe(true);
    t.close();
    expect(document.documentElement.classList.contains(SCROLL_LOCK)).toBe(false);
  });

  it('keeps Tab focus inside the dialog', () => {
    openToplist(document, rows([ok('a/a', 1)]));
    const items = [...document.querySelectorAll<HTMLElement>('.ala-modal button, .ala-modal a[href]')];
    const first = items[0]!;
    const last = items[items.length - 1]!;
    const dialog = document.querySelector<HTMLElement>('.ala-modal')!;
    last.focus();
    const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    last.dispatchEvent(tab);
    expect(tab.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(first);
    dialog.focus();
    const back = new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true });
    dialog.dispatchEvent(back);
    expect(document.activeElement).toBe(last);
  });

  it('condenses long descriptions to 10 words and keeps the full text as a tooltip', () => {
    const full = 'one two three four five six seven eight nine ten eleven twelve';
    openToplist(document, buildRows([ok('a/a', 1)], DEFAULT_SETTINGS, NOW, new Map([['a/a', full]])));
    const td = document.querySelector('td.ala-desc')!;
    expect(td.textContent).toBe('one two three four five six seven eight nine ten…');
    expect(td.querySelector('[title]')).toBeNull();
    const tip = document.querySelector('[role="tooltip"]')!;
    expect(tip.classList.contains('ala-show')).toBe(false);
    const span = td.querySelector<HTMLElement>('.ala-truncated')!;
    span.dispatchEvent(new Event('focus'));
    expect(tip.textContent).toBe(full);
    expect(tip.classList.contains('ala-show')).toBe(true);
    expect(span.getAttribute('aria-describedby')).toBe(tip.id);
    span.dispatchEvent(new Event('blur'));
    expect(tip.classList.contains('ala-show')).toBe(false);
  });

  it('update re-renders with new rows', () => {
    const t = openToplist(document, rows([ok('a/a', 1)]));
    t.update(rows([ok('n/n', 1)]));
    expect(names()).toEqual(['n/n']);
  });
});
