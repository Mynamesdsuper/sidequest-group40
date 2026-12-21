import { expect, test } from '@playwright/test';
import { apiContext } from '../fixtures/api';
import { loginAs, sessionToken } from '../fixtures/auth';
import { users } from '../fixtures/users';

// E2E-01 (P1, R01, docs/tecweb/e2e-catalogue.md): sign up, log in, edit the profile nickname, log out;
// the old token is rejected afterwards (real server-side logout, A-02).

test('E2E-01: sign up, log in, edit the nickname, log out; the old token is rejected', async ({ page }, testInfo) => {
  // Unique per run and per project (desktop and mobile share one database).
  const tag = `${Date.now().toString(36)}${testInfo.project.name.startsWith('mobile') ? 'm' : 'd'}`;
  const account = { email: `e2e01.${tag}@example.com`, nickname: `e2e01_${tag}`, password: 'E2e-secret-01' };
  const renamed = `e2e01_new_${tag}`;

  await test.step('sign up: the new account is logged in and lands on its profile', async () => {
    await page.goto('/auth/register');
    await page.getByLabel('Email').fill(account.email);
    await page.getByLabel('Nickname').fill(account.nickname);
    await page.getByLabel('Password').fill(account.password);
    await page.getByRole('button', { name: 'Sign up' }).click();
    await expect(page).toHaveURL(/\/profile$/);
    await expect(page.getByRole('heading', { name: 'My profile' })).toBeVisible();
    await expect(page.getByText(account.email)).toBeVisible();
  });

  await test.step('log out, then log in again with the same credentials', async () => {
    await page.getByRole('main').getByRole('button', { name: 'Log out' }).click();
    await expect(page).toHaveURL(/\/auth\/login/);
    await loginAs(page, { ...account, role: 'USER' });
  });

  await test.step('edit the nickname: the new one is saved and shown', async () => {
    await page.goto('/profile');
    const nickname = page.getByLabel('Nickname');
    await expect(nickname).toHaveValue(account.nickname);
    await nickname.fill(renamed);
    await page.getByRole('button', { name: 'Save profile' }).click();
    await expect(page.getByText('Profile saved.')).toBeVisible();
    await page.reload();
    await expect(page.getByLabel('Nickname')).toHaveValue(renamed);
  });

  await test.step('log out: the old token is rejected by the API and the pages ask to log in', async () => {
    const oldToken = await sessionToken(page);
    expect(oldToken).not.toBeNull();
    const api = await apiContext(oldToken!);
    try {
      expect((await api.get('me')).status()).toBe(200);

      await page.getByRole('main').getByRole('button', { name: 'Log out' }).click();
      await expect(page).toHaveURL(/\/auth\/login/);
      expect(await sessionToken(page)).toBeNull();

      const after = await api.get('me');
      expect(after.status()).toBe(401);
      expect((await after.json()).error.code).toBe('INVALID_TOKEN');
    } finally {
      await api.dispose();
    }
    await page.goto('/profile');
    await expect(page).toHaveURL(/\/auth\/login\?returnUrl=%2Fprofile/);
  });
});

test('E2E-01b: a player cannot open the admin area, an admin can', async ({ page }) => {
  await loginAs(page, users.alice);
  await page.goto('/admin');
  await expect(page).toHaveURL(/\/$/);
  // The guard only hides the page: the API refuses it too (403).
  const api = await apiContext((await sessionToken(page))!);
  try {
    expect((await api.get('users')).status()).toBe(403);
  } finally {
    await api.dispose();
  }

  await loginAs(page, users.admin);
  await page.goto('/admin');
  await expect(page).toHaveURL(/\/admin\/users$/);
  await page.getByLabel('Search').fill('alice');
  await page.getByRole('button', { name: 'Search' }).click();
  await expect(page.locator('tr[data-user="alice"]')).toBeVisible();
  await expect(page.getByRole('cell', { name: 'alice@sidequest.test' })).toBeVisible();
});
