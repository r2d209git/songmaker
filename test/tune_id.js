// 아무것도 당기지 않으면 원래 소리가 그대로 나오는지(재조립 손실), 옥타브 아래로 불러도 되는지, 통째로 밀린 것을 재는지
require('../js/pitch.js');require('../js/tune.js');const fs=require('fs'),T=SM.tune,L=JSON.parse(fs.readFileSync('/tmp/voice/list.json')),rd=f=>{const b=fs.readFileSync(`/tmp/voice/${f}.f32`);return new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))};
for(const h of L.filter((_,i)=>i%5==0)){const x=rd(h.f),l=T.listen(x,48000),M=T.marks(x,48000,l),y=T.rebuild(x,48000,M,()=>1,t=>t,x.length);let e=0,s=0;for(let i=4800;i<x.length-4800;i++){e+=(x[i]-y[i])**2;s+=x[i]**2}
 // 표시 간격의 흔들림: 이웃 떨림끼리 차이
 let j=[],v=M.filter(m=>m.v);for(let i=2;i<v.length;i++){const a=v[i].t-v[i-1].t,b=v[i-1].t-v[i-2].t;if(a<800&&b<800)j.push(Math.abs(a-b)/b)}j.sort((a,b)=>a-b);
 const dn=T.run(x,48000,h.notes.map(n=>({...n,p:n.p+12})),{level:1}),late=T.run(x,48000,h.notes.map(n=>({...n,t0:n.t0-.09,t1:n.t1-.09})),{level:1});
 console.log(h.f.padEnd(13),'재조립 손실',(10*Math.log10(e/s)).toFixed(0)+'dB','간격 흔들림 가운데',(100*j[j.length>>1]).toFixed(2)+'%','95%',(100*j[j.length*.95|0]).toFixed(1)+'%','옥타브',dn.oct,'밀림',(T.shift(late.rep)*1000).toFixed(0)+'ms (정답 90쯤)')}
