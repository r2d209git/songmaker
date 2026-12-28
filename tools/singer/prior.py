# 정렬용 시작 모형: 시험용 가상 목소리들의 소리 통계(사람마다 맞춰 고른 것)를 모아 만든다
import numpy as np,hmm,pickle,alq,json,sys
from mel import mel
from vc import load,rms
def frames(s):
    U=[]
    for i in range(14): x=load(f'u/{s}_{i}.wav'); U.append(hmm.feat(mel(x*(.09/rms(x)))))
    un=hmm.nz(np.concatenate(U)); X=np.split(un,np.cumsum([len(u) for u in U])[:-1]); return [np.concatenate([x,.8*hmm.dl(x)*2],1) for x in X]
def labels(X,D,it=0):
    S=[hmm.seq(l) for l in hmm.SC]; return [[(s[j][0],s[j][1]) for j in hmm.viterbi(x,s,D)[0]] for x,s in zip(X,S)]
def refine(X,D0,it=5):
    D=D0
    for k in range(it): L=labels(X,D); D=hmm.stats(X,L,D0,tau=6 if k<it-2 else 3)
    return labels(X,D),D
if __name__=='__main__':
    X={s:frames(s) for s in range(10)}
    # 처음 정렬은 노래 모델 기준으로 얻은 묶음에서
    R=hmm.ref_model(); L={}
    for s in range(10):
        best=None
        for a in (1.02,1.1,1.18,1.26,1.35):
            c=np.concatenate([hmm.feat(hmm.warp(m,a)) for m in R['m']]); c=hmm.nz(c); cc=np.split(c,np.cumsum([len(m) for m in R['m']])[:-1]); XX=[np.concatenate([x,.8*hmm.dl(x)*2],1) for x in cc]; LL=[]
            for ph,du in R['ph']: LL.append([(p,min((hmm.SPL.get(p[3:],1) if p!='SP' else 1)-1,int(z*(hmm.SPL.get(p[3:],1) if p!='SP' else 1)/d))) for p,d in zip(ph,du) for z in range(d)])
            D=hmm.stats(XX,LL); sc=np.mean([hmm.viterbi(X[s][i],hmm.seq(hmm.SC[i]),D)[1] for i in (0,5,10)])
            if best is None or sc>best[0]: best=(sc,D)
        L[s],_=refine(X[s],best[1])
    def pool(S): return hmm.stats(sum([X[s] for s in S],[]),sum([L[s] for s in S],[]))
    for rnd in range(2):
        N={}
        for s in range(10):
            G=[[t for t in g if t!=s] for g in (range(5),range(5,10))]; c=[]
            for g in G: D=pool(g); c.append((np.mean([hmm.viterbi(X[s][i],hmm.seq(hmm.SC[i]),D)[1] for i in (0,5,10)]),D))
            k=int(c[1][0]>c[0][0]); N[s],D=refine(X[s],c[k][1]); print(rnd,s,'여남'[k],end=' ',flush=True)
        L=N; print()
    out={k:pool(g) for k,g in (('f',range(5)),('m',range(5,10)))}; pickle.dump((out,L),open('prior.pkl','wb'))
