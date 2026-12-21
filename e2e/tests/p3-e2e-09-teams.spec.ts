import { expect, test, type Browser, type Page } from '@playwright/test';
import { loginAs } from '../fixtures/auth';
import { users, type DemoUser } from '../fixtures/users';

// E2E-09 (P3, R10, docs/tecweb/e2e-catalogue.md): create a team, invite by nickname, the invitee accepts,
// a member leaves, the admin transfers the role. Three users, each in their own browser context.

test('E2E-09: create a team, invite, accept, leave, transfer the admin role', async ({
  page,
  browser,
  baseURL,
  viewport,
  isMobile,
  hasTouch,
}, testInfo) => {
  // Unique per run and per project (desktop and mobile share one database).
  const tag = `${Date.now().toString(36)}${testInfo.project.name.startsWith('mobile') ? 'm' : 'd'}`;
  const teamName = `E2E09 ${tag}`;
  const contextOptions = { baseURL, viewport, isMobile, hasTouch };
  const others: Page[] = [];
  const open = async (b: Browser, user: DemoUser): Promise<Page> => {
    const p = await (await b.newContext(contextOptions)).newPage();
    others.push(p);
    await loginAs(p, user);
    return p;
  };
  const member = (p: Page, nickname: string) => p.getByTestId('team-member').filter({ hasText: nickname });

  try {
    await test.step('alice creates the team and becomes its admin', async () => {
      await loginAs(page, users.alice);
      await page.goto('/teams');
      await page.getByLabel('Team name').fill(teamName);
      await page.getByRole('button', { name: 'Create team' }).click();
      await expect(page).toHaveURL(/\/teams\/[0-9a-f-]{36}$/);
      await expect(page.getByRole('heading', { name: teamName })).toBeVisible();
      await expect(member(page, 'alice')).toContainText('Team admin');
    });

    await test.step('alice invites dave and erin by nickname', async () => {
      for (const nickname of ['dave', 'erin']) {
        await page.getByLabel('Nickname').fill(nickname);
        await page.getByRole('button', { name: 'Invite', exact: true }).click();
        await expect(page.getByText(`${nickname} has been invited.`)).toBeVisible();
      }
      await expect(page.getByTestId('pending-invitation')).toHaveCount(2);
    });

    await test.step('dave and erin accept from their teams page', async () => {
      for (const user of [users.dave, users.erin]) {
        const p = await open(browser, user);
        await p.goto('/teams');
        await p
          .getByTestId('team-invitation')
          .filter({ hasText: teamName })
          .getByRole('button', { name: 'Accept' })
          .click();
        await expect(p.getByRole('heading', { name: teamName })).toBeVisible();
        await expect(member(p, user.nickname)).toContainText('Member');
      }
    });

    await test.step('erin leaves the team', async () => {
      const erin = others[1];
      await erin.getByRole('button', { name: 'Leave team' }).click();
      await erin.getByRole('dialog').getByRole('button', { name: 'Leave' }).click();
      await expect(erin).toHaveURL(/\/teams$/);
      await expect(erin.getByTestId('my-team').filter({ hasText: teamName })).toHaveCount(0);
    });

    await test.step('alice hands the admin role to dave and becomes a member', async () => {
      await page.reload();
      await expect(page.getByTestId('team-member')).toHaveCount(2);
      await member(page, 'dave').getByRole('button', { name: 'Make admin' }).click();
      await page.getByRole('dialog').getByRole('button', { name: 'Make admin' }).click();
      await expect(page.getByText('dave is now the team admin.')).toBeVisible();
      await expect(member(page, 'dave')).toContainText('Team admin');
      await expect(member(page, 'alice')).toContainText('Member');
      await expect(page.getByRole('button', { name: 'Invite', exact: true })).toHaveCount(0);
    });
  } finally {
    for (const p of others) await p.context().close();
  }
});
