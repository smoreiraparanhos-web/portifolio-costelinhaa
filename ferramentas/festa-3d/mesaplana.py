# itens do kit premium desmontados, vistos de cima
from filme import *
def plana(w,h,arq):
    heroi(); mostrar([]); 
    for o in sala.children_recursive: o.hide_render=True
    for o in VAR.children_recursive: o.hide_render=True
    for o in g_gobo.children_recursive: o.hide_render=True
    F=mat('fundo','#f4ddd6',.9); obj('fundo',malha([(-6,-6,0),(6,-6,0),(6,6,0),(-6,6,0)],[(0,1,2,3)]),F)
    for n in ['aro','painel','boleiraMdf','boleiraMdfP','bandejaHMdf','bandejaOMdf','vaso','display']:
        for o in P[n].children_recursive: o.hide_render=False
    for n in('aro','painel'): 
        P[n].rotation_euler.x=-math.pi/2; P[n].location=(-.62,-.655+.02 if 0 else .28-CZ+.0,.03)
    for o in P['aro'].children_recursive:
        if o.name.startswith(('pe','base')): o.hide_render=True
    # base do aro, deitada ao lado
    tubo('b2',[(x+.42,y+.62,.01) for x,y,_ in circ(.19)],.006,OURO,None,True)
    P['boleiraMdf'].location=(.44,.13,0); P['boleiraMdfP'].location=(.80,.13,0); P['bandejaHMdf'].location=(.86,.62,0); P['bandejaOMdf'].location=(1.15,.40,0)
    P['vaso'].location=(1.12,.68,0); P['display'].location=(1.10,.05,.006); P['display'].rotation_euler=(-math.pi/2+.2,0,0)
    caixa('tampo',1.5,.40,.022,MDF,(-.30,-.62,.012),None,.004)
    for k in range(2):
        cx=.86; cy=-.42-.28*k; q=[(cx-.36,cy-.1),(cx+.36,cy-.1),(cx+.36,cy+.1),(cx-.36,cy+.1)]; tubo('q',[(x,y,.01) for x,y in q],.006,OURO,None,True); tubo('q',[(*q[0],.01),(*q[2],.01)],.0045,OURO); tubo('q',[(*q[1],.014),(*q[3],.014)],.0045,OURO)
    # arco de balões, deitado
    for b in BAL:
        o=b['o']; x,y,z=o.location; o.hide_render=b['u']>1; o.location=(x-.66-.0,z-TOPO-CZ+.28,max(b['r'],.12-(y-ARO[1])*.9)); o.scale=(b['r'],)*3
    FUNDO.inputs[0].default_value=lin('#fff1ea'); FUNDO.inputs[1].default_value=.55; JAN.energy=0; ENCH.energy=0; QUENTE.energy=0; sol.energy=3.2; sol.angle=.12
    so.rotation_euler=Vector((.55,-.45,-.8)).to_track_quat('-Z','Y').to_euler(); S.view_settings.exposure=.55; LED.node_tree.nodes['Emission'].inputs[1].default_value=.9; LED.node_tree.nodes['Emission'].inputs[0].default_value=lin('#fff1dd')
    camera((.0,-.0,5.2),(.0,.0001,0),64 if w>h else 62,16,foco=5.2); render(arq,w,h)
if __name__=='__main__': plana(640,420,A+'/plana.png')
