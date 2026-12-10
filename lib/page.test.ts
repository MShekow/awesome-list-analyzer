import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type Listener = (m: any) => void;
const h = vi.hoisted(() => ({
  sent: [] as any[],
  onMessage: [] as Array<(m: any) => void>,
  store: {} as Record<string, unknown>,
  changed: [] as Array<(c: any, a: string) => void>,
  sendMessage: vi.fn(async (_m: any) => ({ count: 7 })),
}));

vi.mock('wxt/browser', () => ({
  browser: {
    runtime: {
      sendMessage: (m: any) => h.sendMessage(m),
      connect: () => ({
        postMessage: (m: any) => h.sent.push(m),
        disconnect: () => {},
        onMessage: { addListener: (l: Listener) => h.onMessage.push(l) },
        onDisconnect: { addListener: () => {} },
      }),
    },
    storage: {
      onChanged: { addListener: (l: any) => h.changed.push(l) },
      local: {
        get: async (k: string) => ({ [k]: h.store[k] }),
        set: async (o: Record<string, unknown>) => Object.assign(h.store, o),
      },
    },
  },
}));

import { runOnPage } from './page';
import { injectButton, isAwesomeRepoPage } from './button';
import { readSettings, writeSettings } from './settings';

const html = readFileSync(resolve(process.cwd(), 'tests/fixtures/readme.html'), 'utf8');
const loc = { hostname: 'github.com' } as Location;
const awesome = { pathname: '/sindresorhus/awesome' };
const signals = (resolved: string) => ({
  status: 'ok' as const,
  key: resolved,
  signals: {
    resolved, archived: false, lastCommit: new Date().toISOString(), stars: 5,
    openIssues: 0, openPRs: 0, latestRelease: null,
  },
});
const HIDING0 = { health: { mode: 'show', from: 'aging' }, popularity: { mode: 'show', upTo: 1 }, notAnalyzed: { mode: 'show' } };
const hid = (o: any) => ({ ...HIDING0, ...o });
const DEFAULT = { version: 1, health: { healthyMaxDays: 89, agingMaxDays: 270 }, popularity: { thresholds: [100, 1000, 10000, 50000] }, showStarCounts: false, hiding: HIDING0 };
const emit = (m: any) => h.onMessage.forEach((l) => l(m));
const originals = () => [...document.querySelectorAll('a:not([data-ala])')].map((a) => a.outerHTML);

beforeEach(() => {
  document.documentElement.innerHTML = html;
  h.sent.length = 0;
  h.onMessage.length = 0;
  for (const k of Object.keys(h.store)) delete h.store[k];
});

describe('runOnPage', () => {
  afterEach(() => emit({ type: 'end', durationMs: 0, rateLimited: false }));

  it('REQ-07: one start entry per repo, a marker per occurrence; INV-3 originals kept', () => {
    const before = originals();
    runOnPage(document, loc);
    expect(h.sent).toEqual([{ type: 'start', repos: ['foo/bar'] }]);
    emit({ type: 'results', items: [signals('foo/bar')] });
    const marks = [...document.querySelectorAll('[data-ala]')].filter((n) => n.getAttribute('data-ala') === 'ok');
    expect(marks).toHaveLength(3);
    expect(originals()).toEqual(before);
  });

  it('REQ-25: a re-run leaves one marker per link', () => {
    runOnPage(document, loc);
    emit({ type: 'results', items: [signals('foo/bar')] });
    emit({ type: 'end', durationMs: 1, rateLimited: false });
    h.onMessage.length = 0;
    runOnPage(document, loc);
    emit({ type: 'results', items: [signals('foo/bar')] });
    expect(document.querySelectorAll('[data-ala="ok"]')).toHaveLength(3);
    expect(document.querySelectorAll('[data-ala="status"]')).toHaveLength(1);
  });

  it('REQ-26: no repo links shows the message and sends nothing', () => {
    document.body.innerHTML = '<a href="https://example.com">x</a>';
    runOnPage(document, loc);
    expect(document.body.textContent).toContain('No GitHub repos found');
    expect(h.sent).toEqual([]);
  });

  it('REQ-04: a no-token error shows a message with a settings link', () => {
    runOnPage(document, loc);
    emit({ type: 'error', kind: 'no-token' });
    expect(document.querySelector('[data-ala="status"] a')?.textContent).toBe('Open settings');
  });

  it('REQ-24: a bad-token error keeps markers already shown and links to settings', () => {
    runOnPage(document, loc);
    emit({ type: 'results', items: [signals('foo/bar')] });
    emit({ type: 'error', kind: 'bad-token' });
    expect(document.querySelectorAll('[data-ala="ok"]')).toHaveLength(3);
    expect(document.querySelector('[data-ala="status"] a')).not.toBeNull();
  });

  it('TL-1/TL-2/TL-5: Toplist button appears only after completion, opens the modal, and a new run removes both', () => {
    runOnPage(document, loc);
    emit({ type: 'results', items: [signals('foo/bar')] });
    expect(document.querySelector('[data-ala="toplist-button"]')).toBeNull();
    emit({ type: 'end', durationMs: 1, rateLimited: false });
    document.querySelector<HTMLElement>('[data-ala="toplist-button"]')!.click();
    expect(document.querySelector('[role="dialog"] .ala-table')?.textContent).toContain('foo/bar');
    h.onMessage.length = 0;
    runOnPage(document, loc);
    expect(document.querySelector('[data-ala="toplist-button"]')).toBeNull();
    expect(document.querySelector('[role="dialog"]')).toBeNull();
  });

  it('TL-2: a settings change with the modal open re-renders the table and keeps the opener', () => {
    runOnPage(document, loc);
    emit({ type: 'results', items: [signals('foo/bar')] });
    emit({ type: 'end', durationMs: 1, rateLimited: false });
    document.querySelector<HTMLElement>('[data-ala="toplist-button"]')!.click();
    expect(document.querySelector('.ala-table tbody td:nth-child(5)')?.textContent).toBe('✓ Healthy');
    h.changed.forEach((l) => l({ 'ala:settings': { newValue: { health: { healthyMaxDays: -5, agingMaxDays: -5 } } } }, 'local'));
    expect(document.querySelector('.ala-table tbody td:nth-child(5)')?.textContent).toBe('✕ Dead');
    document.querySelector<HTMLElement>('.ala-modal-close')!.click();
    expect(document.activeElement).toBe(document.querySelector('[data-ala="toplist-button"]'));
  });

  it('the Toplist follows the hiding rules only when the setting is on', () => {
    runOnPage(document, loc);
    emit({ type: 'settings', settings: { ...DEFAULT, hidingAppliesToToplist: true, hiding: hid({ health: { mode: 'hide', from: 'dead' } }) } });
    emit({ type: 'results', items: [deadSignals('foo/bar')] });
    emit({ type: 'end', durationMs: 1, rateLimited: false });
    document.querySelector<HTMLElement>('[data-ala="toplist-button"]')!.click();
    expect(document.querySelector('.ala-table td.ala-empty')).not.toBeNull();
    h.changed.forEach((l) => l({ 'ala:settings': { newValue: { ...DEFAULT, hidingAppliesToToplist: false, hiding: hid({ health: { mode: 'hide', from: 'dead' } }) } } }, 'local'));
    expect(document.querySelector('.ala-table td.ala-empty')).toBeNull();
    expect(document.querySelectorAll('.ala-table tbody tr')).toHaveLength(1);
  });

  it('Toplist Locate scrolls to the entry, flashes it and a new run releases the scroll lock', () => {
    const scroll = vi.fn();
    (Element.prototype as any).scrollIntoView = scroll;
    runOnPage(document, loc);
    emit({ type: 'results', items: [signals('foo/bar')] });
    emit({ type: 'end', durationMs: 1, rateLimited: false });
    document.querySelector<HTMLElement>('[data-ala="toplist-button"]')!.click();
    expect(document.documentElement.classList.contains('ala-scroll-lock')).toBe(true);
    document.querySelector<HTMLElement>('.ala-locate')!.click();
    expect(scroll).toHaveBeenCalledTimes(1);
    expect(document.querySelector('a.ala-flash')).not.toBeNull();
    expect(document.documentElement.classList.contains('ala-scroll-lock')).toBe(false);
    document.querySelector<HTMLElement>('[data-ala="toplist-button"]')!.click();
    h.onMessage.length = 0;
    runOnPage(document, loc);
    expect(document.documentElement.classList.contains('ala-scroll-lock')).toBe(false);
  });

  it('REQ-09: progress shows "<done> / <total>"', () => {
    runOnPage(document, loc);
    emit({ type: 'progress', done: 0, total: 1 });
    expect(document.querySelector('[data-ala="status"]')?.textContent).toContain('0 / 1 repos');
    expect(document.querySelector('[data-ala="settings-link"]')?.textContent).toBe('Extension settings');
  });
});

const deadSignals = (resolved: string) => {
  const r = signals(resolved);
  r.signals.lastCommit = '2000-01-01T00:00:00Z';
  r.signals.stars = 5000;
  return r;
};
const barText = () => document.querySelector('[data-ala="status"]')!.textContent!;

describe('triage', () => {
  afterEach(() => emit({ type: 'end', durationMs: 0, rateLimited: false }));

  it('REQ-19/31: bar counts equal markers and shows duration', () => {
    runOnPage(document, loc);
    emit({ type: 'results', items: [deadSignals('foo/bar')] });
    emit({ type: 'end', durationMs: 1234, rateLimited: false });
    const dead = document.querySelectorAll('[data-ala="ok"]').length;
    expect(dead).toBe(3);
    expect(barText()).toContain('3 analyzed');
    expect(barText()).toContain('3 dead');
    expect(barText()).toContain('4 not analyzed');
    expect(document.querySelectorAll('[data-ala="not-analyzed"]')).toHaveLength(4);
    expect(barText()).toContain('Done in 1.2 s');
  });

  it('REQ-19: rate limit adds an amber line', () => {
    runOnPage(document, loc);
    emit({ type: 'end', durationMs: 2000, rateLimited: true });
    expect(barText()).toContain('Stopped after 2.0 s');
    expect(document.querySelector('[data-ala="warning"]')?.textContent).toContain('rate limit');
  });

  it('REQ-18: pills show icon and word, meaning from snapshot; one contributors request', async () => {
    h.sendMessage.mockClear();
    runOnPage(document, loc);
    emit({ type: 'settings', settings: { ...{ version: 1, health: { healthyMaxDays: 60, agingMaxDays: 150 }, popularity: { thresholds: [10, 50, 100, 500] }, showStarCounts: false, hiding: HIDING0 } } });
    emit({ type: 'results', items: [signals('foo/bar')] });
    const pills = [...document.querySelectorAll<HTMLElement>('[data-ala="pill"]')];
    expect(pills[0]!.textContent).toContain('✓ Healthy');
    expect(pills[0]!.textContent).toContain('Last commit within 60 days.');
    expect(pills[1]!.querySelector('.ala-pill-label')!.textContent).toBe('★');
    expect(pills[1]!.textContent).toContain('Fewer than 10 stars.');
    for (const p of pills) p.dispatchEvent(new Event('mouseenter'));
    await new Promise((r) => setTimeout(r, 0));
    expect(h.sendMessage.mock.calls.filter((c) => c[0].type === 'contributors')).toHaveLength(1);
    expect(pills[0]!.textContent).toContain('Contributors: 7');
  });

  it('REQ-04/REQ-14: star counts and thresholds re-render live without a new run', () => {
    runOnPage(document, loc);
    emit({ type: 'settings', settings: { ...DEFAULT } });
    emit({ type: 'results', items: [signals('foo/bar')] });
    const stars = () => document.querySelector('.ala-popularity .ala-pill-label')!.textContent;
    const before = document.querySelectorAll('[data-ala="ok"]').length;
    expect(stars()).toBe('★');
    h.changed.forEach((l) => l({ 'ala:settings': { newValue: { ...DEFAULT, showStarCounts: true } } }, 'local'));
    expect(stars()).toBe('★ (5)');
    h.changed.forEach((l) => l({ 'ala:settings': { newValue: { ...DEFAULT, showStarCounts: true, popularity: { thresholds: [1, 1000, 10000, 50000] } } } }, 'local'));
    expect(stars()).toBe('★★ (5)');
    expect(document.querySelectorAll('[data-ala="ok"]')).toHaveLength(before);
  });

  it('REQ-18: unknown pill gives the reason; not-analyzed explains', () => {
    runOnPage(document, loc);
    emit({ type: 'results', items: [{ key: 'foo/bar', status: 'unknown', reason: 'not-found' }] });
    expect(document.querySelector('[data-ala="unknown"]')?.textContent).toContain('? Unknown');
    expect(document.querySelector('[data-ala="unknown"]')?.textContent).toContain('private, deleted');
    expect(document.querySelector('[data-ala="not-analyzed"]')?.textContent).toContain('not point to a GitHub repo');
  });

  it('REQ-17/23/INV-3: hiding applies live, DOM keeps entries', () => {
    const before = document.querySelectorAll('li').length;
    runOnPage(document, loc);
    emit({ type: 'results', items: [deadSignals('foo/bar')] });
    const change = (hiding: any) => h.changed.forEach((l) => l({ 'ala:settings': { newValue: { hiding } } }, 'local'));
    change(hid({ health: { mode: 'hide', from: 'dead' } }));
    expect(document.querySelectorAll('li.ala-hidden')).toHaveLength(3);
    expect(document.querySelectorAll('li')).toHaveLength(before);
    change(hid({ health: { mode: 'dim', from: 'dead' } }));
    expect(document.querySelectorAll('li.ala-dimmed')).toHaveLength(3);
    expect(document.querySelectorAll('li.ala-hidden')).toHaveLength(0);
    change(hid({ popularity: { mode: 'hide', upTo: 3 } }));
    expect(document.querySelectorAll('li.ala-hidden')).toHaveLength(3);
    expect(h.sent).toHaveLength(1);
  });

  it('REQ-24: Settings link in progress, done, and no-repos states sends open-settings', () => {
    runOnPage(document, loc);
    const click = () => {
      h.sendMessage.mockClear();
      document.querySelector<HTMLElement>('[data-ala="settings-link"]')!.click();
      expect(h.sendMessage).toHaveBeenCalledWith({ type: 'open-settings' });
    };
    click();
    emit({ type: 'end', durationMs: 1, rateLimited: false });
    click();
    document.body.innerHTML = '<a href="https://example.com">x</a>';
    runOnPage(document, loc);
    click();
  });

  it('REQ-20: not-analyzed links hide before results arrive, repo links stay', () => {
    document.body.innerHTML = `<article class="markdown-body"><ul>
      <li id="na"><a href="https://example.com/x">x</a></li>
      <li id="repo"><a href="https://github.com/live/one">r</a></li>
    </ul></article>`;
    runOnPage(document, loc);
    emit({ type: 'settings', settings: { ...DEFAULT, hiding: hid({ notAnalyzed: { mode: 'hide' } }) } });
    expect(document.querySelector('#na')!.classList.contains('ala-hidden')).toBe(true);
    expect(document.querySelector('#repo')!.classList.contains('ala-hidden')).toBe(false);
    expect(document.querySelectorAll('li')).toHaveLength(2);
  });

  it('REQ-20/INV-3: a non-repo link in a shared li is hidden alone and protects the li', () => {
    document.body.innerHTML = `<article class="markdown-body"><ul>
      <li id="mix"><a href="https://github.com/dead/one">d</a> <a href="https://example.com/x">x</a></li>
    </ul></article>`;
    runOnPage(document, loc);
    emit({ type: 'settings', settings: { ...DEFAULT, hiding: hid({ notAnalyzed: { mode: 'hide' } }) } });
    emit({ type: 'results', items: [deadSignals('dead/one')] });
    const hidden = (sel: string) => document.querySelector(sel)!.closest('.ala-hidden') != null;
    expect(hidden('#mix')).toBe(false);
    expect(hidden('a[href$="example.com/x"]')).toBe(true);
    expect(hidden('a[href$="dead/one"]')).toBe(false);
  });

  it('no-repos page: a previous run\'s hiding is not applied', () => {
    runOnPage(document, loc);
    emit({ type: 'settings', settings: { ...DEFAULT, hiding: hid({ notAnalyzed: { mode: 'hide' } }) } });
    emit({ type: 'end', durationMs: 0, rateLimited: false });
    document.body.innerHTML = '<ul><li id="na"><a href="https://example.com/x">x</a></li></ul>';
    runOnPage(document, loc);
    expect(document.querySelector('[data-ala="status"]')?.textContent).toContain('No GitHub repos found');
    expect(document.querySelectorAll('.ala-hidden')).toHaveLength(0);
  });

  it('nested and multi-link entries only affect the dead link, not live ones', () => {
    document.body.innerHTML = `<article class="markdown-body"><ul>
      <li id="parent"><a href="https://github.com/dead/parent">p</a>
        <ul><li id="child"><a href="https://github.com/live/child">c</a></li></ul></li>
      <li id="multi"><a href="https://github.com/dead/one">a</a> and <a href="https://github.com/live/two">b</a></li>
      <li id="plain"><a href="https://github.com/dead/plain">d</a></li>
    </ul></article>`;
    runOnPage(document, loc);
    emit({ type: 'settings', settings: { ...DEFAULT, hiding: hid({ health: { mode: 'hide', from: 'dead' } }) } });
    emit({ type: 'results', items: [deadSignals('dead/parent'), signals('live/child'), deadSignals('dead/one'), signals('live/two'), deadSignals('dead/plain')] });
    const hidden = (sel: string) => document.querySelector(sel)!.closest('.ala-hidden') != null;
    expect(hidden('#plain')).toBe(true);
    expect(hidden('#child')).toBe(false);
    expect(hidden('#parent')).toBe(false);
    expect(hidden('a[href$="dead/parent"]')).toBe(true);
    expect(hidden('a[href$="live/child"]')).toBe(false);
    expect(hidden('#multi')).toBe(false);
    expect(hidden('a[href$="dead/one"]')).toBe(true);
    expect(hidden('a[href$="live/two"]')).toBe(false);
  });

  it('unknown entries follow the not-analyzed rule only', () => {
    runOnPage(document, loc);
    emit({ type: 'settings', settings: { ...DEFAULT, hiding: hid({ health: { mode: 'hide', from: 'dead' } }) } });
    emit({ type: 'results', items: [{ key: 'foo/bar', status: 'unknown', reason: 'network' }] });
    expect(document.querySelectorAll('.ala-hidden, .ala-dimmed')).toHaveLength(0);
  });

  it('REQ-01: button goes into the current GitHub readme header slot', () => {
    document.documentElement.innerHTML =
      '<body><div class="readmeHeaderSlot__ABC123"></div><article class="markdown-body"><ul><li><a href="https://github.com/foo/bar">bar</a></li></ul></article></body>';
    const b = injectButton(document, awesome)!;
    expect(b.closest('[class*="readmeHeaderSlot"]')).not.toBeNull();
  });

  it('REQ-01: button injected once, starts a run, disabled while running', () => {
    document.documentElement.innerHTML = readFileSync(resolve(process.cwd(), 'tests/fixtures/readme-header.html'), 'utf8');
    const b = injectButton(document, awesome)!;
    expect(injectButton(document, awesome)).toBe(b);
    expect(document.querySelectorAll('button[data-ala="button"]')).toHaveLength(1);
    expect(b.title).toBe('');
    expect(document.getElementById('ala-button-tip')?.textContent).toContain('Analyze repo health');
    const lines = () => [...document.querySelectorAll('#ala-button-tip > span')].map((e) => e.className);
    expect(lines()).toEqual(['ala-card-title', 'ala-card-meaning']);
    b.click();
    expect(b.disabled).toBe(true);
    expect(b.textContent).toBe('Analyzing (may take > 15 seconds)');
    expect(b.classList.contains('ala-running')).toBe(true);
    expect(b.firstElementChild!.className).toBe('ala-spinner');
    b.click();
    expect(h.sent).toHaveLength(1);
    emit({ type: 'end', durationMs: 0, rateLimited: false });
    expect(b.disabled).toBe(false);
    expect(b.textContent).toBe('Analyze');
    expect(b.classList.contains('ala-running')).toBe(false);
    expect(document.querySelector('button[data-ala="button"]')).toBe(b);
    expect(lines()).toEqual(['ala-card-title', 'ala-card-meaning']);
  });

  it('REQ-28: a mid-run settings change keeps the active snapshot; the next run uses the new values', () => {
    const snap = (healthy: number, aging: number) => ({
      version: 1, health: { healthyMaxDays: healthy, agingMaxDays: aging },
      popularity: { thresholds: [100, 1000, 10000, 50000] }, showStarCounts: false, hiding: HIDING0,
    });
    const pill = () => document.querySelector<HTMLElement>('[data-ala="pill"]')!.textContent!;
    const old = signals('foo/bar');
    old.signals.lastCommit = new Date(Date.now() - 60 * 86400_000).toISOString();

    runOnPage(document, loc);
    emit({ type: 'settings', settings: snap(89, 270) });
    h.store['ala:settings'] = snap(30, 90);
    h.changed.forEach((l) => l({ 'ala:settings': { newValue: snap(30, 90) } }, 'local'));
    emit({ type: 'results', items: [old] });
    expect(pill()).toContain('✓ Healthy');
    emit({ type: 'end', durationMs: 0, rateLimited: false });

    h.onMessage.length = 0;
    runOnPage(document, loc);
    emit({ type: 'settings', settings: snap(30, 90) });
    emit({ type: 'results', items: [old] });
    expect(pill()).not.toContain('✓ Healthy');
    expect(document.querySelector('[data-ala="pill"]')!.className).toContain('ala-aging');
  });

  it('REQ-04: star counts shown when enabled', () => {
    runOnPage(document, loc);
    emit({ type: 'settings', settings: { ...DEFAULT, showStarCounts: true } });
    const r = signals('foo/bar');
    r.signals.stars = 3200;
    emit({ type: 'results', items: [r] });
    const pp = document.querySelectorAll<HTMLElement>('[data-ala="pill"]')[1]!;
    expect(pp.querySelector('.ala-pill-label')!.textContent).toBe('★★★ (3k)');
    expect(pp.textContent).toContain('1,000 to 9,999 stars.');
  });

  it('button only on repos whose name starts with "awesome"', () => {
    document.documentElement.innerHTML = readFileSync(resolve(process.cwd(), 'tests/fixtures/readme-header.html'), 'utf8');
    for (const pathname of ['/foo/bar', '/sindresorhus', '/', '/awesome/foo', '/foo/my-awesome-list']) {
      expect(injectButton(document, { pathname })).toBeNull();
    }
    expect(document.querySelector('button[data-ala="button"]')).toBeNull();
    for (const pathname of ['/sindresorhus/awesome', '/foo/Awesome-Python', '/foo/awesome-x/blob/main/README.md']) {
      expect(isAwesomeRepoPage({ pathname })).toBe(true);
    }
    expect(injectButton(document, awesome)).not.toBeNull();
    expect(injectButton(document, { pathname: '/foo/bar' })).toBeNull();
    expect(document.querySelector('button[data-ala="button"]')).toBeNull();
    expect(document.querySelector('.ala-tip')).toBeNull();
  });

  it('REQ-01: no README, no button', () => {
    expect(injectButton(document, awesome)).toBeNull();
  });
});

describe('settings', () => {
  it('REQ-27/INV-2: the PAT is saved to and cleared from storage.local', async () => {
    await writeSettings({ pat: 'ghp_x' });
    expect((await readSettings()).pat).toBe('ghp_x');
    expect(h.store['ala:settings']).toMatchObject({ pat: 'ghp_x' });
    await writeSettings({ pat: null });
    expect((await readSettings()).pat).toBeNull();
  });
});
