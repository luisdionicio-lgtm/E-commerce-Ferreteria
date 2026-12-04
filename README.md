# FerreMax

[![Verify FerreMax](https://github.com/luisdionicio-lgtm/E-commerce-Ferreteria/actions/workflows/ci.yml/badge.svg)](https://github.com/luisdionicio-lgtm/E-commerce-Ferreteria/actions/workflows/ci.yml)

Proyecto full stack de portafolio de Luis Dionicio, adaptado al curso de Desarrollo Web Avanzado del profesor Arévalo: e-commerce de ferretería con catálogo, búsqueda y filtros, galería, carrito persistente, registro e inicio de sesión de clientes, pedidos y panel administrativo con inventario por lotes. Next.js 16 (Pages Router), React 19, TypeScript, Express, MySQL y Prisma.

Material para la entrega: [presentación Semana 16](docs/PRESENTACION_SEMANA_16.md), [arquitectura Next–Express](docs/ARQUITECTURA_CURSO.md), [modelo E-R y elección de MySQL](docs/MODELO_ER.md), [despliegue](docs/DESPLIEGUE.md), [migración desde Vite](docs/MIGRACION_NEXT.md) y [verificación](docs/VERIFICACION.md). Despliegue publicado en Vercel con base independiente `ferremax` en TiDB Cloud.

También se incluyen [imágenes PNG/SVG de los diagramas solicitados](docs/diagramas/README.md), listas para la exposición. Se regeneran con `npm run docs:diagrams`.

## Aplicación publicada

- [Tienda HTTPS](https://ferremax-luisdb.duckdns.org)
- [Iniciar sesión con Google o GitHub](https://ferremax-luisdb.duckdns.org/ingresar)
- [Catálogo](https://ferremax-luisdb.duckdns.org/catalogo)
- [Estado de la API](https://ferremax-luisdb.duckdns.org/api/health)
- [Alias de Vercel](https://ferremax-luisdb.vercel.app)

Frontend y backend comparten un proyecto Vercel. DuckDNS resuelve hacia Vercel; TiDB Cloud almacena los datos en `ferremax`, separada del proyecto anterior. Las cuentas demo están desactivadas y los pagos demo no se habilitan en producción. No existe cobro bancario automático.

## Capturas actuales de la web publicada — 04/12/2026

Estas evidencias se tomaron en el Google Chrome del propietario desde **ferremax-luisdb.duckdns.org**, después de integrar los cambios de main y completar las cuatro últimas secciones del administrador. Sustituyen las capturas antiguas de la interfaz que se mostraban en este README. [Registro de las 23 capturas, URLs y versión](docs/evidencias/2026-12-04/README.md).

### Tienda y panel actualizados

![Portada publicada de FerreMax](docs/evidencias/2026-12-04/tienda.jpg)

![Dashboard administrativo publicado](docs/evidencias/2026-12-04/admin-dashboard.jpg)

### Últimas cuatro secciones completadas

Renovaciones: búsqueda, pendientes/vencidas/completadas, detalle, edición y confirmación para completar.

![Renovaciones en producción](docs/evidencias/2026-12-04/admin-renovaciones.jpg)

Reportes: fechas, indicadores, gráfico, productos más vendidos y exportación CSV. Los estados vacíos reflejan los datos existentes, sin ventas creadas para una captura.

![Reportes en producción](docs/evidencias/2026-12-04/admin-reportes.jpg)

Usuarios: roles ADMIN, EMPLOYEE y CUSTOMER, filtros, edición, consulta y desactivación con confirmación. La captura muestra el filtro de cuentas de prueba; no publica correos personales de terceros.

![Usuarios en producción con filtro de cuentas de prueba](docs/evidencias/2026-12-04/admin-usuarios.jpg)

Configuración: datos públicos, guardado, descarte de cambios y auditoría ordenada por fecha.

![Configuración en producción](docs/evidencias/2026-12-04/admin-configuracion.jpg)

<details>
<summary>Ver catálogo, acceso, perfil y los demás módulos actualizados</summary>

**Catálogo**

![Catálogo — web publicada](docs/evidencias/2026-12-04/catalogo.jpg)

**Ofertas públicas**

![Ofertas públicas — web publicada](docs/evidencias/2026-12-04/ofertas.jpg)

**Ficha y galería del producto**

![Ficha y galería del producto — web publicada](docs/evidencias/2026-12-04/producto.jpg)

**Ingreso con Google y GitHub**

![Ingreso con Google y GitHub — web publicada](docs/evidencias/2026-12-04/ingresar.jpg)

**Perfil y cuenta autenticada**

![Perfil y cuenta autenticada — web publicada](docs/evidencias/2026-12-04/mi-cuenta.jpg)

**Productos**

![Productos — web publicada](docs/evidencias/2026-12-04/admin-productos.jpg)

**Ofertas**

![Ofertas — web publicada](docs/evidencias/2026-12-04/admin-ofertas.jpg)

**Categorías**

![Categorías — web publicada](docs/evidencias/2026-12-04/admin-categorias.jpg)

**Inventario**

![Inventario — web publicada](docs/evidencias/2026-12-04/admin-inventario.jpg)

**Compras**

![Compras — web publicada](docs/evidencias/2026-12-04/admin-compras.jpg)

**Ventas**

![Ventas — web publicada](docs/evidencias/2026-12-04/admin-ventas.jpg)

**Pedidos web**

![Pedidos web — web publicada](docs/evidencias/2026-12-04/admin-pedidos.jpg)

**Pagos de pedidos**

![Pagos de pedidos — web publicada](docs/evidencias/2026-12-04/admin-pagos.jpg)

**Clientes**

![Clientes — web publicada](docs/evidencias/2026-12-04/admin-clientes.jpg)

**Proveedores**

![Proveedores — web publicada](docs/evidencias/2026-12-04/admin-proveedores.jpg)

**Vencimientos**

![Vencimientos — web publicada](docs/evidencias/2026-12-04/admin-vencimientos.jpg)

**GitHub Actions aprobado**

![GitHub Actions aprobado — web publicada](docs/evidencias/2026-12-04/github-actions.jpg)

</details>

Local: MySQL en Docker y aplicación en [localhost:5173](http://localhost:5173). Producción: frontend y backend en Vercel, dominio DuckDNS y base TiDB `ferremax`. La actualización del panel no requirió cambios de esquema ni restablecer la base. [Pruebas y límites de verificación](docs/VERIFICACION.md).

## Arquitectura de producción y tecnologías

[Arquitectura ampliable SVG](docs/diagramas/05-arquitectura-cloud.svg)

[Tecnologías en SVG](docs/diagramas/06-tecnologias.svg)

[Autenticación en SVG](docs/diagramas/07-autenticacion-oauth.svg) · [Explicación completa de arquitectura, datos y seguridad](docs/ARQUITECTURA_DESPLIEGUE.md)

El servidor determina ADMIN, EMPLOYEE o CUSTOMER a partir de la identidad verificada y la configuración privada. El perfil muestra nombre y foto del proveedor. Carrito y favoritos de cuentas autenticadas se guardan en TiDB; el navegador conserva una caché y cambios pendientes de sincronización. Los visitantes usan almacenamiento local temporal.

## Guion para preparar la presentación PPT

Esta sección cubre los apartados **B. Diseño técnico** y **C. Presentación** de la consigna. Usar el [guion completo de 8–10 minutos](docs/PRESENTACION_SEMANA_16.md) como base para elaborar la PPT; los diagramas están disponibles en PNG y SVG, sin credenciales ni datos privados.

| Diapositiva | Contenido y evidencia |
| --- | --- |
| 1. Problema y objetivo | Ferretería que necesita catálogo, pedidos e inventario por lotes; alcance académico de FerreMax. |
| 2. Funciones y roles | Tienda, cuenta, carrito/favoritos, pedidos y panel; CUSTOMER por defecto, personal autorizado en servidor. |
| 3. Modelo E-R — B.1 | [MER completo](docs/diagramas/01-modelo-er.png). Explicar Category–Product, Purchase–InventoryLot y Order–Sale con sus claves y relaciones; [detalle del modelo](docs/MODELO_ER.md). |
| 4. Arquitectura — B.2 | [Arquitectura cloud](docs/diagramas/05-arquitectura-cloud.png): navegador → Next.js/Express en Vercel → Prisma → TiDB; DuckDNS resuelve el dominio y Google/GitHub aportan identidad. |
| 5. Elección tecnológica — B.3 | Base **relacional** por relaciones, restricciones y transacciones de venta/inventario. TiDB Cloud ofrece compatibilidad MySQL y conexión HTTPS para producción; MySQL Docker sirve al desarrollo. JSON es solo una alternativa local. [Tecnologías](docs/diagramas/06-tecnologias.png). |
| 6. Flujo cliente-servidor — C.2 | [Secuencia](docs/diagramas/03-flujo-cliente-servidor.png): React solicita `/api`, Express valida sesión/datos/permisos, el servicio opera con Prisma y devuelve JSON; React actualiza la vista. En local Next reenvía a Express:3001; en Vercel `/api/*` integra Express en una función del mismo proyecto. |
| 7. Demostración en vivo — C.1 | Entrar, buscar un producto, añadirlo al carrito, recargar, crear un pedido y mostrarlo en Mis pedidos; personal autorizado lo consulta en el panel. Coordinar datos de prueba y evitar confirmar ventas que alteren stock real. Producción tiene pagos desactivados; una demo QR se realiza únicamente en un entorno local de pruebas. |
| 8. Autenticación y seguridad | [OAuth Google/GitHub](docs/diagramas/07-autenticacion-oauth.png): PKCE, estado, correo verificado, roles, perfil y cookies HttpOnly/Secure. Probar que un cliente no accede al panel. |
| 9. Desafíos y soluciones — C.3 | Retorno OAuth incorrecto → callbacks exactos; backend serverless → API del mismo origen; TiDB → adaptador HTTPS y transacciones protegidas; recarga del carrito → persistencia por cuenta y recuperación de cambios pendientes. [Explicación y pruebas](docs/VERIFICACION.md). |
| 10. Resultados y cierre | Pruebas API, integración relacional, navegador y contraste; mostrar GitHub Actions, [repositorio](https://github.com/luisdionicio-lgtm/E-commerce-Ferreteria) y [web desplegada](https://ferremax-luisdb.duckdns.org). Indicar límites: sin cobros automáticos, SUNAT ni recuperación de contraseña. |

Para exponer, preparar una cuenta cliente y otra de personal autorizado, usar datos ficticios y no mostrar archivos `.env`, secretos ni conexiones privadas. Comprobar las ejecuciones más recientes de GitHub Actions antes de citar resultados; las capturas locales históricas no sustituyen la demostración de producción. Quien quiera realizar pruebas debe coordinarlas con el propietario.

### Diagramas para incluir en la PPT

Las siguientes imágenes están insertadas en este README. Haz clic en cada una para abrirla y ampliarla; usa el SVG para conservar la calidad en PowerPoint.

#### Modelo entidad-relación

![Modelo entidad–relación completo de FerreMax](docs/diagramas/01-modelo-er.png)

[Descargar PNG](docs/diagramas/01-modelo-er.png) · [Abrir SVG](docs/diagramas/01-modelo-er.svg)

#### Arquitectura de producción

![Arquitectura completa: DuckDNS, Vercel, OAuth y TiDB](docs/diagramas/05-arquitectura-cloud.png)

[Descargar PNG](docs/diagramas/05-arquitectura-cloud.png) · [Abrir SVG](docs/diagramas/05-arquitectura-cloud.svg)

#### Tecnologías utilizadas

![Tecnologías y responsabilidades](docs/diagramas/06-tecnologias.png)

[Descargar PNG](docs/diagramas/06-tecnologias.png) · [Abrir SVG](docs/diagramas/06-tecnologias.svg)

#### Flujo cliente-servidor

![Secuencia entre navegador, Next.js, Express y MySQL](docs/diagramas/03-flujo-cliente-servidor.png)

[Descargar PNG](docs/diagramas/03-flujo-cliente-servidor.png) · [Abrir SVG](docs/diagramas/03-flujo-cliente-servidor.svg)

#### Autenticación Google y GitHub

![Secuencia de autenticación Google y GitHub](docs/diagramas/07-autenticacion-oauth.png)

[Descargar PNG](docs/diagramas/07-autenticacion-oauth.png) · [Abrir SVG](docs/diagramas/07-autenticacion-oauth.svg)

## Evidencia técnica: diagramas del proyecto

Los siguientes diagramas documentan la implementación de FerreMax para el curso de Desarrollo Web Avanzado. Las imágenes 05–07 documentan la producción; las imágenes 01–04 explican el modelo de datos y los flujos locales.

### Modelo entidad–relación (MER)

Generado desde el esquema Prisma: productos, categorías, proveedores, compras, pedidos, ventas, usuarios, sesiones e inventario por lotes con vencimientos. Incluye claves primarias, foráneas, únicas y campos opcionales.

[Ampliar en SVG](docs/diagramas/01-modelo-er.svg) · [Fuente Mermaid](docs/diagramas/01-modelo-er.mmd) · [Justificación del modelo](docs/MODELO_ER.md)

### Arquitectura Next.js + Express + MySQL

El navegador accede a Next.js, que reenvía las solicitudes `/api` a Express. El backend aplica validaciones y permisos y accede a MySQL mediante Prisma; el repositorio JSON es una alternativa para la demostración local.

![Arquitectura de FerreMax con Next.js, Express, Prisma y MySQL](docs/diagramas/02-arquitectura.png)

[Ampliar en SVG](docs/diagramas/02-arquitectura.svg) · [Fuente Mermaid](docs/diagramas/02-arquitectura.mmd) · [Explicación técnica](docs/ARQUITECTURA_CURSO.md)

### Secuencia cliente–servidor

Consulta del catálogo, registro del pedido y confirmación de la venta por personal autorizado. El pedido no cobra ni reserva stock; la venta valida existencias y utiliza primero los lotes que vencen antes (FEFO).

[Ampliar en SVG](docs/diagramas/03-flujo-cliente-servidor.svg) · [Fuente Mermaid](docs/diagramas/03-flujo-cliente-servidor.mmd)

El flujo comercial es **pedido sujeto a confirmación**, con historial privado y seguimiento para cuentas registradas. Incluye un **pago QR Yape en modo demo**, sin cobros reales, y configuración posterior para un QR comercial con verificación manual. No integra una pasarela bancaria automática, recuperación de contraseña ni verificación de correo. Los precios, existencias, proveedores y fotografías son referenciales.

## Mis pedidos y pago QR de demostración

- Cada cliente consulta únicamente sus pedidos, productos, importes guardados, pago y preparación/entrega.
- El checkout permite coordinar el pago o continuar con Yape demo. El QR de prueba se puede descargar; no es un QR bancario ni transfiere dinero.
- La demo permite aprobar, rechazar y probar revisión administrativa. Aprobar confirma pago, venta e inventario en una sola transacción; los reintentos no duplican ventas.
- El panel incorpora **Pagos de pedidos**, revisión de operaciones y devoluciones. Pedidos web permite avanzar preparación, listo y entregado.

Consulta la [guía de pagos, configuración y límites](docs/PAGOS_YAPE.md) y el [diagrama del flujo](docs/diagramas/04-pedido-pago-demo.png). Los pedidos históricos o de invitados no se asignan automáticamente a una cuenta por su correo.

Para las pantallas publicadas actuales, consulta [las evidencias de producción](docs/evidencias/2026-12-04/README.md). El pago de práctica publicado se documenta en la guía de pagos; no mueve dinero.

## Probar el proyecto desde GitHub

```bash
git clone https://github.com/luisdionicio-lgtm/E-commerce-Ferreteria.git
cd E-commerce-Ferreteria
npm ci
npm run dev
```

Tienda: http://localhost:5173 · Crear cuenta: http://localhost:5173/registro · Ingreso de cliente: http://localhost:5173/ingresar · Todos los roles usan la misma pantalla de ingreso.

Una cuenta registrada públicamente recibe siempre el rol `CUSTOMER`. Los roles `ADMIN` y `EMPLOYEE` acceden al panel con permisos validados en la API. Las contraseñas se cifran con bcrypt; la sesión utiliza JWT corto y refresh en cookie HttpOnly.

Consulta la [prueba manual paso a paso](docs/PRUEBA_MANUAL.md). Ejecuta `npm test` y `npm run build` para comprobar API, registro, sesiones, permisos, inventario y compilación. GitHub Actions ejecuta ambas verificaciones al subir cambios.

El demo usa almacenamiento JSON persistente para probarlo sin servicios externos. El esquema relacional MySQL, sus relaciones y las instrucciones de Prisma se incluyen más abajo. `backend/data/`, sesiones locales, secretos y `node_modules/` no se publican; el seed recrea los datos de muestra.

Verificación actual: 26 pruebas backend, 1 integración real TiDB en base aislada y 15 recorridos Playwright, incluyendo catálogo, carrito entre navegadores, perfil, pedidos, pago demo local, permisos y contraste. El comando genérico omite MySQL cuando no hay MYSQL_TEST_URL; ver [cómo repetir las pruebas](docs/PRUEBA_MANUAL.md). Producción está publicada en Vercel y TiDB; ver la guía de despliegue.

Tienda web y sistema de gestión para una ferretería. Next.js sirve las páginas por archivos y reenvía `/api` a Express. Los repositorios intercambiables JSON/MySQL mantienen la misma lógica de dominio. Interfaz en español, fotografías referenciales, diseño adaptable y formularios conectados a la API.

## Clientes registrados y pedidos web

Las cuentas nuevas con rol CUSTOMER —Google, GitHub o registro con correo— crean un contacto persistente en **Clientes**, visible para administrador y empleado/vendedor. La vinculación es única mediante `Customer.userId`; no se adopta ni fusiona una cuenta por coincidir con el correo de un contacto manual.

La vista incluye los pedidos web de cada cuenta y su historial de compras confirmadas. El teléfono y la dirección se completan a partir de los pedidos autenticados. DNI/RUC y datos que el proveedor no entrega aparecen como «Sin registrar», sin inventarlos. Al confirmar un pedido como venta, el cliente se asigna automáticamente; una venta de un pedido no puede atribuirse a otra cuenta. Los pedidos de invitados no se vinculan solo por su correo.

La migración `20261204000000_web_customer_profiles` recupera las cuentas y ventas anteriores sin borrar contactos, pedidos o ventas, ni cambiar asociaciones comerciales explícitas. Clientes se actualiza al recuperar el foco y cuenta con el botón **Actualizar**; no interrumpe un formulario o detalle abierto. Los administradores conservan las acciones de edición; el empleado consulta la misma información sin recibir permisos administrativos.

## Ingreso con Google y GitHub

Las pantallas de ingreso y registro incluyen ambos proveedores y muestran el nombre y foto del usuario autenticado. El personal autorizado recibe su rol en el servidor; los demás usuarios son clientes. La configuración privada, URLs de retorno y pasos para Vercel/TiDB están en [Autenticación social](docs/AUTENTICACION_SOCIAL.md). No necesitas compartir tu contraseña de Google/GitHub.

### Roles y cuentas para realizar pruebas

- **Cliente (`CUSTOMER`):** las cuentas nuevas que ingresan con Google o GitHub reciben este rol por defecto. Pueden usar catálogo, carrito, favoritos y sus pedidos; no obtienen acceso administrativo.
- **Empleado (`EMPLOYEE`):** requiere autorización explícita del propietario y dispone de los permisos operativos descritos en [Permisos](#permisos).
- **Administrador (`ADMIN`):** reservado al propietario y a las cuentas que este autorice expresamente. Conocer el enlace, pertenecer a Tecsup o registrarse no concede este rol.

La configuración privada del servidor conserva al propietario en `OAUTH_ADMIN_EMAIL`, admite administradores adicionales separados por comas en `OAUTH_ADMIN_EMAILS` y al empleado autorizado en `OAUTH_EMPLOYEE_EMAIL`. Se comparan correos exactos verificados, sin comodines; Google exige confirmar el dominio Workspace para correos institucionales. En GitHub, el correo autorizado debe estar agregado y verificado en la cuenta. No se solicita la contraseña del proveedor.

Las listas reales y los secretos se mantienen fuera de Git y se configuran en el entorno local y en Vercel. Un cambio de configuración requiere un nuevo despliegue y volver a iniciar sesión para aplicar la autorización OAuth. Una cuenta de contraseña existente no se vincula automáticamente a un proveedor por coincidir su correo. Consulta [la guía de autenticación](docs/AUTENTICACION_SOCIAL.md) para los detalles.

**Si quieres realizar pruebas, avisa al propietario para coordinarlas.** Puedes acceder a la [web publicada](https://ferremax-luisdb.duckdns.org); cualquier acceso como empleado o administrador requiere su autorización. Las cuentas demo están desactivadas en producción y los pagos reales no están habilitados.

`npm run test:security` verifica permisos, tokens, cookies, límites y protección OAuth. El [registro de verificación](docs/VERIFICACION.md) documenta pruebas locales, integración TiDB y los inicios de sesión reales con ambos proveedores en producción.

## Abrir en Visual Studio Code

1. Extrae el ZIP completo. Abre la carpeta `ferremax` que contiene este README y el `package.json` principal.
2. Instala **Node.js 22.12 o superior**, npm y VS Code. También puedes usar Node 24 LTS.
3. Abre la terminal integrada en esa carpeta.

**Windows / PowerShell**

```powershell
npm.cmd ci
npm.cmd run dev
```

Usar `npm.cmd` evita el bloqueo de scripts de PowerShell. Puedes ejecutar ` .\start-windows.bat` como alternativa; instala dependencias si es necesario.

**macOS / Linux**

```bash
npm ci
npm run dev
```

Alternativa: `bash start-mac.sh`.

Abre [la tienda](http://localhost:5173) y [el panel](http://localhost:5173/ingresar). La API se ejecuta en `http://localhost:3001`. Mantén la terminal abierta; `Ctrl+C` detiene ambos procesos. La instalación inicial requiere internet; el demo no necesita servicios externos ni MySQL.

| Rol | Correo | Contraseña inicial |
| --- | --- | --- |
| Administrador | admin@ferremax.pe | FerreMax2026! |
| Empleado | empleado@ferremax.pe | Empleado2026! |

Las contraseñas son exclusivamente para demo. Se guardan como hashes bcrypt. Puedes cambiarlas en **Usuarios → editar**. No se incluyen datos personales reales, números comerciales verificados ni ventas reales.

## Funciones implementadas

### Catálogo ampliado: seis productos más por categoría

Se incorporaron **36 imágenes de Internet y 36 fichas adicionales**, seis por categoría. El catálogo de demostración tiene 48 productos de herramientas, pinturas, electricidad, gasfitería, construcción y seguridad. Las nuevas fichas incluyen precio publicado en Promart Perú consultado el 14/11/2026, enlace de origen, búsqueda, filtro, detalle y carrito. Las existencias, costos y lotes son ficticios; las fechas de vencimiento no se deducen de una fotografía.

Consulta el [inventario de las 36 referencias y sus fuentes](docs/CATALOGO_AMPLIADO.md). Para añadirlas a una instalación MySQL existente, ejecuta `npm run db:extend-catalog`; la importación es transaccional, no duplica productos y conserva el historial. Los nuevos seeds JSON y MySQL ya las incluyen.

Las categorías y referencias pueden consultarse en el [catálogo publicado actual](https://ferremax-luisdb.duckdns.org/catalogo) y su [captura verificada](docs/evidencias/2026-12-04/catalogo.jpg).

- Tienda: portada, catálogo, categorías, búsqueda por nombre/marca/SKU, orden por precio, disponibilidad, detalle, carrito persistente y envío de pedido.
- Dashboard: ventas confirmadas, productos activos, costo de inventario, pedidos pendientes, últimos 7 días y alertas.
- Productos: crear, editar, destacar, desactivar, elegir una foto referencial y definir precio en soles. Desactivar conserva el historial. El stock se añade con compras recibidas, no al crear un producto.
- Categorías, proveedores, clientes y usuarios: alta, edición, desactivación y búsqueda.
- Inventario: existencias totales y vendibles, lotes, movimientos y ajustes con responsable y motivo.
- Compras: una o varias líneas, proveedor, cantidad, costo y vencimiento opcional; recibir una sola vez genera lotes y entradas.
- Ventas: una o varias líneas, cliente opcional y medio de pago manual; precios recalculados en servidor; descuento de lotes FEFO (primero vence, primero sale). Anulación devuelve las unidades a los lotes originales.
- Pedidos web: historial privado, detalle, seguimiento, confirmación como venta y anulación. Carrito/pedido pendiente no descuentan ni reservan stock. Al confirmar se valida el stock nuevamente y se conservan los precios guardados en las líneas del pedido.
- Vencimientos: lotes vencidos o que vencen en 60 días. Los vencidos se excluyen de las ventas.
- Renovaciones: fecha, responsable, notas y estado pendiente/completado.
- Reportes: rango de fechas, ingresos, ticket promedio, productos más vendidos y CSV; tablas con paginación.
- Configuración: datos visibles en tienda y auditoría administrativa del catálogo y ajustes.
- Login: JWT de 15 minutos, refresh de 7 días en cookie HttpOnly, rotación, cierre de sesión y permisos revisados en backend.

### Permisos

Administrador: todos los módulos. Empleado: leer catálogo y contactos, registrar compras y recibirlas, vender, gestionar pedidos, ajustar inventario, consultar vencimientos, renovaciones y reportes. Solo administrador modifica catálogo/contactos/renovaciones, gestiona usuarios/configuración y anula ventas.

### Probar un recorrido completo

1. Entra como administrador y abre **Productos**. Crea un producto (su stock inicial será cero).
2. En **Compras**, registra proveedor, producto, cantidad, costo y fecha opcional. Usa **Recibir**; comprueba el nuevo lote en **Inventario**.
3. En **Ventas**, registra el producto y revisa cómo disminuye el stock.
4. Anula esa venta; se crea una devolución y se restaura el lote.
5. Abre la tienda, agrega un producto al carrito y envía un pedido con nombre/celular ficticios.
6. En **Pedidos web**, revisa y confirma el pedido para crear la venta; revisa dashboard y reportes.

## Dónde se guardan los datos de demo

El primer inicio crea `backend/data/store.json` con 48 productos (12 originales y 36 referencias adicionales), 6 categorías, 3 proveedores, lotes, compras, usuarios y 7 ventas ficticias coherentes con sus movimientos. Los productos originales de pintura y sellador incluyen fechas de vencimiento de muestra para demostrar las alertas; las nuevas referencias no inventan fechas de lote. Los cambios se conservan al reiniciar. Haz copia de seguridad antes de borrar el archivo; borrarlo genera otra demo en el próximo inicio. Cambiar variables de contraseña no modifica usuarios existentes.

El driver JSON serializa transacciones dentro de **un único proceso** y escribe a un archivo temporal antes de reemplazar el archivo anterior. Está pensado para uso local, no para varios servidores.

## Activar MySQL con Prisma

No se requiere MySQL para el modo demo. Para usar la base relacional:

1. Instala Docker Desktop e inicia el servicio.
2. En la raíz del proyecto:

```bash
docker compose up -d
```

Si 3306 ya está ocupado, en PowerShell usa `$env:MYSQL_PORT='3307'` antes de `docker compose up -d --wait` y cambia el puerto de `DATABASE_URL` a `3307`. El contenedor publica MySQL únicamente en localhost.

3. Copia `backend/.env.example` como `backend/.env`.
4. En ese archivo configura:

```dotenv
DATA_DRIVER=mysql
DATABASE_URL="mysql://ferremax:ferremax_local@localhost:3306/ferremax"
JWT_SECRET=REEMPLAZAR_CON_UN_SECRETO_ALEATORIO_DE_64_CARACTERES
FRONTEND_URL=http://localhost:5173
```

Genera un secreto con `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` y pega el resultado. No compartas `.env`.

5. Cuando MySQL esté saludable (`docker compose ps`), ejecuta:

```bash
npm run db:generate
npm run db:push
npm run db:seed
npm run dev
```

En Windows puedes usar `npm.cmd`. `db:seed` solo admite una base sin usuarios y **no sobrescribe datos**. El demo JSON no se migra automáticamente a MySQL. `db:push` es apropiado para esta instalación local; para un despliegue utiliza migraciones versionadas (`prisma migrate dev` en desarrollo, `prisma migrate deploy` en producción).

Prisma emplea transacciones serializables y reintenta conflictos; claves foráneas preservan relaciones. Los importes se almacenan como enteros en céntimos para evitar errores de punto flotante. Las fechas de vencimiento se guardan como `YYYY-MM-DD`; instantes de operaciones, como ISO UTC.

## Comandos

```bash
npm run dev        # API + frontend
npm run build      # compilación TypeScript y bundle de frontend
npm test           # reglas de inventario y API
npm run db:generate
npm run db:push
npm run db:seed
```

## Organización

```text
ferremax/
  frontend/
    public/images/       # recursos gráficos y fotos referenciales locales
    src/
      pages/             # rutas de Next.js
      state/             # contexto, carrito y sesión
      components/        # tablas, formularios, modal accesible
      features/          # store, auth, dashboard, admin, inventory,
                         # operations, reports, settings
      layouts/           # tienda y administración
      services/api.ts    # cliente HTTP y renovación de sesión
      styles/global.css  # sistema visual y responsive
  backend/
    prisma/              # esquema MySQL y seed
    src/
      config/            # entorno, seed, repositorios JSON/Prisma
      middlewares/       # autenticación, rol y origen
      modules/           # catálogo, inventario, operaciones, auth,
                         # dashboard, rutas y validaciones admin
      shared/            # errores e interfaces
      app.ts
      server.ts
    tests/               # API, transacciones y stock
  docs/                  # arquitectura, API, datos y diseño
  scripts/start.mjs
  docker-compose.yml
  start-windows.bat
  start-mac.sh
```

## Diseño

La [mejora de UI, contraste y tipografía](docs/UI_REFINAMIENTO.md) incluye portada, catálogo, cuenta y panel. **Mi cuenta** separa perfil, compra, acceso administrativo y cierre de sesión, con una distribución adaptable.

### Galerías y precios de referencia publicados

Las seis categorías tienen productos con varias vistas: herramientas, pinturas, electricidad, gasfitería, construcción y seguridad. La ampliación incorpora 15 imágenes de Internet para Stanley, Bosch, Indeco, Vainsa, Pavco y Steelpro, con enlaces de origen en las fichas. Se verificaron las miniaturas y la carga de imágenes en móvil.

Se añadieron otras ocho imágenes de envases, ambientes y aplicaciones de Vencedor, Sika, Sol y Bosch. Las galerías ampliadas se comprobaron en móvil, incluyendo la selección de cada miniatura y la carga de su imagen.

Se añadieron nueve vistas de producto, características y aplicación procedentes de Promart Perú. Las fichas de pintura Vencedor, sellador Sikacryl-200 y cemento Sol muestran el enlace a la fuente y la fecha de consulta (14/11/2026).

| Producto | Precio publicado consultado |
| --- | --- |
| Vencedor Supersatinado blanco, 1 galón | S/ 105,00 |
| Sikacryl-200, 300 ml | S/ 35,50 |
| Cemento Sol Tipo I, 42,5 kg | S/ 30,90 |

Los precios pueden variar por ubicación y promoción; no incluyen envío. Los demás importes continúan siendo referenciales. Las fuentes y URLs de imágenes están en [Imágenes y precios de referencia](docs/IMAGENES_REFERENCIA.md).

![Pintura Vencedor, imagen de catálogo de Promart](frontend/public/images/reference/paint-vencedor-promart-1.jpg)

Componentes comunes, jerarquía tipográfica, acentos naranja, superficies cálidas y grafito; estados de carga/error/vacío; modales con foco, Escape y retorno al control anterior; navegación móvil y respeto por `prefers-reduced-motion`. Las fotografías se almacenan localmente para que el demo no dependa de hotlinks. Sus fuentes se detallan en [`docs/IMAGENES_REFERENCIA.md`](docs/IMAGENES_REFERENCIA.md); reemplázalas por fotografías autorizadas antes de publicar.

Se aplicaron [emil-design-eng](https://github.com/emilkowalski/skills), `frontend-design` e [Impeccable](https://github.com/pbakaus/impeccable) para las decisiones de movimiento, jerarquía y calidad visual. Las skills quedan instaladas globalmente en Codex; su contenido no se redistribuye con FerreMax. El registro completo está en [`docs/SKILLS_UTILIZADAS.md`](docs/SKILLS_UTILIZADAS.md). Barlow Condensed y Source Sans 3 se sirven desde archivos locales con sus licencias OFL; Arial es la alternativa si no se cargan.

## Alcance de esta entrega

Es una **versión full stack desplegada**, con frontend y backend reales y datos ficticios. Incluye pago QR demo y revisión manual configurable, sin integración bancaria automática. No incluye subida de archivos, correo/SMS/WhatsApp automático, SUNAT, múltiples sucursales, reservas de stock, pruebas de carga, integración contable. En ventas directas, elegir Yape/tarjeta solo registra el medio; en pedidos, los pagos siguen el flujo documentado de simulación o verificación manual. No se realizan cobros reales en el modo demo.

En producción se utilizan Vercel, TiDB, HTTPS, secretos privados y cuentas OAuth autorizadas; las cuentas demo están desactivadas. Antes de un uso comercial, completar datos comerciales, políticas, fotografías autorizadas, respaldos y procesos de pago/comprobantes. `NODE_ENV=production` exige persistencia relacional, un secreto fuerte y `FRONTEND_URL` HTTPS. En local, `npm start` inicia Express y `npm run start:web` inicia Next; Next reenvía `/api` al backend configurado en `API_ORIGIN`. En Vercel ambos se integran en un proyecto. Consultar [DESPLIEGUE.md](docs/DESPLIEGUE.md) para las migraciones versionadas y la variante HTTPS de TiDB.

## Solución rápida de problemas

- `npm no se reconoce`: instala Node.js y vuelve a abrir VS Code.
- PowerShell bloquea `npm.ps1`: usa `npm.cmd`.
- `start-windows.bat no reconocido`: ejecuta ` .\start-windows.bat` dentro de la carpeta extraída.
- Puertos ocupados: usa puertos libres para 3001/5173. Si cambias el puerto API, configura `API_ORIGIN` en `frontend/.env.local` y reinicia Next. No cierres procesos ajenos al proyecto.
- Vista con error de conexión: comprueba la terminal del backend y `/api/health`.
- Contraseña demo no coincide: si cambiaste usuarios, usa la nueva contraseña; no se restablecen al reiniciar.
- MySQL falla: revisa Docker, la URL y el secreto; ejecuta `db:generate` después de cambios en el esquema.

## Capturas incluidas

Las capturas actuales de producción están en [docs/evidencias/2026-12-04](docs/evidencias/2026-12-04/README.md). `docs/previews` conserva el archivo histórico local y ya no se presenta como evidencia del diseño actual. La verificación se resume en [VERIFICACION.md](docs/VERIFICACION.md).

## Pagos de práctica: cliente y vendedor

En [la web publicada](https://ferremax-luisdb.duckdns.org), el cliente registrado crea su pedido y elige el pago de práctica. En la pantalla del pedido puede seleccionar **Yape con QR generado, transferencia o tarjeta simulada**, sin introducir datos bancarios. El QR abre el pedido privado y no es un código bancario.

**Pagado → En revisión → Confirmación del vendedor o administrador.** Se muestra una animación violeta al enviar el pago. El botón del cliente nunca aprueba la venta: el personal revisa en **Ventas → Pagos de pedidos**, puede rechazar y permitir un reintento o aprobar. La aprobación registra pago, venta, vínculo con Clientes y salida de stock en una única transacción. Los datos quedan persistidos en TiDB.

La demostración publicada requiere `PAYMENT_MODE=demo` y `PAYMENT_DEMO_PUBLIC=true` en el servidor. Se identifica como práctica en todas las pantallas y no se conecta con Yape ni con bancos. No recoge números de tarjeta, CVV, PIN ni contraseñas. Los pagos manuales reales continúan reservados al administrador y no aceptan simulaciones. La devolución demo requiere administrador.

Pago de práctica confirmado por el vendedor en Chrome sobre DuckDNS (TiDB). La operación ficticia de verificación se anuló después y se registró su devolución simulada para restaurar el inventario:

![Pago de práctica aprobado por vendedor en producción](docs/evidencias/2026-12-04-pagos/01-pago-aprobado-vendedor.jpg)
