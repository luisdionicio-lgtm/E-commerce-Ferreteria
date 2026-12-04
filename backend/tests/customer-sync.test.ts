import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { JsonRepository } from '../src/config/repository.js';
import { seedData } from '../src/config/seed-data.js';
import { socialLogin } from '../src/modules/auth/oauth.js';
import { login, register } from '../src/modules/auth/auth.service.js';
import { customerDirectory } from '../src/modules/customers/customers.service.js';
import { createOrder, createSale } from '../src/modules/operations/operations.service.js';

test('Clientes web: Google, GitHub y registro generan un único contacto persistente sin adoptar contactos por correo', async () => {
  const repo = new JsonRepository(await seedData());
  const identity = {
    provider: 'google' as const,
    subject: 'externo-google',
    email: 'externo@gmail.com',
    name: 'Cliente externo',
  };
  await repo.transaction((u) =>
    u.create('customers', {
      id: 'manual-email',
      name: 'Contacto independiente',
      email: identity.email,
      document: '12345678',
      phone: '999111222',
      active: true,
    }),
  );
  const first = await socialLogin(repo, identity);
  await Promise.all([socialLogin(repo, identity), socialLogin(repo, identity)]);
  const github = await socialLogin(repo, {
    provider: 'github',
    subject: 'externo-github',
    email: 'github@example.test',
    name: 'Cliente GitHub',
  });
  const password = await register(repo, {
    name: 'Cliente local',
    email: 'password@example.test',
    password: 'ClienteSeguro2026!',
  });
  await login(repo, 'admin@ferremax.pe', 'FerreMax2026!');
  const contacts = await repo.read((u) => u.all('customers'));
  for (const session of [first, github, password])
    assert.equal(contacts.filter((c) => c.userId === session.user.id).length, 1);
  assert.ok(!contacts.find((c) => c.userId === 'admin'));
  assert.equal(contacts.find((c) => c.id === 'manual-email')?.userId, undefined);
  const contact = contacts.find((c) => c.userId === first.user.id)!;
  assert.equal(contact.document, '');
  assert.equal(contact.phone, '');
  const order = await repo.transaction((u) =>
    createOrder(
      u,
      {
        customerName: 'Destinatario del envío',
        phone: '999123456',
        address: 'Dirección de entrega',
        email: github.user.email,
        items: [{ productId: 'prod-1', quantity: 1 }],
      },
      first.user.id,
    ),
  );
  const updated = await repo.read((u) => u.get('customers', contact.id));
  assert.equal(updated?.phone, '999123456');
  assert.equal(updated?.address, 'Dirección de entrega');
  assert.equal(updated?.email, identity.email);
  let directory = await repo.read(customerDirectory);
  assert.equal(directory.find((c) => c.id === contact.id)?.orders[0].id, order.id);
  assert.equal(directory.find((c) => c.userId === github.user.id)?.orders.length, 0);
  await assert.rejects(
    repo.transaction((u) =>
      createSale(
        u,
        { orderId: order.id, customerId: 'manual-email', items: [], payment: 'EFECTIVO' },
        'admin',
      ),
    ),
    /titular/,
  );
  const sale = await repo.transaction((u) =>
    createSale(u, { orderId: order.id, items: [], payment: 'EFECTIVO' }, 'admin'),
  );
  assert.equal(sale.customerId, contact.id);
  const guest = await repo.transaction((u) =>
    createOrder(u, {
      customerName: 'Invitado',
      phone: '999111222',
      email: identity.email,
      items: [{ productId: 'prod-1', quantity: 1 }],
    }),
  );
  directory = await repo.read(customerDirectory);
  assert.equal(directory.find((c) => c.id === contact.id)?.orders.length, 1);
  assert.equal(guest.userId, null);
  const server = createApp(repo).listen(0, '127.0.0.1');
  await new Promise<void>((r) => server.once('listening', r));
  const base = `http://127.0.0.1:${(server.address() as any).port}/api`;
  try {
    for (const email of ['admin@ferremax.pe', 'empleado@ferremax.pe']) {
      const session = await login(
        repo,
        email,
        email.startsWith('admin') ? 'FerreMax2026!' : 'Empleado2026!',
      );
      const response = await fetch(base + '/admin/customers', {
        headers: { Authorization: 'Bearer ' + session.accessToken },
      });
      assert.equal(response.status, 200);
      const rows = await response.json();
      assert.equal(
        rows.find((r: any) => r.userId === first.user.id).orders[0].status,
        'CONFIRMADO',
      );
    }
    assert.equal(
      (
        await fetch(base + '/admin/customers', {
          headers: { Authorization: 'Bearer ' + first.accessToken },
        })
      ).status,
      403,
    );
  } finally {
    await new Promise<void>((r) => server.close(() => r()));
  }
});

test('Cliente antiguo: se recupera al iniciar sesión y un contacto inactivo no se reactiva por OAuth', async () => {
  const repo = new JsonRepository(await seedData());
  const identity = {
    provider: 'github' as const,
    subject: 'cuenta-antigua',
    email: 'antigua@example.test',
    name: 'Cliente antiguo',
  };
  const account = await socialLogin(repo, identity);
  await repo.transaction(async (u) => {
    for (const c of await u.all('customers'))
      if (c.userId === account.user.id) await u.remove('customers', c.id);
  });
  await socialLogin(repo, identity);
  const contacts = await repo.read((u) => u.all('customers'));
  const contact = contacts.find((c) => c.userId === account.user.id)!;
  assert.ok(contact);
  await repo.transaction((u) =>
    u.update('customers', contact.id, { active: false, document: '87654321' }),
  );
  await socialLogin(repo, identity);
  const recovered = await repo.read((u) => u.get('customers', contact.id));
  assert.equal(recovered?.active, false);
  assert.equal(recovered?.document, '87654321');
});
