import { expect, test, type Locator } from '@playwright/test';
import { apiContext } from '../fixtures/api';
import { loginAs } from '../fixtures/auth';
import { users } from '../fixtures/users';

// E2E-02 (P1, R02, docs/tecweb/e2e-catalogue.md): the author creates a SECRET_TIMED mission, picks a location on
// the map, publishes it; the marker appears on the map. A guest then gets only the secret preview (A-07).

/** The marker is drawn and its image really loaded (a broken icon would still be an <img>). */
async function expectOneLoadedMarker(map: Locator): Promise<void> {
  const icon = map.locator('img.leaflet-marker-icon');
  await expect(icon).toHaveCount(1);
  await expect
    .poll(() => icon.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0))
    .toBe(true);
}

test('E2E-02: create a secret timed mission, pick the place on the map, publish it; the marker is on the map', async ({
  page,
}, testInfo) => {
  // Unique per run and per project (desktop and mobile share one database).
  const tag = `${Date.now().toString(36)}${testInfo.project.name.startsWith('mobile') ? 'm' : 'd'}`;
  const title = `E2E-02 castle ${tag}`;
  let missionId = '';

  await test.step('log in as the author and open the new mission form', async () => {
    await loginAs(page, users.alice);
    await page.goto('/missions');
    await page.getByRole('link', { name: 'New mission' }).click();
    await expect(page.getByRole('heading', { name: 'New mission' })).toBeVisible();
  });

  await test.step('fill in a SECRET_TIMED mission with one ANSWER objective', async () => {
    const presentation = page.getByRole('group', { name: 'Presentation' });
    await presentation.getByLabel('Title').fill(title);
    await presentation.getByLabel('Teaser').fill('Thirty minutes, one riddle.');
    await presentation.getByLabel('Description').fill('Walk to the sea and look at the castle.');
    await presentation.getByLabel('Category').selectOption({ label: 'Puzzle' });

    await page.getByLabel('Secret and timed').check();
    await page.getByLabel('Time limit (minutes)').fill('30');

    await page.getByRole('button', { name: 'Add objective' }).click();
    const objectives = page.getByRole('group', { name: /Objectives/ });
    await objectives.getByLabel('Title').fill('Name the castle');
    await objectives.getByLabel('Description').fill('Which castle stands on the sea?');
    await objectives.getByLabel('How it is checked').selectOption({ label: 'A typed answer' });
    await objectives.getByLabel('Answer').fill('Castel dell Ovo');
  });

  await test.step('pick the place by clicking on the map: the coordinates are filled in', async () => {
    const map = page.getByTestId('map-picker');
    await map.scrollIntoViewIfNeeded();
    await expect(map.locator('.leaflet-container, .leaflet-pane').first()).toBeAttached();
    await map.click({ position: { x: 120, y: 90 } });
    await expect(page.getByLabel('Latitude')).not.toHaveValue('');
    await expect(page.getByLabel('Longitude')).not.toHaveValue('');
    await expectOneLoadedMarker(map);
    await page.getByLabel('Place name').fill('Lungomare');
  });

  await test.step('create the draft: the detail page shows it as a Draft, with the marker', async () => {
    await page.getByRole('button', { name: 'Create draft' }).click();
    await expect(page).toHaveURL(/\/missions\/[0-9a-f-]{36}$/);
    missionId = page.url().split('/').pop()!;
    await expect(page.getByRole('heading', { name: title })).toBeVisible();
    await expect(page.getByTestId('mission-status')).toHaveText('Draft');
  });

  await test.step('publish it: the status changes and the marker is on the map', async () => {
    await page.getByRole('button', { name: 'Publish' }).click();
    await expect(page.getByTestId('mission-status')).toHaveText('Published');
    const map = page.getByTestId('map-view');
    await map.scrollIntoViewIfNeeded();
    await expectOneLoadedMarker(map);
    await expect(page.getByText('Lungomare')).toBeVisible();
  });

  await test.step('a guest gets only the secret preview: no objectives, no answer, rounded place (A-07)', async () => {
    const guest = await apiContext();
    const res = await guest.get(`missions/${missionId}`);
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body).toMatchObject({ status: 'PUBLISHED', preview: true, objectiveCount: 1, timeLimitSec: 1800 });
    expect(body.location.approximate).toBe(true);
    const raw = JSON.stringify(body);
    expect(raw).not.toContain('Name the castle');
    expect(raw).not.toContain('Castel dell Ovo');
    expect(raw).not.toContain('answerHash');
    await guest.dispose();
  });
});

// Regression (found in R07): after Duplicate the router reuses the detail page for the new id, and the page used
// to keep showing the original mission.
test('E2E-02b: Duplicate opens the new draft', async ({ page }) => {
  await loginAs(page, users.alice);
  await page.goto('/missions/00000000-0000-4000-8000-000000000201'); // seed: the fountain, PUBLISHED
  await expect(page.getByTestId('mission-status')).toHaveText('Published');
  await page.getByRole('button', { name: 'Duplicate' }).click();
  await expect(page).not.toHaveURL(/000000000201$/);
  await expect(page.getByTestId('mission-status')).toHaveText('Draft');
});
