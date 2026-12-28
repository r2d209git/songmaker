/* 앨범: 곡을 묶은 목록과 소리. 앨범에는 곡의 이름표(id)만 담고 곡은 건드리지 않는다. 그래서 곡을 고치거나 노래를 부르면 앨범에도 저절로 바뀐다.
   앨범 = { id, at, name, artist, songs: [곡 id], cover: { pic, c, photo } }
   섞은 소리(MP3)는 한 번 만들면 mixes에 기억해 두고, 곡이 바뀌면(sig가 달라지면) 새로 만든다. 언제든 다시 만들 수 있는 것이라 지워져도 된다. */
(globalThis.SM ??= {}).album = (() => {
  const A = SM.app, DB = SM.store, U = SM.ui, T = SM.stems, G = SM.genres;
  /** 섞는 방법(vox, master, engine)을 크게 바꾸면 하나 올린다. 그러면 기억해 둔 소리를 모두 새로 만든다 */
  const MIXV = 1;
  const PICS = [['mic', '마이크'], ['lamp', '등불'], ['blind', '창가'], ['keys', '건반'], ['deck', '테이프']];
  const all = async () => (await DB.albums.all()).sort((a, b) => b.at - a.at), get = id => DB.albums.get(id);
  const save = al => { al.at = Date.now(); return DB.albums.put(al); };
  const having = async id => (await all()).filter(al => al.songs.includes(id));
  const isNew = n => ({ id: 'a' + Date.now().toString(36), at: Date.now(), name: n ? `앨범 ${n + 1}` : '첫 앨범', artist: DB.pref.get('artist', ''), songs: [], cover: { pic: PICS[n % 5][0], c: n % 5 } });
  /** 앨범에 실제로 남아 있는 곡들. 순서는 앨범을 따른다 */
  async function songs(al) { const o = []; for (const id of al.songs) { const s = await DB.songs.get(id); if (s?.notes?.length) o.push(s); } return o; }
  const memo = new Map();
  /** 곡 요약: 길이, 부를 줄, 부른 줄 */
  function facts(s) {
    const k = s.id + '|' + s.at, m = memo.get(k); if (m) return m; let f; try { f = A.peek(s, () => { const c = T.count(s); return { len: A.lenOf(s), all: c.all, done: c.done }; }); } catch (e) { console.error(e); f = { len: A.lenOf(s), all: 0, done: 0 }; }
    f.kind = !f.done ? '연주곡' : f.done < f.all ? `${f.all}줄 중 ${f.done}줄` : ''; memo.set(k, f); return f;
  }
  const hash = t => { let a = 0x811c9dc5, b = 5381; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193) >>> 0; b = (Math.imul(b, 33) + c) >>> 0; } return a.toString(36) + b.toString(36); };
  /** 소리에 영향을 주는 것만 모은 표시. 제목이나 가사를 고친 것으로는 바뀌지 않는다 */
  function sig(s) { return A.peek(s, () => { const k = s.set, p = A.picksOf(k), S = SM.sets[k], V = Object.keys(S.voices).map(x => p[x] || S.voices[x]); return hash(JSON.stringify([MIXV, k, p, A.lvOf(k), s.notes.map(n => [n.s, n.l, n.p]), s.key, s.bpm, s.seed, s.harm, s.form, s.tr, s.mel, s.v, s.og, s.dev && s.mel && s.mel !== 'keep' ? s.dev : 0, { level: 1, balance: 0, band: 0, space: 1, raw: false, ...s.mix }, Object.entries(s.takes || {}).map(([l, t]) => [l, t.pick, t.list.map(q => [q.id, q.nudge, q.auto, q.pre, q.tr])]), S, V.map(v => SM.voices[v]), SM.loud, ...(SM.singer?.who(s) !== 'mic' && SM.singer ? [SM.singer.who(s), T.lines().map(l => T.take(s, l)?.id)] : [])])); }); }

  /* 섞기는 한 번에 하나씩 */
  let chain = Promise.resolve(); const live = new Map(), room = new Map();
  /** 다른 섞기가 끝난 뒤에 f를 한다. 그동안 진행 글은 숨긴다 */
  const queue = f => chain = chain.catch(() => {}).then(async () => { U.hush(() => {}); try { return await f(); } finally { U.hush(null); } });
  /** 곡 하나를 완성된 소리(MP3)로. 이미 만든 것이 있으면 그대로 준다. onp(0~1) */
  async function mix(id, onp) {
    const s = await DB.songs.get(id); if (!s) throw new Error('곡 없음'); const g = sig(s), key = id + g, had = room.get(id)?.sig === g ? room.get(id) : await DB.mixes.get(id); if (had?.sig === g) return had;
    if (live.has(key)) { live.get(key).on.add(onp); return live.get(key).job; } const on = new Set([onp]), tell = v => on.forEach(f => f?.(v));
    const job = queue(async () => { try { tell(0); const b = await SM.mixer.render(s, v => tell(.05 + v * .65)); if (!b) throw new Error('sounds'); const r = await SM.mixer.finish(b, 'mp3', v => tell(.7 + v * .3)), m = { id, sig: g, blob: r.ok, dur: b.duration, info: r.info, at: Date.now() }; room.clear(); room.set(id, m); const q = await DB.room(); if (!q || q.left > 1.5e8) await DB.mixes.put(m); tell(1); return m; } finally { live.delete(key); } }); live.set(key, { job, on }); return job;
  }
  const ready = async id => { const s = await DB.songs.get(id); return !!s && ((await DB.mixes.get(id))?.sig === sig(s)); };

  /* 이어 듣기: 만들어 둔 소리를 차례로 튼다. 화면을 꺼도 이어진다 */
  let au = null, st = { al: null, list: [], i: 0, on: false, wait: false }, tok = 0, url = '', hear = () => {}, unlocked = false;
  const QUIET = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';
  function el() { if (au) return au; au = new Audio(); au.preload = 'auto'; au.addEventListener('ended', () => { if (!st.on || st.wait) return; st.i + 1 < st.list.length ? run(st.i + 1) : (stop(), st.i = 0, tell('end')); }); au.addEventListener('timeupdate', () => tell('time')); au.addEventListener('pause', () => { if (st.on && !st.wait && !au.ended) { st.on = false; tell(); } }); au.addEventListener('play', () => { if (!st.on && !st.wait && url) { st.on = true; tell(); } }); return au; }
  const tell = (w, x) => hear(w || 'state', x);
  async function run(i) {
    const t = ++tok, s = st.list[i]; st.i = i; st.on = st.wait = true; st.v = 0; el().pause(); tell(); let m; try { m = await mix(s.id, v => { if (t === tok) { st.v = v; tell('make', v); } }); } catch (e) { if (t !== tok) return; console.error(e); st.on = st.wait = false; return tell('fail', e); } if (t !== tok) return;
    if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(m.blob); au.src = url; st.dur = m.dur; st.sig = m.sig; try { await au.play(); st.wait = false; } catch (e) { if (t !== tok) return; st.on = st.wait = false; return tell(e.name === 'NotAllowedError' ? 'again' : 'fail', e); } if (t !== tok) return; media(); tell(); ahead(t);
  }
  /** 듣는 동안 다음 곡들을 미리 만든다 */
  async function ahead(t) {
    for (let j = st.i + 1; j < st.list.length && t === tok; j++) await mix(st.list[j].id, v => { if (t === tok) tell('ahead', [j, v]); }).catch(console.error); if (t === tok) tell('ahead', null);
  }
  function play(al, list, i) { A.AC(); el(); if (!unlocked) { unlocked = true; au.src = QUIET; au.play().catch(() => {}); } if (st.al?.id === al.id && i === undefined && url && !st.wait && au.currentTime && !au.ended && st.list[st.i]?.id === list[st.i]?.id) { st.list = list; st.on = true; const t = ++tok; return au.play().then(() => { tell(); ahead(t); }).catch(e => { st.on = false; tell('fail', e); }); } st.al = al; st.list = list; return run(Math.min(i ?? 0, list.length - 1)); }
  function pause() { tok++; st.on = st.wait = false; au?.pause(); tell(); }
  function stop() { tok++; st.on = st.wait = false; if (au) { au.pause(); if (url) { au.removeAttribute('src'); au.load(); URL.revokeObjectURL(url); url = ''; } } }
  /** 앨범 화면을 다시 그릴 때: 듣던 곡이 그사이 바뀌었거나 빠졌으면 처음부터 새로 */
  function refresh(L) { const s = st.list[st.i], n = L.findIndex(x => x.id === s?.id); if (n < 0 || st.sig && sig(L[n]) !== st.sig) { stop(); st.al = null; st.i = 0; } else if (!st.on) { st.list = L; st.i = n; } }
  const step = d => { const i = st.i + d; if (i >= 0 && i < st.list.length) run(i); else if (d < 0) seek(0); };
  const seek = t => { if (url && !st.wait) au.currentTime = Math.max(0, Math.min(t, st.dur - .1)); };
  function media() { const M = navigator.mediaSession; if (!M || typeof MediaMetadata === 'undefined') return; try { const s = st.list[st.i], c = st.al.cover; M.metadata = new MediaMetadata({ title: s.name, artist: st.al.artist || '', album: st.al.name, artwork: [{ src: c.photo || new URL(`img/${c.pic}.webp`, location.href).href, sizes: '720x720' }] }); for (const [k, f] of [['play', () => au.play()], ['pause', pause], ['nexttrack', () => step(1)], ['previoustrack', () => au.currentTime > 4 ? seek(0) : step(-1)]]) M.setActionHandler(k, f); } catch (e) { console.error(e); } }

  /* 곡을 지우면 앨범에서도 뺀다. 앨범은 남긴다 */
  A.ondelete.push(async s => { for (const al of await having(s.id)) { al.songs = al.songs.filter(i => i !== s.id); await DB.albums.put(al); } await DB.mixes.del(s.id); if (st.list.some(x => x.id === s.id)) { stop(); st.al = null; } });
  return { PICS, all, get, save, having, isNew, songs, facts, sig, queue, refresh, mix, ready, play, pause, stop, seek, step, get state() { return st; }, get time() { return url && au ? au.currentTime : 0; }, listen(f) { hear = f; }, genre: s => G.list[G.of(s.set)]?.name || SM.sets[s.set].genre };
})();
