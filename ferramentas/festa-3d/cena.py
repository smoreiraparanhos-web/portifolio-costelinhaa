import bpy, math, random, sys, os
from mathutils import Vector
import numpy as np
from PIL import Image, ImageDraw, ImageFont
A=os.path.dirname(os.path.abspath(__file__)); TOPO=.78
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene; C=bpy.context.collection; D=bpy.data
S.render.engine='CYCLES'; cy=S.cycles; cy.device='CPU'
cy.samples=int(os.environ.get('AM',32)); cy.use_adaptive_sampling=True; cy.adaptive_threshold=.05
cy.use_denoising=True; cy.denoiser='OPENIMAGEDENOISE'; cy.denoising_quality='BALANCED'; cy.denoising_prefilter='FAST'; cy.max_bounces=5; cy.diffuse_bounces=2; cy.glossy_bounces=3; cy.transmission_bounces=4; cy.caustics_reflective=False; cy.caustics_refractive=False; cy.sample_clamp_indirect=4
S.render.use_persistent_data=True; S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'
S.render.image_settings.file_format='PNG'
def lin(h):
    h=h.lstrip('#'); f=lambda v: v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4
    return tuple(f(int(h[i:i+2],16)/255) for i in (0,2,4))+(1,)
def mat(n,cor,rug=.5,metal=0,**k):
    m=D.materials.new(n); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=lin(cor); b.inputs['Roughness'].default_value=rug; b.inputs['Metallic'].default_value=metal
    for a,v in k.items(): b.inputs[a.replace('_',' ')].default_value=v
    return m
def emissor(n,cor,f):
    m=D.materials.new(n); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); e=t.nodes.new('ShaderNodeEmission'); o=t.nodes.new('ShaderNodeOutputMaterial')
    e.inputs[0].default_value=lin(cor); e.inputs[1].default_value=f; t.links.new(e.outputs[0],o.inputs[0]); m['e']=1; return m
def bump(m,escala,forca,dist=.002,det=6):
    t=m.node_tree; b=t.nodes['Principled BSDF']; n=t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=escala; n.inputs['Detail'].default_value=det
    c=t.nodes.new('ShaderNodeTexCoord'); u=t.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value=forca; u.inputs['Distance'].default_value=dist
    t.links.new(c.outputs['Object'],n.inputs['Vector']); t.links.new(n.outputs[0],u.inputs['Height']); t.links.new(u.outputs[0],b.inputs['Normal'])
def madeira(n,c1,c2,rug,escala=(1.2,14,14)):
    m=mat(n,c1,rug); t=m.node_tree; b=t.nodes['Principled BSDF']; c=t.nodes.new('ShaderNodeTexCoord'); p=t.nodes.new('ShaderNodeMapping'); p.inputs['Scale'].default_value=escala
    z=t.nodes.new('ShaderNodeTexNoise'); z.inputs['Scale'].default_value=2.2; z.inputs['Detail'].default_value=9; z.inputs['Distortion'].default_value=.7
    r=t.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.32; r.color_ramp.elements[1].position=.7; r.color_ramp.elements[0].color=lin(c2); r.color_ramp.elements[1].color=lin(c1)
    for a,bb in [(c.outputs['Object'],p.inputs[0]),(p.outputs[0],z.inputs['Vector']),(z.outputs[0],r.inputs[0]),(r.outputs[0],b.inputs['Base Color'])]: t.links.new(a,bb)
    return m
def obj(nome,me,m=None,pai=None,liso=True):
    o=D.objects.new(nome,me); C.objects.link(o)
    if m: me.materials.append(m)
    if liso and hasattr(me,'polygons'): me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    if pai: o.parent=pai
    return o
def vazio(n,loc=(0,0,0)):
    o=D.objects.new(n,None); o.location=loc; C.objects.link(o); return o
def malha(v,f):
    me=D.meshes.new('m'); me.from_pydata(v,[],f); me.update(); return me
def torno(nome,perfil,m,pai=None,n=96,ondas=0,amp=0,liso=True):
    v=[];f=[]
    for i in range(n):
        a=i/n*math.tau; k=1+amp*math.cos(ondas*a) if ondas else 1
        for j,(r,z) in enumerate(perfil): kk=1+(k-1)*min(1,r/.05); v.append((r*kk*math.cos(a),r*kk*math.sin(a),z))
    q=len(perfil)
    for i in range(n):
        for j in range(q-1): a=i*q+j;b=((i+1)%n)*q+j; f.append((a,b,b+1,a+1))
    return obj(nome,malha(v,f),m,pai)
def caixa(nome,x,y,z,m,loc=(0,0,0),pai=None,chanfro=.004):
    v=[(sx*x/2,sy*y/2,sz*z/2) for sx in(-1,1) for sy in(-1,1) for sz in(-1,1)]
    o=obj(nome,malha(v,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]),m,pai,False); o.location=loc
    if chanfro: b=o.modifiers.new('b','BEVEL'); b.width=chanfro; b.segments=3
    return o
def tubo(nome,pts,r,m,pai=None,ciclo=False,suave=False):
    c=D.curves.new(nome,'CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=4; c.use_fill_caps=True
    if suave:
        s=c.splines.new('NURBS'); s.points.add(len(pts)-1); s.order_u=4; s.use_endpoint_u=not ciclo; s.resolution_u=8
        for p,q in zip(s.points,pts): p.co=(*q,1)
    else:
        s=c.splines.new('POLY'); s.points.add(len(pts)-1)
        for p,q in zip(s.points,pts): p.co=(*q,1)
    s.use_cyclic_u=ciclo; o=D.objects.new(nome,c); C.objects.link(o); c.materials.append(m); 
    if pai:o.parent=pai
    return o
circ=lambda r,n=128,z=0:[(r*math.cos(i/n*math.tau),r*math.sin(i/n*math.tau),z) for i in range(n)]
def chapa(nome,pts,h,m,pai=None,loc=(0,0,0),ch=.004):
    n=len(pts); v=[(x,y,0) for x,y in pts]+[(x,y,h) for x,y in pts]; f=[tuple(range(n))[::-1],tuple(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
    o=obj(nome,malha(v,f),m,pai,False); o.location=loc; b=o.modifiers.new('b','BEVEL'); b.width=ch; b.segments=3; b.limit_method='ANGLE'; return o

# ---------- materiais ----------
PAREDE=mat('parede','#f3ddd6',.85); bump(PAREDE,26,.25)
FRISO=mat('friso','#f5e2db',.6); OURO=mat('ouro','#e6bb70',.24,1); CROMO=mat('cromo','#d9dadf',.2,1)
MDF=madeira('mdf','#d9a666','#b87f42',.42); BRANCO=mat('branco','#f6f4f0',.35); TOALHA=mat('toalha','#f8efe8',.9); bump(TOALHA,420,.3,.001)
A1=mat('corA','#e88ba6',.24,0,Coat_Weight=.6,Coat_Roughness=.08); B1=mat('corB','#d9a24a',.2,.9)
LOUCA=mat('louca','#e58fa6',.22,0,Coat_Weight=.8); 
FOLHA=mat('folha','#4f8a35',.45,0,Subsurface_Weight=.15); FOLHA2=mat('folha2','#2f6a28',.5)
# piso de tábuas
PISO=mat('piso','#b98457',.38); t=PISO.node_tree; bs=t.nodes['Principled BSDF']; tc=t.nodes.new('ShaderNodeTexCoord'); br=t.nodes.new('ShaderNodeTexBrick')
br.inputs['Color1'].default_value=lin('#c0905f'); br.inputs['Color2'].default_value=lin('#a87449'); br.inputs['Mortar'].default_value=lin('#5b3b25'); br.inputs['Scale'].default_value=1; br.inputs['Mortar Size'].default_value=.0022; br.inputs['Brick Width'].default_value=1.3; br.inputs['Row Height'].default_value=.13
no=t.nodes.new('ShaderNodeTexNoise'); mp=t.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(2,38,1); no.inputs['Detail'].default_value=8; mx=t.nodes.new('ShaderNodeMixRGB'); mx.blend_type='MULTIPLY'; mx.inputs[0].default_value=.35
for a,b in [(tc.outputs['Object'],br.inputs['Vector']),(tc.outputs['Object'],mp.inputs[0]),(mp.outputs[0],no.inputs['Vector']),(br.outputs[0],mx.inputs[1]),(no.outputs[0],mx.inputs[2]),(mx.outputs[0],bs.inputs['Base Color'])]: t.links.new(a,b)

# ---------- sala ----------
PY=.72
sala=vazio('sala')
obj('piso',malha([(-6,-7,0),(6,-7,0),(6,PY,0),(-6,PY,0)],[(0,1,2,3)]),PISO,sala)
obj('parede',malha([(-6,PY,0),(6,PY,0),(6,PY,4),(-6,PY,4)],[(0,1,2,3)]),PAREDE,sala)
caixa('rodape',12,.03,.16,FRISO,(0,PY-.015,.08),sala,.006)
def moldura(x1,x2,z1,z2):
    for i,(l,e) in enumerate([(0,.022),(.03,.01)]):
        for a,b,c,d in [((x1+x2)/2,z1+l,x2-x1-2*l,e),((x1+x2)/2,z2-l,x2-x1-2*l,e)]: caixa('m',c+e,.022-.008*i,d,FRISO,(a,PY-.01,b),sala,.003)
        for x in (x1+l,x2-l): caixa('m',e,.0216-.008*i,z2-z1-2*l-e*.9,FRISO,(x,PY-.01,(z1+z2)/2),sala,.004)
for x in range(-3,4): moldura(x*1.62-.7,x*1.62+.7,.36,3.05)

# ---------- mesas ----------
P={}
ex,ey=.76,.26
g=P['mesaOuro']=vazio('mesaOuro'); caixa('t',2*ex,2*ey,.022,MDF,(0,0,TOPO-.011),g,.004)
fr=.006; q=[(-ex+.02,-ey+.02),(ex-.02,-ey+.02),(ex-.02,ey-.02),(-ex+.02,ey-.02)]
for z in (TOPO-.03,.012): tubo('q',[(x,y,z) for x,y in q],fr,OURO,g,True)
for x,y in q: tubo('p',[(x,y,TOPO-.03),(x,y,.006)],fr,OURO,g)
W=2*ex-.04; n=5
for y in (-ey+.02,ey-.02):
    for i in range(n):
        x=-ex+.02+i*W/n; tubo('x',[(x,y,TOPO-.03),(x+W/n,y,.012)],.0042,OURO,g); tubo('x',[(x+W/n,y,TOPO-.03),(x,y,.012)],.0042,OURO,g)
g=P['mesaBranca']=vazio('mesaBranca'); caixa('t',2*ex,2*ey,.03,BRANCO,(0,0,TOPO-.015),g,.01)
for x in (-.6,.6):
    for y in (-.2,.2): tubo('p',[(x,y,TOPO-.03),(x*1.04,y*1.1,.005)],.011,CROMO,g)
    tubo('p',[(x*1.03,-.21,.22),(x*1.03,.21,.22)],.009,CROMO,g)
g=P['mesaCasa']=vazio('mesaCasa') # mesa do cliente, com toalha
nx=220; v=[];f=[]; L=2*(ex+.0); per=[]
def rr(k,off):
    a=k/nx*math.tau; c,s=math.cos(a),math.sin(a); e=.22; return ((ex+off)*math.copysign(abs(c)**e,c),(ey+off)*math.copysign(abs(s)**e,s))
rows=[(0,TOPO),(.004,TOPO-.004),(.008,TOPO-.03)]+[(.012+.05*(j/12),TOPO-.03-(TOPO-.05)*j/12) for j in range(1,13)]
for j,(o,z) in enumerate(rows):
    for k in range(nx): w=max(0,j-2)/12; off=o+w*.022*math.sin(k/nx*math.tau*19+.6*math.sin(k*.09)); x,y=rr(k,off); v.append((x,y,z))
for j in range(len(rows)-1):
    for k in range(nx): a=j*nx+k;b=j*nx+(k+1)%nx; f.append((a,a+nx,b+nx,b))
f.append(tuple(range(nx))); obj('toalha',malha(v,f),TOALHA,g)

# ---------- aro + painel ----------
R=.50; CZ=.655; ARO=(.04,.08,TOPO)
g=P['aro']=vazio('aro',ARO)
def anel(nome,r,e,m,pai,y=0,z=CZ): 
    return tubo(nome,[(x,y,z+b) for x,b,_ in circ(r)],e,m,pai,True)
anel('aro',R,.0075,OURO,g,.03)
for s in(-1,1): tubo('pe',[(s*.09-.03,-.1,.006),(s*.09-.028,.02,.10),(s*.09-.012,.03,.25),(s*.09+.012,.03,.25),(s*.09+.028,.02,.10),(s*.09+.03,-.1,.006)],.0055,OURO,g,suave=True)
tubo('base',circ(.19,96,.006),.006,OURO,g,True)
g=P['painel']=vazio('painel',ARO); rp=.352; N=128
def textura(cor,linhas,nome):
    M=1400; im=Image.new('RGB',(M,M),'#fff8f1'); d=ImageDraw.Draw(im); c=M//2
    d.ellipse((46,46,M-46,M-46),outline=cor,width=5)
    # ramos de folhas acompanhando a borda
    rnd=random.Random(4)
    for ini,sent in ((205,1),(335,-1),(25,1),(155,-1)):
        for i in range(22):
            a=math.radians(ini+sent*i*2.6); rr=590; x,y=c+rr*math.cos(a),c+rr*math.sin(a)
            for l in(-1,1):
                b=a+sent*math.pi/2+l*.75; t=52-i*1.3; px,py=x+math.cos(b)*t,y+math.sin(b)*t; nx_,ny=-math.sin(b)*t*.24,math.cos(b)*t*.24; mx_,my=(x+px)/2,(y+py)/2
                d.polygon([(x,y),(mx_+nx_*.8,my+ny*.8),(px,py),(mx_-nx_*.8,my-ny*.8)],fill=('#8a9a6b','#a9b48a','#c98d76')[rnd.randrange(3)])
    tam,ys=linhas['tam'],linhas['y']
    for txt,s,y,fo,cc in zip(linhas['t'],tam,ys,linhas['f'],linhas['c']): d.text((c,y),txt,font=ImageFont.truetype(f'{A}/{fo}.ttf',s),fill=cc or cor,anchor='mm')
    p=f'{A}/tex-{nome}.png'; im.save(p); return D.images.load(p,check_existing=False)
v=[(0,0,CZ)]+[(rp*math.cos(i/N*math.tau),0,CZ+rp*math.sin(i/N*math.tau)) for i in range(N)]
me=malha(v,[(0,i+1,(i+1)%N+1) for i in range(N)]); uv=me.uv_layers.new()
for l in me.loops: co=me.vertices[l.vertex_index].co; uv.data[l.index].uv=(.5+co.x/rp/2,.5+(co.z-CZ)/rp/2)
TEC=mat('tecido','#ffffff',.8); it=TEC.node_tree.nodes.new('ShaderNodeTexImage'); TEC.node_tree.links.new(it.outputs[0],TEC.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
disco=obj('disco',me,TEC,g); disco.location.y=-.012
o=torno('borda',[(rp,-.011),(rp+.004,0),(rp,.011),(0,.011)],BRANCO,g); o.rotation_euler.x=math.pi/2; o.location=(0,0,CZ)
LED=emissor('led','#ffc46b',0); anel('led',rp+.006,.0045,LED,g,-.012)
_np=[0]
def painel(cor,l): _np[0]+=1; it.image=textura(cor,l,f'p{os.getpid()}-{_np[0]}')
FESTA=dict(t=['Hoje tem','Festa'],f=['serif','script'],tam=[104,400],y=[490,730],c=['#6d3a2a',None])

# ---------- balões ----------
def malha_balao():
    perf=[]; 
    for i in range(33):
        a=i/32*math.pi; r=math.sin(a); z=math.cos(a); 
        if z<0: r*=1-.16*z*z; z*=1.12
        perf.append((max(r,.0),z))
    perf[-1]=(.035,-1.12); perf+=[(.03,-1.15),(.075,-1.2),(.07,-1.215),(0,-1.19)]
    o=torno('bal',perf,None,None,48); me=o.data; D.objects.remove(o); return me
MB=malha_balao(); MB.materials.append(A1)
rnd=random.Random(5); np.random.seed(3)
pts=[];raios=[];tipo=[];ordem=[]
alvo=[]
def noarco(u,desl,prof): a=math.radians(74+u*150); return np.array([ARO[0]+math.cos(a)*(R+desl),ARO[1]-.05+prof,TOPO+CZ+math.sin(a)*(R+desl)])
for i in range(34):
    u=(i+.5)/34; r=rnd.choice([.105,.092,.098,.078,.07,.112]); alvo.append((noarco(u,rnd.uniform(-.075,.1),rnd.uniform(-.09,.05)),r,u))
for i in range(30):
    u=rnd.random(); alvo.append((noarco(u,rnd.uniform(-.13,.15),rnd.uniform(-.17,-.09)),rnd.uniform(.028,.05),u))
X=np.array([a[0] for a in alvo]); RR=np.array([a[1] for a in alvo]); U=[a[2] for a in alvo]; X0=X.copy()
for _ in range(500):
    d=X[:,None]-X[None]; l=np.linalg.norm(d,axis=2)+np.eye(len(X)); m=(RR[:,None]+RR[None])*.93; e=np.clip(m-l,0,None)*(1-np.eye(len(X)))
    X+=(d/l[...,None]*e[...,None]*.25).sum(1)+(X0-X)*.02
    X[:,1]=np.minimum(X[:,1],PY-.06-RR); X[:,2]=np.maximum(X[:,2],TOPO+RR*1.1)
    # não cobre o texto do painel
    dx=X[:,0]-ARO[0]; dz=X[:,2]-TOPO-CZ; dd=np.hypot(dx,dz); mi=.27+RR; k=np.where(dd<mi,(mi-dd)*.5,0); X[:,0]+=dx/dd*k; X[:,2]+=dz/dd*k
BAL=[]
def blocos(u,i,r):
    if r<.055: return (int(u*7+.5)%2)
    return 1 if (.0<=u<.14 or .40<=u<.60 or .88<u) else 0
def novo(x,r,u,i):
    o=D.objects.new('b',MB); C.objects.link(o); o.location=x; c=Vector((ARO[0],ARO[1]+.02,TOPO+CZ)); aa=math.radians(74+u*150); eixo=Vector((ARO[0]+math.cos(aa)*R,ARO[1]+.05,TOPO+CZ+math.sin(aa)*R))
    dirz=(Vector(x)-eixo).normalized(); o.rotation_mode='QUATERNION'; o.rotation_quaternion=dirz.to_track_quat('Z','Y')
    o.material_slots[0].link='OBJECT'; BAL.append(dict(o=o,r=float(r),u=u,q=blocos(u,i,r)))
for i in range(len(X)): novo(tuple(X[i]),RR[i],U[i],i)
# cacho pequeno no lado direito do aro
for i in range(11):
    a=math.radians(-28); f=i*2.4; dd=.03*math.sqrt(i)*1.15; r=rnd.choice([.03,.036,.046,.026]); x=(ARO[0]+math.cos(a)*R+math.cos(f)*dd,ARO[1]-.01-rnd.uniform(0,.05),TOPO+CZ+math.sin(a)*R+math.sin(f)*dd); novo(x,r,1.08,i); BAL[-1]['q']=i%2
def lat(cor,metal,claro=0):
    m=mat('lt',cor,.13 if metal else .2,.92 if metal else 0,Coat_Weight=1.,Coat_Roughness=.05)
    b=m.node_tree.nodes['Principled BSDF']
    if not metal: b.inputs['Subsurface Weight'].default_value=.12; b.inputs['Subsurface Scale'].default_value=.02
    return m
def cores(a,b,louca=None):
    ma,mb=lat(*a),lat(*b)
    for x in BAL: x['o'].material_slots[0].material=(ma,mb)[x['q']]
    LOUCA.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=lin(louca or a[0])
def inflar(t):
    for x in BAL:
        k=(t*1.55-x['u']*.8)/.55; k=max(0,min(1,k)); s=1-(1-k)**3+math.sin(k*math.pi)*.10*k; x['o'].hide_render=s<.02; x['o'].scale=(x['r']*max(s,.001),)*3

# ---------- louças ----------
fino=[(0,.0),(.075,0),(.078,.006),(.045,.02),(.026,.045),(.022,.075),(.03,.1),(.06,.112),(.15,.118),(.158,.121),(.162,.135),(.156,.137),(.15,.128),(0,.126)]
g=P['boleira']=vazio('boleira',(-.02,-.13,TOPO)); torno('p',fino,LOUCA,g,144,18,.022)
def aramada(nome,loc,r,h):
    g=P[nome]=vazio(nome,loc); o=torno('t',[(0,h),(r-.003,h),(r,h+.003),(r,h+.015),(r-.003,h+.018),(0,h+.018)],MDF,g,96)
    for i in range(12): a=i/12*math.tau; c,s=math.cos(a),math.sin(a); tubo('f',[(c*r*.62,s*r*.62,h),(c*r*.40,s*r*.40,h*.55),(c*r*.5,s*r*.5,.004)],.0026,OURO,g,suave=True)
    tubo('a',circ(r*.62,80,h-.002),.003,OURO,g,True); tubo('a',circ(r*.5,80,.004),.0035,OURO,g,True); return g
aramada('boleiraMdf',(-.02,-.12,TOPO),.155,.15); aramada('boleiraMdfP',(-.5,-.05,TOPO),.105,.105)
g=P['boleiraP']=vazio('bp',(-.5,-.05,TOPO)); o=torno('p',[(r*.7,z*.75) for r,z in fino],B1,g,144,18,.022)
hexa=lambda r:[(r*math.cos(i*math.pi/3),r*.74*math.sin(i*math.pi/3)) for i in range(6)]
def pil(l,r,n=24): return [(l+r*math.cos(-math.pi/2+i/n*math.pi),r*math.sin(-math.pi/2+i/n*math.pi)) for i in range(n+1)]+[(-l+r*math.cos(math.pi/2+i/n*math.pi),r*math.sin(math.pi/2+i/n*math.pi)) for i in range(n+1)]
def bandeja(nome,loc,f,m):
    g=P[nome]=vazio(nome,loc); chapa('f',f(1),.012,m,g,(0,0,.004)); e=f(1); i=f(.88); n=len(e); v=[(x,y,.012) for x,y in e]+[(x,y,.026) for x,y in e]+[(x,y,.026) for x,y in i]+[(x,y,.014) for x,y in i]
    fa=[(a+j,a+(j+1)%n,b+(j+1)%n,b+j) for a,b in((0,n),(n,2*n),(2*n,3*n)) for j in range(n)]; o=obj('b',malha(v,fa),m,g,False); b=o.modifiers.new('b','BEVEL'); b.width=.002; b.segments=2
for su,ma,mb in(('',B1,LOUCA),('Mdf',MDF,MDF)):
    bandeja('bandejaH'+su,(-.36,-.185,TOPO),lambda k:hexa(.115*k),ma); bandeja('bandejaO'+su,(.27,-.18,TOPO),lambda k:pil(.075,.055*k),mb)
# vaso com buxinho
g=P['vaso']=vazio('vaso',(.56,-.04,TOPO)); torno('v',[(0,0),(.058,0),(.06,.008),(.03,.02),(.024,.035),(.04,.06),(.055,.12),(.068,.165),(.074,.168),(.074,.175),(.066,.174),(.055,.15),(0,.15)],LOUCA,g,144,20,.03)
bola=torno('b',[(max(0,.07*math.sin(i/16*math.pi)),.23-.07*math.cos(i/16*math.pi)) for i in range(17)],FOLHA2,g)
v=[];f=[];idx=[]
for i in range(2600):
    z=1-2*(i+.5)/2600; r=math.sqrt(1-z*z); a=i*2.39996; nrm=Vector((r*math.cos(a),r*math.sin(a),z)); c=Vector((0,0,.23))+nrm*.074*rnd.uniform(.9,1.17)
    t1=nrm.orthogonal().normalized(); t1.rotate(__import__('mathutils').Quaternion(nrm,rnd.random()*6.3)); t2=nrm.cross(t1); up=nrm*rnd.uniform(.2,1); d=(t1+up).normalized(); s=rnd.uniform(.009,.016); b=len(v)
    v+=[tuple(c),tuple(c+d*s*.55+t2*s*.34),tuple(c+d*s*1.1+nrm*s*.1),tuple(c+d*s*.55-t2*s*.34)]; f.append((b,b+1,b+2,b+3)); idx.append(rnd.random()<.3)
me=malha(v,f); me.materials.append(FOLHA); me.materials.append(FOLHA2); me.polygons.foreach_set('material_index',[int(x) for x in idx]); obj('folhas',me,None,g,False)
# displays
DISP=mat('disp','#ffffff',.55); di=DISP.node_tree.nodes.new('ShaderNodeTexImage'); DISP.node_tree.links.new(di.outputs[0],DISP.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
im=Image.new('RGB',(600,800),'#fff8f1'); d=ImageDraw.Draw(im); d.rectangle((26,26,574,774),outline='#b7663f',width=5); 
for t_,s,y,fo in(('Sorria,',190,250,'script'),('hoje é dia',74,430,'serif'),('de festa',74,520,'serif')): d.text((300,y),t_,font=ImageFont.truetype(f'{A}/{fo}.ttf',s),fill='#8a4327',anchor='mm')
im.save(A+'/disp.png'); di.image=D.images.load(A+'/disp.png')
def display(nome,loc,rz):
    g=P[nome]=vazio(nome,loc); g.rotation_euler.z=rz; w,h=.066,.176; me=malha([(-w,0,0),(w,0,0),(w,.035,h),(-w,.035,h)],[(0,1,2,3)]); u=me.uv_layers.new()
    for l,c in zip(me.loops,((0,0),(1,0),(1,1),(0,1))): u.data[l.index].uv=c
    o=obj('d',me,DISP,g,False); s=o.modifiers.new('s','SOLIDIFY'); s.thickness=.004
display('display',(.30,-.05,TOPO),-.12); display('display2',(-.27,-.03,TOPO),.2)
# bolo e doces: não fazem parte do kit
g=P['bolo']=vazio('bolo',(-.02,-.12,TOPO+.168)); GLA=mat('glace','#fff3ea',.5,0,Subsurface_Weight=.35); bump(GLA,60,.35,.0015)
torno('b',[(0,0),(.103,0),(.106,.004),(.106,.112),(.101,.118),(0,.118)],GLA,g,128)
for i in range(16): a=i/16*math.tau; torno('gota',[(0,.02),(.006,.016),(.011,.006),(.0125,0),(.012,-.003),(0,-.004)],GLA,g,24).location=(.09*math.cos(a),.09*math.sin(a),.12)
FRU=mat('fruta','#b3122b',.18,0,Coat_Weight=1.)
for i in range(16):
    a=(i+.5)/16*math.tau; 
    if i%2: o=torno('f',[(max(0,.0105*math.sin(k/12*math.pi)),.0105-.0105*math.cos(k/12*math.pi)) for k in range(13)],FRU,g,24); o.location=(.09*math.cos(a),.09*math.sin(a),.119)
VELA=mat('vela','#f3c9c3',.4,0,Subsurface_Weight=.4); FOGO=emissor('fogo','#ffb347',0)
for i in range(3):
    x=(i-1)*.032; torno('v',[(0,0),(.0032,0),(.0032,.055),(0,.056)],VELA,g,20).location=(x,0,.118); torno('c',[(0,.0),(.0028,.005),(.0022,.01),(0,.019)],FOGO,g,16).location=(x,0,.177)
g=P['doces']=vazio('doces'); CH=mat('choc','#3a1c10',.55); FO=mat('forma','#f0d3c6',.7)
def doce(x,y,z):
    o=torno('d',[(max(0,.0145*math.sin(k/14*math.pi)),.0145-.0145*math.cos(k/14*math.pi)) for k in range(15)],CH,g,28); o.location=(x,y,z+.003)
    o=torno('fo',[(0,0),(.011,0),(.0185,.011)],FO,g,72,18,.09); o.location=(x,y,z)
for i in range(2):
    for j in range(5): doce(.27+(j-2)*.041,-.18+(i-.5)*.043,TOPO+.017)
for i in range(7): a=i*math.tau/6; r=0 if i==6 else .042; doce(-.5+r*math.cos(a),-.05+r*math.sin(a),TOPO+.124)
for i in range(6): doce(-.36+(i%3-1)*.05,-.185+(i//3-.5)*.05,TOPO+.017)

# ---------- luz ----------
w=D.worlds.new('w'); S.world=w; w.use_nodes=True; FUNDO=w.node_tree.nodes['Background']
def area(n,loc,alvo,tx,ty,cor):
    l=D.lights.new(n,'AREA'); l.shape='RECTANGLE'; l.size=tx; l.size_y=ty; l.color=lin(cor)[:3]; o=D.objects.new(n,l); C.objects.link(o); o.location=loc; o.rotation_euler=(Vector(alvo)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return l
JAN=area('janela',(-3.4,-1.9,2.3),(0,.2,1.1),1.7,2.3,'#fff0dd'); ENCH=area('ench',(3.2,-3.6,2.6),(0,.2,1),2.6,2.6,'#ffe9e0'); QUENTE=area('quente',(1.2,-1.7,3.3),(0,.1,1.1),.9,.9,'#ffcf9f')
sol=D.lights.new('sol','SUN'); sol.angle=math.radians(1.2); sol.color=lin('#ffd9a8')[:3]; so=D.objects.new('sol',sol); C.objects.link(so); so.rotation_euler=Vector((.93,.62,-.60)).to_track_quat('-Z','Y').to_euler()
# caixilho que recorta o sol na parede
PRE=mat('preto','#101010',1); g=g_gobo=vazio('gobo')
so_dir=Vector((.93,.62,-.60)).normalized(); cen=Vector((.55,PY,1.75))-so_dir*3.2; rot=so_dir.to_track_quat('-Z','Y'); g.location=cen; g.rotation_mode='QUATERNION'; g.rotation_quaternion=rot
def barra(x,y,a,b): o=caixa('g',a,b,.02,PRE,(x,y,0),g,0); o.visible_camera=False; o.visible_glossy=False; o.visible_diffuse=False
for x,y,a,b in((-3.0,0,4.9,9),(3.0,0,4.9,9),(0,3.35,1.2,5),(0,-3.35,1.2,5),(0,0,.07,2),(0,.3,1.2,.07),(0,-.35,1.2,.07)): barra(x,y,a,b)
# varal de lâmpadas
FIO=mat('fio','#3a2a22',.6); LAMP=emissor('lamp','#ffb45e',0); VID=mat('vidro','#fff1da',.05,0,Transmission_Weight=1.)
VAR=vazio('varal'); ML=None
def varal(p0,p1,qued,n,r=.017):
    global ML
    pt=[]
    for i in range(41): t=i/40; pt.append((p0[0]+(p1[0]-p0[0])*t,p0[1]+(p1[1]-p0[1])*t,p0[2]+(p1[2]-p0[2])*t-qued*4*t*(1-t)))
    tubo('fio',pt,.0028,FIO,VAR)
    for i in range(n):
        t=(i+.5)/n; x=[p0[k]+(p1[k]-p0[k])*t for k in range(3)]; x[2]-=qued*4*t*(1-t)+r*1.6
        if ML is None: o=torno('l',[(max(0,r*math.sin(k/12*math.pi)),-r*1.15*math.cos(k/12*math.pi)) for k in range(13)],LAMP,VAR,24); ML=o.data
        else: o=D.objects.new('l',ML); C.objects.link(o); o.parent=VAR
        o.location=x
varal((-3.4,PY-.06,2.75),(-.55,PY-.06,2.8),.28,13); varal((-.55,PY-.06,2.8),(2.3,PY-.06,2.72),.3,13); varal((2.3,PY-.06,2.72),(4.6,PY-.06,2.8),.25,10)
varal((-3.6,PY-.05,2.45),(1.2,PY-.05,2.95),.42,20,.013)

LAMP.cycles.emission_sampling='NONE'
def luz(noite,festa=None):
    f=noite if festa is None else festa; d=1-noite
    FUNDO.inputs[0].default_value=tuple(x+(y-x)*noite for x,y in zip(lin('#f3e3dc'),lin('#e2b9c0'))); FUNDO.inputs[1].default_value=.5*d+.10
    JAN.energy=120*d+16; ENCH.energy=62*d+30; QUENTE.energy=4+22*noite; sol.energy=4.2*max(0,1-noite*1.4)
    LAMP.node_tree.nodes['Emission'].inputs[1].default_value=.35+26*f; LED.node_tree.nodes['Emission'].inputs[1].default_value=.6+7*f; FOGO.node_tree.nodes['Emission'].inputs[1].default_value=30*f+4
    S.view_settings.exposure=.76+.26*noite
cam=D.cameras.new('c'); co=D.objects.new('c',cam); C.objects.link(co); S.camera=co; cam.dof.use_dof=True
def camera(loc,alvo,lente,f=2.8,sx=0,sy=0,foco=None):
    co.location=loc; co.rotation_euler=(Vector(alvo)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); cam.lens=lente; cam.sensor_fit='AUTO'; cam.dof.aperture_fstop=f; cam.dof.focus_distance=foco or (Vector((0,-.05,1.3))-Vector(loc)).length; cam.shift_x=sx; cam.shift_y=sy
def mostrar(nomes,sala_=True):
    for k,g in P.items():
        for o in g.children_recursive: o.hide_render=k not in nomes
def render(arq,w,h):
    S.render.resolution_x=w; S.render.resolution_y=h; S.render.filepath=arq; bpy.ops.render.render(write_still=True)
KITS={'basico':['mesaCasa','aro','painel','boleira','vaso'],'intermediario':['mesaCasa','aro','painel','boleira','boleiraP','bandejaH','bandejaO','vaso','display','display2'],'completo':['mesaBranca','aro','painel','boleira','boleiraP','bandejaH','bandejaO','vaso','display'],'premium':['mesaOuro','aro','painel','boleiraMdf','boleiraMdfP','bandejaHMdf','bandejaOMdf','vaso','display']}
