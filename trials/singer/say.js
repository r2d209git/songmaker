/* 가사를 소리 나는 대로: 한글 글자 묶음을 받침 이어 읽기, 콧소리 되기, 된소리 같은 표준 발음 규칙으로 바꾸고
   노래 모델이 쓰는 소리 이름(ko/…)으로 옮긴다. 소리와 화면은 모른다. */
(globalThis.SM ??= {}).say = (() => {
  const ON = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'], VO = [...'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'], CO = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'];
  const PAIR = { ㄳ: 'ㄱㅅ', ㄵ: 'ㄴㅈ', ㄶ: 'ㄴㅎ', ㄺ: 'ㄹㄱ', ㄻ: 'ㄹㅁ', ㄼ: 'ㄹㅂ', ㄽ: 'ㄹㅅ', ㄾ: 'ㄹㅌ', ㄿ: 'ㄹㅍ', ㅀ: 'ㄹㅎ', ㅄ: 'ㅂㅅ' };
  const END = { ㄱ: 'ㄱ', ㄲ: 'ㄱ', ㅋ: 'ㄱ', ㄳ: 'ㄱ', ㄺ: 'ㄱ', ㄴ: 'ㄴ', ㄵ: 'ㄴ', ㄶ: 'ㄴ', ㄷ: 'ㄷ', ㅅ: 'ㄷ', ㅆ: 'ㄷ', ㅈ: 'ㄷ', ㅊ: 'ㄷ', ㅌ: 'ㄷ', ㅎ: 'ㄷ', ㄹ: 'ㄹ', ㄼ: 'ㄹ', ㄽ: 'ㄹ', ㄾ: 'ㄹ', ㅀ: 'ㄹ', ㅁ: 'ㅁ', ㄻ: 'ㅁ', ㅂ: 'ㅂ', ㅍ: 'ㅂ', ㅄ: 'ㅂ', ㄿ: 'ㅂ', ㅇ: 'ㅇ' };
  const HARD = { ㄱ: 'ㄲ', ㄷ: 'ㄸ', ㅂ: 'ㅃ', ㅅ: 'ㅆ', ㅈ: 'ㅉ' }, PUFF = { ㄱ: 'ㅋ', ㄷ: 'ㅌ', ㅂ: 'ㅍ', ㅈ: 'ㅊ' }, NOSE = { ㄱ: 'ㅇ', ㄷ: 'ㄴ', ㅂ: 'ㅁ' };
  const DIGIT = [...'영일이삼사오육칠팔구'], UI_I = new Set(['거의', '회의', '주의', '강의', '동의', '합의', '논의', '문의', '예의', '정의', '편의', '호의', '창의', '무의', '성의', '심의', '유의']);
  const cut = c => { const u = c.charCodeAt(0) - 0xAC00; return u >= 0 && u < 11172 ? { on: ON[u / 588 | 0], v: VO[(u % 588) / 28 | 0], co: CO[u % 28] } : null; };
  /** 영어 낱말 조각은 글자를 보고 비슷한 한국어 소리로 어림한다 */
  function latin(t) {
    const w = t.toLowerCase().replace(/[^a-z]/g, ''), m = /^([^aeiouy]*)([aeiouy]*)([^aeiouy]*)/.exec(w) || [], a = m[1] || '', b = m[2] || '', c = m[3] || '';
    const on = /^(ch|tch)/.test(a) ? 'ㅊ' : /^sh/.test(a) ? 'ㅅ' : /^th/.test(a) ? 'ㄷ' : ({ b: 'ㅂ', c: 'ㅋ', d: 'ㄷ', f: 'ㅍ', g: 'ㄱ', h: 'ㅎ', j: 'ㅈ', k: 'ㅋ', l: 'ㄹ', m: 'ㅁ', n: 'ㄴ', p: 'ㅍ', q: 'ㅋ', r: 'ㄹ', s: 'ㅅ', t: 'ㅌ', v: 'ㅂ', w: 'ㅇ', x: 'ㅈ', z: 'ㅈ' })[a.at(-1)] || 'ㅇ';
    let v = { a: 'ㅏ', e: 'ㅔ', i: 'ㅣ', o: 'ㅗ', u: 'ㅓ', y: 'ㅏ', ou: 'ㅜ', oo: 'ㅜ', ee: 'ㅣ', ea: 'ㅣ', ai: 'ㅔ', ay: 'ㅔ', ei: 'ㅔ', ow: 'ㅗ', oa: 'ㅗ', ie: 'ㅣ', oe: 'ㅗ', yo: 'ㅛ', you: 'ㅠ' }[b] || ({ a: 'ㅏ', e: 'ㅔ', i: 'ㅣ', o: 'ㅗ', u: 'ㅜ', y: 'ㅣ' })[b[0]] || 'ㅡ'; if (a === 'w') v = { ㅏ: 'ㅘ', ㅔ: 'ㅞ', ㅣ: 'ㅟ', ㅗ: 'ㅝ' }[v] || v;
    return { on, v, co: ({ n: 'ㄴ', m: 'ㅁ', l: 'ㄹ', k: 'ㄱ', c: 'ㄱ', g: 'ㄱ', p: 'ㅂ', b: 'ㅂ', t: 'ㄷ', d: 'ㄷ' })[c[0]] || (/^ng/.test(c) ? 'ㅇ' : '') };
  }
  /** S: [{t: 글자, sp: 앞을 띄었나, gap: 앞에 쉬는 틈이 있나}] → [{on, v, co}] 소리 */
  function sound(S) {
    const X = S.map((s, i) => { const t = String(s.t || '라'), d = /^\d$/.test(t) ? DIGIT[+t] : t; const c = cut(d) || (/[A-Za-z]/.test(t) ? latin(t) : /^[ㅏ-ㅣ]$/.test(t) ? { on: 'ㅇ', v: t, co: '' } : /^[ㄱ-ㅎ]$/.test(t) ? { on: t, v: 'ㅡ', co: '' } : { on: 'ㄹ', v: 'ㅏ', co: '' }); return { ...c, sp: !i || !!s.sp, gap: !i || !!s.gap, t: d }; });
    // 낱말마다: 의
    for (let i = 0; i < X.length;) { let j = i + 1; while (j < X.length && !X[j].sp) j++; const w = X.slice(i, j), word = w.map(x => x.t).join(''); w.forEach((x, k) => { if (x.v === 'ㅢ') { if (x.on !== 'ㅇ') x.v = 'ㅣ'; else if (k) x.v = k === w.length - 1 && !UI_I.has(word.slice(-2)) ? 'ㅔ' : 'ㅣ'; } }); i = j; }
    for (let i = 0; i < X.length; i++) {
      const a = X[i], b = X[i + 1]; if (!a.co) continue; if (!b || b.gap) { a.co = END[a.co]; continue; }
      const two = PAIR[a.co]; let first = two ? two[0] : '', last = two ? two[1] : a.co;
      if (b.on === 'ㅇ') { // 이어 읽기
        if (a.co === 'ㅇ') continue; if (b.sp) { const e = END[a.co]; a.co = ''; b.on = e; continue; }
        if (last === 'ㅎ') { if (two) { a.co = ''; b.on = first; } else a.co = ''; continue; }
        const pal = b.v === 'ㅣ' || b.v === 'ㅕ'; if (pal && last === 'ㄷ') last = 'ㅈ'; else if (pal && last === 'ㅌ') last = 'ㅊ'; if (two && last === 'ㅅ') last = 'ㅆ'; a.co = first ? END[first] : ''; b.on = last; continue;
      }
      if (last === 'ㅎ' && !b.sp) { if (PUFF[b.on]) { b.on = PUFF[b.on]; a.co = first; continue; } if (b.on === 'ㅅ') { b.on = 'ㅆ'; a.co = first; continue; } if (first) a.co = first; }
      if (b.on === 'ㅎ' && !b.sp) { const h = PUFF[last] || (a.co === 'ㅅ' || a.co === 'ㅊ' || a.co === 'ㅌ' ? 'ㅌ' : 0); if (h) { b.on = last === 'ㄷ' && (b.v === 'ㅣ' || b.v === 'ㅕ') ? 'ㅊ' : h; a.co = first ? END[first] : ''; continue; } }
      let e = END[a.co]; if (NOSE[e] && HARD[b.on]) b.on = HARD[b.on]; else if ((a.co === 'ㄼ' || a.co === 'ㄾ') && HARD[b.on]) b.on = HARD[b.on];
      if (NOSE[e] && (b.on === 'ㄴ' || b.on === 'ㅁ')) e = NOSE[e]; else if (NOSE[e] && b.on === 'ㄹ') { e = NOSE[e]; b.on = 'ㄴ'; } else if ((e === 'ㅁ' || e === 'ㅇ') && b.on === 'ㄹ') b.on = 'ㄴ'; else if (e === 'ㄴ' && b.on === 'ㄹ') e = 'ㄹ'; else if (e === 'ㄹ' && b.on === 'ㄴ') b.on = 'ㄹ';
      a.co = e;
    }
    for (const x of X) { if ('ㅈㅉㅊ'.includes(x.on)) x.v = { ㅑ: 'ㅏ', ㅕ: 'ㅓ', ㅛ: 'ㅗ', ㅠ: 'ㅜ', ㅖ: 'ㅔ', ㅒ: 'ㅐ' }[x.v] || x.v; else if (x.v === 'ㅖ' && x.on !== 'ㅇ' && x.on !== 'ㄹ') x.v = 'ㅔ'; if (x.v === 'ㅢ' && x.on !== 'ㅇ') x.v = 'ㅣ'; }
    return X.map(({ on, v, co }) => ({ on, v, co }));
  }
  const PON = { ㄱ: 'g', ㄲ: 'kk', ㄴ: 'n', ㄷ: 'd', ㄸ: 'tt', ㄹ: 'r', ㅁ: 'm', ㅂ: 'b', ㅃ: 'pp', ㅅ: 's', ㅆ: 'ss', ㅇ: '', ㅈ: 'j', ㅉ: 'jj', ㅊ: 'ch', ㅋ: 'k', ㅌ: 't', ㅍ: 'p', ㅎ: 'h' }, PV = { ㅏ: 'a', ㅐ: 'e', ㅑ: 'y a', ㅒ: 'y e', ㅓ: 'eo', ㅔ: 'e', ㅕ: 'y eo', ㅖ: 'y e', ㅗ: 'o', ㅘ: 'w a', ㅙ: 'w e', ㅚ: 'w e', ㅛ: 'y o', ㅜ: 'u', ㅝ: 'w eo', ㅞ: 'w e', ㅟ: 'w i', ㅠ: 'y u', ㅡ: 'eu', ㅢ: 'eu i', ㅣ: 'i' }, PCO = { ㄱ: 'K', ㄴ: 'N', ㄷ: 'T', ㄹ: 'L', ㅁ: 'M', ㅂ: 'P', ㅇ: 'NG' };
  /** 소리 하나 → {pre: 음이 시작되기 앞의 소리들, body: 음이 시작되면서부터의 소리들} */
  function phones(x) { const v = PV[x.v].split(' '), on = PON[x.on]; const pre = on ? [on] : [], body = [...v]; if (!on && (v[0] === 'y' || v[0] === 'w')) pre.push(body.shift()); if (x.co) body.push(PCO[x.co]); return { pre: pre.map(p => 'ko/' + p), body: body.map(p => 'ko/' + p) }; }
  const spell = X => X.map(x => String.fromCharCode(0xAC00 + ON.indexOf(x.on) * 588 + VO.indexOf(x.v) * 28 + CO.indexOf(x.co))).join('');
  return { sound, phones, spell, cut };
})();
