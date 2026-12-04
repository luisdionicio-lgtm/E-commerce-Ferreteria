# Verificación de esta entrega

## Corrección de cuentas web ausentes en Clientes — 04/12/2026

- Causa: User/OAuthAccount y Customer estaban separados; iniciar sesión guardaba la cuenta, pero no creaba el contacto comercial. Las ventas de pedidos autenticados tampoco asignaban automáticamente customerId.
- Customer incorpora userId opcional y único, con relación al usuario, y dirección. La sesión crea el contacto CUSTOMER en la misma transacción sin duplicarlo; la asociación nunca usa el correo de un contacto manual. Los contactos desactivados no se reactivan al ingresar con OAuth.
- Los pedidos propios actualizan teléfono/dirección del contacto, se muestran en su detalle y asignan el cliente al confirmar una venta. Un correo de destinatario diferente no cambia el titular. Un pedido de invitado no adquiere una cuenta por correo. Se rechaza confirmar un pedido autenticado con un cliente que no corresponde a su titular.
- Migración aditiva aplicada en MySQL local, TiDB aislado y TiDB de producción. Antes: tres cuentas CUSTOMER y dos contactos. Después: cinco contactos, de los cuales dos siguen siendo manuales; cero cuentas cliente sin contacto y cero ventas de pedidos autenticados pendientes de vincular. Se conservaron el pedido y la venta existentes.
- Backend: 25 pruebas aprobadas, integración omitida solo en el comando genérico. TiDB aislado: integración ampliada aprobada (~101 s), con persistencia de perfil, venta enlazada y reversión de stock.
- Playwright/Chrome: 15/15 aprobadas. Nueva regresión con registro, pedido, dirección, compra enlazada, consulta por administrador y vendedor, sin dar acciones de administrador al empleado. La revisión visual previa usa contactos manuales de muestra para probar sus estados independientemente de las altas de otras pruebas.
- Compilación y formato correctos; npm audit: cero vulnerabilidades reportadas. MER regenerado desde el esquema con la nueva relación. Las evidencias de la sección anterior conservan su commit y fecha de captura; los conteos de clientes de aquella versión preceden a esta reparación.

## Actualización del panel — 04/12/2026

- Se integraron los 17 commits de main hasta `73bc9ea`, conservando el rediseño y las funciones del compañero en catálogo, compras, ventas, pedidos, pagos, contactos y vencimientos.
- Se completaron Renovaciones, Reportes, Usuarios y Configuración con el mismo estilo del panel: cabeceras con imagen, indicadores, tablas, filtros, acciones y adaptación móvil.
- Renovaciones permite consultar, buscar, filtrar pendientes/vencidas/completadas, crear, editar, ver detalles y completar con confirmación. Solo administradores modifican registros.
- Usuarios distingue ADMIN, EMPLOYEE y CUSTOMER; permite conservar el rol de cliente al editarlo, filtrar por rol/estado, consultar detalles y desactivar con confirmación. Se mantiene la protección del propio administrador. El CSV exporta únicamente campos visibles de cuenta, nunca contraseñas o hashes.
- Reportes conserva fechas, ingresos, ticket promedio, productos más vendidos, detalle y CSV; muestra un estado vacío explícito cuando no existen ventas confirmadas.
- Configuración detecta cambios, permite descartarlos, guarda datos de tienda, registra las modificaciones en auditoría y muestra el historial ordenado por fecha. Se retiró la referencia de la interfaz al repositorio JSON local.
- `npm test`: 23 aprobadas y una integración omitida en el comando genérico. Integración real en TiDB aislado: 1/1 aprobada (~76 s). `npm run build`, Prettier y auditoría de dependencias correctos; npm audit reportó cero vulnerabilidades.
- Playwright/Chrome: 14/14 recorridos aprobados. La nueva prueba realiza operaciones en las cuatro secciones y verifica persistencia, CSV, estados, contraste en escritorio/móvil y ausencia de desbordamiento de la página. Se detectaron y corrigieron contrastes insuficientes en las etiquetas de estado y notas. El reporte usa una respuesta controlada únicamente en el navegador de prueba para verificar fechas y CSV sin registrar ventas ficticias.
- GitHub Actions #71 del commit `a2776c9`: test-and-build y mysql-integration aprobados.
- Producción verificada: 16 módulos del panel, tienda, catálogo, ofertas, ficha, ingreso y cuenta. Consola de la sesión revisada sin errores; API local y pública con driver mysql y sus modos correspondientes. TiDB conserva ocho migraciones, 48 productos, siete usuarios y dos renovaciones; la configuración pública coincide con la consulta directa a la base.
- Las evidencias publicadas se capturan por separado en el Chrome del propietario, desde el dominio DuckDNS, sin interceptar respuestas ni poblar TiDB con operaciones para preparar una foto. Su registro se conserva en `docs/evidencias/2026-12-04/`.

## Producción Vercel, TiDB y DuckDNS — 02/12/2026

- Dominio público HTTPS: https://ferremax-luisdb.duckdns.org. API `/api/health`: HTTP 200, `ok: true`, `driver: mysql`, `mode: production`. Certificado validado sin excepciones TLS. DNS público A `76.76.21.21`; no se modifica el dominio del proyecto anterior.
- TiDB: base independiente `ferremax`, ocho migraciones versionadas aplicadas, catálogo de 48 productos y cuentas demo desactivadas. Aplicación con usuario de privilegios mínimos; migración con credenciales separadas. `marketplace_lab15` conservada.
- `npm test`: 21 aprobadas; integración relacional omitida en el comando genérico. Integración real contra `ferremax_course_verify_cloud`: 1/1 aprobada (~53 s), incluyendo concurrencia, rollback, inventario y pagos. Nunca se usa producción para esa suite.
- Playwright/Chrome contra MySQL local: 13/13 recorridos aprobados (~52 s). Incluye carrito y favoritos recuperados en otro navegador, recarga inmediata tras cambiar cantidades, logout, OAuth/perfil, contraste, formularios, permisos, compra, revisión de pagos, entrega y reversión. Los pagos demo se prueban solo fuera de producción.
- Compilación de backend y las 32 páginas Next, comprobación Prettier y `git diff --check`: correctos. `npm audit --audit-level=high`: cero vulnerabilidades reportadas. Revisión de archivos versionables contra los secretos privados de despliegue: sin coincidencias.
- Prueba directa sobre producción: registro CUSTOMER, catálogo completo, cuenta cliente rechazada en admin (403), JWT manipulado rechazado (401), escritura de origen ajeno rechazada (403), preferencias privadas persistidas y recuperadas tras otro login, cookie Secure/HttpOnly y cuentas demo rechazadas (401).
- Google real: retorno completo bajo DuckDNS, Gmail del propietario reconocido como Administrador y cuenta institucional reconocida como Empleado. Nombre y perfil visibles en el panel.
- GitHub real: retorno completo bajo DuckDNS, perfil `LuisDB` y rol Empleado visibles; identidad vinculada al personal autorizado. Client ID comprobado `Ov23linT15Rx4nFANXEi`. Sin ampliar scopes ni habilitar comodines; se preservan los callbacks anteriores.
- Retornos de ambos proveedores verificados por HTTP: dominio canónico exacto, PKCE S256 y cookie OAuth Secure/HttpOnly. Las URLs se guardaron en Google Cloud y GitHub con aprobación del titular.
- Nuevos diagramas PNG/SVG inspeccionados: arquitectura cloud, tecnologías y autenticación OAuth; MER regenerado desde Prisma incluyendo preferencias y controles cloud. README con enlaces públicos e imágenes.

Límites: estas pruebas no certifican ausencia de vulnerabilidades ni sustituyen pruebas de penetración o carga. No hay cobros automáticos, recuperación de contraseña ni correo transaccional. Los secretos compartidos en conversaciones deben rotarse desde los proveedores y actualizarse en el servidor; `.gitignore` evita publicarlos en Git, pero no revoca valores previamente compartidos.

Las secciones siguientes conservan la evidencia histórica local; los pendientes de despliegue descritos allí quedan sustituidos por este registro y por [DESPLIEGUE.md](DESPLIEGUE.md).

## Google, GitHub, perfil y panel — 30/11/2026

- Ingreso unificado en `/ingresar` para los tres roles. Se retiraron el formulario y los enlaces de acceso separado del personal; `/login` redirige a `/ingresar`. La asignación de roles sigue exclusivamente en el servidor.

- `npm test`: 19 pruebas aprobadas, una integración MySQL omitida en el comando genérico. `npm run test:mysql` con base aislada: 1/1 aprobada. Los datos locales de trabajo no se sobrescriben.
- `npm run test:security`: pruebas de origen no autorizado, JWT con firma/algoritmo/emisor inválidos o vencidos, permisos de cliente y empleado, registro con rol inyectado, cookies HttpOnly/SameSite, revocación del refresh y límite de intentos. OAuth comprueba PKCE, estado manipulado/vencido, cancelación, correo no verificado y roles reservados. El personal de Google Workspace exige confirmación de su dominio.
- Roles administrador/empleado y vinculación de ambos proveedores comprobados también con Prisma sobre MySQL real en base aislada; nombre y avatar persistidos y recuperados por refresh.
- Playwright contra la aplicación conectada a MySQL: 12/12 recorridos aprobados en Chrome. Incluye foto/nombre de Google y GitHub con perfiles simulados, alternativa de iniciales al fallar la imagen, iconos del acceso del personal y navegación móvil. Los tests de pagos restauran sus ventas.
- Sin incidencias de la regla axe `color-contrast` en las vistas probadas; panel revisado a 320, 375, 768, 1024 y 1440 píxeles. La identidad del panel comparte amarillo/grafito y fuentes locales de la tienda.
- `npm run format:check` y `npm run build`: aprobados. `npm audit`: cero vulnerabilidades conocidas en esta instalación. CI incorpora una auditoría que falla ante vulnerabilidades altas o críticas.
- Revisión de archivos versionables y JavaScript público: sin secretos OAuth/JWT; `backend/.env` está ignorado y no versionado. No se guardan tokens del proveedor ni contraseñas de Google/GitHub.
- Comprobación aislada de configuración de producción: cookies Secure/HttpOnly, retorno OAuth HTTPS y pagos desactivados. No equivale a una prueba de despliegue en Vercel/TiDB.
- Acceso real: Google devolvió `redirect_uri_mismatch` hasta registrar `http://localhost:5173/api/auth/oauth/google/callback` en su cliente OAuth. GitHub llega al proveedor; consentimiento y retorno reales todavía pendientes de prueba con el titular. La configuración completa está en [Autenticación social](AUTENTICACION_SOCIAL.md).
- En Vercel se deben configurar los secretos, correos autorizados, dominio definitivo y conexión TLS de TiDB; complementar el límite de intentos en memoria con límites compartidos del despliegue. Esta revisión local no es una prueba de carga ni una certificación de seguridad.


## Mis pedidos, Yape demo y preparación — 15/11/2026

- Historial y detalle privados vinculados a la sesión. La prueba verifica aislamiento entre cuentas, rechazo de propiedad enviada por el cliente y conservación de nombre/precio tras editar el catálogo.
- QR demo descargable, rechazo/reintento, reporte sin aprobación automática, revisión de administrador y devoluciones simuladas. El logo de Yape procede de su web oficial.
- Aprobación, venta y stock en una transacción; pruebas de repetición/concurrencia, referencias duplicadas y rollback por falta de stock. El modo demo está bloqueado en producción.
- Prueba MySQL real aprobada en base aislada: nuevas migraciones, pago concurrente, una sola venta y restauración de inventario tras anular.
- Diez recorridos de navegador, incluidos dos nuevos: pago–entrega–devolución y reporte–rechazo–reintento–aprobación. Quince pruebas backend aprobadas; una integración MySQL se omite en el comando genérico y se ejecuta aparte.
- Nueve capturas de pedidos y pagos inspeccionadas en escritorio/móvil, con informe de contraste sin incidencias en `docs/previews/orders-contrast-report.json`. Los mensajes Sonner forman parte de la comprobación.
- MER actualizado con propietario y pago; cuarto diagrama dedicado al flujo de pago demo. La base local existente se comparó con el esquema inicial antes de registrar su baseline y aplicar las migraciones, sin borrar datos.

## Corrección del contraste detectado por GitHub Actions

La ejecución de CI del commit `f2a3c5f` detectó contraste insuficiente (2,43:1) en las fechas y medios de pago de «Últimas ventas». El modo JSON de CI incluía ventas históricas; MySQL local tenía esa lista vacía. Se corrigió el texto a `#4d5c50` con tamaño de 13 px y la prueba de UI ahora garantiza dos ventas visibles mediante una respuesta interceptada solo en el navegador de prueba, sin modificar datos de la base. Se conserva la comprobación de contraste completa.

La siguiente ejecución superó ese contraste y detectó una carrera en la comprobación de fuentes después de volver a la portada. La prueba espera ahora el estilo del título y `document.fonts.load()` para ambas familias, y verifica que se hayan cargado archivos reales; no sustituye la comprobación por una espera fija ni acepta solo la fuente alternativa.

## Contraste, tipografía y organización de Mi cuenta

- Fuentes locales Barlow Condensed y Source Sans 3 con sus licencias OFL; portada, catálogo y panel comparten criterios de lectura y acciones.
- Cuenta dividida en perfil, acciones de compra y acceso administrativo según rol. Cierre de sesión separado, con estado de salida que evita redirecciones simultáneas.
- Cabecera comprobada en 320, 375, 768 y 1440 px; cuenta móvil sin recortes de controles ni palabras forzadas en la fila administrativa.
- Regla axe `color-contrast` sin incidencias en las siete vistas del informe `docs/previews/ui-contrast-report.json`; esto no certifica todos los criterios WCAG.
- Naranja de acción sobre blanco: 5,46:1; texto secundario sobre fondo claro: 5,97:1; acento claro sobre grafito: 8,74:1.
- Ocho recorridos E2E cubren los flujos existentes y las pruebas nuevas de contraste, fuentes, cuenta, roles y salida. Capturas y fuentes en `docs/UI_REFINAMIENTO.md`.

## Catálogo ampliado: seis referencias por categoría

- 36 imágenes nuevas descargadas de Promart e inspeccionadas en seis hojas visuales; catálogo base de 48 productos.
- Seis pruebas E2E aprobadas: la nueva verifica las 36 imágenes en filtros de categoría, precios contra la referencia guardada, detalle, enlaces de fuente y carrito persistente con un producto de cada categoría en móvil.
- Diez pruebas de backend aprobadas; la prueba MySQL del comando genérico se omite sin MYSQL_TEST_URL. Compilación backend y Next.js correcta.
- La importación MySQL crea productos, lotes y movimientos en una transacción; no modifica los productos existentes. Las nuevas imágenes están disponibles en el selector del panel administrativo.
- Precios publicados consultados el 14/11/2026; stock y costos ficticios, sin fechas de vencimiento inventadas para estas referencias.

## Pulido funcional y diagramas exportados

- Se evita el estado de carga indefinido en fichas cuando el catálogo está vacío.
- El carrito espera a que se restauren sus datos y termine la consulta del catálogo; la cantidad añadida se limita al stock.
- Enlace para saltar al contenido, navegación móvil con aria-expanded y datos de pedido autocompletados desde la cuenta.
- Cinco recorridos E2E aprobados, incluyendo teclado, menú móvil y catálogo vacío, además de los flujos anteriores.
- Tres diagramas exportados a PNG y SVG, inspeccionados visualmente; E-R generado desde el esquema Prisma y arquitectura compuesta para diapositiva 16:9.

## Versión del curso — 14 de noviembre de 2026

- Frontend Next.js 16.4.6 con Pages Router real; React Router y Vite retirados.
- Backend Express separado y proxy `/api` desde Next, con variables de servidor.
- Compilación Next y TypeScript correcta; rutas públicas y administrativas generadas.
- 10 pruebas de API/dominio/CRUD aprobadas; la prueba de MySQL se omite en el comando genérico si falta MYSQL_TEST_URL.
- Prueba MySQL real aprobada por separado en `ferremax_course_verify_20261114`: migración versionada, seed, recepción de compra, venta, rollback, anulación y roles.
- 4 recorridos Playwright aprobados en Edge/Chromium: filtros por URL, galería, registro/login, carrito persistente, pedido-confirmación-anulación, panel y 404. Comprobación responsive a 320, 375, 414, 768 y 1280px sin desbordamiento; sin errores de hidratación en el recorrido instrumentado.
- Los cuatro recorridos también se repitieron con la API local conectada a MySQL; resultado 4/4. `/api/health` devolvió `driver: mysql`. Para repetir la prueba aislada usar `npm run test:mysql` con MYSQL_TEST_URL; las pruebas conservan sus registros ficticios y restauran el stock de sus ventas.
- Auditoría npm: cero vulnerabilidades al verificar. Formato Prettier y detector Impeccable sin incidencias.
- Capturas actuales Next: `docs/previews/07-next-tienda.png` y `08-next-movil.png`. Las anteriores corresponden a versiones históricas.
- Material del curso: E-R, arquitectura, secuencia Next–Express, justificación de MySQL, guía de exposición y configuración de despliegue.
- Nube pospuesta expresamente por el estudiante; no se afirma una URL pública ni una prueba cloud.

Se probaron los flujos descritos; esto no constituye una auditoría exhaustiva de seguridad, prueba de carga o certificación. Los pagos online, correos de recuperación y comprobantes fiscales no forman parte del alcance implementado.

## Actualización del 18 de octubre de 2026

- Registro e inicio de sesión de clientes, cuenta y cierre de sesión.
- Roles de cliente y personal separados en frontend y backend.
- 9 pruebas de API/inventario/registro y 2 recorridos E2E con Playwright.
- Guía de comprobación humana en `PRUEBA_MANUAL.md`.
- Compilación TypeScript y Vite; formato reproducible con Prettier.
- MySQL 8.4 levantado localmente con Docker en puerto 3307; esquema Prisma sincronizado y seed ejecutado. El README explica el puerto alternativo.
- La conexión Docker dejó de estar disponible después del seed. La entrega local queda ejecutándose en modo JSON persistente; no se declara completada una prueba E2E contra MySQL.
- `.env`, archivos JSON locales, sesiones, dependencias y salidas de prueba excluidos de Git.
- Fotografías y datos comerciales identificados como referenciales.

Las verificaciones históricas siguientes corresponden a la entrega original.

- Compilación frontend y backend: correcta.
- Prisma Client generado: correcto.
- 8 pruebas automatizadas de API/inventario: correctas.
- 20 comprobaciones de interfaz en Chromium: correctas.
- Capturas reales de la aplicación en docs/previews.
- Driver MySQL: esquema generado/validado; conexión a servidor MySQL no ejecutada en este entorno.

- Portada y catálogo conectados
- Login admin y dashboard
- Sesión conservada al recargar
- Vista Productos
- Vista Categorías
- Vista Inventario
- Vista Compras
- Vista Ventas
- Vista Pedidos web
- Vista Proveedores
- Vista Clientes
- Vista Vencimientos
- Vista Renovaciones
- Vista Reportes
- Vista Usuarios
- Vista Configuración
- Formulario producto guarda y muestra resultado
- Carrito y pedido público
- Confirmar pedido crea venta
- Responsive 390 px y navegación móvil

## 2026-12-04 · Pago académico con revisión del vendedor

- 26 pruebas de backend aprobadas; integración MySQL/TiDB se ejecuta separada del comando genérico.
- Los 15 recorridos Chrome pasaron: 14 en la primera ejecución y el de navegación del menú móvil al repetirlo. Pago con tarjeta simulada confirmado por vendedor, rechazo/reintento, entrega y devolución, aislamiento entre cuentas y contraste móvil verificados.
- Compilación backend y Next.js correcta, TypeScript y formato correctos, auditoría de dependencias de ejecución sin vulnerabilidades conocidas.
- Los tres medios de práctica conservan el importe del pedido y el vínculo con Clientes; pulsar Pagado deja EN_REVISION sin descontar stock. La revisión del personal confirma venta e inventario de forma atómica e idempotente. Los pagos manuales reales siguen reservados a administrador.
- Producción habilita deliberadamente la demostración con PAYMENT_MODE=demo y PAYMENT_DEMO_PUBLIC=true; no hay integración bancaria ni captura de datos de tarjeta.
- Integración TiDB aislada: 1/1 aprobada (108 s). Smoke en DuckDNS: transferencia demo EN_REVISION, aprobación por vendedor en Chrome, venta vinculada y reversión por administrador; devolución demo finalizada y stock restaurado. Evidencia tomada antes de la reversión en `evidencias/2026-12-04-pagos/01-pago-aprobado-vendedor.jpg`.
- CI reveló contención entre dos aprobaciones en MySQL Serializable. Se aplica el bloqueo transaccional existente también a MySQL, conservando el que ya usaba TiDB, para serializar las escrituras entre instancias antes de leer el estado del pago.
- MySQL 8.4 en Docker, base aislada `ferremax_course_verify_payment`: integración 1/1 aprobada tras extender el bloqueo; dos confirmaciones concurrentes conservan una venta y un único descuento de stock.
