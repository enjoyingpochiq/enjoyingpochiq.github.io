// Al pulsar la caja de un vídeo (src/lib/youtube.mjs) se cambia por el reproductor de YouTube. Antes no se pide
// nada a YouTube ni a Google. La elección no se guarda: cada vídeo necesita su propio clic.
const EMBED = 'https://www.youtube-nocookie.com/embed/';

document.addEventListener('click', (evento) => {
  if (!(evento.target instanceof Element)) return;
  const boton = evento.target.closest<HTMLButtonElement>('button[data-yt-src]');
  const src = boton?.dataset.ytSrc;
  if (!boton || !src?.startsWith(EMBED)) return;

  const iframe = document.createElement('iframe');
  iframe.src = src;
  iframe.title = boton.dataset.ytTitulo || 'Vídeo de YouTube';
  iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
  iframe.allowFullscreen = true;
  // YouTube no reproduce si no sabe desde qué web se incrusta
  iframe.referrerPolicy = 'strict-origin-when-cross-origin';
  iframe.className = 'video-yt__iframe';
  boton.replaceWith(iframe);
  iframe.focus();
});
