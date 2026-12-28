import json,numpy as np,soundfile as sf
b=json.loads(open('../sounds/bank.js').read().split('SM??={}).bank=')[1].rstrip(';\n')); SR=44100
def f0(y,n):
    f=440*2**((n-69)/12); y=y[int(.15*SR):int(.15*SR)+32768]; 
    if len(y)<8192: return None
    N=1<<19; S=abs(np.fft.rfft(y*np.hanning(len(y)),N)); best=[]
    for h in (1,2,3,4):
        lo,hi=[int(f*h*2**(c/12)*N/SR) for c in(-.6,.6)]; k=lo+np.argmax(S[lo:hi]); best.append((S[k],k*SR/N/h))
    return 1200*np.log2(max(best)[1]/f)
for k,v in b.items():
    x,_=sf.read(f'/tmp/sf/w/{k}_s.wav'); r=[]
    for n,vel,s,l in v['t']:
        a=int((s+.1)*SR); y=x[a:a+int(l*SR)]; e=np.sqrt(np.convolve(y**2,np.ones(441)/441,'same')); pk=e.max(); at=np.argmax(e>.7*pk)/SR*1000
        r.append((n,vel,round(l,2),round(20*np.log10(pk),1),round(at), None if isinstance(n,str) else round(f0(y,n) or 0)))
    print(k,v['g'],' '.join(f"{n}/{ve}:{l}s {p}dB {a}ms"+(f" {c}c" if c is not None else '') for n,ve,l,p,a,c in r))
