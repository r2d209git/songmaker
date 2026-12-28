import sys,glob,numpy as np,soundfile as sf
for g in sys.argv[1:]:
    r=[]
    for f in sorted(glob.glob(g)): x,sr=sf.read(f,always_2d=True); r.append(f"{f.split('/')[-1][:2]}:{20*np.log10(abs(x).max()+1e-9):.0f}")
    print(g.split('/')[-3:-1],x.shape,sr,' '.join(r))
