// La carta del visitante (/carta/): lo que se escribe y se elige sale en la carta al momento, y se descarga como imagen.
// No se envía ni se guarda nada: si eso cambia, hay que cambiar la página de privacidad (/privacidad/#carta).
import { codigo, sello } from './sello';

interface Oficio {
  id: string;
  tono: string;
  nombre: string;
  escena: string;
  icono: string;
  golpes: { nombre: string; texto: string }[];
}
const $ = <T extends Element>(s: string) => document.querySelector<T>(s)!;
const en = document.documentElement.lang === 'en';
const taller = $<HTMLElement>('#taller');
const oficios: Oficio[] = JSON.parse(taller.dataset.especialidades!);
const rangos: string[] = JSON.parse(taller.dataset.rangos!);
const anonimo = taller.dataset.anonimo!;
const datos = $<HTMLFormElement>('#datos');
const campo = $<HTMLInputElement>('#alias');
const carta = $<HTMLElement>('#carta');
const titular = $<HTMLElement>('[data-titulo]');
const aviso = $<HTMLElement>('#aviso');
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ENLACE = en ? 'https://alexherv.com/en/card/' : 'https://alexherv.com/carta/';
const T = en
  ? {
      etiqueta: (a: string, o: Oficio, r: string) => `${a}'s card, ${r}, ${o.nombre}: a hooded figure holding ${o.escena}. Press to turn it over`,
      preparando: 'Drawing your card…',
      descargada: 'Card downloaded. If you post it, add the link so others can make theirs.',
      copiado: 'Link copied',
      sinCopiar: `Could not copy it. The link is ${ENLACE}`,
      error: 'Could not create the image. Reload the page and try again.',
      texto: 'This is my card. Make yours:',
      pie: 'Make yours at alexherv.com/en/card',
      en: 'alexherv.com/en/card',
      fichero: 'card',
    }
  : {
      etiqueta: (a: string, o: Oficio, r: string) => `Carta de ${a}, ${r}, ${o.nombre}: una figura encapuchada que sostiene ${o.escena}. Pulsa para darle la vuelta`,
      preparando: 'Dibujando tu carta…',
      descargada: 'Carta descargada. Si la publicas, pon el enlace para que otros hagan la suya.',
      copiado: 'Enlace copiado',
      sinCopiar: `No se ha podido copiar. El enlace es ${ENLACE}`,
      error: 'No se ha podido crear la imagen. Recarga la página y prueba otra vez.',
      texto: 'Esta es mi carta. Haz la tuya:',
      pie: 'Haz la tuya en alexherv.com/carta',
      en: 'alexherv.com/carta',
      fichero: 'carta',
    };

// Fuera los caracteres de control y los que cambian la dirección del texto o no se ven
const limpiar = (s: string) => s.normalize('NFC').replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim();
const alias = () => limpiar(campo.value) || anonimo;
const elegido = (nombre: string) => (datos.elements.namedItem(nombre) as RadioNodeList).value;
const oficio = () => oficios.find((o) => o.id === elegido('especialidad')) ?? oficios[0];
const rango = () => Number(elegido('rango')) || 0;

// ── Las imágenes, una sola vez cada una ───────────────────────────────────────
const pedidas = new Map<string, Promise<HTMLImageElement>>();
function imagen(nombre: string) {
  let p = pedidas.get(nombre);
  if (!p) {
    const i = new Image();
    i.src = `/visitante/${nombre}.webp`;
    p = i.decode().then(() => i);
    // Si falla, la próxima vez se vuelve a pedir
    p.catch(() => pedidas.delete(nombre));
    pedidas.set(nombre, p);
  }
  return p;
}
const capas = (o: Oficio) => Promise.all([imagen(`fondo-${o.tono}`), imagen(o.id)]);

// ── La carta de la página ─────────────────────────────────────────────────────
const LETRA = '"Archivo Variable", system-ui, sans-serif';
const regla = document.createElement('canvas').getContext('2d')!;
// El tamaño con el que el alias cabe en «ancho», en centésimas del ancho de la carta
function tamano(texto: string, ancho: number, maximo = 8.6) {
  regla.font = `800 expanded 100px ${LETRA}`;
  const mide = regla.measureText(texto).width / 100 - 0.035 * [...texto].length;
  return Math.min(maximo, ancho / mide);
}
const hueco = () => {
  regla.font = '600 100px "Atkinson Hyperlegible Next Variable", sans-serif';
  // Lo que deja el rango, que va a la derecha (los rombos ocupan 15)
  return 86 - 3 - Math.max(15, (regla.measureText(rangos[rango()]).width / 100) * 3.7);
};

function escribir() {
  const a = alias(), r = rango(), o = oficio();
  carta.querySelector('.nombre')!.textContent = a;
  carta.querySelector('.firma strong')!.textContent = a;
  carta.querySelector('.firma code')!.textContent = codigo(a);
  carta.querySelector<HTMLElement>('.nombre')!.style.setProperty('--n', tamano(a, hueco()).toFixed(2));
  carta.querySelector<HTMLElement>('.firma strong')!.style.setProperty('--n', tamano(a, 80, 11).toFixed(2));
  carta.querySelector('.rango')!.textContent = rangos[r];
  carta.querySelectorAll('.rombos i').forEach((i, n) => i.classList.toggle('si', n <= r));
  const d = sello(a);
  carta.querySelector('.sello path')!.setAttribute('d', d);
  $('.aura path').setAttribute('d', d);
  carta.querySelector('.giro')!.setAttribute('aria-label', T.etiqueta(a, o, rangos[r]));
  // Las partículas del título escriben el alias
  const suyo = limpiar(campo.value);
  if (suyo) titular.dataset.consulta = suyo;
  else delete titular.dataset.consulta;
  aviso.textContent = '';
}

let puesto = '';
async function vestir(girar: boolean) {
  const o = oficio();
  if (o.id === puesto) return;
  puesto = o.id;
  try {
    await capas(o);
  } catch {
    /* sin la ilustración nueva, al menos el texto */
  }
  // Mientras llegaba se ha elegido otra
  if (oficio().id !== o.id) return;
  const cambiar = () => {
    if (oficio().id !== o.id) return;
    taller.dataset.tono = carta.dataset.tono = o.tono;
    carta.querySelector<HTMLImageElement>('.fondo')!.src = `/visitante/fondo-${o.tono}.webp`;
    carta.querySelector<HTMLImageElement>('.figura')!.src = `/visitante/${o.id}.webp`;
    carta.querySelectorAll('.golpe').forEach((g, i) => {
      g.querySelector('path')!.setAttribute('d', o.icono);
      g.querySelector('b')!.textContent = o.golpes[i].nombre;
      g.querySelector('b + span')!.textContent = o.golpes[i].texto;
    });
    carta.querySelector('.oficio')!.textContent = o.nombre;
    escribir();
  };
  if (!girar || quieto) {
    cambiar();
    carta.dispatchEvent(new Event('voltear'));
    return;
  }
  // El cambio, mientras enseña el dorso
  carta.dataset.tono = o.tono;
  carta.dispatchEvent(new Event('voltear'));
  setTimeout(cambiar, 120);
}

campo.addEventListener('input', escribir);
datos.addEventListener('submit', (e) => {
  e.preventDefault();
  campo.blur();
});
// Los botones de opción están fuera del <form>, unidos con «form»: sus eventos no pasan por él
taller.addEventListener('change', (e) => {
  const { name } = e.target as HTMLInputElement;
  if (name === 'especialidad') vestir(true);
  if (name === 'rango') escribir();
});
// Pasar por encima de una especialidad va pidiendo su ilustración
taller.addEventListener('pointerover', (e) => {
  const id = (e.target as Element).closest('.oficios label')?.querySelector('input')?.value, o = oficios.find((x) => x.id === id);
  if (o) capas(o).catch(() => {});
});

// Al volver o recargar, el navegador puede conservar lo elegido. La medida del alias necesita la letra
const letras = Promise.all([
  document.fonts.load(`800 expanded 40px ${LETRA}`, 'Aa'),
  ...['400', '600', '700'].map((p) => document.fonts.load(`${p} 40px "Atkinson Hyperlegible Next Variable"`, 'Aa')),
]).catch(() => {});
taller.dataset.tono = carta.dataset.tono;
escribir();
letras.then(escribir);
if (oficio().id !== oficios[0].id) vestir(false);
else puesto = oficios[0].id;
addEventListener('pageshow', () => {
  escribir();
  vestir(false);
});

// ── La imagen: la misma carta dibujada en un lienzo de 1080 × 1350, lo que mejor se ve en LinkedIn e Instagram ───
const TONOS: Record<string, { tono: string; vivo: string; halo: string }> = Object.fromEntries(
  ['brasa', 'hielo', 'vela'].map((t) => {
    const e = document.createElement('i');
    e.dataset.tono = t;
    taller.append(e);
    const c = getComputedStyle(e), v = (n: string) => c.getPropertyValue(n).trim();
    const r = { tono: v('--tono'), vivo: v('--vivo'), halo: v('--halo') };
    e.remove();
    return [t, r];
  }),
);

async function dibujar() {
  const o = oficio(), a = alias(), r = rango();
  const [[fondo, figura]] = await Promise.all([capas(o), letras]);
  const { tono, vivo, halo } = TONOS[o.tono];
  const W = 1080, H = 1350, w = 822, h = (w * 88) / 63, u = w / 100, X = (W - w) / 2, Y = 58;
  const lienzo = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const g = lienzo.getContext('2d')!;
  const sans = (peso: number, tam: number) => (g.font = `${peso} ${tam}px "Atkinson Hyperlegible Next Variable", sans-serif`);
  const titulo = (tam: number) => (g.font = `800 expanded ${tam}px ${LETRA}`);
  // Con las letras juntas, como en la página, también donde el lienzo no sabe hacerlo solo
  const junto = (texto: string, x: number, y: number, tam: number) => {
    titulo(tam);
    if ('letterSpacing' in g) {
      g.letterSpacing = `${-0.035 * tam}px`;
      g.fillText(texto, x, y);
      g.letterSpacing = '0px';
    } else (g as CanvasRenderingContext2D).fillText(texto, x, y, (g as CanvasRenderingContext2D).measureText(texto).width * 0.96);
  };
  const degradado = (d: CanvasGradient, ...pasos: [number, string][]) => {
    for (const [p, c] of pasos) d.addColorStop(p, c);
    return d;
  };

  // El fondo, con el sello del alias
  g.fillStyle = '#121316';
  g.fillRect(0, 0, W, H);
  g.fillStyle = degradado(g.createRadialGradient(W / 2, H * 0.45, 0, W / 2, H * 0.45, H * 0.72), [0, halo], [0.55, `${halo}66`], [1, `${halo}00`]);
  g.fillRect(0, 0, W, H);
  const marca = new Path2D(sello(a));
  g.save();
  g.translate(W / 2 - 760, H * 0.45 - 760);
  g.scale(15.2, 15.2);
  g.strokeStyle = tono;
  g.globalAlpha = 0.3;
  g.lineWidth = 0.2;
  g.stroke(marca);
  g.restore();

  // La carta
  const contorno = (m: number) => {
    g.beginPath();
    g.roundRect(X + m, Y + m, w - 2 * m, h - 2 * m, 5 * u - m);
  };
  g.save();
  g.shadowColor = '#000c';
  g.shadowBlur = 60;
  g.shadowOffsetY = 18;
  g.fillStyle = '#0b0b0d';
  contorno(0);
  g.fill();
  g.restore();
  g.save();
  contorno(0);
  g.clip();
  for (const i of [fondo, figura]) g.drawImage(i, X - 0.032 * w, Y - 0.052 * h, 1.064 * w, 1.064 * h);
  g.globalCompositeOperation = 'screen';
  g.fillStyle = degradado(g.createLinearGradient(X, Y, X + w, Y + h * 0.62), [0.25, '#ffffff00'], [0.47, '#ffffff17'], [0.53, '#ffffff05'], [0.62, '#ffffff00']);
  g.fillRect(X, Y, w, h);
  g.globalCompositeOperation = 'source-over';
  g.fillStyle = degradado(g.createLinearGradient(0, Y, 0, Y + h), [0, '#0b0b0dd9'], [0.19, '#0b0b0d00'], [0.58, '#0c0c0e00'], [0.75, '#0c0c0ee0'], [1, '#0c0c0ef7']);
  g.fillRect(X, Y, w, h);
  // El marco: acero, con el filo que coge la luz arriba a la izquierda
  g.lineWidth = 2.5 * u;
  g.strokeStyle = '#17181c';
  contorno(1.25 * u);
  g.stroke();
  const luz = g.createRadialGradient(X + w * 0.28, Y + h * 0.08, 0, X + w * 0.28, Y + h * 0.08, w * 0.85);
  g.strokeStyle = degradado(luz, [0, '#fff'], [0.14, '#c3c8d2'], [0.45, `${vivo}80`], [1, '#4b4e5700']);
  g.globalAlpha = 0.75;
  g.stroke();
  g.globalAlpha = 1;
  g.lineWidth = 0.3 * u;
  g.strokeStyle = '#4b4e57';
  contorno(2.65 * u);
  g.stroke();

  // Arriba: el alias y el rango
  g.textBaseline = 'alphabetic';
  g.fillStyle = '#fff';
  g.shadowColor = '#000';
  g.shadowBlur = 4 * u;
  const n = tamano(a, hueco()) * u;
  junto(a, X + 7 * u, Y + 5.6 * u + n * 0.86, n);
  g.textAlign = 'right';
  sans(600, 3.7 * u);
  g.fillText(rangos[r], X + 93 * u, Y + 9.8 * u);
  g.shadowBlur = 0;
  rangos.forEach((_, i) => {
    const si = i <= r, x = X + 93 * u - 1.25 * u - (rangos.length - 1 - i) * 3.8 * u, y = Y + 13.6 * u;
    g.save();
    g.translate(x, y);
    g.rotate(Math.PI / 4);
    g.lineWidth = 0.35 * u;
    g.strokeStyle = si ? tono : '#c3c8d2';
    if (si) {
      g.shadowColor = vivo;
      g.shadowBlur = 2 * u;
      g.fillStyle = vivo;
      g.fillRect(-1.1 * u, -1.1 * u, 2.2 * u, 2.2 * u);
      g.shadowBlur = 0;
    }
    g.strokeRect(-1.1 * u, -1.1 * u, 2.2 * u, 2.2 * u);
    g.restore();
  });

  // Abajo: las dos habilidades y la línea del pie
  const raya = (y: number, c: string) => {
    g.fillStyle = c;
    g.fillRect(X + 7 * u, y, 86 * u, 1.5);
  };
  const icono = new Path2D(o.icono);
  const base = Y + h - 4.7 * u;
  g.textAlign = 'left';
  sans(400, 3.1 * u);
  g.fillStyle = '#d5d9e2';
  g.fillText(o.nombre, X + 7 * u, base - 1.1 * u);
  g.textAlign = 'right';
  g.fillText(T.en, X + 93 * u, base - 1.1 * u);
  g.textAlign = 'left';
  raya(base - 5.6 * u, '#ffffff59');
  o.golpes.forEach((golpe, i) => {
    const arriba = base - 5.6 * u - (2 - i) * 12.2 * u;
    if (i) raya(arriba, '#ffffff2e');
    g.save();
    g.translate(X + 7 * u, arriba + 2.6 * u);
    g.scale((7 * u) / 24, (7 * u) / 24);
    g.lineWidth = 1.7;
    g.lineCap = g.lineJoin = 'round';
    g.strokeStyle = tono;
    g.stroke(icono);
    g.restore();
    g.fillStyle = '#fff';
    sans(700, 4.3 * u);
    g.fillText(golpe.nombre, X + 16.6 * u, arriba + 5.5 * u);
    g.fillStyle = '#d5d9e2';
    sans(400, 3.35 * u);
    g.fillText(golpe.texto, X + 16.6 * u, arriba + 10 * u);
  });
  g.restore();

  // El enlace, debajo
  g.textAlign = 'center';
  g.fillStyle = '#fff';
  sans(600, 36);
  g.fillText(T.pie, W / 2, H - 58);

  const blob = await new Promise<Blob | null>((si) => lienzo.toBlob(si, 'image/png'));
  if (!blob) throw new Error('sin imagen');
  const parte = a.normalize('NFD').replace(/[^\w-]+/g, '').toLowerCase();
  return new File([blob], `${T.fichero}${parte ? `-${parte}` : ''}.png`, { type: 'image/png' });
}

// ── Descargar y compartir ─────────────────────────────────────────────────────
const descargar = $<HTMLButtonElement>('#descargar'), compartir = $<HTMLButtonElement>('#compartir'), copiar = $<HTMLButtonElement>('#copiar');
async function conImagen(boton: HTMLButtonElement, hacer: (f: File) => unknown) {
  boton.disabled = true;
  aviso.textContent = T.preparando;
  try {
    await hacer(await dibujar());
  } catch (e) {
    // Cerrar el menú de compartir no es un fallo
    aviso.textContent = (e as Error).name === 'AbortError' ? '' : T.error;
  }
  boton.disabled = false;
}
descargar.addEventListener('click', () =>
  conImagen(descargar, (f) => {
    const url = URL.createObjectURL(f);
    Object.assign(document.createElement('a'), { href: url, download: f.name }).click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    aviso.textContent = T.descargada;
  }),
);
// Compartir la imagen de una vez, donde se puede (casi todos los móviles)
if (navigator.canShare?.({ files: [new File([''], 'x.png', { type: 'image/png' })] })) {
  compartir.hidden = false;
  compartir.addEventListener('click', () =>
    conImagen(compartir, async (f) => {
      await navigator.share({ files: [f], text: `${T.texto} ${ENLACE}` });
      aviso.textContent = '';
    }),
  );
}
copiar.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(ENLACE);
    aviso.textContent = T.copiado;
  } catch {
    aviso.textContent = T.sinCopiar;
  }
});
