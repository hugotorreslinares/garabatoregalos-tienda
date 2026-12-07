// Sin imports: lo usan el navegador y el servidor, así que no debe arrastrar código de Supabase.
export const MAX_MENSAJES = 10;
export const MAX_CARACTERES = 500;

export type MensajeChat = { readonly role: 'user' | 'assistant'; readonly content: string };
