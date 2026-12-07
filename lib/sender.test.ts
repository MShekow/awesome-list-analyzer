import { describe, expect, it } from 'vitest';
import { isContentScriptSender } from './sender';

describe('isContentScriptSender', () => {
  it('accepts this extension\'s content script', () => {
    expect(isContentScriptSender({ id: 'me', tab: { id: 1 } }, 'me')).toBe(true);
  });
  it('rejects other extensions, missing tab, missing sender and missing own id', () => {
    expect(isContentScriptSender({ id: 'other', tab: { id: 1 } }, 'me')).toBe(false);
    expect(isContentScriptSender({ id: 'me' }, 'me')).toBe(false);
    expect(isContentScriptSender(undefined, 'me')).toBe(false);
    expect(isContentScriptSender({ id: undefined, tab: {} }, undefined)).toBe(false);
  });
});
