/* 섞기: 노래와 반주가 만나는 자리. 실시간 듣기와 파일 만들기가 같은 배선을 쓴다. 크기 재기와 마지막 다듬기는 master.js가 맡는다. */
(globalThis.SM ??= {}).vox = (() => {
  const { node, chain, curve, impulse } = SM.engine, db = v => 10 ** (v / 20);
  /* 기준 크기: 노래 재료는 -18 dB로 고른 소리, 반주는 세트마다 -14.5 LUFS 안팎. 아래 값은 test/mix_test.mjs로 잰 것에 맞췄다 */
  const BASE = { band: -3.4, vox: -6.6, raw: -1.4 };
  /** 노래 한 줄기의 음색, 고르게 하기, 울림 */
  function voice(ctx, out, { bpm, space = 1 }) {
    const i = node(ctx, 'Gain'), F = (type, frequency, gain = 0, Q = .7) => node(ctx, 'BiquadFilter', { type, frequency, gain, Q }), post = node(ctx, 'Gain');
    chain(i, F('highpass', 95), F('peaking', 280, -2.2, 1), F('peaking', 3200, 2.2, .8), node(ctx, 'DynamicsCompressor', { threshold: -24, ratio: 3, knee: 10, attack: .006, release: .14 }), node(ctx, 'DynamicsCompressor', { threshold: -14, ratio: 2.2, knee: 8, attack: .02, release: .25 }), F('highshelf', 9500, 2.4), post, out);
    const wet = node(ctx, 'Gain', { gain: space }), rin = node(ctx, 'Gain', { gain: .5 }), rv = node(ctx, 'Convolver', { normalize: false, buffer: impulse(ctx, 1.5, 5200) }), short = node(ctx, 'Convolver', { normalize: false, buffer: impulse(ctx, .45, 6500) }); post.connect(wet); wet.connect(rin);
    chain(rin, F('highpass', 260), node(ctx, 'Delay', { delayTime: .028 }), rv, node(ctx, 'Gain', { gain: .30 }), out); chain(rin, short, node(ctx, 'Gain', { gain: .22 }), out);
    const beat = 60 / bpm, d = node(ctx, 'Delay', { maxDelayTime: 2, delayTime: beat * .75 }), fb = node(ctx, 'Gain', { gain: .22 }); chain(wet, F('bandpass', 1700, 0, .5), d, node(ctx, 'Gain', { gain: .10 }), out); chain(d, fb, d);
    return { in: i, wet };
  }
  /** 믹스 책상. o: {bpm, vox:[{s, pre, buf, raw}], raw, space, balance(dB, +면 노래가 큼), band(dB)} */
  function desk(ctx, dest, o) {
    const band = node(ctx, 'Gain'), dip = node(ctx, 'BiquadFilter', { type: 'peaking', frequency: 2300, Q: .6, gain: 0 }), sum = node(ctx, 'Gain'), has = () => o.vox?.length > 0, vg = node(ctx, 'Gain'), rg = node(ctx, 'Gain'); chain(band, dip, sum, o.flat ? node(ctx, 'Gain') : node(ctx, 'WaveShaper', { curve: curve('clip') }), dest); let v = null, live = [];
    const level = (t = ctx.currentTime) => { const b = o.balance || 0, sung = has(), set = (p, x) => o.flat ? p.value = x : p.setTargetAtTime(x, t, .02); set(band.gain, sung ? db(BASE.band - Math.max(0, b) * .5 + (o.band || 0)) : 1); set(vg.gain, db(BASE.vox + Math.min(0, b) + Math.max(0, b) * .5)); set(rg.gain, db(BASE.raw + Math.min(0, b) + Math.max(0, b) * .5)); if (v) set(v.wet.gain, o.space ?? 1); };
    if (o.flat && !has()) band.gain.value = 1; rg.connect(sum);
    const api = {
      band, level, set(x) { Object.assign(o, x); level(); },
      start(p, t0, spt) {
        if (!has()) { level(); return; } if (!v || v.bpm !== o.bpm) { v = voice(ctx, vg, o); v.bpm = o.bpm; vg.connect(sum); } level(); dip.gain.cancelScheduledValues(0); dip.gain.setValueAtTime(0, ctx.currentTime);
        for (const q of o.vox) { const b = o.raw && q.raw ? q.raw : q.buf; if (!b) continue; const at = t0 + (q.s - p) * spt - (o.raw && q.raw ? q.rawPre : q.pre), late = Math.max(0, t0 - at); if (late >= b.duration - .02) continue; const s = node(ctx, 'BufferSource', { buffer: b }), g = node(ctx, 'Gain', { gain: late ? 0 : 1 }), st = at + late; if (late) { g.gain.setValueAtTime(0, st); g.gain.linearRampToValueAtTime(1, st + .03); } chain(s, g, o.raw && q.raw ? rg : v.in); s.start(st, late); live.push([s, g]); s.onended = () => { s.disconnect(); g.disconnect(); live = live.filter(l => l[0] !== s); }; dip.gain.setTargetAtTime(-2.4, st + .1, .08); dip.gain.setTargetAtTime(0, at + b.duration - .2, .15); }
      },
      halt() { const t = ctx.currentTime; for (const [s, g] of live) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, .012); try { s.stop(t + .08); } catch {} } live = []; dip.gain.cancelScheduledValues(t); dip.gain.setTargetAtTime(0, t, .05); }
    }; return api;
  }

  return { desk, voice, BASE, db };
})();
