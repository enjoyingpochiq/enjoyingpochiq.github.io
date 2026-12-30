# De los tres renders de una escena a las dos imágenes de la carta:
#   python componer.py <carpeta con fondo.png, todo.png y mascara.png> <x0> <y1> <../public/cartas/nombre> [gamma]
# x0 e y1 son los del recorte con el que se hizo todo.png (x0,x1,y0,y1; la y va de abajo arriba).
# Con gamma mayor que 1 se oscurecen los medios tonos (Forest lleva 1.25).
import sys
from PIL import Image
de, x0, y1, a = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), sys.argv[4]
curva = [round(255 * (i / 255) ** float((sys.argv + ['1'])[5])) for i in range(256)] * 3
fondo = Image.open(f'{de}/fondo.png').convert('RGB').point(curva); W, H = fondo.size
fondo.save(f'{a}/fondo.webp', quality=86, method=6)
base = fondo.copy(); base.paste(Image.open(f'{de}/todo.png').convert('RGB').point(curva), (round(x0 * W), round(H * (1 - y1))))
figura = base.convert('RGBA'); figura.putalpha(Image.open(f'{de}/mascara.png').getchannel('A'))
figura.save(f'{a}/figura.webp', quality=88, method=6)
# A la mitad, para los listados, el álbum y los móviles
for n in ('fondo', 'figura'):
    Image.open(f'{a}/{n}.webp').resize((504, 704), Image.LANCZOS).save(f'{a}/{n}-504.webp', quality=84, method=6)
