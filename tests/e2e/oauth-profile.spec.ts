import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('Perfil social: nombre, foto e iniciales en tienda, cuenta y panel', async ({ browser }) => {
  for (const provider of ['google', 'github']) {
    const context = await browser.newContext({ baseURL: 'http://localhost:5173' });
    try {
      const login = await context.request.post('/api/auth/login', {
        data: { email: 'admin@ferremax.pe', password: 'FerreMax2026!' },
      });
      expect(login.ok()).toBeTruthy();
      const session = await login.json();
      const photo =
        provider === 'google'
          ? 'https://lh3.googleusercontent.com/ferremax-test'
          : 'https://avatars.githubusercontent.com/ferremax-test';
      const name = provider === 'google' ? 'Perfil Google' : 'Perfil GitHub';
      await context.route('**/api/auth/refresh', (route) =>
        route.fulfill({ json: { ...session, user: { ...session.user, name, avatarUrl: photo } } }),
      );
      await context.route(photo, (route) =>
        route.fulfill({
          contentType: 'image/svg+xml',
          body: '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="#ffd400"/><circle cx="32" cy="32" r="20" fill="#171717"/></svg>',
        }),
      );
      const page = await context.newPage();
      await page.goto('/mi-cuenta');
      await expect(
        page.getByRole('heading', { name: `Hola, ${name}.`, exact: true }),
      ).toBeVisible();
      await expect(page.locator('.account-profile .user-avatar img')).toHaveAttribute('src', photo);
      await expect(page.locator('.public-header .account-link .user-avatar img')).toBeVisible();
      await page.goto('/admin/dashboard');
      await expect(page.locator('.sidebar-user .user-avatar img')).toBeVisible();
      await expect(page.locator('.sidebar-user strong')).toHaveText(name);
      await context.unroute(photo);
      await context.route(photo, (route) => route.abort());
      await page.goto('/mi-cuenta');
      await expect(page.locator('.account-profile .user-avatar > span')).toHaveText('PG');
    } finally {
      await context.close();
    }
  }
});

test('Ingreso unificado y panel: iconos, lectura, contraste y menú móvil', async ({ page }) => {
  await page.goto('/login');
  await expect(page).toHaveURL(/\/ingresar$/);
  await expect(page.getByRole('link', { name: 'Acceso del personal', exact: true })).toHaveCount(0);
  for (const provider of ['Google', 'GitHub']) {
    const button = page.getByRole('link', { name: `Continuar con ${provider}`, exact: true });
    await expect(button).toBeVisible();
    await expect(button.locator('svg')).toHaveCount(1);
  }
  const loginAudit = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
  expect(loginAudit.violations).toEqual([]);
  await page.getByLabel('Correo electrónico').fill('admin@ferremax.pe');
  await page.getByLabel('Contraseña', { exact: true }).fill('FerreMax2026!');
  await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Vista general', exact: true })).toBeVisible();
  for (const width of [1440, 1024, 768, 375, 320]) {
    await page.setViewportSize({ width, height: 950 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    ).toBeTruthy();
  }
  await page.getByRole('button', { name: 'Abrir menú', exact: true }).click();
  const navigation = page.getByRole('navigation', { name: 'Navegación del panel' });
  await expect(navigation).toBeVisible();
  await navigation.getByRole('link', { name: 'Productos', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Productos', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Abrir menú', exact: true })).toHaveAttribute(
    'aria-expanded',
    'false',
  );
});
