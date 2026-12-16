import { resolve } from 'node:path';
import { chromium, test as base, type BrowserContext } from '@playwright/test';

export const EXTENSION_PATH = resolve(import.meta.dirname, '../../.output/chrome-mv3');

type Fixtures = {
  context: BrowserContext;
  extensionId: string;
};

type WorkerFixtures = {
  token: string;
};

export const test = base.extend<Fixtures, WorkerFixtures>({
  token: [
    async ({}, use) => {
      const token = process.env.GITHUB_TOKEN;
      if (!token) throw new Error('GITHUB_TOKEN is not set. The E2E tests need a GitHub token to call api.github.com.');
      await use(token);
    },
    { scope: 'worker' },
  ],
  context: async ({}, use) => {
    const context = await chromium.launchPersistentContext('', {
      channel: 'chromium',
      args: [`--disable-extensions-except=${EXTENSION_PATH}`, `--load-extension=${EXTENSION_PATH}`],
    });
    await use(context);
    await context.close();
  },
  extensionId: async ({ context }, use) => {
    let [worker] = context.serviceWorkers();
    worker ??= await context.waitForEvent('serviceworker');
    await use(new URL(worker.url()).host);
  },
});

export const { expect } = test;
