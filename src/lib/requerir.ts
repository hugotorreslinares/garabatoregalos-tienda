export function requerir<T>(valor: T | null | undefined, nombre: string): T {
  if (valor === null || valor === undefined || valor === "") {
    throw new Error(`Falta: ${nombre}`);
  }
  return valor;
}

export function seleccionar<T extends HTMLElement>(selector: string): T {
  return requerir(document.querySelector<T>(selector), selector);
}

export async function intentar(
  accion: () => Promise<void>,
  alFallar: (error: unknown) => void,
): Promise<void> {
  try {
    await accion();
  } catch (error) {
    console.error(error);
    alFallar(error);
  }
}

export function escapar(texto: string): string {
  return texto
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
