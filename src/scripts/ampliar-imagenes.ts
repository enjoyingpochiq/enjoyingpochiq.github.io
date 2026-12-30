// Las capturas de la nota se amplían al pulsarlas. Se abren ajustadas a la pantalla; si así se quedarían
// demasiado pequeñas para leerlas (las anchas, en el móvil), se abren ampliadas y se desplazan.
// Sin JavaScript, la imagen se queda como está.
const ingles = document.documentElement.lang === 'en';
const TEXTO = ingles
  ? { ampliar: 'Enlarge', captura: 'Screenshot', cerrar: 'Close', ajustar: 'Fit to screen' }
  : { ampliar: 'Ampliar', captura: 'Captura', cerrar: 'Cerrar', ajustar: 'Ajustar a la pantalla' };

const MARGEN = 12; // a cada lado de la imagen ajustada
const ESCALA_MAXIMA = 1.5; // las capturas pequeñas crecen hasta aquí; más, se ven borrosas
const ESCALA_LEGIBLE = 0.6; // por debajo de esto, mejor abrirla ampliada

const imagenes = [...document.querySelectorAll<HTMLImageElement>('.prosa img')].filter((i) => !i.closest('a, button'));
if (imagenes.length) preparar(imagenes);

function crearBoton(texto: string) {
  const boton = document.createElement('button');
  boton.type = 'button';
  boton.textContent = texto;
  return boton;
}

function preparar(imagenes: HTMLImageElement[]) {
  const visor = document.createElement('dialog');
  visor.className = 'visor';
  const barra = document.createElement('div');
  barra.className = 'visor__barra';
  const pie = document.createElement('p');
  const tamano = crearBoton(TEXTO.ampliar);
  const cerrar = crearBoton(TEXTO.cerrar);
  barra.append(pie, tamano, cerrar);
  // Recibe el foco al abrir: así las flechas del teclado desplazan la captura
  const lienzo = document.createElement('div');
  lienzo.className = 'visor__lienzo';
  lienzo.tabIndex = 0;
  lienzo.autofocus = true;
  lienzo.setAttribute('role', 'group');
  const grande = document.createElement('img');
  lienzo.append(grande);
  visor.append(lienzo, barra);
  document.body.append(visor);

  let ampliada = false;

  const escalaAjustada = () =>
    Math.min(
      (lienzo.clientWidth - 2 * MARGEN) / grande.naturalWidth,
      (lienzo.clientHeight - 2 * MARGEN) / grande.naturalHeight,
      ESCALA_MAXIMA,
    );

  // Ampliada se ve al menos a su tamaño real; si es estrecha, crece hasta el ancho de la pantalla
  const escalaAmpliada = () =>
    Math.max(1, Math.min((lienzo.clientWidth - 2 * MARGEN) / grande.naturalWidth, ESCALA_MAXIMA));

  function pintar() {
    if (!visor.open || !grande.naturalWidth) return;
    const ajustada = escalaAjustada();
    const cabe = ajustada >= escalaAmpliada();
    const escala = ampliada && !cabe ? escalaAmpliada() : ajustada;
    grande.style.width = `${Math.round(grande.naturalWidth * escala)}px`;
    // Si ampliada ya cabe entera, no hay nada que alternar
    tamano.hidden = cabe;
    tamano.textContent = ampliada ? TEXTO.ajustar : TEXTO.ampliar;
    visor.dataset.modo = cabe ? 'cabe' : ampliada ? 'ampliada' : 'ajustada';
  }

  // Al ampliar, deja en el centro el punto pulsado (de 0 a 1 en cada eje)
  function alternar(x = 0.5, y = 0.5) {
    if (tamano.hidden) return;
    ampliada = !ampliada;
    pintar();
    lienzo.scrollTo({
      left: grande.offsetWidth * x - lienzo.clientWidth / 2,
      top: grande.offsetHeight * y - lienzo.clientHeight / 2,
      behavior: 'instant',
    });
  }

  function abrir(imagen: HTMLImageElement) {
    const nombre = imagen.alt || TEXTO.captura;
    pie.textContent = nombre;
    visor.setAttribute('aria-label', nombre);
    lienzo.setAttribute('aria-label', nombre);
    grande.alt = imagen.alt;
    grande.style.width = '';
    grande.src = imagen.currentSrc || imagen.src;
    visor.showModal();
    const colocar = () => {
      // También si es tan alta que, ajustada, no se vería más grande que en la nota
      const ajustada = escalaAjustada();
      ampliada = ajustada < ESCALA_LEGIBLE || ajustada * grande.naturalWidth <= imagen.offsetWidth;
      pintar();
      lienzo.scrollTo({ left: 0, top: 0, behavior: 'instant' });
    };
    if (grande.complete && grande.naturalWidth) colocar();
    else grande.addEventListener('load', colocar, { once: true });
  }

  tamano.addEventListener('click', () => alternar());
  cerrar.addEventListener('click', () => visor.close());
  grande.addEventListener('click', (e) => {
    const caja = grande.getBoundingClientRect();
    alternar((e.clientX - caja.left) / caja.width, (e.clientY - caja.top) / caja.height);
  });
  // Pulsar fuera de la captura cierra
  lienzo.addEventListener('click', (e) => {
    if (e.target === lienzo) visor.close();
  });
  window.addEventListener('resize', pintar);

  for (const imagen of imagenes) {
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = 'ampliable';
    boton.setAttribute('aria-haspopup', 'dialog');
    boton.setAttribute('aria-label', `${TEXTO.ampliar}: ${imagen.alt || TEXTO.captura}`);
    imagen.replaceWith(boton);
    boton.append(imagen);
    boton.addEventListener('click', () => abrir(imagen));
  }
}
