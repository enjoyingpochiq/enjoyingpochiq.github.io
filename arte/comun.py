# Lo común a las ilustraciones: materiales, formas, el encapuchado, la niebla y la cámara.
# Uso de cada escena: python escena.py salida.png ancho alto muestras [todo|fondo|mascara] [x0,x1,y0,y1 del recorte]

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


def area(loc,mira,sx,sy,e,c,spread=pi):
    d=bpy.data.lights.new('l','AREA'); d.shape='RECTANGLE'; d.size=sx; d.size_y=sy; d.energy=e; d.color=c; d.spread=spread
    o=bpy.data.objects.new('l',d); o.location=loc; o.rotation_euler=(Vector(mira)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); col.objects.link(o); o.visible_camera=False; return o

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

def ojiva(p0,p1,alto,r,n=26):
    # arco apuntado: dos arcos de circunferencia
    p0,p1=Vector(p0),Vector(p1); L=(p1-p0).length; pts=[]
    d=(p1-p0).normalized(); Rr=L*alto; cx=Rr
    am=math.acos((Rr-L/2)/Rr)
    izq=[(cx-Rr*math.cos(a),Rr*math.sin(a)) for a in np.linspace(0,am,n)]
    for s,z in izq+[(L-s,z) for s,z in izq[::-1][1:]]: pts.append(p0+d*s+Vector((0,0,z)))
    return pts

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

def pelo(P,eje,f,amp,masc):
    # mechones talladas: crestas onduladas que corren a lo largo del eje
    a,b=[i for i in range(3) if i!=eje]; u=P[...,eje]
    q=np.sin(f*P[...,a]+1.7*np.sin(2.3*u+P[...,b]*2)+.8*np.sin(5*u))*np.sin(f*.8*P[...,b]+1.4*np.sin(2.9*u+1))
    return -amp*(np.abs(q)**.6)*masc

def cadena(p0,p1,caida,r=.045,esl=.24):
    p0,p1=Vector(p0),Vector(p1); L=(p1-p0).length+caida*1.4; n=max(3,int(L/(esl*.78)))
    pts=[p0.lerp(p1,t)-Vector((0,0,caida*4*t*(1-t))) for t in np.linspace(0,1,n)]
    for i in range(n-1):
        c=(pts[i]+pts[i+1])/2; d=(pts[i+1]-pts[i]).normalized()
        o=tubo([(esl*.32*math.cos(a),0,esl*.62*math.sin(a)) for a in np.linspace(0,2*pi,14,endpoint=False)],r,hierro,True,3)
        q=d.to_track_quat('Z','Y'); o.rotation_mode='QUATERNION'; 
        from mathutils import Quaternion
        o.location=c; o.rotation_quaternion=q@Quaternion((0,0,1),(i%2)*pi/2)

lad=[]

def capa(viento=1.):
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
            w=viento*t**2.1; at=max(0,math.cos(a))
            x+=w*(.20+.62*at**2)*(1+.22*math.sin(9*z+3*a)); zz=z+w*at**2*(.30+.10*math.sin(6*a+7*t))
            y-=w*.12
            zz+= (.05*abs(math.sin(9*a))+.05*abs(math.sin(17*a+1)))*(t**14)
            V.append((x,y,max(.0,zz)))
    F=[(j*N+i,j*N+(i+1)%N,(j+1)*N+(i+1)%N,(j+1)*N+i) for j in range(M) for i in range(N)]
    o=malla('capa',V,F,tela); s=o.modifiers.new('s','SOLIDIFY'); s.thickness=.012; return o

def capucha(P):
    d=elip(P,(0,.0,1.74),(.150,.175,.19))
    d=suav(d,cap(P,(0,-.05,1.80),(.015,-.235,1.90),.115,.03),.07)   # pico hacia atrás (hacia cámara)
    d=suav(d,cap(P,(0,0,1.62),(0,0,1.50),.15,.25),.09)
    d=suav(d,elip(P,(.0,.0,1.49),(.33,.2,.10)),.08)
    a=np.arctan2(P[...,1],P[...,0]); d+= .010*np.sin(13*a+9*P[...,2])*np.clip((1.75-P[...,2])*4,0,1)
    d=np.maximum(d,1.40-P[...,2]); return d

def brazo(P):
    d=cap(P,(-.24,.02,1.45),(-.46,.03,1.17),.095,.085); d=suav(d,cap(P,(-.46,.03,1.17),(-.70,.02,1.30),.09,.085),.05)
    d=suav(d,cap(P,(-.50,.03,1.14),(-.62,.02,.98),.06,.012),.09)  # manga que cuelga
    d=suav(d,cap(P,(-.70,.02,1.30),(-.80,.02,1.35),.035,.045),.02)
    return d

def encapuchado(pos, viento=1., espejo=False, escala=1.72):
    # Va después de añadir a «lad» lo que lleve en la mano, en coordenadas de la figura (mano en −.80, .02, 1.35)
    lad.append(capa(viento)); lad.append(sdf(capucha,(-.5,-.4,1.36),(.5,.4,2.1),.009,'capucha',tela)); lad.append(sdf(brazo,(-.95,-.15,.9),(-.1,.2,1.6),.009,'brazo',tela))
    raiz=bpy.data.objects.new('figura',None); col.objects.link(raiz)
    for x in lad: x.parent=raiz
    raiz.location=pos; raiz.scale=(-escala if espejo else escala,escala,escala); return raiz
def rama(pts, radios, m, res=5):
    o=tubo(pts,1,m,res=res)
    for p,r in zip(o.data.splines[0].points,radios): p.radius=r
    return o
def escombros(n, m, xs=(2.6,4.5), ys=(3,15)):
    for _ in range(n):
        s=random.choice((-1,1)); x=s*(xs[0]+random.random()**.7*xs[1]); y=random.uniform(*ys); q=random.uniform(.04,.26)
        o=caja(0,0,0,q*random.uniform(.8,1.8),q*random.uniform(.7,1.5),q,m,q*.12); o.location=(x,y,q*.35); o.rotation_euler=(random.uniform(-.5,.5),random.uniform(-.5,.5),random.random()*6)
def ascuas(n=130, ancho=2.1, alto=10):
    bpy.ops.mesh.primitive_ico_sphere_add(radius=1,subdivisions=1); ic=bpy.context.object; ic.data.materials.append(brasa); ic.location=(0,-60,0)
    for _ in range(n):
        o=bpy.data.objects.new('a',ic.data); col.objects.link(o); q=random.uniform(.008,.024); o.scale=(q,q,q*random.uniform(1,2.2))
        o.location=(random.gauss(0,ancho),random.uniform(4,18.5),random.uniform(.3,alto)); o.rotation_euler=(random.random(),random.random(),0)
FRIO=(.62,.74,1); LLAMA=(1,.42,.30)
def resplandor(centro, ancho, alto, fuerza=2.6, radio=11):
    # plano rojo con centro claro, para lo que arde al fondo
    mi=bpy.data.materials.new('mi'); mi.use_nodes=True; n,l=mi.node_tree.nodes,mi.node_tree.links; n.clear()
    ou=n.new('ShaderNodeOutputMaterial'); em=n.new('ShaderNodeEmission'); ge=n.new('ShaderNodeNewGeometry'); vm=n.new('ShaderNodeVectorMath'); vm.operation='DISTANCE'; vm.inputs[1].default_value=centro
    nz=n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=.55*11/radio; nz.inputs['Detail'].default_value=7; nz.inputs['Distortion'].default_value=1.2
    ma=n.new('ShaderNodeMath'); ma.operation='MULTIPLY_ADD'; ma.inputs[1].default_value=4.5*radio/11
    cr=n.new('ShaderNodeValToRGB'); mr=n.new('ShaderNodeMapRange'); mr.inputs['From Max'].default_value=radio
    l.new(ge.outputs['Position'],vm.inputs[0]); l.new(ge.outputs['Position'],nz.inputs['Vector']); l.new(nz.outputs['Fac'],ma.inputs[0]); l.new(vm.outputs['Value'],ma.inputs[2]); l.new(ma.outputs[0],mr.inputs['Value']); l.new(mr.outputs[0],cr.inputs[0])
    e=cr.color_ramp.elements; e[0].position=.2; e[0].color=(1,.30,.16,1); e[1].position=.95; e[1].color=(.16,.002,.004,1); k=e.new(.45); k.color=(.95,.03,.022,1)
    l.new(cr.outputs[0],em.inputs[0]); em.inputs[1].default_value=fuerza; l.new(em.outputs[0],ou.inputs[0])
    x,y,z=centro; return malla('resplandor',[(x-ancho/2,y,z-alto/2),(x+ancho/2,y,z-alto/2),(x+ancho/2,y,z+alto/2),(x-ancho/2,y,z+alto/2)],[(0,1,2,3)],mi)
def render(densidad=.0085, expo=-.55, ambiente=.12, camara=None):
    # camara: (posición, a dónde mira, focal), si no es la de siempre

    w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.05,.06,.08,1); w.node_tree.nodes['Background'].inputs[1].default_value=ambiente
    nb=caja(0,5,9,30,36,26,mat_simple('x',(1,1,1)),0); nb.modifiers.clear()
    mv=bpy.data.materials.new('niebla'); mv.use_nodes=True; n,l=mv.node_tree.nodes,mv.node_tree.links; n.clear()
    out=n.new('ShaderNodeOutputMaterial'); vs=n.new('ShaderNodeVolumePrincipled'); vs.inputs['Density'].default_value=densidad; vs.inputs['Anisotropy'].default_value=.45; vs.inputs['Color'].default_value=(.8,.84,.9,1)
    l.new(vs.outputs[0],out.inputs['Volume']); nb.data.materials.clear(); nb.data.materials.append(mv)

    # ── cámara ──
    c=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',c); col.objects.link(co); S.camera=co
    ANCHO=MODO=='ancho'
    if camara: co.location,mira,c.lens=camara; c.sensor_fit='VERTICAL'; c.sensor_height=36
    elif ANCHO: co.location=(-1.6,-3.2,1.5); mira=(-2.2,20,8.0); c.lens=24; c.sensor_width=36
    else: co.location=(0,-4.6,1.35); mira=(0,20,8.35); c.sensor_fit='VERTICAL'; c.sensor_height=36; c.lens=32; c.shift_y=-.085
    co.rotation_euler=(Vector(mira)-co.location).to_track_quat('-Z','Y').to_euler()

    R_=S.render; R_.engine='CYCLES'; cy=S.cycles; cy.device='CPU'; cy.samples=SPP; cy.use_adaptive_sampling=True; cy.adaptive_threshold=.02
    cy.use_denoising=True; cy.denoiser='OPENIMAGEDENOISE'; cy.max_bounces=6; cy.volume_bounces=1; cy.sample_clamp_indirect=4; cy.sample_clamp_direct=0
    R_.resolution_x,R_.resolution_y=W,H; R_.resolution_percentage=100
    S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Very High Contrast'; S.view_settings.exposure=expo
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
