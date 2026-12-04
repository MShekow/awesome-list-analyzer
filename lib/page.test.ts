import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type Listener = (m: any) => void;
const h = vi.hoisted(() => ({
  sent: [] as any[],
  onMessage: [] as Array<(m: any) => void>,
  store: {} as Record<string, unknown>,
}));

vi.mock('wxt/browser', () => ({
  browser: {
    runtime: {
      sendMessage: vi.fn(),
      connect: () => ({
        postMessage: (m: any) => h.sent.push(m),
        disconnect: () => {},
        onMessage: { addListener: (l: Listener) => h.onMessage.push(l) },
        onDisconnect: { addListener: () => {} },
      }),
    },
    storage: {
      local: {
        get: async (k: string) => ({ [k]: h.store[k] }),
        set: async (o: Record<string, unknown>) => Object.assign(h.store, o),
      },
    },
  },
}));

import { runOnPage } from './page';
import { readSettings, writeSettings } from './settings';

const html = readFileSync(resolve(process.cwd(), 'tests/fixtures/readme.html'), 'utf8');
const loc = { hostname: 'github.com' } as Location;
const signals = (resolved: string) => ({
  status: 'ok' as const,
  key: resolved,
  signals: {
    resolved, archived: false, lastCommit: new Date().toISOString(), stars: 5,
    openIssues: 0, openPRs: 0, latestRelease: null,
  },
});
const emit = (m: any) => h.onMessage.forEach((l) => l(m));
const originals = () => [...document.querySelectorAll('a')].map((a) => a.outerHTML);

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

  it('REQ-09: progress shows "<done> / <total>"', () => {
    runOnPage(document, loc);
    emit({ type: 'progress', done: 0, total: 1 });
    expect(document.querySelector('[data-ala="status"]')?.textContent).toBe('0 / 1');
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
