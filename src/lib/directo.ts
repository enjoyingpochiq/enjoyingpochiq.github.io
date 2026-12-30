// La línea de tiempo del ataque en directo: a qué segundo se escribe cada comando y cae cada nodo. Se calcula al
// construir la web y el reproductor (src/scripts/directo.ts) solo pinta el instante que toque, así que se puede
// pausar, adelantar y retroceder.
import type { Consulta, Directo } from '../data/directos';
import type { Idioma } from './contenido';

export interface EntradaTiempo {
  paso: number;
  nota?: string;
  prompt?: string;
  comando?: string;
  salida: string[];
  // Cuándo empieza, cuánto tarda en escribirse y cada cuánto sale una línea de la salida
  ini: number;
  dura: number;
  sale: number;
  cada: number;
  // La consulta de este momento y cuándo hace efecto
  consulta?: Omit<Consulta, 'lee'> & { lee: string; efecto_en: number };
}
export interface NodoTiempo {
  nombre: string;
  objeto: string;
  en: [number, number];
  desde: number;
  via: string;
  // Cuándo se descubre y cuándo cae (−1, nunca)
  ve: number;
  cae: number;
  // Sus otros nombres y las sacudidas, con su segundo
  nombres: { t: number; nombre: string }[];
  golpes: number[];
  // En qué se convierte al caer, de dónde sale y cuándo se borra (−1, nunca)
  luego: string;
  parte?: [number, number];
  quita: number;
}
export interface LineaTiempo {
  duracion: number;
  entradas: EntradaTiempo[];
  nodos: NodoTiempo[];
  pasos: { nombre: string; texto: string; ini: number; fin: number }[];
  // A qué nodos mira la cámara y entre qué segundos
  miradas: { ini: number; fin: number; nodos: number[] }[];
}

const entre = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const redondo = (v: number) => Math.round(v * 100) / 100;

// «cierre» son los segundos que dura el final
export function lineaTiempo(d: Directo, idioma: Idioma, slug: string, cierre = 4): LineaTiempo {
  const claves = Object.keys(d.nodos);
  const texto = (v: string | { es: string; en: string } | undefined) => (typeof v === 'object' ? v[idioma] : (v ?? ''));
  const indice = (clave: string) => {
    const i = claves.indexOf(clave);
    if (i < 0) throw new Error(`src/data/directos.ts o directos-blog.ts, «${slug}»: no existe el nodo «${clave}»`);
    return i;
  };
  const nuevos = Object.values(d.nodos).map((n) => n.luego && texto(n.luego.nombre));
  const nodos: NodoTiempo[] = Object.values(d.nodos).map((n, i) => ({
    nombre: texto(n.nombre),
    objeto: n.objeto,
    en: n.en,
    desde: n.desde ? indice(n.desde) : -1,
    via: texto(n.via),
    ve: i ? -1 : 0,
    cae: -1,
    nombres: [],
    golpes: [],
    luego: n.luego?.objeto ?? n.objeto,
    parte: n.parte,
    quita: -1,
  }));
  const entradas: EntradaTiempo[] = [];
  const miradas: LineaTiempo['miradas'] = [];
  let t = 1.4;
  const pasos = d.pasos.map((p, paso) => {
    const ini = t;
    t += paso ? 0.9 : 0.4;
    for (const e of p.terminal) {
      const salida = e.s ? e.s.split('\n') : [];
      const dura = e.nota ? entre(texto(e.nota).length / 24, 1.6, 3.4) : entre(texto(e.c).length / 40, 0.35, 2);
      const sale = t + dura + (e.nota ? 0 : 0.3);
      const cada = salida.length ? Math.min(0.07, 1.1 / salida.length) : 0;
      entradas.push({ paso, nota: e.nota && texto(e.nota), prompt: e.nota ? undefined : (e.p ?? '└─$'), comando: e.c && texto(e.c), salida, ini: redondo(t), dura: redondo(dura), sale: redondo(sale), cada });
      // Tiempo para leer, según lo que haya salido
      const ini = t;
      t = sale + cada * salida.length;
      const efecto = t + 0.1;
      if (e.consulta) entradas.at(-1)!.consulta = { ...e.consulta, lee: e.consulta.lee[idioma], efecto_en: redondo(efecto) };
      for (const [n, nombre] of Object.entries(e.nombra ?? {})) nodos[indice(n)].nombres.push({ t: redondo(efecto + 0.5), nombre });
      for (const n of e.quita ?? []) nodos[indice(n)].quita = redondo(efecto);
      for (const n of e.falla ?? []) nodos[indice(n)].golpes.push(redondo(efecto));
      for (const n of e.cae ?? []) {
        const nodo = nodos[indice(n)];
        nodo.cae = redondo(efecto + 1);
        const nuevo = nuevos[indice(n)];
        if (nuevo) nodo.nombres.push({ t: nodo.cae, nombre: nuevo });
        if (nodo.ve < 0) nodo.ve = redondo(efecto);
      }
      for (const n of e.ve ?? []) if (nodos[indice(n)].ve < 0 || nodos[indice(n)].ve > efecto) nodos[indice(n)].ve = redondo(efecto + (e.cae && !e.cae.includes(n) ? 1.6 : 0));
      t += (e.nota ? 0.2 : 0.35 + Math.min(1.3, salida.length * 0.12)) + (e.cae ? 1.9 : e.ve ? 0.7 : 0) + (e.nombra ? 2.6 : 0) + (e.consulta ? 2 : 0);
      if (e.mira) miradas.push({ ini: redondo(ini), fin: redondo(t), nodos: e.mira.map(indice) });
    }
    t += 1.1;
    return { nombre: p.nombre[idioma], texto: p.texto[idioma], ini: redondo(ini), fin: redondo(t - 0.05) };
  });
  return { duracion: redondo(t + cierre), entradas, nodos, pasos, miradas };
}

export const reloj = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
