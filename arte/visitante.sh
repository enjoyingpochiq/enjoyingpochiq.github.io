#!/bin/bash
# Las ilustraciones de la carta del visitante, a public/visitante/: un fondo por tono y una figura por especialidad.
#   PY=v/bin/python ./visitante.sh [web directorio …]      # sin nada, todas: una media hora
set -e
cd "$(dirname "$0")"
PY=${PY:-v/bin/python}; R=${R:-$(mktemp -d)}; a=../public/visitante; mkdir -p "$a"
declare -A TONO=([defensa]=hielo [osint]=hielo [curiosidad]=vela)
for o in ${@:-web directorio redes malware defensa osint curiosidad}; do
  export OBJETO=$o; t=${TONO[$o]:-brasa}
  [ -f "$R/$t.png" ] || $PY visitante.py "$R/$t.png" 1008 1408 28 fondo
  $PY visitante.py "$R/$o-mascara.png" 1008 1408 24 mascara
  c=$($PY -c "from PIL import Image; import sys; i=Image.open(sys.argv[1]); W,H=i.size; x0,y0,x1,y1=i.getchannel('A').getbbox(); print(f'{max(0,x0-4)/W:.4f},{min(W,x1+4)/W:.4f},{max(0,H-y1-4)/H:.4f},{min(H,H-y0+4)/H:.4f}')" "$R/$o-mascara.png")
  $PY visitante.py "$R/$o-todo.png" 1008 1408 40 todo "$c"
  $PY - "$R" "$o" "$t" "$c" "$a" <<'PY'
import sys
from PIL import Image
r, o, t, c, a = sys.argv[1:]; x0, _, _, y1 = map(float, c.split(','))
curva = [round(255 * (i / 255) ** 1.15) for i in range(256)] * 3
fondo = Image.open(f'{r}/{t}.png').convert('RGB').point(curva); W, H = fondo.size
fondo.save(f'{a}/fondo-{t}.webp', quality=84, method=6)
fondo.paste(Image.open(f'{r}/{o}-todo.png').convert('RGB').point(curva), (round(x0 * W), round(H * (1 - y1))))
fondo.putalpha(Image.open(f'{r}/{o}-mascara.png').getchannel('A'))
fondo.save(f'{a}/{o}.webp', quality=86, method=6)
PY
done
