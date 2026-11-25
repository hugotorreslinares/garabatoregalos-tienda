# Configuración

Stack: Astro (estático), Supabase (productos, favoritos, pedidos) y Firebase (login por correo y contraseña). Los textos viven en `src/labels.json`.

## 1. Variables de entorno

Copiar `.env.example` a `.env` y llenar:

| Variable | Origen |
| --- | --- |
| `PUBLIC_SUPABASE_URL` | Supabase > Project Settings > API > Project URL |
| `PUBLIC_SUPABASE_ANON_KEY` | Supabase > Project Settings > API > anon public key |
| `PUBLIC_FIREBASE_API_KEY` | Firebase > Configuración del proyecto > Tus apps > Configuración SDK |
| `PUBLIC_FIREBASE_AUTH_DOMAIN` | Igual que arriba |
| `PUBLIC_FIREBASE_PROJECT_ID` | Igual que arriba |
| `PUBLIC_FIREBASE_APP_ID` | Igual que arriba |
| `PUBLIC_MODO_PRUEBA` | `true` usa datos locales y login de prueba; `false` usa Supabase y Firebase |

Nunca subir `.env` (ya está en `.gitignore`). Las claves `PUBLIC_*` son públicas por diseño; la seguridad va en las reglas RLS de Supabase.

## 2. Firebase

1. Crear proyecto en la consola de Firebase.
2. Authentication > Sign-in method > habilitar **Correo electrónico/contraseña**.
3. Authentication > Users > crear los usuarios de prueba (no hay registro en la tienda todavía).
4. Agregar una app web y copiar la configuración a `.env`.
5. Anotar el **Project ID**: Supabase lo necesita en el paso siguiente.

## 3. Supabase

1. Crear proyecto en Supabase.
2. SQL Editor > pegar y ejecutar `supabase/schema.sql` completo. Crea:
   - `productos` (lectura pública) con 3 productos de prueba.
   - `favoritos` (cada usuario ve, agrega y quita solo los suyos).
   - `pedidos` y `pedido_items` (cada usuario ve solo los suyos; no hay insert para clientes).
3. Authentication > Sign In / Providers > **Third-party auth** > agregar **Firebase** con el Project ID de Firebase.
   - Así las peticiones llevan el token de Firebase y `auth.jwt() ->> 'sub'` es el uid del usuario.
   - La sección exacta del panel puede variar según la versión de Supabase; si no aparece, buscar "third-party" en la documentación de Supabase.

## 4. Verificar

```bash
npm install
npm run dev
```

Con `PUBLIC_MODO_PRUEBA=true` no hace falta Supabase ni Firebase: cualquier correo y contraseña inicia sesión.

## 5. Modelo de datos

- `favoritos(user_id, producto_id)`: clave primaria compuesta. "Guardar en favoritos" desde el carrito inserta aquí y quita del carrito. "Quitar de favoritos" borra la fila.
- `pedidos(id, user_id, total, creado_en)` y `pedido_items(pedido_id, producto_id, nombre, cantidad, precio_unitario)`: `nombre` y `precio_unitario` son copia al momento de la compra.
- El carrito sigue en `localStorage` (no sincronizado con la cuenta).

## 6. Administradores

Un administrador tiene el claim `rol = "admin"` en su token de Firebase. Con ese rol, `/admin` permite crear, editar y eliminar productos, con hasta 5 imágenes por producto (JPG, PNG o WebP, máximo 5 MB cada una). Las reglas de Supabase lo aplican también en el servidor.

1. Firebase > Configuración del proyecto > Cuentas de servicio > **Generar nueva clave privada**. Guardar el JSON fuera del repositorio (no subirlo nunca).
2. Crear el usuario administrador en Firebase si no existe (Authentication > Users).
3. Asignar el rol:

```bash
GOOGLE_APPLICATION_CREDENTIALS=/ruta/fuera/del/repo/cuenta-servicio.json npm run admin:asignar -- correo@ejemplo.com
```

4. Cerrar sesión y volver a entrar: el claim se aplica al renovar el token.
5. Supabase: si la base se creó con la versión anterior de `schema.sql`, ejecutar `supabase/migracion-admin.sql`. Las instalaciones nuevas ya incluyen todo en `schema.sql`.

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
5. Flujo: `/api/checkout` valida el token de Firebase, recalcula precios desde la base, crea el pedido `pendiente` y devuelve la URL de Web Checkout firmada (integridad SHA-256). El webhook `/api/wompi/evento` verifica la firma del evento y actualiza el estado.
6. Modo de prueba (`PUBLIC_MODO_PRUEBA=true`): no toca la base ni Wompi.

## 9. Pendiente

- **Limpiar el carrito** tras pago aprobado: no implementado.
- **Registro de usuarios** y recuperación de contraseña: solo login.
- **Sincronizar carrito** con la cuenta entre dispositivos.
- **Imágenes reales**: los productos usan placeholders de placehold.co.
- **Desplegar** (por ejemplo Vercel, con adaptador de Astro si se requiere SSR; hoy el sitio es estático).
- **Probar el login real de Firebase** con usuarios creados; hasta ahora solo se probó el modo de prueba.
- **Dominios permitidos** en Firebase (Authentication > Settings > Authorized domains) al desplegar.
