import { createClient } from '@supabase/supabase-js';
import { auth } from './firebase';
import { requerir } from './requerir';

// Token de Firebase para RLS de Supabase (third-party auth). Sin sesión usa la anon key.
export const supabase = createClient(
  requerir(import.meta.env.PUBLIC_SUPABASE_URL, 'PUBLIC_SUPABASE_URL'),
  requerir(import.meta.env.PUBLIC_SUPABASE_ANON_KEY, 'PUBLIC_SUPABASE_ANON_KEY'),
  {
    accessToken: async () => (await auth.currentUser?.getIdToken()) ?? null,
  },
);
