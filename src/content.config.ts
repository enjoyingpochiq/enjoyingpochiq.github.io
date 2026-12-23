// Qué campos lleva cada publicación. Los write-ups y las notas que publicas desde la bóveda
// (npm run publicar) llegan ya con estos campos; si escribes una a mano aquí, usa los mismos.
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { ID_AREAS, ID_FASES, normalizarArea, normalizarFase } from './lib/taxonomia.mjs';
import { horaDeMadrid } from './lib/hora';

// «Fácil», «facil» y «FÁCIL» valen lo mismo; también los nombres en inglés de HackTheBox
const normalizar = (valor: unknown) => {
  if (typeof valor !== 'string') return valor;
  const v = valor.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
  const ingles: Record<string, string> = { easy: 'facil', medium: 'media', hard: 'dificil', insane: 'insana' };
  return ingles[v] ?? v;
};

const comunes = {
  fecha: z.coerce.date(),
  tags: z.array(z.string()).default([]),
  // Si has cambiado algo importante después de publicar: Google y el sitemap lo saben y lo vuelven a mirar antes
  actualizado: z.coerce.date().optional(),
  // Una o dos frases para las listas; si no hay, se usa el primer párrafo
  resumen: z.string().optional(),
  // Los borradores solo se ven con «npm run dev», nunca en la web publicada
  borrador: z.boolean().default(false),
  // El tema: Active Directory, Web, Infraestructura, Windows o Linux (src/lib/taxonomia.mjs). Sale en su página
  // de /temas/ y en las migas de pan de arriba
  area: z.preprocess(normalizarArea, z.enum(ID_AREAS as [string, ...string[]]).optional()),
};

const writeups = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/writeups' }),
  schema: z.object({
    maquina: z.string(),
    plataforma: z.string(),
    so: z.string(),
    dificultad: z.preprocess(normalizar, z.enum(['facil', 'media', 'dificil', 'insana'])),
    // Los pasos que llevan de la enumeración al final: [Sesión nula RPC, AS-REP Roasting, …]
    cadena: z.array(z.string()).default([]),
    // URL del vídeo del canal (YouTube), si lo hay: sale arriba del write-up con el reproductor que carga al pulsar
    video: z.string().url().optional(),
    ...comunes,
  }),
});

const blog = defineCollection({
  // Las traducciones al inglés van en blog/en/ con el mismo nombre de fichero que la entrada en español
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: z.object({
    titulo: z.string(),
    tipo: z.preprocess(normalizar, z.enum(['tecnica', 'investigacion', 'apuntes', 'certificacion'])),
    // Si la nota es de la preparación de una certificación: CPTS, CRTP…
    certificacion: z.string().optional(),
    // La fase del playbook en la que se usa: «Escalada de privilegios» o su número (4). En la página del tema,
    // las entradas salen agrupadas por fase
    fase: z.preprocess(normalizarFase, z.enum(ID_FASES as [string, ...string[]]).optional()),
    // Si la entrada se publica por partes: lo que falta, en orden. Sale debajo con cuenta atrás hasta la
    // siguiente si tiene fecha (hora de Madrid, «2026-12-11 20:00»). Vale solo el título o { titulo, fecha }
    proximamente: z
      .array(
        z.union([
          z.string().transform((titulo) => ({ titulo, fecha: undefined as Date | undefined })),
          z.object({ titulo: z.string(), fecha: z.preprocess(horaDeMadrid, z.date().optional()) }),
        ]),
      )
      .default([]),
    // Cuántas partes lleva publicadas, para la barra «parte 2 de 4». Sin esto no sale la barra
    publicadas: z.number().int().positive().optional(),
    ...comunes,
  }),
});

export const collections = { writeups, blog };
