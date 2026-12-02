import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';
import remarkBreaks from 'remark-breaks';
import rehypeCallouts from 'rehype-callouts';

export default defineConfig({
  site: 'https://alexherv.com',
  integrations: [sitemap()],
  vite: {
    plugins: [tailwindcss()],
    // Nada de JavaScript en línea: así la cabecera Content-Security-Policy puede exigir script-src 'self'
    build: { assetsInlineLimit: 0 },
  },
  markdown: {
    // Como en Obsidian: un salto de línea en la nota es un salto de línea en la web
    remarkPlugins: [remarkBreaks],
    // Los callouts de Obsidian (> [!note], > [!warning]…)
    rehypePlugins: [[rehypeCallouts, { theme: 'obsidian' }]],
    shikiConfig: {
      theme: 'github-dark',
    },
  },
});
