# Forest: el guardián del bosque, un cráneo de ciervo hecho árbol, y quien viene a tostarlo con una antorcha.
from comun import *
corteza=mat_piedra('corteza',(.17,.165,.17),1.,1.5,rug=(.5,.9))
hueso=mat_piedra('hueso',(.36,.355,.35),.45,2.2,rug=(.4,.7))
tierra=mat_piedra('tierra',(.04,.04,.043),.9,1.6,rug=(.16,.7))
YA=17
# ── suelo con relieve, llano en el sendero ──
nx,ny=150,170; V=[];F=[]
for j in range(ny):
    for i in range(nx):
        x=-22+44*i/(nx-1); y=-11+56*j/(ny-1); k=min(1,max(0,(abs(x)-1.7)/4))
        V.append((x,y,k*(.75+1.1*noise.noise(Vector((x*.28,y*.28,3))))+.10*noise.noise(Vector((x*1.3,y*1.3,0)))-.03*(1-k)))
F=[(j*nx+i,j*nx+i+1,(j+1)*nx+i+1,(j+1)*nx+i) for j in range(ny-1) for i in range(nx-1)]
malla('tierra',V,F,tierra)
# ── tronco con el hueco que arde ──
def tronco(P):
    x=P; z=x[...,2]; a=np.arctan2(x[...,1],x[...,0])
    r=1.75+1.5*np.exp(-z*.85)+.42*np.clip((z-6.5)/3,0,1)**2
    est=.20*np.sin(7*a+.55*z+1.2*np.sin(.7*z))+.11*np.sin(15*a-.8*z)+.05*np.sin(31*a+1.7*z)
    d=(np.hypot(x[...,0]+.18*np.sin(.7*z),x[...,1])-r-est)*.72
    d=np.maximum(d,z-9.6)
    # hueco apuntado
    h=np.clip((z-.35)/5.6,0,1); an=(1.38*(1-h**2.2)+.0)*(1+.10*np.sin(4*z))
    d=np.maximum(d,-np.maximum(np.maximum(np.abs(x[...,0]+.18*np.sin(.7*z)+.08*np.sin(3*z))-an,x[...,1]-1.1),np.maximum(.1-z,z-5.95)))
    return d
o=sdf(tronco,(-4.6,-4.6,-.3),(4.6,4.6,9.9),.062,'tronco',corteza); o.location=(0,YA,0)
q=resplandor((0,YA+1.0,3.0),3.6,6.6,3.0,3.6)
area((0,YA+.6,3.0),(0,4,.8),1.6,4.2,1700,(1,.03,.025),math.radians(100))
# grietas encendidas, siguiendo la veta
for s,x0,z0,l,g in((-1,1.05,6.2,1.9,.035),(1,.95,6.0,2.2,.035),(1,1.95,1.4,1.7,.03),(-1,2.0,1.2,1.9,.03)):
    N=26; pts=[]
    for k in range(N):
        z=z0+l*k/(N-1); x=s*(x0+.10*noise.noise(Vector((z*2.1,x0*9,s)))+.05*noise.noise(Vector((z*7,x0,s)))); r=1.75+1.5*math.exp(-z*.85); y0=YA-math.sqrt(max(.05,(r+.05)**2-x*x)); pts.append((x,y0-.02,z))
    rama(pts,[g*.6*math.sin(pi*(k+.6)/(N+.2))+.003 for k in range(N)],brasa,3)
# raíces
for k in range(17):
    a=-pi*(k+.5)/17+random.uniform(-.08,.08); L=random.uniform(2.6,5.2); r0=random.uniform(.26,.5); n=16; pts=[]
    if abs(a+pi/2)<.22: continue
    f=random.uniform(0,6)
    for t in np.linspace(0,1,n):
        b=a+.35*math.sin(f+4*t)*t; d=1.9+L*t; x=d*math.cos(b); y=YA+d*math.sin(b)
        k_=min(1,max(0,(abs(x)-1.7)/4)); suelo_=k_*(.75+1.1*noise.noise(Vector((x*.28,y*.28,3))))
        pts.append((x,y,suelo_+.9*(1-t)**3+.10+.13*math.sin(f*2+9*t)*(1-t)))
    rama(pts,[r0*(1-t)**.8+.03 for t in np.linspace(0,1,n)],corteza)
# ── cráneo ──
def craneo(P):
    P=P.copy(); P[...,0]=np.abs(P[...,0]); x=P
    d=elip(x,(0,.1,.75),(.80,.85,.72))
    d=suav(d,cap(x,(0,-.45,.35),(0,-1.25,-1.75),.56,.27),.28)
    d=suav(d,cap(x,(.42,-.55,.72),(.80,-.35,.42),.17,.15),.12)     # arco de la ceja
    d=suav(d,cap(x,(.72,-.25,.05),(.36,-1.0,-.75),.17,.10),.12)     # pómulo
    d=suav(d,cap(x,(.42,.0,1.2),(.62,.05,1.55),.24,.22),.12)        # base del asta
    d=np.maximum(d,-elip(x,(.60,-.72,.30),(.27,.36,.25)))           # órbita
    d=np.maximum(d,-elip(x,(.13,-1.50,-1.32),(.12,.34,.42)))        # nariz
    d=np.maximum(d,-cap(x,(.0,-1.0,.75),(0,-1.45,-.5),.03,.02))
    d=np.maximum(d,-cap(x,(.38,-.95,-.35),(.26,-1.40,-1.1),.05,.03))
    for i in range(5): d=np.minimum(d,cap(x,(.27-.015*i,-.98-.07*i,-1.05-.2*i),(.27-.015*i,-1.0-.07*i,-1.34-.2*i),.065,.03))
    return d+.012*np.sin(9*x[...,2]+4*x[...,0])*np.sin(7*x[...,0])
CR=(0,YA-1.55,9.15); EC=1.42
c_=sdf(craneo,(-1.3,-2,-2.4),(1.3,1.3,2.0),.028,'craneo',hueso); c_.location=CR; c_.scale=(EC,)*3; c_.rotation_euler=(math.radians(9),0,0)
for s in(-1,1):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.085); p=bpy.context.object; p.data.materials.append(ojo); p.parent=c_; p.location=(s*.57,-.74,.28)
# ── astas que acaban siendo ramas ──
def ramas(p,d,r,l,prof,m,torcer=.35,sube=.1):
    n=8; pts=[p]; rs=[r]; d=d.normalized()
    for k in range(n):
        d=(d+Vector([random.uniform(-1,1)*torcer for _ in range(3)])*.45+Vector((0,0,sube))).normalized()
        p=p+d*l/n; pts.append(p); rs.append(r*(1-.62*(k+1)/n) if prof else r*(1-.95*(k+1)/n))
        if prof and k>1 and random.random()<.62:
            e=Vector((random.uniform(-1,1),random.uniform(-.6,.6),random.uniform(-.1,1))); ramas(p,(d*.7+e*.9),rs[-1]*.62,l*random.uniform(.45,.7),prof-1,m,torcer,sube)
    rama(pts,rs,m,3)
    if prof: ramas(p,d,rs[-1],l*.6,prof-1,m,torcer,sube)
random.seed(11)
for s in(-1,1):
    viga=[(s*.85,0,2.1),(s*1.55,.05,2.9),(s*2.45,.0,3.5),(s*3.2,-.1,4.5),(s*3.45,-.15,5.7),(s*3.15,-.1,6.9),(s*2.6,0,7.8)]
    P_=[Vector(CR)+Vector(v)+Vector((0,.35,0)) for v in viga]
    # suaviza la viga
    pts=[];
    for i in range(len(P_)-1):
        a,b,c0,d0=P_[max(i-1,0)],P_[i],P_[i+1],P_[min(i+2,len(P_)-1)]
        for t in np.linspace(0,1,6,endpoint=False): pts.append(.5*((2*b)+(c0-a)*t+(2*a-5*b+4*c0-d0)*t*t+(-a+3*b-3*c0+d0)*t**3))
    pts.append(P_[-1]); n=len(pts); rama(pts,[.33*(1-.86*(i/(n-1))**1.1) for i in range(n)],hueso)
    for i,dx,l in((5,(-.1,-.5,1),1.5),(12,(-.35,-.2,1),2.3),(18,(-.6,-.1,.75),2.2),(18,(1.,.1,.5),1.7),(24,(.9,0,.6),1.7),(30,(-.8,0,.6),1.2)):
        ramas(pts[i],Vector((s*dx[0],dx[1],dx[2])),.17-.002*i,l,1 if i>10 else 0,hueso,.16,.10)
# ── árboles muertos ──
random.seed(5)
sitio=[(-5.6,3.5,.62),(6.0,5.5,.7),(-7.4,8.5,.6),(7.9,10.5,.55),(-5.9,14,.5),(9.6,15,.5),(-9.8,18,.6),(6.6,21,.42),(-6.3,24,.42),(11,25,.5),(-12,28,.55),(4.8,31,.35),(-4.6,33,.35),(8.6,34,.4),(-9,36,.4),(14,33,.5),(-15,24,.5)]
for x,y,r in sitio:
    p=Vector((x,y,-.4)); inc=Vector((random.uniform(-.09,.09)-.012*x,0,1))
    pts=[p+inc*(17*t)+Vector((.28*math.sin(5*t+x),.2*math.sin(4*t+y),0)) for t in np.linspace(0,1,22)]
    rama(pts,[r*(1+1.1*math.exp(-t*17)-.62*t) for t in np.linspace(0,1,22)],corteza)
    for _ in range(7):
        k=random.randint(6,20); ramas(pts[k],Vector((random.choice((-1,1))*1.,random.uniform(-.5,.5),random.uniform(.0,.7))),r*.34,random.uniform(1.8,3.6),2,corteza,.42,.05)
# hierba seca
for _ in range(900):
    s=random.choice((-1,1)); x=s*(1.9+random.random()*7); y=random.uniform(1,18); k_=min(1,max(0,(abs(x)-1.7)/4)); z=k_*(.75+1.1*noise.noise(Vector((x*.28,y*.28,3))))
    h=random.uniform(.12,.42); w=random.uniform(-.16,.16); rama([(x,y,z-.05),(x+w*.4,y,z+h*.6),(x+w,y,z+h)],[.010,.007,.001],corteza,0)
# ── luna ──
bpy.ops.mesh.primitive_circle_add(vertices=96,radius=7.6,fill_type='NGON',location=(5.2,62,28.5),rotation=(pi/2,0,0)); bpy.context.object.data.materials.append(mat_simple('luna',(.62,.68,.80),emi=.75))
# ── quien llega con la antorcha ──
LL=mat_simple('llama',LLAMA,emi=6)
lad.append(tubo([(-.80,.02,1.05),(-.83,.02,1.72)],.02,hierro,res=3)); lad.append(tubo([(-.83,.02,1.70),(-.835,.02,1.79)],.045,hierro,res=3))
def llama(P):
    z=P[...,2]; t=np.clip((z-1.78)/.42,0,1)
    return (np.hypot(P[...,0]+.838-.05*np.sin(9*t)*t-.10*t**2,P[...,1]-.02)-.066*np.sin(pi*np.clip(t*.86+.14,0,1))**.8*(1+.18*np.sin(3*np.arctan2(P[...,1]-.02,P[...,0]+.838)+8*t)))*.6
lad.append(sdf(llama,(-1.05,-.12,1.74),(-.6,.18,2.24),.008,'llama',LL))
FX,FY=.0,11.0
encapuchado((FX,FY,-.02),viento=.75,espejo=True)
d=bpy.data.lights.new('t','POINT'); d.energy=45; d.color=(1,.25,.12); d.shadow_soft_size=.1; o=bpy.data.objects.new('t',d); o.location=(FX+1.72*.84,FY-.05,1.72*2.0); col.objects.link(o)
ascuas(150,2.0,9)
area((-6,9,20),(0,YA-2,10.5),4,3,620,FRIO,math.radians(60)); area((7,10,17),(0,YA-2,11),3,3,260,FRIO,math.radians(60))
area((12,30,24),(-2,8,0),6,6,2600,FRIO,math.radians(45))
area((3.2,6.0,6.5),(0,FY,2.2),1.2,1.2,55,FRIO,math.radians(50))
area((0,-6,9),(0,12,5),9,6,45,FRIO)
render(densidad=.0075,expo=-.35)
