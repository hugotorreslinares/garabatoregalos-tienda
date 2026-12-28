// Fuentes disponibles para el texto del hero. Las del sistema no cargan nada;
// las de Google Fonts solo se piden cuando la portada usa esa fuente.
export type FuenteHero = {
  readonly clave: string;
  readonly etiqueta: string;
  readonly familia: string;
  // Parámetro de css2 de Google Fonts; ausente = fuente del sistema.
  readonly googleFamilia?: string;
};

export const FUENTES_HERO: readonly FuenteHero[] = [
  { clave: "sans", etiqueta: "Sistema moderna", familia: "system-ui, sans-serif" },
  { clave: "serif", etiqueta: "Sistema clásica", familia: 'Georgia, "Times New Roman", serif' },
  {
    clave: "mono",
    etiqueta: "Sistema máquina de escribir",
    familia: "ui-monospace, Menlo, monospace",
  },
  {
    clave: "montserrat",
    etiqueta: "Montserrat",
    familia: "'Montserrat', sans-serif",
    googleFamilia: "Montserrat:wght@400;700",
  },
  {
    clave: "playfair",
    etiqueta: "Playfair Display",
    familia: "'Playfair Display', serif",
    googleFamilia: "Playfair+Display:wght@400;700",
  },
  {
    clave: "oswald",
    etiqueta: "Oswald",
    familia: "'Oswald', sans-serif",
    googleFamilia: "Oswald:wght@400;700",
  },
  {
    clave: "bebas",
    etiqueta: "Bebas Neue",
    familia: "'Bebas Neue', sans-serif",
    googleFamilia: "Bebas+Neue",
  },
  {
    clave: "dancing",
    etiqueta: "Dancing Script (manuscrita)",
    familia: "'Dancing Script', cursive",
    googleFamilia: "Dancing+Script:wght@400;700",
  },
  {
    clave: "pacifico",
    etiqueta: "Pacifico (manuscrita)",
    familia: "'Pacifico', cursive",
    googleFamilia: "Pacifico",
  },
];

export const claveFuenteHero = (clave: string): string =>
  FUENTES_HERO.some((fuente) => fuente.clave === clave) ? clave : FUENTES_HERO[0]!.clave;

export const fuenteHero = (clave: string): FuenteHero =>
  FUENTES_HERO.find((fuente) => fuente.clave === clave) ?? FUENTES_HERO[0]!;

// Hoja de estilos de Google Fonts para las fuentes que usa el hero.
export function hojaGoogleFuente(clave: string): string | null {
  const { googleFamilia } = fuenteHero(clave);
  return googleFamilia
    ? `https://fonts.googleapis.com/css2?family=${googleFamilia}&display=swap`
    : null;
}
