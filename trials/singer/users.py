import json,numpy as np,soundfile as sf,os,pyworld as pw
from tts import say
S=json.load(open('script.json')); P=json.load(open('phrases.json')); os.makedirs('u',exist_ok=True)
for s in range(10):
    f=[]
    for i,l in enumerate(S):
        x,sr=say(l['text']+'.',s,1.0,10); sf.write(f'u/{s}_{i}.wav',x,sr)
        if i<2: q,_=pw.harvest(x.astype(float),sr); f+=list(q[q>0])
    for i,l in enumerate(P): x,sr=say(l['text']+'.',s,.9,10); sf.write(f'u/L{s}_{i}.wav',x,sr)
    print(s,'F0 중앙값',round(np.median(f)),flush=True)
