// Enlace de WhatsApp (wa.me) para el teléfono del negocio. Devuelve null si el número no es válido.
// Acepta "300 123 4567", "+57 300 123 4567" o "573001234567". Sin prefijo de país asume Colombia (57).
export function enlaceWhatsapp(telefono: string, mensaje = ''): string | null {
  const digitos = telefono.replace(/\D/g, '');
  const numero = digitos.length === 10 ? `57${digitos}` : digitos;
  if (numero.length < 11 || numero.length > 15) return null;

  const texto = mensaje ? `?text=${encodeURIComponent(mensaje)}` : '';
  return `https://wa.me/${numero}${texto}`;
}
