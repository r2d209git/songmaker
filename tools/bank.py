"""악기 소리 묶음 만들기: SoundFont(MIT) → 음마다 따로 렌더 → 한 파일(sprite) MP3 + 위치표.
쓰는 법: python3 bank.py <MuseScore_General_Full.sf2> <출력 폴더>"""
import struct,subprocess,sys,json,os,numpy as np,soundfile as sf
from concurrent.futures import ThreadPoolExecutor
SF,OUT=sys.argv[1],sys.argv[2]; SR=44100; W='/tmp/sf/w'
def vl(n):
    b=[n&127]; n>>=7
    while n: b.insert(0,(n&127)|128); n>>=7
    return bytes(b)
def midi(path,bank,prog,ev,slot):
    """ev: (note,vel,hold초). 한 음당 slot초, 120bpm·960tpq → 1초=1920틱"""
    ch=9 if bank==128 else 0; t=b''
    if bank!=128: t+=b'\0'+bytes([0xB0,0,bank])
    t+=b'\0'+bytes([0xC0|ch,prog]); last=0; L=[]
    for i,(n,v,h) in enumerate(ev):
        a=int((0.5+i*slot)*1920); L+=[(a,0x90|ch,n,v),(a+int(h*1920),0x80|ch,n,0)]
    for a,s,n,v in sorted(L): t+=vl(a-last)+bytes([s,n,v]); last=a
    t+=vl(int(slot*1920))+b'\xff\x2f\0'
    open(path,'wb').write(b'MThd'+struct.pack('>IHHH',6,0,1,960)+b'MTrk'+struct.pack('>I',len(t))+t)
# 이름: (bank,prog,[음],[세기],길이초,꼬리초,mono?,kbps)
R=lambda a,b,s:list(range(a,b+1,s))
I={
 'tine':(0,4,R(40,88,6),[60,112],3.6,.25,1,96),
 'fm':(0,5,R(46,88,6),[60,104],3.2,.25,1,96),
 'finger':(0,33,R(28,56,4),[72,112],2.2,.12,1,80),
 'slap':(0,36,R(28,52,4),[112],1.4,.1,1,80),
 'pop':(0,37,R(40,60,5),[112],1.0,.1,1,80),
 'clean':(0,27,R(48,84,4),[70,110],2.6,.2,1,96),
 'mute':(0,28,R(48,80,4),[80,115],.7,.1,1,96),
 'horns':(0,61,R(52,84,4),[112],1.6,.15,1,96),
 'strings':(0,49,R(55,91,6),[96],4.6,.5,1,96),
 'warm':(0,89,R(48,78,6),[96],4.8,.6,1,80),
}
D={ # 드럼: 이름:(kit,note,[세기],길이초)
 'drA':{'kick':(8,36,[90,120],.6),'snare':(8,38,[35,60,95,124],.7),'side':(0,37,[100],.4),'hat':(0,42,[40,75,110],.3),'ped':(0,44,[90],.25),'open':(0,46,[95],.9),
        'crash':(0,49,[110],2.6),'ride':(0,51,[80],1.6),'tomh':(8,48,[112],.9),'tomm':(8,45,[112],1.0),'toml':(8,41,[112],1.2),'tamb':(0,54,[90],.4),'cab':(0,69,[90],.25)},
 'drB':{'kick':(24,36,[110],.6),'kickw':(0,36,[70,105],.5),'k808':(25,36,[110],1.0),'side':(0,37,[70,110],.4),'clap':(25,39,[115],.5),'snare':(0,38,[40,70,105],.6),
        'hat':(1,42,[35,65,100],.25),'hat8':(25,42,[90],.2),'open':(0,46,[70],.8),'shaker':(0,82,[80],.25),'ride':(0,53,[60],1.6),'crash':(0,57,[85],2.6),'perc':(25,75,[80],.3)}}
def render(name,bank,prog,ev,slot):
    m=f'{W}/{name}.mid'; w=f'{W}/{name}.wav'; midi(m,bank,prog,ev,slot)
    subprocess.run(['fluidsynth','-ni','-q','-R','0','-C','0','-g','0.6','-r',str(SR),'-O','float','-F',w,SF,m],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    x,_=sf.read(w); return x
def cut(x,i,slot,ln,tail,mono):
    a=int((.5+i*slot)*SR); y=x[a:a+int(ln*SR)].copy()
    if mono: y=y.mean(1) if y.ndim>1 else y
    e=abs(y); pk=e.max(); on=int(np.argmax(e>pk*.02)); on=max(0,on-int(.002*SR)); y=y[on:]
    f=np.hanning(88)[:44]; y[:44]*=f; k=int(tail*SR); y[-k:]*=np.cos(np.linspace(0,np.pi/2,k))**2
    # 사실상 조용해진 꼬리는 버린다
    r=np.sqrt(np.convolve(y**2,np.ones(2048)/2048,'same')); q=np.nonzero(r>r.max()*10**(-58/20))[0]
    if len(q) and q[-1]+2048<len(y): y=y[:q[-1]+2048]; y[-1024:]*=np.linspace(1,0,1024)
    return y
def attack(y):
    e=np.sqrt(np.convolve(y**2,np.ones(66)/66,'same')); n=int(.12*SR); return float(np.argmax(e[:n]>.6*e[:n].max())/SR)
def cents(y,n):
    f=440*2**((n-69)/12); y=y[int(.1*SR):int(.1*SR)+32768]
    if len(y)<6000: return 0
    N=1<<19; S=abs(np.fft.rfft(y*np.hanning(len(y)),N)); b=[]
    for h in (1,2,3,4):
        lo,hi=[int(f*h*2**(c/12)*N/SR) for c in(-.6,.6)]; k=lo+np.argmax(S[lo:hi]); b.append((S[k],k*SR/N/h))
    return float(1200*np.log2(max(b)[1]/f))
def sprite(name,parts,kbps,tune=False):
    """맨 앞 0.1초에 기준 딸깍(표본 40개) → 풀었을 때 MP3 밀림을 잰다.
    조각마다 크기를 꽉 채우고 원래 크기 비율(g), 때리는 데 걸리는 시간(at), 음정 오차(센트)를 표에 남긴다"""
    gap=int(.06*SR); head=np.zeros(int(.25*SR)); c=int(.1*SR); head[c:c+40]=.9
    out=[head]; pos=len(head); tab=[]; top=max(abs(p[1]).max() for p in parts)
    for k,y in parts:
        pk=abs(y).max(); ct=cents(y,k[0]) if tune else 0
        tab.append([*k,round((pos-c)/SR,5),round(len(y)/SR,4),round(pk/top,4),round(attack(y),4),round(ct,1) if abs(ct)>=3 else 0])
        out+=[y/pk*.89,np.zeros(gap)]; pos+=len(y)+gap
    w=f'{W}/{name}_s.wav'; sf.write(w,np.concatenate(out),SR,subtype='PCM_16')
    subprocess.run(['lame','--quiet','-m','m','-b',str(kbps),'-q','0',w,f'{OUT}/{name}.mp3'],check=True)
    return dict(file=name+'.mp3',t=tab,sec=round(pos/SR,1))
def poly():
    """직접 합성한 신스 브라스: 살짝 어긋난 톱니파 셋 + 빠르게 열렸다 닫히는 필터"""
    rng=np.random.default_rng(3); parts=[]
    for n in R(48,84,4):
        L=int(2.2*SR); t=np.arange(L)/SR; f=440*2**((n-69)/12); fc=500+4200*np.minimum(1,t/.018)*(.35+.65*np.exp(-t/.28))
        y=np.zeros(L)
        for d in(-7,0,8):
            ph=rng.random(); g=f*2**(d/1200)*(1+.0009*np.sin(2*np.pi*(4.7+d/20)*t)); p=2*np.pi*(np.cumsum(g)/SR+ph)
            for h in range(1,int(min(9000,SR/2.3)/f)+1): y+=np.sin(h*p)/h/np.sqrt(1+(h*f/fc)**6)
        y*=np.minimum(1,t/.006); k=int(.15*SR); y[-k:]*=np.cos(np.linspace(0,np.pi/2,k))**2; parts.append(((n,105),y))
    return 'poly',sprite('poly',parts,96)
def snap():
    rng=np.random.default_rng(5); L=int(.22*SR); t=np.arange(L)/SR; y=np.zeros(L)
    for a,g in((0,.35),(.011,1)):
        i=int(a*SR); u=t[:L-i]; y[i:]+=g*sum(A*np.sin(2*np.pi*F*u+rng.random()*6)*np.exp(-u/D) for F,A,D in((1750,1,.012),(2480,.8,.010),(3900,.5,.006),(1130,.35,.014)))
        y[i:]+=g*.5*np.convolve(rng.normal(0,1,L-i),[.5,0,-.5],'same')*np.exp(-u/.007)
    return y
def one(name):
    b,p,ns,vs,ln,tl,mo,kb=I[name]; ev=[(n,v,ln) for v in vs for n in ns]; slot=ln+1.6
    x=render(name,b,p,ev,slot); return name,sprite(name,[((n,v),cut(x,i,slot,ln,tl,mo)) for i,(n,v,_) in enumerate(ev)],kb,name in('finger','slap','pop','mute','clean'))
def drum(name):
    parts=[]
    for inst,(kit,n,vs,ln) in D[name].items():
        x=render(f'{name}_{inst}',128,kit,[(n,v,.1) for v in vs],3.2)
        parts+=[((inst,v),cut(x,i,3.2,ln,.06,1)) for i,v in enumerate(vs)]
    if name=='drB': parts.append((('snap',100),snap()))
    return name,sprite(name,parts,128)
os.makedirs(W,exist_ok=True)
with ThreadPoolExecutor(4) as ex: bank=dict([*ex.map(one,I),*ex.map(drum,D),poly()])
js='// tools/bank.py가 만든 위치표: t=[음 또는 이름, 세기, 시작초(기준 딸깍부터), 길이초, 크기 비율, 때리는 시간초, 음정 오차 센트]\n(globalThis.SM??={}).bank='+json.dumps(bank,separators=(',',':'))+';\n'
open(f'{OUT}/bank.js','w').write(js); print({k:v['sec'] for k,v in bank.items()})
