"""요즘 유행하는 장르(하우스, UK 개러지, 테크노, 드럼앤베이스, 아마피아노, 브라질 펑크, 레이지 힙합)용 소리 묶음.
실제 녹음은 VCSL(CC0), SM Drums(공개), smpldsnds/drum-machines에서 고르고 나머지는 여기서 계산해 만든다. 표는 sounds/bank5.js.
쓰는 법: python3 bank5.py [이름...]"""
import sys,os,json,numpy as np,scipy.signal as ss,glob
from concurrent.futures import ProcessPoolExecutor
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bank2 as B, bank3 as T
SR=B.SR; VC=B.SRC+B.V; hz=T.hz; saws=T.saws; env=T.env; lp=T.lp; DM=B.DM
rng=np.random.default_rng(11); T.rng=np.random.default_rng(12)
tt=lambda L:np.arange(int(L*SR))/SR
st2=lambda x:x if x.ndim>1 else np.repeat(x[:,None],2,1)
def filt(x,lo=None,hi=None,o=2):
    if lo: x=ss.lfilter(*ss.butter(o,lo/(SR/2),'high'),x,axis=0)
    if hi: x=ss.lfilter(*ss.butter(o,hi/(SR/2),'low'),x,axis=0)
    return x
def peak(x,f,g,q=1.):
    A=10**(g/40); w=2*np.pi*f/SR; a=np.sin(w)/2/q; b=[1+a*A,-2*np.cos(w),1-a*A]; c=[1+a/A,-2*np.cos(w),1-a/A]; return ss.lfilter(np.array(b)/c[0],np.array(c)/c[0],x,axis=0)
norm=lambda x:x/abs(x).max()
def fade(x,r=.01): n=min(len(x),int(r*SR)); x=x.copy(); w=np.linspace(1,0,n); x[-n:]*=w if x.ndim==1 else w[:,None]; return x
def nz(L,w=1.): n=int(L*SR); m=rng.standard_normal(n); return np.stack([m*(1-w)+rng.standard_normal(n)*w for _ in(0,1)],1)
E_=lambda t,k:np.exp(-t/k)[:,None]
# ── 북 ──
def metal(L,tau,f=1.,bright=7000):
    """금속 하이햇: 여섯 개의 네모파와 잡음"""
    t=tt(L); q=sum(np.sign(np.sin(2*np.pi*h*f*t+i)) for i,h in enumerate((2051,3075,3697,4438,5400,6650))); x=st2(q/6)*.7+nz(L,.6)*.55; return fade(norm(filt(x,bright,None,3)*E_(t,tau)))
def kick9(L=.36,f=50,tau=.13,click=.4,drive=1.6,f1=240): return fade(np.tanh(T.kick(L,f,tau,click,f1)*drive)/np.tanh(drive))
def snare(L=.26,f=195,body=.7,tau=.075,hp=1400,drive=1.4,w=.5):
    t=tt(L); s=np.sin(2*np.pi*np.cumsum(f+f*.6*np.exp(-t/.01))/SR)*np.exp(-t/.045)*body; return fade(np.tanh((st2(s)+filt(nz(L,w),hp,None)*E_(t,tau)*.55)*drive))
def rim(f=1720,L=.09): t=tt(L); return fade(norm((np.sin(2*np.pi*f*t)+.7*np.sin(2*np.pi*f*.62*t))*np.exp(-t/.009)+.3*rng.standard_normal(len(t))*np.exp(-t/.002)))
H=lambda f:B.load(DM+f,False)
M=lambda *p:glob.glob(VC+'/'.join(glob.escape(x) if '*' not in x else x for x in p))
def rec(f,L=.4,tail=.08): return B.trim(B.load(f,False),L,tail)
def perc(kinds):
    P=[]; m='Membranophones/Struck Membranophones/'; i='Idiophones/Struck Idiophones/'
    if 'conga' in kinds:
        for n,q in(('congah','Quinto_HitN_v3_rr*'),('congal','Tumba_HitN_v3_rr*')): P+=[(n,100,rec(f,.45)) for f in sorted(M(m+'Conga',q+'_Sum.wav'))[:2]]
    if 'wood' in kinds: P+=[('wood',100,rec(f,.2,.05)) for f in sorted(M(i+'Woodblock','wood_click_f_rr*.wav'))[:2]]
    if 'agogo' in kinds: P+=[(n,100,rec(sorted(M(i+'Agogo Bells',q+'_v2_rr1_Mid.wav'))[0],.4)) for n,q in(('bellh','Agogo_High'),('belll','Agogo_Low'))]
    if 'shaker' in kinds: P+=[p for p in((k,v,B.trim(B.load(f,False),l,.06)) for k,v,f,l in B.PERC) if p[0]=='shaker']
    if 'tamb' in kinds: P+=[p for p in((k,v,B.trim(B.load(f,False),l,.08)) for k,v,f,l in B.PERC) if p[0]=='tamb']
    return P
TOM=lambda:[('tomh',110,B.trim(H('TR-808/tom-hi/ht50.ogg'),.4,.1)),('tomm',110,B.trim(H('TR-808/mid-tom/mt50.ogg'),.4,.1)),('toml',110,B.trim(H('TR-808/tom-low/lt50.ogg'),.5,.1))]
CR=lambda L=2.:[('crash',105,B.trim(H('MFB-512/cymbal.ogg'),L,.5))]
def kitU():
    """개러지: 짧은 킥, 박수와 림을 겹친 딱딱한 스네어"""
    P=[('kick',v,kick9(.24,56,.055,c,d)) for v,c,d in((80,.3,1.3),(118,.6,2.))]
    for v,d in((60,.8),(115,1.8)):
        for r in(0,1): s=snare(.22,225,.6,.05,1800,d); c=T.clap(r)[:len(s)]; s[:len(c)]+=c*(.5 if v>100 else .12); k=st2(rim(1500)); s[:len(k)]+=k*.35; P.append(('snare',v,fade(norm(s))))
    P+=[('hat',v,metal(.07,k,1.02+r*.01)) for v,k in((60,.012),(105,.02)) for r in(0,1)]+[('open',95,metal(.2,.07)),('ride',90,metal(.5,.2,.8,5000)),('side',100,st2(rim())),('clap',110,T.clap(1))]
    return 'kitU',B.sprite('kitU',P+perc('shaker tamb wood')+TOM()+CR(),128)
def kitH():
    P=[('kick',v,kick9(.38,48,.13,c,d)) for v,c,d in((80,.2,1.2),(118,.4,1.7))]+[('clap',110,T.clap(k)) for k in range(3)]+[('snare',v,snare(.28,185,.6,.08,1200,d)) for v,d in((70,.8),(115,1.5))]
    P+=[('hat',v,metal(.08,k,1+r*.012)) for v,k in((60,.013),(105,.022)) for r in(0,1)]+[('open',95,metal(.34,.13,.98,6500)),('ride',90,metal(.6,.25,.84,4800)),('side',100,st2(rim(1650)))]
    return 'kitH',B.sprite('kitH',P+perc('shaker tamb conga')+TOM()+CR(),128)
def hardkick(L=.36,drive=9,f=47):
    """하드 테크노 킥: 크게 찌그러뜨린 몸통"""
    t=tt(L); ph=2*np.pi*np.cumsum(f+260*np.exp(-t/.012)+62*np.exp(-t/.05))/SR; x=np.sin(ph)*np.exp(-np.maximum(0,t-.06)/.16); y=np.tanh(x*drive+.25)-np.tanh(.25); y=peak(peak(filt(y,None,5200),1100,-5,.8),95,3,1.); y=norm(y)*.85+norm(np.sin(ph)*np.exp(-t/.14))*.5
    c=filt(rng.standard_normal(len(t))*np.exp(-t/.0025),2500); return fade(norm(y+norm(c)*.25)*np.minimum(1,(L-t)/.05))
def kitT():
    P=[('kick',v,hardkick(.36,d)) for v,d in((80,4),(118,10))]+[('clap',110,fade(np.tanh(T.clap(k)*2.6)*.6)) for k in(0,1)]+[('snare',v,snare(.24,210,.5,.07,1500,d)) for v,d in((70,1),(115,3))]
    P+=[('hat',v,metal(.06,k,1.05)) for v,k in((60,.01),(105,.018))]+[('open',95,np.tanh(metal(.26,.1,1.04,6000)*1.8)),('ride',90,metal(.4,.16,.9,5200)),('side',100,np.tanh(st2(rim(1250,.12))*2.5))]
    t=tt(.3); z=np.sin(2*np.pi*640*t+5*np.sin(2*np.pi*911*t)*np.exp(-t/.05))*np.exp(-t/.06); P.append(('wood',100,fade(st2(z))))
    return 'kitT',B.sprite('kitT',P+perc('shaker')+TOM()+CR(),128)
def kitJ():
    """브레이크 비트: 실제 드럼을 빠르게 돌려 높이고 눌러서 단단하게"""
    D=B.SRC+B.S+'SMDrums/Samples/SMDrum Stereo (Samples)/'; Y=B.SRC+B.S+'SMDrums/Samples/SMD Cymbals Stereo (Samples)/'; P=[]
    def lv(d,q,r): F=sorted(glob.glob(glob.escape(f'{d}/RR{r}')+'/*.wav'),key=lambda f:abs(B.sf.read(f)[0]).max()); return F[min(len(F)-1,int(q*len(F)))]
    up=lambda x,a,b:np.stack([ss.resample_poly(x[:,c],b,a) for c in(0,1)],1)
    for r in(1,2):
        for q,v in((.5,75),(.9,115)): k=up(B.load(lv(D+'Kik_Stereo',q,r),False),9,8); k=norm(k[:int(.3*SR)]); s=st2(T.kick(.24,62,.05,.1,200))[:len(k)]; k[:len(s)]+=s*.55; P.append(('kick',v,B.trim(np.tanh(k*1.8),.26,.06)))
        for q,v in((.12,30),(.35,58),(.7,90),(.95,120)):
            x=up(B.load(lv(D+'Snare65_Reg_Stereo',q,r),False),6,5); x=norm(x[:int(.32*SR)]); g=1.2 if v<60 else 2.1; x=peak(peak(np.tanh(x*g),215,3.5 if v>60 else 0,1.2),4800,3,.8)
            if v>100: n=filt(nz(.18,.5),2500)*E_(tt(.18),.04); x[:len(n)]+=norm(n)*.22
            P.append(('snare',v,B.trim(x,.28,.07)))
    for r in(1,2,3): P+=[('hat',v,B.trim(filt(B.load(lv(Y+'Hi-Hat (Samples)/01 Hat Tight 1',q,r),False),500),.12,.04)) for q,v in((.35,55),(.8,105))]
    P+=[('open',95,B.trim(filt(B.load(lv(Y+'Hi-Hat (Samples)/03 Hat, Open',.7,1),False),400),.4,.12)),('side',100,B.trim(B.load(lv(D+'SideStick_Stereo',.7,1),False),.2,.05)),('clap',110,T.clap(0)),('ride',90,metal(.5,.2,.82,4500))]
    return 'kitJ',B.sprite('kitJ',P+perc('shaker')+TOM()+CR(),128)
def kitA():
    P=[('kick',v,kick9(.34,50,.12,c,d,150)) for v,c,d in((80,.06,1.),(115,.14,1.25))]+[('snare',v,snare(.2,240,.45,.05,2200,d)) for v,d in((60,.7),(112,1.2))]+[('clap',110,T.clap(k)*.9) for k in(0,2)]+[('side',100,st2(rim(1560)))]
    P+=[('hat',v,metal(.06,k,1,8000)) for v,k in((60,.01),(105,.017))]+[('open',95,metal(.22,.08,1,7500))]
    return 'kitA',B.sprite('kitA',P+perc('shaker conga wood')+TOM()+CR(),128)
def tum(f,L=.26,d=2.2): t=tt(L); x=np.sin(2*np.pi*np.cumsum(f+f*.9*np.exp(-t/.018))/SR)*np.exp(-t/.075)+filt(rng.standard_normal(len(t)),300,2500)*np.exp(-t/.012)*.35; return fade(st2(np.tanh(x*d)))
def kitF():
    """바일레 펑크: 짧고 찌그러진 킥, 손북 두 높이, 입으로 낸 듯한 소리"""
    P=[('kick',v,np.tanh(kick9(.3,56,.1,c,d,210)*1.6)) for v,c,d in((80,.3,2.),(118,.6,3.6))]+[('congah',100,tum(205)),('congal',100,tum(128,.32))]+[('snare',v,snare(.2,260,.6,.045,1800,d)) for v,d in((70,1.2),(115,2.6))]+[('clap',110,fade(np.tanh(T.clap(k)*2.))) for k in(0,1)]
    t=tt(.13); P.append(('tcha',100,fade(norm(peak(filt(nz(.13,.3),2200,7500),3400,9,1.2)*E_(t,.03)))))
    P+=[('hat',v,metal(.06,k,1.1)) for v,k in((60,.01),(105,.017))]+[('open',95,metal(.2,.07,1.05)),('side',100,st2(rim(1900)))]
    return 'kitF',B.sprite('kitF',P+perc('agogo shaker')+TOM()+CR(),128)
def kitX():
    P=[('kick',v,np.tanh(kick9(.26,54,.075,c,d,260)*1.5)) for v,c,d in((80,.4,1.6),(118,.8,3.))]
    for v,d in((60,.8),(116,1.9)):
        for r in(0,1): s=snare(.24,205,.65,.06,1700,d); c=T.clap(r)[:len(s)]; s[:len(c)]+=c*(.65 if v>100 else .1); P.append(('snare',v,fade(norm(np.tanh(s*1.3)))))
    P+=[('hat',v,metal(.05,k,1.12+r*.02,8000)) for v,k in((55,.008),(105,.014)) for r in(0,1)]+[('open',95,metal(.24,.09,1.1,7000)),('side',100,st2(rim(1800))),('clap',110,T.clap(0)),('wood',100,fade(st2(norm(np.sin(2*np.pi*2480*tt(.12))*np.exp(-tt(.12)/.018)))))]
    return 'kitX',B.sprite('kitX',P+TOM()+CR(2.6),128)
# ── 베이스 ──
def logdrum():
    """로그 드럼: 음이 떨어지며 시작하는 둥근 나무통 울림(주파수 변조)"""
    P=[]
    for n in range(26,60,3):
        t=tt(1.15); f=hz(n)*(1+.55*np.exp(-t/.016)+.05*np.exp(-t/.09)); ph=2*np.pi*np.cumsum(f)/SR; x=np.sin(ph+(2.6*np.exp(-t/.035)+.55*np.exp(-t/.25))*np.sin(ph)); x+=.28*np.sin(2*ph)*np.exp(-t/.11)+.12*np.sin(ph*3.02)*np.exp(-t/.04); x+=filt(rng.standard_normal(len(t)),400,2600)*np.exp(-t/.005)*.4
        y=np.tanh(x*np.exp(-np.maximum(0,t-.03)/.34)*1.9)*np.minimum(1,t/.0015); P.append((n,100,fade(y,.12)))
    return 'logd',B.sprite('logd',P,96,win=.25)
def orgbass():
    """하우스 오르간 베이스: 딱 하고 때리는 배음 뒤에 둥근 몸통"""
    P=[]
    for n in range(28,62,3):
        t=tt(.9); f=hz(n); x=sum(a*np.sin(2*np.pi*f*h*t+p)*np.exp(-t/k) for h,a,k,p in((1,1.,.55,0),(2,.62,.4,.4),(3,.5,.14,.9),(4,.2,.22,.2),(6,.24,.05,1.3),(8,.12,.03,.5))); x+=filt(rng.standard_normal(len(t)),1500,6000)*np.exp(-t/.003)*.15; P.append((n,100,fade(np.tanh(x*1.2)*np.minimum(1,t/.002),.1)))
    return 'orgb',B.sprite('orgb',P,96,win=.25)
def reese():
    """리스 베이스: 어긋난 톱니파가 서로 밀고 당긴다. 아래는 곧은 사인파"""
    P=[]
    for n in range(26,54,4): y=saws(n,3.,[-21,-7,8,19],[0,0,0,0],lambda f,t:lp(f,420+260*np.sin(2*np.pi*.4*t),1.6)*(f>95))[:,0]; t=tt(3.); y=norm(np.tanh(norm(y)*2.2))*.62+.8*np.sin(2*np.pi*hz(n)*t); P.append((n,100,fade(y*np.minimum(1,t/.006),.15)))
    return 'reese',B.sprite('reese',P,112,win=.6)
def warp():
    """개러지의 웅 하고 열렸다 닫히는 베이스"""
    P=[]
    for n in range(26,56,3):
        t=tt(.95); c=lambda t:180+1900*np.exp(-((t-.075)/.055)**2)+520*np.exp(-t/.35); sh=lambda f,t:lp(f,c(t),2.2)*(1+1.8*np.exp(-((f-c(t))/(c(t)*.22+30))**2)); y=saws(n,.95,[-6,6],[0,0],sh)[:,0]; y=np.tanh(norm(y)*2.4)*.7+.55*np.sin(2*np.pi*hz(n)*t)*np.exp(-t/.6); P.append((n,100,fade(y*np.minimum(1,t/.003),.12)))
    return 'warp',B.sprite('warp',P,96,win=.3)
def s808():
    P=[]
    for n in range(24,54,4):
        t=tt(2.6); f=hz(n)*(1+1.6*np.exp(-t/.011)); ph=2*np.pi*np.cumsum(f)/SR; x=np.sin(ph)*np.exp(-t/1.15); y=np.tanh(x*4.5+.18)-np.tanh(.18); y=filt(y,None,2600)+.12*filt(rng.standard_normal(len(t)),1500)*np.exp(-t/.004); P.append((n,100,fade(y*np.minimum(1,t/.001),.2)))
    return 's808',B.sprite('s808',P,104,win=.4)
# ── 화음과 가락 ──
def dstab():
    return 'dstab',B.sprite('dstab',[(n,100,env(np.tanh(saws(n,.85,[-9,0,10],[-.6,.1,.6],lambda f,t:lp(f,600+3600*np.exp(-t/.06),1.6)*np.exp(-t/.24))*1.1),.002,.1)) for n in range(48,84,4)],112,win=.2)
def horg():
    P=[]
    for n in range(48,86,4):
        t=tt(1.5); f=hz(n); o=np.zeros((len(t),2))
        for h,a,k in((.5,.35,9),(1,1,9),(1.5,.3,9),(2,.62,9),(3,.42,.16),(4,.3,9),(6,.2,.07),(8,.16,9)):
            for d,p in((-1.6,-.5),(1.6,.5)): y=a*np.sin(2*np.pi*f*h*2**(d/1200)*t+h)*np.exp(-t/k); o[:,0]+=y*(.5-p*.5); o[:,1]+=y*(.5+p*.5)
        P.append((n,100,env(np.tanh(o*.8),.003,.08)))
    return 'horg',B.sprite('horg',P,112,win=.4)
def rave():
    """레이브 화음 신스: 다섯째와 옥타브를 겹친 두꺼운 톱니파"""
    P=[]
    for n in range(48,84,4): y=saws(n,1.1,[-24,-9,9,24],[-.9,-.3,.3,.9],lambda f,t:lp(f,2600+6500*np.exp(-t/.09))*np.exp(-t/.7))+.5*saws(n+12,1.1,[-14,14],[-.6,.6],lambda f,t:lp(f,3000+5000*np.exp(-t/.07))*np.exp(-t/.4)); P.append((n,100,env(np.tanh(norm(y)*2.2),.002,.1)))
    return 'rave',B.sprite('rave',P,128,win=.3)
def ragep():
    """레이지 신스: 찌그러뜨린 넓은 톱니파"""
    P=[]
    for n in range(50,90,4): y=saws(n,1.5,[-28,-12,0,13,27],[-1,.5,0,-.5,1],lambda f,t:lp(f,3400+5200*np.exp(-t/.16))*np.exp(-t/1.1)); y=np.tanh(norm(y)*4.2); P.append((n,100,env(y*(1+.0*y),.002,.12)))
    return 'ragep',B.sprite('ragep',P,128,win=.4)
def acid():
    """물방울처럼 우는 산성 신스: 울림이 센 필터가 빠르게 닫힌다"""
    P=[]
    for v,top in((60,900),(115,3400)):
        for n in range(40,74,4): c=lambda t:260+top*np.exp(-t/.075); sh=lambda f,t:lp(f,c(t),2.4)*(1+7*np.exp(-((f-c(t))/(c(t)*.09+35))**2)); y=saws(n,.5,[0],[0],sh)[:,0]; P.append((n,v,fade(np.tanh(norm(y)*2.6)*np.minimum(1,tt(.5)/.002),.06)))
    return 'acid',B.sprite('acid',sorted(P,key=lambda p:p[0]),104,win=.2)
def cowb():
    """음이 있는 카우벨"""
    P=[]
    for n in range(57,88,4): t=tt(.7); f=hz(n); x=np.sign(np.sin(2*np.pi*f*t))*.6+np.sign(np.sin(2*np.pi*f*1.4826*t))*.42; x=peak(filt(x,f*.8,9000),f*2.2,5,1.4); P.append((n,100,fade(np.tanh(norm(x)*np.exp(-t/.13)*1.8)*np.minimum(1,t/.001),.05)))
    return 'cowb',B.sprite('cowb',P,96,win=.15)
def bellt():
    P=[]
    for n in range(57,92,4): t=tt(1.7); f=hz(n); x=np.sin(2*np.pi*f*t+2.2*np.exp(-t/.22)*np.sin(2*np.pi*f*3.5*t))*np.exp(-t/.55)+.3*np.sin(2*np.pi*f*2.01*t+1.2*np.sin(2*np.pi*f*7*t)*np.exp(-t/.05))*np.exp(-t/.2); P.append((n,100,fade(x*np.minimum(1,t/.001),.2)))
    return 'bellt',B.sprite('bellt',P,96,win=.3)
VOW=dict(a=((800,1.,110),(1200,.7,120),(2700,.4,200),(3600,.25,300)),o=((420,1.,90),(800,.55,100),(2600,.12,220),(3400,.08,300)),u=((330,1.,80),(720,.3,100),(2400,.06,220),(3300,.04,300)),e=((520,1.,90),(1950,.55,150),(2700,.4,200),(3700,.2,300)))
def voicey(n,L,a,b,t0,tau,det=(-7,0,8),wid=(-.5,0,.5)):
    k=2**((n-67)/12*.14); F=lambda V,f:sum(g/(1+((f-c*k)/w)**2) for c,g,w in V)+.02
    def s(f,t): m=1/(1+np.exp(-(t-t0)/tau)); return (F(VOW[a],f)*(1-m)+F(VOW[b],f)*m)*(f/300)**.3
    return saws(n,L,det,wid,s)
def chop():
    """잘게 자른 목소리 느낌: '우아'로 열리는 짧은 소리"""
    P=[]
    for n in range(57,86,4): y=voicey(n,.75,'u','a',.05,.018); t=tt(.75)[:len(y)]; y=norm(y)+norm(filt(nz(.75,.3),2500,8000)[:len(y)])*(.05*np.exp(-t/.05)+.012)[:,None]; P.append((n,100,env(np.tanh(y*1.3),.006,.12)))
    return 'chop',B.sprite('chop',P,112,win=.25)
def choir():
    """먼 데서 부르는 '우' 소리 패드"""
    P=[]
    for n in range(52,86,5): y=voicey(n,4.2,'u','o',1.8,.6,(-14,-6,0,7,13),(-1,.5,0,-.5,1)); P.append((n,100,env(y,.18,.8)))
    return 'choir',B.sprite('choir',P,104,win=1.5)
def whis():
    """휘파람 같은 리드"""
    P=[]
    for n in range(64,94,4): t=tt(1.5); f=hz(n)*(1-.06*np.exp(-t/.022))*(1+.004*np.sin(2*np.pi*5.6*t)*np.minimum(1,t/.4)); ph=2*np.pi*np.cumsum(f)/SR; x=np.sin(ph)+.16*np.sin(2*ph)+.07*np.sin(3*ph)+filt(rng.standard_normal(len(t)),2000,7000)*.03; P.append((n,100,fade(np.tanh(x*1.4)*np.minimum(1,t/.008),.1)))
    return 'whis',B.sprite('whis',P,96,win=.4)
# ── 실제 녹음 ──
def marim(): return B.tuned('marim',B.files(B.V+'Idiophones/Struck Idiophones/Marimba',r'_(?P<n>[A-G]#?\d)_(?P<v>loud)_01'),B.R(45,90,1),{'loud':110},1.6,.3,104)
def kalim(): return B.tuned('kalim',B.files(B.V+'Idiophones/Plucked Idiophones/Kalimba, Kenya',r'_(?P<n>[A-G]#?\d)_k\d+_(?P<v>vl3)'),B.R(45,86,1),{'vl3':100},1.8,.3,104)
def saxo(): return B.tuned('saxo',B.files(B.V+'Aerophones/Reed Aerophones/Tenor Saxophone/Non-Vibrato',r'_(?P<n>[A-G]#?\d)_(?P<v>vl3)_rr1'),B.R(46,80,3),{'vl3':110},2.2,.2,104,win=.7)
ALL=dict(kitU=kitU,kitH=kitH,kitT=kitT,kitJ=kitJ,kitA=kitA,kitF=kitF,kitX=kitX,logd=logdrum,orgb=orgbass,reese=reese,warp=warp,s808=s808,dstab=dstab,horg=horg,rave=rave,ragep=ragep,acid=acid,cowb=cowb,bellt=bellt,chop=chop,choir=choir,whis=whis,marim=marim,kalim=kalim,saxo=saxo)
REAL={'marim','kalim','saxo'}
def job(n):
    global rng
    rng=np.random.default_rng(sum(map(ord,n))); T.rng=np.random.default_rng(sum(map(ord,n))+1)
    try: return ALL[n]()
    except Exception: import traceback; return n,traceback.format_exc()[-700:]
if __name__=='__main__':
    p=B.OUT+'bank5.json'; J=json.load(open(p)) if os.path.exists(p) else {}
    with ProcessPoolExecutor(4) as ex:
        for n,r in ex.map(job,sys.argv[1:] or ALL):
            if isinstance(r,str): print('실패',n,r); continue
            if n not in REAL: [q.__setitem__(6,0) for q in r['t']]
            J[n]=r; print(n,r['sec'],'초',len(r['t']),'조각',os.path.getsize(B.OUT+n+'.mp3')//1024,'KB',flush=True)
    json.dump(J,open(p,'w')); open(B.OUT+'bank5.js','w').write('// tools/bank5.py가 만든 위치표\nObject.assign(SM.bank,'+json.dumps(J,separators=(',',':'))+');\n')
