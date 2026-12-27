from filme import *
O=A+'/out/'; cy.samples=18; inflar(1); luz(0); camera((-.75,-4.1,1.4),(0,0,1.09),58)
for k,a,b,l,tx,tm,c in [('basico',('#c9101f',0),('#e0b062',1),'#b3121f','Parabéns',300,'#b3121f'),('intermediario',('#8a63cf',0),('#e8408f',0),'#8a63cf','7 anos',360,'#7a4fc4'),('completo',('#1b1a1e',0),('#d4d6dd',1),'#1f1e22','Formatura',290,'#2b2a30')]:
    cores(a,b,l); painel(c,dict(t=[tx],f=['script'],tam=[tm],y=[690],c=[None])); mostrar(KITS[k]); render(O+f'kit-{k}.png',880,1000)
