import test from 'node:test';
import assert from 'node:assert/strict';
import { JsonRepository } from '../src/config/repository.js';
import { seedData } from '../src/config/seed-data.js';
import { AuthLimitStore } from '../src/middlewares/auth-limit-store.js';

test('Límite de acceso compartido: dos instancias, expiración y datos mínimos', async () => {
  const repo = new JsonRepository(await seedData());
  const first = new AuthLimitStore(repo);
  const second = new AuthLimitStore(repo);
  assert.equal((await first.increment('192.0.2.1')).totalHits, 1);
  assert.equal((await second.increment('192.0.2.1')).totalHits, 2);
  const rows = await repo.read((u) => u.all('rateLimits'));
  assert.equal(rows.length, 1);
  assert.ok(!JSON.stringify(rows).includes('192.0.2.1'));
  await repo.transaction((u) =>
    u.update('rateLimits', rows[0].id, { resetAt: '2000-01-01T00:00:00.000Z' }),
  );
  assert.equal((await second.increment('192.0.2.1')).totalHits, 1);
  await first.decrement('192.0.2.1');
  await first.decrement('192.0.2.1');
  assert.equal((await repo.read((u) => u.get('rateLimits', rows[0].id)))?.hits, 0);
  await second.resetKey('192.0.2.1');
  assert.equal((await repo.read((u) => u.all('rateLimits'))).length, 0);
});
