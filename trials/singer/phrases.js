// 시험용 구절: 내가 지은 가사와 멜로디. 16분음표 칸으로 적고 초로 바꾼다
require('./js/say.js'); globalThis.SM.sets={}; require('/mnt/project-files/song-app/js/words.js');
const fs=require('fs');
const L=[ // [가사, bpm, [[시작,길이,높이]...]]
 ['오늘도 네 생각에 잠 못 이루네',88,[[0,2,64],[2,2,67],[4,4,71],[8,2,69],[10,2,67],[12,2,66],[14,2,64],[16,3,67],[19,3,69],[22,2,71],[24,2,69],[26,8,67]]],
 ['한강 위로 불빛이 번져 가',96,[[0,2,67],[2,2,67],[4,3,69],[7,3,71],[10,2,74],[12,2,72],[14,2,71],[16,4,69],[20,3,67],[23,9,64]]],
 ['괜찮아 천천히 걸어가면 돼',76,[[0,2,60],[2,2,62],[4,6,64],[12,2,64],[14,2,65],[16,4,67],[20,2,65],[22,2,64],[24,2,62],[26,2,60],[28,8,62]]],
 ['높이 날아 저 하늘 끝까지 우리',112,[[0,2,72],[2,4,74],[8,2,72],[10,4,71],[14,2,69],[16,2,71],[18,4,72],[22,2,74],[24,2,76],[26,4,74],[32,2,71],[34,10,72]]],
];
const out=L.map(([t,bpm,N])=>{const q=15/bpm,U=SM.words.fit(N.map(([s,l,p])=>({s,l,p})),t);const S=U.map((u,i)=>({t:u.t,sp:u.sp,gap:i&&u.s-(U[i-1].s+U[i-1].l)>=2}));const X=SM.say.sound(S);return{text:t,say:SM.say.spell(X),units:U.map((u,i)=>({t:u.t,s:u.s*q,l:u.l*q,p:u.p,more:u.more.map(m=>({s:m.s*q,l:m.l*q,p:m.p})),ph:SM.say.phones(X[i])}))}});
fs.writeFileSync('phrases.json',JSON.stringify(out)); for(const o of out)console.log(o.text,'→',o.say);
