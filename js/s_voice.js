/* 화면: 노래 화면에서 누가 부를지 고르기. '직접 부르기'는 s_sing.js 그대로이고, 여기는 내 목소리 샘플과 샘플 가수를 맡는다. */
{
  const A = SM.app, U = SM.ui, G = SM.singer, V = SM.voice, T = SM.stems, M = SM.mic, DB = SM.store, { $, $$, el, txt, press, say, key, row, busy, fail } = U; const FIRST = V.FIRST, FULL = V.LINES.length;
  let mine = null, loaded = false, rd = null, i = 0, raf = 0, tok = 0, gone = '', gmsg = '', pre = null; const vu = U.meter($('svvu')), pref = (k, d) => DB.pref.get('voice.' + k, d);
  const guest = w => w !== 'mic' && w !== 'me', L = () => T.lines();

  /* ── 그리기 ── */
  /** 직접 부르기면 false를 주고 물러난다 */
  function draw() {
    const s = A.song, w = G.who(s), ai = w !== 'mic'; $$('#svwho button').forEach(b => press(b, b.dataset.v === (guest(w) ? 'guest' : w))); $('svmic').hidden = $('svmicd').hidden = ai; $('svai').hidden = $('svdock').hidden = !ai; if (!ai) { hush(); return false; }
    if (gone !== s.id + w) { gone = s.id + w; i = 0; gmsg = ''; } if (!loaded) { loaded = true; G.mine().then(v => { mine = v || null; if (A.step === 'sing' && G.who(A.song) !== 'mic') draw(); }); }
    const me = w === 'me', need = me && !mine, c = T.count(s), X = L(), old = X.filter(l => { const t = T.take(s, l); return t && T.stale(s, l, t); }).length, run = G.running; i = Math.min(i, X.length - 1);
    $('svread').hidden = !rd; $('svmine').hidden = !me || !!rd; $('svguest').hidden = me; $('svsong').hidden = need || !!rd; $('svdock').hidden = need || !!rd; say('svh', me ? '내 목소리 샘플' : '샘플 가수');
    say('svlead', rd || run ? '' : me ? mine ? `문장 ${mine.clips.length}개를 읽어 두셨어요. 이 목소리가 가사와 멜로디에 맞춰 대신 불러요.${mine.clips.length < FULL ? ' 문장을 더 읽으면 발음이 또렷해져요.' : ''}` : `짧은 문장 ${FIRST}개를 읽어 두면, 그 목소리가 가사와 멜로디에 맞춰 대신 불러요. 한 번만 읽으면 모든 곡에 쓸 수 있어요. 본인 목소리만 녹음해 주세요. 녹음은 이 브라우저 안에만 있고 밖으로 보내지 않아요.` : '실제 가수가 아니라 컴퓨터로 만든 가상 목소리예요. 누르면 짧게 들려 드려요.');
    $('svrec').disabled = $('svmore').disabled = $('svdel').disabled = run;
    if (me && !rd) { const n = mine?.clips.length || 0; txt($('svrec'), !mine ? '목소리 샘플 녹음하기' : '처음부터 다시 읽기'); $('svmore').hidden = !mine || n >= FULL; txt($('svmore'), `${FULL - FIRST}문장 더 읽기`); $('svrec').parentNode.classList.toggle('solo', $('svmore').hidden); $('svown').hidden = !mine; bad(); }
    if (!me) $('svlist').replaceChildren(...G.LIST.map(g => { const b = row({ id: g.id, name: g.name, tag: s.ai?.[g.id] ? '부름' : '', on: g.id === w, cls: 'two2' }, () => pickGuest(g.id)); b.children[1].append(el('small', '', g.say)); return b; }));
    if (need || rd) { say('svmsg', ''); return true; }
    const k = G.key(s); $('svkey').hidden = k === null || run; if (k !== null) txt($('svkey'), `이 목소리에 맞게 곡의 키를 ${(s.tr || 0) - k}칸 낮추기`);
    say('svmsg', gmsg || (run ? '' : old ? `가사나 멜로디가 바뀐 줄이 ${old}개 있어요. 다시 부르게 하면 바뀐 줄만 새로 만들어요.` : !c.done ? '아직 부르지 않았어요. 아래 ‘부르게 하기’를 누르세요.' : c.done < c.all ? `${c.all}줄 중 ${c.done}줄을 불렀어요. 이어서 부르게 할 수 있어요.` : `${c.all}줄을 모두 불렀어요. 줄을 누르면 반주와 함께 들려요.`));
    say('svtip', X.some(l => T.text(s, l)) ? '' : '가사가 없으면 “라라라”로 불러요.'); $('svone').hidden = run || !X[i] || !T.take(s, X[i]); dock(); let part = '';
    $('svlines').replaceChildren(...X.flatMap((l, j) => { const o = [], t = T.take(s, l); if (l.part !== part) { part = l.part; o.push(el('div', 'part', l.name)); } const b = row({ name: T.text(s, l) || '(가사 없음)', tag: !t ? '' : T.stale(s, l, t) ? '바뀜' : '부름', on: j === i }, () => { i = j; draw(); t && hear(); }); b.firstChild.classList.toggle('on', !!t && !T.stale(s, l, t)); o.push(b); return o; }));
    return true;
  }
  function dock() { const s = A.song, c = T.count(s), run = G.running, X = L(), left = X.filter(l => { const t = T.take(s, l); return !t || T.stale(s, l, t); }).length; $('svplay').disabled = !c.done; txt($('svplay'), A.player?.on ? '멈추기' : '듣기'); txt($('svgo'), run ? '그만하기' : !left ? '완성하러 가기' : c.done ? '마저 부르게 하기' : '부르게 하기'); $('svbar').hidden = !run; }
  function bad() { const B = G.running ? [] : mine?.bad || []; $('svbad').replaceChildren(...(B.length ? [el('p', '', B.length > 6 ? '글과 다르게 들린 문장이 많아요. 조용한 곳에서 처음부터 다시 읽으면 더 또렷해져요.' : '글과 다르게 들린 문장이에요. 누르면 그 문장만 다시 읽어요.'), ...(B.length > 6 ? [] : B.map(k => key(V.LINES[k], () => read([k]))))] : [])); }

  /* ── 목소리 고르기 ── */
  function choose(w) { if (rd || w === G.who(A.song)) return; A.stopAll(); hush(); G.choose(A.song, w); gmsg = ''; if (guest(w)) DB.pref.set('voice.guest', w); if (w === 'me' && mine) A.song.aiVoice = { f0: mine.f0, kind: mine.kind }; A.note('me', `노래할 목소리를 ‘${G.name(w)}’로 고름`); A.save(); SM.sing.draw(); }
  $$('#svwho button').forEach(b => b.onclick = () => { if (A.locked) return; choose(b.dataset.v === 'guest' ? guest(G.who(A.song)) ? G.who(A.song) : pref('guest', G.LIST[0].id) : b.dataset.v); });
  function hush() { hush.n++; if (pre) { try { pre.stop(); } catch {} pre = null; } } hush.n = 0;
  /** 짧게 들려준다. 페이지의 보안 규칙이 <audio>로 파일을 바로 트는 것을 막아서 받아 푼 뒤에 튼다 */
  function pickGuest(id) { if (id !== G.who(A.song)) choose(id); else A.stopAll(); hush(); const c = A.AC(), n = hush.n; c.resume(); fetch(`voice/hear-${id}.mp3`).then(r => r.arrayBuffer()).then(b => c.decodeAudioData(b)).then(b => { if (n !== hush.n || rd) return; pre = c.createBufferSource(); pre.buffer = b; pre.connect(c.destination); pre.start(); }).catch(e => console.error(e)); }
  $('svkey').onclick = () => { const s = A.song, k = G.key(s); if (k === null) return; A.stopAll(); s.tr = k; A.clear(); gmsg = ''; A.save(); draw(); };

  /* ── 부르게 하기 ── */
  async function make(only) {
    const s = A.song, id = ++tok; A.stopAll(); hush(); gmsg = '준비하고 있어요.'; const live = () => id === tok && A.song === s && A.step === 'sing' && G.who(s) !== 'mic', t0 = performance.now(); let first = 0;
    try {
      const p = G.make(s, { only, alive: () => A.song === s, tell: (t, v) => { if (!live()) return; $('svbar').value = v; $('svbar').hidden = false; if (/받고/.test(t)) { gmsg = t; say('svmsg', t); } }, onl: async (l, done, total) => { A.save(); if (!live()) return; first ||= performance.now(); const each = done > 1 ? (performance.now() - first) / (done - 1) / 1000 : 0, left = Math.round(each * (total - done)); const c = T.count(s); gmsg = only ? '' : `${c.all}줄 중 ${c.done}줄을 불렀어요.${left > 5 ? ` 이 속도면 ${left > 90 ? Math.round(left / 60) + '분' : Math.ceil(left / 10) * 10 + '초'}쯤 더 걸려요.` : ''} 이 곡의 다른 화면은 봐도 되지만 화면은 켜 두세요.`; draw(); } }); draw();
      const ok = await p; if (!live()) return; gmsg = ''; if (ok) { if (!only) A.note('app', `‘${G.name(G.who(s))}’ 목소리로 노래를 만듦`); A.save(); draw(); if (only) hear(); } else { gmsg = '멈췄어요. 이미 부른 줄은 남아 있어요.'; draw(); }
    } catch (e) { console.error(e); if (!live()) return; gmsg = e.why || (e.message === 'no voice' ? '목소리 샘플을 찾지 못했어요. 샘플을 다시 녹음해 주세요.' : /fetch|network|40\d|50\d/i.test(e.message) ? '받는 중에 끊겼어요. 인터넷을 확인하고 다시 눌러 주세요.' : '이 기기에서 노래를 만들지 못했어요. 다른 앱과 창을 닫고 다시 눌러 주세요.'); draw(); }
  }
  $('svgo').onclick = () => { if (G.running) { G.stop(); gmsg = '하던 줄까지만 하고 멈출게요.'; say('svmsg', gmsg); return; } if ($('svgo').textContent === '완성하러 가기') return A.go('mix'); make(); };
  $('svone').onclick = () => { const l = L()[i]; if (l && !G.running) make(l); };

  /* ── 듣기: 고른 줄부터 반주와 함께 ── */
  async function hear() {
    const s = A.song, X = L(), id = ++hear.n; hush(); if (!await A.sounds(s.set)) return; const from = X[i], vox = []; for (const l of X.slice(i)) { const t = T.take(s, l); if (!t) continue; try { const r = await T.stem(s, t); vox.push({ line: l, s: l.s, pre: r.pre, buf: r.buf, raw: null, rawPre: r.pre }); } catch (e) { console.error(e); } }
    if (id !== hear.n || A.step !== 'sing' || A.song !== s || !vox.length) return; const arr = A.arrOf(); A.setSung(vox.map(v => v.line)); A.ready(); A.desk.set({ bpm: s.bpm, vox, ...s.mix, raw: false }); A.player.put(s.set, { ...arr, ev: { ...arr.ev, lead: arr.ev.lead.filter(e => !vox.some(v => e.t >= v.s - .5 && e.t < v.line.e)) } }); A.player.play(s.set, Math.max(0, from.s - 6)); A.player.song = null; dock();
    cancelAnimationFrame(raf); let was = -1; const f = () => { if (A.step !== 'sing' || id !== hear.n) return; const p = A.player; if (!p.on) return dock(); const j = X.findLastIndex(l => p.pos() >= l.s - 1); if (j !== was) { was = j; $$('#svlines .st-row').forEach((b, k) => b.classList.toggle('now', k === j)); } raf = requestAnimationFrame(f); }; f();
  } hear.n = 0;
  $('svplay').onclick = () => { if (A.player?.on) { hear.n++; A.player.pause(); cancelAnimationFrame(raf); $$('#svlines .now').forEach(b => b.classList.remove('now')); dock(); } else hear(); };

  /* ── 샘플 읽기: 한 문장을 다 읽으면 저절로 다음 문장으로 ── */
  const show = () => { const k = rd.todo[rd.at]; say('svrn', `${rd.at + 1} / ${rd.todo.length}`); say('svtext', V.LINES[k]); $('svagain').disabled = !rd.at; };
  async function read(todo) {
    if (rd) return; const c = A.AC(); A.stopAll(); hush(); rd = { todo, at: 0, clips: {}, buf: [], n: 0, on: false, quiet: 0, len: 0, floor: .004, hot: 0 }; const me = rd; draw(); show(); say('svrs', '마이크를 켜고 있어요.'); scrollTo({ top: 0 });
    let mic, awake; try { awake = await navigator.wakeLock?.request('screen'); } catch {}
    try { mic = await M.capture(c, { max: 1e6, keep: false, onlevel: (p, x) => { vu.set(p); if (rd === me && me.live) chunk(me, x, c.sampleRate); } }); if (mic.dead) throw new Error('dead'); } catch (e) { awake?.release?.(); console.error(e); rd = null; draw(); $('svbad').replaceChildren(el('p', '', e.name === 'NotFoundError' ? '마이크를 찾지 못했어요.' : '마이크를 켜지 못했어요. 방금 허용을 누르셨다면 한 번 더 눌러 주세요. ' + (SM.ask.out ? '다른 앱 안에서 열었다면' : '클로드 앱 안이라면') + ' 아래 주소를 복사해 크롬에서 열어 주세요.'), key('주소 복사', e => { const b = e.currentTarget; navigator.clipboard.writeText(A.LINK).then(() => U.copied(b)).catch(() => {}); })); return; }
    if (rd !== me) { mic.stop(); awake?.release?.(); return; } me.mic = mic; me.awake = awake; A.locked = true; me.live = true; say('svrs', '평소 말하듯 또박또박 읽으세요. 다 읽고 잠깐 멈추면 다음 문장이 나와요.');
  }
  /** 들어온 소리에서 말이 시작되고 끝난 곳을 찾는다 */
  function chunk(r, x, sr) {
    let e = 0; for (const v of x) e += v * v; e = Math.sqrt(e / x.length); const d = x.length / sr; r.buf.push(x); r.n += x.length; const loud = e > Math.max(.006, r.floor * 3.2);
    if (!r.on) { r.floor = Math.min(.02, r.floor * .9 + e * .1); while (r.n - r.buf[0].length > sr * .4) r.n -= r.buf.shift().length; r.hot = loud ? r.hot + 1 : 0; if (r.hot >= 2) { r.on = true; r.quiet = r.len = 0; say('svrs', '듣고 있어요.'); } return; }
    r.len += d; r.quiet = e > Math.max(.005, r.floor * 2.2) ? 0 : r.quiet + d; if (r.quiet < .85 && r.len < 11) return; const said = r.len - r.quiet, y = new Float32Array(r.n); let o = 0; for (const b of r.buf) { y.set(b, o); o += b.length; } const keep = y.slice(0, Math.max(1, Math.round(y.length - Math.max(0, r.quiet - .25) * sr))); r.buf = []; r.n = 0; r.on = false; r.hot = 0;
    if (said < 1.1) { say('svrs', '너무 짧게 들렸어요. 이 문장을 한 번 더 읽어 주세요.'); return; } let pk = 0; for (const v of keep) pk = Math.max(pk, Math.abs(v)); if (pk > .985) { say('svrs', '소리가 너무 커서 찌그러졌어요. 폰을 조금 떨어뜨리고 한 번 더 읽어 주세요.'); return; }
    const k = r.todo[r.at], I = Int16Array.from(keep, v => Math.max(-1, Math.min(1, v)) * 32767); r.clips[k] = { x: I, sr }; G.draft.put(k, r.clips[k]); r.at++; if (r.at >= r.todo.length) return end(r); show(); say('svrs', pk < .05 ? '담았어요. 조금 작게 들려요. 폰을 더 가까이 두면 좋아요.' : '담았어요. 다음 문장을 읽으세요.');
  }
  const off = r => { r.live = false; r.mic?.stop(); r.awake?.release?.(); A.locked = false; };
  async function end(r) {
    off(r); say('svrs', ''); busy('목소리를 정리하고 있어요.'); try { const base = r.fresh ? [] : (mine?.clips || []).map(x => ({ x, sr: V.SR, ok: true })); for (const k in r.clips) base[k] = r.clips[k]; const v = await G.enroll(base); mine = v; const s = A.song; if (s && G.who(s) === 'me') { s.aiVoice = { f0: v.f0, kind: v.kind }; (s.aiAt ??= {}).me = v.at; A.save(); } busy(''); gmsg = v.ok ? '' : '이 브라우저가 저장을 막고 있어요. 화면을 닫으면 샘플이 사라져요.'; } catch (e) { fail(e, '목소리를 정리하지 못했어요. 다시 읽어 주세요.'); } rd = null; if (A.step === 'sing') SM.sing.draw(); scrollTo({ top: 0 });
  }
  async function begin(from, n, fresh) { const todo = [], got = {}; for (let k = from; k < n; k++) { const d = await G.draft.get(k); if (d) got[k] = d; else todo.push(k); } if (!todo.length) { todo.push(n - 1); delete got[n - 1]; } const p = read(todo); Object.assign(rd.clips, got); rd.fresh = fresh; await p; }
  $('svrec').onclick = () => begin(0, FIRST, true); $('svmore').onclick = () => begin(mine.clips.length, FULL, false); $('svquit').onclick = () => { const r = rd; if (!r) return; off(r); rd = null; draw(); const n = r.at; if (n) $('svbad').prepend(el('p', '', `${n}문장을 담아 뒀어요. 다시 누르면 나머지만 이어서 읽어요.`)); };
  $('svagain').onclick = () => { const r = rd; if (!r?.at) return; r.at--; r.buf = []; r.n = 0; r.on = false; r.hot = 0; delete r.clips[r.todo[r.at]]; show(); say('svrs', '이 문장을 다시 읽으세요.'); };
  const offDel = U.twice($('svdel'), 'svdelm', async () => '녹음한 목소리 샘플이 사라져요. 되돌릴 수 없어요. 지우려면 한 번 더 누르세요.', async () => { await G.forget(); mine = null; draw(); });

  function leave() { hear.n++; cancelAnimationFrame(raf); hush(); offDel(); if (rd) { off(rd); rd = null; } }
  SM.voiced = { draw, leave, get reading() { return rd; } };
}
