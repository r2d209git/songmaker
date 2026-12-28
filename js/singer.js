/* 노래할 목소리: 직접(mic), 내 목소리 샘플(me), 샘플 가수(f1…m3). 고른 목소리로 가사와 멜로디를 부르게 한다.
   song.singer = 고른 목소리(없으면 직접). song.ai = { 목소리: { 줄이름: 녹음 } }. 직접 부른 녹음(song.takes)은 건드리지 않는다.
   소리는 직접 부른 녹음과 같은 자리(DB.audio)에 두므로 섞기, 앨범, 작업 파일이 똑같이 다룬다. */
(globalThis.SM ??= {}).singer = (() => {
  const A = SM.app, DB = SM.store, V = SM.voice, VER = 1, LIST = SM.singers; const who = s => s?.singer || 'mic', info = id => LIST.find(x => x.id === id);

  /* ── 내려받은 모델과 내 목소리 샘플을 두는 자리(이 브라우저 안) ── */
  let dbp = null; const mem = new Map(), db = () => dbp ??= new Promise((r, j) => { const q = indexedDB.open('song-app-voice', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onsuccess = () => r(q.result); q.onerror = () => j(q.error); });
  const kv = async (mode, f) => { const d = await db(); return new Promise((r, j) => { const t = d.transaction('kv', mode), q = f(t.objectStore('kv')); t.oncomplete = () => r(q?.result); t.onerror = t.onabort = () => j(t.error); }); };
  const get = async k => { try { return await kv('readonly', s => s.get(k)) ?? mem.get(k); } catch { return mem.get(k); } }, put = async (k, v) => { mem.set(k, v); try { await kv('readwrite', s => s.put(v, k)); mem.delete(k); return true; } catch { return false; } }, del = async k => { mem.delete(k); try { await kv('readwrite', s => s.delete(k)); } catch {} };
  /** 진행률을 알리며 받는다 */
  async function fetchAll(files, tell) { const out = [], all = files.reduce((s, f) => s + f[1], 0); let got = 0; for (const [url, size] of files) { const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status); const R = r.body?.getReader(); if (!R) { out.push(await r.arrayBuffer()); got += size; tell(got / all); continue; } const P = []; let n = 0; for (;;) { const { done, value } = await R.read(); if (done) break; P.push(value); n += value.length; tell(Math.min(1, (got + n) / all)); } const b = new Uint8Array(n); let o = 0; for (const p of P) { b.set(p, o); o += p.length; } out.push(b.buffer); got += size; } return out; }
  const MODEL = [['voice/run.bin', 14848852], ['voice/vocoder.bin', 28449679]], MKEY = 'model-1';

  /* ── 워커 ── */
  let pool = null, no = 0; const wait = new Map();
  let blob = false; function spawn() { const u = new URL('js/singer_w.js', location.href).href, w = new Worker(blob ? URL.createObjectURL(new Blob([`import ${JSON.stringify(u)};`], { type: 'text/javascript' })) : u, { type: 'module' }), o = { w, busy: false, has: '', call(op, a, tr) { return new Promise((r, j) => { const id = ++no; wait.set(id, [r, j, o]); w.postMessage({ no: id, op, ...a }, tr || []); }); } }; w.onmessage = e => { const p = wait.get(e.data.no); wait.delete(e.data.no); e.data.err ? p?.[1](new Error(e.data.err)) : p?.[0](e.data.ok); }; w.onerror = e => { e.preventDefault?.(); for (const [k, p] of wait) if (p[2] === o) { wait.delete(k); p[1](new Error('worker ' + (e.message || ''))); } if (pool?.includes(o)) pool = null; }; return o; }
  /** 모델을 받아 워커를 준비한다. 워커 파일에 붙은 보안 규칙이 막으면 페이지의 규칙을 물려받는 방식(blob)으로 한 번 더 해 본다. 힘이 좋은 기기에서는 두 줄을 나란히 부른다 */
  let loading = null; async function engine(tell = () => {}) {
    if (pool) return pool; return loading ??= (async () => { try { let m = await get(MKEY); if (!m) { const [run, model] = await fetchAll(MODEL, tell); m = { run, model }; await put(MKEY, m); } tell(1); const many = (navigator.deviceMemory || 4) >= 8 && (navigator.hardwareConcurrency || 2) >= 6, kept = !mem.has(MKEY); let P = [spawn()];
      const load = async p => { m ||= await get(MKEY); const x = m; if (kept) m = null; await p.call('load', x, kept ? [x.run, x.model] : []); }; /* 큰 덩어리가 두 벌 남지 않게 넘겨준다 */
      try { await load(P[0]); } catch (e) { console.error(e); P[0].w.terminate(); blob = !blob; P = [spawn()]; try { await load(P[0]); } catch { P[0].w.terminate(); blob = !blob; throw e; } } if (many) { const p = spawn(); await load(p).then(() => P.push(p)).catch(() => p.w.terminate()); } m = null; return pool = P; } finally { loading = null; } })();
  }
  const have = async () => !!pool || !!(await get(MKEY));

  /* ── 목소리 ── */
  const near = new Map();
  /** {clips, seg, f0, kind, at}: 샘플 가수는 파일에서, 내 목소리는 보관함에서 */
  async function voice(id, tell = () => {}) {
    if (near.has(id)) return near.get(id); let v;
    if (id === 'me') { v = await get('me'); if (!v?.seg) throw new Error('no voice'); }
    else { const s = info(id), [ab] = await fetchAll([[`voice/singer-${id}.mp3`, 1.4e6]], tell), b = await new OfflineAudioContext(1, 1, V.SR).decodeAudioData(ab), x = b.getChannelData(0); let p = 0; for (let i = 0; i < V.SR * .2; i++) if (Math.abs(x[i]) > Math.abs(x[p])) p = i; const pk = Math.abs(x[p]); let a = p; while (a > 0 && a > p - 60 && Math.abs(x[a - 1]) > pk * .4) a--; const d = a - Math.round(.1 * V.SR); v = { f0: s.f0, kind: s.kind, seg: s.seg, at: 1, clips: s.at.map(([o, n]) => x.slice(o + d, o + d + n)) }; }
    near.clear(); near.set(id, v); return v;
  }
  const mine = () => get('me');
  /** 녹음한 문장들을 저장하고 소리마다 나눈다. clips: [{x: Int16Array, sr, ok: 이미 다듬은 것}]. bad는 글과 잘 안 맞는 문장 */
  async function enroll(clips) { const [w] = await engineLite(), r = await w.call('enroll', { clips }), v = { clips: r.clips, seg: r.seg, bad: r.bad, f0: r.f0, kind: r.kind, at: Date.now() }; near.delete('me'); const ok = await put('me', v); for (let i = 0; i < V.LINES.length; i++) await del('d' + i); return { ...v, ok }; }
  /** 읽다가 멈춘 문장들도 남겨 둔다 */
  const draft = { get: i => get('d' + i), put: (i, c) => put('d' + i, c), del: i => del('d' + i) };
  /** 모델 없이도 되는 일(나누기)만 할 때 */
  let lite = null; const engineLite = async () => pool || (lite ??= [spawn()]);

  /* ── 한 곡 부르기 ── */
  const T = () => SM.stems, q = s => 15 / s.bpm, units = (song, l) => T().units(song, l).map((u, i) => ({ t: u.t, sp: !i || !!u.sp, s: (u.s - l.s) * q(song), l: u.l * q(song), p: u.p, more: u.more.map(m => ({ s: (m.s - l.s) * q(song), l: m.l * q(song), p: m.p })) }));
  const hash = t => { let a = 0x811c9dc5, b = 5381; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193) >>> 0; b = (Math.imul(b, 33) + c) >>> 0; } return a.toString(36) + b.toString(36); };
  /** 이 줄의 소리를 정하는 것: 글자, 음, 빠르기, 목소리. 같으면 다시 만들지 않고, 되풀이되는 후렴은 한 번만 만든다 */
  const sigOf = (song, l, at) => hash(JSON.stringify([VER, who(song), at, song.bpm, oct(song), T().units(song, l).map(u => [u.t, !!u.sp, u.s - l.s, u.l, u.p, u.more.map(m => [m.s - l.s, m.l, m.p])])]));
  const all = (song, w = who(song)) => song.ai?.[w] || {};
  /** 이 줄에 쓸 소리. 같은 가사와 멜로디로 만든 다른 자리의 것도 쓴다. 없으면 예전에 만든 것(다시 부르게 해야 함) */
  function take(song, l) { const M = all(song), at = song.aiAt?.[who(song)], g = sigOf(song, l, at), own = M[l.key]; if (own?.sig === g) return own; return Object.values(M).find(t => t.sig === g) || own || null; }
  const fresh = (song, l, t) => t?.sig === sigOf(song, l, song.aiAt?.[who(song)]);
  /** 몇 옥타브로 부를까: 말하는 높이에서 편하게 올라간 자리에 가까운 쪽 */
  const REACH = { f: 7, m: 10 }, spot = song => { const k = who(song), i = info(k); return i ? { f0: i.f0, kind: i.kind } : song.aiVoice || null; };
  const middle = song => { const N = T().lines(A.arrOf()).flatMap(l => l.notes.map(n => n.p)).sort((a, b) => a - b); return N.length ? N[N.length >> 1] : 64; };
  function oct(song) { const v = spot(song); if (!v) return 0; const m = middle(song) - (song.tr || 0), want = v.f0 + REACH[v.kind]; return [-24, -12, 0, 12].reduce((b, o) => Math.abs(m + o - want) < Math.abs(m + b - want) - (o ? .5 : 0) ? o : b, 0); }
  /** 이 목소리에 더 편한 키(반음). 지금이 괜찮으면 null */
  function key(song) { const v = spot(song); if (!v) return null; const m = middle(song) - (song.tr || 0) + oct(song), d = Math.max(-7, Math.min(7, Math.round(v.f0 + REACH[v.kind] - m))); return Math.abs(d - (song.tr || 0)) >= 2 && d < (song.tr || 0) ? d : null; }

  let job = null;
  /** 부를 줄을 차례로 만든다. onl(줄, 다 된 수, 전체), tell(글, 진행) */
  async function make(song, { only, tell = () => {}, onl = () => {}, alive = () => true } = {}) {
    if (job) throw new Error('busy'); const me = job = { stop: false }; let keep = null; try { keep = await navigator.wakeLock?.request('screen'); } catch {}
    try {
      const w = who(song), P = await engine(v => tell(`노래하는 도구를 받고 있어요. 처음 한 번만 받아요(45MB).`, v)); if (me.stop) return false; const v = await voice(w, x => tell('목소리를 받고 있어요.', x)); if (me.stop || who(song) !== w) return false;
      if (w === 'me') { (song.aiAt ??= {}).me = v.at; song.aiVoice = { f0: v.f0, kind: v.kind }; } const at = song.aiAt?.[w], o = oct(song), L = only ? [only] : T().lines(), seen = new Set(), Q = [];
      for (const l of L) { const g = sigOf(song, l, at); if (seen.has(g)) continue; seen.add(g); if (!only && fresh(song, l, take(song, l))) continue; Q.push({ l, g, U: units(song, l) }); }
      const total = Q.length; let done = 0; tell('노래하고 있어요.', 0); if (!total) return true;
      const run = async p => { const h = w + '|' + v.at; if (p.has !== h) { await p.call('open', { id: w, clips: v.clips, seg: v.seg }); p.has = h; } while (Q.length && !me.stop) {
        const { l, g, U } = Q.shift(), old = all(song, w)[l.key], seed = only ? (old?.seed || 1) + 1 : 1, r = await p.call('line', { id: w, U, base: v.f0, shift: o, seed }); if (!alive()) me.stop = true; if (me.stop || who(song) !== w) return; const t = { id: 'a' + Date.now().toString(36) + (++no), at: Date.now(), src: 'ai', who: w, sig: g, seed, sr: V.SR, pre: r.pre, auto: 0, nudge: 0, bpm: song.bpm, tr: song.tr || 0, notes: T().rel(l, song.tr) };
        if (!await DB.audio.put({ id: `${song.id}/${t.id}`, sr: V.SR, x: r.x })) throw Object.assign(new Error('store'), { why: '저장 자리가 모자라요. 안 쓰는 곡이나 녹음을 지우고 다시 눌러 주세요.' }); const M = (song.ai ??= {})[w] ??= {}, was = M[l.key]; M[l.key] = t; if (was) await DB.audio.del(`${song.id}/${was.id}`); done++; await onl(l, done, total); tell('노래하고 있어요.', done / total); } };
      await Promise.all(P.map(run)); return !me.stop;
    } finally { keep?.release?.(); if (job === me) job = null; }
  }
  const stop = () => { if (job) job.stop = true; };
  /** 목소리를 바꾼다. 가사, 멜로디, 직접 부른 녹음, 다른 목소리로 만든 노래는 모두 남는다 */
  function choose(song, id) { stop(); if (id === 'mic') delete song.singer; else song.singer = id; }
  const forget = async () => { await del('me'); near.delete('me'); }, name = id => id === 'mic' ? '직접 부르기' : id === 'me' ? '내 목소리 샘플' : info(id)?.name || id;
  A.ondelete.push(async song => { stop(); for (const M of Object.values(song.ai || {})) for (const t of Object.values(M)) await DB.audio.del(`${song.id}/${t.id}`); });
  return { LIST, who, info, name, take, fresh, make, stop, choose, key, oct, have, mine, enroll, draft, forget, voice, get running() { return !!job; } };
})();
