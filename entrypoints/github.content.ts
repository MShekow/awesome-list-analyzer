import { browser } from 'wxt/browser';
import { injectButton } from '../lib/button';
import { runOnPage } from '../lib/page';
import type { RuntimeMessage } from '../lib/messages';

export default defineContentScript({
  matches: ['https://github.com/*'],
  main() {
    browser.runtime.onMessage.addListener((m: RuntimeMessage) => {
      if (m?.type === 'run') runOnPage();
    });
    injectButton();
    document.addEventListener('turbo:render', () => injectButton());
    document.addEventListener('turbo:load', () => injectButton());
    new MutationObserver(() => injectButton()).observe(document.documentElement, { childList: true, subtree: true });
  },
});
