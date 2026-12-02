import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { JsonRepository } from '../src/config/repository.js';
import { seedData } from '../src/config/seed-data.js';
import { register } from '../src/modules/auth/auth.service.js';

test('Preferencias: persistencia por cuenta, validación e aislamiento entre usuarios', async () => {
  const repo = new JsonRepository(await seedData());
  const one = await register(repo, {
    name: 'Cliente uno',
    email: 'one@example.test',
    password: 'PruebaSegura2026!',
  });
  const two = await register(repo, {
    name: 'Cliente dos',
    email: 'two@example.test',
    password: 'PruebaSegura2026!',
  });
  const server = createApp(repo).listen(0, '127.0.0.1');
  await new Promise<void>((r) => server.once('listening', r));
  const url = `http://127.0.0.1:${(server.address() as any).port}/api/me/preferences`;
  const headers = {
    Authorization: 'Bearer ' + one.accessToken,
    'Content-Type': 'application/json',
  };
  try {
    assert.equal((await fetch(url)).status, 401);
    const input = {
      cart: [
        { productId: 'prod-1', quantity: 2 },
        { productId: 'prod-1', quantity: 1 },
        { productId: 'missing', quantity: 3 },
      ],
      favorites: ['prod-1', 'prod-1', 'missing'],
    };
    assert.equal(
      (
        await fetch(url, {
          method: 'PUT',
          headers,
          body: JSON.stringify({ ...input, userId: two.user.id }),
        })
      ).status,
      400,
    );
    assert.equal(
      (
        await fetch(url, {
          method: 'PUT',
          headers,
          body: JSON.stringify({ ...input, cart: [{ productId: 'prod-1', quantity: -1 }] }),
        })
      ).status,
      400,
    );
    const written = await fetch(url, { method: 'PUT', headers, body: JSON.stringify(input) });
    assert.equal(written.status, 200);
    const expected = { cart: [{ productId: 'prod-1', quantity: 2 }], favorites: ['prod-1'] };
    assert.deepEqual(await written.json(), expected);
    const read = await fetch(url, { headers });
    assert.deepEqual(await read.json(), expected);
    assert.match(read.headers.get('cache-control')!, /no-store/);
    const other = await fetch(url, { headers: { Authorization: 'Bearer ' + two.accessToken } });
    assert.deepEqual(await other.json(), { cart: [], favorites: [] });
    assert.equal((await repo.read((u) => u.all('preferences'))).length, 1);
  } finally {
    await new Promise<void>((r) => server.close(() => r()));
  }
});
