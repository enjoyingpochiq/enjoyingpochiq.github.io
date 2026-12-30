// Antes de pintar: si el navegador puede con la escena 3D y no se ha pedido menos movimiento, la página usa su
// maquetación. Sin esta clase, todo el contenido se ve igual, pero quieto (src/styles/escena.css).
// Es un fichero aparte porque la web no lleva JavaScript en línea (Content-Security-Policy).
if (window.WebGLRenderingContext && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.documentElement.classList.add('tres-d');
}
// El álbum de cartas ya abierto: al volver a él o al llegar con un filtro o con el enlace de una carta (src/scripts/coleccion.ts)
if ((history.state && history.state.album) || /[?&]tipo=/.test(location.search) || location.hash.startsWith('#carta-')) {
  document.documentElement.classList.add('album-abierto');
}
