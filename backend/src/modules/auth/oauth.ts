import { Router } from 'express';
import { randomBytes, createHash, randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { hash } from 'bcryptjs';
import { z } from 'zod';
import { env } from '../../config/env.js';
import type { Repository } from '../../shared/types.js';
import { ensure } from '../../shared/errors.js';
import { wrap } from '../../shared/http.js';
import { staffRole } from './oauth-policy.js';
import { session } from './auth.service.js';

type Provider = 'google' | 'github';
export type Identity = {
  provider: Provider;
  subject: string;
  email: string;
  name: string;
  avatarUrl?: string | null;
};
// Admitir fotos HTTPS de los hosts de identidad, sin descargar imágenes en el servidor.
function avatarUrl(identity: Identity): string | null {
  if (!identity.avatarUrl) return null;
  try {
    const url = new URL(identity.avatarUrl);
    const trusted =
      identity.provider === 'google'
        ? url.hostname === 'googleusercontent.com' ||
          url.hostname.endsWith('.googleusercontent.com')
        : url.hostname === 'avatars.githubusercontent.com';
    return url.protocol === 'https:' && trusted && !url.username && !url.password
      ? url.toString()
      : null;
  } catch {
    return null;
  }
}
export async function socialLogin(repo: Repository, identity: Identity) {
  const passwordHash = await hash(randomBytes(48).toString('hex'), 12);
  return repo.transaction(async (u) => {
    const account = (await u.all('oauthAccounts')).find(
      (a) => a.provider === identity.provider && a.subject === identity.subject,
    );
    if (account) {
      const user = await u.get('users', account.userId);
      ensure(user?.active, 'Cuenta no disponible', 403);
      const role = staffRole(user.email);
      const updated = await u.update('users', user.id, {
        name: identity.name,
        avatarUrl: avatarUrl(identity),
        ...(role ? { role } : {}),
      });
      return session(u, updated);
    }
    const email = identity.email.toLowerCase();
    const role = staffRole(email);
    const existing = (await u.all('users')).find((user) => user.email.toLowerCase() === email);
    // Solo las cuentas de personal autorizadas explícitamente pueden enlazar ambos proveedores.
    // Exigir una identidad OAuth previa impide adoptar una cuenta creada con contraseña.
    if (existing) {
      const socialAccount = (await u.all('oauthAccounts')).some((a) => a.userId === existing.id);
      ensure(role && socialAccount, 'Usa el método original con el que creaste tu cuenta', 409);
      ensure(existing.active, 'Cuenta no disponible', 403);
    }
    const user = existing
      ? await u.update('users', existing.id, {
          role,
          name: identity.name,
          avatarUrl: avatarUrl(identity),
        })
      : await u.create('users', {
          id: randomUUID(),
          name: identity.name,
          avatarUrl: avatarUrl(identity),
          email,
          passwordHash,
          role: role || 'CUSTOMER',
          active: true,
        });
    await u.create('oauthAccounts', {
      id: randomUUID(),
      provider: identity.provider,
      subject: identity.subject,
      userId: user.id,
    });
    return session(u, user);
  });
}
const providers = {
  google: {
    authorize: 'https://accounts.google.com/o/oauth2/v2/auth',
    token: 'https://oauth2.googleapis.com/token',
    scope: 'openid email profile',
  },
  github: {
    authorize: 'https://github.com/login/oauth/authorize',
    token: 'https://github.com/login/oauth/access_token',
    scope: 'read:user user:email',
  },
};
const providerName = z.enum(['google', 'github']);
const destination = (value: unknown) =>
  typeof value === 'string' &&
  /^\/(?:carrito|mis-pedidos(?:\/[A-Za-z0-9-]+(?:\/pago)?)?)$/.test(value)
    ? value
    : '/mi-cuenta';
const credentials = (provider: Provider) =>
  provider === 'google'
    ? { id: process.env.GOOGLE_CLIENT_ID, secret: process.env.GOOGLE_CLIENT_SECRET }
    : { id: process.env.GITHUB_ID, secret: process.env.GITHUB_SECRET };
const transactionSchema = z.object({
  provider: providerName,
  state: z.string(),
  verifier: z.string(),
  returnTo: z.string(),
  entry: z.enum(['staff', 'customer']).optional(),
});
export function oauthRoutes(repo: Repository, request: typeof fetch = fetch) {
  const router = Router();
  const cookie = {
    httpOnly: true,
    secure: env.production,
    sameSite: 'lax' as const,
    path: '/api/auth/oauth',
    maxAge: 10 * 60000,
  };
  const cookieName = 'ferremax_oauth';
  const callback = (provider: Provider) => `${env.origin}/api/auth/oauth/${provider}/callback`;
  const json = async (url: string, options?: RequestInit) => {
    const response = await request(url, { ...options, signal: AbortSignal.timeout(15000) });
    ensure(response.ok, 'El proveedor no respondió correctamente', 502);
    return response.json();
  };
  router.get('/providers', (_q, res) =>
    res.set('Cache-Control', 'no-store').json({
      google: Boolean(credentials('google').id && credentials('google').secret),
      github: Boolean(credentials('github').id && credentials('github').secret),
    }),
  );
  router.get(
    '/:provider',
    wrap(async (req, res) => {
      const provider = providerName.parse(req.params.provider);
      const config = credentials(provider);
      if (!config.id || !config.secret) {
        res.redirect(`${env.origin}/ingresar?oauth_error=unavailable`);
        return;
      }
      const state = randomBytes(32).toString('base64url');
      const verifier = randomBytes(48).toString('base64url');
      const transaction = jwt.sign(
        {
          provider,
          state,
          verifier,
          returnTo: destination(req.query.volver),
          entry: req.query.entry === 'staff' ? 'staff' : 'customer',
        },
        env.secret,
        { algorithm: 'HS256', expiresIn: '10m', audience: 'ferremax-oauth', issuer: 'ferremax' },
      );
      const url = new URL(providers[provider].authorize);
      url.search = new URLSearchParams({
        client_id: config.id,
        redirect_uri: callback(provider),
        response_type: 'code',
        scope: providers[provider].scope,
        state,
        code_challenge: createHash('sha256').update(verifier).digest('base64url'),
        code_challenge_method: 'S256',
        ...(provider === 'google' ? { prompt: 'select_account' } : {}),
      }).toString();
      res
        .set('Cache-Control', 'no-store')
        .cookie(cookieName, transaction, cookie)
        .redirect(url.toString());
    }),
  );
  router.get(
    '/:provider/callback',
    wrap(async (req, res) => {
      res.set('Cache-Control', 'no-store').set('Referrer-Policy', 'no-referrer');
      res.clearCookie(cookieName, { ...cookie, maxAge: undefined });
      let loginPath = '/ingresar';
      try {
        const provider = providerName.parse(req.params.provider);
        const transaction = transactionSchema.parse(
          jwt.verify(req.cookies[cookieName] || '', env.secret, {
            algorithms: ['HS256'],
            audience: 'ferremax-oauth',
            issuer: 'ferremax',
          }),
        );
        loginPath = transaction.entry === 'staff' ? '/login' : '/ingresar';
        ensure(
          transaction.provider === provider && req.query.state === transaction.state,
          'Solicitud de acceso inválida',
          400,
        );
        if (req.query.error) {
          res.redirect(`${env.origin}${loginPath}?oauth_error=cancelled`);
          return;
        }
        const code = z.string().min(1).max(2048).parse(req.query.code);
        const config = credentials(provider);
        ensure(config.id && config.secret, 'Proveedor no configurado', 503);
        const tokens = await json(providers[provider].token, {
          method: 'POST',
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: new URLSearchParams({
            client_id: config.id,
            client_secret: config.secret,
            code,
            redirect_uri: callback(provider),
            grant_type: 'authorization_code',
            code_verifier: transaction.verifier,
          }),
        });
        const accessToken = z.string().min(1).parse(tokens.access_token);
        const headers = {
          Authorization: `Bearer ${accessToken}`,
          Accept: 'application/json',
          'User-Agent': 'FerreMax',
        };
        let identity: Identity;
        if (provider === 'google') {
          const profile = z
            .object({
              sub: z.string().min(1),
              email: z.email(),
              email_verified: z.literal(true),
              name: z.string().optional(),
              picture: z.string().optional(),
              hd: z.string().optional(),
            })
            .parse(await json('https://openidconnect.googleapis.com/v1/userinfo', { headers }));
          if (staffRole(profile.email)) {
            const domain = profile.email.split('@')[1].toLowerCase();
            ensure(
              domain === 'gmail.com' || profile.hd?.toLowerCase() === domain,
              'El correo del personal requiere una cuenta Google de su organización',
              403,
            );
          }
          identity = {
            provider,
            subject: profile.sub,
            avatarUrl: profile.picture,
            email: profile.email,
            name: (profile.name || profile.email.split('@')[0]).slice(0, 100),
          };
        } else {
          const profile = z
            .object({
              id: z.number().int().positive(),
              login: z.string(),
              avatar_url: z.string().optional(),
              name: z.string().nullable().optional(),
            })
            .parse(await json('https://api.github.com/user', { headers }));
          const emails = z
            .array(z.object({ email: z.email(), verified: z.boolean(), primary: z.boolean() }))
            .parse(await json('https://api.github.com/user/emails', { headers }));
          const email =
            emails.find((e) => e.verified && staffRole(e.email) === 'ADMIN') ||
            emails.find((e) => e.verified && staffRole(e.email) === 'EMPLOYEE') ||
            emails.find((e) => e.verified && e.primary) ||
            emails.find((e) => e.verified);
          ensure(email, 'Necesitas un correo verificado', 403);
          identity = {
            provider,
            subject: String(profile.id),
            avatarUrl: profile.avatar_url,
            email: email.email,
            name: (profile.name || profile.login).slice(0, 100),
          };
        }
        const result = await socialLogin(repo, identity);
        // El navegador restaura la sesión existente; nunca enviar tokens en la URL.
        res.cookie('refresh', result.refresh, {
          httpOnly: true,
          secure: env.production,
          sameSite: 'strict',
          path: '/api/auth',
          maxAge: 7 * 86400000,
        });
        const returnTo = destination(transaction.returnTo);
        const target =
          returnTo === '/mi-cuenta' && result.user.role !== 'CUSTOMER'
            ? '/admin/dashboard'
            : returnTo;
        res.redirect(`${env.origin}${target}`);
      } catch (error: any) {
        const reason = error?.status === 409 ? 'existing_account' : 'failed';
        res.redirect(`${env.origin}${loginPath}?oauth_error=${reason}`);
      }
    }),
  );
  return router;
}
