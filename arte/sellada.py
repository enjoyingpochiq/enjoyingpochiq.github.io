# La carta sellada: para cualquier certificación pendiente. Un portón cerrado con cadenas y un sello, y nadie delante todavía.
from comun import *
YG=18; ALT=8.6; AN=4.3
metal=mat_piedra('metal',(.10,.10,.115),.5,2.2,rug=(.25,.6)); metal.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value=.8
arco=ojiva((-AN,YG,ALT),(AN,YG,ALT),.95,1,40); borde_=[(-AN,0)]+[(p.x,p.z) for p in arco]+[(AN,0)]
# ── muro alrededor del arco ──
V=[]
for x,z in borde_:
    dx,dz=x,z-6; t=min(16/abs(dx) if abs(dx)>1e-6 else 1e9,26/dz if dz>1e-6 else 1e9)
    V+=[(x,YG,z),(dx*t,YG,max(0,6+dz*t) if z>0 else 0)]
n=len(borde_); malla('muro',V,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(n-1)],muro,False)
def molde(k,y,r):
    f=(AN+k)/AN; tubo([(-AN*f,y,0)]+[(p.x*f,y,ALT+(p.z-ALT)*f) for p in arco]+[(AN*f,y,0)],r,piedra)
for k,y,r in((.12,YG+.3,.24),(.5,YG-.1,.26),(.95,YG-.45,.28),(1.45,YG-.8,.34)): molde(k,y,r)
# ── hojas de la puerta: tablones, flejes y clavos ──
YP=YG+.75
def alto(x): 
    m=[p.z for p in arco if abs(p.x-x)<.16]; return max(m) if m else ALT
for i in range(12):
    x=-AN+AN*2*(i+.5)/12; h=alto(x)+.3; caja(x,YP,h/2,AN*2/12-.05,.3,h,metal,.05)
for z in(1.4,4.3,7.2,10.1):
    for s in(-1,1):
        caja(s*2.12,YP-.2,z,3.9,.14,.42,hierro,.04)
        for k in range(6):
            bpy.ops.mesh.primitive_uv_sphere_add(radius=.13,location=(s*(.45+k*.68),YP-.29,z),segments=14,ring_count=8); bpy.context.object.data.materials.append(hierro)
# lo que arde al otro lado asoma por la rendija y por debajo
caja(0,YP-.12,7,.07,.05,14,brasa,0); caja(0,YP-.05,.03,8.4,.05,.05,brasa,0)
area((0,YP-.45,7),(0,0,3),.12,12,240,(1,.04,.03)); area((0,YP-.5,.12),(0,5,0),8,.1,200,(1,.04,.03))
# ── nave ──
for y in(1.5,6.7,11.9):
    for s in(-1,1): pilar(s*6.1,y,.8,11.5)
    for r,dy in((.34,0),(.17,-.42),(.17,.42)): tubo(ojiva((-6.1,y+dy,11.5),(6.1,y+dy,11.5),.95,r),r,piedra)
for s in(-1,1): caja(s*9.4,9,9,.9,26,18,muro,.05)
malla('suelo',[(-16,-12,0),(16,-12,0),(16,YG+2,0),(-16,YG+2,0)],[(0,1,2,3)],suelo,False)
for i in range(4): caja(0,YG-1.2-i*.6,.62-i*.18,11+i*.8,2.6,.18,piedra,.035)
# ── cadenas y sello: van delante, en su propia capa ──
CS=(0,YG-2.2,8.0); antes=set(col.objects)
for s in(-1,1):
    for z0,z1,c in((13.4,8.6,.5),(9.6,8.2,.75),(3.0,7.4,.35)): cadena((s*5.6,YG-2.4,z0),(s*1.2,YG-2.2,z1),c,.105,.56)
def sello(P):
    x,y,z=P[...,0],P[...,1],P[...,2]; r=np.hypot(x,z); a=np.arctan2(z,x)
    d=np.maximum(r-1.62-.05*np.cos(16*a),np.abs(y)-.24)
    d=np.minimum(d,np.hypot(r-1.45,y+.22)-.14); d=np.minimum(d,np.hypot(r-.98,y+.22)-.075)
    # ojo de la cerradura
    oj=np.minimum(np.hypot(x,z-.20)-.27,np.maximum(np.maximum(np.abs(x)-.13-.16*np.clip(.15-z,0,1),z-.15),-.62-z)); d=np.maximum(d,-np.maximum(oj,y-.05))
    d=np.maximum(d,-np.maximum(np.abs(np.abs(r-1.21)-.0)-.10*(np.cos(24*a)>.2),y+.19))
    return d
o=sdf(sello,(-1.8,-.45,-1.8),(1.8,.35,1.8),.022,'sello',metal); o.location=CS; o.rotation_euler=(math.radians(-4),0,0)
bpy.ops.mesh.primitive_circle_add(vertices=48,radius=.75,fill_type='NGON',location=(0,CS[1]-.03,CS[2]),rotation=(pi/2,0,0)); bpy.context.object.data.materials.append(mat_simple('dentro',(1,.05,.03),emi=9))
lad.extend(o for o in col.objects if o not in antes)
d=bpy.data.lights.new('s','POINT'); d.energy=70; d.color=(1,.06,.04); d.shadow_soft_size=.3; o=bpy.data.objects.new('s',d); o.location=(0,CS[1]-1.1,CS[2]); col.objects.link(o)
escombros(130,piedra,(2.2,4.4),(3,15)); ascuas(50,2.0,9)
for y in(4.1,9.3): area((-13.5,y+1.5,17),(2.5,y-.5,1.5),2.0,3.4,900,FRIO,math.radians(18))
area((-4.5,8,16),(0,YG,8),4,4,2300,FRIO,math.radians(60)); area((5,9,12),(0,YG,6),3,3,1000,FRIO,math.radians(60)); area((0,-6,9),(0,12,5),9,6,110,FRIO)
render()
