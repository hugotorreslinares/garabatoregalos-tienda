# Crear una tienda nueva con este repositorio

Cada tienda usa su propio proyecto de Supabase, su propio proyecto de Vercel y sus propias llaves de Wompi. No compartas base de datos ni variables entre tiendas.

Resultado final: `https://<tu-dominio>` sirve la tienda, `/admin` permite administrarla y los pagos llegan a tu cuenta de Wompi.

## Requisitos

- Cuenta de GitHub con acceso a este repositorio (o una copia tuya).
- Cuenta de Supabase.
- Cuenta de Vercel.
- Cuenta de Wompi (opcional si solo vas a probar sin pagos).
- Node.js 20 o superior y npm, para probar en local y para el comando de administrador.

## Atajo: asistente de instalación

`npm run instalar` pregunta las llaves de los pasos 2 y 5, valida el formato, prueba la conexión con Supabase y escribe `.env`. Los pasos 1, 3, 6 y 8 siguen siendo manuales (crear proyectos, ejecutar SQL, variables en Vercel y Wompi).

## Paso 1. Crear el proyecto en Supabase

1. En supabase.com, **New project**. Guarda la contraseña de la base de datos en tu gestor de contraseñas.
2. Espera a que el proyecto esté listo.
3. **SQL Editor > New query**: pega el contenido completo de `supabase/schema.sql` y ejecútalo.
4. En la misma consulta vacía, pega el contenido de `supabase/migracion-auth.sql` y ejecútalo. Crea la función del hook de acceso y las claves de configuración nuevas.
5. **Authentication > Sign In / Providers > Email**: deja habilitado el proveedor de correo y contraseña.
6. **Authentication > Hooks > Customize Access Token (JWT)**:
   - Activa el hook.
   - Hook type: **Postgres**.
   - Función: `public.hook_claims_rol`.
   - Guarda.
7. **Authentication > URL Configuration**:
   - **Site URL**: `https://<tu-dominio>` (en local puedes usar `http://localhost:4321`).
   - **Redirect URLs**: `https://<tu-dominio>/**`.

## Paso 2. Recopilar las llaves

| Variable                    | Dónde se obtiene                                              | Tipo        |
| --------------------------- | ------------------------------------------------------------- | ----------- |
| `PUBLIC_SUPABASE_URL`       | Supabase > Project Settings > API > Project URL               | Pública     |
| `PUBLIC_SUPABASE_ANON_KEY`  | Supabase > Project Settings > API > anon public               | Pública     |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase > Project Settings > API > service_role (**Reveal**) | **Secreta** |
| `PUBLIC_SITE_URL`           | Tu dominio con `https://`, sin barra final                    | Pública     |
| `PUBLIC_MODO_PRUEBA`        | `false` en producción                                         | Pública     |
| `WOMPI_PUBLIC_KEY`          | Panel de Wompi > Llaves                                       | Pública     |
| `WOMPI_INTEGRITY_SECRET`    | Panel de Wompi > Llaves                                       | **Secreta** |
| `WOMPI_EVENTS_SECRET`       | Panel de Wompi > Llaves                                       | **Secreta** |

Usa las llaves de **prueba** de Wompi mientras pruebas y las de **producción** cuando vayas a cobrar de verdad.

## Paso 3. Dónde guardar las variables

- **Vercel (producción):** Project > Settings > Environment Variables. Es el lugar principal.
- **Tu equipo (desarrollo):** archivo `.env` en la raíz del proyecto. Copia `.env.example` a `.env`. Ya está en `.gitignore`.
- **Nunca** en el repositorio, en un chat ni en un commit.

Las variables con prefijo `PUBLIC_` se incrustan en el build: si cambias una, debes volver a desplegar.

`SUPABASE_SERVICE_ROLE_KEY` y los secretos de Wompi solo deben existir en el servidor (Vercel) y en tu `.env` local. Sin prefijo `PUBLIC_`.

## Paso 4. Probar en local

```bash
npm install
cp .env.example .env
```

Edita `.env` con las llaves del paso 2 y ejecuta:

```bash
npm run dev
```

Abre `http://localhost:4321`. Si algo no carga, revisa que `PUBLIC_SUPABASE_URL` y `PUBLIC_SUPABASE_ANON_KEY` estén bien copiadas.

Para probar sin Supabase, pon `PUBLIC_MODO_PRUEBA=true`. Con ese modo cualquier correo inicia sesión y los datos se guardan en el navegador.

## Paso 5. Crear el administrador

1. Supabase > **Authentication > Users > Add user > Create new user**: escribe el correo y una contraseña. Marca **Auto Confirm User** si aparece.
2. Asigna el rol. Desde la carpeta del proyecto:

```bash
PUBLIC_SUPABASE_URL=https://<proyecto>.supabase.co SUPABASE_SERVICE_ROLE_KEY=<service_role> npm run admin:asignar -- correo@ejemplo.com
```

3. Cierra sesión y vuelve a entrar en `/login`. El rol se aplica al renovar el token.

Si Supabase bloquea correos por límite de envío, usa **Send password recovery** más tarde o crea el usuario con contraseña desde el panel. No hace falta confirmar por correo si marcaste **Auto Confirm User**.

## Paso 6. Desplegar en Vercel

### Opción A: desde el panel (recomendada)

1. En Vercel: **Add New > Project** y elige el repositorio de GitHub.
2. Framework: Astro (se detecta solo). Deja los comandos por defecto: `npm run build`.
3. Antes de desplegar, en **Environment Variables**, agrega las variables de la tabla del paso 2, todas en **Production**.
4. **Deploy**.
5. Cuando termine, copia la URL `*.vercel.app` y comprueba que la home carga.

### Opción B: desde la terminal

```bash
npm i -g vercel
vercel link
vercel env add PUBLIC_SUPABASE_URL production
vercel env add PUBLIC_SUPABASE_ANON_KEY production
vercel env add PUBLIC_SITE_URL production
vercel env add PUBLIC_MODO_PRUEBA production
vercel env add SUPABASE_SERVICE_ROLE_KEY production
vercel env add WOMPI_PUBLIC_KEY production
vercel env add WOMPI_INTEGRITY_SECRET production
vercel env add WOMPI_EVENTS_SECRET production
vercel --prod
```

Cada `vercel env add` pide el valor. Así no queda en el historial de la terminal.

### Dominio propio

1. Vercel > Project > **Settings > Domains**: agrega tu dominio y configura el DNS que indique Vercel.
2. Pon ese dominio en `PUBLIC_SITE_URL` (Vercel > Environment Variables) y **vuelve a desplegar**.
3. Actualiza **Site URL** y **Redirect URLs** en Supabase (paso 1.7).

## Paso 7. Configurar la tienda desde `/admin`

Entra con el usuario administrador. Lo que puedes configurar sin tocar código:

- **Marca:** título de la tienda, logo (bucket `sitio`) y CSS adicional.
- **Textos:** título del catálogo, descripción de la home y crédito del pie (`creditos`; vacío oculta el crédito).
- **Negocio:** nombre, ciudad, correo, teléfono y redes sociales.
- **Moneda y región:** por defecto COP y es-CO.
- **Reseñas:** activadas o desactivadas.
- **Preguntas frecuentes** globales.
- **Productos:** nombre, precio, descripción, SEO, hasta 5 imágenes y disponibilidad.

Para una base que ya tiene las tablas, ejecuta las migraciones que falten de `docs/CONFIGURACION.md` (sección 3) antes de desplegar.

## Paso 8. Conectar Wompi (solo si vas a cobrar)

1. Panel de Wompi > **Eventos**: URL `https://<tu-dominio>/api/wompi/evento`.
2. Asegúrate de que `WOMPI_PUBLIC_KEY`, `WOMPI_INTEGRITY_SECRET` y `WOMPI_EVENTS_SECRET` estén en Vercel y de que la llave corresponda al modo de prueba o de producción que quieras usar.
3. Haz una compra de prueba con un usuario normal y revisa que el pedido pase de `pendiente` a `pagado` en la tabla `pedidos`.

## Paso 9. Comprobar

- La home carga con el nombre de tu tienda.
- `/login` entra con el administrador y `/admin` aparece en el menú.
- Crear un producto, subir una imagen y verlo en el catálogo.
- `https://<tu-dominio>/sitemap.xml` responde.
- `https://<tu-dominio>/api/checkout` responde 401 sin sesión (esto confirma que el endpoint existe).

## Errores frecuentes

| Síntoma                                    | Causa probable                                                                      |
| ------------------------------------------ | ----------------------------------------------------------------------------------- |
| El enlace de correo apunta a `localhost`   | Site URL de Supabase sin cambiar (paso 1.7)                                         |
| "Invalid login credentials"                | Usuario sin contraseña o correo mal escrito                                         |
| "email rate limit exceeded"                | Límite de correos de Supabase; espera o fija la contraseña desde el panel           |
| `/admin` no aparece tras iniciar sesión    | Falta `npm run admin:asignar` o no cerraste sesión                                  |
| Cambié una variable `PUBLIC_` y no se nota | Falta volver a desplegar                                                            |
| La tienda no carga tras desplegar          | Falta una variable en Vercel o la migración `migracion-seo.sql` en una base antigua |
