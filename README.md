# enjoyingpochiq.github.io

Mi web: write-ups de máquinas retiradas, técnicas, investigaciones, apuntes y certificaciones.
Está hecha con Astro y Tailwind, y GitHub la publica sola cada vez que se sube algo a `main`.

**Web:** https://alexherv.com

## En local

```bash
npm ci          # la primera vez
npm run dev     # la web en http://localhost:4321, se recarga al guardar
npm run build   # lo mismo que hace GitHub antes de publicar
```

## Dónde se cambia cada cosa

| Qué | Dónde |
|---|---|
| Nombre, correo, enlaces y herramientas | `src/data/perfil.ts` |
| Certificaciones y módulos terminados | `src/data/certificaciones.ts` |
| Write-ups | `src/content/writeups/` |
| Blog: técnicas, investigaciones, apuntes y certificaciones | `src/content/blog/` |
| Colores y tipografía | `src/styles/global.css` |
| Máquina que se recorre en 3D en la portada | `src/data/portada.ts` |
| Pasos, salidas y red del ataque en directo | `src/data/directos.ts` |
| Hechizos del blog en acción | `src/data/directos-blog.ts` |
| Dibujos y entradas de cada técnica del mapa | `src/data/mapa.ts` |
| Vídeo de YouTube de cada write-up | `src/data/videos.ts` y `public/videos/` |
| Cartas de los write-ups | `src/data/cartas.ts` y `public/cartas/` |
| Cartas de hechizo del blog | `src/data/hechizos.ts` y `public/hechizos/` |
| Cartas de las certificaciones | `src/data/cartas-cert.ts` y `public/certificaciones/` |
| Álbum con todas las cartas y su sobre | `src/components/PaginaColeccion.astro` y `src/scripts/coleccion.ts` |
| Especialidades, rangos y textos de la carta del visitante | `src/data/visitante.ts` y `public/visitante/` |
| Técnica y explicación de cada comando de la chuleta | `src/data/chuleta.ts` |

## Escena 3D

Los títulos, la portada y las palabras de las listas están hechos de partículas (`src/scripts/escena.ts`, WebGL sin
librerías). Gris es lo que sigue intacto y rojo, lo que ya ha
caído; los colores son las variables `--escena-…` de `src/styles/global.css`. La palabra de cada publicación sale sola de su título, sus etiquetas o su cadena (`palabraPost` y `palabraWriteup`
en `src/lib/contenido.ts`). Si el navegador no tiene WebGL o se ha pedido menos movimiento, sale el mismo diseño, quieto.

En móviles y tabletas la escena y el mapa gastan menos (`src/scripts/ritmo.ts`): lienzo a 1,5 píxeles por punto, 30 fotogramas
por segundo en reposo y ninguno cuando no hay partículas a la vista. Si aun así el equipo no llega, baja sola la resolución
y, después, el número de partículas.

## Mapa de técnicas

`/mapa/` (y `/en/map/`) enseña en 3D el camino de cada máquina hasta root o SYSTEM y dónde se cruzan. Sale solo de la
`cadena` de los write-ups: al publicar una máquina nueva aparece su camino, y se cruza con otro si un paso se llama igual
(lo que va entre paréntesis no cuenta: «Kerberoasting dirigido (WriteSPN)» y «Kerberoasting dirigido» son la misma). En
`src/data/mapa.ts` se puede elegir el dibujo de una técnica y las entradas que la explican. Cada nodo tiene su enlace
(`/mapa/#dcsync`). Debajo está todo en texto, que es lo que se ve sin WebGL o con menos movimiento.

## Ataque en directo

El botón «Ver el ataque en directo» de un write-up reproduce la intrusión a pantalla completa: la terminal se escribe sola y el
mapa de la red va cayendo. `/writeups/voleur/#directo` lo abre directamente. Un write-up tiene el botón si está en
`src/data/directos.ts`, y ahí van sus nodos (qué son, dónde están y desde cuál se llega) y sus pasos. En cada comando, `ve` y
`cae` dicen qué nodos se descubren y cuáles caen; los tiempos se calculan solos (`src/lib/directo.ts`). Las salidas son las de las
capturas: lo tapado va como `█████` y, si no hay salida, no se pone. Con menos movimiento se pasa de paso en paso, sin reproducción.

En las entradas del blog es «el hechizo en acción» (`/blog/nopac/#directo`): dura menos de un minuto y enseña una sola idea, por qué
funciona la técnica. Está en `src/data/directos-blog.ts` y la entrada tiene que tener carta, porque al final se gira y muestra cómo se
rompe. Además de `ve` y `cae`, un comando puede cambiar el nombre de un nodo (`nombra`), sacudirlo (`falla`), elegir a qué mira la
cámara (`mira`), borrarlo (`quita`) o enseñar una consulta SQL en grande (`consulta`). Un nodo puede convertirse en otro al caer
(`luego`) o salir de otro sitio (`parte`), y con `descubre` el mapa se enciende en blanco en lugar de caer en rojo.

## Cartas de los write-ups

Cada write-up que esté en `src/data/cartas.ts` lleva su carta en la lista y al lado del título (`src/components/Carta.astro`), y es
lo que se ve al compartir el enlace. La dificultad y los pasos salen de la cabecera del write-up. Si cambias algo que salga en la carta,
o publicas una carta nueva, repite las imágenes para compartir con `node arte/compartir.mjs`: las de cada write-up y la de
la lista, con las tres últimas. Un write-up sin carta se publica igual, con la imagen de
siempre. Cómo se hacen las ilustraciones: `arte/README.md`.

## Cartas de las certificaciones

En la portada, cada certificación de `src/data/certificaciones.ts` lleva su carta (`src/components/CartaCert.astro`), y su
acabado sale del `estado`: holográfica si está `obtenida`; con el marco encendido según los módulos terminados si está
`en-curso`; y sellada, con cadenas, si está `pendiente`. Al aprobar una basta con cambiar el `estado` y poner el `año` y la
`credencial`. Lo que dice cada carta está en `src/data/cartas-cert.ts`; una certificación que no esté ahí sale sin carta.

## La colección

`/coleccion/` (y `/en/collection/`) junta todas las cartas en un álbum que empieza con un sobre cerrado: se pulsa o se rasga
arrastrando, y las cartas salen volando a su hueco. Sale solo de los datos de arriba, así que una carta nueva aparece sin tocar
nada. `?tipo=writeup`, `certificacion` o `hechizo` lo abre ya filtrado, y `#carta-<id>` (`/coleccion/#carta-ejpt`), con esa carta
de cerca. Con menos movimiento, sin WebGL o sin JavaScript no hay sobre: el álbum está abierto. En pequeño usa las imágenes a la
mitad (`fondo-504.webp` y `figura-504.webp`), que tienen que estar al lado de las grandes.

## La carta del visitante

En `/carta/` (y `/en/card/`) cada persona escribe su alias, elige especialidad y rango, y se descarga su carta (1080 × 1350) con
el enlace a la web. Las partículas del título escriben el alias, y del alias sale también un sello único
(`src/scripts/sello.ts`). Todo se hace en su navegador (`src/scripts/visitante.ts`) y no se envía ni se guarda nada: si eso
cambia, hay que cambiar `/privacidad/#carta` y `/en/privacy/#card`. La imagen se dibuja aparte de la página, en `dibujar()`: un
cambio en el aspecto de la carta hay que hacerlo en los dos sitios.

## Chuleta de comandos

`/chuleta/` (y `/en/cheatsheet/`) reúne los comandos de los write-ups y del blog por técnica, con buscador y botón de copiar. Sale
sola de los bloques de código `bash`, `powershell`, `cypher`, `sql` y `text`: si un bloque lleva varios comentarios, cada uno
explica el comando que tiene debajo. En `src/data/chuleta.ts` están la técnica y la explicación de cada comando, y los datos de
laboratorio que se cambian por huecos como `<IP>` o `<usuario>`. Un comando nuevo sin regla sale en «Otros», y al construir la
web se avisa de cuál es. `?tecnica=dcsync` la abre ya filtrada.

## Buscador

`/buscar/` (y `/en/search/`) busca en el texto completo de los write-ups, el blog, los temas, los proyectos, las
certificaciones y las herramientas, sin distinguir tildes ni mayúsculas. El índice se genera solo al construir la web
(`src/lib/indice.ts`) y los borradores no entran. La búsqueda se hace en el navegador, sin servicios externos
(`src/scripts/buscador.ts`), y la usan también las cajas del blog y de los write-ups.

## Publicar desde la bóveda de Obsidian

```bash
npm run publicar             # copia lo marcado, te enseña qué cambia y lo sube si dices que sí
npm run publicar -- --ver    # para verlo antes en http://localhost:4321
```

Solo se publican las notas con `publish: true` y un `tipo`. El resto de la bóveda no sale del equipo.
La bóveda se busca en `~/Documentos/eJPT`; si está en otro sitio: `BOVEDA=/ruta npm run publicar`.

Un write-up:

```yaml
---
publish: true
tipo: writeup
plataforma: HackTheBox
so: Linux
dificultad: Fácil        # fácil, media, difícil o insana
area: Active Directory   # opcional: el tema (ver abajo)
cadena: [SMB anónimo, CVE-2007-2447]   # los pasos del ataque; root o SYSTEM se añade solo
video: https://youtu.be/…   # opcional: el write-up en vídeo, sale arriba
fecha: 2026-10-13        # si no la pones, se usa la de la última edición
tags: [SMB, CVE-2007-2447]
resumen: Una frase para las listas (opcional)
---
```

Cualquier otra nota:

```yaml
---
publish: true
tipo: técnica            # técnica, investigación, apuntes o certificación
certificacion: CPTS      # opcional: si es de la preparación de una certificación
area: Active Directory   # opcional: el tema (ver abajo)
fase: 4                  # opcional: la fase del playbook, por número o por nombre
publicadas: 1            # opcional, si sale por partes: las que ya están (ver abajo)
proximamente:            # opcional: lo que falta, en orden
  - titulo: "Técnica 2: …"
    fecha: 2026-12-11 20:00   # hora de Madrid; con fecha sale una cuenta atrás
  - "Técnica 3: …"           # sin fecha, solo el título
fecha: 2026-10-13
tags: [Web, SSRF]
---
```

- El título es el nombre de la nota. Si quieres otro, pon `titulo:` (o `maquina:` en un write-up).
- Una entrada que sale por partes: publica lo que tengas y pon en `proximamente` lo que falta. Debajo del texto sale «Lo siguiente» con la próxima parte, una cuenta atrás si tiene fecha (si la fecha pasa sin publicarla, dice «ya casi está»), la barra «parte 2 de 4» si pones `publicadas`, lo que viene después y los enlaces a LinkedIn y al RSS. Cuando publiques la siguiente parte, quítala de la lista, sube `publicadas` y pon `actualizado` con la fecha del día.
- `area` y `fase` ordenan la web por temas. Cada área con algo publicado tiene su página (`/temas/active-directory/`, y `/en/topics/…` si hay algo en inglés), con las entradas agrupadas por fase y los write-ups del área. En la entrada salen las migas «Temas / Active Directory» y la fase. Áreas: Active Directory, Web, Infraestructura, Windows y Linux. Fases, como en el playbook: 0 Preparación, 1 Reconocimiento, 2 Enumeración, 3 Explotación, 4 Escalada de privilegios, 5 Movimiento lateral (pivoting), 6 Credenciales (cracking), 7 Persistencia, 8 Limpieza y 9 Evidencias y reporte. Si la nota no lleva `area`, vale la carpeta de la bóveda en la que está (`Active Directory/`, `Web/`, `Servicios/`…). Las áreas y las fases están en `src/lib/taxonomia.mjs`.
- Las imágenes pegadas en Obsidian (`![[captura.png]]`) se copian solas.
- Si cambias algo importante de una nota ya publicada, añade `actualizado: 2026-12-03` (la fecha del cambio). La web enseña «Actualizado el…», y Google lo ve en los datos estructurados y en el sitemap, así que vuelve a pasar antes.
- Una entrada del blog en inglés: la nota traducida, con `idioma: en` y el mismo `slug` que la española (si el nombre del fichero ya coincide, no hace falta `slug`). Sale en `/en/blog/<slug>/`, cada versión enlaza a la otra (selector ES/EN, «Read in English» y `hreflang`) y la portada y las listas en inglés (`/en/blog/` y `/en/writeups/`, solo con lo traducido) la muestran en inglés. También sale en el RSS en inglés (`/en/rss.xml`). A mano, va en `src/content/blog/en/` con el mismo nombre de fichero que la española.
- Un vídeo de YouTube se pone como en Obsidian, con el enlace como si fuera una imagen: `![Título del vídeo](https://youtu.be/…)` (también vale el `<iframe>` de «Compartir → Insertar»). En la web sale una caja que no carga nada de YouTube hasta que se pulsa, así que no hace falta aviso de cookies; está explicado en `/privacidad/#videos` (y en inglés en `/en/privacy/#videos`: si cambias una página, cambia la otra).
- Los enlaces a notas que no publicas quedan como texto normal, y los comentarios `%%…%%` no salen.
- De la cabecera solo se copian los campos de arriba: cualquier otro dato que tengas ahí no se publica.
- Si quitas `publish: true`, la nota se retira en la siguiente publicación. Pero sigue en el historial de este repositorio, que es público: lo que se publica, mejor darlo por publicado para siempre.
- De HackTheBox, solo máquinas retiradas. Y nada de clientes.

El script apunta lo que publicó en `src/content/.boveda.json` para saber qué retirar después. Lo que escribas a mano en `src/content` no lo toca.
