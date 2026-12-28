"""진짜 앰프로 친 락 기타. 앰프에 꽂도록 녹음한 줄 하나하나를 화음으로 쌓아(줄마다 조금씩 늦게) 찌그러뜨리는 페달과 앰프, 스피커 모델(nam.py)에 통째로 넣는다.
왼쪽과 오른쪽은 다른 기타, 다른 자리, 다른 앰프로 따로 친 연주다. 표의 음 번호: 파워 코드 = 뿌리음, 장화음 +100, 단화음 +200, 막아 치기 +300, 리드는 음 그대로.
재료: /tmp/gdi(Geoff's Guitar DI v1.0), /tmp/src/fp-direct(FreePats FSBS-direct), /tmp/nam(NAM_models). 쓰는 법: python3 bank4.py [이름...]"""
import sys,os,json,re,glob,subprocess,numpy as np,soundfile as sf,scipy.signal as ss
from functools import lru_cache
from concurrent.futures import ProcessPoolExecutor
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bank2 as B
from nam import Nam
S=48000; SR=44100; G='/tmp/gdi/x/geoffs-guitar-di/Samples/'; FP='/tmp/src/fp-direct/samples/bridge/'; OUT=B.OUT
OPEN=dict(LowE=40,A=45,D=50,G=55,B=59,HighE=64); STR=list(OPEN); FR=(0,1,4,7,10,13,16,19,22)
@lru_cache(None)
def raw(f):
    x,sr=sf.read(f); assert sr==S; x=x-x[:200].mean(); e=abs(x); i=int(np.argmax(e>.06*e[:S].max())); return x[max(0,i-96):i+6*S]
def cents(x,n):
    """0.15초부터 1초쯤까지의 음높이 오차. 낮은 배음 넷으로 잰다"""
    f=440*2**((n-69)/12); y=x[int(.15*S):int(1.05*S)]
    if len(y)<.25*S: y=x[int(.02*S):]
    N=1<<19; Z=abs(np.fft.rfft(y*np.hanning(len(y)),N)); b=[]
    for h in(1,2,3,4):
        lo,hi=[int(f*h*2**(c/12)*N/S) for c in(-.7,.7)]; k=lo+int(np.argmax(Z[lo:hi])); b.append((Z[k],k*S/N/h))
    return 1200*np.log2(max(b)[1]/f)
def to(x,semi,ln,vib=0):
    n=int(ln*S); t=np.arange(n)/S; r=2**(semi/12)*np.ones(n)
    if vib: r=r*2**(vib/1200*np.clip((t-.35)/.4,0,1)*np.sin(2*np.pi*5.4*np.maximum(0,t-.35))*1.0)
    p=np.cumsum(r)-r[0]; m=p<len(x)-2; y=np.zeros(n); y[m]=ss_interp(x,p[m]); k=int(.004*S)
    if not m.all(): e=int(m.sum()); y[max(0,e-k):e]*=np.linspace(1,0,min(k,e))
    return y
def ss_interp(x,p):  # 3차 보간
    i=p.astype(int); f=p-i; q=np.pad(x,(1,3)); a,b,c,d=q[i],q[i+1],q[i+2],q[i+3]; return b+.5*f*(c-a+f*(2*a-5*b+4*c-d+f*(3*(b-c)+d-a)))
def geoff(s,n,ln,take='hard',alt=0,vib=0):
    """줄 s에서 음 n. alt=1이면 두 번째로 가까운 자리에서 친 다른 녹음"""
    fr=n-OPEN[s]; F=sorted((q for q in FR if fr==0 or q>0 or alt==0),key=lambda q:(abs(q-fr),q))[alt]; x=raw(f'{G}{s}_f{F:02d}_{take}.flac'); o=OPEN[s]+F; return to(x,n-o-cents(x,o)/100,ln,vib)
FN={}
for f in sorted(glob.glob(FP+'*.wav')):
    m=re.match(r'([A-G]#?\d)_s(\d)_(soft_)?(\d+)\.wav',os.path.basename(f))
    if m: FN.setdefault((int(m[2]),bool(m[3])),[]).append((B.note(m[1]),f))
def fsbs(s,n,ln,rr=0,soft=False):
    k=STR.index(s)+1; L=[(q,f,j) for j in range(1,7) if abs(j-k)<2 for q,f in FN.get((j,soft),[])]; q0=min(L,key=lambda q:abs(q[0]-n)+.6*abs(q[2]-k)); same=[q for q in L if q[0]==q0[0] and q[2]==q0[2]]; o,f,_=same[rr%len(same)]; x=raw(f); return to(x,n-o-cents(x,o)/100,ln)
def shape(r,kind):
    """(줄, 음) 낮은 줄부터. 뿌리음이 A 위면 A줄 모양으로 잡는다"""
    low=r<45; st=STR[0 if low else 1:]
    if kind=='p': iv=[0,7,12]
    elif low: iv=[0,7,12,16 if kind=='M' else 15,19,24]
    else: iv=[0,7,12,16 if kind=='M' else 15,19]
    return [(s,r+i) for s,i in zip(st,iv)]
def strum(notes,play,ln,gap,rng):
    """줄을 차례로 긁는다. 아래 줄이 가장 세고 가는 줄은 조금 약하다"""
    y=np.zeros(int(ln*S)); t=0
    for j,(s,n) in enumerate(notes):
        x=play(s,n,ln,j); i=int(t*S); y[i:]+=x[:len(y)-i]*(1-.05*j)*(1+rng.normal()*.05); t+=gap*(1+rng.normal()*.15)
    return y
N='/tmp/nam/Phillipe_P_'; M=lru_cache(None)(lambda k:Nam(glob.glob(glob.escape(N)+k+'*.nam')[0]))
def rig(x,pedal,pg,amp,ag,lo=0):
    if lo: x=ss.lfilter(*ss.butter(1,lo/(S/2),'high'),x)
    if pedal: x=M(pedal)(x*pg)
    return M(amp)(x*ag)
RIG={ # 이름: [왼쪽, 오른쪽] (페달, 페달로 넣는 크기, 앰프, 앰프로 넣는 크기)
 'rwall':[('Maxon',.22,'JVM-OD2-RD-NoDrive-Cab',.22),('BOSS',.22,'Bug1990-Lead-NoDrive-Cab',.16)],
 'rheavy':[('MXR',.6,'Bugera6262-Lead-NoDrive-Cab',1.),('MXR',.6,'Bugera6262-Lead-NoDrive-Cab',1.)],
 'rcrunch':[(None,1,'Bug333-Crunch-NoDrive-Cab',.05),(None,1,'Bug6262-Crunch-NoDrive-Cab',.03)],
 'rlead':[('Maxon',.7,'JVM-OD2-RD-NoDrive-Cab',.8)]}
def finish(y,ln,tail):
    y=ss.lfilter(*ss.butter(2,75/(S/2),'high'),y); y=ss.resample_poly(y,147,160)[:int(ln*SR)]; k=int(tail*SR); y[-k:]*=np.cos(np.linspace(0,np.pi/2,k))**2; y[:30]*=np.linspace(0,1,30); return y
def make(name,side):
    rng=np.random.default_rng([side,len(name),ord(name[1])]); R=RIG[name][side]; P=[]; other=side==1
    # 왼쪽은 험버커, 오른쪽은 다른 기타(묵직한 소리는 같은 험버커의 다른 자리). 화음은 들어가는 세기를 하나로 맞춘다
    def note(s,n,ln,j): return fsbs(s,n,ln,j) if other and name!='rheavy' else geoff(s,n,ln,'hard',1 if other else 0)
    lvl=lambda x:x/np.sqrt(np.mean(x[:int(.25*S)]**2))*.16
    def chord(r,kind,ln,gap): return finish(rig(lvl(strum(shape(r,kind),note,ln+.05,gap,rng)),*R),ln,.35)
    st={'rwall':1,'rheavy':2,'rcrunch':2}[name]
    if name=='rcrunch':
        for k,o in(('M',100),('m',200)): P+=[(r+o,112,chord(r,k,3.2,.005)) for r in range(40,52,2)]
        P+=[(r,112,chord(r,'p',3.2,.006)) for r in range(40,52,3)]
    else: P+=[(r,112,chord(r,'p',3.4,.0045)) for r in range(40,52,st)]
    ref=np.sqrt(np.mean(np.concatenate([p[2][:SR] for p in P])**2)); P=[(k,v,y*ref/np.sqrt(np.mean(y[:SR]**2))) for k,v,y in P]
    for r in range(40,52,st):  # 손바닥으로 막은 두 줄. 세기는 줄에서 난 그대로 둬서 앰프가 덜 찌그러지게 한다
        for take,v in(('hard',118),('med',88)): P.append((r+300,v,finish(rig(strum(shape(r,'p')[:2],lambda s,n,ln,j:geoff(s,n,ln,'mute_'+take,1 if other else 0),.75,.003,rng)*(.9 if take=='hard' else 1.1),*R),.6,.2)))
    return P
def lead():
    P=[]
    for n in range(57,89,2):
        s='D' if n<62 else 'G' if n<68 else 'B' if n<75 else 'HighE'; x=geoff(s,n,3.05,'hard',0,16 if n<76 else 13); x=x/np.sqrt(np.mean(x[:int(.25*S)]**2))*.16; y=finish(rig(x,*RIG['rlead'][0],150),3.0,.5); P.append((n,112,y/np.sqrt(np.mean(y[:SR]**2))*.1))
    return P
def pack(name,P,kbps=128):
    """크기를 하나하나 맞추지 않고 전체를 한 번에 맞춘다. 막아 친 소리의 타고난 크기를 지키려고"""
    g=.93/np.percentile([abs(p[2]).max() for p in P],90); gap=int(.05*SR); head=np.zeros(int(.25*SR)); c=int(.1*SR); head[c:c+40]=.9; o=[head]; pos=len(head); T=[]
    for k,v,y in P: y=np.clip(y*g,-.97,.97); T.append([k,v,round((pos-c)/SR,5),round(len(y)/SR,4),1,.008 if k in range(100,300) else .003,0]); o+=[y,np.zeros(gap)]; pos+=len(y)+gap
    w=B.W+name+'.wav'; sf.write(w,np.concatenate(o),SR,subtype='PCM_16'); subprocess.run(['ffmpeg','-y','-loglevel','error','-i',w,'-c:a','libmp3lame','-b:a',f'{kbps}k',OUT+name+'.mp3'],check=True); return dict(file=name+'.mp3',t=T,sec=round(pos/SR,1))
JOB={**{n+'LR'[i]:(lambda n=n,i=i:make(n,i)) for n in('rwall','rheavy','rcrunch') for i in(0,1)},'rlead':lead}
def job(n):
    try: return n,pack(n,JOB[n]())
    except Exception: import traceback; return n,traceback.format_exc()[-900:]
if __name__=='__main__':
    p=OUT+'bank4.json'; T=json.load(open(p)) if os.path.exists(p) else {}
    with ProcessPoolExecutor(4) as ex:
        for n,r in ex.map(job,sys.argv[1:] or JOB):
            if isinstance(r,str): print('실패',n,r); continue
            T[n]=r; print(n,r['sec'],'초',len(r['t']),'조각',os.path.getsize(OUT+n+'.mp3')//1024,'KB',flush=True)
    json.dump(T,open(p,'w')); open(OUT+'bank4.js','w').write('// tools/bank4.py가 만든 위치표\nObject.assign(SM.bank,'+json.dumps(T,separators=(',',':'))+');\n')
