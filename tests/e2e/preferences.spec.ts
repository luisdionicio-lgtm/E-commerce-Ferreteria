import { test, expect } from '@playwright/test';
test('Carrito y favoritos: recuperación en otro navegador y limpieza al cerrar sesión', async ({
  page,
  browser,
  request,
}) => {
  const email = `preferences-${Date.now()}@example.test`,
    password = 'PreferenciasSeguras2026!';
  const registered = await request.post('/api/auth/register', {
    data: { name: 'Cliente preferencias', email, password },
  });
  expect(registered.status()).toBe(201);
  const account = await registered.json();
  const login = await page.request.post('/api/auth/login', { data: { email, password } });
  expect(login.ok()).toBeTruthy();
  await page.goto('/productos/producto-1');
  await page.getByRole('button', { name: 'Guardar en favoritos', exact: true }).click();
  await page.getByRole('button', { name: 'Agregar al carrito', exact: true }).click();
  await expect
    .poll(async () => {
      const response = await request.get('/api/me/preferences', {
        headers: { Authorization: 'Bearer ' + account.accessToken },
      });
      return response.json();
    })
    .toEqual({ cart: [{ productId: 'prod-1', quantity: 1 }], favorites: ['prod-1'] });
  const other = await browser.newContext({ baseURL: 'http://localhost:5173' });
  try {
    expect(
      (await other.request.post('/api/auth/login', { data: { email, password } })).ok(),
    ).toBeTruthy();
    const otherPage = await other.newPage();
    await otherPage.goto('/favoritos');
    await expect(otherPage.locator('.product-card')).toHaveCount(1);
    await otherPage.goto('/carrito');
    await expect(otherPage.locator('.cart-item')).toHaveCount(1);
    await page.goto('/mi-cuenta');
    await page.getByRole('button', { name: 'Cerrar sesión', exact: true }).click();
    await page.goto('/carrito');
    await expect(page.locator('.cart-item')).toHaveCount(0);
    await otherPage.reload();
    await expect(otherPage.locator('.cart-item')).toHaveCount(1);
  } finally {
    await other.close();
  }
});
