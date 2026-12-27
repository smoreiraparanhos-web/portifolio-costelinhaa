from cena import *
suave=lambda a,b,t:(lambda x:x*x*(3-2*x))(max(0,min(1,(t-a)/(b-a))))
def chega(n,t,a,d=.1,alt=.22):
    k=max(0,min(1,(t-a)/d)); g=P[n]
    if 'z0' not in g: g['z0']=g.location.z
    s=1-(1-k)**3; g.scale=(max(.001,s+math.sin(k*math.pi)*.06),)*3; g.location.z=g['z0']+(1-s)*alt
    if n=='doces': g.scale=(1,1,1); g.location.z=g['z0']+(1-s)*.3 # a origem do grupo fica no chão
    for o in g.children_recursive: o.hide_render=k<=.02
PREM=['mesaOuro','aro','painel','boleiraMdf','boleiraMdfP','bandejaHMdf','bandejaOMdf','vaso','display','bolo','doces']
CP=[(0,(-1.75,-2.7,1.12),(-.05,0,.86),40),(.3,(-1.15,-3.2,1.3),(0,0,1.14),43),(.65,(-.35,-3.85,1.42),(0,0,1.2),47),(1,(.3,-4.3,1.4),(0,0,1.27),49)]
CL=[(0,(-1.6,-2.8,1.1),(-.05,0,.92),33),(.3,(-1.05,-3.2,1.28),(0,0,1.18),34.5),(.65,(-.3,-3.75,1.36),(0,0,1.22),38.5),(1,(.3,-4.15,1.36),(0,0,1.25),41)]
def cam_t(K,t,sx=0):
    for a,b in zip(K,K[1:]):
        if t<=b[0]: break
    # catmull-rom para a câmera não dar tranco
    i=K.index(a); p=[K[max(0,i-1)],a,b,K[min(len(K)-1,i+2)]]; u=(t-a[0])/(b[0]-a[0])
    cr=lambda q:.5*(2*q[1]+(q[2]-q[0])*u+(2*q[0]-5*q[1]+4*q[2]-q[3])*u*u+(3*q[1]-q[0]-3*q[2]+q[3])*u**3)
    camera([cr([k[1][j] for k in p]) for j in range(3)],[cr([k[2][j] for k in p]) for j in range(3)],cr([k[3] for k in p]),2.8,sx)
def estado(t):
    mostrar(PREM); chega('aro',t,.05,.13,.5); chega('painel',t,.13,.12,.3); inflar(max(0,(t-.22)/.36))
    for n,a in (('boleiraMdf',.55),('boleiraMdfP',.585),('vaso',.615),('bandejaHMdf',.645),('bandejaOMdf',.665),('display',.69)): chega(n,t,a)
    chega('bolo',t,.78,.09,.15); chega('doces',t,.82,.08,.1); luz(suave(.66,.95,t))
def heroi():
    painel('#c4687c',FESTA); cores(('#ee8fb0',0),('#e0b062',1),'#e39aae')
