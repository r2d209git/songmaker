require('../js/pitch.js');require('../js/compose.js');const C=SM.compose;
const M={C:[[0,4,60],[4,4,62],[8,4,64],[12,8,67],[20,2,65],[22,2,64],[24,8,62],[32,4,60],[36,4,64],[40,6,69],[46,2,67],[48,8,64]],
Am:[[0,2,57],[2,2,60],[4,4,64],[8,2,62],[10,2,60],[12,4,59],[16,2,57],[18,2,60],[20,4,65],[24,8,64],[32,2,62],[34,2,60],[36,2,59],[38,2,55],[40,8,57]],
sync:[[2,2,66],[4,3,66],[7,3,68],[10,2,70],[12,6,73],[18,2,71],[20,2,70],[22,2,68],[24,4,66],[28,2,63],[30,8,66]]};
const K={C:{root:0,mode:'maj'},Am:{root:9,mode:'min'},sync:{root:6,mode:'maj'}};
for(const s in M)for(const style of['city','rnb','ballad','acoustic','synth','lofi']){const notes=M[s].map(([s,l,p])=>({s,l,p}));for(const h of[0,1,2]){const a=C.arrange({bpm:style=='city'?106:80,key:K[s],notes,style,seed:1,harm:h});
 // 멜로디와 건반의 반음 충돌
 let bad=0,tot=0;for(const m of a.ev.lead)if(!m.har&&m.l>=2)for(const k of[...a.ev.keys,...a.ev.pad,...a.ev.gtr]){const ov=Math.min(m.t+m.l,k.t+k.l)-Math.max(m.t,k.t);if(ov<=1||typeof k.n!=='number')continue;tot+=ov;const d=Math.abs(m.n-k.n);if(d===1||d===13)bad+=ov}
 console.log(s,style,h,'cost',a.cost.v.toFixed(1),a.cost.c.toFixed(1),'부딪힘',(100*bad/tot).toFixed(1)+'%',a.chords.filter(c=>c.s>=64&&c.s<192).map(c=>c.name).join(' '),'|',a.chords.filter(c=>c.s>=192&&c.s<320).map(c=>c.name).join(' '))}
 const a=C.arrange({bpm:100,key:K[s],notes,style,seed:1,harm:0});if(s=='C')console.log(Object.entries(a.ev).map(([k,v])=>k+':'+v.length).join(' '),'합',Object.values(a.ev).flat().length,'NaN',Object.values(a.ev).flat().filter(e=>[e.t,e.l,e.v].some(Number.isNaN)||(typeof e.n=='number'&&!(e.n>20&&e.n<100))).length)}
