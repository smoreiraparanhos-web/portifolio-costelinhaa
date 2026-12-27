from filme import *
heroi(); 
for lado,K,sx,w,h,n in (('p',CP,0,648,1152,56),('l',CL,-.17,1152,648,44)):
    for i in range(n):
        a=f'{A}/out/{lado}{i:03d}.png'
        if os.path.exists(a): continue
        t=i/(n-1); estado(t); cam_t(K,t,sx); render(a,w,h); print(lado,i,flush=True)
