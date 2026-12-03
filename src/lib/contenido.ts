// Lo que comparten todas las páginas para listar y mostrar publicaciones.
import { getCollection, type CollectionEntry } from 'astro:content';

export type Writeup = CollectionEntry<'writeups'>;
export type Post = CollectionEntry<'blog'>;
export type TipoPost = Post['data']['tipo'];
export type Idioma = 'es' | 'en';

export const TIPOS: Record<TipoPost, { una: string; varias: string }> = {
  tecnica: { una: 'Técnica', varias: 'Técnicas' },
  investigacion: { una: 'Investigación', varias: 'Investigaciones' },
  apuntes: { una: 'Apuntes', varias: 'Apuntes' },
  certificacion: { una: 'Certificación', varias: 'Certificaciones' },
};

export const TIPOS_EN: Record<TipoPost, { una: string; varias: string }> = {
  tecnica: { una: 'Technique', varias: 'Techniques' },
  investigacion: { una: 'Research', varias: 'Research' },
  apuntes: { una: 'Notes', varias: 'Notes' },
  certificacion: { una: 'Certification', varias: 'Certifications' },
};

export const DIFICULTADES: Record<Writeup['data']['dificultad'], { nombre: string; clase: string }> = {
  facil: { nombre: 'Fácil', clase: 'text-emerald-300 border-emerald-300/30' },
  media: { nombre: 'Media', clase: 'text-amber-300 border-amber-300/30' },
  dificil: { nombre: 'Difícil', clase: 'text-rose-300 border-rose-300/40' },
  insana: { nombre: 'Insana', clase: 'text-violet-300 border-violet-300/40' },
};

// Los borradores se ven al trabajar en local (npm run dev), nunca en la web publicada
const visible = ({ data }: { data: { borrador: boolean } }) => !import.meta.env.PROD || !data.borrador;
const masReciente = (a: { data: { fecha: Date } }, b: { data: { fecha: Date } }) =>
  b.data.fecha.valueOf() - a.data.fecha.valueOf();

export async function writeups() {
  return (await getCollection('writeups', visible)).sort(masReciente);
}

// Las entradas en inglés van en src/content/blog/en/ con el mismo nombre que la española:
// en/nopac.md es la traducción de nopac.md y se publica en /en/blog/nopac/
export const idiomaPost = (p: Post): Idioma => (p.id.startsWith('en/') ? 'en' : 'es');
export const slugPost = (p: Post) => p.id.replace(/^en\//, '');

export async function posts(idioma: Idioma = 'es') {
  return (await getCollection('blog', visible)).filter((p) => idiomaPost(p) === idioma).sort(masReciente);
}

// La misma entrada en el otro idioma, si existe
export async function traduccion(p: Post) {
  const otro: Idioma = idiomaPost(p) === 'es' ? 'en' : 'es';
  return (await posts(otro)).find((t) => slugPost(t) === slugPost(p));
}

const formatoFecha = {
  es: new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }),
  en: new Intl.DateTimeFormat('en-US', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }),
};
export const fecha = (d: Date, idioma: Idioma = 'es') => formatoFecha[idioma].format(d).replace('.', '');

// Unas 200 palabras por minuto; el código cuenta, que también se lee
export function minutos(texto = '') {
  return Math.max(1, Math.round(texto.split(/\s+/).filter(Boolean).length / 200));
}

// El resumen de la nota o, si no tiene, su primer párrafo de texto
export function extracto(entrada: Writeup | Post, max = 180) {
  if (entrada.data.resumen) return entrada.data.resumen;
  const cuerpo = (entrada.body ?? '').replace(/```[\s\S]*?```/g, '');
  const parrafo =
    cuerpo
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .find((p) => p && !/^(#|>|\||!\[|<|-{3,}|[-*+] |\d+\. )/.test(p)) ?? '';
  const limpio = parrafo
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[*_`~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (limpio.length <= max) return limpio;
  return limpio.slice(0, limpio.lastIndexOf(' ', max)) + '…';
}

// La cadena de ataque termina siempre en el premio: SYSTEM en Windows y root en lo demás
export function cadena(w: Writeup) {
  const pasos = w.data.cadena.filter(Boolean);
  if (pasos.length === 0) return [];
  const final = w.data.so.toLowerCase().includes('windows') ? 'SYSTEM' : 'root';
  return /\b(root|system|domain admins?|administrador del dominio)\b/i.test(pasos.at(-1) ?? '') ? pasos : [...pasos, final];
}

export const urlWriteup = (w: Writeup) => `/writeups/${w.id}/`;
export const urlPost = (p: Post) => (idiomaPost(p) === 'en' ? `/en/blog/${slugPost(p)}/` : `/blog/${p.id}/`);

// Todo lo publicado junto, de lo más nuevo a lo más antiguo: es «Lo último» de la portada y el RSS
export interface Publicacion {
  titulo: string;
  url: string;
  fecha: Date;
  tipo: string;
  resumen: string;
  detalle?: string;
  cadena?: string[];
  idioma: Idioma;
}

export async function registro(idioma: Idioma = 'es'): Promise<Publicacion[]> {
  const deWriteups = (await writeups()).map((w) => ({
    titulo: w.data.maquina,
    url: urlWriteup(w),
    fecha: w.data.fecha,
    tipo: 'Write-up',
    resumen: extracto(w),
    detalle: `${w.data.plataforma}, ${DIFICULTADES[w.data.dificultad].nombre.toLowerCase()}`,
    cadena: cadena(w),
    idioma: 'es' as Idioma,
  }));
  const enIngles = idioma === 'en' ? await posts('en') : [];
  const dePosts = (await posts()).map((original) => {
    const p = enIngles.find((t) => slugPost(t) === slugPost(original)) ?? original;
    const tipos = idiomaPost(p) === 'en' ? TIPOS_EN : TIPOS;
    return {
      titulo: p.data.titulo,
      url: urlPost(p),
      fecha: p.data.fecha,
      tipo: tipos[p.data.tipo].una,
      resumen: extracto(p),
      detalle: p.data.certificacion,
      idioma: idiomaPost(p),
    };
  });
  // Las que solo existen en inglés, también
  const espanolas = new Set((await posts()).map(slugPost));
  for (const p of enIngles.filter((e) => !espanolas.has(slugPost(e)))) {
    dePosts.push({
      titulo: p.data.titulo,
      url: urlPost(p),
      fecha: p.data.fecha,
      tipo: TIPOS_EN[p.data.tipo].una,
      resumen: extracto(p),
      detalle: p.data.certificacion,
      idioma: 'en',
    });
  }
  return [...deWriteups, ...dePosts].sort((a, b) => b.fecha.valueOf() - a.fecha.valueOf());
}

export const mismaCert = (a?: string, b?: string) =>
  !!a && !!b && a.toLowerCase().replace(/\s+/g, '') === b.toLowerCase().replace(/\s+/g, '');
