import { browser } from 'wxt/browser';
import { runOnPage } from '../lib/page';
import type { RuntimeMessage } from '../lib/messages';

export default defineContentScript({
  matches: ['https://github.com/*'],
  main() {
    browser.runtime.onMessage.addListener((m: RuntimeMessage) => {
      if (m?.type === 'run') runOnPage();
    });
  },
});
