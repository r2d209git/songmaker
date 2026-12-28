import numpy as np, pyworld as pw, subprocess, soundfile as sf, os, shutil
from trial import yin
import scipy.signal as ss
sr=22050
# 한 음절씩 읽은 소리를 멜로디 음에 맞춰 옮겨 보기 (espeak 한국어 음성, 없으면 합성 모음)
syl="오 늘 도 네 생 각 에 잠 못 이 루 네".split(); mel=[57,60,64,62,60,59,57,60,65,64,62,57]; beats=[.5,.5,1,.5,.5,1,.5,.5,1,.5,.5,1.5]; spb=60/88
out=np.zeros(int(sum(beats)*spb*sr)+sr); t=0; tgt=[]
exe=shutil.which('espeak-ng')
for s,m,b in zip(syl,mel,beats):
    if exe:
        subprocess.run([exe,'-v','ko','-s','120','-w','/tmp/s.wav',s],check=True); x,r=sf.read('/tmp/s.wav'); x=ss.resample_poly(x,sr,r) if r!=sr else x
    else:
        raise SystemExit('no espeak')
    x=np.trim_zeros(np.where(abs(x)<.003,0,x)).astype(np.float64)
    f0,tt=pw.harvest(x,sr); sp=pw.cheaptrick(x,f0,tt,sr); ap=pw.d4c(x,f0,tt,sr)
    n=int(b*spb*.95/.005); src=np.interp(np.linspace(0,1,n),[0,.25,.85,1],[0,min(.35,1),.8,1])*(len(f0)-1); i=np.round(src).astype(int)
    k=np.arange(n)*.005; hz=440*2**((m-69+.2*np.sin(2*np.pi*5.5*k)*np.clip((k-.25)/.2,0,1))/12)
    y=pw.synthesize(np.where(f0[i]>0,hz,0),sp[i],ap[i],sr); a=int(t*sr); out[a:a+len(y)]+=y[:len(out)-a]; tgt.append((t,b*spb*.95,m)); t+=b*spb
f,c,r=yin(out.astype(np.float32),sr); mm=69+12*np.log2(f/440); e=[]
for a,d,m in tgt:
    s=slice(int((a+d*.3)*100.2),int((a+d*.8)*100.2)); q=c[s]>.8
    if q.sum()>3: e.append(abs(np.median(mm[s][q])-m)*100)
print('측정된 음절',len(e),'/',len(tgt),'음정 오차 중앙값 %.0f센트, 최대 %.0f센트'%(np.median(e),max(e)))
