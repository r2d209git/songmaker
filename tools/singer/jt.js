// JS 쪽 결과를 파이썬 시험과 견주기: node jt.js <사람> → jl_*.bin
const fs=require('fs'); require('./js/say.js');require('./js/voice_prior.js');require('./js/voice.js'); const V=SM.voice;
const wav=f=>{const b=fs.readFileSync(f);let p=12;while(b.toString('latin1',p,p+4)!=='data')p+=8+b.readUInt32LE(p+4);const n=b.readUInt32LE(p+4)/2,x=new Float32Array(n);for(let i=0;i<n;i++)x[i]=b.readInt16LE(p+8+i*2)/32768;return x};
const P=JSON.parse(fs.readFileSync('phrases.json')); 
for(const s of process.argv.slice(2).map(Number)){ const c=[...Array(+(process.env.C||28)).keys()].map(i=>V.resample(wav(`u/${s}_${i}.wav`),44100)); let t=Date.now(); const E=V.enroll(c); const t1=Date.now()-t; t=Date.now(); const B=V.open(c,E.seg); const t2=Date.now()-t; const d=process.env.D?+process.env.D:E.kind==="m"?-12:0; t=Date.now();
 P.forEach((p,i)=>{const U=p.units.map((u,k)=>({...u,sp:!!u.sp||undefined}));const W=p.text.split(' ');let q=0;W.forEach(w=>{[...w].forEach((_,k)=>{if(U[q])U[q].sp=k===0;q++})}); const L=V.line(U,B,E.f0,d,{seed:i+1}); const h=Buffer.alloc(8);h.writeInt32LE(L.n,0);h.writeFloatLE(L.t0,4);fs.writeFileSync(`jl_${s}_${i}.bin`,Buffer.concat([h,Buffer.from(L.mel.buffer),Buffer.from(L.f0.buffer)]))});
 fs.writeFileSync(`js_seg_${s}.json`,JSON.stringify(E.seg)); console.log(s,E.kind,'f0',E.f0.toFixed(1),'점수',E.score.map(x=>x.toFixed(0)).join(' '),'나누기',t1,'ms 열기',t2,'ms 여덟 줄',Date.now()-t,'ms')}
