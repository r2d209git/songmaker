# 연습용 흥얼거림(컴퓨터로 만든 소리)을 test/melodies.json의 멜로디로 만든다
import json,subprocess,numpy as np,soundfile as sf
exec(open('/mnt/project-files/song-app/trials/hum.py').read())
M=json.load(open('../test/melodies.json'))
for k,bpm,seed in(('city',106,4),('rnb',80,9)):
    nt=[];p=0
    for s,l,m in M[k]['notes']:
        if s>p: nt.append((0,(s-p)/4))
        nt.append((m,l/4)); p=s+l
    x,_=synth(nt,bpm,cents=16,late=.018,noise=.004,vib=30,seed=seed); sf.write('/tmp/sf/w/h.wav',x*.8,sr); subprocess.run(['lame','--quiet','-m','m','-b','64','/tmp/sf/w/h.wav',f'../sounds/hum-{k}.mp3'],check=True); print(k,len(x)/sr)
