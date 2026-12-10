import { expect, it } from 'vitest';
import config from '../wxt.config';

it('REQ-02: the manifest declares an action so the toolbar click fires', () => {
  const m = (config as { manifest: Record<string, unknown> }).manifest;
  expect(m.action).toBeDefined();
});

it('Firefox declares the token and repo links it sends to GitHub, and needs built-in consent (140+)', () => {
  const m = (config as { manifest: { browser_specific_settings: { gecko: Record<string, any>; gecko_android: Record<string, any> } } }).manifest;
  const gecko = m.browser_specific_settings.gecko;
  expect(gecko.strict_min_version).toBe('140.0');
  expect(m.browser_specific_settings.gecko_android.strict_min_version).toBe('142.0');
  expect(gecko.data_collection_permissions.required).toEqual(['authenticationInfo', 'websiteContent']);
});

it('INV-2: the only host permission is api.github.com', () => {
  const m = (config as { manifest: { host_permissions: string[] } }).manifest;
  expect(m.host_permissions).toEqual(['https://api.github.com/*']);
});
