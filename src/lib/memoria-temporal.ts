// Caché en memoria del servidor con caducidad. Evita repetir la misma consulta en cada petición.
// En el navegador no se usa: cada carga de página pide datos frescos.
export type MemoriaTemporal<T> = {
  readonly obtener: () => Promise<T>;
  readonly invalidar: () => void;
};

export function memoriaTemporal<T>(cargar: () => Promise<T>, ttlMs: number): MemoriaTemporal<T> {
  let valor: { readonly dato: T; readonly expira: number } | null = null;
  let pendiente: Promise<T> | null = null;

  return {
    obtener(): Promise<T> {
      if (typeof window !== 'undefined') return cargar();
      if (valor && valor.expira > Date.now()) return Promise.resolve(valor.dato);
      pendiente ??= cargar()
        .then((dato) => {
          valor = { dato, expira: Date.now() + ttlMs };
          return dato;
        })
        .finally(() => {
          pendiente = null;
        });
      return pendiente;
    },
    invalidar(): void {
      valor = null;
    },
  };
}
