import { expect, test } from '@playwright/test';

test('styles the emoji picker heading and provides an accessible text close button', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.goto('/journals/new');
  await page.getByRole('button', { name: 'Choose journal emoji' }).click();
  const dialog = page.getByRole('dialog', { name: 'Choose an emoji' });
  await expect(dialog).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Choose an emoji' })).toHaveCSS(
    'font-size',
    '32px',
  );
  await expect(page.getByRole('heading', { name: 'Choose an emoji' })).toHaveCSS(
    'font-family',
    '"Cormorant Garamond", serif',
  );
  const close = page.getByRole('button', { name: 'Close emoji picker' });
  await expect(close).toHaveText('Close');
  await expect(close).toHaveCSS('min-width', '44px');
  await expect(close).toHaveCSS('height', '44px');
  const header = page.locator('.modal-heading');
  await expect(header).toHaveCSS('padding-top', '40px');
  await expect(header).toHaveCSS('padding-bottom', '40px');
  await expect(header).toHaveCSS('padding-left', '16px');
  await expect(header).toHaveCSS('min-height', '80px');
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(header).toHaveCSS('padding-left', '40px');
  await expect(header).toHaveCSS('padding-right', '40px');
  await close.click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('button', { name: 'Choose journal emoji' })).toHaveText('📓');
});

test('exposes all Figma typography classes with the correct font metrics', async ({ page }) => {
  await page.goto('/journals');
  const styles = [
    ['display-xl', 'Cormorant Garamond', '48px', '400'],
    ['display-l', 'Cormorant Garamond', '40px', '400'],
    ['heading-l', 'Cormorant Garamond', '32px', '400'],
    ['heading-m', 'Cormorant Garamond', '26px', '400'],
    ['heading-s', 'Cormorant Garamond', '22px', '400'],
    ['body-l', 'Manrope', '18px', '400'],
    ['body-m', 'Manrope', '16px', '400'],
    ['body-s', 'Manrope', '14px', '400'],
    ['body-xs', 'Manrope', '12px', '400'],
    ['body-l-bold', 'Manrope', '18px', '700'],
    ['body-m-bold', 'Manrope', '16px', '700'],
    ['body-s-bold', 'Manrope', '14px', '700'],
    ['body-xs-bold', 'Manrope', '12px', '700'],
  ];

  for (const [name, family, size, weight] of styles) {
    const metrics = await page.evaluate((name) => {
      const sample = document.createElement('p');
      sample.className = `aurea-${name}`;
      sample.textContent = 'Typography';
      document.body.append(sample);
      const style = getComputedStyle(sample);
      const metrics = {
        family: style.fontFamily,
        size: style.fontSize,
        weight: style.fontWeight,
        lineHeight: style.lineHeight,
        letterSpacing: style.letterSpacing,
      };
      sample.remove();
      return metrics;
    }, name);
    expect(metrics.family).toContain(family);
    expect(metrics.size).toBe(size);
    expect(metrics.weight).toBe(weight);
    expect(metrics.lineHeight).toBe('normal');
    expect(metrics.letterSpacing).toBe('normal');
  }
});

test('applies shared typography to pages, controls, cards, and menus', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.goto('/journals');
  await expect(page.getByRole('heading', { name: 'Journals', exact: true })).toHaveCSS(
    'font-size',
    '32px',
  );
  await expect(page.getByRole('heading', { level: 2 })).toHaveCSS('font-size', '26px');
  await expect(page.locator('.create-first')).toHaveCSS('font-weight', '700');
  await page.goto('/journals/new');
  await expect(page.getByRole('heading', { name: 'Create journal' })).toHaveCSS(
    'font-size',
    '32px',
  );
  await expect(page.getByRole('textbox')).toHaveCSS('font-family', 'Manrope, sans-serif');
  await expect(page.getByRole('textbox')).toHaveCSS('font-size', '16px');
  await expect(page.locator('.picker-hint')).toHaveCSS('font-size', '14px');
  await page.getByRole('textbox').fill('Typography journal');
  await page.locator('.submit-button').click();
  await expect(page.locator('aurea-card .title')).toHaveCSS('font-size', '22px');
  await page.getByRole('button', { name: 'Actions for Typography journal' }).click();
  await expect(page.getByRole('menuitem', { name: 'Edit' })).toHaveCSS('font-weight', '700');
  await expect(page.getByRole('menuitem', { name: 'Edit' })).toHaveCSS('font-size', '16px');
});
