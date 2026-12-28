// 곡 제목: 큰 제목을 눌러 바꾸기, 재킷·완성·파일 이름·가사 화면에 같이 나오는지. 인자: 폭
import {open} from './kit.mjs';import fs from 'fs';import {ready} from './setup.mjs';
const w = +(process.argv[2] || 390), {p, shot, over, log, tab, end} = await open({w, init: fs.readFileSync('/tmp/song-app/test/fake.js', 'utf8')});
await ready(p); const id = await p.evaluate(() => APP.song.id), db = () => p.evaluate(id => SM.store.songs.get(id).then(s => s.name), id);
await p.evaluate(() => SM.app.go('open')); await p.waitForSelector('#oname .tname'); await p.waitForTimeout(300); await shot('t_open'); await over('open');
await p.tap('#oname .tname'); await p.waitForTimeout(200); await shot('t_edit'); await over('edit'); log('고르기', await p.evaluate(() => [document.activeElement.value, getSelection().toString()].join('|')));
await p.keyboard.type('한강 위의 밤'); await p.keyboard.press('Enter'); await p.waitForTimeout(300); log('엔터', await p.textContent('#oname'), '|', await p.textContent('#osleeve'), '|', await p.textContent('#odisc em'), '|', await db());
await p.tap('#oname .tname'); await p.keyboard.type('지울 이름'); await p.keyboard.press('Escape'); await p.waitForTimeout(150); log('취소', await p.textContent('#oname'));
await p.tap('#oname .tname'); await p.fill('#oname input', '   '); await p.tap('#oname button'); await p.waitForTimeout(200); log('빈칸', await p.textContent('#oname'));
await p.tap('#oname .tname'); await p.fill('#oname input', '저장 단추로'); await p.tap('#oname button'); await p.waitForTimeout(200); log('저장', await p.textContent('#oname'), await db());
await p.tap('#oname .tname'); await p.fill('#oname input', '다른 곳을 누르면 저장'); await tab('home'); await p.waitForTimeout(300); log('목록', await p.textContent('#songs'), '|', await db()); await shot('t_home');
await tab('words'); await p.evaluate(() => { const l = APP.song.lyrics; l.plans = [{title: '다리 위의 우리', theme: 'a', scene: 'b', speaker: 'c', hook: 'd'}]; }); await tab('mix'); await tab('words'); await p.click('#wplans button'); await p.waitForTimeout(150); log('가사', await p.textContent('#wnamet'), await db()); await p.locator('#wname').scrollIntoViewIfNeeded(); await shot('t_words'); await over('words');
await p.click('#wnameb'); await p.waitForTimeout(200); log('가사 제목으로', await p.textContent('#wnamet'), await p.evaluate(() => document.getElementById('wnameb').hidden), await db());
await tab('mix'); await p.waitForTimeout(200); await shot('t_mix'); await over('mix'); log('완성', await p.textContent('#mname')); const get = async b => { const [d] = await Promise.all([p.waitForEvent('download',{timeout:90000}),p.click(b).then(()=>p.click('#nmo'))]); return d; };
await p.evaluate(() => { APP.song.form = 'short'; SM.app.clear(); }); let d = await get('#mwav'); await p.waitForTimeout(400); log('파일', await p.textContent('#mgot'));
await p.evaluate(() => scrollTo(0, 0)); await p.tap('#mname .tname'); await p.fill('#mname input', '여름밤: 마지막/버전 아주 길고 긴 제목이라서 마흔 글자 가까이 되는 곡 이름'); await p.waitForTimeout(100); await shot('t_mixedit'); await p.keyboard.press('Enter'); await p.waitForTimeout(200); await over('long'); await shot('t_long');
d = await get('#mwav'); await d.saveAs('/tmp/out/t.zip'); await p.waitForTimeout(400); log('다시', await p.textContent('#mgot')); d = await get('#mwork'); await p.waitForTimeout(300); log('작업', await p.textContent('#mgot'));
await p.evaluate(() => SM.app.go('open')); await p.waitForTimeout(500); await p.evaluate(() => scrollTo(0, 0)); await shot('t_longopen'); await over('longopen'); await end();
