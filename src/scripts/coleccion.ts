// El álbum de /coleccion/: el sobre que se rasga, las cartas que salen volando hasta su hueco, los filtros y la carta de cerca.
// La carta que se ve de cerca es la misma del álbum, cambiada de sitio: por eso se inclina y se gira igual (carta.ts).
import { ligero, resolucion } from './ritmo';

const raiz = document.documentElement;
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
const pagina = $('.coleccion');
const album = $('#album');
const mandos = $('.mandos');
const huecos = [...album.children] as HTMLLIElement[];
const cartaDe = (li: HTMLElement) => li.querySelector<HTMLElement>('.vuelo .carta')!;
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));
const visibles = () => huecos.filter((li) => !li.hidden);

// Lo que se recuerda al ir a una página y volver: si está abierto, el filtro (?tipo=) y la carta de cerca (#carta-…)
function recordar({ abierto = true, carta = '' } = {}) {
  const url = new URL(location.href);
  if (tipo && abierto) url.searchParams.set('tipo', tipo);
  else url.searchParams.delete('tipo');
  url.hash = carta;
  history.replaceState(abierto ? { album: true } : null, '', url);
}

// ── El sobre ──────────────────────────────────────────────────────────────────
const sobre = $<HTMLButtonElement>('#sobre');
const lienzo = sobre.querySelector('canvas')!;
const g = lienzo.getContext('2d')!;
const papel = new Image();
// La tira de arriba, la que se arranca, en anchos del sobre. El corte no es recto: DIENTES es lo que se desvía en cada punto
const ALTO_TIRA = 0.103;
const TROZOS = 44;
const DIENTES = Array.from({ length: TROZOS + 1 }, () => (Math.random() - 0.5) * 0.011);
const corte = (i: number) => ALTO_TIRA + DIENTES[i];

let roto = 0; // de 0 a 1, por dónde va el corte
let lado = 1; // hacia dónde se tira: 1 a la derecha, −1 a la izquierda
let tira: { x: number; y: number; a: number; vx: number; vy: number; va: number; vida: number } | null = null;
let luzBoca = 0;
let sucio = true;
let ocupado = false;
let cuadro = 0, antes = 0, aLaVista = false;
const chispas: { x: number; y: number; vx: number; vy: number; vida: number; r: number }[] = [];
const raton = { x: 0, y: 0, encima: false };
const giro = { x: 0, y: 0 };

const ancho = () => sobre.offsetWidth;
function medir() {
  const p = resolucion();
  lienzo.width = Math.round(ancho() * 2.4 * p);
  lienzo.height = Math.round(ancho() * 1.6 * 1.75 * p);
  sucio = true;
}

function chispear(x: number, y: number, n: number, fuerza = 1) {
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4, v = (0.3 + Math.random() * 1.1) * fuerza;
    chispas.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vida: 1, r: 0.004 + Math.random() * 0.009 });
  }
}

// Un trozo de la tira, de la imagen a donde esté el origen
function trozo(i: number, x: number) {
  const w = papel.naturalWidth, h = papel.naturalHeight / 1.6, de = i / TROZOS, an = 1 / TROZOS, al = (corte(i) + corte(i + 1)) / 2;
  g.drawImage(papel, de * w, 0, an * w, al * h, x - 0.004, -al, an + 0.008, al);
}

function pintar() {
  const u = lienzo.width / 2.4;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, lienzo.width, lienzo.height);
  if (!papel.naturalWidth) return;
  // Origen en la esquina de arriba del sobre y unidades de su ancho; al tirar hacia la izquierda, en espejo
  const base = () => g.setTransform(u * lado, 0, 0, u, u * (lado > 0 ? 0.7 : 1.7), u * 0.8);
  const imagen = () => {
    // El dibujo no se refleja: solo el corte
    if (lado < 0) g.transform(-1, 0, 0, 1, 1, 0);
    g.drawImage(papel, 0, 0, 1, 1.6);
  };
  const hasta = roto * TROZOS, entero = Math.ceil(hasta);

  // El cuerpo, por debajo del corte, y la tira todavía pegada
  base();
  g.save();
  g.beginPath();
  g.moveTo(-0.01, 1.7);
  if (roto > 0) for (let i = 0; i <= Math.min(TROZOS, entero); i++) g.lineTo(i ? i / TROZOS : -0.01, corte(i));
  if (roto < 1) {
    g.lineTo(entero / TROZOS, -0.1);
    g.lineTo(1.01, -0.1);
  } else g.lineTo(1.01, corte(TROZOS));
  g.lineTo(1.01, 1.7);
  g.closePath();
  g.clip();
  imagen();
  g.restore();

  // El borde rasgado: al rojo donde acaba de pasar el corte y papel claro donde ya se ha enfriado
  if (roto > 0) {
    g.lineCap = 'round';
    for (let i = 0; i < Math.min(TROZOS, entero); i++) {
      const calor = Math.max(luzBoca, 1 - (hasta - i) / 16);
      base();
      g.beginPath();
      g.moveTo(i / TROZOS, corte(i));
      g.lineTo((i + 1) / TROZOS, corte(i + 1));
      g.lineWidth = 0.006 + calor * 0.006;
      g.strokeStyle = calor > 0 ? `rgb(255 ${Math.round(70 + 150 * calor)} ${Math.round(75 + 110 * calor)})` : '#c3c8d2';
      g.stroke();
    }
  }

  // La tira levantada se enrosca hacia arriba desde el corte; al soltarse, se va dando vueltas
  if (roto > 0 && (roto < 1 || tira)) {
    base();
    g.globalAlpha = tira ? Math.max(0, Math.min(1, tira.vida * 1.6)) : 1;
    if (tira) {
      g.translate(0.5 + tira.x, tira.y);
      g.rotate(tira.a);
      g.translate(-0.5, 0);
    }
    g.translate(roto, ALTO_TIRA);
    const paso = 1 / TROZOS, curva = (tira ? 1.5 : 2.3) * paso;
    for (let i = entero - 1; i >= 0; i--) {
      g.rotate(curva);
      trozo(lado > 0 ? i : TROZOS - 1 - i, -paso);
      g.translate(-paso, 0);
    }
    g.globalAlpha = 1;
  }

  base();
  g.globalCompositeOperation = 'lighter';
  if (luzBoca > 0.01) {
    g.save();
    g.translate(0.5, ALTO_TIRA);
    g.scale(1, 0.62);
    const d = g.createRadialGradient(0, 0, 0, 0, 0, 0.72);
    d.addColorStop(0, `rgb(255 190 180 / ${0.75 * luzBoca})`);
    d.addColorStop(0.25, `rgb(229 72 77 / ${0.42 * luzBoca})`);
    d.addColorStop(1, 'rgb(229 40 45 / 0)');
    g.fillStyle = d;
    g.fillRect(-0.72, -0.72, 1.44, 1.44);
    g.restore();
  }
  for (const c of chispas) {
    g.fillStyle = `rgb(255 ${Math.round(90 + 130 * c.vida)} ${Math.round(80 + 100 * c.vida)} / ${c.vida})`;
    g.beginPath();
    g.arc(c.x, c.y, c.r * (0.4 + 0.6 * c.vida), 0, 7);
    g.fill();
  }
  g.globalCompositeOperation = 'source-over';
}

function mover(t: number) {
  const cerrado = !raiz.classList.contains('album-abierto');
  cuadro = aLaVista && cerrado ? requestAnimationFrame(mover) : 0;
  const ms = t - antes;
  if (ligero() && !ocupado && !roto && ms < 30) return;
  antes = t;
  const dt = Math.min(ms, 40) / 1000, k = 1 - Math.exp(-dt * 7);
  // Se mece solo; con el puntero encima, lo sigue
  const tx = ocupado ? 0 : raton.encima ? raton.x * 30 : Math.sin(t * 0.0009) * 13;
  const ty = ocupado ? 0 : raton.encima ? raton.y * -20 : Math.sin(t * 0.0007 + 1) * 5;
  giro.x += (tx - giro.x) * k;
  giro.y += (ty - giro.y) * k;
  sobre.style.setProperty('--ry', giro.x.toFixed(2));
  sobre.style.setProperty('--rx', giro.y.toFixed(2));
  sobre.style.setProperty('--alto', (ocupado ? 0 : Math.sin(t * 0.0012) * 5).toFixed(2));

  if (tira) {
    tira.vy += dt * 3.4;
    tira.x += tira.vx * dt;
    tira.y += tira.vy * dt;
    tira.a += tira.va * dt;
    tira.vida -= dt * 1.1;
    if (tira.vida <= 0) tira = null;
    sucio = true;
  }
  for (const c of chispas) {
    c.vy += dt * 1.5;
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.vida -= dt * 1.5;
  }
  if (chispas.length) {
    for (let i = chispas.length - 1; i >= 0; i--) if (chispas[i].vida <= 0) chispas.splice(i, 1);
    sucio = true;
  }
  if (sucio) pintar();
  sucio = false;
}
function andar() {
  if (cuadro || !aLaVista || raiz.classList.contains('album-abierto')) return;
  antes = performance.now();
  cuadro = requestAnimationFrame(mover);
}

function rasgar(a: number) {
  const nuevo = Math.min(1, Math.max(0, a));
  if (nuevo > roto && nuevo < 1) chispear(nuevo, ALTO_TIRA, ligero() ? 1 : 3);
  roto = nuevo;
  sobre.classList.toggle('roto', roto > 0);
  sucio = true;
}
// De donde esté el corte hasta «a», en «ms» milisegundos
function animar(ms: number, paso: (k: number) => void) {
  return new Promise<void>((listo) => {
    const inicio = performance.now();
    const cada = () => {
      const k = Math.min(1, (performance.now() - inicio) / ms);
      paso(k);
      if (k < 1) requestAnimationFrame(cada);
      else listo();
    };
    cada();
  });
}
const suave = (k: number) => k * k * (3 - 2 * k);
const cortarHasta = (a: number, ms: number) => {
  const de = roto;
  return animar(ms, (k) => rasgar(de + (a - de) * suave(k)));
};

// ── Del sobre al álbum ────────────────────────────────────────────────────────
const CADA = 75; // milisegundos entre carta y carta
const VUELO = 1500;
// El camino de una carta: sube por la boca del sobre, por detrás de él, y cae en su hueco por delante. Al revés, vuelve
function volar(li: HTMLElement, i: number, cuantas: number, vuelta = false) {
  const vuelo = li.querySelector<HTMLElement>('.vuelo')!, carta = cartaDe(li);
  const h = li.querySelector('.hueco')!.getBoundingClientRect(), s = sobre.getBoundingClientRect();
  const x = s.left + s.width / 2 - (h.left + h.width / 2), y = s.top + s.height * 0.53 - (h.top + h.height / 2);
  const e = (s.width * 0.84) / h.width;
  // En abanico: las primeras hacia un lado y las últimas hacia el otro
  const abanico = cuantas > 1 ? (i / (cuantas - 1)) * 2 - 1 : 0;
  const opciones: KeyframeAnimationOptions = {
    duration: vuelta ? VUELO * 0.6 : VUELO,
    delay: (vuelta ? (cuantas - 1 - i) * 0.5 : i) * CADA,
    fill: 'both',
    direction: vuelta ? 'reverse' : 'normal',
  };
  const animacion = vuelo.animate(
    [
      { transform: `translate(${x}px, ${y}px) scale(${e})`, zIndex: 1, easing: 'cubic-bezier(.3,0,.5,1)' },
      { transform: `translate(${x}px, ${y - s.width * 1.12}px) scale(${e}) rotate(${abanico * 5}deg)`, zIndex: 1, offset: 0.27, easing: 'cubic-bezier(.3,.2,.6,.8)' },
      { transform: `translate(${x * 0.72 + abanico * s.width * 0.9}px, ${y * 0.6 - s.width * 0.8}px) scale(${1 + (e - 1) * 0.8}) rotate(${abanico * 24}deg)`, zIndex: 5, offset: 0.5, easing: 'cubic-bezier(.45,0,.3,1)' },
      { transform: 'translate(0, 0) scale(1.1) rotate(0)', zIndex: 5, offset: 0.88, easing: 'ease-in' },
      { transform: 'none', zIndex: 5 },
    ],
    opciones,
  );
  carta.querySelector('.giro')!.animate(
    [{ transform: 'rotateY(180deg)' }, { transform: 'rotateY(180deg)', offset: 0.34, easing: 'cubic-bezier(.4,0,.3,1)' }, { transform: 'rotateY(0)', offset: 0.8 }, { transform: 'rotateY(0)' }],
    { ...opciones, fill: vuelta ? 'both' : 'backwards' },
  );
  return animacion;
}
const quitarVuelos = () => huecos.forEach((li) => li.querySelector('.vuelo')!.getAnimations({ subtree: true }).forEach((a) => a instanceof CSSAnimation || a instanceof CSSTransition || a.cancel()));
// Con las imágenes ya listas, para que ninguna carta salga vacía
const cargar = () => {
  const imagenes = [...album.querySelectorAll('img')];
  for (const i of imagenes) i.loading = 'eager';
  return Promise.race([Promise.allSettled(imagenes.map((i) => i.decode())), espera(1500)]);
};

function abierto() {
  raiz.classList.add('album-abierto');
  pagina.classList.remove('volando');
  recordar();
}

async function abrir() {
  if (ocupado) return;
  ocupado = true;
  const cargadas = cargar();
  mandos.scrollIntoView({ behavior: 'smooth', block: 'start' });
  await cortarHasta(1, 200 + 650 * (1 - roto));
  tira = { x: 0, y: 0, a: 0, vx: 0.75, vy: -1.5, va: 2.2, vida: 1 };
  chispear(1, ALTO_TIRA, 14, 1.4);
  await cargadas;
  const lista = visibles();
  pagina.classList.add('volando');
  const vuelos = lista.map((li, i) => volar(li, i, lista.length));
  const salen = lista.length * CADA + VUELO * 0.2;
  animar(salen, (k) => {
    luzBoca = Math.sin(Math.PI * Math.min(1, k * 1.02)) ** 0.5 || 0;
    if (Math.random() < 0.5) chispear(0.2 + Math.random() * 0.6, ALTO_TIRA, 1, 1.5);
    sucio = true;
  }).then(() => {
    luzBoca = 0;
    sobre.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(60%) rotate(-7deg) scale(.9)', opacity: 0 }], { duration: 550, easing: 'cubic-bezier(.5,0,.9,.6)', fill: 'forwards' });
  });
  await Promise.allSettled(vuelos.map((v) => v.finished));
  abierto();
  quitarVuelos();
  // Un destello recorre el álbum cuando ya están todas
  lista.forEach((li, i) =>
    cartaDe(li).querySelector('.brillo')!.animate([{ opacity: 0, backgroundPosition: '100% 0' }, { opacity: 1, offset: 0.4 }, { opacity: 0, backgroundPosition: '0% 0' }], { duration: 700, delay: i * 45 }),
  );
  $('#aviso').textContent = pagina.dataset.abierto!;
  album.focus({ preventScroll: true });
  ocupado = false;
}

async function guardar() {
  if (ocupado) return;
  ocupado = true;
  if (tipo) filtrar('', false);
  $('#aviso').textContent = '';
  const lista = visibles();
  mandos.scrollIntoView({ behavior: 'smooth', block: 'start' });
  rasgar(1);
  tira = null;
  pagina.classList.add('volando');
  raiz.classList.remove('album-abierto');
  sobre.getAnimations().forEach((a) => a.cancel());
  medir();
  pintar();
  aLaVista = true;
  andar();
  const vuelos = lista.map((li, i) => volar(li, i, lista.length, true));
  sobre.animate([{ transform: 'translateY(40%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 400, easing: 'ease-out' });
  await Promise.allSettled(vuelos.map((v) => v.finished));
  pagina.classList.remove('volando');
  quitarVuelos();
  await cortarHasta(0, 450);
  recordar({ abierto: false });
  ocupado = false;
  sobre.focus({ preventScroll: true });
}

// Pulsarlo lo abre; arrastrar de lado a lado lo rasga a mano
let x0 = 0, tirando = false, arrastrado = false;
sobre.addEventListener('pointerdown', (e) => {
  if (ocupado || e.button) return;
  x0 = e.clientX;
  tirando = true;
  arrastrado = false;
});
sobre.addEventListener('pointermove', (e) => {
  const r = sobre.getBoundingClientRect();
  if (e.pointerType === 'mouse') Object.assign(raton, { x: (e.clientX - r.left) / r.width - 0.5, y: (e.clientY - r.top) / r.height - 0.5, encima: true });
  if (!tirando || ocupado) return;
  const d = e.clientX - x0;
  if (!arrastrado && Math.abs(d) > 8) {
    arrastrado = true;
    lado = d > 0 ? 1 : -1;
    sobre.setPointerCapture(e.pointerId);
    cargar();
  }
  if (arrastrado) rasgar((d * lado - 8) / (r.width * 0.85));
  if (roto === 1) soltar();
});
function soltar() {
  if (!tirando) return;
  tirando = false;
  if (!arrastrado) return;
  if (roto > 0.3) abrir();
  else cortarHasta(0, 200);
}
sobre.addEventListener('pointerup', soltar);
sobre.addEventListener('pointercancel', soltar);
sobre.addEventListener('pointerleave', () => (raton.encima = false));
sobre.addEventListener('click', () => {
  if (arrastrado) return void (arrastrado = false);
  if (!roto) lado = 1;
  abrir();
});
$('#saltar').addEventListener('click', () => {
  if (ocupado) return;
  abierto();
  album.focus({ preventScroll: true });
});
$('#guardar').addEventListener('click', guardar);

// ── Filtros ───────────────────────────────────────────────────────────────────
const botones = [...document.querySelectorAll<HTMLButtonElement>('.filtros button')];
let tipo = new URLSearchParams(location.search).get('tipo') ?? '';
if (!botones.some((b) => b.dataset.tipo === tipo)) tipo = '';

function filtrar(nuevo: string, animado = true) {
  tipo = nuevo;
  for (const b of botones) b.setAttribute('aria-pressed', String(b.dataset.tipo === tipo));
  const estaban = new Map(visibles().map((li) => [li, li.getBoundingClientRect()]));
  for (const li of huecos) li.hidden = !!tipo && li.dataset.tipo !== tipo;
  if (!animado || quieto) return;
  // Las que siguen viajan a su nuevo sitio y las que vuelven aparecen girando
  visibles().forEach((li, i) => {
    const vuelo = li.querySelector('.vuelo')!, a = estaban.get(li), b = li.getBoundingClientRect();
    if (a) vuelo.animate([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px)` }, { transform: 'none' }], { duration: 550, easing: 'cubic-bezier(.2,.9,.25,1)' });
    else {
      const opciones = { duration: 550, delay: i * 25, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' as const };
      vuelo.animate([{ transform: 'scale(.7)', opacity: 0 }, { transform: 'none', opacity: 1 }], opciones);
      vuelo.querySelector('.giro')!.animate([{ transform: 'rotateY(-120deg)' }, { transform: 'rotateY(0)' }], opciones);
    }
  });
}
for (const b of botones)
  b.addEventListener('click', () => {
    if (ocupado) return;
    filtrar(b.dataset.tipo!);
    recordar();
  });

// ── Una carta de cerca ────────────────────────────────────────────────────────
const cerca = $<HTMLDialogElement>('#de-cerca');
const soporte = cerca.querySelector<HTMLElement>('.soporte')!;
const leer = cerca.querySelector<HTMLAnchorElement>('.leer')!;
let actual: HTMLLIElement | null = null;
let moviendo = false;

// En el álbum, pulsarla la acerca; de cerca, le da la vuelta. Lo que se lee del botón cambia con eso
const nombres = new Map<HTMLElement, string>();
function rotular(li: HTMLLIElement, carta: HTMLElement, deCerca: boolean) {
  const boton = carta.querySelector<HTMLElement>('.giro')!;
  if (!nombres.has(boton)) nombres.set(boton, boton.getAttribute('aria-label') ?? '');
  boton.setAttribute('aria-label', deCerca ? nombres.get(boton)! : li.dataset.ver!);
  if (deCerca) boton.setAttribute('aria-pressed', 'false');
  else boton.removeAttribute('aria-pressed');
}
function sacar(li: HTMLLIElement) {
  const carta = cartaDe(li);
  actual = li;
  delete carta.dataset.quieta;
  for (const i of carta.querySelectorAll('img')) i.sizes = '25rem';
  rotular(li, carta, true);
  soporte.append(carta);
  carta.dispatchEvent(new Event('despertar'));
  const enlace = li.querySelector<HTMLAnchorElement>(':scope > a')!;
  leer.href = enlace.href;
  leer.rel = enlace.rel;
  leer.textContent = li.dataset.leer!;
  recordar({ carta: li.id });
}
function devolver() {
  const li = actual, carta = soporte.querySelector<HTMLElement>('.carta');
  if (!li || !carta) return;
  // Siempre boca arriba
  const boton = carta.querySelector<HTMLElement>('.giro')!;
  if (boton.getAttribute('aria-pressed') === 'true') boton.click();
  carta.dataset.quieta = '';
  for (const i of carta.querySelectorAll('img')) i.sizes = '(min-width: 64rem) 14rem, 33vw';
  rotular(li, carta, false);
  li.querySelector('.vuelo')!.append(carta);
  carta.dispatchEvent(new Event('despertar'));
  actual = null;
}
// De su hueco al centro de la pantalla
function desdeHueco(li: HTMLElement) {
  const a = li.querySelector('.hueco')!.getBoundingClientRect(), b = soporte.getBoundingClientRect();
  return `translate(${a.left + a.width / 2 - b.left - b.width / 2}px, ${a.top + a.height / 2 - b.top - b.height / 2}px) scale(${a.width / b.width})`;
}
function acercar(li: HTMLLIElement) {
  if (ocupado || moviendo || actual) return;
  sacar(li);
  cerca.classList.remove('cerrando');
  cerca.showModal();
  cartaEnfocada();
  if (!quieto) soporte.animate([{ transform: desdeHueco(li) }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.2,1.15,.35,1)' });
}
const cartaEnfocada = () => soporte.querySelector<HTMLElement>('.giro')?.focus({ preventScroll: true });
async function alejar() {
  if (moviendo || !actual) return;
  moviendo = true;
  const li = actual;
  cerca.classList.add('cerrando');
  li.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  if (!quieto) await soporte.animate([{ transform: 'none' }, { transform: desdeHueco(li) }], { duration: 340, easing: 'cubic-bezier(.4,0,.2,1)' }).finished;
  devolver();
  cerca.close();
  recordar();
  li.querySelector<HTMLElement>('.giro')!.focus({ preventScroll: true });
  moviendo = false;
}
async function pasar(d: number) {
  if (moviendo || !actual) return;
  const lista = visibles(), otra = lista[(lista.indexOf(actual) + d + lista.length) % lista.length];
  if (otra === actual) return;
  moviendo = true;
  // Si se ha pasado con el teclado o pulsando la carta, el foco va a la nueva
  const enCarta = soporte.contains(document.activeElement);
  const fuera = (s: number) => `translateX(${s * 70}vw) rotate(${s * 14}deg)`;
  if (!quieto) await soporte.animate([{ transform: 'none' }, { transform: fuera(-d) }], { duration: 190, easing: 'ease-in', fill: 'forwards' }).finished;
  devolver();
  sacar(otra);
  soporte.getAnimations().forEach((a) => a.cancel());
  if (!quieto) soporte.animate([{ transform: fuera(d) }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,1,.3,1)' });
  if (enCarta) cartaEnfocada();
  moviendo = false;
}

for (const li of huecos) {
  rotular(li, cartaDe(li), false);
  li.addEventListener(
    'click',
    (e) => {
      if (!(e.target as Element).closest('.carta')) return;
      e.stopPropagation();
      acercar(li);
    },
    true,
  );
}
cerca.querySelector('.cerrar')!.addEventListener('click', alejar);
cerca.querySelector('.antes')!.addEventListener('click', () => pasar(-1));
cerca.querySelector('.despues')!.addEventListener('click', () => pasar(1));
cerca.querySelector('.girar')!.addEventListener('click', () => soporte.querySelector<HTMLElement>('.giro')?.click());
// Pulsar fuera de la carta también la devuelve
cerca.addEventListener('click', (e) => e.target === cerca && alejar());
cerca.addEventListener('cancel', (e) => {
  e.preventDefault();
  alejar();
});
cerca.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') pasar(-1);
  if (e.key === 'ArrowRight') pasar(1);
});

// ── Al entrar ─────────────────────────────────────────────────────────────────
if (tipo) filtrar(tipo, false);
papel.src = '/coleccion/sobre.webp';
papel.decode().then(
  () => {
    sucio = true;
    andar();
  },
  // Sin sobre que enseñar, el álbum abierto
  () => abierto(),
);
new ResizeObserver(medir).observe(sobre);
new IntersectionObserver(([e]) => {
  aLaVista = e.isIntersecting;
  andar();
}).observe(sobre);
const pedida = huecos.find((li) => `#${li.id}` === location.hash);
if (pedida) {
  pedida.hidden = false;
  acercar(pedida);
}
