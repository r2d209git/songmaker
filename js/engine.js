/* 연주: 악기 소리 묶음과 신시사이저로 편곡을 소리로 낸다. 실시간 재생과 파일 만들기(Offline)가 같은 코드를 쓴다. */
(globalThis.SM ??= {}).engine = (() => {
  const buf = new Map(); let base = 'sounds/';
  /** 소리 파일을 받아 풀고, 맨 앞 기준 딸깍을 찾아 MP3 밀림을 보정한다 */
  async function load(ctx, names, onp = () => {}) {
    let done = 0; const need = names.filter(n => !buf.has(n));
    await Promise.all(need.map(async n => {
      const r = await fetch(base + SM.bank[n].file); if (!r.ok) throw new Error('소리 파일 ' + n);
      const b = await ctx.decodeAudioData(await r.arrayBuffer()), d = b.getChannelData(0), N = Math.min(d.length, b.sampleRate * .22 | 0); let k = 0; for (let i = 0; i < N; i++) if (Math.abs(d[i]) > Math.abs(d[k])) k = i;
      let a = k; while (a > 0 && Math.abs(d[a - 1]) > Math.abs(d[k]) * .4) a--; buf.set(n, { b, o: a / b.sampleRate }); onp(++done / need.length);
    }));
  }
  /** 폰 메모리를 아끼려고, 풀어 둔 소리가 max를 넘으면 오래 안 쓴 것부터 비운다. keep은 남긴다 */
  function tidy(keep, max = 260e6) {
    for (const n of keep) if (buf.has(n)) { const b = buf.get(n); buf.delete(n); buf.set(n, b); }
    const size = b => b.b.length * b.b.numberOfChannels * 4; let sum = 0; for (const b of buf.values()) sum += size(b);
    for (const [n, b] of [...buf]) { if (sum <= max) break; if (!keep.includes(n)) { buf.delete(n); sum -= size(b); } }
  }
  const cache = new WeakMap(), memo = (ctx, k, f) => { let m = cache.get(ctx); if (!m) cache.set(ctx, m = {}); return m[k] ??= f(); };
  function noise(seed) { let z = seed; return () => (z = z * 16807 % 2147483647) / 1073741823.5 - 1; }
  const impulse = (ctx, len, damp, gate) => memo(ctx, `ir${len}${damp}${gate}`, () => {
    const sr = ctx.sampleRate, n = len * sr | 0, b = ctx.createBuffer(2, n, sr);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c), r = noise(77 + c * 31); let y = 0, e = 0; for (let i = 0; i < n; i++) { const t = i / sr, k = 1 - Math.exp(-2 * Math.PI * damp * (gate ? 1 : Math.exp(-t / len * 1.6)) / sr); y += k * (r() - y); const v = y * (gate ? (t < len * .8 ? .8 - .3 * t / len : .56 * Math.exp(-(t - len * .8) / .012)) : Math.exp(-6.2 * t / len)) * Math.min(1, t / .004) * (t < .012 ? .4 : 1); d[i] = v; e += v * v; } const g = 1 / Math.sqrt(e); for (let i = 0; i < n; i++) d[i] *= g; }
    return b;
  });
  const curve = memoCurve(); function memoCurve() { const m = {}; return k => m[k] ??= (() => { const a = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = i / 1024 - 1; a[i] = k === 'clip' ? (Math.abs(x) < .8 ? x : Math.sign(x) * (.8 + .16 * Math.tanh((Math.abs(x) - .8) / .16))) : k === 'tube' ? (x > 0 ? Math.tanh(x * 7) * .92 : Math.tanh(x * 9) * .98 + .02 * x) : Math.tanh(x * k) / Math.tanh(k); } return a; })(); }

  function node(ctx, type, o = {}) { const n = ctx['create' + type](); for (const k in o) n[k] instanceof AudioParam ? n[k].value = o[k] : n[k] = o[k]; return n; }
  const chain = (...a) => { a.reduce((p, q) => (p.connect(q), q)); return a.at(-1); };
  /** 좌우로 넓히는 코러스 */
  function chorus(ctx, src, dst, wet = .5, rate = .6, depth = .0022, run) {
    const m = ctx.createChannelMerger(2); [0, 1].forEach(c => { const d = node(ctx, 'Delay', { delayTime: .011 + c * .005 }), l = node(ctx, 'Oscillator', { frequency: rate * (1 + c * .17) }), g = node(ctx, 'Gain', { gain: depth * (c ? -1 : 1) }); l.connect(g); g.connect(d.delayTime); l.start(); run.push(l); src.connect(d); d.connect(m, 0, c); }); const w = node(ctx, 'Gain', { gain: wet }); m.connect(w); w.connect(dst);
  }

  /** 다른 소리로 바꿔 끼워도 크기가 같게: 소리마다 잰 크기(SM.loud, dB)의 차이만큼 맞춘다 */
  const trim = (set, k, id) => { const d = SM.sets[set].voices[k], L = SM.loud || {}, a = L[k + '/' + d], b = L[k + '/' + (id || d)]; return !id || id === d || a === undefined || b === undefined ? 1 : 10 ** ((a - b) / 20); };
  /** 세트와 고른 소리에 필요한 소리 파일 */
  const files = (set, pick = {}) => { const S = SM.sets[set], r = new Set(); for (const k in S.parts) for (const f of SM.voices[pick[k] || S.voices[k]].load) r.add(f); return [...r]; };
  /** 한 세트의 연주자들. out으로 소리를 보낸다 */
  function band(ctx, set, arr, out, levels = {}, pick = {}) {
    const S = SM.sets[set], run = [], live = new Set(), city = (S.tone || S.style) === 'city', spt = 60 / arr.bpm / 4;
    const mast = node(ctx, 'Gain', { gain: 1 }), pre = node(ctx, 'Gain', { gain: .5 * S.gain }), glue = node(ctx, 'DynamicsCompressor', { threshold: -16, ratio: 2, knee: 12, attack: .02, release: .16 }), lim = node(ctx, 'DynamicsCompressor', { threshold: -5, ratio: 16, knee: 3, attack: .0015, release: .07 }), clip = node(ctx, 'WaveShaper', { curve: curve('clip') });
    chain(pre, node(ctx, 'BiquadFilter', { type: 'highpass', frequency: 28 }), node(ctx, 'BiquadFilter', { type: 'peaking', frequency: 320, gain: city ? -2.6 : -2.2, Q: .8 }), node(ctx, 'BiquadFilter', { type: 'highshelf', frequency: 7000, gain: city ? 3.2 : 3.6 }), glue, lim, node(ctx, 'Gain', { gain: .82 * S.out }), clip, mast, out);
    const rev = node(ctx, 'Convolver', { normalize: false, buffer: impulse(ctx, S.rev.len, S.rev.damp) }), rin = node(ctx, 'Gain'); chain(rin, node(ctx, 'BiquadFilter', { type: 'highpass', frequency: 240 }), node(ctx, 'Delay', { delayTime: city ? .012 : .022 }), rev, node(ctx, 'Gain', { gain: .55 }), pre);
    const gate = node(ctx, 'Convolver', { normalize: false, buffer: impulse(ctx, city ? .24 : .5, city ? 7000 : 4200, city) }), gin = node(ctx, 'Gain'); chain(gin, node(ctx, 'BiquadFilter', { type: 'highpass', frequency: 180 }), gate, node(ctx, 'Gain', { gain: .5 }), pre);
    const ein = node(ctx, 'Gain'), d1 = node(ctx, 'Delay', { maxDelayTime: 2, delayTime: S.echo.time * spt }), d2 = node(ctx, 'Delay', { maxDelayTime: 2, delayTime: S.echo.time * spt }), pl = node(ctx, 'StereoPanner', { pan: -.55 }), pr = node(ctx, 'StereoPanner', { pan: .55 }), fb = node(ctx, 'Gain', { gain: S.echo.fb });
    chain(ein, node(ctx, 'BiquadFilter', { type: 'bandpass', frequency: 1500, Q: .4 }), d1, pl, pre); chain(d1, d2, pr, pre); chain(d2, fb, d1); pl.connect(rin);
    const duck = node(ctx, 'Gain', { gain: 1 }); duck.connect(pre);
    const st = {}; for (const k in S.parts) {
      const i = node(ctx, 'Gain'), post = node(ctx, 'Gain', { gain: S.mix[k] * (levels[k] ?? 1) }); post.connect((S.ducks || 'pad keys').split(' ').includes(k) ? duck : pre); if (S.send[k]) chain(post, node(ctx, 'Gain', { gain: S.send[k] / .55 }), rin); if (S.echo[k]) chain(post, node(ctx, 'Gain', { gain: S.echo[k] * 2 }), ein); const tr = trim(set, k, pick[k]), mid = Math.abs(tr - 1) < .01 ? post : node(ctx, 'Gain', { gain: tr }); if (mid !== post) mid.connect(post); st[k] = { i, post, mid };
    }
    const F = (type, frequency, gain = 0, Q = .7) => node(ctx, 'BiquadFilter', { type, frequency, gain, Q }), pan = p => node(ctx, 'StereoPanner', { pan: p });
    const keep = (s, end) => { live.add(s); s.onended = () => { live.delete(s); s.disconnect(); s.after?.forEach(n => n.disconnect()); }; if (end) s.stop(end); return s; };
    /** 소리 묶음에서 한 음. late: 이미 시작했어야 하는 음을 중간부터 낼 때 지나간 시간 */
    const turn = {};
    function samp(f, n, v, t, L, dst, o = {}) {
      const B = buf.get(f); if (!B) return; const T = SM.bank[f].t; let best = null; for (const r of T) { const z = typeof n === 'string' ? (r[0] === n ? Math.abs(r[1] / 127 - v) : 99) : Math.abs(r[0] - n) * 10 + Math.abs(r[1] / 127 - v); if (!best || z < best[0]) best = [z, r]; } if (best[0] >= 99 && typeof n === 'string') return; let r = best[1]; const same = T.filter(q => q[0] === r[0] && q[1] === r[1]); if (same.length > 1) { const c = f + r[0] + r[1]; r = same[turn[c] = ((turn[c] ?? -1) + 1) % same.length]; }
      const rate = (typeof n === 'string' ? 1 : 2 ** ((n - r[0] - r[6] / 100) / 12)) * (o.rate || 1), off = (o.late || 0) * rate, len = r[3] - off; if (len < .03) return;
      const top = T.filter(q => q[0] === r[0]).reduce((a, q) => Math.max(a, q[4]), 0), bal = o.flat ? 1 : typeof n === 'string' ? 1 : (r[4] / top) ** 0 * Math.min(1.15, Math.max(.75, top)), amp = v ** (o.pow || 1.5) * bal * (o.g || 1), t1 = Math.max(ctx.currentTime, t - (o.late ? 0 : Math.min(r[5], .03) * (o.pull ?? 1)));
      const s = node(ctx, 'BufferSource', { buffer: B.b, playbackRate: rate }), g = node(ctx, 'Gain', { gain: 0 }), end = Math.min(t + L, t1 + len / rate), rel = o.rel ?? .12;
      g.gain.setValueAtTime(o.late || o.att ? 0 : amp, t1); if (o.late || o.att) g.gain.linearRampToValueAtTime(amp, t1 + (o.att || .04)); g.gain.setValueAtTime(amp, Math.max(t1 + (o.att || .04), end)); g.gain.setTargetAtTime(0, Math.max(t1 + (o.att || .04), end), rel / 3);
      if (o.lp) { const f = node(ctx, 'BiquadFilter', { type: 'lowpass', frequency: o.lp, Q: .3 }); chain(s, f, g); } else s.connect(g);
      let q = g; if (o.pan) { q = pan(o.pan); g.connect(q); } q.connect(dst); if (o.gate) chain(q, node(ctx, 'Gain', { gain: o.gate }), gin);
      s.after = q === g ? [g] : [g, q]; if (o.slide) { const a = t + L * .5; s.playbackRate.setValueAtTime(rate, a); s.playbackRate.exponentialRampToValueAtTime(rate * 2 ** (o.slide / 12), Math.max(a + .03, t + L * .85)); }
      s.start(t1, B.o + r[2] + off, len); keep(s, end + rel * 2.2); return { s, g };
    }
    const hz = n => 440 * 2 ** ((n - 69) / 12); let lastLead = null, openHat = null;
    /** 처음 만든 두 세트의 소리. c가 참이면 '도시의 밤', 아니면 '늦은 밤' 쪽이고 K는 그 드럼 묶음 */
    const legacy = (city, K) => {
      const fx = {
        drums() { chain(st.drums.i, F('highshelf', 6500, city ? 3 : 4), node(ctx, 'DynamicsCompressor', { threshold: -14, ratio: 3, knee: 6, attack: .012, release: .09 }), node(ctx, 'Gain', { gain: .8 }), st.drums.mid); },
        bass() { chain(st.bass.i, F('highpass', 32), F('peaking', city ? 850 : 90, city ? 3 : 1.5), node(ctx, 'WaveShaper', { curve: curve(city ? 1.2 : 2.2), oversample: '2x' }), F('peaking', 700, city ? 0 : 4), F('lowpass', city ? 5200 : 3000), node(ctx, 'DynamicsCompressor', { threshold: -18, ratio: 3.5, knee: 6, attack: .008, release: .12 }), node(ctx, 'Gain', { gain: .7 }), st.bass.mid); },
        keys() { const hp = F('highpass', city ? 170 : 110); st.keys.i.connect(hp); if (city) { chain(hp, F('peaking', 2600, 2), node(ctx, 'Gain', { gain: .8 }), st.keys.mid); chorus(ctx, hp, st.keys.mid, .55, .7, .002, run); }
          else { const sat = node(ctx, 'WaveShaper', { curve: curve(1.4), oversample: '2x' }), p = pan(0), l = node(ctx, 'Oscillator', { frequency: arr.bpm / 60 / 2 * (arr.bpm > 97 ? 1 : 2) }), g = node(ctx, 'Gain', { gain: .38 }); chain(l, g).connect(p.pan); l.start(); run.push(l); chain(hp, node(ctx, 'Gain', { gain: .7 }), sat, F('lowpass', 8000), F('peaking', 1900, 2.2), p, st.keys.mid); } },
        gtr() { const a = chain(st.gtr.i, F('highpass', city ? 420 : 220), F('peaking', city ? 2700 : 1800, 3), F('highshelf', 7000, -2)); chain(a, pan(city ? .42 : -.36), st.gtr.mid); chorus(ctx, a, st.gtr.mid, city ? .25 : .5, .9, .0016, run); },
        pad() { const a = chain(st.pad.i, F('highpass', city ? 260 : 180), F('lowpass', city ? 7500 : 3400)); chain(a, node(ctx, 'Gain', { gain: .6 }), st.pad.mid); chorus(ctx, a, st.pad.mid, .8, .35, .003, run); },
        brass() { const a = chain(st.brass.i, F('highpass', 240), F('peaking', 1500, 1.5)); chain(a, pan(-.22), st.brass.mid); chorus(ctx, a, st.brass.mid, .55, .5, .0024, run); },
        lead() { chain(st.lead.i, F('highpass', 180), F('peaking', 2300, 1.5), st.lead.mid); }
      };
      const play = {
        drums(e, t, late) {
          if (late) return; const k = K[e.n]; if (!k) return; const [src, g, p, o = {}] = k;
          src.split('+').forEach((x, i) => { const [f, n] = x.includes(':') ? x.split(':') : [K.file, x]; const h = samp(f, n, e.v, t, 3, st.drums.i, { g: g * (i ? .55 : 1), pan: p, gate: o.gate || o.room, pow: e.n === 'hat' ? 1.2 : 1.35, rel: .03 }); if (e.n === 'open') openHat = h; else if (e.n === 'hat' && openHat && h) { openHat.g.gain.cancelScheduledValues(t); openHat.g.gain.setTargetAtTime(0, t, .012); openHat = null; } });
          if (e.n === 'kick') { const d = city ? .16 : .3; duck.gain.setTargetAtTime(1 - d * e.v, t, .008); duck.gain.setTargetAtTime(1, t + .06, city ? .06 : .11); }
        },
        bass(e, t, late, L) {
          if (city) { const f = e.art === 'pop' ? 'pop' : e.art === 'slap' ? 'slap' : 'finger'; samp(f, e.n, e.v, t, e.art === 'x' ? .05 : L, st.bass.i, { late, g: f === 'pop' ? .62 : f === 'slap' ? .62 : .9, rel: .07, lp: 1400 + 3600 * e.v, pow: 1.1 }); if (f !== 'pop' && e.art !== 'x') sub(e.n, t, L, .2 * e.v, late); }
          else { samp('finger', e.n, e.v * .9, t, L, st.bass.i, { late, g: .8, rel: .1, lp: 1500 + 1500 * e.v, pow: 1.1 }); sub(e.n, t, L, .62 * e.v, late); }
        },
        keys(e, t, late, L) {
          const v = e.v; if (city) { samp('fm', e.n, v, t, L, st.keys.i, { late, g: .50, rel: .16, lp: 2400 + 7000 * v }); samp('tine', e.n, v, t, L, st.keys.i, { late, g: .34, rel: .18, lp: 1500 + 5000 * v }); }
          else samp('tine', e.n, v, t, L, st.keys.i, { late, g: .74, rel: .32, lp: 1500 + 7000 * v * v + (e.solo ? 900 : 0) }), samp('fm', e.n, v, t, L * .9, st.keys.i, { late, g: .24, rel: .3, lp: 2600 + 7000 * v });
        },
        gtr(e, t, late, L) {
          if (e.art === 'm') samp('mute', Math.max(60, e.n), e.v, t, .035, st.gtr.i, { late, g: .8, rel: .02, pow: 1.2 });
          else samp('clean', e.n, e.v, t, e.art === 'c' ? L * .8 : L, st.gtr.i, { late, g: e.art === 'c' ? .75 : .95, rel: e.art === 'c' ? .04 : .3, lp: 2500 + 6000 * e.v, pow: 1.3 });
        },
        pad(e, t, late, L) { samp(e.art === 'str' || city ? 'strings' : 'warm', e.n, e.v, t, L, st.pad.i, { late, g: e.art === 'str' ? .85 : city ? .42 : .7, att: e.art === 'str' ? .14 : .28, rel: .55, flat: 1, pow: 1.1 }); },
        brass(e, t, late, L) { if (city) samp('poly', e.n, e.v, t, L, st.brass.i, { late, g: .62, rel: .09, lp: 2600 + 6000 * e.v, flat: 1 }); samp('horns', e.n, e.v, t, L, st.brass.i, { late, g: city ? .3 : .6, rel: .12, flat: 1, att: city ? 0 : .12 }); },
        lead(e, t, late, L) {
          const g = node(ctx, 'Gain', { gain: 0 }), f = node(ctx, 'BiquadFilter', { type: 'lowpass', Q: city ? 1.1 : .5, frequency: 800 }), amp = e.v * (city ? .30 : .42) * (e.har ? .6 : 1), t1 = late ? ctx.currentTime : t, end = t + L, n = e.n, prev = !e.har && lastLead && Math.abs(lastLead.end - t) < .05 && Math.abs(lastLead.n - n) < 8 && !late ? lastLead.n : n - (late || e.har ? 0 : .35);
          const V = city ? [['sawtooth', -6, .5], ['sawtooth', 6, .5], ['triangle', 0, .55]] : [['triangle', -3, .7], ['sine', 3, .6], ['sawtooth', 0, .42]], vib = node(ctx, 'Oscillator', { frequency: city ? 5.6 : 5.1 }), vg = node(ctx, 'Gain', { gain: 0 }); vib.connect(vg);
          vg.gain.setValueAtTime(0, t1); if (L > .28) { vg.gain.setValueAtTime(0, t1 + .18); vg.gain.linearRampToValueAtTime(city ? 14 : 18, t1 + Math.min(L, .55)); } vib.start(t1); keep(vib, end + .3);
          for (const [type, det, a] of V) { const o = node(ctx, 'Oscillator', { type, detune: det }), q = node(ctx, 'Gain', { gain: a }); o.frequency.setValueAtTime(hz(prev), t1); o.frequency.setTargetAtTime(hz(n), t1, prev === n ? .001 : .014); vg.connect(o.detune); chain(o, q, f); o.start(t1); keep(o, end + .3); }
          const c = (city ? 1700 : 1400) + e.v * (city ? 3000 : 2200); f.frequency.setValueAtTime(c * .55, t1); f.frequency.setTargetAtTime(c, t1, .03); f.frequency.setTargetAtTime(c * .7, t1 + .12, .3);
          g.gain.setValueAtTime(0, t1); g.gain.linearRampToValueAtTime(amp, t1 + (city ? .014 : .028)); g.gain.setTargetAtTime(amp * .82, t1 + .06, .15); g.gain.setTargetAtTime(0, Math.max(t1 + .05, end - (e.leg ? 0 : .02)), e.leg ? .018 : .045); vib.after = [g, f]; f.connect(g); g.connect(st.lead.i); if (!e.har) lastLead = { n, end };
        }
      };
      function sub(n, t, L, a, late) { const o = node(ctx, 'Oscillator', { frequency: hz(n) }), h = node(ctx, 'Oscillator', { type: 'triangle', frequency: hz(n) }), hg = node(ctx, 'Gain', { gain: city ? 0 : .3 }), g = node(ctx, 'Gain', { gain: 0 }), t1 = late ? ctx.currentTime : t; g.gain.setValueAtTime(0, t1); g.gain.linearRampToValueAtTime(a, t1 + .012); g.gain.setTargetAtTime(a * .6, t1 + .05, .5); g.gain.setTargetAtTime(0, Math.max(t1 + .03, t + L - .03), .03); o.connect(g); chain(h, hg, g); g.connect(st.bass.i); o.start(t1); h.start(t1); o.after = [g]; keep(o, t + L + .2); keep(h, t + L + .2); }
      return { fx, play };
    };
    /** 기타 앰프: 낮은 소리를 조이고 → 진공관 두 번 → 스피커 통. 여러 줄이 한데 섞여 찌그러져야 파워 코드처럼 들린다 */
    function amp(src, drive, mid = 4, level = .5, bright = 5) {
      return chain(src, F('highpass', 105, 0, .7), F('peaking', 780, mid, .6), node(ctx, 'Gain', { gain: drive }), node(ctx, 'WaveShaper', { curve: curve('tube'), oversample: '4x' }), F('highpass', 70), node(ctx, 'Gain', { gain: 1.5 }), node(ctx, 'WaveShaper', { curve: curve(1.5), oversample: '2x' }),
        F('highpass', 78, 0, .9), F('peaking', 135, 2.5, 1), F('peaking', 430, -4, .9), F('peaking', 2500, bright, .8), F('peaking', 4500, -3, 2), F('lowpass', 5200, 0, .8), F('lowpass', 6000, 0, .6), node(ctx, 'Gain', { gain: level }));
    }
    /** 효과음: 차오르는 바람 소리, 떨어지는 저음, 내려가는 바람 소리 */
    const effects = k => { const dst = st[k].mid, nz = memo(ctx, 'noise', () => { const b = ctx.createBuffer(2, ctx.sampleRate * 2, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c), r = noise(991 + c * 17); for (let i = 0; i < d.length; i++) d[i] = r(); } return b; });
      return (e, t, late, L) => { if (late) return; const a = e.v, up = e.n === 'rise', g = node(ctx, 'Gain', { gain: 0 }), end = t + L;
        if (e.n === 'impact') { const o = node(ctx, 'Oscillator', { frequency: 120 }); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(34, t + .5); g.gain.setValueAtTime(a * .8, t); g.gain.setTargetAtTime(0, t + .05, .28); chain(o, g, dst); o.after = [g]; o.start(t); keep(o, t + 1.6); return; }
        const s = node(ctx, 'BufferSource', { buffer: nz, loop: true }), f = node(ctx, 'BiquadFilter', { type: 'bandpass', Q: 1.1, frequency: up ? 500 : 7000 }); f.frequency.setValueAtTime(up ? 500 : 7000, t); f.frequency.exponentialRampToValueAtTime(up ? 8500 : 600, end); g.gain.setValueAtTime(up ? a * .02 : a * .5, t); if (up) { g.gain.exponentialRampToValueAtTime(a * .6, end - .02); g.gain.linearRampToValueAtTime(0, end); } else g.gain.setTargetAtTime(0, t + .02, L / 4); chain(s, f, g, dst); s.after = [f, g]; s.start(t, (t * 7.3) % 1.5); keep(s, end + .1); }; };
    /** 이펙트를 차례로 잇는다: 들어가는 곳 → out */
    const rack = (v, last, out) => {
      for (const f of v.fx || []) { const [t, a, b, c, d] = f, to = x => (last.connect(x), last = x);
        if (t === 'hp' || t === 'lp') to(F(t === 'hp' ? 'highpass' : 'lowpass', a)); else if (t === 'eq') to(F('peaking', a, b, c || .8)); else if (t === 'hs' || t === 'ls') to(F(t === 'hs' ? 'highshelf' : 'lowshelf', a, b));
        else if (t === 'gain') to(node(ctx, 'Gain', { gain: a })); else if (t === 'pan') to(pan(a)); else if (t === 'sat') { to(node(ctx, 'WaveShaper', { curve: curve(a), oversample: '2x' })); }
        else if (t === 'comp') to(node(ctx, 'DynamicsCompressor', { threshold: a, ratio: b, knee: 8, attack: c ?? .01, release: d ?? .12 }));
        else if (t === 'trem') { const p = pan(0), l = node(ctx, 'Oscillator', { frequency: arr.bpm / 60 * (arr.bpm > 97 ? .5 : 1) * (b || 1) }); chain(l, node(ctx, 'Gain', { gain: a })).connect(p.pan); l.start(); run.push(l); to(p); }
        else if (t === 'wob') { const x = node(ctx, 'Delay', { delayTime: .012 }), l = node(ctx, 'Oscillator', { frequency: a }), m = node(ctx, 'Oscillator', { frequency: a * 7.3 }); chain(l, node(ctx, 'Gain', { gain: b })).connect(x.delayTime); chain(m, node(ctx, 'Gain', { gain: b * .09 })).connect(x.delayTime); for (const o of [l, m]) { o.start(); run.push(o); } to(x); }
        else if (t === 'amp') last = amp(last, a, b, c, d);
        else if (t === 'chorus') chorus(ctx, last, out, a, b, c, run); }
      last.connect(out);
    };
    const ALIAS = { wash: 'open', ride: 'hat', roll: 'snare', tcha: 'clap', congah: 'tomh', congal: 'toml', wood: 'side', bellh: 'side', belll: 'side' };
    const drum = (v, K, dst) => { let openHat = null; return (e, t, late) => {
        if (late) return; const x = K[e.n] || K[ALIAS[e.n]]; if (!x) return; const [n, g, p, o = {}] = x;
        n.split('+').forEach((m, i) => { const [f, y] = m.includes(':') ? m.split(':') : [v.load[0], m], r = samp(f, y, e.v, t, 3, dst, { g: g * (i ? .55 : 1), pan: p, gate: o.gate || o.room, pow: o.pow || (e.n === 'hat' ? 1.1 : 1.25), rate: o.rate, lp: o.lp, rel: .03 }); if (e.n === 'open' || e.n === 'wash') openHat = r; else if (e.n === 'hat' && openHat && r) { openHat.g.gain.cancelScheduledValues(t); openHat.g.gain.setTargetAtTime(0, t, .012); openHat = null; } });
        if (e.n === 'kick') { const d = S.duck ?? .2; duck.gain.setTargetAtTime(1 - d * e.v, t, .008); duck.gain.setTargetAtTime(1, t + .06, .08); }
      }; };
    /** voices.js에 적힌 새 소리. fx는 이펙트 순서, layers는 겹쳐 낼 소리 묶음 */
    const modern = (v, k) => {
      if (v.fxs) return effects(k);
      const q = st[k], K = v.kit, sides = v.dual ? [-1, 1].map(d => { const i = node(ctx, 'Gain'), o = pan(d * v.dual); o.connect(q.mid); rack(v, i, o); return i; }) : (rack(v, q.i, q.mid), [q.i]);
      if (K) return drum(v, K, q.i);
      const amped = v.chord && power(v.chord, q.i);
      return (e, t, late, L) => { const V = e.v, short = e.art === 'x' || e.art === 'm', mult = e.har ? .6 : 1; if (amped) return amped(e, t, late, L);
        for (const y of v.layers) { if (y.art && !y.art.includes(e.art)) continue; if (y.not && y.not.includes(e.art)) continue;
          let n = e.n + (y.oct || 0) * 12; if (y.min) while (n < y.min) n += 12; if (y.max) while (n > y.max) n -= 12;
          if (y.osc) { tone(y, n, V * mult, t, late, L, q.i, e.leg); continue; }
          if (y.dual) { sides.forEach((d, i) => samp(y.f, n + (i ? .05 : -.03), V * (i ? .94 : 1), t + (i ? .004 + Math.random() * .011 : 0), short ? y.mute ?? .3 : L, d, { late, g: y.g, pow: y.pow ?? .9, rel: short ? .03 : y.rel ?? .06, flat: 1 })); continue; }
          samp(y.f, n, V, t, short ? .05 : e.art === 'c' ? Math.min(L, .16) : L + (y.ring || 0), q.i, { late, g: y.g * mult * (short ? .7 : 1), pow: y.pow ?? 1.2, rel: short ? .025 : e.art === 'c' ? .05 : y.rel ?? .15, att: y.att, lp: y.lp && y.lp[0] + y.lp[1] * V * V, flat: 1, pull: y.pull, slide: late ? 0 : e.slide }); } };
    };
    /** 앰프로 친 화음(tools/bank4.py). 화음 하나가 녹음 하나이고 왼쪽과 오른쪽이 따로 친 연주다.
        표의 음 번호는 파워 코드 = 뿌리음, 장화음 +100, 단화음 +200, 막아 치기 +300. 화음 표시(j, q)가 없는 연주에서는 그 자리의 화음을 찾아 한 번만 친다 */
    function power(y, dst) { let last = -9, turn = 0;
      return (e, t, late, L) => { if (e.j) return; let r = e.n, q = e.q;
        if (e.j === undefined) { if (Math.abs(e.t - last) < .7) return; const c = arr.chords.findLast(c => c.s <= e.t + .5) || arr.chords[0]; r = 40 + ((c.r - 4) % 12 + 12) % 12; q = c.q; } last = e.t; turn++;
        const m = e.art === 'm' || e.art === 'x', kind = m ? 300 : !y.tri ? 0 : /^(s|alt)/.test(q) ? 0 : /^(m(?!aj)|h)/.test(q) ? 200 : 100;
        y.f.forEach((f, i) => { const T = SM.bank[f].t.filter(z => z[0] >= kind && z[0] < kind + 100).map(z => z[0] - kind), near = [...new Set(T)].sort((a, b) => Math.abs(a - r) - Math.abs(b - r) || a - b), k = near[Math.abs(near[1] - r) <= 1 ? (turn + i) % 2 : 0] + kind, up = 2 ** ((r + kind - k) / 12);
          samp(f, k, m ? Math.min(1, e.v * 1.04) : 1, t + (i ? .002 + Math.random() * .009 : 0), m ? Math.min(.24, L * 1.02) : L < .3 ? L * .88 : L, dst, { late, g: (m ? y.m : y.g) * (m ? 1 : .55 + .45 * e.v), pow: m ? .35 : 1, rel: m ? .045 : .06, rate: up, flat: 1, pan: i ? y.pan : -y.pan }); }); };
    }
    /** 신시사이저 한 음: 파형 여러 개 → 열렸다 닫히는 필터 → 크기 곡선 */
    function tone(y, n, v, t, late, L, dst, leg) {
      const t1 = late ? ctx.currentTime : t, end = Math.max(t1 + .04, t + L), g = node(ctx, 'Gain', { gain: 0 }), f = node(ctx, 'BiquadFilter', { type: 'lowpass', Q: y.q ?? .8, frequency: 400 }), a = v ** (y.pow ?? 1.1) * y.g, [c0, c1, dc] = y.cut, top = c0 + c1 * v, rel = y.rel ?? .08; let first = null;
      f.frequency.setValueAtTime(top, t1); f.frequency.setTargetAtTime(top * (y.floor ?? .4), t1 + .01, dc);
      for (const [type, det, m, oct] of y.osc) { const o = node(ctx, 'Oscillator', { type, detune: det, frequency: hz(n + (oct || 0) * 12) }), w = node(ctx, 'Gain', { gain: m }); chain(o, w, f); o.start(t1); keep(o, end + rel * 3); first ??= o; o.after = [w]; }
      if (y.vib && L > .3) { const l = node(ctx, 'Oscillator', { frequency: 5.3 }), h = node(ctx, 'Gain', { gain: 0 }); h.gain.setValueAtTime(0, t1 + .2); h.gain.linearRampToValueAtTime(y.vib, t1 + .5); chain(l, h).connect(f.detune); l.start(t1); keep(l, end + .2); }
      g.gain.setValueAtTime(0, t1); g.gain.linearRampToValueAtTime(a, t1 + (y.att ?? .005)); g.gain.setTargetAtTime(a * (y.sus ?? .7), t1 + (y.att ?? .005) + .01, y.dec ?? .2); g.gain.setTargetAtTime(0, end, rel / 2); chain(f, g, dst); first.after.push(f, g);
    }
    const old = {}, play = {}; for (const k in S.parts) { const id = pick[k] || S.voices[k], v = SM.voices[id]; if (v.legacy) { const c = v.legacy === 'city', o = old[v.legacy] ??= legacy(c, SM.sets[v.legacy].kit); o.fx[k](); play[k] = o.play[k]; } else play[k] = modern(v, k); }


    const all = []; for (const k in arr.ev) for (const e of arr.ev[k]) if (S.parts[k]) all.push([k, e]); all.sort((a, b) => a[1].t - b[1].t); let ptr = 0;
    return {
      set, stems: st, master: mast,
      /** pos 칸부터 시작하도록 맞춘다. 이미 울리고 있어야 할 긴 음은 now에 이어 붙인다 */
      cue(pos, now, sustain = true) { ptr = all.findIndex(([, e]) => e.t >= pos); if (ptr < 0) ptr = all.length; if (sustain) for (let i = Math.max(0, ptr - 400); i < ptr; i++) { const [k, e] = all[i]; if (k !== 'drums' && e.t + e.l > pos + 1) play[k](e, now - (pos - e.t) * spt, (pos - e.t) * spt, e.l * spt); } },
      /** toPos 앞까지의 음을 예약한다. at(pos)는 칸 → 오디오 시각 */
      feed(toPos, at) { while (ptr < all.length && all[ptr][1].t < toPos) { const [k, e] = all[ptr++]; play[k](e, at(e.t), 0, e.l * spt); } },
      level(k, v, t = ctx.currentTime) { st[k]?.post.gain.setTargetAtTime(S.mix[k] * v, t, .02); },
      stop(t = ctx.currentTime, fade = .12) { mast.gain.cancelScheduledValues(t); mast.gain.setTargetAtTime(0, t, fade / 3); setTimeout(() => { for (const s of [...live, ...run]) try { s.stop(); } catch {} mast.disconnect(); }, fade * 1000 + 250); }
    };
  }

  /** 실시간 재생기. 재생 중에 세트를 바꾸면 같은 자리에서 이어진다 */
  function player(ctx, out) {
    let arr = {}, cur = null, b = null, pos0 = 0, t0 = 0, on = false, tm = 0, loop = null, lv = {}, pk = {}, h = {}; const spt = () => 60 / arr[cur].bpm / 4, at = p => t0 + (p - pos0) * spt(), pos = () => on ? Math.max(pos0, pos0 + (ctx.currentTime - t0) / spt()) : pos0;
    const lvl = () => lv[cur] || {}, mk = p => { b = band(ctx, cur, arr[cur], out, lvl(), pk[cur]); };
    const tick = () => { if (!on) return; const p = pos(), end = loop ? loop[1] : arr[cur].total, ahead = (document.hidden ? 1.6 : .4) / spt(); b.feed(Math.min(end, p + ahead), at); if (p >= end - .02) { if (loop) api.seek(loop[0]); else if (p >= end + 1.5 / spt()) { api.pause(); pos0 = 0; h.end?.(); } } };
    const go = p => { mk(); pos0 = p; t0 = ctx.currentTime + .09; b.cue(p, t0, p % 16 !== 0); on = true; clearInterval(tm); tm = setInterval(tick, 60); tick(); h.cue?.(p, t0, spt()); };
    const api = {
      /** 칸이 울리는(스피커로 나가기 전) 오디오 시각 */
      time: p => at(p), get on() { return on; }, get set() { return cur; }, pos, on_: x => h = x,
      put(set, a) { arr[set] = a; }, levels(set, x) { lv[set] = { ...x }; }, picks(set, x) { pk[set] = { ...x }; },
      /** 같은 자리에서 새 소리로 이어 연주한다 */
      refresh() { if (!on) return; const p = pos(), o = b; h.halt?.(); o.stop(ctx.currentTime + .05, .1); go(p + .09 / spt()); },
      play(set = cur, p = pos()) { if (on) api.pause(); cur = set; go(p >= arr[set].total ? 0 : p); },
      pause() { if (on) h.halt?.(); pos0 = pos(); on = false; clearInterval(tm); b?.stop(ctx.currentTime, .06); b = null; },
      use(set) { if (set === cur && on) return; if (!on) { cur = set; return; } const p = pos(), o = b; h.halt?.(); cur = set; o.stop(ctx.currentTime + .05, .1); go(p + .09 / spt()); },
      seek(p) { const w = on; if (w) { h.halt?.(); pos0 = p; on = false; clearInterval(tm); b.stop(ctx.currentTime, .05); go(p); } else pos0 = p; },
      level(k, v) { (lv[cur] ??= {})[k] = v; b?.level(k, v); }, loop(r) { loop = r; if (r && on && (pos() < r[0] || pos() >= r[1])) api.seek(r[0]); }, get looping() { return loop; }
    }; return api;
  }
  /** 처음부터 끝까지 한 번에 소리 파일로(시험과 내보내기용) */
  async function render(set, arr, { sr = 44100, from = 0, to = arr.total, levels = {}, picks = {}, tail = 2.5, desk, onp } = {}) {
    const spt = 60 / arr.bpm / 4, L = (to - from) * spt + tail, ctx = new OfflineAudioContext(2, L * sr | 0, sr), D = desk?.(ctx), b = band(ctx, set, arr, D ? D.band : ctx.destination, levels, picks), at = p => .1 + (p - from) * spt; D?.start(from, .1, spt); b.cue(from, .1, false);
    // 음을 한꺼번에 걸어 두면 아주 느려져서, 1초씩 앞서가며 건다
    const step = 1 / spt; b.feed(Math.min(to, from + step * 1.3), at); for (let t = 1; t < L - .1; t++) ctx.suspend(t).then(() => { try { onp?.(t / L); b.feed(Math.min(to, from + (t + 1.3) * step), at); } finally { ctx.resume(); } }); return ctx.startRendering();
  }
  return { load, tidy, files, trim, band, player, render, buf, node, chain, impulse, curve, set base(v) { base = v; }, get base() { return base; } };
})();
