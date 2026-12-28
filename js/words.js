/* 가사: 멜로디를 부를 줄로 나누고, 글자 수를 세고, 글자를 음에 얹는다. 클로드에게 보낼 글도 여기서 쓴다. 소리와 화면은 모른다. */
(globalThis.SM ??= {}).words = (() => {
  const PART = { v1: '1절', pre: '중간', c1: '후렴', v2: '2절', c2: '마지막 후렴' };
  /** 여덟 마디 멜로디를 부르기 좋은 줄로: 쉬는 틈이 길고 두 마디에 가까운 곳에서 끊는다 */
  function split(N) {
    const n = N.length; if (!n) return []; const cost = [0], from = [0], end = i => N[i].s + N[i].l;
    for (let j = 1; j <= n; j++) { cost[j] = 1e9; for (let i = Math.max(0, j - 16); i < j; i++) { const c = j - i, len = (j < n ? N[j].s : Math.max(end(j - 1), Math.ceil(end(j - 1) / 32) * 32)) - (i ? N[i].s : 0), gap = j < n ? N[j].s - end(j - 1) : 9, hold = N[j - 1].l; let z = Math.abs(len - 32) / 11 + (c < 4 ? (4 - c) * 1.2 : 0) + (c > 13 ? (c - 13) * .9 : 0); if (j < n) z += 1.6 - Math.min(1.6, gap * .35 + Math.max(0, hold - 3) * .18) + (N[j].s % 16 === 0 || N[j].s % 16 >= 13 ? 0 : .4); if (cost[i] + z < cost[j]) { cost[j] = cost[i] + z; from[j] = i; } } }
    const o = []; for (let j = n; j > 0; j = from[j]) o.unshift(N.slice(from[j], j)); return o;
  }
  /** 곡 전체의 부를 줄. 후렴은 두 번 나와도 가사는 한 벌(c1)을 함께 쓴다 */
  function lines(arr) {
    return arr.mel.flatMap(m => split(m.notes).map((N, i) => ({ key: `${m.id}:${i}`, text: `${/^c[23]$/.test(m.id) ? 'c1' : m.id}:${i}`, part: m.id, name: m.name || PART[m.id], i, notes: N.map(n => ({ ...n, s: n.s + m.s })), s: m.s + N[0].s, e: m.s + N.at(-1).s + N.at(-1).l })));
  }
  const vowels = w => Math.max(1, (w.toLowerCase().replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, m => m.length > 1 && /ed$/.test(m) ? m : m[0]).replace(/^y/, '').match(/[aeiouy]{1,2}/g) || []).length);
  /** 글자로 나누기. 한글은 한 자가 한 글자, 영어 낱말은 모음 덩어리로 어림한다 */
  function syl(t) {
    const o = []; let gap = false; for (const m of String(t || '').matchAll(/([가-힣ㄱ-ㅎㅏ-ㅣ])|([A-Za-z][A-Za-z']*)|(\d)|(\s+)|(.)/gu)) {
      if (m[4]) { gap = true; continue; } if (m[5]) continue;
      if (m[2]) { const w = m[2], k = vowels(w), z = Math.ceil(w.length / k); for (let i = 0; i < k; i++) o.push({ t: w.slice(i * z, i === k - 1 ? undefined : (i + 1) * z), sp: gap && !i, open: true }); } else { const c = (m[1] || m[3]), u = c.charCodeAt(0); o.push({ t: c, sp: gap, open: !(u >= 0xAC00 && u <= 0xD7A3) || (u - 0xAC00) % 28 === 0 }); } gap = false;
    } return o;
  }
  /** 글자를 음에 얹는다. 글자가 적으면 이어지는 음을 묶어 끌고, 많으면 긴 음을 나눈다 */
  function fit(notes, text) {
    const S = syl(text), U = notes.map(n => ({ s: n.s, l: n.l, p: n.p, more: [] })); if (!S.length) return U.map(u => ({ ...u, t: '' }));
    while (U.length > S.length) { let b = 1, bs = 1e9; for (let i = 1; i < U.length; i++) { const a = U[i - 1], n = U[i], gap = n.s - a.s - a.l, pl = a.more.at(-1)?.p ?? a.p, z = gap * 3 + Math.abs(n.p - pl) * .5 + n.l * .4 + a.more.length * 2 - (i > U.length * .6 ? .6 : 0); if (z < bs) { bs = z; b = i; } } const a = U[b - 1], n = U[b]; a.more.push({ s: n.s, l: n.l, p: n.p }, ...n.more); a.l = n.s + n.l - a.s; U.splice(b, 1); }
    while (U.length < S.length) { let b = 0; U.forEach((u, i) => { if (u.l > U[b].l) b = i; }); const u = U[b], h = u.l / 2; U.splice(b + 1, 0, { s: u.s + h, l: h, p: u.p, more: [] }); u.l = h; }
    return U.map((u, i) => ({ ...u, t: S[i].t, sp: S[i].sp }));
  }
  /** 줄이 바라는 모양: 글자 수, 쉬는 자리로 나눈 묶음, 길게 끄는 글자 */
  function shape(notes) { const g = [0]; notes.forEach((n, i) => { g[g.length - 1]++; const nx = notes[i + 1]; if (nx && nx.s - n.s - n.l >= 2) g.push(0); }); return { n: notes.length, groups: g, long: notes.map((n, i) => n.l >= 5 || i === notes.length - 1 && n.l >= 4 ? i + 1 : 0).filter(Boolean) }; }

  const clean = s => String(s ?? '').replace(/[\r\n]+/g, ' ').slice(0, 200);
  function askIdeas(idea, song, L) {
    const S = SM.sets[song.set], c = L.find(l => l.part === 'c1') || L[0], n = c ? c.notes.length : 8;
    return `너는 한국 대중가요 작사가야. 아래 아이디어 한 줄을 노래로 쓸 수 있게 서로 다른 방향 세 가지로 구체화해 줘.

아이디어: "${clean(idea)}"
곡: ${S.genre}, 빠르기 ${Math.round(song.bpm)}, ${song.key.mode === 'maj' ? '밝은' : '아련한'} 느낌

방향마다 정할 것
- title: 노래 제목. 12자 안쪽
- theme: 무엇을 노래하는지 한 문장
- scene: 눈에 보이는 장면 한 문장. 장소, 시간, 물건이 들어가게
- speaker: 누가 누구에게 말하는지 한 문장
- hook: 후렴에서 되풀이할 한마디. 한글로만, 띄어쓰기를 빼고 ${Math.max(3, Math.min(n, 5))}~${n}글자. 소리 내어 부르기 쉽게

흔한 말(별빛, 영원히, 너와 나 같은 말)에 기대지 말고, 아이디어에 있는 구체적인 것에서 시작해. 아이디어에 없는 실제 사람의 이름이나 사연은 지어내지 마.

아래 JSON만 답해: [{"title":"","theme":"","scene":"","speaker":"","hook":""},{...},{...}]`;
  }
  const row = (k, l, name) => { const s = shape(l.notes); return `${k} (${name}): ${s.n}글자${s.groups.length > 1 ? ` = ${s.groups.join('+')}` : ''}${s.long.length ? `, 길게 끄는 글자 ${s.long.join(', ')}번째` : ''}`; };
  /** plan: 고른 방향, need: 새로 쓸 줄, keep: {줄: 글} 그대로 둘 줄 */
  function askLyrics(plan, idea, song, L, need, keep, wrong) {
    const S = SM.sets[song.set], uniq = L.filter(l => l.key === l.text), first = uniq.find(l => l.part === 'c1');
    return `너는 한국 대중가요 작사가야. 정해진 멜로디에 붙일 가사를 써 줘.

아이디어: "${clean(idea)}"
제목: ${clean(plan.title)}
주제: ${clean(plan.theme)}
장면: ${clean(plan.scene)}
말하는 사람: ${clean(plan.speaker)}
후렴의 한마디: ${clean(plan.hook)}
곡: ${S.genre}, 빠르기 ${Math.round(song.bpm)}

전체 줄과 글자 수 (띄어쓰기와 문장 부호는 세지 않아. 한 음에 한 글자야. "4+5"는 네 글자 뒤에 숨 쉬는 틈이 있다는 뜻이야)
${uniq.map(l => row(l.key, l, l.name) + (keep[l.key] ? `  [그대로 둘 줄] ${clean(keep[l.key])}` : '')).join('\n')}

새로 쓸 줄: ${need.join(', ')}
${wrong ? `\n방금 쓴 줄 가운데 글자 수가 틀린 줄이야. 뜻은 살리고 글자 수를 꼭 맞춰 다시 써 줘.\n${wrong.map(w => `${w.key}: "${clean(w.text)}"는 ${w.has}글자인데 ${w.want}글자여야 해`).join('\n')}\n` : ''}
규칙
- 글자 수를 정확히 맞춰. 쓰고 나서 한 글자씩 세어 확인해.
- 한글로만 써. 숫자와 영어는 쓰지 마.
- 숨 쉬는 틈에서 낱말이 갈라지지 않게 해.
- 길게 끄는 글자는 되도록 받침이 없게 해.
${first ? `- 후렴 첫 줄(${first.key})이나 마지막 줄에 '후렴의 한마디'가 들어가게 해.\n` : ''}- 1절은 장면을 보여 주고, 2절은 시간이나 마음이 한 걸음 나아가게 해. 후렴은 마음을 바로 말해.
- 사람이 실제로 하는 말처럼 써. 뜻이 통하지 않는 멋 부린 말은 쓰지 마. 있는 노래의 가사를 가져오지 마.
- '그대로 둘 줄'은 고치지 말고, 앞뒤가 이어지게 나머지를 써.

아래 JSON만 답해. 열쇠는 줄 이름이야: {${need.slice(0, 2).map(k => `"${k}":"가사"`).join(',')}${need.length > 2 ? ',...' : ''}}`;
  }
  return { lines, split, syl, fit, shape, askIdeas, askLyrics, PART };
})();
