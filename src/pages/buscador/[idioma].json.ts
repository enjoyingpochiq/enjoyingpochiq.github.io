// El índice del buscador en cada idioma: /buscador/es.json y /buscador/en.json
import type { APIContext } from 'astro';
import { indice } from '../../lib/indice';
import type { Idioma } from '../../lib/contenido';

export const getStaticPaths = () => [{ params: { idioma: 'es' } }, { params: { idioma: 'en' } }];

export async function GET({ params }: APIContext) {
  // NFC: cada letra con tilde es un solo carácter, y así las posiciones del texto sin tildes valen en el original
  return new Response(JSON.stringify(await indice(params.idioma as Idioma)).normalize('NFC'), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}
