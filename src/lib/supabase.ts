import { createClient } from '@supabase/supabase-js';
import { requerir } from './requerir';

// Supabase Auth gestiona la sesión y adjunta el token a las peticiones.
export const supabase = createClient(
  requerir(import.meta.env.PUBLIC_SUPABASE_URL, 'PUBLIC_SUPABASE_URL'),
  requerir(import.meta.env.PUBLIC_SUPABASE_ANON_KEY, 'PUBLIC_SUPABASE_ANON_KEY'),
);
