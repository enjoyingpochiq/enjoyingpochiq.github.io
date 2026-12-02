// Vídeos de YouTube en las notas. Como en Obsidian, basta con pegar el enlace como si fuera una imagen:
//   ![Título del vídeo](https://www.youtube.com/watch?v=…)
// También vale el <iframe> que da YouTube en «Compartir → Insertar». Los dos se convierten en la caja de
// youtube.mjs, que no carga nada de Google hasta que el lector pulsa.
import { htmlVideoYouTube, leerYouTube } from './youtube.mjs';

const IFRAME = /^\s*<iframe\b[^>]*>\s*(?:<\/iframe>)?\s*$/i;
const CIERRE = /^\s*<\/iframe>\s*$/i;
const atributo = (html, nombre) => new RegExp(`\\s${nombre}\\s*=\\s*(["'])(.*?)\\1`, 'is').exec(html)?.[2] ?? '';
const ENTIDADES = { amp: '&', quot: '"', apos: "'", '#39': "'", lt: '<', gt: '>' };
const decodificar = (texto) => texto.replace(/&(amp|quot|apos|#39|lt|gt);/g, (_, e) => ENTIDADES[e]);

// Dónde puede ir la caja tal cual; dentro de un título, un enlace o una negrita se queda en enlace
const BLOQUES = new Set(['li', 'blockquote', 'div', 'section', 'article', 'aside', 'details', 'td', 'th', 'dd', 'figure']);

// El enlace y el título del vídeo si el nodo es uno; si no, null
function datosVideo(nodo) {
  if (nodo.type === 'element' && nodo.tagName === 'img') {
    const src = String(nodo.properties?.src ?? '');
    return leerYouTube(src) ? { src, titulo: String(nodo.properties?.alt ?? '') } : null;
  }
  if (nodo.type === 'raw' && IFRAME.test(nodo.value)) {
    const src = decodificar(atributo(nodo.value, 'src'));
    return leerYouTube(src) ? { src, titulo: decodificar(atributo(nodo.value, 'title')) } : null;
  }
  return null;
}

const caja = ({ src, titulo }) => ({ type: 'raw', value: htmlVideoYouTube(src, titulo) });

function enlace({ src, titulo }, padre) {
  const nombre = titulo.replace(/\|\s*\d+(x\d+)?\s*$/, '').trim() || 'vídeo de YouTube';
  if (padre.type === 'element' && padre.tagName === 'a') return { type: 'text', value: nombre };
  return {
    type: 'element',
    tagName: 'a',
    properties: { href: leerYouTube(src).ver },
    children: [{ type: 'text', value: nombre }],
  };
}

const vacio = (n) => (n.type === 'text' && !n.value.trim()) || (n.type === 'element' && n.tagName === 'br');

// Un párrafo con un vídeo dentro se parte en tres: el texto de antes, la caja y el texto de después
function partir(parrafo) {
  const salida = [];
  let trozo = [];
  const cerrar = () => {
    while (trozo.length && vacio(trozo[0])) trozo.shift();
    while (trozo.length && vacio(trozo.at(-1))) trozo.pop();
    if (trozo[0]?.type === 'text') trozo[0] = { ...trozo[0], value: trozo[0].value.trimStart() };
    if (trozo.at(-1)?.type === 'text') trozo[trozo.length - 1] = { ...trozo.at(-1), value: trozo.at(-1).value.trimEnd() };
    if (trozo.length) {
      const p = { ...parrafo, children: trozo };
      recorrer(p);
      salida.push(p);
    }
    trozo = [];
  };
  const hijos = parrafo.children;
  for (let i = 0; i < hijos.length; i++) {
    const datos = datosVideo(hijos[i]);
    if (!datos) {
      trozo.push(hijos[i]);
      continue;
    }
    // Un <iframe> escrito en medio del texto llega en dos trozos: la apertura y el cierre
    if (hijos[i].type === 'raw' && !/<\/iframe>\s*$/i.test(hijos[i].value) && hijos[i + 1]?.type === 'raw' && CIERRE.test(hijos[i + 1].value)) i++;
    cerrar();
    salida.push(caja(datos));
  }
  cerrar();
  return salida;
}

function recorrer(padre) {
  if (!padre.children) return;
  const enBloque = padre.type === 'root' || (padre.type === 'element' && BLOQUES.has(padre.tagName));
  const nuevos = [];
  for (const nodo of padre.children) {
    if (nodo.type === 'element' && nodo.tagName === 'p') {
      nuevos.push(...partir(nodo));
      continue;
    }
    const datos = datosVideo(nodo);
    if (datos) {
      nuevos.push(enBloque ? caja(datos) : enlace(datos, padre));
      continue;
    }
    recorrer(nodo);
    nuevos.push(nodo);
  }
  padre.children = nuevos;
}

// Un <iframe> de YouTube metido dentro de otro HTML (un <div>…) también pasa por la caja: ninguno carga sin pulsar.
// Los de otros sitios se quedan, pero no cargarán: la cabecera Content-Security-Policy solo deja youtube-nocookie.com
function revisarIframes(nodo, archivo) {
  if (nodo.type === 'raw' && /<iframe\b/i.test(nodo.value)) {
    nodo.value = nodo.value.replace(/<iframe\b[^>]*>\s*(?:<\/iframe>)?/gi, (iframe) => {
      const src = decodificar(atributo(iframe, 'src'));
      if (leerYouTube(src)) return htmlVideoYouTube(src, decodificar(atributo(iframe, 'title')));
      console.warn(`[vídeos] ${archivo}: el <iframe> de ${src || 'otro sitio'} no se cargará en la web; solo se permiten vídeos de YouTube`);
      return iframe;
    });
  }
  for (const hijo of nodo.children ?? []) revisarIframes(hijo, archivo);
}

export default function rehypeYoutube() {
  return (arbol, vfile) => {
    recorrer(arbol);
    revisarIframes(arbol, String(vfile?.path ?? 'una nota').replace(`${process.cwd()}/`, ''));
  };
}
