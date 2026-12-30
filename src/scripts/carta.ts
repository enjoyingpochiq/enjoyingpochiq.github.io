// Las cartas de los write-ups y los hechizos del blog: siguen al puntero o al dedo, se mecen solas en reposo y se giran al pulsarlas.
// Las del álbum (data-quieta) solo se mueven mientras se las toca, que son muchas a la vez.
// Con menos movimiento pedido se quedan quietas, pero se les puede dar la vuelta.
import { ligero, resolucion } from './ritmo';

function mover(carta: HTMLElement, i: number) {
  const giro = carta.querySelector<HTMLElement>('.giro')!;
  const lienzo = carta.querySelector('canvas')!;
  const g = lienzo.getContext('2d')!;
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Inclinación, luz y giro: dónde están y a dónde van
  let x = 0, y = 0, luz = 0, vuelta = 0;
  let tx = 0, ty = 0, tluz = 0, tvuelta = 0;
  // Cada una a su aire: «i» desfasa el vaivén cuando hay varias
  let encima = false, arrastre = false, x0 = 0, antes = 0, cuadro = 0, visible = false;

  carta.addEventListener('pointerdown', (e) => {
    x0 = e.clientX;
    arrastre = false;
  });
  carta.addEventListener('pointermove', (e) => {
    if (quieto) return;
    if (e.buttons && Math.abs(e.clientX - x0) > 8) arrastre = true;
    const r = carta.getBoundingClientRect();
    const a = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), b = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
    tx = (a - 0.5) * 34;
    ty = (0.5 - b) * 26;
    tluz = 1;
    encima = true;
    despertar();
  });
  for (const n of ['pointerleave', 'pointercancel']) carta.addEventListener(n, () => (encima = false));
  giro.addEventListener('click', (e) => {
    // Arrastrarla para verla brillar no cuenta como pulsarla
    if (arrastre) {
      arrastre = false;
      e.preventDefault();
      return;
    }
    // En la lista es un enlace y no tiene dorso
    if (giro instanceof HTMLAnchorElement) return;
    tvuelta = tvuelta ? 0 : 180;
    giro.setAttribute('aria-pressed', String(!!tvuelta));
    if (quieto) {
      vuelta = tvuelta;
      pintar();
    }
  });

  function pintar() {
    const s = carta.style;
    s.setProperty('--ry', x.toFixed(2));
    s.setProperty('--rx', y.toFixed(2));
    s.setProperty('--luz', luz.toFixed(3));
    s.setProperty('--mx', (50 + x * 2.9).toFixed(1));
    s.setProperty('--my', (50 - y * 3.8).toFixed(1));
    s.setProperty('--vuelta', `${vuelta.toFixed(2)}deg`);
  }

  const ascuas = Array.from({ length: ligero() ? 24 : 40 }, () => ({ x: Math.random(), y: Math.random(), z: 0.3 + Math.random() * 0.7, f: Math.random() * 9 }));
  // El ascua se dibuja una vez y se copia: un degradado por ascua y fotograma se nota en un móvil
  const chispa = Object.assign(document.createElement('canvas'), { width: 32, height: 32 });
  const c = chispa.getContext('2d')!;
  // Brasas en los write-ups y chispas de hielo en los hechizos
  const TONOS: Record<string, string[]> = {
    brasa: ['rgb(255 170 150)', 'rgb(229 60 60 / 0.7)', 'rgb(229 40 45 / 0)'],
    hielo: ['rgb(235 243 255)', 'rgb(130 170 255 / 0.6)', 'rgb(90 140 255 / 0)'],
    vela: ['rgb(255 236 200)', 'rgb(255 170 70 / 0.6)', 'rgb(255 130 30 / 0)'],
  };
  function encender() {
    const d = c.createRadialGradient(16, 16, 0, 16, 16, 16);
    TONOS[carta.dataset.tono ?? (carta.classList.contains('hechizo') ? 'hielo' : 'brasa')].forEach((t, n) => d.addColorStop([0, 0.25, 1][n], t));
    c.clearRect(0, 0, 32, 32);
    c.fillStyle = d;
    c.fillRect(0, 0, 32, 32);
  }
  encender();
  function arder(t: number, dt: number) {
    const W = lienzo.width, H = lienzo.height;
    g.clearRect(0, 0, W, H);
    for (const a of ascuas) {
      a.y -= dt * 0.00005 * a.z;
      a.x += Math.sin(t * 0.0007 + a.f) * dt * 0.000022;
      if (a.y < -0.03) {
        a.y = 1.02;
        a.x = Math.random();
      }
      const r = W * 0.017 * a.z;
      g.globalAlpha = Math.max(0, (0.45 + 0.55 * Math.sin(t * 0.003 + a.f * 5)) * Math.min(1, a.y * 4));
      g.drawImage(chispa, (a.x + x * 0.004 * a.z) * W - r, (a.y - y * 0.003 * a.z) * H - r, r * 2, r * 2);
    }
  }

  function despertar() {
    if (cuadro || !visible) return;
    antes = performance.now();
    cuadro = requestAnimationFrame(paso);
  }
  // El álbum lo lanza al sacar una carta y al devolverla
  carta.addEventListener('despertar', despertar);
  // Una vuelta entera, para cambiarle la ilustración por el camino, y siempre acaba de frente (/carta/)
  carta.addEventListener('voltear', () => {
    encender();
    tvuelta = 0;
    giro.setAttribute('aria-pressed', 'false');
    vuelta = quieto ? 0 : (vuelta % 360) - 360;
    if (quieto) pintar();
    despertar();
  });

  function paso(t: number) {
    cuadro = visible ? requestAnimationFrame(paso) : 0;
    const dt = t - antes;
    // En móviles, 30 fotogramas por segundo mientras nadie la toca
    if (ligero() && !encima && Math.abs(tvuelta - vuelta) < 0.5 && dt < 30) return;
    antes = t;
    const ms = Math.min(50, dt);
    const quieta = carta.dataset.quieta !== undefined && !encima;
    if (quieta) {
      tx = ty = 0;
      tluz = 0.2;
    } else if (!encima) {
      tx = Math.sin(t * 0.0007 + i * 1.9) * 9;
      ty = Math.sin(t * 0.00053 + 1 + i * 1.3) * 5;
      tluz = 0.35;
    }
    const k = 1 - Math.exp(-ms * 0.009);
    x += (tx - x) * k;
    y += (ty - y) * k;
    luz += (tluz - luz) * k;
    vuelta += (tvuelta - vuelta) * (1 - Math.exp(-ms * 0.0065));
    pintar();
    if (Math.cos((vuelta * Math.PI) / 180) > 0) arder(t, ms);
    if (quieta && Math.abs(x) + Math.abs(y) + Math.abs(tvuelta - vuelta) < 0.05) {
      cancelAnimationFrame(cuadro);
      cuadro = 0;
    }
  }

  if (quieto) {
    luz = 0.25;
    pintar();
    return;
  }
  new ResizeObserver(() => {
    const p = Math.min(resolucion(), 1.5);
    lienzo.width = carta.clientWidth * p;
    lienzo.height = carta.clientHeight * p;
  }).observe(carta);
  // Fuera de la pantalla no gasta nada
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    carta.classList.toggle('parada', !visible);
    despertar();
  }).observe(carta);
}

document.querySelectorAll<HTMLElement>('.carta').forEach(mover);
