/* 발전시킨 멜로디: 클로드에게 음표로 부탁하고, 받은 음표를 검사한다. 안 되면 이 안의 규칙으로 만든다. 소리와 화면은 모른다.
   음표는 {s,l,p}, 칸은 16분음표. 묶음(블록)은 여덟 마디 = 128칸. 앞 두 마디는 언제나 흥얼거린 그대로 둔다. */
(globalThis.SM ??= {}).dev = (() => {
  const C = SM.compose, P = SM.pitch, mod = C.mod, B = 128;
  const sorted = a => [...a].sort((x, y) => x.p - y.p).map(n => n.p), med = a => P.med(a.map(n => n.p));
  /** 흥얼거린 멜로디를 여덟 마디 묶음으로. 높이는 부른 그대로 */
  function base(song) { const b = C.blocks(song.notes.map(({ s, l, p }) => ({ s, l, p }))); return b.list.map(o => o.map(n => ({ s: n.s, l: n.l, p: n.p - b.up }))); }
  /** 부르기 편한 높이: 흥얼거린 음의 위아래로 조금 */
  function range(notes) { const p = sorted(notes), lo = p[(p.length * .05) | 0], hi = p[Math.min(p.length - 1, (p.length * .95) | 0)], c = (lo + hi) / 2; return { lo: Math.min(lo - 2, Math.round(c - 7)), hi: Math.max(hi + 5, Math.round(c + 9)) }; }
  const NM = (p, key) => P.names(key).en[mod(p)] + (Math.floor(p / 12) - 1);
  const HAN = { v: 'verse', p: 'bridge', c: 'chorus' };

  /** 클로드에게 보낼 글 */
  function prompt(song, bad) {
    const b = base(song), key = song.key, r = range(song.notes), sc = P.scale(key), ok = []; for (let p = r.lo; p <= r.hi; p++) if (sc.includes(mod(p))) ok.push(`${p}(${NM(p, key)})`);
    const parts = b.length > 2 ? ['v', 'p', 'c'] : ['v', 'c'], g = SM.genres.of(song.set), G = SM.genres.list[g], tri = !!C.STYLES[SM.sets[song.set].style].tri, show = a => JSON.stringify(a.map(n => [n.s, n.l, n.p])), keyName = `${P.names(key).en[key.root]} ${key.mode === 'maj' ? 'major' : 'natural minor'}`;
    return `You are a hit-making Korean pop topline writer. A person hummed a melody. Develop it into a song melody a non-professional can sing, in the style of ${G.rules.split(':')[0]} (${Math.round(song.bpm)} BPM, ${keyName}).

GENRE CHARACTER. This matters most, a listener must recognise the genre from the melody alone:
${G.rules}

NOTE FORMAT: [start, length, midi]. Time is in 16th-note cells, 16 cells = 1 bar of 4/4, each section is 8 bars = cells 0 to 127, and starts are counted from the beginning of that section.

THE HUM (section 1${b.length > 1 ? ' of ' + b.length : ', loops to 8 bars'}): ${show(b[0])}
${b.slice(1).map((x, i) => `THE HUM (section ${i + 2}): ${show(x)}`).join('\n')}

WRITE ${parts.map(p => HAN[p]).join(', ')}:
- verse: keep every note with start 0 to 31 exactly as hummed (the first two bars are the person's own idea). Then answer and vary that idea. Bars 7 and 8 lift toward the chorus.
${parts.includes('p') ? '- bridge: a short climb between verse and chorus, sparser, each phrase starting a little higher than the last.\n' : ''}- chorus: new, the most memorable part. Take one rhythm cell from the hum and make a hook from it. Its middle pitch is 2 to 5 semitones above the verse's. State the hook in bars 1 and 2, repeat it with a small change in bars 3 and 4, open it up in bars 5 and 6 with the highest note, and land on the tonic with a long note in bars 7 and 8.

RULES
- One voice, no overlaps: start + length must not pass the next start. Integers only.
- Pitches only from this list: ${ok.join(' ')}. At most two passing notes per section may be a semitone outside the scale, one cell long.
- 18 to 44 notes per section. Every phrase is about two bars and ends with a rest of at least 2 cells so the singer can breathe.
- Length 2 cells or more for most notes, 6 or more for the last note of a phrase. Never more than four 1-cell notes in a row.
- Mostly steps and thirds. At most three leaps of 7 or more semitones per section, none larger than 12.
- Follow the genre character above for rhythm, note lengths and phrasing, also where it differs from the hum's rhythm. Do not just repeat the hum unchanged, and do not quote any existing song.

CHORDS: also give one string per bar, eight per section, each holding one or two chord symbols separated by a space. Use ${G.chords}. ${tri ? 'Write only plain triads: a bare root for major (C), m for minor (Am), sus2 or sus4.' : 'Use only these types after the root: maj9, 6/9, m9, m7, 13, 9, 9sus4, 7b9, m7b5, m6, add9, 7.'} Long melody notes must belong to the chord above them.
${bad ? `\nYOUR LAST ANSWER WAS REJECTED. Fix exactly these problems:\n${bad.map(x => '- ' + x).join('\n')}\n` : ''}
Reply with only this JSON, no other text:
{"note":"한국어 한 문장으로 무엇을 어떻게 발전시켰는지, 음악 용어 없이","verse":[[0,4,60]],${parts.includes('p') ? '"bridge":[[0,4,60]],' : ''}"chorus":[[0,4,60]],"verseChords":[${tri ? '"Am","F"' : '"Am9","D9sus4 D13"'}],${parts.includes('p') ? '"bridgeChords":[],' : ''}"chorusChords":[]}`;
  }

  /** 붙여 넣은 글에서 찾은 JSON이 멜로디 답인가. 부탁글에 든 보기(음 하나)는 답이 아니다 */
  const fits = r => [r?.verse, r?.chorus].every(a => Array.isArray(a) && a.length > 2);

  /** 화음 이름 → 앱의 화음. 못 읽으면 null */
  function chord(t, tri) {
    const m = /^([A-Ga-g])([#♯b♭]?)(.*)$/.exec(String(t).trim()); if (!m) return null; const r = mod({ C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1].toUpperCase()] + (m[2] === '' ? 0 : '#♯'.includes(m[2]) ? 1 : -1));
    const x = m[3].replace(/\/[A-G][#♯b♭]?$/, '').replace(/♭/g, 'b').replace(/[()\s]/g, '').replace(/^M(aj)?(?=7|9)/, 'maj').replace(/^min/, 'm').replace(/^-/, 'm').replace(/Δ/g, 'maj'), T = { '': 'add9', maj7: 'maj9', maj9: 'maj9', '6/9': '69', '69': '69', '6': '69', m9: 'm9', m11: 'm9', m7: 'm7', m: 'm7', '13': '13', '9': '9', '9sus4': 'sus', '7sus4': 'sus', sus4: 'sus', '13sus4': 'sus', '7b9': 'alt', '7alt': 'alt', '7#9': 'alt', '7b13': 'alt', m7b5: 'h', 'ø': 'h', 'ø7': 'h', m6: 'm6', add9: 'add9', '7': '7' }, V = { '': 'M', '5': 'M', '6': 'M', '7': 'M', '9': 'M', maj7: 'M', maj9: 'M', add9: 'M', m: 'm', m7: 'm', m9: 'm', m6: 'm', sus2: 's2', sus4: 's4', sus: 's4', '7sus4': 's4', '9sus4': 's4', dim: 'h', m7b5: 'h' };
    if (tri) return V[x] ? { r, q: V[x] } : null; return T[x] ? { r, q: T[x] } : null;
  }
  function chords(list, tri) { if (!Array.isArray(list) || list.length !== 8) return null; const o = []; for (let b = 0; b < 8; b++) { const c = String(list[b]).trim().split(/\s+/).map(x => chord(x, tri)); if (!c.length || c.length > 2 || c.some(x => !x)) return null; c.forEach((x, i) => o.push({ s: b * 16 + i * 8, l: 16 / c.length, ...x })); } return o; }

  /** 받은 음표를 다듬고 검사한다. 문제가 있으면 bad에 이유를 담는다 */
  function check(ans, song) {
    const b = base(song), key = song.key, r = range(song.notes), sc = P.scale(key), parts = b.length > 2 ? ['v', 'p', 'c'] : ['v', 'c'], out = {}, bad = [];
    for (const k of parts) {
      const nm = HAN[k], a = ans?.[nm]; if (!Array.isArray(a)) { bad.push(`${nm} is missing`); continue; }
      let N = a.filter(n => Array.isArray(n) && n.length >= 3 && n.every(v => Number.isFinite(+v))).map(n => ({ s: Math.round(+n[0]), l: Math.max(1, Math.round(+n[1])), p: Math.round(+n[2]) })).filter(n => n.s >= 0 && n.s < B).sort((x, y) => x.s - y.s);
      if (k === 'v') { const own = b[0].filter(n => n.s < 32).map(n => ({ ...n, l: Math.min(n.l, 32 - n.s) })); N = [...own, ...N.filter(n => n.s >= 32)]; }
      N = N.filter((n, i) => !i || n.s !== N[i - 1].s); N.forEach((n, i) => { n.l = Math.min(n.l, (N[i + 1]?.s ?? B) - n.s); }); // 겹친 길이는 앱이 줄인다
      const mine = k === 'v' ? N.filter(n => n.s >= 32) : N, off = mine.filter(n => n.p < r.lo || n.p > r.hi), out1 = mine.filter(n => !sc.includes(mod(n.p)));
      if (N.length < 12) bad.push(`${nm} has only ${N.length} notes`); if (N.length > 60) bad.push(`${nm} has ${N.length} notes, too many to sing`);
      if (off.length) bad.push(`${nm}: midi ${[...new Set(off.map(n => n.p))].join(', ')} is outside ${r.lo} to ${r.hi}`);
      if (out1.length > 2) bad.push(`${nm}: ${out1.length} notes are outside the scale`);
      if (N.length && N.at(-1).s < 88) bad.push(`${nm} stops too early, at cell ${N.at(-1).s}; it must fill 8 bars`);
      const leaps = N.slice(1).filter((n, i) => Math.abs(n.p - N[i].p) > 12).length; if (leaps) bad.push(`${nm} has ${leaps} leaps larger than an octave`);
      let run = 0, worst = 0; for (const n of N) { run = n.l === 1 ? run + 1 : 0; worst = Math.max(worst, run); } if (worst > 6) bad.push(`${nm} has ${worst} one-cell notes in a row`);
      let gap = 0, last = 0; N.forEach((n, i) => { const e = n.s + n.l, z = N[i + 1]?.s ?? B; if (z - e >= 1 || n.l >= 6) last = e; gap = Math.max(gap, e - last); }); if (gap > 56) bad.push(`${nm} gives the singer no place to breathe for ${gap} cells`);
      out[k] = N;
    }
    if (out.v && out.c) { const d = med(out.c) - med(out.v); if (d < 0) bad.push('the chorus sits lower than the verse'); if (JSON.stringify(out.v) === JSON.stringify(out.c)) bad.push('the chorus is the same as the verse'); }
    const prog = {}; for (const k of parts) { const c = chords(ans?.[HAN[k] + 'Chords'], !!C.STYLES[SM.sets[song.set].style].tri); if (c) prog[k] = c; }
    return { parts: out, prog, bad, note: typeof ans?.note === 'string' ? ans.note.slice(0, 120) : '' };
  }

  /** 폰 안의 변주 규칙: 흥얼거린 첫 두 마디의 리듬으로 후렴의 고리를 만든다 */
  function rule(song, seed = 1) {
    const b = base(song), key = song.key, r = range(song.notes), sc = P.scale(key).slice().sort((x, y) => x - y), R = C.rng(seed * 977 + 5), deg = p => { let k = Math.round(p); for (let d = 0; d < 3; d++) for (const s of [-1, 1]) if (sc.includes(mod(k + s * d))) { k += s * d; d = 9; break; } return Math.floor(k / 12) * 7 + sc.indexOf(mod(k)); }, pit = d => Math.floor(d / 7) * 12 + sc[mod(d, 7)];
    const fit = p => { while (p > r.hi + 5) p -= 12; while (p < r.lo - 5) p += 12; const d = p > r.hi ? -1 : p < r.lo ? 1 : 0; if (d) { p = d < 0 ? r.hi : r.lo; while (!sc.includes(mod(p))) p += d; } return p; }, near = (p, t) => { let q = t; while (p - q > 6) q += 12; while (q - p > 6) q -= 12; return fit(q); };
    const head = b[0].filter(n => n.s < 32), verse = b[0].map(n => ({ ...n })), up = verse.filter(n => n.s >= 96);
    up.forEach((n, i) => { if (n.s >= 112) n.p = fit(pit(deg(n.p) + (i > up.length / 2 ? 2 : 1))); });
    let mo = head.length >= 3 ? head : b[0].slice(0, 8).map((n, i) => ({ s: i * 4, l: 3, p: n.p })); mo = mo.map(n => ({ ...n, l: Math.min(n.l, 32 - n.s) })); if (mo.at(-1).s + mo.at(-1).l > 28) mo.at(-1).l = Math.max(1, 28 - mo.at(-1).s) || 1;
    const vm = med(verse), hm = med(mo), lift = deg(vm + 4) - deg(hm), flip = R() < .5, c = [], add = (off, sh, f = x => x) => mo.forEach((n, i) => { const q = f({ s: n.s + off, l: n.l, p: fit(pit(deg(n.p) + lift + sh)) }, i); if (q) c.push(q); });
    const gn = SM.genres.of(song.set), beats = SM.genres.list[gn].beats, own = seed % 3 === 0 && ['city', 'acoustic', 'lofi', 'rnb'].includes(gn);
    if (!own) { // 장르의 리듬에 흥얼거림의 높낮이를 얹어 후렴을 만든다. 절의 다섯, 여섯째 마디도 같은 리듬으로 답한다
      const T = beats[(R() * beats.length) | 0], U = beats[(beats.indexOf(T) + 1) % beats.length], D = mo.map(n => deg(n.p)), base0 = deg(vm), GL = SM.genres.list[gn], loop = gn === 'dance' || GL.loop, same = { pop: .45, dance: .7, rock: .3 }[gn] || GL.same || 0, top = Math.min(deg(r.hi), deg(vm + 4) + 7);
      const lay = (t, off, sh, end) => { let last = null; const o = t.map(([s, l], i) => { let d = D[Math.round(i * (D.length - 1) / Math.max(1, t.length - 1))] + lift + sh; if (last !== null && R() < same) d = last; last = d; return { s: s + off, l, d }; }); if (end !== undefined) { const e = o.at(-1), p = o.at(-2); if (gn === 'rnb') o.slice(-3).forEach((n, i) => { n.d = end + 2 - i; }); else { e.d = end; if (p && Math.abs(p.d - end) > 4) p.d = end + (p.d > end ? 2 : -2); } } return o; };
      const ton = deg(near(pit(D.at(-1) + lift), 60 + key.root)), A1 = lay(T, 0, 0, ton + (flip ? 2 : 4)), A2 = loop ? A1.map(n => ({ ...n, s: n.s + 32 })) : A1.map((n, i) => ({ ...n, s: n.s + 32, d: i >= A1.length - 2 ? n.d + (flip ? 1 : -1) : n.d })), B1 = loop ? A1.map((n, i) => ({ ...n, s: n.s + 64, d: n.d + (i > A1.length / 2 ? 1 : 0) })) : lay(U, 64, gn === 'ballad' ? 2 : 1);
      if (gn === 'ballad' || gn === 'rock' || gn === 'dnb') B1.reduce((a, n) => n.l > a.l ? n : a).d = top; const E = lay(T, 96, 0).filter(n => n.s < 112);
      for (const n of [...A1, ...A2, ...B1, ...E]) c.push({ s: n.s, l: n.l, p: fit(pit(n.d)) }); c.push({ s: 112, l: 12, p: near(c.at(-1).p, 60 + key.root) });
      const keepV = verse.filter(n => n.s < 64 || n.s >= 96), ans = lay(U, 64, -lift).map(n => ({ s: n.s, l: n.l, p: fit(pit(n.d)) })); verse.length = 0; verse.push(...keepV, ...ans);
    } else {
    add(0, 0); add(32, 0, (n, i) => i === mo.length - 1 ? { ...n, p: fit(pit(deg(n.p) + (flip ? 1 : -1))) } : n);
    const pk = mo.reduce((a, n, i) => n.p > mo[a].p ? i : a, 0); add(64, flip ? 2 : 1, (n, i) => i === pk ? { ...n, p: Math.min(r.hi, n.p) } : n);
    const tail = mo.filter(n => n.s < 14).map(n => ({ s: n.s + 96, l: n.l, p: fit(pit(deg(n.p) + lift)) })), t0 = tail.at(-1)?.p ?? vm; tail.forEach((n, i) => c.push(i ? n : n)); c.push({ s: 112, l: 12, p: near(t0, 60 + key.root) }); }
    const clean = N => { N.sort((x, y) => x.s - y.s); const o = N.filter((n, i) => !i || n.s !== N[i - 1].s); o.forEach((n, i) => { n.l = Math.max(1, Math.min(n.l, (o[i + 1]?.s ?? B) - n.s)); }); return o; };
    const parts = { v: clean(verse), c: clean(c) }; parts.c.forEach((n, i) => { const q = parts.c[i - 1]; if (q && Math.abs(n.p - q.p) > 10) { const z = n.p + (n.p > q.p ? -12 : 12); if (z >= r.lo - 5 && z <= r.hi + 5) n.p = z; } }); if (b.length > 2) parts.p = b[1].map(n => ({ ...n }));
    return { parts, prog: {}, bad: [], note: own ? '흥얼거린 첫 두 마디의 리듬을 더 높은 곳에서 되풀이해 후렴을 만들었어요.' : `흥얼거림의 높낮이를 ${SM.genres.list[gn].name}의 리듬에 얹어 후렴을 만들었어요.` };
  }

  /** 지금 고른 멜로디: keep 살린 버전, dev 발전시킨 버전, mix 절은 살린 것에 후렴만 발전시킨 것 */
  function pick(song, mode = song.mel || 'keep') {
    const keep = song.notes.map(({ s, l, p }) => ({ s, l, p })); if (mode === 'keep' || !song.dev?.parts) return { notes: keep, prog: null };
    const d = song.dev.parts, b = base(song), three = b.length > 2, L = mode === 'mix' ? (three ? [b[0], b[1], d.c] : [b[0], d.c]) : (three ? [d.v, d.p || b[1], d.c] : [d.v, d.c]);
    const g = song.dev.prog || {}; return { notes: L.flatMap((o, i) => o.map(n => ({ s: n.s + i * B, l: n.l, p: n.p }))), prog: mode === 'mix' ? { c: g.c } : g };
  }
  const sig = song => song.notes.map(n => [n.s, n.l, n.p].join()).join(' ') + song.key.root + song.key.mode;
  return { base, range, prompt, fits, check, rule, pick, sig, chord, chords };
})();
