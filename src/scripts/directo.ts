// El ataque en directo: la terminal se escribe sola y, a la vez, el mapa de partículas de la red va cayendo.
//
// Todo lo que se ve depende solo de «ahora», el segundo de la línea de tiempo (src/lib/directo.ts): la terminal, qué
// nodos han caído y por dónde va el frente. Por eso se puede pausar, saltar de paso y mover la barra. Las partículas
// se mueven en la tarjeta gráfica; aquí solo se le dice cuánto se ve y cuánto ha caído cada nodo y cada tramo.
import type { LineaTiempo } from '../lib/directo';
import { reloj } from '../lib/directo';
import { puntosDe } from './objetos';
import { ligero, resolucion, toca } from './ritmo';

type V3 = [number, number, number];
const VELOCIDADES = [1, 1.5, 2, 0.5];
const entre = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));
let abierto: (() => void) | undefined;

export function abrir(caja: HTMLElement) {
  abierto ??= preparar(caja);
  abierto();
}

function preparar(caja: HTMLElement) {
  const { duracion, entradas, nodos, pasos, miradas } = JSON.parse(caja.dataset.directo!) as LineaTiempo;
  const $ = <T extends HTMLElement>(s: string) => caja.querySelector<T>(s)!;
  const visor = $<HTMLDialogElement>('dialog');
  const descubre = visor.classList.contains('descubre');
  const mapa = $('.directo-mapa');
  const terminal = $('.directo-terminal');
  const barra = $<HTMLInputElement>('.directo-tiempo input');
  const marcha = $('.directo-marcha');
  const cuenta = $('.directo-cuenta b');
  const numero = $('.directo-numero');
  const panelPaso = $('.directo-paso');
  const panelFinal = $('.directo-final');
  const relojAhora = $('.directo-reloj span');
  const boton = $('.directo-velocidad');
  // Solo en los hechizos del blog
  const carta = caja.querySelector<HTMLElement>('.directo-carta');
  const consulta = caja.querySelector<HTMLElement>('.directo-consulta');
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  visor.classList.toggle('sin-reproduccion', quieto);
  const FIN = pasos.at(-1)!.fin;

  let ahora = 0;
  let anda = false;
  let velocidad = 0;

  // ── La terminal ─────────────────────────────────────────────────────────────
  const crear = (clase: string, texto = '', etiqueta = 'div') => Object.assign(document.createElement(etiqueta), { className: clase, textContent: texto });
  // Lo tapado en las capturas también se ve tapado aquí
  const conTapados = (el: HTMLElement, texto: string) => {
    el.replaceChildren(...texto.split(/(█+)/).map((t) => (t.startsWith('█') ? crear('tapado', t, 'span') : t)));
    return el;
  };
  const piezasTerminal = entradas.map((e, i) => {
    const caja = crear(`directo-entrada${i && entradas[i - 1].paso !== e.paso ? ' nuevo-paso' : ''}`);
    caja.hidden = true;
    const orden = crear(e.nota ? 'nota' : 'orden');
    const escrito = crear('comando', '', 'span');
    if (e.prompt) orden.append(crear('prompt', e.prompt, 'span'), ' ');
    orden.append(escrito);
    caja.append(orden);
    const lineas = e.salida.map((l) => {
      const linea = conTapados(crear(l.startsWith('»') ? 'linea clave' : 'linea'), l.replace(/^»/, '') || ' ');
      linea.hidden = true;
      caja.append(linea);
      return linea;
    });
    terminal.append(caja);
    return { caja, orden, escrito, lineas, letras: -1, vistas: 0 };
  });
  // Sigue el final salvo que quien mira haya subido a leer algo
  let pegada = true;
  terminal.addEventListener('scroll', () => (pegada = terminal.scrollHeight - terminal.scrollTop - terminal.clientHeight < 60), { passive: true });
  let activaAntes = -1;
  function pintarTerminal() {
    let cambio = false, activa = -1;
    entradas.forEach((e, i) => {
      const p = piezasTerminal[i], texto = e.nota ?? e.comando ?? '';
      const letras = ahora < e.ini ? -1 : e.nota ? texto.length : Math.floor(entre((ahora - e.ini) / e.dura) * texto.length);
      const vistas = ahora < e.sale ? 0 : Math.min(e.salida.length, 1 + Math.floor((ahora - e.sale) / (e.cada || 1)));
      if (letras >= 0) activa = i;
      if (letras !== p.letras) {
        p.caja.hidden = letras < 0;
        conTapados(p.escrito, texto.slice(0, Math.max(0, letras)));
        p.letras = letras;
        cambio = true;
      }
      if (vistas !== p.vistas) {
        p.lineas.forEach((l, k) => (l.hidden = k >= vistas));
        p.vistas = vistas;
        cambio = true;
      }
    });
    if (activa !== activaAntes) {
      piezasTerminal[activaAntes]?.orden.classList.remove('activa');
      piezasTerminal[activa]?.orden.classList.add('activa');
      activaAntes = activa;
    }
    if (cambio && pegada) terminal.scrollTop = terminal.scrollHeight;
  }

  // ── La consulta SQL en grande ───────────────────────────────────────────────
  const conConsulta = entradas.filter((e) => e.consulta);
  let consultaPuesta = '';
  function pintarConsulta() {
    if (!consulta) return;
    const e = conConsulta.findLast((e) => ahora >= e.ini) ?? conConsulta[0], q = e.consulta!;
    const letras = Math.floor(entre((ahora - e.ini) / e.dura) * q.entra.length), hecho = ahora >= q.efecto_en;
    // Las filas salen de una en una
    const filas = hecho ? Math.min(q.filas?.length ?? 0, Math.floor((ahora - q.efecto_en) / 0.16)) : 0;
    const clave = [conConsulta.indexOf(e), letras, hecho, filas, ahora > FIN].join();
    if (clave === consultaPuesta) return;
    consultaPuesta = clave;
    const pieza = (s: string) => consulta.querySelector<HTMLElement>(s)!;
    // Hasta la comilla es un dato; desde la comilla, ya es parte de la consulta
    const entra = q.entra.slice(0, letras), comilla = entra.indexOf("'"), corte = comilla < 0 ? entra.length : comilla;
    pieza('.sql-antes').textContent = q.antes;
    pieza('.sql-dato').textContent = entra.slice(0, corte);
    pieza('.sql-codigo').textContent = entra.slice(corte);
    pieza('.sql-despues').textContent = q.despues;
    consulta.classList.toggle('rota', hecho && q.efecto === 'rompe');
    consulta.classList.toggle('comentada', q.efecto === 'comenta' && letras === q.entra.length);
    consulta.classList.toggle('hecho', hecho);
    consulta.classList.toggle('acabada', ahora > FIN);
    if (hecho) pieza('.sql-lee b').textContent = q.lee;
    const lista = pieza('ul');
    if (lista.dataset.de !== String(e.ini)) {
      lista.dataset.de = String(e.ini);
      lista.replaceChildren(...(q.filas ?? []).map((f) => crear('', f, 'li')));
    }
    [...lista.children].forEach((li, i) => li.classList.toggle('sale', i < filas));
  }

  // ── El paso, la cuenta y la barra ───────────────────────────────────────────
  let barraPuesta = -1, pasoPuesto = -2, segundo = -1, caidosAntes = -1;
  const pasoDe = (t: number) => Math.max(0, pasos.findLastIndex((p) => t >= p.ini));
  function pintarPanel() {
    const paso = ahora > FIN ? pasos.length : pasoDe(ahora);
    if (paso !== pasoPuesto) {
      pasoPuesto = paso;
      const acabado = paso === pasos.length;
      panelFinal.hidden = !acabado;
      panelPaso.hidden = acabado;
      if (!acabado) {
        numero.textContent = `${numero.dataset.paso} ${paso + 1} ${numero.dataset.de} ${pasos.length}`;
        panelPaso.querySelector('h2')!.textContent = pasos[paso].nombre;
        panelPaso.querySelector('.directo-texto')!.textContent = pasos[paso].texto;
      }
      barra.setAttribute('aria-valuetext', acabado ? panelFinal.querySelector('h2')!.textContent! : `${numero.textContent}: ${pasos[paso].nombre}`);
      medir();
    }
    if (Math.floor(ahora) !== segundo) relojAhora.textContent = reloj((segundo = Math.floor(ahora)));
    // La barra, a saltos que no se notan: moverla recalcula estilos
    if (Math.abs(ahora - barraPuesta) > 0.15 || ahora === duracion || !anda) {
      if (ahora !== barraPuesta) {
        barra.value = String(ahora);
        barra.parentElement!.style.setProperty('--va', `${(ahora / duracion) * 100}%`);
      }
      barraPuesta = ahora;
    }
    const caidos = nodos.filter((n) => n.cae >= 0 && ahora >= n.cae).length;
    if (caidos !== caidosAntes) {
      cuenta.textContent = String((caidosAntes = caidos));
      nodos.forEach((n, i) => etiquetas[i].classList.toggle('caido', n.cae >= 0 && ahora >= n.cae));
    }
  }

  // Al acabar sale la carta y se gira sola: en el dorso está cómo se rompe el hechizo
  let girada = false;
  function pintarCarta() {
    if (!carta) return;
    const desde = ahora - FIN;
    carta.classList.toggle('sale', desde > (quieto ? 0 : 1.5));
    const dorso = desde > (quieto ? 0 : 3.2);
    if (dorso === girada) return;
    girada = dorso;
    const giro = carta.querySelector<HTMLElement>('.giro')!;
    if ((giro.getAttribute('aria-pressed') === 'true') !== dorso) giro.click();
  }

  // ── La red ──────────────────────────────────────────────────────────────────
  const etiquetas = [...caja.querySelectorAll<HTMLElement>('.directo-nodo')];
  const vias = [...caja.querySelectorAll<HTMLElement>('.directo-via')];
  // Un nodo que cambia de nombre: pierde el $ y se recompone letra a letra
  const SIGNOS = '#%&/=?*+01$';
  const nombresPuestos = nodos.map((n) => n.nombre);
  function pintarNombre(i: number) {
    const n = nodos[i], c = n.nombres.findLastIndex((x) => ahora >= x.t);
    const nombre = c < 0 ? n.nombre : n.nombres[c].nombre;
    const k = c < 0 || quieto ? 1 : entre((ahora - n.nombres[c].t) / 1.8);
    const antes = c > 0 ? n.nombres[c - 1].nombre : n.nombre;
    const pierde = antes.endsWith('$') && !nombre.endsWith('$'), corte = pierde ? 0.45 : 0;
    const el = etiquetas[i];
    if (k < corte) {
      const dolar = crear('dolar', '$', 'b'), f = k / corte;
      dolar.style.transform = `translate(${(f * 14).toFixed(1)}px, ${(f * f * 60).toFixed(1)}px) rotate(${(f * 110).toFixed(0)}deg)`;
      dolar.style.opacity = String(1 - f ** 3);
      el.replaceChildren(antes.slice(0, -1), dolar);
      nombresPuestos[i] = '';
      return;
    }
    const f = (k - corte) / (1 - corte);
    const texto = [...nombre].map((l, j) => (k >= 1 || j < f * nombre.length ? l : SIGNOS[(j * 7 + Math.floor(k * 40)) % SIGNOS.length])).join('');
    if (texto !== nombresPuestos[i]) el.textContent = nombresPuestos[i] = texto;
  }
  const azar = Math.random, tau = Math.PI * 2;
  const FOV = Math.tan((20 * Math.PI) / 180);
  const PASO_X = 4.1, PASO_Y = 3.5;
  const pos = nodos.map((n, i): V3 => [n.en[0] * PASO_X, -n.en[1] * PASO_Y, Math.sin(i * 2.4) * 0.9]);
  // Lo que queda de un nodo que se borra
  const borrado = (n: { quita: number }) => (n.quita < 0 ? 1 : 1 - entre((ahora - n.quita) / 1.2));
  // Uno que sale de otro sitio va al suyo al caer
  const falta = (i: number) => {
    const n = nodos[i];
    if (!n.parte) return [0, 0];
    const k = quieto ? +(ahora >= n.cae) : entre((ahora - n.cae + 0.5) / 1.5), f = 1 - k * k * (3 - 2 * k);
    return [(n.parte[0] - n.en[0]) * PASO_X * f, (n.en[1] - n.parte[1]) * PASO_Y * f];
  };
  // Un tramo por nodo, desde el que lo compromete; se ve cuando ese ha caído
  const tramos = nodos.flatMap((n, a) => (n.desde < 0 ? [] : [{ de: n.desde, a, ve: Math.max(n.ve, nodos[n.desde].cae), cae: n.cae }]));
  const control = (t: { de: number; a: number }): V3 => {
    const [p, q] = [pos[t.de], pos[t.a]], dx = q[0] - p[0], dy = q[1] - p[1];
    return [(p[0] + q[0]) / 2 - dy * 0.14, (p[1] + q[1]) / 2 + dx * 0.1, (p[2] + q[2]) / 2 + 1.1];
  };
  const curva = (t: { de: number; a: number }, k: number): V3 => {
    const c = control(t);
    return pos[t.de].map((v, i) => v * (1 - k) ** 2 + 2 * c[i] * k * (1 - k) + pos[t.a][i] * k * k) as V3;
  };
  const lados = (todos: number[]) => {
    const indices = todos.filter((i) => i >= 0);
    const xs = indices.map((i) => pos[i][0]), ys = indices.map((i) => pos[i][1]);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 };
  };
  // El último en caer: de él sale la onda del final
  const ultimo = nodos.reduce((m, n, i) => (n.cae > nodos[m].cae ? i : m), 0);
  const TODO = lados(nodos.map((_, i) => i));

  const lienzo = $('canvas') as HTMLCanvasElement;
  const gl = lienzo.getContext('webgl', { antialias: false, alpha: false });
  const dibujar = gl && escena(gl);
  // Sin WebGL quedan los nombres, con un punto en lugar del dibujo
  if (!dibujar) visor.classList.add('sin-webgl');

  function escena(gl: WebGLRenderingContext) {
    const NODO = ligero() ? 700 : 1300, TRAMO = ligero() ? 260 : 460, POLVO = ligero() ? 500 : 1400;
    const PIEZAS = nodos.length + tramos.length;
    const N = nodos.length * NODO + tramos.length * TRAMO + POLVO;
    const datos = new Float32Array(N * 15); // a, b, c, (semilla, tamaño, posición en el tramo, pieza), en qué se convierte
    let j = 0;
    const punto = (a: number[], b: number[], c: number[], s: number[], d = [0, 0]) => { datos.set([...a, ...b, ...c, ...s, ...d], j); j += 15; };
    nodos.forEach((n, i) => {
      const p = puntosDe(n.objeto), q = puntosDe(n.luego);
      const sitio = ([x, y]: number[]) => [(x + azar() - 100) / 105, (100 - y + azar()) / 105];
      for (let k = 0; k < NODO; k++) {
        const b = sitio(p[Math.floor(azar() * p.length)]);
        punto(pos[i], [...b, (azar() - 0.5) * 0.24], [azar() - 0.5, azar() - 0.5, azar() - 0.5], [azar(), 0.3 + azar() * 0.45, -1, i], n.luego === n.objeto ? b : sitio(q[Math.floor(azar() * q.length)]));
      }
    });
    tramos.forEach((t, i) => {
      for (let k = 0; k < TRAMO; k++) {
        const r = 0.05 + azar() * 0.07, g = azar() * tau;
        const d = [Math.cos(g) * r, Math.sin(g) * r, Math.sin(g * 2) * r];
        const [a, b, c] = [pos[t.de], pos[t.a], control(t)].map((v) => v.map((x, e) => x + d[e]));
        punto(a, b, c, [azar(), 0.2 + azar() * 0.3, 0.17 + (0.66 * (k + azar())) / TRAMO, nodos.length + i]);
      }
    });
    for (let k = 0; k < POLVO; k++) punto([TODO.x + (azar() - 0.5) * 46, TODO.y + (azar() - 0.5) * 34, -3 - azar() * 16], [0, 0, 0], [0, 0, 0], [azar(), 0.25 + azar() * 0.5, -2, 0]);

    const sombreador = (tipo: number, codigo: string) => {
      const s = gl.createShader(tipo)!;
      gl.shaderSource(s, codigo);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, sombreador(gl.VERTEX_SHADER, `
      attribute vec3 a, b, c; attribute vec4 s; attribute vec2 d;
      uniform vec4 E[${PIEZAS}];  // cuánto se ve, cuánto ha caído, segundos desde que cayó y si es el atacante
      uniform vec2 M[${nodos.length}];  // lo que le falta a cada nodo para llegar a su sitio
      uniform vec4 P; uniform vec3 ojo, foco, gris, rojo, origen;
      uniform vec2 giro; uniform float t, tam, fin;
      varying vec4 v;
      void main(){
        vec3 p = a, col = gris; float luz = .55 + .45*fract(s.x*7.), calor = 0., blanco = 0., grande = 1.;
        if (s.z < -1.5) {
          p += vec3(sin(t*.11 + s.x*40.), cos(t*.09 + s.x*70.), 0.) * .8;
          luz *= .3;
        } else {
          vec4 e = E[int(s.w + .5)];
          if (s.z < 0.) {
            // El nodo: su dibujo se balancea; al caer estalla, se desploma y se vuelve a formar en rojo
            float g = sin(t*.6 + s.w*2.1) * .34;
            vec3 o = vec3(mix(b.xy, d, e.y), b.z);
            vec3 q = vec3(o.x*cos(g) + o.z*sin(g), o.y, o.z*cos(g) - o.x*sin(g));
            p.xy += M[int(s.w + .5)];
            float r = max(e.z, 0.) * 4.5, bum = r * exp(1. - r), h = max(e.z, 0.) * 1.7, cae = h*h*h * exp(3. - 3.*h);
            q *= 1. + .025*sin(t*1.7 + s.w);
            q += (normalize(q + c*.6) * (.4 + fract(s.x*31.)) * 1.5 + c) * bum;
            q.y -= cae * (.25 + fract(s.x*17.) * 1.5);
            q += c * (1. - e.x) * 2.6;
            p += q;
            calor = e.y;
            blanco = max(exp(-max(e.z, 0.)*2.6) * step(0., e.z), e.w * .9);
            grande += blanco * (1. - e.w) * .9;
            luz *= mix(.13, 1., e.x) * (1. + bum*.7);
          } else {
            float k = s.z, frente = e.y * .86 + .09;
            p = a*(1.-k)*(1.-k) + c*2.*k*(1.-k) + b*k*k;
            calor = step(k, frente) * step(.001, e.y);
            float cerca = exp(-abs(k - frente)*26.) * step(.001, e.y) * step(e.y, .999);
            blanco = cerca; grande += cerca*2.4;
            // Lo que ya ha caído sigue latiendo hacia el siguiente
            float pulso = pow(fract(k*1.2 - t*.45 + s.w*.37), 14.) * calor;
            grande += pulso*1.1;
            p += (vec3(fract(s.x*13.), fract(s.x*29.), fract(s.x*43.)) - .5) * (.07 + cerca*.55 + (1.-e.x)*.4);
            luz *= smoothstep(k - .06, k, e.x*1.1) * mix(.5, .95, calor) + cerca + pulso*.8;
          }
        }
        // Al final, una onda desde la última pieza lo tiñe todo
        if (fin > 0.) {
          vec3 d = p - origen; float l = length(d.xy), o = l - fin*13.;
          float onda = exp(-o*o*.8);
          p += normalize(d + .001) * onda * .9; p.z += onda * 1.6;
          calor = max(calor, smoothstep(.6, -.6, o) * step(s.z, -1.5));
          blanco = max(blanco, onda*.7); luz *= 1. + onda;
        }
        vec3 w = p - foco;
        w = vec3(w.x*cos(giro.x) + w.z*sin(giro.x), w.y, w.z*cos(giro.x) - w.x*sin(giro.x));
        w = vec3(w.x, w.y*cos(giro.y) - w.z*sin(giro.y), w.z*cos(giro.y) + w.y*sin(giro.y));
        float z = ojo.z - w.z;
        gl_Position = vec4((w.x - ojo.x)*P.x, (w.y - ojo.y)*P.y, 0., max(z, .01));
        gl_PointSize = clamp(tam * (.05 + s.y*.13) * grande / max(z, .1), 1., tam*.04);
        v = vec4(mix(mix(col, rojo, calor), vec3(1., .95, .9), min(blanco, 1.)), luz * smoothstep(.5, 3., z));
      }`));
    gl.attachShader(prog, sombreador(gl.FRAGMENT_SHADER, `
      precision mediump float; varying vec4 v;
      void main(){
        float r = length(gl_PointCoord - .5);
        gl_FragColor = vec4(v.rgb, v.a * ((1. - smoothstep(0., .5, r))*.5 + (1. - smoothstep(.16, .28, r))*.6));
      }`));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, datos, gl.STATIC_DRAW);
    [['a', 3, 0], ['b', 3, 3], ['c', 3, 6], ['s', 4, 9], ['d', 2, 13]].forEach(([nombre, n, desde]) => {
      const at = gl.getAttribLocation(prog, nombre as string);
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, n as number, gl.FLOAT, false, 60, (desde as number) * 4);
    });
    const U = Object.fromEntries(['E', 'M', 'P', 'ojo', 'foco', 'gris', 'rojo', 'origen', 'giro', 't', 'tam', 'fin'].map((u) => [u, gl.getUniformLocation(prog, u)]));
    const estilo = getComputedStyle(document.documentElement);
    const color = (nombre: string): V3 => {
      const n = parseInt(estilo.getPropertyValue(`--escena-${nombre}`).trim().slice(1), 16);
      return [n >> 16, (n >> 8) & 255, n & 255].map((v) => v / 255) as V3;
    };
    gl.uniform3fv(U.gris, color('intacto'));
    gl.uniform3fv(U.rojo, descubre ? [1, 1, 1] : color('comprometido'));
    gl.uniform3fv(U.origen, pos[ultimo]);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    const FONDO = color('inicio'), FONDO_FINAL = descubre ? FONDO.map((v) => v + 0.09) as V3 : color('final');
    const E = new Float32Array(PIEZAS * 4);
    return (t: number) => {
      nodos.forEach((n, i) => {
        const cae = n.cae >= 0 ? ahora - n.cae : -1;
        // También estalla al sacudirse y al cambiar de nombre, sin volver a caer
        const ultima = Math.max(-1, ...[n.cae, ...n.golpes, ...n.nombres.map((x) => x.t)].filter((x) => x >= 0 && x <= ahora));
        E.set([n.ve < 0 ? 0 : entre((ahora - n.ve) / 0.9) * borrado(n), entre(cae / 0.35), ultima < 0 ? -1 : quieto ? 99 : ahora - ultima, n.desde < 0 && n.cae < 0 ? 1 : 0], i * 4);
      });
      tramos.forEach((k, i) => {
        // El frente sale un segundo antes de que caiga el nodo
        E.set([k.ve < 0 ? 0 : entre((ahora - k.ve) / 0.8) * borrado(nodos[k.a]), k.cae < 0 ? 0 : entre(ahora - k.cae + 1), 0, 0], (nodos.length + i) * 4);
      });
      const fin = Math.max(0, ahora - FIN), f = Math.min(1, fin / 1.6) * 0.42;
      gl.viewport(0, 0, lienzo.width, lienzo.height);
      gl.clearColor(...(FONDO.map((v, i) => v + (FONDO_FINAL[i] - v) * f) as V3), 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform4fv(U.E, E);
      gl.uniform2fv(U.M, nodos.flatMap((_, i) => falta(i)));
      gl.uniform4f(U.P, lienzo.height / (FOV * lienzo.width), 1 / FOV, 0, 0);
      gl.uniform3f(U.ojo, 0, 0, cam[2]);
      gl.uniform3f(U.foco, cam[0], cam[1], 0);
      gl.uniform2f(U.giro, giro[0], giro[1]);
      gl.uniform1f(U.t, t % 1000);
      gl.uniform1f(U.tam, lienzo.height);
      gl.uniform1f(U.fin, quieto && fin ? 99 : fin);
      gl.drawArrays(gl.POINTS, 0, N);
    };
  }

  // ── La cámara: va con el nodo que está cayendo y, al empezar y al acabar, se aleja para verlo todo ──
  const cam = [TODO.x, TODO.y, 40];
  const giro = [0, 0];
  const raton = [0, 0];
  let [ancho, alto] = [1, 1];
  // Sin arriba y abajo, donde van la cuenta y el texto del paso
  const libre = { x: 1, y: 1, sube: 0 };
  function medir() {
    ancho = mapa.clientWidth;
    alto = mapa.clientHeight;
    const k = resolucion();
    lienzo.width = Math.max(1, Math.round(ancho * k));
    lienzo.height = Math.max(1, Math.round(alto * k));
    // El texto del paso o del final, sin el degradado que lleva encima
    const texto = (panelFinal.hidden ? panelPaso : panelFinal).offsetHeight - 70;
    const debajo = getComputedStyle(visor).getPropertyValue('--texto-encima').trim() === '1' ? entre(texto / alto, 0.04, 0.5) : 0.04;
    const arriba = consulta ? 0.36 : 0.08;
    libre.y = 1 - debajo - arriba;
    libre.sube = debajo - arriba;
  }
  const miradaDe = () => miradas.find((m) => ahora >= m.ini && ahora < m.fin)?.nodos;
  function objetivo() {
    let caja = TODO, margen = 2.4;
    if (ahora > 0.9 && ahora < FIN) {
      const orden = nodos.map((n, i) => ({ i, ...n })).filter((n) => n.cae >= 0).sort((a, b) => a.cae - b.cae);
      const n = (quieto ? orden.findLast((n) => ahora >= n.cae) : orden.find((n) => ahora < n.cae + 1.5)) ?? orden.at(quieto ? 0 : -1)!;
      const mirada = miradaDe();
      caja = lados(mirada ?? [n.i, n.desde]);
      // Al comparar dos, que quepan también sus nombres
      margen = descubre ? 5.5 : mirada && mirada.length > 1 ? 4.8 : 3;
    }
    const h = Math.max(caja.h + margen * 1.6, consulta ? 4.2 : 6.4) / libre.y, w = Math.max(caja.w + margen * 1.7, consulta ? 5.5 : 8.5);
    const lejos = Math.max(h / 2 / FOV, (w / 2 / FOV) * (alto / ancho)) + 1;
    // El texto tapa la parte de abajo: el centro de lo que se mira sube
    return [caja.x, caja.y - libre.sube * FOV * lejos, lejos];
  }
  const proyectar = (p: V3) => {
    let [x, y, z] = [p[0] - cam[0], p[1] - cam[1], p[2]];
    [x, z] = [x * Math.cos(giro[0]) + z * Math.sin(giro[0]), z * Math.cos(giro[0]) - x * Math.sin(giro[0])];
    [y, z] = [y * Math.cos(giro[1]) - z * Math.sin(giro[1]), z * Math.cos(giro[1]) + y * Math.sin(giro[1])];
    const e = alto / 2 / FOV / (cam[2] - z);
    return [ancho / 2 + x * e, alto / 2 - y * e, e];
  };
  const sitioDe = (i: number): V3 => { const [x, y] = falta(i), p = pos[i]; return [p[0] + x, p[1] + y, p[2]]; };
  function pintarEtiquetas() {
    const comparados = miradaDe();
    nodos.forEach((n, i) => {
      const [x, y, e] = proyectar(sitioDe(i)), el = etiquetas[i];
      el.style.transform = `translate(${x.toFixed(1)}px, ${(y + e * 1.05).toFixed(1)}px) translate(-50%, 0)`;
      el.classList.toggle('visto', n.ve >= 0 && ahora >= n.ve && borrado(n) > 0);
      el.classList.toggle('mirado', comparados?.length === 2 && comparados.includes(i));
      if (n.nombres.length) pintarNombre(i);
    });
    mapa.classList.toggle('lejos', alto / 2 / FOV / cam[2] < 32);
    // De lejos, lo que dice cada tramo no cabe
    tramos.forEach((t, i) => {
      const [x, y, e] = proyectar(curva(t, 0.5)), el = vias[i];
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`;
      el.classList.toggle('visto', t.ve >= 0 && ahora >= t.ve + 0.3 && e > 38 && borrado(nodos[t.a]) > 0);
      // En los hechizos se enciende el permiso del que se abusa
      if (carta) el.classList.toggle('caido', t.cae >= 0 && ahora >= t.cae - 1);
    });
  }

  // ── Mandos ──────────────────────────────────────────────────────────────────
  function poner(marchando: boolean) {
    if (marchando && ahora >= duracion) ahora = 0;
    anda = marchando && !quieto;
    visor.classList.toggle('andando', anda);
    const texto = (anda ? marcha.dataset.pausar : marcha.dataset.reproducir)!;
    marcha.setAttribute('aria-label', texto);
    marcha.title = texto;
  }
  const ir = (t: number) => { ahora = entre(t, 0, duracion); pegada = true; };
  // Con menos movimiento no hay reproducción: cada paso se ve ya hecho
  const irAPaso = (n: number) => (n >= pasos.length ? ir(duracion) : ir(quieto ? pasos[Math.max(0, n)].fin : n <= 0 ? 0 : pasos[n].ini));
  const siguiente = () => irAPaso((ahora > FIN ? pasos.length : pasoDe(ahora)) + 1);
  const anterior = () => {
    if (ahora > FIN) return irAPaso(pasos.length - 1);
    const n = pasoDe(ahora);
    irAPaso(!quieto && ahora - pasos[n].ini > 1.5 ? n : n - 1);
  };
  marcha.addEventListener('click', () => poner(!anda));
  $('.directo-anterior').addEventListener('click', anterior);
  $('.directo-siguiente').addEventListener('click', siguiente);
  $('.directo-repetir').addEventListener('click', () => { irAPaso(0); poner(true); marcha.focus(); });
  $('.directo-leer').addEventListener('click', () => visor.close());
  $('.directo-cerrar').addEventListener('click', () => visor.close());
  barra.addEventListener('input', () => ir(Number(barra.value)));
  boton.addEventListener('click', () => {
    velocidad = (velocidad + 1) % VELOCIDADES.length;
    const texto = `${VELOCIDADES[velocidad]}×`;
    boton.textContent = texto;
    boton.setAttribute('aria-label', `${boton.dataset.texto}: ${texto}`);
  });
  visor.addEventListener('keydown', (e) => {
    const en = e.target as HTMLElement;
    if (e.key === ' ' && !en.closest('button')) poner(!anda);
    else if (e.key === 'ArrowRight' && en !== barra) siguiente();
    else if (e.key === 'ArrowLeft' && en !== barra) anterior();
    else return;
    e.preventDefault();
  });
  mapa.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    raton[0] = (e.offsetX / ancho) * 2 - 1;
    raton[1] = (e.offsetY / alto) * 2 - 1;
  });
  mapa.addEventListener('pointerleave', () => raton.fill(0));
  lienzo.addEventListener('webglcontextlost', () => visor.classList.add('sin-webgl'));

  // ── Cada fotograma ──────────────────────────────────────────────────────────
  let anteriorMs = 0;
  let colocada = false;
  function cuadro(ms: number) {
    if (!visor.open) return;
    requestAnimationFrame(cuadro);
    if (!toca(ms - anteriorMs, !anda)) return;
    const dt = Math.min(0.1, Math.max(0, ms - anteriorMs) / 1000), t = ms / 1000;
    anteriorMs = ms;
    if (anda) {
      ahora = Math.min(duracion, ahora + dt * VELOCIDADES[velocidad]);
      if (ahora >= duracion) poner(false);
    }
    pintarTerminal();
    pintarPanel();
    pintarConsulta();
    pintarCarta();
    const k = quieto || !colocada ? 1 : 1 - Math.exp(-dt * 2.6);
    colocada = true;
    objetivo().forEach((v, i) => (cam[i] += (v - cam[i]) * k));
    const vaiven = quieto ? [0, 0.12] : [Math.sin(t * 0.23) * 0.13 + raton[0] * 0.16, 0.12 + Math.sin(t * 0.17) * 0.05 + raton[1] * 0.08];
    vaiven.forEach((v, i) => (giro[i] += (v - giro[i]) * k));
    pintarEtiquetas();
    dibujar?.(quieto ? 1 : t);
  }
  new ResizeObserver(() => { if (visor.open) { medir(); if (pegada) terminal.scrollTop = terminal.scrollHeight; } }).observe(mapa);

  visor.addEventListener('close', () => {
    poner(false);
    document.documentElement.classList.remove('en-directo');
    if (location.hash === '#directo') history.replaceState(history.state, '', location.pathname + location.search);
    dispatchEvent(new Event('resize')); // la escena de la página se despierta
  });

  return () => {
    if (visor.open) return;
    if (ahora >= FIN) ahora = 0;
    if (quieto && !ahora) irAPaso(0);
    // La dirección abre el ataque directamente: sirve para compartirlo
    history.replaceState(history.state, '', '#directo');
    document.documentElement.classList.add('en-directo');
    visor.showModal();
    (quieto ? $('.directo-siguiente') : marcha).focus({ preventScroll: true });
    medir();
    colocada = false;
    poner(true);
    anteriorMs = performance.now();
    requestAnimationFrame(cuadro);
  };
}
