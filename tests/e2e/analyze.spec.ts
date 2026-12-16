import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

const LIST_URL = 'https://github.com/Hack-with-Github/Awesome-Hacking';
const MIN_ANALYZED = 58;
const MIN_ROWS = 56;
const MAX_UNKNOWN_SHARE = 0.2;

test.describe.configure({ mode: 'serial' });

async function clickAnalyze(page: Page) {
  await page.goto(LIST_URL);
  const button = page.locator('button[data-ala="button"]');
  await expect(button).toBeVisible();
  await expect(button).toBeEnabled();
  await button.click();
}

const countOf = async (page: Page, cls: string) => {
  const text = await page.locator(`[data-ala="count"].${cls}`).innerText();
  return Number(/(\d+)/.exec(text)?.[1]);
};

test('E2E-1: no token shows an error', async ({ page }) => {
  await clickAnalyze(page);
  const bar = page.locator('[data-ala="status"]');
  await expect(bar).toHaveClass(/ala-error/);
  await expect(bar).toContainText('Add a GitHub token to analyze.');
});

test('E2E-2/3: analyze and toplist with a token', async ({ page, context, extensionId, token }) => {
  const options = await context.newPage();
  await options.goto(`chrome-extension://${extensionId}/options.html`);
  await options.locator('#pat').fill(token);
  await options.locator('#save').click();
  await expect(options.locator('#status')).toContainText('Saved');
  await options.close();

  await clickAnalyze(page);
  const title = page.locator('[data-ala="status"] .ala-bar-title');
  await expect(title).toContainText(/\d+ analyzed/, { timeout: 100_000 });
  const analyzed = Number(/(\d+)/.exec(await title.innerText())?.[1]);
  expect(analyzed).toBeGreaterThanOrEqual(MIN_ANALYZED);
  expect(await countOf(page, 'ala-unknown')).toBeLessThanOrEqual(analyzed * MAX_UNKNOWN_SHARE);
  await expect(page.locator('.ala-popularity').first()).toBeVisible();

  await page.locator('[data-ala="toplist-button"]').click();
  const rows = page.locator('[data-ala="toplist"] .ala-table tbody tr');
  await expect(rows.first()).toBeVisible();
  expect(await rows.count()).toBeGreaterThanOrEqual(MIN_ROWS);
  const link = rows.first().locator('a[href^="https://github.com/"]');
  await expect(link.first()).toBeVisible();
});
