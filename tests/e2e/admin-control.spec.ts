import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('Control administrativo: renovaciones, usuarios, reportes y configuración funcionan en escritorio y móvil', async ({
  page,
  request,
}, info) => {
  test.setTimeout(150000);
  await page.goto('/ingresar');
  await page.getByLabel('Correo electrónico').fill('admin@ferremax.pe');
  await page.getByLabel('Contraseña', { exact: true }).fill('FerreMax2026!');
  const logged = page.waitForResponse(
    (r) => r.url().endsWith('/api/auth/login') && r.request().method() === 'POST',
  );
  await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
  const session = await (await logged).json();
  await expect(page).toHaveURL(/admin\/dashboard/);
  const headers = { Authorization: `Bearer ${session.accessToken}` };
  const stamp = Date.now(),
    name = `Renovación UI ${stamp}`;
  await page.goto('/admin/renovaciones');
  await page.getByRole('button', { name: 'Añadir renovación', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Documento o mantenimiento').fill(name);
  await dialog.getByLabel('Próxima fecha').fill('2999-12-31');
  await dialog.getByLabel('Responsable').fill('Equipo de pruebas');
  await dialog.getByLabel('Notas').fill('Verificación local del nuevo panel');
  await dialog.getByRole('button', { name: 'Guardar renovación' }).click();
  await expect(dialog).toHaveCount(0);
  await page.getByPlaceholder('Buscar documento o responsable…').fill(name);
  await expect(page.locator('tbody tr')).toHaveCount(1);
  await page.getByRole('button', { name: `Completar ${name}`, exact: true }).click();
  await page.getByRole('button', { name: 'Confirmar operación', exact: true }).click();
  await expect(page.locator('tbody')).toContainText('completado');
  await page.getByRole('button', { name: 'Pendientes', exact: true }).click();
  await expect(page.locator('tbody tr')).toHaveCount(0);
  await page.getByRole('button', { name: 'Completadas', exact: true }).click();
  await expect(page.locator('tbody tr')).toHaveCount(1);
  await page.goto('/admin/usuarios');
  await page.getByRole('button', { name: 'Añadir usuario', exact: true }).click();
  await dialog.getByLabel('Nombre completo').fill(`Cliente UI ${stamp}`);
  await dialog.getByLabel('Correo electrónico').fill(`control-${stamp}@example.test`);
  await dialog.getByLabel('Contraseña (mínimo 10 caracteres)').fill('ClienteSeguro2026!');
  await dialog.getByRole('button', { name: 'Guardar usuario' }).click();
  await expect(dialog).toHaveCount(0);
  await page.getByPlaceholder('Buscar nombre o correo…').fill(`Cliente UI ${stamp}`);
  await expect(page.locator('tbody')).toContainText('Cliente');
  await page.getByRole('button', { name: `Editar Cliente UI ${stamp}`, exact: true }).click();
  await expect(dialog.getByLabel('Rol', { exact: true })).toHaveValue('CUSTOMER');
  await dialog.getByRole('button', { name: 'Guardar usuario' }).click();
  await expect(dialog).toHaveCount(0);
  await page.getByRole('button', { name: `Desactivar Cliente UI ${stamp}`, exact: true }).click();
  await page.getByRole('button', { name: 'Confirmar operación', exact: true }).click();
  await expect(page.locator('tbody')).toContainText('inactivo');
  // Datos de lectura controlados para comprobar filtros y CSV sin registrar ventas.
  await page.route('**/api/admin/reports/sales', (route) =>
    route.fulfill({
      json: {
        sales: [
          {
            id: 'reporte-verificado',
            createdAt: '2026-12-01T12:00:00Z',
            status: 'CONFIRMADA',
            payment: 'EFECTIVO',
            total: 12500,
          },
        ],
        items: [],
        summary: {},
      },
    }),
  );
  await page.goto('/admin/reportes');
  await page.getByLabel('Desde', { exact: true }).fill('2999-01-01');
  await expect(
    page.getByText('No hay ventas confirmadas para el período seleccionado.'),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Exportar CSV', exact: true })).toBeDisabled();
  await page.getByRole('button', { name: 'Limpiar', exact: true }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exportar CSV', exact: true }).click();
  expect((await download).suggestedFilename()).toContain('reporte-ventas');
  const settings = await (await request.get('/api/admin/settings', { headers })).json();
  await page.goto('/admin/configuracion');
  await expect(page.getByRole('button', { name: 'Guardar configuración' })).toBeDisabled();
  await page.getByLabel('Nombre comercial').fill('Cambio descartado');
  await page.getByRole('button', { name: 'Descartar cambios' }).click();
  await expect(page.getByLabel('Nombre comercial')).toHaveValue(settings.name);
  try {
    await page.getByLabel('Nombre comercial').fill('Tienda control UI');
    await page.getByRole('button', { name: 'Guardar configuración' }).click();
    await expect(page.getByLabel('Nombre comercial')).toHaveValue('Tienda control UI');
    await expect
      .poll(async () => (await (await request.get('/api/admin/settings', { headers })).json()).name)
      .toBe('Tienda control UI');
    await page.reload();
    await expect(page.getByLabel('Nombre comercial')).toHaveValue('Tienda control UI');
  } finally {
    await request.patch('/api/admin/settings', { headers, data: settings });
  }
  for (const slug of ['renovaciones', 'reportes', 'usuarios', 'configuracion']) {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto('/admin/' + slug);
    await expect(page.locator('.control-hero h1')).toBeVisible();
    await expect(page.locator('.loading')).toHaveCount(0);
    const audit = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
    expect(audit.violations, slug).toEqual([]);
    await page.screenshot({ path: info.outputPath(slug + '-desktop.png'), fullPage: true });
    await page.setViewportSize({ width: 390, height: 844 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      slug,
    ).toBeTruthy();
    await expect
      .poll(
        async () =>
          (await page.locator('.sidebar').boundingBox())!.x +
          (await page.locator('.sidebar').boundingBox())!.width,
      )
      .toBeLessThanOrEqual(0);
    const mobileAudit = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
    expect(mobileAudit.violations, slug + ' móvil').toEqual([]);
    await page.screenshot({
      path: info.outputPath(slug + '-mobile.png'),
      fullPage: true,
      animations: 'disabled',
    });
  }
});
