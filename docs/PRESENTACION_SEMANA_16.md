# Presentación Semana 16 — FerreMax

Curso: Desarrollo Web Avanzado. Profesor: Arévalo. Tema: e-commerce de ferretería. Guion actualizado al 2 de diciembre de 2026 para preparar una PPT y una demostración de 8–10 minutos. Esta guía desarrolla los apartados de diseño técnico y presentación proporcionados por el estudiante.

## Enlaces para la exposición

- [Web publicada](https://ferremax-luisdb.duckdns.org).
- [Inicio de sesión](https://ferremax-luisdb.duckdns.org/ingresar).
- [Catálogo](https://ferremax-luisdb.duckdns.org/catalogo).
- [Estado de la API](https://ferremax-luisdb.duckdns.org/api/health).
- [Repositorio](https://github.com/luisdionicio-lgtm/E-commerce-Ferreteria).
- [GitHub Actions](https://github.com/luisdionicio-lgtm/E-commerce-Ferreteria/actions).

## Imágenes listas para insertar en PowerPoint

| Tema | PNG | SVG ampliable |
| --- | --- | --- |
| Modelo E-R completo, generado desde Prisma | [MER](diagramas/01-modelo-er.png) | [MER vectorial](diagramas/01-modelo-er.svg) |
| Arquitectura de producción | [Vercel, TiDB y DuckDNS](diagramas/05-arquitectura-cloud.png) | [Arquitectura vectorial](diagramas/05-arquitectura-cloud.svg) |
| Tecnologías utilizadas | [Tecnologías](diagramas/06-tecnologias.png) | [Tecnologías vectoriales](diagramas/06-tecnologias.svg) |
| Flujo cliente-servidor | [Secuencia Next–Express–DB](diagramas/03-flujo-cliente-servidor.png) | [Secuencia vectorial](diagramas/03-flujo-cliente-servidor.svg) |
| Inicio de sesión y perfil | [OAuth Google/GitHub](diagramas/07-autenticacion-oauth.png) | [OAuth vectorial](diagramas/07-autenticacion-oauth.svg) |

El MER completo contiene bastante detalle: mostrarlo como referencia y ampliar solo dos o tres relaciones durante la explicación. Mantener la proporción de las imágenes; los diagramas verticales pueden ocupar una diapositiva propia o dividirse por capas. Las fuentes editables están en [diagramas](diagramas/README.md).

## B. Diseño técnico

### B.1. Modelo entidad-relación

Mostrar el MER y explicar estas relaciones:

- Una categoría clasifica varios productos; cada producto puede tener varios lotes y movimientos de inventario.
- Una compra a un proveedor contiene líneas; recibirla genera lotes y entradas de stock.
- Un usuario registra pedidos con líneas de producto e importes guardados. Confirmar una venta descuenta existencias y registra movimientos en una transacción.
- Las cuentas tienen identidades OAuth, sesiones y preferencias privadas; carrito y favoritos autenticados se guardan en TiDB.

Identificar PK, FK y restricciones únicas. Diferenciar la cuenta de usuario del contacto comercial de un cliente. Usar [MODELO_ER.md](MODELO_ER.md) y `backend/prisma/schema.prisma` para los detalles.

### B.2. Arquitectura y comunicación

El navegador usa React y Next.js. Las solicitudes `/api` llegan a Express, que valida datos con Zod y verifica sesión, rol y permisos. Los servicios de negocio usan el repositorio y Prisma para consultar o modificar TiDB Cloud. La respuesta JSON actualiza la interfaz.

- **Producción:** un proyecto Vercel sirve Next.js y ejecuta Express en `frontend/src/pages/api/[...path].ts`. Prisma usa el adaptador HTTPS de TiDB. DuckDNS resuelve el nombre hacia Vercel; no almacena datos ni ejecuta código.
- **Local:** Next en 5173 reenvía `/api` a Express en 3001; MySQL 8.4 funciona en Docker. El repositorio JSON es una alternativa de demostración local, bloqueada en producción.
- **Identidad:** Google/GitHub devuelven la identidad verificada; FerreMax determina los permisos en el servidor. No se guardan los tokens del proveedor.

Mostrar la [arquitectura completa](ARQUITECTURA_DESPLIEGUE.md) y una solicitud de catálogo en Network: URL, método, estado y respuesta. No mostrar cookies, encabezados Authorization ni secretos durante la exposición.

### B.3. Justificación de la elección tecnológica

Se eligió una base relacional porque compras, productos, lotes, pedidos y ventas están relacionados y requieren integridad y transacciones. Una venta debe validar stock, descontar lotes y registrar movimientos de forma consistente. Las restricciones únicas evitan duplicaciones y Prisma mantiene un esquema y migraciones versionadas.

TiDB Cloud permite desplegar una base compatible con MySQL separada del proceso serverless. Se usa HTTPS porque el puerto TCP no fue accesible desde el equipo. MySQL Docker facilita desarrollo y pruebas locales. Una base documental podría implementarse, pero exigiría resolver explícitamente estas relaciones y consistencia; no se afirma que sea incapaz de usar transacciones.

En MySQL se emplea aislamiento serializable; en TiDB, READ COMMITTED con una fila de bloqueo que serializa las escrituras de la aplicación. No presentar a TiDB como si utilizara exactamente el mismo nivel de aislamiento que MySQL.

## C. Presentación: guion de 8–10 minutos

| Tiempo | Diapositivas | Qué presentar |
| --- | --- | --- |
| 1 min | 1–2: problema, alcance y roles | Catálogo y gestión de una ferretería; cliente, empleado y administrador. |
| 2 min | 3–5: modelo, arquitectura y tecnologías | Dos relaciones del MER, comunicación entre capas y elección relacional. |
| 2–3 min | 6–7: flujo y demostración en vivo | Solicitud del catálogo, carrito persistente, pedido privado y consulta desde el panel. |
| 1 min | 8: autenticación y seguridad | Google/GitHub, perfil y rechazo de un cliente al panel. |
| 1–2 min | 9–10: desafíos, pruebas y cierre | Soluciones concretas, GitHub Actions, enlaces publicados y límites. |

### C.1. Demostración en vivo del flujo principal

1. Abrir la web publicada y mostrar búsqueda, filtro, detalle y galería.
2. Iniciar sesión con una cuenta cliente coordinada para la demostración; mostrar nombre y perfil. Las cuentas nuevas sin autorización reciben CUSTOMER.
3. Agregar un producto al carrito, recargar y comprobar que se conserva. Mostrar favoritos si hay tiempo.
4. Crear un pedido con datos ficticios previamente coordinados y abrir Mis pedidos. Producción tiene `PAYMENT_MODE=disabled`: no mostrar una simulación QR como si fuera un cobro real.
5. En otra sesión, ingresar con personal autorizado y localizar ese pedido en el panel. Explicar que crear el pedido no reserva ni descuenta stock. Confirmar una venta o anularla solo en un entorno de pruebas aislado o con autorización sobre esos datos, porque afecta el inventario.
6. Mostrar que un cliente no tiene acceso administrativo. Abrir el resultado reciente de GitHub Actions y la API de salud.

Si se quiere exponer el flujo Yape demo, preparar el entorno local de pruebas y anunciar expresamente que no mueve dinero. Mantenerlo separado de la demostración publicada.

### C.2. Explicación técnica del flujo cliente-servidor

Ejemplo de lectura: React solicita `GET /api/catalog/products` → Next enruta `/api` → Express valida y ejecuta el servicio de catálogo → Prisma consulta TiDB → Express devuelve JSON → React renderiza los productos.

Ejemplo de escritura: React envía un pedido → Express valida el cuerpo y obtiene al usuario desde su sesión → el servicio calcula importes desde datos del servidor → la transacción persiste pedido y líneas → la respuesta permite mostrar el historial privado. La aplicación nunca confía en un rol ni en un precio enviados por el formulario.

La [secuencia cliente-servidor](diagramas/03-flujo-cliente-servidor.png) conserva el contexto local de Next y Express como procesos separados; explicar al mostrarla que producción integra ambos en Vercel como describe la imagen 05.

### C.3. Desafíos y soluciones encontradas

| Desafío observado | Solución aplicada y evidencia |
| --- | --- |
| Google devolvía redirect_uri_mismatch | Registrar callbacks exactos del dominio DuckDNS y conservar los del proyecto anterior; pruebas reales de Google/GitHub. |
| Ejecutar Express junto a Next en Vercel | Ruta API del mismo origen, body parser de Next desactivado e instancia de Express reutilizada por proceso. |
| Conexión TCP a TiDB no disponible | Adaptador HTTPS oficial y migraciones SQL versionadas con checksums; integración en una base aislada. |
| Diferencias de aislamiento entre MySQL y TiDB | Transacciones y bloqueo de escrituras apropiados al motor; pruebas de concurrencia y rollback. |
| Límites de acceso en varias instancias | Contadores persistentes compartidos en TiDB en producción. |
| Carrito perdido al recargar muy rápido | Preferencias persistidas por cuenta y caché de cambios pendientes; pruebas de recarga y recuperación en otro navegador. |
| Evitar privilegios por registro público | CUSTOMER por defecto, correos autorizados exactos en el servidor y verificación del proveedor; pruebas con varios administradores y cuentas no autorizadas. |
| Lectura, contraste y pantallas pequeñas | Tipografía local, ajustes de contraste y pruebas Playwright/axe en vistas adaptables. |
| Consistencia de ventas y lotes | FEFO, importes en céntimos, control de stock y reversión transaccional sin duplicar operaciones. |

## Evidencias y límites

El [registro de verificación](VERIFICACION.md) documenta las pruebas de API/dominio, integración relacional, navegador, roles y contraste. Consultar la ejecución más reciente de GitHub Actions para citar resultados; conservar una captura del resultado como respaldo. Las pruebas aprobadas no equivalen a una certificación de seguridad ni a una prueba de carga.

La aplicación no incluye cobros automáticos, SUNAT, recuperación de contraseña, correo transaccional ni varias sucursales. Las fotos, precios y datos de catálogo son referenciales. No afirmar que existe una pasarela bancaria ni presentar datos ficticios como operaciones reales.

## Preparación antes de exponer

- Comprobar HTTPS, catálogo y `/api/health`; tener listas una cuenta cliente y otra autorizada del personal en sesiones separadas.
- Coordinar cualquier prueba con el propietario y preparar datos ficticios identificables. No cambiar permisos ni inventario solo para obtener una captura.
- No compartir archivos `.env`, contraseñas, tokens, conexiones privadas ni listas reales de autorización en la PPT.
- Tener imágenes y capturas de respaldo por si falla Internet; distinguir claramente evidencia histórica de demostración en vivo.
- Mostrar al final el repositorio y el enlace DuckDNS que figura fijo en About.
