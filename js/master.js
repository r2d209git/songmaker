/* 마지막 다듬기: 곡 전체의 크기를 재서 목표에 맞추고, 튀는 곳만 앞서 보며 눌러 찌그러짐을 막는다. 화면과 무관해서 워커에서도 돈다. */
(globalThis.SM ??= {}).master = (() => {
  const db = v => 10 ** (v / 20);
  /** 귀가 느끼는 크기(LUFS, ITU-R BS.1770). from/to는 초, w는 표본마다 곱할 값 */
  function loudness(ch, sr, from = 0, to = 1e9, w = null) {
    const a = Math.max(0, Math.round(from * sr)), n = Math.min(ch[0].length, Math.round(to * sr)) - a, hop = Math.round(sr * .1), blk = hop * 4, cnt = Math.max(0, Math.floor(n / hop) - 3), E = new Float64Array(cnt);
    const S = () => { const K = Math.tan(Math.PI * 1681.97 / sr), Vh = db(3.99984), Vb = Vh ** .49966, Q = .70718, d = 1 + K / Q + K * K; return [(Vh + Vb * K / Q + K * K) / d, 2 * (K * K - Vh) / d, (Vh - Vb * K / Q + K * K) / d, 2 * (K * K - 1) / d, (1 - K / Q + K * K) / d]; }, H = () => { const K = Math.tan(Math.PI * 38.1355 / sr), Q = .50033, d = 1 + K / Q + K * K; return [2 * (K * K - 1) / d, (1 - K / Q + K * K) / d]; }, [b0, b1, b2, a1, a2] = S(), [c1, c2] = H();
    for (const c of ch) { let x1 = 0, x2 = 0, y1 = 0, y2 = 0, z1 = 0, z2 = 0, s = 0, h = 0; const q = []; for (let i = 0; i < n; i++) { const v = c[a + i] * (w ? w[a + i] : 1), y = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2, z = y - 2 * y1 + y2 - c1 * z1 - c2 * z2; x2 = x1; x1 = v; y2 = y1; y1 = y; z2 = z1; z1 = z; s += z * z; if (++h === hop) { q.push(s); s = 0; h = 0; const k = q.length - 4; if (k >= 0 && k < cnt) E[k] += (q[k] + q[k + 1] + q[k + 2] + q[k + 3]) / blk; } } }
    const L = [...E].filter(e => e > 1.17e-7); if (!L.length) return -70; const m = L.reduce((s, v) => s + v, 0) / L.length, k = L.filter(e => e > m * .1); return -.691 + 10 * Math.log10(k.reduce((s, v) => s + v, 0) / k.length);
  }
  /** ch를 그 자리에서 고친다. 반환: 크기, 가장 많이 누른 정도(dB) */
  function run(ch, sr, target = -14, ceil = -1.2) {
    const C = db(ceil), n = ch[0].length, W = Math.round(sr * .004), rel = Math.exp(-1 / (sr * .09)), R = W + 2, need = new Float32Array(n), G = new Float32Array(n), qi = new Int32Array(R), qv = new Float32Array(R); let g = db(target - loudness(ch, sr)), worst = 1, lufs = -70;
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < n; i++) { let p = 0; for (const c of ch) { const v = Math.abs(c[i]), w = Math.abs((c[i] + (c[i + 1] || 0)) * .5636 - ((c[i - 1] || 0) + (c[i + 2] || 0)) * .0636); if (v > p) p = v; if (w > p) p = w; } p *= g; need[i] = p > C ? C / p : 1; }
      let a = 0, b = 0, e = 1; for (let i = 0; i < n + W; i++) { if (i < n) { while (b > a && qv[(b - 1) % R] >= need[i]) b--; qi[b % R] = i; qv[b % R] = need[i]; b++; } const k = i - W; if (k >= 0) { while (qi[a % R] < k) a++; const m = qv[a % R]; e = m < e ? m : m + (e - m) * rel; G[k] = Math.min(e, m); } }
      let s = W * G[0]; worst = 1; for (let i = 0; i < n; i++) { s += G[i] - (i >= W ? G[i - W] : G[0]); need[i] = Math.min(1, s / W); if (need[i] < worst) worst = need[i]; }
      lufs = loudness(ch, sr, 0, 1e9, need) + 20 * Math.log10(g); if (pass) break; const more = target - lufs; if (more < .15) break; g *= db(Math.min(3, more)); // 누르며 작아진 만큼 한 번만 더 올린다
    }
    let pk = 0; for (const c of ch) for (let i = 0; i < n; i++) { const v = Math.max(-C, Math.min(C, c[i] * g * need[i])); c[i] = v; if (v > pk || -v > pk) pk = Math.abs(v); } return { lufs, reduce: 20 * Math.log10(worst), peak: 20 * Math.log10(pk + 1e-9) };
  }
  return { loudness, run };
})();
