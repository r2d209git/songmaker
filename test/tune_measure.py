# 다듬은 결과를 앱과 다른 방법(WORLD harvest)으로 잰다: 음정 오차, 박자, 크기, 목소리 색 변화
import numpy as np, pyworld as pw, json
SR=48000; L=json.load(open('/tmp/voice/list.json')); D={(r['f'],r['level']):r for r in json.load(open('/tmp/voice/out/rep.json'))}; med=np.median
def f0(x): f,t=pw.harvest(x.astype(np.float64),SR,f0_floor=70,f0_ceil=900); return np.where(f>0,69+12*np.log2(np.maximum(f,1)/440),np.nan)
def notes(m,ns,oc=0):
    e=[];v=[]
    for n in ns:
        a,b=n['t0'],n['t1']; s=m[int((a+.35*(b-a))/.005):int((a+.85*(b-a))/.005)]; s=s[~np.isnan(s)]
        if len(s)>4: e.append(abs(med(s)-n['p'])*100); v.append(np.std((s-np.convolve(np.pad(s,18,"edge"),np.ones(37)/37,"valid"))[4:-4])*100*1.41 if len(s)>60 else np.nan)
    return e,v
def env(x):
    s=np.abs(np.fft.rfft(np.lib.stride_tricks.sliding_window_view(x,2048)[::512]*np.hanning(2048),axis=1))**2; s=s[s.sum(1)>s.sum(1).max()*.05]; b=np.geomspace(150,9000,25)*2048/SR; q=np.array([10*np.log10(s[:,int(b[i]):int(b[i+1])+1].mean()+1e-12) for i in range(24)]); return q-q.mean()
T={}
for h in L:
    raw=np.fromfile(f"/tmp/voice/{h['f']}.f32",np.float32); e0,v0=notes(f0(raw),h['notes']); T.setdefault((h['cond'],'전'),[]).append((e0,v0,0,0))
    for lv in (0,1,2,3):
        y=np.fromfile(f"/tmp/voice/out/{h['f']}_{lv}.f32",np.float32); e,v=notes(f0(y),h['notes']); T.setdefault((h['cond'],lv),[]).append((e,v,np.abs(env(y)-env(raw)).mean(),abs(y).max()))
for c in ('ok','mid','bad','noisy'):
    for k in ('전',0,1,2,3):
        r=T[(c,k)]; e=np.concatenate([q[0] for q in r]); v=np.concatenate([q[1] for q in r]); print(f"{c:6}{str(k):3} 음정 오차 가운데 {med(e):4.0f} 센트, 50센트 넘는 음 {100*np.mean(e>50):3.0f}%  떨림 {np.nanmedian(v):4.0f}  음색 차 {np.mean([q[2] for q in r]):.1f}dB 최고 {max(q[3] for q in r):.2f}")
