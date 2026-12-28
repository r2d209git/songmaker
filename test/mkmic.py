# 가짜 마이크용 WAV: 녹음 시작 뒤 (예비 박 4개 + 지연)만큼 비우고 흥얼거림을 넣는다. 두 번째 인자=세트, 세 번째=시작 지연초, 넷째=흔들림
import sys,json,numpy as np,soundfile as sf
exec(open('/mnt/project-files/song-app/trials/hum.py').read())
k,lead,c=sys.argv[1],float(sys.argv[2]),float(sys.argv[3]); M=json.load(open('melodies.json')); bpm={'city':106,'rnb':80}[k]; nt=[];p=0
for s,l,m in M[k]['notes']:
    if s>p: nt.append((0,(s-p)/4))
    nt.append((m,l/4)); p=s+l
x,_=synth(nt,bpm,cents=c,late=.03,noise=.008,vib=40,seed=11); y=np.concatenate([np.random.default_rng(1).normal(0,.006,int((lead-.3)*sr)),x*.4,np.zeros(sr*3)])
import scipy.signal as ss; y=ss.resample_poly(y,320,147); sf.write(f'/tmp/hum/mic_{k}.wav',y,48000,subtype='PCM_16')
