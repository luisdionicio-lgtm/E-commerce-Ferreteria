import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import cookieParser from 'cookie-parser';
import { JsonRepository } from '../src/config/repository.js';
import { seedData } from '../src/config/seed-data.js';
import { oauthRoutes, socialLogin } from '../src/modules/auth/oauth.js';
import jwt from 'jsonwebtoken';
import { env } from '../src/config/env.js';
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
  const again = await socialLogin(repo, {
    ...identity,
    email: 'updated@example.test',
    name: 'Nombre actualizado',
    avatarUrl: 'https://lh3.googleusercontent.com/test-avatar',
  });
  assert.equal(again.user.name, 'Nombre actualizado');
  assert.equal(again.user.avatarUrl, 'https://lh3.googleusercontent.com/test-avatar');
  const invalidPicture = await socialLogin(repo, {
    ...identity,
    avatarUrl: 'https://attacker.test/photo',
  });
  assert.equal(invalidPicture.user.avatarUrl, null);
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
  let profileEmail = 'http@example.test';
  let hostedDomain: string | undefined;
  let githubId = 12345;
  let githubEmails = [{ email: 'github@example.test', verified: true, primary: true }];
  const request = (async (url: string | URL | Request, init?: RequestInit) => {
    calls++;
    const address = String(url);
    if (address.includes('token')) {
      assert.ok(new URLSearchParams(String(init?.body)).get('code_verifier'));
      return Response.json({ access_token: 'provider-token' });
    }
    if (address.includes('userinfo'))
      return Response.json({
        sub: 'google-' + profileEmail,
        email: profileEmail,
        hd: hostedDomain,
        email_verified: verified,
        name: 'Cliente HTTP',
      });
    if (address.endsWith('/user/emails'))
      return Response.json(
        githubEmails.map((email) => ({ ...email, verified: email.verified && verified })),
      );
    return Response.json({ id: githubId, login: 'github-user', name: 'Cliente GitHub' });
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
    for (const signed of [
      jwt.sign(
        { provider: 'google', state: 'expired', verifier: 'v', returnTo: '/mi-cuenta' },
        env.secret,
        { expiresIn: -1, audience: 'ferremax-oauth', issuer: 'ferremax' },
      ),
      jwt.sign(
        { provider: 'google', state: 'wrong', verifier: 'v', returnTo: '/mi-cuenta' },
        'forged',
        { audience: 'ferremax-oauth', issuer: 'ferremax' },
      ),
    ]) {
      const before = calls;
      const invalid = await callback('google', 'expired', 'ferremax_oauth=' + signed);
      assert.match(invalid.headers.get('location')!, /oauth_error=failed/);
      assert.equal(calls, before);
    }
    const staffFlow = await start('google', true);
    const denied = await callback(
      'google',
      staffFlow.state,
      staffFlow.cookie,
      '&error=access_denied',
    );
    assert.equal(new URL(denied.headers.get('location')!).pathname, '/ingresar');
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
    // Google no puede elevar un correo externo sin confirmar su dominio Workspace.
    process.env.OAUTH_ADMIN_EMAIL = 'owner@workspace.test';
    profileEmail = 'owner@workspace.test';
    const untrusted = await start('google');
    const rejected = await callback('google', untrusted.state, untrusted.cookie);
    assert.match(rejected.headers.get('location')!, /oauth_error=failed/);
    hostedDomain = 'workspace.test';
    const trusted = await start('google');
    const accepted = await callback('google', trusted.state, trusted.cookie);
    assert.equal(new URL(accepted.headers.get('location')!).pathname, '/admin/dashboard');
    githubEmails = [
      { email: 'unrelated@example.test', verified: true, primary: true },
      { email: 'owner@workspace.test', verified: true, primary: false },
    ];
    const github = await start('github');
    const linked = await callback('github', github.state, github.cookie);
    // La identidad GitHub anterior conserva su cuenta; nunca se cambia por un correo nuevo.
    assert.equal(new URL(linked.headers.get('location')!).pathname, '/mi-cuenta');
    githubId = 67890;
    const staffGithub = await start('github');
    const acceptedGithub = await callback('github', staffGithub.state, staffGithub.cookie);
    assert.equal(new URL(acceptedGithub.headers.get('location')!).pathname, '/admin/dashboard');
    delete process.env.OAUTH_ADMIN_EMAIL;
  } finally {
    await new Promise<void>((r) => server.close(() => r()));
  }
});

test('OAuth personal: roles privados, ambos proveedores, reservas y separación de cuentas', async () => {
  process.env.OAUTH_ADMIN_EMAIL = 'owner@example.test';
  process.env.OAUTH_EMPLOYEE_EMAIL = 'employee@example.test';
  process.env.OAUTH_ADMIN_EMAILS = ' Second@workspace.test, third@gmail.com, ';
  const repo = new JsonRepository(await seedData());
  try {
    for (const [email, role] of [
      ['owner@example.test', 'ADMIN'],
      ['employee@example.test', 'EMPLOYEE'],
      ['second@workspace.test', 'ADMIN'],
      ['third@gmail.com', 'ADMIN'],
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
    for (const provider of ['google', 'github'] as const) {
      const customerRepo = new JsonRepository(await seedData());
      for (const email of [
        'ordinary@gmail.com',
        'unlisted@workspace.test',
        'second+test@workspace.test',
        'second@workspace.test.attacker.test',
      ]) {
        const customer = await socialLogin(customerRepo, {
          provider,
          subject: provider + email,
          email,
          name: 'Cliente',
        });
        assert.equal(customer.user.role, 'CUSTOMER');
      }
    }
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
    delete process.env.OAUTH_ADMIN_EMAILS;
  }
});
