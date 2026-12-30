# Kerberoasting dirigido: un ticket sellado que se tuesta sobre tres llamas, una por cabeza de Cerbero.
from hechizo import *
nave([lanceta(-2.7,1.5,3,4.6),lanceta(0,1.9,3,6.6),lanceta(2.7,1.5,3,4.6)])
h=estrado(); circulo(h+.02,puntas=9,salto=4); circulo(0,3.3,9,4,YC+3.4,traza,pie=6.0)
o=[torno([(.10,-.62),(.55,-.55),(1.05,-.30),(1.42,.05),(1.58,.42),(1.70,.46),(1.70,.60),(1.52,.60),(1.44,.44),(1.30,.12),(.9,.0),(.1,.0)],oscuro)]
for k in range(3):
    a=2*pi*k/3-pi/2+.5; c,s=math.cos(a),math.sin(a); o.append(rama([(r*c,r*s,z) for r,z in((1.35,.1),(1.62,-.35),(1.35,-1.0),(1.2,-1.5),(1.55,-1.98),(1.9,-2.02))],[.10,.13,.10,.09,.11,.05],oscuro,5))
for k in range(12): a=2*pi*k/12; o.append(rama([(1.64*math.cos(a),1.64*math.sin(a),.55),(1.82*math.cos(a),1.82*math.sin(a),.95)],[.07,.004],oscuro,3))
for _ in range(60): a,r=random.uniform(0,2*pi),1.2*random.random()**.5; q=caja(0,0,0,.26,.22,.2,brasa if random.random()<.35 else tierra,.03); q.location=(r*math.cos(a),r*math.sin(a),.12); q.rotation_euler=(random.random()*3,random.random()*3,0); o.append(q)
fuego=mat_simple('fuego',(.05,.26,1),emi=1.5); nucleo=mat_simple('nucleo',(.30,.62,1),emi=3)
for x,a,r,s in((-.80,2.3,.42,1),(0,3.1,.56,3.1),(.80,2.3,.42,5)): o+=[llamarada(a,r,fuego,s,(x,0,.15)),llamarada(a*.6,r*.6,nucleo,s,(x,-r*.75,.12))]
grupo(o,(0,YC,h+2.05),esc=.98)
# el ticket: pergamino algo curvado, con el borde de abajo comido por el fuego
papel=mat_piedra('papel',(.55,.53,.50),.25,2,rug=(.6,.9)); nx,nz=70,110; V=[];F=[];borde=[]
for i in range(nx):
    x=-1.05+2.1*i/(nx-1); z0=-1.45+.30*noise.noise(Vector((x*2.2,0,4)))+.12*noise.noise(Vector((x*8,0,1)))+.22*abs(x); 
    for j in range(nz):
        z=z0+(1.55-z0)*j/(nz-1); muesca=0
        V.append((x,.16*math.cos(x*1.3)+.10*math.sin(1.7*z)+.22*max(0,z-1.1)**1.2,z))
    borde.append((x,.16*math.cos(x*1.3)+.10*math.sin(1.7*z0)-.01,z0))
F=[(i*nz+j,(i+1)*nz+j,(i+1)*nz+j+1,i*nz+j+1) for i in range(nx-1) for j in range(nz-1)]
p=malla('papel',V,F,papel); s=p.modifiers.new('s','SOLIDIFY'); s.thickness=.03
tinta=mat_simple('tinta',(.03,.03,.035),.9)
T=[p,rama(borde,[.035+.02*random.random() for _ in borde],rojo,3)]

def pegar(o,x0,z0,alto=.012):      # lleva un objeto plano a la superficie del papel
    for v in o.data.vertices: x,z=v.co.x+x0,v.co.z+z0; v.co=(x,v.co.y+.16*math.cos(x*1.3)+.10*math.sin(1.7*z)+.22*max(0,z-1.1)**1.2-alto-.015,z)
    return o
T.append(pegar(texto('TGS',.62,tinta,.008),0,1.02))
for k in range(5):
    w=1.55*((1,.86,.52,.60,.44)[k]); x=-.78; n=16; z=.52-.2*k; q=malla('raya',[(x+w*i/n,0,s*.02) for i in range(n+1) for s in(-1,1)],[(2*i,2*i+2,2*i+3,2*i+1) for i in range(n)],tinta,False); T.append(pegar(q,0,z))
lacre=mat_simple('lacre',(.55,.012,.018),.3); T.append(torno([(.02,0),(.34,0),(.40,.05),(.36,.11),(.26,.12),(.24,.08),(.02,.08)],lacre,40)); T[-1].rotation_euler=(pi/2,0,0); T[-1].location=(.52,-.02,-.50)
for a in(-.5,0,.5): T.append(rama([(.52,-.13,-.66),(.52+.13*math.sin(a*2),-.14,-.38)],[.05,.02],lacre,3))
grupo(T,(0,YC-.35,6.75),(math.radians(7),math.radians(-7),math.radians(-10)),1.12)
foco((0,YC-.2,h+3.4),240,HIELO,.6); foco((0,YC-.6,5.0),14,ROJO,.2)
ascuas(170,1.6,10); luces(6,clave=460,sube=40); render(densidad=.0062,expo=-.8)
