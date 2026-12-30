#!/bin/bash
# La versión buena de un hechizo, de la escena a public/hechizos/<entrada>/:  PY=v/bin/python ./hechizo.sh nopac
set -e
cd "$(dirname "$0")"
PY=${PY:-v/bin/python}; r=$(mktemp -d); a=../public/hechizos/$1; mkdir -p "$a"
$PY "$1.py" "$r/mascara.png" 1008 1408 32 mascara
# El objeto solo se dibuja en el trozo que ocupa
c=$($PY -c "from PIL import Image; import sys; i=Image.open(sys.argv[1]); W,H=i.size; x0,y0,x1,y1=i.getchannel('A').getbbox(); print(f'{max(0,x0-4)/W:.4f},{min(W,x1+4)/W:.4f},{max(0,H-y1-4)/H:.4f},{min(H,H-y0+4)/H:.4f}')" "$r/mascara.png")
$PY "$1.py" "$r/todo.png" 1008 1408 48 todo "$c"
$PY "$1.py" "$r/fondo.png" 1008 1408 28 fondo
$PY componer.py "$r" "$(cut -d, -f1 <<<"$c")" "$(cut -d, -f4 <<<"$c")" "$a" 1.2
# A la mitad, para el listado y los móviles
$PY -c "
import sys; from PIL import Image
for n in('fondo','figura'): Image.open(f'{sys.argv[1]}/{n}.webp').resize((504,704),Image.LANCZOS).save(f'{sys.argv[1]}/{n}-504.webp',quality=84,method=6)" "$a"
rm -r "$r"
