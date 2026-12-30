# eJPT: la primera espada. Un mandoble gigante clavado en la roca, con el eclipse detrás, y quien viene a ganárselo.
from comun import *
YE=17.5
roca=mat_piedra('roca',(.12,.122,.135),.9,1.3,rug=(.3,.8))
filo=mat_piedra('filo',(.42,.44,.50),.25,1.4,rug=(.16,.42)); filo.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value=.85
# ── suelo y roca ──
malla('suelo',[(-30,-12,0),(30,-12,0),(30,60,0),(-30,60,0)],[(0,1,2,3)],suelo,False)
def monte(P):
    x,y,z=P[...,0],P[...,1],P[...,2]; r=np.hypot(x*.92,y*1.05); a=np.arctan2(y,x)
    al=3.5*np.exp(-(r/2.5)**2)+1.0*np.exp(-(r/4.6)**4)
    q=.30*np.abs(np.sin(3.1*a+1.3*r))+.22*np.abs(np.sin(7*a-2*r+z*2))+.10*np.sin(17*a+5*z)
    return (z-al-q*np.clip(r*.6,0,1)*np.clip(5.4-r,0,1))*.55
o=sdf(monte,(-5.6,-5.6,-.2),(5.6,5.6,4.8),.055,'monte',roca); o.location=(0,YE,0)
for i in range(7): caja(0,YE-4.2+i*.42,.12+i*.24,3.3-i*.2,.9,.26,piedra,.04)
# ── la espada: hoja con vaciado, guarda, puño y pomo ──
Z0,ZG=2.6,11.4
def hoja():
    n=40; V=[];F=[]
    for i in range(n+1):
        z=Z0+(ZG-Z0)*i/n; w=.62+.20*i/n; m=.035*noise.noise(Vector((0,3,z*2.3)))
        for x,y in((-w-m,0),(-w*.42,-.17),(-w*.20,-.09),(w*.20,-.09),(w*.42,-.17),(w+m,0),(w*.42,.17),(-w*.42,.17)): V.append((x,YE+y,z))
    for i in range(n):
        for k in range(8): F.append((8*i+k,8*i+(k+1)%8,8*i+8+(k+1)%8,8*i+8+k))
    return malla('hoja',V,F,filo,False)
hoja()
# runas encendidas en el vaciado
random.seed(21)
for i in range(9):
    z=4.6+i*.72; s=.115; p=[(random.choice((-s,0,s)),z+dz) for dz in(0,.14,.28,.42)]
    tubo([(x,YE-.115,q) for x,q in p],.020,brasa,res=2)
    if i%2: tubo([(-s,YE-.115,z+.21),(s,YE-.115,z+.21)],.018,brasa,res=2)
def guarda(P):
    P=P.copy(); P[...,0]=np.abs(P[...,0]); x=P
    d=cap(x,(0,0,0),(2.1,0,.16),.36,.20); d=suav(d,cap(x,(2.1,0,.16),(2.75,0,.62),.20,.07),.12); d=suav(d,cap(x,(2.1,0,.16),(2.55,0,-.32),.17,.05),.12)
    d=suav(d,elip(x,(0,0,-.05),(.62,.36,.62)),.15)
    d=np.maximum(d,-elip(x,(0,-.40,-.02),(.27,.20,.30)))
    d=np.minimum(d,cap(x,(0,0,.3),(0,0,2.7),.21,.17)+.022*np.sin(19*x[...,2]+1.5*np.arctan2(x[...,1],x[...,0])))
    d=np.minimum(d,elip(x,(0,0,3.05),(.44,.30,.44))); d=np.minimum(d,cap(x,(0,0,3.4),(0,0,3.75),.17,.02))
    return d+.010*np.sin(11*x[...,0])
o=sdf(guarda,(-3.1,-.7,-1),(3.1,.7,4.0),.032,'guarda',hierro); o.location=(0,YE,ZG)
bpy.ops.mesh.primitive_uv_sphere_add(radius=.19,location=(0,YE-.36,ZG-.02)); bpy.context.object.data.materials.append(ojo)
# ── eclipse ──
YS=46; CS=23.5
resplandor((0,YS+2,CS),90,80,.20,26)
bpy.ops.mesh.primitive_circle_add(vertices=128,radius=8.3,fill_type='NGON',location=(0,YS-.6,CS),rotation=(pi/2,0,0)); bpy.context.object.data.materials.append(mat_simple('sol',(1,.09,.05),emi=5))
bpy.ops.mesh.primitive_circle_add(vertices=128,radius=7.85,fill_type='NGON',location=(0,YS-1,CS+.18),rotation=(pi/2,0,0)); bpy.context.object.data.materials.append(mat_simple('tapa',(.012,.003,.004),1))
# ── ruinas: pilares rotos y arcos partidos ──
for s in(-1,1):
    for y,h in((3.2,14),(9.2,14),(15.6,9.5 if s>0 else 14),(23,14 if s>0 else 7.5),(30,10)): pilar(s*6.6,y,.82,h)
    tubo(ojiva((s*6.6,3.2,14),(s*6.6,9.2,14),.95,.3),.3,piedra)
for y in(3.2,9.2): tubo(ojiva((-6.6,y,14),(6.6,y,14),.95,.36),.36,piedra)
a=ojiva((-6.6,15.6,14),(6.6,15.6,14),.95,.3); tubo(a[:17],.32,piedra)
# espadas de quienes lo intentaron antes, clavadas alrededor
random.seed(4)
for _ in range(26):
    s=random.choice((-1,1)); x=s*random.uniform(2.3,5.6); y=random.uniform(9.5,22); h=random.uniform(1.0,1.9); ix,iy=random.uniform(-.3,.3),random.uniform(-.25,.2)
    p=lambda t,dx=0:(x+ix*t*h+dx,y+iy*t*h,t*h); tubo([p(0),p(.74)],.036,filo,res=2); tubo([p(.74,-.2),p(.74,.2)],.032,hierro,res=2); tubo([p(.74),p(1)],.028,hierro,res=2)
# ── quien llega ──
def espadin():
    for a,b,r,m in(((-.80,.02,1.44),(-.80,.02,1.22),.022,hierro),((-.93,.02,1.23),(-.67,.02,1.23),.020,hierro)): lad.append(tubo([a,b],r,m,res=3))
    V=[(-.832,.02,1.22),(-.80,.008,1.22),(-.768,.02,1.22),(-.80,.032,1.22),(-.80,.02,.36)]; lad.append(malla('acero',V,[(0,1,4),(1,2,4),(2,3,4),(3,0,4)],mat_simple('al',(1,.42,.30),.3,0,2.2),False))
espadin()
FX,FY=.0,10.6; encapuchado((FX,FY,0),viento=.9)
escombros(130,piedra,(2.8,4.5),(3,20)); ascuas(150,2.2,11)
area((0,YE+7,13),(0,5,0),7,7,900,(1,.035,.025),math.radians(90))
area((-7,8,19),(0,YE,10),4,4,2600,FRIO,math.radians(55)); area((7,9,16),(0,YE,8),3,4,1300,FRIO,math.radians(55))
area((-4,9,9),(0,YE-2,1.5),3,3,260,FRIO,math.radians(60)); area((3.2,6.4,6.5),(0,FY,2.2),1.2,1.2,60,FRIO,math.radians(50))
area((0,-6,9),(0,12,5),9,6,110,FRIO)
render(densidad=.0055,expo=-.45)
