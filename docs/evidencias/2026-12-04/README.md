# Evidencias del despliegue — 4 de diciembre de 2026

Capturas tomadas en el **Google Chrome del propietario**, desde la web publicada en [DuckDNS](https://ferremax-luisdb.duckdns.org). No son capturas de localhost ni imágenes generadas. Corresponden al código `a2776c9` publicado en Vercel, con base `ferremax` en TiDB Cloud. No se alteraron las respuestas de la API ni se registraron ventas para preparar las fotos. Los estados vacíos corresponden a los datos reales del entorno.

En Usuarios se utilizó el filtro visible `@example.test` para documentar la interfaz con cuentas de prueba y evitar publicar los correos personales de otras personas. Los contactos comerciales mostrados usan las direcciones de ejemplo del catálogo de demostración. La cuenta autenticada es la del propietario.

El [manifest](manifest.json) registra URL, fecha/hora UTC, tamaño del viewport y commit de origen por captura. Las capturas de página completa pueden ser más altas que el viewport. Los tamaños de imagen y hashes siguientes permiten comprobar los archivos guardados. Las pruebas de adaptación móvil se documentan en [VERIFICACION.md](../../VERIFICACION.md), separadas de estas evidencias de producción.

## Archivos

| Vista | Ruta de origen | Captura |
| --- | --- | --- |
| Renovaciones | `https://ferremax-luisdb.duckdns.org/admin/renovaciones` | [admin-renovaciones.jpg](admin-renovaciones.jpg) |
| Reportes | `https://ferremax-luisdb.duckdns.org/admin/reportes` | [admin-reportes.jpg](admin-reportes.jpg) |
| Usuarios | `https://ferremax-luisdb.duckdns.org/admin/usuarios` | [admin-usuarios.jpg](admin-usuarios.jpg) |
| Configuración | `https://ferremax-luisdb.duckdns.org/admin/configuracion` | [admin-configuracion.jpg](admin-configuracion.jpg) |
| Vista general | `https://ferremax-luisdb.duckdns.org/admin/dashboard` | [admin-dashboard.jpg](admin-dashboard.jpg) |
| Productos | `https://ferremax-luisdb.duckdns.org/admin/productos` | [admin-productos.jpg](admin-productos.jpg) |
| Ofertas | `https://ferremax-luisdb.duckdns.org/admin/ofertas` | [admin-ofertas.jpg](admin-ofertas.jpg) |
| Categorías | `https://ferremax-luisdb.duckdns.org/admin/categorias` | [admin-categorias.jpg](admin-categorias.jpg) |
| Inventario | `https://ferremax-luisdb.duckdns.org/admin/inventario` | [admin-inventario.jpg](admin-inventario.jpg) |
| Compras | `https://ferremax-luisdb.duckdns.org/admin/compras` | [admin-compras.jpg](admin-compras.jpg) |
| Ventas | `https://ferremax-luisdb.duckdns.org/admin/ventas` | [admin-ventas.jpg](admin-ventas.jpg) |
| Pedidos web | `https://ferremax-luisdb.duckdns.org/admin/pedidos` | [admin-pedidos.jpg](admin-pedidos.jpg) |
| Pagos de pedidos | `https://ferremax-luisdb.duckdns.org/admin/pagos` | [admin-pagos.jpg](admin-pagos.jpg) |
| Vencimientos | `https://ferremax-luisdb.duckdns.org/admin/vencimientos` | [admin-vencimientos.jpg](admin-vencimientos.jpg) |
| Clientes | `https://ferremax-luisdb.duckdns.org/admin/clientes` | [admin-clientes.jpg](admin-clientes.jpg) |
| Proveedores | `https://ferremax-luisdb.duckdns.org/admin/proveedores` | [admin-proveedores.jpg](admin-proveedores.jpg) |
| Portada de la tienda | `https://ferremax-luisdb.duckdns.org/` | [tienda.jpg](tienda.jpg) |
| Catálogo | `https://ferremax-luisdb.duckdns.org/catalogo` | [catalogo.jpg](catalogo.jpg) |
| Ofertas públicas | `https://ferremax-luisdb.duckdns.org/ofertas` | [ofertas.jpg](ofertas.jpg) |
| Ficha y galería del producto | `https://ferremax-luisdb.duckdns.org/productos/producto-1` | [producto.jpg](producto.jpg) |
| Perfil y cuenta autenticada | `https://ferremax-luisdb.duckdns.org/mi-cuenta` | [mi-cuenta.jpg](mi-cuenta.jpg) |
| Ingreso con Google y GitHub | `https://ferremax-luisdb.duckdns.org/ingresar` | [ingresar.jpg](ingresar.jpg) |
| GitHub Actions aprobado | `https://github.com/luisdionicio-lgtm/E-commerce-Ferreteria/actions/runs/47440277047` | [github-actions.jpg](github-actions.jpg) |

## Verificaciones del mismo cambio

- Backend: 23 pruebas aprobadas; integración relacional ejecutada aparte en base aislada: 1/1.
- Navegador: 14/14 recorridos aprobados, incluidos contraste, formularios, permisos y las cuatro secciones finales.
- Compilación y formato correctos; npm audit reportó cero vulnerabilidades.
- [GitHub Actions #71 aprobado](https://github.com/luisdionicio-lgtm/E-commerce-Ferreteria/actions/runs/47440277047): test-and-build y mysql-integration.
- API local: driver mysql, modo development. API pública: driver mysql, modo production.
- DNS: registro A 76.76.21.21 y HTTPS válido.
- TiDB: base ferremax con ocho migraciones finalizadas, 48 productos y datos conservados. La configuración pública consultada coincide con Setting en TiDB.
- No se observaron errores en la consola de la sesión de producción revisada. Estas comprobaciones describen el alcance probado, sin garantizar ausencia de cualquier fallo posible.
