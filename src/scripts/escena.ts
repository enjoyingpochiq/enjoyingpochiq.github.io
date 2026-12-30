// La escena 3D de toda la web: miles de partículas que forman palabras y objetos (WebGL, sin librerías).
//
// Lo que lee del HTML:
//  - [data-titulo]   una caja donde las partículas escriben su texto («|» parte la línea);
//  - #pasos > li     el recorrido de la portada: cada paso con su data-objeto, su <h3> y su <code>;
//  - #final          la palabra del final del recorrido (data-palabra);
//  - [data-w]        entradas de una lista: la que está delante (o bajo el ratón) escribe su palabra a la derecha;
//                    si está vacío, no escribe ninguna;
//  - [data-lectura]  un artículo: sin partículas detrás del texto, y el fondo va de --escena-inicio a --escena-despues.
// El buscador cambia la palabra del título con data-consulta en esa misma caja.
import { puntosDe } from './objetos';
import { ligero, resolucion, toca } from './ritmo';

type V3 = [number, number, number];
const raiz = document.documentElement;
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s);

// Los colores están en src/styles/global.css (--escena-…), en hexadecimal
const estilo = getComputedStyle(raiz);
const color = (nombre: string): V3 => {
  const n = parseInt(estilo.getPropertyValue(`--escena-${nombre}`).trim().slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
};
const INICIO = color('inicio');
const AVANCE = color('avance');
const FINAL = color('final');
const DESPUES = color('despues');

const lienzo = $<HTMLCanvasElement>('#escena');
const caja = $('[data-titulo]');
const quieta = () => raiz.classList.remove('tres-d', 'escena-lista');

// Sin título ni recorrido (en /mapa/, por ejemplo) solo quedan las palabras de las listas, que en el móvil no salen
const hayAlgo = caja || $('#cadena') || innerWidth >= 1024;

if (lienzo && hayAlgo && raiz.classList.contains('tres-d')) {
  const gl = lienzo.getContext('webgl', { antialias: !ligero(), alpha: false });
  if (!gl) quieta();
  else
    // La palabra se dibuja con la letra de los titulares: hay que esperar a que llegue
    Promise.race([document.fonts.load('800 expanded 40px "Archivo Variable"', 'Aa'), new Promise((r) => setTimeout(r, 2500))])
      .catch(() => {})
      .then(() => iniciar(lienzo, gl));
}

function iniciar(lienzo: HTMLCanvasElement, gl: WebGLRenderingContext) {
  const lista = $('#pasos');
  const pasos = lista ? [...lista.children] as HTMLElement[] : [];
  const textos = pasos.map((li) => ({ nombre: li.querySelector('h3')!.textContent ?? '', comando: li.querySelector('code')!.textContent ?? '' }));
  const final = $('#final');
  const cadena = $('#cadena');
  const lectura = $('[data-lectura]');
  const items = [...document.querySelectorAll<HTMLElement>('[data-w]')];
  const movil = () => innerWidth < 760;
  // En la portada, las palabras de las listas salen también en el móvil; en las demás páginas no hay sitio
  const conPalabras = () => (cadena ? true : innerWidth >= 1024);

  const SALTOS = pasos.length ? pasos.length + 1 : 0;
  const NODOS = 70;
  const N = (movil() ? 9000 : 20000) * (SALTOS ? 1 : 0.7);
  const azar = Math.random;
  const tau = Math.PI * 2;
  const D = 10; // de la cámara al plano de las palabras
  const FOV = Math.tan((25 * Math.PI) / 180);
  const Z_FINAL = SALTOS ? -14 - SALTOS * 10 - 16 : 0;

  const pos = new Float32Array(N * 3);
  const vel = new Float32Array(N * 3);
  const meta = new Float32Array(N * 3);
  const red = new Float32Array(N * 3);
  const datos = new Float32Array(N * 3); // punto de la cadena, semilla y tamaño
  const rigidez = new Float32Array(N);

  // ── La red de la portada: un cúmulo por paso, unidos por filamentos ─────────
  const nudo = (i: number): V3 => [Math.sin(i * 1.35) * 5.5, Math.cos(i * 1.05) * 2.6, -14 - i * 10];
  // Curva suave que pasa por los nudos
  const camino = (q: number): V3 => {
    const i = Math.floor(q), f = q - i;
    const [a, b, c, d] = [nudo(i - 1), nudo(i), nudo(i + 1), nudo(i + 2)];
    return [0, 1, 2].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f ** 3)) as V3;
  };
  const esfera = (r: number): V3 => {
    const z = azar() * 2 - 1, t = azar() * tau, s = Math.sqrt(1 - z * z);
    return [r * s * Math.cos(t), r * z, r * s * Math.sin(t)];
  };
  // Hacia dónde mira cada objeto: la cámara llega por ese lado
  const angulo = (i: number) => 0.55 + Math.sin(i * 1.7) * 0.5;
  const dibujos = SALTOS ? [...pasos.map((li) => puntosDe(li.dataset.objeto ?? '')), puntosDe('corona')] : [];
  const objeto = (i: number): V3 => {
    const s = dibujos[i], [x, y] = s[Math.floor(azar() * s.length)];
    const a = (x + azar() - 100) / 52, b = (100 - y + azar()) / 52, h = (azar() < 0.5 ? -1 : 1) * 0.2, w = angulo(i);
    return [a * Math.cos(w) + h * Math.sin(w), b, -a * Math.sin(w) + h * Math.cos(w)];
  };
  // Las partículas que forman el objeto de cada paso: son siempre las mismas y viajan de uno al siguiente
  const grupo: number[] = [];
  for (let i = 0; i < N; i++) {
    let p: V3 = [0, 0, 0], t = 0, s = 0.35 + azar() * 0.5;
    if (SALTOS) {
      if (i < SALTOS * NODOS) {
        t = Math.floor(i / NODOS);
        const c = nudo(t), e = esfera(3 + azar());
        p = c.map((v, k) => v + e[k]) as V3;
        s = 1.3 + azar() * 1.6;
      } else if (azar() < 0.66) {
        grupo.push(i);
        p = nudo(0);
        s = 0.3 + azar() * 0.4;
      } else if (azar() < 0.72) {
        t = azar() * (SALTOS - 1);
        const c = camino(t), a = t * 22 + (Math.floor(azar() * 3) * tau) / 3, r = 0.22 + azar() * 0.07;
        p = [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r, c[2]];
      } else {
        t = azar() * SALTOS + 1.5;
        const a = azar() * tau, r = 6 + azar() * 16;
        p = [Math.cos(a) * r, Math.sin(a) * r * 0.7, 4 - azar() * (SALTOS * 10 + 20)];
        s *= 0.8;
      }
    }
    red.set(p, i * 3);
    datos.set([t, azar(), s], i * 3);
    rigidez[i] = 9 + azar() * 26;
    pos.set(esfera(16 + azar() * 16), i * 3);
  }
  const aristas: number[] = [];
  for (let h = 0; h < SALTOS; h++) {
    for (let a = 0; a < NODOS; a++) {
      const ia = h * NODOS + a;
      const cerca: [number, number][] = [];
      for (let b = 0; b < NODOS; b++) {
        if (b === a) continue;
        const ib = h * NODOS + b;
        cerca.push([Math.hypot(red[ia * 3] - red[ib * 3], red[ia * 3 + 1] - red[ib * 3 + 1], red[ia * 3 + 2] - red[ib * 3 + 2]), ib]);
      }
      cerca.sort((x, y) => x[0] - y[0]);
      aristas.push(ia, cerca[0][1], ia, cerca[1][1], ia, cerca[2][1]);
      if (a % 24 === 0 && h < SALTOS - 1) aristas.push(ia, ia + NODOS);
    }
  }

  // ── WebGL ───────────────────────────────────────────────────────────────────
  const sombreador = (tipo: number, codigo: string) => {
    const s = gl.createShader(tipo)!;
    gl.shaderSource(s, codigo);
    gl.compileShader(s);
    return s;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, sombreador(gl.VERTEX_SHADER, `
    attribute vec3 p; attribute vec3 d;
    uniform mat4 V; uniform vec4 P; uniform vec3 ro, rd;
    uniform vec3 intacto, comprometido;
    uniform float t, caido, flota, blanco, tam, linea, cerca;
    varying vec4 c;
    void main(){
      vec3 q = p + flota * vec3(sin(t*.7+d.y*40.), cos(t*.6+d.y*70.), sin(t*.5+d.y*90.));
      vec4 v = V * vec4(q,1.); float w = -v.z;
      gl_Position = vec4(v.x*P.x + P.z*w, v.y*P.y + P.w*w, (w-.1)/200.*w, w);
      float calor = smoothstep(0., .45, caido - d.x);
      float frente = exp(-abs(caido - d.x - .1)*7.);
      vec3 k = q - ro; float r = length(cross(k, rd));
      calor = max(calor, cerca * exp(-r*r*1.1));
      vec3 col = mix(intacto, comprometido, calor);
      col = mix(col, vec3(1.,.93,.86), max(blanco, frente*.9));
      float brillo = (.45 + .55*fract(d.y*7.)) * (.8 + .2*sin(t*3.*fract(d.y*13.)+d.y*50.));
      gl_PointSize = clamp(tam * mix(d.z, .55+.5*d.y, 1.-linea) * (1.+frente*.8) / max(w,.1), 1., max(tam*.35, 1.));
      c = vec4(col, brillo * smoothstep(.4,3.,w) * smoothstep(75.,18.,w));
    }`));
  gl.attachShader(prog, sombreador(gl.FRAGMENT_SHADER, `
    precision mediump float; varying vec4 c; uniform float trazo;
    void main(){
      float a = trazo;
      if (trazo == 0.) { float r = length(gl_PointCoord-.5); a = (1.-smoothstep(0.,.5,r))*.55 + (1.-smoothstep(.16,.26,r))*.6; }
      gl_FragColor = vec4(c.rgb, c.a*a);
    }`));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return quieta();
  gl.useProgram(prog);
  const U = Object.fromEntries(
    ['V', 'P', 'ro', 'rd', 't', 'caido', 'flota', 'blanco', 'tam', 'linea', 'cerca', 'trazo', 'intacto', 'comprometido'].map((u) => [u, gl.getUniformLocation(prog, u)]),
  );
  for (const u of ['intacto', 'comprometido']) gl.uniform3fv(U[u], color(u).map((v) => v / 255));
  const [bufPos, bufDat] = [gl.createBuffer(), gl.createBuffer()];
  const atributo = (nombre: string) => {
    const a = gl.getAttribLocation(prog, nombre);
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 3, gl.FLOAT, false, 0, 0);
  };
  gl.bindBuffer(gl.ARRAY_BUFFER, bufDat);
  gl.bufferData(gl.ARRAY_BUFFER, datos, gl.DYNAMIC_DRAW);
  atributo('d');
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(aristas), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, bufPos);
  gl.bufferData(gl.ARRAY_BUFFER, pos.byteLength, gl.DYNAMIC_DRAW);
  atributo('p');
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE);

  // ── Estado ──────────────────────────────────────────────────────────────────
  type Modo = '' | 'titulo' | 'red' | 'final' | 'lista' | 'nada';
  let modo: Modo = '';
  let escrita = '';
  let ancho = 0;
  let activa = N;
  let q = -1;
  let hayRaton = 0;
  // Con cada partícula ya en su sitio no hay nada que calcular: el temblor y el brillo los pone la tarjeta gráfica
  let dormidas = false;
  let tamPalabra = 0.085;
  let encima: HTMLElement | null = null;
  let planoZ = 0;
  const raton = { x: 0, y: 0, sx: 0, sy: 0 };
  const ondas: { o: number[]; r: number }[] = [];
  const cam = [0, 0, D];
  const mira = [0, 0, 0];
  const desp = [0, 0];
  const fondo = [...INICIO];
  const vis = { flota: 0.02, blanco: 0, linea: 0, caido: -1 };
  let base: V3[] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];

  // Alto y ancho del mundo que se ven en el plano de las palabras
  const visto = () => { const h = 2 * FOV * D; return [(h * innerWidth) / innerHeight, h]; };
  // Lo que ha subido el título al desplazar la página, en unidades del mundo
  const subida = () => (scrollY / innerHeight) * 2 * FOV * D;

  // ── Palabras ────────────────────────────────────────────────────────────────
  const c2 = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
  function escribir(texto: string, r: { w: number; h: number; x: number; y: number; z: number; izquierda?: boolean }) {
    const lineas = texto.split('|');
    const W = 1100, cuerpo = 200, H = Math.ceil(lineas.length * cuerpo * 0.96 + 60);
    c2.canvas.width = W;
    c2.canvas.height = H;
    const letra = (t: number) => (c2.font = `800 expanded ${t}px "Archivo Variable", sans-serif`);
    const mayor = () => Math.max(1, ...lineas.map((l) => c2.measureText(l).width));
    letra(cuerpo);
    const tam = Math.min(cuerpo, (cuerpo * (W - 20)) / mayor());
    letra(tam);
    c2.textBaseline = 'middle';
    c2.fillStyle = '#fff';
    const usado = mayor(), salto = tam * 0.96, x0 = (W - usado) / 2;
    c2.textAlign = r.izquierda ? 'left' : 'center';
    lineas.forEach((l, i) => c2.fillText(l, r.izquierda ? x0 : W / 2, H / 2 + (i - (lineas.length - 1) / 2) * salto));
    const px = c2.getImageData(0, 0, W, H).data;
    const llenos: number[] = [];
    for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (px[(y * W + x) * 4 + 3] > 128) llenos.push(x, y);
    if (!llenos.length) return;
    const e = Math.min(r.w / usado, r.h / (salto * lineas.length)), n = llenos.length / 2;
    const cx = r.izquierda ? r.x - r.w / 2 + (usado * e) / 2 : r.x;
    const grosor = Math.min(0.5, tam * e * 0.25);
    for (let i = 0; i < N; i++) {
      const j = Math.floor(azar() * n) * 2;
      meta[i * 3] = cx + (llenos[j] + azar() * 2 - W / 2) * e;
      meta[i * 3 + 1] = r.y - (llenos[j + 1] + azar() * 2 - H / 2) * e;
      meta[i * 3 + 2] = r.z + (azar() - 0.5) * grosor;
    }
    // Puntos más pequeños cuanto más pequeña es la palabra, para que no se convierta en una mancha
    tamPalabra = Math.min(0.12, 2.6 * Math.sqrt((n * 4 * e * e) / activa));
  }
  const empujar = (fuerza: number) => { for (let i = 0; i < N * 3; i++) vel[i] += (azar() - 0.5) * fuerza; dormidas = false; };
  const mover = (dy: number) => { for (let i = 1; i < N * 3; i += 3) pos[i] += dy; dormidas = false; };

  function cambiar(nuevo: Modo, texto = '') {
    if (nuevo === modo && texto === escrita) return;
    const antes = modo;
    [modo, escrita] = [nuevo, texto];
    dormidas = false;
    const [w, h] = visto(), m = movil();
    // El título se desplaza con la página y lo demás no: al pasar de uno a otro, nada debe dar un salto
    if (antes === 'titulo' && nuevo !== 'titulo') mover(subida());
    if (antes && antes !== 'titulo' && nuevo === 'titulo') mover(-subida());
    planoZ = nuevo === 'final' || nuevo === 'lista' ? Z_FINAL : 0;
    if (nuevo === 'titulo') {
      const r = caja!.getBoundingClientRect(), k = h / innerHeight;
      escribir(texto, {
        w: r.width * k,
        h: r.height * k,
        x: (r.left + r.width / 2 - innerWidth / 2) * k,
        y: (innerHeight / 2 - (r.top + scrollY + r.height / 2)) * k,
        z: 0,
        izquierda: caja!.dataset.alinear === 'izquierda',
      });
      if (antes === 'titulo') empujar(6);
    } else if (nuevo === 'red') {
      meta.set(red);
      if (antes === 'titulo') empujar(26);
    } else if (nuevo === 'final') {
      escribir(texto, { w: w * 0.94, h: h * 0.6, x: 0, y: h * 0.06, z: Z_FINAL });
    } else if (nuevo === 'lista') {
      escribir(texto, { w: w * (m ? 0.85 : 0.4), h: h * 0.4, x: m ? 0 : w * 0.27, y: m ? h * 0.17 : 0, z: Z_FINAL });
      empujar(7);
    }
  }

  let puesto = -1;
  function ponerObjeto(n: number) {
    if (n === puesto) return;
    puesto = n;
    dormidas = false;
    const c = nudo(n);
    for (const i of grupo) {
      const e = objeto(n);
      for (let k = 0; k < 3; k++) {
        red[i * 3 + k] = c[k] + e[k];
        if (modo === 'red') meta[i * 3 + k] = red[i * 3 + k];
      }
      datos[i * 3] = n;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, bufDat);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, datos);
    gl.bindBuffer(gl.ARRAY_BUFFER, bufPos);
  }

  // El nombre del paso aparece como un hash que se va rompiendo, y su comando se escribe solo
  let visible = -1;
  let turnoPaso = 0;
  function mostrarPaso(n: number) {
    if (n === visible) return;
    visible = n;
    const mio = ++turnoPaso;
    pasos.forEach((li, i) => li.classList.toggle('activo', i === n));
    if (n < 0) return;
    const [h3, code] = [pasos[n].querySelector('h3')!, pasos[n].querySelector('code')!];
    const { nombre, comando } = textos[n];
    const inicio = performance.now();
    h3.setAttribute('aria-label', nombre);
    const letra = () => {
      const s = (performance.now() - inicio) / 1000;
      if (mio !== turnoPaso || s > 2.2) {
        h3.textContent = nombre;
        code.textContent = comando;
        return;
      }
      const listo = Math.floor(s * 34);
      h3.textContent = [...nombre].map((c, i) => (i < listo || c === ' ' ? c : i < listo + 9 ? '0123456789abcdef'[Math.floor(azar() * 16)] : '\u2007')).join('');
      code.textContent = comando.slice(0, Math.max(0, Math.floor((s - 0.25) * 70)));
      requestAnimationFrame(letra);
    };
    letra();
  }

  // ── Qué toca según por dónde va la página ───────────────────────────────────
  function elegido(): HTMLElement | null {
    if (encima && !encima.hidden) return encima;
    let mejor: HTMLElement | null = null, cerca = innerHeight * 0.5;
    for (const el of items) {
      if (el.hidden) continue;
      const r = (el.querySelector('h2, h3') ?? el).getBoundingClientRect(), d = Math.abs((r.top + r.bottom) / 2 - innerHeight * 0.52);
      if (d < cerca) [mejor, cerca] = [el, d];
    }
    return mejor;
  }
  let marcado: HTMLElement | null = null;
  function leerPagina() {
    const alto = innerHeight;
    const c = cadena?.getBoundingClientRect(), f = final?.getBoundingClientRect(), t = caja?.getBoundingClientRect();
    let el: HTMLElement | null = null;
    if (c && f && c.top <= alto * 0.75 && f.bottom > alto * 0.55) {
      if (f.top > alto * 0.6) {
        cambiar('red');
        q = Math.min(SALTOS - 1, Math.max(-0.6, ((alto * 0.15 - c.top) / (c.height - alto * 0.55)) * (SALTOS - 0.4) - 0.1));
      } else {
        cambiar('final', final!.dataset.palabra);
        q = SALTOS;
      }
    } else if (t && (c ? c.top > alto * 0.75 : t.bottom > alto * 0.12)) {
      cambiar('titulo', caja!.dataset.consulta || caja!.dataset.titulo);
      q = -1;
    } else {
      el = conPalabras() ? elegido() : null;
      q = SALTOS + 1;
      if (el?.dataset.w) cambiar('lista', el.dataset.w);
      else if (el || modo !== 'lista' || !conPalabras()) cambiar('nada');
    }
    if (el !== marcado) {
      marcado?.classList.remove('activo');
      el?.classList.add('activo');
      marcado = el;
    }
    if (!SALTOS) return;
    ponerObjeto(modo === 'titulo' ? 0 : Math.min(SALTOS - 1, Math.max(0, Math.round(q))));
    mostrarPaso(modo === 'red' && q > -0.35 ? Math.min(pasos.length - 1, Math.max(0, Math.round(q))) : -1);
  }

  // ── Ratón, clic, foco y tamaño ──────────────────────────────────────────────
  for (const el of items) {
    el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') encima = el; });
    el.addEventListener('pointerleave', () => (encima = null));
    el.addEventListener('focusin', () => (encima = el));
    el.addEventListener('focusout', () => (encima = null));
  }
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    hayRaton = 1;
    raton.x = (e.clientX / innerWidth) * 2 - 1;
    raton.y = 1 - (e.clientY / innerHeight) * 2;
  });
  raiz.addEventListener('pointerleave', () => { hayRaton = 0; dormidas = false; });
  // La dirección, en el mundo, de un punto de la pantalla
  const rayo = (x: number, y: number) => {
    const a = ((x - desp[0]) * FOV * innerWidth) / innerHeight;
    const b = (y - desp[1] - (modo === 'titulo' ? (2 * scrollY) / innerHeight : 0)) * FOV;
    return norma([0, 1, 2].map((k) => base[0][k] * a + base[1][k] * b - base[2][k]));
  };
  addEventListener('click', (e) => {
    if (modo === 'nada' || !e.clientX || (e.target as Element).closest('a, button, input, select, summary, dialog, .prosa')) return;
    const d = rayo((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
    dormidas = false;
    ondas.push({ o: cam.map((v, k) => v + d[k] * (modo === 'red' ? 8 : D)), r: 0 });
  });
  let nitidez = resolucion();
  function ajustarLienzo() {
    lienzo.width = innerWidth * nitidez;
    lienzo.height = innerHeight * nitidez;
    gl.viewport(0, 0, lienzo.width, lienzo.height);
    anterior = 0; // cambiar el tamaño lo borra: hay que dibujar en este mismo fotograma
  }
  function medir() {
    nitidez = Math.min(nitidez, resolucion());
    ancho = innerWidth;
    ajustarLienzo();
    escrita = '\0'; // vuelve a colocar lo que haya
  }
  // La barra del navegador del móvil cambia el alto al bajar: ahí solo cuenta el ancho
  addEventListener('resize', () => { if (innerWidth !== ancho || !movil()) medir(); });
  let parada = false;
  lienzo.addEventListener('webglcontextlost', () => {
    parada = true;
    mostrarPaso(-1);
    quieta();
  });

  const cruz = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  function norma(a: number[]) { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); }
  const punto = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const hacia = (a: number[], b: number[], k: number) => { for (let i = 0; i < a.length; i++) a[i] += (b[i] - a[i]) * k; };
  const mezcla = (a: V3, b: V3, k: number) => a.map((v, i) => v + (b[i] - v) * k) as V3;

  let colorPuesto = '';
  function pintarFondo(tono: V3) {
    // Cambiar este color recalcula el estilo de toda la página. El lienzo hace el fundido entero; el texto lo sigue a saltos
    const llega = fondo.every((v, i) => Math.abs(v - tono[i]) < 1);
    const css = `rgb(${(llega ? tono : fondo.map((v) => Math.round(v / 6) * 6)).map(Math.round).join(' ')})`;
    if (css !== colorPuesto) raiz.style.setProperty('--color-fondo', (colorPuesto = css));
  }

  // ── Cada fotograma ──────────────────────────────────────────────────────────
  let anterior = performance.now();
  let acumulado = 0;
  let muestras = 0;
  let limpio = false;
  let andando = false;
  let movida = 0; // la última vez que se desplazó o cambió algo
  let pulso = 0;
  let turnoLeer = 0;
  function andar() {
    movida = performance.now();
    turnoLeer = 0;
    if (hayRaton) dormidas = false;
    if (andando || parada) return;
    andando = true;
    anterior = pulso = movida;
    requestAnimationFrame(cuadro);
  }
  for (const ev of ['scroll', 'resize', 'click', 'input', 'focusin', 'focusout']) addEventListener(ev, andar, { passive: true });
  for (const ev of ['pointerover', 'pointermove']) addEventListener(ev, (e) => { if ((e as PointerEvent).pointerType === 'mouse') andar(); }, { passive: true });
  // Un filtro, una captura que llega: la página cambia de alto sin que nadie la desplace
  new ResizeObserver(andar).observe(document.body);

  function cuadro(ahora: number) {
    // Con el ataque en directo abierto (src/scripts/directo.ts) la página está tapada
    if (parada || raiz.classList.contains('en-directo')) return void (andando = false);
    // Parada del todo: ni partículas ni nada que se mueva. La despierta andar()
    if (limpio && ahora - movida > 1500) return void (andando = false);
    requestAnimationFrame(cuadro);
    // Si el equipo no llega: primero menos resolución y, si no basta, menos partículas
    const entre = Math.max(0, ahora - pulso) / 1000;
    pulso = ahora;
    if (!limpio && entre < 0.5) {
      acumulado += entre;
      if (++muestras === 90) {
        if (acumulado / 90 > 1 / 42) {
          if (nitidez > 1.1) {
            nitidez = Math.max(1, nitidez * 0.75);
            ajustarLienzo();
          } else if (activa > N * 0.4) activa = Math.floor(activa * 0.75);
        }
        acumulado = muestras = 0;
      }
    }
    const reposo = dormidas && ahora - movida > 1200;
    if (!toca(ahora - anterior, reposo)) return;
    const real = Math.max(0, ahora - anterior) / 1000, dt = Math.min(real, 1 / 30);
    anterior = ahora;
    // Sin movimiento, basta con mirar la página de vez en cuando
    if (ahora - movida < 300 || turnoLeer-- <= 0) {
      leerPagina();
      turnoLeer = 10;
    }
    const t = ahora / 1000, m = movil(), suave = 1 - Math.exp(-dt * 4.5);
    raton.sx += (raton.x - raton.sx) * suave;
    raton.sy += (raton.y - raton.sy) * suave;

    let ojo: number[], ve: number[], dz = [0, 0], tono: V3, v2: number[];
    if (modo === 'red') {
      const c = camino(q), s = camino(q + 0.5), a = angulo(q), l = m ? 11.5 : 8.2, g = Math.max(0, q) / (SALTOS - 1);
      ojo = [c[0] + Math.sin(a) * l + raton.sx * 1.2, c[1] + 1 + raton.sy, c[2] + Math.cos(a) * l];
      ve = c.map((v, k) => v + (s[k] - v) * 0.1);
      dz = m ? [0, 0.36] : [0.38, 0.04];
      tono = mezcla(INICIO, AVANCE, g);
      v2 = [0.05, 0, 1, q + 0.25];
    } else {
      ojo = [raton.sx * 1.3, raton.sy * 0.8, planoZ + D];
      ve = [0, 0, planoZ];
      if (modo === 'final') [tono, v2] = [FINAL, [0.02, 1, 0, 99]];
      else if (SALTOS && modo !== 'titulo') [tono, v2] = [DESPUES, [0.03, 0.35, 0, 99]];
      else [tono, v2] = [INICIO, [0.02, 0, 0, -1]];
    }
    if (lectura) {
      // En saltos pequeños: cambiar el color repinta la página entera
      const r = lectura.getBoundingClientRect(), leido = Math.min(1, Math.max(0, (innerHeight * 0.4 - r.top) / Math.max(1, r.height - innerHeight * 0.4)));
      tono = mezcla(INICIO, DESPUES, Math.round(leido * 40) / 40);
      fondo.splice(0, 3, ...tono);
    } else hacia(fondo, tono, 1 - Math.exp(-dt * 3));
    pintarFondo(tono);

    if (modo === 'nada') {
      // Nada que dibujar: el lienzo se queda con el color del fondo
      if (!limpio) lienzo.style.visibility = 'hidden';
      limpio = true;
      muestras = acumulado = 0;
      return;
    }
    if (limpio) lienzo.style.visibility = '';
    limpio = false;
    const kc = 1 - Math.exp(-dt * 3.6);
    hacia(cam, ojo, kc);
    hacia(mira, ve, kc);
    hacia(desp, dz, kc);
    vis.flota += (v2[0] - vis.flota) * suave;
    vis.blanco += (v2[1] - vis.blanco) * suave;
    vis.linea += (v2[2] - vis.linea) * suave;
    vis.caido = v2[3] > 50 || v2[3] < -0.9 ? v2[3] : (vis.caido > 50 ? SALTOS : vis.caido) + (v2[3] - Math.min(vis.caido, SALTOS)) * suave;

    const z = norma(cam.map((c, k) => c - mira[k])), x = norma(cruz([0, 1, 0], z)), y = cruz(z, x);
    base = [x, y, z] as V3[];
    const d = rayo(raton.x, raton.y);

    // Cada partícula va a su sitio con un muelle; el ratón y las ondas la apartan
    const R = modo === 'red' ? 1.1 : 1.25, R2 = R * R;
    const [ox, oy, oz] = cam, [dx, dy, dzz] = d;
    const calcular = !dormidas || ondas.length > 0;
    // Con el ratón parado encima se quedan apartadas, pero quietas
    let quietas = !ondas.length && (!hayRaton || ahora - movida > 1200);
    if (calcular) for (let i = 0, j = 0; i < activa; i++, j += 3) {
      const k = rigidez[i], f = 1.7 * Math.sqrt(k);
      let ax = (meta[j] - pos[j]) * k - vel[j] * f;
      let ay = (meta[j + 1] - pos[j + 1]) * k - vel[j + 1] * f;
      let az = (meta[j + 2] - pos[j + 2]) * k - vel[j + 2] * f;
      if (hayRaton) {
        const ex = pos[j] - ox, ey = pos[j + 1] - oy, ez = pos[j + 2] - oz, s = ex * dx + ey * dy + ez * dzz;
        const nx = ex - dx * s, ny = ey - dy * s, nz = ez - dzz * s, r2 = nx * nx + ny * ny + nz * nz;
        if (r2 < R2 && s > 0) {
          const r = Math.sqrt(r2) + 0.05, g = ((1 - r / R) * 95) / r;
          ax += nx * g;
          ay += ny * g;
          az += nz * g + (datos[j + 1] - 0.3) * 40 * (1 - r / R);
        }
      }
      vel[j] += ax * dt;
      vel[j + 1] += ay * dt;
      vel[j + 2] += az * dt;
      if (ondas.length) for (const o of ondas) {
        const ex = pos[j] - o.o[0], ey = pos[j + 1] - o.o[1], ez = pos[j + 2] - o.o[2];
        const r = Math.sqrt(ex * ex + ey * ey + ez * ez) + 0.01, g = 1 - Math.abs(r - o.r) / 0.9;
        if (g > 0) {
          const e = (g * 130 * dt * Math.max(0, 1 - o.r / 16)) / r;
          vel[j] += ex * e;
          vel[j + 1] += ey * e;
          vel[j + 2] += ez * e + (datos[j + 1] - 0.4) * e * 6;
        }
      }
      pos[j] += vel[j] * dt;
      pos[j + 1] += vel[j + 1] * dt;
      pos[j + 2] += vel[j + 2] * dt;
      if (quietas && Math.abs(vel[j]) + Math.abs(vel[j + 1]) + Math.abs(vel[j + 2]) + (hayRaton ? 0 : Math.abs(meta[j] - pos[j]) + Math.abs(meta[j + 1] - pos[j + 1]) + Math.abs(meta[j + 2] - pos[j + 2])) > 0.02) quietas = false;
    }
    if (calcular) dormidas = quietas;
    for (const o of ondas) o.r += dt * 13;
    while (ondas.length && ondas[0].r > 16) ondas.shift();

    gl.clearColor(fondo[0] / 255, fondo[1] / 255, fondo[2] / 255, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (calcular) gl.bufferSubData(gl.ARRAY_BUFFER, 0, pos);
    gl.uniformMatrix4fv(U.V, false, [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -punto(x, cam), -punto(y, cam), -punto(z, cam), 1]);
    gl.uniform4f(U.P, innerHeight / (FOV * innerWidth), 1 / FOV, desp[0], desp[1] + (modo === 'titulo' ? (2 * scrollY) / innerHeight : 0));
    gl.uniform3fv(U.ro, cam);
    gl.uniform3fv(U.rd, d);
    gl.uniform1f(U.t, t % 1000);
    gl.uniform1f(U.caido, vis.caido);
    gl.uniform1f(U.flota, vis.flota);
    gl.uniform1f(U.blanco, vis.blanco);
    gl.uniform1f(U.linea, vis.linea);
    gl.uniform1f(U.cerca, hayRaton);
    gl.uniform1f(U.tam, lienzo.height * (tamPalabra + ((m ? 0.075 : 0.085) - tamPalabra) * vis.linea));
    if (vis.linea > 0.02 && aristas.length) {
      gl.uniform1f(U.trazo, 0.4 * vis.linea);
      gl.drawElements(gl.LINES, aristas.length, gl.UNSIGNED_SHORT, 0);
    }
    gl.uniform1f(U.trazo, 0);
    gl.drawArrays(gl.POINTS, 0, activa);
  }
  medir();
  raiz.classList.add('escena-lista');
  andar();
}
