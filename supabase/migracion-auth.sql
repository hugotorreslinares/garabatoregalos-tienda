-- Migración a Supabase Auth (sin Firebase).
-- Ejecutar en el SQL Editor después de schema.sql (o de la versión previa de la base).
-- Los usuarios de Firebase no se migran: cada cliente debe crear su cuenta de nuevo.

-- 1) Hook de acceso: copia app_metadata.rol al claim 'rol' del token.
--    Así las políticas RLS existentes (auth.jwt() ->> 'rol') siguen funcionando.
create or replace function public.hook_claims_rol(event jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  claims jsonb := event -> 'claims';
  rol text;
begin
  select raw_app_meta_data ->> 'rol'
    into rol
    from auth.users
    where id = (event ->> 'user_id')::uuid;

  if rol is not null then
    claims := jsonb_set(claims, '{rol}', to_jsonb(rol));
  end if;

  return jsonb_build_object('claims', claims);
end;
$$;

grant execute on function public.hook_claims_rol(jsonb) to supabase_auth_admin;
revoke execute on function public.hook_claims_rol(jsonb) from authenticated, anon, public;

-- Activar el hook: Authentication > Hooks > Customize Access Token (JWT) > public.hook_claims_rol

-- 2) Claves nuevas de configuración del sitio (valores neutros; editarlas en /admin).
insert into configuracion (clave, valor) values
  ('creditos', to_jsonb(''::text)),
  ('titulo_catalogo', to_jsonb('Catálogo'::text)),
  ('descripcion_inicio', to_jsonb(''::text))
on conflict (clave) do nothing;
