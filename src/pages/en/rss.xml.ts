// La fuente RSS en inglés: solo lo que está traducido
import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { registro, nombreArea } from '../../lib/contenido';
import { perfil } from '../../data/perfil';

export async function GET(context: APIContext) {
  const publicaciones = (await registro('en')).filter((p) => p.idioma === 'en');
  return rss({
    title: `${perfil.nombreCorto}: write-ups and blog`,
    description: perfil.descripcionEn,
    site: new URL('/en/', context.site!),
    items: publicaciones.map((p) => ({
      title: p.titulo,
      link: new URL(p.url, context.site!).href,
      pubDate: p.fecha,
      description: p.resumen,
      categories: [p.tipo, ...(p.area ? [nombreArea(p.area, 'en')] : [])],
    })),
    customData: '<language>en-us</language>',
  });
}
