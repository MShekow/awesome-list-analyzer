import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { expect, test } from '@playwright/test';

for (const target of ['chrome-mv3', 'firefox-mv3']) {
  test(`MAN-1: built ${target} manifest`, () => {
    const file = resolve(import.meta.dirname, '../../.output', target, 'manifest.json');
    const m = JSON.parse(readFileSync(file, 'utf8'));
    expect([...m.permissions].sort()).toEqual(['activeTab', 'scripting', 'storage']);
    expect(m.host_permissions).toEqual(['https://api.github.com/*']);
    for (const cs of m.content_scripts) expect(cs.matches).toEqual(['https://github.com/*']);
    expect(m.content_scripts.length).toBeGreaterThan(0);
    const icons = [...Object.values(m.icons ?? {}), ...Object.values(m.action?.default_icon ?? {})] as string[];
    expect(icons.length).toBeGreaterThan(0);
    for (const icon of icons) expect(existsSync(resolve(dirname(file), icon)), icon).toBe(true);
  });
}
