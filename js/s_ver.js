/* 화면: 두 버전 비교. 어느 쪽인지 가린 채 같은 악기, 같은 크기로 번갈아 듣고 고른다. */
{
  const A = SM.app, U = SM.ui, D = SM.dev, GN = SM.genres, { $, el, txt, press, say, row, busy, fail } = U; let cur = null, shown = false, raf = 0, bad = null, ctl = null;
  const NAME = { keep: '살린 버전', dev: '발전시킨 버전', mix: '섞은 버전' }, order = s => s.dev?.flip ? ['dev', 'keep'] : ['keep', 'dev'];
  const has = () => !!A.song.dev?.parts, fresh = () => A.song.dev?.sig === D.sig(A.song);
  function draw() {
    const s = A.song, h = has(); if (draw.id !== s.id) { draw.id = s.id; shown = !!s.mel; cur = null; } if (!h) shown = false; cur = h ? (shown ? cur || s.mel : cur) || order(s)[0] : 'keep';
    for (const i of ['vstrip', 'vrows', 'vshow', 'vplay']) $(i).hidden = !h; $('vshow').hidden = !h || shown; say('vlead', h ? (shown ? '들으며 바꿔 눌러 보고 마음에 드는 쪽을 고르세요.' : '어느 쪽인지 가려 두었어요. 번갈아 듣고 귀에 더 좋은 쪽을 고르세요.') : '흥얼거린 첫 두 마디는 그대로 살리고, ' + SM.ask.name + '가 ' + GN.list[GN.of(s.set)].name + '에 어울리게 절을 이어 쓰고 후렴을 새로 써요. 원래 멜로디와 번갈아 듣고 고를 수 있어요.');
    if (h) { const L = shown ? [...order(s), 'mix'] : order(s); $('vrows').replaceChildren(...L.map((m, i) => row({ name: `${i + 1}번`, tag: shown ? (m === 'mix' ? '절은 살린 것, 후렴은 발전시킨 것' : NAME[m]) : '', on: m === cur }, () => use(m)))); const a = A.arrOf(s.set, 'keep'); $('vbars').replaceChildren(...a.sections.map(q => { const b = el('button', '', q.name); b.style.flex = `${q.l} 1 0`; b.onclick = () => A.player?.on ? A.player.seek(q.s) : play(q.s); return b; })); }
    say('vnote', h && shown ? `${s.dev.note || ''}${s.dev.by === 'rule' ? '' : s.dev.by === 'ai' ? ' (AI가 씀)' : ' (클로드가 씀)'}${fresh() ? '' : ' 멜로디를 고치기 전에 만든 버전이라, 고친 것을 반영하려면 새로 만들어 주세요.'}` + (A.offGenre() ? ' ' + GN.list[s.dev.genre].name + '에 맞춰 쓴 버전이에요. ' + GN.list[GN.of(s.set)].name + '에 맞추려면 새로 부탁해 주세요.' : '') : ''); say('vmsg', '');
    txt($('vuse'), h ? '이걸로 할게요' : SM.ask.state === 'off' ? '폰 안에서 간단히 만들기' : SM.ask.name + '와 발전시키기'); $('vmake').hidden = h && !shown; $('vask').hidden = !h || SM.ask.state === 'off'; $('vrule').hidden = !h && SM.ask.state === 'off'; $('vback').hidden = !h || !s.devWas?.dev?.parts; head(); SM.askOut?.resume('ver', { dev: b => make(b) });
  }
  function head() { const p = A.player, s = A.song; if (!s || A.step !== 'ver') return; txt($('vplay'), A.hearing()); if (!has()) return; const a = A.arrOf(s.set, cur), x = p && p.song === s.id ? Math.min(p.pos(), a.total - .01) : 0, i = a.sections.findLastIndex(q => q.s <= x), B = $('vbars'), b = B.children[i]; if (b) { const q = a.sections[i]; $('vph').style.left = b.offsetLeft + b.offsetWidth * (x - q.s) / q.l + 'px'; [...B.children].forEach((c, j) => j === i ? c.setAttribute('aria-current', 'true') : c.removeAttribute('aria-current')); } }
  const tick = () => { cancelAnimationFrame(raf); const f = () => { head(); if (A.player?.on && A.step === 'ver') raf = requestAnimationFrame(f); }; f(); };
  /** 멜로디가 나오는 1절부터 들려준다 */
  async function play(p) { const s = A.song, a = A.arrOf(s.set, cur); if (!await A.sounds(s.set) || A.step !== 'ver') return; A.setSung([]); A.ready(); A.desk.set({ bpm: s.bpm, vox: [] }); A.player.put(s.set, a); A.player.play(s.set, p ?? (A.player.song === s.id && A.player.pos() > 0 ? A.player.pos() : a.sections[1].s)); A.player.song = s.id; tick(); }
  function use(m) { cur = m; [...$('vrows').children].forEach((b, i) => press(b, (shown ? [...order(A.song), 'mix'] : order(A.song))[i] === m)); if (A.player?.on) { A.player.put(A.song.set, A.arrOf(A.song.set, m)); A.player.refresh(); tick(); } else play(); }
  function put(r, by) { const s = A.song; if (s.dev?.parts) s.devWas = { dev: s.dev, mel: s.mel }; s.dev = { parts: r.parts, prog: r.prog, note: r.note, by, genre: GN.of(s.set), sig: D.sig(s), at: Date.now(), flip: Math.random() < .5 }; if (s.mel && s.mel !== 'keep') { delete s.mel; } A.note(by === 'rule' ? 'app' : by, by === 'rule' ? '앱의 규칙으로 멜로디를 발전시킴' : '흥얼거린 멜로디로 절을 잇고 후렴을 새로 씀'); A.clear(); A.save(); shown = false; cur = order(s)[0]; draw(); }
  /** first: 클로드 페이지 밖에서 답을 옮기다 화면이 다시 열렸을 때, 고쳐 달라고 하던 것 */
  async function make(first) {
    const s = A.song; if (ctl) return; ctl = new AbortController(); A.stopAll(); const who = SM.ask.name, ask = b => SM.ask.json(D.prompt(s, b), { signal: ctl.signal, ...(SM.ask.out && { what: '멜로디', fits: D.fits, again: ['dev', b], note: b && '받은 멜로디에 부르기 어려운 곳이 있어요. 고쳐 달라는 글을 새로 만들었으니, 복사해서 같은 대화에 이어 붙여 주세요.' }) }); busy(who + '가 멜로디를 쓰고 있어요. 1분쯤 걸릴 수 있어요.'); $('vuse').disabled = $('vask').disabled = true;
    try { let r = D.check(await ask(first), s); while (r.bad.length && SM.ask.byHand) r = D.check(await ask(r.bad), s); if (r.bad.length) { console.warn('다시 부탁', r.bad); busy('부르기 어려운 곳이 있어 한 번 더 부탁하고 있어요.'); r = D.check(await ask(r.bad), s); } busy(''); if (A.song !== s) return; if (r.bad.length) { bad = r.bad; put(D.rule(s), 'rule'); say('vmsg', who + '가 쓴 멜로디가 부르기 어려워서 폰 안의 규칙으로 만들었어요. 다시 부탁할 수도 있어요.'); } else { put(r, SM.ask.by); play(); } }
    catch (e) { busy(''); if (A.song === s && A.step === 'ver') { draw(); say('vmsg', e.why || (SM.ask.out && e.code === 'cancelled' ? '' : who + '의 답을 받지 못했어요. 다시 눌러 주세요.')); if (!SM.ask.out || e.code !== 'cancelled') console.error(e); } } finally { ctl = null; $('vuse').disabled = $('vask').disabled = false; }
  }
  let seed = 0; const rule = () => { A.stopAll(); put(D.rule(A.song, ++seed), 'rule'); play(); };
  $('vback').onclick = () => { const s = A.song, w = s.devWas; if (!w?.dev?.parts) return; A.stopAll(); s.devWas = { dev: s.dev, mel: s.mel }; s.dev = w.dev; if (w.mel) s.mel = w.mel; else delete s.mel; A.note('me', '새로 만들기 전 멜로디로 돌아감'); A.clear(); A.save(); shown = true; cur = null; draw(); say('vmsg', '새로 만들기 전 버전으로 돌아왔어요. 한 번 더 누르면 새 버전으로 다시 가요.'); };
  $('vask').onclick = () => make(); $('vrule').onclick = rule; $('vplay').onclick = () => { if (A.player?.on) { A.player.pause(); head(); } else play(); }; $('vshow').onclick = () => { shown = true; const on = A.player?.on; draw(); if (on) tick(); };
  $('vuse').onclick = () => { if (!has()) return SM.ask.state === 'off' ? rule() : make(); const s = A.song; s.mel = cur; shown = true; A.note('me', `멜로디는 ${NAME[cur]}으로 고름`); A.clear(); A.save(); A.go('play'); };
  SM.ask.on(() => A.step === 'ver' && !ctl && draw());
  A.screen('ver', { draw, nav: 'fix', song: 1, notes: 1, end: head, leave: () => { cancelAnimationFrame(raf); ctl?.abort(); } });
  SM.ver = { NAME };
}
