/**
 * docs/07 admin flow 2 (FC-36, US-61): an admin edits a stock count inline, is told why a
 * negative count is refused, and the saved count is still there after a reload.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

import { signInAsAdmin } from './support/auth';
import { restoreStock, stockOf, type TestStock } from './support/db';

let bananas: TestStock;

test.beforeEach(async () => {
  bananas = await stockOf('bananas');
});

test.afterEach(async () => {
  await restoreStock(bananas);
});

function stockField(page: Page) {
  return page.getByRole('textbox', { name: `Stock for ${bananas.name}`, exact: true });
}

async function findBananas(page: Page) {
  await page.getByRole('searchbox', { name: 'Search products' }).fill(bananas.name);
  await expect(stockField(page)).toBeVisible();
}

test('an admin edits stock inline, with negative counts refused', async ({ page }) => {
  const newStock = bananas.stockQty + 7;

  await page.goto('/inventory');
  await signInAsAdmin(page);
  await expect(page).toHaveURL(/\/inventory$/);
  await expect(page.getByRole('heading', { name: 'Inventory', level: 1 })).toBeVisible();

  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);

  await findBananas(page);
  const field = stockField(page);

  await field.fill('-5');
  await field.press('Enter');
  await expect(field).toHaveAttribute('aria-invalid', 'true');
  await expect(field).toHaveAccessibleDescription('Stock cannot be negative.');

  await field.fill(String(newStock));
  await field.press('Enter');
  await expect(field).not.toHaveAttribute('aria-invalid');
  await expect(page.getByText(`Stock for ${bananas.name} saved: ${newStock}.`)).toBeAttached();
  await expect.poll(async () => (await stockOf('bananas')).stockQty).toBe(newStock);

  await page.reload();
  await findBananas(page);
  await expect(stockField(page)).toHaveValue(String(newStock));
});
