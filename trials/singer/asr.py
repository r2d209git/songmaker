import sherpa_onnx, soundfile as sf, sys, numpy as np, scipy.signal as ss
D='/tmp/dl/sx/sherpa-onnx-zipformer-korean-2024-06-24/'; S='/tmp/dl/sx/sherpa-onnx-sense-voice-zh-en-ja-ko-yue-2024-07-17/'
R={} if __name__!="__main__" else {'zip':sherpa_onnx.OfflineRecognizer.from_transducer(encoder=D+'encoder-epoch-99-avg-1.onnx',decoder=D+'decoder-epoch-99-avg-1.onnx',joiner=D+'joiner-epoch-99-avg-1.onnx',tokens=D+'tokens.txt',num_threads=4),
'sv':sherpa_onnx.OfflineRecognizer.from_sense_voice(model=S+'model.int8.onnx',tokens=S+'tokens.txt',language='ko',num_threads=4)}
def rd(p):
    x,sr=sf.read(p,dtype='float32'); x=x.mean(1) if x.ndim>1 else x; return ss.resample_poly(x,16000,sr).astype('float32')
def asr(x16):
    o={}
    for k,r in R.items():
        s=r.create_stream(); s.accept_waveform(16000,x16); r.decode_stream(s); o[k]=s.result.text.strip()
    return o
def cer(h,r):
    import re; f=lambda s:re.sub(r'[^가-힣]','',s); h,r=f(h),f(r); d=list(range(len(h)+1))
    for i,a in enumerate(r,1):
        p,d[0]=d[0],i
        for j,b in enumerate(h,1): p,d[j]=d[j],min(d[j]+1,d[j-1]+1,p+(a!=b))
    return d[-1]/max(1,len(r))
if __name__=='__main__':
    for p in sys.argv[1:]: print(p,asr(rd(p)))
