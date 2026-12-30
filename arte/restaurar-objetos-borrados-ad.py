# Restaurar objetos borrados: una mano de hueso que vuelve de su tumba.
from hechizo import *
def alt(x,y):
    k=min(1,max(0,(abs(x)-2.6)/4)); d=math.hypot(x,(y-YC)*1.1)
    return k*(.6+1.0*noise.noise(Vector((x*.28,y*.28,3))))+.10*noise.noise(Vector((x*1.3,y*1.3,0)))+.75*math.exp(-((d-1.55)/.62)**2)*(1+.35*noise.noise(Vector((x*2.4,y*2.4,1))))-1.2*max(0,1-d/1.25)
terreno(alt,240,260)
def lapida(x,y,z,s,inc,m=estatua,giro=0,delante=False):
    c=[(-.8,0),(-.8,1.75)]+[(-.8*math.cos(a),1.75+.8*math.sin(a)) for a in np.linspace(0,pi,20)][1:-1]+[(.8,1.75),(.8,0)]; n=len(c)
    o=bisel(malla('l',[(a,-.17,b) for a,b in c]+[(a,.17,b) for a,b in c],[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)],m,False),.05); b=caja(0,0,.05,2.0,.7,.35,m,.05)
    return grupo([o,b],(x,y,z),(math.radians(inc*.6),math.radians(inc),giro),s,delante)
circulo(0,3.7,7,2,YC+4.2,traza,pie=5.9)
l=lapida(-1.0,YC+2.4,.15,2.5,-4)
t=texto('DELETED',.30,luz,.02); t.parent=l; t.location=(-.22,-.18,2.0); c=[tubo([(-.68,-.18,z),(.24,-.18,z)],.012,luz) for z in(1.80,2.2)]
for q in c: q.parent=l
random.seed(9)
for x,y,s,i in((-4.3,9.5,1.25,9),(4.5,10.5,1.35,-8),(-6.4,14,1.3,-6),(6.6,15.5,1.3,7),(-3.9,17,1.1,5),(3.8,18.5,1.15,-10),(-8,20,1.4,8),(8.6,21,1.3,3),(-4.6,5.4,.9,-14),(4.9,6.2,.95,12)): lapida(x,y,alt(x,y)-.1,s,i,giro=random.uniform(-.3,.3))
for x,y,r in((-6.6,6,.55),(7.4,9,.6),(-9,13,.5),(10,17,.5),(-7,23,.45),(7.5,26,.45),(-13,28,.5),(13,31,.5)): arbol(x,y,alt(x,y) if y<40 else 0,r)
luna(-9,33,5.5)
# ── la mano: cada hueso, una cápsula con las cabezas anchas ──
def hs(P,a,b,r):
    a,b=np.array(a,float),np.array(b,float); d=cap(P,a,b,r*.72,r*.62)
    return suav(d,np.minimum(np.linalg.norm(P-a,axis=-1)-r*1.12,np.linalg.norm(P-b,axis=-1)-r*.98),r*.6)
dedos=[[(-.50,0,1.05),(-.78,-.10,1.95),(-.98,-.30,2.62),(-1.02,-.62,3.02),(-.98,-.86,3.20)],[(-.20,0,1.15),(-.30,-.06,2.12),(-.38,-.20,2.98),(-.40,-.50,3.52),(-.38,-.76,3.76)],
[(.10,0,1.15),(.16,-.05,2.10),(.24,-.12,3.02),(.28,-.36,3.62),(.28,-.62,3.90)],[(.38,0,1.08),(.58,-.05,1.96),(.80,-.14,2.76),(.92,-.38,3.28),(.94,-.62,3.52)],[(.52,-.05,.75),(1.02,-.25,1.25),(1.42,-.48,1.72),(1.58,-.72,2.12)]]
def mano(P):
    d=np.minimum(hs(P,(-.24,.05,-2.6),(-.22,0,.35),.20),hs(P,(.24,.05,-2.6),(.22,0,.35),.23))
    for x,z in((-.42,.62),(-.14,.58),(.14,.58),(.42,.60),(-.36,.88),(-.08,.90),(.20,.90),(.46,.84)): d=np.minimum(d,elip(P,(x,0,z),(.17,.15,.15)))
    for f in dedos:
        for i,(a,b) in enumerate(zip(f,f[1:])): d=np.minimum(d,hs(P,a,b,(.145,.125,.105,.085)[i]))
    return d
m=sdf(mano,(-1.35,-1.1,-2.75),(1.85,.4,4.15),.022,'mano',hueso); 
q=[m,anillo(.47,.10,hierro,-.45),anillo(.565,.022,rojo,-.45)]
grupo(q,(.45,YC,2.35),(math.radians(4),math.radians(5),math.radians(8)),1.12)
for _ in range(70):       # tierra que salta
    a,r=random.uniform(0,2*pi),random.uniform(.5,1.7); s=random.uniform(.04,.17); o=caja(0,0,0,s*1.4,s,s,tierra,s*.2); o.location=(r*math.cos(a),YC+r*math.sin(a),random.uniform(.3,1.0)+random.random()**3*2.8); o.rotation_euler=(random.random()*6,random.random()*6,0)
for _ in range(700):
    s=random.choice((-1,1)); x=s*(1.9+random.random()*6); y=random.uniform(2,17); z=alt(x,y); g=random.uniform(.12,.42); w=random.uniform(-.16,.16); rama([(x,y,z-.05),(x+w*.4,y,z+g*.6),(x+w,y,z+g)],[.010,.007,.001],corteza,0)
foco((0,YC-.1,.25),420,HIELO,.4); foco((0,YC-.6,1.9),10,ROJO,.1)
area((-10,30,24),(2,8,0),6,6,2600,FRIO,math.radians(45)); area((0,-6,9),(0,12,5),9,6,60,FRIO)
ascuas(140,1.9,9); luces(4.4,clave=560,sube=0); render(densidad=.0055,expo=-.75)
