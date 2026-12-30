// Lo que comparten todas las páginas para listar y mostrar publicaciones.
import { getCollection, type CollectionEntry } from 'astro:content';
import { AREAS, FASES, ORDEN_FASES } from './taxonomia.mjs';

export type Writeup = CollectionEntry<'writeups'>;
export type Post = CollectionEntry<'blog'>;
export type TipoPost = Post['data']['tipo'];
export type Idioma = 'es' | 'en';
export type Area = keyof typeof AREAS;
export type Fase = keyof typeof FASES;

// Temas: el área de cada publicación (Active Directory, Web…) y la fase del playbook (src/lib/taxonomia.mjs)
export const nombreArea = (a: string, idioma: Idioma = 'es') => AREAS[a as Area]?.[idioma] ?? a;
export const nombreFase = (f: string, idioma: Idioma = 'es') => FASES[f as Fase]?.[idioma] ?? f;
export const textosArea = (a: string, idioma: Idioma = 'es') => {
  const area = AREAS[a as Area];
  return idioma === 'en'
    ? { titulo: area.tituloEn, descripcion: area.descripcionEn }
    : { titulo: area.tituloEs, descripcion: area.descripcionEs };
};
export const urlTemas = (idioma: Idioma = 'es') => (idioma === 'en' ? '/en/topics/' : '/temas/');
export const urlArea = (a: string, idioma: Idioma = 'es') => `${urlTemas(idioma)}${a}/`;
// Cada fase es un apartado de la página del área, con la fase como id
export const urlFase = (a: string, f: string, idioma: Idioma = 'es') => `${urlArea(a, idioma)}#${f}`;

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

// Las traducciones al inglés de un write-up van en src/content/writeups/en/ con el mismo nombre
export const idiomaWriteup = (w: Writeup): Idioma => (w.id.startsWith('en/') ? 'en' : 'es');
export const slugWriteup = (w: Writeup) => w.id.replace(/^en\//, '');

export async function writeups(idioma: Idioma = 'es') {
  return (await getCollection('writeups', visible)).filter((w) => idiomaWriteup(w) === idioma).sort(masReciente);
}

// La misma máquina en el otro idioma, si existe
export async function traduccionWriteup(w: Writeup) {
  const otro: Idioma = idiomaWriteup(w) === 'es' ? 'en' : 'es';
  return (await writeups(otro)).find((t) => slugWriteup(t) === slugWriteup(w));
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

export const urlWriteup = (w: Writeup) =>
  idiomaWriteup(w) === 'en' ? `/en/writeups/${slugWriteup(w)}/` : `/writeups/${w.id}/`;
export const urlPost = (p: Post) => (idiomaPost(p) === 'en' ? `/en/blog/${slugPost(p)}/` : `/blog/${p.id}/`);

// La palabra que escriben las partículas al lado de cada publicación (src/scripts/escena.ts): corta y técnica.
// En una entrada, el nombre de la técnica si es corto, la etiqueta que sale en su título o la primera que quepa
export const PALABRAS_AREA: Record<string, string> = { 'active-directory': 'AD', infraestructura: 'Infra' };
const CABE = 13;
export function palabraPost(p: Post) {
  const titulo = p.data.titulo.toLowerCase();
  const inicio = p.data.titulo.split(/[:(]/)[0].trim();
  const areas = Object.values(AREAS).flatMap((a) => [a.es, a.en]);
  const etiquetas = p.data.tags.filter((e) => e.length <= CABE && !areas.includes(e));
  if (inicio.length <= 10) return inicio;
  return etiquetas.find((e) => titulo.includes(e.toLowerCase())) ?? etiquetas[0] ?? (p.data.area ? (PALABRAS_AREA[p.data.area] ?? nombreArea(p.data.area)) : 'Blog');
}
// En un write-up, el último paso de su cadena que quepa
export const palabraWriteup = (w: Writeup) => w.data.cadena.findLast((paso) => paso.length <= CABE) ?? w.data.maquina;

// Todo lo publicado junto, de lo más nuevo a lo más antiguo: es «Lo último» de la portada y el RSS
export interface Publicacion {
  titulo: string;
  url: string;
  fecha: Date;
  tipo: string;
  resumen: string;
  detalle?: string;
  palabra: string;
  cadena?: string[];
  idioma: Idioma;
  area?: string;
  fase?: string;
}

export const DIFICULTAD_EN: Record<Writeup['data']['dificultad'], string> = { facil: 'easy', media: 'medium', dificil: 'hard', insana: 'insane' };

const deWriteup = (w: Writeup, idioma: Idioma = 'es'): Publicacion => ({
  titulo: w.data.maquina,
  url: urlWriteup(w),
  fecha: w.data.fecha,
  tipo: 'Write-up',
  resumen: extracto(w),
  detalle: `${w.data.plataforma}, ${idioma === 'en' ? DIFICULTAD_EN[w.data.dificultad] : DIFICULTADES[w.data.dificultad].nombre.toLowerCase()}`,
  cadena: cadena(w),
  palabra: palabraWriteup(w),
  idioma: idiomaWriteup(w),
  area: w.data.area,
});

// En las listas generales el detalle lleva el área; en la página de un área sobra y solo va la certificación
const dePost = (p: Post, conArea = true): Publicacion => {
  const idioma = idiomaPost(p);
  const area = conArea && p.data.area ? nombreArea(p.data.area, idioma) : undefined;
  return {
    titulo: p.data.titulo,
    url: urlPost(p),
    fecha: p.data.fecha,
    tipo: (idioma === 'en' ? TIPOS_EN : TIPOS)[p.data.tipo].una,
    resumen: extracto(p),
    detalle: [area, p.data.certificacion].filter(Boolean).join(', ') || undefined,
    palabra: palabraPost(p),
    idioma,
    area: p.data.area,
    fase: p.data.fase,
  };
};

// Las entradas que se enseñan en cada idioma. En inglés: la traducción si existe, si no la original en español,
// y además las que solo existen en inglés
export async function postsDe(idioma: Idioma): Promise<Post[]> {
  const espanol = await posts('es');
  if (idioma === 'es') return espanol;
  const ingles = await posts('en');
  const conTraduccion = espanol.map((o) => ingles.find((t) => slugPost(t) === slugPost(o)) ?? o);
  const soloIngles = ingles.filter((t) => !espanol.some((o) => slugPost(o) === slugPost(t)));
  return [...conTraduccion, ...soloIngles];
}

// Los write-ups que se enseñan en cada idioma: la traducción si existe, si no la original en español,
// y además los que solo existen en inglés (mismo criterio que postsDe)
export async function writeupsDe(idioma: Idioma): Promise<Writeup[]> {
  const espanol = await writeups('es');
  if (idioma === 'es') return espanol;
  const ingles = await writeups('en');
  const conTraduccion = espanol.map((o) => ingles.find((t) => slugWriteup(t) === slugWriteup(o)) ?? o);
  const soloIngles = ingles.filter((t) => !espanol.some((o) => slugWriteup(o) === slugWriteup(t)));
  return [...conTraduccion, ...soloIngles];
}

const masNueva = (a: Publicacion, b: Publicacion) => b.fecha.valueOf() - a.fecha.valueOf();

export async function registro(idioma: Idioma = 'es'): Promise<Publicacion[]> {
  const deWriteups = (await writeupsDe(idioma)).map((w) => deWriteup(w, idioma));
  const dePosts = (await postsDe(idioma)).map((p) => dePost(p));
  return [...deWriteups, ...dePosts].sort(masNueva);
}

// Cada área con contenido: sus entradas agrupadas por fase (en el orden del playbook), las que no tienen fase
// y sus write-ups. En inglés solo salen las áreas con alguna entrada traducida.
export interface Tema {
  area: string;
  fases: { fase: string; publicaciones: Publicacion[] }[];
  otras: Publicacion[];
  writeups: Publicacion[];
  total: number;
  fecha: Date;
}

export async function temas(idioma: Idioma = 'es'): Promise<Tema[]> {
  const lista = await postsDe(idioma);
  const todosWriteups = await writeupsDe(idioma);
  return (Object.keys(AREAS) as string[])
    .filter((a) =>
      idioma === 'en'
        ? lista.some((p) => p.data.area === a && idiomaPost(p) === 'en') ||
          todosWriteups.some((w) => w.data.area === a && idiomaWriteup(w) === 'en')
        : lista.some((p) => p.data.area === a) || todosWriteups.some((w) => w.data.area === a),
    )
    .map((a) => {
      const delArea = lista.filter((p) => p.data.area === a);
      const fases = ORDEN_FASES.map((f) => ({
        fase: f,
        publicaciones: delArea.filter((p) => p.data.fase === f).map((p) => dePost(p, false)).sort(masNueva),
      })).filter((g) => g.publicaciones.length > 0);
      const otras = delArea.filter((p) => !p.data.fase).map((p) => dePost(p, false)).sort(masNueva);
      const deWriteups = todosWriteups.filter((w) => w.data.area === a).map((w) => deWriteup(w, idioma));
      const todas = [...fases.flatMap((g) => g.publicaciones), ...otras, ...deWriteups];
      return {
        area: a,
        fases,
        otras,
        writeups: deWriteups,
        total: todas.length,
        fecha: new Date(Math.max(...todas.map((p) => p.fecha.valueOf()))),
      };
    });
}

export const mismaCert = (a?: string, b?: string) =>
  !!a && !!b && a.toLowerCase().replace(/\s+/g, '') === b.toLowerCase().replace(/\s+/g, '');
