# Exchange: un cuervo mensajero con una carta lacrada que abre todas las puertas del dominio.
from hechizo import *
random.seed(4)
alt=lambda x,y:.12*noise.noise(Vector((x*.9,y*.9,0)))+min(1,max(0,(abs(x)-3)/5))*(.6+noise.noise(Vector((x*.28,y*.28,3))))
terreno(alt); h=estrado(2.7); circulo(h+.02,2.45,6,5); circulo(0,3.5,8,3,YC+3.2,traza,pie=6.0)
for x,y,H_ in((-5.4,6.5,9.5),(5.4,6.5,7.2),(-5.4,13,12.5),(5.4,13,12.5),(-5.4,20,12.5),(5.4,20,6)): pilar(x,y,.75,H_)
for y in(13,): 
    for r,dy in((.36,0),(.18,-.42)): tubo(ojiva((-5.4,y+dy,12.5),(5.4,y+dy,12.5),.95,r),r,piedra)
tubo(ojiva((-5.4,13,12.5),(-5.4,20,12.5),.95,.3),.3,piedra)
luna(9,34,5,.6)
for x,y,r in((-9,12,.55),(9.5,15,.55),(-11,22,.5),(12,26,.5)): arbol(x,y,0,r)
escombros(90,piedra,(3.4,4),(4,18))
pluma=mat_piedra('pluma',(.018,.02,.026),.25,2.4,rug=(.22,.45))
def hoja(L,w,m=pluma,curva=.12):
    N=16; V=[]
    for i in range(N+1):
        t=i/N; q=w*(math.sin(pi*min(1,t*.86+.10))**.55)*(1 if t<.8 else (1-((t-.8)/.2)**2.2*.95)); z=-curva*L*t*t
        V+=[(-q*.75,L*t,z-.02),(0,L*t,z+.035*(1-t)),(q,L*t,z-.02)]
    F=[(3*i+k,3*i+k+1,3*i+k+4,3*i+k+3) for i in range(N) for k in(0,1)]
    return malla('pluma',V,F,m)
def cuerpo(P):
    d=elip(P,(0,.0,0),(.62,.62,1.05)); d=suav(d,elip(P,(0,-.12,.55),(.50,.50,.62)),.3)
    d=suav(d,cap(P,(0,-.12,.95),(.10,-.34,1.48),.36,.33),.25); d=suav(d,elip(P,(.14,-.42,1.60),(.40,.44,.38)),.12)
    pico=np.minimum(cap(P,(.26,-.66,1.64),(.86,-1.20,1.44),.17,.03),cap(P,(.26,-.62,1.50),(.74,-1.06,1.36),.11,.02)); d=suav(d,pico,.05)
    a=np.arctan2(P[...,1],P[...,0]); d=d+.022*np.sin(16*a+9*P[...,2])*np.sin(11*P[...,2]+3*a)*np.clip(1.4-P[...,2],0,1)
    for s in(-1,1): d=suav(d,cap(P,(s*.26,-.10,-.75),(s*.30,-.30,-1.25),.20,.09),.12)
    return d
o=[sdf(cuerpo,(-.9,-1.4,-1.5),(.95,.9,2.1),.021,'cuervo',pluma)]
o+=[esfera(.066,(.14+x,y,1.74),rojo) for x,y in((-.20,-.74),(.30,-.66))]
# alas: brazo, y las plumas en abanico, largas fuera y cortas dentro, en tres capas
for s in(-1,1):
    codo,mu,pu=Vector((s*1.05,.25,1.15)),Vector((s*2.0,.15,1.95)),Vector((s*2.45,.1,2.15)); hom=Vector((s*.35,.15,.62))
    o.append(rama([hom,(hom+codo)/2+Vector((0,0,.05)),codo,(codo+mu)/2,mu,pu],[.26,.22,.17,.14,.11,.05],pluma,6))
    for capa_,(n,L0,L1,w,dy) in enumerate(((19,1.75,3.05,.20,.10),(16,1.05,1.75,.19,.0),(15,.55,.95,.17,-.09))):
        for k in range(n):
            t=k/(n-1); p=hom.lerp(codo,t*3) if t<1/3 else (codo.lerp(mu,(t-1/3)*3) if t<2/3 else mu.lerp(pu,(t-2/3)*3))
            an=math.radians(-100+ (118*t**1.25 if capa_==0 else 104*t**1.3)); L=(L0+(L1-L0)*math.sin(pi*min(1,.15+t*.62)))*random.uniform(.96,1.04)
            f=hoja(L,w); d=Vector((s*math.cos(an),.04,math.sin(an))).normalized(); q=Vector((0,-1,0)); q=(q-d*q.dot(d)).normalized(); r=d.cross(q)
            from mathutils import Matrix
            f.matrix_world=Matrix(((r.x,d.x,q.x,p.x),(r.y,d.y,q.y,p.y+dy+.012*k),(r.z,d.z,q.z,p.z),(0,0,0,1))); o.append(f)
for k in range(9):          # cola
    a=math.radians(-90+(k-4)*8); f=hoja(1.7-.05*abs(k-4),.19); d=Vector((math.cos(a),.25,math.sin(a))).normalized(); q=Vector((0,-1,0)); q=(q-d*q.dot(d)).normalized(); r=d.cross(q); f.matrix_world=Matrix(((r.x,d.x,q.x,0),(r.y,d.y,q.y,.25+.01*abs(k-4)),(r.z,d.z,q.z,-.65),(0,0,0,1))); o.append(f)
for s in(-1,1):             # garras
    for dx in(-.10,0,.10): o.append(rama([(s*.30,-.30,-1.20),(s*.30+dx,-.50,-1.38),(s*.30+dx*1.3,-.56,-1.58),(s*.30+dx*1.3,-.44,-1.70)],[.06,.05,.04,.008],oscuro,4))
papel=mat_piedra('papel',(.66,.64,.60),.12,2,rug=(.6,.9)); lacre=mat_simple('lacre',(.60,.012,.018),.28)
carta=[caja(0,0,0,1.75,.07,1.12,papel,.02),tubo([(-.86,-.045,.54),(0,-.07,-.10),(.86,-.045,.54)],.014,mat_simple('doblez',(.16,.15,.15))),tubo([(-.86,-.045,-.54),(-.2,-.05,.04)],.010,mat_simple('d2',(.2,.19,.19))),tubo([(.86,-.045,-.54),(.2,-.05,.04)],.010,mat_simple('d3',(.2,.19,.19)))]
sello=torno([(.02,0),(.22,0),(.27,.04),(.24,.09),(.17,.10),(.15,.06),(.02,.06)],lacre,40); sello.rotation_euler=(pi/2,0,0); sello.location=(0,-.05,-.08); carta.append(sello)
r=grupo(o,(-.1,YC,5.0),(math.radians(-4),0,math.radians(-5)),1.18)
c=grupo(carta,(0,-.50,-2.02),(math.radians(6),math.radians(-7),0),1.0); c.parent=r
for _ in range(16):
    f=hoja(random.uniform(.5,.8),.09); f.location=(random.choice((-1,1))*random.uniform(1.9,3.8),random.uniform(6.5,11),random.uniform(1.8,7)); f.rotation_euler=[random.random()*6 for _ in range(3)]
foco((0,YC-1.7,2.7),20,ROJO,.2)
area((0,30,16),(0,8,3),6,6,3000,FRIO,math.radians(50)); area((0,-6,9),(0,12,5),9,6,60,FRIO)
ascuas(120,2.2,9); luces(5.2,clave=1150,sube=300); render(densidad=.0055,expo=-.7)
