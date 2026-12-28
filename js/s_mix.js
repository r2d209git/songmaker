/* 화면: 완성. 노래와 반주를 섞어 듣고, 곡 파일과 작업 파일로 받는다. */
{
  const A = SM.app, U = SM.ui, T = SM.stems, K = SM.pack, DB = SM.store, { $, $$, el, txt, press, say, busy, fail } = U; let raf = 0, dl = null, last = null, job = false; window.claude?.use?.('downloads').then(d => { dl = d; }).catch(() => {});
  const mx = () => A.song.mix ??= { level: 1, balance: 0, band: 0, space: 1, raw: false }, FAD = [['balance', '노래', -9, 9, .5], ['band', '반주', -12, 6, .5], ['space', '울림', 0, 2, .05]], LT = { 1: '크게 벗어난 음만 살짝 당겨요. 떨림과 꺾임은 그대로예요.', 2: '음마다 멜로디에 맞추고 박자도 더 당겨요. 떨림은 남겨요.', 3: '음을 계단처럼 딱 맞춰 기계 같은 느낌을 일부러 내요.' };
  function draw() {
    const s = A.song, m = mx(), a = A.arrOf(), c = T.count(s); $('mhero').style.backgroundImage = `linear-gradient(#0000 30%,#0b1110e8),${U.pic(s.set)}`; A.title('mname'); say('minfo', `${SM.sets[s.set].name}, ${U.mmss(a.total * 15 / a.bpm)}, ${c.all}줄 중 ${c.done}줄 불렀어요`);
    $('mbars').replaceChildren(...a.sections.map(q => { const b = el('button', '', q.name); b.style.flex = `${q.l} 1 0`; b.onclick = () => A.player?.on ? A.player.seek(q.s) : play(q.s); return b; }));
    $('mfad').replaceChildren(...FAD.map(([k, n, lo, hi, st]) => { const d = el('div'), f = el('span', 'st-fader'), r = el('input'); r.type = 'range'; r.min = lo; r.max = hi; r.step = st; r.value = m[k]; r.id = 'mf-' + k; r.setAttribute('aria-label', `${n} 크기`); r.oninput = () => { m[k] = +r.value; A.save(); last = null; if (A.player?.on) A.desk.set({ [k]: m[k] }); }; f.append(r); d.append(el('b', '', n), f); return d; }));
    $$('#mlev button').forEach(b => press(b, +b.dataset.l === m.level)); say('mlevt', LT[m.level]); $$('#mraw button').forEach(b => press(b, (b.dataset.r === '1') === !!m.raw)); say('mgot', ''); const ai = SM.singer && SM.singer.who(s) !== 'mic'; $('mown').hidden = !!ai; $('mwho').hidden = !ai; if (ai) say('mwho', `노래하는 목소리: ${SM.singer.name(SM.singer.who(s))}. 바꾸려면 노래 화면에서 고르세요.`); if (ai && !c.done) say('mmsg', '아직 노래를 만들지 않았어요. 노래 화면에서 ‘부르게 하기’를 눌러 주세요.'); else if (ai && T.lines().some(l => { const t = T.take(s, l); return t && T.stale(s, l, t); })) say('mmsg', '가사나 멜로디가 바뀐 줄이 있어요. 노래 화면에서 다시 부르게 해 주세요.'); else say('mmsg', c.done ? (c.done < c.all ? '아직 부르지 않은 줄에서는 멜로디 악기가 대신 나와요.' : '') : '아직 부른 줄이 없어서 반주만 들려요.'); head(); room();
  }
  async function room() { const r = await DB.room(); say('mroom', !DB.durable ? '이 브라우저가 저장을 막고 있어요. 화면을 닫기 전에 작업 파일을 꼭 받아 주세요.' : r && r.left < 150e6 ? '저장 자리가 얼마 남지 않았어요. 작업 파일을 받아 두고 안 쓰는 곡을 지워 주세요.' : ''); }
  function head() { if (A.step !== 'mix') return; const p = A.player, s = A.song, a = A.arrOf(), on = p?.on, x = p && p.song === s.id ? Math.min(p.pos(), a.total - .01) : 0, i = a.sections.findLastIndex(q => q.s <= x), B = $('mbars'), b = B.children[i]; txt($('mplay'), A.hearing()); if (b) { const q = a.sections[i]; $('mph').style.left = b.offsetLeft + b.offsetWidth * (x - q.s) / q.l + 'px'; [...B.children].forEach((c, j) => j === i ? c.setAttribute('aria-current', 'true') : c.removeAttribute('aria-current')); } const l = T.lines().findLast(l => x >= l.s - 2 && x < l.e + 4); const t = l ? T.text(s, l) : ''; if ($('mlyric').textContent !== t) say('mlyric', t); }
  const tick = () => { cancelAnimationFrame(raf); const f = () => { head(); if (A.player?.on && A.step === 'mix') raf = requestAnimationFrame(f); }; f(); };
  async function play(p) { await A.start(p); tick(); }
  const redo = () => { A.save(); last = null; const on = A.player?.on, p = A.player?.pos(); draw(); if (on) { A.player.pause(); play(p); } };
  $('mplay').onclick = () => { if (A.player?.on) { A.player.pause(); cancelAnimationFrame(raf); head(); } else play(); };
  $$('#mlev button').forEach(b => b.onclick = () => { mx().level = +b.dataset.l; mx().raw = false; redo(); }); $$('#mraw button').forEach(b => b.onclick = () => { mx().raw = b.dataset.r === '1'; redo(); });

  /** 곡 전체를 한 번에 소리로 만든다 */
  async function render(s, onp) { const k = s.set, { a, lv, pk } = A.peek(s, () => ({ a: A.arrOf(k), lv: A.lvOf(k), pk: A.picksOf(k) })); if (!await A.sounds(k, pk)) return null; const vox = await T.list(s, a), L = vox.map(v => v.line), arr = L.length ? { ...a, ev: { ...a.ev, lead: a.ev.lead.filter(e => !L.some(l => e.t >= l.s - .5 && e.t < l.e)) } } : a, m = { level: 1, balance: 0, band: 0, space: 1, raw: false, ...s.mix }; return SM.engine.render(k, arr, { levels: lv, picks: pk, onp, desk: c => SM.vox.desk(c, c.destination, { bpm: s.bpm, vox, raw: m.raw, space: m.space, balance: m.balance, band: m.band, flat: true }) }); }
  const finish = (b, kind, onp) => new Promise((r, j) => { const w = new Worker('js/mp3er.js'), ch = [0, 1].map(c => new Float32Array(b.getChannelData(c))); w.onmessage = e => { if (e.data.p !== undefined) return onp(e.data.p); w.terminate(); e.data.err ? j(new Error(e.data.err)) : r(e.data); }; w.onerror = e => { w.terminate(); j(new Error(e.message || 'worker')); }; w.postMessage({ ch, sr: b.sampleRate, kind }, ch.map(c => c.buffer)); });
  /** 파일을 폰에 넘긴다. 저장 창에서 이름을 바꿔도 그 이름은 돌아오지 않는다(받았는지만 안다) */
  async function give(filename, data, msg) { const say = (i, t) => { U.say(i, t); $(i).scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }; try { if (dl) await dl.save({ filename, data }); else { const a = el('a'); a.href = URL.createObjectURL(data); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); } say(msg, `${U.named(filename)} 파일을 받았어요. 안 보이면 폰의 다운로드 폴더를 확인해 주세요.${dl ? ' 저장 창에서 바꾼 이름은 여기 제목으로 옮겨지지 않아요.' : ''}`); return true; } catch (e) { console.error(e); say(msg, e?.code === 'declined' ? '받기를 취소하셨어요. 다시 누르면 기다리지 않고 받을 수 있어요.' : e?.code === 'host_unavailable' ? '이 앱에서는 파일을 받을 수 없어요. 크롬에서 열어 받아 주세요.' : '파일을 받지 못했어요. 한 번 더 눌러 주세요.'); return false; } }
  /** 받기 전에 곡 제목을 확인한다. 고치면 곡 제목과 파일 이름이 함께 바뀐다. 취소하면 false */
  async function named(s, tail) { const n = await U.askName({ what: '곡 제목', name: s.name, tell: '여기서 고치면 곡 제목과 표지도 함께 바뀌어요.', file: n => K.safe(n) + tail }); if (n === null || A.song !== s) return false; if (A.rename(n) && A.step === 'mix') A.title('mname'); return true; }
  const LY = s => SM.albumPack.lyrics(s), enc = new TextEncoder();
  /** 소리에 이름을 붙인다: MP3에는 곡 정보와 표지, WAV는 가사와 한 묶음. 제목만 바꾸면 소리는 다시 만들지 않는다 */
  async function pack(s, kind, raw) {
    if (kind === 'wav') { const ly = LY(s); return K.zip([[K.safe(s.name) + '.wav', raw], ...(ly ? [['가사.txt', enc.encode(`${s.name}\n\n${ly}\n`)]] : [])]); }
    let art; try { const L = (await DB.songs.all()).sort((a, b) => b.at - a.at); art = new Uint8Array(await (await SM.albumPack.cover(U.art(s, U.colors(L)[L.findIndex(x => x.id === s.id)] ?? 0), 800)).arrayBuffer()); } catch (e) { console.error(e); }
    return new Blob([SM.albumPack.id3({ title: s.name, year: new Date().getFullYear(), genre: SM.album.genre(s), lyrics: LY(s) }, art), raw], { type: 'audio/mpeg' });
  }
  async function out(kind) {
    if (job) return; const s = A.song, tail = kind === 'mp3' ? '.mp3' : ' WAV.zip'; if (!await named(s, tail) || job) return; job = true; say('mgot', '');
    try {
      if (last?.id !== s.id || last.kind !== kind) { A.stopAll(); head(); const b = await render(s, v => busy('노래와 반주를 섞고 있어요. 화면을 켜 두세요.', v * .7)); if (!b) return; const t = kind === 'mp3' ? 'MP3로 줄이고 있어요.' : '파일로 묶고 있어요.'; busy(t, .7); const r = await finish(b, kind, v => busy(t, .7 + v * .3)); last = { id: s.id, kind, raw: r.ok, info: r.info }; }
      const data = await pack(s, kind, last.raw); busy(''); if (A.step !== 'mix' || A.song !== s) return; if (await give(K.safe(s.name) + tail, data, 'mgot')) { s.done = Date.now(); A.note('app', kind === 'mp3' ? '곡을 MP3로 내보냄' : '곡을 WAV로 내보냄'); A.save(); }
    } catch (e) { fail(e, '곡 파일을 만들지 못했어요. 다른 앱을 닫고 다시 눌러 주세요.'); } finally { job = false; }
  }
  $('mmp3').onclick = () => out('mp3'); $('mwav').onclick = () => out('wav');
  async function work(msg) { if (job || !await named(A.song, ' 작업파일.zip') || job) return; job = true; busy('작업 파일을 만들고 있어요.'); try { const s = A.song, b = await K.save(s, id => DB.audio.get(id)); busy(''); await give(`${K.safe(s.name)} 작업파일.zip`, b, msg); } catch (e) { fail(e, '작업 파일을 만들지 못했어요. 다시 눌러 주세요.'); } job = false; }
  $('mwork').onclick = () => work('mgot'); $('owork').onclick = () => work('omsg');
  $('oload').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; busy('작업 파일을 불러오고 있어요.'); try { const { song: s, audio } = await K.load(await f.arrayBuffer()), was = await DB.songs.get(s.id), old = s.id; if (was) { s.id = 's' + Date.now().toString(36); s.name = `${s.name} (불러옴)`.slice(0, 40); } for (const a of audio) await DB.audio.put({ id: a.id === old ? s.id : s.id + a.id.slice(old.length), sr: a.sr, x: a.x }); s.at = Date.now(); await DB.songs.put(s); busy(''); A.openSong(s.id, 'open'); } catch (r) { fail(r, '이 파일은 작업 파일이 아니에요. 이 앱에서 받은 작업 파일을 골라 주세요.'); } };
  A.screen('mix', { draw: () => { last = null; draw(); }, song: 1, notes: 1, full: 1, end: head, leave: () => cancelAnimationFrame(raf) });
  A.steps.push({ go: 'mix', name: '완성', tag: () => A.song.done ? '파일로 받음' : '섞고 파일로 받기', done: () => !!A.song.done });
  SM.mixer = { render, finish, give, get last() { return last; } };
}
