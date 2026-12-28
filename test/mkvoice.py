# 시험용 노래: 컴퓨터 한국어 음성(espeak-ng)을 멜로디에 얹고, 일부러 음정·박자를 틀리게 한다. 인자 없이 돌리면 /tmp/voice 에 여러 벌을 만든다
import numpy as np, pyworld as pw, subprocess, soundfile as sf, json, os, sys
import scipy.signal as ss
SR=48000; os.makedirs('/tmp/voice',exist_ok=True); cache={}
def syl(s):
    if s in cache: return cache[s]
    subprocess.run(['espeak-ng','-v','ko','-s','115','-w','/tmp/voice/_s.wav',s],check=True); x,r=sf.read('/tmp/voice/_s.wav'); x=ss.resample_poly(x,SR,r)
    x=np.trim_zeros(np.where(abs(x)<.003,0,x)).astype(np.float64); x=x if len(x)>SR*.1 else np.pad(x,(0,int(SR*.1)))
    f0,t=pw.harvest(x,SR); cache[s]=(f0,pw.cheaptrick(x,f0,t,SR),pw.d4c(x,f0,t,SR)); return cache[s]
def sing(units,bpm,cents=0,late=0,vib=.25,noise=.0015,seed=1,pre=.6,offs=None,scoop=.6,drift=0,sh=0,room=0):
    """units: [글자, 시작칸, 길이칸, MIDI]. 반환: 소리와 정답(음마다 실제로 부른 높이와 시작)"""
    R=np.random.default_rng(seed); g=60/bpm/4; N=int((max(u[1]+u[2] for u in units)*g+pre+.9)*SR); out=np.zeros(N); tr=[]
    for k,(s,a,l,m) in enumerate(units):
        f0,sp,ap=syl(s); d=l*g*(.96 if k+1<len(units) and units[k+1][1]==a+l else .9); st=a*g+pre+sh+R.normal(0,1)*late; dev=(R.normal(0,1)*cents if offs is None else offs[k])/100; n=max(12,int(d/.005))
        v=np.nonzero(f0>0)[0]; on=v[0]*.005 if len(v) else 0; c0=min(on/ .005/len(f0),.4); src=np.interp(np.linspace(0,1,n),[0,min(.3,on/d),.88,1],[0,c0,.82,1])*(len(f0)-1); i=np.round(src).astype(int); t=np.arange(n)*.005
        p=m+dev+vib*np.sin(2*np.pi*5.4*t+R.uniform(0,6))*np.clip((t-.25)/.25,0,1)-scoop*np.exp(-t/.045)+drift/100*t/d+R.normal(0,.03,n).cumsum()*.1
        y=pw.synthesize(np.where(f0[i]>0,440*2**((p-69)/12),0).astype(np.float64),sp[i].copy(order='C'),ap[i].copy(order='C'),SR); lead=min(.3*d,on); q=int((st-lead)*SR); y=y[:N-q]; f=np.ones(len(y)); e=min(len(y),int(.03*SR)); f[-e:]=np.linspace(1,0,e); out[q:q+len(y)]+=y*f; tr.append(dict(p=float(m+dev),s=float(st)))
    out*=.25/np.sqrt((out**2).mean())*.4
    if room: ir=R.normal(0,1,int(.25*SR))*np.exp(-np.arange(int(.25*SR))/SR/.05); ir/=np.sqrt((ir**2).sum()); out+=room*ss.fftconvolve(out,ir)[:N]
    return (out+ss.lfilter([1],[1,-.95],R.normal(0,noise,N))).astype(np.float32),tr
if __name__=='__main__':
    M=json.load(open(os.path.dirname(os.path.abspath(__file__))+'/melodies.json')); W={'city':['한강 다리 위로 불빛이','번지는 이 저녁 바람','창문을 조금 더 열고서'],'rnb':['오늘도 네 생각에 잠겨','늦은 밤 불을 켜 놓은','조용한 방에 나만 남아']}; L=[]
    conds={'ok':dict(cents=20,late=.012),'mid':dict(cents=45,late=.03),'bad':dict(cents=90,late=.055,drift=-40),'noisy':dict(cents=45,late=.03,noise=.006,room=.35)}
    for sg,bpm in(('city',100),('rnb',80)):
        nt=[n for n in M[sg]['notes'] if n[0]<32]; tx=''.join(W[sg][0].split()); units=[[c,*n] for c,n in zip(tx,nt)]
        for c,k in conds.items():
            for seed in range(3):
                x,tr=sing(units,bpm,seed=seed*5+2,**k); f=f'{sg}_{c}_{seed}'; sf.write(f'/tmp/voice/{f}.wav',x,SR,subtype='FLOAT'); x.tofile(f'/tmp/voice/{f}.f32'); g=60/bpm/4
                L.append(dict(f=f,cond=c,song=sg,notes=[dict(t0=u[1]*g+.6,t1=(u[1]+u[2])*g+.6,p=u[3]) for u in units],truth=tr))
    json.dump(L,open('/tmp/voice/list.json','w')); print(len(L),'개')
