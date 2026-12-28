/* 화면: 가사. 아이디어 한 줄 → 세 방향 → 고친 뒤 가사. 줄마다 고칠 수 있고, 직접 쓴 줄은 클로드가 바꾸지 않는다. */
{
  const A = SM.app, U = SM.ui, W = SM.words, T = () => SM.stems, { $, el, txt, press, say, key, row, busy, fail } = U, F = ['title', 'theme', 'scene', 'speaker', 'hook']; let ctl = null, hearing = null;
  const ly = () => A.song.lyrics ??= { idea: '', plans: [], plan: null, lines: {} }, L = () => T().lines().filter(l => l.key === l.text), n = t => W.syl(t).length;
  function draw() {
    const d = ly(), off = SM.ask.state === 'off'; if (document.activeElement !== $('widea')) $('widea').value = d.idea; $('wideas').hidden = $('wuse').hidden = $('wwrite').hidden = off; if (off) say('wmsg', '이 화면에서는 클로드에게 부탁할 수 없어서 가사를 직접 적어 주세요. 줄마다 필요한 글자 수를 보여 드려요.');
    $('wplans').hidden = !d.plans.length; $('wplans').replaceChildren(...d.plans.map((p, i) => { const b = row({ no: i + 1, name: p.title, tag: p.hook, on: d.plan?.from === i }, () => { d.plan = { ...p, from: i }; A.note('me', `가사 방향 ${i + 1}번 "${p.title}"을 고름`); A.save(); draw(); }); return b; }));
    $('wplan').hidden = !d.plan; if (d.plan) for (const k of F) if (document.activeElement !== $('wp-' + k)) $('wp-' + k).value = d.plan[k] || ''; if (d.plan) named(); $('wwrite').disabled = !d.plan; txt($('wideas'), d.plans.length ? '다른 방향 세 가지 더 보기' : '아이디어를 세 가지로 구체화하기'); txt($('wwrite'), L().some(l => d.lines[l.key]?.t && !d.lines[l.key].own) ? '이 내용으로 다시 쓰기' : '이 내용으로 가사 쓰기'); $('wback').hidden = !d.was || JSON.stringify(d.was) === JSON.stringify(d.lines); $('wpback').hidden = !d.old?.plans?.length; lines();
  }
  /** 가사를 쓸 때 쓰는 제목과 곡 제목은 따로다. 같게 하려면 직접 누른다 */
  function named() { const t = $('wp-title').value.trim(), same = t === A.song.name; say('wnamet', same ? '곡 제목과 같아요.' : `지금 곡 제목은 ${U.named(A.song.name, '이에요', '예요')}.`); $('wnameb').hidden = same || !t; }
  $('wnameb').onclick = () => { A.rename($('wp-title').value); named(); };
  A.onrename.push(() => { if (A.step === 'words' && ly().plan) named(); });
  function count() { const d = ly(), X = L(); say('wcount', `${X.length}줄 중 ${X.filter(l => d.lines[l.key]?.t).length}줄`); }
  function lines() {
    const d = ly(), X = L(); let part = ''; count();
    $('wlines').replaceChildren(...X.flatMap(l => { const o = []; if (l.part !== part) { part = l.part; o.push(el('h2', '', l.name)); } o.push(line(l, d)); return o; }));
  }
  function line(l, d) {
    const v = el('div', 'wl'), i = el('input'), c = el('small'), s = W.shape(l.notes), tools = el('div', 'wt'), cur = () => d.lines[l.key]; i.id = 'w-' + l.key.replace(':', '-'); i.maxLength = 60; i.autocomplete = 'off'; i.value = cur()?.t || ''; i.setAttribute('aria-label', `${l.name} ${l.i + 1}번째 줄`); i.placeholder = s.groups.map(g => '○'.repeat(g)).join(' ');
    const mark = () => { const k = n(i.value), e = k - s.n; c.textContent = !k ? `${s.n}글자` : e === 0 ? `${s.n}글자, 딱 맞아요` : e > 0 ? `${e}글자 많아요. 긴 음을 나눠 불러요` : `${-e}글자 적어요. 이어지는 음을 끌어 불러요`; v.classList.toggle('off', !!k && e !== 0); lock.hidden = !i.value; press(lock, !!cur()?.own); }, set = (t, own) => { t = t.trim(); if (t) d.lines[l.key] = { t, own }; else delete d.lines[l.key]; A.save(); count(); };
    const lock = key('고정', () => { const q = cur(); if (!q) return; q.own = !q.own; A.save(); mark(); }, false), hear = key('듣기', () => play(l, hear)), re = key('다시 쓰기', () => write([l.key]));
    i.oninput = () => { if ((cur()?.t || '') !== i.value.trim()) { set(i.value, true); A.note('me', '가사를 직접 고침'); } mark(); }; re.hidden = SM.ask.state === 'off'; re.disabled = !d.plan; tools.append(c, hear, re, lock); v.append(i, tools); mark(); return v;
  }
  /** 이 줄의 멜로디를 글자와 함께 짚어 준다 */
  function play(l, b) { const s = A.song, q = 15 / s.bpm, up = A.arrOf().up || 0, U2 = T().units(s, l); A.hear(b, (c, t, out) => { for (const x of T().flat(U2)) A.tone(x.p + up, t + (x.s - l.s) * q, x.l * q * .92, .8, out); for (let i = 0; i < l.e - l.s; i += 4) SM.mic.click(c, t + i * q, i % 16 === 0, out, .1); return t + (l.e - l.s) * q; }); }
  async function ask(t, f) { if (ctl) return; ctl = new AbortController(); say('wmsg', ''); busy(t); for (const b of ['wideas', 'wwrite']) $(b).disabled = true; const s = A.song; try { await f(s, ctl.signal); } catch (e) { console.error(e); if (A.song === s) say('wmsg', e.why ?? '답을 받지 못했어요. 다시 눌러 주세요.'); } finally { ctl = null; busy(''); for (const b of ['wideas', 'wwrite']) $(b).disabled = false; if (A.step === 'words' && A.song === s) { const m = $('wmsg').textContent; draw(); say('wmsg', m); } } }
  $('wideas').onclick = () => { const d = ly(), idea = $('widea').value.trim(); if (idea.length < 2) return say('wmsg', '노래로 만들고 싶은 것을 한 줄만 적어 주세요.'); d.idea = idea; ask('클로드가 아이디어를 세 가지로 구체화하고 있어요.', async (s, signal) => { const r = await SM.ask.json(W.askIdeas(idea, s, L()), { signal }), a = (Array.isArray(r) ? r : r?.ideas || r?.plans || []).filter(p => p?.title && p?.hook).slice(0, 3).map(p => Object.fromEntries(F.map(k => [k, String(p[k] ?? '').slice(0, 160)]))); if (!a.length) throw { why: '답을 읽지 못했어요. 다시 눌러 주세요.' }; if (s.lyrics.plans.length) s.lyrics.old = { plans: s.lyrics.plans, plan: s.lyrics.plan }; s.lyrics.plans = a; s.lyrics.plan = null; A.note('claude', '아이디어 한 줄을 가사 방향 세 가지로 구체화함'); A.save(); say('wmsg', '마음에 드는 방향을 고르고, 아래에서 내용을 고친 뒤 가사를 써 달라고 해 주세요.'); }); };
  function write(only) { const d = ly(); if (!d.plan) return say('wmsg', '먼저 방향을 하나 골라 주세요.'); const X = L(), keep = {}, need = X.filter(l => only ? only.includes(l.key) : !d.lines[l.key]?.own).map(l => l.key); for (const l of X) if (!need.includes(l.key) && d.lines[l.key]?.t) keep[l.key] = d.lines[l.key].t; if (!need.length) return say('wmsg', '모든 줄이 고정되어 있어요. 다시 쓸 줄의 고정을 풀어 주세요.');
    ask('클로드가 가사를 쓰고 있어요.', async (s, signal) => {
      const want = Object.fromEntries(X.map(l => [l.key, l.notes.length])), got = {}, take = r => { const o = r?.lines && typeof r.lines === 'object' ? r.lines : r; for (const k of need) if (typeof o?.[k] === 'string' && o[k].trim()) { const t = o[k].replace(/[\r\n]+/g, ' ').trim().slice(0, 60); if (!(k in got) || Math.abs(n(t) - want[k]) <= Math.abs(n(got[k]) - want[k])) got[k] = t; } };
      take(await SM.ask.json(W.askLyrics(d.plan, d.idea, s, X, need, keep), { signal })); const wrong = need.filter(k => !got[k] || n(got[k]) !== want[k]);
      if (wrong.length) { busy(`글자 수가 안 맞는 ${wrong.length}줄만 다시 부탁하고 있어요.`); try { take(await SM.ask.json(W.askLyrics(d.plan, d.idea, s, X, wrong, { ...keep, ...Object.fromEntries(need.filter(k => !wrong.includes(k)).map(k => [k, got[k]])) }, wrong.map(k => ({ key: k, text: got[k] || '', has: n(got[k] || ''), want: want[k] }))), { signal })); } catch (e) { if (e.code === 'cancelled' || !Object.keys(got).length) throw e; } }
      if (!Object.keys(got).length) throw { why: '답을 읽지 못했어요. 다시 눌러 주세요.' }; if (Object.keys(d.lines).length) d.was = structuredClone(d.lines); for (const k in got) d.lines[k] = { t: got[k], own: false }; const left = need.filter(k => got[k] && n(got[k]) !== want[k]).length; A.note('claude', only ? '가사 한 줄을 다시 씀' : '가사를 씀'); A.save(); say('wmsg', left ? `${left}줄은 글자 수가 조금 달라요. 그대로 불러도 되고, 고쳐도 돼요.` : only ? '다시 썼어요.' : '글자 수까지 맞춰 썼어요. 마음에 안 드는 줄은 직접 고치거나 다시 써 달라고 하세요.'); });
  }
  $('wback').onclick = () => { const d = ly(); if (!d.was) return; [d.lines, d.was] = [d.was, d.lines]; A.note('me', '다시 쓰기 전 가사로 돌아감'); A.save(); draw(); say('wmsg', '다시 쓰기 전 가사로 돌아왔어요. 한 번 더 누르면 새 가사로 다시 가요.'); };
  $('wpback').onclick = () => { const d = ly(); if (!d.old) return; const now = { plans: d.plans, plan: d.plan }; Object.assign(d, d.old); d.old = now; A.save(); draw(); };
  $('wwrite').onclick = () => write(); $('widea').oninput = e => { ly().idea = e.target.value; A.save(); }; for (const k of F) $('wp-' + k).oninput = e => { const d = ly(); if (d.plan) { d.plan[k] = e.target.value; A.save(); if (k === 'title') named(); } };
  $('whear').onclick = () => { const s = A.song, q = 15 / s.bpm, X = L().filter(l => l.part === 'v1' || l.part === 'c1'), up = A.arrOf().up || 0, s0 = X[0].s; A.hear($('whear'), (c, t, out) => { for (const l of X) for (const x of l.notes) A.tone(x.p + up, t + (x.s - s0) * q, x.l * q * .92, .8, out); return t + (X.at(-1).e - s0) * q; }); };
  $('wnext').onclick = () => { A.AC(); A.go('sing'); }; SM.ask.on(() => A.step === 'words' && !ctl && draw());
  A.screen('words', { draw, song: 1, notes: 1, leave: () => ctl?.abort() });
  A.steps.splice(1, 0, { go: 'ver', name: '두 버전 비교', tag: () => A.song.dev ? SM.ver.NAME[A.song.mel] || '고르기 전' : '아직', done: () => !!A.song.mel });
  A.steps.push({ go: 'words', name: '가사', tag: () => { const d = A.song.lyrics, X = d ? L() : []; return d ? `${X.length}줄 중 ${X.filter(l => d.lines[l.key]?.t).length}줄` : '아직'; }, done: () => { const d = A.song.lyrics; return !!d && L().every(l => d.lines[l.key]?.t); } });
}
