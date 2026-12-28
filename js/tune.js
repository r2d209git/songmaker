/* 노래 다듬기: 잡음 줄이기 → 부른 음을 멜로디에 짝짓기 → 음정과 박자를 세기만큼만 당기기(목소리 색은 그대로) → 고르게.
   화면과 무관한 계산만 있어서 워커와 Node 양쪽에서 돈다. 원본은 바꾸지 않는다. */
(globalThis.SM ??= {}).tune = (() => {
  const P = SM.pitch, HOP = .01, OFF = .025;
  /* 세기: dz 이만큼 어긋난 것은 그냥 둠(반음 단위), k 당기는 정도, far 이보다 멀면 안 건드림, drift 음 안에서 흘러내리는 것을 당기는 정도, glide 옮겨 가는 시간(초), tdz/tk 박자 */
  const LEVEL = {
    0: { dz: 9, k: 0, far: 0, drift: 0, glide: .1, tdz: 9, tk: 0 },
    1: { dz: .10, k: .85, far: 3.2, drift: .35, glide: .12, tdz: .05, tk: .6 },
    2: { dz: .04, k: 1, far: 5, drift: .75, glide: .06, tdz: .025, tk: .85 },
    3: { dz: 0, k: 1, far: 7, drift: 1, flat: true, glide: .012, tdz: .01, tk: 1 }
  };

  /* ── 푸리에 변환 ── */
  function fft(re, im, inv) {
    const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    for (let L = 2; L <= n; L <<= 1) { const a = (inv ? 2 : -2) * Math.PI / L, h = L >> 1, wr = Math.cos(a), wi = Math.sin(a); for (let i = 0; i < n; i += L) { let cr = 1, ci = 0; for (let k = 0; k < h; k++) { const p = i + k, q = p + h, tr = re[q] * cr - im[q] * ci, ti = re[q] * ci + im[q] * cr; re[q] = re[p] - tr; im[q] = im[p] - ti; re[p] += tr; im[p] += ti; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } } }
    if (inv) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
  }
  /** 조용한 순간의 소리를 잡음으로 보고 그만큼만 덜어 낸다. 치찰음(ㅅ, ㅊ)이 튀면 그 순간만 살짝 누른다 */
  function clean(x, sr, { depth = 12, ess = 5 } = {}) {
    const N = 2048, H = 512, B = N / 2 + 1, F = Math.max(1, Math.ceil((x.length + N) / H)), win = Float64Array.from({ length: N }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / N)), out = new Float32Array(x.length), mag = [], RE = [], IM = [], lv = new Float32Array(F);
    for (let f = 0; f < F; f++) { const re = new Float64Array(N), im = new Float64Array(N), a = f * H - N + H; for (let i = 0; i < N; i++) re[i] = (x[a + i] || 0) * win[i]; fft(re, im); const m = new Float32Array(B); let s = 0; for (let k = 0; k < B; k++) { m[k] = Math.hypot(re[k], im[k]); s += m[k] * m[k]; } lv[f] = s; mag.push(m); RE.push(re); IM.push(im); }
    const inside = [...lv.keys()].filter(f => f * H - N + H >= 0 && (f + 1) * H <= x.length), order = (inside.length > 12 ? inside : [...lv.keys()]).filter(f => lv[f] > 0).sort((a, b) => lv[a] - lv[b]), q = order.slice(0, Math.max(4, order.length * .1 | 0)), top = lv[order[order.length * .9 | 0]] || 1, floor = q.length ? q.reduce((s, f) => s + lv[f], 0) / q.length : 0;
    const ns = new Float32Array(B); for (const f of q) for (let k = 0; k < B; k++) ns[k] += mag[f][k] / q.length;
    const need = Math.min(1, Math.max(0, (10 * Math.log10((floor + 1e-12) / top) + 62) / 22)), min = 10 ** (-depth * (.35 + .65 * need) / 20), hz = k => k * sr / N, k5 = Math.round(5200 * N / sr), k10 = Math.min(B - 1, Math.round(11000 * N / sr)), k1 = Math.round(300 * N / sr), k4 = Math.round(3500 * N / sr);
    let pv = new Float32Array(B).fill(1), es = 0; const ratio = mag.map(m => { let h = 0, l = 1e-9; for (let k = k5; k < k10; k++) h += m[k] * m[k]; for (let k = k1; k < k4; k++) l += m[k] * m[k]; return h / (h + l); });
    for (let f = 0; f < F; f++) {
      const g = new Float32Array(B), m = mag[f]; for (let k = 0; k < B; k++) { const s = Math.max(0, m[k] ** 2 - (1.6 * ns[k]) ** 2) / (m[k] ** 2 + 1e-12), v = Math.max(min, Math.sqrt(s)); g[k] = v > pv[k] ? pv[k] + .85 * (v - pv[k]) : pv[k] + .45 * (v - pv[k]); }
      const want = lv[f] > top * .003 && ratio[f] > .35 ? Math.min(1, (ratio[f] - .35) / .3) : 0; es += (want > es ? .8 : .35) * (want - es); const eg = 10 ** (-ess * es / 20);
      const re = RE[f], im = IM[f]; for (let k = 0; k < B; k++) { const a = Math.max(0, k - 1), b = Math.min(B - 1, k + 1); let v = (g[a] + g[k] * 2 + g[b]) / 4; if (hz(k) > 4800) v *= eg; re[k] *= v; im[k] *= v; if (k && k < N / 2) { re[N - k] *= v; im[N - k] *= v; } }
      pv = g; fft(re, im, true); const a = f * H - N + H; for (let i = 0; i < N; i++) { const p = a + i; if (p >= 0 && p < out.length) out[p] += re[i] * win[i] / 1.5; }
    }
    return { x: out, snr: 10 * Math.log10(top / (floor + 1e-12)) };
  }
  /** 스피커로 낸 박자 소리가 섞였으면 그 순간의 그 높이만 도려낸다. at: 초, hz: 소리 높이 */
  function declick(x, sr, clicks) {
    for (const [t, hz] of clicks) { const a = Math.round((t - .004) * sr), n = Math.round(.06 * sr), w = 2 * Math.PI * hz / sr, al = Math.sin(w) / 2 / 3, a0 = 1 + al, c = -2 * Math.cos(w) / a0, b0 = 1 / a0, a2 = (1 - al) / a0; let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = -400; i < n; i++) { const p = a + i; if (p < 0 || p >= x.length) continue; const v = x[p], y = b0 * v + c * x1 + b0 * x2 - c * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = y; const g = Math.min(1, Math.max(0, i / (sr * .002)), Math.max(0, (n - i) / (sr * .01))); if (g > 0) x[p] = v + g * (y - v); } }
    return x;
  }

  /** 부른 소리의 음높이. m은 10 ms마다의 높이(MIDI), 소리 없는 곳은 NaN */
  function listen(x, sr) { const y = P.down(x, sr), t = P.track(y); return { m: t.m, rms: t.rms, gate: t.gate, n: t.n }; }

  /** 부른 구간을 멜로디 음에 차례대로 짝짓는다(동적 계획법). 반환: 음마다 시작·끝 칸(10 ms) */
  function align({ m, rms, n }, T, dp) {
    const N = T.length, big = 1e9; if (!n || !N) return [];
    const jump = new Float32Array(n); let mx = 1e-9; for (const v of rms) mx = Math.max(mx, v);
    for (let f = 2; f < n - 2; f++) { const v = !Number.isNaN(m[f]), u = Number.isNaN(m[f - 1]); let e = 0; if (v && u) e = .9; else if (v) { const d = Math.abs((m[f + 1] || m[f]) - (m[f - 2] || m[f])); if (d > .6) e = Math.min(.7, d * .35); const dip = rms[f + 2] - rms[f - 1]; if (rms[f - 1] < rms[f + 2] * .72 && rms[f + 2] > mx * .15) e = Math.max(e, Math.min(.8, dip / mx * 2.2)); } jump[f] = e; }
    let cost = new Float32Array(N).fill(big), run = new Int32Array(N); cost[0] = 0; const back = [];
    for (let f = 0; f < n; f++) {
      const t = f * HOP + OFF, nc = new Float32Array(N).fill(big), nr = new Int32Array(N), bk = new Uint8Array(N);
      for (let i = 0; i < N; i++) {
        const stay = cost[i], go = i && run[i - 1] >= 4 ? cost[i - 1] + 1.1 - jump[f] : big; let c, r; if (go < stay) { c = go; r = 1; bk[i] = 1; } else { c = stay; r = run[i] + 1; } if (c >= big) continue;
        const early = Math.max(0, T[i].t0 - .1 - t), late = Math.max(0, t - T[i].t1 - .1); let z = Math.min(1.2, (early * 2.6) ** 2 + (late * 2.6) ** 2); if (!Number.isNaN(m[f])) z += Math.min(2.4, Math.max(0, Math.abs(m[f] - T[i].p - dp) - .25)) * .24; else z *= .4; nc[i] = c + z; nr[i] = r;
      } cost = nc; run = nr; back.push(bk);
    }
    let i = N - 1; const seg = T.map(() => ({ a: 0, b: 0 })); seg[i].b = n; for (let f = n - 1; f > 0; f--) if (back[f][i]) { seg[i].a = f; if (i) seg[--i].b = f; }
    // 음의 시작은 첫 울림(모음)으로. 자음은 그 앞에 붙어 함께 움직인다
    return seg.map((g, k) => { let a = g.a, b = g.b; while (a < b && Number.isNaN(m[a])) a++; while (b > a && Number.isNaN(m[b - 1])) b--; const v = []; for (let f = a; f < b; f++) if (!Number.isNaN(m[f])) v.push(m[f]); if (v.length < 4) return { k, a: g.a, b: g.b, miss: true }; const L = b - a, core = []; for (let f = a + Math.min(12, L * .25 | 0); f < b - Math.min(8, L * .2 | 0); f++) if (!Number.isNaN(m[f])) core.push(m[f]); return { k, a, b, c: P.med(core.length ? core : v) }; });
  }

  /** 울리는 구간마다 성대가 한 번 떨릴 때의 꼭짓점을 찾는다 */
  function marks(x, sr, { m, n }) {
    const M = [], at = s => { const f = (s / sr - OFF) / HOP, i = Math.max(0, Math.min(n - 1, Math.round(f))); return m[i]; }, U = Math.round(sr * .005); let s = 0, runs = [], a = -1;
    for (let f = 0; f <= n; f++) { const v = f < n && !Number.isNaN(m[f]); if (v && a < 0) a = f; if (!v && a >= 0) { if (f - a >= 4) runs.push([a, f]); a = -1; } }
    const fill = to => { while (s + U * 1.5 < to) { M.push({ t: s, v: 0 }); s += U; } };
    for (const [fa, fb] of runs) {
      const A = Math.max(0, Math.round((fa * HOP + OFF - .012) * sr)), E = Math.min(x.length, Math.round((fb * HOP + OFF + .008) * sr)); if (E - A < sr * .02) continue;
      const vals = []; for (let f = fa; f < fb; f++) vals.push(m[f]); const f0 = 440 * 2 ** ((P.med(vals) - 69) / 12), pad = Math.round(sr / f0) * 3, z = new Float32Array(E - A + 2 * pad); for (let i = 0; i < z.length; i++) z[i] = x[A - pad + i] || 0;
      // 기본음 하나만 남도록 앞뒤로 걸러, 꼭짓점이 이웃 떨림과 헷갈리지 않게 한다
      const w = Math.tan(Math.PI * Math.min(.45, f0 * 1.35 / sr)), q = Math.SQRT1_2, nn = 1 / (1 + w / q + w * w), b0 = w * w * nn, a1 = 2 * (w * w - 1) * nn, a2 = (1 - w / q + w * w) * nn;
      for (let pass = 0; pass < 4; pass++) { let x1 = 0, x2 = 0, y1 = 0, y2 = 0; const fw = pass % 2 === 0; for (let i = 0; i < z.length; i++) { const k = fw ? i : z.length - 1 - i, v = z[k], y = b0 * (v + 2 * x1 + x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = y; z[k] = y; } }
      const g = p => z[p - A + pad] ?? 0, peak = (c, r) => { let b = Math.max(A, Math.round(c - r)); for (let i = b; i <= Math.min(E - 1, c + r); i++) if (g(i) > g(b)) b = i; const l = g(b - 1), o = g(b), h = g(b + 1), d = l - 2 * o + h; return b + (d < 0 ? .5 * (l - h) / d : 0); };
      const T0 = p => { const v = at(p); return sr / (440 * 2 ** (((Number.isNaN(v) ? P.med(vals) : v) - 69) / 12)); }; let best = A, bv = -1; for (let i = A; i < E; i += 8) if (g(i) > bv) { bv = g(i); best = i; }
      const mid = peak(best, T0(best) * .5), L = [mid]; for (let p = mid; ;) { const T = T0(p), c = p + T; if (c + T * .3 > E) break; p = peak(c, T * .22); if (p <= L.at(-1) + T * .5) break; L.push(p); } const K = []; for (let p = mid; ;) { const T = T0(p), c = p - T; if (c - T * .3 < A) break; const q0 = peak(c, T * .22); if (q0 >= p - T * .5) break; p = q0; K.push(p); }
      const all = [...K.reverse(), ...L]; if (all.length < 3) continue; fill(all[0]); for (const t of all) if (!M.length || t > M.at(-1).t + 8) M.push({ t, v: 1 }); s = Math.round(all.at(-1)) + U;
    }
    fill(x.length + U); return M;
  }

  /** 겹쳐 더하기: 떨림 한 번씩을 떼어 새 간격과 새 시각에 다시 놓는다. ratio(초)는 높이 배율, inv(초)는 새 시각 → 원래 시각 */
  function rebuild(x, sr, M, ratio, inv, len) {
    const out = new Float32Array(len), sum = new Float32Array(len), K = M.length; if (K < 3) return x.slice(0, len); let u = null, k = 0; const span = i => (i + 1 < K ? M[i + 1].t - M[i].t : M[i].t - M[i - 1].t), prev = i => i ? M[i].t - M[i - 1].t : span(0);
    const get = p => { const i = Math.floor(p), f = p - i; if (f < 1e-4) return x[i] || 0; const a = x[i - 1] || 0, b = x[i] || 0, c = x[i + 1] || 0, d = x[i + 2] || 0; return b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))); };
    // 첫 자리: 원래 표시와 새 시각이 어긋나지 않게 맞춘다
    u = 0; { let lo = 0; while (lo < len && inv(lo / sr) * sr < M[0].t) lo += 16; u = lo; }
    let guard = 0; while (u < len + 2000 && guard++ < 5e5) {
      const src = inv(u / sr) * sr; while (k + 1 < K && Math.abs(M[k + 1].t - src) <= Math.abs(M[k].t - src)) k++; while (k > 0 && Math.abs(M[k - 1].t - src) < Math.abs(M[k].t - src)) k--;
      const c = M[k], r = c.v ? ratio(c.t / sr) : 1, st = Math.max(24, span(k) / r), L = Math.max(prev(k), Math.min(st, prev(k) * 1.6)), R = Math.max(span(k), Math.min(st, span(k) * 1.6)), a = Math.ceil(u - L), b = Math.floor(u + R), d = c.t - u;
      for (let i = Math.max(0, a); i <= b && i < len; i++) { const e = i - u, w = .5 + .5 * Math.cos(Math.PI * (e < 0 ? e / L : e / R)); out[i] += get(i + d) * w; sum[i] += w; } u += st;
    }
    for (let i = 0; i < len; i++) if (sum[i] > .02) out[i] /= Math.max(.35, sum[i]); return out;
  }

  /** notes: 부른 소리 안에서의 자리(초)와 높이 [{t0,t1,p}]. 반환: 다듬은 소리와, 음마다 얼마나 어긋났는지 */
  function run(x0, sr, notes, o = {}) {
    const lv = LEVEL[o.level ?? 1], dpKey = o.dp || 0, rate = o.rate || 1, { x, snr } = clean(o.clicks?.length ? declick(Float32Array.from(x0), sr, o.clicks) : x0, sr, o), L = listen(x, sr), m = L.m;
    // 한 옥타브 위나 아래로 불러도 그대로 둔다
    const df = []; for (let f = 0; f < L.n; f++) if (!Number.isNaN(m[f])) { const t = f * HOP + OFF, q = notes.find(n => t >= n.t0 && t < n.t1); if (q) df.push(m[f] - q.p); } const oct = 12 * Math.round(P.med(df) / 12) || 0;
    const A = align(L, notes, oct), rep = A.map((g, k) => g.miss ? { miss: true } : { cents: Math.round((g.c - notes[k].p - oct) * 100), late: Math.round((g.a * HOP + OFF - notes[k].t0) * 1000), a: g.a * HOP + OFF, b: g.b * HOP + OFF });
    // 높이: 음마다 가운데 높이의 차이를 당기고, 떨림과 꺾임은 남긴다
    const cor = new Float32Array(L.n); A.forEach((g, k) => {
      if (g.miss) return; const p = notes[k].p + oct, d = p - g.c, a = Math.abs(d), pull = a > lv.far ? 0 : Math.sign(d) * Math.max(0, a - lv.dz) * lv.k, start = k ? Math.max(A[k - 1].b, g.a - 6) : Math.max(0, g.a - 6), end = A[k + 1] ? A[k + 1].a : L.n;
      const W = lv.flat ? 1 : 11, slow = f => { let s = 0, c = 0; for (let j = -W; j <= W; j++) { const v = m[f + j]; if (f + j >= g.a && f + j < g.b && !Number.isNaN(v)) { s += v; c++; } } return c ? s / c : g.c; };
      for (let f = start; f < end; f++) { let c = pull; if (f >= g.a && f < g.b && a <= lv.far) { if (lv.flat) c = Number.isNaN(m[f]) ? pull : p - m[f]; else if (g.b - g.a > 25) { const body = Math.min(1, Math.max(0, (f - g.a - 8) / 10)), dr = g.c - slow(f); c += Math.max(-1, Math.min(1, dr)) * lv.drift * body; } } cor[f] = c; }
    });
    const w = Math.max(0, Math.round(lv.glide / HOP / 2)), sm = new Float32Array(L.n); for (let pass = 0; pass < 2; pass++) { const s = pass ? sm.slice() : cor; for (let f = 0; f < L.n; f++) { let a = 0, c = 0; for (let j = -w; j <= w; j++) if (f + j >= 0 && f + j < L.n) { a += s[f + j]; c++; } sm[f] = a / c; } }
    // 박자: 음의 시작을 정한 자리로. 늘이고 줄이는 정도가 지나치면 덜 당긴다
    const on = A.map((g, k) => g.miss ? null : { a: g.a * HOP + OFF, want: notes[k].t0 }).filter(Boolean), pts = on.map(q => { const d = q.want - q.a, e = Math.sign(d) * Math.max(0, Math.abs(d) - lv.tdz) * lv.tk; return { a: q.a, z: q.a + Math.max(-.25, Math.min(.25, e)) }; });
    for (let it = 0; it < 12; it++) for (let i = 1; i < pts.length; i++) { const p = pts[i - 1], q = pts[i], da = q.a - p.a, r = (q.z - p.z) / da; if (r < .68 || r > 1.45) { const t = r < .68 ? .7 : 1.42, fix = (t * da - (q.z - p.z)) / 2; q.z += fix; p.z -= fix; } }
    const map = [{ a: 0, z: 0 }]; if (pts.length) { const f = pts[0], sh = f.z - f.a, lead = Math.max(0, f.a - .12); if (lead > .02) map.push({ a: lead, z: Math.max(.01, lead + sh) }); map.push(...pts.filter(p => p.a > map.at(-1).a + .01 && p.z > map.at(-1).z + .01)); } const end = x.length / sr, l = map.at(-1); map.push({ a: Math.max(end, l.a + .02), z: Math.max(end, l.a + .02) + (l.z - l.a) });
    for (const p of map) p.z *= rate; const len = Math.round(map.at(-1).z * sr); let j = 0; const inv = t => { while (j + 1 < map.length - 1 && t >= map[j + 1].z) j++; while (j > 0 && t < map[j].z) j--; const p = map[j], q = map[j + 1]; return p.a + (t - p.z) * (q.a - p.a) / Math.max(1e-6, q.z - p.z); };
    const base = 2 ** (dpKey / 12), ratio = t => { const f = (t - OFF) / HOP, i = Math.max(0, Math.min(L.n - 1, Math.floor(f))), g = Math.min(1, Math.max(0, f - i)), v = (sm[i] || 0) * (1 - g) + (sm[Math.min(L.n - 1, i + 1)] || 0) * g; return base * 2 ** (v / 12); };
    const M = marks(x, sr, L); let y = rebuild(x, sr, M, ratio, inv, len);
    // 고르게: 울리는 곳의 크기를 맞춘다
    const sung = []; for (let f = 0; f < L.n; f++) if (!Number.isNaN(m[f]) && L.rms[f] > L.gate) sung.push(L.rms[f]); sung.sort((a, b) => b - a); const loud = Math.sqrt(sung.slice(0, Math.max(1, sung.length * .7 | 0)).reduce((s, v) => s + v * v, 0) / Math.max(1, sung.length * .7 | 0)) || 0, gain = loud > 1e-5 ? Math.min(40, .126 / loud) : 0; for (let i = 0; i < y.length; i++) y[i] *= gain;
    // 앞뒤의 숨소리 밖은 조용히
    const s0 = pts.length ? Math.max(0, pts[0].z * rate - .32) : 0, s1 = pts.length ? Math.min(len / sr, (map.at(-1).z / rate - (end - Math.min(end, A.filter(g => !g.miss).at(-1).b * HOP + OFF))) * rate + .22) : len / sr, fa = Math.round(sr * .03), fb = Math.round(sr * .12), i0 = Math.round(s0 * sr), i1 = Math.round(s1 * sr); for (let i = 0; i < y.length; i++) { const g = i < i0 ? 0 : i < i0 + fa ? (i - i0) / fa : i > i1 ? 0 : i > i1 - fb ? (i1 - i) / fb : 1; if (g < 1) y[i] *= g; }
    let clip = 0, pk = 0; for (const v of x0) { const a = Math.abs(v); if (a > pk) pk = a; if (a > .985) clip++; }
    return { y, gain, rep, oct, snr, peak: pk, clip, level: loud, sung: sung.length * HOP };
  }
  /** 부른 줄이 통째로 얼마나 밀렸는지(초). 음마다 고르게 밀렸을 때만 준다 */
  function shift(rep) { const d = rep.filter(r => !r.miss).map(r => r.late / 1000); if (d.length < 4) return 0; const m = P.med(d), mad = P.med(d.map(v => Math.abs(v - m))); return mad < .06 && Math.abs(m) > .02 ? m - .02 : 0; }
  return { run, clean, declick, listen, align, marks, rebuild, shift, fft, LEVEL };
})();
