/* 화면: 앨범 상자, 곡 고르기, 제목과 표지, 열린 앨범. 소리와 저장은 album.js, 파일은 album_pack.js가 맡는다. */
{
  const A = SM.app, B = SM.album, P = SM.albumPack, U = SM.ui, DB = SM.store, K = SM.pack, { $, $$, el, txt, press, say, key, row, busy, fail } = U;
  let al = null, L = [], sel = 0, panel = '', job = false, pickd = null;
  /** 표지: 띠 색과 글자, 사진 */
  function sleeve(a, small) { const v = el('span', 'st-cover'), [c, t] = U.COL[a.cover.c]; v.style.cssText = `--c:${c};--t:${t}`; v.style.setProperty('--p', a.cover.photo ? `url("${a.cover.photo}")` : `url(img/${a.cover.pic}.webp)`); v.append(el('b', '', a.name)); if (small) v.append(el('small', '', small)); v.append(el('i')); return v; }
  const tint = (d, a) => { const [c, t] = U.COL[a.cover.c]; d.style.cssText = `--c:${c};--t:${t}`; return d; };
  const total = X => X.reduce((s, x) => s + B.facts(x).len, 0);
  const keep = async a => { if (!await B.save(a)) fail(new Error('album'), '이 브라우저에 앨범을 저장하지 못했어요. 화면을 닫으면 사라질 수 있어요.'); };

  /* ── 내 음반: 앨범과 곡 ── */
  const kind = () => DB.pref.get('kind', 'song'), songHome = A.screens.home.draw; let at = null, no = 0;
  A.screens.home.draw = async () => {
    const n = ++no; $('s-home').dataset.kind = 'song'; songHome(); const [X, S] = await Promise.all([B.all(), DB.songs.all()]); if (n !== no || A.step !== 'home') return;
    $('hkind').hidden = !X.length && !S.length; const k = X.length || S.length ? kind() : 'song'; $('s-home').dataset.kind = k; $$('#hkind button').forEach(b => press(b, b.dataset.k === k)); if (k === 'album') shelf(X, S.filter(s => s.notes?.length));
  };
  $$('#hkind button').forEach(b => b.onclick = () => { DB.pref.set('kind', b.dataset.k); A.screens.home.draw(); });
  function shelf(X, S) {
    const box = $('shelf'), W = () => Math.min(360, box.clientWidth * .86), open = () => Math.round(Math.min(250, W() - 6)); if (!X.some(a => a.id === at)) at = X[0]?.id ?? null; $('anone').hidden = !!X.length; say('anonet', S.length ? '마음에 드는 곡을 골라 한 장으로 묶어 보세요. 곡은 지금 그대로 남아요.' : '먼저 곡을 만들면 여기에서 앨범으로 묶을 수 있어요.'); $('aopen').hidden = !X.length; $('anew').className = X.length ? 'st-key' : 'st-go'; $('anew').disabled = !S.length;
    const live = new Set(S.map(s => s.id)), place = () => { let y = 0; [...box.children].forEach((b, i) => { const on = X[i].id === at; b.style.top = y + 'px'; press(b, on); y += on && i < X.length - 1 ? open() : i < X.length - 1 ? 56 : Math.round(W()) + 4; }); box.style.height = y + 'px'; };
    box.replaceChildren(...X.map((a, i) => { const b = el('button', 'st-sleeve'), d = el('span', 'st-disc'), n = a.songs.filter(id => live.has(id)).length; d.append(el('span')); b.style.zIndex = i; b.append(tint(d, a), sleeve(a, `${n}곡`)); b.setAttribute('aria-label', `${a.name}, ${n}곡, 한 번 더 누르면 열려요`); b.onclick = () => { if (at === a.id) return openAlbum(a.id); at = a.id; place(); }; return b; })); place(); shelf.place = place;
  }
  addEventListener('resize', () => { if (A.step === 'home' && kind() === 'album') shelf.place?.(); });
  $('aopen').onclick = () => at && openAlbum(at); $('anew').onclick = () => startPick(null);
  async function openAlbum(id, to = 'album') { al = await B.get(id); if (!al) return A.go('home'); at = id; sel = 0; panel = ''; DB.pref.set('album', id); A.go(to); }

  /* ── 곡 고르기 ── */
  function startPick(to, first) { pickd = { to, ids: first ? [first] : [] }; A.go('apick'); }
  async function drawPick() {
    if (!pickd) return A.go('home'); const S = (await DB.songs.all()).filter(s => s.notes?.length && !pickd.to?.songs.includes(s.id)).sort((a, b) => b.at - a.at); if (A.step !== 'apick') return;
    say('kh', pickd.to ? `${U.named(pickd.to.name)}에 넣을 곡` : '앨범에 넣을 곡'); say('klead', S.length ? '누른 순서대로 실려요. 순서는 나중에도 바꿀 수 있어요.' : '더 넣을 곡이 없어요. 새 곡을 만들면 여기에 나와요.');
    const rows = new Map(), paint = () => { const n = pickd.ids.length; for (const [id, b] of rows) { const i = pickd.ids.indexOf(id); press(b, i >= 0); b.firstChild.textContent = i >= 0 ? i + 1 : ''; } txt($('kdone'), n ? `${n}곡 넣기` : '곡을 골라 주세요'); $('kdone').disabled = !n; const w = S.some(s => pickd.ids.includes(s.id) && B.facts(s).kind); say('knote', w ? '부르지 않은 줄은 멜로디 악기가 대신 나와요. 나중에 노래를 부르면 앨범에도 저절로 들어가요.' : ''); };
    $('klist').replaceChildren(...S.map(s => { const f = B.facts(s), b = row({ no: ' ', name: s.name, tag: [f.kind, U.mmss(f.len)].filter(Boolean).join(', '), on: false }, () => { const i = pickd.ids.indexOf(s.id); i >= 0 ? pickd.ids.splice(i, 1) : pickd.ids.push(s.id); paint(); }); rows.set(s.id, b); return b; })); $('klist').hidden = !S.length; paint();
  }
  $('kback').onclick = () => pickd?.to ? openAlbum(pickd.to.id) : A.go('home');
  $('kdone').onclick = async () => { const { to, ids } = pickd; if (!ids.length) return; if (to) { al = await B.get(to.id) || to; al.songs.push(...ids.filter(i => !al.songs.includes(i))); await keep(al); pickd = null; return openAlbum(al.id); } al = B.isNew((await B.all()).length); al.songs = ids; await keep(al); pickd = null; DB.pref.set('kind', 'album'); await openAlbum(al.id, 'acover'); };

  /* ── 제목과 표지 ── */
  function drawCover() {
    if (!al) return A.go('home'); const show = () => $('cprev').replaceChildren(sleeve(al, al.artist)); show(); $('ctitle').value = al.name; $('cartist').value = al.artist; say('cmsg', '');
    const pics = () => { $('cpics').replaceChildren(...B.PICS.map(([p, n]) => { const b = el('button', 'pic'); b.style.backgroundImage = `url(img/${p}.webp)`; b.setAttribute('aria-label', n); press(b, !al.cover.photo && al.cover.pic === p); b.onclick = () => { al.cover = { pic: p, c: al.cover.c }; done(); }; return b; }));
      $('ccols').replaceChildren(...U.COL.map(([c, t], i) => { const b = el('button', 'col', '가'); b.style.cssText = `background:${c};color:${t}`; b.setAttribute('aria-label', `띠 색 ${i + 1}번`); press(b, al.cover.c === i); b.onclick = () => { al.cover.c = i; done(); }; return b; })); }, done = () => { show(); pics(); keep(al); }; pics(); drawCover.show = show; drawCover.done = done;
  }
  $('ctitle').oninput = e => { const n = U.clean(e.target.value); if (n) al.name = n; drawCover.show(); }; $('cartist').oninput = e => { al.artist = e.target.value.trim(); drawCover.show(); };
  $('ctitle').onchange = $('cartist').onchange = () => { $('ctitle').value = al.name; DB.pref.set('artist', al.artist); keep(al); };
  $('cphoto').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; const a = al; say('cmsg', ''); try { const p = await P.photo(f); a.cover = { ...a.cover, photo: p }; if (al === a && A.step === 'acover') drawCover.done(); else keep(a); } catch (r) { console.error(r); say('cmsg', '이 사진은 읽을 수 없어요. JPG나 PNG 사진으로 골라 주세요.'); } };
  $('cdone').onclick = async () => { await keep(al); A.go('album'); };

  /* ── 열린 앨범 ── */
  const mine = () => B.state.al?.id === al?.id;
  async function drawAlbum() {
    if (!al) { const a = await B.get(DB.pref.get('album', '')); if (A.step !== 'album') return; if (!a) return A.go('home'); al = a; at = a.id; } const a = al, X = await B.songs(a); if (A.step !== 'album' || al !== a) return; L = X; if (mine()) B.refresh(L); sel = Math.max(0, Math.min(sel, L.length - 1));
    tint($('adisc'), al); $('adisc').querySelector('em').textContent = al.name; $('adisc').querySelector('u').textContent = `한 면 ${L.length}곡`; $('asleeve').replaceChildren(sleeve(al)); titled(); say('ainfo', [al.artist, `${L.length}곡`, L.length && U.mmss(total(L))].filter(Boolean).join(', '));
    const some = L.filter(s => B.facts(s).kind).length; say('anote', !L.length ? '아직 담긴 곡이 없어요. 곡을 골라 넣어 주세요.' : some ? '연주곡이나 부른 줄이 적힌 곡은 아직 부르지 않은 줄을 멜로디 악기가 대신해요. 노래를 부르면 앨범에도 저절로 들어가요.' : ''); $('aplay').disabled = $('aexp').disabled = $('asort').disabled = !L.length; if (!L.length) panel = '';
    $('atracks').replaceChildren(...L.map((s, i) => { const f = B.facts(s), b = row({ id: s.id, name: s.name, tag: [f.kind, U.mmss(f.len)].filter(Boolean).join(', '), on: false }, () => { if (panel === 'sort') { sel = i; head(); return; } sel = i; if (mine() && B.state.on && B.state.i === i && !B.state.wait) return; say('amsg', ''); B.play(al, L, i); }); return b; }), addRow()); panels(); head();
  }
  /** 앨범 제목도 곡 제목처럼 눌러서 그 자리에서 고친다 */
  const rename = async n => { if (n === al.name) return; al.name = n; await keep(al); if (A.step === 'album') await drawAlbum(); }, titled = () => { const a = al; U.title($('aname'), '앨범 제목', a.name, rename, () => al === a); };
  const addRow = () => { const b = row({ name: '곡 더 넣기', tag: '' }, () => startPick(al)); b.classList.add('plus'); return b; };
  function panels() { press($('asort'), panel === 'sort'); press($('aexp'), panel === 'exp'); $('asortp').hidden = panel !== 'sort'; $('aexpp').hidden = panel !== 'exp'; if (panel === 'exp') { const n = P.parts(L).length; $('awavs').replaceChildren(...Array.from({ length: n }, (_, i) => key(n > 1 ? `WAV로 받기 (${i + 1}/${n})` : 'WAV로 받기', () => out('wav', i)))); } }
  function head(w, x) {
    if (A.step !== 'album' || !al) return; const s = B.state, m = mine(), on = m && s.on, cur = panel === 'sort' ? sel : m && (s.on || B.time) ? s.i : sel;
    $$('#atracks .st-row:not(.plus)').forEach((b, i) => { press(b, i === cur); const f = B.facts(L[i]), t = on && s.wait && i === s.i ? `소리 만드는 중 ${Math.round((s.v || 0) * 100)}%` : [f.kind, U.mmss(f.len)].filter(Boolean).join(', '); if (b.lastChild.textContent !== t) b.lastChild.textContent = t; });
    txt($('aplay'), on ? '멈추기' : m && B.time > 1 ? '이어서 듣기' : '듣기'); $('adisc').classList.toggle('turn', !!on && !s.wait); $('aseek').hidden = !(m && s.dur && (B.time || on) && !s.wait); if (!$('aseek').hidden && !head.hold) { $('apos').max = Math.round(s.dur); $('apos').value = B.time; say('atime', `${U.mmss(B.time)} / ${U.mmss(s.dur)}`); }
    $$('#asortp [data-m]').forEach(b => b.disabled = b.dataset.m === 'up' ? sel <= 0 : b.dataset.m === 'down' ? sel >= L.length - 1 : !L.length); if (panel === 'sort') say('asel', L[sel] ? `${sel + 1}번 ‘${L[sel].name}’` : '');
    if (w === 'fail') say('amsg', x?.message === 'sounds' ? '악기 소리를 받지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.' : '이 곡의 소리를 만들지 못했어요. 다른 앱을 닫고 다시 눌러 주세요.'); else if (w === 'again') say('amsg', '소리가 준비됐어요. 듣기를 한 번 더 눌러 주세요.'); else if (on && s.wait) say('amsg', '처음 듣는 곡은 노래와 반주를 섞는 데 시간이 걸려요. 화면을 켜 두세요.'); else if (w === 'ahead') say('amsg', x && x[1] < 1 ? `다음에 나올 ${x[0] + 1}번 곡을 미리 만들고 있어요. ${Math.round(x[1] * 100)}%` : ''); else if (w === 'state' || w === 'end') say('amsg', '');
  }
  B.listen(head);
  $('aplay').onclick = () => { say('amsg', ''); mine() && B.state.on ? B.pause() : B.play(al, L, mine() && B.time ? undefined : sel); };
  $('apos').oninput = e => { head.hold = true; say('atime', `${U.mmss(e.target.value)} / ${U.mmss(B.state.dur)}`); }; $('apos').onchange = e => { head.hold = false; B.seek(+e.target.value); };
  $('asort').onclick = () => { panel = panel === 'sort' ? '' : 'sort'; sel = 0; panels(); head(); }; $('aexp').onclick = () => { say('agot', ''); panel = panel === 'exp' ? '' : 'exp'; panels(); head(); if (panel) $('aexpp').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }; $('aedit').onclick = () => A.go('acover');
  $$('#asortp [data-m]').forEach(b => b.onclick = async () => {
    const m = b.dataset.m, s = L[sel]; if (!s) return; if (m === 'go') return A.openSong(s.id, 'open'); if (mine()) { B.stop(); B.state.al = null; } const ids = L.map(x => x.id); if (m === 'out') ids.splice(sel, 1); else { const j = sel + (m === 'up' ? -1 : 1); [ids[sel], ids[j]] = [ids[j], ids[sel]]; sel = j; } al.songs = ids; await keep(al); await drawAlbum(); say('amsg', m === 'out' ? `${U.named(s.name, '을', '를')} 앨범에서 뺐어요. 곡은 내 음반에 그대로 있어요.` : '');
  });
  const offDel = U.twice($('adel'), 'adelm', () => job ? '' : L.length ? `앨범만 지워지고 되살릴 수 없어요. 담긴 ${L.length}곡은 내 음반에 그대로 남아요.` : '이 앨범이 지워지고 되살릴 수 없어요.', async () => { if (mine()) { B.stop(); B.state.al = null; } await DB.albums.del(al.id); al = null; A.go('home'); });

  /* ── 파일로 받기 ── */
  let last = null;
  async function out(k, part = 0) {
    if (job || !al) return; const a = al, X = L.slice(), PT = P.parts(X), many = k === 'wav' && PT.length > 1, file = n => `${K.safe(n)}${k === 'work' ? ' 작업파일' : k === 'wav' ? ` WAV${many ? ` ${part + 1}-${PT.length}` : ''}` : ''}.zip`; B.pause();
    const n = await U.askName({ what: '앨범 제목', name: a.name, tell: '여기서 고치면 앨범 제목과 표지도 함께 바뀌어요.', file }); if (n === null || job || al !== a) return; await rename(n); const name = file(n);
    const mark = JSON.stringify([k, part, a.name, a.artist, a.cover, X.map(s => [s.id, s.at])]); if (last?.mark === mark) return SM.mixer.give(name, last.data, 'agot'); job = true; last = null; say('agot', ''); U.show('앨범을 만들고 있어요. 화면을 켜 두세요.', 0); let lock = null; try { lock = await navigator.wakeLock?.request('screen'); } catch {}
    try { const f = (v, i) => U.show(k === 'work' ? `${X.length}곡 중 ${i + 1}번 곡의 작업 파일을 담고 있어요.` : `${X.length}곡 중 ${i + 1}번 곡을 섞어 담고 있어요. 화면을 켜 두세요.`, v), data = k === 'work' ? await P.save(a, X, f) : await P.listen(a, X, k, f, k === 'wav' ? PT[part] : undefined); U.show(''); last = { mark, data }; if (A.step === 'album' && al === a) await SM.mixer.give(name, data, 'agot'); }
    catch (e) { fail(e, e.message === 'sounds' ? '악기 소리를 받지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.' : '앨범 파일을 만들지 못했어요. 다른 앱을 닫고 다시 눌러 주세요.'); } finally { job = false; lock?.release?.(); }
  }
  $('amp3').onclick = () => out('mp3'); $('awork').onclick = () => out('work');
  /* 작업 파일 불러오기: 앨범 파일이면 앨범째, 아니면 하던 대로 곡 하나로 */
  const one = $('oload').onchange; $('oload').onchange = async e => {
    const f = e.target.files[0]; if (!f) return; let r = null; busy('작업 파일을 불러오고 있어요.'); try { r = await P.load(await f.arrayBuffer(), v => busy('앨범을 불러오고 있어요.', v)); } catch (x) { e.target.value = ''; return fail(x, x.message === 'full' ? '저장 자리가 모자라 앨범을 다 불러오지 못했어요. 안 쓰는 곡을 지우고 다시 해 주세요.' : '이 파일은 작업 파일이 아니에요. 이 앱에서 받은 작업 파일을 골라 주세요.'); }
    if (!r) return one(e); e.target.value = ''; busy(''); DB.pref.set('kind', 'album'); await openAlbum(r.al.id); await drawAlbum(); say('amsg', [r.copies && `이미 있는 곡과 내용이 달라 ${r.copies}곡은 ‘(불러옴)’을 붙여 따로 넣었어요.`, r.lost && `파일에 없는 ${r.lost}곡은 빠졌어요.`].filter(Boolean).join(' '));
  };

  /* ── 곡 화면에서 앨범에 넣기 ── */
  const openDraw = A.screens.open.draw; let wide = false, wid = null;
  A.screens.open.draw = () => { openDraw(); belong(); };
  async function belong() {
    const s = A.song; if (!s) return; if (wid !== s.id) { wid = s.id; wide = false; } const X = await B.all(); if (A.step !== 'open' || A.song !== s) return; const H = X.filter(a => a.songs.includes(s.id));
    const b = row({ name: '앨범', tag: H.length ? H.map(a => a.name).join(', ') : '앨범에 넣기' }, () => { if (!X.length) return startPick(null, s.id); wide = !wide; belong(); }); b.firstChild.classList.toggle('on', !!H.length); if (X.length) b.setAttribute('aria-expanded', wide); $('obelong').hidden = !s.notes?.length;
    $('obelong').replaceChildren(b, ...wide ? [...X.map((a, i) => { const on = a.songs.includes(s.id); return row({ no: on ? '✓' : ' ', name: a.name, tag: on ? '들어 있음' : '넣기', on }, async () => { const q = await B.get(a.id); if (!q) return belong(); q.songs = on ? q.songs.filter(x => x !== s.id) : [...q.songs, s.id]; await keep(q); belong(); }); }), row({ no: '+', name: '새 앨범 만들기', tag: '' }, () => startPick(null, s.id))] : []);
  }
  /** 앨범에 든 곡을 지우려 할 때 app.js가 먼저 묻는 말 */
  A.delnote = async s => { const H = await B.having(s.id); return H.length ? `${H.map(a => U.named(a.name)).join(', ')} 앨범에 들어 있는 곡이라 앨범에서도 빠져요. ` : ''; };

  A.screen('album', { draw: drawAlbum, nav: 'home', leave() { offDel(); B.pause(); U.hush(null); } }); A.screen('apick', { draw: drawPick, nav: 'home' }); A.screen('acover', { draw: drawCover, nav: 'home' });
  $('cprev').onclick = () => $('ctitle').focus();
}
