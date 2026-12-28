// 발전 버전 규칙과 검사기 시험
require('../js/pitch.js');require('../js/compose.js');require('../js/sets.js');require('../js/genres.js');require('../js/dev.js');const M=require('./melodies.json'),D=SM.dev;
for(const m in M){const song={notes:M[m].notes.map(([s,l,p])=>({s,l,p})),key:M[m].key,set:'drive',bpm:100};
 for(const seed of[1,2,3]){const r=D.rule(song,seed);const as=n=>n.map(x=>[x.s,x.l,x.p]);const c=D.check({verse:as(r.parts.v),chorus:as(r.parts.c)},song);
 song.dev=r;for(const mel of['dev','mix']){const p=D.pick(song,mel),a=SM.compose.arrange({bpm:100,key:song.key,style:'city',seed:1,harm:0,...p});console.log(m,seed,mel,'문제',c.bad.join('; ')||'없음','구간',a.sections.map(s=>s.name).join(),'부딪힘값',a.cost.v.toFixed(1),a.cost.c.toFixed(1))}
 if(seed==1)console.log('  후렴',as(r.parts.c).join(' | '))}
 if(m=='city')console.log(D.prompt(song).slice(0,5000));}
console.log(JSON.stringify(['Am9','F♯m7b5','B♭maj7','G9sus4','E7(b9)','C/E','Cm(maj7)','D13'].map(D.chord)));
