import numpy as np, librosa, scipy.fft as F
SR=44100;N=2048;H=512
FB=librosa.filters.mel(sr=SR,n_fft=N,n_mels=128,fmin=40,fmax=16000).astype(np.float32)
W=np.hanning(N+1)[:-1].astype(np.float32)
def mel(x):
    p=(N-H)//2; x=np.pad(x,(p,p+H),mode='reflect'); n=(len(x)-N)//H+1
    X=np.abs(np.fft.rfft(np.lib.stride_tricks.sliding_window_view(x,N)[::H][:n]*W,axis=1)).astype(np.float32)
    return np.log(np.maximum(X@FB.T,1e-5))
def cep(m,k=24): return F.dct(m,axis=1,norm='ortho')[:,:k]
def lift(m,k=24):
    c=F.dct(m,axis=1,norm='ortho'); c[:,k:]=0; return F.idct(c,axis=1,norm='ortho')
