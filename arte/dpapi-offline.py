# DPAPI: un cofre que se abre lejos de su dueño, y la llave maestra flotando encima.
from hechizo import *
nave([[(3.1*math.cos(a),10.3+3.1*math.sin(a)) for a in np.linspace(0,2*pi,48,endpoint=False)]])
for k in range(8): a=pi*k/8; tubo([(-3.1*math.cos(a),20.8,10.3-3.1*math.sin(a)),(3.1*math.cos(a),20.8,10.3+3.1*math.sin(a))],.07,piedra)
h=estrado(); circulo(h+.02,puntas=8); circulo(0,3.2,8,3,YC+3.4,traza,pie=5.3)
madera=mat_piedra('madera',(.13,.115,.105),.8,2.2,rug=(.35,.7))
W,D,H_=3.5,2.1,1.35; o=[]
for s in(-1,1):
    for i in range(3): o.append(caja(0,s*D/2,H_*(i+.5)/3,W,.16,H_/3-.02,madera,.03)); o.append(caja(s*W/2,0,H_*(i+.5)/3,.16,D,H_/3-.02,madera,.03))
o.append(caja(0,0,.06,W,D,.12,madera,.02))
for x in(-1.35,0,1.35): o.append(caja(x,-D/2-.05,H_/2,.24,.16,H_+.04,oscuro,.03))
for x in(-1,1):
    for y in(-1,1): o.append(caja(x*W/2,y*D/2,H_/2,.30,.30,H_+.08,oscuro,.04))
for z in(.06,H_-.04): o.append(caja(0,-D/2-.03,z,W+.16,.14,.14,oscuro,.03))
o.append(caja(0,-D/2-.15,H_*.62,.62,.12,.66,plata,.05))
o.append(torno([(.10,0),(.10,.05)],mat_simple('negro',(0,0,0)),24)); o[-1].rotation_euler=(pi/2,0,0); o[-1].location=(0,-D/2-.20,H_*.70)
o.append(caja(0,-D/2-.22,H_*.55,.07,.03,.22,mat_simple('negro2',(0,0,0)),0))
o.append(caja(0,0,H_*.62,W-.2,D-.2,.05,mat_simple('interior',HIELO,emi=5),0))
# la tapa, medio cilindro abierto hacia atrás
N=20; tapa=[]
for i in range(N):
    a0,a1=pi*i/N,pi*(i+1)/N; r0,r1=D/2-.12,D/2+.06; q=[(r*math.cos(a),r*math.sin(a)*.82) for a,r in((a0,r0),(a1,r0),(a1,r1),(a0,r1))]
    V=[(x,y,z) for x in(-W/2,W/2) for y,z in q]; tapa.append(malla('t',V,[(0,1,2,3),(7,6,5,4)]+[(j,j+4,(j+1)%4+4,(j+1)%4) for j in range(4)],madera,False))
for x in(-W/2+.08,-1.35,0,1.35,W/2-.08): tapa.append(tubo([(x,(D/2+.08)*math.cos(a),(D/2+.08)*.82*math.sin(a)) for a in np.linspace(0,pi,24)],.10,oscuro))
for x in(-W/2,W/2): V=[(x,(D/2)*math.cos(a),(D/2)*.82*math.sin(a)) for a in np.linspace(0,pi,24)]; tapa.append(malla('l',V,[tuple(range(24))],madera,False))
g2=bpy.data.objects.new('tapa',None); col.objects.link(g2)
for q in tapa: q.parent=g2; q.location=(0,-D/2,0); lad.append(q)
g=grupo(o,(0,YC,h),(0,0,math.radians(-13)),1.12); g2.parent=g; g2.location=(0,D/2,H_); g2.rotation_euler=(math.radians(-68),0,0)
# la llave maestra
ll=[tubo([(.62*math.cos(a)*(1+.16*math.cos(4*a)),0,2.0+.62*math.sin(a)*(1+.16*math.cos(4*a))) for a in np.linspace(0,2*pi,60,endpoint=False)],.085,plata,True)]
ll+=[tubo([(.30*math.cos(a),0,2.0+.30*math.sin(a)) for a in np.linspace(0,2*pi,40,endpoint=False)],.045,plata,True)]
ll+=[tubo([(.30*math.cos(a),0,2.0+.30*math.sin(a)),(.60*math.cos(a),0,2.0+.60*math.sin(a))],.04,plata) for a in np.linspace(0,2*pi,4,endpoint=False)]
ll+=[tubo([(0,0,1.36),(0,0,-1.5)],.10,plata)]+[torno([(.10,z-.09),(.19,z-.05),(.19,z+.05),(.10,z+.09)],plata,32) for z in(1.28,1.05,-.45)]
ll+=[caja(.36,0,-1.32,.56,.13,.20,plata,.02),caja(.32,0,-.98,.48,.13,.16,plata,.02),caja(.52,0,-1.15,.16,.13,.5,plata,.02),caja(.27,0,-.70,.36,.13,.14,plata,.02)]
ll.append(esfera(.15,(0,0,2.0),rojo))
grupo(ll,(.1,YC-.3,5.55),(math.radians(4),math.radians(20),math.radians(12)),1.0)
foco((0,YC-.1,h+2.0),90,HIELO,.5); area((0,YC-.2,h+1.4),(0,YC-.2,9),2.6,1.4,420,HIELO,math.radians(70))
ascuas(130,1.8,9); luces(5,clave=560,sube=60); render(densidad=.0062,expo=-.8)
