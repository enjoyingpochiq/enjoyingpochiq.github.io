# Cadena de ACL: una cadena que sube sola del círculo, eslabón a eslabón, hasta la corona.
from hechizo import *
nave([lanceta(-3.1,1.7,3,4.8),lanceta(3.1,1.7,3,4.8)])
h=estrado(); circulo(h+.02,puntas=5,salto=2); circulo(0,3.3,5,2,YC+3.4,traza,pie=5.0)
pts=[]
for t in np.linspace(0,1,260):
    a=-pi/2+.5+t*2*pi*2.6; r=2.05*(1-t)**.75+.16; pts.append((r*math.cos(a),r*math.sin(a),.12+5.2*t**1.15))
C=cadena_por(pts,.088,.56,plata)
grupo(C,(0,YC,h))
# cada persona de la cadena, un medallón
for k,t in enumerate((.10,.33,.56,.78)):
    i=int(t*259); x,y,z=pts[i]; a=math.atan2(y,x)
co=mat_simple('corona',(1,.012,.014),.3,1,emi=1.7); K=[anillo(.80,.08,co),anillo(.82,.045,co,.24)]
for k in range(11):
    a=2*pi*k/11-pi/2; l=1.35 if k==0 else (1.0 if k%2==0 else .66); x,y=.81*math.cos(a),.81*math.sin(a)
    K.append(rama([(x,y,0),(x*1.12,y*1.12,l*.55),(x*1.22,y*1.22,l)],[.10,.062,.004],co,3))
grupo(K,(0,YC,h+5.75),(math.radians(-10),math.radians(5),0),1.15)
foco((0,YC-1.0,h+6.0),110,(1,.08,.05),.3)
# las otras cadenas, rotas, por el suelo y colgando
for s in(-1,1): cadena((s*5.6,6.7,10.5),(s*5.6,11.9,10.0),2.0,.07,.42); cadena((s*5.5,11.9,10.5),(s*2.0,17.1,12.5),1.6,.06,.36)
area((0,YC,15),(0,YC,0),1.6,1.6,1500,FRIO,math.radians(24))
ascuas(140,2.0,10); luces(4.6,clave=700,sube=260); render(densidad=.0062,expo=-.8)
