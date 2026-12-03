// Para el <lastmod> del sitemap: la fecha de la última versión de cada página («actualizado» o, si no hay,
// la de publicación). Lee la cabecera de las notas directamente porque astro.config no puede usar las colecciones.
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, relative, sep } from 'node:path';
import { parse } from 'yaml';
import { slug } from 'github-slugger';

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

export function fechasSitemap() {
  const fechas = new Map();
  const ultima = { es: 0, en: 0, blog: 0, writeups: 0 };
  for (const [coleccion, url] of [
    ['blog', (id) => (id.startsWith('en/') ? `/en/blog/${id.slice(3)}/` : `/blog/${id}/`)],
    ['writeups', (id) => `/writeups/${id}/`],
  ]) {
    const base = join(CONTENIDO, coleccion);
    for (const ruta of notas(base)) {
      const datos = cabecera(ruta);
      if (datos.borrador === true) continue;
      const fecha = new Date(datos.actualizado ?? datos.fecha);
      if (Number.isNaN(fecha.valueOf())) continue;
      const id = idDe(base, ruta);
      fechas.set(url(id), fecha);
      const t = fecha.valueOf();
      ultima.en = Math.max(ultima.en, t);
      if (!id.startsWith('en/')) {
        ultima.es = Math.max(ultima.es, t);
        ultima[coleccion] = Math.max(ultima[coleccion], t);
      }
    }
  }
  // Las listas y las portadas cambian cuando cambia lo último que enseñan
  for (const [ruta, t] of [['/', ultima.es], ['/en/', ultima.en], ['/blog/', ultima.blog], ['/writeups/', ultima.writeups]]) {
    if (t) fechas.set(ruta, new Date(t));
  }
  return fechas;
}
