# El sobre de la colección (/coleccion/): papel metalizado, con los bordes prensados y el ojo de la cerradura en relieve.
#   python sobre.py $PWD/sobre.png 1000 1600 40 && python -c "from PIL import Image; Image.open('sobre.png').resize((900,1440)).save('../public/coleccion/sobre.webp', quality=86, method=6)"
# Todo el relieve es un mapa de alturas; el sobre mide 1 × 1,6 y la línea por donde se rasga está en ALTO_TIRA (src/scripts/coleccion.ts).
import bpy, sys, math, os
import numpy as np
from mathutils import Vector
from PIL import Image, ImageDraw, ImageFont
from skimage.filters import gaussian
sal, W, H, SPP = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4])
AQUI=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; col=S.collection
rng=np.random.default_rng(4)

# ── relieve ── x de −.5 a .5; y de 0 (arriba) a 1.6 (abajo)
NX,NY=1000,1600; x=np.linspace(-.5,.5,NX); y=np.linspace(0,1.6,NY); X,Y=np.meshgrid(x,y)
BANDA=.088                                             # las dos tiras prensadas
liso=lambda a,b,t: (lambda k: k*k*(3-2*k))(np.clip((t-a)/(b-a),0,1))
dy=np.minimum(Y,1.6-Y); dx=.5-np.abs(X)
cuerpo=liso(BANDA,BANDA+.20,dy)*np.clip(1-(np.abs(X)/.5)**3.2,0,1)**.6
Z=.062*cuerpo
prensa=1-liso(BANDA-.006,BANDA+.004,dy)
Z+=prensa*.0035*np.sin(X*2*np.pi*62)
def ruido(e,s):
    r=gaussian(rng.standard_normal((NY//4,NX//4)),(e*s,e),mode='reflect'); r=np.array(Image.fromarray((r/r.std()).astype('f4')).resize((NX,NY),Image.BICUBIC)); return r
# arrugas del papel: crestas finas que nacen en los bordes prensados, y aguas suaves en el resto
cresta=np.exp(-((np.abs(ruido(5,5)))*2.4))
Z+=(1-prensa)*(.0075*cresta*np.exp(-(dy-BANDA)/.13)+.0016*ruido(16,1.3)+.0032*np.exp(-dx/.05)*ruido(6,.6))

def letra(texto,tam,cy,sep=0):
    k=3; im=Image.new('L',(NX*k,NY*k)); d=ImageDraw.Draw(im); f=ImageFont.truetype(os.path.join(AQUI,'../node_modules/@fontsource/archivo/files/archivo-latin-800-normal.woff'),int(tam*NX*k))
    im2=Image.new('L',(NX*k,int(tam*NX*k*1.6))); d=ImageDraw.Draw(im2); w=sum(d.textlength(c,font=f)+sep*NX*k for c in texto)-sep*NX*k; px=(NX*k-w/.8)/2*.8+ (NX*k*.2)/2
    for c in texto: d.text((px,0),c,font=f,fill=255); px+=d.textlength(c,font=f)+sep*NX*k
    # la letra de la web es la ancha: aquí se estira
    m=im2.resize((int(NX*k*1.25),im2.height)); a=(m.width-NX*k)//2; m=m.crop((a,0,a+NX*k,m.height)); im.paste(m,(0,int(cy*NX*k)))
    return np.asarray(im.resize((NX,NY),Image.LANCZOS),float)/255
CY=.86; U=X; V=Y-CY; R=np.hypot(U,V); A=np.arctan2(V,U)
bn=lambda d,g=.0022: np.clip(.5-d/g,0,1)               # de distancia a máscara, con el canto suavizado
anillo=lambda r,g: bn(np.abs(R-r)-g)
ojo=np.minimum(np.hypot(U,V+.045)-.058,np.maximum(np.maximum(np.abs(U)-.026-.24*np.clip(V+.0,0,1),-V-.03),V-.115))
OJO=bn(ojo)
dibujo=np.maximum.reduce([anillo(.345,.006),anillo(.318,.0018),anillo(.205,.010),anillo(.178,.0018)])
marcas=bn((np.abs(R-.262)-.028))*(np.cos(A*36)>.55); dibujo=np.maximum(dibujo,gaussian(marcas.astype(float),.8))
for i in range(4):                                     # cuatro rombos, los de las cartas
    a=math.pi/2*i; u,v=U-math.cos(a)*.345,V-math.sin(a)*.345; q=np.abs(u)+np.abs(v); dibujo=np.maximum(dibujo*(q>.046),bn(q-.034))
borde=bn(np.abs(ojo-.016)-.0045); dibujo=np.maximum(dibujo,borde)
nombre=letra('alexherv',.118,.235); dibujo=np.maximum(dibujo,nombre)
# rayos grabados alrededor, que son los que cogen la luz al moverlo
rayos=np.abs(((A/(2*np.pi)*96)%1)-.5)*2; campo=liso(.36,.40,R)*(1-prensa)*liso(BANDA,BANDA+.03,dy)*(1-liso(.0,1,gaussian(nombre,14)*3))
Z+=campo*.0019*rayos+.0042*gaussian(dibujo,1.1)-.012*gaussian(OJO,1.6)*(1-borde)

# ── malla, con el borde de sierra arriba y abajo ──
sierra=.009*np.abs(((X*40)%1)-.5)*2
Y2=Y+np.where(Y<.8,sierra*(1-liso(0,.05,Y)),-sierra*(1-liso(0,.05,1.6-Y)))
X2=X*(1-.012*liso(BANDA,.5,dy)); idx=np.arange(NX*NY).reshape(NY,NX)
P=np.stack([X2,.8-Y2,Z],-1).reshape(-1,3); F=np.stack([idx[1:,:-1],idx[1:,1:],idx[:-1,1:],idx[:-1,:-1]],-1).reshape(-1,4)
me=bpy.data.meshes.new('s'); me.vertices.add(len(P)); me.vertices.foreach_set('co',P.ravel().astype('f4')); me.loops.add(F.size); me.loops.foreach_set('vertex_index',F.ravel().astype('i4'))
me.polygons.add(len(F)); me.polygons.foreach_set('loop_start',np.arange(0,F.size,4,dtype='i4')); me.update(calc_edges=True); me.polygons.foreach_set('use_smooth',np.ones(len(F),bool))
c=me.color_attributes.new('m','FLOAT_COLOR','POINT'); c.data.foreach_set('color',np.stack([dibujo,OJO,prensa,np.ones_like(X)],-1).ravel().astype('f4'))
o=bpy.data.objects.new('s',me); col.objects.link(o)
m=bpy.data.materials.new('papel'); m.use_nodes=True; n,l=m.node_tree.nodes,m.node_tree.links; b=n['Principled BSDF']; b.inputs['Metallic'].default_value=1
at=n.new('ShaderNodeVertexColor'); at.layer_name='m'; sp=n.new('ShaderNodeSeparateColor'); l.new(at.outputs[0],sp.inputs[0])
mx=n.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.inputs[6].default_value=(.105,.11,.13,1); mx.inputs[7].default_value=(.78,.81,.88,1); l.new(sp.outputs[0],mx.inputs[0]); l.new(mx.outputs[2],b.inputs['Base Color'])
mr=n.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value=.30; mr.inputs['To Max'].default_value=.2; l.new(sp.outputs[0],mr.inputs[0]); l.new(mr.outputs[0],b.inputs['Roughness'])
b.inputs['Emission Color'].default_value=(1,.012,.02,1); em=n.new('ShaderNodeMath'); em.operation='MULTIPLY'; em.inputs[1].default_value=.55; l.new(sp.outputs[1],em.inputs[0]); l.new(em.outputs[0],b.inputs['Emission Strength']); me.materials.append(m)

# ── luces: ventanas largas, que son lo que se refleja en el papel ──
def area(loc,sx,sy,e,c):
    d=bpy.data.lights.new('l','AREA'); d.shape='RECTANGLE'; d.size=sx; d.size_y=sy; d.energy=e; d.color=c
    q=bpy.data.objects.new('l',d); q.location=loc; q.rotation_euler=(-Vector(loc)).to_track_quat('-Z','Y').to_euler(); col.objects.link(q)
area((-1.5,1.1,2.0),.35,2.6,46,(.78,.86,1)); area((1.7,.5,1.5),.25,2.4,26,(.86,.9,1)); area((.2,2.6,1.6),2.4,.3,34,(.8,.87,1)); area((.5,-2.3,1.2),1.8,.3,16,(1,.16,.17)); area((0,0,5),1.2,1.2,12,(.9,.94,1))
d=bpy.data.lights.new('p','POINT'); d.energy=.5; d.color=(1,.05,.06); d.shadow_soft_size=.03; q=bpy.data.objects.new('p',d); q.location=(0,.8-CY,.17); col.objects.link(q)
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.10,.115,.14,1); w.node_tree.nodes['Background'].inputs[1].default_value=1.1
cam=bpy.data.cameras.new('c'); q=bpy.data.objects.new('c',cam); col.objects.link(q); q.location=(0,0,6); cam.type='ORTHO'; cam.ortho_scale=1.6; S.camera=q
R_=S.render; R_.engine='CYCLES'; S.cycles.samples=SPP; S.cycles.use_denoising=True; S.cycles.denoiser='OPENIMAGEDENOISE'; S.cycles.max_bounces=4
R_.resolution_x,R_.resolution_y=W,H; R_.film_transparent=True; S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Very High Contrast'
R_.image_settings.file_format='PNG'; R_.image_settings.color_mode='RGBA'; R_.filepath=sal; bpy.ops.render.render(write_still=True)
