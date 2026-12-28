"""새 악기 묶음: 공개 녹음(README의 출처)을 음·세기별로 골라 한 파일(MP3)로 묶는다.
표 형식은 bank.js와 같다: [음 또는 이름, 세기, 시작초, 길이초, 1, 때리는 시간초, 음정 오차 센트]. 같은 음·세기가 여러 개면 번갈아 쓴다.
쓰는 법: python3 bank2.py [이름...]"""
import sys,os,re,json,glob,subprocess,numpy as np,soundfile as sf,scipy.signal as ss
from concurrent.futures import ProcessPoolExecutor
SRC='/tmp/src/'; OUT='/tmp/song-app/sounds/'; W='/tmp/sf/w/'; SR=44100
PC={'c':0,'c#':1,'db':1,'d':2,'d#':3,'eb':3,'e':4,'f':5,'f#':6,'gb':6,'g':7,'g#':8,'ab':8,'a':9,'a#':10,'bb':10,'b':11}
def note(s): m=re.match(r'([A-Ga-g][#b]?)(-?\d)$',s); return PC[m[1].lower()]+12*(int(m[2])+1)
def load(f,mono=True):
    x,sr=sf.read(f,always_2d=True)
    if x.shape[1]>2: x=x[:,:2]
    x=x.mean(1) if mono else (x if x.shape[1]==2 else np.repeat(x,2,1))
    if sr!=SR: g=np.gcd(sr,SR); x=ss.resample_poly(x,SR//g,sr//g,axis=0)
    return x.astype(np.float64)
m1=lambda x:x if x.ndim==1 else x.mean(1)
def f0(x,lo=35,hi=1400):
    """앞부분의 음높이(자기상관)"""
    y=m1(x); a=int(.12*SR); y=y[a:a+int(.35*SR)]
    if len(y)<4000: return None
    y=ss.resample_poly(y,1,4); sr=SR/4; y=y-y.mean(); n=len(y); S=np.fft.rfft(y,4*n); r=np.fft.irfft(abs(S)**2)[:n]; r=r/(np.arange(n,0,-1)); r/=r[0]+1e-12
    a,b=int(sr/hi),min(int(sr/lo),n//2); k=a+np.argmax(r[a:b]); 
    for c in range(a+1,k):  # 한두 옥타브 낮게 잡는 실수 막기
        if r[c]>.93*r[k] and r[c]>r[c-1] and r[c]>=r[c+1]: k=c; break
    p=k+(r[k-1]-r[k+1])/(2*(r[k-1]-2*r[k]+r[k+1])+1e-12); return 69+12*np.log2(sr/p/440) if np.isfinite(p) and p>0 else None
def cents(x,n):
    f=440*2**((n-69)/12); y=m1(x)[int(.1*SR):int(.1*SR)+40000]
    if len(y)<6000: return 0.
    N=1<<19; S=abs(np.fft.rfft(y*np.hanning(len(y)),N)); b=[]
    for h in (1,2,3,4):
        lo,hi=[int(f*h*2**(c/12)*N/SR) for c in(-.6,.6)]; k=lo+np.argmax(S[lo:hi]); b.append((S[k],k*SR/N/h))
    return float(1200*np.log2(max(b)[1]/f))
def trim(x,ln,tail,on=.02,pre=.002):
    e=abs(m1(x)); pk=e[:int(1.5*SR)].max(); i=max(0,int(np.argmax(e>pk*on))-int(pre*SR)); y=x[i:i+int(ln*SR)].copy(); f=np.linspace(0,1,44)
    k=min(int(tail*SR),len(y)); w=np.cos(np.linspace(0,np.pi/2,k))**2
    if y.ndim>1: f=f[:,None]; w=w[:,None]
    y[:44]*=f; y[-k:]*=w; r=np.sqrt(np.convolve(m1(y)**2,np.ones(2048)/2048,'same')); q=np.nonzero(r>r.max()*10**(-56/20))[0]
    if len(q) and q[-1]+2048<len(y): y=y[:q[-1]+2048]; w=np.linspace(1,0,1024); y[-1024:]*=w if y.ndim==1 else w[:,None]
    return y
def attack(y): e=np.sqrt(np.convolve(m1(y)**2,np.ones(66)/66,'same')); n=int(.12*SR); return float(np.argmax(e[:n]>.6*e[:n].max())/SR)
def loud(y,win): s=m1(y)[:int(win*SR)]; return np.sqrt(np.mean(s**2))+1e-9
def sprite(name,parts,kbps,win=.35,keepvel=False):
    """parts: [(음/이름, 세기, 소리)]. 음은 모두 같은 크기(실효값)로 맞춰, 세기는 연주 쪽에서 정하고 여기서는 음색만 담는다"""
    st=any(p[2].ndim>1 for p in parts); parts=[(k,v,y if not st or y.ndim>1 else np.repeat(y[:,None],2,1)) for k,v,y in parts]; Z=lambda n:np.zeros((n,2)) if st else np.zeros(n)
    G=[1/loud(y,win) for _,_,y in parts]; pk=[abs(y).max()*g for (_,_,y),g in zip(parts,G)]
    if isinstance(parts[0][0],str): G=[.89/abs(y).max() for _,_,y in parts]; cap=[1]*len(G)
    else: t=np.percentile(pk,80); G=[g*.89/max(t,p) if p>t else g*.89/t for g,p in zip(G,pk)]
    gap=int(.05*SR); head=Z(int(.25*SR)); c=int(.1*SR); head[c:c+40]=.9; out=[head]; pos=len(head); tab=[]
    for (k,v,y),g in zip(parts,G):
        ct=0 if isinstance(k,str) else cents(y,k); y=np.clip(y*g,-.97,.97); tab.append([k,v,round((pos-c)/SR,5),round(len(y)/SR,4),1,round(attack(y),4),round(ct,1) if abs(ct)>=3 else 0]); out+=[y,Z(gap)]; pos+=len(y)+gap
    w=W+name+'.wav'; sf.write(w,np.concatenate(out),SR,subtype='PCM_16'); subprocess.run(['lame','--quiet','-m','j' if st else 'm','-b',str(kbps),'-q','0',w,OUT+name+'.mp3'],check=True)
    return dict(file=name+'.mp3',t=tab,sec=round(pos/SR,1))
def thin(items,want):
    """items {음:...}에서 want 음들에 가장 가까운 것만"""
    return sorted({min(items,key=lambda n:abs(n-w)) for w in want})
def files(pat,rx):
    out=[]
    for f in sorted(glob.glob(SRC+glob.escape(pat)+'/**/*',recursive=True)):
        m=re.search(rx,os.path.basename(f))
        if m: out.append((f,m.groupdict()))
    return out
def tuned(name,L,want,vels,ln,tail,kbps,mono=True,rr=1,shift=None,win=.35):
    """L: [(파일,{n,v})], vels {이름:세기}. 표기 옥타브가 제각각이라 실제 높이로 확인한다"""
    D={}
    for f,g in L:
        if g['v'] in vels: D.setdefault(note(g['n']),{}).setdefault(vels[g['v']],[]).append(f)
    if shift is None:
        ks=sorted(D); d=[]
        for n in ks[len(ks)//4:3*len(ks)//4+1]: p=f0(load(next(iter(D[n].values()))[0])); p and d.append(round((p-n)/12)*12)
        shift=max(set(d),key=d.count); sys.stderr.write(f'{name} 옥타브 {shift} {d}\n')
    D={n+shift:v for n,v in D.items()}; parts=[]
    for n in thin(D,want):
        for v,fs in sorted(D[n].items()):
            for f in fs[:rr]:
                y=trim(load(f,mono),ln,tail)
                if len(y)>.7*SR and abs(cents(y,n))<25: parts.append((n,v,y))  # 음이 크게 휜 것, 너무 짧은 것은 뺀다
    return name,sprite(name,parts,kbps,win)
R=lambda a,b,s:list(range(a,b+1,s))
S='sfzinstruments__'; V='sgossner__VCSL/'; C='sgossner__VSCO-2-CE/'
def rhodes(): return tuned('rhodes',files(S+'jlearman.jRhodes3d/jRhodes3d-mono',r'__(?P<n>[A-G]#?\d)_(?P<v>\d)\.flac'),[40,45,50,55,59,62,65,71,76,81,86],{'1':35,'2':64,'4':92,'5':120},3.4,.25,104)
def wurli(): return tuned('wurli',files(S+'GregSullivan.E-Pianos/Wurlitzer EP200',r'^(?P<n>[a-g]b?\d)(?P<v>pp|mp|f|ff)\.flac'),R(38,88,1),{'pp':35,'mp':64,'f':92,'ff':120},2.6,.2,96)
def txfm(): return tuned('txfm',files(V+'Electrophones/TX81Z/FM Piano',r'_(?P<n>[A-G]#?\d)_vl(?P<v>\d)'),R(44,88,4),{'1':45,'2':80,'3':116},2.6,.2,96)
def grand(): return tuned('grand',files(S+'SplendidGrandPiano',r'^(?P<v>FF|M[Ff]) (?P<n>[A-G]#?-?\d)\.flac'),[36,43,48,52,56,60,64,68,72,77,82,87],{'FF':112,'MF':60,'Mf':60},3.6,.3,144,mono=False)
def jazz(): return tuned('jbass',files(S+'karoryfer.growlybass/sustain',r'^(?P<n>[a-g]b?\d)_(?P<v>p|ff)_'),R(28,55,3),{'p':60,'ff':112},1.9,.12,96,rr=2,win=.25)
def flat(): return tuned('fbass',files(S+'karoryfer.pastabass/samples/fetuccine',r'^(?P<n>[a-g]b?\d)_vl(?P<v>\d)_'),R(28,52,3),{'1':60,'3':112},2.2,.12,96,rr=2,win=.25)
def upright(): return tuned('ubass',files(C+'Strings/Solo Contrabass/Pizz',r'_(?P<n>[A-G]#?\d)_v(?P<v>1)_'),R(28,52,2),{'1':90},1.8,.15,96,rr=2,win=.25)
def strat():
    L=[(f,dict(n=g['n'],v='s' if g['v'] else 'h')) for f,g in files('freepats__electric-guitar-FSBS-clean/samples/bridge',r'^(?P<n>[A-G]#?\d)_s\d_(?P<v>soft_)?0\d')]
    return tuned('strat',[x for x in L if '/small/' not in x[0]],[45,48,52,55,59,61,64,67,71,72,74,77,80,82,85],{'s':60,'h':110},2.2,.15,104,rr=2,win=.25)
def archtop(): return tuned('agtr',files(S+'karoryfer.shinyguitar/Samples/acoustic',r'^(?P<n>[a-g]b?\d)_vl(?P<v>[14])_'),R(40,86,3),{'1':55,'4':110},2.6,.2,104,rr=2,win=.25)
def vibes(): return tuned('vibes',files(V+'Idiophones/Struck Idiophones/Vibraphone/Soft Mallets',r'_(?P<n>[A-G]#?\d)_v(?P<v>\d)_'),R(53,90,1),{'1':60,'2':110},2.8,.3,96)
def flute(): return tuned('flute',files(C+'Woodwinds/Flute/susvib',r'_(?P<n>[A-G]#?\d)_v?(?P<v>\d)'),R(59,93,3),{'1':90},3.2,.3,96,win=1.2)
def section():
    va=files(C+'Strings/Viola Section/susvib',r'_(?P<n>[A-G]#?\d)_v(?P<v>1)_'); vn=files(C+'Strings/Violin Section/susVib',r'_(?P<n>[A-G]#?\d)_v(?P<v>1)\.'); vc=files(C+'Strings/Cello Section/susvib',r'_(?P<n>[A-G]#?\d)_v(?P<v>1)_')
    P=[]
    for L,ws in((vc,R(43,54,4)),(va,R(56,66,3)),(vn,R(68,92,3))):
        D={note(g['n']):f for f,g in L}; ks=sorted(D); d=[round(((f0(load(D[n])) or n)-n)/12)*12 for n in ks[2:-2]]; sh=max(set(d),key=d.count); sys.stderr.write(f'현 옥타브 {sh} {d}\n'); D={n+sh:f for n,f in D.items()}
        P+=[(n,90,trim(load(D[n],False),4.6,.6,on=.05)) for n in thin(D,ws)]
    return 'vsec',sprite('vsec',sorted(P,key=lambda p:p[0]),128,win=2.)
def brassv():
    P=[]
    for L,ws in((files(C+'Brass/Tenor Trombone/sus',r'_(?P<n>[A-G]#?\d)_v(?P<v>2)_'),R(48,62,3)),(files(C+'Brass/Trumpet/sus',r'_(?P<n>[A-G]#?\d)_v(?P<v>3)_'),R(64,86,3))):
        D={note(g['n']):f for f,g in L}; ks=sorted(D); d=[round((f0(load(D[n]))-n)/12)*12 for n in ks[1:-1]]; sh=max(set(d),key=d.count); sys.stderr.write(f'관 옥타브 {sh} {d}\n'); D={n+sh:f for n,f in D.items()}
        P+=[(n,105,trim(load(D[n]),1.9,.2,on=.05)) for n in thin(D,ws)]
    return 'rbrass',sprite('rbrass',sorted(P,key=lambda p:p[0]),112,win=.8)
# ── 드럼 ── (이름, 세기, 파일 여러 개면 [(파일,크기)] 섞기, 길이)
def hits(name,L,kbps,mono=True):
    P=[]
    for k,v,fs,ln in L:
        fs=fs if isinstance(fs,list) else [(fs,1)]; X=[load(f,mono)*g for f,g in fs]; n=min(map(len,X)); P.append((k,v,trim(sum(x[:n] for x in X),ln,.08,on=.03 if len(fs)==1 else .02)))
    return name,sprite(name,P,kbps)
vc=lambda d,f:SRC+V+'Idiophones/Struck Idiophones/'+d+'/'+f+'.wav'
PERC=[('clap',110,vc('Claps',f'Clap_rr{i}'),.5) for i in(1,2,3)]+[('tamb',90,vc('Tambourine 1',f'Tamb1_Hit_v{i}_rr1_Mid'),.4) for i in(1,2)]+[('shaker',80,vc('Shaker, Small',f'Mid_ShakerHighFaster_{d}_rr{i}'),.2) for d in('Down','Up') for i in(1,2)]
def studio():
    B=SRC+S+'SMDrums/Samples/'; D=B+'SMDrum Stereo (Samples)/'; Y=B+'SMD Cymbals Stereo (Samples)/'; L=[]
    def add(k,d,picks,ln,rr=(1,2)):
        for r in rr:
            fs=sorted(glob.glob(glob.escape(f'{d}/RR{r}')+'/*.wav')); lv=sorted(fs,key=lambda f:abs(sf.read(f)[0]).max())
            for q,v in picks: L.append((k,v,lv[min(len(lv)-1,int(q*len(lv)))],ln))
    add('kick',D+'Kik_Stereo',[(.55,80),(.9,115)],.5); add('snare',D+'Snare65_Reg_Stereo',[(.12,35),(.4,65),(.7,92),(.95,120)],.55); add('side',D+'SideStick_Stereo',[(.7,100)],.35,(1,))
    add('hat',Y+'Hi-Hat (Samples)/01 Hat Tight 1',[(.25,40),(.5,72),(.8,108)],.25,(1,2,3)); add('open',Y+'Hi-Hat (Samples)/03 Hat, Open',[(.7,95)],.8); add('ped',Y+'Hi-Hat (Samples)/05 Hat, Foot',[(.6,90)],.25,(1,)); add('crash',Y+'Crash (Samples)/Crash 16 (Samples)',[(.8,110)],2.4,(1,))
    for k,t in(('tomh','Tom1'),('tomm','Tom2'),('toml','Tom4')): add(k,D+'Toms_Stereo/'+t,[(.8,112)],.9,(1,))
    return hits('kitS',L+PERC,160,mono=False)
def virt(name,mics,kbps):
    B=SRC+S+'virtuosity_drums/Samples/'
    f=lambda p,n:[(B+f'{m}/{p}/{m}_{p}_{n}.flac',g) for m,g in mics if os.path.exists(B+f'{m}/{p}/{m}_{p}_{n}.flac')]
    L=[('kick',v,f('kick',f'snon_vl{l}_rr{r}'),.55) for l,v in((2,70),(4,115)) for r in(1,2)]+[('snare',v,f('snare',f'center_vl{l}'),.6) for l,v in((4,30),(10,50),(16,72),(20,92),(28,108),(34,122))]+[('side',100,f('snare','crossstick_vl12'),.4),('side',60,f('snare','crossstick_vl7'),.4)]
    L+=[('hat',v,f('hh',f'closed_vl{l}_rr{r}'),.25) for l,v in((2,55),(4,100)) for r in(1,2,3)]+[('open',90,f('hh',f'open_vl4_rr{r}'),.8) for r in(1,2)]+[('ped',90,f('hh','pedal_vl2_rr1'),.25),('crash',100,f('crash','crash_vl2_rr1'),2.4),('ride',80,f('ride','ride_vl2_rr1'),1.5),('ride',80,f('ride','ride_vl2_rr2'),1.5),('tomh',110,f('htom','center_vl14'),.9),('tomm',110,f('htom','center_vl10'),.9),('toml',110,f('ltom','center_vl14'),1.)]
    return hits(name,L+PERC,kbps)
def room(): return virt('kitR',[('oh',1),('snaremic',.45),('kickmic',.7),('room',.6)],112)
def lofi(): return virt('kitL',[('lofi',1)],96)
DM=SRC+'smpldsnds__drum-machines/'
def linn(): return hits('kitM',[(k,v,DM+f'LM-2/{f}.ogg',l) for k,v,f,l in(('kick',110,'kick',.4),('kick',80,'kick-alt',.4),('snare',118,'snare-h',.45),('snare',85,'snare-m',.45),('snare',50,'snare-l',.45),('side',100,'stick-m',.3),('hat',100,'hhclosed',.2),('hat',60,'hhclosed-short',.2),('open',95,'hhopen',.7),('crash',110,'crash',2.2),('ride',90,'ride',1.4),('tomh',110,'tom-hh',.7),('tomm',110,'tom-m',.8),('toml',110,'tom-ll',.9),('tamb',90,'tambourine',.35),('clap',110,'clap',.5),('shaker',80,'cabasa',.25),('perc',90,'conga-h',.4),('perc',60,'cowbell',.3))],112)
def tr8(): return hits('kit8',[(k,v,DM+f'TR-808/{f}.ogg',l) for k,v,f,l in(('kick',115,'kick/bd5050',.9),('kick',75,'kick/bd2525',.5),('snare',118,'snare/sd5050',.4),('snare',85,'snare/sd2550',.4),('snare',45,'snare/sd2525',.3),('side',100,'rimshot/rs',.2),('hat',90,'hihat-close/ch',.2),('open',90,'hihat-open/oh25',.6),('crash',100,'cymbal/cy5050',2.),('tomh',110,'tom-hi/ht50',.6),('tomm',110,'mid-tom/mt50',.6),('toml',110,'tom-low/lt50',.7),('clap',110,'clap/cp',.5),('shaker',80,'maraca/ma',.15),('perc',90,'conga-hi/hc50',.3))]+[p for p in PERC if p[0]=='tamb'],112)
def cajon():
    c=lambda h,v,r:vc('Cajon',f'Cajon_hit{h}_{v}_rr{r}'); L=[('kick',v,c(1,l,r),.5) for l,v in(('mp',70),('f',110)) for r in(1,2)]+[('snare',v,c(3,l,r),.4) for l,v in(('p',40),('mp',75),('f',112)) for r in(1,2)]+[('side',90,c(2,'mp',r),.35) for r in(1,2)]
    return hits('kitC',L+PERC,96)
ALL=dict(rhodes=rhodes,wurli=wurli,txfm=txfm,grand=grand,jbass=jazz,fbass=flat,ubass=upright,strat=strat,agtr=archtop,vibes=vibes,flute=flute,vsec=section,rbrass=brassv,kitS=studio,kitR=room,kitL=lofi,kitM=linn,kit8=tr8,kitC=cajon)
def job(n):
    try: return ALL[n]()
    except Exception as e: import traceback; return n,traceback.format_exc()[-300:]
if __name__=='__main__':
    p=OUT+'bank2.json'; B=json.load(open(p)) if os.path.exists(p) else {}
    with ProcessPoolExecutor(4) as ex:
        for n,r in ex.map(job,sys.argv[1:] or ALL):
            if isinstance(r,str): print('실패',n,r); continue
            B[n]=r; print(n,r['sec'],'초',len(r['t']),'조각',os.path.getsize(OUT+n+'.mp3')//1024,'KB')
    json.dump(B,open(p,'w')); open(OUT+'bank2.js','w').write('// tools/bank2.py가 만든 위치표\nObject.assign(SM.bank,'+json.dumps(B,separators=(',',':'))+');\n')
