/* 장르: 무엇으로 시작하고(빠르기, 세트), 어떤 뼈대로 흐르고, 어떻게 연주하고, 멜로디를 어떻게 발전시키는지.
   city·rnb·ballad·acoustic·synth·lofi의 연주는 compose.js에 있고, 락·팝·댄스의 연주는 여기(PLAY)에 있다. 소리와 화면은 모른다. */
(globalThis.SM ??= {}).genres = (() => {
  /* bpm: 어울리는 빠르기, tap: 흥얼거릴 때 기본 박자, set: 처음 고르는 세트, rules: 클로드에게 주는 멜로디 규칙, beats: 폰 안 규칙이 쓰는 후렴 리듬(두 마디, [칸, 길이]) */
  const G = {
    rock: { name: '락', set: 'garage', bpm: [84, 172], tap: 132, feel: '찌그러진 기타와 생드럼이 밀어붙여요',
      rules: 'Rock: straight eighth notes on the beat, strong downbeats, few syncopations. The chorus is an anthem: long held notes (6 to 12 cells) on high scale tones, wide open intervals such as fourths and fifths, short shout-like phrases. The verse is lower and more spoken, with repeated notes.',
      chords: 'plain triads and power-chord movement such as I V vi IV or vi IV I V or i bVI bIII bVII', beats: [[[0, 6], [6, 2], [8, 8], [18, 2], [20, 2], [22, 2], [24, 7]], [[0, 4], [4, 4], [8, 7], [16, 4], [20, 4], [24, 7]], [[0, 2], [2, 2], [4, 8], [14, 2], [16, 2], [18, 2], [20, 10]]] },
    ballad: { name: '발라드', set: 'ballad', bpm: [58, 86], tap: 72, feel: '피아노 하나로 시작해 현악기까지 천천히 차올라요',
      rules: 'Korean ballad: long legato lines, mostly stepwise, with one expressive leap up of a fifth or sixth into the peak of each chorus phrase. Phrases start with a short pickup before the bar line and end on notes held 6 to 12 cells. Few syncopations. The verse sits low and quiet, the chorus climbs in bars 5 and 6 to the highest note.',
      chords: 'warm diatonic chords such as I V vi IV or IV V iii vi, with an occasional iv', beats: [[[0, 6], [6, 2], [8, 6], [14, 2], [16, 8], [26, 2], [28, 3]], [[0, 4], [4, 2], [6, 8], [16, 4], [20, 2], [22, 8]], [[0, 8], [8, 4], [12, 4], [16, 10], [28, 3]]] },
    pop: { name: '팝', set: 'sunday', bpm: [92, 128], tap: 108, feel: '피아노와 박수 소리가 산뜻하게 튀어요',
      rules: 'Modern pop: a catchy short hook built from the 3-3-2 rhythm (cells 0, 3, 6), many repeated notes, small range inside each phrase, call and response between bars 1-2 and 3-4. The chorus hook is said at least three times with small changes. Leave clear gaps of 3 or more cells between phrases.',
      chords: 'bright triads such as I V vi IV, vi IV I V, IV I V vi', beats: [[[0, 3], [3, 3], [6, 2], [8, 3], [11, 4], [19, 3], [22, 2], [24, 5]], [[0, 2], [3, 2], [6, 2], [8, 3], [11, 3], [16, 3], [19, 3], [22, 6]], [[2, 2], [4, 2], [6, 3], [9, 5], [16, 3], [19, 3], [22, 6]]] },
    city: { name: '시티팝', set: 'drive', bpm: [92, 118], tap: 104, feel: '재즈 화음과 통통 튀는 베이스로 달려요',
      rules: 'City pop: sophisticated and light, notes often land one or two cells before the beat, phrases curl around the ninth and major seventh of the chord, a mix of short pushes and medium held notes.', chords: 'jazzy seventh and ninth chords such as IVmaj9 III7b9 vim9 or ii9 V13 Imaj9',
      beats: [[[0, 3], [3, 3], [6, 4], [12, 3], [15, 5], [22, 2], [24, 5]], [[2, 2], [4, 3], [7, 4], [14, 2], [16, 3], [19, 4], [26, 4]]] },
    dance: { name: '댄스', set: 'club', bpm: [112, 134], tap: 124, feel: '네 박자 킥이 쿵쿵 가고 후렴에서 터져요',
      rules: 'Dance: short rhythmic cells of 2 or 3 cells repeated exactly, off-beat accents, chant-like repeated pitches, narrow range in the hook. Bars 1-2 of the chorus are repeated almost unchanged in bars 3-4 and 5-6. Leave the last beat of every second bar empty.',
      chords: 'four-chord loops with one chord per bar such as vi IV I V or i bVI bIII bVII', beats: [[[0, 2], [3, 2], [6, 2], [8, 2], [11, 2], [14, 2], [16, 2], [19, 2], [22, 5]], [[0, 2], [2, 2], [4, 2], [6, 4], [12, 2], [14, 2], [16, 2], [18, 2], [20, 2], [22, 5]], [[2, 2], [6, 2], [10, 2], [12, 3], [18, 2], [22, 2], [24, 4]]] },
    rnb: { name: 'R&B', set: 'dawn', bpm: [64, 96], tap: 82, feel: '느긋하게 밀리는 박자와 짙은 화음이에요',
      rules: 'R&B: laid-back, phrases start after the downbeat, quick turns of two or three 1-cell or 2-cell notes that fall stepwise at the end of phrases, pentatonic colour, conversational rhythm with rests in unexpected places.', chords: 'smooth minor ninth and major ninth chords with sus and altered dominants',
      beats: [[[2, 2], [4, 3], [7, 1], [8, 5], [18, 2], [20, 3], [23, 1], [24, 1], [25, 5]], [[1, 2], [3, 1], [4, 4], [10, 2], [12, 4], [19, 1], [20, 2], [22, 2], [24, 5]]] },
    acoustic: { name: '어쿠스틱', set: 'acoustic', bpm: [76, 118], tap: 96, feel: '통기타 하나로 가볍고 담백해요',
      rules: 'Acoustic folk pop: plain and talkative, even eighth notes that follow Korean speech, small steps, an easy sing-along chorus with simple repeated shapes.', chords: 'open simple chords such as I V vi IV or I iii IV V', beats: [[[0, 2], [2, 2], [4, 2], [6, 4], [12, 2], [14, 2], [16, 2], [18, 2], [20, 8]], [[0, 4], [4, 2], [6, 2], [8, 6], [16, 2], [18, 2], [20, 2], [22, 7]]] },
    synth: { name: '신스팝', set: 'synth', bpm: [104, 130], tap: 116, feel: '반짝이는 신시사이저가 일정하게 흘러요',
      rules: 'Synth pop: machine-like even rhythm, wide clear intervals, a bright hook of long notes over a fast pulse, repeated two-bar shapes moved up or down by step.', chords: 'maj9 and m9 chords moving by step', beats: [[[0, 4], [4, 4], [8, 6], [16, 4], [20, 4], [24, 6]], [[0, 6], [6, 6], [12, 4], [16, 6], [22, 8]]] },
    lofi: { name: '로파이', set: 'lofi', bpm: [64, 92], tap: 78, feel: '먼지 낀 테이프처럼 나른해요',
      rules: 'Lo-fi: sleepy and sparse, short hummable fragments with long rests, small range, notes a little after the beat.', chords: 'soft m9 and maj9 chords', beats: [[[2, 3], [5, 3], [8, 5], [18, 3], [21, 6]], [[1, 2], [3, 4], [10, 4], [17, 2], [19, 3], [22, 5]]] }
  };
  const of = set => { const n = SM.sets[set].genre; return Object.keys(G).find(k => G[k].name === n) || 'city'; }, sets = g => Object.keys(SM.sets).filter(k => SM.sets[k].genre === G[g].name);

  /** '락으로', '댄스로' */
  const ro = g => G[g].name + ('rock pop city acoustic synth rage'.split(' ').includes(g) ? '으로' : '로');

  /* ── 곡 뼈대 ── [번호, 이름, 마디, 화음을 빌리는 곳, 부르는 곳인가, 힘, 빼는 악기]. city와 옛 곡은 compose.js의 처음 뼈대를 쓴다 */
  const FORMS = {
    rock: [['intro', '시작', 4, 'c', 0, .82], ['v1', '1절', 8, 'v', 1, .55], ['c1', '후렴', 8, 'c', 1, .92], ['mid', '간주', 4, 'c', 0, .85], ['v2', '2절', 8, 'v', 1, .66], ['c2', '후렴 2', 8, 'c', 1, .95], ['brk', '쉼', 4, 'v', 0, .5], ['c3', '마지막 후렴', 8, 'c', 1, 1], ['outro', '끝', 4, 'o', 0, .85]],
    pop: [['intro', '시작', 2, 'v', 0, .4], ['v1', '1절', 8, 'v', 1, .5], ['c1', '후렴', 8, 'c', 1, .9], ['post', '훅', 4, 'c', 0, .92], ['v2', '2절', 8, 'v', 1, .62], ['c2', '후렴 2', 8, 'c', 1, .94], ['brk', '쉼', 4, 'v', 0, .35], ['c3', '마지막 후렴', 8, 'c', 1, 1], ['outro', '끝', 4, 'o', 0, .6]],
    dance: [['intro', '시작', 8, 'c', 0, .5], ['v1', '1절', 8, 'v', 1, .5], ['bld', '고조', 4, 'v', 0, .7], ['c1', '후렴', 8, 'c', 1, .95], ['drop', '드롭', 8, 'c', 0, 1], ['v2', '2절', 8, 'v', 1, .6], ['bld2', '고조', 4, 'v', 0, .75], ['c2', '마지막 후렴', 8, 'c', 1, 1], ['outro', '끝', 4, 'o', 0, .6]],
    ballad: [['intro', '시작', 4, 'c', 0, .4, 'drums bass gtr pad'], ['v1', '1절', 8, 'v', 1, .45, 'drums bass gtr pad'], ['c1', '후렴', 8, 'c', 1, .7, 'gtr brass'], ['v2', '2절', 8, 'v', 1, .62], ['c2', '후렴 2', 8, 'c', 1, .88], ['brk', '쉼', 4, 'v', 0, .42, 'drums bass gtr'], ['c3', '마지막 후렴', 8, 'c', 1, 1], ['outro', '끝', 4, 'o', 0, .4, 'drums gtr']],
    rnb: [['intro', '시작', 4, 'c', 0, .45], ['v1', '1절', 8, 'v', 1, .55], ['c1', '후렴', 8, 'c', 1, .85], ['v2', '2절', 8, 'v', 1, .64], ['c2', '후렴 2', 8, 'c', 1, .95], ['brk', '쉼', 4, 'v', 0, .5, 'drums bass'], ['vamp', '여운', 8, 'c', 0, .8], ['outro', '끝', 4, 'o', 0, .5]],
    acoustic: [['intro', '시작', 4, 'v', 0, .45, 'drums bass'], ['v1', '1절', 8, 'v', 1, .5, 'drums'], ['c1', '후렴', 8, 'c', 1, .85], ['v2', '2절', 8, 'v', 1, .6], ['c2', '마지막 후렴', 8, 'c', 1, 1], ['outro', '끝', 4, 'o', 0, .45, 'drums']]
  };
  /** v: 새 뼈대를 쓰는 곡(2)인지. 락·팝·댄스는 언제나 새 뼈대 */
  function form(style, v, short) { const F = FORMS[style]; if (!F || !(v >= 2 || PLAY[style])) return null; return short ? F.filter(s => /^(intro|v1|bld|c1|outro)$/.test(s[0])) : F; }
  const bars = (style, v, short, three) => { const F = form(style, v, short); return (F ? F.reduce((a, s) => a + s[2], 0) : short ? 24 : 44) + (three ? 8 : 0); };

  /* ── 연주 ── x: compose.arrange가 마디마다 넘겨주는 도구. put(악기, 칸, 길이, 음, 세기, 표시), hit(칸, 북, 세기 1~9) */
  const pw = c => { const r = 40 + ((c.r - 4) % 12 + 12) % 12; return [r, r + (c.q === 'h' ? 6 : 7), r + 12]; };
  const at16 = (x, p, f) => { for (let i = 0; i < 16; i++) { if (p[i] === '.' || p[i] === '-') continue; let L = 1; while (p[i + L] === '-') L++; f(i, p[i], L); } };
  const FILLS = {
    rock: [[[8, 'snare', 7], [9, 'snare', 5], [10, 'snare', 8], [12, 'tomh', 8], [13, 'tomh', 7], [14, 'tomm', 8], [15, 'toml', 9]], [[8, 'tomh', 8], [9, 'tomh', 7], [10, 'tomm', 8], [11, 'tomm', 7], [12, 'toml', 9], [13, 'toml', 8], [14, 'snare', 8], [15, 'snare', 9]], [[12, 'snare', 8], [13, 'snare', 7], [14, 'snare', 9], [15, 'snare', 9]], [[0, 'snare', 5], [2, 'snare', 5], [4, 'snare', 6], [6, 'snare', 6], [8, 'snare', 7], [9, 'snare', 6], [10, 'snare', 8], [11, 'snare', 7], [12, 'snare', 9], [13, 'snare', 8], [14, 'snare', 9], [15, 'snare', 9]]],
    pop: [[[12, 'snare', 6], [14, 'snare', 8], [15, 'snare', 7]], [[13, 'tomh', 6], [14, 'tomm', 7], [15, 'toml', 8]], [[10, 'clap', 6], [12, 'clap', 7], [14, 'clap', 8]]]
  };
  const PLAY = {
    rock(x) {
      const { s, b, t0, e, R, one, put, hit, step, cs, end, last } = x, id = s.id, chorus = id[0] === 'c', big = s.big, verse = id[0] === 'v', brk = id === 'brk', riff = id === 'intro' || id === 'mid' || id === 'outro', fast = x.bpm >= 108;
      const P = s.pat ??= { k: one(chorus || riff ? ['9.....8.9.8.....', '9.8...8.9.8...7.', '9.....8.9.....8.'] : ['9.......8.7.....', '9.....7.8.......', '9..7....8.7.....']), k2: one(['9.....8.9.8...7.', '9.8.....8.8.....']), g: one(chorus ? ['S-----S-S-----N-', 'S-------S-----N-', 'S-S-S-S-S-S-S-N-'] : riff ? ['S-S-.mS-S-.mS-S-', 'S---m.S-m.S-S-N-', 'S-m.S-m.S-S-m.N-'] : ['m.m.m.m.m.m.m.m.', 'm.m.M.m.m.m.M.m.', 'M.m.m.m.M.m.m.m.', 'm.m.m.M.m.m.M.m.']), half: verse && R() < .5, stop: R() < .6, fill: one(FILLS.rock), alone: R() < .5 };
      const stop = last && P.stop && (verse || x.next?.[0] === 'c') && !end && !brk, late = i => stop && i >= 4, vel = .6 + .4 * e, quiet = id === 'intro' && P.alone && b < 2;
      /* 드럼: 여덟 박 하이햇, 후렴은 반쯤 연 하이햇과 크래시 */
      if (end) { hit(0, 'kick', 9); hit(0, 'crash', 9); }
      else if (brk) { hit(0, 'kick', 9); if (b % 2 === 0) hit(0, 'crash', 7); hit(8, 'snare', 9); step('6...6...6...6...', (i, v) => hit(i, 'ride', v)); if (last) for (let i = 0; i < 16; i += i < 8 ? 2 : 1) hit(i, 'snare', 4 + i * .32); else hit(10, 'kick', 7); }
      else if (quiet) { step('6...6...6...6...', (i, v) => hit(i, 'hat', v)); if (b === 1) FILLS.rock[2].forEach(f => hit(...f)); }
      else {
        const f = last || b % 4 === 3 && R() < .35 ? last ? P.fill : FILLS.rock[2] : null, from = f ? f[0][0] : 16;
        step(b % 4 === 1 ? P.k2 : P.k, (i, v) => i < from && !late(i) && hit(i, 'kick', v)); step('....9.......9...', (i, v) => i < from && !late(i) && hit(i, 'snare', v));
        if (!fast && !chorus && R() < .6) hit(one([7, 10]), 'ghost', 3);
        if (chorus || riff) step('8.6.8.6.8.6.8.6.', (i, v) => i < from && hit(i, big && i % 4 === 0 ? 'crash' : 'wash', big && i % 4 === 0 ? 4.6 : v * .92)); else step(fast ? '7.5.7.5.7.5.7.5.' : '7353735373537353', (i, v) => i < from && !late(i) && hit(i, 'hat', v * (.9 + R() * .15)));
        if (b === 0 || (chorus && b === 4)) hit(0, 'crash', b ? 6 : 8.5); f?.forEach(q => hit(...q)); if (chorus && !big && x.set2) step('..4...4...4...4.', (i, v) => hit(i, 'tamb', v));
      }
      /* 화음마다 */
      for (const c of cs) {
        const root = 28 + (c.r - 4 + 12) % 12, V = pw(c), N = pw(c.next), n = c.l, o = c.s - t0;
        if (end) { V.forEach((p, j) => put('gtr', t0 + j * .06, 15, p, .85, { art: 's', j, q: c.q })); put('bass', t0, 15, root, .85, { art: 'f' }); c.v.forEach(p => put('keys', t0, 15, p, .5)); continue; }
        // 베이스: 여덟 박으로 뿌리음을 민다
        if (!quiet) for (let i = 0; i < n; i += brk ? n : 2) { if (late(o + i)) break; const nr = 28 + (c.next.r - 4 + 12) % 12, a = !brk && i === n - 2 && c.next.r !== c.r; put('bass', c.s + i, brk ? n * .95 : 1.7, a ? (Math.abs(nr - root) > 6 ? root : nr + (nr > root ? -1 : 1)) : chorus && i === n - 4 && n === 16 ? root + (R() < .5 ? 12 : 7) : root, (i % 4 === 0 ? .88 : .74) * (.75 + .25 * e), { art: 'f' }); }
        // 기타: 절은 막고 끊어 치고 후렴은 활짝 연다. 절의 앞 네 마디를 비워 두기도 한다
        const thin = verse && P.half && b < 4 && id !== 'v2';
        const g = brk ? 'S---------------' : thin ? 'S---------------' : verse && b % 4 === 3 ? 'm.m.m.m.S---S---' : P.g;
        at16(x, g, (i, k, L) => { if (i < o || i >= o + n || late(i) && i > 4) return; L = Math.min(L, o + n - i); const W = k === 'N' ? N : V; if (k === 'm') put('gtr', t0 + i, 1.6, W[0], .74 + .14 * (i % 4 === 0), { art: 'm', j: 0 }), put('gtr', t0 + i, 1.6, W[1], .6, { art: 'm', j: 1 }); else W.forEach((p, j) => put('gtr', t0 + i + j * .05, Math.max(1.6, L * .96), p, (i % 8 === 0 ? .9 : .78) * (thin || brk ? .72 : 1), { art: 's', j, q: (k === 'N' ? c.next : c).q })); });
        // 오르간은 후렴에서만 받친다
        if (chorus || id === 'mid' || (x.set2 && !quiet)) c.v.forEach(p => put('keys', c.s, n * .98, p, (chorus ? .5 : .34) * (.7 + .3 * e)));
      }
      /* 리드 기타: 시작과 간주는 흥얼거림의 첫 두 마디를 한 옥타브 위에서, 후렴은 긴 음으로 멜로디를 받친다 */
      if ((id === 'intro' && b === 2) || (id === 'mid' && b % 2 === 0) || (id === 'outro' && b === 0)) x.motif('solo', t0, 12, .78);
      if (chorus && !end) x.guide('solo', cs, 67, 80, big ? .62 : .46); if (brk) x.guide('solo', cs, 62, 74, .4);
      if (verse) x.answer('solo', b, 6, .5, .5);
    },
    pop(x) {
      const { s, b, t0, e, R, one, put, hit, step, cs, end, last } = x, id = s.id, chorus = id[0] === 'c', big = s.big, verse = id[0] === 'v', brk = id === 'brk', post = id === 'post', full = chorus || post;
      const P = s.pat ??= { k: one(full ? ['9.....8.9.....8.', '9..8....9..8..7.', '9.....8.8.8.....'] : ['9.....7.8.......', '9.......8.....7.']), b: one(full ? ['R--R--R-R--R--A-', 'R--R--R---R-R-A-', 'R-R--R--R-R--RA-'] : ['R-----R-----5-A-', 'R-------R-----A-']), y: one(full ? ['x...x...x...x...', 'x..x..x...x...x.', 'x.....x...x...x.'] : ['x.......x.......', 'x.....x.........']), g: one(['1..2..3...2..3..', '1.3...2.3...2.3.', '..2..3....2..1..']), fill: one(FILLS.pop) };
      const drop = last && !end && (verse || brk || id === 'intro'), pre = drop ? 8 : 16;
      if (end) { hit(0, 'kick', 8); hit(0, 'crash', 6); hit(0, 'clap', 6); }
      else if (brk) { if (b < 2) hit(0, 'kick', 7); step('....6.......6...', (i, v) => hit(i, 'snap', v)); if (b === 2) put('fx', t0, 30, 'rise', .7); }
      else {
        const f = last && !drop ? P.fill : null, from = f ? f[0][0] : pre;
        if (id !== 'intro') step(big && b % 4 > 1 ? '9...9...9...9...' : P.k, (i, v) => i < from && hit(i, 'kick', v));
        if (full || id === 'v2') step('....9.......9...', (i, v) => i < from && hit(i, 'snare', full ? v : 6.5)); else step('....7.......7...', (i, v) => i < pre && hit(i, 'snap', v));
        if (id === 'intro' || (id === 'v1' && b < 4)) step('..3...3...3...3.', (i, v) => hit(i, 'tamb', v)); else step(full ? '6.436.4.6.436.44' : '5...5...5...5.4.', (i, v) => i < from && hit(i, 'hat', v * (.85 + R() * .2)));
        if (full) { step('..4...4...4...4.', (i, v) => i < from && hit(i, 'tamb', v)); if (b % 4 === 3) hit(14, 'open', 5); } if (b === 0 && full) { hit(0, 'crash', 7.5); put('fx', t0, 6, 'impact', .55); } f?.forEach(q => hit(...q));
        if (drop) { hit(8, 'clap', 7); put('fx', t0, 15.5, 'rise', verse ? .62 : .4); }
      }
      for (const c of cs) {
        const root = 28 + (c.r - 4 + 12) % 12, nr = 28 + (c.next.r - 4 + 12) % 12, n = c.l, o = c.s - t0, tri = c.v, lo = 36 + c.r % 12;
        if (end) { put('bass', t0, 14, root, .8, { art: 'f' }); [lo, lo + 12, ...tri].forEach((p, j) => put('keys', t0 + j * .05, 15, p, .62)); tri.forEach(p => put('pad', t0, 15, p, .4, { art: 'pad' })); continue; }
        if (!brk && !(id === 'intro')) at16(x, P.b, (i, k, L) => { if (i < o || i >= o + n || i >= pre) return; const p = k === '5' ? root + 7 : k === 'A' ? (Math.abs(nr - root) > 5 ? root + 7 : nr + (nr > root ? -2 : 2)) : root; put('bass', t0 + i, Math.min(L, o + n - i) * .88, p > 46 ? p - 12 : p, (i ? .74 : .88) * (.76 + .24 * e), { art: 'f' }); }); else if (brk) put('bass', c.s, n * .95, root, .5, { art: 'f' });
        // 피아노: 후렴은 네모지게 누르고 왼손 옥타브로 바닥을 만든다
        at16(x, brk || id === 'intro' ? 'x...............' : P.y, (i, k) => { if (i < o || i >= o + n || i >= pre && i !== 8) return; const L = full ? 3.4 : Math.min(8, o + n - i); (full && big ? [...tri, tri[0] + 12] : tri).forEach((p, j) => put('keys', t0 + i + j * .03, L, p, (i % 8 === 0 ? .72 : .6) * (.62 + .4 * e))); if (i % 8 === 0) { put('keys', t0 + i, L * 1.5, lo, .5 + .2 * e); if (full) put('keys', t0 + i, L * 1.5, lo + 12, .44 + .16 * e); } });
        // 뜯는 기타나 짧은 신스가 3-3-2로 빈 곳을 채운다
        const lad = [...tri, tri[0] + 12]; if (!brk && !(id === 'v1' && b < 2) && id !== 'intro') at16(x, P.g, (i, k) => i >= o && i < o + n && i < pre && put('gtr', t0 + i, 1.4, lad[+k] ?? lad[0], (.44 + .12 * R()) * (.7 + .3 * e), { art: 'p' }));
        if (full || brk || (verse && b > 3)) tri.forEach(p => put('pad', c.s, n * 1.02, p, (full ? .44 : .3) + (big ? .1 : 0), { art: 'pad' }));
      }
      if (post) x.hook('solo', b, .74); else if (big) x.arp('solo', cs, '1.2.3.2.1.2.3.4.', 72, .3); if (chorus) x.guide('pad', cs, 72, 88, .42, 'str'); if (id === 'intro' && b === 0) x.motif('solo', t0, 12, .5); if (verse) x.answer('solo', b, 6, .42, .5);
    },
    dance(x) {
      const { s, b, t0, e, R, one, put, hit, step, cs, end, last } = x, id = s.id, chorus = id[0] === 'c', big = s.big, verse = id[0] === 'v', bld = id.startsWith('bld'), drop = id === 'drop', full = chorus || drop, intro = id === 'intro';
      const P = s.pat ??= { y: one(full ? ['x..x..x...x..x..', '..x..x..x..x..x.', 'x..x..x..x..x.x.'] : ['x.......x.......', 'x...............']), b: one(full ? ['..R...R...R...R.', '.RR.RR.RR.RR.RRO', '..RR..RR..RR..RO'] : ['R...............', '..R.......R.....']), a: one(['1.3.2.4.3.2.1.3.', '1.2.3.1.2.3.4.3.', '4.3.1.3.2.3.1.3.']) };
      /* 드럼: 네 박자 킥, 엇박 하이햇, 고조에서는 스네어가 점점 촘촘해진다 */
      if (end) { hit(0, 'kick', 9); hit(0, 'crash', 7); put('fx', t0, 14, 'fall', .5); }
      else if (bld) {
        if (b < 2) step('8...8...8...8...', (i, v) => hit(i, 'kick', v)); const g = b < 2 ? 4 : b === 2 ? 2 : 1, n = last ? 12 : 16; for (let i = 0; i < n; i += g) hit(i, 'snare', 3 + (b * 16 + i) / 64 * 5.5); if (last) for (let i = 8; i < 12; i++) hit(i + .5, 'snare', 7); if (b === 0) put('fx', t0, 63, 'rise', .95);
      } else {
        const hush = last && (intro || verse), K = '9...9...9...9...'; if (!(verse && id === 'v1' && b < 4 && x.seed % 2)) step(K, (i, v) => !(hush && i > 7) && hit(i, 'kick', v));
        if (full || b > 3 || id === 'v2' || id === 'outro') step('....8.......8...', (i, v) => !(hush && i > 7) && hit(i, 'clap', full ? 9 : v)); if (full || intro && b > 3 || id === 'v2' || id === 'outro') step('..7...7...7...7.', (i, v) => hit(i, 'open', v)); else step('..5...5...5...5.', (i, v) => hit(i, 'hat', v));
        if (full) { step('4353435343534353', (i, v) => i % 4 !== 2 && hit(i, 'hat', v * (.8 + R() * .3))); step('..3...3...3...3.', (i, v) => hit(i, 'tamb', v)); } else step('.2.2.2.2.2.2.2.2', (i, v) => hit(i, 'shaker', v * 1.4));
        if (b === 0 && (full || id === 'outro')) { hit(0, 'crash', 8.5); put('fx', t0, 10, 'impact', .9); put('fx', t0, 20, 'fall', .5); } if (last && full) { for (const i of [12, 13, 14, 15]) hit(i, 'snare', 5 + (i - 12)); } if (hush && !(x.next || '').startsWith('bld')) put('fx', t0, 15.5, 'rise', .5);
      }
      for (const c of cs) {
        const root = 28 + (c.r - 4 + 12) % 12, n = c.l, o = c.s - t0, tri = c.v, hi = tri.map(p => p + 12);
        if (end) { put('bass', t0, 12, root, .85, { art: 'f' }); [...tri, ...hi].forEach(p => put('keys', t0, 14, p, .6)); continue; }
        if (!(intro && b < 4) && !(bld && b > 1)) at16(x, P.b, (i, k, L) => i >= o && i < o + n && put('bass', t0 + i, full ? .82 : bld ? 1.6 : n * .9, k === 'O' ? root + 12 : root, (full ? .86 : .7), { art: 'f' }));
        // 신스: 절은 부드럽게 깔고, 고조에서 점점 열리고, 후렴에서 끊어 친다
        if (full) at16(x, P.y, (i, k) => i >= o && i < o + n && [tri[0] - 12, ...tri, ...(big || drop ? hi : [hi[0]])].forEach(p => put('keys', t0 + i, 1.7, p, .74 + .1 * (i === 0)))); else if (bld) for (let i = 0; i < n; i += 2) tri.forEach(p => put('keys', c.s + i, 1.5, p, .3 + (b * 16 + o + i) / 64 * .42)); else if (verse || intro && b > 3) at16(x, P.y, i => i >= o && i < o + n && tri.forEach(p => put('keys', t0 + i, Math.min(7, n), p, .34)));
        if (full || verse && b > 3 || bld) tri.forEach(p => put('pad', c.s, n * 1.02, p, full ? .5 : .36, { art: 'pad' }));
      }
      if (intro || id === 'outro' && !end || verse && (b > 3 || id === 'v2')) x.arp('gtr', cs, P.a, 67, intro ? .6 : .4); if (full) x.arp('gtr', cs, '1.2.3.4.3.2.1.2.', 74, .34);
      if (drop) x.hook('solo', b, .82); if (big) x.guide('solo', cs, 72, 84, .34); if (chorus) x.guide('pad', cs, 74, 88, .4, 'str');
    }
  };
  return { list: G, of, ro, sets, form, bars, play: PLAY, pw, forms: FORMS, at16 };
})();
