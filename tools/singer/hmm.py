# 읽은 문장을 글자 소리마다 나누기: 기준 목소리의 소리 모형에서 시작해 그 사람 목소리로 옮겨 가며 다시 맞춘다
import numpy as np, json, ds, vc
from mel import mel, lift
import scipy.fft as F
SC=json.load(open('script.json')); NC=14
SPL={'ch':2,'k':2,'t':2,'p':2,'g':2,'d':2,'b':2,'kk':2,'tt':2,'pp':2,'j':2,'jj':2}
MB=np.array(__import__('librosa').mel_frequencies(130,fmin=40,fmax=16000))[1:-1]
def warp(m,a): return np.array([np.interp(MB*a,MB,r) for r in m]) if a!=1 else m
def feat(m):
    c=F.dct(m[:,:112],axis=1,norm='ortho')[:,:NC]; return c
def seq(l):
    """[(소리, 상태번호, 건너뛸 수 있나)]"""
    S=[('SP',0,False)]; words=l['text'].split(' '); W=[len(w) for w in words]; ends=set(np.cumsum(W)-1); ph=[]
    for i,u in enumerate(l['units']):
        for p in u['ph']['pre']+u['ph']['body']: ph.append((p,i))
    for k,(p,i) in enumerate(ph):
        for s in range(SPL.get(p[3:],1)): S.append((p,s,False))
        last=k+1==len(ph) or ph[k+1][1]!=i
        # 다음 글자의 첫소리가 이 글자에서 넘어온 받침일 수 있어 쉼은 낱말 끝에서만
        if last and i in ends and k+1<len(ph): S.append(('SP',0,True))
    S.append(('SP',0,False)); return S
def dl(c): p=np.pad(c,((2,2),(0,0)),mode='edge'); return (p[4:]-p[:-4])*.5+(p[3:-1]-p[1:-3])*.25
def nz(c,mu=None,sd=None):
    v=c[:,0]; act=v>np.percentile(v,95)-25; mu=c[act].mean(0) if mu is None else mu; sd=c[act].std(0)+1e-3 if sd is None else sd; x=(c-mu)/sd; x[:,0]=np.clip(x[:,0],-3.5,2); return x
_ref=None
def ref_model():
    global _ref
    if _ref is None:
        o={}
        for l in SC:
            r=ds.sing(vc.readU(l,62),expr=.6,want=ds.durations(vc.readU(l,62))); o.setdefault('m',[]).append(r['mel'][0]); o.setdefault('ph',[]).append((r['ph'],r['dur']))
        _ref=o
    return _ref
def stats(X,L,prior=None,tau=6):
    keys=set(k for l in L for k in l); D={}
    allx=np.concatenate(X); gv=allx.var(0)
    for k in keys|set(prior or {}):
        z=[x[[i for i,q in enumerate(l) if q==k]] for x,l in zip(X,L)]; z=np.concatenate(z) if len(z) else np.zeros((0,allx.shape[1]))
        if prior and k in prior: m0,v0=prior[k]; n=len(z); mu=(z.sum(0)+tau*m0)/(n+tau); v=(((z-mu)**2).sum(0)+tau*(v0+(m0-mu)**2))/(n+tau)
        else: mu=z.mean(0); v=z.var(0)*.8+gv*.2*.5
        D[k]=(mu,np.maximum(v,.04*gv))
    return D
def viterbi(x,S,D,mind=2):
    # 상태마다 최소 두 칸: 상태를 둘로 겹쳐 놓는다
    T=[(j,h) for j in range(len(S)) for h in range(1 if S[j][0]=='SP' and S[j][2] else mind)]; first={};
    for i,(j,h) in enumerate(T): first.setdefault(j,i)
    lastof={j:i for i,(j,h) in enumerate(T)}; n=len(x); m=len(T)
    E=np.stack([-.5*(((x-D[(S[j][0],S[j][1])][0])**2/D[(S[j][0],S[j][1])][1])+np.log(D[(S[j][0],S[j][1])][1])).sum(1) for j in range(len(S))],1)[:, [j for j,h in T]]
    B=np.full((n,m),-1,int); C=np.full(m,-1e18); C[0]=E[0,0]
    if S[0][0]=='SP': C[first[1]]=E[0,first[1]]-5
    prev2=[None]*m
    for i,(j,h) in enumerate(T):
        if h==0 and j>1 and S[j-1][2]: prev2[i]=lastof[j-2]
    p2=np.array([p if p is not None else -1 for p in prev2]); stayok=np.array([i==lastof[j] for i,(j,h) in enumerate(T)])
    for t in range(1,n):
        a=np.where(stayok,C,-1e18); b=np.concatenate([[-1e18],C[:-1]]); c=np.where(p2>=0,C[p2],-1e18); s=np.stack([a,b,c]); k=s.argmax(0); C=s.max(0)+E[t]; B[t]=np.where(k==0,np.arange(m),np.where(k==1,np.arange(m)-1,p2))
    i=m-1 if C[m-1]>C[lastof[len(S)-2]] else lastof[len(S)-2]; sc=C[i]/n; P=[i]
    for t in range(n-1,0,-1): i=B[t][i]; P.append(i)
    return [T[i][0] for i in P[::-1]],sc
def align(mels,lines=None,it=5,verbose=False):
    lines=lines or SC; R=ref_model(); best=None
    XR=[]; LR=[]
    U=[feat(m) for m in mels]; allu=np.concatenate(U); un=nz(allu); cut=np.cumsum([len(u) for u in U])[:-1]; UX=np.split(un,cut); UX=[np.concatenate([x,.8*dl(x)*2],1) for x in UX]
    for a in (.95,1.02,1.1,1.18,1.26,1.35):
        c=np.concatenate([feat(warp(m,a)) for m in R['m']]); c=nz(c); cc=np.split(c,np.cumsum([len(m) for m in R['m']])[:-1]); X=[np.concatenate([x,.8*dl(x)*2],1) for x in cc]; L=[]
        for ph,du in R['ph']:
            l=[]
            for p,d in zip(ph,du):
                k=SPL.get(p[3:],1) if p!='SP' else 1; l+=[(p,min(k-1,int(z*k/d))) for z in range(d)]
            L.append(l)
        D=stats(X,L); sc=np.mean([viterbi(UX[i],seq(lines[i]),D)[1] for i in range(0,len(UX),4)]); 
        if best is None or sc>best[0]: best=(sc,a,D)
    if verbose: print('성도 길이',best[1],round(best[0],2))
    D=D0=best[2]; S=[seq(l) for l in lines]
    for k in range(it):
        A=[viterbi(x,s,D) for x,s in zip(UX,S)]; L=[[(s[j][0],s[j][1]) for j in p] for (p,_),s in zip(A,S)]; D=stats(UX,L,D0,tau=6 if k<it-2 else 3)
    A=[viterbi(x,s,D) for x,s in zip(UX,S)]; out=[]
    for (p,_),s in zip(A,S):
        g=[]; p=np.array(p)
        for j in range(len(s)):
            t=np.where(p==j)[0]
            if not len(t): continue
            if g and s[j][1]>0 and g[-1][0]==s[j][0]: g[-1][2]=t[-1]+1
            else: g.append([s[j][0],t[0],t[-1]+1])
        out.append(g)
    return out,best[1],float(np.mean([a[1] for a in A]))
def bank(files,lines=None,**k):
    from vc import load,rms,cep,K
    M=[]
    for f in files: x=load(f); M.append(mel(x*(.09/rms(x))))
    G,a,sc=align(M,lines,**k); B=[]
    for m,g in zip(M,G):
        c=cep(m,K)
        for k,(p,s,e) in enumerate(g):
            if p!='SP': B.append(dict(p=p,l=g[k-1][0] if k else 'SP',r=g[k+1][0] if k+1<len(g) else 'SP',a=max(0,s-.5),b=e-.5,m=m,c=c,k=len(B)+(1 if False else 0)))
            else: B.append(dict(p='SP',l='',r='',a=s,b=e,m=m,c=c,k=len(B)))
    return [b for b in B if b['p']!='SP']
if __name__=='__main__':
    import alq,time
    for s in range(10): t=time.time(); B=bank([f'u/{s}_{i}.wav' for i in range(14)],verbose=True); print(s,round(alq.q(B),2),round(time.time()-t,1),'초',flush=True)
