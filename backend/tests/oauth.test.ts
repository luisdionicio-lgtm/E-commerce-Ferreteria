import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import cookieParser from 'cookie-parser';
import { JsonRepository } from '../src/config/repository.js';
import { seedData } from '../src/config/seed-data.js';
import { oauthRoutes, socialLogin } from '../src/modules/auth/oauth.js';
import { register, refresh } from '../src/modules/auth/auth.service.js';

test('OAuth: identidad estable, cliente sin privilegios, correo existente y cuenta desactivada', async () => {
  const repo = new JsonRepository(await seedData());
  const identity = {
    provider: 'google' as const,
    subject: 'google-123',
    email: 'social@example.test',
    name: 'Cliente Google',
  };
  const first = await socialLogin(repo, identity);
  assert.equal(first.user.role, 'CUSTOMER');
  assert.equal((await refresh(repo, first.refresh)).user.id, first.user.id);
  const again = await socialLogin(repo, { ...identity, email: 'updated@example.test' });
  assert.equal(again.user.id, first.user.id);
  assert.equal((await repo.read((u) => u.all('oauthAccounts'))).length, 1);
  await assert.rejects(
    socialLogin(repo, { ...identity, subject: 'other', email: 'admin@ferremax.pe' }),
    /método original/,
  );
  await assert.rejects(socialLogin(repo, { ...identity, provider: 'github' }), /método original/);
  await repo.transaction((u) => u.update('users', first.user.id, { active: false }));
  await assert.rejects(socialLogin(repo, identity), /no disponible/);
});

test('OAuth HTTP: PKCE, state, callback, sesión privada, rechazo y correos verificados', async () => {
  process.env.GOOGLE_CLIENT_ID = 'test-google-id';
  process.env.GOOGLE_CLIENT_SECRET = 'test-google-secret';
  process.env.GITHUB_ID = 'test-github-id';
  process.env.GITHUB_SECRET = 'test-github-secret';
  const repo = new JsonRepository(await seedData());
  let calls = 0;
  let verified = true;
  const request = (async (url: string | URL | Request, init?: RequestInit) => {
    calls++;
    const address = String(url);
    if (address.includes('token')) {
      assert.ok(new URLSearchParams(String(init?.body)).get('code_verifier'));
      return Response.json({ access_token: 'provider-token' });
    }
    if (address.includes('userinfo'))
      return Response.json({
        sub: 'google-http',
        email: 'http@example.test',
        email_verified: verified,
        name: 'Cliente HTTP',
      });
    if (address.endsWith('/user/emails'))
      return Response.json([{ email: 'github@example.test', verified, primary: true }]);
    return Response.json({ id: 12345, login: 'github-user', name: 'Cliente GitHub' });
  }) as typeof fetch;
  const app = express().use(cookieParser()).use('/api/auth/oauth', oauthRoutes(repo, request));
  const server = app.listen(0, '127.0.0.1');
  await new Promise<void>((r) => server.once('listening', r));
  const base = `http://127.0.0.1:${(server.address() as any).port}/api/auth/oauth`;
  const start = async (provider: string, staff = false) => {
    const response = await fetch(
      `${base}/${provider}?volver=https://attacker.test${staff ? '&entry=staff' : ''}`,
      {
        redirect: 'manual',
      },
    );
    assert.equal(response.status, 302);
    const location = new URL(response.headers.get('location')!);
    assert.equal(location.searchParams.get('code_challenge_method'), 'S256');
    assert.ok(location.searchParams.get('code_challenge'));
    assert.match(response.headers.get('set-cookie')!, /HttpOnly/);
    assert.match(response.headers.get('set-cookie')!, /SameSite=Lax/);
    return {
      state: location.searchParams.get('state')!,
      cookie: response.headers.get('set-cookie')!.split(';')[0],
    };
  };
  const callback = (provider: string, state: string, cookie: string, suffix = '') =>
    fetch(`${base}/${provider}/callback?code=test-code&state=${state}${suffix}`, {
      redirect: 'manual',
      headers: { Cookie: cookie },
    });
  try {
    const staffFlow = await start('google', true);
    const denied = await callback(
      'google',
      staffFlow.state,
      staffFlow.cookie,
      '&error=access_denied',
    );
    assert.equal(new URL(denied.headers.get('location')!).pathname, '/login');
    for (const provider of ['google', 'github']) {
      const flow = await start(provider);
      const before = calls;
      const bad = await callback(provider, 'wrong-state', flow.cookie);
      assert.match(bad.headers.get('location')!, /oauth_error=failed/);
      assert.equal(calls, before);
      const ok = await callback(provider, flow.state, flow.cookie);
      assert.equal(new URL(ok.headers.get('location')!).pathname, '/mi-cuenta');
      const cookies = ok.headers.getSetCookie();
      const sessionCookie = cookies.find((c) => c.startsWith('refresh='))!;
      assert.ok(sessionCookie);
      assert.match(sessionCookie, /HttpOnly/);
      assert.ok(!ok.headers.get('location')!.includes('token'));
      const user = await refresh(repo, sessionCookie.split(';')[0].slice('refresh='.length));
      assert.equal(user.user.role, 'CUSTOMER');
      const cancelled = await callback(provider, flow.state, flow.cookie, '&error=access_denied');
      assert.match(cancelled.headers.get('location')!, /oauth_error=cancelled/);
      verified = false;
      const unverified = await callback(provider, flow.state, flow.cookie);
      assert.match(unverified.headers.get('location')!, /oauth_error=failed/);
      verified = true;
    }
  } finally {
    await new Promise<void>((r) => server.close(() => r()));
  }
});

test('OAuth personal: roles privados, ambos proveedores, reservas y separación de cuentas', async () => {
  process.env.OAUTH_ADMIN_EMAIL = 'owner@example.test';
  process.env.OAUTH_EMPLOYEE_EMAIL = 'employee@example.test';
  const repo = new JsonRepository(await seedData());
  try {
    for (const [email, role] of [
      ['owner@example.test', 'ADMIN'],
      ['employee@example.test', 'EMPLOYEE'],
    ] as const) {
      await assert.rejects(
        register(repo, { name: 'Cuenta falsa', email, password: 'Prueba2026Segura!' }),
        /personal/,
      );
      const first = await socialLogin(repo, {
        provider: 'google',
        subject: email,
        email,
        name: 'Personal',
      });
      assert.equal(first.user.role, role);
      const second = await socialLogin(repo, {
        provider: 'github',
        subject: email,
        email: email.toUpperCase(),
        name: 'Personal',
      });
      assert.equal(second.user.role, role);
      assert.equal(second.user.id, first.user.id);
      assert.equal((await refresh(repo, second.refresh)).user.role, role);
    }
    const customer = await socialLogin(repo, {
      provider: 'github',
      subject: 'ordinary',
      email: 'ordinary@example.test',
      name: 'Cliente',
    });
    assert.equal(customer.user.role, 'CUSTOMER');
    // Una cuenta de contraseña antigua no se adopta aunque su correo esté autorizado ahora.
    await assert.rejects(
      socialLogin(repo, {
        provider: 'google',
        subject: 'fake-admin',
        email: 'admin@ferremax.pe',
        name: 'Intruso',
      }),
      /original/,
    );
  } finally {
    delete process.env.OAUTH_ADMIN_EMAIL;
    delete process.env.OAUTH_EMPLOYEE_EMAIL;
  }
});
