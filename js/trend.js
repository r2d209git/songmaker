/* 요즘 유행하는 장르 일곱 가지. 처음 아홉 장르(genres.js, compose.js, sets.js, voices.js)는 건드리지 않고 여기서 더한다.
   고른 근거(2026년 12월에 찾아봄)는 README의 '유행 장르' 줄에 있다. 특정 곡의 가락이나 반주는 쓰지 않고 장르의 리듬과 화음 버릇만 쓴다.
   드럼앤베이스와 레이지는 노래 빠르기(86, 76)로 적고 북만 반 칸(32분음표)까지 쪼갠다. */
(() => {
  const G = SM.genres, C = SM.compose, L = G.list, seq = C.seq, at16 = G.at16;

  /* ── 장르 ── new: 화면에서 '요즘 유행'에 묶는다. same: 폰 안 규칙이 같은 음을 되풀이하는 정도, loop: 후렴 앞뒤를 똑같이 되풀이 */
  Object.assign(L, {
    house: { new: 1, name: '하우스', set: 'mirror', bpm: [118, 128], tap: 124, same: .4, loop: 1, feel: '오르간 베이스와 짧은 화음이 네 박자 킥 사이로 통통 튀어요',
      rules: 'House: a soulful, cool vocal over a steady four-on-the-floor groove. Short phrases that start just after the beat (cells 2, 3, 6, 10), a two-bar hook repeated almost unchanged, mostly 2 and 3 cell notes with one longer held note at the end of each hook. Notes like the ninth and seventh of the chord are welcome. Narrow range, relaxed, never shouted.',
      chords: 'warm minor ninth and major ninth loops with one chord per bar such as vim9 IVmaj9 Imaj9 V9sus4', beats: [[[2, 2], [6, 2], [8, 3], [11, 3], [18, 2], [22, 2], [24, 6]], [[0, 3], [3, 3], [10, 2], [12, 3], [16, 3], [19, 3], [26, 5]], [[2, 2], [4, 2], [7, 3], [14, 2], [18, 2], [20, 2], [23, 7]]] },
    ukg: { new: 1, name: 'UK 개러지', set: 'afterrain', bpm: [126, 138], tap: 132, same: .25, feel: '깡충깡충 건너뛰는 북과 잘게 자른 목소리 소리예요',
      rules: 'UK garage: light and skippy. The vocal is smooth and airy while the drums skip, so use longer notes (4 to 7 cells) answered by quick pairs of 1 and 2 cell notes placed off the beat (cells 3, 6, 11, 14). Sweet R&B style turns, small falls at phrase ends, gaps left for the bass to answer. The hook repeats one little rhythm three times.',
      chords: 'silky minor ninth and major ninth chords such as vim9 iiim7 IVmaj9 V9sus4', beats: [[[0, 4], [6, 2], [8, 3], [11, 4], [19, 2], [22, 1], [23, 1], [24, 5]], [[3, 3], [6, 5], [14, 2], [16, 3], [19, 3], [22, 7]], [[0, 3], [3, 3], [6, 6], [14, 1], [15, 1], [16, 4], [22, 6]]] },
    techno: { new: 1, name: '테크노', set: 'basement2', bpm: [136, 150], tap: 144, same: .65, loop: 1, feel: '묵직한 킥이 쉬지 않고 밀고 물방울 같은 신스가 돌아요',
      rules: 'Techno pop with a hard, fast kick: chant-like and hypnotic. One or two pitches repeated on even 2 cell notes, then a single jump. Very short words, robotic and confident. The chorus hook is a one-bar rhythm said four times with only the last note changing. Before the drop, long held notes that rise by step.',
      chords: 'dark minimal minor loops that stay on one chord for two bars such as vi vi IV V', beats: [[[0, 2], [2, 2], [4, 2], [6, 3], [10, 2], [12, 3], [16, 2], [18, 2], [20, 2], [22, 3], [26, 5]], [[0, 2], [4, 2], [6, 2], [8, 4], [16, 2], [20, 2], [22, 2], [24, 6]], [[2, 2], [4, 2], [6, 2], [10, 2], [12, 2], [14, 2], [18, 2], [20, 2], [22, 8]]] },
    dnb: { new: 1, name: '드럼앤베이스', set: 'dawnroad', bpm: [80, 90], tap: 86, same: .1, feel: '북은 두 배로 빨리 달리고 노래는 그 위를 천천히 날아요',
      rules: 'Melodic drum and bass: the drums run at double speed, but the voice floats above them slowly and emotionally. Long soaring notes (5 to 10 cells) on high scale tones, wide hopeful intervals of a fourth to a sixth, short pickups of 1 or 2 cells before the bar. Few notes, big melody. The chorus climbs to its highest note in bars 5 and 6.',
      chords: 'wide emotional major ninth and minor ninth chords such as IVmaj9 V9sus4 vim9 iiim7', beats: [[[0, 7], [7, 1], [8, 6], [14, 2], [16, 6], [22, 2], [24, 7]], [[0, 5], [5, 3], [8, 7], [18, 2], [20, 4], [24, 7]], [[0, 10], [12, 2], [14, 2], [16, 8], [24, 2], [26, 5]]] },
    amapiano: { new: 1, name: '아마피아노', set: 'yard', bpm: [106, 116], tap: 112, same: .3, feel: '통나무처럼 울리는 로그 드럼이 느긋하게 말을 걸어요',
      rules: 'Amapiano: easygoing and conversational, a call-and-response chant that sits back on the beat. Two short calls (cells 0 to 7) followed by an answer after a gap, syncopated 2 and 3 cell notes in a 3-3-2 feel, pentatonic, small range, repeated words. Leave at least a third of every two bars empty so the log drum can talk.',
      chords: 'jazzy minor ninth and major ninth chords such as iim9 IVmaj9 vim9 iiim7', beats: [[[0, 3], [3, 3], [6, 3], [16, 3], [19, 2], [22, 5]], [[2, 2], [4, 3], [7, 3], [18, 2], [20, 2], [23, 2], [26, 4]], [[0, 2], [3, 2], [6, 5], [14, 2], [16, 3], [19, 6]]] },
    baile: { new: 1, name: '브라질 펑크', set: 'hillside', bpm: [124, 136], tap: 130, same: .7, loop: 1, feel: '비워 둔 자리마다 북과 카우벨이 톡톡 끼어들어요',
      rules: 'Brazilian funk (baile funk): playful, bold and percussive, half sung and half chanted. The voice is a drum: repeated pitches on the 3-3-4-2-4 pattern (cells 0, 3, 6, 10, 12), clipped 1 and 2 cell notes, one cheeky slide up or down of a third at the end. Very small range, big gaps, the same two-bar chant three times.',
      chords: 'sparse minor chords with a dominant pull such as vi vi IV III', beats: [[[0, 2], [3, 2], [6, 2], [10, 2], [12, 3], [16, 2], [19, 2], [22, 2], [26, 2], [28, 3]], [[0, 2], [3, 3], [6, 3], [12, 2], [14, 2], [16, 2], [19, 3], [22, 5]], [[0, 2], [2, 1], [3, 2], [6, 3], [10, 2], [12, 3], [19, 2], [22, 2], [24, 5]]] },
    rage: { new: 1, name: '레이지 힙합', set: 'redlight', bpm: [68, 82], tap: 76, same: .55, feel: '거칠게 부푼 신스 아래로 808 베이스가 미끄러져요',
      rules: 'Rage rap / melodic trap: hypnotic half-sung lines over a loud distorted synth. Triplet-like bursts of 1 cell notes on one pitch, then a held note of 3 to 5 cells a third or fourth higher. Phrases start on cell 2 or 3, not on the downbeat. Ad-lib sized gaps. The hook is a simple four-note shape repeated with attitude. Pentatonic minor colour, small range.',
      chords: 'moody triads such as vi IV I V or vi vi IV V', beats: [[[2, 1], [3, 1], [4, 2], [6, 4], [12, 2], [14, 2], [18, 1], [19, 1], [20, 2], [22, 6]], [[0, 2], [2, 1], [3, 1], [4, 3], [8, 4], [16, 2], [18, 1], [19, 1], [20, 3], [24, 5]], [[3, 1], [4, 1], [5, 1], [6, 3], [10, 4], [19, 1], [20, 1], [21, 1], [22, 7]]] }
  });

  /* ── 화음 진행 ── */
  const PR = (maj, min) => ({ maj: maj.map(seq), min: min.map(seq) });
  Object.assign(C.prog, {
    house: PR(['9m9|5maj9|0maj9|7sus', '2m9|7sus|0maj9|9m9', '5maj9|4m7|9m9|9m9', '5maj9|7sus|4m7|9m9', '2m9|4m7|5maj9|7sus', '9m9|2m9|5maj9|4m7'], ['0m9|8maj9|3maj9|10sus', '0m9|5m9|8maj9|7m7', '8maj9|7m7|0m9|0m9', '5m9|7m7|0m9|0m9', '0m9|10sus|8maj9|10sus', '5m9|10sus|3maj9|8maj9']),
    ukg: PR(['9m9|4m7|5maj9|7sus', '5maj9|4alt|9m9|0add9', '2m9|4m7|9m9|7sus', '5maj9|7sus|9m9|4m7', '9m9|7sus|5maj9|5m6', '2m9|7sus|4m7|9m9'], ['0m9|7m7|8maj9|10sus', '8maj9|7alt|0m9|3add9', '5m9|7m7|0m9|10sus', '8maj9|10sus|0m9|7m7', '0m9|10sus|8maj9|7m7', '0m9|3maj9|5m9|7alt']),
    techno: PR(['9m|9m|5M|7M', '9m|5M|9m|7M', '9m|9m|7M|5M', '2m|9m|5M|9m', '9m|0M|5M|7M', '5M|7M|9m|9m'], ['0m|0m|8M|10M', '0m|8M|0m|10M', '0m|0m|10M|8M', '0m|3M|8M|10M', '8M|10M|0m|0m', '0m|5m|0m|8M']),
    dnb: PR(['5maj9|7sus|9m9|4m7', '0maj9|4m7|5maj9|7sus', '9m9|5maj9|0add9|7sus', '2m9|9m9|5maj9|7sus', '5maj9|0maj9|2m9|4m7', '0add9|9m9|5maj9|5m6'], ['0m9|8maj9|3maj9|10sus', '8maj9|10sus|0m9|7m7', '0m9|5m9|8maj9|10sus', '5m9|8maj9|3maj9|10sus', '8maj9|3maj9|5m9|7m7', '0m9|3maj9|8maj9|5m9']),
    amapiano: PR(['2m9|5maj9|9m9|4m7', '9m9|2m9|5maj9|7sus', '5maj9|4m7|2m9|9m9', '0maj9|9m9|2m9|7sus', '2m9|4m7|5maj9|7sus', '9m9|7sus|5maj9|4alt'], ['0m9|5m9|8maj9|7m7', '5m9|0m9|8maj9|10sus', '8maj9|7m7|5m9|0m9', '0m9|8maj9|5m9|7alt', '0m9|10sus|8maj9|7m7', '5m9|7m7|8maj9|10sus']),
    baile: PR(['9m|9m|5M|4M', '9m|5M|9m|4M', '2m|9m|5M|4M', '9m|7M|5M|4M', '9m|9m|2m|4M', '5M|4M|9m|9m', '9m|5M|7M|9m'], ['0m|0m|8M|7M', '0m|8M|0m|7M', '5m|0m|8M|7M', '0m|10M|8M|7M', '0m|0m|5m|7M', '8M|7M|0m|0m', '0m|8M|10M|0m']),
    rage: PR(['9m|5M|0M|7M', '5M|9m|7M|9m', '9m|9m|5M|7M', '0M|7M|5M|5M', '5M|7M|9m|0M', '2m|5M|9m|7M'], ['0m|8M|3M|10M', '0m|0m|8M|10M', '8M|0m|10M|0m', '0m|3M|8M|8M', '0m|10M|8M|0m', '8M|10M|0m|3M'])
  });
  const tight = (d, b, k) => ({ drums: [0, d], bass: [0, b], keys: [0, k], gtr: [0, k], pad: [0, 4], brass: [0, 2], lead: [0, 0], solo: [0, k], fx: [0, 0] });
  Object.assign(C.STYLES, {
    house: { base: 'city', har: 'house', swing: .13, plain: 1, feel: tight(.8, 1.2, 2) }, ukg: { base: 'city', har: 'ukg', swing: .3, plain: 1, feel: tight(1, 1.5, 2.2) },
    techno: { base: 'city', har: 'techno', swing: 0, plain: 1, tri: 1, feel: tight(.3, .4, .6) }, dnb: { base: 'city', har: 'dnb', swing: 0, plain: 1, feel: tight(1.4, 1, 4) },
    amapiano: { base: 'city', har: 'amapiano', swing: .16, plain: 1, feel: { ...tight(1.6, 2, 4), keys: [4, 5], gtr: [2, 4] } }, baile: { base: 'city', har: 'baile', swing: .04, plain: 1, tri: 1, feel: tight(.8, .8, 1) },
    rage: { base: 'city', har: 'rage', swing: 0, plain: 1, tri: 1, feel: tight(.6, .8, 1.5) }
  });

  /* ── 곡 뼈대 ── */
  Object.assign(G.forms, {
    house: [['intro', '시작', 4, 'c', 0, .45], ['v1', '1절', 8, 'v', 1, .55], ['bld', '고조', 4, 'v', 0, .62], ['c1', '후렴', 8, 'c', 1, .92], ['drop', '그루브', 8, 'c', 0, .95], ['v2', '2절', 8, 'v', 1, .66], ['c2', '마지막 후렴', 8, 'c', 1, 1], ['outro', '끝', 4, 'o', 0, .6]],
    ukg: [['intro', '시작', 4, 'v', 0, .45], ['v1', '1절', 8, 'v', 1, .55], ['c1', '후렴', 8, 'c', 1, .92], ['post', '훅', 4, 'c', 0, .95], ['v2', '2절', 8, 'v', 1, .66], ['c2', '후렴 2', 8, 'c', 1, .95], ['brk', '쉼', 4, 'v', 0, .4], ['c3', '마지막 후렴', 8, 'c', 1, 1], ['outro', '끝', 4, 'o', 0, .6]],
    techno: [['intro', '시작', 8, 'c', 0, .55], ['v1', '1절', 8, 'v', 1, .6], ['bld', '고조', 4, 'v', 0, .7], ['c1', '후렴', 8, 'c', 1, .95], ['drop', '드롭', 8, 'c', 0, 1], ['brk', '쉼', 4, 'v', 0, .4], ['v2', '2절', 8, 'v', 1, .66], ['bld2', '고조', 4, 'v', 0, .75], ['c2', '마지막 후렴', 8, 'c', 1, 1], ['outro', '끝', 4, 'o', 0, .7]],
    dnb: [['intro', '시작', 4, 'c', 0, .4], ['v1', '1절', 8, 'v', 1, .5], ['c1', '후렴', 8, 'c', 1, .92], ['drop', '드롭', 4, 'c', 0, 1], ['v2', '2절', 8, 'v', 1, .66], ['c2', '마지막 후렴', 8, 'c', 1, 1], ['outro', '끝', 4, 'o', 0, .5]],
    amapiano: [['intro', '시작', 4, 'c', 0, .45], ['v1', '1절', 8, 'v', 1, .58], ['c1', '후렴', 8, 'c', 1, .9], ['vamp', '로그 드럼', 8, 'c', 0, .95], ['v2', '2절', 8, 'v', 1, .68], ['c2', '마지막 후렴', 8, 'c', 1, 1], ['outro', '끝', 4, 'o', 0, .55]],
    baile: [['intro', '시작', 4, 'v', 0, .5], ['v1', '1절', 8, 'v', 1, .6], ['c1', '후렴', 8, 'c', 1, .95], ['drop', '드롭', 8, 'c', 0, 1], ['v2', '2절', 8, 'v', 1, .68], ['bld', '고조', 2, 'v', 0, .7], ['c2', '마지막 후렴', 8, 'c', 1, 1], ['outro', '끝', 4, 'o', 0, .7]],
    rage: [['intro', '시작', 4, 'c', 0, .55], ['v1', '1절', 8, 'v', 1, .68], ['c1', '후렴', 8, 'c', 1, .95], ['v2', '2절', 8, 'v', 1, .74], ['c2', '마지막 후렴', 8, 'c', 1, 1], ['outro', '끝', 4, 'o', 0, .6]]
  });

  /* ── 연주 ── x는 compose.arrange가 마디마다 넘겨주는 도구(genres.js의 PLAY와 같다) */
  const low = r => 28 + (r - 4 + 12) % 12, sub = r => 24 + r % 12, mid = r => 36 + r % 12, near = (a, b) => { while (b - a > 6) b -= 12; while (a - b > 6) b += 12; return b; };
  const kind = x => { const id = x.s.id; return { id, chorus: id[0] === 'c', verse: id[0] === 'v' && id !== 'vamp', intro: id === 'intro', outro: id === 'outro', brk: id === 'brk', bld: id.startsWith('bld'), drop: /^(drop|post|vamp)/.test(id), big: x.s.big }; };
  const close = (x, bass, keep = 14) => { const c = x.cs[0]; x.hit(0, 'kick', 9); x.hit(0, 'crash', 7); x.put('bass', x.t0, keep * .8, bass, .85, { art: 'f' }); c.v.forEach(p => x.put('keys', x.t0, keep, p, .55)); c.v.forEach(p => x.put('pad', x.t0, keep, p, .4, { art: 'pad' })); };
  const inside = (c, t0, f) => { const o = c.s - t0; return (i, k, l) => i >= o && i < o + c.l && f(i, k, Math.min(l, o + c.l - i)); };
  const chords = (x, tr, v, art = 'pad') => { for (const c of x.cs) c.v.forEach(p => x.put(tr, c.s, c.l * 1.02, p, v, { art })); };
  /** 화음 음을 골라 잘게 자른 목소리나 종소리 무늬를 만든다. 숫자는 아래에서 몇 번째 음인지 */
  const cuts = (x, tr, pat, v, len, lo) => { for (const c of x.cs) { const T = [...c.v, ...c.v.map(n => n + 12)].map(n => { while (n < lo) n += 12; while (n > lo + 16) n -= 12; return n; }).filter((n, i, a) => a.indexOf(n) === i).sort((a, b) => a - b); at16(x, pat, inside(c, x.t0, (i, k, l) => x.put(tr, x.t0 + i, Math.max(len, l * .9), T[Math.min(T.length, +k) - 1], v * (i % 4 ? .88 : 1), { art: 'p' }))); } };
  const roll = (x, name, a, b, n, v0, v1) => { for (let i = 0; i < n; i++) x.hit(a + (b - a) * i / n, name, v0 + (v1 - v0) * i / n); };

  Object.assign(G.play, {
    house(x) {
      const K = kind(x), { s, b, t0, e, R, one, put, hit, step, cs, last } = x, full = K.chorus || K.drop, P = s.pat ??= {
        y: one(full ? ['..x..x....x..x..', 'x..x......x..x..', '..x...x..x..x...', '...x..x...x...x.'] : ['..x.......x.....', '...x......x.....', '..x...........x.']),
        b: one(full ? ['R..R..O...R.O.A.', 'R.RO..R..RO...A.', '..R.O..R..R.O.5.', 'R..O.R..R..O.RA.'] : ['R..R......R...A.', 'R.....O...R.....', '..R.....R..O....']), c: one(['..6..5....6.5...', '5..6..5...6..5..', '...6..56...6..5.']), g: one(['..3...2...3.....', '......4.3.....2.', '..1.2.3.........', '...........3.4..']), g2: one(['..x..x.x..x..x.x', 'x.xx..x.x.xx..x.']) };
      if (x.end) return close(x, low(cs[0].r));
      const cutK = last && (K.verse || K.bld || K.intro);
      if (!K.bld || b < 2) step('9...9...9...9...', (i, v) => !(cutK && i > 11) && hit(i, 'kick', v)); else step('9.......9.......', (i, v) => b === 2 && hit(i, 'kick', v * .8));
      if (full || K.outro || K.verse && b > 3 || s.id === 'v2') step('....8.......8...', (i, v) => hit(i, 'clap', full ? 9 : v)); if (!K.intro || b > 1) step('..7...7...7...7.', (i, v) => !(cutK && i > 11) && hit(i, 'open', full ? v : v * .8));
      step('3.42.3423.42.342', (i, v) => hit(i, 'shaker', v * (full ? 1.5 : 1.15) * (.85 + R() * .3))); if (full || s.id === 'v2') { step('5..5..5.5..5..5.', (i, v) => hit(i, 'hat', v * (.8 + R() * .3))); step(P.c, (i, v) => hit(i, v > 5 ? 'congah' : 'congal', v)); }
      if (K.bld) { if (b === 0) put('fx', t0, 62, 'rise', .7); if (b > 1) roll(x, 'clap', b === 2 ? 0 : 0, b === 2 ? 16 : 14, b === 2 ? 4 : 14, 4 + b, 6 + b); } if (b === 0 && full) { hit(0, 'crash', 7.5); put('fx', t0, 8, 'impact', .5); } if (last && full) [[13, 'snare', 5], [14, 'clap', 7], [15, 'snare', 6]].forEach(f => hit(...f));
      for (const c of cs) {
        const r = low(c.r), nr = near(r, low(c.next.r)); if (!K.bld && !(K.intro && b < 2)) at16(x, P.b, inside(c, t0, (i, k, l) => put('bass', t0 + i, Math.min(2.6, l) * .8, k === 'O' ? r + 12 : k === '5' ? r + 7 : k === 'A' ? nr + (nr > r ? -2 : 2) : r, (k === 'O' ? .74 : .86) * (.75 + .25 * e), { art: 'f' })));
        at16(x, K.bld ? 'x.x.x.x.x.x.x.x.' : P.y, inside(c, t0, i => c.v.forEach(p => put('keys', t0 + i, K.bld ? 1 : 1.5, p, K.bld ? .28 + (b * 16 + i) / 64 * .4 : (full ? .72 : .52)))));
        if (x.set2 && (full || s.id === 'v2')) at16(x, P.g2, inside(c, t0, i => c.g.forEach((p, j) => put('gtr', t0 + i + j * .05, .8, p, .5 + .16 * R(), { art: 'c' }))));
      }
      if (full || K.intro || K.verse && b > 3) chords(x, 'pad', full ? .42 : .3); if (!x.set2 && (full || K.intro)) cuts(x, 'gtr', P.g, full ? .62 : .46, 1.6, 66);
      if (K.drop) x.hook('solo', b, .66); if (K.big) x.guide('pad', cs, 74, 88, .5, 'str'); if (K.verse) x.answer('solo', b, 6, .42, .45); if (K.intro && b === 0) x.motif('solo', t0, 12, .5);
    },
    ukg(x) {
      const K = kind(x), { s, b, t0, e, R, one, put, hit, step, cs, last } = x, full = K.chorus || K.drop, four = x.set2 && full, P = s.pat ??= {
        k: one(['9.........8.....', '9......6..8.....', '9.....7...8....6']), g: one(['.......4.......3', '..3....4......3.', '.......4..3....4']), y: one(full ? ['x..x......x.....', '...x..x...x..x..', 'x.....x....x....'] : ['x.........x.....', '...x............', 'x...............']),
        b: one(full ? ['R--.....R.O--...', 'R-..R.....R--.5-', '..R--...O.R-..R.', 'R--...O-..R-..A-'] : ['R---......R--...', 'R-----....5-....', '..R---....R-....']), c: one(['..3..2....3.4...', '3.....2.3.......', '......3..4..3.2.', '..4.3.2.........']), c2: one(['1..2..3...4..3..', '4..3..2...3..1..']) };
      if (x.end) return close(x, low(cs[0].r));
      const f = last && !K.outro, stop = f && (K.verse || K.brk || K.intro);
      if (!K.brk && !(K.intro && b < 2)) { step(four ? '9...9...9...9...' : P.k, (i, v) => !(stop && i > 7) && hit(i, 'kick', v)); step('....9.......9...', (i, v) => !(stop && i > 7) && hit(i, 'snare', full ? v : 7.5)); step(P.g, (i, v) => hit(i, 'side', v * 1.2)); }
      else if (K.brk) { step('....5.......5...', (i, v) => hit(i, 'side', v * 1.3)); if (b === 0) hit(0, 'kick', 7); if (b === 2) put('fx', t0, 31, 'rise', .6); }
      step(full ? '..7.4.74..7.4.74' : '..6...6...6...63', (i, v) => !(stop && i > 11) && hit(i, 'hat', v * (.8 + R() * .3))); step('.3.4.3.4.3.4.3.4', (i, v) => hit(i, 'shaker', v * (full ? 1.6 : 1.2))); if (full && b % 2) hit(14, 'open', 5.5); if (full && b % 4 === 1) hit(one([9, 11]), 'wood', 5);
      if (stop) { hit(8, 'kick', 7); [[11, 'snare', 4], [12, 'snare', 6], [14, 'snare', 7], [15, 'side', 7]].forEach(q => hit(...q)); } if (b === 0 && full) { hit(0, 'crash', 7); put('fx', t0, 6, 'impact', .45); }
      for (const c of cs) {
        const r = low(c.r), nr = near(r, low(c.next.r)); if (!K.brk && !(K.intro && b < 2)) at16(x, P.b, inside(c, t0, (i, k, l) => !(stop && i > 7) && put('bass', t0 + i, l * .92, k === 'O' ? r + 12 : k === '5' ? r + 7 : k === 'A' ? nr + (nr > r ? -1 : 1) : r, (.8 + .08 * (i === 0)) * (.75 + .25 * e), { art: 'f' })));
        at16(x, K.brk ? 'x-------x-------' : P.y, inside(c, t0, (i, k, l) => c.v.forEach((p, j) => put('keys', t0 + i + j * .03, K.brk ? l : Math.min(full ? 2.2 : 5, l), p, (full ? .6 : .5) * (i ? .9 : 1)))));
      }
      if (full || K.brk || K.verse && b > 3) chords(x, 'pad', full ? .44 : .36); if (full || K.intro || K.brk) cuts(x, 'gtr', K.drop ? P.c2 : b % 2 ? one(['..4.3.2.........', '3.....2.3.......']) : P.c, full ? .66 : .5, 1.3, 67); else if (b % 4 === 3) cuts(x, 'gtr', '........3..4.3..', .44, 1.3, 67);
      if (K.drop) x.hook('solo', b, .6); if (K.big) x.guide('solo', cs, 76, 88, .4); if (K.verse) x.answer('solo', b, 6, .4, .4); if (K.brk && b === 0) x.motif('solo', t0, 12, .48);
    },
    techno(x) {
      const K = kind(x), { s, b, t0, e, R, one, put, hit, step, cs, last } = x, full = K.chorus || K.drop, P = s.pat ??= {
        b: one(['.RRR.RRR.RRR.RRR', '..RR..RR..RR..RR', '.RR.RRR..RR.RRRO']), a: one(['1.1213.1.121.314', '1131.121.3112.41', '11.21.3111.24.31']), y: one(['x..x..x.........', '..x..x....x..x..', 'x.....x...x.....']) };
      if (x.end) return close(x, low(cs[0].r), 10);
      const cut = last && (K.verse || K.intro);
      if (K.bld) { if (b < 2) step('9...9...9...9...', (i, v) => hit(i, 'kick', v * .9)); roll(x, 'snare', 0, last ? 12 : 16, b < 2 ? 4 : b === 2 ? 8 : 12, 3 + b * 1.4, 4.4 + b * 1.4); if (b === 0) put('fx', t0, 63, 'rise', .95); }
      else if (K.brk) { if (b === 0) hit(0, 'kick', 9); step('..4...4...4...4.', (i, v) => hit(i, 'hat', v)); if (b === 2) put('fx', t0, 31, 'rise', .6); }
      else { step('9...9...9...9...', (i, v) => !(cut && i > 7) && hit(i, 'kick', v)); step('..7...7...7...7.', (i, v) => hit(i, 'open', full ? v : v * .75)); if (full || K.outro || s.id === 'v2' || K.intro && b > 3) step('....8.......8...', (i, v) => hit(i, 'clap', v)); step('.3.3.3.3.3.3.3.3', (i, v) => hit(i, 'hat', v * 1.3 * (.8 + R() * .3))); if (full) { step('5...5...5...5...', (i, v) => hit(i, 'ride', v)); if (b % 2) hit(one([7, 11, 15]), 'wood', 5); } if (cut) { put('fx', t0, 15, 'rise', .5); roll(x, 'snare', 8, 16, 8, 4, 8); } }
      if (b === 0 && (full || K.outro)) { hit(0, 'crash', 8); put('fx', t0, 10, 'impact', .9); }
      for (const c of cs) {
        const r = low(c.r); if (!K.bld && !K.brk && !(K.intro && b < 4)) at16(x, P.b, inside(c, t0, (i, k) => !(cut && i > 7) && put('bass', t0 + i, .85, k === 'O' ? r + 12 : r, (.72 + .12 * (i % 4 === 2)) * (.8 + .2 * e), { art: 'f' })));
        const T = [mid(c.r), mid(c.r) + 12, mid(c.r) + (c.q === 'M' ? 16 : 15), mid(c.r) + 7]; if (!K.brk && !(K.verse && b < 4 && s.id === 'v1')) at16(x, P.a, inside(c, t0, (i, k) => put('gtr', t0 + i, .9, T[+k - 1] + (T[0] < 42 ? 12 : 0), (i % 4 === 0 ? .62 : .44 + .3 * R()) * (K.intro ? .55 + b * .05 : K.bld ? .6 + b * .1 : .85), { art: 'p' })));
        if (full) at16(x, P.y, inside(c, t0, i => [...c.v, c.v[0] + 12].forEach(p => put('keys', t0 + i, 1.6, p, .62)))); else if (K.bld) for (let i = 0; i < c.l; i += 2) c.v.forEach(p => put('keys', c.s + i, 1.2, p, .24 + (b * 16 + i) / 64 * .36));
      }
      if (K.brk || full || K.verse && b > 3 || K.bld) chords(x, 'pad', K.brk ? .52 : .36); if (K.drop) x.hook('solo', b, .74); if (K.big) x.guide('solo', cs, 72, 84, .34); if (K.brk && b % 2 === 0) x.motif('solo', t0, 12, .5);
    },
    dnb(x) {
      const K = kind(x), { s, b, t0, e, R, one, put, hit, cs, last } = x, full = K.chorus || K.drop, run = full || s.id === 'v2' || K.verse && b > 3 || K.outro && b < 2;
      // 북은 두 배 빠르기: 여기 한 마디(16칸)가 드럼앤베이스 두 마디. 반 칸이 북의 16분음표
      const BR = [['9.........8.....', '....9..2.3..9...', '7.5.7.5.7.5.7.55'], ['9.........8..7..', '....9..3....9..3', '7.5.6.5.7.557.5.'], ['9..6......8.....', '....9..2.2..9.2.', '7.557.5.7.557.5.'], ['9.........8.....', '....9..3.4..9...', '7.5.7.557.5.7.5.']];
      const P = s.pat ??= { a: one(BR), z: one(BR), b: one(full ? ['R-----..R-.R--A-', 'R---R---..R---5-', 'R-------.R--O-A-'] : ['R---------------', 'R-----------5---']), g: one(['1.3.2.4.3.5.4.2.', '1..3..4..2..5..3', '4.2.3.1.4.3.5.2.']), y: one(full ? ['x-----x-..x-----', 'x---..x---..x---'] : ['x---------------', 'x-------x-------']) };
      if (x.end) return close(x, low(cs[0].r), 15);
      const bar = (o, B, cut) => { const S = (p, n, g = 1) => [...p].forEach((c, i) => c > '0' && c <= '9' && i < cut && hit(o + i / 2, n, +c * g * (n === 'hat' ? .8 + R() * .3 : 1))); S(B[0], 'kick'); [...B[1]].forEach((c, i) => c > '0' && c <= '9' && i < cut && hit(o + i / 2, +c < 5 ? 'ghost' : 'snare', +c)); S(B[2], full ? 'ride' : 'hat', full ? .72 : .85); if (full) S('6.4.6.4.6.4.6.4.', 'hat', .8); };
      if (run) { bar(0, P.a, 16); bar(8, P.z, last && !K.outro ? 8 : 16); if (last && !K.outro) { [[12, 'snare', 6], [12.5, 'snare', 5], [13, 'snare', 7], [13.5, 'kick', 8], [14, 'snare', 8], [14.5, 'snare', 6], [15, 'snare', 9], [15.5, 'snare', 8]].forEach(f => hit(...f)); } else if (b % 4 === 3) [[14.5, 'snare', 5], [15, 'snare', 6], [15.5, 'snare', 7]].forEach(f => hit(...f)); }
      else { if (K.verse) { for (const i of [2, 6, 10, 14]) hit(i, 'side', 5); for (let i = 0; i < 16; i++) hit(i, 'hat', i % 2 ? 3 : 4.4); } if (last && (K.verse || K.intro)) { put('fx', t0, 15.5, 'rise', .7); roll(x, 'snare', 8, 16, 16, 2, 8); } else if (K.verse && b === 3) roll(x, 'snare', 12, 16, 8, 2, 7); }
      if (b === 0 && full) { hit(0, 'crash', 8); put('fx', t0, 7, 'impact', .8); } if (b === 4 && K.chorus) hit(0, 'crash', 5);
      for (const c of cs) {
        const r = low(c.r), nr = near(r, low(c.next.r)); if (run || K.verse && b > 1) at16(x, P.b, inside(c, t0, (i, k, l) => put('bass', t0 + i, l * .96, k === 'O' ? r + 12 : k === '5' ? r + 7 : k === 'A' ? nr + (nr > r ? -2 : 2) : r, (full ? .84 : .62), { art: 'f' })));
        at16(x, P.y, inside(c, t0, (i, k, l) => { c.v.forEach((p, j) => put('keys', t0 + i + j * .08, l, p, (full ? .62 : .5) * (i ? .88 : 1))); if (!i) put('keys', t0, l, mid(c.r), .5); }));
      }
      chords(x, 'pad', full ? .52 : .4); if (full || K.intro || s.id === 'v2') x.arp('gtr', cs, P.g, 72, full ? .4 : .34); if (K.drop) x.hook('solo', b, .66); if (K.chorus) x.guide('solo', cs, 76, 88, K.big ? .5 : .36); if (K.intro && b === 0) x.motif('solo', t0, 12, .5); if (K.verse) x.answer('solo', b, 7, .4, .4);
    },
    amapiano(x) {
      const K = kind(x), { s, b, t0, e, R, one, put, hit, step, cs, last } = x, full = K.chorus || K.drop, log = full || s.id === 'v2' || K.verse && b > 3 || K.outro && b < 2;
      const P = s.pat ??= { l: [one(['R..R..R....R.O..', '..R..R..O..R..R.', 'R..5..R.R....RO.', '...R..RR...O..R.']), one(['..RR..O...R.R5R.', 'R.....R.RRR..O..', '...R.R..O.RR..5.', 'R..R..O.R.R.RRR.'])], q: one(['R.....R...R.....', '......R...R..R..', 'R..R......R.....']), y: one(full ? ['...x..x....x....', '..x...x.....x...', 'x..x......x..x..'] : ['x...............', '...x............', '......x.........']), c: one(['..5..65...5..6.5', '5..6..5.5..6.5..']), r: one(['...7..6....7..6.', '..6...7...6..7..', '...6..7..6....7.']), g: one(['1..3..2...4.3...', '..4.3..2....3.1.', '....2.3.4..3....']) };
      if (x.end) return close(x, low(cs[0].r));
      const stop = last && !K.outro;
      if (!(K.intro && b < 2)) step('8...8...8...8...', (i, v) => !(stop && i > 7) && hit(i, 'kick', K.verse && !log ? v * .8 : v)); step('7354735473547354', (i, v) => hit(i, 'shaker', v * (full ? 1.15 : .95) * (.88 + R() * .24)));
      if (!K.intro) step(P.r, (i, v) => hit(i, 'side', v)); if (full || s.id === 'v2') { step(P.c, (i, v) => hit(i, v > 5 ? 'congah' : 'congal', v)); step('....6.......6...', (i, v) => hit(i, 'clap', v)); if (b % 2) hit(14, 'open', 4.5); } if (full) step('..4...4...4...4.', (i, v) => hit(i, 'hat', v * 1.2));
      if (stop) { [[10, 'snare', 4], [11, 'snare', 5], [12, 'snare', 6], [13, 'snare', 6], [14, 'congah', 8], [15, 'congal', 8]].forEach(f => hit(...f)); if (K.verse) put('fx', t0, 15, 'rise', .4); } if (b === 0 && full) hit(0, 'crash', 6);
      for (const c of cs) {
        const r = low(c.r), T = { R: r, O: r + 12, 5: r + 7 }; if (log || K.verse && b > 1) at16(x, log ? P.l[b % 2] : P.q, inside(c, t0, (i, k, l) => put('bass', t0 + i, Math.min(3.4, l) * .95, T[k], (log ? .86 : .62) * (i % 4 ? .92 : 1), { art: 'f' }))); if (K.drop && b % 4 === 3) for (let i = 0; i < 4; i++) put('bass', t0 + 14 + i * .5, .45, r + (i > 1 ? 12 : 0), .6 + i * .08, { art: 'f' });
        at16(x, P.y, inside(c, t0, (i, k, l) => c.v.forEach((p, j) => put('keys', t0 + i + j * .06, full ? Math.min(3.2, l) : l * .95, p, (full ? .56 : .5))))); if (!full && b % 2 === 0) put('keys', c.s, c.l, mid(c.r), .4);
      }
      chords(x, 'pad', full ? .4 : .34); if (full || K.intro || K.outro) cuts(x, 'gtr', b % 2 && full ? '........4.3.2.1.' : P.g, full ? .56 : .5, 2, 67);
      if (K.drop) x.hook('solo', b, .62); if (K.verse) x.answer('solo', b, 6, .5, .55); if (K.big) x.guide('pad', cs, 72, 86, .42, 'str'); if (K.intro && b === 2) x.motif('solo', t0, 12, .5);
    },
    baile(x) {
      const K = kind(x), { s, b, t0, e, R, one, put, hit, step, cs, last } = x, full = K.chorus || K.drop, P = s.pat ??= {
        k: one(['9.......8.8.....', '9.......9.....7.', '9...8.....8.....']), t: one(['...8..8.....8...', '...8..8....78...', '...8..8.....8.7.']), m: one(['......6...6...5.', '..5...6....5..6.', '......5..6....65']), a: one(['7..5..7...5.7...', '5.7...5.7..5....', '7.....5.7...5.7.']), h: one(['1..1..2...1.3...', '3..3..2...1.1...', '1..1..1...4.3...']), y: one(['x..x..x.........', 'x..........x..x.', '...x..x.....x...']) };
      if (x.end) return close(x, sub(cs[0].r), 8);
      const stop = last && (K.verse || K.intro || K.drop);
      if (K.bld) { roll(x, 'snare', 0, last ? 12 : 16, last ? 12 : 8, 5.5 + b * 1.5, 7 + b * 1.5); step(last ? '8..8..8.8.......' : '8..8..8...8.8...', (i, v) => (hit(i, 'congal', v), hit(i, 'tcha', v * .8))); if (b === 0) put('fx', t0, 31, 'rise', .8); }
      else {
        if (!(K.intro && b < 2)) step(P.k, (i, v) => !(stop && i > 7) && hit(i, 'kick', v)); step(P.t, (i, v) => !(stop && i > 7) && (hit(i, 'tcha', full ? v : v * .8), full && hit(i, 'snare', v * .8))); step(P.m, (i, v) => !(stop && i > 7) && hit(i, v > 5 ? 'congah' : 'congal', v * 1.1)); if (full || s.id === 'v2' && b > 3) step(P.a, (i, v) => hit(i, v > 5 ? 'bellh' : 'belll', v * .62));
        if (full) step('3.4.3.4.3.4.3.4.', (i, v) => hit(i, 'hat', v * 1.2)); if (stop) { for (const i of [8, 9, 10]) hit(i, 'congah', 6 + i - 8); for (const i of [11, 12]) hit(i, 'congal', 8); hit(14, 'clap', 9); }
      }
      if (b === 0 && full) { hit(0, 'crash', 7); put('fx', t0, 8, 'impact', .8); }
      for (const c of cs) {
        const r = sub(c.r); if (!K.bld && !(K.intro && b < 2)) at16(x, P.k, inside(c, t0, (i, k, l) => k > '0' && !(stop && i > 7) && put('bass', t0 + i, Math.min(i ? 2.4 : 3.6, l), r, (i ? .78 : .9) * (.8 + .2 * e), { art: 'f' })));
        if (full && !(K.chorus && b % 4 < 2 && !K.big)) at16(x, P.y, inside(c, t0, i => c.v.forEach(p => put('keys', t0 + i, 1.2, p, .58)))); else if (K.verse && b % 2 === 0) c.v.forEach(p => put('keys', c.s, 1.2, p, .4));
      }
      if (!K.bld) cuts(x, 'gtr', P.h, K.drop ? .8 : full ? .6 : K.intro ? .66 : .34, 1, 64); if (K.drop) x.hook('solo', b, .72); if (K.chorus || K.bld) chords(x, 'pad', K.bld ? .7 : .34); if (K.verse) x.answer('solo', b, 6, .5, .6);
    },
    rage(x) {
      const K = kind(x), { s, b, t0, e, R, one, put, hit, step, cs, last } = x, full = K.chorus, P = s.pat ??= {
        k: [one(['9.....8...8..7..', '9..8......8.8...', '9......8..8.....']), one(['9.....8.8.....7.', '9..8...8..8..8..', '9.........8.88..'])], g: one(['1.3.5.4.3.5.4.2.', '1.4.3.5.1.4.3.2.', '3.5.4.1.3.5.4.6.']), y: one(['x..x..x.x..x..x.', 'x.x..x..x.x..x..', 'x..x..x...x.x...']), r: [one([3, 7, 11]), one([5, 13, 15])], m: one(['..4.....3...2...', '......3.....4.3.', '4...........3...']) };
      if (x.end) return close(x, sub(cs[0].r), 15);
      const drums = !(K.intro && b < 2), stop = last && (K.verse || K.intro);
      if (drums) {
        const k = P.k[b % 2]; step(k, (i, v) => !(stop && i > 11) && hit(i, 'kick', v)); step('....9.......9...', (i, v) => !(stop && i > 11) && hit(i, 'snare', v)); if (full) step('....7.......7...', (i, v) => hit(i, 'clap', v));
        // 하이햇: 8분을 바탕으로 두 군데에서 잘게 구른다
        for (let i = 0; i < 16; i++) { if (stop && i > 11) break; const q = i === P.r[b % 2]; if (q) { const n = one([3, 4, 3, 6]); for (let j = 0; j < n; j++) hit(i + j / n, 'hat', 4 + j * 3 / n); } else hit(i, 'hat', i % 2 ? 4.4 : 6.2); }
        if (b % 2) hit(14, 'open', 5.5); if (full && b % 4 === 2) hit(10.5, 'side', 6); if (b % 4 === 3 && !stop) [[13, 'snare', 5], [14.5, 'snare', 6], [15, 'snare', 7]].forEach(f => hit(...f));
      } if (b === 0 && !K.outro) { hit(0, 'crash', full ? 7.5 : 5); if (full) put('fx', t0, 6, 'impact', .8); } if (stop) put('fx', t0, 15.5, 'rise', .6);
      for (const c of cs) {
        const r = sub(c.r) + (c.r % 12 < 2 ? 12 : 0), o = c.s - t0; if (drums) { const I = [...P.k[b % 2]].map((v, i) => v > '0' ? i : -1).filter(i => i >= o && i < o + c.l && !(stop && i > 11)); I.forEach((i, j) => { const l = Math.min(7, (I[j + 1] ?? o + c.l) - i), sl = j === I.length - 1 && l > 2 && R() < .5 ? near(r, sub(c.next.r)) - r || 12 : 0; put('bass', t0 + i, l * .97, r, .86 * (.85 + .15 * e), { art: 'f', slide: sl }); }); }
        const wide = [...c.v, c.v[0] + 12]; if (full || K.intro) at16(x, P.y, inside(c, t0, (i, k, l) => wide.forEach(p => put('keys', t0 + i, Math.min(2.6, l) * .95, p, full ? .7 : .5)))); else c.v.forEach(p => put('keys', c.s, c.l * .96, p, .34));
      }
      if (!full || K.big) x.arp('gtr', cs, P.g, 69, K.verse ? .5 : .4); else if (b % 2) cuts(x, 'gtr', P.m, .5, 2.4, 72); if (full || K.outro) chords(x, 'pad', .42); if (K.verse) x.answer('solo', b, 6, .4, .45); if (K.big) x.guide('solo', cs, 74, 86, .36); if (K.intro && b === 0) x.motif('solo', t0, 12, .56);
    }
  });

  /* ── 새 악기 소리 ── 번호가 밀리지 않게 언제나 목록 맨 뒤에 더한다 */
  const add = SM.voices.add, one = (f, o = {}) => ({ f, g: .8, pow: 1, ...o });
  add('bass', {
    orgb: { name: '하우스 오르간 베이스', kind: '직접 합성', layers: [one('orgb', { rel: .05 })], fx: [['hp', 32], ['eq', 95, 1.5, .8], ['sat', 1.4], ['comp', -18, 3, .008, .1]] },
    logd: { name: '로그 드럼', kind: '직접 합성', layers: [one('logd', { rel: .1, pull: 0 })], fx: [['hp', 34], ['eq', 90, 2, .8], ['eq', 700, 2, .8], ['comp', -16, 3, .01, .1]] },
    reese: { name: '두껍게 일렁이는 리스 베이스', kind: '직접 합성', layers: [one('reese', { rel: .07 })], fx: [['hp', 30], ['eq', 260, -1.5, .8], ['comp', -18, 3, .01, .12]] },
    warp: { name: '웅 하고 열리는 개러지 베이스', kind: '직접 합성', layers: [one('warp', { rel: .06 })], fx: [['hp', 32], ['sat', 1.5], ['comp', -16, 3, .008, .1]] },
    s808: { name: '찌그러진 808 베이스', kind: '직접 합성', layers: [one('s808', { rel: .06 })], fx: [['hp', 28], ['eq', 900, 2, .7], ['comp', -14, 3, .012, .12]] },
    rumble: { name: '쉬지 않고 구르는 테크노 베이스', kind: '신시사이저', layers: [{ osc: [['sawtooth', -5, .5], ['square', 5, .3], ['sine', 0, .8]], g: .5, cut: [150, 900, .05], floor: .3, q: 3, att: .003, dec: .07, sus: .5, rel: .03 }], fx: [['hp', 34], ['sat', 3], ['eq', 120, 2, .9], ['comp', -16, 4, .004, .07]] }
  });
  add('keys', {
    dstab: { name: '짧게 끊는 하우스 화음', kind: '직접 합성', layers: [one('dstab', { rel: .09 })], fx: [['hp', 190], ['eq', 1400, 2, .8], ['comp', -20, 3, .004, .1], ['chorus', .35, .6, .002]] },
    horg: { name: '하우스 오르간', kind: '직접 합성', layers: [one('horg', { rel: .06 })], fx: [['hp', 170], ['sat', 1.5], ['hs', 5000, 2], ['comp', -20, 3, .004, .1]] },
    rave: { name: '두꺼운 레이브 화음', kind: '직접 합성', layers: [one('rave', { rel: .07 })], fx: [['hp', 200], ['eq', 380, -2, .8], ['hs', 6500, 2], ['comp', -18, 3, .004, .09]] },
    ragep: { name: '거칠게 부푼 신스', kind: '직접 합성', layers: [one('ragep', { rel: .08 })], fx: [['hp', 210], ['eq', 420, -2.5, .8], ['eq', 3200, 1.5, .8], ['comp', -16, 3, .004, .1]] }
  });
  add('gtr', {
    chop: { name: '잘게 자른 목소리 느낌', kind: '직접 합성', layers: [one('chop', { rel: .07 })], fx: [['hp', 260], ['eq', 2800, 2, .8], ['comp', -20, 3, .004, .09], ['pan', .2], ['chorus', .35, .7, .002]] },
    acid: { name: '물방울처럼 우는 신스', kind: '직접 합성', layers: [one('acid', { rel: .04, pow: .9 })], fx: [['hp', 180], ['sat', 1.8], ['eq', 1800, 2, .8], ['pan', -.16]] },
    cowb: { name: '음이 있는 카우벨', kind: '직접 합성', layers: [one('cowb', { rel: .05 })], fx: [['hp', 380], ['sat', 1.6], ['hs', 6000, 1.5], ['pan', .14]] },
    kalim: { name: '칼림바', kind: '실제 녹음', layers: [one('kalim', { g: 2.4, rel: .4, min: 57 })], fx: [['hp', 170], ['eq', 2600, 2, .8], ['pan', .24]] },
    marim: { name: '마림바', kind: '실제 녹음', layers: [one('marim', { g: 1.4, rel: .3, min: 50 })], fx: [['hp', 150], ['eq', 2200, 2.5, .8], ['pan', .22]] },
    bellt: { name: '맑고 차가운 종 신스', kind: '직접 합성', layers: [one('bellt', { rel: .25 })], fx: [['hp', 320], ['hs', 6000, 1.5], ['pan', -.2], ['chorus', .3, .5, .0018]] }
  });
  add('solo', {
    saxl: { name: '테너 색소폰', kind: '실제 녹음', layers: [one('saxo', { rel: .1, min: 57, max: 82 })], fx: [['hp', 160], ['eq', 2400, 2, .8], ['comp', -20, 3, .008, .12], ['pan', -.08]] },
    chopl: { name: '잘게 자른 목소리 훅', kind: '직접 합성', layers: [one('chop', { rel: .1 })], fx: [['hp', 280], ['eq', 2800, 2.5, .8], ['comp', -20, 3, .004, .1], ['chorus', .5, .7, .0024]] },
    whis: { name: '휘파람 닮은 리드', kind: '직접 합성', layers: [one('whis', { g: .4, rel: .06, min: 69 })], fx: [['hp', 420], ['sat', 1.5], ['hs', 6000, 2]] },
    bellp: { name: '종소리 훅', kind: '직접 합성', layers: [one('bellt', { rel: .3 })], fx: [['hp', 300], ['hs', 5500, 2], ['chorus', .3, .5, .0018]] },
    ragel: { name: '거친 신스 리드', kind: '직접 합성', layers: [one('ragep', { rel: .08 })], fx: [['hp', 320], ['eq', 1800, 2, .8], ['comp', -18, 3, .004, .1]] }
  });
  add('pad', { choir: { name: '멀리서 부르는 목소리 패드', kind: '직접 합성', layers: [{ f: 'choir', g: .7, att: .2, rel: .6, pow: 1 }], fx: [['hp', 220], ['hs', 5000, 2], ['chorus', .6, .3, .003]] } });
  const TM = { tomh: ['tomh', .6, -.3], tomm: ['tomm', .62, .05], toml: ['toml', .68, .35] }, kit = (f, name, kind, fx, k) => ({ name, kind, load: [f], fx, kit: { ...TM, crash: ['crash', .32, -.12], ride: ['ride', .26, -.2], shaker: ['shaker', .26, .32], tamb: ['shaker', .22, -.38], snap: ['side', .34, -.08], ...k } });
  add('drums', {
    house9: kit('kitH', '손북을 곁들인 하우스 드럼', '실제 녹음과 직접 합성', [['ls', 80, -2.5], ['eq', 3500, 3, .7], ['hs', 6500, 7], ['comp', -14, 3, .012, .08]], { kick: ['kick', .74, 0, { pow: .8 }], snare: ['snare', .5, 0], ghost: ['snare', .24, 0], hat: ['hat', .26, .16], open: ['open', .4, .1], clap: ['clap', .6, 0, { room: .14 }], side: ['side', .36, .06], tamb: ['tamb', .2, -.4], congah: ['congah', .42, -.34], congal: ['congal', .46, -.28] }),
    skip: kit('kitU', '건너뛰는 개러지 드럼', '실제 녹음과 직접 합성', [['ls', 80, -1.5], ['eq', 3500, 2, .7], ['hs', 6500, 4], ['comp', -14, 3, .008, .07]], { kick: ['kick', .8, 0, { pow: .9 }], snare: ['snare', .74, 0, { room: .1 }], ghost: ['snare', .3, 0], hat: ['hat', .32, .18], open: ['open', .36, .14], clap: ['clap', .42, 0], side: ['side', .5, -.12, { room: .12 }], tamb: ['tamb', .2, -.4], wood: ['wood', .42, .3] }),
    hard: kit('kitT', '찌그러진 테크노 드럼', '직접 합성', [['ls', 70, -2], ['eq', 3500, 3, .7], ['hs', 6500, 6], ['comp', -12, 3, .014, .07]], { kick: ['kick', .86, 0, { pow: .7 }], snare: ['snare', .46, 0, { room: .12 }], ghost: ['snare', .22, 0], hat: ['hat', .24, .16], open: ['open', .36, .06], clap: ['clap', .46, 0, { room: .16 }], side: ['side', .36, .05], wood: ['wood', .34, .3, { room: .2 }], ride: ['ride', .24, -.18] }),
    breaks: kit('kitJ', '빨리 돌린 진짜 드럼', '실제 녹음', [['eq', 380, -2, .8], ['hs', 7000, 3], ['comp', -16, 4, .008, .07]], { kick: ['kick', .86, 0], snare: ['snare', .82, .02, { room: .1 }], ghost: ['snare', .46, .04], hat: ['hat', .3, .18], open: ['open', .3, .16], clap: ['clap', .36, 0], side: ['side', .46, -.08, { room: .14 }], ride: ['ride', .26, -.24] }),
    yanos: kit('kitA', '셰이커가 앞서는 아마피아노 북', '실제 녹음과 직접 합성', [['ls', 80, -1.5], ['eq', 3500, 5, .7], ['hs', 6500, 8], ['comp', -16, 2.5, .012, .1]], { kick: ['kick', .7, 0, { pow: .8 }], snare: ['snare', .5, .05], ghost: ['snare', .24, .05], hat: ['hat', .24, .2], open: ['open', .3, .16], clap: ['clap', .36, -.05, { room: .14 }], side: ['side', .52, .12, { room: .16 }], shaker: ['shaker', .4, .22], congah: ['congah', .5, -.34], congal: ['congal', .54, -.26], wood: ['wood', .36, .34] }),
    funk: kit('kitF', '브라질 펑크 북과 입소리', '실제 녹음과 직접 합성', [['ls', 80, -2], ['eq', 3400, 4, .7], ['hs', 6500, 8], ['comp', -14, 3, .01, .07]], { kick: ['kick', .86, 0, { pow: .8 }], snare: ['snare', .42, 0], ghost: ['snare', .22, 0], hat: ['hat', .22, .2], open: ['open', .3, .2], clap: ['clap', .5, 0, { room: .1 }], side: ['side', .4, .1], tcha: ['tcha', .72, 0, { room: .06 }], congah: ['congah', .62, -.2], congal: ['congal', .7, .2], bellh: ['bellh', .34, .3], belll: ['belll', .36, .3] }),
    trapk: kit('kitX', '딱딱한 트랩 드럼', '직접 합성', [['hs', 7500, 2.5], ['comp', -12, 3, .01, .08]], { kick: ['kick', .84, 0, { pow: .8 }], snare: ['snare', .72, 0, { room: .08 }], ghost: ['snare', .26, 0], hat: ['hat', .3, .12], open: ['open', .32, .1], clap: ['clap', .4, 0], side: ['side', .4, .26, { room: .16 }], wood: ['wood', .34, -.3], shaker: ['hat', .12, .3], tamb: ['hat', .12, -.3] })
  });

  /* ── 악기 세트 ── */
  const S = SM.sets, P7 = { lead: '멜로디', keys: '화음', bass: '베이스', gtr: '무늬', drums: '드럼', pad: '패드', solo: '훅', fx: '효과음' }, set = (genre, style, o) => ({ genre, style, art: style, tone: 'city', gain: .86, out: 1, ...o, parts: { ...P7, ...o.parts }, voices: { lead: 'glide', fx: 'air', ...o.voices }, send: { lead: .2, keys: .12, gtr: .18, drums: .04, pad: .26, solo: .24, fx: .3, bass: 0, ...o.send }, echo: { time: 3, fb: .3, lead: .14, solo: .16, gtr: .12, ...o.echo } });
  Object.assign(S, {
    mirror: set('하우스', 'house', { name: '거울 공 아래', feel: '오르간 베이스와 손북, 색소폰이 느긋하게 돌아요', bpm: L.house.bpm, photo: 'lamp', duck: .42, ducks: 'pad keys gtr', parts: { keys: '짧은 화음', bass: '오르간 베이스', gtr: '목소리 조각', pad: '현악 합주', solo: '색소폰' }, voices: { keys: 'dstab', bass: 'orgb', gtr: 'chop', drums: 'house9', pad: 'vsec', solo: 'saxl' }, rev: { len: 1.7, damp: 6400 } }),
    discoball: set('하우스', 'house', { name: '토요일 밤 디스코', alt: 1, feel: '커팅 기타와 오르간이 들썩이는 하우스예요', bpm: L.house.bpm, photo: 'keys', duck: .4, ducks: 'pad keys', parts: { keys: '오르간', bass: '신스 베이스', gtr: '커팅 기타', pad: '현악 합주', solo: '비브라폰' }, voices: { keys: 'horg', bass: 'moog', gtr: 'strat', drums: 'house9', pad: 'vsec', solo: 'vibel' }, rev: { len: 1.5, damp: 6600 }, send: { gtr: .1 }, echo: { gtr: .03 } }),
    afterrain: set('UK 개러지', 'ukg', { name: '비 갠 골목', feel: 'FM 피아노와 잘게 자른 목소리가 맑게 흩어져요', bpm: L.ukg.bpm, photo: 'blind', duck: .3, ducks: 'pad keys', parts: { keys: 'FM 피아노', bass: '오르간 베이스', gtr: '목소리 조각', pad: '목소리 패드', solo: '종소리' }, voices: { keys: 'txfm', bass: 'orgb', gtr: 'chop', drums: 'skip', pad: 'choir', solo: 'bellp' }, rev: { len: 1.9, damp: 6600 } }),
    nightbus: set('UK 개러지', 'ukg', { name: '심야 버스', alt: 1, feel: '후렴에서 킥이 네 박자로 바뀌고 베이스가 웅 하고 열려요', bpm: L.ukg.bpm, photo: 'lamp', duck: .36, ducks: 'pad keys', parts: { keys: '오르간', bass: '개러지 베이스', gtr: '목소리 조각', pad: '패드', solo: '목소리 훅' }, voices: { keys: 'horg', bass: 'warp', gtr: 'chop', drums: 'skip', pad: 'analog', solo: 'chopl' }, rev: { len: 1.5, damp: 6200 } }),
    basement2: set('테크노', 'techno', { name: '지하 2층', feel: '찌그러진 킥과 레이브 화음이 쉬지 않고 밀어요', bpm: L.techno.bpm, photo: 'deck', duck: .7, ducks: 'pad keys gtr bass solo', parts: { keys: '레이브 화음', bass: '테크노 베이스', gtr: '물방울 신스', pad: '패드', solo: '신스 훅' }, voices: { keys: 'rave', bass: 'rumble', gtr: 'acid', drums: 'hard', pad: 'analog', solo: 'sawl' }, rev: { len: 2.1, damp: 5600 } }),
    dawnroad: set('드럼앤베이스', 'dnb', { name: '새벽 고속도로', feel: '빠른 북 위로 피아노와 목소리 패드가 넓게 깔려요', bpm: L.dnb.bpm, photo: 'blind', duck: .24, ducks: 'pad keys', parts: { keys: '피아노', bass: '리스 베이스', gtr: '종 신스', pad: '목소리 패드', solo: '목소리 닮은 훅' }, voices: { keys: 'bright', bass: 'reese', gtr: 'bellt', drums: 'breaks', pad: 'choir', solo: 'hookv' }, rev: { len: 2.4, damp: 6200 }, echo: { time: 2 } }),
    riverfog: set('드럼앤베이스', 'dnb', { name: '물안개', alt: 1, feel: '로즈 피아노와 색소폰이 빠른 북 위에 부드럽게 얹혀요', bpm: L.dnb.bpm, photo: 'keys', duck: .2, ducks: 'pad keys', parts: { keys: '로즈 피아노', bass: '서브 베이스', gtr: '비브라폰', pad: '현악 합주', solo: '색소폰' }, voices: { keys: 'rhodes', bass: 'deep', gtr: 'pluckv', drums: 'breaks', pad: 'vsec', solo: 'saxl' }, rev: { len: 2.2, damp: 5600 }, echo: { time: 2 } }),
    yard: set('아마피아노', 'amapiano', { name: '노을 지는 마당', feel: '로그 드럼과 로즈 피아노, 칼림바가 느긋해요', bpm: L.amapiano.bpm, photo: 'keys', duck: .16, ducks: 'pad', parts: { keys: '로즈 피아노', bass: '로그 드럼', gtr: '칼림바', drums: '북과 셰이커', pad: '목소리 패드', solo: '색소폰' }, voices: { keys: 'rhodes', bass: 'logd', gtr: 'kalim', drums: 'yanos', pad: 'choir', solo: 'saxl' }, rev: { len: 1.8, damp: 5600 } }),
    porch: set('아마피아노', 'amapiano', { name: '마림바가 있는 저녁', alt: 1, feel: '맑은 피아노와 마림바에 로그 드럼이 더 앞으로 나와요', bpm: L.amapiano.bpm, photo: 'blind', duck: .16, ducks: 'pad', parts: { keys: '피아노', bass: '로그 드럼', gtr: '마림바', drums: '북과 셰이커', pad: '현악 합주', solo: '휘파람' }, voices: { keys: 'bright', bass: 'logd', gtr: 'marim', drums: 'yanos', pad: 'vsec', solo: 'whis' }, rev: { len: 1.6, damp: 6000 } }),
    hillside: set('브라질 펑크', 'baile', { name: '언덕 위 스피커', feel: '북과 카우벨, 휘파람만으로 비워 둔 채 달려요', bpm: L.baile.bpm, photo: 'mic', duck: .2, ducks: 'pad keys', parts: { keys: '레이브 화음', bass: '808 베이스', gtr: '카우벨', drums: '북과 입소리', pad: '패드', solo: '휘파람' }, voices: { keys: 'rave', bass: 's808', gtr: 'cowb', drums: 'funk', pad: 'analog', solo: 'whis' }, rev: { len: 1.1, damp: 6000 }, send: { gtr: .1, solo: .16 }, echo: { gtr: .06 } }),
    redlight: set('레이지 힙합', 'rage', { name: '빨간 비상등', feel: '부푼 신스와 미끄러지는 808, 잘게 구르는 하이햇이에요', bpm: L.rage.bpm, photo: 'mic', duck: .4, ducks: 'pad keys', parts: { keys: '거친 신스', bass: '808 베이스', gtr: '종 신스', pad: '목소리 패드', solo: '신스 리드' }, voices: { keys: 'ragep', bass: 's808', gtr: 'bellt', drums: 'trapk', pad: 'choir', solo: 'ragel' }, rev: { len: 1.9, damp: 5400 } })
  });
  /* 세트마다 [전체 크기, 파트 크기]. test/cal.mjs로 재서 맞춘 값 */
  const MIX = {
    mirror: [0.99, { lead: 1.202, keys: 0.394, bass: 0.531, gtr: 0.335, drums: 0.589, pad: 1.549, solo: 0.550, fx: 0.432 }],
    discoball: [0.99, { lead: 1.202, keys: 0.327, bass: 0.501, gtr: 0.316, drums: 0.596, pad: 1.567, solo: 0.653, fx: 0.462 }],
    afterrain: [1.05, { lead: 1.135, keys: 0.394, bass: 0.490, gtr: 0.398, drums: 0.700, pad: 0.355, solo: 0.490, fx: 0.519 }],
    nightbus: [1.02, { lead: 1.135, keys: 0.359, bass: 0.617, gtr: 0.398, drums: 0.596, pad: 0.841, solo: 0.457, fx: 0.519 }],
    basement2: [1, { lead: 1.175, keys: 0.550, bass: 0.351, gtr: 0.473, drums: 0.589, pad: 1.161, solo: 0.708, fx: 0.309 }],
    dawnroad: [1, { lead: 1.216, keys: 0.624, bass: 0.531, gtr: 0.507, drums: 0.741, pad: 0.407, solo: 0.417, fx: 0.305 }],
    yard: [1.04, { lead: 1.175, keys: 0.684, bass: 0.589, gtr: 0.724, drums: 0.617, pad: 0.367, solo: 0.507, fx: 0.3 }],
    porch: [1.04, { lead: 1.175, keys: 0.832, bass: 0.617, gtr: 0.562, drums: 0.617, pad: 1.349, solo: 0.385, fx: 0.3 }],
    riverfog: [1, { lead: 1.216, keys: 0.525, bass: 0.237, gtr: 0.794, drums: 0.724, pad: 1.216, solo: 0.427, fx: 0.305 }],
    hillside: [1.06, { lead: 1.189, keys: 0.484, bass: 0.700, gtr: 0.759, drums: 0.525, pad: 0.944, solo: 0.412, fx: 0.324 }],
    redlight: [0.92, { lead: 1.303, keys: 0.437, bass: 0.412, gtr: 0.813, drums: 0.473, pad: 0.380, solo: 0.347, fx: 0.288 }]
  };
  for (const k in MIX) { S[k].mix = MIX[k][1]; S[k].out = MIX[k][0]; }
})();
