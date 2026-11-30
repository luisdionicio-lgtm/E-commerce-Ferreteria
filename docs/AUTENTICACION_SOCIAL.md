# Acceso con Google y GitHub

El ingreso y registro de clientes ofrecen ambos proveedores. Express intercambia el código con PKCE, comprueba el estado con una cookie HttpOnly firmada de diez minutos y consulta el perfil y correo verificado. La identidad estable del proveedor se guarda en `OAuthAccount`; no se guardan tokens del proveedor. La sesión usa el mismo refresh HttpOnly y JWT corto que el acceso con contraseña.

Las cuentas nuevas reciben `CUSTOMER`. No se vinculan automáticamente cuentas por coincidencia de correo: si ya existe una cuenta, debe usarse su método original. El acceso del personal conserva su formulario. La vinculación explícita de varias identidades a una cuenta no está implementada.

## Configuración local

Guardar únicamente en `backend/.env`, ignorado por Git:

```dotenv
FRONTEND_URL=http://localhost:5173
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GITHUB_ID=
GITHUB_SECRET=
```

Mantener el `JWT_SECRET` aleatorio existente. No se usa NextAuth: `NEXTAUTH_URL` y `NEXTAUTH_SECRET` no son necesarios.

Registrar exactamente estas URLs de retorno en los proveedores:

- Google: `http://localhost:5173/api/auth/oauth/google/callback`
- GitHub: `http://localhost:5173/api/auth/oauth/github/callback`

Google: cliente OAuth de aplicación web; añadir la URI autorizada y, si el proyecto está en pruebas, las cuentas de prueba. GitHub: configurar Authorization callback URL. Si otra aplicación depende de la configuración anterior, crear una OAuth App propia para FerreMax antes de cambiarla.

Reiniciar Express al cambiar `.env`. Ejecutar `npm run db:generate` y `npm run db:migrate` antes del arranque. Los botones empiezan en `/api/auth/oauth/google` y `/api/auth/oauth/github`. El callback establece la cookie y vuelve a la cuenta o al carrito/pedido permitido; el frontend restaura la sesión. Ningún secreto debe usar el prefijo `NEXT_PUBLIC_`.

## Vercel y TiDB

La implementación usa cookies firmadas y persistencia relacional; no depende de sesiones OAuth en memoria del servidor. En el despliegue, configurar las credenciales como variables privadas del backend, `NODE_ENV=production`, `DATA_DRIVER=mysql`, un `JWT_SECRET` fuerte, `DATABASE_URL` de TiDB con TLS y `FRONTEND_URL=https://DOMINIO-DEFINITIVO`. Registrar las mismas rutas de callback bajo ese dominio. El navegador siempre accede a `/api` en el origen de Next; el proxy debe reenviar cookies y respuestas Set-Cookie hacia Express.

Aplicar las cinco migraciones con `npm run db:migrate` antes de atender solicitudes. No ejecutar seed sobre datos existentes. El despliegue del backend a Vercel y la conexión TiDB todavía requieren configuración y validación; no se han realizado desde esta instalación local.

## Verificación

`npm test` incluye pruebas de identidad estable, permisos, rechazo de coincidencias de correo, usuario desactivado, PKCE, state inválido, cancelación, correo no verificado y restauración de sesión con ambos proveedores simulados. El inicio de sesión real exige configuración de callback correcta y consentimiento del titular en Google/GitHub.

Fuentes: [Google OAuth para servidores web](https://developers.google.com/identity/protocols/oauth2/web-server), [GitHub OAuth web flow](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps).
