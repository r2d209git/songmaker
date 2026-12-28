import numpy as np, scipy.signal as ss, itertools, json, time
from hum import synth, sr
def yin(x,sr,hop=220,win=1024,fmin=70,fmax=900):
    """YIN + small Viterbi-like median smoothing. returns f0,conf,rms per 10ms"""
    tmax=int(sr/fmin); tmin=int(sr/fmax); N=win+tmax; out=[]
    for s in range(0,len(x)-N,hop):
        fr=x[s:s+N]; a=fr[:win]
        n=2048*2; A=np.fft.rfft(a,n); B=np.fft.rfft(fr,n); ac=np.fft.irfft(np.conj(A)*B,n)[:tmax]
        cs=np.concatenate([[0],np.cumsum(fr**2)]); e=cs[win:win+tmax]-cs[:tmax]
        d=e[0]+e-2*ac; d[0]=0
        cm=np.ones(tmax); c=np.cumsum(d[1:]); cm[1:]=d[1:]*np.arange(1,tmax)/np.maximum(c,1e-12)
        i=None
        for t in range(tmin,tmax-1):
            if cm[t]<.15 and cm[t]<=cm[t+1]: i=t;break
        if i is None:i=tmin+int(np.argmin(cm[tmin:tmax-1]))
        p=i
        if 0<i<tmax-1:
            y0,y1,y2=cm[i-1:i+2]; q=y0-2*y1+y2
            if q>0:p=i+.5*(y0-y2)/q
        out.append((sr/p,1-cm[i],np.sqrt(np.mean(a*a))))
    return np.array(out).T
def notes_of(x,bpm,quant=True):
    f,c,r=yin(x,sr); m=69+12*np.log2(f/440); hop=.22/22.05
    thr=max(np.percentile(r,95)*.12,1e-4); v=(c>.8)&(r>thr); m=ss.medfilt(m,7)
    # overall tuning offset
    vm=m[v]; off=np.angle(np.mean(np.exp(2j*np.pi*vm)))/(2*np.pi); m=m-off
    # segment: energy dips + voicing gaps + sustained pitch change
    seg=[];i=0;n=len(m);rs=np.convolve(r,np.ones(3)/3,'same')
    while i<n:
        if not v[i]: i+=1;continue
        j=i;
        while j+1<n and v[j+1]:
            k=j+1; ref=np.median(m[max(i,k-12):k]); 
            loc=rs[max(i,k-10):k].max()
            fut=m[k:k+6]
            if k-i>8 and len(fut)==6 and np.all(np.abs(fut-ref)>.6): break
            if k-i>8 and rs[k]<.55*loc and k+4<n and rs[k+1:k+7].max()>1.4*rs[k]: break
            j=k
        seg.append((i,j)); i=j+1
    res=[]
    for a,b in seg:
        if (b-a)*hop<.07: continue
        s=m[a+int((b-a)*.25):b-int((b-a)*.1)] if b-a>8 else m[a:b+1]
        res.append([a*hop,(b+1)*hop,float(np.median(s))])
    # merge tiny fragments with same rounded pitch and no dip gap
    out=[]
    for s in res:
        if out and s[1]-s[0]<.1 and s[0]-out[-1][1]<.03: out[-1][1]=s[1]; continue
        out.append(s)
    return out,off
MAJ=np.array([6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88]);MIN=np.array([6.33,2.68,3.52,5.38,2.6,3.53,2.54,4.75,3.98,2.69,3.34,3.17])
def key(ns):
    h=np.zeros(12)
    for a,b,p in ns:h[int(round(p))%12]+=b-a
    best=max(((np.corrcoef(np.roll(t,k),h)[0,1],k,n) for n,t in(('maj',MAJ),('min',MIN)) for k in range(12)))
    return best
def score(truth,ns,tol=.5,ton=.12):
    used=set();ok=0;okt=0
    for m,t,d in truth:
        best=None
        for i,(a,b,p) in enumerate(ns):
            if i in used: continue
            if abs(a-.3-t)<ton+.05 and (best is None or abs(a-.3-t)<abs(ns[best][0]-.3-t)): best=i
        if best is not None:
            used.add(best);okt+=1
            if round(ns[best][2])==m: ok+=1
    return ok/len(truth),okt/len(truth),len(ns)/len(truth)
songs={
 'C장조 느린':([(60,1),(62,1),(64,1),(67,2),(65,.5),(64,.5),(62,2),(60,1),(64,1),(69,1.5),(67,.5),(64,2)],84),
 'A단조 보통':([(57,.5),(60,.5),(64,1),(62,.5),(60,.5),(59,1),(57,.5),(60,.5),(65,1),(64,2),(62,.5),(60,.5),(59,.5),(55,.5),(57,2)],100),
 '같은음 반복':([(64,.5),(64,.5),(64,.5),(62,.5),(64,1),(67,1),(65,.5),(65,.5),(64,.5),(62,.5),(60,2)],104),
 '빠른':([(60,.25),(62,.25),(64,.5),(64,.25),(65,.25),(67,.5),(69,.5),(67,.25),(65,.25),(64,.5),(62,.5),(60,1)],116),
}
if __name__=='__main__':
    conds={'차분하고 조용한 방':dict(cents=15,noise=.003,late=.015),'보통 흥얼거림':dict(cents=35,noise=.01,late=.035),'음정이 많이 흔들림':dict(cents=60,noise=.01,late=.05),'시끄러운 곳':dict(cents=35,noise=.08,late=.035)}
    R={}
    for cn,kw in conds.items():
        P=[];T=[];C=[];tt=0;dur=0
        for sn,(nt,b) in songs.items():
            for seed in range(5):
                x,tr=synth(nt,b,seed=seed,**kw); t0=time.time(); ns,off=notes_of(x,b); tt+=time.time()-t0;dur+=len(x)/sr
                p,t,c=score(tr,ns);P.append(p);T.append(t);C.append(c)
        R[cn]=(np.mean(P),np.mean(T),np.mean(C),tt/dur)
        print(cn,'음높이+시작 맞음 %.0f%%, 시작 맞음 %.0f%%, 음 개수비 %.2f, 처리/길이 %.2f'%(100*np.mean(P),100*np.mean(T),np.mean(C),tt/dur))
    print('--- 조성에 맞춰 보정한 뒤')
    import collections
    for cn,kw in conds.items():
        P=[];K=[];Q=[]
        for sn,(nt,b) in songs.items():
            allp=[m for m,_ in nt if m]
            for seed in range(5):
                x,tr=synth(nt,b,seed=seed,**kw); ns,off=notes_of(x,b)
                c,k,md=key(ns); sc=set((k+np.array([0,2,4,5,7,9,11] if md=='maj' else [0,2,3,5,7,8,10]))%12)
                K.append(set(p%12 for p in allp)<=sc)
                sn2=[]
                for a,e,p in ns:
                    cand=[q for q in range(int(p)-2,int(p)+4) if q%12 in sc]; sn2.append([a,e,min(cand,key=lambda q:abs(q-p))])
                P.append(score(tr,sn2)[0])
                # 16분음표 격자: 첫 음 기준 시작 위치
                g=60/b/4; t0=sn2[0][0]; st=[round((a-t0)/g) for a,_,_ in sn2]; ts=[round((t-tr[0][1])/g) for _,t,_ in tr]
                Q.append(len(set(st)&set(ts))/len(ts))
        print(cn,'음 맞음 %.0f%%, 조성 맞음 %.0f%%, 박자 칸 맞음 %.0f%%'%(100*np.mean(P),100*np.mean(K),100*np.mean(Q)))
