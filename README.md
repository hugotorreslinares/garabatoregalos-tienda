# Tienda en línea

Tienda de código abierto hecha con Astro, Supabase y Wompi. Incluye catálogo, carrito, cuentas de cliente, panel de administración, pagos y SEO. Todo lo visible (nombre, logo, textos, colores) se configura desde `/admin`.

## Antes de empezar

Necesitas:

- Node.js 22.23.4 o superior.
- Una cuenta gratuita de [Supabase](https://supabase.com).
- Una cuenta de [Vercel](https://vercel.com) para publicarla.
- Una cuenta de [Wompi](https://wompi.co) solo si vas a cobrar. Puedes saltarla al principio.

## Instalación rápida

### 1. Descarga el proyecto y instala dependencias

```bash
npm install
```

### 2. Crea la base de datos en Supabase

1. En Supabase, crea un proyecto nuevo.
2. Abre **SQL Editor**, pega el contenido de `supabase/schema.sql` y ejecútalo.
3. En el mismo editor, pega `supabase/migracion-auth.sql` y ejecútalo.
4. En **Authentication > Hooks > Customize Access Token (JWT)**, activa el hook y elige `public.hook_claims_rol`.

### 3. Corre el asistente

```bash
npm run instalar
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
npm run dev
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
npm run admin:asignar -- tu@correo.com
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

## Licencia

Pendiente de definir.
