// Datos de quien compra sin cuenta. Solo para código de servidor: se valida antes de crear el pedido.
export type Comprador = {
  readonly nombre: string;
  readonly correo: string;
  readonly telefono: string;
  readonly direccion: string;
};

const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TELEFONO = /^\+?[0-9 ()-]{7,20}$/;

// Devuelve los datos limpios o un mensaje de error para el cliente.
export function leerComprador(valor: unknown): Comprador | string {
  const datos = (valor ?? {}) as Partial<Record<keyof Comprador, unknown>>;
  const texto = (campo: keyof Comprador): string =>
    typeof datos[campo] === "string" ? (datos[campo] as string).trim() : "";

  const comprador: Comprador = {
    nombre: texto("nombre"),
    correo: texto("correo"),
    telefono: texto("telefono"),
    direccion: texto("direccion"),
  };

  if (comprador.nombre.length < 2 || comprador.nombre.length > 80)
    return "Escribe tu nombre (entre 2 y 80 caracteres).";
  if (comprador.correo.length > 120 || !CORREO.test(comprador.correo))
    return "Escribe un correo válido.";
  if (!TELEFONO.test(comprador.telefono)) return "Escribe un teléfono válido.";
  if (comprador.direccion.length < 5 || comprador.direccion.length > 200) {
    return "Escribe la dirección de entrega (entre 5 y 200 caracteres).";
  }
  return comprador;
}
