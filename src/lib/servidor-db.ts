import { createClient } from '@supabase/supabase-js';
import { requerir } from './requerir';

// Cliente con service role: salta RLS. Solo para código de servidor, nunca importar desde componentes del navegador.
export function supabaseServidor() {
  return createClient(
    requerir(import.meta.env.PUBLIC_SUPABASE_URL, 'PUBLIC_SUPABASE_URL'),
    requerir(import.meta.env.SUPABASE_SERVICE_ROLE_KEY, 'SUPABASE_SERVICE_ROLE_KEY'),
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
