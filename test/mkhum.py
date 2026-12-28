import sys,json; sys.path.insert(0,'/mnt/project-files/song-app/trials')
import numpy as np,soundfile as sf,re
src=open('/mnt/project-files/song-app/trials/hum.py').read(); exec(src)
songs={'C':([(60,1),(62,1),(64,1),(67,2),(65,.5),(64,.5),(62,2),(60,1),(64,1),(69,1.5),(67,.5),(64,2)],84,(0,'maj')),
 'Am':([(57,.5),(60,.5),(64,1),(62,.5),(60,.5),(59,1),(57,.5),(60,.5),(65,1),(64,2),(62,.5),(60,.5),(59,.5),(55,.5),(57,2)],100,(9,'min')),
 'rep':([(64,.5),(64,.5),(64,.5),(62,.5),(64,1),(67,1),(65,.5),(65,.5),(64,.5),(62,.5),(60,2)],104,(0,'maj')),
 'fast':([(60,.25),(62,.25),(64,.5),(64,.25),(65,.25),(67,.5),(69,.5),(67,.25),(65,.25),(64,.5),(62,.5),(60,1)],116,(0,'maj')),
 'low':([(50,.5),(53,.5),(55,1),(57,1.5),(55,.5),(53,.5),(52,.5),(48,1),(50,2),(0,.5),(57,.5),(60,1),(58,.5),(57,.5),(55,1),(53,.5),(52,.5),(50,2)],88,(2,'min')),
 'sync':([(0,.5),(66,.5),(66,.75),(68,.75),(70,.5),(73,1.5),(71,.5),(70,.5),(68,.5),(66,1),(63,.5),(66,2)],108,(6,'maj'))}
conds={'quiet':dict(cents=15,noise=.003,late=.015),'normal':dict(cents=35,noise=.01,late=.035),'shaky':dict(cents=60,noise=.01,late=.05),'noisy':dict(cents=35,noise=.08,late=.035),'drift':dict(cents=30,noise=.01,late=.035,drift=-6,vib=45)}
import os; os.makedirs('/tmp/hum',exist_ok=True); L=[]
for c,kw in conds.items():
  for s,(nt,b,k) in songs.items():
    for seed in range(4):
      x,tr=synth(nt,b,seed=seed*7+3,**kw); f=f'{c}_{s}_{seed}.f32'; x.astype('<f4').tofile('/tmp/hum/'+f)
      t=0;Q=[]
      for m,d in nt:
        if m:Q.append([m,t*4,d*4])
        t+=d
      L.append(dict(f=f,cond=c,song=s,bpm=b,key=k,truth=Q,sr=sr))
json.dump(L,open('/tmp/hum/list.json','w'))
