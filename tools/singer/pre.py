from bench import *
import subprocess,soundfile as sf
for id in ['f1','f2','f3','m1','m2','m3']:
    o=[]
    for j in (0,1):
        b=open(f'pre_{id}_{j}.bin','rb').read(); n=np.frombuffer(b[:4],np.int32)[0]; a=np.frombuffer(b[8:],np.float32); y=ds.voc(a[:n*128].reshape(1,n,128),a[n*128:].reshape(1,n)).astype(np.float32).ravel(); y*=.13/np.sqrt((y[np.abs(y)>.02]**2).mean()); y[:400]*=np.linspace(0,1,400); y[-2000:]*=np.linspace(1,0,2000); o+= [y,np.zeros(9000,np.float32)]
    y=np.clip(np.concatenate(o),-.97,.97); sf.write('t.wav',y,44100); subprocess.run(['ffmpeg','-y','-loglevel','error','-i','t.wav','-b:a','96k',f'/tmp/song-app/voice/hear-{id}.mp3']); print(id,len(y)/44100,flush=True)
