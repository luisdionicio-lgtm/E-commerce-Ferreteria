# Despliegue: Vercel + TiDB Cloud + DuckDNS

Actualizado el 2 de diciembre de 2026.

| Recurso | Dirección / configuración |
| --- | --- |
| Tienda | https://ferremax-luisdb.duckdns.org |
| Acceso unificado | https://ferremax-luisdb.duckdns.org/ingresar |
| API | https://ferremax-luisdb.duckdns.org/api/health |
| Alias Vercel | https://ferremax-luisdb.vercel.app |
| Proyecto Vercel | `ferremax-luisdb`, raíz `frontend`, rama `main` |
| Base de producción | `ferremax` en TiDB Cloud; conexión privada |
| DNS | A `ferremax-luisdb.duckdns.org` → `76.76.21.21` |

Vercel ejecuta Next.js y Express en un único proyecto. La ruta `frontend/src/pages/api/[...path].ts` integra Express como función Node; no se requiere Render. El navegador usa `/api` en el mismo origen. La base no se ejecuta en Docker en producción; Docker MySQL queda para desarrollo local.

## Variables privadas

Configurar únicamente en el servidor de Vercel: `DATA_DRIVER=mysql`, `DB_FLAVOR=tidb`, `DATABASE_URL` con TLS estricto, `JWT_SECRET` aleatorio, `FRONTEND_URL=https://ferremax-luisdb.duckdns.org`, `TRUST_PROXY=1`, `PAYMENT_MODE=demo`, `PAYMENT_DEMO_PUBLIC=true` (práctica explícita sin dinero real; para deshabilitar: `PAYMENT_MODE=disabled`), `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GITHUB_ID`, `GITHUB_SECRET`, `OAUTH_ADMIN_EMAIL` y `OAUTH_EMPLOYEE_EMAIL`. `NODE_ENV=production` lo proporciona Vercel.

No usar prefijos `NEXT_PUBLIC_` para secretos. Los archivos `.env*` privados y `.vercel` están ignorados por Git y excluidos del despliegue como archivos. La aplicación usa su autenticación Express/JWT; no utiliza NextAuth ni necesita `NEXTAUTH_URL` o `NEXTAUTH_SECRET`.

La cuenta de aplicación de TiDB tiene SELECT/INSERT/UPDATE/DELETE solo en `ferremax`. Las credenciales de migración se conservan separadas, fuera de Vercel. No se modifica la base `marketplace_lab15` del proyecto anterior.

## Migraciones y datos

El adaptador oficial de TiDB conecta Prisma mediante HTTPS. El puerto TCP 4000 no fue accesible desde este equipo; `scripts/migrate-tidb.mjs` aplica por HTTPS los mismos SQL versionados y registra checksums en `_prisma_migrations`. Exige `CLOUD_MIGRATION_CONFIRM` con el nombre exacto de la base y solo acepta `ferremax` o bases aisladas `ferremax_course_verify_*`.

Ejecutar con las variables de migración cargadas en un entorno privado:

```bash
CLOUD_MIGRATION_CONFIRM=ferremax node scripts/migrate-tidb.mjs
```

No ejecutar reset, db:push ni seeds destructivos en producción. El catálogo inicial contiene 48 productos referenciales; las cuentas demo conocidas permanecen inactivas (`SEED_DISABLE_DEMO_USERS=1`). El propietario accede con su correo OAuth autorizado. Los datos de cuentas, sesiones, catálogo, compras, inventario, pedidos, ventas, pagos y preferencias autenticadas se guardan en TiDB.

## Compilar y publicar

La configuración versionada de `frontend/vercel.json` instala el monorepo con `npm ci` y compila backend y frontend desde la raíz con `npm run build`. El proyecto está vinculado al repositorio; un push a main dispara el despliegue de producción. La integración Git de Vercel y GitHub Actions son procesos independientes: verificar ambos antes de dar una versión por cerrada.

```bash
npm test
npm run format:check
npm run build
npm run test:e2e
npm audit --audit-level=high
```

La integración con MySQL/TiDB se prueba aparte sobre una base aislada con `MYSQL_TEST_URL`; nunca ejecutar la suite destructiva de integración contra `ferremax`.

## DNS y HTTPS

DuckDNS solo resuelve el nombre. Se configuró el registro A a `76.76.21.21`, alternativa indicada por Vercel y comprobada con HTTPS válido desde esta red. Los destinos preferidos `216.198.79.1` y `64.29.17.1` agotaban el tiempo de conexión desde este equipo. Si Vercel cambia sus destinos admitidos, revisar la configuración del dominio antes de cambiar DNS. No configurar un actualizador que reemplace la dirección con la IP del domicilio. No se añadió AAAA.

Comprobar `dig +short ferremax-luisdb.duckdns.org` y acceder normalmente a `/api/health`, sin desactivar la validación TLS. Debe devolver `ok: true`, `driver: mysql`, `mode: production`.

## Google y GitHub OAuth

Retornos guardados en los proveedores, sin comodines:

- Google: `https://ferremax-luisdb.duckdns.org/api/auth/oauth/google/callback`
- GitHub: `https://ferremax-luisdb.duckdns.org/api/auth/oauth/github/callback`
- GitHub local: `http://localhost:5173/api/auth/oauth/github/callback`

Se conservaron las URLs del proyecto anterior. El Client ID público de GitHub configurado es `Ov23linT15Rx4nFANXEi`. La aplicación OAuth compartida conserva su nombre anterior; ese nombre puede aparecer en el consentimiento. Los secretos nunca se incluyen en esta documentación.

`FRONTEND_URL` determina el retorno: cambiarlo requiere un nuevo despliegue y registrar antes la URL exacta en cada proveedor. Entrar por el dominio DuckDNS para iniciar OAuth; el alias Vercel se conserva para diagnóstico. Los roles se asignan en el servidor a partir de correos verificados, no del nombre ni de parámetros del navegador. No se necesita la contraseña de Google o GitHub dentro de FerreMax.

## Límites del producto

No hay una pasarela bancaria automática ni recuperación/verificación de contraseña por correo. Producción usa pagos desactivados y permite pedidos sujetos a coordinación. El modo manual exige QR comercial auténtico y revisión humana. Los visitantes guardan carrito y favoritos temporalmente en su navegador; las cuentas autenticadas los sincronizan con TiDB. La caché local y cambios pendientes permiten recuperar una recarga rápida; no contienen tokens de sesión.

Ver [arquitectura e imágenes](ARQUITECTURA_DESPLIEGUE.md) y [registro de pruebas](VERIFICACION.md).

## Administradores adicionales

`OAUTH_ADMIN_EMAIL` conserva al propietario. `OAUTH_ADMIN_EMAILS` permite autorizar administradores adicionales con correos exactos separados por comas. Se configura exclusivamente en el servidor local y en Vercel; cambiarlo requiere desplegar y volver a iniciar sesión. No admite comodines ni concede permisos por pertenecer a una institución. `OAUTH_EMPLOYEE_EMAIL` conserva al empleado autorizado. Las demás cuentas nuevas de Google/GitHub reciben CUSTOMER. Solo el propietario debe autorizar cambios de rol; el registro público nunca acepta privilegios. Los secretos y la lista privada se mantienen fuera de Git.
