// Vídeos de YouTube que no cargan nada de Google hasta que el lector pulsa «Reproducir».
// Hasta entonces solo hay una caja de la propia web; al pulsar, src/scripts/video-youtube.ts la cambia por el
// reproductor de youtube-nocookie.com. Lo usan las notas (rehype-youtube.mjs) y las páginas (VideoYouTube.astro).

const EMBED = 'https://www.youtube-nocookie.com/embed/';
const ID = /^[A-Za-z0-9_-]{11}$/;
const LISTA = /^[A-Za-z0-9_-]{10,64}$/;

const TEXTOS = {
  es: {
    reproducir: 'Reproducir: ',
    aviso: 'Al pulsar se carga desde YouTube: Google recibirá tu IP y puede guardar datos en tu navegador.',
    ver: 'Ver en YouTube',
    privacidad: 'Privacidad',
    enlacePrivacidad: '/privacidad/#videos',
    video: 'Vídeo de YouTube',
    lista: 'Lista de reproducción de YouTube',
  },
  en: {
    reproducir: 'Play: ',
    aviso: 'Clicking loads it from YouTube: Google will receive your IP address and may store data in your browser.',
    ver: 'Watch on YouTube',
    privacidad: 'Privacy',
    enlacePrivacidad: '/en/privacy/#videos',
    video: 'YouTube video',
    lista: 'YouTube playlist',
  },
};

// «90», «90s», «1m30s», «1h2m3s» → segundos
function segundos(valor) {
  if (!valor) return 0;
  if (/^\d+$/.test(valor)) return Number(valor);
  const m = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(valor);
  return m ? Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0) : 0;
}

/**
 * Lee un enlace de YouTube (watch?v=, youtu.be/, shorts/, live/, embed/, youtube-nocookie.com, playlist?list=).
 * Si no es de YouTube, null.
 * @param {string} enlace
 */
export function leerYouTube(enlace) {
  let url;
  try {
    url = new URL(String(enlace).trim());
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
  const host = url.hostname.toLowerCase().replace(/^(www|m)\./, '');
  const [primera, segunda] = url.pathname.split('/').filter(Boolean);
  let id = null;
  let vertical = false;
  if (host === 'youtu.be') id = primera;
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    if (primera === 'watch') id = url.searchParams.get('v');
    else if (['embed', 'shorts', 'live', 'v'].includes(primera) && segunda !== 'videoseries') {
      id = segunda;
      vertical = primera === 'shorts';
    } else if (primera !== 'playlist' && !(primera === 'embed' && segunda === 'videoseries')) return null;
  } else return null;

  if (id && !ID.test(id)) return null;
  const lista = url.searchParams.get('list');
  const conLista = lista && LISTA.test(lista) ? lista : null;
  if (!id && !conLista) return null;
  const inicio = id ? segundos(url.searchParams.get('t') ?? url.searchParams.get('start')) : 0;

  const embed = new URL(EMBED + (id ?? 'videoseries'));
  if (conLista) embed.searchParams.set('list', conLista);
  if (inicio) embed.searchParams.set('start', String(inicio));
  embed.searchParams.set('autoplay', '1'); // ya has pulsado: que no haga falta un segundo clic
  embed.searchParams.set('rel', '0'); // al acabar, vídeos del mismo canal

  let ver;
  if (!id) ver = `https://www.youtube.com/playlist?list=${conLista}`;
  else if (vertical) ver = `https://www.youtube.com/shorts/${id}`;
  else {
    const v = new URL('https://www.youtube.com/watch');
    v.searchParams.set('v', id);
    if (conLista) v.searchParams.set('list', conLista);
    if (inicio) v.searchParams.set('t', `${inicio}s`);
    ver = v.href;
  }
  return { id, lista: conLista, inicio, vertical, embed: embed.href, ver };
}

const escapar = (texto) =>
  String(texto)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

// «Título|640» en Obsidian: el 640 es un tamaño. «YouTube video player» es el título que pone YouTube a todo
function limpiarTitulo(titulo) {
  const limpio = String(titulo ?? '')
    .replace(/\|\s*\d+(x\d+)?\s*$/, '')
    .trim();
  return /^youtube video player$/i.test(limpio) ? '' : limpio;
}

/**
 * El HTML de la caja del vídeo, o null si el enlace no es de YouTube.
 * @param {string} enlace
 * @param {string} [titulo]
 * @param {'es' | 'en'} [idioma]
 * @param {string} [poster] una imagen de la propia web
 */
export function htmlVideoYouTube(enlace, titulo, idioma = 'es', poster) {
  const video = leerYouTube(enlace);
  if (!video) return null;
  const t = TEXTOS[idioma] ?? TEXTOS.es;
  const nombre = limpiarTitulo(titulo) || (video.id ? t.video : t.lista);
  return (
    `<figure class="video-yt not-prose${video.vertical ? ' video-yt--vertical' : ''}${poster ? ' video-yt--poster' : ''}">` +
    `<button type="button" class="video-yt__boton" data-yt-src="${escapar(video.embed)}" data-yt-titulo="${escapar(nombre)}">` +
    (poster ? `<img class="video-yt__poster" src="${escapar(poster)}" width="1280" height="720" alt="" decoding="async">` : '') +
    `<span class="video-yt__centro">` +
    `<span class="video-yt__play" aria-hidden="true"><svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor"><path d="M8 5.14v13.72a1 1 0 0 0 1.52.85l10.8-6.86a1 1 0 0 0 0-1.7L9.52 4.29A1 1 0 0 0 8 5.14Z"/></svg></span>` +
    `<span class="video-yt__titulo"><span class="video-yt__oculto">${t.reproducir}</span>${escapar(nombre)}</span>` +
    `</span>` +
    `<span class="video-yt__aviso">${t.aviso}</span>` +
    `</button>` +
    `<figcaption class="video-yt__pie">` +
    `<a href="${escapar(video.ver)}">${t.ver}</a><span aria-hidden="true">·</span><a href="${t.enlacePrivacidad}">${t.privacidad}</a>` +
    `</figcaption>` +
    `</figure>`
  );
}
