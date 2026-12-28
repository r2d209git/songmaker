import sys,json,subprocess,re,numpy as np,soundfile as sf
def lufs(f,a=0,d=None):
    c=['ffmpeg','-hide_banner','-nostats','-ss',str(a)]+(['-t',str(d)] if d else [])+['-i',f,'-af','ebur128=peak=true','-f','null','-']
    s=subprocess.run(c,capture_output=True,text=True).stderr; s=s[s.rfind('Summary'):]
    g=lambda k:float(re.search(k+r':\s+(-?[\d.]+|-inf)',s)[1]); return g('I'),g('LRA'),g('Peak')
def bands(x,sr):
    S=np.zeros(4097); 
    for i in range(0,len(x)-8192,8192): S+=abs(np.fft.rfft(x[i:i+8192]*np.hanning(8192)))**2
    f=np.fft.rfftfreq(8192,1/sr); t=S.sum(); return ' '.join(f'{n}{10*np.log10(S[(f>=a)&(f<b)].sum()/t):.0f}' for n,a,b in(('~60:',20,60),('~150:',60,150),('~400:',150,400),('~1k:',400,1000),('~2.5k:',1000,2500),('~6k:',2500,6000),('~16k:',6000,16000)))
for f in sys.argv[1:]:
    x,sr=sf.read(f); m=x.mean(1); I,L,P=lufs(f); side=(x[:,0]-x[:,1])/2; w=20*np.log10((np.std(side)+1e-9)/(np.std(m)+1e-9))
    print(f.split('/')[-1],f'LUFS {I} LRA {L} TP {P} 폭 {w:.0f}dB |',bands(m,sr))
    if '-s' in sys.argv[0:0] or 'full' in f or f.split('/')[-1][:-4] in('c1','r1'):
        j=json.load(open(f[:-3]+'json')); spt=60/j['bpm']/4
        for s in j['sections']: a=.1+s['s']*spt; d=s['l']*spt; i=lufs(f,a,d); y=m[int(a*sr):int((a+d)*sr)]; print('   ',s['name'],f'{i[0]} LUFS',bands(y,sr))
