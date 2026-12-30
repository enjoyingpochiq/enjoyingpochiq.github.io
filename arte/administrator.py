# Administrator: el rey hueco en su trono. Quien tira de la cadena se lleva la corona.
from comun import *
YR=16.4; BZ=3.2      # el trono y la altura del estrado
# ── muro y rosetón encendido ──
YG=21.5; CR=10.7; RR=4.5
n=72; A=[(RR*math.cos(a),CR+RR*math.sin(a)) for a in np.linspace(0,2*pi,n,endpoint=False)]
V=[];F=[]
for x,z in A:
    dx,dz=x,z-CR; t=min(16/abs(dx) if abs(dx)>1e-6 else 1e9,(24/dz if dz>1e-6 else (CR+3)/-dz if dz<-1e-6 else 1e9)); V+=[(x,YG,z),(dx*t,YG,CR+dz*t)]
F=[(2*i,2*i+1,(2*i+3)%(2*n),(2*i+2)%(2*n)) for i in range(n)]; malla('muro',V,F,muro,False)
aro=lambda r,g,y,cz=CR,cx=0:tubo([(cx+r*math.cos(a),y,cz+r*math.sin(a)) for a in np.linspace(0,2*pi,60,endpoint=False)],g,piedra,True)
aro(RR+.05,.32,YG-.15); aro(RR+.62,.2,YG-.1); aro(1.25,.13,YG); aro(2.75,.09,YG)
for k in range(12):
    a=2*pi*k/12+pi/12; tubo([(1.25*math.cos(a),YG,CR+1.25*math.sin(a)),(RR*math.cos(a),YG,CR+RR*math.sin(a))],.10,piedra)
    a+=pi/12; aro(.60,.07,YG,CR+3.52*math.sin(a),3.52*math.cos(a)); 
resplandor((0,YG+3,CR),16,16,2.4,8.5)
area((0,YG+1.5,CR),(0,6,1),6,6,3200,(1,.03,.025),math.radians(80))
# ── nave ──
XP=6.1; HP=11.5; ys=[1.5,6.7,11.9,17.1]
for y in ys:
    for s in(-1,1): pilar(s*XP,y,.8,HP)
    for r,dy in((.34,0),(.17,-.42),(.17,.42)): tubo(ojiva((-XP,y+dy,HP),(XP,y+dy,HP),.95,r),r,piedra)
for i in range(3):
    for s in(-1,1): tubo(ojiva((s*XP,ys[i],HP),(s*XP,ys[i+1],HP),.95,.25),.25,piedra); tubo(ojiva((s*XP,ys[i],HP),(-s*XP,ys[i+1],HP),.93,.2),.2,piedra)
for s in(-1,1):
    for y in ys: caja(s*9.4,y,9,.9,2.3,18,muro,.05)
    caja(s*9.4,9,2.6,.9,24,5.2,muro,.05)
malla('suelo',[(-16,-12,0),(16,-12,0),(16,YG+2,0),(-16,YG+2,0)],[(0,1,2,3)],suelo,False)
for i in range(13): caja(0,YR+.5-i*.17,BZ-.123-i*.246,8.0+i*.6,7+i*.36,.246,piedra,.035)
# ── trono ──
def pincho(x,y,z,h,r,m=piedra,inc=0):
    N=8; V=[(x+r*math.cos(2*pi*i/N),y+r*math.sin(2*pi*i/N),z) for i in range(N)]+[(x+inc,y,z+h)]; malla('p',V,[(i,(i+1)%N,N) for i in range(N)],m,False)
caja(0,YR+.6,BZ+1.15,4.6,3.2,2.3,piedra,.1)
caja(0,YR+2.0,BZ+4.2,4.2,.7,8.4,piedra,.1); caja(0,YR+1.8,BZ+4.0,3.3,.6,7.6,piedra,.08)
for s in(-1,1):
    caja(s*2.25,YR+.2,BZ+2.9,.75,3.4,.5,piedra,.1); caja(s*2.25,YR-1.3,BZ+1.5,.7,.6,2.9,piedra,.1)
    for x,h,z in((2.35,3.4,7.4),(1.75,2.5,8.3),(1.1,2.2,8.35)): caja(s*x,YR+2.0,BZ+z/2,.42,.6,z,piedra,.07); pincho(s*x,YR+2.0,BZ+z,h,.3)
pincho(0,YR+2.0,BZ+8.35,4.2,.42)
# ── el rey ──
armadura=mat_piedra('armadura',(.17,.175,.20),.35,1.8,rug=(.28,.6)); 
def rey(P):
    P=P.copy(); sx=P[...,0].copy(); P[...,0]=np.abs(P[...,0]); x=P
    d=suav(cap(x,(0,.6,2.7),(0,.45,4.5),.95,1.05),cap(x,(.55,.4,5.0),(1.2,.4,4.95),.55,.5),.3)          # torso y hombros
    d=np.minimum(d,elip(x,(1.45,.35,4.95),(.72,.72,.55))); d=np.minimum(d,elip(x,(1.62,.33,4.55),(.60,.62,.42)))  # hombreras
    d=suav(d,cap(x,(1.55,.35,4.6),(1.95,.1,3.3),.38,.32),.1); d=suav(d,cap(x,(1.95,.1,3.3),(2.05,-1.25,2.95),.33,.25),.12) # brazos
    d=suav(d,cap(x,(2.05,-1.25,2.95),(2.05,-1.75,2.95),.27,.20),.1)
    for i in range(4): d=np.minimum(d,cap(x,(1.87+i*.13,-1.75,3.0),(1.87+i*.13,-2.1,2.72),.075,.05))
    d=np.minimum(d,cap(x,(.75,.2,2.5),(.95,-1.7,2.55),.62,.48)); d=np.minimum(d,elip(x,(.95,-1.85,2.55),(.46,.42,.46)))    # muslos y rodillas
    d=suav(d,cap(x,(.95,-1.8,2.4),(1.0,-1.75,.4),.40,.30),.08); d=suav(d,cap(x,(1.0,-1.75,.2),(1.05,-2.35,.12),.28,.2),.1)
    # faldón entre las piernas y capa
    f=np.maximum(np.abs(x[...,0])-.72-.03*x[...,2],np.maximum(np.abs(x[...,1]+1.35+.10*np.sin(11*sx)+.18*np.sin(4*x[...,2]*.4))-.13,np.maximum(-x[...,2]+.1+.12*np.sin(17*sx),x[...,2]-2.6)))
    d=suav(d,f*.7,.12)
    # capucha y vacío de la cara
    h=suav(elip(x,(0,.22,6.0),(.66,.72,.80)),cap(x,(0,.35,5.3),(0,.4,4.8),.62,.95),.3); h=h+.03*np.sin(12*np.arctan2(x[...,1],x[...,0]+1e-6)+3*x[...,2])
    h=np.maximum(h,-elip(x,(0,-.42,5.88),(.42,.62,.56)))
    d=suav(d,h,.08)
    # calavera al fondo
    c=suav(elip(x,(0,.10,6.05),(.33,.36,.36)),cap(x,(0,.0,5.85),(0,-.06,5.58),.24,.15),.1); c=np.maximum(c,-elip(x,(.13,-.24,6.0),(.09,.14,.085))); c=np.maximum(c,-elip(x,(0,-.29,5.83),(.05,.1,.07)))
    for i in range(3): c=np.maximum(c,-cap(x,(.03+.055*i,-.3,5.70),(.03+.055*i,-.3,5.55),.010,.010))
    d=np.minimum(d,c)
    # costillas de la coraza
    for i in range(4): d=np.maximum(d,-cap(x,(.06,-.62,4.7-.38*i),(.85,-.35,4.95-.38*i),.045,.03))
    return d
r_=sdf(rey,(-2.7,-2.7,-.05),(2.7,1.7,7.0),.042,'rey',armadura); r_.location=(0,YR,BZ)
for s in(-1,1):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.052); p=bpy.context.object; p.data.materials.append(ojo); p.location=(s*.13,YR-.16,BZ+6.0)
    for k in range(3): pincho(s*(1.2+.28*k),YR+.35,BZ+5.35-.10*k,.85-.15*k,.13,armadura,s*.22*(k+1))
# corona al rojo
co_=mat_simple('corona',(1,.16,.09),.3,1,emi=2.6)
aro2=lambda r,z,g:tubo([(r*math.cos(a),YR+.2+r*1.05*math.sin(a),BZ+z) for a in np.linspace(0,2*pi,48,endpoint=False)],g,co_,True)
aro2(.68,6.42,.06); aro2(.70,6.60,.035)
for k in range(11):
    a=2*pi*k/11-pi/2; h=1.25 if k==0 else (.95 if k%2==0 else .62); x,y=.70*math.cos(a),.73*math.sin(a)
    rama([(x,YR+.2+y,BZ+6.42),(x*1.12,YR+.2+y*1.12,BZ+6.42+h*.55),(x*1.2,YR+.2+y*1.2,BZ+6.42+h)],[.085,.055,.004],co_,3)
d=bpy.data.lights.new('c','POINT'); d.energy=60; d.color=(1,.10,.06); d.shadow_soft_size=.3; o=bpy.data.objects.new('c',d); o.location=(0,YR-.9,BZ+7.0); col.objects.link(o)
# ── cadenas: de sus muñecas a los pilares y a la mano de quien ha llegado ──
FX,FY=.35,8.6
for s in(-1,1):
    aro3=[(s*2.05+.30*math.cos(a),YR-1.45,BZ+2.95+.30*math.sin(a)) for a in np.linspace(0,2*pi,24,endpoint=False)]; tubo(aro3,.07,hierro,True)
    cadena((s*2.35,YR-1.45,BZ+2.95),(s*XP*.93,11.9,8.6),1.3,.07,.4); cadena((s*XP*.93,11.9,8.9),(s*XP*.9,6.7,9.6),1.2,.06,.36)
    cadena((s*2.0,YR-1.5,BZ+2.6),(s*4.4,8.9,.1),1.0,.06,.34)
M=1.38; mano=(FX-.80*M,FY+.02*M,1.35*M)
cadena((-2.0,YR-1.5,BZ+2.7),mano,1.05,.042,.26); cadena(mano,(mano[0]-.12,FY-.1,.05),0,.036,.22); cadena((mano[0]-.12,FY-.1,.06),(mano[0]-1.5,FY-1.5,.06),0,.036,.22)
encapuchado((FX,FY,0),viento=.9,escala=M)
escombros(130,piedra,(3.0,4.0)); ascuas(130,2.2,10)
for y in(4.1,9.3,14.5): area((-13.5,y+1.5,17),(2.5,y-.5,1.5),2.0,3.4,900,FRIO,math.radians(18))
area((4.5,9.5,15),(0,YR-1,BZ+4.6),3,3,430,FRIO,math.radians(50)); area((-5,9,12),(0,YR-1,BZ+3.6),3,3,130,FRIO,math.radians(50))
area((-3.2,5.0,6.5),(FX,FY,2.2),1.2,1.2,26,FRIO,math.radians(50)); area((0,-6,9),(0,12,5),9,6,100,FRIO)
area((0,13.2,9.5),(0,6.5,0),4,2,420,(1,.03,.025),math.radians(80))
render()
