# Configuración

Stack: Astro (SSR en Vercel) y Supabase (base de datos, almacenamiento y autenticación por correo y contraseña). Los textos viven en `src/labels.json`.

## 1. Variables de entorno

Copiar `.env.example` a `.env` y llenar:

| Variable                   | Origen                                                           |
| -------------------------- | ---------------------------------------------------------------- |
| `PUBLIC_SUPABASE_URL`      | Supabase > Project Settings > API > Project URL                  |
| `PUBLIC_SUPABASE_ANON_KEY` | Supabase > Project Settings > API > anon public key              |
| `PUBLIC_MODO_PRUEBA`       | `true` usa datos locales y login de prueba; `false` usa Supabase |

Nunca subir `.env` (ya está en `.gitignore`). Las claves `PUBLIC_*` son públicas por diseño; la seguridad va en las reglas RLS de Supabase.

## 2. Supabase

1. Crear proyecto en Supabase.
2. SQL Editor > pegar y ejecutar `supabase/schema.sql` completo. Crea tablas, políticas RLS y buckets (`productos`, `sitio`).
3. Authentication > Sign In / Providers > **Email**: habilitar correo y contraseña.
4. Authentication > Hooks > **Customize Access Token (JWT)** > seleccionar `public.hook_claims_rol`. Así el rol de administrador llega al token.
5. Crear los usuarios en Authentication > Users (no hay registro público en la tienda).

## 3. Supabase: migraciones

- Instalaciones nuevas: `schema.sql` basta; después de crear las tablas, ejecutar `supabase/migracion-auth.sql` (hook de acceso y claves de configuración).
- Bases anteriores: ejecutar las migraciones que falten en este orden: `migracion-admin.sql`, `migracion-seo.sql`, `migracion-faqs-globales.sql`, `migracion-sitio.sql`, `migracion-pagos.sql`, `migracion-auth.sql`. Revisar cada una antes de ejecutarla.
- Funciones nuevas (ejecutar en este orden, después de las anteriores): `migracion-variantes.sql`, `migracion-inventario.sql`, `migracion-favoritos-variante.sql`, `migracion-metricas.sql`, `migracion-pedidos-invitados.sql` (compra sin cuenta; reemplaza `crear_pedido`). Después: `migracion-destacados.sql`, `demo-productos.sql` (opcional, 4 productos de prueba que se borran desde el admin) y `migracion-categorias.sql`. Sin `migracion-inventario.sql` fallan los pedidos y los pagos, porque el checkout llama a `crear_pedido` y el webhook a `registrar_pago`.

## 4. Verificar

```bash
npm install
npm run dev
```

Con `PUBLIC_MODO_PRUEBA=true` no hace falta Supabase: cualquier correo y contraseña inicia sesión.

## 5. Modelo de datos

- `favoritos(user_id, producto_id, variante)`: clave primaria compuesta. "Guardar en favoritos" desde el carrito inserta aquí con la variante elegida y quita del carrito. "Quitar de favoritos" borra la fila.
- `pedidos` y `pedido_items(pedido_id, producto_id, nombre, variante, cantidad, precio_unitario)`: se crean en una sola transacción con `crear_pedido`. `nombre` y `precio_unitario` son copia al momento de la compra.
- Inventario: `productos.stock` (sin variantes) y `productos.variantes` (`[{nombre, stock}]`). Al crear un pedido se descuentan las unidades reservadas por pedidos pendientes de los últimos 30 minutos. Al pagar (`registrar_pago`, idempotente) se descuenta el stock real.
- El carrito sigue en `localStorage` (no sincronizado con la cuenta).

## 6. Administradores

Un administrador tiene `app_metadata.rol = "admin"` en Supabase Auth; el hook lo copia al claim `rol` del token. Con ese rol, `/admin` permite crear, editar y eliminar productos, con hasta 5 imágenes por producto (JPG, PNG o WebP, máximo 5 MB cada una). Las reglas de Supabase lo aplican también en el servidor.

1. Crear el usuario en Supabase > Authentication > Users si no existe.
2. Asignar el rol con la service role (solo en tu equipo, nunca en el repositorio):

```bash
PUBLIC_SUPABASE_URL=https://<proyecto>.supabase.co SUPABASE_SERVICE_ROLE_KEY=<service_role> npm run admin:asignar -- correo@ejemplo.com
```

3. Cerrar sesión y volver a entrar: el claim se aplica al renovar el token.

En modo prueba, los correos que empiezan con `admin` son administradores y los productos se guardan en `localStorage` (las imágenes como data URL, con cuota limitada por el navegador).

## 7. SEO, configuración y contenido

- **Dominio:** `PUBLIC_SITE_URL` (con `https://`). Define URLs canónicas, `sitemap.xml`, `robots.txt` y metadatos sociales. Configurarla en Vercel igual que las demás variables.
- **Configuración del sitio** (`/admin`, tabla `configuracion`): moneda (código ISO, por defecto COP), idioma y región (por defecto es-CO), mostrar reseñas (desactivado por defecto) y datos del negocio (nombre, ciudad, correo, teléfono, redes) que alimentan los datos estructurados.
- **Marca:** título de la tienda, logo (bucket `sitio`, se muestra a la izquierda del título) y CSS adicional, todo desde la pestaña de configuración. El tema claro, oscuro o del sistema se elige en el pie y se guarda en el navegador de cada visitante; por defecto sigue al sistema. Para una base ya creada, ejecutar `supabase/migracion-sitio.sql`.
- **Productos:** cada uno tiene enlace (slug), título SEO (10 a 60 caracteres), descripción SEO (50 a 160), texto alternativo por imagen, disponibilidad (en existencia o agotado), SKU opcional y preguntas frecuentes. Todo es obligatorio excepto el SKU.
- **Preguntas frecuentes globales:** se editan en la pestaña de configuración de `/admin`. Se muestran en `/preguntas-frecuentes` con marcado `FAQPage`. Si la tabla `faqs` aún tiene `producto_id`, ejecutar `supabase/migracion-faqs-globales.sql`.
- **Reseñas:** la tabla `resenas` existe y se muestran si la opción está activa. Aún no hay formulario para que los clientes escriban reseñas; se cargan desde la base de datos.
- **URLs antiguas:** `/producto/[id]` redirige con 301 al slug del producto.
- **Páginas privadas** (login, carrito, cuenta, admin) llevan `noindex`.

Para una base ya creada, ejecutar `supabase/migracion-seo.sql` **antes** de desplegar: sin la tabla `configuracion` el sitio responde con error.

## 8. Pagos con Wompi

1. Bases existentes: ejecutar `supabase/migracion-pagos.sql` (columnas `referencia`, `estado`, `transaccion_id` en `pedidos`). Bases nuevas: `schema.sql` ya las incluye.
2. Panel de Wompi > Llaves: copiar la llave pública (`WOMPI_PUBLIC_KEY`), el secreto de integridad (`WOMPI_INTEGRITY_SECRET`) y el secreto de eventos (`WOMPI_EVENTS_SECRET`).
3. Panel de Wompi > Eventos: URL `https://<dominio>/api/wompi/evento`.
4. Supabase > Project Settings > API: service role (`SUPABASE_SERVICE_ROLE_KEY`). Solo en variables de servidor de Vercel; jamás con prefijo `PUBLIC_`.
5. Flujo: `/api/checkout` valida el token de Supabase Auth, recalcula precios desde la base, crea el pedido `pendiente` y devuelve la URL de Web Checkout firmada (integridad SHA-256). El webhook `/api/wompi/evento` verifica la firma del evento y actualiza el estado.
6. Modo de prueba (`PUBLIC_MODO_PRUEBA=true`): no toca la base ni Wompi.

## 9. Pendiente

- **Limpiar el carrito** tras pago aprobado: no implementado.
- **Registro de usuarios** y recuperación de contraseña: solo login.
- **Sincronizar carrito** con la cuenta entre dispositivos.
- **Imágenes reales**: los productos usan placeholders de placehold.co.
- **Probar el login real de Supabase Auth** con usuarios creados; hasta ahora solo se probó el modo de prueba.
- **Dominio del sitio** en Supabase (Authentication > URL Configuration) al desplegar.
