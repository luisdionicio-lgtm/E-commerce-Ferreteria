import test from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { createApp } from '../src/app.js';
import { JsonRepository } from '../src/config/repository.js';
import { seedData } from '../src/config/seed-data.js';
import { env } from '../src/config/env.js';

test('Seguridad HTTP: origen, tokens manipulados, privilegios, cookies, revocación y límites', async () => {
  const repo = new JsonRepository(await seedData());
  const server = createApp(repo).listen(0, '127.0.0.1');
  await new Promise<void>((r) => server.once('listening', r));
  const base = `http://127.0.0.1:${(server.address() as any).port}/api`;
  const post = (path: string, data: unknown, headers: Record<string, string> = {}) =>
    fetch(base + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(data),
    });
  try {
    const health = await fetch(base + '/health');
    assert.equal(health.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(health.headers.get('x-powered-by'), null);
    assert.equal(health.headers.get('x-frame-options'), 'SAMEORIGIN');
    assert.ok(health.headers.get('content-security-policy'));
    const admin = await post('/auth/login', {
      email: 'admin@ferremax.pe',
      password: 'FerreMax2026!',
    });
    const session = await admin.json();
    assert.deepEqual(Object.keys(session.user).sort(), [
      'avatarUrl',
      'email',
      'id',
      'name',
      'role',
    ]);
    const cookies = admin.headers.get('set-cookie')!;
    assert.match(cookies, /HttpOnly/);
    assert.match(cookies, /SameSite=Strict/);
    assert.match(cookies, /Path=\/api\/auth/);
    const cookie = cookies.split(';')[0];
    const auth = { Authorization: `Bearer ${session.accessToken}` };
    assert.equal(
      (
        await post(
          '/admin/categories',
          { name: 'CSRF' },
          { ...auth, Origin: 'https://attacker.test' },
        )
      ).status,
      403,
    );
    assert.equal((await fetch(base + '/admin/users')).status, 401);
    for (const raw of [
      jwt.sign({ sub: 'admin' }, 'attacker-secret', {
        issuer: 'ferremax',
        audience: 'ferremax-web',
      }),
      jwt.sign({ sub: 'admin' }, env.secret, {
        expiresIn: -1,
        issuer: 'ferremax',
        audience: 'ferremax-web',
      }),
      jwt.sign({ sub: 'admin' }, env.secret, { issuer: 'wrong-issuer', audience: 'ferremax-web' }),
      jwt.sign({ sub: 'admin' }, '', { algorithm: 'none' }),
    ])
      assert.equal(
        (await fetch(base + '/admin/users', { headers: { Authorization: 'Bearer ' + raw } }))
          .status,
        401,
      );
    const employee = await (
      await post('/auth/login', { email: 'empleado@ferremax.pe', password: 'Empleado2026!' })
    ).json();
    const employeeAuth = { Authorization: 'Bearer ' + employee.accessToken };
    for (const path of ['/admin/users'])
      assert.equal((await fetch(base + path, { headers: employeeAuth })).status, 403);
    assert.equal(
      (
        await post(
          '/admin/payments/unknown/review',
          { decision: 'approve', note: 'Intento no autorizado' },
          employeeAuth,
        )
      ).status,
      403,
    );
    assert.equal(
      (await post('/admin/categories', { name: 'Intento empleado' }, employeeAuth)).status,
      403,
    );
    assert.equal(
      (
        await post('/auth/register', {
          name: 'Ataque',
          email: 'attack@example.test',
          password: 'ClaveSegura2026!',
          role: 'ADMIN',
        })
      ).status,
      400,
    );
    const customer = await (
      await post('/auth/register', {
        name: 'Cliente prueba',
        email: 'customer-sec@example.test',
        password: 'ClaveSegura2026!',
      })
    ).json();
    assert.equal(
      (
        await fetch(base + '/admin/dashboard', {
          headers: { Authorization: 'Bearer ' + customer.accessToken },
        })
      ).status,
      403,
    );
    assert.equal(
      (await post('/auth/login', { email: "' OR 1=1 --", password: 'none' })).status,
      400,
    );
    assert.equal((await post('/auth/logout', {}, { Cookie: cookie })).status, 200);
    assert.equal((await post('/auth/refresh', {}, { Cookie: cookie })).status, 401);
    let limited: Response | undefined;
    for (let i = 0; i < 26; i++) {
      limited = await post('/auth/login', { email: 'absent@example.test', password: 'wrong' });
      if (limited.status === 429) break;
    }
    assert.equal(limited?.status, 429);
    assert.ok(limited?.headers.get('retry-after'));
  } finally {
    await new Promise<void>((r) => server.close(() => r()));
  }
});
