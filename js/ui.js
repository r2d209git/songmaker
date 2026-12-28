/* 화면 부품: 버튼, 목록 줄, 바늘 계기, 숫자판, 릴, 표지. 모양은 studio.css, 값은 부르는 쪽이 정한다. */
(globalThis.SM ??= {}).ui = (() => {
  const $ = i => document.getElementById(i), $$ = (q, r = document) => [...r.querySelectorAll(q)];
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
  /** 버튼 글자는 안쪽 span에 있다 */
  const txt = (b, t) => { const s = b.querySelector(':scope>span') || b; if (s.textContent !== t) s.textContent = t; };
  const press = (b, on) => b.setAttribute('aria-pressed', !!on), say = (id, t) => { $(id).textContent = t; };
  const key = (t, f, on, cls = 'st-key') => { const b = el('button', cls); b.append(el('span', '', t)); if (on !== undefined) press(b, on); b.onclick = f; return b; };
  /** 목록 한 줄: 램프나 번호, 이름, 꼬리표 */
  function row({ id, no, name, tag, on, cls = '' }, f) { const b = el('button', 'st-row ' + (no ? 'v ' : '') + cls); b.append(no ? el('span', 'no', no) : el('span', 'st-lamp'), el('b', '', name), el('small', '', tag || '')); if (id !== undefined) b.dataset.id = id; if (on !== undefined) press(b, on); b.onclick = f; return b; }
  let bt = 0, hushed = null; /* hush(f): 뒤에서 일하는 동안 진행 글을 화면 대신 f로 보낸다 */ const hush = f => { hushed = f; }, busy = (t, v) => hushed ? hushed(t, v) : show(t, v), show = (t, v) => { clearTimeout(bt); $('busy').hidden = !t; if (t) { $('busy').style.bottom = `${Math.max(0, innerHeight - (document.querySelector('section:not([hidden])>.st-dock')?.getBoundingClientRect().top ?? innerHeight))}px`; $('btext').textContent = t; $('bbar').hidden = false; v === undefined ? $('bbar').removeAttribute('value') : $('bbar').value = v; } };
  function fail(e, t) { console.error(e); if (hushed) return hushed(t); busy(t); $('bbar').hidden = true; bt = setTimeout(() => busy(''), 5000); }
  const pol = (r, d) => { const a = (d - 90) * Math.PI / 180; return `${(170 + r * Math.cos(a)).toFixed(1)} ${(246 + r * Math.sin(a)).toFixed(1)}`; }, arc = (r, a, b) => `M${pol(r, a)}A${r} ${r} 0 0 1 ${pol(r, b)}`;
  /** 바늘 계기. set(0~1)로 크기를 주면 바늘이 천천히 따라간다 */
  function meter(host) {
    const d = el('div'); d.innerHTML = `<div class="st-meter"><svg viewBox="0 0 340 210" role="img" aria-label="소리 크기 바늘 계기"><path d="${arc(178, -44, 16)}" fill="none" stroke="#1b1a17" stroke-width="2.4"/><path d="${arc(182, 16, 44)}" fill="none" stroke="#a81c12" stroke-width="9"/>${Array.from({ length: 23 }, (_, i) => { const d = -44 + i * 4, big = i % 5 === 0; return d > 16 && !big ? '' : `<path d="M${pol(178, d)}L${pol(big ? 193 : 186, d)}" stroke="${d > 16 ? '#a81c12' : '#1b1a17'}" stroke-width="${big ? 2.4 : 1.2}"/>`; }).join('')}<g font-size="15" font-weight="600" text-anchor="middle" fill="#1b1a17"><text x="64" y="138">작아요</text><text x="166" y="42">알맞아요</text><text x="276" y="138" fill="#8f150d">너무 커요</text></g><g class="st-needle" style="transform:rotate(-46deg)"><path d="M173.5 246V62" stroke="#0004" stroke-width="3"/><path d="M168.9 246L169.6 56h.8L171.1 246z" fill="#0e0d0b"/></g><path d="M118 210c12-22 30-32 52-32s40 10 52 32z" fill="#131412"/><path d="M118 210c12-22 30-32 52-32s40 10 52 32" fill="none" stroke="#ffffff30"/><circle cx="170" cy="197" r="5" fill="#2e2f2c" stroke="#000"/><path d="M166.5 199.5l7-5" stroke="#000" stroke-width="1.4"/></svg></div>`;
    host.prepend(d.firstChild); const n = host.querySelector('.st-needle'); let v = 0, want = 0, last = 0, raf = 0;
    const step = now => { const dt = Math.min(.05, (now - last) / 1000); last = now; v += (want - v) * Math.min(1, dt / .11); want *= Math.exp(-dt / .25); n.style.transform = `rotate(${(-46 + v * 90).toFixed(1)}deg)`; raf = v > .004 || want > .004 ? requestAnimationFrame(step) : 0; };
    /* 소리 크기(최고값 0~1)를 귀가 느끼는 만큼으로: -40 dB는 0, -3 dB는 1 */
    return { set(p) { const x = Math.max(0, Math.min(1.05, (20 * Math.log10(p + 1e-5) + 40) / 37)); want = Math.max(want, x); if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); } } };
  }
  const digits = (box, s) => { s = String(s); if (box.children.length !== s.length) box.replaceChildren(...[...s].map(() => el('i'))); [...s].forEach((c, i) => { if (box.children[i].textContent !== c) box.children[i].textContent = c; }); };
  const clock = t => { t = Math.max(0, Math.floor(t)); return `${Math.floor(t / 60)}${String(t % 60).padStart(2, '0')}`; }, mmss = t => { t = Math.max(0, Math.round(t)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
  function reels(host) { host.replaceChildren(...[.9, 0, .62].map(f => { if (!f) return el('span', 'st-count'); const r = el('div', 'st-reel'); r.style.setProperty('--full', f); r.append(el('span', 'p'), el('span', 'r')); return r; })); const c = host.querySelector('.st-count'); digits(c, '000'); return { on(v) { host.classList.toggle('turn', v); }, time(t) { digits(c, clock(t)); } }; }
  /** 녹음 파형: 테이프에 남는 자국 */
  function wave(host) { host.innerHTML = '<svg viewBox="0 0 360 66" preserveAspectRatio="none" aria-hidden="true"><path d=""/></svg>'; const p = host.querySelector('path'); let L = [], pk = 0, c = 0; return { push(v) { pk = Math.max(pk, v); if (++c % 2) return; L.push(Math.max(.04, Math.min(1, pk * 1.6))); pk = 0; if (L.length > 71) L.shift(); p.setAttribute('d', L.map((v, i) => `M${4 + i * 5} ${(33 - v * 31).toFixed(1)}V${(33 + v * 31).toFixed(1)}`).join('')); }, clear() { L = []; pk = 0; p.setAttribute('d', Array.from({ length: 71 }, (_, i) => `M${4 + i * 5} 32V34`).join('')); } }; }
  /* 표지: 띠 색, 글자 색. 사진은 악기 세트를 따른다 */
  const COL = [['#d9cfb8', '#1b1a17'], ['#7b1d16', '#f4e9d6'], ['#c1923f', '#1b1a17'], ['#1f3f43', '#f2ead9'], ['#262624', '#f0c983']], PIC = { city: 'lamp', rnb: 'mic', drive: 'keys', neon: 'lamp', dawn: 'deck', slow808: 'blind', ballad: 'keys', acoustic: 'blind', synth: 'deck', lofi: 'deck', garage: 'deck', rooftop: 'lamp', sunday: 'keys', neonpop: 'mic', club: 'lamp', beach: 'blind', lasttrain: 'mic' };
  const pic = set => `url(img/${PIC[set] || SM.sets[set]?.photo || 'keys'}.webp)`, hash = s => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  /** 이웃한 음반의 색이 겹치지 않게 고른다 */
  const colors = list => { const o = []; list.forEach((s, i) => { let c = hash(s.id) % 5; if (i && c === o[i - 1]) c = (c + 1) % 5; o.push(c); }); return o; };
  function cover(s, c, small) { const v = el('span', 'st-cover'); v.style.cssText = `--c:${COL[c][0]};--t:${COL[c][1]}`; v.style.setProperty('--p', pic(s.set)); v.append(el('b', '', s.name)); if (small) v.append(el('small', '', small)); v.append(el('i')); return v; }
  /** 곡의 표지를 앨범 표지와 같은 모양으로: album_pack의 cover가 그린다 */
  const art = (s, c) => ({ name: s.name, artist: '', cover: { pic: PIC[s.set] || SM.sets[s.set]?.photo || 'keys', c } });
  function disc(d, s, c) { d.style.cssText = `--c:${COL[c][0]};--t:${COL[c][1]}`; const e = d.querySelector('em'), u = d.querySelector('u'); if (e) e.textContent = s.name; if (u) u.textContent = SM.sets[s.set]?.genre || ''; return d; }
  /** 받침에 맞는 조사를 붙인다. 'ㄹ' 받침 뒤에는 '로'를 쓴다 */
  const josa = (w, yes, no) => { const c = w.charCodeAt(w.length - 1) - 0xac00, j = c >= 0 && c < 11172 ? c % 28 : 0; return w + (j && !(j === 8 && no === '로') ? yes : no); };
  /** 따옴표로 묶은 이름과 조사: ‘첫눈’을 */
  const named = (w, yes = '', no = '') => `‘${w}’` + (yes ? josa(w, yes, no).slice(w.length) : '');
  /** 큰 제목(곡, 앨범): 누르면 그 자리에서 고친다. 빈칸이면 바꾸지 않는다. put(새 이름)이 저장한다 */
  function title(h, what, name, put, live = () => true) {
    if (h.querySelector('input')) return; const b = el('button', 'tname'); b.append(el('span', '', name), el('i')); b.lastChild.setAttribute('aria-hidden', 'true'); b.setAttribute('aria-label', `${what} ${name}, 눌러서 바꾸기`); h.replaceChildren(b);
    b.onclick = () => { const f = el('div', 'tedit'), i = el('input'), k = key('바꾸기', () => done(true)); let over = false; i.maxLength = 40; i.autocomplete = 'off'; i.value = name; i.enterKeyHint = 'done'; i.setAttribute('aria-label', what);
      const done = ok => { if (over) return; over = true; h.replaceChildren(); if (!live()) return; const n = clean(i.value), go = ok && n && n !== name; title(h, what, go ? n : name, put, live); if (go) put(n); };
      i.onkeydown = e => { if (e.isComposing) return; if (e.key === 'Escape') done(false); else if (e.key === 'Enter') { e.preventDefault(); done(true); } }; i.onblur = () => done(true); k.onpointerdown = e => e.preventDefault(); f.append(i, k); h.replaceChildren(f); i.focus(); i.select(); };
  }
  const clean = t => String(t).replace(/\s+/g, ' ').trim().slice(0, 40);
  /** 지우기: 첫 번은 무엇이 사라지는지 line에 알리고, 8초 안에 한 번 더 누르면 지운다. 돌려주는 함수는 처음 모양으로 되돌린다 */
  function twice(b, line, warn, f) { const was = b.textContent; let t = 0, on = false, w = '', n = 0; const off = () => { n++; if (!on) return; on = false; clearTimeout(t); txt(b, was); b.classList.remove('sure'); if ($(line).textContent === w) say(line, ''); };
    b.onclick = async () => { if (on) { off(); return f(); } const m = ++n; w = await warn(); if (m !== n || !w) return; on = true; say(line, w); txt(b, '정말 지우기'); b.classList.add('sure'); t = setTimeout(off, 8000); }; return off; }
  /** 복사 단추: 잠깐 '복사했어요'가 되었다가 돌아온다 */
  const copied = b => { const was = b.dataset.was ??= b.textContent; txt(b, '복사했어요'); setTimeout(() => txt(b, was), 2500); };
  /** 파일을 받기 전에 이름을 보여 주고 고치게 한다. 고른 이름을 주고, 취소하면 null.
      클로드의 저장 창에서 바꾼 이름은 화면이 알 수 없어서(downloads.save는 이름을 돌려주지 않음) 여기서 먼저 맞춘다 */
  let asking = null; function askName({ what, name, tell, file }) {
    asking?.(null); const box = $('named'), i = $('nmi'), was = document.activeElement; say('nml', what); say('nmt', tell); i.value = name; const show = () => { const n = clean(i.value); say('nmf', n ? file(n) : ''); $('nmo').disabled = !n; }; show(); box.hidden = false; $('nmo').focus({ preventScroll: true });
    return new Promise(r => { const end = v => { asking = null; box.hidden = true; box.onclick = box.onkeydown = null; was?.focus?.({ preventScroll: true }); r(v); }; asking = end; i.oninput = show; $('nmc').onclick = () => end(null); $('nmo').onclick = () => { const n = clean(i.value); if (n) end(n); };
      box.onclick = e => { if (e.target === box) end(null); }; box.onkeydown = e => { if (e.isComposing) return; if (e.key === 'Escape') end(null); else if (e.key === 'Enter' && e.target === i) { e.preventDefault(); $('nmo').click(); } else if (e.key === 'Tab') { const F = [i, $('nmc'), $('nmo')], j = F.indexOf(document.activeElement) + (e.shiftKey ? -1 : 1); if (j < 0 || j > 2) { e.preventDefault(); F[(j + 3) % 3].focus(); } } }; });
  }
  const shut = () => asking?.(null);
  return { josa, named, title, clean, twice, copied, askName, shut, $, $$, el, txt, press, say, key, row, busy, show, hush, fail, meter, digits, clock, mmss, reels, wave, pic, colors, cover, art, disc, COL };
})();
