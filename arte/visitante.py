# La carta del visitante (/carta/): el encapuchado, esta vez de frente, con lo suyo flotando entre las manos.
#   OBJETO=web python visitante.py salida.png ancho alto muestras [todo|fondo|mascara] [recorte]
# El fondo solo cambia de luz, así que hay uno por tono; ./visitante.sh los hace todos.
from hechizo import *
OBJETO=os.environ.get('OBJETO','web')
TONOS={'brasa':((1,.05,.03),(1,.30,.16),(.95,.03,.022),(.16,.002,.004)),'hielo':((.42,.66,1),(.62,.84,1),(.10,.26,.55),(.004,.012,.035)),'vela':((1,.46,.14),(1,.70,.34),(.62,.20,.035),(.05,.012,.002))}
TONO={'defensa':'hielo','osint':'hielo','curiosidad':'vela'}.get(OBJETO,'brasa')
C,*RES=TONOS[TONO]
tinte(brasa,C,12); foco=mat_simple('foco',RES[1],emi=4); tinte(plata,(.50,.51,.56),0)
YF=6.0; E_=1.72
random.seed(3)

# ── la nave, con el rosetón encendido detrás de la cabeza ──
malla('suelo',[(-30,-12,0),(30,-12,0),(30,60,0),(-30,60,0)],[(0,1,2,3)],suelo,False)
XP=4.1; HP=8.2
for y in(8.6,12.6,16.6):
    for s in(-1,1): pilar(s*XP,y,.62,HP)
    for r,dy in((.28,0),(.14,-.34),(.14,.34)): tubo(ojiva((-XP,y+dy,HP),(XP,y+dy,HP),.95,r),r,piedra)
for s in(-1,1):
    for y in(8.6,12.6,16.6): caja(s*6.4,y,7,.7,1.8,14,muro,.05)
YR,ZR,RR=17.2,8.1,3.9
w=caja(0,YR+.5,9,26,.7,22,muro,0); w.modifiers.clear()
k=torno([(RR,-2),(RR,2)],muro); k.rotation_euler=(pi/2,0,0); k.location=(0,YR+.5,ZR); k.hide_render=True
b=w.modifiers.new('h','BOOLEAN'); b.object=k; b.operation='DIFFERENCE'; b.solver='EXACT'
rose=[anillo(RR,.24,piedra),anillo(RR*.94,.10,hierro),anillo(RR*.30,.10,piedra)]
for i in range(12):
    a=2*pi*i/12; rose.append(tubo([(RR*.30*math.cos(a),RR*.30*math.sin(a),0),(RR*.66*math.cos(a),RR*.66*math.sin(a),0)],.075,piedra))
    m=a+pi/12; cx,cy=RR*.76*math.cos(m),RR*.76*math.sin(m); rose.append(tubo([(cx+RR*.185*math.cos(t),cy+RR*.185*math.sin(t),0) for t in np.linspace(0,2*pi,28,endpoint=False)],.06,piedra,True))
grupo(rose,(0,YR,ZR),(pi/2,0,0),delante=False)
q=resplandor((0,YR+1.6,ZR),12,12,2.0,5.4); frio(q,1.7,*RES)
escombros(60,piedra,(2.2,2.4),(7,14)); ascuas(90,1.7,8)
for o in list(col.objects):                                                # de cerca se les ven las caras
    if o.name.split('.')[0]=='a' and o.location.y<9: o.location.y+=8

# ── el encapuchado de frente ──
def capuz(P):
    x=P.copy(); x[...,0]=np.abs(x[...,0])
    d=elip(x,(0,.02,1.74),(.165,.19,.205)); d=suav(d,cap(x,(0,.04,1.86),(0,.20,1.95),.10,.03),.08)
    d=suav(d,cap(x,(0,.02,1.60),(0,.03,1.48),.16,.24),.09)
    a=np.arctan2(x[...,0],-(x[...,1]-.02))                              # 0 al frente
    d+=.009*np.sin(15*a+7*x[...,2])*np.clip((1.72-x[...,2])*5,0,1)
    hueco=elip(x,(0,-.17,1.715),(.098,.20,.150)); hueco=suav(hueco,elip(x,(0,-.02,1.72),(.110,.13,.145)),.03)
    d=-suav(-d,hueco,.012)
    return np.maximum(d,1.38-x[...,2])
def esclavina(P):
    # la capa corta de los hombros, con sus pliegues y el borde roto
    x,y,z=P[...,0],P[...,1],P[...,2]; a=np.arctan2(y,x); t=np.clip((1.56-z)/.40,0,1)
    rx=.13+.30*t**.62; ry=.12+.19*t**.7; pl=1+.085*t*np.sin(13*a+2*np.sin(3*a))+.035*t*np.sin(29*a+5*z)
    d=(np.sqrt((x/rx)**2+(y/ry)**2)-pl)*np.minimum(rx,ry)*.75
    return np.maximum(np.maximum(np.abs(d)-.010,z-1.55),1.17+.035*np.sin(7*a)+.018*np.sin(19*a+1)-z)
def manga(P):
    x=P.copy(); x[...,0]=np.abs(x[...,0])
    d=cap(x,(.30,.03,1.38),(.41,-.05,1.06),.105,.10); d=suav(d,cap(x,(.41,-.05,1.06),(.205,-.33,1.045),.10,.088),.06)
    d=suav(d,cap(x,(.36,-.10,1.0),(.235,-.31,.80),.075,.018),.10)       # lo que cuelga
    d=d+.013*np.sin(30*x[...,2]+22*x[...,0]+9*x[...,1]+1.5*np.sin(9*x[...,0]))+.008*np.sin(21*x[...,1]-38*x[...,0])
    return -suav(-d,cap(x,(.225,-.30,1.047),(.15,-.40,1.045),.058,.078),.012)
def mano(P):
    x=P.copy(); x[...,0]=np.abs(x[...,0])
    d=cap(x,(.245,-.29,1.045),(.155,-.385,1.035),.027,.030)
    d=suav(d,elip(x,(.125,-.415,1.033),(.050,.046,.020)),.025)
    for i,(dx,dy) in enumerate(((-.030,-.052),(-.050,-.034),(-.058,-.010),(-.054,.016))):
        b=(.125+dx*.75,-.415+dy*.85,1.030); m=(b[0]+dx*.62,b[1]+dy*.8-.004,1.036); e=(m[0]+dx*.42,m[1]+dy*.5,1.062+.004*i)
        d=suav(d,np.minimum(cap(x,b,m,.0115,.0100),cap(x,m,e,.0100,.0070)),.007)
    d=suav(d,np.minimum(cap(x,(.150,-.435,1.035),(.128,-.480,1.052),.012,.010),cap(x,(.128,-.480,1.052),(.108,-.497,1.080),.010,.007)),.010)
    return d
def tunica():
    N,M=260,70; V=[]
    for j in range(M+1):
        t=j/M; z=1.46*(1-t)
        for i in range(N):
            a=2*pi*i/N; pl=.55*(.5+.5*math.sin(17*a+1.6*math.sin(3*a)+t*.8))**1.4+.25*math.sin(7*a+1)+.12*math.sin(31*a+2*t)
            q=1+.30*pl*min(1,t*1.6); V.append(((.25+.17*t)*q*math.cos(a),(.17+.17*t)*q*math.sin(a),z))
    F=[(j*N+i,j*N+(i+1)%N,(j+1)*N+(i+1)%N,(j+1)*N+i) for j in range(M) for i in range(N)]
    return malla('tunica',V,F,tela)
pano=mat_piedra('pano',(.013,.013,.016),.45,6,rug=(.55,.85)); tela=pano
guante=mat_piedra('guante',(.30,.29,.29),.3,8,rug=(.45,.7))
fig=[sdf(capuz,(-.4,-.4,1.36),(.4,.4,2.05),.0065,'capuz',pano),sdf(esclavina,(-.62,-.5,1.08),(.62,.5,1.6),.0065,'esclavina',pano),
     sdf(manga,(-.6,-.5,.74),(.6,.2,1.52),.007,'manga',pano),sdf(mano,(-.34,-.55,.98),(.34,-.24,1.12),.0032,'mano',guante),tunica()]
for s in(-1,1):
    o=esfera(.0105,(s*.043,-.055,1.742),foco); o.scale=(1.25,.7,.62); o.rotation_euler=(0,s*.22,0); fig.append(o)
# broche
o=esfera(.020,(0,-.232,1.462),foco); fig.append(o); fig.append(tubo([(.034*math.cos(a),-.226,1.462+.034*math.sin(a)) for a in np.linspace(0,2*pi,30,endpoint=False)],.007,plata,True))
grupo(fig,(0,YF,0),esc=E_)

# ── lo que lleva: cada pieza en un cubo de lado 2, centrada ──
def pieza():
    o=[]
    if OBJETO=='web':                    # el mundo envuelto en una tela, y su dueña
        seda=mat_simple('seda',(.70,.73,.80),.3,.3,.25); r=.92; n=12; P=lambda la,lo,q=1:(r*q*math.cos(la)*math.cos(lo),r*q*math.cos(la)*math.sin(lo),r*q*math.sin(la))
        for i in range(n): o.append(tubo([P(l,2*pi*i/n) for l in np.linspace(-pi/2,pi/2,30)],.013,seda,res=2))
        for la in np.linspace(-1.25,1.25,9):
            for i in range(n): o.append(tubo([P(la-.05*math.sin(pi*t),2*pi*(i+t)/n,1-.055*math.sin(pi*t)) for t in np.linspace(0,1,9)],.010,seda,res=2))
        o.append(esfera(.46,(0,0,0),foco))
        q=mat_piedra('quitina',(.05,.046,.052),.4,6,rug=(.14,.4))
        def ar(P): d=elip(P,(0,0,.17),(.20,.17,.24)); d=suav(d,elip(P,(0,.02,-.12),(.13,.10,.14)),.05); return suav(d,elip(P,(0,-.01,-.25),(.08,.07,.07)),.04)
        a=sdf(ar,(-.3,-.3,-.42),(.3,.3,.5),.014,'ar',q); a.location=(0,-1.02,.12); o.append(a)
        o.append(malla('reloj',[(-.075,-1.205,.36),(.075,-1.205,.36),(.012,-1.215,.27),(.075,-1.205,.18),(-.075,-1.205,.18),(-.012,-1.215,.27)],[(0,1,2,5),(5,2,3,4)],foco,False))
        for s in(-1,1):
            for x1,z1,x2,z2 in((.26,.02,.20,-.62),(.42,.10,.62,-.28),(.44,.32,.70,.38),(.30,.46,.42,.86)):
                k=lambda x,z:(s*x,-math.sqrt(max(.03,r*r-x*x-z*z))-.03,z)
                a=(s*.10,-1.03,.02+.05*z1); b=(s*x1,-1.24,z1); o.append(rama([a,((a[0]+b[0])/2,-1.17,(a[2]+b[2])/2+.03),b,k((x1+x2)/2+.03,(z1+z2)/2),k(x2,z2)],[.034,.030,.028,.018,.007],q,3))
    if OBJETO=='directorio':             # la corona de quien manda en el dominio
        R=.74; o.append(torno([(R,-.42),(R+.05,-.40),(R+.05,-.30),(R+.01,-.27),(R+.02,.02),(R+.06,.05),(R+.06,.12),(R,.14),(R-.05,.12),(R-.05,-.40),(R,-.42)],plata))
        for i in range(8):
            a=2*pi*(i+.5)/8-pi/2; h=.82 if i%2==0 else .56; c,s=math.cos(a),math.sin(a); u=(-s,c)
            V=[(R*c+w*u[0]+e*c,R*s+w*u[1]+e*s,z) for z,w in((.08,.17),(.30,.07),(.42,.10)) for e in(-.025,.025) for w in(-w,w)]+[(R*c*1.06,R*s*1.06,h)]
            F=[(0,1,5,4),(4,5,9,8),(3,2,6,7),(7,6,10,11),(2,0,4,6),(6,4,8,10),(1,3,7,5),(5,7,11,9),(8,9,12),(9,11,12),(11,10,12),(10,8,12)]; o.append(malla('punta',V,F,plata,False))
            g=esfera(.085 if i%2==0 else .055,((R+.045)*c,(R+.045)*s,-.13),foco); g.scale=(1,1,1.35); o.append(g)
            if i%2==0: o.append(esfera(.045,(R*c*1.06,R*s*1.06,h+.02),plata))
        for i in range(48): a=2*pi*i/48; o.append(esfera(.018,((R+.055)*math.cos(a),(R+.055)*math.sin(a),-.35),plata))
    if OBJETO=='redes':                  # una red de nodos: los encendidos ya han caído
        f=(1+5**.5)/2; V=[Vector(v).normalized()*.92 for v in [(0,s,t*f) for s in(-1,1) for t in(-1,1)]+[(s,t*f,0) for s in(-1,1) for t in(-1,1)]+[(t*f,0,s) for s in(-1,1) for t in(-1,1)]]
        d=min((a-b).length for i,a in enumerate(V) for b in V[:i]); caido={0,4,6,9}; ac=mat_simple('ac',(.42,.44,.50),.3,1)
        ar=[(i,j) for i in range(12) for j in range(i) if (V[i]-V[j]).length<d*1.05]
        for i,j in ar: o.append(tubo([V[i],V[j]],.022 if not(i in caido and j in caido) else .030,foco if i in caido and j in caido else ac,res=3))
        for i,v in enumerate(V): o.append(esfera(.125 if i in caido else .10,v,foco if i in caido else plata)); o.append(tubo([V[i],(0,0,0)],.009,ac,res=2))
        o.append(esfera(.24,(0,0,0),oscuro)); o.append(anillo(.27,.022,foco))
    if OBJETO=='defensa':                # el escudo
        def cont(e): 
            p=[(-.74*e,.78*e),(-.36*e,.84*e),(0,.95*e),(.36*e,.84*e),(.74*e,.78*e)]
            return p+[(.74*e*math.cos(t*pi/2)**.72,(.78-1.80*t**1.05)*e) for t in np.linspace(.12,1,16)]+[(-.74*e*math.cos(t*pi/2)**.72,(.78-1.80*t**1.05)*e) for t in np.linspace(1,.12,16)[1:]]
        y=lambda x,z:-.30+.42*(x*x)+.10*z*z
        n=len(cont(1)); K=10; V=[(x,y(x,z)-.0,z) for k in range(1,K+1) for x,z in cont(k/K)]+[(0,y(0,0),0)]
        F=[(k*n+i,k*n+(i+1)%n,(k+1)*n+(i+1)%n,(k+1)*n+i) for k in range(K-1) for i in range(n)]+[(i,(i+1)%n,K*n) for i in range(n)]
        cu=mat_piedra('cuero',(.20,.215,.25),.4,5,rug=(.22,.5)); cu.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value=.9
        e=malla('escudo',V,F,cu); m=e.modifiers.new('s','SOLIDIFY'); m.thickness=.06; o.append(e)
        o.append(tubo([(x,y(x,z)-.02,z) for x,z in cont(1)],.055,plata,True)); o.append(tubo([(x,y(x,z)-.03,z) for x,z in cont(.80)],.016,plata,True))
        for x,z in cont(.90)[::3]: o.append(esfera(.028,(x,y(x,z)-.03,z),plata))
        for r,g,m in((.40,.024,foco),(.13,.020,foco)): o.append(tubo([(r*.86*s,y(r*s*.86,.05+r*1.2*t)-.04,.05+r*1.2*t) for s,t in((0,1),(1,0),(0,-1),(-1,0))],g,m,True))
        for s,t in((0,1),(1,0),(0,-1),(-1,0)): o.append(tubo([(q*.86*s,y(q*.86*s,.05+q*1.2*t)-.04,.05+q*1.2*t) for q in(.13,.27,.40,.58)],.016,foco))
    if OBJETO=='malware':                # el bicho, abierto por la costura
        q=mat_piedra('elitro',(.075,.07,.085),.25,4,rug=(.10,.32)); q.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value=.75
        def bi(P):
            x=P.copy(); x[...,0]=np.abs(x[...,0]); d=elip(x,(.045,0,-.22),(.56,.36,.74)); d=d+.012*np.sin(30*x[...,0])*np.clip(.3-x[...,2],0,1)
            d=-suav(-d,.022-.012+(np.abs(x[...,0])-.030)*1.,.02)
            t=elip(x,(0,.02,.50),(.44,.28,.22)); c=suav(elip(x,(0,.03,.76),(.25,.18,.15)),cap(x,(.10,0,.86),(.20,-.02,1.02),.05,.02),.05)
            return np.minimum(np.minimum(d,t),c)
        o.append(sdf(bi,(-.75,-.5,-1.05),(.75,.5,1.15),.018,'bicho',q)); g=esfera(.5,(0,.05,-.22),foco); g.scale=(.30,.52,1.34); o.append(g)
        for s in(-1,1):
            o.append(esfera(.045,(s*.17,-.12,.80),foco)); o.append(rama([(s*.10,-.05,.88),(s*.22,-.12,1.12),(s*.42,-.12,1.20)],[.018,.014,.008],q,2))
            for x,z,x2,z2,x3,z3 in((.38,.50,.78,.74,.86,1.06),(.50,.10,.96,.14,1.10,-.16),(.46,-.35,.88,-.56,.94,-.98)): o.append(rama([(s*x,.02,z),(s*(x+x2)/2,-.10,(z+z2)/2+.05),(s*x2,-.06,z2),(s*(x2+x3)/2,-.02,(z2+z3)/2),(s*x3,.02,z3)],[.075,.062,.050,.032,.014],q,3))
    if OBJETO=='osint':                  # el ojo que todo lo busca, en su esfera armilar
        o.append(esfera(.50,(0,0,0),mat_simple('globo',(.34,.35,.38),.18)))
        yo=lambda r,q=.006:-math.sqrt(.25-r*r)-q
        for r0,r1,q,m in((.25,.10,.006,foco),(.265,.225,.010,oscuro),(.115,.0,.012,mat_simple('pupila',(.004,.004,.006),.1))):
            n=64; K=5; rr=np.linspace(r0,r1,K); V=[(r*math.cos(2*pi*i/n),yo(r,q),r*math.sin(2*pi*i/n)) for r in rr for i in range(n)]; o.append(malla('iris',V,[(k*n+i,k*n+(i+1)%n,(k+1)*n+(i+1)%n,(k+1)*n+i) for k in range(K-1) for i in range(n)],m))
        for i in range(44): a=2*pi*i/44; h=.16+.06*random.random(); o.append(tubo([(r*math.cos(a),yo(r,.010),r*math.sin(a)) for r in(.11,(.11+h)/2,h)],.004,oscuro,res=1))
        for r,g,rot in((.95,.034,(pi/2,.0,.0)),(.82,.026,(.35,.45,0)),(.72,.022,(1.1,-.6,.3))):
            a=anillo(r,g,plata); a.rotation_euler=rot; o.append(a)
        for i in range(24): a=2*pi*i/24; o.append(tubo([(.95*math.cos(a),-.03,.95*math.sin(a)),((.88 if i%6 else .80)*math.cos(a),-.03,(.88 if i%6 else .80)*math.sin(a))],.012,plata if i%6 else foco,res=2))
    if OBJETO=='curiosidad':             # una vela, para empezar a ver
        cera=mat_piedra('cera',(.40,.35,.28),.2,3,rug=(.35,.55)); b=cera.node_tree.nodes['Principled BSDF']; b.inputs['Subsurface Weight'].default_value=.5; b.inputs['Subsurface Radius'].default_value=(.3,.12,.05); b.inputs['Emission Color'].default_value=(1,.40,.12,1); b.inputs['Emission Strength'].default_value=.10
        rr=random.Random(5); go=[(rr.uniform(0,2*pi),rr.uniform(.15,.75),rr.uniform(.035,.06)) for _ in range(13)]
        def ve(P):
            d=np.maximum(np.hypot(P[...,0],P[...,1])-.30-.02*np.sin(3*P[...,2]),np.abs(P[...,2]+.28)-.52); d=suav(d,elip(P,(0,0,.22),(.33,.33,.07)),.05); d=-suav(-d,elip(P,(0,0,.33),(.21,.21,.13)),.03)
            for a,l,g in go: d=suav(d,cap(P,(.31*math.cos(a),.31*math.sin(a),.20),(.315*math.cos(a),.315*math.sin(a),.20-l),g*.8,g),.04)
            return d
        o.append(sdf(ve,(-.5,-.5,-.86),(.5,.5,.4),.014,'vela',cera))
        o.append(torno([(.12,-1.0),(.40,-.96),(.62,-.86),(.70,-.74),(.67,-.72),(.58,-.80),(.35,-.86),(.0,-.87)],plata)); o.append(tubo([(0,0,.18),(.01,0,.34),(.04,0,.42)],.018,oscuro,res=2))
        def ll(P): t=np.clip((P[...,2]-.30)/.72,0,1); return (np.hypot(P[...,0]-.02-.05*np.sin(5*t)*t,P[...,1])-.135*np.sin(pi*np.clip(t**.8*.92+.08,0,1))**1.1)*.6
        o.append(sdf(ll,(-.3,-.3,.27),(.3,.3,1.1),.012,'llama',mat_simple('llama',(1,.36,.07),emi=6)))
    return o
# por pieza: cuánto mide, cuánto sube y cómo se inclina
tam,sube,rot={'web':(.43,.05,(0,0,0)),'directorio':(.46,.02,(.30,0,.10)),'redes':(.43,.05,(.25,.15,.3)),'defensa':(.46,.02,(-.05,0,.18)),'malware':(.43,.05,(.12,.10,.10)),'osint':(.44,.06,(-.12,0,.0)),'curiosidad':(.46,.05,(.06,0,0))}[OBJETO]
YO,ZO=YF-.43*E_,1.262*E_+sube
grupo(pieza(),(0,YO,ZO),rot,tam)
def punto(loc,e,c,r=.12):
    d=bpy.data.lights.new('p','POINT'); d.energy=e; d.color=c; d.shadow_soft_size=r; o=bpy.data.objects.new('p',d); o.location=loc; col.objects.link(o)
# su luz en las manos, el pecho y el borde de la capucha
punto((0,YO+.42,ZO-.15),7,C); punto((0,YO-.25,ZO-.62),2.2,C); punto((0,YO+.05,ZO+.62),2.2,C)
area((0,YR-.6,ZR),(0,YF,2.4),5,5,400,C,math.radians(110))      # el rosetón, a contraluz
area((-3.4,3.4,4.6),(0,YF,2.3),1.1,1.1,230,FRIO,math.radians(55)); area((3.0,4.8,4.2),(0,YF,2.4),.8,.8,90,FRIO,math.radians(55))
for s in(-1,1): area((s*3.2,7.9,3.6),(0,YF,2.6),.8,1.6,130,FRIO,math.radians(50))
area((0,2.4,4.4),(0,YO,ZO),.7,.7,5,FRIO,math.radians(40))
area((-3,2,9),(0,12,4),5,5,150,FRIO); area((0,-2,7),(0,12,4),5,4,70,FRIO)
if OBJETO=='curiosidad': punto((0,YO-.02,ZO+.40),14,C,.05)
render(densidad=.0045,expo=-.35,camara=((0,1.55,1.50),(0,YF,2.36),35))
