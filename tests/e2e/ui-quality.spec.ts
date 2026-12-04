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
  const adminSections = [
    'dashboard',
    'productos',
    'ofertas',
    'categorias',
    'inventario',
    'compras',
    'ventas',
    'pedidos',
    'pagos',
    'proveedores',
    'clientes',
    'vencimientos',
    'renovaciones',
    'reportes',
    'usuarios',
    'configuracion',
  ];
  const navigation = page.getByRole('navigation', { name: 'Navegación del panel' });
  for (const section of adminSections) {
    await expect(navigation.locator(`a[href="/admin/${section}"]`)).toHaveCount(1);
  }
  await expect(page.locator('.overview-heading strong')).toBeVisible();
  await expect(page.locator('.overview-product-row')).toHaveCount(2);
  const dashboard = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
  expect(dashboard.violations).toEqual([]);
  const catalogToggle = navigation.getByRole('button', { name: 'Catálogo' });
  const salesToggle = navigation.getByRole('button', { name: 'Ventas' });
  await expect(catalogToggle).toHaveAttribute('aria-expanded', 'true');
  await catalogToggle.click();
  await expect(navigation.locator('a[href="/admin/productos"]')).toBeHidden();
  await expect(catalogToggle).toHaveAttribute('aria-expanded', 'false');
  await catalogToggle.focus();
  await page.keyboard.press('Enter');
  await expect(navigation.locator('a[href="/admin/productos"]')).toBeVisible();
  await salesToggle.click();
  await expect(navigation.locator('a[href="/admin/ventas"]')).toBeHidden();
  await page.getByRole('link', { name: 'Nueva venta' }).click();
  await expect(page).toHaveURL(/admin\/ventas/);
  await expect(salesToggle).toHaveAttribute('aria-expanded', 'false');
  await expect(navigation.locator('a[href="/admin/ventas"]')).toBeHidden();
  await salesToggle.click();
  await expect(salesToggle).toHaveAttribute('aria-expanded', 'true');
  await expect(navigation.locator('a[href="/admin/ventas"]')).toBeVisible();
  await catalogToggle.click();
  await navigation.getByRole('link', { name: 'Vista general' }).click();
  await page.getByRole('link', { name: 'Registrar producto' }).click();
  await expect(page).toHaveURL(/admin\/productos/);
  await expect(catalogToggle).toHaveAttribute('aria-expanded', 'false');
  await expect(navigation.locator('a[href="/admin/productos"]')).toBeHidden();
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
  await page.route('**/api/admin/orders', async (route) => {
    await route.fulfill({
      json: {
        records: [
          {
            id: 'pedido-uno',
            customerName: 'Juan Rojas',
            phone: '999123456',
            status: 'PENDIENTE',
            fulfillmentStatus: 'POR_PREPARAR',
            total: 28990,
            createdAt: new Date().toISOString(),
          },
          {
            id: 'pedido-dos',
            customerName: 'María García',
            phone: '999123456',
            status: 'CONFIRMADO',
            fulfillmentStatus: 'EN_PREPARACION',
            total: 15200,
            createdAt: new Date().toISOString(),
          },
          {
            id: 'pedido-tres',
            customerName: 'Carlos Salinas',
            phone: '999123456',
            status: 'ANULADO',
            fulfillmentStatus: 'POR_PREPARAR',
            total: 76050,
            createdAt: new Date().toISOString(),
          },
        ],
        items: [
          { id: 'item-uno', orderId: 'pedido-uno', productId: 'prod-1', quantity: 5, price: 5798 },
          { id: 'item-dos', orderId: 'pedido-dos', productId: 'prod-1', quantity: 3, price: 5067 },
          {
            id: 'item-tres',
            orderId: 'pedido-tres',
            productId: 'prod-1',
            quantity: 8,
            price: 9506,
          },
        ],
        payments: [],
      },
    });
  });
  await page.goto('/admin/pedidos');
  await expect(page.locator('.orders-panel tbody tr')).toHaveCount(3);
  await expect(page.getByRole('link', { name: 'Pedidos web', exact: true })).toHaveClass(/active/);
  await page.getByRole('button', { name: 'Pendientes (1)' }).click();
  await expect(page.locator('.orders-panel tbody tr')).toHaveCount(1);
  await page.getByRole('button', { name: 'Todos (3)' }).click();
  await page.getByPlaceholder('Buscar por código, cliente o producto…').fill('María');
  await expect(page.locator('.orders-panel tbody tr')).toHaveCount(1);
  await page.getByPlaceholder('Buscar por código, cliente o producto…').fill('');
  await page.getByRole('button', { name: /Ver pedido pedido-u/ }).click();
  await expect(page.getByText('Juan Rojas').last()).toBeVisible();
  await page.getByRole('button', { name: 'Cerrar', exact: true }).click();
  await page.getByRole('button', { name: 'Nuevo pedido' }).click();
  await expect(page.getByRole('dialog', { name: 'Nuevo pedido web' })).toBeVisible();
  await page.getByRole('button', { name: 'Cerrar', exact: true }).click();
  const orders = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
  expect(orders.violations).toEqual([]);
  await page.route('**/api/admin/payments', async (route) => {
    const now = new Date().toISOString();
    await route.fulfill({
      json: [
        {
          id: 'pago-uno',
          orderId: 'pedido-uno',
          customerName: 'Juan Rojas',
          orderStatus: 'PENDIENTE',
          method: 'YAPE',
          mode: 'manual',
          status: 'EN_REVISION',
          amount: 28990,
          currency: 'PEN',
          reference: 'OPERACION 123456',
          refundReference: null,
          reviewNote: '',
          reviewedBy: null,
          createdAt: now,
          updatedAt: now,
        },
        {
          id: 'pago-dos',
          orderId: 'pedido-dos',
          customerName: 'María García',
          orderStatus: 'CONFIRMADO',
          method: 'YAPE',
          mode: 'manual',
          status: 'APROBADO',
          amount: 15200,
          currency: 'PEN',
          reference: 'OPERACION 654321',
          refundReference: null,
          reviewNote: 'Abono verificado',
          reviewedBy: 'admin',
          createdAt: now,
          updatedAt: now,
        },
        {
          id: 'pago-tres',
          orderId: 'pedido-tres',
          customerName: 'Carlos Salinas',
          orderStatus: 'ANULADO',
          method: 'YAPE',
          mode: 'demo',
          status: 'REEMBOLSO_PENDIENTE',
          amount: 76050,
          currency: 'PEN',
          reference: 'DEMO 123456',
          refundReference: null,
          reviewNote: '',
          reviewedBy: null,
          createdAt: now,
          updatedAt: now,
        },
      ],
    });
  });
  await page.goto('/admin/pagos');
  await expect(page.locator('.payments-panel tbody tr')).toHaveCount(3);
  await expect(page.getByRole('link', { name: 'Pagos de pedidos', exact: true })).toHaveClass(
    /active/,
  );
  await page.getByRole('button', { name: 'Pendientes (1)' }).click();
  await expect(page.locator('.payments-panel tbody tr')).toHaveCount(1);
  await page.getByRole('button', { name: 'Todos (3)' }).click();
  await page.getByPlaceholder('Buscar pedido, cliente u operación…').fill('María');
  await expect(page.locator('.payments-panel tbody tr')).toHaveCount(1);
  await page.getByPlaceholder('Buscar pedido, cliente u operación…').fill('');
  await page.getByRole('button', { name: 'Más filtros' }).click();
  await page.getByLabel('Filtrar pagos por modo').selectOption('demo');
  await expect(page.locator('.payments-panel tbody tr')).toHaveCount(1);
  await page.getByLabel('Filtrar pagos por modo').selectOption('all');
  await page.getByRole('button', { name: 'Ver pago FM-PEDIDO-' }).first().click();
  await expect(page.getByRole('dialog', { name: 'Pago de FM-PEDIDO-' })).toBeVisible();
  await page.getByRole('button', { name: 'Cerrar', exact: true }).click();
  await page.getByRole('button', { name: 'Aprobar pago FM-PEDIDO-' }).click();
  await expect(page.getByRole('dialog', { name: 'Verificar pago del pedido' })).toBeVisible();
  await page.getByRole('button', { name: 'Cerrar', exact: true }).click();
  const payments = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
  expect(payments.violations).toEqual([]);
  await page.route('**/api/admin/sales', async (route) => {
    await route.fulfill({
      json: {
        records: [
          {
            id: 'venta-cliente-uno',
            customerId: 'cli-1',
            status: 'CONFIRMADA',
            total: 12000,
            createdAt: new Date().toISOString(),
          },
          {
            id: 'venta-cliente-anulada',
            customerId: 'cli-2',
            status: 'ANULADA',
            total: 20000,
            createdAt: new Date().toISOString(),
          },
        ],
        items: [],
      },
    });
  });
  // Esta revisión visual usa los contactos manuales de muestra; las altas web
  // y sus pedidos se verifican sin interceptar en customer-directory.spec.ts.
  await page.route('**/api/admin/customers', async (route) => {
    const response = await route.fetch();
    const rows = await response.json();
    await route.fulfill({ response, json: rows.filter((customer: any) => !customer.userId) });
  });
  await page.goto('/admin/clientes');
  await expect(page.locator('.clients-panel tbody tr')).toHaveCount(2);
  await expect(page.locator('.clients-stat-3 strong')).toContainText('120.00');
  await expect(
    page.locator('.clients-panel tbody tr').first().locator('.client-date'),
  ).not.toHaveText('—');
  await expect(page.getByRole('link', { name: 'Clientes', exact: true })).toHaveClass(/active/);
  await page.getByRole('button', { name: 'Inactivos (0)' }).click();
  await expect(page.locator('.clients-panel tbody tr')).toHaveCount(0);
  await page.getByRole('button', { name: 'Todos (2)' }).click();
  await page
    .getByPlaceholder('Buscar clientes por nombre, DNI / RUC, correo o teléfono…')
    .fill('Jorge');
  await expect(page.locator('.clients-panel tbody tr')).toHaveCount(1);
  await page.getByPlaceholder('Buscar clientes por nombre, DNI / RUC, correo o teléfono…').fill('');
  await page.getByRole('button', { name: 'Ver cliente Constructora Horizonte' }).click();
  await expect(page.getByRole('dialog', { name: 'Cliente: Constructora Horizonte' })).toBeVisible();
  await page.getByRole('button', { name: 'Cerrar', exact: true }).click();
  await page.getByRole('button', { name: 'Editar cliente Constructora Horizonte' }).click();
  await expect(page.getByRole('dialog', { name: 'Editar cliente' })).toBeVisible();
  await page.getByRole('button', { name: 'Cerrar', exact: true }).click();
  await page.getByRole('button', { name: 'Añadir cliente' }).click();
  await expect(page.getByRole('dialog', { name: 'Añadir cliente' })).toBeVisible();
  await page.getByRole('button', { name: 'Cerrar', exact: true }).click();
  const clients = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
  expect(clients.violations).toEqual([]);
  await page.goto('/admin/proveedores');
  await expect(page.locator('.suppliers-panel tbody tr')).toHaveCount(3);
  await expect(page.getByRole('link', { name: 'Proveedores', exact: true })).toHaveClass(/active/);
  await page.getByRole('button', { name: 'Inactivos (0)' }).click();
  await expect(page.locator('.suppliers-panel tbody tr')).toHaveCount(0);
  await page.getByRole('button', { name: 'Todos (3)' }).click();
  await page.getByPlaceholder('Buscar proveedores por nombre, RUC o teléfono…').fill('Andinos');
  await expect(page.locator('.suppliers-panel tbody tr')).toHaveCount(1);
  await page.getByPlaceholder('Buscar proveedores por nombre, RUC o teléfono…').fill('');
  await page.getByRole('button', { name: 'Ver proveedor Distribuidora del Pacífico' }).click();
  await expect(
    page.getByRole('dialog', { name: 'Proveedor: Distribuidora del Pacífico' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Cerrar', exact: true }).click();
  await page.getByRole('button', { name: 'Editar proveedor Distribuidora del Pacífico' }).click();
  await expect(page.getByRole('dialog', { name: 'Editar proveedor' })).toBeVisible();
  await page.getByRole('button', { name: 'Cerrar', exact: true }).click();
  await page.getByRole('button', { name: 'Añadir proveedor' }).click();
  await expect(page.getByRole('dialog', { name: 'Añadir proveedor' })).toBeVisible();
  await page.getByRole('button', { name: 'Cerrar', exact: true }).click();
  const suppliers = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
  expect(suppliers.violations).toEqual([]);
  await page.goto('/admin/vencimientos');
  await expect(page.locator('.expirations-panel tbody tr')).toHaveCount(2);
  await expect(page.getByRole('link', { name: 'Vencimientos', exact: true })).toHaveClass(/active/);
  await page.getByRole('button', { name: 'Próximos (0)' }).click();
  await expect(page.locator('.expirations-panel tbody tr')).toHaveCount(0);
  await page.getByRole('button', { name: 'Vencidos (2)' }).click();
  await expect(page.locator('.expirations-panel tbody tr')).toHaveCount(2);
  await page.getByRole('button', { name: 'Ver lote L-2026-002' }).click();
  await expect(page.getByRole('dialog', { name: 'Lote: L-2026-002' })).toBeVisible();
  await page.getByRole('button', { name: 'Cerrar', exact: true }).click();
  await page.getByRole('button', { name: 'Editar vencimiento del lote L-2026-002' }).click();
  await expect(page.getByRole('dialog', { name: 'Editar vencimiento: L-2026-002' })).toBeVisible();
  await expect(page.getByLabel('Fecha de vencimiento')).toHaveValue('2026-11-18');
  await page.getByRole('button', { name: 'Cerrar', exact: true }).click();
  const expirations = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
  expect(expirations.violations).toEqual([]);
  await page.goto('/admin/categorias');
  await expect(page.locator('.categories-panel tbody tr')).toHaveCount(6);
  await expect(page.getByRole('link', { name: 'Categorías', exact: true })).toHaveClass(/active/);
  await page.getByRole('button', { name: 'Inactivas (0)' }).click();
  await expect(page.locator('.categories-panel tbody tr')).toHaveCount(0);
  await page.getByRole('button', { name: 'Todas (6)' }).click();
  await page.getByPlaceholder('Buscar categorías por nombre…').fill('Pinturas');
  await expect(page.locator('.categories-panel tbody tr')).toHaveCount(1);
  await page.getByPlaceholder('Buscar categorías por nombre…').fill('');
  await page.getByRole('button', { name: 'Ver categoría Herramientas' }).click();
  await expect(page.getByRole('dialog', { name: 'Categoría: Herramientas' })).toBeVisible();
  await page.getByRole('button', { name: 'Cerrar', exact: true }).click();
  await page.getByRole('button', { name: 'Editar categoría Herramientas' }).click();
  await expect(page.getByRole('dialog', { name: 'Editar categoría' })).toBeVisible();
  await page.getByRole('button', { name: 'Cerrar', exact: true }).click();
  await page.getByRole('button', { name: 'Añadir categoría' }).click();
  await expect(page.getByRole('dialog', { name: 'Añadir categoría' })).toBeVisible();
  await page.getByRole('button', { name: 'Cerrar', exact: true }).click();
  const categories = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
  expect(categories.violations).toEqual([]);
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
