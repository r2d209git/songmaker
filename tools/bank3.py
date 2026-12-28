"""락, 팝, 댄스용 소리 묶음. 공개 녹음(CC0, repos.txt)은 bank2.py의 함수로 고르고, 신시사이저 소리는 여기서 계산해 만든다. 표는 sounds/bank3.js.
쓰는 법: python3 bank3.py [이름...]"""
import sys,os,json,subprocess,numpy as np,scipy.signal as ss
from concurrent.futures import ProcessPoolExecutor
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bank2 as B
SR=B.SR; SRC=B.SRC; K=SRC+B.S+'karoryfer.'; run0=subprocess.run
def enc(a,**k):  # lame이 없으면 ffmpeg의 libmp3lame으로
    return run0(['ffmpeg','-y','-loglevel','error','-i',a[-2],'-c:a','libmp3lame','-b:a',a[a.index('-b')+1]+'k',a[-1]],check=True)
B.subprocess.run=enc
rng=np.random.default_rng(7)
# ── 실제 녹음 ──
def egtr(): return B.tuned('egtr',B.files(K[len(SRC):]+'emilyguitar/notes',r'^(?P<n>[a-g]b?\d)_(?P<v>f)_rr[123]'),B.R(40,88,3),{'f':112},3.0,.25,128,rr=2,win=.3)
def pmute():
    """손바닥으로 막은 소리: 같은 기타 녹음의 높은 배음일수록 빨리 줄어들게 한다"""
    P=[]
    for f,g in B.files(K[len(SRC):]+'emilyguitar/notes',r'^(?P<n>[a-g]b?\d)_(?P<v>f)_rr[123]'):
        n=B.note(g['n'])
        if not 36<=n<=58: continue
        x=B.trim(B.load(f),.7,.05); fr,t,Z=ss.stft(x,SR,nperseg=1024,noverlap=896); t60=np.clip(.42*(fr/110+.3)**-.62,.05,.55)[:,None]
        y=ss.istft(Z*10**(-3*np.maximum(0,t-.012)/t60),SR,nperseg=1024,noverlap=896)[1][:len(x)]; P.append((n,110,B.trim(y,.5,.06)))
    return 'pmute',B.sprite('pmute',sorted(P,key=lambda p:p[0]),112,win=.12)
def pbass(): return B.tuned('pbass',B.files(K[len(SRC):]+'pastabass/samples/linguine',r'^(?P<n>[a-g]b?\d)_vl(?P<v>3)_rr[12]'),B.R(28,54,3),{'3':112},2.0,.12,112,rr=2,win=.25)
def rock():
    b=K+'big-rusty-drums/Samples/'; f=lambda d,n,m:[(f'{b}{d}/{q}/{n}.flac',g) for q,g in m if os.path.exists(f'{b}{d}/{q}/{n}.flac')]; L=[]
    KM=[('kick',1),('oh',.5)]; SM=[('top',.9),('btm',.45),('oh',.9)]; C=[('cl',.6),('oh',.9)]
    for r in(1,2): L+=[('kick',v,f('kick_24/kick',f'k_vl{q}_rr{r}',KM),.6) for q,v in((9,85),(13,118))]
    for r in(1,2): L+=[('snare',v,f('snare_14/center',f'sn_center_vl{q}_rr{r}',SM),.7) for q,v in((2,32),(5,66),(8,96),(10,120))]
    L+=[('side',100,f('snare_14/sidestick',n[:-5],SM),.4) for n in sorted(os.listdir(b+'snare_14/sidestick/top')) if n.endswith('.flac')][-2:]
    for r in(1,2,3): L+=[('hat',v,f('hihat_14/tc',f'ht_tc_vl{q}_rr{r}',C),.3) for q,v in((4,60),(7,105))]
    for r in(1,2): L+=[('wash',100,f('hihat_14/ho',f'ht_ho_vl4_rr{r}',C),.9),('open',100,f('hihat_14/open',f'ht_open_vl5_rr{r}',C),1.1),('crash',112,f('crash_17/cr',f'cr_vl5_rr{r}',C),3.2),('ride',95,f('ride_22/rd',f'rd_vl7_rr{r}',C),1.6)]
    for k,d in(('tomh','tom_14'),('tomm','tom_15'),('toml','tom_18')):
        F=sorted({n[:-5] for n in os.listdir(f'{b}{d}/center/oh') if n.endswith('.flac')},key=lambda n:int(B.re.search(r'vl(\d+)',n)[1])); L+=[(k,112,f(f'{d}/center',n,C),1.3) for n in F[-2:]]
    return B.hits('kitB',L+[p for p in B.PERC if p[0]!='shaker'],144,mono=False)
def popkit():
    s=B.studio.__globals__['SRC']+B.S+'SMDrums/Samples/SMDrum Stereo (Samples)/'; import glob
    def lv(d,q,r): F=sorted(glob.glob(glob.escape(f'{s}{d}/RR{r}')+'/*.wav'),key=lambda f:abs(B.sf.read(f)[0]).max()); return F[min(len(F)-1,int(q*len(F)))]
    P=[]
    for r in(1,2):
        k=B.load(lv('Kik_Stereo',.9,r),False); k=k[:int(.45*SR)]/abs(k).max(); sub=kick(.32,58,.05,.0)[:len(k)]; k[:len(sub)]+=sub[:,None]*.8; k=np.tanh(k*1.3); P.append(('kick',112,B.trim(k,.38,.08)))
        for q,v in((.35,60),(.85,115)):
            a=B.load(lv('Snare65_Reg_Stereo',q,r),False); a=a[:int(.4*SR)]/abs(a).max(); c=B.load(B.vc('Claps',f'Clap_rr{r}'),False); c=c[:int(.35*SR)]/abs(c).max(); i=int(np.argmax(abs(c).max(1)>.3)); j=int(np.argmax(abs(a).max(1)>.3)); c=c[max(0,i-j):]; n=min(len(a),len(c)); a[:n]+=c[:n]*(.75 if v>100 else .3); P.append(('snare',v,B.trim(np.tanh(a*1.2),.34,.08)))
    D=B.DM; H=lambda f:B.load(D+f,False)
    P+=[('hat',v,B.trim(H(f),.14,.05)) for v,f in((60,'LM-2/hhclosed-short.ogg'),(105,'LM-2/hhclosed.ogg'))]+[('open',95,B.trim(H('LM-2/hhopen.ogg'),.45,.1)),('crash',110,B.trim(H('LM-2/crash.ogg'),2.4,.4)),('side',100,B.trim(H('LM-2/stick-m.ogg'),.25,.05)),('tomh',110,B.trim(H('LM-2/tom-hh.ogg'),.6,.1)),('tomm',110,B.trim(H('LM-2/tom-m.ogg'),.7,.1)),('toml',110,B.trim(H('LM-2/tom-ll.ogg'),.8,.1))]
    P+=[(k,v,B.trim(B.load(f,False),l,.08)) for k,v,f,l in B.PERC]
    return 'kitP',B.sprite('kitP',P,128)
# ── 계산으로 만드는 소리 ──
def kick(L,f,tau,click=.5,f1=190):
    t=np.arange(int(L*SR))/SR; ph=2*np.pi*np.cumsum(f+(f1-f)*np.exp(-t/.018)+34*np.exp(-t/.07))/SR; y=np.sin(ph)*np.exp(-np.maximum(0,t-.05)/tau/2.2)*np.minimum(1,(L-t)/.04)
    c=rng.standard_normal(len(t))*np.exp(-t/.0022); c=ss.lfilter(*ss.butter(2,[1800/(SR/2),9000/(SR/2)],'band'),c); return y+click*c/abs(c).max()
def clap(k=0):
    t=np.arange(int(.42*SR))/SR; e=sum(np.where(t>=d,np.exp(-(t-d)/.0045),0) for d in(0,.0105+k*.0006,.0212)); e=e+np.where(t>=.031,np.exp(-(t-.031)/.062),0)*.85
    o=[]
    for c in(0,1): n=rng.standard_normal(len(t)); o.append((ss.lfilter(*ss.butter(2,[900/(SR/2),2700/(SR/2)],'band'),n)+.35*ss.lfilter(*ss.butter(2,3500/(SR/2),'high'),n))*e)
    y=np.stack(o,1); return y*.5+y.mean(1,keepdims=True)*.6
def dance():
    D=B.DM; H=lambda f:B.load(D+f,False); s2=lambda x:np.repeat(x[:,None],2,1); P=[('kick',v,s2(np.tanh(kick(.42,50,.16,c)*g)/np.tanh(g))) for v,c,g in((80,.25,1.2),(118,.6,1.9))]+[('clap',110,clap(k)) for k in range(3)]
    t=np.arange(int(.3*SR))/SR; sn=(np.sin(2*np.pi*np.cumsum(190+90*np.exp(-t/.012))/SR)*np.exp(-t/.05)*.8)[:,None]+np.stack([ss.lfilter(*ss.butter(2,1500/(SR/2),'high'),rng.standard_normal(len(t)))*np.exp(-t/.07)*.45 for _ in(0,1)],1)
    P+=[('snare',v,np.tanh(sn*g)) for v,g in((70,.8),(116,1.6))]+[('hat',v,B.trim(H(f),.12,.05)) for v,f in((60,'MFB-512/hihat-closed.ogg'),(105,'TR-808/hihat-close/ch.ogg'))]+[('open',95,B.trim(H('MFB-512/hihat-open.ogg'),.32,.09)),('ride',90,B.trim(H('LM-2/ride.ogg'),.9,.2)),('crash',105,B.trim(H('MFB-512/cymbal.ogg'),2.4,.5)),('side',100,B.trim(H('TR-808/rimshot/rs.ogg'),.2,.05)),('tomh',110,B.trim(H('TR-808/tom-hi/ht50.ogg'),.5,.1)),('tomm',110,B.trim(H('TR-808/mid-tom/mt50.ogg'),.5,.1)),('toml',110,B.trim(H('TR-808/tom-low/lt50.ogg'),.6,.1))]
    P+=[(k,v,B.trim(B.load(f,False),l,.08)) for k,v,f,l in B.PERC if k!='clap']
    return 'kitD',B.sprite('kitD',P,128)
hz=lambda n:440*2**((n-69)/12)
def saws(n,L,det,wid,shape,vib=0):
    """배음을 하나씩 더한 톱니파 여러 줄기. shape(배음 주파수, 시간)이 그때의 크기"""
    t=np.arange(int(L*SR))/SR; o=np.zeros((len(t),2)); g=t[::64]
    for d,p in zip(det,wid):
        f=hz(n)*2**(d/1200); a=rng.uniform(0,2*np.pi)
        for h in range(1,int(min(15500/f,90))+1):
            e=np.interp(t,g,shape(f*h,g))/h; y=np.sin(2*np.pi*f*h*t+a*h)*e; o[:,0]+=y*np.cos((p+1)*np.pi/4); o[:,1]+=y*np.sin((p+1)*np.pi/4)
    return o
def env(y,a,r):
    t=np.arange(len(y))/SR; return y*(np.minimum(1,t/a)*np.minimum(1,(t[-1]-t)/r))[:,None]
lp=lambda f,c,q=2:1/np.sqrt(1+(f/c)**(2*q))
def ssaw(): return 'ssaw',B.sprite('ssaw',[(n,100,env(saws(n,2.2,[-22,-13,-5,0,6,14,21],[-.9,.7,-.4,0,.45,-.65,.9],lambda f,t:lp(f,5200+3800*np.exp(-t/.12))*np.ones_like(t)),.004,.12)) for n in range(48,88,4)],144,win=.5)
def pluck(): return 'pluck',B.sprite('pluck',[(n,100,env(saws(n,.8,[-7,7],[-.5,.5],lambda f,t:lp(f,700+7000*np.exp(-t/.055))*np.exp(-t/.26)),.002,.1)) for n in range(55,92,4)],112,win=.2)
def hook():
    """사람 목소리의 '아'에 가까운 울림을 입힌 신스"""
    F=((760,1.,110),(1180,.75,130),(2650,.42,220),(3500,.25,300)); P=[]
    for n in range(57,88,3):
        k=2**((n-69)/12*.12); s=lambda f,t:(sum(g/(1+((f-c*k)/w)**2) for c,g,w in F)+.05)*(f/300)**.35*np.ones_like(t); y=saws(n,1.8,[-6,0,7],[-.35,0,.35],s); t=np.arange(len(y))/SR; w=.0009*np.exp(-t/.03)*0+.0; P.append((n,100,env(y,.012,.12)))
    return 'hook',B.sprite('hook',P,112,win=.5)
ALL=dict(egtr=egtr,pmute=pmute,pbass=pbass,kitB=rock,kitP=popkit,kitD=dance,ssaw=ssaw,pluck=pluck,hook=hook)
def job(n):
    try: return ALL[n]()
    except Exception: import traceback; return n,traceback.format_exc()[-500:]
if __name__=='__main__':
    p=B.OUT+'bank3.json'; T=json.load(open(p)) if os.path.exists(p) else {}
    with ProcessPoolExecutor(4) as ex:
        for n,r in ex.map(job,sys.argv[1:] or ALL):
            if isinstance(r,str): print('실패',n,r); continue
            if n in('ssaw','pluck','hook'): [q.__setitem__(6,0) for q in r['t']]  # 합성음은 정확하므로 잰 오차를 지운다
            T[n]=r; print(n,r['sec'],'초',len(r['t']),'조각',os.path.getsize(B.OUT+n+'.mp3')//1024,'KB')
    json.dump(T,open(p,'w')); open(B.OUT+'bank3.js','w').write('// tools/bank3.py가 만든 위치표\nObject.assign(SM.bank,'+json.dumps(T,separators=(',',':'))+');\n')
