// El mapa de técnicas en 3D (/mapa/): cada máquina es un camino de partículas que avanza paso a paso hasta el
// centro, donde está SYSTEM, y se cruza con los demás donde comparten técnica. Rojo es lo que ya ha caído.
//
// Lee la red de data-mapa (src/lib/mapa.ts la calcula al construir la web), los nombres de sus botones y las fichas
// de la lista de debajo. Las partículas se mueven en la tarjeta gráfica; aquí solo se decide qué está encendido.
import { puntosDe } from './objetos';
import { ligero, resolucion, toca } from './ritmo';

type V3 = [number, number, number];
interface Datos {
  nodos: { id: string; tipo: 'maquina' | 'tecnica' | 'final'; objeto?: string; pos: V3; comun: boolean }[];
  rutas: number[][];
}

const raiz = document.documentElement;
const seccion = document.querySelector<HTMLElement>('#mapa');
const lienzo = seccion?.querySelector('canvas');

if (seccion && lienzo && raiz.classList.contains('tres-d')) {
  const gl = lienzo.getContext('webgl', { antialias: false, alpha: false });
  if (!gl) raiz.classList.remove('tres-d');
  else
    // Las partículas empiezan escribiendo el título con la letra de los titulares: hay que esperar a que llegue
    Promise.race([document.fonts.load('800 expanded 40px "Archivo Variable"', 'Aa'), new Promise((r) => setTimeout(r, 2500))])
      .catch(() => {})
      .then(() => iniciar(seccion, lienzo, gl));
}

function iniciar(seccion: HTMLElement, lienzo: HTMLCanvasElement, gl: WebGLRenderingContext) {
  const { nodos, rutas } = JSON.parse(seccion.dataset.mapa!) as Datos;
  const botones = [...seccion.querySelectorAll<HTMLButtonElement>('.nodo')];
  const panel = seccion.querySelector<HTMLElement>('.mapa-panel')!;
  const intro = seccion.querySelector<HTMLElement>('.mapa-intro')!;
  const ficha = seccion.querySelector<HTMLElement>('.mapa-ficha')!;
  const contenido = ficha.firstElementChild as HTMLElement;
  const estrecho = () => innerWidth < 1024;
  const azar = Math.random, tau = Math.PI * 2;
  const FOV = Math.tan((25 * Math.PI) / 180);
  const N = innerWidth < 760 ? 13000 : 26000;

  // ── Las piezas: un nodo, o el tramo de una ruta entre dos nodos ─────────────
  const pasa = nodos.map((_, n) => rutas.flatMap((r, ruta) => r.flatMap((m, paso) => (m === n ? [{ ruta, paso }] : []))));
  const tamano = (n: number) => ({ maquina: 1.15, final: 1.7, tecnica: nodos[n].comun ? 1.05 : 0.62 })[nodos[n].tipo];
  type Pieza = { nodo: number } | { ruta: number; paso: number };
  const piezas: Pieza[] = [...nodos.map((_, nodo) => ({ nodo })), ...rutas.flatMap((r, ruta) => r.slice(1).map((_, paso) => ({ ruta, paso })))];
  const peso = piezas.map((p) => ('nodo' in p ? 0.35 + tamano(p.nodo) ** 2 * 1.5 : 1.1));
  const POLVO = 0.1;
  const total = peso.reduce((a, b) => a + b, 0);
  const acumulado = peso.map(((s) => (v: number) => (s += v / total))(0));

  // Cada tramo se curva hacia fuera, para que dos rutas no se pisen
  const control = (a: V3, b: V3, ruta: number): V3 => {
    const m = a.map((v, k) => (v + b[k]) / 2), l = Math.hypot(...a.map((v, k) => b[k] - v));
    const r = Math.hypot(...m) || 1;
    return [m[0] + (m[0] / r) * l * 0.22, m[1] + (ruta % 2 ? -1 : 1) * l * 0.2, m[2] + (m[2] / r) * l * 0.22];
  };
  const esfera = (r: number): V3 => {
    const z = azar() * 2 - 1, t = azar() * tau, s = Math.sqrt(1 - z * z);
    return [r * s * Math.cos(t), r * z, r * s * Math.sin(t)];
  };
  const dibujos = new Map<string, [number, number][]>();
  const dibujo = (nombre: string): V3 => {
    if (!dibujos.has(nombre)) dibujos.set(nombre, puntosDe(nombre));
    const s = dibujos.get(nombre)!, [x, y] = s[Math.floor(azar() * s.length)];
    return [(x + azar() - 100) / 100, (100 - y + azar()) / 100, (azar() - 0.5) * 0.12];
  };
  // El título, en el plano de la cámara
  function titulo(): Float32Array {
    const c = Object.assign(document.createElement('canvas'), { width: 1100, height: 440 }).getContext('2d', { willReadFrequently: true })!;
    const lineas = seccion.dataset.palabra!.split('|');
    const letra = (t: number) => (c.font = `800 expanded ${t}px "Archivo Variable", sans-serif`);
    letra(200);
    const tam = Math.min(200, (200 * 1060) / Math.max(...lineas.map((l) => c.measureText(l).width)));
    letra(tam);
    c.fillStyle = '#fff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    lineas.forEach((l, i) => c.fillText(l, 550, 220 + (i - (lineas.length - 1) / 2) * tam));
    const px = c.getImageData(0, 0, 1100, 440).data, llenos: number[] = [];
    for (let y = 0; y < 440; y += 2) for (let x = 0; x < 1100; x += 2) if (px[(y * 1100 + x) * 4 + 3] > 128) llenos.push(x, y);
    const puntos = new Float32Array(N * 2);
    for (let i = 0; i < N && llenos.length; i++) {
      const j = Math.floor((azar() * llenos.length) / 2) * 2;
      puntos.set([(llenos[j] + azar() * 2) / 550 - 1, (220 - llenos[j + 1] + azar() * 2) / 550], i * 2);
    }
    return puntos;
  }

  const A = new Float32Array(N * 3), B = new Float32Array(N * 3), C = new Float32Array(N * 3), S = new Float32Array(N * 4);
  const pieza = new Int16Array(N);
  const estado = new Float32Array(N * 3); // cuánto ha pasado el frente, cuánto se ve y cuánto crece
  for (let i = 0; i < N; i++) {
    const seed = azar();
    if (azar() < POLVO) {
      const e = esfera(9 + azar() * 16);
      pieza[i] = -1;
      A.set([e[0], e[1] * 0.6, e[2]], i * 3);
      S.set([seed, 0.35 + azar() * 0.5, 2, 0], i * 4);
      continue;
    }
    const x = azar(), k = Math.max(0, acumulado.findIndex((v) => x <= v)), p = piezas[k];
    pieza[i] = k;
    if ('nodo' in p) {
      const n = nodos[p.nodo], r = tamano(p.nodo);
      // Un dibujo mira siempre a la cámara; lo demás es una esfera que gira, con un núcleo en las máquinas
      const e = n.objeto ? dibujo(n.objeto) : esfera(n.tipo === 'maquina' && azar() < 0.3 ? 0.35 : 1);
      A.set(n.pos, i * 3);
      B.set(e.map((v) => v * r), i * 3);
      S.set([seed, (n.tipo === 'tecnica' && !n.comun ? 0.22 : 0.32) + azar() * 0.4, n.objeto ? 0 : 3, 0], i * 4);
    } else {
      const [a, b] = [nodos[rutas[p.ruta][p.paso]].pos, nodos[rutas[p.ruta][p.paso + 1]].pos];
      A.set(a, i * 3);
      B.set(b, i * 3);
      C.set(control(a, b, p.ruta), i * 3);
      S.set([seed, 0.25 + azar() * 0.4, 1, azar()], i * 4);
    }
  }

  // ── WebGL ───────────────────────────────────────────────────────────────────
  const estilo = getComputedStyle(raiz);
  const color = (nombre: string) => {
    const n = parseInt(estilo.getPropertyValue(`--escena-${nombre}`).trim().slice(1), 16);
    return [n >> 16, (n >> 8) & 255, n & 255].map((v) => v / 255);
  };
  const sombreador = (tipo: number, codigo: string) => {
    const s = gl.createShader(tipo)!;
    gl.shaderSource(s, codigo);
    gl.compileShader(s);
    return s;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, sombreador(gl.VERTEX_SHADER, `
    attribute vec3 a, b, c, e; attribute vec4 s; attribute vec2 l;
    uniform mat4 V; uniform vec4 P; uniform vec3 X, Y, Z, ro, rd, centro, intacto, comprometido;
    uniform vec4 onda; uniform float t, nace, tam, raton; uniform vec3 letra;
    varying vec4 k;
    void main(){
      vec3 q; float u = 0.;
      if (s.z < .5) q = a + (X*b.x + Y*b.y + Z*b.z) * e.z;
      else if (s.z < 1.5) {
        // Fluye por su tramo, en una hélice de tres hebras
        u = fract(s.w + t*.07);
        q = mix(mix(a,c,u), mix(c,b,u), u);
        vec3 d = normalize(mix(c-a, b-c, u)), n = normalize(cross(d, vec3(.13,1.,.21))), m = cross(d, n);
        float g = u*14. + floor(s.x*3.)*2.0944 - t*.8, r = (.07 + .05*fract(s.x*31.)) * (.4 + 2.4*u*(1.-u));
        q += (n*cos(g) + m*sin(g)) * r;
      }
      else if (s.z < 2.5) q = a + .4*vec3(sin(t*.2+s.x*40.), cos(t*.17+s.x*70.), sin(t*.15+s.x*90.));
      else { float g = t*.5; q = a + vec3(b.x*cos(g)+b.z*sin(g), b.y, b.z*cos(g)-b.x*sin(g)) * e.z; }
      q += .015*vec3(sin(t*1.7+s.x*40.), cos(t*1.5+s.x*70.), sin(t*1.3+s.x*90.));

      // Del título a la red, cada una a su tiempo y dando un rodeo
      float n = clamp(nace*1.7 - s.x*.7, 0., 1.); n = n*n*(3.-2.*n);
      vec3 p0 = centro + X*(l.x*letra.x+letra.y) + Y*(l.y*letra.x+letra.z);
      float arco = n*(1.-n)*4.;
      q = mix(p0, q, n) + arco*3.*vec3(sin(s.x*60.), cos(s.x*83.), sin(s.x*47.));

      // El ratón las aparta y el clic las sacude
      vec3 w = q - ro; float h = dot(w, rd); vec3 f = w - rd*h; float r2 = dot(f,f);
      q += normalize(f + .001) * raton * .55 * exp(-r2*2.2);
      vec3 o = q - onda.xyz; float r3 = length(o);
      q += o/(r3+.01) * exp(-pow((r3-onda.w)*1.3, 2.)) * 1.5 * max(0., 1.-onda.w/18.);

      vec4 v = V*vec4(q,1.); float z = -v.z;
      gl_Position = vec4(v.x*P.x + P.z*z, v.y*P.y + P.w*z, (z-.1)/200.*z, z);
      float frente = e.x - u;
      float calor = smoothstep(0., .3, frente), chispa = exp(-abs(frente-.08)*9.) * step(-.5, e.x);
      vec3 col = mix(mix(intacto, comprometido, calor), vec3(1.,.93,.86), chispa*.9);
      float brillo = (.45 + .55*fract(s.x*7.)) * (.8 + .2*sin(t*3.*fract(s.x*13.)+s.x*50.));
      gl_PointSize = clamp(tam*s.y*(1.+chispa*1.1+calor*.25)/max(z,.1), 1.2, tam*.3);
      float niebla = mix(1., clamp(1.35 - (z - length(ro-centro))*.055, .22, 1.2), n);
      // Donde se amontonan se suman hasta el blanco: lo rojo brilla menos para seguir siendo rojo
      k = vec4(col, brillo * mix(.95, .75, calor*(1.-chispa)) * mix(1., e.y, n) * niebla * smoothstep(.3,2.5,z));
    }`));
  gl.attachShader(prog, sombreador(gl.FRAGMENT_SHADER, `
    precision mediump float; varying vec4 k;
    void main(){
      float r = length(gl_PointCoord-.5);
      gl_FragColor = vec4(k.rgb, k.a*((1.-smoothstep(0.,.5,r))*.55 + (1.-smoothstep(.16,.26,r))*.6));
    }`));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return void raiz.classList.remove('tres-d');
  gl.useProgram(prog);
  const U = Object.fromEntries(
    ['V', 'P', 'X', 'Y', 'Z', 'ro', 'rd', 'centro', 'intacto', 'comprometido', 'onda', 't', 'nace', 'tam', 'raton', 'letra'].map((u) => [u, gl.getUniformLocation(prog, u)]),
  );
  for (const u of ['intacto', 'comprometido']) gl.uniform3fv(U[u], color(u));
  const [fr, fg, fb] = color('inicio');
  const atributo = (nombre: string, tam: number, valores: Float32Array, uso: number = gl.STATIC_DRAW) => {
    const lugar = gl.getAttribLocation(prog, nombre);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, valores, uso);
    gl.enableVertexAttribArray(lugar);
    gl.vertexAttribPointer(lugar, tam, gl.FLOAT, false, 0, 0);
  };
  atributo('a', 3, A);
  atributo('b', 3, B);
  atributo('c', 3, C);
  atributo('s', 4, S);
  atributo('l', 2, titulo());
  atributo('e', 3, estado, gl.DYNAMIC_DRAW); // el último: es el que se actualiza en cada fotograma
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE);

  // ── Qué está encendido ──────────────────────────────────────────────────────
  // El frente de cada ruta: hasta qué paso ha caído. -1 es intacta
  const frente = rutas.map(() => -1), destino = rutas.map(() => -1), visible = rutas.map(() => 1);
  const crece = nodos.map(() => 1);
  let elegido = -1;
  let turno = 0;
  let siguiente = 0; // cuándo cae sola la próxima máquina, hasta que alguien toca el mapa
  let tocado = false;

  const camara = { giro: 0.5, alto: 0.42, lejos: 1, centro: [0, 0, 0] };
  const meta = { giro: 0.5, alto: 0.42, lejos: 1, centro: [0, 0, 0] };

  function elegir(n: number, conFoco = false) {
    tocado = true;
    movido = performance.now();
    tocadoEn = vida;
    elegido = n;
    const usos = n < 0 ? [] : pasa[n];
    rutas.forEach((r, i) => {
      const paso = Math.max(-1, ...usos.filter((u) => u.ruta === i).map((u) => u.paso));
      // Una máquina cae entera; una técnica enciende el camino que lleva hasta ella
      destino[i] = paso < 0 ? -1 : nodos[n].tipo === 'maquina' ? r.length : paso + 0.6;
      if (paso >= 0) frente[i] = Math.min(frente[i], -0.5);
    });
    botones.forEach((b, i) => {
      b.classList.toggle('elegido', i === n);
      b.setAttribute('aria-pressed', String(i === n));
    });
    intro.hidden = n >= 0;
    ficha.hidden = n < 0;
    if (n < 0) {
      Object.assign(meta, { alto: 0.42, lejos: 1, centro: [0, 0, 0] });
      history.replaceState(history.state, '', location.pathname + location.search);
      return;
    }
    const nodo = nodos[n], li = document.querySelector(`[data-ficha="${CSS.escape(nodo.id)}"]`);
    contenido.replaceChildren(...[...(li?.children ?? [])].map((h) => h.cloneNode(true)));
    contenido.scrollTop = 0;
    history.replaceState(history.state, '', `#${nodo.id}`);
    // La cámara se pone delante del nodo por el lado más corto. Una máquina se ve con toda su ruta
    const [x, , z] = nodo.pos;
    if (Math.hypot(x, z) > 0.5) {
      const a = Math.atan2(x, z) + (nodo.tipo === 'maquina' ? -0.8 : -0.15);
      meta.giro = camara.giro + Math.atan2(Math.sin(a - camara.giro), Math.cos(a - camara.giro));
    }
    const cerca = nodo.tipo === 'tecnica';
    Object.assign(meta, { alto: cerca ? 0.3 : 0.5, lejos: cerca ? 0.7 : 0.95, centro: cerca ? nodo.pos.map((v) => v * 0.8) : [0, 0, 0] });
    if (conFoco) seccion.querySelector<HTMLElement>('.mapa-volver')!.focus({ preventScroll: true });
  }
  for (const b of seccion.querySelectorAll<HTMLButtonElement>('button[data-n]')) {
    // Con el teclado (detail 0), el foco pasa a la ficha; con el ratón no hace falta
    b.addEventListener('click', (e) => { if (!arrastre.movido || e.detail === 0) elegir(Number(b.dataset.n), e.detail === 0); });
  }
  const cerrar = () => {
    const b = botones[elegido];
    const conFoco = ficha.contains(document.activeElement);
    elegir(-1);
    if (conFoco) b?.focus({ preventScroll: true });
  };
  seccion.querySelector('.mapa-volver')!.addEventListener('click', cerrar);
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && elegido >= 0) cerrar(); });

  // ── Arrastrar, ratón y clic ─────────────────────────────────────────────────
  const arrastre = { id: -1, x: 0, y: 0, x0: 0, y0: 0, movido: false };
  const raton = { x: 0, y: 0, hay: 0, suave: 0 };
  const onda = { o: [0, 0, 0], r: 99 };
  let base = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], ojo = [0, 0, 1], P = [1, 1, 0, 0];
  const rayo = (x: number, y: number) => norma([0, 1, 2].map((k) => (base[0][k] * (x - P[2])) / P[0] + (base[1][k] * (y - P[3])) / P[1] - base[2][k]));
  const situar = (e: PointerEvent | MouseEvent) => {
    const r = seccion.getBoundingClientRect();
    raton.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    raton.y = 1 - ((e.clientY - r.top) / r.height) * 2;
  };
  seccion.addEventListener('pointerdown', (e) => {
    arrastre.movido = false;
    if (e.button || (e.target as Element).closest('.mapa-ficha, .mapa-ficha-boton')) return;
    Object.assign(arrastre, { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY });
  });
  addEventListener('pointermove', (e) => {
    if (e.pointerId !== arrastre.id) return;
    if (!arrastre.movido && Math.hypot(e.clientX - arrastre.x0, e.clientY - arrastre.y0) > 6) {
      arrastre.movido = true;
      seccion.classList.add('arrastrando');
    }
    if (!arrastre.movido) return;
    meta.giro -= (e.clientX - arrastre.x) * 0.006;
    if (e.pointerType !== 'touch') meta.alto = Math.min(1.25, Math.max(-0.5, meta.alto + (e.clientY - arrastre.y) * 0.004));
    [arrastre.x, arrastre.y] = [e.clientX, e.clientY];
  });
  const soltar = (e: PointerEvent) => {
    if (e.pointerId !== arrastre.id) return;
    arrastre.id = -1;
    seccion.classList.remove('arrastrando');
  };
  addEventListener('pointerup', soltar);
  addEventListener('pointercancel', soltar);
  seccion.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    raton.hay = 1;
    situar(e);
  });
  seccion.addEventListener('pointerleave', () => (raton.hay = 0));
  seccion.addEventListener('click', (e) => {
    if (arrastre.movido || (e.target as Element).closest('button, a, .mapa-ficha')) return;
    situar(e);
    const d = rayo(raton.x, raton.y), lejos = Math.hypot(...ojo.map((v, k) => v - camara.centro[k]));
    onda.o = ojo.map((v, k) => v + d[k] * lejos);
    onda.r = 0;
  });

  // ── Cada fotograma ──────────────────────────────────────────────────────────
  const norma = (a: number[]) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
  const cruz = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const punto = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  let ancho = 0, alto = 0;
  let nitidez = resolucion();
  let anterior = 0;
  function medir() {
    [ancho, alto] = [seccion.clientWidth, seccion.clientHeight];
    lienzo.width = ancho * nitidez;
    lienzo.height = alto * nitidez;
    anterior = 0; // cambiar el tamaño lo borra: hay que dibujar en este mismo fotograma
    gl.viewport(0, 0, lienzo.width, lienzo.height);
  }
  new ResizeObserver(medir).observe(seccion);
  medir();

  // Los nombres que se pisan: gana el elegido, luego máquinas y final, luego las técnicas comunes y luego lo cercano
  const medidas = botones.map(() => [0, 0]);
  const medirNombres = () => botones.forEach((b, i) => { const s = b.firstElementChild as HTMLElement; medidas[i] = [s.offsetWidth, s.offsetHeight]; });
  medirNombres();
  addEventListener('resize', medirNombres);
  const pantalla = nodos.map(() => [0, 0, 0]);
  const radio = nodos.map(() => 0); // lo que mide su dibujo, para poner el nombre justo debajo
  const corrido = nodos.map(() => 0);
  function despejar() {
    const importancia = (i: number) =>
      (i === elegido ? 1000 : 0) + (nodos[i].tipo !== 'tecnica' ? 200 : nodos[i].comun ? 100 : 0) + (visibleNodo[i] > 0.6 ? 50 : 0) - pantalla[i][2] - (botones[i].classList.contains('tapado') ? 1.5 : 0);
    // Tampoco pueden quedar debajo del texto del panel
    const r = panel.getBoundingClientRect(), s = seccion.getBoundingClientRect();
    const puestos: number[][] = [[r.left - s.left, r.top - s.top + (estrecho() ? 60 : 0), r.right - s.left, r.bottom - s.top]];
    for (const i of nodos.map((_, i) => i).sort((a, b) => importancia(b) - importancia(a))) {
      const x = pantalla[i][0] + corrido[i], y = pantalla[i][1], [w, h] = medidas[i];
      const y0 = y + radio[i] + 4, caja = [x - w / 2 - 4, y0, x + w / 2 + 4, y0 + h];
      const pisa = puestos.some((p) => caja[0] < p[2] && caja[2] > p[0] && caja[1] < p[3] && caja[3] > p[1]);
      botones[i].classList.toggle('tapado', pisa);
      if (!pisa) puestos.push(caja);
    }
  }

  const visibleNodo = nodos.map(() => 1);
  const relPieza = new Float32Array(piezas.length), verPieza = new Float32Array(piezas.length), crecePieza = new Float32Array(piezas.length);
  let activa = N;
  let enPantalla = true;
  let andando = false;
  let parada = false;
  let pulso = 0;
  let tocadoEn = 0;
  let movido = 0; // la última vez que se tocó algo
  let vida = 0;
  let cuadros = 0;
  let suma = 0;
  let muestras = 0;
  const ultimas = new Float32Array(piezas.length * 3); // lo que ya tiene la tarjeta gráfica
  // Con enlace directo a un nodo no hay título: se va a la red
  const directo = nodos.findIndex((n) => `#${n.id}` === decodeURIComponent(location.hash));
  const TITULO = directo < 0 ? 1.3 : 0;

  function cuadro(ahora: number) {
    if (!enPantalla || parada) return void (andando = false);
    requestAnimationFrame(cuadro);
    // Si el equipo no llega: primero menos resolución y, si no basta, menos partículas
    const entre = Math.max(0, ahora - pulso) / 1000;
    pulso = ahora;
    if (entre < 0.5) {
      suma += entre;
      if (++muestras === 90) {
        if (suma / 90 > 1 / 42) {
          if (nitidez > 1.1) {
            nitidez = Math.max(1, nitidez * 0.75);
            medir();
          } else if (activa > N * 0.4) activa = Math.floor(activa * 0.75);
        }
        suma = muestras = 0;
      }
    }
    // Girando sola va tan despacio que con la mitad de fotogramas se ve igual
    if (arrastre.id >= 0 || raton.hay || onda.r < 18 || vida < TITULO + 2.4 || rutas.some((_, i) => frente[i] !== destino[i])) movido = ahora;
    if (!toca(ahora - anterior, ahora - movido > 1500)) return;
    const real = Math.max(0, ahora - anterior) / 1000, dt = Math.min(real, 1 / 20);
    anterior = ahora;
    vida += dt;
    const nace = Math.min(1, Math.max(0, (vida - TITULO) / 2.2));
    if (nace > 0.55) seccion.classList.add('mapa-listo');

    cuadros++;

    // Mientras nadie lo toca, cae una máquina tras otra
    if (!tocado && nace === 1) {
      siguiente -= dt;
      if (siguiente <= 0) {
        destino.fill(-1);
        destino[turno] = rutas[turno].length;
        siguiente = rutas[turno].length / 2.6 + 3;
        turno = (turno + 1) % rutas.length;
      }
    }
    const hayElegido = elegido >= 0;
    rutas.forEach((r, i) => {
      frente[i] = destino[i] > frente[i] ? Math.min(destino[i], frente[i] + dt * 2.6) : Math.max(destino[i], frente[i] - dt * 16);
      const ver = !hayElegido || destino[i] >= 0 ? 1 : 0.22;
      visible[i] += (ver - visible[i]) * (1 - Math.exp(-dt * 5));
    });
    piezas.forEach((p, k) => {
      if ('nodo' in p) {
        const usos = pasa[p.nodo];
        relPieza[k] = Math.max(...usos.map((u) => frente[u.ruta] - u.paso));
        verPieza[k] = visibleNodo[p.nodo] = Math.max(...usos.map((u) => visible[u.ruta]));
        crece[p.nodo] += ((p.nodo === elegido ? 1.45 : 1) - crece[p.nodo]) * (1 - Math.exp(-dt * 6));
        crecePieza[k] = crece[p.nodo];
      } else {
        relPieza[k] = frente[p.ruta] - p.paso;
        // Lo que queda por delante de la técnica elegida se atenúa
        verPieza[k] = visible[p.ruta] * (hayElegido && destino[p.ruta] >= 0 && p.paso > destino[p.ruta] - 0.7 ? 0.35 : 1);
      }
    });
    let cambia = false;
    piezas.forEach((_, k) => [relPieza[k], verPieza[k], crecePieza[k]].forEach((v, h) => {
      if (Math.abs(ultimas[k * 3 + h] - v) < 0.002) return;
      ultimas[k * 3 + h] = v;
      cambia = true;
    }));
    if (cambia) for (let i = 0, j = 0; i < N; i++, j += 3) {
      const k = pieza[i];
      estado[j] = k < 0 ? -9 : relPieza[k];
      estado[j + 1] = k < 0 ? 0.4 : verPieza[k];
      estado[j + 2] = k < 0 ? 1 : crecePieza[k];
    }

    // Cámara
    if (arrastre.id < 0 || !arrastre.movido) meta.giro += dt * (hayElegido ? 0.02 : 0.09);
    const kc = 1 - Math.exp(-dt * 3.4);
    camara.giro += (meta.giro - camara.giro) * (1 - Math.exp(-dt * 6));
    camara.alto += (meta.alto - camara.alto) * kc;
    camara.lejos += (meta.lejos - camara.lejos) * kc;
    camara.centro.forEach((v, k) => (camara.centro[k] += (meta.centro[k] - v) * kc));
    const aspecto = ancho / alto, junto = estrecho();
    const distancia = camara.lejos * (junto ? Math.max(22, 12.5 / (FOV * aspecto)) : Math.max(24, 15 / (FOV * aspecto)));
    const { giro, alto: a } = camara;
    const z = [Math.sin(giro) * Math.cos(a), Math.sin(a), Math.cos(giro) * Math.cos(a)];
    ojo = camara.centro.map((v, k) => v + z[k] * distancia);
    const x = norma(cruz([0, 1, 0], z)), y = cruz(z, x);
    base = [x, y, z];
    P = [1 / (FOV * aspecto), 1 / FOV, junto ? 0 : 0.33, junto ? 0.36 : 0.02];
    raton.suave += (raton.hay * (nace === 1 ? 1 : 0) - raton.suave) * (1 - Math.exp(-dt * 6));
    onda.r += dt * 13;

    gl.clearColor(fr, fg, fb, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (cambia) gl.bufferSubData(gl.ARRAY_BUFFER, 0, estado);
    gl.uniformMatrix4fv(U.V, false, [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -punto(x, ojo), -punto(y, ojo), -punto(z, ojo), 1]);
    gl.uniform4fv(U.P, P);
    gl.uniform3fv(U.X, x);
    gl.uniform3fv(U.Y, y);
    gl.uniform3fv(U.Z, z);
    gl.uniform3fv(U.ro, ojo);
    gl.uniform3fv(U.rd, rayo(raton.x, raton.y));
    gl.uniform3fv(U.centro, camara.centro);
    gl.uniform4f(U.onda, onda.o[0], onda.o[1], onda.o[2], onda.r);
    gl.uniform1f(U.t, vida % 1000);
    gl.uniform1f(U.nace, nace);
    gl.uniform1f(U.raton, raton.suave);
    gl.uniform1f(U.tam, lienzo.height * (junto ? 0.2 : 0.235));
    // El título ocupa el ancho de la pantalla, centrado aunque la red no lo esté
    const mitad = distancia / P[0];
    gl.uniform3f(U.letra, Math.min(mitad * 0.86, (distancia / P[1]) * 1.5), -P[2] * mitad, -P[3] * (distancia / P[1]) * 0.6);
    gl.drawArrays(gl.POINTS, 0, activa);

    // Los nombres siguen a sus nodos. Moverlos recalcula su estilo: si la red solo gira, basta con uno de cada dos
    if (ligero() && cuadros % 2 && arrastre.id < 0 && vida - tocadoEn > 1.5) return;
    nodos.forEach((n, i) => {
      const d = n.pos.map((v, k) => v - ojo[k]), w = -punto(z, d);
      const px = (((punto(x, d) * P[0]) / w + P[2] + 1) / 2) * ancho, py = ((1 - (punto(y, d) * P[1]) / w - P[3]) / 2) * alto;
      pantalla[i] = [px, py, w];
      const r = Math.round((((tamano(i) * crece[i] * (n.objeto ? 0.85 : 1)) / w) * P[1] * alto) / 2);
      if (r !== radio[i]) botones[i].style.setProperty('--radio', `${(radio[i] = r)}px`);
      botones[i].style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px)`;
      // Un nombre no se sale por los lados mientras su dibujo se vea
      const m = medidas[i][0] / 2 + 8, dx = px < 0 || px > ancho ? 0 : Math.round(Math.max(0, m - px) - Math.max(0, px + m - ancho));
      if (dx !== corrido[i]) botones[i].style.setProperty('--dx', `${(corrido[i] = dx)}px`);
      const rel = relPieza[i];
      botones[i].classList.toggle('caido', rel > 0.15);
      botones[i].classList.toggle('apagado', visibleNodo[i] < 0.6);
    });
    if (cuadros % 8 < 2) despejar();
  }
  const andar = () => {
    if (andando || parada) return;
    andando = true;
    anterior = pulso = performance.now();
    requestAnimationFrame(cuadro);
  };
  // Fuera de la pantalla no se dibuja
  new IntersectionObserver(([e]) => {
    enPantalla = e.isIntersecting;
    if (enPantalla) andar();
  }).observe(seccion);
  lienzo.addEventListener('webglcontextlost', () => {
    parada = true;
    raiz.classList.remove('tres-d', 'escena-lista');
  });
  if (directo >= 0) elegir(directo);
  andar();
}
