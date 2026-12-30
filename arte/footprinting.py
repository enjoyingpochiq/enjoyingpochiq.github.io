# Footprinting: huellas encendidas que suben hasta la fortaleza, y el ojo que ya la ha visto entera.
from hechizo import *
random.seed(6)
sube=lambda y:.40*max(0,y-5.5) if y<17.5 else 4.8+.05*(y-17.5)
eje=lambda y:.95*math.sin((y-5)*.42)*min(1,max(0,(y-4)/4))
def alt(x,y):
    k=min(1,max(0,(abs(x-eje(y))-1.0)/3.5)); return sube(y)+k*(.55+1.0*noise.noise(Vector((x*.3,y*.3,3))))+.07*noise.noise(Vector((x*1.6,y*1.6,0)))
terreno(alt,240,280)
# las huellas
paso=mat_simple('paso',(.40,.68,1),emi=2.2)
y=5.2; lado=1
while y<17.3:
    x=eje(y)+lado*.26; dx=(eje(y+.3)-eje(y-.3))/.6; g=math.atan(-dx); esc=1.05
    for cy,a,b in((.18,.15,.27),(-.26,.115,.14)):
        P=[(a*math.cos(t)*esc*(1+.12*math.sin(t)),(cy+b*math.sin(t))*esc) for t in np.linspace(0,2*pi,24,endpoint=False)]
        P=[(x+u*math.cos(g)-v*math.sin(g),y+u*math.sin(g)+v*math.cos(g)) for u,v in P]; malla('huella',[(u,v,alt(u,v)+.05) for u,v in P],[tuple(range(24))],paso,False)
    if int(y*3)%2==0: foco((x,y,alt(x,y)+.35),5,HIELO,.1)
    y+=.72; lado=-lado
# la fortaleza
ventana=mat_simple('ventana',(1,.006,.012),emi=5)
def torre(x,y,r,a,z=4.6):
    o=torno([(r*1.12,0),(r,.6),(r*.94,a),(r*1.22,a+.35),(r*1.22,a+.9),(r*1.05,a+.9)],muro,28,False); o.location=(x,y,z)
    for k in range(10): t=2*pi*k/10; q=caja(0,0,0,r*.42,r*.3,.5,muro,.03); q.location=(x+r*1.12*math.cos(t),y+r*1.12*math.sin(t),z+a+1.1); q.rotation_euler=(0,0,t+pi/2)
for x,y,r,a in((-6.8,24,1.5,5.2),(-3.4,23.4,1.1,3.6),(3.4,23.4,1.1,3.6),(6.8,24,1.5,6.0),(-4.6,28,1.4,7.4),(4.9,28.5,1.3,8.2)): torre(x,y,r,a)
caja(0,24.5,6.6,14,1.2,4.2,muro,.05)
for k in range(17): caja(-6.4+.8*k,24.2,8.95,.42,.8,.5,muro,.03)
frio(resplandor((0,23.7,6.0),1.9,3.2,2.2,3),3); tubo([(x,23.8,z) for x,z in lanceta(0,2.0,4.4,1.9)],.2,piedra)
for x,z in((-3.4,7.0),(6.6,9.2),(-4.7,10.6)): caja(x,22.2 if abs(x)<4 else (22.4 if x>0 else 26.5),z,.2,.1,.6,ventana,0)
for x,y,r in((-5.6,7.5,.55),(6.0,9,.6),(-8.6,13,.5),(9.4,15,.5)): arbol(x,y,alt(x,y),r)
# ── el ojo ──
iris=bpy.data.materials.new('iris'); iris.use_nodes=True; n,l=iris.node_tree.nodes,iris.node_tree.links; b=n['Principled BSDF']; b.inputs['Roughness'].default_value=.08
tc=n.new('ShaderNodeTexCoord'); se=n.new('ShaderNodeSeparateXYZ'); l.new(tc.outputs['Object'],se.inputs[0])
def op(o_,a,c=None,v=None):
    k=n.new('ShaderNodeMath'); k.operation=o_; l.new(a,k.inputs[0])
    if c is not None: l.new(c,k.inputs[1])
    if v is not None: k.inputs[1].default_value=v
    return k.outputs[0]
rad=op('SQRT',op('ADD',op('MULTIPLY',se.outputs['X'],se.outputs['X']),op('MULTIPLY',se.outputs['Z'],se.outputs['Z'])))
ang=op('ARCTAN2',se.outputs['Z'],se.outputs['X']); cv=n.new('ShaderNodeCombineXYZ'); l.new(op('MULTIPLY',ang,v=7),cv.inputs[0]); l.new(op('MULTIPLY',rad,v=1.2),cv.inputs[1])
nz=n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=2.2; nz.inputs['Detail'].default_value=5; l.new(cv.outputs[0],nz.inputs['Vector'])
r2=op('ADD',rad,op('MULTIPLY',op('SUBTRACT',nz.outputs['Fac'],v=.5),v=.22)); cr=n.new('ShaderNodeValToRGB'); l.new(r2,cr.inputs[0]); e=cr.color_ramp.elements
e[0].position=.0; e[0].color=(0,0,0,1); e[1].position=1; e[1].color=(.05,.055,.065,1)
for p,c in((.20,(0,0,0,1)),(.24,(.75,.92,1,1)),(.36,(.10,.36,.85,1)),(.52,(.02,.07,.22,1)),(.56,(.002,.004,.01,1)),(.60,(.10,.105,.12,1))): k=e.new(p); k.color=c
l.new(cr.outputs[0],b.inputs['Base Color']); l.new(cr.outputs[0],b.inputs['Emission Color']); 
em=n.new('ShaderNodeMapRange'); em.inputs['From Min'].default_value=.60; em.inputs['From Max'].default_value=.50; em.inputs['To Max'].default_value=3; l.new(rad,em.inputs['Value']); l.new(em.outputs[0],b.inputs['Emission Strength'])
O=[esfera(1,(0,0,0),iris)]
G=[]
for r,g,rot in((1.42,.05,(80,0,0)),(1.68,.045,(62,28,0)),(1.96,.055,(104,-24,0))):
    q=[anillo(r,g,plata)]+[caja(r*math.cos(t),r*math.sin(t),0,.05,.05,.20 if k%6 else .36,plata,.01) for k,t in enumerate(np.linspace(0,2*pi,36,endpoint=False))]
    x=grupo(q,(0,0,0),tuple(math.radians(v) for v in rot)); G.append(x)
raiz=grupo(O,(0,13.2,8.6),(math.radians(13),0,0),1.42)
for x in G: x.parent=raiz
foco((0,11.2,8.5),130,HIELO,.4)
area((-10,30,26),(2,8,2),6,6,2400,FRIO,math.radians(45)); area((-5,6,15),(0,13.2,8.6),2.4,2.4,900,FRIO,math.radians(40)); area((0,-6,9),(0,14,6),9,6,150,FRIO)
area((0,19,16),(0,25,7),6,3,500,FRIO,math.radians(110))
ascuas(130,2.6,11); render(densidad=.0058,expo=-.6)
