from bench import *
import sys
def f(s,i,r):
    b=open(f'jl_{s}_{i}.bin','rb').read(); n=np.frombuffer(b[:4],np.int32)[0]; a=np.frombuffer(b[8:],np.float32); return ds.voc(a[:n*128].reshape(1,n,128),a[n*128:].reshape(1,n))
c='cer' in sys.argv
for s in sys.argv[1].split(','): ev(f'js_{s}',f,sids=(int(s),),cer_=c)
