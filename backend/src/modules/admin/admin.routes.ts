import { customerDirectory, ensureCustomer } from '../customers/customers.service.js';
import { Router } from 'express';
import { z } from 'zod';
import type { Repository, Table, Unit } from '../../shared/types.js';
import {
  schemas,
  adjustmentSchema,
  expirationSchema,
  saleSchema,
  purchaseSchema,
  orderSchema,
} from './admin.schemas.js';
import { authenticate, admin } from '../../middlewares/security.js';
import { catalog } from '../catalog/catalog.service.js';
import { dashboard } from '../dashboard/dashboard.service.js';
import { adjust } from '../inventory/inventory.service.js';
import {
  createSale,
  createOrder,
  cancelSale,
  createPurchase,
  updatePurchase,
  cancelPurchase,
  receivePurchase,
} from '../operations/operations.service.js';
import { ensure } from '../../shared/errors.js';
import { randomUUID } from 'node:crypto';
import { hash } from 'bcryptjs';
import { adminPaymentRoutes } from '../payments/payments.routes.js';
import { cancelOrderPayment } from '../payments/payment-lifecycle.js';
import type { PaymentConfig } from '../payments/payment.config.js';
import { wrap } from '../../shared/http.js';
export { wrap } from '../../shared/http.js';
async function audit(u: Unit, userId: string, action: string, entity: string, entityId: string) {
  await u.create('auditLogs', {
    id: randomUUID(),
    userId,
    action,
    entity,
    entityId,
    createdAt: new Date().toISOString(),
  });
}
export function adminRoutes(repo: Repository, config: PaymentConfig) {
  const r = Router();
  r.use(authenticate(repo));
  r.use((_q, s, next) => {
    try {
      ensure(
        ['ADMIN', 'EMPLOYEE'].includes(s.locals.user.role),
        'Esta sección es exclusiva del personal',
        403,
      );
      next();
    } catch (e) {
      next(e);
    }
  });
  r.use('/payments', adminPaymentRoutes(repo, config));
  r.get(
    '/dashboard',
    wrap(async (_q: any, s: any) => s.json(await repo.read(dashboard))),
  );
  r.get(
    '/inventory',
    wrap(async (_q: any, s: any) =>
      s.json(
        await repo.read(async (u) => ({
          products: await catalog(u, true),
          lots: await u.all('lots'),
          movements: (await u.all('movements')).reverse(),
        })),
      ),
    ),
  );
  r.patch(
    '/inventory/lots/:id/expiration',
    admin,
    wrap(async (q: any, s: any) => {
      const { expiresAt } = expirationSchema.parse(q.body);
      s.json(
        await repo.transaction(async (u) => {
          ensure(await u.get('lots', q.params.id), 'Lote no encontrado', 404);
          const lot = await u.update('lots', q.params.id, { expiresAt });
          await audit(u, s.locals.user.id, 'EDITAR_VENCIMIENTO', 'lots', q.params.id);
          return lot;
        }),
      );
    }),
  );
  r.get(
    '/alerts/:type',
    wrap(async (q: any, s: any) => {
      const d = await repo.read(dashboard);
      s.json(q.params.type === 'low-stock' ? d.low : d.expiring);
    }),
  );
  for (const name of [
    'products',
    'categories',
    'suppliers',
    'customers',
    'renewals',
    'users',
  ] as const) {
    r.get(
      '/' + name,
      ...(name === 'users' ? [admin] : []),
      wrap(async (_q: any, s: any) => {
        const rows = await repo.read((u) =>
          name === 'customers'
            ? customerDirectory(u)
            : name === 'products'
              ? catalog(u, true)
              : u.all(name),
        );
        s.json(rows.map(({ passwordHash, ...v }: any) => v));
      }),
    );
    r.post(
      '/' + name,
      admin,
      wrap(async (q: any, s: any) => {
        const input = schemas[name].parse(q.body);
        const result = await repo.transaction(async (u) => {
          const id = randomUUID();
          const row: any = { ...input, id };
          if (name === 'users') {
            ensure(row.password, 'La contraseña es obligatoria');
            row.passwordHash = await hash(row.password, 12);
            delete row.password;
          }
          if (name === 'products') {
            ensure((await u.get('categories', row.categoryId))?.active, 'Categoría no disponible');
            ensure(!(await u.all('products')).some((p) => p.sku === row.sku), 'SKU duplicado', 409);
            row.slug = id;
          }
          if (name === 'users')
            ensure(
              !(await u.all('users')).some(
                (x) => x.email.toLowerCase() === row.email.toLowerCase(),
              ),
              'Correo duplicado',
              409,
            );
          await u.create(name, row);
          if (name === 'users') await ensureCustomer(u, row);
          await audit(u, s.locals.user.id, 'CREAR', name, id);
          const { passwordHash, ...safe } = row;
          return safe;
        });
        s.status(201).json(result);
      }),
    );
    r.patch(
      '/' + name + '/:id',
      admin,
      wrap(async (q: any, s: any) => {
        const input = schemas[name].parse(q.body);
        s.json(
          await repo.transaction(async (u) => {
            ensure(await u.get(name, q.params.id), 'Registro no encontrado', 404);
            const patch: any = { ...input };
            if (name === 'users') {
              ensure(
                q.params.id !== s.locals.user.id || (patch.active && patch.role === 'ADMIN'),
                'No puedes desactivar o quitar tu propio rol administrador',
              );
              ensure(
                !(await u.all('users')).some(
                  (x) =>
                    x.id !== q.params.id && x.email.toLowerCase() === patch.email.toLowerCase(),
                ),
                'Correo duplicado',
                409,
              );
              if (patch.password) patch.passwordHash = await hash(patch.password, 12);
              delete patch.password;
            }
            if (name === 'products') {
              ensure(
                (await u.get('categories', patch.categoryId))?.active,
                'Categoría no disponible',
              );
              ensure(
                !(await u.all('products')).some((p) => p.id !== q.params.id && p.sku === patch.sku),
                'SKU duplicado',
                409,
              );
            }
            const result = await u.update(name, q.params.id, patch);
            if (name === 'users') await ensureCustomer(u, result);
            await audit(u, s.locals.user.id, 'EDITAR', name, q.params.id);
            const { passwordHash, ...safe } = result;
            return safe;
          }),
        );
      }),
    );
    r.delete(
      '/' + name + '/:id',
      admin,
      wrap(async (q: any, s: any) => {
        await repo.transaction(async (u) => {
          ensure(await u.get(name, q.params.id), 'Registro no encontrado', 404);
          ensure(
            name !== 'users' || q.params.id !== s.locals.user.id,
            'No puedes desactivar tu usuario',
          );
          await u.update(
            name,
            q.params.id,
            name === 'renewals' ? { status: 'COMPLETADO' } : { active: false },
          );
          await audit(u, s.locals.user.id, 'DESACTIVAR', name, q.params.id);
        });
        s.json({ message: 'Registro actualizado' });
      }),
    );
  }
  r.post(
    '/inventory/adjustments',
    wrap(async (q: any, s: any) =>
      s.json(
        await repo.transaction(async (u) => {
          const result = await adjust(u, adjustmentSchema.parse(q.body), s.locals.user.id);
          await audit(u, s.locals.user.id, 'AJUSTE', 'inventory', q.body.lotId);
          return result;
        }),
      ),
    ),
  );
  for (const table of ['purchases', 'sales', 'orders'] as const)
    r.get(
      '/' + table,
      wrap(async (_q: any, s: any) =>
        s.json(
          await repo.read(async (u) => ({
            records: (await u.all(table)).reverse(),
            items: await u.all(
              table === 'purchases'
                ? 'purchaseItems'
                : table === 'sales'
                  ? 'saleItems'
                  : 'orderItems',
            ),
            ...(table === 'orders' ? { payments: await u.all('payments') } : {}),
          })),
        ),
      ),
    );
  r.post(
    '/orders',
    wrap(async (q: any, s: any) =>
      s.status(201).json(
        await repo.transaction(async (u) => {
          const order = await createOrder(u, orderSchema.parse(q.body));
          await audit(u, s.locals.user.id, 'CREAR', 'orders', order.id);
          return order;
        }),
      ),
    ),
  );
  r.post(
    '/purchases',
    wrap(async (q: any, s: any) =>
      s
        .status(201)
        .json(
          await repo.transaction((u) =>
            createPurchase(u, purchaseSchema.parse(q.body), s.locals.user.id),
          ),
        ),
    ),
  );
  r.patch(
    '/purchases/:id',
    wrap(async (q: any, s: any) =>
      s.json(
        await repo.transaction(async (u) => {
          const result = await updatePurchase(u, q.params.id, purchaseSchema.parse(q.body));
          await audit(u, s.locals.user.id, 'EDITAR', 'purchases', q.params.id);
          return result;
        }),
      ),
    ),
  );
  r.post(
    '/purchases/:id/cancel',
    wrap(async (q: any, s: any) =>
      s.json(
        await repo.transaction(async (u) => {
          const result = await cancelPurchase(u, q.params.id);
          await audit(u, s.locals.user.id, 'ANULAR', 'purchases', q.params.id);
          return result;
        }),
      ),
    ),
  );
  r.post(
    '/purchases/:id/receive',
    wrap(async (q: any, s: any) =>
      s.json(await repo.transaction((u) => receivePurchase(u, q.params.id, s.locals.user.id))),
    ),
  );
  r.post(
    '/sales',
    wrap(async (q: any, s: any) =>
      s
        .status(201)
        .json(
          await repo.transaction((u) => createSale(u, saleSchema.parse(q.body), s.locals.user.id)),
        ),
    ),
  );
  r.post(
    '/sales/:id/cancel',
    admin,
    wrap(async (q: any, s: any) =>
      s.json(await repo.transaction((u) => cancelSale(u, q.params.id, s.locals.user.id))),
    ),
  );
  r.post(
    '/orders/:id/cancel',
    wrap(async (q: any, s: any) =>
      s.json(
        await repo.transaction(async (u) => {
          const o = await u.get('orders', q.params.id);
          ensure(o?.status === 'PENDIENTE', 'Pedido ya procesado', 409);
          const payment = (await u.all('payments')).find((row) => row.orderId === q.params.id);
          ensure(
            !payment || payment.status !== 'EN_REVISION',
            'Revisa el pago reportado antes de anular el pedido',
            409,
          );
          await cancelOrderPayment(u, q.params.id);
          return u.update('orders', q.params.id, { status: 'ANULADO' });
        }),
      ),
    ),
  );
  r.patch(
    '/orders/:id/fulfillment',
    wrap(async (q: any, s: any) => {
      const input = z
        .object({ status: z.enum(['EN_PREPARACION', 'LISTO', 'ENTREGADO']) })
        .strict()
        .parse(q.body);
      s.json(
        await repo.transaction(async (u) => {
          const order = await u.get('orders', q.params.id);
          ensure(
            order?.status === 'CONFIRMADO',
            'Confirma el pedido antes de preparar su entrega',
            409,
          );
          const states = ['POR_PREPARAR', 'EN_PREPARACION', 'LISTO', 'ENTREGADO'];
          const current = order.fulfillmentStatus || 'POR_PREPARAR';
          ensure(
            input.status === current ||
              states.indexOf(input.status) === states.indexOf(current) + 1,
            'Avanza la entrega de una etapa a la vez',
            409,
          );
          await audit(u, s.locals.user.id, `ENTREGA_${input.status}`, 'orders', order.id);
          return u.update('orders', order.id, { fulfillmentStatus: input.status });
        }),
      );
    }),
  );
  r.get(
    '/settings',
    wrap(async (_q: any, s: any) => s.json(await repo.read((u) => u.get('settings', 'store')))),
  );
  r.patch(
    '/settings',
    admin,
    wrap(async (q: any, s: any) =>
      s.json(
        await repo.transaction(async (u) => {
          const result = await u.update('settings', 'store', schemas.settings.parse(q.body));
          await audit(u, s.locals.user.id, 'EDITAR', 'settings', 'store');
          return result;
        }),
      ),
    ),
  );
  r.get(
    '/audit',
    admin,
    wrap(async (_q: any, s: any) =>
      s.json(await repo.read(async (u) => (await u.all('auditLogs')).reverse())),
    ),
  );
  r.get(
    '/reports/sales',
    wrap(async (_q: any, s: any) =>
      s.json(
        await repo.read(async (u) => ({
          summary: await dashboard(u),
          sales: await u.all('sales'),
          items: await u.all('saleItems'),
        })),
      ),
    ),
  );
  return r;
}
