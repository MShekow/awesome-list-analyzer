import { browser } from 'wxt/browser';
import { createBackgroundHandlers } from '../lib/background';
import { fetchContributors, runAnalysis } from '../lib/github';
import { readSettings } from '../lib/settings';

export default defineBackground(() => {
  const h = createBackgroundHandlers({
    extensionId: browser.runtime.id,
    openOptionsPage: () => browser.runtime.openOptionsPage(),
    sendToTab: (tabId, m) => browser.tabs.sendMessage(tabId, m),
    injectScript: (tabId) =>
      browser.scripting.executeScript({ target: { tabId }, files: ['/content-scripts/inject.js'] }),
    readSettings,
    fetchContributors,
    runAnalysis,
  });

  const action = (browser as any).action ?? (browser as any).browserAction;
  action?.onClicked.addListener(h.onActionClicked);
  browser.runtime.onMessage.addListener(h.onMessage as any);
  browser.runtime.onConnect.addListener(h.onConnect as any);
});
