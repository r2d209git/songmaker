import sherpa_onnx,sys,json,time
from asr import rd,cer
D='/tmp/dl/sx/sherpa-onnx-whisper-turbo/turbo-'
R=sherpa_onnx.OfflineRecognizer.from_whisper(encoder=D+'encoder.int8.onnx',decoder=D+'decoder.int8.onnx',tokens=D+'tokens.txt',language='ko',num_threads=4)
def w(p):
    s=R.create_stream(); s.accept_waveform(16000,rd(p)); R.decode_stream(s); return s.result.text.strip()
if __name__=='__main__':
    P=[p['text'] for p in json.load(open('phrases.json'))]; g={}
    for p in sys.argv[1:]:
        t=time.time(); h=w(p); i=int(p.rsplit('_',1)[1][0]); c=cer(h,P[i]); g.setdefault(p.rsplit('_',1)[0],[]).append(c); print(p,h,round(c,2),round(time.time()-t,1))
    for k,v in g.items(): print(k,'CER 평균',round(sum(v)/len(v),3))
