import { expect, test } from '@playwright/test';

test('reopens and first-opens the emoji picker offline after app-shell installation', async ({
  page,
}) => {
  await page.goto('/journals');
  await expect(page.getByRole('heading', { name: 'Journals', exact: true })).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.fonts.check('16px Manrope'))).toBe(true);
  await expect
    .poll(() => page.evaluate(() => document.fonts.check('32px "Cormorant Garamond"')))
    .toBe(true);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) {
      await new Promise<void>((resolve) =>
        navigator.serviceWorker.addEventListener('controllerchange', () => resolve(), {
          once: true,
        }),
      );
    }
  });
  await expect
    .poll(() =>
      page.evaluate(async () => {
        const names = await caches.keys();
        for (const name of names) {
          const cache = await caches.open(name);
          if (await cache.match('/emoji/en/data.json')) return true;
        }
        return false;
      }),
    )
    .toBe(true);
  await page.context().setOffline(true);
  await page.goto('/journals/new');
  await expect(page.getByRole('heading', { name: 'Create journal' })).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.fonts.check('16px Manrope'))).toBe(true);
  await expect
    .poll(() => page.evaluate(() => document.fonts.check('32px "Cormorant Garamond"')))
    .toBe(true);
  await page.getByRole('button', { name: 'Choose journal emoji' }).click();
  const picker = page.locator('emoji-picker');
  await expect(picker).toBeVisible();
  await expect
    .poll(() =>
      picker.evaluate((element) => Boolean(element.shadowRoot?.querySelector('[role="tablist"]'))),
    )
    .toBe(true);
  await expect
    .poll(() =>
      picker.evaluate((element) => Boolean(element.shadowRoot?.querySelector('[role="menuitem"]'))),
    )
    .toBe(true);
  await page.getByRole('button', { name: 'Close emoji picker' }).click();
  await page.getByRole('button', { name: 'Choose 📖' }).click();
  await page.getByRole('textbox').fill('Offline journal');
  await page.locator('form .submit-button').click();
  await expect(page.getByText('Offline journal')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Offline journal')).toBeVisible();
});

test('serves the Spanish build with translated UI and local Spanish emoji data', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/es/journals');
  await expect(page.getByRole('heading', { name: 'Diarios', exact: true })).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => getComputedStyle(document.documentElement).colorScheme))
    .toBe('light');
  await page.goto('/es/journals/new');
  await expect(page.getByRole('heading', { name: 'Crear diario', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Elegir emoji del diario' }).click();
  const picker = page.locator('emoji-picker');
  await expect
    .poll(() => picker.evaluate((element) => (element as HTMLElement & { locale?: string }).locale))
    .toBe('es');
  await expect
    .poll(() =>
      picker.evaluate((element) => (element as HTMLElement & { dataSource?: string }).dataSource),
    )
    .toBe('emoji/es/data.json');
  await expect
    .poll(() =>
      picker.evaluate(
        (element) =>
          (element.shadowRoot?.querySelector('#search') as HTMLInputElement | null)?.placeholder,
      ),
    )
    .toContain('Buscar');
});
