// La búsqueda, en el navegador: sin servicios de fuera y sin guardar nada. La usan /buscar/ y las cajas de
// búsqueda del blog y de los write-ups.

export interface Seccion {
  id: string;
  titulo: string;
  texto: string;
}

export interface Documento {
  titulo: string;
  url: string;
  tipo: string;
  detalle?: string;
  fecha?: string;
  idioma: 'es' | 'en';
  resumen: string;
  etiquetas: string[];
  secciones: Seccion[];
}

export interface Resultado {
  documento: Documento;
  puntos: number;
  // El apartado donde está el texto, si la coincidencia no es solo del título o las etiquetas
  seccion?: Seccion;
}

// Sin tildes ni mayúsculas. Conserva la longitud del texto, y así las posiciones valen también en el original
export const normalizar = (texto: string) =>
  texto.normalize('NFC').replace(/[^\0-\x7f]/g, (c) => c.normalize('NFD')[0]).toLowerCase();

export const terminos = (consulta: string) => [...new Set(normalizar(consulta).split(/\s+/).filter(Boolean))];

interface Preparado {
  documento: Documento;
  titulo: string;
  etiquetas: string;
  resumen: string;
  secciones: { titulo: string; texto: string }[];
}

const descargas = new Map<string, Promise<Preparado[]>>();

export function cargarIndice(idioma: 'es' | 'en' = 'es') {
  let descarga = descargas.get(idioma);
  if (!descarga) {
    descarga = fetch(`/buscador/${idioma}.json`)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json() as Promise<Documento[]>;
      })
      .then((lista) =>
        lista.map((d) => ({
          documento: d,
          titulo: normalizar(d.titulo),
          etiquetas: normalizar([...d.etiquetas, d.tipo, d.detalle ?? ''].join(' · ')),
          resumen: normalizar(d.resumen),
          secciones: d.secciones.map((s) => ({ titulo: normalizar(s.titulo), texto: normalizar(s.texto) })),
        })),
      );
    // Si falla la descarga, la siguiente búsqueda lo vuelve a intentar
    descarga.catch(() => descargas.delete(idioma));
    descargas.set(idioma, descarga);
  }
  return descarga;
}

// Tienen que estar todas las palabras, cada una donde sea. Pesa más el título, luego las etiquetas y los
// apartados, y por último el texto; a igualdad, queda primero lo más nuevo
export async function buscar(consulta: string, idioma: 'es' | 'en' = 'es'): Promise<Resultado[]> {
  const palabras = terminos(consulta);
  if (!palabras.length) return [];
  const resultados: Resultado[] = [];
  for (const p of await cargarIndice(idioma)) {
    let puntos = 0;
    const estan = palabras.every((palabra) => {
      const suma =
        (p.titulo.includes(palabra) ? 10 : 0) +
        (p.etiquetas.includes(palabra) ? 5 : 0) +
        (p.resumen.includes(palabra) ? 3 : 0) +
        (p.secciones.some((s) => s.titulo.includes(palabra)) ? 3 : 0) +
        (p.secciones.some((s) => s.texto.includes(palabra)) ? 1 : 0);
      puntos += suma;
      return suma > 0;
    });
    if (!estan) continue;
    // El apartado con más palabras de la búsqueda
    let mejor = -1;
    let maximo = 0;
    p.secciones.forEach((s, i) => {
      const cuantas = palabras.filter((palabra) => s.titulo.includes(palabra) || s.texto.includes(palabra)).length;
      if (cuantas > maximo) [mejor, maximo] = [i, cuantas];
    });
    resultados.push({ documento: p.documento, puntos, seccion: p.documento.secciones[mejor] });
  }
  return resultados.sort((a, b) => b.puntos - a.puntos);
}

// Un trozo del texto alrededor de la primera coincidencia
export function fragmento(texto: string, palabras: string[], largo = 200) {
  const posiciones = palabras.map((p) => normalizar(texto).indexOf(p)).filter((i) => i >= 0);
  const primera = posiciones.length ? Math.min(...posiciones) : 0;
  let desde = Math.max(0, primera - 60);
  if (desde > 0) {
    const espacio = texto.indexOf(' ', desde);
    if (espacio >= 0 && espacio < primera) desde = espacio + 1;
  }
  let hasta = Math.min(texto.length, desde + largo);
  if (hasta < texto.length) {
    const espacio = texto.lastIndexOf(' ', hasta);
    if (espacio > primera + 30) hasta = espacio;
  }
  return (desde > 0 ? '…' : '') + texto.slice(desde, hasta) + (hasta < texto.length ? '…' : '');
}

// Escribe el texto con las coincidencias dentro de <mark>. Siempre como texto, nunca como HTML: las notas
// están llenas de payloads
export function resaltar(destino: Element, texto: string, palabras: string[]) {
  const normal = normalizar(texto);
  const marcas = new Uint8Array(texto.length);
  for (const p of palabras) {
    for (let i = normal.indexOf(p); i >= 0; i = normal.indexOf(p, i + p.length)) marcas.fill(1, i, i + p.length);
  }
  destino.replaceChildren();
  for (let i = 0; i < texto.length; ) {
    let fin = i;
    while (fin < texto.length && marcas[fin] === marcas[i]) fin++;
    const trozo = texto.slice(i, fin);
    if (marcas[i]) {
      const marca = document.createElement('mark');
      marca.textContent = trozo;
      destino.append(marca);
    } else destino.append(trozo);
    i = fin;
  }
}

// Para las listas del blog y los write-ups: qué direcciones contienen la búsqueda en cualquier parte del texto.
// Si el índice no se puede descargar devuelve null, y la lista se queda con lo que lleva cada fila
export async function urlsCon(consulta: string, idioma: 'es' | 'en' = 'es'): Promise<Set<string> | null> {
  try {
    return new Set((await buscar(consulta, idioma)).map((r) => r.documento.url));
  } catch {
    return null;
  }
}

export const contiene = (texto: string, consulta: string) => {
  const normal = normalizar(texto);
  return terminos(consulta).every((p) => normal.includes(p));
};
