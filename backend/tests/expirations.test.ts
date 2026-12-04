import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { JsonRepository } from '../src/config/repository.js';
import { seedData } from '../src/config/seed-data.js';

test('solo el administrador corrige la fecha de un lote y el stock vendible se recalcula', async () => {
  const repo = new JsonRepository(await seedData());
  const server = createApp(repo).listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const url = `http://127.0.0.1:${(server.address() as any).port}/api`;
  const login = async (email: string, password: string) => {
    const response = await fetch(url + '/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    return (await response.json()).accessToken as string;
  };
  try {
    const employee = await login('empleado@ferremax.pe', 'Empleado2026!');
    const admin = await login('admin@ferremax.pe', 'FerreMax2026!');
    const endpoint = url + '/admin/inventory/lots/lot-2/expiration';
    const request = (token: string, expiresAt: string) =>
      fetch(endpoint, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({ expiresAt }),
      });
    assert.equal((await request(employee, '2030-01-01')).status, 403);
    assert.equal((await request(admin, '2026-02-30')).status, 400);
    const before = await (
      await fetch(url + '/admin/inventory', {
        headers: { Authorization: 'Bearer ' + admin },
      })
    ).json();
    const productId = before.lots.find((lot: any) => lot.id === 'lot-2').productId;
    const availableBefore = before.products.find(
      (product: any) => product.id === productId,
    ).availableStock;
    const updated = await request(admin, '2030-01-01');
    assert.equal(updated.status, 200);
    assert.equal((await updated.json()).expiresAt, '2030-01-01');
    const after = await (
      await fetch(url + '/admin/inventory', {
        headers: { Authorization: 'Bearer ' + admin },
      })
    ).json();
    const availableAfter = after.products.find(
      (product: any) => product.id === productId,
    ).availableStock;
    assert.ok(availableAfter > availableBefore);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
  }
});
