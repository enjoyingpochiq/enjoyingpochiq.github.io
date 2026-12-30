# SQL Injection: la base de datos, de piedra, atravesada por una daga. Por la herida sale lo que guardaba.
from hechizo import *
nave([lanceta(0,3.4,3,6.4)])
h=estrado(); circulo(h+.02,puntas=6,salto=5); circulo(0,3.4,6,2,YC+3.4,traza,pie=4.9)
o=[]; R=1.85; A=1.12; hueco=.16
for k in range(3):
    z=k*(A+hueco); o.append(torno([(R-.16,z),(R,z+.10),(R,z+A-.10),(R-.12,z+A)],estatua,96)); o.append(anillo(R+.02,.05,oscuro,z+.17)); o.append(anillo(R+.02,.05,oscuro,z+A-.17))
    if k<2: o.append(torno([(R-.30,z+A-.02),(R-.30,z+A+hueco+.02)],luz if k<1 else rojo,64))
t=texto("' OR 1=1 --",.52,luz,.03,R+.02); t.location=(0,0,A+hueco+A/2); o.append(t)
for z,s in((A/2,'users'),): q=texto(s,.42,traza,.03,R+.02); q.location=(0,0,z); o.append(q)
Z=3*A+2*hueco
# heridas: grietas rojas que bajan desde la daga
rr=random.Random(8)
for a0,l in((-1.35,2.1),(-1.75,1.5),(-1.05,1.2),(-2.1,.8),(-.7,.7)):
    p=[(.25*math.cos(a0),.25*math.sin(a0),Z+.01),(1.0*math.cos(a0+.1),1.0*math.sin(a0+.1),Z+.012),((R-.1)*math.cos(a0),(R-.1)*math.sin(a0),Z)]; a=a0; z=Z
    while z>Z-l:
        z-=.13; a+=rr.uniform(-.055,.055); p.append(((R+.015)*math.cos(a),(R+.015)*math.sin(a),z))
    n=len(p); o.append(rama(p,[.04*(1-(i/n)**2)+.004 for i in range(n)],rojo,3))
grupo(o,(0,YC,h+.05),(0,0,0),.98)
# la daga
def hojad(P):
    z=P[...,2]; w=.26*np.clip((z+2.3)/1.6,0,1)**.7; x,y=np.abs(P[...,0]),np.abs(P[...,1]); return np.maximum((x/1.0+y*2.6-w)*.36,np.maximum(z-.05,-2.3-z))
D=[sdf(hojad,(-.4,-.2,-2.4),(.4,.2,.15),.0125,'hoja',plata)]
D+=[rama([(s*x,0,z) for x,z in((0,.08),(.40,.10),(.72,.02),(.90,-.18))],[.13,.10,.085,.03],oscuro,6) for s in(-1,1)]
D+=[torno([(.09,.1),(.125,.35),(.10,.6),(.13,.85),(.09,1.1)],tela,32)]+[anillo(.125,.022,plata,z) for z in(.22,.36,.50,.64,.78,.92)]
D+=[torno([(.07,1.08),(.20,1.16),(.25,1.32),(.16,1.48),(.03,1.56)],oscuro,40),esfera(.10,(0,-.20,1.32),rojo)]
g=grupo(D,(.10,YC-.45,h+Z+1.85),(math.radians(5),math.radians(13),math.radians(14)),1.35)
foco((0,YC-1.0,h+Z+.45),40,ROJO,.15); foco((0,YC-2.4,h+2.5),16,ROJO,.2)
ascuas(130,2.0,9); luces(4.6,clave=820,sube=240); render(densidad=.0062,expo=-.8)
