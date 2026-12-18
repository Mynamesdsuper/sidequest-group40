import { expect, type Page } from '@playwright/test';
import type { DemoUser } from './users';

/** Key under which the frontend keeps the session (frontend core/auth, SESSION_STORAGE_KEY). */
export const SESSION_STORAGE_KEY = 'sidequest.session';

/**
 * Logs `user` in through the UI and leaves the page on the authenticated home.
 * Uses only labels and roles (no CSS selectors), so it keeps working if the login page is restyled.
 */
export async function loginAs(page: Page, user: DemoUser): Promise<void> {
  await page.goto('/auth/login');
  await page.getByLabel('Email').fill(user.email);
  await page.getByLabel('Password').fill(user.password);
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page).toHaveURL(/\/$/);
  expect(await sessionToken(page), `login of ${user.nickname} did not store a session`).not.toBeNull();
}

/** The JWT of the session open in this page, or null (read from localStorage, for API checks in the tests). */
export async function sessionToken(page: Page): Promise<string | null> {
  return page.evaluate((key) => {
    const raw = localStorage.getItem(key);
    return raw ? ((JSON.parse(raw) as { token?: string }).token ?? null) : null;
  }, SESSION_STORAGE_KEY);
}
