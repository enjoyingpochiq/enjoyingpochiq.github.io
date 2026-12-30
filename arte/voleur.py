# Ilustración de la carta de Voleur. uso: python voleur.py salida.png ancho alto muestras [modo]
# modo: todo | fondo (sin ladrón, con su sombra) | mascara (alfa del ladrón) | ancho (encuadre apaisado)
import bpy, sys, math, random
import numpy as np
from mathutils import Vector, noise
from skimage.measure import marching_cubes
sal, W, H, SPP = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4])
MODO = sys.argv[5] if len(sys.argv) > 5 else 'todo'
random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
col = S.collection
pi = math.pi

# ── materiales ──
def mat_piedra(nombre, base, bump=.5, esc=1., rug=(.55,.9), ladrillo=None):
    m = bpy.data.materials.new(nombre); m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    b = n['Principled BSDF']
    tc = n.new('ShaderNodeTexCoord'); geo = n.new('ShaderNodeNewGeometry')
    n1 = n.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = 1.1*esc; n1.inputs['Detail'].default_value = 12; n1.inputs['Roughness'].default_value=.68
    n2 = n.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 9*esc; n2.inputs['Detail'].default_value = 8
    for x in (n1,n2): l.new(geo.outputs['Position'], x.inputs['Vector'])
    r = n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.3; r.color_ramp.elements[1].position=.75
    r.color_ramp.elements[0].color = (*[c*.35 for c in base],1); r.color_ramp.elements[1].color=(*base,1)
    l.new(n1.outputs['Fac'], r.inputs['Fac']); l.new(r.outputs['Color'], b.inputs['Base Color'])
    mr = n.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value=rug[0]; mr.inputs['To Max'].default_value=rug[1]
    l.new(n1.outputs['Fac'], mr.inputs['Value']); l.new(mr.outputs['Result'], b.inputs['Roughness'])
    ad = n.new('ShaderNodeMath'); ad.operation='MULTIPLY_ADD'; ad.inputs[1].default_value=.35
    l.new(n2.outputs['Fac'], ad.inputs[0]); l.new(n1.outputs['Fac'], ad.inputs[2])
    alt = ad.outputs[0]
    if ladrillo:
        sep = n.new('ShaderNodeSeparateXYZ'); com = n.new('ShaderNodeCombineXYZ'); l.new(geo.outputs['Position'], sep.inputs[0])
        l.new(sep.outputs['X'], com.inputs['X']); l.new(sep.outputs['Y' if ladrillo=='suelo' else 'Z'], com.inputs['Y'])
        bt = n.new('ShaderNodeTexBrick'); bt.inputs['Scale'].default_value=1; bt.inputs['Mortar Size'].default_value=.025; bt.inputs['Mortar Smooth'].default_value=.6
        bt.inputs['Brick Width'].default_value=1.7; bt.inputs['Row Height'].default_value=.85
        l.new(com.outputs[0], bt.inputs['Vector'])
        s = n.new('ShaderNodeMath'); s.operation='MULTIPLY_ADD'; s.inputs[1].default_value=-1.4
        l.new(bt.outputs['Fac'], s.inputs[0]); l.new(alt, s.inputs[2]); alt = s.outputs[0]
    bp = n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=bump; bp.inputs['Distance'].default_value=.12
    l.new(alt, bp.inputs['Height']); l.new(bp.outputs['Normal'], b.inputs['Normal'])
    return m
def mat_simple(nombre, c, r=.8, metal=0, emi=0):
    m = bpy.data.materials.new(nombre); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=r; b.inputs['Metallic'].default_value=metal
    if emi: b.inputs['Emission Color'].default_value=(*c,1); b.inputs['Emission Strength'].default_value=emi
    return m
ROJO=(1,.02,.022)
piedra=mat_piedra('piedra',(.34,.35,.38),.7)
muro=mat_piedra('muro',(.30,.31,.34),.75,ladrillo='muro')
suelo=mat_piedra('suelo',(.16,.165,.18),.45,rug=(.12,.5),ladrillo='suelo')
estatua=mat_piedra('estatua',(.23,.24,.27),.55,1.6,rug=(.4,.75))
hierro=mat_simple('hierro',(.05,.05,.055),.42,1)
tela=mat_simple('tela',(.022,.022,.027),.85)
acero=mat_simple('acero',(.6,.6,.65),.25,1)
ojo=mat_simple('ojo',ROJO,emi=14)
brasa=mat_simple('brasa',ROJO,emi=14)

def malla(nombre, v, f, m, suave=True):
    me=bpy.data.meshes.new(nombre); me.from_pydata([tuple(p) for p in v],[],[tuple(int(i) for i in c) for c in f]); me.update()
    if suave: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    o=bpy.data.objects.new(nombre,me); col.objects.link(o); me.materials.append(m); return o
def bisel(o,w=.06,seg=3):
    b=o.modifiers.new('b','BEVEL'); b.width=w; b.segments=seg; b.limit_method='ANGLE'; b.angle_limit=.6; return o
def caja(x,y,z,sx,sy,sz,m,w=.06):
    v=[(x+a*sx/2,y+b*sy/2,z+c*sz/2) for a in(-1,1) for b in(-1,1) for c in(-1,1)]
    f=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
    return bisel(malla('caja',v,f,m,False),w)
def tubo(pts, r, m, ciclo=False, res=6):
    c=bpy.data.curves.new('t','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=res
    s=c.splines.new('POLY'); s.points.add(len(pts)-1); s.use_cyclic_u=ciclo
    for i,p in enumerate(pts): s.points[i].co=(*p,1)
    s.use_smooth=True
    o=bpy.data.objects.new('t',c); col.objects.link(o); c.materials.append(m); return o

# ── muro con el ojo de la cerradura ──
YG=20; CZ=8.15; R=2.2; PZ=1.2
def cerradura(k=0., n=48):
    # contorno agrandado en k: círculo arriba y falda que se abre hacia abajo
    a0=math.radians(-62); r=R+k
    p=[(r*math.cos(a), CZ+r*math.sin(a)) for a in np.linspace(a0, pi-a0, n)]
    x0=1.95+k*1.05
    return [(x0,PZ)]+p+[(-x0,PZ)]
def anillo(k0,k1,y0,y1,m):
    A,B=cerradura(k0),cerradura(k1); n=len(A); v=[]
    for (ax,az),(bx,bz) in zip(A,B): v+=[(ax,y0,az),(bx,y0,bz),(bx,y1,bz),(ax,y1,az)]
    f=[(4*i+j,4*i+(j+1)%4,4*i+4+(j+1)%4,4*i+4+j) for i in range(n-1) for j in range(4)]
    return bisel(malla('anillo',v,f,m,False),.07)
# muro: del contorno al borde exterior
A=cerradura(1.5,60); v=[];f=[]
def borde(x,z):
    dx,dz=x,z-CZ; t=min(14/abs(dx) if dx else 1e9, (22/dz if dz>0 else (CZ+3)/-dz if dz<0 else 1e9)); return dx*t, CZ+dz*t
for x,z in A:
    bx,bz=borde(x,z); v+=[(x,YG,z),(bx,YG,bz)]
f=[(2*i,2*i+1,2*i+3,2*i+2) for i in range(len(A)-1)]
malla('muro',v,f,muro,False)
for i,(k0,k1,y0) in enumerate([(0,.42,YG-.1),(.36,.8,YG-.55),(.74,1.05,YG-.95),(1.0,1.4,YG-1.35)]): anillo(k0,k1,y0,YG+1.6,piedra)
# dovelas y pinchos alrededor del círculo
for a in np.linspace(math.radians(-40),math.radians(220),19):
    r=R+1.45; x,z=r*math.cos(a),CZ+r*math.sin(a)
    if 62<math.degrees(a)<118: continue
    o=caja(0,0,0,.34,.5,.62,piedra,.05); o.location=(x,YG-1.3,z); o.rotation_euler=(0,-a+pi/2,0)
# luz de dentro
mi=bpy.data.materials.new('mi'); mi.use_nodes=True; n,l=mi.node_tree.nodes,mi.node_tree.links; n.clear()
ou=n.new('ShaderNodeOutputMaterial'); em=n.new('ShaderNodeEmission'); ge=n.new('ShaderNodeNewGeometry'); vm=n.new('ShaderNodeVectorMath'); vm.operation='DISTANCE'; vm.inputs[1].default_value=(0,YG+16,10.2)
nz=n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=.55; nz.inputs['Detail'].default_value=7; nz.inputs['Distortion'].default_value=1.2
ma=n.new('ShaderNodeMath'); ma.operation='MULTIPLY_ADD'; ma.inputs[1].default_value=4.5
cr=n.new('ShaderNodeValToRGB'); mr=n.new('ShaderNodeMapRange'); mr.inputs['From Max'].default_value=11
l.new(ge.outputs['Position'],vm.inputs[0]); l.new(ge.outputs['Position'],nz.inputs['Vector']); l.new(nz.outputs['Fac'],ma.inputs[0]); l.new(vm.outputs['Value'],ma.inputs[2]); l.new(ma.outputs[0],mr.inputs['Value']); l.new(mr.outputs[0],cr.inputs[0])
e=cr.color_ramp.elements; e[0].position=.2; e[0].color=(1,.30,.16,1); e[1].position=.95; e[1].color=(.16,.002,.004,1); k=e.new(.45); k.color=(.95,.03,.022,1)
l.new(cr.outputs[0],em.inputs[0]); em.inputs[1].default_value=2.6; l.new(em.outputs[0],ou.inputs[0])
malla('dentro',[(-14,YG+16,-3),(14,YG+16,-3),(14,YG+16,24),(-14,YG+16,24)],[(0,1,2,3)],mi)
def area(loc,mira,sx,sy,e,c,spread=pi):
    d=bpy.data.lights.new('l','AREA'); d.shape='RECTANGLE'; d.size=sx; d.size_y=sy; d.energy=e; d.color=c; d.spread=spread
    o=bpy.data.objects.new('l',d); o.location=loc; o.rotation_euler=(Vector(mira)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); col.objects.link(o); o.visible_camera=False; return o
area((0,YG+6,8.4),(0,5,1.5),4,7,1500,(1,.03,.025),math.radians(75))

# ── escalinata y suelo ──
for i in range(6): caja(0,YG-1.6-i*.0+(-i*.75)+4,PZ-.1-i*.2,11+i*1.1,8,.2,piedra,.035)
malla('suelo',[(-16,-12,0),(16,-12,0),(16,YG+2,0),(-16,YG+2,0)],[(0,1,2,3)],suelo,False)

# ── pilares fasciculados y arcos ojivales ──
def pilar(x,y,r=.85,h=13):
    N=72; V=[];F=[]
    niveles=[(0,1.55),(.5,1.55),(.6,1.35),(.95,1.3),(1.1,1.0),(h-.9,1.0),(h-.75,1.12),(h-.55,1.1),(h-.15,1.45),(h,1.5)]
    zs=[];rs=[]
    for (z0,r0),(z1,r1) in zip(niveles,niveles[1:]):
        k=14 if z1-z0>3 else 2
        for j in range(k): zs.append(z0+(z1-z0)*j/k); rs.append(r0+(r1-r0)*j/k)
    zs.append(h); rs.append(1.5)
    for z,rr in zip(zs,rs):
        for i in range(N):
            a=2*pi*i/N; lob=abs(math.cos(4*a))**.6; q=r*rr*(.74+.26*lob)
            V.append((x+q*math.cos(a),y+q*math.sin(a),z))
    F=[(j*N+i,j*N+(i+1)%N,(j+1)*N+(i+1)%N,(j+1)*N+i) for j in range(len(zs)-1) for i in range(N)]
    malla('pilar',V,F,piedra)
XP=6.1; HP=11.5
ys=[1.5,6.7,11.9,17.1]
for y in ys:
    for s in(-1,1): pilar(s*XP,y,.8,HP)
def ojiva(p0,p1,alto,r,n=26):
    # arco apuntado: dos arcos de circunferencia
    p0,p1=Vector(p0),Vector(p1); L=(p1-p0).length; pts=[]
    d=(p1-p0).normalized(); Rr=L*alto; cx=Rr
    am=math.acos((Rr-L/2)/Rr)
    izq=[(cx-Rr*math.cos(a),Rr*math.sin(a)) for a in np.linspace(0,am,n)]
    for s,z in izq+[(L-s,z) for s,z in izq[::-1][1:]]: pts.append(p0+d*s+Vector((0,0,z)))
    return pts
for i,y in enumerate(ys):
    for r,dy in((.34,0),(.17,-.42),(.17,.42)): tubo(ojiva((-XP,y+dy,HP),(XP,y+dy,HP),.95,r),r,piedra)
    if i<3:
        for s in(-1,1): tubo(ojiva((s*XP,y,HP),(s*XP,ys[i+1],HP),.95,.25),.25,piedra)
        tubo(ojiva((-XP,y,HP),(XP,ys[i+1],HP),.93,.2),.2,piedra); tubo(ojiva((XP,y,HP),(-XP,ys[i+1],HP),.93,.2),.2,piedra)
for y in(YG+4,YG+8,YG+12):
    for q in(-1,1): caja(q*2.75,y,4,.75,.8,9,piedra,.1)
    for rr in(.3,): tubo(ojiva((-2.6,y,8.2),(2.6,y,8.2),.9,rr),rr,piedra)
# muros laterales con huecos altos por los que entra la luna
for s in(-1,1):
    for y in ys: caja(s*9.4,y,9,.9,2.3,18,muro,.05)
    caja(s*9.4,9,2.6,.9,24,5.2,muro,.05)
    for y in(4.1,9.3,14.5): tubo([(s*9.4,y,5),(s*9.4,y,17)],.1,piedra)

# ── Cerbero ──
def suav(a,b,k):
    h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def cap(P,a,b,ra,rb):
    a,b=np.array(a,float),np.array(b,float); ab=b-a; t=np.clip(((P-a)@ab)/(ab@ab),0,1)
    return np.linalg.norm(P-(a+t[...,None]*ab),axis=-1)-(ra+(rb-ra)*t)
def elip(P,c,r):
    q=(P-np.array(c))/np.array(r); k=np.linalg.norm(q,axis=-1); return (k-1)*min(r)
def sdf(fn,lo,hi,paso,nombre,m):
    ej=[np.arange(l,h,paso) for l,h in zip(lo,hi)]; P=np.stack(np.meshgrid(*ej,indexing='ij'),-1)
    D=fn(P); v,f,_,_=marching_cubes(D,0,spacing=(paso,)*3); v+=np.array(lo)
    o=malla(nombre,v,f[:,::-1],m); return o
# cabeza mirando a -Y, hocico hacia delante
def pelo(P,eje,f,amp,masc):
    # mechones talladas: crestas onduladas que corren a lo largo del eje
    a,b=[i for i in range(3) if i!=eje]; u=P[...,eje]
    q=np.sin(f*P[...,a]+1.7*np.sin(2.3*u+P[...,b]*2)+.8*np.sin(5*u))*np.sin(f*.8*P[...,b]+1.4*np.sin(2.9*u+1))
    return -amp*(np.abs(q)**.6)*masc
def cabeza(P):
    P=P.copy(); P[...,0]=np.abs(P[...,0]); x=P
    d=elip(x,(0,.15,.1),(.62,.8,.6))
    d=suav(d,cap(x,(0,-.35,.02),(0,-1.55,-.16),.4,.23),.22)      # hocico
    d=suav(d,elip(x,(.12,-1.6,-.1),(.17,.2,.15)),.08)            # nariz
    d=suav(d,cap(x,(.12,-.2,.42),(.52,-.32,.36),.13,.12),.1)     # ceja
    d=suav(d,cap(x,(.42,.0,-.2),(.38,-.5,-.3),.25,.13),.15)      # carrillo
    d=suav(d,cap(x,(.17,-.7,.16),(.13,-1.35,.03),.08,.05),.06)
    d=np.maximum(d,-elip(x,(.36,-.5,.2),(.14,.14,.085)))          # cuenca del ojo
    for i in range(4): d=np.maximum(d,-cap(x,(.2-.02*i,-.62-.2*i,.2-.035*i),(.36,-.7-.2*i,.04),.018,.018)) # arrugas
    mand=cap(x,(.0,-.05,-.42),(0,-1.28,-.82),.27,.13); mand=suav(mand,cap(x,(.34,.05,-.25),(.2,-.6,-.6),.16,.1),.12)
    d=suav(d,mand,.1)
    d=np.maximum(d,-cap(x,(0,-.55,-.42),(0,-1.7,-.55),.1,.22))    # boca
    for y,l in((-1.5,.36),(-1.22,.2),(-1.02,.17),(-.82,.15)): d=np.minimum(d,cap(x,(.17+(.0 if y<-1.4 else .05),y,-.24),(.17,y-.02,-.24-l),.055,.008))
    for y,l in((-1.22,.3),(-1.0,.16),(-.8,.14)): d=np.minimum(d,cap(x,(.11,y,-.75-(y+1.0)*-.3),(.13,y-.03,-.72+l-(y+1)*-.3),.045,.008))
    d=suav(d,np.maximum(cap(x,(.38,.30,.48),(.66,.72,1.12),.27,.05),np.abs((x[...,1]-.30)-.62*(x[...,2]-.48))-.10),.08)        # oreja
    d=np.maximum(d,-cap(x,(.42,.14,.62),(.62,.44,.98),.12,.03))
    # melena
    for i in range(6):
        a=i*.45-.2; d=suav(d,cap(x,(.5*math.cos(a),.55,.5*math.sin(a)),(.95*math.cos(a),1.15,.95*math.sin(a)-.1),.24,.03),.1)
    d=d+pelo(x,1,13,.034,np.clip((x[...,1]+.35)*1.6,0,1))+pelo(x,1,34,.007,1)
    return d
E=1.18
base=sdf(cabeza,(-1.2,-2.05,-1.25),(1.2,1.4,1.65),.026,'cab',estatua)
base.location=(0,-50,-50)
def cab(loc,rot,e=E):
    o=bpy.data.objects.new('cab',base.data); col.objects.link(o); o.location=loc; o.rotation_euler=rot; o.scale=(e,)*3
    for s in(-1,1):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=.066); p=bpy.context.object; p.data.materials.append(ojo); p.parent=o; p.location=(s*.36,-.5,.2); p.scale=(1.2,1,.6)
cab((0,YG-2.6,15.35),(math.radians(27),0,0),1.3)
cab((-2.25,YG-2.1,14.35),(math.radians(24),math.radians(-9),math.radians(-28)))
cab((2.25,YG-2.1,14.35),(math.radians(24),math.radians(9),math.radians(28)))
def cuerpo(P):
    P=P.copy(); P[...,0]=np.abs(P[...,0]); x=P
    d=elip(x,(0,1.1,.1),(2.5,1.7,1.7))
    d=suav(d,cap(x,(0,.5,.6),(0,-1.3,1.75),1.0,.72),.5)
    d=suav(d,cap(x,(1.1,.5,.4),(2.1,-.9,1.0),.85,.62),.4)
    d=suav(d,cap(x,(2.4,.6,.2),(2.75,-.7,-1.3),.75,.42),.3)
    d=suav(d,cap(x,(2.75,-.7,-1.3),(2.6,-1.5,-1.55),.42,.36),.2)
    for i in(-1,0,1): d=suav(d,cap(x,(2.6+i*.27,-1.55,-1.5),(2.6+i*.32,-2.05,-1.75),.19,.13),.06); d=np.minimum(d,cap(x,(2.6+i*.32,-2.1,-1.72),(2.6+i*.33,-2.38,-2.1),.075,.01))
    return d+pelo(x,2,8,.06,np.clip((x[...,2]+1.2)*1.2,0,1))+pelo(x,2,19,.016,1)
b=sdf(cuerpo,(-3.9,-2.6,-2.3),(3.9,3,2.9),.05,'cuerpo',estatua); b.location=(0,YG-.3,13.65)
caja(0,YG-1.0,11.75,8.6,3.0,.42,piedra,.08); caja(0,YG-.8,11.42,7.8,2.4,.3,piedra,.08); [caja(q*3.5,YG-.9,10.85,.6,1.9,1.0,piedra,.12) for q in(-1,1)]
# cadenas
def cadena(p0,p1,caida,r=.045,esl=.24):
    p0,p1=Vector(p0),Vector(p1); L=(p1-p0).length+caida*1.4; n=max(3,int(L/(esl*.78)))
    pts=[p0.lerp(p1,t)-Vector((0,0,caida*4*t*(1-t))) for t in np.linspace(0,1,n)]
    for i in range(n-1):
        c=(pts[i]+pts[i+1])/2; d=(pts[i+1]-pts[i]).normalized()
        o=tubo([(esl*.32*math.cos(a),0,esl*.62*math.sin(a)) for a in np.linspace(0,2*pi,14,endpoint=False)],r,hierro,True,3)
        q=d.to_track_quat('Z','Y'); o.rotation_mode='QUATERNION'; 
        from mathutils import Quaternion
        o.location=c; o.rotation_quaternion=q@Quaternion((0,0,1),(i%2)*pi/2)
for s in(-1,1):
    cadena((s*2.6,YG-2.4,11.5),(s*XP,17.1,9.6),1.5,.07,.4)
    cadena((s*XP,11.9,11),(s*XP*.98,17.1,10.6),1.6,.06,.36)
cadena((-1.35,YG-1.5,CZ+3.3),(-1.55,YG-1.6,5.2),0,.06,.34); cadena((1.6,YG-1.5,CZ+2.9),(1.7,YG-1.6,7.4),0,.06,.34)

# ── el ladrón ──
FX,FY,FZ=.0,11.6,0.
FZ=0
lad=[]
def capa():
    N=220; M=90; V=[]
    for j in range(M+1):
        t=j/M; z=1.62*(1-t)                       # de los hombros al suelo
        ex=.30+.05*t+.30*t**1.8; ey=.19+.10*t+.24*t**1.5
        hom=math.exp(-((t-.05)/.10)**2)*.03
        for i in range(N):
            a=2*pi*i/N
            pl=(.5+.5*math.sin(11*a+2.2*math.sin(2*a)+t*1.2))**1.5*.5+.3*math.sin(5*a+1.3)+.2*math.sin(23*a+t*3)
            q=1+pl*.26*t**1.1
            taper=min(1,(t/.07)**.55) if t<.07 else 1
            x=(ex+hom)*q*math.cos(a)*(.35+.65*taper); y=ey*q*math.sin(a)*(.5+.5*taper)
            # viento hacia la derecha, más abajo y por detrás
            w=t**2.1; at=max(0,math.cos(a))
            x+=w*(.20+.62*at**2)*(1+.22*math.sin(9*z+3*a)); zz=z+w*at**2*(.30+.10*math.sin(6*a+7*t))
            y-=w*.12
            zz+= (.05*abs(math.sin(9*a))+.05*abs(math.sin(17*a+1)))*(t**14)
            V.append((x,y,max(.0,zz)))
    F=[(j*N+i,j*N+(i+1)%N,(j+1)*N+(i+1)%N,(j+1)*N+i) for j in range(M) for i in range(N)]
    o=malla('capa',V,F,tela); s=o.modifiers.new('s','SOLIDIFY'); s.thickness=.012; return o
lad.append(capa())
def capucha(P):
    d=elip(P,(0,.0,1.74),(.150,.175,.19))
    d=suav(d,cap(P,(0,-.05,1.80),(.015,-.235,1.90),.115,.03),.07)   # pico hacia atrás (hacia cámara)
    d=suav(d,cap(P,(0,0,1.62),(0,0,1.50),.15,.25),.09)
    d=suav(d,elip(P,(.0,.0,1.49),(.33,.2,.10)),.08)
    a=np.arctan2(P[...,1],P[...,0]); d+= .010*np.sin(13*a+9*P[...,2])*np.clip((1.75-P[...,2])*4,0,1)
    d=np.maximum(d,1.40-P[...,2]); return d
lad.append(sdf(capucha,(-.5,-.4,1.36),(.5,.4,2.1),.009,'capucha',tela))
# brazo izquierdo extendido con la llave
def brazo(P):
    d=cap(P,(-.24,.02,1.45),(-.46,.03,1.17),.095,.085); d=suav(d,cap(P,(-.46,.03,1.17),(-.70,.02,1.30),.09,.085),.05)
    d=suav(d,cap(P,(-.50,.03,1.14),(-.62,.02,.98),.06,.012),.09)  # manga que cuelga
    d=suav(d,cap(P,(-.70,.02,1.30),(-.80,.02,1.35),.035,.045),.02)
    return d
lad.append(sdf(brazo,(-.95,-.15,.9),(-.1,.2,1.6),.009,'brazo',tela))
def llave(ox,oz,e):
    c=lambda pts,r,cic=False: lad.append(tubo([(ox+x*e,.02,oz+z*e) for x,z in pts],r*e,LL,cic,4))
    cir=lambda x,z,r:[(x+r*math.cos(a),z+r*math.sin(a)) for a in np.linspace(0,2*pi,28,endpoint=False)]
    c(cir(0,0,.075),.016,True)
    for x,z in((0,-.15),(-.095,-.06),(.095,-.06)): c(cir(x,z-.0,.05),.014,True)
    c([(0,-.19),(0,-.66)],.021); c([(0,-.25),(0,-.28)],.04)
    for z,l in((-.63,.15),(-.55,.10)): c([(0,z),(l,z)],.022)
    c([(.15,-.63),(.15,-.57)],.02)
LL=mat_simple('llave',(1,.42,.30),.3,0,emi=3.5)
llave(-.815,1.27,.92)
# daga a la espalda no: espada corta asomando bajo la capa
lad.append(tubo([(.36,.03,.62),(.60,.0,.30)],.018,acero,res=3))
raiz=bpy.data.objects.new('ladron',None); col.objects.link(raiz)
for o in lad: o.parent=raiz
raiz.location=(FX,FY,FZ); raiz.scale=(1.72,)*3

# ── escombros y velas apagadas ──
for _ in range(150):
    s=random.choice((-1,1)); x=s*(2.6+random.random()**.7*4.5); y=random.uniform(3,15); q=random.uniform(.04,.26)
    o=caja(0,0,0,q*random.uniform(.8,1.8),q*random.uniform(.7,1.5),q,piedra,q*.12); o.location=(x,y,q*.35); o.rotation_euler=(random.uniform(-.5,.5),random.uniform(-.5,.5),random.random()*6)
# ascuas en el aire
bpy.ops.mesh.primitive_ico_sphere_add(radius=1,subdivisions=1); ic=bpy.context.object; ic.data.materials.append(brasa); ic.location=(0,-60,0)
for _ in range(130):
    y=random.uniform(4,18.5); o=bpy.data.objects.new('a',ic.data); col.objects.link(o); q=random.uniform(.008,.024); o.scale=(q,q,q*random.uniform(1,2.2))
    o.location=(random.gauss(0,2.1),y,random.uniform(.3,10)); o.rotation_euler=(random.random(),random.random(),0)

# ── luna y ambiente ──
FRIO=(.62,.74,1)
for y in(4.1,9.3,14.5): area((13.5,y+1.5,17),(-2.5,y-.5,1.5),2.0,3.4,900,FRIO,math.radians(18))
area((-5,13,21),(0,YG-2,14.3),4,3,900,FRIO,math.radians(70))      # Cerbero, desde arriba
area((5.5,14,18.5),(0,YG-2,14.3),3,3,300,FRIO,math.radians(70))
area((3.2,8.4,6.5),(0,FY,2.2),1.2,1.2,60,FRIO,math.radians(50))   # contra para la capa
area((0,-6,9),(0,12,5),9,6,90,FRIO)
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.05,.06,.08,1); w.node_tree.nodes['Background'].inputs[1].default_value=.12
nb=caja(0,5,9,30,36,26,mat_simple('x',(1,1,1)),0); nb.modifiers.clear()
mv=bpy.data.materials.new('niebla'); mv.use_nodes=True; n,l=mv.node_tree.nodes,mv.node_tree.links; n.clear()
out=n.new('ShaderNodeOutputMaterial'); vs=n.new('ShaderNodeVolumePrincipled'); vs.inputs['Density'].default_value=.0085; vs.inputs['Anisotropy'].default_value=.45; vs.inputs['Color'].default_value=(.8,.84,.9,1)
l.new(vs.outputs[0],out.inputs['Volume']); nb.data.materials.clear(); nb.data.materials.append(mv)

# ── cámara ──
c=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',c); col.objects.link(co); S.camera=co
ANCHO=MODO=='ancho'
if ANCHO: co.location=(-1.6,-3.2,1.5); mira=(-2.2,20,8.0); c.lens=24; c.sensor_width=36
else: co.location=(0,-4.6,1.35); mira=(0,20,8.35); c.sensor_fit='VERTICAL'; c.sensor_height=36; c.lens=32; c.shift_y=-.085
co.rotation_euler=(Vector(mira)-co.location).to_track_quat('-Z','Y').to_euler()

R_=S.render; R_.engine='CYCLES'; cy=S.cycles; cy.device='CPU'; cy.samples=SPP; cy.use_adaptive_sampling=True; cy.adaptive_threshold=.02
cy.use_denoising=True; cy.denoiser='OPENIMAGEDENOISE'; cy.max_bounces=6; cy.volume_bounces=1; cy.sample_clamp_indirect=4; cy.sample_clamp_direct=0
R_.resolution_x,R_.resolution_y=W,H; R_.resolution_percentage=100
S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Very High Contrast'; S.view_settings.exposure=-.55
if MODO=='fondo':
    for o in lad: o.visible_camera=False
if MODO=='mascara':
    for o in list(col.objects):
        if o.type in('MESH','CURVE') and o not in lad: o.hide_render=True
        if o.type=='LIGHT': o.hide_render=True
    R_.film_transparent=True; cy.use_denoising=False
R_.image_settings.file_format='PNG'; R_.image_settings.color_mode='RGBA' if MODO=='mascara' else 'RGB'; R_.filepath=sal
if len(sys.argv)>6:
    x0,x1,y0,y1=map(float,sys.argv[6].split(',')); R_.use_border=R_.use_crop_to_border=True; R_.border_min_x,R_.border_max_x,R_.border_min_y,R_.border_max_y=x0,x1,y0,y1
bpy.ops.render.render(write_still=True)
