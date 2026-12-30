# CPTS: la torre. Veintiocho hogueras por la escalera que la rodea, una por módulo, y quien empieza a subir.
from comun import *
YT=24; ALTO=17.5
roca=mat_piedra('roca',(.13,.132,.145),.95,.9,rug=(.35,.85))
sillar=mat_piedra('sillar',(.20,.205,.23),.7,1.3)
rad=lambda z:2.55-1.25*(z/ALTO)**.8
# ── peñasco y torre ──
def penasco(P):
    x,y,z=P[...,0],P[...,1],P[...,2]; r=np.hypot(x,y); a=np.arctan2(y,x)
    al=2.6*np.exp(-(r/4.6)**2.6); q=.42*np.abs(np.sin(2.5*a+r))+.25*np.abs(np.sin(6*a-1.7*r))+.1*np.sin(15*a+3*z)
    return (z-al-q*np.clip(r*.4,0,1)*np.clip(8.6-r,0,1))*.55
o=sdf(penasco,(-8.8,-8.8,-.2),(8.8,8.8,4.2),.085,'penasco',roca); o.location=(0,YT,0)
def torre(P):
    x,y,z=P[...,0],P[...,1],P[...,2]; a=np.arctan2(y,x); r=np.hypot(x,y); R=2.55-1.25*np.clip(z/ALTO,0,1)**.8
    # contrafuertes, hiladas y almenas
    R=R+.16*np.clip(np.cos(8*a),.55,1)*1.6-.10+.05*(np.abs((z%1.15)-.57)<.06)
    R=R+.85*np.exp(-((z-ALTO+.6)/.55)**2)
    d=(r-R)*.75; d=np.maximum(d,z-ALTO); 
    alm=np.maximum(z-ALTO-.75,np.where(np.cos(9*a)>0,np.abs(r-1.75)-.26,1)); d=np.minimum(d,np.maximum(alm*.7,ALTO-.4-z))
    for k in range(6):
        h=3.6+2.35*k; d=np.maximum(d,-np.maximum(np.maximum(np.abs(x-.25*math.sin(k*2.1))-.17,np.abs(z-h)-.62),y+.2))
    return d
o=sdf(torre,(-3.4,-3.4,0),(3.4,3.4,ALTO+1.0),.055,'torre',sillar); o.location=(0,YT,0)
tubo([(0,YT,2),(0,YT,ALTO-1)],.55,brasa,res=4)      # la lumbre que asoma por las troneras
# torreones colgados y agujas
def aguja(x,y,z,r,h): 
    N=10; V=[(x+r*math.cos(2*pi*i/N),y+r*math.sin(2*pi*i/N),z) for i in range(N)]+[(x,y,z+h)]; malla('aguja',V,[(i,(i+1)%N,N) for i in range(N)],hierro,False)
for a,z,h in((-2.75,11.5,3.2),(-.42,9.0,2.8),(-.55,14.2,2.2),(-2.5,6.2,2.6)):
    r=rad(z)+.42; x,y=r*math.cos(a),YT+r*math.sin(a)
    tubo([(x*.6,YT+(y-YT)*.6,z-1.5),(x,y,z-.3)],.22,sillar); tubo([(x,y,z-.3),(x,y,z+1.6)],.50,sillar,res=8); aguja(x,y,z+1.55,.72,h); tubo([(x,y-.47,z+.45),(x,y-.47,z+1.05)],.075,brasa,res=2)
# ── escalera en espiral con veintiocho hogueras ──
VU=3.6; NP=330
for i in range(NP):
    t=i/(NP-1); z=1.6+t*(ALTO-3.4); a=-pi/2-.75+VU*2*pi*t; r=rad(z)+.48
    if math.sin(a)>.45: continue
    o=caja(0,0,0,1.0,.36,.34,piedra,.02); o.location=(r*math.cos(a),YT+r*math.sin(a),z); o.rotation_euler=(0,0,a)
LL=mat_simple('fuego',(1,.16,.06),emi=22)
for k in range(28):
    t=(k+.5)/28; z=1.6+t*(ALTO-3.4); a=-pi/2-.75+VU*2*pi*t; r=rad(z)+.92; x,y=r*math.cos(a),YT+r*math.sin(a)
    tubo([(x,y,z),(x,y,z+.42)],.045,hierro,res=2); bpy.ops.mesh.primitive_uv_sphere_add(radius=.12,location=(x,y,z+.56),segments=12,ring_count=8); f=bpy.context.object; f.scale=(1,1,1.7); f.data.materials.append(LL)
# ── el faro de arriba ──
def fuego(P):
    z=P[...,2]; t=np.clip(z/3.2,0,1); a=np.arctan2(P[...,1],P[...,0])
    return (np.hypot(P[...,0]-.35*np.sin(5*t)*t,P[...,1])-1.02*np.sin(pi*np.clip(t*.84+.16,0,1))**.85*(1+.22*np.sin(3*a+7*t)+.10*np.sin(7*a-9*t)))*.5
o=sdf(fuego,(-1.7,-1.7,0),(1.7,1.7,3.4),.05,'faro',mat_simple('faro',(1,.13,.05),emi=9)); o.location=(0,YT,ALTO+.1)
d=bpy.data.lights.new('f','POINT'); d.energy=2600; d.color=(1,.07,.04); d.shadow_soft_size=1; o=bpy.data.objects.new('f',d); o.location=(0,YT-.6,ALTO+2.2); col.objects.link(o)
# ── puente de piedra hasta la torre, sobre el abismo ──
for i in range(26):
    y=-6+i*1.0; caja(random.uniform(-.05,.05),y,-.12,3.3,.97,.30,piedra,.05)
    for s in(-1,1):
        if random.random()<.86: caja(s*1.62,y,.24,.30,.9,.62+random.uniform(-.15,.1),piedra,.06)
for y in(2.2,7.2,15.5):
    for s in(-1,1): caja(s*1.75,y,.75,.62,.62,2.0,piedra,.07); aguja(s*1.75,y,1.75,.36,.8)
malla('abismo',[(-60,-12,-5),(60,-12,-5),(60,90,-5),(-60,90,-5)],[(0,1,2,3)],mat_simple('agua',(.02,.02,.024),.12),False)
# ── montañas ──
def sierra(y,h,sem,m):
    n=90; V=[];F=[]
    for i in range(n):
        x=-60+120*i/(n-1); z=h*(.35+.9*abs(noise.noise(Vector((x*.07,sem,0))))+.35*abs(noise.noise(Vector((x*.23,sem,4))))+.12*noise.noise(Vector((x*.9,sem,2))))*(.55+.45*min(1,abs(x)/22)); V+=[(x,y,-5),(x,y+3,z)]
    malla('sierra',V,[(2*i,2*i+2,2*i+3,2*i+1) for i in range(n-1)],m)
sierra(44,15,1.3,roca); sierra(58,24,5.1,roca)
luna=mat_simple('luna',(.62,.68,.80),emi=.5); n,l=luna.node_tree.nodes,luna.node_tree.links
mares=n.new('ShaderNodeTexNoise'); mares.inputs['Scale'].default_value=.17; mares.inputs['Detail'].default_value=9; mares.inputs['Roughness'].default_value=.62
tono=n.new('ShaderNodeValToRGB'); tono.color_ramp.elements[0].position=.40; tono.color_ramp.elements[0].color=(.10,.11,.14,1); tono.color_ramp.elements[1].position=.62; tono.color_ramp.elements[1].color=(.72,.78,.92,1)
g=n.new('ShaderNodeNewGeometry'); l.new(g.outputs['Position'],mares.inputs['Vector']); l.new(mares.outputs['Fac'],tono.inputs[0]); l.new(tono.outputs[0],n['Principled BSDF'].inputs['Emission Color'])
bpy.ops.mesh.primitive_circle_add(vertices=96,radius=8.5,fill_type='NGON',location=(-13,74,37),rotation=(pi/2,0,0)); bpy.context.object.data.materials.append(luna)
# ── quien llega, con un báculo ──
lad.append(tubo([(-.80,.02,-.02),(-.81,.02,1.0),(-.80,.02,1.95)],.022,hierro,res=3)); lad.append(tubo([(-.80+.10*math.cos(a),.02,2.04+.10*math.sin(a)) for a in np.linspace(-1.4,3.6,16)],.018,hierro,res=3))
lad.append(sdf(lambda P:elip(P,(-.80,.02,2.04),(.05,.05,.06)),(-.9,-.08,1.95),(-.7,.12,2.13),.008,'brasa',mat_simple('lumbre',LLAMA,emi=8)))
FX,FY=.0,10.8; encapuchado((FX,FY,.03),viento=1.05)
d=bpy.data.lights.new('b','POINT'); d.energy=30; d.color=(1,.25,.12); d.shadow_soft_size=.1; o=bpy.data.objects.new('b',d); o.location=(FX-.8*1.72,FY-.1,1.72*2.04); col.objects.link(o)
ascuas(150,2.6,12)
area((-10,8,22),(0,YT,9),5,5,2000,FRIO,math.radians(50)); area((9,12,14),(0,YT,6),4,4,260,FRIO,math.radians(55))
area((0,16,7),(0,8,0),5,3,520,(1,.05,.03),math.radians(90))
area((-3.2,13.5,6.5),(0,FY,2.0),1.6,1.6,130,FRIO,math.radians(60)); area((3.2,6.4,6.5),(0,FY,2.2),1.2,1.2,90,FRIO,math.radians(50)); area((0,-6,9),(0,12,3),9,6,330,FRIO)
area((0,38,30),(0,50,8),30,6,9000,(1,.10,.07),math.radians(120))
render(densidad=.006,expo=-.35,ambiente=.3)
