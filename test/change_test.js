// 화음과 연주를 견주는 계산: 같은 것끼리는 0, 고를 수 있는 화음은 서로 다른지. 화면 없이 돈다
globalThis.SM={};for(const f of['pitch','compose','genres','sets','s_change'])require('../js/'+f+'.js');const M=require('./melodies.json');
let bad=0,line=[];for(const mel of Object.keys(M))for(const st in SM.sets){const S=SM.sets[st],m=M[mel],mk=o=>SM.compose.arrange({bpm:104,key:m.key,notes:m.notes.map(([s,l,p])=>({s,l,p})),style:S.style,alt:S.alt,seed:1,harm:0,v:2,...o});
 const a=mk({}),z=SM.change.diff(a,mk({}),S.parts);if(SM.change.size(z)){bad++;console.log('같은데 다르다고 함',mel,st)}
 let best=0,k=0;for(k=1;k<=14;k++){best=Math.max(best,SM.change.size(SM.change.diff(a,mk({seed:1+k}),S.parts)));if(best>=4)break}line.push(`${mel}/${st} ${k}번째에 ${best}`);
 const D=SM.change.diff(a,mk({seed:1+Math.min(k,14)}),S.parts);if(mel==='city')console.log(S.genre,S.name,D.map(d=>`${S.parts[d.p]}:${d.how?d.word+'('+d.r.toFixed(2)+', '+d.where.map(s=>s.name).join(' ')+', '+(d.show.lane||'')+')':'그대로'}`).join(' | '))}
console.log(line.join('; '));console.log('틀림',bad);
