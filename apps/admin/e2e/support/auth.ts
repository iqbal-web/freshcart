/** Signs the seeded admin in through the sign-in page, with the code read from Mailpit. */
import { expect, type Page } from '@playwright/test';

import { codeSentTo } from './mailpit';

export const ADMIN = 'admin@freshcart.test';

/** From a page that has sent the browser to sign in; ends wherever `next` leads. */
export async function signInAsAdmin(page: Page): Promise<void> {
  await expect(page).toHaveURL(/\/sign-in/);
  const asked = new Date(Date.now() - 1000);
  await page.getByLabel('Email').fill(ADMIN);
  await page.getByRole('button', { name: 'Send code' }).click();
  let code: string | null = null;
  await expect
    .poll(async () => (code = await codeSentTo(ADMIN, asked)), { timeout: 20_000 })
    .not.toBeNull();
  await page.getByLabel('Code').fill(code ?? '');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).not.toHaveURL(/\/sign-in/);
}
