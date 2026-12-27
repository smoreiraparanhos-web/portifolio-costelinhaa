from filme import *
O='/home/claude/render/out/'; os.makedirs(O,exist_ok=True)
def f(n,w,h):
    if not os.path.exists(O+n): render(O+n,w,h); print('ok',n,flush=True)
heroi(); cy.samples=26
estado(1); cam_t(CP,1); f('hero-p.png',864,1536); cam_t(CL,1,-.17); f('hero-l.png',1600,900)
camera((.25,-1.9,1.28),(-.02,-.1,1.03),70,1.8,foco=1.8); f('det-mesa.png',1000,1000)
camera((-1.2,-1.5,1.75),(-.36,-.05,1.62),70,1.8,foco=1.62); luz(.0); f('det-baloes.png',1000,1000)
luz(1); camera((.75,-1.8,1.5),(.1,0,1.5),62,2,foco=1.88); f('det-painel.png',1000,1000)
def reset():
    for n in P:
        if 'z0' in P[n]: P[n].location.z=P[n]['z0']; P[n].scale=(1,1,1)
reset(); inflar(1); cy.samples=18; luz(0)
SUA=dict(t=['Sua','Festa'],f=['serif','script'],tam=[130,400],y=[470,720],c=['#6d3a2a',None])
painel('#c4687c',SUA); camera((-.75,-4.1,1.4),(0,0,1.09),58)
for k,v in KITS.items(): mostrar(v); f(f'kit-{k}.png',880,1000)
T=[('vermelho',('#c9101f',0),('#e0b062',1),'#b3121f','Parabéns',300,'#b3121f'),('preto',('#1b1a1e',0),('#d4d6dd',1),'#1f1e22','Formatura',290,'#2b2a30'),('verde',('#5b7f3c',0),('#e0b062',1),'#8f1f2e','Confraternização',185,'#8f1f2e'),('marrom',('#f2a3bd',0),('#7a4622',0),'#f0a9bd','1 mês',400,'#7a4622'),('roxo',('#8a63cf',0),('#e8408f',0),'#e8408f','7 anos',360,'#7a4fc4'),('laranja',('#f26a35',0),('#e23c86',0),'#f26a35','Viva a vida',250,'#d4336f')]
mostrar(KITS['premium']); camera((-.55,-3.3,1.42),(-.03,0,1.27),72); luz(.12)
for n,a,b,l,tx,tm,c in T:
    cores(a,b,l); painel(c,dict(t=[tx],f=['script'],tam=[tm],y=[690],c=[None])); f(f'tema-{n}.png',800,1000)
