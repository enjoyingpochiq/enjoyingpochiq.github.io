// Para el sitemap: la fecha de la última versión de cada página («actualizado» o, si no hay, la de publicación)
// y la versión en el otro idioma de las páginas de temas, que no siguen el patrón /x/ ↔ /en/x/.
// Lee la cabecera de las notas directamente porque astro.config no puede usar las colecciones.
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, relative, sep } from 'node:path';
import { parse } from 'yaml';
import { slug } from 'github-slugger';
import { AREAS, normalizarArea } from './taxonomia.mjs';

const CONTENIDO = fileURLToPath(new URL('../content/', import.meta.url));

function notas(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? notas(join(dir, e.name)) : e.name.endsWith('.md') ? [join(dir, e.name)] : [],
  );
}

// El mismo id que les da Astro: cada trozo de la ruta, en minúsculas y como slug
const idDe = (base, ruta) =>
  relative(base, ruta).split(sep).join('/').replace(/\.md$/, '').split('/').map((s) => slug(s)).join('/');

function cabecera(ruta) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(readFileSync(ruta, 'utf8'));
  return m ? (parse(m[1]) ?? {}) : {};
}

// Todo lo publicado (sin borradores): su URL, su fecha, su área y si es una traducción al inglés
function publicado() {
  const lista = [];
  for (const [coleccion, url] of [
    ['blog', (id) => (id.startsWith('en/') ? `/en/blog/${id.slice(3)}/` : `/blog/${id}/`)],
    ['writeups', (id) => (id.startsWith('en/') ? `/en/writeups/${id.slice(3)}/` : `/writeups/${id}/`)],
  ]) {
    const base = join(CONTENIDO, coleccion);
    for (const ruta of notas(base)) {
      const datos = cabecera(ruta);
      if (datos.borrador === true) continue;
      const fecha = new Date(datos.actualizado ?? datos.fecha);
      if (Number.isNaN(fecha.valueOf())) continue;
      const id = idDe(base, ruta);
      const area = normalizarArea(datos.area);
      lista.push({ coleccion, url: url(id), t: fecha.valueOf(), ingles: id.startsWith('en/'), area: AREAS[area] ? area : undefined });
    }
  }
  return lista;
}

// Las páginas de temas: las de cada área con contenido y, en inglés, las de las áreas con algo traducido
function temas(lista) {
  const es = new Map();
  const en = new Map();
  for (const p of lista.filter((p) => p.area && !p.ingles)) es.set(p.area, Math.max(es.get(p.area) ?? 0, p.t));
  for (const p of lista.filter((p) => p.area && p.ingles)) en.set(p.area, Math.max(en.get(p.area) ?? 0, p.t, es.get(p.area) ?? 0));
  return { es, en };
}

export function fechasSitemap() {
  const lista = publicado();
  const fechas = new Map(lista.map((p) => [p.url, new Date(p.t)]));
  const ultima = (filtro) => Math.max(0, ...lista.filter(filtro).map((p) => p.t));
  const { es, en } = temas(lista);
  // Las listas y las portadas cambian cuando cambia lo último que enseñan
  const listas = [
    ['/', ultima((p) => !p.ingles)],
    ['/en/', ultima(() => true)],
    ['/blog/', ultima((p) => p.coleccion === 'blog' && !p.ingles)],
    ['/writeups/', ultima((p) => p.coleccion === 'writeups')],
    ['/mapa/', ultima((p) => p.coleccion === 'writeups' && !p.ingles)],
    ['/en/map/', ultima((p) => p.coleccion === 'writeups')],
    ['/coleccion/', ultima((p) => !p.ingles)],
    ['/en/collection/', ultima((p) => p.ingles)],
    ['/en/blog/', ultima((p) => p.coleccion === 'blog' && p.ingles)],
    ['/en/writeups/', ultima((p) => p.coleccion === 'writeups' && p.ingles)],
    ['/chuleta/', ultima((p) => !p.ingles)],
    ['/en/cheatsheet/', ultima(() => true)],
    ['/temas/', Math.max(0, ...es.values())],
    ['/en/topics/', Math.max(0, ...en.values())],
    ...[...es].map(([area, t]) => [`/temas/${area}/`, t]),
    ...[...en].map(([area, t]) => [`/en/topics/${area}/`, t]),
  ];
  for (const [ruta, t] of listas) if (t) fechas.set(ruta, new Date(t));
  return fechas;
}

// /temas/ ↔ /en/topics/, /buscar/ ↔ /en/search/, /mapa/ ↔ /en/map/, /coleccion/ ↔ /en/collection/, /chuleta/ ↔ /en/cheatsheet/, /carta/ ↔ /en/card/, /privacidad/ ↔ /en/privacy/ y /temas/<área>/ ↔ /en/topics/<área>/ cuando existe la versión en inglés
export function alternativasSitemap() {
  const { en } = temas(publicado());
  const pares = [['/temas/', '/en/topics/'], ['/buscar/', '/en/search/'], ['/mapa/', '/en/map/'], ['/coleccion/', '/en/collection/'], ['/chuleta/', '/en/cheatsheet/'], ['/carta/', '/en/card/'], ['/privacidad/', '/en/privacy/'], ...[...en.keys()].map((a) => [`/temas/${a}/`, `/en/topics/${a}/`])];
  const alternativas = new Map();
  for (const [es, ingles] of pares) {
    const links = [
      { lang: 'es', url: es },
      { lang: 'en', url: ingles },
    ];
    alternativas.set(es, links);
    alternativas.set(ingles, links);
  }
  return alternativas;
}
