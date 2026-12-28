import numpy as np, json
sr=22050; rng=np.random.default_rng(7)
def synth(notes,bpm,legato=True,noise=0.004,cents=35,late=0.035,vib=25,seed=1,drift=0):
    """notes: list of (midi, beats); 0=rest. Vowel-like harmonic tone w/ formants, glide, vibrato, detune, timing error."""
    r=np.random.default_rng(seed); spb=60/bpm; T=sum(b for _,b in notes)*spb+1.0
    n=int(T*sr); f=np.zeros(n); a=np.zeros(n); t=0.3; truth=[]
    for i,(m,b) in enumerate(notes):
        d=b*spb
        if m:
            on=t+float(np.clip(r.normal(0,late),-d*.25,d*.25)); off=t+d*(0.97 if legato else .8)
            det=r.normal(0,cents)/100+drift*(t)/60
            truth.append((m,t-0.3,d))
            i0,i1=int(max(0,on)*sr),int(off*sr)
            k=np.arange(i1-i0)/sr
            vibr=vib/100*np.sin(2*np.pi*5.5*k)*np.clip((k-.25)/.2,0,1)
            f[i0:i1]=m+det+vibr
            # 'da-da' syllable: dip at onset
            env=np.minimum(1,k/.03)*np.minimum(1,(k[-1]-k)/.05+0.02); a[i0:i1]=np.maximum(a[i0:i1],env*(.6+.3*r.random()))
        t+=d
    # fill & smooth pitch (scoop ~50ms)
    idx=np.where(f>0)[0]; f=np.interp(np.arange(n),idx,f[idx])
    w=int(.05*sr); f=np.convolve(np.pad(f,(w//2,w-w//2-1),'edge'),np.hanning(w)/np.hanning(w).sum(),'valid')[:n]
    hz=440*2**((f-69)/12); ph=2*np.pi*np.cumsum(hz)/sr
    x=np.zeros(n)
    for h in range(1,18):
        fh=hz*h; g=sum(A*np.exp(-((fh-F)/B)**2) for F,B,A in((500,160,1),(1100,220,.5),(2500,350,.2)))+.03/h
        x+=np.where(fh<sr/2,g,0)*np.sin(h*ph)
    x*=a; x/=abs(x).max(); x+=r.normal(0,noise,n)
    # room hum + reverb-ish
    x+=.5*noise*np.sin(2*np.pi*60*np.arange(n)/sr)
    d1=int(.031*sr); x[d1:]+=.12*x[:-d1]
    return x.astype(np.float32),truth
