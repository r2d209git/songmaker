"""Neural Amp Modeler의 WaveNet 모델(.nam)을 numpy로 계산한다. 실제 앰프와 스피커를 재서 배운 모델이라 앰프로 친 소리를 만들 때 쓴다"""
import json,numpy as np
from numpy.lib.stride_tricks import sliding_window_view as sw
ACT={'Tanh':np.tanh,'ReLU':lambda x:np.maximum(x,0),'Hardtanh':lambda x:np.clip(x,-1,1)}
class Nam:
    def __init__(s,path):
        d=json.load(open(path)); w=np.array(d['weights'],np.float32); p=[0]
        def take(*sh): n=int(np.prod(sh)); r=w[p[0]:p[0]+n].reshape(sh); p[0]+=n; return r
        s.A=[]
        for L in d['config']['layers']:
            c,k,g=L['channels'],L['kernel_size'],L.get('gated',False); o=2*c if g else c; A=dict(re=take(c,L['input_size']),act=ACT[L['activation']],g=g,c=c,ly=[])
            for dil in L['dilations']: A['ly'].append((dil,take(o,c,k),take(o),take(o,L['condition_size']),take(c,c),take(c)))
            A['h']=take(L['head_size'],c); A['hb']=take(L['head_size']) if L['head_bias'] else None; s.A.append(A)
        s.scale=float(take(1)[0]); assert p[0]==len(w),(p[0],len(w)); s.rf=sum(d*(y[1].shape[2]-1) for A in s.A for y in A['ly'] for d in [y[0]])
    def __call__(s,x):
        n=len(x); u=np.concatenate([np.zeros(s.rf,np.float32),x.astype(np.float32)])[None]; h=None; z=u
        for A in s.A:
            z=A['re']@z; H=0 if h is None else h
            for dil,W,b,m,o,ob in A['ly']:
                k=W.shape[2]; y=b[:,None]+m@u
                for i in range(k):
                    q=(k-1-i)*dil; y=y+W[:,:,i]@(z if q==0 else np.pad(z,((0,0),(q,0)))[:,:-q])
                y=A['act'](y[:A['c']])*(1/(1+np.exp(-y[A['c']:]))) if A['g'] else A['act'](y)
                H=H+y; z=z+o@y+ob[:,None]
            h=A['h']@H+(0 if A['hb'] is None else A['hb'][:,None])
        return (s.scale*h[0])[s.rf:].astype(np.float64)
