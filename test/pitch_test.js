require('../js/pitch.js');const fs=require('fs'),P=SM.pitch,L=JSON.parse(fs.readFileSync('/tmp/hum/list.json'));
const R={};let ms=0,sec=0;
for(const h of L){const b=fs.readFileSync('/tmp/hum/'+h.f),x=new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length));
 const t=performance.now(),r=P.read(x,h.sr),ks=P.keys(r.notes);ms+=performance.now()-t;sec+=x.length/h.sr;
 const d=P.lag(r.notes,h.bpm,.3,0,.12),q=P.quantize(r.notes,h.bpm,.3+d);
 const same=(a,b)=>a.root===b[0]&&a.mode===b[1],set=k=>P.scale(k).sort().join(),tk={root:h.key[0],mode:h.key[1]};
 const fit=k=>{const used=new Set();let raw=0,all=0,st=0;for(const[m,s]of h.truth){const i=q.findIndex((n,i)=>!used.has(i)&&n.s===s);if(i<0){const j=q.findIndex((n,i)=>!used.has(i)&&Math.abs(n.s-s)<=1);if(j>=0){used.add(j);if(Math.abs(k.q[j]-m)%12===0)raw++}continue}used.add(i);st++;if(k.q[i]===m){all++;raw++}}return[raw/h.truth.length,all/h.truth.length,st/h.truth.length,h.truth.length-raw+Math.max(0,q.length-used.size)]};
 const o=R[h.cond]??=[];const best=fit(ks[0]),near=fit(ks.find(k=>set(k)===set(tk)));
 o.push([...best,near[0],q.length/h.truth.length,+(set(ks[0])===set(tk)),+ks.slice(0,3).some(k=>set(k)===set(tk)),+(best[3]<=3),h.song]);}
for(const[c,a]of Object.entries(R)){const m=i=>(a.reduce((s,v)=>s+v[i],0)/a.length);console.log(c.padEnd(7),`음높이 ${(100*m(0)).toFixed(0)}% 음+칸 ${(100*m(1)).toFixed(0)}% 칸 ${(100*m(2)).toFixed(0)}% 고칠음 ${m(3).toFixed(1)} 조성알때 ${(100*m(4)).toFixed(0)}% 개수비 ${m(5).toFixed(2)} 조성1위 ${(100*m(6)).toFixed(0)}% 3위안 ${(100*m(7)).toFixed(0)}% 3개이하 ${(100*m(8)).toFixed(0)}%`)}
if(process.argv[2])for(const s of ['C','Am','rep','fast','low','sync'])console.log(s,L.filter(h=>h.song===s).length,Object.entries(R).map(([c,a])=>c+':'+(a.filter(v=>v[9]===s).reduce((t,v)=>t+v[3],0)/4).toFixed(1)).join(' '));
console.log('처리/길이',(ms/1000/sec).toFixed(3));
