/* 음 읽기: 흥얼거림 소리(PCM) → 음표. 화면과 무관한 계산만 있어서 워커와 Node 양쪽에서 돈다. */
(globalThis.SM ??= {}).pitch = (() => {
  const HOP = 0.01, FS = 8000;
  const med = a => { if (!a.length) return 0; const b = [...a].sort((x, y) => x - y), h = b.length >> 1; return b.length % 2 ? b[h] : (b[h - 1] + b[h]) / 2; };

  /** 저역만 남기며 8 kHz로 줄인다(박자 딸깍 소리와 쉭쉭 소리는 여기서 빠진다) */
  function down(x, sr, fc = 1300) {
    const r = sr / FS, half = Math.ceil(r * 14), n = Math.floor(x.length / r), y = new Float32Array(n), w = fc / sr;
    const T = 32, tab = Array.from({ length: T }, (_, q) => {
      const k = new Float32Array(2 * half + 1); let s = 0;
      for (let i = -half; i <= half; i++) { const u = i - q / T, v = 2 * w * u, c = Math.abs(u) < 1e-6 ? 1 : Math.sin(Math.PI * v) / (Math.PI * v); k[i + half] = c * (.5 + .5 * Math.cos(Math.PI * Math.min(1, Math.abs(u) / (half + 1)))); s += k[i + half]; }
      return k.map(v => v / s);
    });
    for (let i = 0; i < n; i++) {
      const c = i * r, a = Math.floor(c), k = tab[Math.min(T - 1, ((c - a) * T) | 0)]; let s = 0;
      for (let j = -half; j <= half; j++) { const p = a + j; if (p >= 0 && p < x.length) s += x[p] * k[j + half]; }
      y[i] = s;
    }
    // 웅웅거림(65 Hz 아래) 줄이기
    const al = Math.exp(-2 * Math.PI * 55 / FS); let px = 0, py = 0;
    for (let i = 0; i < n; i++) { const v = al * (py + y[i] - px); px = y[i]; py = v; y[i] = v; }
    return y;
  }

  /** 10 ms마다 음높이 후보를 뽑고, 앞뒤로 가장 매끄러운 길을 고른다 */
  function track(x) {
    const W = 400, lo = 9, hi = 118, hop = FS * HOP, n = Math.max(0, Math.floor((x.length - W - hi) / hop));
    const C = [], rms = new Float32Array(n), d = new Float32Array(hi + 2), c = new Float32Array(hi + 2);
    for (let f = 0; f < n; f++) {
      const s = f * hop; let e = 0;
      for (let j = 0; j < W; j++) e += x[s + j] * x[s + j];
      rms[f] = Math.sqrt(e / W);
      let sum = 0; d[0] = 0; c[0] = 1;
      for (let t = 1; t <= hi + 1; t++) { let q = 0; for (let j = 0; j < W; j++) { const v = x[s + j] - x[s + j + t]; q += v * v; } d[t] = q; sum += q; c[t] = sum > 0 ? q * t / sum : 1; }
      const cand = [];
      for (let t = lo; t <= hi; t++) if (c[t] < c[t - 1] && c[t] <= c[t + 1] && c[t] < .5) {
        const a = c[t - 1], b = c[t], g = c[t + 1], q = a - 2 * b + g, p = t + (q > 0 ? .5 * (a - g) / q : 0);
        cand.push([69 + 12 * Math.log2(FS / p / 440), b + .0016 * t]); // 같은 값이면 짧은 주기(높은 옥타브)를 살짝 선호
      }
      cand.sort((a, b) => a[1] - b[1]); C.push(cand.slice(0, 5));
    }
    const sorted = Float32Array.from(rms).sort(), top = sorted[(n * .95) | 0] || 0, floor = sorted[(n * .08) | 0] || 0, gate = Math.max(top * .1, Math.min(floor * 2.2, top * .3), 2e-4);
    // Viterbi: 마지막 칸은 '소리 없음'
    let prev = [0], prevC = []; const back = [];
    for (let f = 0; f < n; f++) {
      const cs = C[f], quiet = rms[f] < gate, cur = [], bk = [], m = prevC.length;
      const emU = quiet ? 0 : .42;
      for (let i = 0; i <= cs.length; i++) {
        const un = i === cs.length, em = un ? emU : cs[i][1] * 1.6 + (quiet ? 1.2 : 0); let best = 1e9, bi = 0;
        for (let j = 0; j <= m; j++) {
          const pu = j === m, tr = un && pu ? 0 : un || pu ? .35 : Math.min(1.6, Math.max(0, Math.abs(cs[i][0] - prevC[j][0]) - .35) * .35), v = prev[j] + tr;
          if (v < best) { best = v; bi = j; }
        }
        cur.push(best + em); bk.push(bi);
      }
      back.push(bk); prev = cur; prevC = cs;
    }
    const m = new Float32Array(n).fill(NaN); let i = n ? prev.indexOf(Math.min(...prev)) : 0;
    for (let f = n - 1; f >= 0; f--) { if (i < C[f].length) m[f] = C[f][i][0]; i = back[f][i]; }
    return { m, rms, gate, n };
  }

  /** 음높이 곡선 → 평평한 토막(음). 바꿀 때마다 벌점을 줘서 떨림과 미끄러짐을 한 음으로 묶는다 */
  function segment({ m, rms, n }) {
    const runs = [], segs = []; let a = -1;
    for (let f = 0; f <= n; f++) { const v = f < n && !Number.isNaN(m[f]); if (v && a < 0) a = f; if (!v && a >= 0) { if (f - a >= 6) runs.push([a, f]); a = -1; } }
    // 30 ms 이하로 끊긴 틈은 잇되, 소리가 크게 꺼졌으면 그대로 둔다
    const env = new Float32Array(n); for (let f = 0; f < n; f++) { let s = 0, c = 0; for (let j = -1; j <= 1; j++) if (rms[f + j] !== undefined) { s += rms[f + j]; c++; } env[f] = s / c; }
    for (const [s, e] of runs) {
      const L = e - s, x = Float32Array.from(m.subarray(s, e)); const y = x.map((_, i) => med([...x.subarray(Math.max(0, i - 2), i + 3)]));
      const lo = Math.min(...y) - .4, S = Math.ceil((Math.max(...y) + .4 - lo) / .2) + 1, cost = new Float32Array(S), bk = [], LAM = 3.4;
      for (let i = 0; i < L; i++) {
        let bj = 0; for (let j = 1; j < S; j++) if (cost[j] < cost[bj]) bj = j;
        const bb = new Int16Array(S), cb = cost[bj];
        for (let j = 0; j < S; j++) { const stay = cost[j], go = cb + (i ? LAM : 0), dv = Math.abs(y[i] - (lo + j * .2)); bb[j] = stay <= go ? j : bj; cost[j] = Math.min(stay, go) + Math.min(1.5, (dv / .55) ** 2) * .5; }
        bk.push(bb);
      }
      let j = 0; for (let k = 1; k < S; k++) if (cost[k] < cost[j]) j = k; const path = new Int16Array(L);
      for (let i = L - 1; i >= 0; i--) { path[i] = j; j = bk[i][j]; }
      let p = 0; for (let i = 1; i <= L; i++) if (i === L || path[i] !== path[i - 1]) { segs.push({ a: s + p, b: s + i, run: s }); p = i; }
    }
    // 같은 높이로 다시 시작한 음: 소리 크기가 움푹 꺼졌다 살아난 곳에서 나눈다
    const cut = [];
    for (const g of segs) {
      let st = g.a;
      for (let f = g.a + 7; f < g.b - 7; f++) {
        if (env[f] > env[f - 1] || env[f] > env[f + 1]) continue;
        let l = 0, r = 0; for (let j = 1; j <= 14; j++) { if (f - j >= st) l = Math.max(l, env[f - j]); if (f + j < g.b) r = Math.max(r, env[f + j]); }
        if (env[f] < .62 * Math.min(l, r) && f - st >= 7) { cut.push({ a: st, b: f, run: g.run }); st = f; f += 6; }
      }
      cut.push({ a: st, b: g.b, run: g.run });
    }
    const val = g => { const L = g.b - g.a, a = g.a + Math.min(12, Math.round(L * .25)), b = g.b - Math.min(6, Math.round(L * .15)); return med([...m.subarray(a, Math.max(a + 1, b))].filter(v => !Number.isNaN(v))); };
    let out = cut.map(g => ({ ...g, p: val(g) }));
    // 아주 짧은 토막(미끄러지는 중간)은 이웃에 붙인다
    for (let pass = 0; pass < 3; pass++) for (let i = 0; i < out.length; i++) {
      const g = out[i], L = g.b - g.a; if (L >= 9) continue;
      const q = out[i + 1], p = out[i - 1], jq = q && q.a - g.b <= 2, jp = p && g.a - p.b <= 2;
      if (jq && (!jp || Math.abs(q.p - g.p) <= Math.abs(p.p - g.p) + 2)) { q.a = g.a; out.splice(i--, 1); }
      else if (jp) { p.b = g.b; out.splice(i--, 1); }
      else if (L < 7) out.splice(i--, 1);
    }
    // 붙어 있고 높이 차가 반음의 절반도 안 되면(그리고 꺼진 자리가 없으면) 한 음
    for (let i = 1; i < out.length; i++) { const p = out[i - 1], g = out[i]; if (g.a - p.b <= 2 && Math.abs(g.p - p.p) < .5) { const v = Math.min(...env.subarray(Math.max(0, g.a - 2), g.a + 3)), top = Math.min(Math.max(...env.subarray(Math.max(p.a, g.a - 14), g.a + 1)), Math.max(...env.subarray(g.a, Math.min(g.b, g.a + 14)))); if (v > .62 * top) { p.b = g.b; p.p = val(p); out.splice(i--, 1); } } }
    return out.map(g => ({ a: g.a * HOP + .025, b: g.b * HOP + .025, p: g.p, e: env.subarray(g.a, g.b).reduce((s, v) => s + v, 0) / (g.b - g.a) }));
  }

  const MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10];
  const scale = k => (k.mode === 'maj' ? MAJ : MIN).map(d => (d + k.root) % 12);
  /* 음계 안에서 각 음이 얼마나 자연스러운지(로그 점수) */
  const PM = [0, -4.2, -.7, -4, -.1, -.9, -3.6, 0, -3.8, -.5, -3.2, -1.1], PN = [0, -4, -.8, 0, -4, -.6, -3.8, -.1, -.9, -3.4, -.6, -2.6];
  const prior = (k, pc) => (k.mode === 'maj' ? PM : PN)[(pc - k.root + 12) % 12];

  /** 한 조성에서 가장 그럴듯한 음 배열. 노래하다 조금씩 처지는 음정(d)도 함께 따라간다 */
  function decode(ns, key, sig = .38) {
    const D = []; for (let d = -.6; d <= .61; d += .1) D.push(d);
    let prev = null, bk = [];
    for (let i = 0; i < ns.length; i++) {
      const n = ns[i], len = Math.min(1.5, .35 + (n.b - n.a)), qs = [-1, 0, 1, 2].map(k => Math.floor(n.p) + k), cur = [];
      for (const q of qs) D.forEach((d, di) => {
        const em = -(((n.p - q - d) / sig) ** 2) / 2 + prior(key, ((q % 12) + 12) % 12) * (.45 + .35 * len) + (i === ns.length - 1 ? ((q - key.root) % 12 + 12) % 12 === 0 ? .5 : 0 : 0) - (d / .45) ** 2 * .12;
        let best = i ? -1e9 : 0, bi = -1;
        if (prev) for (let j = 0; j < prev.length; j++) { const v = prev[j], dd = Math.abs(v.di - di); if (dd > 3) continue; const iv = Math.abs(q - v.q), s = v.s - dd * dd * .22 - (iv > 12 ? 2 : iv > 7 ? .7 : iv * .05); if (s > best) { best = s; bi = j; } }
        cur.push({ q, di, s: best + em, bi });
      });
      bk.push(cur); prev = cur;
    }
    if (!prev) return { s: -1e9, q: [] };
    let j = 0; prev.forEach((v, i) => { if (v.s > prev[j].s) j = i; }); const s = prev[j].s, q = [];
    for (let i = ns.length - 1; i >= 0; i--) { q[i] = bk[i][j].q; j = bk[i][j].bi; }
    return { s, q };
  }
  const NAME = ['도', '도♯', '레', '미♭', '미', '파', '파♯', '솔', '라♭', '라', '시♭', '시'], ENG = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  /* 올림표를 쓰는 조성에서는 올림표로, 내림표를 쓰는 조성에서는 내림표로 적는다 */
  const KS = ['도', '도♯', '레', '레♯', '미', '파', '파♯', '솔', '솔♯', '라', '라♯', '시'], KF = ['도', '레♭', '레', '미♭', '미', '파', '솔♭', '솔', '라♭', '라', '시♭', '시'], ES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'], EF = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
  const names = k => [7, 2, 9, 4, 11, 6].includes((k.root + (k.mode === 'min' ? 3 : 0)) % 12) ? { ko: KS, en: ES } : { ko: KF, en: EF };
  /** 24개 조성을 모두 대 보고 점수 순으로. 전체 음정이 어긋난 만큼(off)은 먼저 뺀다 */
  function keys(ns) {
    if (!ns.length) return [];
    let c = 0, s = 0; for (const n of ns) { const w = Math.min(1, n.b - n.a), t = 2 * Math.PI * n.p; c += w * Math.cos(t); s += w * Math.sin(t); }
    const off = Math.atan2(s, c) / 2 / Math.PI, R = [];
    for (const o of off > .2 ? [off, off - 1] : off < -.2 ? [off, off + 1] : [off]) { const t = ns.map(n => ({ ...n, p: n.p - o })); for (let r = 0; r < 12; r++) for (const mode of ['maj', 'min']) { const k = { root: r, mode }, d = decode(t, k); R.push({ ...k, s: d.s - Math.abs(o) * 2.5, q: d.q, off: o }); } }
    R.sort((a, b) => b.s - a.s); const seen = new Set(); return R.filter(k => { const id = k.root + k.mode; if (seen.has(id)) return false; seen.add(id); return true; });
  }

  /** 시작 위치를 16분 칸에 앉힌다. t0 = 첫 마디 첫 박의 시각(초) */
  function quantize(ns, bpm, t0) {
    const g = 60 / bpm / 4, x = ns.map(n => (n.a - t0) / g), sg = Math.max(.3, .042 / g), W = k => { k = ((k % 16) + 16) % 16; return k % 4 === 0 ? 0 : k % 2 === 0 ? .35 : 1.15; };
    let prev = [], bk = [];
    x.forEach((v, i) => {
      const c = Math.round(v), cur = [];
      for (let k = Math.max(0, c - 2); k <= Math.max(0, c + 2); k++) { const em = ((v - k) / sg) ** 2 / 2 + W(k); let b = i ? 1e9 : 0, bi = -1; prev.forEach((p, j) => { if (p.k >= k) return; const iv = (k - p.k) - (v - x[i - 1]), s = p.s + iv * iv * .25 / sg; if (s < b) { b = s; bi = j; } }); if (b < 1e8) cur.push({ k, s: b + em, bi }); }
      if (!cur.length) cur.push({ k: Math.max(...prev.map(p => p.k)) + 1, s: 0, bi: prev.reduce((a, p, j) => p.s < prev[a].s ? j : a, 0) });
      bk.push(cur); prev = cur;
    });
    if (!prev.length) return [];
    let j = prev.reduce((a, p, i) => p.s < prev[a].s ? i : a, 0); const K = [];
    for (let i = ns.length - 1; i >= 0; i--) { K[i] = bk[i][j].k; j = bk[i][j].bi; }
    return ns.map((n, i) => {
      const nx = K[i + 1] ?? 1e9, end = (n.b - t0) / g, gap = i + 1 < ns.length ? (ns[i + 1].a - n.b) / g : 9;
      let L = Math.max(1, Math.round(end - K[i])); if (gap < .9 || K[i] + L > nx) L = nx - K[i]; return { s: K[i], l: Math.max(1, Math.min(L, 32)) };
    });
  }
  /** 녹음이 밀린 정도를 추정: 음 시작점이 8분·16분 칸에 가장 잘 앉는 작은 이동값. guess는 미리 아는 지연 */
  function lag(ns, bpm, t0, guess = 0, span = .12) {
    const g = 60 / bpm / 4; let best = [1e9, guess];
    for (let d = guess - span; d <= guess + span; d += .005) { let s = 0; for (const n of ns) { const v = (n.a - t0 - d) / g, k = Math.round(v / 2) * 2, k1 = Math.round(v); s += Math.min(((v - k) * g / .045) ** 2, ((v - k1) * g / .045) ** 2 + .9, 6); } s = s / ns.length + ((d - guess) / .09) ** 2 * .18; if (s < best[0]) best = [s, d]; }
    return best[1];
  }
  /** 빠르기를 모르는 녹음 파일: 60~140에서 가장 잘 맞는 빠르기와 첫 박 */
  function tempo(ns) {
    if (ns.length < 4) return { bpm: 90, t0: ns[0]?.a ?? 0 }; let best = { s: 1e9 };
    for (let bpm = 60; bpm <= 140; bpm++) for (const st of [0, 2, 4]) { const g = 60 / bpm / 4, t0 = ns[0].a - st * g; let d0 = lag(ns, bpm, t0, 0, .05), s = 0; for (const n of ns) { const v = (n.a - t0 - d0) / g, k2 = Math.round(v / 2) * 2, k = Math.round(v), k4 = Math.round(v / 4) * 4, z = (q, p) => ((v - q) * g / .04) ** 2 + p; s += Math.min(z(k4, 0), z(k2, .5), z(k, 1.5), 7); } s = s / ns.length + (Math.log2(bpm / 92) / .5) ** 2 * .35 + st * .06; if (s < best.s) best = { s, bpm, t0: t0 + d0 }; }
    return best;
  }

  function read(pcm, sr, o = {}) {
    const x = down(pcm, sr), tr = track(x); let ns = segment(tr);
    const from = o.from ?? -1e9; ns = ns.filter(n => n.a > from && n.b - n.a >= .07);
    const e = med(ns.map(n => n.e)); ns = ns.filter(n => n.e > e * .16);
    return { notes: ns, curve: Array.from(tr.m, v => Number.isNaN(v) ? null : Math.round(v * 20) / 20), hop: HOP, level: med([...tr.rms]) };
  }
  return { read, keys, decode, quantize, lag, tempo, scale, prior, NAME, ENG, names, med, down, track, segment };
})();
