# Arquitectura de FerreMax: Vercel, TiDB y DuckDNS

Arquitectura implementada el 2 de diciembre de 2026. El dominio canónico es `https://ferremax-luisdb.duckdns.org`; el alias de Vercel es `https://ferremax-luisdb.vercel.app`. El estado y las comprobaciones finales se registran en el README y en VERIFICACION.md.

## 1. Arquitectura completa

DuckDNS resuelve el nombre; no aloja ni la aplicación ni los datos. Vercel sirve Next.js y ejecuta Express dentro de una ruta API del mismo proyecto. No hay un servicio Render ni un MySQL Docker de producción. El navegador consume siempre `/api` en su propio dominio; no recibe la conexión de TiDB.

```mermaid
flowchart TB
  browser["Navegador<br/>Cliente · Empleado · Administrador"]
  dns["DuckDNS<br/>ferremax-luisdb.duckdns.org"]
  repo["GitHub<br/>main · código y documentación"]
  ci["GitHub Actions<br/>Pruebas · formato · build · auditoría"]
  subgraph vercel["VERCEL · un proyecto"]
    edge["Dominio HTTPS y CDN"]
    frontend["Next.js 16 + React 19<br/>Tienda · Cuenta · Panel"]
    api["Ruta /api/*<br/>Express en función Node.js"]
    guard["Zod · JWT · cookies HttpOnly<br/>Roles y permisos en servidor"]
    domain["Servicios de dominio<br/>Catálogo · Compras · Stock FEFO<br/>Pedidos · Ventas · Preferencias"]
    prisma["Repository / Unit<br/>Prisma 6 + adaptador TiDB HTTPS"]
    edge --> frontend
    frontend -->|"mismo origen /api"| api
    api --> guard --> domain --> prisma
  end
  subgraph data["TIDB CLOUD · MySQL compatible"]
    database["Base ferremax<br/>Usuarios y perfiles · OAuth y sesiones<br/>Catálogo · lotes · compras · pedidos · ventas<br/>Carrito y favoritos por cuenta · auditoría"]
    controls["Límite de acceso compartido<br/>Bloqueo de escrituras transaccionales"]
  end
  oauth["Google y GitHub<br/>Identidad y correo verificado"]
  browser -. "consulta DNS" .-> dns
  dns -. "registro A a Vercel" .-> edge
  browser -->|"HTTPS"| edge
  api <-->|"OAuth: código + PKCE"| oauth
  prisma -->|"HTTPS autenticado"| database
  prisma --> controls
  repo --> ci
  repo -->|"integración Git de Vercel"| edge
```

La ruta de integración es `frontend/src/pages/api/[...path].ts`. Desactiva el body parser de Next para que Express procese el cuerpo una sola vez. `backend/src/runtime.ts` conserva una instancia de la aplicación por proceso. En desarrollo, Next reenvía `/api` al proceso Express de localhost:3001.

## 2. Tecnologías por responsabilidad

```mermaid
flowchart TB
  subgraph ui["INTERFAZ"]
    next["Next.js 16<br/>Pages Router y API Route"]
    react["React 19 + TypeScript<br/>Context · navegación · formularios"]
    visual["CSS adaptable + fuentes locales<br/>Lucide · Recharts · Sonner"]
    next --> react --> visual
  end
  subgraph server["SERVIDOR"]
    express["Node.js + Express 4"]
    security["Zod · Helmet · CORS<br/>bcrypt · JWT · OAuth PKCE"]
    repositories["Repository / Unit<br/>Servicios y transacciones"]
    express --> security --> repositories
  end
  subgraph persistence["PERSISTENCIA"]
    prisma["Prisma ORM 6<br/>Esquema y migraciones versionadas"]
    tidb["TiDB Cloud<br/>Adaptador HTTPS de PingCAP"]
    docker["MySQL 8.4 en Docker<br/>Solo desarrollo local"]
    prisma --> tidb
    prisma -. "alternativa local" .-> docker
  end
  subgraph delivery["ENTREGA Y CALIDAD"]
    hosting["Vercel + DuckDNS<br/>CDN · Functions · HTTPS"]
    tests["Node Test + Playwright + axe<br/>API · permisos · inventario · UI"]
    git["GitHub Actions + Prettier<br/>npm audit · commits progresivos"]
    tests --> git --> hosting
  end
  ui --> server --> persistence
  delivery -. "verifica y publica" .-> ui
```

| Capa | Responsabilidad |
| --- | --- |
| Next.js / React | Rutas, catálogo, carrito, favoritos, cuenta y panel. |
| Express / Zod | Validación, autenticación, permisos y API de negocio. |
| Prisma / repositorios | Acceso uniforme a MySQL local y TiDB; importes en céntimos. |
| TiDB Cloud | Persistencia de usuarios, identidades OAuth, sesiones, inventario, operaciones y preferencias privadas. |
| Vercel | Frontend y backend en un proyecto, variables privadas y HTTPS. |
| DuckDNS | Resolución del nombre hacia el registro A recomendado por Vercel. |
| Google / GitHub | Identidad y correo verificado; la aplicación conserva sus propios permisos. |
| GitHub Actions | Pruebas, auditoría de dependencias, formato y compilación en cada push. |

## 3. Autenticación y perfil

```mermaid
sequenceDiagram
  actor User as Usuario
  participant Web as FerreMax HTTPS
  participant OAuth as Google o GitHub
  participant DB as TiDB Cloud
  User->>Web: Continuar con Google o GitHub
  Web->>Web: Estado aleatorio y PKCE
  Web-->>User: Cookie OAuth HttpOnly + redirección
  User->>OAuth: Identificación y consentimiento
  OAuth-->>Web: Callback del dominio con código y estado
  Web->>Web: Validar estado, expiración y proveedor
  Web->>OAuth: Intercambiar código y consultar perfil
  OAuth-->>Web: ID estable, nombre, foto y correo verificado
  Web->>DB: Buscar identidad y asignar rol autorizado
  DB-->>Web: Usuario y sesión persistente
  Web-->>User: Cookie Secure HttpOnly + destino por rol
  User->>Web: Consultar cuenta o panel
  Web->>DB: Validar sesión y permisos
  DB-->>Web: Datos autorizados
  Web-->>User: Nombre y foto e iniciales si no carga la imagen
```

Retornos exactos de producción:

- Google: `https://ferremax-luisdb.duckdns.org/api/auth/oauth/google/callback`
- GitHub: `https://ferremax-luisdb.duckdns.org/api/auth/oauth/github/callback`

Se conservan los retornos locales y los del proyecto anterior; no se habilitan comodines. Los correos administrativos se configuran en el servidor. Los registros públicos reciben `CUSTOMER`; nadie puede enviar un rol administrativo desde un formulario. Un correo institucional de Google debe incluir el dominio Workspace confirmado. La vinculación entre proveedores está limitada a las cuentas del personal autorizadas explícitamente.

## 4. Datos, consistencia y seguridad

- Base `ferremax` independiente dentro del clúster existente; `marketplace_lab15` no se modifica.
- Usuario de aplicación limitado a SELECT/INSERT/UPDATE/DELETE de `ferremax`; credenciales de migración separadas y no enviadas a Vercel.
- Conexión de aplicación por HTTPS con el adaptador oficial de TiDB. La conexión TCP local al puerto 4000 no estuvo disponible; las migraciones se aplican por HTTPS desde los mismos SQL, registrando sus checksums y estado en `_prisma_migrations`.
- MySQL local conserva transacciones SERIALIZABLE. TiDB usa READ COMMITTED y una fila `TransactionLock` que serializa las escrituras de la aplicación, preservando stock, pagos y sesiones bajo concurrencia. Esta estrategia favorece integridad en el volumen de una ferretería; es un punto de revisión si se escala a alto tráfico.
- Los límites de acceso de producción se guardan en `RateLimit`, compartidos por instancias serverless. Solo se almacena una huella de la clave de límite.
- Carrito y favoritos de usuarios autenticados se guardan en `UserPreference`; cada usuario solo accede a los suyos. Visitantes mantienen un carrito temporal en su navegador. Al cerrar sesión se retira el estado privado del navegador.
- JWT corto y refresh HttpOnly, Secure y SameSite; no se publican tokens en URLs. Los tokens de Google/GitHub no se conservan.
- Catálogo referencial de 48 productos. Las cuentas demo conocidas están desactivadas en producción. El propietario accede con su identidad OAuth autorizada.
- `PAYMENT_MODE=disabled` en producción: no hay cobros automáticos ni QR de demostración público. El modo manual requiere QR comercial real y revisión humana.
- `.env*`, `.vercel`, dependencias y resultados temporales quedan fuera de Git. No hay secretos con prefijo `NEXT_PUBLIC_`.

## 5. Regenerar las imágenes

```bash
PLAYWRIGHT_CHANNEL=chrome npm run docs:diagrams
```

Se generan fuentes Mermaid, SVG y PNG en `docs/diagramas/`. El MER se deriva del esquema Prisma actual, no de un dibujo manual desconectado del código. Las imágenes 05, 06 y 07 documentan el despliegue; las anteriores conservan el contexto de la entrega local.

Referencias: [Next API Routes](https://nextjs.org/docs/pages/building-your-application/routing/api-routes), [Vercel](https://vercel.com/docs), [TiDB y Prisma](https://docs.pingcap.com/developer/serverless-driver-prisma-example/), [aislamiento de TiDB](https://docs.pingcap.com/tidb/stable/transaction-isolation-levels/), [DuckDNS](https://www.duckdns.org/spec.jsp).
