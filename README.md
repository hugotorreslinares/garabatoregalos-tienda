# Tienda en línea

Tienda de código abierto hecha con Astro, Supabase y Wompi. Incluye catálogo, carrito, cuentas de cliente, panel de administración, pagos y SEO. Todo lo visible (nombre, logo, textos, colores) se configura desde `/admin`.

## Arquitectura

### Stack

| Capa          | Tecnología                    | Uso                                                                                                                                                                              |
| ------------- | ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Framework     | Astro 7 (`output: server`)    | Páginas SSR, rutas de API y componentes                                                                                                                                          |
| Hosting       | Vercel con `@astrojs/vercel`  | Ejecuta el servidor de Astro                                                                                                                                                     |
| Frontend      | HTML, CSS, TypeScript y React | Páginas en Astro; toda la interactividad está en islas de React (`client:load` para contenido visible en servidor, `client:only` para lo que depende de la sesión del navegador) |
| CSS           | CSS propio                    | `src/styles/global.css` y un archivo por tema en `public/temas/` (`hombre`, `mujer`, `infantil`); sin Tailwind ni Bootstrap                                                      |
| Tipografía    | Google Fonts                  | Fuentes de cada tema y del texto del hero                                                                                                                                        |
| Iconos        | `simple-icons`                | Logos de redes sociales                                                                                                                                                          |
| Base de datos | Supabase (PostgreSQL)         | Tablas, funciones SQL y RLS                                                                                                                                                      |
| Autenticación | Supabase Auth                 | Login, recuperación de contraseña y rol `admin` en el JWT                                                                                                                        |
| Archivos      | Supabase Storage              | Buckets `productos` (imágenes de producto) y `sitio` (logo)                                                                                                                      |
| Pagos         | Wompi (Web Checkout)          | Cobro externo y webhook firmado                                                                                                                                                  |

### Diagrama de componentes

![Diagrama de componentes](docs/img/arquitectura-componentes.png)

Fuente editable en Mermaid:

```mermaid
flowchart LR
  subgraph Navegador
    UI["Islas de React<br/>cabecera, catálogo, carrito, cuenta, admin"]
    Temas["CSS: global.css y temas<br/>hombre, mujer, infantil"]
    Fuentes["Google Fonts"]
  end

  subgraph Vercel["Vercel · Astro SSR"]
    Middleware["middleware.ts<br/>configuración por petición"]
    Paginas["Páginas SSR<br/>inicio, categoría, producto, admin"]
    API["API<br/>/api/checkout<br/>/api/wompi/evento"]
  end

  subgraph Supabase
    Auth["Auth<br/>JWT con rol admin"]
    DB[("PostgreSQL<br/>categorias, productos, pedidos,<br/>pedido_items, favoritos, resenas,<br/>faqs, configuracion")]
    RPC["Funciones SQL<br/>crear_pedido, registrar_pago,<br/>hook_claims_rol"]
    Storage["Storage<br/>productos, sitio"]
  end

  Wompi["Wompi"]

  UI --> Temas
  UI --> Fuentes
  UI -->|"supabase-js"| Auth
  UI --> Storage
  UI -->|"HTML"| Paginas
  Paginas --> Middleware
  Paginas -->|"anon key + RLS"| DB
  API -->|"service role"| RPC
  RPC --> DB
  API -->|"checkout firmado"| Wompi
  Wompi -->|"transaction.updated"| API
```

### Flujo de compra

![Flujo de compra](docs/img/flujo-compra.png)

Fuente editable en Mermaid:

```mermaid
sequenceDiagram
  participant C as Cliente
  participant S as /api/checkout
  participant DB as Supabase
  participant W as Wompi
  participant E as /api/wompi/evento

  C->>S: POST con carrito
  S->>DB: crear_pedido (pendiente, reserva stock)
  S-->>C: URL de pago con firma de integridad
  C->>W: Pago en Web Checkout
  W->>E: transaction.updated firmado
  E->>E: Verifica firma con el secreto de eventos
  E->>DB: registrar_pago (idempotente, descuenta stock)
  W-->>C: Redirección a /pedido/[referencia]
```

### Estructura del código

- `src/pages/`: rutas de Astro (tienda, `admin`, `cuenta`, `login`) y `src/pages/api/` (checkout y webhook). Sin scripts de aplicación: la interactividad vive en las islas.
- `src/lib/`: acceso a datos (`productos.ts`, `pedidos-publicos.ts`, `cuenta.ts`), cliente Supabase de navegador (`supabase.ts`) y de servidor con service role (`servidor-db.ts`), pagos (`pagos.ts`), temas y configuración.
- `src/components/`: componentes de Astro de navegación por categorías.
- `src/components/react/`: islas de React, una carpeta por área: `cabecera` (menú, contador del carrito, tema), `inicio` (carrusel), `producto` (galería y compra), `carrito`, `sesion` (login y recuperación), `cuenta`, `admin` (panel de administración) y `CatalogoProductos.tsx` (buscador, orden y tarjetas).
- `src/lib/carrito.ts`: carrito en `localStorage`. Avisa de cambios con los eventos `carrito-cambio` y `carrito-agregado`, que escucha la cabecera.
- `supabase/`: `schema.sql` y migraciones SQL en orden; `demo-productos.sql` es opcional.
- `scripts/`: asistente de instalación, asignación de administrador y respaldo.

## Antes de empezar

Necesitas:

- Node.js 22.23.4 o superior.
- Una cuenta gratuita de [Supabase](https://supabase.com).
- Una cuenta de [Vercel](https://vercel.com) para publicarla.
- Una cuenta de [Wompi](https://wompi.co) solo si vas a cobrar. Puedes saltarla al principio.

## Instalación rápida

### 1. Descarga el proyecto y instala dependencias

```bash
bun install
```

### 2. Crea la base de datos en Supabase

1. En Supabase, crea un proyecto nuevo.
2. Abre **SQL Editor**, pega el contenido de `supabase/schema.sql` y ejecútalo.
3. En el mismo editor, pega `supabase/migracion-auth.sql` y ejecútalo.
4. En **Authentication > Hooks > Customize Access Token (JWT)**, activa el hook y elige `public.hook_claims_rol`.

### 3. Corre el asistente

```bash
bun run instalar
```

El asistente te pide, paso a paso:

- La URL del proyecto de Supabase y la clave anon.
- La clave service_role (solo se guarda en tu equipo).
- La URL pública de la tienda.
- El correo del administrador (opcional).
- Las llaves de Wompi (opcional).

Valida cada dato, prueba la conexión con Supabase y guarda todo en `.env`.

### 4. Prueba en tu equipo

```bash
bun run dev
bun run check   # tipos
bun lint        # revisar el código
bun fmt         # formato
```

Abre `http://localhost:4321`.

Si no tienes Supabase todavía, responde "n" en la primera pregunta del asistente. La tienda funciona en modo prueba con datos locales.

## Publicarla en Vercel

1. En Vercel, **Add New > Project** y elige este repositorio.
2. En **Environment Variables**, copia las variables de tu `.env` (todas en **Production**).
3. Pulsa **Deploy**.
4. Pon tu dominio en `PUBLIC_SITE_URL` y vuelve a desplegar.
5. En Supabase, en **Authentication > URL Configuration**, pon tu dominio como Site URL.

Guía completa paso a paso: [docs/NUEVA-TIENDA.md](docs/NUEVA-TIENDA.md).

## Crear tu cuenta de administrador

1. En Supabase, **Authentication > Users**, crea el usuario con correo y contraseña.
2. Si no respondiste el correo en el asistente, corre:

```bash
bun run admin:asignar tu@correo.com
```

3. Cierra sesión y vuelve a entrar en `/login`. Verás **Admin** en el menú.

## Configurar la tienda

Desde `/admin` puedes cambiar:

- Nombre, logo y CSS de la tienda.
- Título del catálogo y descripción de la página principal.
- Datos del negocio y redes sociales.
- Moneda, idioma y reseñas.
- Productos, imágenes y preguntas frecuentes.

## Documentación

- [docs/NUEVA-TIENDA.md](docs/NUEVA-TIENDA.md): instalación completa, variables y despliegue.
- [docs/CONFIGURACION.md](docs/CONFIGURACION.md): referencia de configuración, migraciones y Wompi.
- [docs/RENDIMIENTO.md](docs/RENDIMIENTO.md): medidas de rendimiento y mejoras propuestas.

## Licencia

Pendiente de definir.
