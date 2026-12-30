# BSCP: la tejedora. Una araña colosal en su tela, y quien viene a cortar los hilos.
from comun import *
YW=16.6; CZ=9.6
quitina=mat_piedra('quitina',(.055,.05,.058),.45,2.4,rug=(.16,.5))
seda=mat_simple('seda',(.62,.65,.72),.35,emi=.10)
sedar=mat_simple('sedar',(1,.10,.07),.4,emi=2.4)
malla('suelo',[(-16,-12,0),(16,-12,0),(16,46,0),(-16,46,0)],[(0,1,2,3)],suelo,False)
# ── cripta ──
XP=6.1; HP=11.5
for y in(1.5,6.7,11.9,17.1,22.3,27.5):
    for s in(-1,1): pilar(s*XP,y,.8,HP)
    for r,dy in((.34,0),(.17,-.42),(.17,.42)): tubo(ojiva((-XP,y+dy,HP),(XP,y+dy,HP),.95,r),r,piedra)
for s in(-1,1):
    for y in(1.5,6.7,11.9,17.1,22.3): caja(s*9.4,y,9,.9,2.3,18,muro,.05)
    caja(s*9.4,11,2.6,.9,34,5.2,muro,.05)
resplandor((0,44,11),70,60,.42,14)
area((0,24,9.5),(0,5,1),7,7,750,(1,.03,.025),math.radians(85))
# ── la tela: radios e hilos entre radios, con sus combas y sus rotos ──
random.seed(12)
NR=22; ang=[2*pi*k/NR+random.uniform(-.05,.05) for k in range(NR)]
def tope(a):
    c,s=math.cos(a),math.sin(a); return min(5.55/abs(c) if abs(c)>1e-3 else 99,(6.4+1.0*(1-abs(c)))/s if s>1e-3 else 99,(CZ-.15)/-s if s<-1e-3 else 99)
punto=lambda a,r:(r*math.cos(a),YW+.10*math.sin(3*a),CZ+r*math.sin(a))
for a in ang: tubo([punto(a,0),punto(a,tope(a))],.021,seda,res=2)
for j in range(24):
    r=1.0+j*.36+.006*j*j
    for k in range(NR):
        a,b=ang[k],ang[(k+1)%NR]+(2*pi if k==NR-1 else 0)
        if r>min(tope(a),tope(b))*.985 or random.random()<.05+.004*j: continue
        # el paso por el que se entra, abajo
        if abs(((a+b)/2)%(2*pi)-1.5*pi)<.24 and r>6.2: continue
        p,q=Vector(punto(a,r)),Vector(punto(b,r)); L=(q-p).length; hac=(Vector((0,YW,CZ))-(p+q)/2).normalized()
        tubo([p.lerp(q,t)+hac*(L*.13*4*t*(1-t))-Vector((0,0,L*.05*4*t*(1-t))) for t in(0,.17,.33,.5,.67,.83,1)],.0125,sedar if random.random()<.10 else seda,res=1)
for _ in range(16):       # hilos sueltos y presas envueltas
    x=random.uniform(-5.2,5.2); z=random.uniform(9,15); y=random.uniform(9,15); l=random.uniform(1,4); tubo([(x,y,16),(x+.05,y,z)],.006,seda,res=1)
for x,y,z,e in((-4.1,13.2,6.4,1.0),(4.3,12.4,7.6,.9),(3.5,14.6,4.6,.75),(-3.5,15.2,10.9,.7)):
    o=sdf(lambda P:suav(elip(P,(0,0,0),(.36,.34,.95)),elip(P,(0,0,.85),(.22,.22,.3)),.2)+.022*np.sin(16*P[...,2]+4*P[...,0]),(-.5,-.5,-1.1),(.5,.5,1.3),.03,'presa',mat_piedra('mortaja',(.42,.42,.45),.5,3)); o.location=(x,y,z); o.scale=(e,)*3; tubo([(x,y,z+e),(x,y,17)],.018,seda,res=1)
# ── la araña, cabeza abajo hacia quien llega ──
def cuerpo(P):
    P=P.copy(); P[...,0]=np.abs(P[...,0]); x=P
    d=elip(x,(0,.1,2.0),(1.42,1.25,1.75))
    d=d+.030*np.sin(9*x[...,2]+3*np.cos(4*x[...,0]))*np.clip(x[...,2]-.4,0,1)
    d=suav(d,cap(x,(0,0,.45),(0,0,.1),.32,.36),.16)
    d=suav(d,elip(x,(0,-.10,-.55),(.86,.62,.92)),.12); d=suav(d,elip(x,(0,-.32,-1.25),(.56,.48,.50)),.15)
    d=suav(d,cap(x,(.24,-.52,-1.5),(.30,-.78,-2.05),.24,.17),.08); d=np.minimum(d,cap(x,(.30,-.80,-2.05),(.09,-.92,-2.75),.13,.012))   # quelíceros
    for a in(.15,.75,1.35,1.95): d=np.minimum(d,elip(x,(.80*math.sin(a+.35),-.05,-.55+.72*math.cos(a+.35)),(.24,.26,.24)))
    return d+.006*np.sin(40*x[...,0])*np.sin(37*x[...,2])
YA=YW-.75; o=sdf(cuerpo,(-1.7,-1.4,-2.9),(1.7,1.6,3.9),.032,'arana',quitina); o.location=(0,YA,CZ+.6); o.scale=(1.12,)*3
for x,z,r in((.13,-1.42,.105),(.36,-1.30,.085),(.20,-1.13,.062),(.42,-1.05,.05)):
    for s in(-1,1): bpy.ops.mesh.primitive_uv_sphere_add(radius=r,location=(s*x*1.12,YA-.80*1.12+abs(x)*.35,CZ+.6+z*1.12)); bpy.context.object.data.materials.append(ojo)
# el reloj de arena, en el abdomen
V=[(-.42,2.75),(.42,2.75),(.07,2.05),(.42,1.35),(-.42,1.35),(-.07,2.05)]
def piel(x,z): return -math.sqrt(max(.02,1-(x/1.42)**2-((z-2.0)/1.75)**2))*1.25+.1-.055
N=14; vv=[];ff=[]
for i in range(N+1):
    z=2.72-1.44*i/N; w=.06+.36*abs(1-2*i/N)**1.1
    for j in range(7): x=w*(j/3-1); vv.append((x*1.12,YA+piel(x,z)*1.12,CZ+.6+z*1.12))
for i in range(N):
    for j in range(6): k=i*7+j; ff.append((k,k+1,k+8,k+7))
malla('reloj',vv,ff,mat_simple('reloj',ROJO,emi=7))
# patas: coxa, codo alto y punta en la tela
for s in(-1,1):
    for (a0,cx,cy,cz,px,pz) in((.3,2.0,-1.9,-2.5,1.75,-6.1),(.85,3.5,-1.9,-.6,4.7,-3.4),(1.5,3.6,-1.7,2.6,5.0,.9),(2.05,2.5,-1.5,4.7,3.5,6.0)):
        z0=CZ+.6+1.12*(-.55-.70*math.cos(a0+.2)); A=Vector((s*.86,YA,z0)); B=Vector((s*cx,YA+cy,CZ+.6+cz)); C=Vector((s*px,YW-.1,CZ+.6+pz)); M1=A.lerp(B,.5)+Vector((0,-.45,.25)); M2=B.lerp(C,.5)+Vector((s*.35,-.35,0))
        pts=[];cl=[A,M1,B,M2,C]
        for i in range(4):
            a,b,c,d=cl[max(i-1,0)],cl[i],cl[i+1],cl[min(i+2,4)]
            for t in np.linspace(0,1,8,endpoint=False): pts.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3))
        pts.append(C); n=len(pts); R=[(.25*(1-.90*(i/(n-1))**.85))*(1+.35*math.exp(-((i-16)/1.7)**2)+.2*math.exp(-((i-8)/1.5)**2)+.2*math.exp(-((i-24)/1.4)**2))+.012 for i in range(n)]
        rama(pts,R,quitina,6)
        for i in range(3,n-2):
            for _ in range(5): v=Vector((random.uniform(-1,1),random.uniform(-1,.4),random.uniform(-1,1))).normalized(); q=pts[i]; rama([q+v*R[i]*.8,q+v*(R[i]+random.uniform(.10,.20))],[.010,.002],quitina,0)
# ── quien llega, con la hoja al rojo ──
LL=mat_simple('hojar',LLAMA,.3,0,4.5)
lad.append(tubo([(-.80,.02,1.27),(-.80,.02,1.44)],.022,hierro,res=3)); lad.append(tubo([(-.89,.02,1.45),(-.71,.02,1.45)],.018,hierro,res=3))
lad.append(malla('hoja',[(-.835,.02,1.46),(-.80,.006,1.46),(-.765,.02,1.46),(-.80,.034,1.46),(-.815,.02,2.20)],[(0,1,4),(1,2,4),(2,3,4),(3,0,4)],LL,False))
FX,FY=.0,10.6; encapuchado((FX,FY,0),viento=.85)
d=bpy.data.lights.new('t','POINT'); d.energy=30; d.color=(1,.25,.12); d.shadow_soft_size=.1; o=bpy.data.objects.new('t',d); o.location=(FX-1.4,FY-.1,3.2); col.objects.link(o)
escombros(130,piedra,(2.8,4.2),(3,15)); ascuas(120,2.2,10)
area((-5,8,17),(0,YA,CZ+1),4,4,1500,FRIO,math.radians(60)); area((5.5,8,12),(0,YA,CZ),3,3,700,FRIO,math.radians(60))
for y in(4.1,9.3): area((-13.5,y+1.5,17),(2.5,y-.5,1.5),2,3.4,800,FRIO,math.radians(18))
area((3.2,6.2,6.5),(0,FY,2.2),1.2,1.2,60,FRIO,math.radians(50)); area((0,-6,9),(0,12,5),9,6,110,FRIO)
render(densidad=.006)
