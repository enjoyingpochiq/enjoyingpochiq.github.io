import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';
import remarkBreaks from 'remark-breaks';
import rehypeCallouts from 'rehype-callouts';
import rehypeYoutube from './src/lib/rehype-youtube.mjs';
import { fechasSitemap } from './src/lib/fechas-sitemap.mjs';

const fechas = fechasSitemap();

export default defineConfig({
  site: 'https://alexherv.com',
  // El sitemap enlaza cada página con su versión en inglés (/x/ ↔ /en/x/) cuando existe, y dice cuándo cambió
  integrations: [
    sitemap({
      i18n: { defaultLocale: 'es', locales: { es: 'es', en: 'en' } },
      serialize(item) {
        const fecha = fechas.get(new URL(item.url).pathname);
        if (fecha) item.lastmod = fecha.toISOString();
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
