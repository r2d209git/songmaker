/* 녹음기: 박자 소리를 내면서 마이크 소리를 오디오 시계에 맞춰 담는다. PWA로 옮겨도 그대로 쓴다. */
(globalThis.SM ??= {}).mic = (() => {
  const CLICK = [2600, 3300];
  function click(ctx, t, hi, dst = ctx.destination, g = .5) { const o = ctx.createOscillator(), a = ctx.createGain(); o.frequency.value = CLICK[+hi]; a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.001, t + .03); o.connect(a); a.connect(dst); o.start(t); o.stop(t + .035); }
  /** 스피커에서 난 박자 소리가 마이크에 담겼으면, 그 간격으로 실제 지연을 잰다. 이어폰이면 null */
  function heard(x, sr, at, hi) {
    const n = sr * .02 | 0, st = 6, m = sr * .45 / st | 0, sum = new Float32Array(m); let used = 0;
    at.forEach((t, k) => { const f = 2 * Math.PI * CLICK[+hi[k]] / sr, s0 = t * sr | 0; if (s0 < 0 || s0 + m * st + n > x.length) return; used++; const r = new Float32Array(m); let mx = 1e-9; for (let l = 0; l < m; l++) { let c = 0, s = 0; for (let i = 0; i < n; i++) { const v = x[s0 + l * st + i] * Math.exp(-i / sr / .0055); c += v * Math.cos(f * i); s += v * Math.sin(f * i); } r[l] = Math.hypot(c, s); mx = Math.max(mx, r[l]); } for (let l = 0; l < m; l++) sum[l] += r[l] / mx; });
    if (used < 3) return null; let b = 0; for (let l = 1; l < m; l++) if (sum[l] > sum[b]) b = l; const med = Float32Array.from(sum).sort()[m >> 1];
    return sum[b] > used * .8 && sum[b] > med * 5 ? b * st / sr : null;
  }
  /** 소리만 담는다. 돌려주는 stop()은 {x, sr, z}: z는 첫 표본의 오디오 시각 */
  async function capture(ctx, { onlevel = () => {}, max = 120, echo = false, keep = true } = {}) {
    if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error('mic'), { name: 'NotAllowedError' });
    const ms = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: echo, noiseSuppression: false, autoGainControl: false, channelCount: 1 } }); await ctx.resume();
    const src = ctx.createMediaStreamSource(ms), mute = ctx.createGain(), parts = []; mute.gain.value = 0; mute.connect(ctx.destination); let first = null, got = 0, node, live = true, ok; const ready = new Promise(r => ok = r);
    const take = (f, x) => { if (!live || got > max * ctx.sampleRate) return; if (first === null) { first = f; ok(); } if (keep) parts.push([f, x]); got = f - first + x.length; let p = 0; for (const v of x) p = Math.max(p, Math.abs(v)); onlevel(p, x); };
    try { await ctx.audioWorklet.addModule('js/capture.js'); node = new AudioWorkletNode(ctx, 'capture'); node.port.onmessage = e => take(e.data.f, e.data.x); }
    catch { node = ctx.createScriptProcessor(4096, 1, 1); let f = Math.round(ctx.currentTime * ctx.sampleRate); node.onaudioprocess = e => { const x = new Float32Array(e.inputBuffer.getChannelData(0)); take(f, x); f += x.length; }; }
    src.connect(node); node.connect(mute); await Promise.race([ready, new Promise(r => setTimeout(r, 2500))]);
    return { get dead() { return first === null || ms.getTracks().some(t => t.readyState !== 'live'); }, label: ms.getAudioTracks()[0]?.label || '', stop() { live = false; ms.getTracks().forEach(t => t.stop()); try { src.disconnect(); node.disconnect(); } catch {} mute.disconnect(); const x = new Float32Array(keep ? got : 0); for (const [f, p] of parts) x.set(p.subarray(0, Math.max(0, got - (f - first))), f - first); return { x, sr: ctx.sampleRate, z: (first ?? 0) / ctx.sampleRate }; } };
  }
  async function start(ctx, { bpm, beats = 4, audible = true, max = 62, onbeat = () => {}, onlevel = () => {}, onstop = () => {} }) {
    if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error('mic'), { name: 'NotAllowedError' });
    const ms = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 } });
    await ctx.resume(); const src = ctx.createMediaStreamSource(ms), mute = ctx.createGain(); mute.gain.value = 0; mute.connect(ctx.destination);
    const parts = []; let first = null, got = 0, node, live = true; const take = (f, x) => { if (!live) return; if (first === null) first = f; parts.push([f, x]); got = f - first + x.length; let p = 0; for (const v of x) p = Math.max(p, Math.abs(v)); onlevel(p, x); if (got > max * ctx.sampleRate) stop(); };
    try { await ctx.audioWorklet.addModule('js/capture.js'); node = new AudioWorkletNode(ctx, 'capture'); node.port.onmessage = e => take(e.data.f, e.data.x); }
    catch { node = ctx.createScriptProcessor(4096, 1, 1); let f = Math.round(ctx.currentTime * ctx.sampleRate); node.onaudioprocess = e => { const x = new Float32Array(e.inputBuffer.getChannelData(0)); take(f, x); f += x.length; }; }
    src.connect(node); node.connect(mute);
    const bt = 60 / bpm, t0 = ctx.currentTime + .35, bar1 = t0 + beats * bt, cl = [], ch = []; let k = 0;
    const tm = setInterval(() => { while (t0 + k * bt < ctx.currentTime + .25) { const t = t0 + k * bt, hi = k % 4 === 0; if (k < beats || audible) click(ctx, t, hi, ctx.destination, k < beats ? .6 : .35); if (k < beats) { cl.push(t); ch.push(hi); } const n = k; setTimeout(() => live && onbeat(n - beats), Math.max(0, (t - ctx.currentTime) * 1000)); k++; } }, 60);
    function stop() {
      if (!live) return; live = false; clearInterval(tm); ms.getTracks().forEach(t => t.stop()); try { src.disconnect(); node.disconnect(); } catch {} mute.disconnect();
      const sr = ctx.sampleRate, x = new Float32Array(got); for (const [f, p] of parts) x.set(p.subarray(0, Math.max(0, got - (f - first))), f - first);
      const z = (first ?? 0) / sr, lat = heard(x, sr, cl.map(t => t - z), ch), guess = (ctx.outputLatency || ctx.baseLatency || .02) + .03;
      onstop({ x, sr, bar1: bar1 - z + (lat ?? Math.min(.35, guess)), measured: lat !== null, lat: lat ?? guess });
    }
    return { stop, bar1 };
  }
  return { start, capture, click, heard, CLICK };
})();
