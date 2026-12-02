import { createHash } from 'node:crypto';
import type { Store } from 'express-rate-limit';
import type { Repository } from '../shared/types.js';

// El límite de acceso es compartido por todas las instancias serverless.
export class AuthLimitStore implements Store {
  localKeys = false;
  private windowMs = 15 * 60000;
  constructor(private repo: Repository) {}
  init(options: { windowMs: number }) {
    this.windowMs = options.windowMs;
  }
  private id(key: string) {
    return createHash('sha256')
      .update('auth:' + key)
      .digest('hex');
  }
  async increment(key: string) {
    return this.repo.transaction(async (unit) => {
      const id = this.id(key);
      const saved = await unit.get('rateLimits', id);
      const now = Date.now();
      const resetTime =
        saved && Date.parse(saved.resetAt) > now
          ? new Date(saved.resetAt)
          : new Date(now + this.windowMs);
      const hits = saved && Date.parse(saved.resetAt) > now ? saved.hits + 1 : 1;
      if (saved) await unit.update('rateLimits', id, { hits, resetAt: resetTime.toISOString() });
      else await unit.create('rateLimits', { id, hits, resetAt: resetTime.toISOString() });
      return { totalHits: hits, resetTime };
    });
  }
  async decrement(key: string) {
    await this.repo.transaction(async (unit) => {
      const row = await unit.get('rateLimits', this.id(key));
      if (row) await unit.update('rateLimits', row.id, { hits: Math.max(0, row.hits - 1) });
    });
  }
  async resetKey(key: string) {
    await this.repo.transaction(async (unit) => {
      const id = this.id(key);
      if (await unit.get('rateLimits', id)) await unit.remove('rateLimits', id);
    });
  }
}
