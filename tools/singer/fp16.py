# 보코더를 폰에 맞게: 무게는 16비트로 담고(파일 절반), 읽을 때 32비트로 푼다
import onnx,numpy as np,sys
from onnx import numpy_helper as h,helper
m=onnx.load('/tmp/dl/ch/Singers/Chiaki/dsvocoder/chiaki_vocoder_2026.12.2.onnx'); g=m.graph; add=[]; keep=[]
for t in g.initializer:
    a=h.to_array(t)
    if t.data_type==1 and a.size>64:
        n=t.name; keep.append(h.from_array(a.astype(np.float16),n+'_h')); add.append(helper.make_node('Cast',[n+'_h'],[n],to=1,name='c_'+n))
    else: keep.append(t)
del g.initializer[:]; g.initializer.extend(keep); nodes=add+list(g.node); del g.node[:]; g.node.extend(nodes); onnx.checker.check_model(m); onnx.save(m,'voc16.onnx')
import onnxruntime as o,os; print(os.path.getsize('voc16.onnx'))
b=open('jl_0_1.bin','rb').read(); n=np.frombuffer(b[:4],np.int32)[0]; a=np.frombuffer(b[8:],np.float32); fd={'mel':a[:n*128].reshape(1,n,128),'f0':a[n*128:].reshape(1,n)}
A=o.InferenceSession('/tmp/dl/ch/Singers/Chiaki/dsvocoder/chiaki_vocoder_2026.12.2.onnx').run(None,fd)[0]; B=o.InferenceSession('voc16.onnx').run(None,fd)[0]; print('차이 dB',10*np.log10(((A-B)**2).mean()/(A**2).mean()))
