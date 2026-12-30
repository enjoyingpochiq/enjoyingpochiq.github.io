# noPac: una máscara de rey sobre una capucha vacía. El $ que la delataba, arrancado.
from hechizo import *
nave([lanceta(0,4.2,3,6)])
h=estrado(); circulo(h+.02); circulo(0,3.35,7,3,YC+3.4,traza,pie=5.4)
porcelana=mat_piedra('porcelana',(.62,.63,.66),.12,1.2,rug=(.18,.42))
def cara(P):
    x=P.copy(); s=x[...,0].copy(); x[...,0]=np.abs(s)
    d=suav(elip(x,(0,.25,.25),(.98,.85,1.12)),elip(x,(0,.12,-.50),(.70,.74,.90)),.35)
    d=suav(d,cap(x,(0,-.55,.45),(0,-.86,-.22),.09,.15),.14)                         # nariz
    d=suav(d,cap(x,(.10,-.56,.62),(.66,-.36,.74),.10,.05),.10)                      # cejas
    d=suav(d,elip(x,(.50,-.32,-.12),(.26,.20,.22)),.16)                             # pómulos
    d=suav(d,cap(x,(0,-.62,-.62),(.20,-.54,-.60),.075,.03),.05); d=suav(d,cap(x,(0,-.60,-.78),(.15,-.53,-.74),.08,.03),.05)
    d=np.maximum(d,-elip(x,(.40,-.50,.36),(.255,.60,.105)+np.array((0,0,0))))
    d=np.maximum(d,-(cap(x,(0,-.80,-.695),(.22,-.70,-.66),.018,.008)))
    d=np.maximum(d,-elip(x,(0,.42,-.05),(.86,.98,1.22)))                            # hueca por detrás
    d=np.maximum(d,x[...,1]-.18)
    g=s-.42-.10*np.sin(7*x[...,2])-.05*np.sin(17*x[...,2])                           # la grieta
    return np.maximum(d,np.minimum(.016-np.abs(g)*(1.),x[...,2]*1.+.05)*np.where(x[...,2]>-.05,1,0)-np.where(x[...,2]>-.05,0,9))
m=sdf(cara,(-1.15,-1.15,-1.6),(1.15,.35,1.5),.0165,'mascara',porcelana)
corona=[]
for k in range(-4,5):
    a=k*.27; x,y=.98*math.sin(a),.32-.92*math.cos(a); l=1.05-.16*abs(k) if k%2==0 else .5
    o=rama([(x,y,.98),(x*1.07,y*1.03,.98+l*.5),(x*1.16,y*1.06,.98+l)],[.075,.05,.004],plata,3); corona.append(o)
corona+=[tubo([(1.0*math.sin(a),.32-.95*math.cos(a),z) for a in np.linspace(-1.5,1.5,40)],g,plata) for z,g in((.92,.06),(1.08,.035))]
ojos=[esfera(.07,(s*.40,-.10,.36),rojo) for s in(-1,1)]
dentro=esfera(.60,(.35,.75,.5),rojo); dentro.scale=(1,.1,1.3)
grupo([m]+corona+ojos,(0,YC-.9,4.75),(math.radians(-7),0,math.radians(9)),1.42)
bpy.data.objects.remove(dentro)
foco((.55,YC-.75,5.4),16,ROJO,.1)
# la capucha vacía que la lleva
def tunica(P):
    a=np.arctan2(P[...,1],P[...,0]); z=P[...,2]
    d=elip(P,(0,.35,5.2),(1.95,1.75,2.35)); d=suav(d,cap(P,(0,.3,3.4),(0,.4,1.0),1.75,2.5),.9); d=suav(d,cap(P,(-2.1,.4,3.0),(2.1,.4,3.0),.75,.75),.7)
    d=suav(d,cap(P,(0,.9,6.6),(0,1.9,7.4),.8,.2),.8)
    d=d+.11*np.sin(17*a+1.6*np.sin(1.3*z)+.7*z)*np.clip((4.2-z)/2.5,0,1)+.035*np.sin(9*z+5*a)*np.clip((z-3.6)/2,0,1)
    d=np.maximum(d,-elip(P,(0,-1.0,4.95),(1.38,1.7,1.95)))
    return np.maximum(d,1.0-z)
t=sdf(tunica,(-3.4,-2.9,.95),(3.4,3.2,8.0),.05,'tunica',tela); t.location=(0,YC+.4,0); lad.append(t)
# el $ que se ha quedado por el camino
d_=texto('$',1.7,rojo,.12); grupo([d_],(2.75,YC-1.9,2.75),(math.radians(8),math.radians(24),math.radians(-16)))
foco((2.6,YC-2.5,2.7),22,ROJO,.2)
ascuas(110,2.2,9); luces(4.8,clave=620); render(densidad=.0062,expo=-.8)
