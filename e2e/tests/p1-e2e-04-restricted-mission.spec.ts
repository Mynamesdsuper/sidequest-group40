import { expect, test, type Page } from '@playwright/test';
import { apiContext } from '../fixtures/api';
import { loginAs, sessionToken } from '../fixtures/auth';
import { users } from '../fixtures/users';

// E2E-04 (P1, R07, docs/tecweb/e2e-catalogue.md): a non-authorized user opens a restricted mission URL and gets
// "not found", and the API answers 404 (A-16). Then the author grants access by nickname, the user can open it,
// and after the grant is removed it is "not found" again.
// The catalogue also asks that the mission is absent from search and map: those pages come with R03 (explore),
// which extends this spec.

const MUSEUM = '00000000-0000-4000-8000-000000000204'; // seed 03-missions: RESTRICTED, by carol; dave is allowed
const TITLE = 'Private tour of the museum';

async function expectNotFound(page: Page): Promise<void> {
  await page.goto(`/missions/${MUSEUM}`);
  await expect(page.getByTestId('mission-not-found')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Mission not found' })).toBeVisible();
  await expect(page.getByText(TITLE)).toHaveCount(0);
}

test('E2E-04: a restricted mission is "not found" for users outside its allow-list, also through the API', async ({
  browser,
}) => {
  const authorPage = await (await browser.newContext()).newPage();
  const erinPage = await (await browser.newContext()).newPage();

  await test.step('erin is not in the allow-list: the page says "not found"', async () => {
    await loginAs(erinPage, users.erin);
    await expectNotFound(erinPage);
  });

  await test.step('the API answers 404 to erin and to a guest, the same as for a mission that does not exist', async () => {
    const asErin = await apiContext((await sessionToken(erinPage))!);
    const guest = await apiContext();
    const hidden = await asErin.get(`missions/${MUSEUM}`);
    const missing = await asErin.get('missions/00000000-0000-4000-8000-00000000ffff');
    expect(hidden.status()).toBe(404);
    expect(await hidden.json()).toEqual(await missing.json());
    expect((await guest.get(`missions/${MUSEUM}`)).status()).toBe(404);
    expect((await asErin.get(`missions/${MUSEUM}/access`)).status()).toBe(404);
    await asErin.dispose();
    await guest.dispose();
  });

  await test.step('the author sees the allow-list and adds erin by nickname', async () => {
    await loginAs(authorPage, users.carol);
    await authorPage.goto(`/missions/${MUSEUM}`);
    const panel = authorPage.getByTestId('access-panel');
    await expect(panel.getByRole('list', { name: 'Allowed users' })).toContainText('dave');
    await panel.getByLabel('Nickname').fill('erin');
    await panel.getByRole('button', { name: 'Add' }).click();
    await expect(panel.getByRole('list', { name: 'Allowed users' })).toContainText('erin');
  });

  await test.step('now erin can open the mission', async () => {
    await erinPage.goto(`/missions/${MUSEUM}`);
    await expect(erinPage.getByRole('heading', { name: TITLE })).toBeVisible();
    // erin sees the mission, not its allow-list: that is for the author only
    await expect(erinPage.getByTestId('access-panel')).toHaveCount(0);
  });

  await test.step('the author removes erin: the mission is "not found" for her again', async () => {
    await authorPage.getByTestId('access-panel').getByRole('button', { name: 'Remove erin' }).click();
    await expect(authorPage.getByRole('list', { name: 'Allowed users' })).not.toContainText('erin');
    await expectNotFound(erinPage);
  });
});
