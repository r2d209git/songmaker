/* 악기 화면의 '화음'과 '연주'. 지금 것이 무엇인지 늘 보여 주고, 바꾸면 무엇이 어디서 달라졌는지 앞뒤로 견준다.
   화음은 실제 화음 이름으로, 연주는 악기마다 한 마디를 열여섯 칸 그림으로 보여 준다. 앞의 계산(diff)은 화면 없이도 돈다(test/change_test.js) */
SM.change = (() => {
  const at = e => Math.round(e.t), uniq = a => [...new Set(a)], far = (a, b) => { const A = new Set(a), B = new Set(b); let i = 0; for (const x of A) if (B.has(x)) i++; const u = A.size + B.size - i; return u ? 1 - i / u : 0; };
  const DR = [['kick', '킥'], ['snare clap snap side', '스네어'], ['hat open wash ride', '하이햇'], ['tomh tomm toml roll', '탐'], ['tamb shaker', '탬버린']], cells = (a, p, s, f) => a.ev[p].filter(e => e.t >= s.s - .5 && e.t < s.s + s.l - .5 && (!f || f.split(' ').includes(e.n)));
  /** 두 연주를 견준다. 악기마다 {p, lane, how: 0 그대로 1 조금 2 많이, word, where: [구간], show: {name, bar, was, now}} */
  function diff(A, B, parts) {
    return Object.keys(parts).filter(p => p !== 'lead' && A.ev[p] && (A.ev[p].length || B.ev[p].length)).map(p => {
      const S = B.sections.map((s, i) => ({ s, o: A.sections[i] })).filter(({ s, o }) => o && o.id === s.id && o.l === s.l), lanes = p === 'drums' ? DR : [[null, '']]; let best = null;
      const rows = S.map(({ s, o }) => { const x = cells(A, p, o), y = cells(B, p, s), k = e => at(e) - s.s + (p === 'drums' ? ':' + e.n : ''), k0 = e => at(e) - o.s + (p === 'drums' ? ':' + e.n : ''); return { s, n0: uniq(x.map(at)).length, n1: uniq(y.map(at)).length, r: far(x.map(k0), y.map(k)), pitch: p === 'drums' ? 0 : far(x.map(e => k0(e) + '/' + e.n), y.map(e => k(e) + '/' + e.n)) }; });
      const on = rows.filter(r => r.n0 || r.n1), L = on.reduce((t, r) => t + r.s.l, 0) || 1, avg = f => on.reduce((t, r) => t + r[f] * r.s.l, 0) / L, r = avg('r'), pi = avg('pitch'), hit = on.filter(q => q.r >= .2), soft = on.filter(q => q.pitch >= .3), how = r >= .3 ? 2 : r >= .07 ? 1 : pi >= .3 ? 1 : 0, where = (hit.length ? hit : r >= .07 ? on.filter(q => q.r > .05) : soft).map(q => q.s), n0 = on.reduce((t, q) => t + (where.includes(q.s) ? q.n0 : 0), 0), n1 = on.reduce((t, q) => t + (where.includes(q.s) ? q.n1 : 0), 0);
      for (const { s, o } of S) if (!where.length || where.includes(s)) for (let b = 0; b < s.l / 16; b++) for (const [f, name] of lanes) { const g = (a, q) => uniq(cells(a, p, { s: q.s + b * 16, l: 16 }, f).map(e => at(e) - q.s - b * 16).filter(i => i >= 0 && i < 16)), was = g(A, o), now = g(B, s), d = far(was, now) * Math.sqrt(was.length + now.length) + (/^c/.test(s.id) ? .5 : /^v/.test(s.id) ? .3 : 0) - b * .001 + (was.length + now.length ? .01 : 0); if (!best || d > best.d) best = { d, s, bar: b, lane: name, was, now }; }
      return { p, how, r, word: !how ? '' : r < .07 ? '음 높이만 달라요' : !n0 ? '새로 들어왔어요' : !n1 ? '빠졌어요' : n1 / n0 > 1.2 ? '더 촘촘해요' : n1 / n0 < .83 ? '더 느긋해요' : how === 2 ? '치는 자리가 달라요' : '조금 달라요', where, all: where.length >= on.length, show: best };
    });
  }
  const size = D => D.reduce((t, d) => t + (d.how === 2 ? 2 : d.how), 0);
  return { diff, size, far };
})();
if (SM.app) {
  const A = SM.app, U = SM.ui, H = SM.change, C = SM.compose, { $, el, txt, press, say, key } = U, NAMES = { v: '절', p: '중간', c: '후렴' }; let last = {}, opt = null;
  const kind = s => /^(v1|c1|pre)$/.test(s.id), parts = () => SM.sets[A.song.set].parts, nm = (c, k) => SM.pitch.names(k).en[c.r] + C.Q[c.q].n, sig = S => S.map(s => s.ch.map(c => c.s + ':' + c.r + c.q).join()).join('/');
  const bars = s => Array.from({ length: s.bars }, (_, b) => s.ch.filter(c => c.s < b * 16 + 16 && c.s + c.l > b * 16)), code = L => L.map(c => c.r + c.q).join('+'), apart = (X, Y) => X.reduce((t, s, i) => { const a = bars(s), b = Y[i] ? bars(Y[i]) : []; return t + a.filter((x, j) => !b[j] || code(x) !== code(b[j])).length; }, 0);
  const progs = harm => A.build({ harm, only: 1 }).filter(kind);
  /** 이 멜로디와 장르에서 서로 다르게 들리는 화음만 여섯 가지까지. 지금 쓰는 것은 늘 들어 있다 */
  function options() {
    const s = A.song, id = JSON.stringify([s.id, s.set, s.mel, s.key, s.tr, s.v, s.og, s.form, s.dev?.sig, s.notes.map(n => [n.s, n.l, n.p])]); if (opt?.id === id && opt.L.some(o => o.has.includes(s.harm))) return opt.L;
    const L = []; for (let h = 0; h < 19 && (h < 6 || L.length < 6 || h === s.harm); h++) { const S = progs(h), same = L.find(o => sig(o.S) === sig(S)); if (same) same.has.push(h); else if (h === s.harm || h < 6 || L.every(o => apart(o.S, S) >= 2)) L.push({ h, S, has: [h] }); }
    if (!L.some(o => o.has.includes(s.harm))) L.push({ h: s.harm, S: progs(s.harm), has: [s.harm] }); opt = { id, L }; return L;
  }
  const seeds = () => A.song.seeds?.includes(A.song.seed) ? A.song.seeds : A.song.seeds = Array.from({ length: Math.min(A.song.seed, 12) }, (_, i) => A.song.seed - Math.min(A.song.seed, 12) + 1 + i);
  A.harmNo = () => options().findIndex(o => o.has.includes(A.song.harm)) + 1; A.seedNo = () => seeds().indexOf(A.song.seed) + 1;

  function setHarm(h) { const L = options(), i = L.findIndex(o => o.has.includes(A.song.harm)), j = L.findIndex(o => o.has.includes(h)); if (i === j) return; last.harm = { id: A.song.id, set: A.song.set, from: i, to: j }; delete last.seed; A.song.wasHarm = A.song.harm; A.song.harm = h; A.note('me', `화음을 ${j + 1}번으로 바꿈`); A.remake(''); }
  function setSeed(n) { const s = A.song, i = seeds().indexOf(s.seed), a = A.build({}); if (n === s.seed) return; if (!s.seeds.includes(n)) s.seeds.push(n); s.wasSeed = s.seed; s.seed = n; last = { harm: null, seed: { id: s.id, set: s.set, from: i, to: s.seeds.indexOf(n), D: H.diff(a, A.build({}), parts()) } }; A.note('me', `연주를 ${s.seeds.indexOf(n) + 1}번으로 바꿈`); A.remake(''); }
  $('reharm').onclick = () => { const L = options(), i = L.findIndex(o => o.has.includes(A.song.harm)); setHarm(L[(i + 1) % L.length].h); };
  /** 다음 연주: 귀에 띌 만큼 달라지는 것을 찾는다. 없으면 그중 가장 다른 것 */
  $('reseed').onclick = () => { const a = A.build({}), n = Math.max(...seeds()); let best = null; for (let k = 1; k <= 14; k++) { const z = H.size(H.diff(a, A.build({ seed: n + k }), parts())); if (!best || z > best.z) best = { z, s: n + k }; if (z >= 4) break; } setSeed(best.s); };
  $('hback').onclick = () => setHarm(A.song.wasHarm); $('sback').onclick = () => setSeed(A.song.wasSeed);
  const play = (s, b) => A.player?.on ? A.player.seek(s + b * 16) : A.start(s + b * 16);
  const strip = (now, was, cls) => { const v = el('span', 'steps ' + cls); v.setAttribute('aria-hidden', 'true'); for (let i = 0; i < 16; i++) { const c = el('i'); if (now.includes(i)) c.className = was && !was.includes(i) ? 'on new' : 'on'; v.append(c); } return v; }, names = L => uniq(L.map(s => s.name)).join(', '), uniq = a => [...new Set(a)];

  function drawHarm() {
    const s = A.song, L = options(), i = L.findIndex(o => o.has.includes(s.harm)), now = L[i].S, d = last.harm && last.harm.id === s.id && last.harm.set === s.set && last.harm.to === i ? last.harm : last.harm = null, was = d && L[d.from]?.S, k = { root: C.mod(s.key.root + (s.tr || 0)), mode: s.key.mode }; let first = null, num = {};
    txt($('hnow'), `지금 ${i + 1}번`); say('hof', L.length > 1 ? `서로 다른 ${L.length}가지 중` : '어울리는 화음이 한 가지예요'); $('reharm').disabled = L.length < 2;
    $('hgrid').replaceChildren(...now.flatMap((sec, n) => { const B = bars(sec), W = was?.[n] && bars(was[n]), t = NAMES[sec.id[0]], g = el('div', 'hbars'); num[t] = 0;
      B.forEach((c, b) => { const v = el('span', 'hbar'), old = W && code(W[b] || []) !== code(c); for (const q of c) v.append(el('b', '', nm(q, k))); if (old) { v.classList.add('new'); v.append(el('small', '', '전 ' + W[b].map(q => nm(q, k)).join(' '))); num[t]++; first ??= [sec.id, b]; } g.append(v); }); return [el('h3', '', t), g]; }));
    const T = Object.entries(num).filter(x => x[1]), N = T.reduce((t, x) => t + x[1], 0), all = now.reduce((t, x) => t + x.bars, 0); $('hchg').hidden = !d; if (d) $('hchg').replaceChildren(el('b', '', `${d.from + 1}번에서 ${d.to + 1}번으로 바꿨어요`), el('span', '', `${T.map(x => `${x[0]} ${x[1]}마디`).join(', ')}가 달라졌어요${N <= 2 ? '. 아주 조금만 달라요' : N === all ? '. 전부 달라졌어요' : ''}. 노란 칸이 바뀐 화음이에요.`));
    const b = L.findIndex(o => o.has.includes(s.wasHarm)); $('hback').hidden = b < 0 || b === i || s.wasHarm === undefined; txt($('hback'), `${b + 1}번으로 돌아가기`); $('hplay').hidden = !d || !first; if (first) $('hplay').onclick = () => { const q = A.arrOf().sections.find(x => x.id === first[0]); play(q.s, first[1]); };
    $('hnums').hidden = L.length < 3; $('hnums').replaceChildren(...L.map((o, j) => { const q = key(`${j + 1}`, () => setHarm(o.h), j === i); q.setAttribute('aria-label', `화음 ${j + 1}번`); return q; }));
  }
  function drawSeed() {
    const s = A.song, i = seeds().indexOf(s.seed), d = last.seed && last.seed.id === s.id && last.seed.set === s.set && s.seeds[last.seed.to] === s.seed ? last.seed : last.seed = null, P = parts(), a = A.arrOf(), D = d ? d.D : H.diff(a, a, P), C2 = D.filter(x => x.how).sort((x, y) => y.how - x.how || y.r - x.r), same = D.filter(x => !x.how);
    txt($('snow'), `지금 ${i + 1}번`); say('sof', s.seeds.length > 1 ? `들어 본 ${s.seeds.length}가지 중` : ''); $('schg').hidden = !d;
    if (d) $('schg').replaceChildren(el('b', '', `${d.from + 1}번에서 ${d.to + 1}번으로 바꿨어요`), el('span', '', C2.length ? `${U.josa(C2.map(x => P[x.p]).join(', '), '이', '가')} 달라졌어요${C2.every(x => x.how < 2) ? '. 조금씩만 달라요' : ''}. 화음은 그대로예요.` : '이 세트에서는 연주가 거의 그대로예요.'));
    const row = x => { const v = el('div', 'srow' + (x.how ? ' new' : '')), h = el('div', 'shead'), q = x.show; h.append(el('b', '', P[x.p])); if (d) h.append(el('span', '', x.word)); v.append(h); if (q) { const f = el('small', '', `${d && x.where.length ? '바뀐 곳: ' + (x.all ? '곡 전체' : names(x.where)) + '. ' : ''}그림은 ${q.s.name} ${q.bar + 1}마디${q.lane ? ' ' + q.lane : ''}`), g = el('div', 'sgrid'); if (d && x.how) g.append(el('span', 'wh', '전'), strip(q.was, null, 'old'), el('span', 'wh', '지금'), strip(q.now, q.was, '')); else g.append(strip(q.now, null, 'one')); v.append(g, f); } return v; };
    $('srows').replaceChildren(...(d ? C2 : D.filter(x => x.show?.now.length && !/pad|fx/.test(x.p))).map(row)); $('ssame').hidden = !(d && same.length && C2.length); say('ssame', d && same.length && C2.length ? `그대로인 악기: ${same.map(x => P[x.p]).join(', ')}` : '');
    const w = s.seeds.indexOf(s.wasSeed); $('sback').hidden = w < 0 || w === i; txt($('sback'), `${w + 1}번으로 돌아가기`); const f = C2[0]?.show; $('sgo').hidden = !d || !f; if (f) $('sgo').onclick = () => play(f.s.s, f.bar);
    const R = s.seeds.slice(-8); $('snums').hidden = R.length < 3; $('snums').replaceChildren(...R.map(n => { const j = s.seeds.indexOf(n), q = key(`${j + 1}`, () => setSeed(n), n === s.seed); q.setAttribute('aria-label', `연주 ${j + 1}번`); return q; }));
  }
  A.drawChange = () => { drawHarm(); drawSeed(); };
}
