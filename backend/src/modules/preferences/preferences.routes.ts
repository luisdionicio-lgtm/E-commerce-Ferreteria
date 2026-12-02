import { Router } from 'express';
import { z } from 'zod';
import type { Repository } from '../../shared/types.js';
import { authenticate } from '../../middlewares/security.js';
import { wrap } from '../../shared/http.js';

const schema = z
  .object({
    cart: z
      .array(
        z
          .object({
            productId: z.string().min(1).max(191),
            quantity: z.number().int().min(1).max(999),
          })
          .strict(),
      )
      .max(100),
    favorites: z.array(z.string().min(1).max(191)).max(200),
  })
  .strict();
export function preferenceRoutes(repo: Repository) {
  const router = Router();
  router.use(authenticate(repo));
  router.use((_req, res, next) => {
    res.set('Cache-Control', 'private, no-store');
    next();
  });
  router.get(
    '/',
    wrap(async (_req, res) => {
      const row = await repo.read((u) => u.get('preferences', res.locals.user.id));
      res.json(
        row
          ? { cart: JSON.parse(row.cart), favorites: JSON.parse(row.favorites) }
          : { cart: [], favorites: [] },
      );
    }),
  );
  router.put(
    '/',
    wrap(async (req, res) => {
      const input = schema.parse(req.body);
      const result = await repo.transaction(async (u) => {
        const products = new Set(
          (await u.all('products')).filter((p) => p.active).map((p) => p.id),
        );
        const quantities = new Map<string, number>();
        for (const item of input.cart)
          if (products.has(item.productId))
            quantities.set(
              item.productId,
              Math.max(quantities.get(item.productId) || 0, item.quantity),
            );
        const cart = [...quantities].map(([productId, quantity]) => ({ productId, quantity }));
        const favorites = [...new Set(input.favorites)].filter((id) => products.has(id));
        const id = res.locals.user.id;
        const row = {
          cart: JSON.stringify(cart),
          favorites: JSON.stringify(favorites),
          updatedAt: new Date().toISOString(),
        };
        if (await u.get('preferences', id)) await u.update('preferences', id, row);
        else await u.create('preferences', { id, userId: id, ...row });
        return { cart, favorites };
      });
      res.json(result);
    }),
  );
  return router;
}
