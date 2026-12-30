// Los comandos de la chuleta: los bloques de código de lo publicado, partidos por sus comentarios, y las tablas de comandos.
// A qué técnica va cada uno, en src/data/chuleta.ts.
import { idiomaPost, idiomaWriteup, postsDe, urlPost, urlWriteup, writeupsDe, type Idioma, type Post, type Writeup } from './contenido';
import { cambios, huecos, omitir, reglas, tecnicas, type Tecnica } from '../data/chuleta';

export interface Fuente {
  nombre: string;
  url: string;
  idioma: Idioma;
}
export interface Comando {
  texto: string;
  lenguaje: string;
  que: string;
  fuentes: Fuente[];
}
export interface Grupo {
  id: Tecnica;
  nombre: string;
  palabra: string;
  comandos: Comando[];
}
interface Bruto {
  texto: string;
  lenguaje: string;
  comentario: string;
  // Los títulos bajo los que está, del más general al más concreto
  titulos: string[];
  ancla: string;
}

// Los lenguajes que son comandos. El HTML, las peticiones HTTP o las reglas de detección no lo son
const LENGUAJES: Record<string, string> = { bash: 'bash', sh: 'bash', powershell: 'powershell', cypher: 'cypher', sql: 'sql', text: 'text', plaintext: 'text' };

const sinMarcas = (t: string) => t.replace(/[*_`]/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').trim();

// «# 1. Hacer algo» → «Hacer algo»
const limpiar = (t: string) => {
  const s = t.replace(/^\s*\d+[a-z]?\.\s*/, '').replace(/(?:\.{3}|[.:])$/, '').trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
};

// Un bloque con varios comentarios son varios comandos: cada comentario explica lo que lleva debajo
function partir(lineas: string[], lenguaje: string) {
  const marca = lenguaje === 'sql' ? /^\s*--\s+/ : /^\s*#\s+/;
  const trozos: { comentario: string; lineas: string[] }[] = [{ comentario: '', lineas: [] }];
  for (const l of lineas) {
    if (marca.test(l)) {
      const ultimo = trozos.at(-1)!;
      if (ultimo.lineas.some((x) => x.trim())) trozos.push({ comentario: l.replace(marca, ''), lineas: [] });
      else ultimo.comentario ||= l.replace(marca, '');
    } else trozos.at(-1)!.lineas.push(l.trimEnd());
  }
  return trozos.map((t) => ({ comentario: limpiar(t.comentario), texto: t.lineas.join('\n').replace(/\n{2,}/g, '\n').trim() })).filter((t) => t.texto);
}

function extraer(cuerpo: string, anclas: string[]): Bruto[] {
  const lista: Bruto[] = [];
  const titulos: string[] = [];
  let ancla = '';
  let n = 0;
  let bloque: { lenguaje?: string; lineas: string[] } | undefined;
  let tabla = false;
  for (const l of cuerpo.split(/\r?\n/)) {
    const valla = /^\s*```\s*([\w-]*)/.exec(l);
    if (valla) {
      if (bloque) {
        const { lenguaje, lineas } = bloque;
        bloque = undefined;
        if (!lenguaje) continue;
        for (const t of partir(lineas, lenguaje)) lista.push({ ...t, lenguaje, titulos: titulos.filter(Boolean), ancla });
      } else bloque = { lenguaje: LENGUAJES[valla[1].toLowerCase()], lineas: [] };
      continue;
    }
    if (bloque) {
      bloque.lineas.push(l);
      continue;
    }
    const titulo = /^(#{1,6})\s+(.+)$/.exec(l);
    if (titulo) {
      titulos.length = titulo[1].length;
      titulos[titulo[1].length - 1] = sinMarcas(titulo[2]);
      ancla = anclas[n++] ?? '';
    }
    // Las tablas «Comando | Descripción | Ejemplo de uso»
    if (!l.startsWith('|')) tabla = false;
    else {
      const crudas = l.split('|').slice(1, -1);
      const celdas = crudas.map(sinMarcas);
      if (/^(Comando|Command)$/.test(celdas[0]) && celdas.length === 3) tabla = true;
      else if (tabla && !/^:?-+/.test(celdas[0])) {
        lista.push({ texto: crudas[2].replace(/`/g, '').trim(), lenguaje: 'bash', comentario: limpiar(celdas[1]), titulos: titulos.filter(Boolean), ancla });
      }
    }
  }
  return lista;
}

const generalizar = (texto: string, idioma: Idioma) =>
  cambios
    .reduce((t, [de, a]) => t.replace(de, a), texto)
    .replace(/\{(\w+)\}/g, (todo, h) => huecos[h]?.[idioma] ?? todo);

// «MySQL / MariaDB · Columnas: con pragma…». El apartado sobra si el comentario ya empieza por él
const inyeccion = (motor: string, apartado: string, comentario: string) =>
  !comentario ? `${motor} · ${apartado}` : comentario.startsWith(apartado) ? `${motor} · ${comentario}` : `${motor} · ${apartado}: ${comentario}`;

const deWriteup = (w: Writeup) => ({ entrada: w, nombre: w.data.maquina, url: urlWriteup(w), idioma: idiomaWriteup(w) });
// «noPac (CVE-…): de usuario…» → «noPac»
const dePost = (p: Post) => ({ entrada: p, nombre: p.data.titulo.split(/:| \(/)[0], url: urlPost(p), idioma: idiomaPost(p) });

export async function chuleta(idioma: Idioma = 'es'): Promise<Grupo[]> {
  // Primero el blog, que explica la técnica con datos de ejemplo; después las máquinas
  const origen = [...(await postsDe(idioma)).map(dePost), ...(await writeupsDe(idioma)).map(deWriteup)];
  const filas = new Map<string, Comando & { tecnica: Tecnica; orden: number }>();
  for (const { entrada, ...fuente } of origen) {
    const anclas = ((entrada.rendered?.metadata?.headings ?? []) as { slug: string }[]).map((h) => h.slug);
    for (const b of extraer(entrada.body ?? '', anclas)) {
      if (omitir.some((r) => r.test(b.texto))) continue;
      // De SQL solo valen las inyecciones: el resto son consultas de ejemplo para explicarlas
      if (b.lenguaje === 'sql' && !/^' (?:UNION|ORDER BY|OR) /.test(b.texto)) continue;
      const orden = reglas.findIndex((r) => (r.enTitulos ? b.titulos.some((t) => r.si.test(t)) : r.si.test(b.texto)));
      const regla = reglas[orden];
      if (!regla) console.warn(`[chuleta] Sin regla en src/data/chuleta.ts, va a «Otros»: ${b.texto.split('\n')[0]} (${fuente.url})`);
      const texto = generalizar(b.texto, idioma);
      const [motor, apartado] = b.titulos.slice(-2).map((t) => t.replace(/^[\d.]+\s+/, ''));
      const que = regla?.[idioma] ?? (b.lenguaje === 'sql' ? inyeccion(motor, apartado, b.comentario) : b.comentario || (apartado ?? motor));
      // Dos bases de datos pueden compartir la misma inyección: ahí cuenta también el motor
      const clave = regla?.una ? `regla ${orden}` : b.lenguaje === 'sql' ? `${que}\n${texto}` : texto;
      const f = { ...fuente, url: b.ancla ? `${fuente.url}#${b.ancla}` : fuente.url };
      const igual = filas.get(clave);
      if (igual) {
        if (!igual.fuentes.some((x) => x.nombre === f.nombre)) igual.fuentes.push(f);
        continue;
      }
      filas.set(clave, { texto, lenguaje: b.lenguaje, que, fuentes: [f], tecnica: regla?.t ?? 'otros', orden: orden < 0 ? reglas.length : orden });
    }
  }
  const orden = (c: { tecnica: Tecnica; orden: number }) => ('comoEnLaNota' in tecnicas[c.tecnica] ? 0 : c.orden);
  const ordenadas = [...filas.values()].sort((a, b) => orden(a) - orden(b));
  return (Object.keys(tecnicas) as Tecnica[])
    .map((id) => ({ id, nombre: tecnicas[id][idioma], palabra: tecnicas[id].palabra, comandos: ordenadas.filter((c) => c.tecnica === id) }))
    .filter((g) => g.comandos.length);
}
