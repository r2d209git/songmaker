# 렌더한 악기 하나씩의 음정과 시작 시각이 편곡표와 맞는지: 음마다 기대 주파수 근처 봉우리를 잰다
import sys,json,numpy as np,soundfile as sf
f,ev=sys.argv[1],json.load(open(sys.argv[2])); x,sr=sf.read(f); m=x.mean(1); C=[]
for t,l,n in ev:
    a=int((t+.06)*sr); y=m[a:a+int(min(.5,l-.05)*sr)]
    if len(y)<sr*.22: continue
    N=1<<18; S=abs(np.fft.rfft(y*np.hanning(len(y)),N)); g=440*2**((n-69)/12); lo,hi=[int(g*2**(c/12)*N/sr) for c in(-.5,.5)]; k=lo+np.argmax(S[lo:hi]); C.append(1200*np.log2(k*sr/N/g))
C=np.array(C); print(f.split('/')[-1],'음',len(C),'평균 %.1f센트, 절댓값 중앙 %.1f, 90%% %.1f'%(C.mean(),np.median(abs(C)),np.percentile(abs(C),90)))
