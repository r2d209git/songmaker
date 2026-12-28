import {open} from '/tmp/song-app/test/kit.mjs';import {ready} from '/tmp/song-app/test/setup.mjs';import fs from 'fs';import cp from 'child_process';
const rss=()=>cp.execSync("ps aux | grep 'type=renderer' | grep -v grep | awk '{print $6/1000}' | sort -n | tail -1").toString().trim();
const {p,log,tab,end}=await open({init:fs.readFileSync('/tmp/song-app/test/fake.js','utf8')});log('시작',rss());await ready(p);await tab('sing');log('곡 열림',rss());
await p.evaluate(()=>{SM.singer.choose(APP.song,'f3');const L=SM.stems.lines();window.J=(async()=>{for(const l of L.slice(0,4)){await SM.singer.make(APP.song,{only:l});window.K=(window.K||0)+1}window.D=1})()});
let mx=0,k=-1;for(let i=0;i<220;i++){const r=+rss();mx=Math.max(mx,r);const q=await p.evaluate(()=>[window.K||0,!!window.D]);if(q[0]!==k){k=q[0];log(k,'줄 뒤',r,'최대',mx)}if(q[1])break;await p.waitForTimeout(200)}
await end();
