// Una imagen para compartir por página: /og/inicio.png, /og/writeups/forest.png, /og/blog/footprinting.png…
import type { APIRoute, GetStaticPaths } from 'astro';
import { tarjeta, type DatosTarjeta } from '../../lib/tarjeta';
import { writeups, posts, temas, cadena, DIFICULTADES, DIFICULTAD_EN, TIPOS, TIPOS_EN, nombreArea, textosArea } from '../../lib/contenido';
import { certificaciones } from '../../data/certificaciones';
import { perfil } from '../../data/perfil';
import { mismaCert } from '../../lib/contenido';

const COLORES_DIFICULTAD = { facil: '#6ee7b7', media: '#fcd34d', dificil: '#fda4af', insana: '#c4b5fd' };

export const getStaticPaths = (async () => {
  const rutas: { params: { ruta: string }; props: DatosTarjeta }[] = [
    {
      params: { ruta: 'inicio' },
      props: {
        antetitulo: perfil.puesto,
        titulo: perfil.nombre,
        subtitulo: 'Write-ups de máquinas retiradas, técnicas, investigaciones y apuntes de certificaciones.',
      },
    },
    {
      params: { ruta: 'writeups' },
      props: { antetitulo: perfil.nombre, titulo: 'Write-ups', subtitulo: 'Máquinas retiradas, de la enumeración a root.' },
    },
    {
      params: { ruta: 'blog' },
      props: { antetitulo: perfil.nombre, titulo: 'Blog', subtitulo: 'Técnicas, investigaciones, apuntes y certificaciones.' },
    },
    {
      params: { ruta: 'en/writeups' },
      props: { antetitulo: perfil.nombre, titulo: 'Write-ups', subtitulo: 'Retired machines, from enumeration to root.' },
    },
    {
      params: { ruta: 'en/blog' },
      props: { antetitulo: perfil.nombre, titulo: 'Blog', subtitulo: 'Techniques, research, notes and certifications.' },
    },
    {
      params: { ruta: 'temas' },
      props: { antetitulo: perfil.nombre, titulo: 'Temas', subtitulo: 'Técnicas, apuntes y write-ups por área y por fase del pentest.' },
    },
    {
      params: { ruta: 'en/topics' },
      props: { antetitulo: perfil.nombre, titulo: 'Topics', subtitulo: 'Techniques, notes and write-ups by area and pentest phase.' },
    },
  ];
  rutas.push(
    {
      params: { ruta: 'mapa' },
      props: { antetitulo: perfil.nombre, titulo: 'Mapa de técnicas', subtitulo: 'El camino de cada máquina y dónde se cruzan, en 3D.' },
    },
    {
      params: { ruta: 'en/map' },
      props: { antetitulo: perfil.nombre, titulo: 'Technique map', subtitulo: 'The path of each machine and where they cross, in 3D.' },
    },
    {
      params: { ruta: 'chuleta' },
      props: { antetitulo: perfil.nombre, titulo: 'Chuleta de comandos', subtitulo: 'Los comandos de mis write-ups y entradas, por técnica y listos para copiar.' },
    },
    {
      params: { ruta: 'en/cheatsheet' },
      props: { antetitulo: perfil.nombre, titulo: 'Command cheat sheet', subtitulo: 'The commands from my write-ups and posts, by technique and ready to copy.' },
    },
  );
  // Una por área: /og/temas/active-directory.png y, si tiene página en inglés, /og/en/topics/active-directory.png
  for (const tema of await temas()) {
    rutas.push({
      params: { ruta: `temas/${tema.area}` },
      props: { antetitulo: 'Temas', titulo: nombreArea(tema.area), subtitulo: textosArea(tema.area).descripcion },
    });
  }
  for (const tema of await temas('en')) {
    rutas.push({
      params: { ruta: `en/topics/${tema.area}` },
      props: { antetitulo: 'Topics', titulo: nombreArea(tema.area, 'en'), subtitulo: textosArea(tema.area, 'en').descripcion },
    });
  }
  for (const w of await writeups()) {
    rutas.push({
      params: { ruta: `writeups/${w.id}` },
      props: {
        antetitulo: `Write-up de ${w.data.plataforma}`,
        titulo: w.data.maquina,
        etiquetas: [
          { texto: w.data.so },
          { texto: DIFICULTADES[w.data.dificultad].nombre, color: COLORES_DIFICULTAD[w.data.dificultad] },
        ],
        cadena: cadena(w),
      },
    });
  }
  // Las traducciones al inglés de los write-ups: /og/writeups/en/<slug>.png
  for (const w of await writeups('en')) {
    rutas.push({
      params: { ruta: `writeups/${w.id}` },
      props: {
        antetitulo: `${w.data.plataforma} write-up`,
        titulo: w.data.maquina,
        etiquetas: [
          { texto: w.data.so },
          { texto: DIFICULTAD_EN[w.data.dificultad], color: COLORES_DIFICULTAD[w.data.dificultad] },
        ],
        cadena: cadena(w),
      },
    });
  }
  for (const p of await posts()) {
    const cert = certificaciones.find((c) => mismaCert(c.id, p.data.certificacion) || mismaCert(c.nombre, p.data.certificacion));
    const certNombre = cert?.nombre ?? p.data.certificacion;
    rutas.push({
      params: { ruta: `blog/${p.id}` },
      props: {
        antetitulo: p.data.area
          ? `${TIPOS[p.data.tipo].una} · ${nombreArea(p.data.area)}`
          : certNombre
            ? `${TIPOS[p.data.tipo].una} para la ${certNombre}`
            : TIPOS[p.data.tipo].una,
        titulo: p.data.titulo,
        etiquetas: p.data.tags.slice(0, 3).map((t) => ({ texto: t })),
      },
    });
  }
  // Las traducciones al inglés: /og/blog/en/<slug>.png
  for (const p of await posts('en')) {
    const cert = certificaciones.find((c) => mismaCert(c.id, p.data.certificacion) || mismaCert(c.nombre, p.data.certificacion));
    const certNombre = cert?.nombre ?? p.data.certificacion;
    rutas.push({
      params: { ruta: `blog/${p.id}` },
      props: {
        antetitulo: p.data.area
          ? `${TIPOS_EN[p.data.tipo].una} · ${nombreArea(p.data.area, 'en')}`
          : certNombre
            ? `${TIPOS_EN[p.data.tipo].una} · ${certNombre} prep`
            : TIPOS_EN[p.data.tipo].una,
        titulo: p.data.titulo,
        etiquetas: p.data.tags.slice(0, 3).map((t) => ({ texto: t })),
      },
    });
  }
  return rutas;
}) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) =>
  new Response(await tarjeta(props as DatosTarjeta), { headers: { 'Content-Type': 'image/png' } });
