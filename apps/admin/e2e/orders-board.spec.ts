/**
 * docs/07 admin flow 1 (FC-35, US-60): an admin signs in, drags a paid order to Picking, and the
 * shopper's timeline gets the new event.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

import { signInAsAdmin } from './support/auth';
import { createPaidOrder, eventsFor, removeOrder, type TestOrder } from './support/db';

let order: TestOrder;

test.beforeEach(async () => {
  order = await createPaidOrder();
});

test.afterEach(async () => {
  await removeOrder(order);
});

test('an admin drags a paid order to Picking and the shopper sees the move', async ({ page }) => {
  await page.goto('/orders');
  await expect(page).toHaveURL(/\/sign-in\?next=%2Forders/);
  await signInAsAdmin(page);
  await expect(page).toHaveURL(/\/orders$/);

  const paid = page.getByRole('region', { name: /^Paid/ });
  const picking = page.getByRole('region', { name: /^Picking/ });
  const card = paid.getByRole('article', { name: order.number });
  await expect(card).toBeVisible();

  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);

  await card.dragTo(picking);

  await expect(picking.getByRole('article', { name: order.number })).toBeVisible();
  await expect(page.getByText(`${order.number} moved to Picking.`)).toBeAttached();
  await expect.poll(() => eventsFor(order.id)).toEqual(['paid', 'picking']);

  // Saved, not only shown: a fresh load still has it in Picking.
  await page.reload();
  await expect(
    page.getByRole('region', { name: /^Picking/ }).getByRole('article', { name: order.number }),
  ).toBeVisible();
});
