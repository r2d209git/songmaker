import numpy as np, onnxruntime as o, json, time, os
R=os.environ.get('CH','/tmp/dl/ch/Singers/Chiaki/files/'); V='/tmp/dl/ch/Singers/Chiaki/dsvocoder/chiaki_vocoder_2026.12.2.onnx'
SO=o.SessionOptions(); SO.intra_op_num_threads=4
S={}
def ses(n,p=None):
    if n not in S: S[n]=o.InferenceSession(p or R+n+'.onnx',SO,providers=['CPUExecutionProvider'])
    return S[n]
TK=json.load(open('/tmp/dl/ch/Singers/Chiaki/files/phonemes.json')); EMB=np.fromfile('/tmp/dl/ch/Singers/Chiaki/embeds/chiaki.emb',np.float32) if os.path.exists('/tmp/dl/ch/Singers/Chiaki/embeds/chiaki.emb') else np.fromfile('/tmp/dl/ch/Singers/Chiaki/dsdur/embeds/chiaki.emb',np.float32)
FR=512/44100; HEAD=8; TAIL=8
T={}
def run(n,feed):
    t=time.time(); r=ses(n).run(None,feed); T[n]=T.get(n,0)+time.time()-t; return r
i64=lambda a:np.array(a,np.int64)[None]
def layout(U):
    """음소와 묶음(낱말): 첫 묶음은 SP와 첫 자음, 그다음은 모음이 시작될 때마다"""
    W=[{'t':U[0]['s']-.5,'p':U[0]['p'],'ph':['SP']}]
    for i,u in enumerate(U):
        if i and u['s']-(U[i-1]['s']+U[i-1]['l'])>.09: W.append({'t':U[i-1]['s']+U[i-1]['l'],'p':u['p'],'ph':['SP']})
        W[-1]['ph']+=u['ph']['pre']; W.append({'t':u['s'],'p':u['p'],'ph':list(u['ph']['body'])})
    end=U[-1]['s']+U[-1]['l']; return W,end
def durations(U):
    W,end=layout(U); ts=[w['t'] for w in W]+[end]; fr=np.round((np.array(ts)-ts[0])/FR+.5).astype(int); wd=np.diff(fr); ph=[p for w in W for p in w['ph']]
    lang=[8 if '/' in p else 0 for p in ph]; tok=[TK[p] for p in ph]
    e,m=run('linguistic-dur',{'tokens':i64(tok),'languages':i64(lang),'word_div':i64([len(w['ph']) for w in W]),'word_dur':i64(wd)})
    d=run('dur',{'encoder_out':e,'x_masks':m,'ph_midi':i64([w['p'] for w in W for _ in w['ph']]),'spk_embed':np.tile(EMB,(1,len(ph),1))})[0][0]
    pos=[];k=0
    for j,w in enumerate(W):
        g=np.maximum(d[k:k+len(w['ph'])],.01).astype(float); a,b=ts[j],ts[j+1]
        if j==0: c=g[1:]*FR; c*=min(1,.45/max(c.sum(),1e-6)); s=b-c.sum(); pos+=[s-HEAD*FR]+list(s+np.concatenate([[0],np.cumsum(c)[:-1]]) if len(c) else [])
        else: g=g/g.sum()*(b-a); pos+=list(a+np.concatenate([[0],np.cumsum(g)[:-1]]))
        k+=len(w['ph'])
    return ph+['SP'],np.array(pos+[end]),end
def sing(U,steps=(10,20,20),expr=1.0,seed=0,want=None,gender=0.):
    ph,pos,end=want or durations(U); t0=pos[0]; edges=np.concatenate([pos,[end+TAIL*FR]]); f=np.round((edges-t0)/FR).astype(int); dur=np.maximum(np.diff(f),1); n=int(dur.sum())
    tok=[TK[p] for p in ph]; lang=[8 if '/' in p else 0 for p in ph]; spk=np.tile(EMB,(1,n,1)); feed={'tokens':i64(tok),'languages':i64(lang),'ph_dur':i64(dur)}
    # 음표 줄
    N=[]; last=t0
    for u in U:
        for a,l,p in [(u['s'],(u['more'][0]['s']-u['s']) if u['more'] else u['l'],u['p'])]+[(m['s'],m['l'],m['p']) for m in u['more']]:
            if a-last>.005: N.append((a-last,p))
            N.append((l,p)); last=a+l
    N.append((t0+n*FR-last,N[-1][1])); e=np.round(np.cumsum([0]+[x[0] for x in N])/FR).astype(int); e[-1]=n; nd=np.diff(e); keep=nd>0; nm=np.array([x[1] for x in N],np.float32)[keep][None]; nd=nd[keep]
    enc=run('linguistic-pitch',feed)[0]
    pit=run('pitch',{'encoder_out':enc,'ph_dur':i64(dur),'note_midi':nm,'note_dur':i64(nd),'pitch':np.full((1,n),60,np.float32),'expr':np.full((1,n),expr,np.float32),'retake':np.ones((1,n),bool),'spk_embed':spk,'steps':np.array(steps[0],np.int64)})[0]
    enc=run('linguistic-variance',feed)[0]; z=np.zeros((1,n),np.float32)
    br,te=run('variance',{'encoder_out':enc,'ph_dur':i64(dur),'pitch':pit,'breathiness':z,'tension':z,'retake':np.ones((1,n,2),bool),'spk_embed':spk,'steps':np.array(steps[1],np.int64)})
    f0=(440*2**((pit-69)/12)).astype(np.float32)
    mel=run('acoustic',{'tokens':i64(tok),'languages':i64(lang),'durations':i64(dur),'f0':f0,'tension':te,'breathiness':br,'gender':np.full((1,n),gender,np.float32),'velocity':np.ones((1,n),np.float32),'spk_embed':spk,'depth':np.array(.3,np.float32),'steps':np.array(steps[2],np.int64)})[0]
    return dict(mel=mel,f0=f0,ph=ph,dur=dur,t0=t0,n=n,nm=nm,nd=nd,br=br,te=te)
def voc(mel,f0,path=V):
    t=time.time(); y=ses('voc',path).run(None,{'mel':mel.astype(np.float32),'f0':f0.astype(np.float32)})[0].reshape(-1); T['voc']=T.get('voc',0)+time.time()-t; return y
if __name__=='__main__':
    import soundfile as sf
    P=json.load(open('phrases.json'))
    tot=0
    for i,p in enumerate(P):
        r=sing(p['units']); y=voc(r['mel'],r['f0']); sf.write(f'ch_{i}.wav',y,44100); tot+=len(y)/44100; print(i,len(y)/44100,abs(y).max(),[f"{a}:{d}" for a,d in zip(r['ph'],r['dur'])][:14])
    print(tot,{k:round(v/tot,3) for k,v in T.items()},'x realtime on 4 threads')
