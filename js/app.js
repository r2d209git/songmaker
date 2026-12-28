/* 화면의 뼈대: 내 음반, 흥얼거리기, 멜로디, 악기 세트. 계산은 pitch·compose, 소리는 engine·mic, 저장은 store, 부품 모양은 ui가 맡는다.
   다른 화면(두 버전, 가사, 노래, 완성)은 각자 파일에서 SM.app.screen()으로 끼워 넣는다. */
{
const { pitch: P, compose: C, sets: SETS, engine: E, store: DB, mic: MIC, ui: U } = SM, { $, $$, el, txt, press, say, key, row, busy, fail } = U;
/* 주소 복사: 지금 연 주소. 클로드 페이지는 틀 안의 주소가 따로라서 페이지 주소를 적어 둔다. 공개 레포에는 HOME을 빈 글로 올린다 */
const HOME = '';
const LINK = HOME && !SM.ask.out ? HOME : location.origin + location.pathname, GN = SM.genres, GL = GN.list, FAV = GL.city.set;
/** 새 곡에 쓸 장르. 고르기 전까지는 시티팝 */
const newGenre = () => { const g = DB.pref.get('genre', 'city'); return GL[g] ? g : 'city'; };
let ctx = null, song = null, pcm = null, step = 'home', sel = -1, undo = [], rec = null, player = null, arrs = {}, prev = null, raf = 0, moods = new Set();
let desk = null;
const A = SM.app = { ondelete: [], locked: false, get song() { return song; }, get step() { return step; }, get player() { return player; }, get desk() { return desk; }, LINK };
const AC = () => { ctx ??= new AudioContext({ latencyHint: 'playback' }); if (ctx.state !== 'running') ctx.resume(); return ctx; };

/* ── 화면 옮기기 ── */
/* full: 부른 노래까지 함께 듣는 화면 */
const SCREENS = A.screens = { home: { draw: () => drawHome() }, open: { draw: () => drawOpen(), nav: 'home', song: 1, full: 1 }, hum: { draw: () => drawHum() }, fix: { draw: () => drawFix(), song: 1 }, play: { draw: () => drawPlay(), song: 1, notes: 1 } };
function go(s) {
  if (rec && s !== 'hum' || A.locked) return; const was = SCREENS[step]; stopAll(); was?.leave?.(); let q = SCREENS[s] || SCREENS.home; if (!SCREENS[s]) s = 'home'; if (q.song && !song) s = 'home'; else if (q.notes && !song.notes.length) s = 'fix'; q = SCREENS[s]; step = s; document.body.dataset.step = s;
  for (const x in SCREENS) $('s-' + x).hidden = x !== s; nowPlaying();
  $$('.st-nav button').forEach(b => { const g = b.dataset.go; g === (q.nav || s) ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); b.disabled = !!SCREENS[g].song && !song; });
  DB.pref.set('at', { step: s, id: song?.id }); scrollTo(0, 0); q.draw();
}
/** 만드는 화면마다 맨 위에 지금 곡의 제목을 작게. 열린 음반과 완성은 이미 큰 제목이 있어서 뺀다 */
function nowPlaying() { const on = !!song && !!SCREENS[step].song && step !== 'open' && step !== 'mix'; $('now').hidden = !on; if (on) A.title('ntitle'); }
function stopAll() { U.shut(); player?.pause(); prev?.stop(); prev = null; $('freels').classList.remove('turn'); $$('.playing').forEach(b => { b.classList.remove('playing'); txt(b, b.dataset.l); }); }
document.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b && !b.disabled) go(b.dataset.go); });

/* ── 내 음반 ── */
let picked = null, reel = null;
/** 이 세트에서 새 뼈대를 쓰나. 예전 곡은 처음 장르에서는 처음 뼈대 그대로 */
const verOf = (s, k = s.set) => s.v || (s.og && GN.of(k) !== s.og ? 2 : undefined);
const lenOf = s => GN.bars(SETS[s.set].style, verOf(s), s.form === 'short', (s.notes || []).some(n => n.s >= 256)) * 16 * 60 / s.bpm / 4;
async function drawHome() {
  const L = (await DB.songs.all()).sort((a, b) => b.at - a.at), box = $('songs'), W = () => Math.min(360, box.clientWidth * .86), open = () => Math.round(Math.min(250, W() - 6)); if (step !== 'home') return; $('none').hidden = !!L.length; $('openit').hidden = !L.length; if (!L.some(s => s.id === picked)) picked = L.find(s => s.id === song?.id)?.id ?? L[0]?.id ?? null;
  const col = U.colors(L), place = () => { let y = 0; [...box.children].forEach((b, i) => { const on = L[i].id === picked; b.style.top = y + 'px'; press(b, on); y += on && i < L.length - 1 ? open() : i < L.length - 1 ? 56 : Math.round(W()) + 4; }); box.style.height = y + 'px'; };
  box.replaceChildren(...L.map((s, i) => { const b = el('button', 'st-sleeve'), d = el('span', 'st-disc'); d.append(el('span')); U.disc(d, s, col[i]); b.style.zIndex = i; b.append(d, U.cover(s, col[i], new Date(s.at).toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric' }))); b.setAttribute('aria-label', `${s.name}, 한 번 더 누르면 열려요`); b.onclick = () => { if (picked === s.id) return openSong(s.id, 'open'); picked = s.id; place(); }; return b; })); place(); drawHome.place = place; const go1 = $('new'); go1.className = L.length ? 'st-key' : 'st-go'; 
}
$('openit').onclick = () => picked && openSong(picked, 'open');
/** 락 기타를 새로 만들기 전의 곡은 전에 듣던 기타 그대로 둔다. 새 기타는 단추나 번호로 직접 고른다 */
const OLDAMP = { garage: { gtr: 'wall', solo: 'leadg' }, rooftop: { gtr: 'crunch' } };
function keepAmp(s) { if (s.amp) return; if (GN.of(s.set) === 'rock' || s.gset?.rock) for (const k in OLDAMP) (s.pick ??= {})[k] = { ...OLDAMP[k], ...s.pick[k] }; s.amp = 1; }
const oldAmp = () => { const o = OLDAMP[song.set], p = o && picksOf(song.set); return o && p.gtr === o.gtr; };
async function openSong(id, to) { const s = await DB.songs.get(id); if (!s) return go('home'); keepAmp(s); song = s; picked = id; pcm = null; undo = []; sel = -1; arrs = {}; const a = await DB.audio.get(id); if (a) pcm = { sr: a.sr, x: Float32Array.from(a.x, v => v / 32768) }; go(to); }
/** 열린 음반: 어디까지 만들었는지와 다음에 할 일 */
const STEPS = A.steps = [{ go: 'fix', name: '멜로디', tag: () => { const e = edits(song); return e ? `고친 음 ${e}개` : `음 ${song.notes.length}개`; }, done: () => song.notes.length > 0 }, { go: 'play', name: '장르와 악기', tag: () => SETS[song.set].genre + ', ' + SETS[song.set].name, done: () => song.notes.length > 0 }];
async function drawOpen() {
  const L = (await DB.songs.all()).sort((a, b) => b.at - a.at), c = U.colors(L)[L.findIndex(s => s.id === song.id)] ?? 0; if (step !== 'open') return; U.disc($('odisc'), song, c); $('osleeve').replaceChildren(U.cover(song, c)); A.title('oname'); say('oinfo', `${SETS[song.set].genre}, 빠르기 ${Math.round(song.bpm)}, ${U.mmss(lenOf(song))}`); offDel(); say('omsg', '');
  $('osteps').replaceChildren(...STEPS.map(t => { const b = row({ name: t.name, tag: t.tag() }, () => go(t.go)); b.firstChild.classList.toggle('on', !!t.done()); return b; })); oplay();
}
/** 듣기 단추의 말은 어느 화면이든 같다: 듣기, 이어서 듣기, 멈추기 */
const hearing = A.hearing = () => player?.on ? '멈추기' : player && player.song === song?.id && player.pos() > 1 ? '이어서 듣기' : '듣기', oplay = () => { txt($('oplay'), hearing()); $('odisc').classList.toggle('turn', !!player?.on); };
$('oplay').onclick = () => { if (player?.on) { player.pause(); oplay(); } else start().then(() => step === 'open' && oplay()); };
const offDel = U.twice($('odel'), 'omsg', async () => { const s = song, w = await A.delnote?.(s) || ''; return song === s && step === 'open' ? `${w}곡과 녹음이 함께 지워지고 되살릴 수 없어요.` : ''; }, async () => { const id = song.id; stopAll(); for (const f of A.ondelete) await f(song); await DB.songs.del(id); await DB.audio.del(id); song = null; pcm = null; go('home'); });
SCREENS.open.leave = offDel;
/** 곡 제목: 어느 화면에서든 큰 제목을 누르면 그 자리에서 고친다. 바꾸면 바로 저장해 음반 재킷과 파일 이름에 같은 제목이 나온다 */
A.rename = name => { const s = song, n = U.clean(name); if (!n || n === s.name) return false; s.name = n; note('me', '곡 제목을 바꿈'); clearTimeout(saveT); s.at = Date.now(); DB.songs.put(s).then(ok => ok || fail(new Error('save'), '이 브라우저에 저장하지 못했어요. 화면을 닫으면 사라질 수 있어요.')); for (const f of A.onrename) f(s); return true; };
A.onrename = [() => { if (step === 'open') drawOpen(); else if (step === 'play') report(); nowPlaying(); }];
A.title = id => { const s = song; U.title($(id), '곡 제목', s.name, n => song === s && A.rename(n), () => song === s); };
let saveT = 0; const save = () => { clearTimeout(saveT); const s = song; saveT = setTimeout(async () => { s.at = Date.now(); if (!await DB.songs.put(s)) fail(new Error('save'), '이 브라우저에 저장하지 못했어요. 화면을 닫으면 사라질 수 있어요.'); }, 250); };
$('new').onclick = () => { AC(); go('hum'); };
$$('[data-sample]').forEach(b => b.onclick = async () => {
  const k = b.dataset.sample; AC(); busy('연습 멜로디를 불러오고 있어요.');
  try { const r = await fetch(`sounds/hum-${k}.mp3`), d = await decode(await r.arrayBuffer()); await make(d.x, d.sr, { bpm: k === 'city' ? 106 : 80, bar1: .3, name: k === 'city' ? '시티팝 연습곡' : 'R&B 연습곡', src: 'sample', set: k === 'city' ? FAV : 'dawn' }, 'play'); } catch (e) { fail(e, '연습 멜로디를 불러오지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.'); }
});

/* ── 소리 → 곡 ── */
async function decode(ab) { const b = await new OfflineAudioContext(1, 1, 48000).decodeAudioData(ab), n = Math.min(b.length, 62 * b.sampleRate), x = new Float32Array(n); for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) x[i] += d[i] / b.numberOfChannels; } return { x, sr: b.sampleRate }; }
const read = (x, sr, o) => new Promise((r, j) => { let w; const local = () => { try { r(P.read(x, sr, o)); } catch (e) { j(e); } }; try { w = new Worker('js/reader.js'); w.onmessage = e => { w.terminate(); e.data.ok ? r(e.data.ok) : j(new Error(e.data.err)); }; w.onerror = e => { e.preventDefault(); w.terminate(); local(); }; w.postMessage({ x, sr, o }); } catch { local(); } });
/** 같은 이름의 곡이 있으면 뒤에 번호를 붙인다. 파일 이름도 겹치지 않는다 */
async function fresh(name) { const N = new Set((await DB.songs.all()).map(s => s.name)); let n = name, i = 2; while (N.has(n)) n = `${name.slice(0, 36)} ${i++}`; return n; }
async function make(x, sr, o, to = 'fix') {
  busy('음을 읽고 있어요.'); const r = await read(x, sr, { from: o.bar1 === undefined ? undefined : o.bar1 - 60 / o.bpm * .6 });
  if (r.notes.length < 3) { busy(''); go('hum'); say('hmsg', r.level < .002 ? '소리가 거의 안 들려요. 폰을 한 뼘쯤 가까이 두고 다시 흥얼거려 주세요.' : '음을 충분히 찾지 못했어요. “다다다”처럼 끊어서 조금 더 길게 불러 주세요.'); return; }
  let bpm = o.bpm, t0 = o.bar1; if (t0 === undefined) { const t = P.tempo(r.notes); bpm = t.bpm; t0 = t.t0; } else t0 += P.lag(r.notes, bpm, t0, 0, o.measured || o.src === 'sample' ? .05 : .12);
  song = { id: 's' + Date.now().toString(36), at: Date.now(), name: await fresh(o.name || `${new Date().toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' })} 흥얼거림`), src: o.src, rbpm: bpm, bpm, t0, raw: r.notes, curve: r.curve, hop: r.hop, set: o.set || GL[newGenre()].set, v: 2, seed: 1, harm: 0, lv: {}, lat: o.lat, log: [], amp: 1 }; picked = song.id; note('me', o.src === 'mic' ? '멜로디를 흥얼거려 녹음함' : o.src === 'file' ? '멜로디 녹음 파일을 넣음' : '연습 멜로디를 고름');
  pcm = { x, sr }; undo = []; sel = -1; arrs = {}; derive(true); const i = new Int16Array(x.length); for (let k = 0; k < i.length; k++) i[k] = Math.max(-1, Math.min(1, x[k])) * 32767;
  await DB.audio.put({ id: song.id, sr, x: i }); save(); busy(''); go(to);
}
/** 제작 기록: 무엇을 누가(me 사람, claude, ai 클로드 페이지 밖의 AI, app) 했는지. 같은 일이 이어지면 시각만 고친다 */
function note(by, what) { const L = song.log ??= [], l = L.at(-1); if (l && l.by === by && l.what === what) l.at = Date.now(); else L.push({ at: Date.now(), by, what }); if (L.length > 400) L.splice(1, 1); }
/** 처음 읽은 음에서 조성과 칸을 다시 계산. 직접 고친 음은 건드리지 않는다 */
function derive(fresh) {
  const ks = P.keys(song.raw); if (fresh || !song.key) { song.key = { root: ks[0].root, mode: ks[0].mode }; const rel = k => k.root + k.mode, same = k => P.scale(k).slice().sort().join(); const pick = [ks[0]]; const r = ks.find(k => k !== ks[0] && same(k) === same(ks[0])); const o = ks.find(k => same(k) !== same(ks[0])); if (o && r && ks.indexOf(o) < ks.indexOf(r)) pick.push(o, r); else { r && pick.push(r); o && pick.push(o); } song.cands = pick.map(k => ({ root: k.root, mode: k.mode, id: rel(k) })); }
  const k = ks.find(k => k.root === song.key.root && k.mode === song.key.mode), q = P.quantize(song.raw, song.rbpm, song.t0);
  const auto = song.raw.map((n, i) => ({ id: i, s: q[i].s, l: q[i].l, p: k.q[i] }));
  if (fresh || !song.notes) { song.notes = auto.map(n => ({ ...n })); song.gone = 0; } else song.notes = song.notes.map(n => { const a = auto.find(a => a.id === n.id); return a && !n.own ? { ...a } : n; });
  song.auto = auto; tidy(); arrs = {};
}
/** 겹치지 않게 정리 */
function tidy() { const N = song.notes; N.sort((a, b) => a.s - b.s || (a.own ? 1 : -1)); for (let i = 0; i < N.length - 1; i++) { if (N[i].s === N[i + 1].s) { N.splice(i--, 1); continue; } if (N[i].s + N[i].l > N[i + 1].s) N[i].l = N[i + 1].s - N[i].s; } }
const edits = s => (s.notes || []).filter(n => n.own).length + (s.gone || 0);

/* ── 흥얼거리기 ── */
const vu = U.meter($('vu')), tape = U.wave($('hwave'));
const setBpm = b => { b = Math.round(b); $('bpm').value = b; say('bpmv', b); $$('#tempos button').forEach(t => press(t, +t.dataset.b === b)); DB.pref.set('bpm', b); };
$('bpm').oninput = e => setBpm(e.target.value); $$('#tempos button').forEach(b => b.onclick = () => setBpm(+b.dataset.b));
$('tryclick').onclick = () => { const c = AC(), t = c.currentTime + .1, b = 60 / $('bpm').value; for (let i = 0; i < 8; i++) MIC.click(c, t + i * b, i % 4 === 0); };
$('click').onchange = e => DB.pref.set('click', e.target.checked);
/** 장르 고르기: '기본 장르'와 '요즘 유행' 두 묶음 중 하나를 펼친다. 처음에는 지금 장르가 든 쪽이고, 묶음만 바꿔서는 장르가 바뀌지 않는다 */
const genres = (box, on, f, side = !!GL[on].new) => { const n = [0, 1].map(v => Object.keys(GL).filter(g => !!GL[g].new === !!v)), tabs = el('div', 'gtabs'); tabs.append(...['기본 장르', '요즘 유행'].map((t, v) => { const b = key(`${t} ${n[v].length}`, () => { genres(box, on, f, !!v); box.querySelector('.gtabs').children[v].focus({ preventScroll: true }); }, side === !!v, 'gtab'); b.classList.toggle('has', n[v].includes(on)); return b; })); const G = el('div', 'three'); G.append(...n[+side].map(g => key(GL[g].name, () => f(g), g === on))); box.replaceChildren(tabs, G); };
function pickNew(g) { DB.pref.set('genre', g); setBpm(GL[g].tap); drawHumG(); }
function drawHumG() { const g = newGenre(); genres($('hgen'), g, pickNew); say('hgfeel', `${GL[g].name}: ${GL[g].feel}. 나중에 바꿀 수 있어요.`); }
function drawHum() { drawHumG(); setBpm(DB.pref.get('bpm', GL[newGenre()].tap)); $('click').checked = DB.pref.get('click', true); say('count', ''); U.digits($('hclock'), '000'); tape.clear(); if (DB.pref.get('asked', false)) say('hmsg', '마이크를 허용하셨으면 녹음 시작을 한 번 더 눌러 주세요.'); }
$('rec').onclick = async () => {
  if (rec) return rec.stop(); if ($('rec').disabled) return; const c = AC(), bpm = +$('bpm').value; $('rec').disabled = true; tape.clear(); $('nomic').hidden = true; say('hmsg', '마이크를 켜고 있어요.'); DB.pref.set('asked', true);
  let keep = null; try { keep = await navigator.wakeLock?.request('screen'); } catch {}
  try {
    rec = await MIC.start(c, { bpm, audible: $('click').checked,
      onbeat: k => { say('count', k < 0 ? String(5 + k) : ''); if (k === 0) say('hmsg', '지금부터 흥얼거려 주세요. 다 부르면 버튼을 누르세요.'); if (k >= 0) U.digits($('hclock'), U.clock(k * 60 / bpm)); },
      onlevel: p => { vu.set(p); tape.push(p); },
      onstop: r => { rec = null; keep?.release?.(); $('rec').classList.remove('on'); txt($('rec'), '녹음 시작'); say('count', ''); say('hmsg', ''); if (r.x.length / r.sr < r.bar1 + 1.5) return say('hmsg', '너무 짧아요. 두 마디 이상 흥얼거려 주세요.'); make(r.x, r.sr, { ...r, x: 0, bpm, src: 'mic' }).catch(e => fail(e, '녹음을 읽지 못했어요. 다시 녹음해 주세요.')); } });
    DB.pref.set('asked', false); $('rec').classList.add('on'); txt($('rec'), '다 불렀어요'); say('hmsg', '박자 소리 네 번 뒤에 시작해요.');
  } catch (e) { keep?.release?.(); say('hmsg', e.name === 'NotFoundError' ? '마이크를 찾지 못했어요.' : e.name === 'NotAllowedError' ? '방금 허용을 누르셨다면 녹음 시작을 한 번 더 눌러 주세요.' : '마이크를 켜지 못했어요. 다른 앱이 쓰고 있는지 확인해 주세요.'); if (e.name !== 'NotFoundError') $('nomic').hidden = false; }
  $('rec').disabled = false;
};
$('copy').onclick = () => navigator.clipboard.writeText(LINK).then(() => U.copied($('copy'))).catch(() => say('hmsg', LINK));
$('file').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f || rec) return; AC(); if (f.size > 4e7) return say('hmsg', '파일이 너무 커요. 1분 안쪽 녹음으로 골라 주세요.'); busy('파일을 읽고 있어요.'); try { const d = await decode(await f.arrayBuffer()); await make(d.x, d.sr, { name: f.name.replace(/\.[^.]+$/, '').slice(0, 40), src: 'file' }); } catch (r) { fail(r, '이 파일은 읽을 수 없어요. 다른 녹음 파일로 해 주세요.'); } };

/* ── 멜로디 확인 ── */
reel = U.reels($('freels')); const W = 22, H = 24; let lo = 48, hi = 72, bars = 4;
const nm = p => P.names(song.key).ko[C.mod(p)], kname = k => `${P.names(k).en[k.root]} ${k.mode === 'maj' ? '장조' : '단조'}`, Y = p => (hi - p) * H;
function drawFix() {
  const N = song.notes, ps = [...N.map(n => n.p), ...song.auto.map(n => n.p)]; lo = Math.min(...ps) - 5; hi = Math.max(...ps) + 5; bars = Math.max(2, Math.ceil(Math.max(...N.map(n => n.s + n.l), 16) / 16)); const w = bars * 16 * W, h = (hi - lo + 1) * H, sc = P.scale(song.key), g = 60 / song.rbpm / 4;
  let s = ''; for (let p = lo; p <= hi; p++) { const i = sc.indexOf(C.mod(p)); s += `<rect y="${Y(p)}" width="${w}" height="${H}" fill="${i < 0 ? '#000' : '#fff'}" opacity="${i < 0 ? .17 : i ? 0 : .06}"/>`; } for (let x = 0; x <= bars * 4; x++) s += `<path d="M${x * 4 * W} 0V${h}" stroke="#fff" opacity="${x % 4 ? .1 : .3}"/>`; for (let b = 0; b < bars; b++) s += `<text x="${b * 16 * W + 6}" y="16" font-size="13" fill="#e6d3b3">${b + 1}마디</text>`;
  const off = P.keys(song.raw).find(k => k.root === song.key.root && k.mode === song.key.mode)?.off || 0; let d = '', pen = false; song.curve.forEach((v, i) => { const x = (i * song.hop + .025 - song.t0) / g * W; if (v === null || x < 0 || x > w) { pen = false; return; } d += `${pen ? 'L' : 'M'}${x.toFixed(1)} ${(Y(v - off) + H / 2).toFixed(1)}`; pen = true; }); s += `<path d="${d}" fill="none" stroke="#f0c983" stroke-width="2" opacity=".85"/>`;
  const G = $('grid'); G.style.cssText = `margin-left:34px;width:${w}px;height:${h}px`; G.innerHTML = `<svg width="${w}" height="${h}">${s}</svg><i id="phf" class="hd" hidden></i>`; N.forEach((n, i) => { const b = document.createElement('button'); b.className = 'st-note' + (n.own ? ' own' : '') + (i === sel ? ' sel' : ''); b.style.cssText = `left:${n.s * W}px;top:${Y(n.p)}px;width:${n.l * W - 1}px`; b.textContent = nm(n.p); b.setAttribute('aria-label', `${(n.s >> 4) + 1}마디 ${nm(n.p)}`); press(b, i === sel); drag(b, i); G.append(b); });
  $('keysv').innerHTML = Array.from({ length: hi - lo + 1 }, (_, i) => `<span style="top:${i * H}px">${nm(hi - i)}</span>`).join('');
  if (drawFix.id !== song.id) { drawFix.id = song.id; const m = P.med(N.map(n => n.p)); $('roll').scrollTo(0, Math.max(0, Y(m) - $('roll').clientHeight / 2)); }
  const e = edits(song); say('fcount', e ? `고친 음 ${e}개` : `읽은 음 ${N.length}개`); say('fsum', '노란 선이 실제로 부른 높이예요. 틀린 조각만 위아래로 끌어 고치세요.');
  const n = N[sel]; say('sel', n ? `${(n.s >> 4) + 1}마디 ${(n.s % 16 >> 2) + 1}박, ${nm(n.p)}, ${n.l / 4}박 길이` : '고칠 음을 누르세요'); $$('[data-t]').forEach(b => b.disabled = b.dataset.t === 'undo' ? !undo.length : b.dataset.t === 'add' ? false : !n);
  $('keys').replaceChildren(...song.cands.map((k, i) => { const on = k.root === song.key.root && k.mode === song.key.mode; return row({ name: `${i + 1}번, ${kname(k)}`, tag: k.mode === 'maj' ? '밝은 쪽' : '아련한 쪽', on }, () => { setKey(k); hearKey(); }); }));
  $('allkeys').replaceChildren(...Array.from({ length: 24 }, (_, i) => { const k = { root: i >> 1, mode: i % 2 ? 'min' : 'maj' }, o = document.createElement('option'); o.value = i; o.textContent = kname(k); o.selected = k.root === song.key.root && k.mode === song.key.mode; return o; })); $('rbpm').value = song.rbpm; say('rbv', Math.round(song.rbpm)); $('phum').disabled = !pcm; $('toplay').disabled = !N.length;
}
const mark = () => { undo.push(JSON.stringify([song.notes, song.gone])); if (undo.length > 60) undo.shift(); }, changed = () => { arrs = {}; save(); drawFix(); };
const tone = (p, t = 0, l = .35, v = .5, dst) => { const c = AC(), s = t || c.currentTime + .01, o = c.createOscillator(), q = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; q.type = 'sine'; o.frequency.value = q.frequency.value = 440 * 2 ** ((p - 69) / 12); q.detune.value = 4; g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(v * .4, s + .015); g.gain.setTargetAtTime(v * .28, s + .05, .15); g.gain.setTargetAtTime(0, s + l, .03); o.connect(g); q.connect(g); g.connect(dst || c.destination); for (const x of [o, q]) { x.start(s); x.stop(s + l + .25); } };
const shown = p => { const up = 12 * Math.round((66 - P.med(song.notes.map(n => n.p))) / 12); return p + up; };
function drag(b, i) {
  let y0 = 0, p0 = 0, moved = false, id = null; b.onpointerdown = e => { if (e.button) return; id = e.pointerId; try { b.setPointerCapture(id); } catch {} y0 = e.clientY; p0 = song.notes[i].p; moved = false; };
  b.onpointermove = e => { if (e.pointerId !== id) return; const d = Math.round((y0 - e.clientY) / H), n = song.notes[i]; if (p0 + d !== n.p && p0 + d >= lo && p0 + d <= hi) { if (!moved) { mark(); moved = true; } n.p = p0 + d; n.own = true; b.style.top = Y(n.p) + 'px'; b.textContent = nm(n.p); b.classList.add('own'); tone(shown(n.p)); } };
  b.onpointerup = b.onpointercancel = e => { if (e.pointerId !== id) return; id = null; sel = i; if (!moved) tone(shown(song.notes[i].p)); else changed(); drawFix(); };
  b.onclick = e => { if (e.detail === 0) { sel = i; tone(shown(song.notes[i].p)); drawFix(); } };
}
$$('[data-t]').forEach(b => b.onclick = () => {
  const t = b.dataset.t, N = song.notes; if (t === 'undo') { const u = undo.pop(); if (u) { [song.notes, song.gone] = JSON.parse(u); sel = Math.min(sel, song.notes.length - 1); changed(); } return; }
  const n = N[sel]; if (!n && t !== 'add') return; const pv = N[sel - 1], nx = N[sel + 1], end = nx ? nx.s : n ? n.s + 32 : 0; if (t === 'left' && (n.s === 0 || pv && n.s - 1 <= pv.s) || t === 'right' && nx && n.s + 1 >= nx.s || t === 'long' && n.s + n.l >= end || (t === 'short' || t === 'split') && n.l < 2) return; mark();
  if (t === 'up') n.p++; if (t === 'down') n.p--; if (t === 'left') n.s--; if (t === 'right') n.s++; if (t === 'short') n.l--; if (t === 'long') n.l++;
  if (t === 'split') { const h = n.l >> 1; N.splice(sel + 1, 0, { id: -Date.now(), s: n.s + n.l - h, l: h, p: n.p, own: true }); n.l -= h; }
  if (t === 'add') { const s = n ? n.s + n.l : 0; if (nx && nx.s <= s) { if (n.l < 2) { undo.pop(); return say('sel', '이 자리에는 빈 칸이 없어요'); } n.l = Math.max(1, n.l >> 1); } const a = n ? n.s + n.l : 0; N.splice(sel + 1, 0, { id: -Date.now(), s: a, l: Math.min(4, nx ? nx.s - a : 4), p: n ? n.p : 60, own: true }); sel++; }
  else if (t === 'del') { N.splice(sel, 1); if (n.id >= 0) song.gone = (song.gone || 0) + 1; sel = Math.min(sel, N.length - 1); } else n.own = true;
  tidy(); if (N[sel] && 'up down split add'.includes(t)) tone(shown(N[sel].p)); changed();
});
function setKey(k) { if (k.root === song.key.root && k.mode === song.key.mode) return; mark(); song.key = { root: k.root, mode: k.mode }; derive(false); song.harm = 0; changed(); }
$('allkeys').onchange = e => { setKey({ root: e.target.value >> 1, mode: e.target.value % 2 ? 'min' : 'maj' }); hearKey(); };
const shift = d => { mark(); song.t0 -= d * 60 / song.rbpm / 4; song.notes.forEach(n => { if (n.own) n.s = Math.max(0, n.s + d); }); derive(false); changed(); }; $('shl').onclick = () => shift(-2); $('shr').onclick = () => shift(2);
$('rbpm').onchange = e => { mark(); song.rbpm = song.bpm = +e.target.value; derive(false); changed(); }; $('rbpm').oninput = e => say('rbv', e.target.value);
$('reread').onclick = () => { mark(); derive(true); sel = -1; changed(); };
/** 짧게 듣기: 버튼은 듣는 동안 '멈추기'가 된다 */
function hear(btn, f) { const was = btn?.classList.contains('playing'); stopAll(); if (was) return; const c = AC(), out = c.createGain(), t = c.currentTime + .12; out.connect(c.destination); const src = [], end = f(c, t, out, src); if (btn) { btn.dataset.l = btn.textContent; btn.classList.add('playing'); txt(btn, '멈추기'); } const h = { stop() { clearTimeout(tm); cancelAnimationFrame(raf); out.gain.setTargetAtTime(0, c.currentTime, .02); src.forEach(s => { try { s.stop(c.currentTime + .1); } catch {} }); reel.on(false); $('phf') && ($('phf').hidden = true); } }, tm = setTimeout(() => { if (prev === h) stopAll(); }, (end - c.currentTime) * 1000 + 200); prev = h; return t; }
function run(t, pos) { const ph = $('phf'), R = $('roll'); ph.hidden = false; reel.on(true); const f = () => { if (!$('phf') || $('phf').hidden) return; const cell = pos(ctx.currentTime), x = cell * W; reel.time(cell * 15 / song.rbpm); $('phf').style.left = x + 'px'; if (x + 34 > R.scrollLeft + R.clientWidth * .85 || x < R.scrollLeft) R.scrollLeft = Math.max(0, x - 40); const s = x / W; [...$('grid').querySelectorAll('.st-note')].forEach((b, i) => { const n = song.notes[i]; b.classList.toggle('hit', !!n && s >= n.s && s < n.s + n.l); }); raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); }
$('phum').onclick = () => { const from = Math.max(0, song.t0 - .15); const t = hear($('phum'), (c, t, out, src) => { const b = c.createBuffer(1, pcm.x.length, pcm.sr); b.copyToChannel(pcm.x, 0); let pk = 0; for (let i = from * pcm.sr | 0; i < pcm.x.length; i++) pk = Math.max(pk, Math.abs(pcm.x[i])); const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.value = Math.min(12, .8 / (pk || 1)); s.connect(g); g.connect(out); s.start(t, from); src.push(s); return t + b.duration - from; }); if (t) run(t, n => (n - t + from - song.t0) / (60 / song.rbpm / 4)); };
$('pmel').onclick = () => { const q = 60 / song.rbpm / 4; const t = hear($('pmel'), (c, t, out) => { song.notes.forEach(n => tone(shown(n.p), t + n.s * q, n.l * q * .92, .8, out)); const e = Math.max(...song.notes.map(n => n.s + n.l)); for (let i = 0; i < e; i += 4) MIC.click(c, t + i * q, i % 16 === 0, out, .12); return t + e * q; }); if (t) run(t, n => (n - t) / q); };
async function hearKey() {
  const c = AC(), id = song.id; try { if (!E.buf.has('tine')) { busy('전자 피아노 소리를 받고 있어요.'); await E.load(c, ['tine'], v => busy('전자 피아노 소리를 받고 있어요.', v)); busy(''); } } catch (e) { return fail(e, '소리를 받지 못했어요. 인터넷을 확인해 주세요.'); } if (step !== 'fix' || song.id !== id) return;
  const pv = C.preview(song.notes, song.key, SETS[song.set].style), q = 60 / song.rbpm / 4, B = E.buf.get('tine'), T = SM.bank.tine.t.filter(r => r[1] < 90);
  stopAll(); hear(null, (c, t, out, src) => { pv.lead.forEach(n => tone(n.p, t + n.s * q, n.l * q * .92, .75, out)); for (const h of pv.ch) for (const n of [36 + C.mod(h.r - 0), ...h.v]) { const r = T.reduce((a, r) => Math.abs(r[0] - n) < Math.abs(a[0] - n) ? r : a), s = c.createBufferSource(), g = c.createGain(), a = t + h.s * q; s.buffer = B.b; s.playbackRate.value = 2 ** ((n - r[0]) / 12); g.gain.setValueAtTime(.16, a); g.gain.setTargetAtTime(0, a + h.l * q * .96, .06); s.connect(g); g.connect(out); s.start(a, B.o + r[2], r[3]); src.push(s); } return t + 64 * q; });
}
$('toplay').onclick = () => { AC(); go('play'); };

/* ── 반주 ── */
/** 이 세트로 연주한 편곡. mel: 살린(keep), 발전시킨(dev), 섞은(mix) 멜로디. song.tr: 부르기 편하게 옮긴 반음 수 */
function arrOf(k = song.set, mel = song.mel || 'keep') { const id = k + '|' + mel; return arrs[id] ??= build({}, k, mel); }
/** 지금 곡에서 o만 바꿔 편곡해 본다. 곡은 바뀌지 않는다 */
function build(o, k = song.set, mel = song.mel || 'keep') { const t = song.tr || 0, m = SM.dev.pick(song, mel), prog = m.prog && Object.fromEntries(Object.entries(m.prog).filter(e => e[1]).map(([p, c]) => [p, c.map(h => ({ ...h, r: C.mod(h.r + t) }))])); return C.arrange({ bpm: song.bpm, key: { root: C.mod(song.key.root + t), mode: song.key.mode }, notes: m.notes.map(n => ({ ...n, p: n.p + t })), prog, style: SETS[k].style, alt: SETS[k].alt, v: verOf(song, k), seed: song.seed, harm: song.harm, form: song.form, ...o }); }
/** 부른 줄에서는 멜로디 악기를 뺀다 */
const bare = (arr, L) => L.length ? { ...arr, ev: { ...arr.ev, lead: arr.ev.lead.filter(e => !L.some(l => e.t >= l.s - .5 && e.t < l.e)) } } : arr;
let sung = []; const playArr = k => SCREENS[step].full ? bare(arrOf(k), sung) : arrOf(k);
const Vs = SM.voices, choices = part => Object.keys(Vs).filter(id => Vs[id].part === part);
/** 이 세트에서 원래와 다르게 고른 소리 */
const picksOf = k => { const S = SETS[k], o = song.pick?.[k] || {}, r = {}; for (const p in o) if (S.voices[p] && Vs[o[p]]?.part === p && o[p] !== S.voices[p]) r[p] = o[p]; return r; };
const voiceOf = (k, p) => picksOf(k)[p] || SETS[k].voices[p];
let opened = null, solo = null, pickWas = {};
function drawSets() {
  const g = GN.of(song.set); if ($('sets').dataset.g === g) return $$('.st-row', $('sets')).forEach(b => press(b, b.dataset.id === song.set));
  $('sets').dataset.g = g; $('sets').replaceChildren(...GN.sets(g).map(k => row({ id: k, name: SETS[k].name, tag: k === GL[g].set ? '기본' : '', on: k === song.set }, () => useSet(k))));
}
function drawMix() {
  const k = song.set, S = SETS[k], lv = song.lv[k] ??= {}, hold = document.activeElement?.closest?.('#parts') && document.activeElement.dataset.id;
  $('mix').replaceChildren(...Object.entries(S.parts).map(([p, n]) => {
    const st = lv[p] ??= { on: true, v: 1 }, d = el('div'), b = el('button'), f = el('span', 'st-fader'), r = el('input'), lamp = el('span', 'st-lamp'); d.dataset.part = p; b.append(lamp, el('span', '', n)); r.type = 'range'; r.min = 0; r.max = 1.6; r.step = .05; r.value = st.v; r.id = 'mx-' + p; r.setAttribute('aria-label', n + ' 크기'); f.append(r); d.append(b, f);
    const ap = () => { press(b, st.on); lamp.classList.toggle('on', st.on); levels(); save(); }; press(b, st.on); lamp.classList.toggle('on', st.on); b.onclick = () => { st.on = !st.on; ap(); }; r.oninput = () => { st.v = +r.value; st.on = true; ap(); }; return d;
  }));
  $('parts').replaceChildren(...Object.entries(S.parts).flatMap(([p, n]) => {
    const ids = choices(p), b = row({ id: 'sound-' + p, name: n, tag: Vs[voiceOf(k, p)].name }, () => { opened = opened === p ? null : p; if (solo && solo !== opened) { solo = null; levels(); } drawMix(); }); b.setAttribute('aria-expanded', opened === p); if (opened !== p) return [b];
    const o = el('div', 'open'), s = key(`${n} 소리만 듣기`, () => { solo = solo === p ? null : p; press(s, !!solo); levels(); if (solo && !player?.on) start(); }, solo === p); s.dataset.id = 'solo'; o.append(s);
    return [b, o, ...ids.map((id, i) => row({ id, no: i + 1, name: Vs[id].name, tag: id === voiceOf(k, p) ? '지금 소리' : id === pickWas[k + p] ? '바로 전 소리' : id === S.voices[p] ? '이 세트의 소리' : Vs[id].kind, on: id === voiceOf(k, p) }, () => usePick(p, id)))];
  }));
  $('newamp').hidden = !oldAmp(); $('unpick').hidden = !Object.keys(picksOf(k)).length; if (hold) $$('[data-id]', $('parts')).find(x => x.dataset.id === hold)?.focus({ preventScroll: true });
}
function drawPlay() {
  const S = SETS[song.set], a = arrOf(song.set); if (drawPlay.set !== song.set || drawPlay.id !== song.id) { drawPlay.set = song.set; drawPlay.id = song.id; opened = solo = null; pickWas = {}; $('hero').style.backgroundImage = `linear-gradient(#0000 30%,#0b1110e8),${U.pic(song.set)}`; requestAnimationFrame(() => { const l = $('sets'), b = l.querySelector('[aria-pressed=true]'); if (b) l.scrollTop = b.offsetTop - l.offsetTop - 100; }); }
  say('setname', S.name); say('setfeel', S.feel); genres($('gens'), GN.of(song.set), useGenre); say('gfeel', `${GL[GN.of(song.set)].name}: ${GL[GN.of(song.set)].feel}.`); drawSets(); drawMix();
  $('bars').replaceChildren(...a.sections.map(s => { const b = el('button', '', s.name); b.style.flex = `${s.l} 1 0`; b.dataset.s = s.s; b.onclick = () => { if (player?.on) player.seek(s.s); else start(s.s); }; return b; }));
  $('pnext').replaceChildren(row({ name: '멜로디', tag: !song.dev ? SM.ask.name + '와 발전시켜 비교하기' : offGenre() ? GL[song.dev.genre].name + '에 맞춰 쓴 버전이 있어요' : SM.ver.NAME[song.mel] || '두 버전 중 고르기' }, () => go('ver')), row({ name: '악기별 소리', tag: (n => n ? `${n}개 바꿈` : '번호로 골라 바꾸기')(Object.keys(picksOf(song.set)).length) }, () => $('voicesh').scrollIntoView({ behavior: 'smooth', block: 'start' })), ...(refit() ? [row({ name: '가사', tag: refit() }, () => go('words'))] : [])); $$('#forms button').forEach(b => { press(b, b.dataset.f === (song.form || 'full')); b.onclick = () => { song.form = b.dataset.f; remake(''); }; });
  say('fmsg', song.form === 'short' ? '1절과 후렴까지만 연주해요.' : '2절과 마지막 후렴까지 연주해요.'); $('pbpm').value = song.bpm; say('pbv', Math.round(song.bpm)); drawSetMsg(); A.drawChange(); head(); report();
}
/** 세트를 바꾸면 무엇에서 무엇으로, 어떤 악기 소리가 달라졌는지 목록 바로 아래에 보여 준다 */
let setWas = null; function drawSetMsg() { const w = setWas?.id === song.id && setWas.to === song.set ? setWas.from : null, X = SETS[song.set], Y = w && SETS[w]; if (!w) setWas = null; $('setback').hidden = !w; if (!w) return say('setmsg', '듣는 중에 누르면 그 자리에서 바로 바뀌어요.'); const n = Object.keys(X.parts).filter(p => p !== 'lead' && voiceOf(song.set, p) !== (Y.voices[p] ? voiceOf(w, p) : '')).map(p => X.parts[p]); say('setmsg', `${Y.name}에서 ${U.josa(X.name, '으로', '로')} 바꿨어요. ${n.length ? '소리가 달라진 악기: ' + n.join(', ') : '악기 소리는 그대로예요'}.`); txt($('setback'), `${U.josa(Y.name, '으로', '로')} 돌아가기`); $('setback').onclick = () => useSet(w); }
/** 켜고 끄기, 크기, 하나만 듣기를 지금 연주에 바로 */
function levels() { const v = lvOf(song.set); if (player) for (const p in SETS[song.set].parts) player.level(p, v[p] ?? 1); }
const lvOf = k => Object.fromEntries(Object.keys(SETS[k].parts).map(p => { const s = song.lv[k]?.[p] || { on: true, v: 1 }; return [p, solo && k === song.set ? (p === solo ? s.v || 1 : 0) : s.on ? s.v : 0]; }));
function ready() { if (!player || player.ctx !== ctx) { desk = SM.vox.desk(ctx, ctx.destination, { bpm: song.bpm, vox: [] }); player = E.player(ctx, desk.band); player.ctx = ctx; player.on_({ end: () => { head(); if (step === 'open') drawOpen(); SCREENS[step].end?.(); }, cue: (p, t0, spt) => desk.start(p, t0, spt), halt: () => desk.halt() }); } for (const k in SETS) { player.levels(k, lvOf(k)); player.picks(k, picksOf(k)); } player.put(song.set, playArr(song.set)); }
async function sounds(k, pick = picksOf(k), t = `${SETS[k].name} 악기 소리를 받고 있어요. 처음 한 번만 받아요.`) { const F = E.files(k, pick); if (F.every(n => E.buf.has(n))) return true; busy(t, 0); try { await E.load(AC(), F, v => busy(t, v)); E.tidy([...F, ...(player?.on ? E.files(player.set, picksOf(player.set)) : [])]); busy(''); return true; } catch (e) { fail(e, '악기 소리를 받지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.'); return false; } }
let want = 0; async function start(p) { const w = ++want, id = song.id, at = step; AC(); if (!await sounds(song.set) || w !== want || step !== at || song.id !== id) return; let vox = []; if (SCREENS[step].full) { vox = await SM.stems.list(song).catch(e => (fail(e, '녹음을 불러오지 못했어요. 반주만 들려 드릴게요.'), [])); if (w !== want || step !== at || song.id !== id) return; } sung = vox.map(v => v.line); ready(); desk.set({ bpm: song.bpm, vox, raw: false, space: 1, balance: 0, band: 0, ...(vox.length ? song.mix : {}) }); player.play(song.set, p ?? (player.song === id ? player.pos() : 0)); player.song = id; tickUI(); }
$('pp').onclick = () => { if (player?.on) { player.pause(); head(); } else start(); };
async function useSet(k) { if (k === song.set) return; const w = ++want; if (player?.on && !await sounds(k)) return; if (w !== want || step !== 'play') return; setWas = { id: song.id, from: song.set, to: k }; song.set = k; solo = null; const on = player?.on; if (on) { ready(); player.use(k); } else if (player) player.put(k, arrOf(k)), player.use(k); drawPlay(); save(); }
/** 발전시킨 멜로디가 다른 장르에 맞춰 쓴 것인가 */
const offGenre = () => !!song.dev?.genre && song.dev.genre !== GN.of(song.set);
/** 다시 맞출 것: 글자 수가 어긋난 가사와 멜로디가 바뀐 녹음을 센다. 지우지는 않는다 */
function refit() {
  if (!SM.stems || !(song.lyrics || song.takes)) return ''; const T = SM.stems, X = T.lines(arrOf());
  const w = X.filter(l => l.key === l.text && T.text(song, l) && SM.words.syl(T.text(song, l)).length !== l.notes.length).length, r = X.filter(l => { const t = T.take(song, l); return t && T.slot(song, l).own && T.stale(song, l, t); }).length;
  const o = []; if (w) o.push('가사 ' + w + '줄'); if (r) o.push('노래 ' + r + '줄'); return o.length ? o.join(', ') + ' 다시 맞추기' : '';
}
/** 장르를 바꾼다: 세트, 빠르기, 곡 구성, 연주법이 따라간다. 흥얼거린 멜로디, 가사, 녹음은 그대로 둔다 */
async function useGenre(g) {
  const was = GN.of(song.set); if (g === was) return; const s = song, k = s.gset?.[g] || GL[g].set, w = ++want, on = player?.on; if (on && !await sounds(k)) return; if (w !== want || step !== 'play' || song !== s) return;
  const a = arrOf(s.set), p = player && player.song === s.id ? player.pos() : 0, sec = a.sections.findLast(x => x.s <= p) || a.sections[0], b0 = s.bpm, sang = Object.values(s.takes || {}).some(t => t.list.length); if (on) player.pause();
  if (!s.v) s.og ??= was; (s.gset ??= {})[was] = s.set; s.bpm0 ??= s.bpm; (s.gbpm ??= {})[was] = s.bpm; s.set = k; solo = null; const [lo, hi] = GL[g].bpm; if (!sang) s.bpm = s.gbpm[g] ?? Math.max(lo, Math.min(hi, s.bpm0)); arrs = {}; note('me', '장르를 ' + GN.ro(g) + ' 고름');
  const n = arrOf(k), to = n.sections.find(x => x.id === sec.id) || n.sections.find(x => x.id === 'c1'), q = p ? to.s + Math.min(p - sec.s, to.l - 1) : 0; desk?.set({ bpm: s.bpm }); if (player) { ready(); player.use(k); if (on) player.play(k, q); else player.seek(q); } drawPlay(); save();
  const say1 = ['장르를 ' + GN.ro(g) + ' 바꿨어요.']; if (s.bpm !== b0) say1.push('빠르기도 ' + Math.round(b0) + '에서 ' + Math.round(s.bpm) + '로 맞췄어요.'); else if (sang && (b0 < lo || b0 > hi)) say1.push('부른 노래가 있어서 빠르기는 그대로 뒀어요.'); if (offGenre() && s.mel && s.mel !== 'keep') say1.push('멜로디는 ' + GL[s.dev.genre].name + '에 맞춰 쓴 그대로예요. 아래 멜로디에서 새로 부탁할 수 있어요.'); say('pmsg', say1.join(' ')); if (on) tickUI();
}
/** 악기 하나의 소리를 바꾼다. 멈춰 있으면 들려주려고 재생한다 */
async function usePick(p, id) {
  const w = ++want, k = song.set, s = song, o = { ...picksOf(k) }; if (id === SETS[k].voices[p]) delete o[p]; else o[p] = id;
  if (!await sounds(k, o, `${Vs[id].name} 소리를 받고 있어요. 처음 한 번만 받아요.`) || w !== want || step !== 'play' || song !== s || song.set !== k) return;
  if (id !== voiceOf(k, p)) pickWas[k + p] = voiceOf(k, p); (song.pick ??= {})[k] = o; save(); if (player?.on) { ready(); player.refresh(); } else start(); drawMix(); report();
}
$('newamp').onclick = () => { const o = { ...song.pick[song.set] }, old = OLDAMP[song.set]; for (const p in old) if (o[p] === old[p]) delete o[p]; song.pick[song.set] = o; save(); if (player?.on) sounds(song.set).then(ok => { if (ok && player?.on) { ready(); player.refresh(); } }); else start(); drawMix(); report(); };
$('unpick').onclick = () => { song.pick[song.set] = {}; save(); if (player?.on) sounds(song.set).then(ok => { if (ok && player?.on) { ready(); player.refresh(); } }); drawMix(); report(); };
function remake(msg) { arrs = {}; desk?.set({ bpm: song.bpm }); const on = player?.on, p = player?.pos() || 0; if (player) { if (on) player.pause(); ready(); if (on) player.play(song.set, p); } drawPlay(); save(); if (msg) say('pmsg', msg); }
$('pbpm').oninput = e => say('pbv', e.target.value); $('pbpm').onchange = e => { song.bpm = song.bpm0 = +e.target.value; remake(''); };
function head() { if (step !== 'play') return; const a = arrOf(song.set), p = player && player.song === song.id ? Math.min(player.pos(), a.total - .01) : 0, s = a.sections.findLast(s => s.s <= p) || a.sections[0], c = a.chords.findLast(c => c.s <= p + .1) || a.chords[0]; txt($('pp'), hearing()); const B = $('bars'), i = a.sections.indexOf(s), el = B.children[i]; if (el) $('ph').style.left = el.offsetLeft + el.offsetWidth * (p - s.s) / s.l + 'px'; [...B.children].forEach((b, j) => j === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')); say('chord', c.name); say('where', `${s.name} ${((p - s.s) >> 4) + 1}마디`); }
function tickUI() { cancelAnimationFrame(tickUI.r); const f = () => { head(); if (player?.on && step === 'play') tickUI.r = requestAnimationFrame(f); }; f(); }

let ends = {}; Object.assign(A, { AC, go, save: () => save(), note, sounds, start, arrOf, picksOf, lvOf, stopAll, hear, tone, openSong, kname, lenOf, edits,
  ready, offGenre, refit, build, remake, clear() { arrs = {}; },
  /** 열지 않은 곡을 잠깐 들여다본다: f 안에서만 그 곡이 지금 곡이 된다. f는 기다리는 일이 없어야 한다 */
  peek(s, f) { const was = [song, arrs, solo]; keepAmp(s); song = s; arrs = {}; solo = null; try { return f(); } finally { [song, arrs, solo] = was; } }, setSung(L) { sung = L; }, get pcm() { return pcm; }, picked(id) { picked = id; },
  /** 다른 파일의 화면을 끼운다: name은 section 번호(s-이름) */
  screen(name, def) { SCREENS[name] = def; } });

/* ── 느낌 알리기 ── */
const changedSounds = () => Object.entries(picksOf(song.set)).map(([p, id]) => `, ${SETS[song.set].parts[p]} ${choices(p).indexOf(id) + 1}번 ${Vs[id].name}`).join('');
function report() { const S = SETS[song.set]; $('voicel').hidden = song.src === 'sample' || !dbase; $('report').value = `${[...moods].join(', ') || '(느낌을 적어 주세요)'}\n곡: ${song.name}, 세트: ${S.name}(${S.genre})${changedSounds()}, 빠르기 ${Math.round(song.bpm)}, ${kname(song.key)}, 화음 ${A.harmNo()}번, 연주 ${A.seedNo()}번\n읽은 음 ${song.auto.length}개 중 고친 음 ${edits(song)}개${song.src === 'sample' ? ' (연습 멜로디)' : ''}`; }
$$('#moods button').forEach(b => { press(b, false); b.onclick = () => { const t = b.textContent; moods.has(t) ? moods.delete(t) : moods.add(t); press(b, moods.has(t)); report(); }; });
$('rcopy').onclick = () => navigator.clipboard.writeText($('report').value).then(() => say('rmsg', '복사했어요. 채팅에 붙여 넣어 주세요.')).catch(() => { $('report').select(); say('rmsg', '글을 길게 눌러 복사해 주세요.'); });
let dbase = null; window.claude?.use?.('db').then(d => { dbase = d; if (step === 'play') report(); }).catch(() => {});
/** 버튼을 누른 때만: 흥얼거림을 16 kHz로 줄여 이 비공개 페이지의 저장 공간에 나눠 담는다 */
async function shareVoice() { const id = `${song.id}_${Date.now().toString(36)}`, r = pcm.sr / 16000, n = pcm.x.length / r | 0, i = new Int16Array(n); for (let k = 0; k < n; k++) { let s = 0, c = 0; for (let j = k * r | 0; j < (k + 1) * r; j++) { s += pcm.x[j] || 0; c++; } i[k] = Math.max(-1, Math.min(1, s / c)) * 32767; } const u = new Uint8Array(i.buffer), Z = 120000, m = Math.ceil(u.length / Z); for (let p = 0; p < m; p++) { let s = ''; const c = u.subarray(p * Z, p * Z + Z); for (let j = 0; j < c.length; j += 8192) s += String.fromCharCode(...c.subarray(j, j + 8192)); await dbase.doc(`humparts/${id}_${p}`).set({ b: btoa(s) }); } await dbase.doc('hums/' + id).set({ at: Date.now(), name: song.name, parts: m, sr: 16000, rbpm: song.rbpm, t0: song.t0, lat: song.lat ?? null, key: song.key, auto: song.auto, notes: song.notes, gone: song.gone || 0 }); return id; }
window.claude?.use?.('room').then(async r => { const can = await r?.canSendToClaudeSession?.().catch(() => 'off'); $('send').hidden = can !== 'available'; const deliver = 'userActivation' in MessageEvent.prototype ? 'send' : 'stage'; $('send').onclick = () => { say('rmsg', ''); r.sendToClaudeSession({ choice: $('report').value }, { deliver }).then(() => say('rmsg', '채널을 확인해 주세요.')).catch(() => say('rmsg', '전달되지 않았을 수 있어요. 글을 복사해 채팅에 붙여 넣어 주세요.')); }; }).catch(() => {});
$('voice').onclick = async () => { if (!pcm || !dbase) return say('rmsg', '지금은 녹음을 올릴 수 없어요.'); $('voice').disabled = true; say('rmsg', '녹음을 올리고 있어요.'); try { await shareVoice(); say('rmsg', '녹음을 올렸어요. 위의 글도 함께 보내 주세요.'); } catch (r) { console.error(r); say('rmsg', '녹음을 올리지 못했어요. 잠시 뒤 다시 눌러 주세요.'); } $('voice').disabled = false; };

/* ── 시작 ── */
addEventListener('resize', () => { if (step === 'play') head(); if (step === 'home') drawHome.place?.(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && ctx && ctx.state !== 'running') ctx.resume(); });
const boot = d => { const at = d?.step ? d : DB.pref.get('at', {}); if (at.step === 'album') return go('album'); if (at.id && at.step !== 'home' && at.step !== 'hum') openSong(at.id, at.step); else go(at.step === 'hum' && DB.pref.get('asked', false) ? 'hum' : 'home'); };
A.boot = () => { window.claude?.hot?.snapshot?.(() => ({ step, id: song?.id })); window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(); };
globalThis.APP = { get song() { return song; }, get player() { return player; } };
}
