import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('UI pública: fuentes locales y contraste en portada, catálogo e ingreso', async ({ page }) => {
  for (const route of ['/', '/catalogo', '/ofertas', '/ingresar']) {
    await page.goto(route);
    if (route === '/') await expect(page.locator('.home-hero h1')).toBeVisible();
    if (route === '/catalogo') await expect(page.locator('.product-card').first()).toBeVisible();
    if (route === '/ofertas') await expect(page.locator('.offer-card').first()).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const audit = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
    expect(audit.violations, `${route}: contraste de texto`).toEqual([]);
  }
  await page.goto('/');
  await expect(page.locator('.home-hero h1')).toHaveCSS('font-family', /Manrope/);
  const loadedFaces = await page.evaluate(async () => {
    const faces = await Promise.all([
      document.fonts.load('700 64px "Manrope"'),
      document.fonts.load('400 16px "Source Sans 3"'),
    ]);
    return faces.map((group) => group.filter((face) => face.status === 'loaded').length);
  });
  expect(loadedFaces.every((count) => count > 0)).toBeTruthy();
  expect(await page.evaluate(() => document.fonts.check('700 64px "Manrope"'))).toBeTruthy();
  expect(await page.evaluate(() => document.fonts.check('400 16px "Source Sans 3"'))).toBeTruthy();
});

test('Mi cuenta: perfil, compra y administración separados y cabecera sin recortes', async ({
  page,
}) => {
  // Revisa el panel con productos vendidos aunque la base local esté vacía.
  // Solo modifica la respuesta en este navegador de prueba; no escribe en la base.
  await page.route('**/api/admin/dashboard', async (route) => {
    const response = await route.fetch();
    const data = await response.json();
    data.topProducts = [
      {
        id: 'producto-1',
        name: 'Taladro percutor',
        image: '/images/reference/drill-bosch.jpg',
        units: 28,
      },
      {
        id: 'producto-2',
        name: 'Pintura látex',
        image: '/images/reference/paint-vencedor.jpg',
        units: 24,
      },
    ];
    await route.fulfill({ response, json: data });
  });
  await page.goto('/ingresar');
  await page.getByLabel('Correo electrónico').fill('admin@ferremax.pe');
  await page.getByLabel('Contraseña', { exact: true }).fill('FerreMax2026!');
  await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
  await expect(page).toHaveURL(/admin\/dashboard/);
  await expect(page.locator('.overview-heading strong')).toBeVisible();
  await expect(page.locator('.overview-product-row')).toHaveCount(2);
  const dashboard = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
  expect(dashboard.violations).toEqual([]);
  await page.goto('/admin/productos');
  await expect(page.locator('.products-view tbody tr')).toHaveCount(8);
  const products = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
  expect(products.violations).toEqual([]);
  await page.goto('/admin/ofertas');
  await expect(page.getByRole('heading', { name: 'Ofertas', exact: true })).toBeVisible();
  await expect(page.locator('.offers-table tbody tr').first()).toBeVisible();
  await expect(page.getByRole('link', { name: 'Ofertas', exact: true })).toHaveClass(/active/);
  const offersAdmin = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
  expect(offersAdmin.violations).toEqual([]);
  await page.goto('/admin/inventario');
  await expect(page.locator('.inventory-panel tbody tr')).toHaveCount(5);
  const inventory = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
  expect(inventory.violations).toEqual([]);
  await page.goto('/admin/compras');
  await expect(page.locator('.purchases-panel tbody tr')).toHaveCount(3);
  const purchases = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
  expect(purchases.violations).toEqual([]);
  await page.goto('/admin/ventas');
  await expect(page.locator('.sales-view h1')).toHaveText('Ventas');
  await expect(page.locator('.sales-panel tbody tr').first()).toBeVisible();
  await expect(page.getByRole('link', { name: 'Ventas', exact: true })).toHaveClass(/active/);
  const sales = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
  expect(sales.violations).toEqual([]);
  for (const width of [1440, 768, 375, 320]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/mi-cuenta');
    await expect(page.getByRole('complementary', { name: 'Datos de tu cuenta' })).toBeVisible();
    await expect(page.locator('.public-header .account-link')).toHaveClass(/active/);
    await expect(page.getByRole('link', { name: 'Abrir panel', exact: true })).toBeVisible();
    const button = page.getByRole('button', { name: 'Cerrar sesión', exact: true });
    await expect(button).toBeVisible();
    const boxes = await page
      .locator(
        '.public-header .account-link, .public-header .cart-link, .public-header .public-menu',
      )
      .evaluateAll((elements) =>
        elements
          .filter((element) => getComputedStyle(element).display !== 'none')
          .map((element) => ({
            left: element.getBoundingClientRect().left,
            right: element.getBoundingClientRect().right,
          })),
      );
    expect(boxes.every((box) => box.left >= 0 && box.right <= width)).toBeTruthy();
    if (width === 375 || width === 1440) {
      const audit = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
      expect(audit.violations).toEqual([]);
    }
  }
  await page.getByRole('button', { name: 'Cerrar sesión', exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
});
