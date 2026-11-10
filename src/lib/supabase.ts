import { createClient } from '@supabase/supabase-js';
import { requerir } from './requerir';

// Firebase se carga solo cuando hace falta el token, para no sumarlo a las páginas públicas.
export const supabase = createClient(
  requerir(import.meta.env.PUBLIC_SUPABASE_URL, 'PUBLIC_SUPABASE_URL'),
  requerir(import.meta.env.PUBLIC_SUPABASE_ANON_KEY, 'PUBLIC_SUPABASE_ANON_KEY'),
  {
    accessToken: async () => {
      if (typeof window === 'undefined') return null;
      const { auth } = await import('./firebase');
      return (await auth.currentUser?.getIdToken()) ?? null;
    },
  },
);
