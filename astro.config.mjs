import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';
import remarkBreaks from 'remark-breaks';
import rehypeCallouts from 'rehype-callouts';
import rehypeYoutube from './src/lib/rehype-youtube.mjs';
import { fechasSitemap, alternativasSitemap } from './src/lib/fechas-sitemap.mjs';

const SITIO = 'https://alexherv.com';
const fechas = fechasSitemap();
const alternativas = alternativasSitemap();

export default defineConfig({
  site: SITIO,
  // El sitemap enlaza cada página con su versión en inglés (/x/ ↔ /en/x/, y /temas/ ↔ /en/topics/) cuando
  // existe, y dice cuándo cambió
  integrations: [
    sitemap({
      i18n: { defaultLocale: 'es', locales: { es: 'es', en: 'en' } },
      serialize(item) {
        const ruta = new URL(item.url).pathname;
        const fecha = fechas.get(ruta);
        if (fecha) item.lastmod = fecha.toISOString();
        const otras = alternativas.get(ruta);
        if (otras) item.links = otras.map((l) => ({ lang: l.lang, url: new URL(l.url, SITIO).href }));
        return item;
      },
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
    // Nada de JavaScript en línea: así la cabecera Content-Security-Policy puede exigir script-src 'self'
    build: { assetsInlineLimit: 0 },
  },
  markdown: {
    // Como en Obsidian: un salto de línea en la nota es un salto de línea en la web
    remarkPlugins: [remarkBreaks],
    // Los callouts de Obsidian (> [!note], > [!warning]…) y los vídeos de YouTube (![Título](enlace)),
    // que no cargan nada de YouTube hasta que se pulsan
    rehypePlugins: [[rehypeCallouts, { theme: 'obsidian' }], rehypeYoutube],
    shikiConfig: {
      theme: 'github-dark',
    },
  },
});
