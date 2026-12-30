// El índice del buscador: el texto completo de todo lo publicado, por idioma. Se genera al construir la web
// (/buscador/es.json y /buscador/en.json) y el navegador solo lo descarga al buscar.
// Sale de las mismas listas que las páginas (contenido.ts), así que los borradores no entran nunca en la web publicada.
import { writeups, posts, registro, temas, textosArea, nombreArea, nombreFase, urlArea, urlPost, urlWriteup, fecha, type Idioma } from './contenido';
import { proyectos } from '../data/proyectos';
import { certificaciones } from '../data/certificaciones';
import { herramientas } from '../data/perfil';
import type { Documento, Seccion } from '../scripts/buscador';

const ENTIDADES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const decodificar = (texto: string) =>
  texto.replace(/&(?:#x([\da-f]+)|#(\d+)|([a-z]+));/gi, (todo, hex, dec, nombre) =>
    hex ? String.fromCodePoint(parseInt(hex, 16)) : dec ? String.fromCodePoint(Number(dec)) : (ENTIDADES[nombre.toLowerCase()] ?? todo),
  );

// Las etiquetas de dentro de una línea se quitan sin dejar hueco (el código coloreado parte las palabras en
// trozos); las demás dejan un espacio, para no pegar un párrafo con el siguiente
const EN_LINEA = /^<\/?(?:a|b|code|del|em|i|kbd|mark|s|small|span|strong|sub|sup|u)[\s>]/i;
function textoPlano(html: string) {
  const sinEtiquetas = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<\/?[a-z](?:"[^"]*"|'[^']*'|[^'">])*>/gi, (etiqueta) => (EN_LINEA.test(etiqueta) ? '' : ' '));
  return decodificar(sinEtiquetas).normalize('NFC').replace(/\s+/g, ' ').trim();
}

// El HTML de la nota partido por sus títulos: así cada resultado puede llevar al apartado donde está el texto
function secciones(html = ''): Seccion[] {
  const [inicio, ...resto] = html.split(/(?=<h[1-6]\b[^>]*\sid=")/i);
  const lista: Seccion[] = [{ id: '', titulo: '', texto: textoPlano(inicio) }];
  for (const trozo of resto) {
    const m = /^<h([1-6])\b[^>]*\sid="([^"]*)"[^>]*>([\s\S]*?)<\/h\1>/i.exec(trozo);
    if (m) lista.push({ id: decodificar(m[2]), titulo: textoPlano(m[3]), texto: textoPlano(trozo.slice(m[0].length)) });
    else lista.push({ id: '', titulo: '', texto: textoPlano(trozo) });
  }
  return lista.filter((s) => s.titulo || s.texto);
}

export async function indice(idioma: Idioma): Promise<Documento[]> {
  const en = idioma === 'en';
  const entradas = new Map<string, { html?: string; etiquetas: string[] }>();
  for (const lengua of ['es', 'en'] as const) {
    for (const w of await writeups(lengua)) {
      entradas.set(urlWriteup(w), { html: w.rendered?.html, etiquetas: [...w.data.tags, w.data.so] });
    }
    for (const p of await posts(lengua)) {
      const partes = p.data.proximamente.map((parte) => parte.titulo);
      entradas.set(urlPost(p), { html: p.rendered?.html, etiquetas: [...p.data.tags, ...partes] });
    }
  }

  // registro() ya elige qué versión de cada entrada toca en cada idioma, de lo más nuevo a lo más antiguo
  const publicaciones = (await registro(idioma)).map((p): Documento => {
    const entrada = entradas.get(p.url)!;
    return {
      titulo: p.titulo,
      url: p.url,
      tipo: p.tipo,
      detalle: p.detalle,
      fecha: fecha(p.fecha, idioma),
      idioma: p.idioma,
      resumen: p.resumen,
      etiquetas: [
        ...entrada.etiquetas,
        ...(p.cadena ?? []),
        ...(p.area ? [nombreArea(p.area, idioma)] : []),
        ...(p.fase ? [nombreFase(p.fase, idioma)] : []),
      ],
      secciones: secciones(entrada.html),
    };
  });

  const suelto = (titulo: string, url: string, tipo: string, resumen: string, etiquetas: string[] = []): Documento => ({
    titulo, url, tipo, resumen, etiquetas, idioma, secciones: [],
  });
  return [
    ...publicaciones,
    ...(await temas(idioma)).map((t) =>
      suelto(nombreArea(t.area, idioma), urlArea(t.area, idioma), en ? 'Topic' : 'Tema', textosArea(t.area, idioma).descripcion),
    ),
    suelto(
      en ? 'Technique map' : 'Mapa de técnicas',
      en ? '/en/map/' : '/mapa/',
      en ? 'Map' : 'Mapa',
      en ? 'The path of each machine in 3D and where they cross.' : 'El camino de cada máquina en 3D y dónde se cruzan.',
    ),
    suelto(
      en ? 'Card collection' : 'Colección de cartas',
      en ? '/en/collection/' : '/coleccion/',
      en ? 'Cards' : 'Cartas',
      en ? 'All the cards on this site in one album: machines, techniques and certifications.' : 'Todas las cartas de la web en un álbum: máquinas, técnicas y certificaciones.',
    ),
    suelto(
      en ? 'Make your own card' : 'Crea tu carta',
      en ? '/en/card/' : '/carta/',
      en ? 'Cards' : 'Cartas',
      en ? 'Write your alias, choose your specialty and download your card.' : 'Escribe tu alias, elige tu especialidad y descarga tu carta.',
    ),
    suelto(
      en ? 'Command cheat sheet' : 'Chuleta de comandos',
      en ? '/en/cheatsheet/' : '/chuleta/',
      en ? 'Cheat sheet' : 'Chuleta',
      en ? 'The commands from the write-ups and posts, by technique and ready to copy.' : 'Los comandos de los write-ups y las entradas, por técnica y listos para copiar.',
    ),
    ...proyectos.map((p) =>
      suelto(p.nombre, en ? '/en/#projects' : '/#proyectos', en ? 'Project' : 'Proyecto', p.descripcion[idioma], p.tecnologias),
    ),
    ...certificaciones.map((c) =>
      suelto(
        c.nombre,
        en ? '/en/#certifications' : '/#certificaciones',
        en ? 'Certification' : 'Certificación',
        c.emisor,
        // La portada en inglés no enseña los módulos
        en ? [] : (c.modulos ?? []).map((m) => m.nombre),
      ),
    ),
    ...herramientas.map((h) => suelto(h.nombre, en ? '/en/#about' : '/#sobre-mi', en ? 'Tool' : 'Herramienta', en ? h.usoEn : h.uso)),
  ];
}
