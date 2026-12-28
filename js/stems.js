/* 녹음한 줄 관리: 원본은 그대로 저장하고, 다듬은 소리는 그때그때 만들어 기억해 둔다.
   song.takes = { 줄이름: { pick: 고른 녹음, list: [{id, at, src, pre, auto, nudge, bpm, tr, notes, text, clicks}] } }
   pre: 녹음 안에서 줄의 첫 칸이 놓이는 때(초, 기기 지연까지 넣은 값). src는 나중에 AI가 부른 것(ai)과 구별하려고 적는다. */
(globalThis.SM ??= {}).stems = (() => {
  const A = SM.app, DB = SM.store, W = SM.words, C = SM.compose; let wk = null, no = 0; const wait = new Map(), cache = new Map();
  function polish(x, sr, notes, o) {
    const local = async () => { if (!SM.tune) await new Promise((r, j) => { const s = document.createElement('script'); s.src = 'js/tune.js'; s.onload = r; s.onerror = j; document.head.append(s); }); return SM.tune.run(x, sr, notes, o); };
    if (wk === false) return local(); if (!wk) { try { wk = new Worker('js/tuner.js'); wk.onmessage = e => { const p = wait.get(e.data.id); wait.delete(e.data.id); e.data.ok ? p?.[0](e.data.ok) : p?.[1](new Error(e.data.err)); }; wk.onerror = e => { e.preventDefault?.(); wk.terminate(); wk = false; for (const p of wait.values()) p[1](new Error('worker')); wait.clear(); }; } catch { wk = false; return local(); } }
    return new Promise((r, j) => { const id = ++no; wait.set(id, [r, j]); wk.postMessage({ id, x, sr, notes, o }); }).catch(e => { if (wk === false) return local(); throw e; });
  }
  const linesMemo = new WeakMap(), lines = (arr = A.arrOf()) => { let L = linesMemo.get(arr); if (!L) linesMemo.set(arr, L = W.lines(arr)); return L; };
  const text = (song, l) => song.lyrics?.lines?.[l.text]?.t || '';
  /** 부를 음: 가사를 얹은 모양 그대로, 한 글자를 여러 음으로 끄는 곳까지 */
  const units = (song, l) => W.fit(l.notes, text(song, l)), flat = U => U.flatMap(u => u.more.length ? [{ s: u.s, l: u.more[0].s - u.s, p: u.p }, ...u.more] : [{ s: u.s, l: u.l, p: u.p }]);
  /** 대신 부르는 목소리를 골랐으면 그 목소리로 만든 것 하나(singer.js) */
  const voiced = song => !!SM.singer && SM.singer.who(song) !== 'mic', slot = (song, l) => { if (voiced(song)) { const t = SM.singer.take(song, l); return t && { key: l.key, own: true, pick: t.id, list: [t] }; } const own = song.takes?.[l.key]; if (own?.list.length) return { key: l.key, own: true, ...own }; for (const p of l.part === 'c3' ? ['c2', 'c1'] : l.part === 'c2' ? ['c1'] : []) { const c = song.takes?.[`${p}:${l.i}`]; if (c?.list.length) return { key: `${p}:${l.i}`, own: false, ...c }; } return null; };
  const take = (song, l) => { const s = slot(song, l); return s && (s.list.find(t => t.id === s.pick) || s.list.at(-1)); };
  const rel = (l, tr) => flat(units(A.song, l)).map(n => ({ s: n.s - l.s, l: n.l, p: n.p }));
  /** 녹음한 뒤 멜로디가 바뀌었나 */
  const stale = (song, l, t) => { if (t.src === 'ai') return !SM.singer.fresh(song, l, t); const a = l.notes.map(n => `${n.s - l.s},${n.p - (song.tr || 0)}`).join(), b = t.shape; return !!b && a !== b; }, shape = (song, l) => l.notes.map(n => `${n.s - l.s},${n.p - (song.tr || 0)}`).join();
  const eff = t => t.pre + (t.auto || 0) + (t.nudge || 0) / 1000;
  /** 한 녹음의 다듬은 소리와 다듬기 전 소리 */
  async function stem(song, t, level = song.mix?.level ?? 1, x) {
    const rate = t.bpm / song.bpm, dp = (song.tr || 0) - (t.tr || 0), key = [t.id, level, t.nudge || 0, t.auto || 0, song.bpm, dp].join('|'); if (cache.has(key)) { const v = cache.get(key); cache.delete(key); cache.set(key, v); return v; }
    const job = (async () => {
      const a = x ? { x, sr: t.sr } : await DB.audio.get(`${song.id}/${t.id}`); if (!a) throw new Error('녹음 없음 ' + t.id); if (t.src === 'ai' && Math.abs(rate - 1) < .004 && !dp) { const c = A.AC(), b = c.createBuffer(1, a.x.length, a.sr), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = a.x[i] / 32768; return { buf: b, pre: t.pre, raw: null, rawPre: t.pre, rep: [] }; } const f = a.x instanceof Int16Array ? Float32Array.from(a.x, v => v / 32768) : a.x, g = 60 / t.bpm / 4, e = eff(t);
      const r = await polish(f, a.sr, t.notes.map(n => ({ t0: e + n.s * g, t1: e + (n.s + n.l) * g, p: n.p })), { level, rate, dp, clicks: t.clicks }), c = A.AC(), mk = (y, k = 1) => { const b = c.createBuffer(1, Math.max(1, y.length), a.sr), d = b.getChannelData(0); for (let i = 0; i < y.length; i++) d[i] = Math.max(-1, Math.min(1, y[i] * k)); return b; };
      return { buf: mk(r.y), pre: e * rate, raw: Math.abs(rate - 1) < .004 && !dp ? mk(f, r.gain) : null, rawPre: e, rep: r.rep, oct: r.oct, snr: r.snr, peak: r.peak, clip: r.clip, level: r.level, sung: r.sung };
    })(); cache.set(key, job); job.catch(() => cache.delete(key)); while (cache.size > 48) cache.delete(cache.keys().next().value); return job;
  }
  /** 곡에서 고른 녹음 전부를 자리와 함께 */
  async function list(song, only) { const o = [], L = lines(only), n = L.filter(l => take(song, l)).length; let k = 0; for (const l of L) { const t = take(song, l); if (!t) continue; if (n > 1) SM.ui.busy('목소리를 다듬고 있어요.', k++ / n); try { const s = await stem(song, t); o.push({ line: l, s: l.s, pre: s.pre, buf: s.buf, raw: s.raw, rawPre: s.rawPre }); } catch (e) { console.error(e); } } SM.ui.busy(''); return o; }
  const count = song => { const L = lines(); return { all: L.length, done: L.filter(l => take(song, l)).length }; };
  A.ondelete.push(async song => { for (const s of Object.values(song.takes || {})) for (const t of s.list) await DB.audio.del(`${song.id}/${t.id}`); });
  return { polish, lines, text, units, flat, slot, take, stale, shape, rel, stem, list, count, eff, drop: () => cache.clear() };
})();
