# Las ilustraciones de las cartas

Cada una es una escena 3D escrita en Python y dibujada con Blender, sin abrirlo: `voleur.py`, `forest.py` y
`administrator.py` para los write-ups, y `ejpt.py`, `cpts.py`, `bscp.py` y `sellada.py` para las certificaciones. Lo común (materiales, el encapuchado, la niebla, la cámara) está en `comun.py`. La web no necesita nada
de esta carpeta para construirse.

```bash
python3 -m venv v && v/bin/pip install bpy scikit-image pillow      # unos 430 MB
v/bin/python forest.py $PWD/prueba.png 360 503 24                   # un boceto, medio minuto

mkdir -p r/forest                                                   # la buena, unos 10 minutos
v/bin/python forest.py $PWD/r/forest/mascara.png 1008 1408 64 mascara
v/bin/python forest.py $PWD/r/forest/todo.png 1008 1408 80 todo .1,.9,.18,.5
v/bin/python forest.py $PWD/r/forest/fondo.png 1008 1408 80 fondo
v/bin/python componer.py r/forest .1 .5 ../public/cartas/forest 1.25
```

El encapuchado va en su propia imagen (`figura.webp`) para que se mueva por delante del fondo al inclinar la carta.

Con las dos imágenes en `public/cartas/<write-up>/`, su entrada en `src/data/cartas.ts` y la web construida,
`node arte/compartir.mjs <write-up>` hace la imagen que se ve al compartir el enlace.

Las de las certificaciones van en `public/certificaciones/<id>/` y no tienen imagen para compartir. En `sellada.py`, que vale
para cualquiera que esté pendiente, lo que se mueve por delante son las cadenas y el sello: su recorte es `.1,.9,.36,.86`, y
en `componer.py`, `.1 .86`.

## El sobre de la colección

`sobre.py` dibuja el sobre cerrado de `/coleccion/`, con fondo transparente, en menos de un minuto (el comando está en su primera
línea; necesita `npm ci` hecho). El corte y la animación los hace la página. La imagen para compartir sale con `node arte/compartir.mjs coleccion`.

## La carta del visitante

`visitante.py` es el encapuchado de frente, con el objeto de cada especialidad entre las manos (`OBJETO=web`, `directorio`…).
`PY=v/bin/python ./visitante.sh osint` hace la buena de una, y sin nombre, las siete (una media hora). Van a `public/visitante/`:
una figura por especialidad y un fondo por tono de luz (`brasa`, `hielo` y `vela`). La imagen para compartir, con la web
construida: `node arte/compartir.mjs carta`.

## Los hechizos del blog

Cada entrada tiene la suya: una escena con el nombre de la entrada (`nopac.py`, `dpapi-offline.py`…) y lo común a todas (la
luz de hielo, el círculo, la nave, el cementerio) en `hechizo.py`. Aquí no hay encapuchado: flota el objeto. El rojo queda
solo para lo comprometido. Necesitan `npm ci` hecho, porque cogen de ahí la letra.

```bash
v/bin/python nopac.py $PWD/prueba.png 360 503 20                    # un boceto, unos segundos
./hechizo.sh nopac                                                  # la buena, a public/hechizos/nopac/
```

Después, su entrada en `src/data/hechizos.ts`, `npm run build` y `node arte/compartir.mjs nopac`, que rehace también la
imagen de la lista.
