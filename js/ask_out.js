/* 클로드 페이지 밖(GitHub 주소 등)에서 AI에게 부탁하는 화면: 글을 복사해 붙여 넣기, 각자의 API 키. 부르기와 키 보관은 ai.js.
   클로드 페이지에서는 아무것도 만들지 않는다. 요소는 모두 여기서 만들고, 겹쳐 뜨는 창은 .askbox */
(globalThis.SM ??= {}).askOut = !SM.ask.out ? null : (() => {
  const A = SM.app, U = SM.ui, AI = SM.ai, P = SM.store.pref, { $, el, txt, press, key } = U, bye = () => AI.err('cancelled');
  const way = () => P.get('ai.way', 'paste') === 'key' ? 'key' : 'paste', who = () => { const w = P.get('ai.who', 'gemini'); return AI.WHO[w] ? w : 'gemini'; }, model = w => { const M = AI.WHO[w].models, m = P.get('ai.model.' + w, ''); return M.find(x => x[0] === m) || M[0]; };
  const dim = t => el('p', 'st-dim', t), stat = () => { const p = el('p'); p.setAttribute('role', 'status'); return p; };

  /* ── 겹쳐 뜨는 창 ── */
  let open = null;
  function box(title, build, signal) {
    open?.(); const was = document.activeElement, v = el('div', 'askbox'), s = el('div', 'sheet'), h = el('h2', '', title); h.id = 'askh'; h.tabIndex = -1; s.setAttribute('role', 'dialog'); s.setAttribute('aria-modal', 'true'); s.setAttribute('aria-labelledby', 'askh'); s.append(h); v.append(s);
    return new Promise(done => {
      const end = r => { if (open !== quit) return; open = null; v.remove(); signal?.removeEventListener('abort', quit); was?.focus?.({ preventScroll: true }); done(r); }, quit = () => end(null); open = quit; signal?.addEventListener('abort', quit);
      v.onkeydown = e => { if (e.isComposing) return; if (e.key === 'Escape') quit(); else if (e.key === 'Tab') { const F = [...s.querySelectorAll('button,input,select,textarea,summary,a')].filter(x => !x.disabled && !x.closest('[hidden]')), i = F.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === F.length - 1) { e.preventDefault(); F.at(e.shiftKey ? -1 : 0).focus(); } } };
      build(s, end); document.body.append(v); h.focus({ preventScroll: true });
    });
  }
  const foot = (no, yes) => { const d = el('div', 'nmb'); d.append(no, yes); return d; };

  /* ── 복사해서 붙여넣기 ── */
  /* 답을 받으러 다른 앱에 다녀오는 동안 폰이 이 화면을 비울 수 있다. 무엇을 부탁하던 중인지 적어 두었다가 다시 열리면 같은 창을 띄운다 */
  const SPOT = 'song-app.asking', mark = o => { try { o ? sessionStorage.setItem(SPOT, JSON.stringify(o)) : sessionStorage.removeItem(SPOT); } catch {} };
  let back = null; try { back = JSON.parse(sessionStorage.getItem(SPOT)); } catch {} mark(null);
  function resume(step, H) { const b = back; if (!b || !A.song) return; back = null; if (b.step !== step || b.id !== A.song.id || Date.now() - b.at > 36e5) return; setTimeout(() => A.step === step && A.song?.id === b.id && H[b.again[0]]?.(...b.again.slice(1))); }
  async function paste(prompt, { signal, fits, keys, what = '답', again, note }) {
    U.busy(''); if (signal?.aborted) throw bye(); if (again) mark({ id: A.song.id, step: A.step, again, at: Date.now() });
    const r = await box('AI에게 부탁하기', (s, end) => {
      const m = stat(), full = el('textarea'), d = el('details'), into = el('textarea'); full.readOnly = true; full.rows = 6; full.value = prompt; full.setAttribute('aria-label', '보낼 글'); d.append(el('summary', '', '보낼 글 보기'), full);
      const copy = key('글 복사', () => (async () => navigator.clipboard.writeText(prompt))().then(() => { U.copied(copy); m.textContent = ''; }).catch(() => { d.open = true; full.focus(); full.select(); m.textContent = '아래 글을 길게 눌러 모두 복사해 주세요.'; }));
      into.rows = 4; into.placeholder = 'AI의 답'; into.id = 'askin'; into.setAttribute('aria-label', '받은 답');
      const use = () => { const t = into.value; if (!t.trim()) return m.textContent = '받은 답을 먼저 붙여 넣어 주세요.'; const r = AI.read(t, { fits, keys, prompt }); if (r !== undefined) return end(r); m.textContent = AI.mine(t, prompt) ? '부탁할 글이 그대로 붙었어요. AI가 보내 준 답을 복사해 붙여 주세요.' : `붙인 글에서 ${U.josa(what, '을', '를')} 찾지 못했어요. 답을 처음부터 끝까지 복사했는지 봐 주세요. AI가 다른 꼴로 답했다면 “JSON으로만 다시 답해 줘”라고 해 보세요.`; };
      into.onpaste = () => setTimeout(use); const P2 = key('붙여넣기', async () => { try { into.value = await navigator.clipboard.readText(); use(); } catch { into.focus(); m.textContent = '빈칸을 길게 눌러 붙여 넣어 주세요.'; } }); P2.hidden = !navigator.clipboard?.readText;
      if (note) s.append(el('p', 'chgd', note)); const go = key('이 답 쓰기', use, undefined, 'st-go'); s.append(el('b', '', '1. 글을 복사해 쓰시는 AI에 붙여 넣기'), copy, d, el('b', '', '2. 받은 답을 통째로 여기에 붙이기'), into, P2, m, foot(key('취소', () => end(null)), go));
    }, signal); mark(null); if (r === null) throw bye(); return r;
  }

  /* ── 각자의 API 키 ── */
  function keys(signal) {
    let w = who(); return box('내 API 키로 부탁하기', (s, end) => {
      const m = stat(), W3 = el('div', 'three'), sel = el('select'), into = el('input'), chk = el('input'), site = el('a'), about = dim(''), has = dim(''); W3.setAttribute('role', 'group'); W3.setAttribute('aria-label', '어느 AI에게 부탁할까요');
      into.type = 'password'; into.autocomplete = 'off'; into.spellcheck = false; into.id = 'askkey'; sel.id = 'askmodel'; chk.type = 'checkbox'; chk.id = 'askkeep'; site.target = '_blank'; site.rel = 'noopener noreferrer';
      const tabs = Object.keys(AI.WHO).map(k => { const b = key(AI.WHO[k].name, () => { w = k; into.value = ''; m.textContent = ''; show(); }, false); b.dataset.w = k; return b; }); W3.append(...tabs);
      const show = () => { const X = AI.WHO[w], on = AI.has(w); tabs.forEach(b => press(b, b.dataset.w === w)); sel.replaceChildren(...X.models.map(([id, n], i) => { const o = el('option', '', n + (i ? ', 더 저렴해요' : '')); o.value = id; o.selected = id === model(w)[0]; return o; })); site.href = X.site; site.textContent = `${X.place}에서 키 만들기`; about.textContent = w === 'gemini' ? '무료 한도 안에서 쓸 수 있어요. 무료로 쓰면 보낸 글을 구글이 제품을 고치는 데 써요. 결제를 켠 키는 요금이 나와요.' : `부탁할 때마다 ${X.name === '클로드' ? 'Anthropic' : 'OpenAI'}이 키 주인에게 요금을 청구해요. 클로드나 챗GPT 구독과는 따로예요.`.replace('OpenAI이', 'OpenAI가'); chk.checked = AI.stays(w); has.hidden = del.hidden = !on; has.textContent = AI.stays(w) ? '넣어 둔 키가 이 브라우저에 있어요.' : '넣어 둔 키가 이 화면에만 있어요.'; into.placeholder = on ? '바꿀 때만 새 키를 넣으세요' : '키를 붙여 넣으세요'; };
      const del = key('키 지우기', () => { AI.drop(w); into.value = ''; show(); panels(); m.textContent = '키를 지웠어요. 더 쓰지 않을 키는 만든 곳에서도 없애 주세요.'; });
      const ok = () => { const k = into.value.trim(), keep = chk.checked; if (!k && !AI.has(w)) return m.textContent = '키를 붙여 넣어 주세요.'; const bad = k && AI.wrong(w, k); if (bad) return m.textContent = bad; let kept = true; if (k) kept = AI.save(w, k, keep); else if (keep !== AI.stays(w)) kept = AI.move(w, keep); into.value = ''; P.set('ai.who', w); P.set('ai.model.' + w, sel.value); panels(); if (!kept) { show(); return m.textContent = '이 브라우저에 저장하지 못해서 이 화면에만 두었어요. 그대로 쓰시려면 한 번 더 눌러 주세요.'; } end(true); };
      into.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); ok(); } };
      const lk = el('label', 'fld', 'API 키'), lm = el('label', 'fld', '모델'), lc = el('label', 'check'); lk.append(into); lm.append(sel); lc.append(chk, el('span', '', '이 브라우저에 기억하기'));
      s.append(W3, about, lm, lk, site, lc, dim(`기억하지 않으면 화면을 닫거나 새로 고칠 때 지워져요. 기억하면 ${location.host} 주소를 함께 쓰는 다른 페이지도 이 키를 읽을 수 있어요.`), dim('키는 비밀번호처럼 다뤄 주세요. AI 회사들은 키를 웹페이지에 넣는 것을 권하지 않으니, 여기에만 쓸 키를 따로 만들고 쓸 금액을 작게 정해 두세요. 이 앱은 키를 고른 회사에만 보내요.'), has, del, m, foot(key('닫기', () => end(null)), key('저장하기', ok, undefined, 'st-go'))); show();
    }, signal);
  }
  async function direct(prompt, { signal, fits, keys: names, what = '답' }) {
    if (!AI.has(who())) { const t = $('busy').hidden ? '' : $('btext').textContent; U.busy(''); await keys(signal); if (signal?.aborted || !AI.has(who())) throw bye(); U.busy(t || 'AI가 답을 쓰고 있어요.'); }
    const w = who(), r = AI.read(await AI.call(w, model(w)[0], prompt, signal), { fits, keys: names, prompt }); if (r === undefined) throw Object.assign(new Error('unread'), { code: 'unread', why: `AI의 답에서 ${U.josa(what, '을', '를')} 읽지 못했어요. 다시 눌러 주세요.` }); return r;
  }

  /* ── 부탁하는 방법 고르기: 가사 화면과 두 버전 화면에 같은 것을 둔다 ── */
  const spots = []; const panels = () => spots.forEach(f => f());
  function panel(before) {
    const d = el('div', 'askway'), g = el('div', 'two'), t = dim(''), k = el('div', 'two'), pick = v => () => { P.set('ai.way', v); panels(); if (v === 'key' && !AI.has(who())) keys(); }, a = key('복사해서 붙여넣기', pick('paste'), false), b = key('내 API 키', pick('key'), false), put = key('키 넣기', () => keys()), del = key('키 지우기', () => { AI.drop(who()); panels(); });
    g.setAttribute('role', 'group'); g.setAttribute('aria-label', 'AI에게 부탁하는 방법'); g.append(a, b); k.append(put, del); d.append(el('b', '', 'AI에게 부탁하는 방법'), g, t, k); before.before(d);
    const f = () => { const v = way(), w = who(), on = AI.has(w); press(a, v === 'paste'); press(b, v === 'key'); k.hidden = v === 'paste'; txt(put, on ? '키 바꾸기' : '키 넣기'); del.hidden = !on; t.textContent = v === 'paste' ? '부탁할 글을 만들어 드려요. ChatGPT, 클로드, 제미나이처럼 쓰시는 AI에 붙여 넣고, 받은 답을 여기에 다시 붙이면 돼요. 녹음은 보내지 않아요.' : on ? `${AI.WHO[w].name}(${model(w)[1]})에게 바로 부탁해요. 요금은 키 주인에게 나오고, 맞지 않는 곳이 있으면 한 번 더 부탁해요. 녹음은 보내지 않아요. ${AI.stays(w) ? '키는 이 브라우저에 기억해 두었어요.' : '키는 이 화면에만 있고, 닫거나 새로 고치면 지워져요.'}` : '제미나이, 클로드, OpenAI 가운데 하나의 키를 넣으면 단추 한 번으로 돼요.'; }; spots.push(f); f();
  }

  /* 클로드 페이지를 두고 쓴 말을 여기에 맞게 바꾼다 */
  for (const b of document.querySelectorAll('#s-fix [data-go=ver],#vask')) txt(b, b.textContent.replace('클로드', 'AI'));
  for (const i of ['nomic', 'snomic']) { const p = $(i).querySelector('p'); p.textContent = p.textContent.replace('클로드 앱 안이라면', '다른 앱 안에서 열었다면'); }
  $('wuse').hidden = true; panel($('wuse')); panel($('vmake').querySelector('p')); $('vmake').querySelector('p').hidden = true; addEventListener('storage', panels);
  return { json: (p, o) => way() === 'paste' ? paste(p, o) : direct(p, o), resume, get way() { return way(); } };
})();
