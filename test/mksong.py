# 화면에서 뽑은 부를 줄(/tmp/voice/lines.json)로 시험용 노래를 만든다.  mic: 1절을 이어 부른 가짜 마이크 파일 / takes: 줄마다 녹음
import json,sys,numpy as np,soundfile as sf
sys.path.insert(0,'/tmp/song-app/test'); from mkvoice import sing,SR
D=json.load(open('/tmp/voice/lines.json')); bpm=D['bpm']; g=60/bpm/4; what=sys.argv[1]; dn=int(D.get('down',0))
if what=='mic':
    late=float(sys.argv[2]); L=[l for l in D['lines'] if l['key'].startswith('v1')]; u=[[t or '라',s-L[0]['s'],l,p] for q in L for t,s,l,p in q['units']]; first=L[0]['s']; frm=max(0,int((first-8)//16)*16); x,tr=sing(u,bpm,cents=40,late=.02,noise=.0012,seed=4,pre=.09+(first-frm)*g+late); x=np.concatenate([x*1.6,np.random.default_rng(2).normal(0,.0012,SR*3)]); sf.write('/tmp/voice/mic.wav',x,SR,subtype='PCM_16'); print('길이',len(x)/SR,'첫 음',.09+(first-frm)*g+late)
else:
    import concurrent.futures as cf
    def one(k):
        q=D['lines'][k]; u=[[t or '라',s-q['s'],l,p] for t,s,l,p in q['units']]; x,tr=sing(u,bpm,cents=45,late=.025,noise=.0012,seed=k*3+1,pre=.45); (np.clip(x*1.3,-1,1)*32767).astype('<i2').tofile(f"/tmp/voice/take_{q['key'].replace(':','_')}.i16"); return q['key'],len(x)/SR
    with cf.ThreadPoolExecutor(1) as e: print(list(e.map(one,range(len(D['lines'])))))
