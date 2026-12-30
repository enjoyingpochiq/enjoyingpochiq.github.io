#!/usr/bin/env node
// Hace la imagen que se ve al compartir cada página con carta: public/cartas/<write-up>/compartir-<idioma>.jpg en los
// write-ups y public/hechizos/<entrada>/compartir-<idioma>.jpg en el blog.
// Y las de las listas, con las tres últimas: lista-<idioma>.jpg en cada carpeta
// Y la de la colección, con el sobre abierto: public/coleccion/compartir-<idioma>.jpg
// Y la de /carta/: public/visitante/compartir-<idioma>.jpg
// Son las propias cartas de la página, así que hay que repetirlo si cambia. Con la web construida (npm run build):
//   npx astro preview &
//   node arte/compartir.mjs [voleur nopac coleccion …]
// Necesita Playwright (npm i -g playwright && npx playwright install chromium), que no va en package.json.
import { createRequire } from 'node:module';
import { existsSync, readdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { join, resolve } from 'node:path';

const RAIZ = resolve(import.meta.dirname, '..');
const { chromium } = createRequire(join(execSync('npm root -g', { encoding: 'utf8' }).trim(), 'x.js'))('playwright');
const WEB = process.env.WEB ?? 'http://localhost:4321';
// Cada serie: su carpeta en public, su sección de la web, los dos tonos del fondo y el texto de la lista
const SERIES = [
  { carpeta: 'cartas', seccion: 'writeups', tonos: ['#7a1a24', '#2a1015'], titulo: 'Write-ups', es: 'Máquinas retiradas, de la enumeración a root.', en: 'Retired machines, from enumeration to root.' },
  { carpeta: 'hechizos', seccion: 'blog', tonos: ['#2b4a86', '#141d30'], titulo: 'Blog', es: 'Técnicas y apuntes de seguridad ofensiva.', en: 'Offensive security techniques and notes.' },
];
const pedidas = process.argv.slice(2);
const cartasDe = (carpeta) =>
  readdirSync(join(RAIZ, 'public', carpeta), { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(join(RAIZ, 'public', carpeta, d.name, 'fondo.webp')))
    .map((d) => d.name)
    .filter((n) => !pedidas.length || pedidas.includes(n));

const navegador = await chromium.launch();
const pagina = await navegador.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' });
for (const { carpeta, seccion, tonos } of SERIES) for (const m of cartasDe(carpeta)) {
  for (const idioma of ['es', 'en']) {
    const r = await pagina.goto(`${WEB}${idioma === 'en' ? '/en' : ''}/${seccion}/${m}/`);
    if (!r?.ok()) {
      console.log(`${m}: no está en «${idioma}»`);
      continue;
    }
    const frase = await pagina.locator('.carta').getAttribute('data-frase');
    await pagina.evaluate(({ frase, idioma, tonos }) => {
      const carta = document.querySelector('.carta');
      const nombre = carta.querySelector('.nombre').textContent;
      const plataforma = carta.querySelector('.linea span').textContent.split(',')[0];
      // De un write-up se dice de dónde es la máquina; de un hechizo, de qué clase es
      const clase = carta.querySelector('.clase')?.textContent;
      document.body.innerHTML = `<style>
        body{width:1200px;height:630px;min-height:0;overflow:hidden;position:relative;background:linear-gradient(90deg,#0c0c0eb0,transparent 60%),radial-gradient(ellipse 48% 75% at 76% 50%,${tonos[0]},${tonos[1]} 55%,#121316)}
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
      uno.textContent = clase ? `${clase}.` : idioma === 'en' ? `${plataforma} write-up.` : `Write-up de ${plataforma}.`;
      dos.textContent = frase;
      document.body.append(carta);
    }, { frase, idioma, tonos });
    await pagina.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())]));
    await pagina.waitForTimeout(300);
    await pagina.screenshot({ path: join(RAIZ, `public/${carpeta}/${m}/compartir-${idioma}.jpg`), type: 'jpeg', quality: 88 });
    console.log(`${m} (${idioma})`);
  }
}
for (const { carpeta, seccion, tonos, titulo, ...texto } of SERIES) for (const idioma of ['es', 'en']) {
  await pagina.goto(`${WEB}${idioma === 'en' ? '/en' : ''}/${seccion}/`);
  await pagina.evaluate(({ tonos, titulo, texto }) => {
    const cartas = [...document.querySelectorAll('.carta')].slice(0, 3);
    document.body.innerHTML = `<style>
      body{width:1200px;height:630px;min-height:0;overflow:hidden;position:relative;background:linear-gradient(90deg,#0c0c0eb0,transparent 55%),radial-gradient(ellipse 55% 80% at 70% 52%,${tonos[0]},${tonos[1]} 55%,#121316)}
      .carta{--w:306px!important;position:absolute!important;left:655px;top:88px;margin:0!important;transform-origin:50% 130%;--luz:.4!important;filter:drop-shadow(0 12px 26px #000b)}
      .carta .sombra{display:none}
      .carta:nth-of-type(2){z-index:3}
      .carta:nth-of-type(3){transform:translate(-152px,24px) rotate(-9deg)}
      .carta:nth-of-type(4){transform:translate(152px,24px) rotate(9deg)}
      .t{position:absolute;left:64px;top:0;height:630px;width:400px;display:flex;flex-direction:column;justify-content:center;z-index:5}
      .t b{font:800 60px/1 var(--font-titular);font-stretch:125%;letter-spacing:-.04em;margin-left:-3px;white-space:nowrap}
      .t p{font-size:30px;line-height:1.35;margin:20px 0 0;max-width:345px;color:#d5d9e2}
      .t small{position:absolute;bottom:50px;font-size:27px;font-weight:600}
    </style><div class="t"><b>${titulo}</b><p></p><small>alexherv.com</small></div>`;
    document.querySelector('.t p').textContent = texto;
    document.body.append(...cartas);
  }, { tonos, titulo, texto: texto[idioma] });
  await pagina.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())]));
  await pagina.waitForTimeout(300);
  await pagina.screenshot({ path: join(RAIZ, `public/${carpeta}/lista-${idioma}.jpg`), type: 'jpeg', quality: 88 });
  console.log(`lista de ${seccion} (${idioma})`);
}
for (const idioma of ['es', 'en']) {
  await pagina.goto(`${WEB}${idioma === 'en' ? '/en/collection' : '/coleccion'}/`);
  await pagina.evaluate((idioma) => {
    const total = document.querySelectorAll('.carta').length;
    // De los tres tipos, con la holográfica en el centro
    const cartas = ['voleur', 'dpapi-offline', 'ejpt', 'forest', 'exchange-ad'].map((n) => document.querySelector(`#carta-${n} .carta`)).filter(Boolean);
    for (const i of cartas.flatMap((c) => [...c.querySelectorAll('img')])) i.loading = 'eager';
    document.documentElement.style.overflow = 'hidden';
    document.body.innerHTML = `<style>
      body{width:1200px;height:630px;min-height:0;overflow:hidden;position:relative;background:linear-gradient(90deg,#0c0c0eb0,transparent 55%),radial-gradient(ellipse 50% 80% at 68% 50%,#7a1a24,#2a1015 55%,#121316)}
      .carta{--w:250px!important;position:absolute!important;left:690px;top:42px;transform-origin:50% 145%;--luz:.4!important;filter:drop-shadow(0 10px 22px #000b)}
      .carta .sombra{display:none}
      .sobre-og{position:absolute;left:645px;top:300px;width:340px;height:544px;z-index:9;background:url(/coleccion/sobre.webp) 0 0/100% 100%;clip-path:polygon(0 35px,12% 33px,25% 36px,41% 33px,58% 36px,74% 34px,88% 36px,100% 34px,100% 100%,0 100%);filter:drop-shadow(0 -4px 30px #e5484d)}
      .t{position:absolute;left:64px;top:0;height:630px;width:430px;display:flex;flex-direction:column;justify-content:center;z-index:5}
      .t b{font:800 66px/1 var(--font-titular);font-stretch:125%;letter-spacing:-.04em;margin-left:-3px;white-space:nowrap}
      .t p{font-size:30px;line-height:1.35;margin:20px 0 0;max-width:330px;color:#d5d9e2}
      .t small{position:absolute;bottom:50px;font-size:27px;font-weight:600}
    </style><div class="t"><b></b><p></p><small>alexherv.com</small></div>`;
    document.querySelector('.t b').textContent = idioma === 'en' ? 'Collection' : 'Colección';
    document.querySelector('.t p').textContent = idioma === 'en' ? `${total} cards in a pack: machines, techniques and certifications.` : `${total} cartas en un sobre: máquinas, técnicas y certificaciones.`;
    cartas.forEach((c, i) => {
      const k = i - (cartas.length - 1) / 2;
      c.style.transform = `rotate(${k * 9}deg)`;
      c.style.zIndex = 5 - Math.abs(k);
      document.body.append(c);
    });
    document.body.append(Object.assign(document.createElement('div'), { className: 'sobre-og' }));
  }, idioma);
  await pagina.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())]));
  await pagina.waitForTimeout(400);
  await pagina.screenshot({ path: join(RAIZ, `public/coleccion/compartir-${idioma}.jpg`), type: 'jpeg', quality: 88 });
  console.log(`colección (${idioma})`);
}
// La de /carta/: tres cartas de muestra, hechas con la propia página
for (const idioma of ['es', 'en']) {
  await pagina.goto(`${WEB}${idioma === 'en' ? '/en/card' : '/carta'}/`);
  await pagina.evaluate(() => document.fonts.ready);
  const cartas = [];
  for (const [alias, oficio, rango] of [['n0x', 'defensa', 2], ['zer0c00l', 'directorio', 3], ['ada', 'curiosidad', 0]]) {
    await pagina.fill('#alias', alias);
    await pagina.check(`[value=${oficio}]`, { force: true });
    await pagina.check(`[name=rango][value="${rango}"]`, { force: true });
    await pagina.waitForFunction((o) => document.querySelector('#carta .figura').src.includes(o), oficio);
    cartas.push(await pagina.evaluate(() => document.querySelector('#carta').outerHTML));
  }
  await pagina.evaluate(({ cartas, idioma }) => {
    document.documentElement.style.overflow = 'hidden';
    document.body.innerHTML = `<style>
      body{width:1200px;height:630px;min-height:0;overflow:hidden;position:relative;background:linear-gradient(90deg,#0c0c0eb0,transparent 55%),radial-gradient(ellipse 55% 80% at 70% 52%,#5a1a22,#241418 55%,#121316)}
      .carta{--w:320px!important;position:absolute!important;left:648px;top:80px;transform-origin:50% 130%;--luz:.4!important;filter:drop-shadow(0 12px 26px #000b)}
      .carta .sombra{display:none}
      .carta:nth-of-type(2){transform:translate(-150px,24px) rotate(-9deg)}
      .carta:nth-of-type(3){z-index:3}
      .carta:nth-of-type(4){transform:translate(150px,24px) rotate(9deg)}
      .t{position:absolute;left:64px;top:0;height:630px;width:400px;display:flex;flex-direction:column;justify-content:center;z-index:5}
      .t b{font:800 68px/1 var(--font-titular);font-stretch:125%;letter-spacing:-.04em;margin-left:-3px}
      .t p{font-size:30px;line-height:1.35;margin:20px 0 0;max-width:330px;color:#d5d9e2}
      .t small{position:absolute;bottom:50px;font-size:27px;font-weight:600}
    </style><div class="t"><b>${idioma === 'en' ? 'Make your card' : 'Crea tu carta'}</b><p>${idioma === 'en' ? 'Your alias, your specialty and your own seal.' : 'Tu alias, tu especialidad y tu propio sello.'}</p><small>alexherv.com</small></div>${cartas.join('')}`;
  }, { cartas, idioma });
  await pagina.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())]));
  await pagina.waitForTimeout(400);
  await pagina.screenshot({ path: join(RAIZ, `public/visitante/compartir-${idioma}.jpg`), type: 'jpeg', quality: 88 });
  console.log(`carta (${idioma})`);
}
await navegador.close();
