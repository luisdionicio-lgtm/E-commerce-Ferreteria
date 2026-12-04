import { test, expect } from '@playwright/test';
test('Cliente web: aparece con su pedido y compra para administrador y vendedor', async ({
  page,
  browser,
  request,
}) => {
  const name = 'Cliente directorio ' + Date.now(),
    email = `directorio-${Date.now()}@example.test`;
  const registered = await request.post('/api/auth/register', {
    data: { name, email, password: 'DirectorioSeguro2026!' },
  });
  expect(registered.status()).toBe(201);
  const customer = await registered.json();
  const created = await request.post('/api/orders', {
    headers: { Authorization: 'Bearer ' + customer.accessToken },
    data: {
      customerName: name,
      phone: '999123456',
      address: 'Dirección de prueba',
      items: [{ productId: 'prod-1', quantity: 1 }],
    },
  });
  expect(created.status()).toBe(201);
  const order = await created.json();
  await page.goto('/ingresar');
  await page.getByLabel('Correo electrónico').fill('admin@ferremax.pe');
  await page.getByLabel('Contraseña', { exact: true }).fill('FerreMax2026!');
  const logged = page.waitForResponse(
    (r) => r.url().endsWith('/api/auth/login') && r.request().method() === 'POST',
  );
  await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
  const admin = await (await logged).json();
  await expect(page).toHaveURL(/admin\/dashboard/);
  await page.goto('/admin/clientes');
  await page
    .getByPlaceholder('Buscar clientes por nombre, DNI / RUC, correo o teléfono…')
    .fill(email);
  await expect(page.locator('tbody tr')).toHaveCount(1);
  await expect(page.locator('tbody')).toContainText('Cuenta web');
  await expect(page.locator('tbody')).toContainText('Sin registrar');
  await expect(page.locator('tbody')).toContainText('999123456');
  await page.getByRole('button', { name: 'Ver cliente ' + name, exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText(order.id.slice(0, 8).toUpperCase());
  await expect(page.getByRole('dialog')).toContainText('PENDIENTE');
  await expect(page.getByRole('dialog')).toContainText('Dirección de prueba');
  await page.getByRole('button', { name: 'Cerrar', exact: true }).click();
  const headers = { Authorization: 'Bearer ' + admin.accessToken };
  let saleId = '';
  try {
    const response = await request.post('/api/admin/sales', {
      headers,
      data: { orderId: order.id, items: [], payment: 'EFECTIVO' },
    });
    expect(response.status()).toBe(201);
    const sale = await response.json();
    saleId = sale.id;
    expect(sale.customerId).toBeTruthy();
    await page.getByRole('button', { name: 'Actualizar clientes' }).click();
    await page.getByRole('button', { name: 'Ver cliente ' + name, exact: true }).click();
    await expect(page.getByRole('dialog')).toContainText('CONFIRMADO');
    const employee = await browser.newContext({ baseURL: 'http://localhost:5173' });
    try {
      expect(
        (
          await employee.request.post('/api/auth/login', {
            data: { email: 'empleado@ferremax.pe', password: 'Empleado2026!' },
          })
        ).ok(),
      ).toBeTruthy();
      const seller = await employee.newPage();
      await seller.goto('/admin/clientes');
      await seller
        .getByPlaceholder('Buscar clientes por nombre, DNI / RUC, correo o teléfono…')
        .fill(email);
      await expect(seller.locator('tbody tr')).toHaveCount(1);
      await expect(seller.getByRole('button', { name: 'Añadir cliente', exact: true })).toHaveCount(
        0,
      );
      await seller.getByRole('button', { name: 'Ver cliente ' + name, exact: true }).click();
      await expect(seller.getByRole('dialog')).toContainText('CONFIRMADO');
    } finally {
      await employee.close();
    }
  } finally {
    if (saleId)
      expect(
        (await request.post('/api/admin/sales/' + saleId + '/cancel', { headers, data: {} })).ok(),
      ).toBeTruthy();
  }
});
