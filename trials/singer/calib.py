import json,copy,numpy as np,soundfile as sf,ds
P=json.load(open('phrases.json'))
def flat(U,d=.2,p=62,tr=0):
    o=[];t=0
    for i,u in enumerate(U):
        v=dict(u); 
        if i and u['s']-(U[i-1]['s']+U[i-1]['l'])>.09: t+=.25
        v.update(s=t,l=d,p=p+[0,1,2,1][i%4],more=[]); t+=d; o.append(v)
    return o
for i,p in enumerate(P):
    for n,U in {'sp':flat(p['units']),'sl':flat(p['units'],.35,64)}.items():
        r=ds.sing(U); sf.write(f'c{n}_{i}.wav',ds.voc(r['mel'],r['f0']),44100)
    U=copy.deepcopy(p['units'])
    for u in U:
        u['p']-=5
        for m in u['more']: m['p']-=5
    r=ds.sing(U); sf.write(f'clow_{i}.wav',ds.voc(r['mel'],r['f0']),44100)
