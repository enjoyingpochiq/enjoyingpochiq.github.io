# Lo común a las cartas de hechizo, las del blog: luz de hielo, el círculo, la nave y el cementerio.
# El rojo queda solo para lo comprometido. Lo que se añada a «lad» va en figura.webp y flota por delante del fondo.
import os
from comun import *
HIELO=(.50,.74,1)
def tinte(m,c,e):
    b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=b.inputs['Emission Color'].default_value=(*c,1); b.inputs['Emission Strength'].default_value=e
tinte(brasa,HIELO,12)
luz=mat_simple('luz',HIELO,emi=5); rojo=mat_simple('rojo',(1,.006,.012),emi=1.7); traza=mat_simple('traza',(.34,.62,1),emi=1.5)
plata=mat_simple('plata',(.62,.65,.72),.26,1); oscuro=mat_simple('oscuro',(.10,.105,.12),.38,1)
hueso=mat_piedra('hueso',(.52,.52,.52),.35,2.4,rug=(.35,.65)); corteza=mat_piedra('corteza',(.17,.165,.17),1.,1.5,rug=(.5,.9))
tierra=mat_piedra('tierra',(.05,.05,.055),.9,1.6,rug=(.2,.75))
YC=8.6     # dónde se lanza el hechizo

def grupo(objs,loc=(0,0,0),rot=(0,0,0),esc=1,delante=True):
    r=bpy.data.objects.new('g',None); col.objects.link(r)
    for o in objs:
        o.parent=r
        if delante: lad.append(o)
    r.location=loc; r.rotation_euler=rot; r.scale=(esc,)*3; return r
def torno(perfil,m,n=96,suave=True):
    # sólido de revolución: perfil [(radio, altura), …] de abajo arriba
    V=[(r*math.cos(2*pi*i/n),r*math.sin(2*pi*i/n),z) for r,z in perfil for i in range(n)]
    F=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(len(perfil)-1) for i in range(n)]
    F.append(tuple(range(n))[::-1]); F.append(tuple((len(perfil)-1)*n+i for i in range(n)))
    return bisel(malla('torno',V,F,m,False),.03,2) if not suave else malla('torno',V,F,m)
def anillo(r,g,m,z=0,res=5): return tubo([(r*math.cos(a),r*math.sin(a),z) for a in np.linspace(0,2*pi,90,endpoint=False)],g,m,True,res)
def esfera(r,loc,m):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r,segments=64,ring_count=32,location=loc); o=bpy.context.object; o.data.materials.append(m); bpy.ops.object.shade_smooth(); return o
LETRA=bpy.data.fonts.load(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../node_modules/@fontsource/archivo/files/archivo-latin-700-normal.woff'))
def texto(s,tam,m,grueso=.03,radio=None):
    # letras de pie mirando a la cámara; con «radio», curvadas sobre un cilindro
    c=bpy.data.curves.new('x','FONT'); c.body=s; c.font=LETRA; c.size=tam; c.extrude=grueso; c.align_x='CENTER'; c.align_y='CENTER'
    o=bpy.data.objects.new('x',c); col.objects.link(o); bpy.context.view_layer.update()
    me=bpy.data.meshes.new_from_object(o); bpy.data.objects.remove(o)
    V=[(v.co.x,-v.co.z,v.co.y) for v in me.vertices]
    if radio: V=[((radio-y)*math.sin(x/radio),-(radio-y)*math.cos(x/radio),z) for x,y,z in V]
    return malla('x',V,[p.vertices for p in me.polygons],m,False)
def cadena_por(pts,r=.05,esl=.3,m=hierro):
    from mathutils import Quaternion
    pts=[Vector(p) for p in pts]; paso=esl*.80; q=[pts[0]]; falta=paso
    for a,b in zip(pts,pts[1:]):
        L=(b-a).length; t=0
        while L-t>=falta: t+=falta; q.append(a.lerp(b,t/L)); falta=paso
        falta-=L-t
    out=[]
    for i,(a,b) in enumerate(zip(q,q[1:])):
        o=tubo([(esl*.32*math.cos(t),0,esl*.62*math.sin(t)) for t in np.linspace(0,2*pi,18,endpoint=False)],r,m,True,3)
        o.rotation_mode='QUATERNION'; o.location=(a+b)/2; o.rotation_quaternion=(b-a).to_track_quat('Z','Y')@Quaternion((0,0,1),(i%2)*pi/2); out.append(o)
    return out

def circulo(z,r=2.7,puntas=7,salto=3,y=YC,m=luz,semilla=3,pie=None):
    # en el suelo o, con «pie» (la altura de su centro), de pie detrás del objeto
    rr=random.Random(semilla); o=[anillo(r,.028,m),anillo(r*.84,.02,m),anillo(r*.36,.016,m)]
    P=[(r*.84*math.cos(2*pi*k*salto/puntas+pi/2),r*.84*math.sin(2*pi*k*salto/puntas+pi/2),0) for k in range(puntas)]
    o.append(tubo(P,.014,m,True,3))
    for k in range(28):         # signos entre los dos aros
        a=2*pi*k/28; w,h=.10*r/2.7,.15*r/2.7; b=[(-w,-h),(w,-h),(-w,0),(w,0),(-w,h),(w,h),(0,-h),(0,h)]
        pts=rr.sample(b,rr.choice((3,4)))
        o.append(tubo([((r*.92+v)*math.cos(a)-u*math.sin(a),(r*.92+v)*math.sin(a)+u*math.cos(a),0) for u,v in pts],.014,m,res=2))
    if pie: return grupo(o,(0,y,pie),(pi/2,0,0),delante=False)
    return grupo(o,(0,y,z),delante=False)
def estrado(r=3.0,pasos=3,h=.34,y=YC):
    p=[]
    for i in range(pasos): p+=[(r+.55*(pasos-1-i),h*i),(r+.55*(pasos-1-i),h*(i+1))]
    o=torno(p,piedra,96,False); o.location=(0,y,0); return h*pasos

def frio(o,fuerza=1.,a=(.62,.84,1),b=(.10,.26,.55),c=(.004,.012,.035)):
    n=o.data.materials[0].node_tree.nodes; e=[x for x in n if x.type=='VALTORGB'][0].color_ramp.elements
    for k,v in zip(e,(a,b,c)): k.color=(*v,1)
    [x for x in n if x.type=='EMISSION'][0].inputs[1].default_value=fuerza; return o
def lanceta(cx,ancho,z0,alto):
    arco=[(p.x,p.z) for p in ojiva((cx-ancho/2,0,z0+alto),(cx+ancho/2,0,z0+alto),1.0,0,14)]
    return [(cx-ancho/2,z0)]+arco+[(cx+ancho/2,z0)]
def nave(ventanas,YG=21,fuerza=2.6,HP=11.5,XP=6.1,ys=(1.5,6.7,11.9,17.1)):
    # muro del fondo con sus ventanas: contornos [(x,z), …], recortados con un booleano
    w=caja(0,YG,11,34,.8,26,muro,0); w.modifiers.clear()
    for c in ventanas:
        if sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(c,c[1:]+c[:1]))<0: c=c[::-1]
        n=len(c); V=[(x,YG-2,z) for x,z in c]+[(x,YG+2,z) for x,z in c]
        k=malla('k',V,[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[((i+1)%n,i,i+n,(i+1)%n+n)[::-1] for i in range(n)],muro,False); k.hide_render=True
        b=w.modifiers.new('h','BOOLEAN'); b.object=k; b.operation='DIFFERENCE'; b.solver='EXACT'
        tubo([(x,YG-.45,z) for x,z in c],.17,piedra,True); xs=[p[0] for p in c]; cx=(min(xs)+max(xs))/2; zm=max(p[1] for p in c); z0=min(p[1] for p in c)
        if max(xs)-min(xs)>1.5: tubo([(cx,YG-.2,z0),(cx,YG-.2,zm)],.07,piedra)
    frio(resplandor((0,YG+3,9.5),30,26,fuerza,13),fuerza)
    for y in ys:
        for s in(-1,1): pilar(s*XP,y,.8,HP)
        for r,dy in((.34,0),(.17,-.42),(.17,.42)): tubo(ojiva((-XP,y+dy,HP),(XP,y+dy,HP),.95,r),r,piedra)
    for a,b in zip(ys,ys[1:]):
        for s in(-1,1): tubo(ojiva((s*XP,a,HP),(s*XP,b,HP),.95,.25),.25,piedra); tubo(ojiva((s*XP,a,HP),(-s*XP,b,HP),.93,.2),.2,piedra)
    for s in(-1,1):
        for y in ys: caja(s*9.4,y,9,.9,2.3,18,muro,.05)
    malla('suelo',[(-16,-12,0),(16,-12,0),(16,YG+2,0),(-16,YG+2,0)],[(0,1,2,3)],suelo,False)
    for y in(4.1,14.5): area((-13.5,y+1.5,17),(2.5,y-.5,1.5),2.0,3.4,800,FRIO,math.radians(18))
    area((0,YG+1.5,9),(0,7,1),5,8,1500,HIELO,math.radians(80))

def ramas(p,d,r,l,prof,m=corteza,torcer=.42,sube=.05):
    n=8; pts=[p]; rs=[r]; d=d.normalized()
    for k in range(n):
        d=(d+Vector([random.uniform(-1,1)*torcer for _ in range(3)])*.45+Vector((0,0,sube))).normalized(); p=p+d*l/n; pts.append(p); rs.append(r*(1-(.62 if prof else .95)*(k+1)/n))
        if prof and k>1 and random.random()<.62: ramas(p,d*.7+Vector((random.uniform(-1,1),random.uniform(-.6,.6),random.uniform(-.1,1)))*.9,rs[-1]*.62,l*random.uniform(.45,.7),prof-1,m,torcer,sube)
    rama(pts,rs,m,3)
def arbol(x,y,z,r,alto=15):
    inc=Vector((random.uniform(-.09,.09)-.012*x,0,1)); pts=[Vector((x,y,z-.4))+inc*(alto*t)+Vector((.28*math.sin(5*t+x),.2*math.sin(4*t+y),0)) for t in np.linspace(0,1,22)]
    rama(pts,[r*(1+1.1*math.exp(-t*17)-.62*t) for t in np.linspace(0,1,22)],corteza)
    for _ in range(7): ramas(pts[random.randint(6,20)],Vector((random.choice((-1,1)),random.uniform(-.5,.5),random.uniform(0,.7))),r*.34,random.uniform(1.8,3.6),2)
def terreno(alt,nx=170,ny=190):
    V=[];F=[(j*nx+i,j*nx+i+1,(j+1)*nx+i+1,(j+1)*nx+i) for j in range(ny-1) for i in range(nx-1)]
    for j in range(ny):
        for i in range(nx): x=-22+44*i/(nx-1); y=-11+60*j/(ny-1); V.append((x,y,alt(x,y)))
    return malla('tierra',V,F,tierra)
def luna(x=5.2,z=28.5,r=7.6,e=.75):
    bpy.ops.mesh.primitive_circle_add(vertices=96,radius=r,fill_type='NGON',location=(x,62,z),rotation=(pi/2,0,0)); bpy.context.object.data.materials.append(mat_simple('luna',(.62,.68,.80),emi=e))

def llamarada(alto,r,m,semilla=0,loc=(0,0,0)):
    def f(P):
        z=P[...,2]; t=np.clip(z/alto,0,1); a=np.arctan2(P[...,1],P[...,0]); s=semilla
        x=P[...,0]-r*.55*np.sin(5*t+s)*t; y=P[...,1]-r*.35*np.sin(4*t+2*s)*t
        q=r*np.sin(pi*np.clip(t*.80+.20,0,1))**.9*(1+.22*np.sin(3*a+7*t+s)+.12*np.sin(5*a-9*t))
        return np.maximum((np.hypot(x,y)-q)*.55,np.maximum(-z,z-alto))
    o=sdf(f,(-r*2,-r*2,-.05),(r*2,r*2,alto+.05),max(.018,r/22),'llama',m); o.location=loc; return o
def foco(loc,e,c=HIELO,r=.3):
    d=bpy.data.lights.new('p','POINT'); d.energy=e; d.color=c; d.shadow_soft_size=r; o=bpy.data.objects.new('p',d); o.location=loc; col.objects.link(o); return o
def luces(z=4.6,y=YC,clave=520,sube=160,base=1.2):
    # sobre el objeto: una luz fría de lado, otra más floja por el otro y la que sube del círculo
    area((-4.6,y-6,z+4.5),(0,y,z),2.2,2.2,clave,FRIO,math.radians(50)); area((5,y-3,z+1),(0,y,z),1.6,3,clave*.28,FRIO,math.radians(60))
    area((3.4,y+3.5,z+14),(0,y,z),2,2,clave*1.3,FRIO,math.radians(24)); area((0,y-.6,base),(0,y,z+2),2.6,2.6,sube,HIELO,math.radians(130))
