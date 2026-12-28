/* 작곡: 확정한 멜로디(16분 칸 음표) → 화음, 곡 뼈대, 악기별 연주. 소리를 내지 않는 계산만 있다.
   시간 단위는 16분음표 한 칸. 멜로디의 음 순서와 리듬은 절대 바꾸지 않는다('살린 버전'). */
(globalThis.SM ??= {}).compose = (() => {
  const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const mod = (a, n = 12) => ((a % n) + n) % n;

  /* ── 화음 ── v: 왼손 뿌리음을 뺀 오른손 음(뿌리음에서 반음 수), c: 멜로디 음이 그 화음 위에서 부딪히는 정도 */
  const Q = {
    maj9: { v: [4, 7, 11, 14], c: [.35, 1.7, .08, 1.7, 0, 1, .5, 0, 1.6, .1, 1.7, .05], n: 'maj9' },
    '69': { v: [4, 7, 9, 14], c: [.05, 1.7, .05, 1.7, .02, 1, .8, 0, 1.6, .05, 1.7, .7], n: '6/9' },
    m9: { v: [3, 7, 10, 14], c: [.02, 1.7, .08, 0, 1.8, .1, 1.1, 0, .9, .5, 0, 1.3], n: 'm9' },
    m7: { v: [3, 7, 10, 12], c: [0, 1.2, .3, 0, 1.8, .15, 1, 0, .6, .6, 0, 1.3], n: 'm7' },
    '13': { v: [4, 10, 14, 21], c: [.12, 1, .06, .6, 0, .9, .5, .05, 1.1, .05, 0, 1.7], n: '13' },
    '9': { v: [4, 7, 10, 14], c: [.1, 1, .05, .6, 0, .9, .5, 0, 1.1, .2, 0, 1.7], n: '9' },
    sus: { v: [5, 7, 10, 14], c: [.02, 1.5, .02, .9, .5, 0, 1.4, 0, 1.2, .12, 0, 1.6], n: '9sus4' },
    alt: { v: [4, 10, 13, 20], c: [.15, .05, 1.1, .08, 0, .9, .35, .3, .05, 1.1, 0, 1.7], n: '7(♭9)' },
    h: { v: [3, 6, 10, 12], c: [0, 1.3, .6, 0, 1.6, .1, 0, 1.3, .2, 1.1, 0, 1.4], n: 'm7♭5' },
    m6: { v: [3, 7, 9, 14], c: [.05, 1.6, .06, 0, 1.7, .2, .8, 0, 1.1, 0, 1.2, .4], n: 'm6' },
    add9: { v: [4, 7, 12, 14], c: [0, 1.7, .05, 1.7, 0, .9, .9, 0, 1.6, .15, 1.7, .6], n: 'add9' },
    '7': { v: [4, 7, 10, 12], c: [.05, 1.1, .08, .7, 0, .9, .8, 0, 1.2, .15, 0, 1.7], n: '7' },
    /* 세 음 화음: 락, 팝, 댄스 */
    M: { v: [4, 7, 12], c: [0, 1.7, .25, 1.6, 0, .95, 1.1, 0, 1.6, .3, 1.3, .8], n: '' }, m: { v: [3, 7, 12], c: [0, 1.5, .25, 0, 1.8, .25, 1.2, 0, 1, .9, .25, 1.4], n: 'm' },
    s2: { v: [2, 7, 12], c: [0, 1.6, 0, .75, .4, .6, 1.2, 0, 1.6, .25, 1, .8], n: 'sus2' }, s4: { v: [5, 7, 12], c: [0, 1.5, .2, 1, .7, 0, 1.4, 0, 1.4, .3, .3, 1.6], n: 'sus4' }
  };
  const FAM = { maj9: ['maj9', '69'], '69': ['69', 'maj9'], m9: ['m9', 'm7'], m7: ['m7', 'm9'], '13': ['13', '9', 'sus'], '9': ['9', '13'], sus: ['sus', '13'], alt: ['alt', '13'], h: ['h'], m6: ['m6'], add9: ['add9', 'maj9'], '7': ['7', 'sus'], M: ['M', 's2'], m: ['m'], s2: ['s2', 'M'], s4: ['s4', 'M'] };
  /* 네 마디 진행: [으뜸음에서 반음 수, 종류], 한 마디에 두 화음이면 두 개 */
  const P = {
    city: {
      maj: [
        [[[5, 'maj9']], [[4, 'alt']], [[9, 'm9']], [[7, 'm9'], [0, '13']]],
        [[[5, 'maj9']], [[7, '13']], [[4, 'm7']], [[9, 'm9']]],
        [[[2, 'm9']], [[7, 'sus'], [7, '13']], [[0, 'maj9']], [[9, 'm9']]],
        [[[0, 'maj9']], [[9, 'm9']], [[2, 'm9']], [[7, 'sus']]],
        [[[5, 'maj9']], [[4, 'm7']], [[2, 'm9']], [[7, 'sus'], [7, '13']]],
        [[[0, 'maj9']], [[4, 'm7']], [[5, 'maj9']], [[5, 'm6']]],
        [[[2, 'm9']], [[4, 'm7']], [[5, 'maj9']], [[7, 'sus']]],
        [[[0, 'maj9']], [[4, 'alt']], [[9, 'm9']], [[5, 'maj9'], [7, 'sus']]]],
      min: [
        [[[8, 'maj9']], [[7, 'alt']], [[0, 'm9']], [[10, 'm9'], [3, '13']]],
        [[[8, 'maj9']], [[10, '13']], [[7, 'm7']], [[0, 'm9']]],
        [[[0, 'm9']], [[5, 'm9']], [[10, '13']], [[3, 'maj9']]],
        [[[5, 'm9']], [[10, 'sus'], [10, '13']], [[3, 'maj9']], [[0, 'm9']]],
        [[[0, 'm9']], [[8, 'maj9']], [[5, 'm9']], [[7, 'alt']]],
        [[[8, 'maj9']], [[7, 'm7']], [[5, 'm9']], [[7, 'alt']]],
        [[[0, 'm9']], [[7, 'm7']], [[8, 'maj9']], [[10, 'sus']]]]
    },
    rnb: {
      maj: [
        [[[5, 'maj9']], [[4, 'm7'], [9, 'alt']], [[2, 'm9']], [[7, 'sus']]],
        [[[2, 'm9']], [[7, 'sus']], [[0, 'maj9']], [[9, 'm9']]],
        [[[0, 'maj9']], [[4, 'm7']], [[5, 'maj9']], [[5, 'm6']]],
        [[[5, 'maj9']], [[4, 'alt']], [[9, 'm9']], [[2, '13']]],
        [[[9, 'm9']], [[2, 'm9']], [[7, '13']], [[0, 'maj9']]],
        [[[5, 'maj9']], [[7, 'sus']], [[9, 'm9']], [[4, 'm7']]],
        [[[2, 'm9']], [[4, 'm7']], [[5, 'maj9']], [[4, 'alt']]]],
      min: [
        [[[8, 'maj9']], [[7, 'm7'], [0, 'm9']], [[5, 'm9']], [[7, 'alt']]],
        [[[0, 'm9']], [[5, 'm9']], [[8, 'maj9']], [[7, 'alt']]],
        [[[8, 'maj9']], [[7, 'alt']], [[0, 'm9']], [[5, 'm9']]],
        [[[5, 'm9']], [[7, 'm7']], [[8, 'maj9']], [[10, 'sus']]],
        [[[0, 'm9']], [[3, 'maj9']], [[8, 'maj9']], [[7, 'alt']]],
        [[[8, 'maj9']], [[10, 'sus']], [[0, 'm9']], [[7, 'm7']]]]
    }
  };
  P.ballad = {
    maj: [
      [[[0, 'add9']], [[7, '7']], [[9, 'm7']], [[5, 'maj9']]],
      [[[5, 'maj9']], [[7, '7']], [[4, 'm7']], [[9, 'm7']]],
      [[[0, 'add9']], [[4, 'm7']], [[5, 'maj9']], [[7, 'sus'], [7, '7']]],
      [[[0, 'add9']], [[9, 'm7']], [[2, 'm9']], [[7, 'sus'], [7, '7']]],
      [[[9, 'm7']], [[5, 'maj9']], [[0, 'add9']], [[7, '7']]],
      [[[5, 'maj9']], [[4, 'm7']], [[2, 'm9']], [[7, 'sus']]],
      [[[2, 'm9']], [[7, '7']], [[0, 'maj9']], [[5, 'm6'], [0, 'add9']]]],
    min: [
      [[[0, 'm7']], [[8, 'maj9']], [[3, 'add9']], [[10, '7']]],
      [[[0, 'm9']], [[5, 'm7']], [[10, '7']], [[3, 'maj9']]],
      [[[8, 'maj9']], [[10, '7']], [[7, 'm7']], [[0, 'm7']]],
      [[[0, 'm7']], [[7, 'm7']], [[8, 'maj9']], [[5, 'm7'], [7, '7']]],
      [[[5, 'm7']], [[10, '7']], [[3, 'add9']], [[8, 'maj9']]],
      [[[8, 'maj9']], [[3, 'add9']], [[5, 'm7']], [[7, '7']]]]
  };
  const seq = t => t.split('|').map(b => b.trim().split(/\s+/).map(c => { const m = /^(\d+)(.*)$/.exec(c); return [+m[1], m[2]]; }));
  P.rock = {
    maj: ['0M|7M|9m|5M', '0M|5M|9m|7M', '9m|5M|0M|7M', '5M|7M|0M|9m', '0M|10M|5M|0M', '0M|4m|5M|7M', '5M|0M|7M|9m', '0M|0M|5M|7s4 7M'].map(seq),
    min: ['0m|8M|3M|10M', '0m|10M|8M|10M', '0m|5m|8M|7M', '8M|10M|0m|0m', '0m|3M|10M|5m', '0m|8M|10M|7M', '8M|3M|10M|0m'].map(seq)
  };
  P.pop = {
    maj: ['0M|7M|9m|5M', '9m|5M|0M|7M', '5M|0M|7M|9m', '0M|9m|5M|7M', '0M|4m|5M|7s4 7M', '5M|7M|9m|0M', '0M|5M|9m|7M', '2m|5M|0M|7M'].map(seq),
    min: ['0m|8M|3M|10M', '8M|10M|0m|3M', '0m|3M|8M|10M', '5m|8M|0m|10M', '8M|3M|10M|0m', '0m|5m|8M|10s4 10M'].map(seq)
  };
  P.dance = {
    maj: ['9m|5M|0M|7M', '5M|7M|9m|9m', '5M|0M|7M|9m', '9m|7M|5M|7M', '0M|7M|9m|5M', '2m|9m|5M|7M'].map(seq),
    min: ['0m|8M|3M|10M', '0m|3M|10M|5m', '8M|10M|0m|0m', '0m|5m|8M|10M', '0m|10M|8M|8M', '8M|3M|10M|0m'].map(seq)
  };
  /* 연주 방식. base는 어느 쪽 몸가짐을 바탕으로 하는지, har는 화음 모음, side는 조용한 곳에서 스네어 대신 스틱 */
  const STYLES = {
    city: { base: 'city', har: 'city' }, rnb: { base: 'rnb', har: 'rnb' },
    rock: { base: 'city', har: 'rock', swing: 0, plain: 1, tri: 1, feel: { drums: [0, 2.2], bass: [1, 2.5], keys: [2, 4], gtr: [0, 3], pad: [0, 6], brass: [2, 4], lead: [0, 0], solo: [2, 4], fx: [0, 0] } },
    pop: { base: 'city', har: 'pop', swing: .03, plain: 1, tri: 1, feel: { drums: [0, 1.2], bass: [0, 1.8], keys: [1, 3], gtr: [0, 2.5], pad: [0, 6], brass: [2, 4], lead: [0, 0], solo: [0, 2], fx: [0, 0] } },
    dance: { base: 'city', har: 'dance', swing: 0, plain: 1, tri: 1, feel: { drums: [0, .4], bass: [0, .6], keys: [0, .8], gtr: [0, .6], pad: [0, 3], brass: [0, 2], lead: [0, 0], solo: [0, .8], fx: [0, 0] } },
    ballad: { base: 'rnb', har: 'ballad', swing: 0, side: 1, plain: 1, feel: { drums: [2, 3], bass: [3, 4], keys: [0, 7], gtr: [4, 6], pad: [0, 10], brass: [4, 5], lead: [0, 0] } },
    acoustic: { base: 'rnb', har: 'ballad', swing: .06, plain: 1, noslow: 1, feel: { drums: [3, 3], bass: [2, 4], keys: [4, 6], gtr: [0, 5], pad: [0, 10], brass: [4, 5], lead: [0, 0] } },
    synth: { base: 'city', har: 'city', swing: 0, plain: 1, feel: { drums: [0, .6], bass: [0, .8], keys: [0, 1.5], gtr: [0, .6], pad: [0, 4], brass: [0, 2], lead: [0, 0] } },
    lofi: { base: 'rnb', har: 'rnb', swing: .34, plain: 1, noslow: 0, feel: { drums: [4, 5], bass: [12, 6], keys: [20, 10], gtr: [14, 8], pad: [0, 10], brass: [6, 6], lead: [0, 0] } }
  };
  /** 멜로디 음들이 [a,b) 칸 동안 이 화음 위에서 얼마나 부딪히나 */
  function clash(mel, a, b, root, q) {
    let s = 0;
    for (const n of mel) { const ov = Math.min(b, n.s + n.l) - Math.max(a, n.s); if (ov <= 0) continue; s += Q[q].c[mod(n.p - root)] * ov * (n.l <= 1 ? .5 : n.l <= 2 ? .8 : 1) * (n.s % 4 === 0 ? 1.25 : 1); }
    return s;
  }
  const pick = (mel, a, b, root, q) => FAM[q].map((k, i) => ({ k, s: clash(mel, a, b, root, k) + i * .35 })).sort((x, y) => x.s - y.s)[0];

  /** 여덟 마디 멜로디에 어울리는 진행을 점수 순으로. wide: 더 멀리까지 찾아 서로 다른 것만 남긴다 */
  function harmonize(mel, key, style, chorus, wide) {
    const T = P[STYLES[style].har][key.mode], lay = (t, off) => { let s = 0; const out = []; t.forEach((bar, i) => bar.forEach((c, j) => { const w = 16 / bar.length, a = (off + i) * 16 + j * w, r = mod(key.root + c[0]), p = pick(mel, a, a + w, r, c[1]); s += p.s; out.push({ s: a, l: w, r, q: p.k, x: p.s }); })); return { s, out }; };
    const A = T.map(t => lay(t, 0)), B = T.map(t => lay(t, 4)), tonic = 0, R = [];
    T.forEach((ta, i) => T.forEach((tb, j) => {
      const f = ta[0][0][0]; let s = A[i].s + B[j].s;
      if (chorus) s += f === tonic ? 1.2 : 0; else s += f === tonic ? 0 : .5; // 절은 으뜸화음에서, 후렴은 떠 있는 화음에서 시작하기를 좋아한다
      s += i === j ? 1.3 : tb[0][0][0] === f ? 0 : .9;
      R.push({ i, j, s, ch: [...A[i].out, ...B[j].out].map(c => ({ ...c })) });
    }));
    R.sort((x, y) => x.s - y.s);
    // 그래도 크게 부딪히는 마디는 같은 조성의 다른 화음으로 갈아 끼운다
    const pool = [...new Map(T.flat(2).map(c => [c.join(), c])).values()];
    for (const r of R.slice(0, wide ? 60 : 12)) for (let k = 0; k < r.ch.length; k++) {
      const c = r.ch[k]; if (c.x < .16 * c.l) continue; const pv = r.ch[k - 1], nx = r.ch[k + 1]; let best = null;
      for (const [d, q] of pool) { const rt = mod(key.root + d), p = pick(mel, c.s, c.s + c.l, rt, q); let s = p.s + .9 + (pv && pv.r === rt ? .7 : 0) + (nx && nx.r === rt ? .7 : 0) - (nx && [5, 1, 11, 10, 2].includes(mod(nx.r - rt)) ? .35 : 0); if (!best || s < best.s) best = { s, r: rt, q: p.k, x: p.s }; }
      if (best && best.s < c.x) { r.s += best.s - c.x; Object.assign(c, { r: best.r, q: best.q, x: best.x }); }
    }
    if (wide) { const seen = new Set(), sg = r => r.ch.map(c => c.s + ':' + c.r + c.q).join(); return R.slice(0, 60).sort((x, y) => x.s - y.s).filter((r, i, a) => r.s < a[0].s + 9 && !seen.has(sg(r)) && seen.add(sg(r))).slice(0, 13); }
    return R.slice(0, 12).sort((x, y) => x.s - y.s);
  }

  /* ── 멜로디 → 여덟 마디 묶음 ── */
  function blocks(notes) {
    const end = Math.max(1, ...notes.map(n => n.s + Math.min(n.l, 12))), bars = Math.ceil((end - 1) / 16) || 1, len = bars <= 2 ? 2 : bars <= 4 ? 4 : bars <= 8 ? 8 : bars <= 16 ? 16 : 24;
    const med = [...notes.map(n => n.p)].sort((a, b) => a - b)[notes.length >> 1] ?? 67, up = 12 * Math.round((68.5 - med) / 12), mel = notes.map(n => ({ ...n, p: n.p + up }));
    const out = [];
    for (let b = 0; b < Math.max(1, len / 8); b++) { const o = []; for (let r = 0; r < Math.max(1, 8 / len); r++) for (const n of mel) if (n.s >= b * 128 && n.s < (b + 1) * 128 && n.s < len * 16) o.push({ ...n, s: n.s - b * 128 + r * len * 16, l: Math.min(n.l, len * 16 - n.s % (len * 16)) }); if (o.length) out.push(o); }
    return { list: out, len, up };
  }

  /* ── 자리 잡기(보이싱): 앞 화음에서 가장 조금 움직이는 자리 ── */
  function voice(ch, prev, lo = 53, hi = 75, mid = 63, avoid = []) {
    const pcs = Q[ch.q].v.map(v => mod(ch.r + v)); let best = null;
    for (let inv = 0; inv < pcs.length; inv++) for (let base = lo; base < lo + 12; base++) {
      if (mod(base) !== pcs[inv]) continue; const v = [base]; for (let i = 1; i < pcs.length; i++) { let p = v[i - 1] + 1; while (mod(p) !== pcs[(inv + i) % pcs.length]) p++; v.push(p); }
      if (v.at(-1) > hi) continue; let s = Math.abs(v.reduce((a, b) => a + b, 0) / v.length - mid) * .35;
      if (prev) s += v.reduce((a, p) => a + Math.min(...prev.map(q => Math.abs(q - p))), 0) * .6 + Math.abs(v.at(-1) - prev.at(-1)) * .5;
      for (let i = 1; i < v.length; i++) if (v[i] - v[i - 1] === 1) s += i === v.length - 1 ? 3 : v[i] < 58 ? 2.5 : .8;
      for (const m of avoid) if (v.some(p => Math.abs(p - m) === 1)) s += 2.2;
      if (!best || s < best.s) best = { s, v };
    }
    return best ? best.v : pcs.map(p => 60 + mod(p));
  }

  /* ── 리듬 모음 ── 숫자는 세기(1~9), 점은 쉼. 한 줄이 한 마디(16칸) */
  const DR = {
    city: {
      kick: { lo: ['8.....7.8.......', '8......68.....5.', '8.....7..68.....'], hi: ['8.....7.8..6..5.', '9..6..7.8.....6.', '9.....7..69...5.'], four: ['8...7...8...7...', '8...7...8...7.5.'] },
      snare: { lo: ['....8.......8...', '....8..2....8...'], hi: ['....9..2.2..9..2', '....9....2..9.2.', '....9..3.1..9...'] },
      hat: { lo: ['6.4.6.4.6.4.6.4.', '6.426.4.6.426.4.'], hi: ['7354735473547354', '7345734573457345'] },
      open: { lo: ['................', '..............5.'], hi: ['..6...6...6...6.', '......6.......6.', '..............7.'] },
      tamb: ['..3.6..3..3.6.3.', '4252425242524252']
    },
    rnb: {
      kick: { lo: ['9.........7.....', '9......5..7.....', '9..4......7....3'], hi: ['9......6..8..4..', '9..5...4..8.....', '9.....5..68....4'] },
      snare: { lo: ['....8.......8...', '....8.......8..2'], hi: ['....9..1.2..9...', '....9.......9.12'] },
      hat: { lo: ['6.4.6.4.6.4.6.43', '6.4.6.436.4.6.4.'], hi: ['6.436.4.6.436344', '63426.4363426.43', '6.4363426.43634.'] },
      open: { lo: ['................'], hi: ['..............4.', '.......4........', '................'] },
      tamb: ['3252325232523252', '3142314231423142']
    },
    ballad: {
      kick: { lo: ['7...............', '7.........5.....'], hi: ['8.....5.8.......', '8.......7.5.....', '8..5....8.......'] }, snare: { lo: ['....6.......6...'], hi: ['....8.......8...', '....8..2....8...'] },
      hat: { lo: ['5...4...5...4...', '4.3.4.3.4.3.4.3.'], hi: ['6.4.6.4.6.4.6.4.', '6.4.6.436.4.6.4.'] }, open: { lo: ['................'], hi: ['................', '..............4.'] }, tamb: ['..2.5..2..2.5.2.']
    },
    acoustic: {
      kick: { lo: ['7.......7.......', '7.....5.7.......'], hi: ['8..5..6.8..5....', '8.....6.8.5.....', '8..6....8..5..4.'] }, snare: { lo: ['....5.......5...', '....5..2....5..2'], hi: ['....8..3....8..2', '....8..2.2..8...'] },
      hat: { lo: ['................'], hi: ['................'] }, open: { lo: ['................'], hi: ['................'] }, tamb: ['5242524252425242', '5243524252435242']
    },
    synth: {
      kick: { lo: ['8...7...8...7...'], hi: ['9...8...9...8...', '9...8...9...8.5.'], four: ['9...8...9...8...', '9...8...9..58...'] }, snare: { lo: ['....7.......7...'], hi: ['....9.......9...', '....9.......9..4'] },
      hat: { lo: ['5.4.5.4.5.4.5.4.'], hi: ['5353535353535353', '6343634363436343'] }, open: { lo: ['................'], hi: ['..6...6...6...6.'] }, tamb: ['................', '..3...3...3...3.']
    },
    lofi: {
      kick: { lo: ['8.........7.....', '8......4..6.....'], hi: ['8..5......7.....', '8......5..7..4..', '8.........6..5.4'] }, snare: { lo: ['....7.......7...', '....7.......7..2'], hi: ['....8..2....8...', '....8.......8.2.'] },
      hat: { lo: ['5.3.5.3.5.3.5.3.', '5.345.3.5.3.5.34'], hi: ['6.436.4.6.436.4.', '6.4.6.436.4.6.43'] }, open: { lo: ['................'], hi: ['................', '......3.........'] }, tamb: ['2.3.2.3.2.3.2.3.']
    }
  };
  const BASS = { // R 뿌리 O 옥타브 위 5 다섯째 7 일곱째 A 다음 화음으로 들어가는 음 x 짧은 끊음, - 늘임
    city: { lo: ['R---..R.O-..R-A-', 'R--.R.O-..R-5-A-', 'R---.R.-O-..5-A-'], hi: ['R-.R..O.R-.R5.A-', 'R-O.x.R.R-O.5-A-', 'R--R.xO.R--R.OA-', 'R-.O.R.OR-.O5-A-'], half: ['R--R.OA-', 'R-.RO.A-', 'R-O.R-A-'], half2: ['R--R.OA-', 'R-.O.RA-'] },
    rnb: { lo: ['R------.R-....A-', 'R-----.R--..5---', 'R--------.R-..A-'], hi: ['R-----.R--O-..A-', 'R----R.-R-..5-A-', 'R---..R-O---7-A-'], half: ['R----.A-', 'R-----5-'], half2: ['R---.RA-', 'R-----A-'] },
    ballad: { lo: ['R---------------', 'R-----------5---', 'R-----------5-A-'], hi: ['R-----R-R---5---', 'R-------R---5-A-', 'R-----5-O---5-A-'], half: ['R-------', 'R-----A-'], half2: ['R-----R-', 'R---5-A-'] },
    acoustic: { lo: ['R-------5-------', 'R-----R-5-------', 'R-------5---A---'], hi: ['R-----R-5---R---', 'R--.R---5-----A-', 'R-----5-O---5-A-'], half: ['R-----5-', 'R-------'], half2: ['R---5---', 'R-----A-'] },
    synth: { lo: ['R.R.R.R.R.R.R.R.', 'R.R.R.R.R.R.R.O.'], hi: ['R.RRO.R.R.RRO.R.', 'R.O.R.O.R.O.R.O.', 'RRR.RRO.RRR.RRO.'], half: ['R.R.R.O.'], half2: ['R.O.R.O.', 'RRR.R.O.'] },
    lofi: { lo: ['R------.5-------', 'R-----.R------A-'], hi: ['R-----.R5---..A-', 'R---..R-----5-A-', 'R------RO---..A-'], half: ['R-----A-'], half2: ['R---.RA-'] }
  };
  const KEYS = { // x 화음 s 짧게 N 다음 마디 화음을 미리
    city: { lo: ['x-----..x---..N-', 'x---..x-----..N-', 'x-----.x----....'], hi: ['x--s..x-..s.x-N-', 'x-..s.x---.s..N-', 'x--.x--.s.x-..N-'] },
    rnb: { lo: ['x---------------', 'x-------..x-----', 'x---------..s-N-'], hi: ['x-----..x---..N-', 'x------.s-x-----', 'x---..s-x-----N-'] }
  };
  Object.assign(KEYS, { // 숫자: 화음을 낮은 음부터 하나씩 굴린다(페달을 밟은 것처럼 이어 울림)
    ballad: { lo: ['1.3.4.3.5.4.3.4.', '1...3.4.5...4.3.', '1.2.3.4.5.4.3.2.'], hi: ['x.3.4.5.x.4.5.4.', 'x...x.4.x...x.3.', 'x.4.5.4.x.3.4.5.'] },
    acoustic: { lo: ['................', 'x---------------'], hi: ['x-------x-------', '....x-------x---'] },
    synth: { lo: ['x---------------', 'x-----x---------'], hi: ['x..x..x...x..x..', '..x...x...x...x.', 'x..x..x..x..x.x.'] },
    lofi: { lo: ['x---------------', 'x------.x-------'], hi: ['x-----.x--..x---', 'x---..x-----x---', 'x-------..x---N-'] }
  });
  const GTR = { // o 짧은 화음 m 손으로 막은 소리
    city: { lo: ['....o..m....o.m.', '..m.o.....m.o..m', '....o.m..m..o...'], hi: ['m.om.m.om.omm.om', 'o.mo.mm.o.mo.mom', 'm.o.mmo.m.omm.o.'] },
    rnb: { lo: ['................', '......a.........'], hi: ['a.a.a...a.a.....', '..a.a.a.....a.a.', 'a...a.a...a.a...'] }
  };
  Object.assign(GTR, { // d 내려치기 u 올려치기, 숫자: 줄을 하나씩 뜯기
    ballad: { lo: ['................'], hi: ['1...3.4.....5...', '..3.4.5...4.3...'] },
    acoustic: { lo: ['1.3.4.3.2.4.3.4.', '1.4.3.4.2.4.5.4.', '1..34.3.2..45.4.'], hi: ['d..ud.udd..ud.ud', 'd...d.ud.ud.d.ud', 'd..ud.u.ud.ud.u.'] },
    synth: { lo: ['1.2.3.4.5.4.3.2.', '1.3.2.4.3.5.4.3.'], hi: ['1234543212345432', '1325341523542314', '1535253543524254'] },
    lofi: { lo: ['................'], hi: ['................', '......3.4.5.....', '........5.4.3...'] }
  });
  const BRASS = [['x--.x--.........', '................', '......x..x-.....', '........x.x.x---'], ['................', '......x.x---....', '................', 'x..x..x---......'], ['x---............', '..........x.x-..', '................', '......x..x..x---']];

  /** 전체 편곡. song: {bpm,key,notes,style,seed,harm, prog?, form?, v?, alt?}. v 2: 장르마다 다른 뼈대(예전 곡은 없음). prog: 묶음마다 정해 둔 화음 {v,p,c}, form 'short': 1절과 후렴만 */
  function arrange(song) {
    const { bpm, key, style } = song, seed = song.seed | 0, R = rng(seed * 7919 + 101), one = a => a[(R() * a.length) | 0], ST = STYLES[style], city = ST.base === 'city';
    const bl = blocks(song.notes), mV = bl.list[0], mC = bl.list.at(-1), mP = bl.list.length > 2 ? bl.list[1] : null, harm = song.harm | 0;
    const hV = harmonize(mV, key, style, false), hCall = harmonize(mC, key, style, true), far = harm > 5 && [harmonize(mV, key, style, false, true), harmonize(mC, key, style, true, true)].map((L, i) => L[(harm - 6 + i) % L.length]), cv = far ? far[0] : hV[harm % Math.min(6, hV.length)]; // 여섯 번째 뒤(harm 6부터)는 앞의 여섯이 서로 같을 때 쓰는 더 먼 화음
    const near = hCall[0].s, hC = hCall.filter(h => h.s < near + 7 && !(h.i === cv.i && h.j === cv.j)), cc = far ? far[1] : (hC.length ? hC : hCall)[harm % Math.min(6, (hC.length || hCall.length))], cp = mP && harmonize(mP, key, style, false)[harm % 6];
    // AI가 함께 제안한 화음은 '다른 화음'을 누르기 전까지만 쓴다. 멜로디와 부딪히면 쓰지 않는다
    const suit = (q, d) => ST.tri ? ({ maj9: 'M', '69': 'M', add9: 'M', '13': 'M', '9': 'M', '7': 'M', alt: 'M', sus: 's4', m9: 'm', m7: 'm', m6: 'm' })[q] || q : ({ M: d === 7 ? (ST.har === 'ballad' ? '7' : '13') : ST.har === 'ballad' ? 'add9' : 'maj9', m: ST.har === 'ballad' ? 'm7' : 'm9', s2: 'add9', s4: 'sus' })[q] || q; // 다른 장르에 맞춰 쓴 화음은 이 장르의 빛깔로 바꾼다
    const pg0 = harm === 0 && song.prog, own = (k, mel, auto) => { let c = pg0?.[k]; if (!c) return null; c = c.map(h => ({ ...h, q: suit(h.q, mod(h.r - key.root)) })); const x = c.reduce((t, h) => t + clash(mel, h.s, h.s + h.l, h.r, h.q), 0), y = auto.reduce((t, h) => t + clash(mel, h.s, h.s + h.l, h.r, h.q), 0); return x <= y + 9 ? c.map(h => ({ ...h })) : null; };
    const S = [], add = (id, name, bars, ch, mel, e) => S.push({ id, name, bars, ch, mel, e, s: S.length ? S.at(-1).s + S.at(-1).bars * 16 : 0 });
    cv.ch = own('v', mV, cv.ch) || cv.ch; cc.ch = own('c', mC, cc.ch) || cc.ch; if (cp) cp.ch = own('p', mP, cp.ch) || cp.ch;
    const short = song.form === 'short', cut = (ch, a, b) => ch.filter(c => c.s >= a * 16 && c.s < b * 16).map(c => ({ ...c, s: c.s - a * 16 })), tonic = { r: key.root, q: ST.tri ? (key.mode === 'maj' ? 'M' : 'm') : key.mode === 'maj' ? '69' : 'm9' };
    const F = SM.genres?.form(style, song.v, short), PL = SM.genres?.play[style], oc = cut(cc.ch, 4, 8); oc.splice(oc.findIndex(c => c.s >= 48), 9, { s: 48, l: 16, ...tonic });
    if (F) { for (const [id, name, bars, src, sing, e, mask] of F) { const from = src === 'v' ? cv.ch : cc.ch; add(id, name, bars, src === 'o' ? oc : cut(from, 0, bars), sing ? (id[0] === 'v' ? mV : mC) : [], e); S.at(-1).mask = mask; if (id === 'v1' && mP) add('pre', '중간', 8, cp.ch, mP, (e + .75) / 2); } S.findLast(s => s.id[0] === 'c').big = !short; }
    else {
    add('intro', '시작', 4, cut(cc.ch, 0, 4), [], .45);
    add('v1', '1절', 8, cv.ch, mV, .55); if (mP) add('pre', '중간', 8, cp.ch, mP, .68);
    add('c1', '후렴', 8, cc.ch, mC, .88);
    if (!short) { add('mid', '간주', 4, cut(cv.ch, 0, 4), [], .66); add('v2', '2절', 8, cv.ch, mV, .66); add('c2', '마지막 후렴', 8, cc.ch, mC, 1); }
    add('outro', '끝', 4, oc, [], .5); }

    if (song.only) return S.map(s => ({ id: s.id, name: s.name, bars: s.bars, ch: s.ch }));
    const ev = { drums: [], bass: [], keys: [], gtr: [], pad: [], brass: [], lead: [] }; if (PL) { ev.solo = []; ev.fx = []; }
    // 사람 손처럼: 악기마다 살짝 앞뒤로 치우치고(ms), 앞 음의 흔들림을 조금 이어받는다
    const FEEL = ST.feel || city ? ST.feel || { drums: [0, 2.5], bass: [-2, 3.5], keys: [2, 5], gtr: [3, 4], pad: [0, 8], brass: [2, 4], lead: [0, 0] } : { drums: [0, 3], bass: [9, 5], keys: [13, 7], gtr: [8, 7], pad: [0, 10], brass: [4, 5], lead: [0, 0] };
    const slow = !city && !ST.noslow && bpm >= 98, swing = ST.swing !== undefined ? ST.swing : city ? .07 : slow ? .1 : .24, ms = bpm / 60 * 4 / 1000, drift = {}, gauss = () => (R() + R() + R() - 1.5) / .87;
    const sw = t => { const k = Math.floor(t), f = t - k; return k % 2 ? k + swing * (1 - f) + f : k + f * (1 + swing); };
    const put = (tr, t, l, n, v, o = {}) => { const [m, j] = FEEL[tr]; const d = drift[tr] = (drift[tr] || 0) * .55 + gauss() * j * .84; const s = tr === 'lead' ? t : sw(t) + (m + d + (o.late || 0)) * ms; ev[tr].push({ t: Math.max(0, s), l: Math.max(.4, l), n, v: Math.max(.04, Math.min(1, v * (1 + gauss() * .05))), ...o }); };
    const chAt = [], total = S.at(-1).s + S.at(-1).bars * 16;
    for (const s of S) for (const c of s.ch) chAt.push({ ...c, s: s.s + c.s, sec: s.id });
    chAt.forEach((c, i) => { c.next = chAt[i + 1] || c; });
    const chord = t => { let k = chAt[0]; for (const c of chAt) { if (c.s <= t + .01) k = c; else break; } return k; };
    const melAll = S.flatMap(s => s.mel.map(n => ({ ...n, s: n.s + s.s }))), melAt = (a, b) => melAll.filter(n => n.s < b && n.s + n.l > a);
    let pv = null; for (const c of chAt) { pv = c.v = voice(c, pv, 53, 76, 63, melAt(c.s, c.s + c.l).filter(n => n.l > 1).map(n => n.p)); }
    let pg = null; for (const c of chAt) { const a = voice(c, pg, 60, 82, 70); pg = a; c.g = a.slice(-3); }
    // 멜로디가 길게 머무는 음 바로 옆(반음)에 있는 음은 건반과 기타에서 뺀다
    for (const c of chAt) { const m = melAt(c.s, c.s + c.l).filter(n => n.l >= 2).map(n => n.p), ok = n => !m.some(q => Math.abs(q - n) === 1 || q - n === 13); for (const k of ['v', 'g']) { const f = c[k].filter(ok); if (f.length >= 2) c[k] = f; } }

    /* 멜로디: 음의 순서와 리듬 그대로 */
    const sing = (s, chorus, big) => s.mel.forEach((n, i) => { const nx = s.mel[i + 1], leg = nx && nx.s - (n.s + n.l) <= 0; put('lead', s.s + n.s, n.l * (leg ? 1 : .94), n.p, (n.s % 16 === 0 ? .82 : n.s % 4 === 0 ? .76 : .68) + (chorus ? .08 : 0), { leg }); if (big) { const c = chord(s.s + n.s), k = [3, 4, 5].map(d => n.p - d).find(q => Q[c.q].v.some(v => mod(c.r + v) === mod(q)) || mod(q - c.r) === 0); if (k && n.l > 1) put('lead', s.s + n.s, n.l * .94, k, .34, { har: 1 }); } });
    if (PL) {
      const mo = mV.filter(n => n.s < 32), m2 = mC.filter(n => n.s < 32), PENT = key.mode === 'maj' ? [0, 2, 4, 7, 9] : [0, 3, 5, 7, 10], B = one(SM.genres.list[style].beats);
      const near = (n, t, len) => { const c = chord(t); let b = n, bs = 9; for (let d = -3; d <= 3; d++) { const q = n + d, z = Math.abs(d) * .3 + (PENT.includes(mod(q - key.root)) ? 0 : .6) + Q[c.q].c[mod(q - c.r)] * (len > 1 ? 1.3 : .6); if (z < bs) { bs = z; b = q; } } return b; }, keep = (p, lo, hi) => { while (p > hi) p -= 12; while (p < lo) p += 12; return p; };
      S.forEach((s, k) => {
        const chorus = s.id[0] === 'c', big = !!s.big; let gp = null;
        for (let b = 0; b < s.bars; b++) {
          const t0 = s.s + b * 16, last = b === s.bars - 1, vel = .62 + .38 * s.e, cs = chAt.filter(c => c.s >= t0 && c.s < t0 + 16);
          PL({ s, b, t0, e: s.e, R, one, put, cs, last, end: s.id === 'outro' && last, bpm, seed, set2: song.alt, next: S[k + 1]?.id, chord,
            hit: (i, name, v, o) => put('drums', t0 + i, 1, name, v / 9 * vel, o), step: (p, f) => [...p].forEach((c, i) => c > '0' && c <= '9' && f(i, +c)),
            /** 흥얼거림의 첫 두 마디 */
            motif: (tr, t, up, v) => mo.forEach(n => put(tr, t + n.s, n.l * .95, near(keep(n.p + up, 64, 86), t + n.s, n.l), v)),
            /** 화음마다 긴 음 하나로 이어 가는 가락 */
            guide: (tr, cs, lo, hi, v, art = 's') => { for (const c of cs) { const m = melAt(c.s, c.s + c.l).filter(n => n.l > 1).map(n => n.p); let best = null; for (let n = lo; n <= hi; n++) { if (!Q[c.q].v.includes(mod(n - c.r)) && mod(n - c.r) !== 0) continue; const z = Math.abs(n - (gp ?? (lo + hi) / 2)) + (n === gp ? .7 : 0) + m.filter(q => [1, 11].includes(mod(n - q))).length * 5 + m.filter(q => Math.abs(q - n) < 3).length * .6; if (!best || z < best.z) best = { z, n }; } if (best) { gp = best.n; put(tr, c.s, c.l * .98, gp, v, { art }); } } },
            /** 멜로디가 쉬는 틈의 짧은 대답 */
            answer: (tr, b, min, v, pr) => s.mel.forEach((n, i) => { const a = n.s + n.l, z = s.mel[i + 1]?.s ?? s.bars * 16, gap = z - a; if (a >> 4 !== b || gap < min || R() > pr) return; const rh = one([[1, 2, 3], [0, 2, 4], [1, 3, 4], [2, 3, 4, 6]]).filter(x => x < gap - 1), up = R() < .5 ? 1 : -1; let p = keep(n.p + 7, 66, 82); rh.forEach((x, j) => { const t = s.s + a + x; p = near(p + (j ? up * 2 : 0), t, j === rh.length - 1 ? 3 : 1); put(tr, t, j === rh.length - 1 ? Math.min(3, gap - x) : 1, p, v); }); }),
            /** 두 마디 훅: 후렴 첫머리의 높낮이를 장르의 리듬에 얹어 되풀이한다 */
            hook: (tr, b, v) => { if (b % 2 || !m2.length) return; B.forEach(([a, l], i) => { const n = m2[Math.round(i * (m2.length - 1) / Math.max(1, B.length - 1))], t = t0 + a; put(tr, t, l * .92, near(keep(n.p + 5 + (b % 4 === 2 && i > B.length - 3 ? 4 : 0), 69, 84), t, l), v * (a % 4 ? .9 : 1)); }); },
            arp: (tr, cs, pat, lo, v) => { for (const c of cs) { const L = [...c.v, ...c.v.map(n => n + 12)].map(n => keep(n, lo, lo + 17)).filter((n, i, a) => a.indexOf(n) === i).sort((a, b) => a - b); for (let i = 0; i < c.l; i++) { const k = +pat[(c.s - t0 + i) % 16]; if (k) put(tr, c.s + i, 1, L[Math.min(L.length, k) - 1], v * (i % 4 === 0 ? 1.15 : .9 + .1 * R()), { art: 'p' }); } } } });
        }
        sing(s, chorus, big);
      });
    }
    else for (const s of S) {
      const chorus = s.id[0] === 'c', big = F ? !!s.big : s.id === 'c2', lo = s.e < .6, lv = lo ? 'lo' : 'hi', D = DR[style], e = s.e, intro = s.id === 'intro', outro = s.id === 'outro', mid = s.id === 'mid' || s.id === 'brk' || s.id === 'vamp';
      const pat = { k: one(D.kick[city && chorus && R() < .45 ? 'four' : lv]), k2: one(D.kick[lv]), s: one(D.snare[lv]), h: one(D.hat[lv]), o: one(D.open[lv]), t: one(D.tamb), b: [one(BASS[style][lv]), one(BASS[style][lv]), one(BASS[style][lv])], y: [one(KEYS[style][lv]), one(KEYS[style][lv])], g: [one(GTR[style][lv]), one(GTR[style][lv])], br: one(BRASS) };
      for (let b = 0; b < s.bars; b++) {
        const t0 = s.s + b * 16, last = b === s.bars - 1, four = b % 4 === 3, end = outro && last, vel = .62 + .38 * e;
        /* 드럼 */
        const quiet = (intro && b < (city ? 0 : 2)) || (outro && !city && b > 1), hit = (i, name, v, o) => put('drums', t0 + i, 1, name, v / 9 * vel, o), step = (p, f) => [...p].forEach((c, i) => c > '0' && c <= '9' && f(i, +c));
        if (!end) {
          const fill = last && !outro || (four && R() < .55), from = last ? (R() < .5 ? 8 : 12) : 12;
          if (slow) { // 빠른 곡의 R&B는 반으로 느긋하게: 스네어는 셋째 박에만
            if (!quiet) { step(b % 2 ? '8.....5...6.....' : '9.........7..5..', (i, v) => hit(i, 'kick', v)); hit(8, 'snare', lo ? 7.5 : 9, { late: 8 }); }
            step('6.4.6.4.6.436.4.', (i, v) => hit(i, 'hat', v * (.8 + R() * .3)));
          } else {
            if (!quiet) { step(b % 4 === 1 ? pat.k2 : pat.k, (i, v) => (!fill || i < from) && hit(i, 'kick', v)); step(pat.s, (i, v) => (!fill || i < from || i === 12) && hit(i, v < 4 ? 'ghost' : ST.side && lo ? 'side' : 'snare', v, { late: city ? 0 : ST.plain ? 3 : 11 })); }
            if (!(intro && !city && b < 1)) step(pat.h, (i, v) => { if (fill && last && i >= from && city) return; if (pat.o[i] > '0' && !quiet) return; hit(i, 'hat', v * (.86 + R() * .24)); });
            if (!quiet) step(pat.o, (i, v) => !(fill && i >= from) && hit(i, 'open', v));
            if (!ST.plain && !city && !lo && b % 2 && R() < .5) { const at = one([7, 11, 14]); for (let k = 0; k < 3; k++) hit(at + k / 3, 'hat', 2.6 + k); }
          }
          if (chorus || (s.id === 'v2' && b > 3) || mid || style === 'acoustic') step(pat.t, (i, v) => hit(i, 'tamb', v * (chorus ? 1 : .7)));
          if ((chorus || big) && !slow && (!ST.plain || style === 'synth')) for (const i of [4, 12]) hit(i, 'clap', big ? 8 : 7, { late: 4 });
          if (!ST.plain && !city && (lo || mid) && !quiet) for (const i of slow ? [8] : [4, 12]) hit(i, 'snap', 6.5);
          if (fill && !slow && !quiet) {
            if (city && last) (from === 8 ? [[8, 'snare', 6], [9, 'snare', 5], [10, 'tomh', 8], [11, 'tomh', 6], [12, 'tomm', 8], [13, 'tomm', 7], [14, 'toml', 9], [15, 'toml', 7]] : [[13, 'snare', 5], [13.5, 'snare', 6], [14, 'tomm', 8], [15, 'toml', 8]]).forEach(f => hit(...f));
            else if (city) [[14, 'snare', 5], [15, 'snare', 7]].slice(R() < .4 ? 1 : 0).forEach(f => hit(...f));
            else one([[[14, 'ghost', 3], [15, 'snare', 5]], [[13, 'kick', 5], [15, 'ghost', 4]], [[14, 'side', 5], [14.5, 'side', 4], [15, 'side', 6]]]).forEach(f => hit(...f));
          }
          if (b === 0 && (chorus || mid || (s.id === 'v1' && city) || (intro && city) || outro)) hit(0, 'crash', chorus ? 8 : 5.5);
          if (chorus && b === 4) hit(0, 'crash', 5);
        } else { hit(0, 'kick', 8); hit(0, 'crash', 6); }
        /* 화음마다: 베이스, 건반, 기타, 패드 */
        const cs = chAt.filter(c => c.s >= t0 && c.s < t0 + 16);
        for (const c of cs) {
          const half = c.l < 16, nx = c.next, root = 28 + mod(c.r - 4), at = c.s;
          const app = () => { const n = 28 + mod(nx.r - 4), from = n + (Math.abs(n - root) > 7 ? (n > root ? -12 : 12) : 0); const k = [1, -1].map(d => from + d).filter(p => p >= 27 && p < 48); return R() < .35 ? from + (from + 7 < 46 ? 7 : -5) : k[(R() * k.length) | 0] ?? n; };
          if (!(intro && !city && b < 2) && !end) {
            const p = half ? one(BASS[style][chorus ? 'half2' : 'half']) : pat.b[b % 4 === 1 ? 1 : four ? 2 : 0];
            for (let i = 0; i < p.length; i++) {
              const k = p[i]; if (k === '.' || k === '-') continue; let L = 1; while (p[i + L] === '-') L++; const seventh = Q[c.q].v.includes(11) ? 11 : Q[c.q].v.includes(9) ? 9 : 10;
              const n = k === 'R' ? root : k === 'O' ? root + 12 : k === '5' ? root + (c.q === 'h' ? 6 : 7) : k === '7' ? root + seventh : k === 'A' ? app() : root, x = k === 'x';
              put('bass', at + i, x ? .5 : L * (L > 2 ? .92 : .8), n > 48 ? n - 12 : n, (k === 'R' ? (i ? .78 : .92) : k === 'O' ? .84 : x ? .35 : .7) * (.72 + .28 * e), { art: x ? 'x' : city && k === 'O' && !lo ? 'pop' : city && chorus && i === 0 ? 'slap' : 'f' });
            }
          } else if (end) put('bass', at, 14, root, .8, { art: 'f' });
          // 건반
          const strum = (t, L, v, vv, o = {}) => vv.forEach((n, i) => put('keys', t + i * (city ? .025 : .07), L, n, v * (i === vv.length - 1 ? 1.06 : .92), o));
          const ladder = [...c.v, ...c.v.map(n => n + 12)].filter(n => !melAt(at, at + c.l).some(m => m.l >= 2 && (Math.abs(m.p - n) === 1 || m.p - n === 13))), tone = d => ladder[Math.min(ladder.length - 1, d - 1)];
          if (ST.plain && !end) {
            const p = pat.y[b % 2], left = style === 'ballad'; if (left) { put('keys', at, c.l * .96, root + 12, .42 + .16 * e); if (chorus) put('keys', at + .04, c.l * .96, root + 24, .34 + .14 * e); }
            for (let i = 0; i < c.l; i++) { const k = p[(at - t0 + i) % 16]; if (k >= '1' && k <= '5') put('keys', at + i, c.l - i, tone(+k), (.34 + .1 * R()) * (.75 + .4 * e)); else if (k === 'x' || k === 'N') { let L = 1; while (p[(at - t0 + i + L)] === '-') L++; strum(at + i, style === 'synth' && L < 2 ? 1.4 : Math.min(c.l - i, Math.max(L, left ? 4 : L)) * .96, (i % 8 === 0 ? .56 : .46) * (.75 + .3 * e), c.v); } }
          }
          else if (end) { strum(at, 15, .62, [...c.v, c.v[0] + 12]); }
          else if (half || (intro && !city)) { strum(at, c.l * .95, .5 + .22 * e, c.v); }
          else {
            const p = pat.y[b % 2], pre = b > 0 && [...pat.y[(b - 1) % 2]].includes('N') && chAt.filter(q => q.s >= t0 - 16 && q.s < t0).length === 1;
            for (let i = 0; i < 16; i++) { const k = p[i]; if (!'xsN'.includes(k)) continue; let L = 1; while (p[i + L] === '-') L++; if (i === 0 && pre) continue; const N = k === 'N'; if (N && last) continue; if (N) L += Math.max(2, [...pat.y[(b + 1) % 2]].findIndex((q, j) => j && q !== '-')); strum(at + i, k === 's' ? 1.1 : L * .94, (i === 0 ? .66 : N ? .7 : .58) * (.7 + .34 * e), N ? nx.v : c.v); }
          }
          // 기타
          if (ST.plain && !end) {
            const p = pat.g[b % 2], str = [root + 12, ...c.v, c.v.at(-1) + (c.v.at(-1) < 71 ? 12 - ((c.v.at(-1) - c.v[0]) % 12) : 0)].filter((n, i, a) => a.indexOf(n) === i && n >= 40), pick = [root + 12, root + 19 - (c.q === 'h' ? 1 : 0), ...c.v.slice(-3)], pat16 = i => p[(at - t0 + i) % 16];
            for (let i = 0; i < c.l; i++) { const k = pat16(i); let L = 1; while (i + L < c.l && pat16(i + L) === '.') L++;
              if (k === 'd' || k === 'u') { const v = (k === 'd' ? (i % 8 === 0 ? .72 : .6) : .44) * (.66 + .36 * e), S = k === 'd' ? str : str.slice(-3).reverse(); S.forEach((n, j) => put('gtr', at + i + j * (k === 'd' ? .07 : .05), Math.min(c.l - i, L + 1.5), n, v * (1 - j * .05), { art: 's' })); }
              else if (k >= '1' && k <= '5') { if (style === 'synth') put('gtr', at + i, .9, tone(+k) + (ladder[0] < 58 ? 12 : 0), (.4 + .14 * (i % 4 === 0)) * (.7 + .35 * e), { art: 'p' }); else if (style === 'acoustic') put('gtr', at + i, Math.min(c.l - i, 7), pick[Math.min(+k, pick.length) - 1], (.46 + .1 * R() + (k === '1' ? .1 : 0)) * (.8 + .3 * e), { art: 'p' }); else put('gtr', at + i, Math.min(c.l - i, 6), tone(+k), .36 + .12 * R(), { art: 'p' }); } }
          } else if (ST.plain) { if (style === 'acoustic') [root + 12, ...c.v].forEach((n, j) => put('gtr', at + j * .2, 14, n, .55, { art: 'p' })); }
          else if (city && !end && !(intro && b < 2)) { const p = pat.g[b % 2]; for (let i = 0; i < c.l; i++) { const k = p[(at - t0 + i) % 16]; if (k === 'o') c.g.forEach((n, j) => put('gtr', at + i + j * .05, .9, n, (.5 + .2 * R()) * (.6 + .4 * e), { art: 'c' })); else if (k === 'm') put('gtr', at + i, .4, c.g[(R() * c.g.length) | 0], .3 + .16 * R(), { art: 'm' }); } }
          if (!ST.plain && !city && !end && !half) { const p = pat.g[b % 2], arp = [...c.g, c.g[1] + 12, c.g.at(-1)]; let q = (R() * 2) | 0; for (let i = 0; i < 16; i++) if (p[i] === 'a' && (chorus || b % 2 || mid)) put('gtr', at + i, 3.4, arp[q++ % arp.length], .34 + .16 * R() + .1 * e, { art: 'p' }); }
          // 패드·현
          if (chorus || intro || mid || outro || (s.id === 'v2' && b >= 4) || (!city && style !== 'acoustic' && !(style === 'ballad' && s.id === 'v1'))) { const v = city ? c.g.map(n => n - (n > 74 ? 12 : 0)) : c.v; v.forEach(n => put('pad', at, c.l * 1.02, n, (city ? .3 : .34) + .2 * e, { art: 'pad' })); }
        }
        /* 신스 브라스: 멜로디가 쉬는 틈과 후렴의 받침 */
        if (city && (chorus || (intro && b > 1) || mid) && !end) { const p = pat.br[b % 4]; for (let i = 0; i < 16; i++) if (p[i] === 'x') { let L = 1; while (p[i + L] === '-') L++; const c = chord(t0 + i + (i > 13 ? 2 : 0)), busy = melAt(t0 + i, t0 + i + 1).length; c.g.forEach(n => put('brass', t0 + i, L * .85, n, (busy ? .42 : .66) * (.6 + .4 * e))); } }
        if (!city && big && four) chord(t0).g.forEach(n => put('brass', t0 + 8, 7.5, n, .4));
      }
      /* 현악기 가락: 화음의 색깔 음을 이어 멜로디 위로 천천히 움직인다 */
      if ((chorus || intro || mid) && (city || big || mid || style === 'ballad')) {
        let p = 79; for (const c of chAt.filter(c => c.s >= s.s && c.s < s.s + s.bars * 16)) { const m = melAt(c.s, c.s + c.l).filter(n => n.l > 1).map(n => mod(n.p)); let best = null; for (const v of Q[c.q].v) for (const o of [60, 72, 84]) { const n = o + mod(c.r + v); if (n < 72 || n > 88) continue; const z = Math.abs(n - p) + (n === p ? .8 : 0) + m.filter(q => [1, 11].includes(mod(n - q))).length * 5; if (!best || z < best.z) best = { z, n }; } p = best.n; put('pad', c.s, c.l * 1.03, p, .5 + .16 * e, { art: 'str' }); if (big) put('pad', c.s, c.l * 1.03, p - 12, .42, { art: 'str' }); }
      }
      /* 멜로디: 음의 순서와 리듬 그대로 */
      sing(s, chorus, big);
      /* 틈새 응답: 멜로디가 한 박 넘게 쉬면 짧은 가락으로 답한다. 간주는 흥얼거림의 첫 두 마디를 빌려 연주한다 */
      const PEN = key.mode === 'maj' ? [0, 2, 4, 7, 9] : [0, 3, 5, 7, 10], fit = (n, t, len) => { const c = chord(t); let b = n, bs = 9; for (let d = -3; d <= 3; d++) { const q = n + d, z = Math.abs(d) * .3 + (PEN.includes(mod(q - key.root)) ? 0 : .5) + Q[c.q].c[mod(q - c.r)] * (len > 1 ? 1.2 : .6); if (z < bs) { bs = z; b = q; } } return b; };
      if (s.mel.length && !intro) for (let i = 0; i < s.mel.length; i++) {
        const n = s.mel[i], a = n.s + n.l, z = i + 1 < s.mel.length ? s.mel[i + 1].s : s.bars * 16, gap = z - a; if (gap < 4 || R() > (chorus ? .5 : .78)) continue;
        const rh = one([[0, 1, 2, 4], [0, 2, 3], [1, 2, 3, 5], [0, 1.5, 3], [2, 3, 4, 6]]).filter(x => x < gap - 1), st = a + (gap > 8 ? gap - 8 : 0), up = R() < .5; let p = n.p + (up ? 3 : 12) + ((R() * 3) | 0);
        rh.forEach((x, j) => { const t = s.s + st + Math.ceil(0) + x; p = fit(p + (j ? (up ? 1 : -1) * (2 + ((R() * 2) | 0)) : 0), t, j === rh.length - 1 ? 2 : 1); while (p > 86) p -= 12; put(city ? 'keys' : 'gtr', t, j === rh.length - 1 ? 3 : 1.1, p, .4 + .1 * j / rh.length, city ? { solo: 1 } : { art: 'p' }); });
      }
      if (mid || intro) { const mo = mV.filter(n => n.s < 32); for (const r of mid ? [0, 32] : [32]) mo.forEach(n => { const t = s.s + r + n.s; put(city ? (r ? 'brass' : 'keys') : 'keys', t, n.l * .9, fit(n.p + (n.p < 70 ? 12 : 0), t, n.l), city && r ? .5 : .55, { solo: 1 }); }); }
    }
    for (const s of S) if (s.mask) for (const k of s.mask.split(' ')) ev[k] = ev[k].filter(e => e.t < s.s - .5 || e.t >= s.s + s.bars * 16 - .5);
    return { ev, sections: S.map(s => ({ id: s.id, name: s.name, s: s.s, l: s.bars * 16 })), chords: chAt.map(c => ({ s: c.s, l: c.l, r: c.r, q: c.q, name: SM.pitch.names(key).en[c.r] + Q[c.q].n, v: c.v })), total, bpm, up: bl.up, mel: S.filter(s => s.mel.length).map(s => ({ id: s.id, name: s.name, s: s.s, notes: s.mel.map(n => ({ s: n.s, l: n.l, p: n.p - bl.up })) })), cost: { v: cv.s, c: cc.s } };
  }
  /** 조성 후보를 귀로 비교할 때 쓰는 짧은 반주: 멜로디 앞 네 마디 + 넓게 깐 화음 */
  function preview(notes, key, style) { const b = blocks(notes), h = harmonize(b.list[0], key, style, false)[0], ch = h.ch.filter(c => c.s < 64); let p = null; return { bars: 4, lead: b.list[0].filter(n => n.s < 64), ch: ch.map(c => ({ ...c, v: p = voice(c, p), name: SM.pitch.names(key).en[c.r] + Q[c.q].n })), cost: h.s }; }
  return { arrange, preview, clash, rng, prog: P, seq, STYLES, harmonize, blocks, voice, Q, mod };
})();
