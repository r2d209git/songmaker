// 샘플 가수 미리 듣기: 앱과 같은 길(소리 조각 → 멜)로 두 구절을 부른다. 뒤는 pre.py가 잇는다
const fs=require('fs'); require('./js/say.js');require('./js/voice_prior.js');require('./js/voice.js'); const V=SM.voice;
const wav=f=>{const b=fs.readFileSync(f);let p=12;while(b.toString('latin1',p,p+4)!=='data')p+=8+b.readUInt32LE(p+4);const n=b.readUInt32LE(p+4)/2,x=new Float32Array(n);for(let i=0;i<n;i++)x[i]=b.readInt16LE(p+8+i*2)/32768;return x};
const P=JSON.parse(fs.readFileSync('phrases.json')), S={f1:0,f2:1,f3:2,m1:8,m2:7,m3:6};
for(const id in S){const s=S[id],c=V.LINES.map((_,i)=>V.resample(wav(`u/${s}_${i}.wav`),44100)),E=V.enroll(c),B=V.open(c,E.seg);
 const N=[1,5].flatMap(i=>P[i].units.map(u=>u.p)).sort((a,b)=>a-b),d=Math.round(E.f0+(id[0]==='f'?7:10)-N[N.length>>1]);
 [1,5].forEach((i,j)=>{const p=P[i],U=p.units.map(u=>({...u,sp:undefined}));let q=0;p.text.split(' ').forEach(w=>[...w].forEach((_,k)=>{U[q++].sp=k===0}));const L=V.line(U,B,E.f0,d,{seed:3}),h=Buffer.alloc(8);h.writeInt32LE(L.n,0);h.writeFloatLE(L.t0,4);fs.writeFileSync(`pre_${id}_${j}.bin`,Buffer.concat([h,Buffer.from(L.mel.buffer),Buffer.from(L.f0.buffer)]))});console.log(id,'옮김',d)}
