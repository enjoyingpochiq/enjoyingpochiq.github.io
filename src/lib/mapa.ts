// El mapa de técnicas: la ruta de cada máquina, paso a paso hasta root o SYSTEM. Dos rutas se cruzan donde dos
// máquinas comparten técnica. Sale de la «cadena» de los write-ups, así que una máquina nueva aparece sola.
import { cadena, idiomaPost, idiomaWriteup, postsDe, slugPost, slugWriteup, urlPost, urlWriteup, writeups, writeupsDe, type Idioma } from './contenido';
import { omitir, tecnicas as datos } from '../data/mapa';

export interface Enlace {
  texto: string;
  url: string;
  idioma: Idioma;
}
export interface Nodo {
  id: string;
  tipo: 'maquina' | 'tecnica' | 'final';
  nombre: string;
  objeto?: string;
  pos: [number, number, number];
  // Por dónde pasa: la máquina, qué paso es y cuáles van antes y después
  usos: { ruta: number; paso: number; antes?: string; despues?: string }[];
  entradas: Enlace[];
}
export interface Ruta {
  maquina: string;
  detalle: string;
  enlace: Enlace;
  // Índices de «nodos»: la máquina, sus técnicas en orden y el final
  nodos: number[];
}
export interface Mapa {
  nodos: Nodo[];
  rutas: Ruta[];
}

const sinParentesis = (paso: string) => paso.replace(/\s*\([^)]*\)/g, '').trim();
const clave = (paso: string) =>
  sinParentesis(paso).normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const DATOS = new Map(Object.entries(datos).map(([nombre, d]) => [clave(nombre), d]));
const OMITIR = new Set(omitir.map(clave));

export async function mapa(idioma: Idioma = 'es'): Promise<Mapa> {
  const visibles = await writeupsDe(idioma);
  const espanol = await writeups('es');
  const entradas = await postsDe(idioma);
  const nodos: Nodo[] = [];
  const indice = new Map<string, number>();
  const nodo = (id: string, tipo: Nodo['tipo'], nombre: string) => {
    if (!indice.has(id)) {
      const d = tipo === 'tecnica' ? DATOS.get(id) : undefined;
      indice.set(id, nodos.length);
      nodos.push({
        id,
        tipo,
        nombre,
        objeto: tipo === 'final' ? 'corona' : d?.objeto,
        pos: [0, 0, 0],
        usos: [],
        entradas: tipo !== 'tecnica' ? [] : entradas
          .filter((p) => d?.entradas?.includes(slugPost(p)) || p.data.tags.some((e) => clave(e) === id))
          .map((p) => ({ texto: p.data.titulo, url: urlPost(p), idioma: idiomaPost(p) })),
      });
    }
    return indice.get(id)!;
  };

  const rutas: Ruta[] = [];
  for (const w of visibles) {
    // La técnica se reconoce por su nombre en español; el que se enseña es el de la traducción, si va paso a paso igual
    const original = espanol.find((o) => slugWriteup(o) === slugWriteup(w)) ?? w;
    const pasos = cadena(original), traducidos = cadena(w);
    if (!pasos.length) continue;
    const recorrido = [nodo(slugWriteup(w), 'maquina', w.data.maquina)];
    pasos.forEach((paso, i) => {
      const id = clave(paso);
      if (OMITIR.has(id)) return;
      if (i === pasos.length - 1) return recorrido.push(nodo(`final-${id}`, 'final', paso));
      const traducido = idioma === 'en' ? (DATOS.get(id)?.en ?? (traducidos.length === pasos.length ? traducidos[i] : paso)) : paso;
      const n = nodo(id, 'tecnica', sinParentesis(traducido));
      // Si la primera máquina no estaba traducida y otra sí, vale el nombre de la traducida
      if (idioma === 'en' && idiomaWriteup(w) === 'en') nodos[n].nombre = sinParentesis(traducido);
      recorrido.push(n);
    });
    rutas.push({
      maquina: w.data.maquina,
      detalle: `${w.data.plataforma}, ${w.data.so}`,
      enlace: { texto: w.data.maquina, url: urlWriteup(w), idioma: idiomaWriteup(w) },
      nodos: recorrido,
    });
  }
  rutas.forEach((r, ruta) =>
    r.nodos.forEach((n, paso) => {
      const vecino = (k: number) => (k > 0 && k < r.nodos.length ? nodos[r.nodos[k]].nombre : undefined);
      nodos[n].usos.push({ ruta, paso, antes: vecino(paso - 1), despues: vecino(paso + 1) });
    }),
  );
  colocar(nodos, rutas);
  return { nodos, rutas };
}

// En cuántas máquinas distintas sale
export const maquinasDe = (n: Nodo) => new Set(n.usos.map((u) => u.ruta)).size;

// Dónde va cada nodo: el final en el centro, las máquinas alrededor y las técnicas más cerca del centro cuanto más
// cerca están del final. Se calcula al construir la web y siempre sale igual.
function colocar(nodos: Nodo[], rutas: Ruta[]) {
  const RADIO = 10;
  let semilla = 7;
  const azar = () => ((semilla = (semilla * 16807) % 2147483647) / 2147483647) - 0.5;
  const finales = nodos.filter((n) => n.tipo === 'final');
  const fijo = (n: Nodo) => n.tipo !== 'tecnica';
  finales.forEach((n, i) => (n.pos = [0, (i - (finales.length - 1) / 2) * 5, 0]));
  rutas.forEach((r, i) => {
    const a = (i / rutas.length) * Math.PI * 2;
    nodos[r.nodos[0]].pos = [Math.sin(a) * RADIO, (i % 2 ? -1 : 1) * 1.6, Math.cos(a) * RADIO];
  });
  const meta = nodos.map((n) => {
    const lejos = n.usos.map((u) => 1 - u.paso / (rutas[u.ruta].nodos.length - 1));
    return 2.6 + (RADIO - 1) * (lejos.reduce((a, b) => a + b, 0) / Math.max(1, lejos.length));
  });
  nodos.forEach((n, i) => {
    if (fijo(n)) return;
    const suma = [0, 0, 0];
    for (const u of n.usos) nodos[rutas[u.ruta].nodos[0]].pos.forEach((v, k) => (suma[k] += v));
    const l = Math.hypot(...suma) || 1;
    n.pos = suma.map((v) => (v / l) * meta[i] + azar() * 5) as Nodo['pos'];
  });
  for (let vuelta = 0; vuelta < 900; vuelta++) {
    const paso = 0.06 * (1 - vuelta / 1000);
    const fuerza = nodos.map(() => [0, 0, 0]);
    const tirar = (a: number, b: number, largo: number, k: number) => {
      const d = nodos[b].pos.map((v, j) => v - nodos[a].pos[j]), l = Math.hypot(...d) || 0.01, f = ((l - largo) / l) * k;
      d.forEach((v, j) => { fuerza[a][j] += v * f; fuerza[b][j] -= v * f; });
    };
    for (const r of rutas) for (let i = 1; i < r.nodos.length; i++) tirar(r.nodos[i - 1], r.nodos[i], 3.4, 0.5);
    for (let a = 0; a < nodos.length; a++) {
      for (let b = a + 1; b < nodos.length; b++) {
        const l = Math.hypot(...nodos[a].pos.map((v, k) => v - nodos[b].pos[k]));
        if (l < 6) tirar(a, b, 6, 0.32);
      }
      const l = Math.hypot(...nodos[a].pos) || 0.01;
      nodos[a].pos.forEach((v, k) => (fuerza[a][k] += (v / l) * (meta[a] - l) * 0.7));
      fuerza[a][1] -= nodos[a].pos[1] * 0.25; // más ancho que alto, como la pantalla
    }
    nodos.forEach((n, i) => { if (!fijo(n)) n.pos = n.pos.map((v, k) => v + fuerza[i][k] * paso) as Nodo['pos']; });
  }
  for (const n of nodos) n.pos = n.pos.map((v) => Math.round(v * 100) / 100) as Nodo['pos'];
}
