import sys,pickle,os,numpy as np,json,time
import ds,vc,unit,hmm
from vc import *
import scipy.signal as ss
def guides():
    if os.path.exists('gd.pkl'): return pickle.load(open('gd.pkl','rb'))
    o={}
    for k,d in (('f',-3),('m',-12)): o[k]=[ds.sing(shift(p['units'],d)) for p in PH]
    pickle.dump(o,open('gd.pkl','wb')); return o
def banks(tag='u'):
    f=f'bk_{tag}.pkl'
    if os.path.exists(f): return pickle.load(open(f,'rb'))
    o={s:hmm.bank([f'u/{s}_{i}.wav' for i in range(14)]) for s in (0,3,7,9)}; pickle.dump(o,open(f,'wb')); return o
def ev(name,fn,sids=(0,3,7,9),cer_=True,save=True):
    from mos import mos; from asr import cer; import asrw
    M=[];C=[];G=guides()
    for s in sids:
        for i,r in enumerate(G['f' if s<5 else 'm']):
            y=fn(s,i,r); x=ss.resample_poly(y,160,441).astype(np.float32)
            if save: sf.write(f'o/{name}_{s}_{i}.wav',y,44100)
            M.append(mos(x)); 
            if cer_:
                st=asrw.R.create_stream(); st.accept_waveform(16000,x); asrw.R.decode_stream(st); C.append(min(1,cer(st.result.text,PH[i]['text'])))
    n=len(PH); m=np.array(M).reshape(len(sids),n); c=np.array(C).reshape(len(sids),n) if C else np.zeros((1,1)); print(f'{name:14s} MOS {m.mean():.2f}  CER {c.mean():.2f}  사람별 MOS',m.mean(1).round(2),'CER',c.mean(1).round(2),flush=True)
os.makedirs('o',exist_ok=True)
