/* 앨범 꾸러미: 표지 그림, 음악 앱이 읽는 곡 정보(ID3), 가사와 제작 기록 글, 앨범 작업 파일. */
(globalThis.SM ??= {}).albumPack = (() => {
  const A = SM.app, B = SM.album, K = SM.pack, DB = SM.store, T = SM.stems, U = SM.ui, W = SM.words, enc = new TextEncoder(), two = n => String(n).padStart(2, '0');
  const day = t => new Date(t).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' }), when = t => new Date(t).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' });

  /** 묶기만 하는 zip. 파일을 하나씩 만들어 넣어 큰 앨범도 메모리에 다 올리지 않는다. files: [이름, () => Uint8Array | Blob][] */
  async function zip(files) {
    const out = [], dir = []; let off = 0; const d = new Date(), tm = d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1, dt = d.getFullYear() - 1980 << 9 | d.getMonth() + 1 << 5 | d.getDate();
    for (const [name, make] of files) {
      const r = await make(), data = r instanceof Blob ? new Uint8Array(await r.arrayBuffer()) : r, n = enc.encode(name), c = K.crc(data), z = data.length, h = new Uint8Array(30 + n.length), v = new DataView(h.buffer), e = new Uint8Array(46 + n.length), w = new DataView(e.buffer);
      v.setUint32(0, 0x04034b50, true); v.setUint16(4, 20, true); v.setUint16(6, 0x800, true); v.setUint16(10, tm, true); v.setUint16(12, dt, true); v.setUint32(14, c, true); v.setUint32(18, z, true); v.setUint32(22, z, true); v.setUint16(26, n.length, true); h.set(n, 30);
      w.setUint32(0, 0x02014b50, true); w.setUint16(4, 20, true); w.setUint16(6, 20, true); w.setUint16(8, 0x800, true); w.setUint16(12, tm, true); w.setUint16(14, dt, true); w.setUint32(16, c, true); w.setUint32(20, z, true); w.setUint32(24, z, true); w.setUint16(28, n.length, true); w.setUint32(42, off, true); e.set(n, 46);
      out.push(new Blob([h, data])); dir.push(e); off += h.length + z;
    }
    const z = dir.reduce((s, e) => s + e.length, 0), e = new Uint8Array(22), v = new DataView(e.buffer); v.setUint32(0, 0x06054b50, true); v.setUint16(8, files.length, true); v.setUint16(10, files.length, true); v.setUint32(12, z, true); v.setUint32(16, off, true); return new Blob([...out, ...dir, e], { type: 'application/zip' });
  }

  /** 표지 그림. 화면의 표지와 같은 모양을 정사각형 JPEG로 */
  async function cover(al, N = 1400) {
    const c = document.createElement('canvas'), g = c.getContext('2d'), [bg, ink] = U.COL[al.cover.c], F = '"Gothic A1","IBM Plex Sans KR","Noto Sans KR",sans-serif', k = N / 310, band = Math.round(54 * k); c.width = c.height = N; g.fillStyle = bg; g.fillRect(0, 0, N, N);
    const im = await createImageBitmap(await (await fetch(al.cover.photo || `img/${al.cover.pic}.webp`)).blob()), w = N, h = N - band, r = Math.max(w / im.width, h / im.height), sw = w / r, sh = h / r; g.imageSmoothingQuality = 'high'; g.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, 0, band, w, h);
    try { await Promise.race([document.fonts.load(`800 60px ${F}`, al.name + al.artist), new Promise(r => setTimeout(r, 4000))]); } catch {}
    g.fillStyle = ink; g.textBaseline = 'middle'; let right = N - 16 * k; if (al.artist) { g.font = `500 ${13 * k}px "IBM Plex Sans KR","Noto Sans KR",sans-serif`; const t = clip(g, al.artist, N * .34); g.textAlign = 'right'; g.fillText(t, right, band * .53); right -= g.measureText(t).width + 10 * k; }
    g.textAlign = 'left'; const room = right - 16 * k; let z = 24 * k; do g.font = `800 ${z}px ${F}`; while (g.measureText(al.name).width > room && (z -= k) > 13 * k); g.fillText(clip(g, al.name, room), 16 * k, band * .53);
    return new Promise((r, j) => c.toBlob(b => b ? r(b) : j(new Error('cover')), 'image/jpeg', .9));
  }
  const clip = (g, t, w) => { if (g.measureText(t).width <= w) return t; while (t && g.measureText(t + '…').width > w) t = t.slice(0, -1); return t + '…'; };
  /** 고른 사진을 표지 크기로 줄인다. 원본 파일과 찍은 곳 정보는 남기지 않는다 */
  async function photo(file) { const im = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => { throw new Error('photo'); }), r = Math.min(1, 1400 / Math.min(im.width, im.height)), c = document.createElement('canvas'), s = Math.min(im.width, im.height); c.width = c.height = Math.round(s * r); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; g.drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .85); }

  /** MP3 앞에 붙이는 곡 정보(ID3v2.3): 제목, 앨범, 만든 사람, 곡 번호, 가사, 표지 */
  function id3(o, art) {
    const u16 = s => { const b = new Uint8Array(2 + s.length * 2); b[0] = 255; b[1] = 254; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); b[2 + i * 2] = c & 255; b[3 + i * 2] = c >> 8; } return b; }, cat = (...p) => { const n = new Uint8Array(p.reduce((s, x) => s + x.length, 0)); let i = 0; for (const x of p) { n.set(x, i); i += x.length; } return n; };
    const f = (id, d) => { const h = new Uint8Array(10); h.set(enc.encode(id)); new DataView(h.buffer).setUint32(4, d.length); return cat(h, d); }, t = (id, s) => s ? f(id, cat([1], u16(String(s)))) : new Uint8Array(0);
    const body = cat(t('TIT2', o.title), t('TPE1', o.artist), t('TPE2', o.artist), t('TALB', o.album), t('TRCK', o.no && `${o.no}/${o.of}`), t('TYER', o.year), t('TCON', o.genre), o.lyrics ? f('USLT', cat([1], enc.encode('kor'), u16(''), [0, 0], u16(o.lyrics))) : new Uint8Array(0), art ? f('APIC', cat([0], enc.encode('image/jpeg'), [0, 3, 0], art)) : new Uint8Array(0)), n = body.length; return cat(enc.encode('ID3'), [3, 0, 0, n >> 21 & 127, n >> 14 & 127, n >> 7 & 127, n & 127], body);
  }

  const lyricsOf = s => A.peek(s, () => { const L = T.lines().filter(l => T.text(s, l)); return L.map((l, i) => (i && L[i - 1].part === l.part ? '' : `${i ? '\n' : ''}[${l.name}]\n`) + T.text(s, l)).join('\n'); });
  /* 이름 표시가 필요한 악기 소리 */
  const CREDIT = [[/^rhodes$/, '로즈 피아노: jRhodes3d, Jeff Learman, CC BY 4.0, https://github.com/sfzinstruments/jlearman.jRhodes3d'], [/^wurli$/, '월리처 피아노: GregSullivan.E-Pianos, Greg Sullivan, CC BY 3.0, https://github.com/sfzinstruments/GregSullivan.E-Pianos'], [/^r(wall|heavy|crunch|lead)/, "락 기타: Geoff's Guitar DI, Geoffrey Waggott, CC BY 4.0, https://github.com/gwaggott/geoffs-guitar-di (화음으로 쌓고 앰프 모델로 바꿈)"]];
  const files = s => A.peek(s, () => SM.engine.files(s.set, A.picksOf(s.set)));
  function info(al, L) {
    const F = new Set(L.flatMap(files)), C = CREDIT.filter(([r]) => [...F].some(f => r.test(f))).map(c => '- ' + c[1]), sum = L.reduce((t, s) => t + B.facts(s).len, 0);
    return `${al.name}\n${al.artist ? al.artist + '\n' : ''}${L.length}곡, ${U.mmss(sum)}\n만든 날: ${day(Date.now())}\n\n${L.map((s, i) => { const f = B.facts(s); return `${two(i + 1)}  ${s.name}  ${U.mmss(f.len)}  ${B.genre(s)}, ${SM.sets[s.set].name}${f.kind ? ` (${f.kind})` : ''}`; }).join('\n')}\n${L.some(s => SM.singer && SM.singer.who(s) !== 'mic') ? '\n노래 목소리\n' + L.filter(s => SM.singer.who(s) !== 'mic').map(s => `- ${s.name}: ${SM.singer.who(s) === 'me' ? '내 목소리 샘플로 합성' : SM.singer.name(SM.singer.who(s)) + '(컴퓨터로 만든 가상 목소리)'}`).join('\n') + '\n' : ''}\n악기 소리\n${C.length ? C.join('\n') + '\n위 소리는 이름을 적는 조건으로 쓸 수 있어요. 곡을 공개할 때 이 줄을 함께 적어 주세요. 녹음은 모두 줄이고 다듬어 썼어요.\n' : ''}- 그 밖의 소리: MuseScore General과 FluidR3(MIT), 공개 녹음(CC0 등), 직접 합성한 소리\n`;
  }
  const VER = { dev: '발전시킨 버전', mix: '섞은 버전' }, LV = { 1: '자연스럽게', 2: '또렷하게', 3: '효과처럼' }, BY = { me: '직접', claude: '클로드', ai: 'AI', app: '앱' };
  /** 제작 기록: 사람이 한 일과 클로드, 앱이 한 일을 곡마다 나눠 적는다 */
  function record(al, L) {
    const one = (s, i) => {
      const f = B.facts(s), X = A.peek(s, () => T.lines().filter(l => l.key === l.text && T.text(s, l)).map(l => s.lyrics.lines[l.key])), own = X.filter(l => l.own).length, by = b => (s.log || []).some(l => l.by === b && l.what.startsWith('가사')), pen = !by('ai') ? '클로드' : by('claude') ? '클로드나 다른 AI' : 'AI', e = A.edits(s), O = [];
      O.push(`멜로디: ${s.src === 'mic' ? '직접 흥얼거린 소리' : s.src === 'file' ? '직접 넣은 녹음 소리' : '앱에 든 연습 멜로디 소리'}를 앱이 음표로 읽음${e ? `, 직접 고친 음 ${e}개` : ''}`);
      if (VER[s.mel] && s.dev) O.push(`멜로디 발전: ${s.dev.by === 'rule' ? '앱의 규칙' : s.dev.by === 'ai' ? 'AI' : '클로드'}이 절과 후렴을 이어 씀. 직접 듣고 '${VER[s.mel]}'을 고름`.replace('클로드이', '클로드가').replace('AI이', 'AI가')); else O.push(`멜로디 발전: ${s.dev ? '만들어 봤지만 쓰지 않음' : '쓰지 않음'}`);
      O.push(X.length ? `가사: 직접 쓰거나 고쳐서 확정한 줄 ${own}, ${pen}가 쓴 줄 ${X.length - own}` : '가사: 없음'); const who = SM.singer?.who(s) || 'mic'; O.push(f.done && who !== 'mic' ? `노래: ${who === 'me' ? '내 목소리 샘플로 앱이 합성함' : `샘플 가수 '${SM.singer.name(who)}'가 부름(컴퓨터로 만든 가상 목소리)`}, ${f.all}줄 중 ${f.done}줄` : f.done ? `노래: 직접 부름(${f.all}줄 중 ${f.done}줄). 앱이 음정과 박자를 다듬음, 세기 '${LV[s.mix?.level ?? 1]}'${s.mix?.raw ? ', 다듬기 전 소리로 섞음' : ''}` : '노래: 아직 부르지 않음. 멜로디 악기가 대신 연주함'); O.push(`반주: 직접 고른 '${SM.sets[s.set].name}' 세트로 앱의 규칙이 화음과 연주를 만듦`);
      return `${two(i + 1)}  ${s.name}\n${O.map(o => '- ' + o).join('\n')}${s.log?.length ? `\n  차례대로\n${s.log.map(l => `  ${when(l.at)}  [${BY[l.by] || l.by}] ${l.what}`).join('\n')}` : ''}`;
    }; return `${al.name} 제작 기록\n${day(Date.now())}에 받은 기록이에요. 앱이 저절로 남긴 것이고, 앱 밖에서 하신 일은 들어 있지 않아요.\n표지: ${al.cover.photo ? '직접 고른 사진' : '앱에 든 그림'}과 글자\n\n${L.map(one).join('\n\n')}\n`;
  }
  const words = (al, L) => { const X = L.map((s, i) => [s, i, lyricsOf(s)]).filter(x => x[2]); return X.length ? `${al.name} 가사\n\n${X.map(([s, i, t]) => `${two(i + 1)}  ${s.name}\n\n${t}`).join('\n\n\n')}\n` : ''; };

  /** 폰 앱에서 한 번에 받을 수 있는 크기(200MB) 안쪽으로 WAV를 나눈다 */
  const parts = L => { const o = [[]]; let z = 0; L.forEach((s, i) => { const n = (B.facts(s).len + 3) * 176400; if (z + n > 1.7e8 && o.at(-1).length) { o.push([]); z = 0; } o.at(-1).push(i); z += n; }); return o; };
  /** 듣는 앨범: 곡, 표지, 가사, 앨범 정보, 제작 기록. kind mp3|wav, pick: 담을 곡 번호들 */
  async function listen(al, L, kind, onp, pick = L.map((_, i) => i)) {
    const art = await cover(al), small = new Uint8Array(await (await cover(al, 800)).arrayBuffer()), dir = K.safe(al.name) + '/', ly = words(al, L), F = [], n = pick.length;
    pick.forEach((i, q) => { const s = L[i], at = v => onp((q + v) / n, i), name = `${dir}${two(i + 1)} ${K.safe(s.name)}`; F.push(kind === 'mp3' ? [name + '.mp3', async () => { const m = await B.mix(s.id, at); return new Blob([id3({ title: s.name, artist: al.artist, album: al.name, no: i + 1, of: L.length, year: new Date().getFullYear(), genre: B.genre(s), lyrics: lyricsOf(s) }, small), m.blob]); }] : [name + '.wav', () => B.queue(async () => { const b = await SM.mixer.render(s, v => at(v * .9)); if (!b) throw new Error('sounds'); return (await SM.mixer.finish(b, 'wav', v => at(.9 + v * .1))).ok; })]); });
    F.push([dir + '표지.jpg', () => art]); if (ly) F.push([dir + '가사.txt', () => enc.encode(ly)]); F.push([dir + '앨범 정보.txt', () => enc.encode(info(al, L))], [dir + '제작 기록.txt', () => enc.encode(record(al, L))]); return zip(F);
  }

  /** 앨범 작업 파일: 곡마다의 작업 파일과 앨범 정보. 다른 기기에서 앨범째 이어서 만든다 */
  async function save(al, L, onp) { const F = L.map((s, i) => [`songs/${two(i + 1)} ${K.safe(s.name)}.zip`, () => { onp(i / L.length, i); return K.save(s, id => DB.audio.get(id)); }]), j = { app: 'song-app-album', version: 1, savedAt: new Date().toISOString(), album: { name: al.name, artist: al.artist, cover: al.cover }, songs: L.map((s, i) => ({ id: s.id, at: s.at, file: F[i][0] })) }; return zip([['album.json', () => enc.encode(JSON.stringify(j))], ['표지.jpg', () => cover(al)], ...F]); }
  /** 파일이 앨범 작업 파일이면 들여오고 앨범을 돌려준다. 아니면 null. 이 브라우저에 똑같은 곡이 있으면 그 곡을 쓰고, 다르면 새 곡으로 넣는다 */
  async function load(ab, onp) {
    const z = await K.unzip(ab), h = z.get('album.json'); if (!h) return null; const j = JSON.parse(new TextDecoder().decode(h)); if (j.app !== 'song-app-album' || !Array.isArray(j.songs)) throw new Error('album'); const ids = []; let copies = 0, lost = 0;
    for (const [i, q] of j.songs.entries()) {
      onp?.(i / j.songs.length); const f = z.get(q.file); if (!f) { lost++; continue; } const { song: s, audio } = await K.load(f.buffer.slice(f.byteOffset, f.byteOffset + f.length)), old = s.id, was = await DB.songs.get(old); if (was && was.at === s.at) { ids.push(old); continue; }
      if (was) { s.id = 's' + Date.now().toString(36) + i; s.name = `${s.name} (불러옴)`.slice(0, 40); copies++; } for (const a of audio) if (!await DB.audio.put({ id: a.id === old ? s.id : s.id + a.id.slice(old.length), sr: a.sr, x: a.x })) throw new Error('full'); if (!await DB.songs.put(s)) throw new Error('full'); ids.push(s.id);
    }
    const c = j.album?.cover || {}, al = { ...B.isNew(0), name: String(j.album?.name || '불러온 앨범').slice(0, 40), artist: String(j.album?.artist || '').slice(0, 30), songs: ids, cover: { pic: B.PICS.some(p => p[0] === c.pic) ? c.pic : 'mic', c: U.COL[c.c] ? c.c : 0, ...(/^data:image\/(jpeg|png|webp);base64,[\w+/=]+$/.test(c.photo || '') ? { photo: c.photo } : {}) } }; await B.save(al); return { al, copies, lost };
  }
  return { zip, cover, photo, id3, lyrics: lyricsOf, info, record, words, listen, parts, save, load };
})();
