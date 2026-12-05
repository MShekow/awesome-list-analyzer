import { expect, it } from 'vitest';
import config from '../wxt.config';

it('REQ-02: the manifest declares an action so the toolbar click fires', () => {
  const m = (config as { manifest: Record<string, unknown> }).manifest;
  expect(m.action).toBeDefined();
});

it('INV-2: the only host permission is api.github.com', () => {
  const m = (config as { manifest: { host_permissions: string[] } }).manifest;
  expect(m.host_permissions).toEqual(['https://api.github.com/*']);
});
