#!/usr/bin/env node
// Hace la imagen que se ve al compartir cada write-up con carta: public/cartas/<write-up>/compartir-<idioma>.jpg
// Y la de la lista, con las tres últimas: public/cartas/lista-<idioma>.jpg
// Son las propias cartas de la página, así que hay que repetirlo si cambia. Con la web construida (npm run build):
//   npx astro preview &
//   node arte/compartir.mjs [voleur …]
// Necesita Playwright (npm i -g playwright && npx playwright install chromium), que no va en package.json.
import { createRequire } from 'node:module';
import { readdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { join, resolve } from 'node:path';

const RAIZ = resolve(import.meta.dirname, '..');
const { chromium } = createRequire(join(execSync('npm root -g', { encoding: 'utf8' }).trim(), 'x.js'))('playwright');
const WEB = process.env.WEB ?? 'http://localhost:4321';
const maquinas = process.argv.length > 2 ? process.argv.slice(2) : readdirSync(join(RAIZ, 'public/cartas'), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);

const navegador = await chromium.launch();
const pagina = await navegador.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' });
for (const m of maquinas) {
  for (const idioma of ['es', 'en']) {
    const r = await pagina.goto(`${WEB}${idioma === 'en' ? '/en' : ''}/writeups/${m}/`);
    if (!r?.ok()) {
      console.log(`${m}: no está en «${idioma}»`);
      continue;
    }
    const frase = await pagina.locator('.carta').getAttribute('data-frase');
    await pagina.evaluate(({ frase, idioma }) => {
      const carta = document.querySelector('.carta');
      const nombre = carta.querySelector('.nombre').textContent;
      const plataforma = carta.querySelector('.linea span').textContent.split(',')[0];
      document.body.innerHTML = `<style>
        body{width:1200px;height:630px;min-height:0;overflow:hidden;position:relative;background:linear-gradient(90deg,#0c0c0eb0,transparent 60%),radial-gradient(ellipse 48% 75% at 76% 50%,#7a1a24,#2a1015 55%,#121316)}
        .carta{--w:421px!important;position:absolute!important;right:92px;top:21px;--ry:-13!important;--rx:3!important;--luz:.5!important;--mx:30!important;--my:22!important}
        .t{position:absolute;left:72px;top:0;height:630px;width:580px;display:flex;flex-direction:column;justify-content:center}
        .t b{font:800 116px/1 var(--font-titular);font-stretch:125%;letter-spacing:-.04em;margin-left:-5px;white-space:nowrap;align-self:flex-start}
        .t p{font-size:33px;line-height:1.35;margin:22px 0 0;max-width:520px;color:#d5d9e2}
        .t small{position:absolute;bottom:50px;font-size:27px;font-weight:600}
      </style><div class="t"><b></b><p></p><p style="margin:0"></p><small>alexherv.com</small></div>`;
      const b = document.querySelector('.t b');
      b.textContent = nombre;
      // Los nombres largos, más pequeños para que no toquen la carta
      if (b.offsetWidth > 560) b.style.fontSize = `${Math.floor((116 * 560) / b.offsetWidth)}px`;
      const [uno, dos] = document.querySelectorAll('.t p');
      uno.textContent = idioma === 'en' ? `${plataforma} write-up.` : `Write-up de ${plataforma}.`;
      dos.textContent = frase;
      document.body.append(carta);
    }, { frase, idioma });
    await pagina.evaluate(() => document.fonts.ready);
    await pagina.waitForTimeout(300);
    await pagina.screenshot({ path: join(RAIZ, `public/cartas/${m}/compartir-${idioma}.jpg`), type: 'jpeg', quality: 88 });
    console.log(`${m} (${idioma})`);
  }
}
for (const idioma of ['es', 'en']) {
  await pagina.goto(`${WEB}${idioma === 'en' ? '/en' : ''}/writeups/`);
  await pagina.evaluate((idioma) => {
    const cartas = [...document.querySelectorAll('.carta')].slice(0, 3);
    document.body.innerHTML = `<style>
      body{width:1200px;height:630px;min-height:0;overflow:hidden;position:relative;background:linear-gradient(90deg,#0c0c0eb0,transparent 55%),radial-gradient(ellipse 55% 80% at 70% 52%,#7a1a24,#2a1015 55%,#121316)}
      .carta{--w:306px!important;position:absolute!important;left:655px;top:88px;margin:0!important;transform-origin:50% 130%;--luz:.4!important;filter:drop-shadow(0 12px 26px #000b)}
      .carta .sombra{display:none}
      .carta:nth-of-type(2){z-index:3}
      .carta:nth-of-type(3){transform:translate(-152px,24px) rotate(-9deg)}
      .carta:nth-of-type(4){transform:translate(152px,24px) rotate(9deg)}
      .t{position:absolute;left:64px;top:0;height:630px;width:400px;display:flex;flex-direction:column;justify-content:center;z-index:5}
      .t b{font:800 60px/1 var(--font-titular);font-stretch:125%;letter-spacing:-.04em;margin-left:-3px;white-space:nowrap}
      .t p{font-size:30px;line-height:1.35;margin:20px 0 0;max-width:345px;color:#d5d9e2}
      .t small{position:absolute;bottom:50px;font-size:27px;font-weight:600}
    </style><div class="t"><b>Write-ups</b><p></p><small>alexherv.com</small></div>`;
    document.querySelector('.t p').textContent = idioma === 'en' ? 'Retired machines, from enumeration to root.' : 'Máquinas retiradas, de la enumeración a root.';
    document.body.append(...cartas);
  }, idioma);
  await pagina.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())]));
  await pagina.waitForTimeout(300);
  await pagina.screenshot({ path: join(RAIZ, `public/cartas/lista-${idioma}.jpg`), type: 'jpeg', quality: 88 });
  console.log(`lista (${idioma})`);
}
await navegador.close();
