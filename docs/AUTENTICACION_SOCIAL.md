# Acceso con Google y GitHub

El ingreso y registro de clientes ofrecen ambos proveedores. Express intercambia el código con PKCE, comprueba el estado con una cookie HttpOnly firmada de diez minutos y consulta el perfil y correo verificado. La identidad estable del proveedor se guarda en `OAuthAccount`; no se guardan tokens del proveedor. La sesión usa el mismo refresh HttpOnly y JWT corto que el acceso con contraseña.

Las cuentas nuevas reciben `CUSTOMER`, salvo los correos autorizados en `OAUTH_ADMIN_EMAIL`, `OAUTH_ADMIN_EMAILS` y `OAUTH_EMPLOYEE_EMAIL`, que reciben `ADMIN` y `EMPLOYEE`. Estos correos están reservados: no se registran con contraseña. El personal puede enlazar Google y GitHub cuando ambos devuelven el mismo correo verificado y ya existe una identidad social; una cuenta previa de contraseña nunca se adopta automáticamente. Para los clientes no se vinculan cuentas por coincidencia de correo: debe usarse su método original. Todos los roles ingresan desde `/ingresar`; el acceso separado del personal se retiró. `/login` redirige a la pantalla unificada. La vinculación explícita de varias identidades a una cuenta no está implementada.

## Configuración local

Guardar únicamente en `backend/.env`, ignorado por Git:

```dotenv
FRONTEND_URL=http://localhost:5173
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GITHUB_ID=
GITHUB_SECRET=
OAUTH_ADMIN_EMAIL=
OAUTH_EMPLOYEE_EMAIL=
```

Mantener el `JWT_SECRET` aleatorio existente. No se usa NextAuth: `NEXTAUTH_URL` y `NEXTAUTH_SECRET` no son necesarios.

Registrar exactamente estas URLs de retorno en los proveedores:

- Google: `http://localhost:5173/api/auth/oauth/google/callback`
- GitHub: `http://localhost:5173/api/auth/oauth/github/callback`

Google: cliente OAuth de aplicación web; añadir la URI autorizada y, si el proyecto está en pruebas, las cuentas de prueba. GitHub: configurar Authorization callback URL. Si otra aplicación depende de la configuración anterior, crear una OAuth App propia para FerreMax antes de cambiarla.

Reiniciar Express al cambiar `.env`. Ejecutar `npm run db:generate` y `npm run db:migrate` antes del arranque. Los botones empiezan en `/api/auth/oauth/google` y `/api/auth/oauth/github`. El callback establece la cookie y vuelve a la cuenta o al carrito/pedido permitido; el frontend restaura la sesión. Ningún secreto debe usar el prefijo `NEXT_PUBLIC_`.

## Vercel y TiDB

La implementación usa cookies firmadas y persistencia relacional; no depende de sesiones OAuth en memoria del servidor. En el despliegue, configurar las credenciales como variables privadas del backend, `NODE_ENV=production`, `DATA_DRIVER=mysql`, un `JWT_SECRET` fuerte, `DATABASE_URL` de TiDB con TLS y `FRONTEND_URL=https://DOMINIO-DEFINITIVO`. Registrar las mismas rutas de callback bajo ese dominio. El navegador siempre accede a `/api` en el origen de Next; el proxy debe reenviar cookies y respuestas Set-Cookie hacia Express.

Aplicar todas las migraciones con `npm run db:migrate` antes de atender solicitudes. No ejecutar seed sobre datos existentes. Frontend y backend están integrados en Vercel y conectados a TiDB mediante HTTPS. Consulta los retornos exactos de producción y el procedimiento de migraciones TiDB en [Despliegue](DESPLIEGUE.md).

## Verificación

`npm test` incluye pruebas de identidad estable, permisos, rechazo de coincidencias de correo, usuario desactivado, PKCE, state inválido, cancelación, correo no verificado y restauración de sesión con ambos proveedores simulados. El inicio de sesión real exige configuración de callback correcta y consentimiento del titular en Google/GitHub.

Fuentes: [Google OAuth para servidores web](https://developers.google.com/identity/protocols/oauth2/web-server), [GitHub OAuth web flow](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps).

## Personal autorizado

Configurar en el archivo privado local y en el backend de Vercel `OAUTH_ADMIN_EMAIL` y `OAUTH_EMPLOYEE_EMAIL`. La asignación se realiza exclusivamente en el servidor tras comprobar la identidad del proveedor. Para usar GitHub, el correo autorizado debe estar agregado y verificado en esa cuenta (se prioriza el correo de personal autorizado y luego el principal). No se solicita ni almacena la contraseña de Google/GitHub. El callback dirige al personal a `/admin/dashboard` y al cliente a `/mi-cuenta`, conservando destinos de compra permitidos. Los tres roles son administrador, empleado y cliente; no se limita la cantidad de clientes.

## Perfil y seguridad

La sesión devuelve el nombre y avatar del proveedor. El perfil se actualiza al ingresar; solo se admiten fotos HTTPS de Googleusercontent y GitHubusercontent. La interfaz usa iniciales si falta la foto o no carga. Los tokens del proveedor no se guardan ni se envían al frontend. Para asignar un rol de personal con Google, Gmail es admisible y un correo de organización requiere que Google confirme su dominio Workspace (`hd`).

En producción los límites de autenticación se persisten en TiDB y se comparten entre instancias. En desarrollo se utiliza memoria del proceso.

## Administradores adicionales

`OAUTH_ADMIN_EMAIL` conserva al propietario. `OAUTH_ADMIN_EMAILS` permite autorizar administradores adicionales con correos exactos separados por comas. Se configura exclusivamente en el servidor local y en Vercel; cambiarlo requiere desplegar y volver a iniciar sesión. No admite comodines ni concede permisos por pertenecer a una institución. `OAUTH_EMPLOYEE_EMAIL` conserva al empleado autorizado. Las demás cuentas nuevas de Google/GitHub reciben CUSTOMER. Solo el propietario debe autorizar cambios de rol; el registro público nunca acepta privilegios. Los secretos y la lista privada se mantienen fuera de Git.
