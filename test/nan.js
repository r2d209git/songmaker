require('../js/pitch.js');require('../js/compose.js');const M=require('./melodies.json');let bad=0,N=0;
for(const m in M)for(const style of Object.keys(SM.compose.STYLES))for(let seed=0;seed<25;seed++)for(const bpm of[72,90,106]){const a=SM.compose.arrange({bpm,key:M[m].key,notes:M[m].notes.map(([s,l,p])=>({s,l,p})),style,seed,harm:seed%6});for(const k in a.ev)for(const e of a.ev[k]){N++;if(![e.t,e.l,e.v].every(Number.isFinite)||(typeof e.n!=='string'&&!(e.n>=20&&e.n<=100))){if(bad++<8)console.log(m,style,seed,k,JSON.stringify(e))}}}
console.log('음',N,'잘못된 값',bad);
