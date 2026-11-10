import {
  siFacebook,
  siInstagram,
  siPinterest,
  siThreads,
  siTiktok,
  siWhatsapp,
  siX,
  siYoutube,
} from 'simple-icons';

type IconoRed = { readonly title: string; readonly path: string };

// Dominio (sin www) → icono. Los alias comparten icono.
const ICONOS: ReadonlyArray<readonly [string, IconoRed]> = [
  ['instagram.com', siInstagram],
  ['facebook.com', siFacebook],
  ['fb.com', siFacebook],
  ['tiktok.com', siTiktok],
  ['x.com', siX],
  ['twitter.com', siX],
  ['youtube.com', siYoutube],
  ['youtu.be', siYoutube],
  ['pinterest.com', siPinterest],
  ['threads.net', siThreads],
  ['wa.me', siWhatsapp],
  ['whatsapp.com', siWhatsapp],
];

export type RedSocial = {
  readonly url: string;
  readonly titulo: string;
  // Path SVG del icono; null si la red no está en la lista (se muestra el dominio como texto).
  readonly path: string | null;
};

function buscarIcono(host: string): IconoRed | undefined {
  return ICONOS.find(([dominio]) => host === dominio || host.endsWith(`.${dominio}`))?.[1];
}

// Una URL inválida en la configuración no debe romper todas las páginas: se omite y se registra.
export function redesSociales(urls: readonly string[]): RedSocial[] {
  return urls.flatMap((url) => {
    let host: string;
    try {
      host = new URL(url).hostname.replace(/^www\./, '');
    } catch {
      console.warn(`Red social omitida, no es una URL válida: ${url}`);
      return [];
    }

    const icono = buscarIcono(host);
    return [{ url, titulo: icono?.title ?? host, path: icono?.path ?? null }];
  });
}
