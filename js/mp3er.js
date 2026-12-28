/* 워커: 전체 크기를 맞춘 뒤 MP3나 WAV로 만든다. lame.js(LGPL-3.0, @breezystack/lamejs 1.2.7)는 고치지 않은 원본 파일이다. */
importScripts('master.js', 'pack.js');
onmessage = e => { const { ch, sr, kind, kbps = 256 } = e.data; try {
  const info = SM.master.run(ch, sr); postMessage({ p: .1 }); if (kind === 'wav') { const b = SM.pack.wav(ch, sr); return postMessage({ ok: b, info }, [b.buffer]); }
  importScripts('lame.js'); const enc = new lamejs.Mp3Encoder(2, sr, kbps), N = 1152 * 40, n = ch[0].length, out = [], q = (c, a, b) => { const o = new Int16Array(b - a); for (let i = a; i < b; i++) o[i - a] = Math.round(Math.max(-1, Math.min(1, c[i])) * 32767); return o; };
  for (let i = 0; i < n; i += N) { const b = Math.min(n, i + N), r = enc.encodeBuffer(q(ch[0], i, b), q(ch[1], i, b)); if (r.length) out.push(new Uint8Array(r)); postMessage({ p: .1 + .9 * b / n }); } const f = enc.flush(); if (f.length) out.push(new Uint8Array(f)); postMessage({ ok: new Blob(out, { type: 'audio/mpeg' }), info });
} catch (r) { postMessage({ err: String(r?.stack || r) }); } };
