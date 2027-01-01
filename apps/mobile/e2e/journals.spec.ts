import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/journals');
});

test('creates a journal and preserves it after reload', async ({ page }) => {
  await expect(page.getByText('You haven’t created any journals yet')).toBeVisible();
  const metadataBefore = await page.evaluate(async () => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('aurea-journal');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const metadata = await new Promise<unknown[]>((resolve, reject) => {
      const request = database.transaction('metadata').objectStore('metadata').getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    database.close();
    return metadata;
  });
  await page.goto('/journals/new');
  await expect(page.getByRole('heading', { name: 'Create journal' })).toBeVisible();
  await expect(page.getByRole('textbox')).toHaveAccessibleName('Name');
  await page.getByRole('textbox', { name: 'Name', exact: true }).fill('Reading notes');
  await page.locator('form .submit-button').click();
  await expect(page.getByText('Reading notes')).toBeVisible();
  await expect(page.getByText('📓')).toBeVisible();
  const metadataAfter = await page.evaluate(async () => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('aurea-journal');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const metadata = await new Promise<unknown[]>((resolve, reject) => {
      const request = database.transaction('metadata').objectStore('metadata').getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    database.close();
    return metadata;
  });
  expect(metadataAfter).toEqual(metadataBefore);
  await page.reload();
  await expect(page.getByText('Reading notes')).toBeVisible();
});

test('edits with autosave and confirms permanent deletion', async ({ page }) => {
  await page.goto('/journals/new');
  await page.getByRole('textbox').fill('Draft');
  await page.locator('form .submit-button').click();
  await page.getByRole('button', { name: 'Actions for Draft' }).click();
  await page.getByRole('menuitem', { name: 'Edit' }).click();
  const name = page.getByRole('textbox', { name: 'Name', exact: true });
  await name.fill('Final name');
  await expect(page.locator('.save-status').getByText('Saved', { exact: true })).toBeVisible({
    timeout: 5000,
  });
  await page.getByRole('link', { name: 'Back to journals' }).click();
  await page.getByRole('button', { name: 'Actions for Final name' }).click();
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  // Ionic removes the cancelled alert only after its dismissal animation finishes.
  await expect(page.locator('ion-alert')).toHaveCount(0);
  await expect(page.getByText('Final name', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Actions for Final name' }).click();
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  await page.getByRole('button', { name: 'Yes, delete', exact: true }).click();
  await expect(page.locator('ion-alert')).toHaveCount(0);
  await expect(page.getByText('You haven’t created any journals yet')).toBeVisible();
});

test('does not create a duplicate when Enter is pressed while editing', async ({ page }) => {
  await page.goto('/journals/new');
  await page.getByRole('textbox').fill('Original');
  await page.locator('form .submit-button').click();
  await page.getByRole('button', { name: 'Actions for Original' }).click();
  await page.getByRole('menuitem', { name: 'Edit' }).click();
  await expect(page.getByRole('heading', { name: 'Edit journal' })).toBeVisible();
  const editUrl = page.url();
  await page.getByRole('textbox').fill('Renamed');
  await page.getByRole('textbox').press('Enter');
  await expect(page.locator('.save-status').getByText('Saved', { exact: true })).toBeVisible();
  await expect(page).toHaveURL(editUrl);
  await page.getByRole('link', { name: 'Back to journals' }).click();
  await expect(page.locator('aurea-card')).toHaveCount(1);
  await expect(page.locator('aurea-card')).toContainText('Renamed');
});

test('selects a Unicode emoji from the full picker', async ({ page }) => {
  await page.goto('/journals/new');
  await page.getByRole('button', { name: 'Choose journal emoji' }).click();
  const picker = page.locator('emoji-picker');
  await expect
    .poll(() =>
      picker.evaluate((element) => Boolean(element.shadowRoot?.querySelector('[role="tablist"]'))),
    )
    .toBe(true);
  await picker.locator('#search').fill('open book');
  const result = picker.locator('#search-results [role="option"]').first();
  await expect(result).toBeVisible();
  await result.click();
  await expect(page.getByRole('button', { name: 'Choose journal emoji' })).toHaveText('📖');
  await expect(page.getByRole('dialog', { name: 'Choose an emoji' })).toBeHidden();
});

test('shows a localized picker load error and retries without losing the selected emoji', async ({
  page,
}) => {
  let failData = true;
  await page.route('**/emoji/en/data.json', (route) =>
    failData
      ? route.fulfill({ status: 503, contentType: 'application/json', body: '{}' })
      : route.continue(),
  );
  await page.goto('/journals/new');
  await page.getByRole('button', { name: 'Choose 📖' }).click();
  await page.getByRole('button', { name: 'Choose journal emoji' }).click();
  await expect(
    page.getByRole('alert').filter({ hasText: 'Emoji data could not be loaded' }),
  ).toBeVisible();
  failData = false;
  await page.getByRole('button', { name: 'Retry emoji loading' }).click();
  const picker = page.locator('emoji-picker');
  await expect
    .poll(() =>
      picker.evaluate((element) => Boolean(element.shadowRoot?.querySelector('[role="menuitem"]'))),
    )
    .toBe(true);
  await expect(page.getByRole('button', { name: 'Choose journal emoji' })).toHaveText(/📖/);
});

test('supports contextual-menu keyboard navigation and focus restoration', async ({ page }) => {
  await page.goto('/journals/new');
  await page.getByRole('textbox').fill('Keyboard journal');
  await page.locator('form .submit-button').click();
  const trigger = page.getByRole('button', { name: 'Actions for Keyboard journal' });
  await trigger.focus();
  await page.keyboard.press('Enter');
  const edit = page.getByRole('menuitem', { name: 'Edit' });
  const remove = page.getByRole('menuitem', { name: 'Delete' });
  await expect(edit).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(remove).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await expect(page.getByRole('menu')).toHaveCount(0);
});

test('protects invalid edits and offers explicit stay or discard choices', async ({ page }) => {
  await page.goto('/journals/new');
  await page.getByRole('textbox').fill('Protected journal');
  await page.locator('form .submit-button').click();
  await page.getByRole('button', { name: 'Actions for Protected journal' }).click();
  await page.getByRole('menuitem', { name: 'Edit' }).click();
  await page.getByRole('textbox').fill('😀'.repeat(81));
  await page.getByRole('link', { name: 'Back to journals' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('button', { name: 'Stay', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Edit journal' })).toBeVisible();
  await page.getByRole('link', { name: 'Back to journals' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('button', { name: 'Discard', exact: true }).click();
  await expect(page.getByText('Protected journal')).toBeVisible();
});

test('keeps mobile targets at least 40px wide and tall at 320px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.goto('/journals/new');
  const dimensions = await page
    .getByRole('link', { name: 'Back to journals' })
    .evaluate((element) => {
      const rect = element.getBoundingClientRect();
      return { width: rect.width, height: rect.height };
    });
  expect(dimensions.width).toBeGreaterThanOrEqual(40);
  expect(dimensions.height).toBeGreaterThanOrEqual(40);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('keeps shared cards and their action menus usable with long titles at 320px', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.goto('/journals/new');
  const title = 'A long journal title that should wrap without hiding its actions';
  await page.getByRole('textbox').fill(title);
  await page.locator('form .submit-button').click();
  const card = page.locator('aurea-card');
  await expect(card).toContainText(title);
  const trigger = card.getByRole('button', { name: `Actions for ${title}` });
  const dimensions = await trigger.boundingBox();
  expect(dimensions?.width).toBeGreaterThanOrEqual(40);
  expect(dimensions?.height).toBeGreaterThanOrEqual(40);
  await trigger.click();
  await expect(page.getByRole('menu')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
