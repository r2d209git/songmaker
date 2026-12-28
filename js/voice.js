/* 목소리 만들기의 계산 부분: 읽은 문장을 소리 조각으로 나눠 두고(enroll), 가사와 멜로디에 맞는 조각을 골라
   노래의 소리 그림(멜 스펙트럼)과 음높이 선을 만든다(sing). 소리로 바꾸는 일은 singer.js가 한다.
   화면과 무관해서 워커와 Node에서 돈다. 44.1 kHz, 512칸(11.6 ms) 단위. */
(globalThis.SM ??= {}).voice = (() => {
  const SR = 44100, N = 2048, H = 512, B = 128, K = 40, NC = 14, FR = H / SR;
  /* 한 번만 읽어 두는 문장들. 한국어 소리가 앞뒤를 바꿔 가며 고루 나오게 지었다 */
  const LINES = ['아침 해가 창가에 천천히 올라와요', '나는 우유와 따뜻한 빵을 먹었어요', '파란 바다 위로 하얀 새가 날아가요', '오래된 기타를 꺼내 줄을 맞춰 봐요', '비가 그치면 우리 같이 걸어갈래요', '커피 향기가 온 방에 가득 퍼져요', '동생은 노란 우산을 쓰고 뛰어가요', '저녁노을이 강물에 붉게 번져요', '의자에 앉아 조용히 별을 세어 봐요', '꽃집 앞에서 예쁜 화분을 골랐어요', '토요일 밤에는 음악을 크게 틀어요', '여름밤 공원에서 자전거를 탔어요', '짧은 편지를 써서 책 속에 넣었어요', '쌀쌀한 바람이 불면 네가 생각나요',
    /* 여기부터 두 번째 묶음: 더 읽으면 발음이 또렷해진다 */ '우리 동네 빵집은 새벽부터 바빠요', '하늘에 구름이 천천히 지나가네', '너의 목소리가 귓가에 맴돌아요', '별빛이 내리는 언덕을 넘어가요', '잊지 못할 그날의 기억을 불러요', '차가운 겨울 바다에 눈이 내려요', '거리마다 네온 불빛이 반짝여요', '마음속 깊은 곳에 네가 있어요', '기차는 어둠을 뚫고 달려가네', '꿈속에서 우리는 춤을 추었지', '끝없이 펼쳐진 길을 함께 걸어요', '다시 만날 때까지 웃으며 지내요', '햇살 좋은 오후에 낮잠을 자요', '혼자 남은 밤이 너무 길었어요'];
  const FIRST = 14;
  const split = t => { const o = []; let sp = true; for (const c of t) { if (c === ' ') { sp = true; continue; } o.push({ t: c, sp }); sp = false; } return o; };

  /* ── 멜 스펙트럼 ── */
  const m2f = m => m < 15 ? m * 200 / 3 : 1000 * Math.exp((m - 15) * Math.log(6.4) / 27), f2m = f => f < 1000 ? f * 3 / 200 : 15 + Math.log(f / 1000) * 27 / Math.log(6.4);
  const EDGE = Float64Array.from({ length: B + 2 }, (_, i) => m2f(f2m(40) + (f2m(16000) - f2m(40)) * i / (B + 1))), MB = EDGE.slice(1, -1);
  const BANK = Array.from({ length: B }, (_, b) => { const a = EDGE[b], c = EDGE[b + 1], e = EDGE[b + 2], k0 = Math.ceil(a * N / SR), w = []; for (let k = k0; k <= Math.min(N / 2, Math.floor(e * N / SR)); k++) { const f = k * SR / N; w.push(Math.max(0, Math.min((f - a) / (c - a), (e - f) / (e - c))) * 2 / (e - a)); } return { k0, w: Float64Array.from(w) }; });
  const WIN = Float64Array.from({ length: N }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / N)), REV = new Uint16Array(N), CO = new Float64Array(N / 2), SI = new Float64Array(N / 2);
  for (let i = 0, j = 0; i < N; i++) { REV[i] = j; let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; } for (let i = 0; i < N / 2; i++) { CO[i] = Math.cos(2 * Math.PI * i / N); SI[i] = -Math.sin(2 * Math.PI * i / N); }
  function fft(re, im) { for (let L = 2; L <= N; L <<= 1) { const h = L >> 1, st = N / L; for (let i = 0; i < N; i += L) for (let k = 0, t = 0; k < h; k++, t += st) { const p = i + k, q = p + h, wr = CO[t], wi = SI[t], tr = re[q] * wr - im[q] * wi, ti = re[q] * wi + im[q] * wr; re[q] = re[p] - tr; im[q] = im[p] - ti; re[p] += tr; im[p] += ti; } } }
  /** x(44.1 kHz) → {n, m: n×128 로그 멜} */
  function mel(x) {
    const p = (N - H) >> 1, len = x.length, n = Math.floor((len + p + p + H - N) / H) + 1, m = new Float32Array(n * B), re = new Float64Array(N), im = new Float64Array(N), at = i => { if (i < 0) i = -i; if (i >= len) i = 2 * len - 2 - i; return x[i] || 0; };
    // 두 칸을 한 번에(실수 두 줄을 복소수 하나로)
    for (let f = 0; f < n; f += 2) { const a = f * H - p; for (let i = 0; i < N; i++) { const r = REV[i]; re[i] = at(a + r) * WIN[r]; im[i] = f + 1 < n ? at(a + H + r) * WIN[r] : 0; } fft(re, im);
      const A = new Float64Array(N / 2 + 1), C = new Float64Array(N / 2 + 1); for (let k = 0; k <= N / 2; k++) { const j = (N - k) % N, ar = (re[k] + re[j]) / 2, ai = (im[k] - im[j]) / 2, br = (im[k] + im[j]) / 2, bi = (re[j] - re[k]) / 2; A[k] = Math.hypot(ar, ai); C[k] = Math.hypot(br, bi); }
      for (let b = 0; b < B; b++) { const { k0, w } = BANK[b]; let s = 0, t = 0; for (let i = 0; i < w.length; i++) { s += A[k0 + i] * w[i]; t += C[k0 + i] * w[i]; } m[f * B + b] = Math.log(Math.max(s, 1e-5)); if (f + 1 < n) m[(f + 1) * B + b] = Math.log(Math.max(t, 1e-5)); } }
    return { n, m };
  }
  const dct = (len, k) => Array.from({ length: k }, (_, q) => Float64Array.from({ length: len }, (_, i) => Math.sqrt((q ? 2 : 1) / len) * Math.cos(Math.PI * (i + .5) * q / len))), D128 = dct(B, K), D112 = dct(112, NC);
  const ceps = ({ n, m }, M, len, k) => { const c = new Float32Array(n * k); for (let f = 0; f < n; f++) for (let q = 0; q < k; q++) { const d = M[q]; let s = 0; for (let i = 0; i < len; i++) s += m[f * B + i] * d[i]; c[f * k + q] = s; } return c; };
  function rms(x) { const w = 2048; let e = 0, mx = 0; const E = []; for (let i = 0; i < x.length; i++) { e += x[i] * x[i] - (i >= w ? x[i - w] ** 2 : 0); if (i % 64 === 0) { const v = Math.sqrt(Math.max(0, e) / w); E.push(v); if (v > mx) mx = v; } } let s = 0, c = 0; for (const v of E) if (v > mx * .2) { s += v * v; c++; } return Math.sqrt(s / Math.max(1, c)); }
  function resample(x, sr) { if (sr === SR) return x; const r = sr / SR, n = Math.floor(x.length / r), y = new Float32Array(n), c = Math.min(1, 1 / r) * .96, W = 16; for (let i = 0; i < n; i++) { const p = i * r, a = Math.floor(p); let s = 0, z = 0; for (let j = a - W + 1; j <= a + W; j++) { const d = p - j, u = Math.PI * d * c, w = (.5 + .5 * Math.cos(Math.PI * d / W)) * (Math.abs(u) < 1e-6 ? c : Math.sin(u) / (Math.PI * d)); s += (x[j] || 0) * w; z += w; } y[i] = s / z; } return y; }

  /* ── 읽은 문장을 소리마다 나누기 (은닉 마르코프 모형, 시작 모형은 voice_prior.js) ── */
  const TWO = new Set(['ch', 'k', 't', 'p', 'g', 'd', 'b', 'kk', 'tt', 'pp', 'j', 'jj']), nm = p => p.replace('ko/', ''), S2 = NC * 2;
  const VOWEL = new Set(['a', 'e', 'i', 'o', 'u', 'eo', 'eu']);
  function states(text) {
    const T = split(text), X = SM.say.sound(T), o = [{ p: 'SP', s: 0 }]; let k = -1;
    X.forEach((x, i) => { const f = SM.say.phones(x), ph = [...f.pre, ...f.body].map(nm); if (i && T[i].sp) o.push({ p: 'SP', s: 0, opt: 1 }); ph.forEach(p => { k++; for (let s = 0; s < (TWO.has(p) ? 2 : 1); s++) o.push({ p, s, k }); }); }); o.push({ p: 'SP', s: 0 }); return o;
  }
  /** 소리 특징: 사람마다 평균과 폭을 맞춘 14개와 그 움직임 */
  function feats(mels) {
    const C = mels.map(m => ceps(m, D112, 112, NC)), lv = [], act = []; C.forEach((c, i) => { for (let f = 0; f < mels[i].n; f++) lv.push(c[f * NC]); }); const top = [...lv].sort((a, b) => a - b)[lv.length * .95 | 0] - 25, mu = new Float64Array(NC), sd = new Float64Array(NC); let n = 0;
    C.forEach((c, i) => { for (let f = 0; f < mels[i].n; f++) if (c[f * NC] > top) { n++; for (let q = 0; q < NC; q++) mu[q] += c[f * NC + q]; } }); for (let q = 0; q < NC; q++) mu[q] /= n; C.forEach((c, i) => { for (let f = 0; f < mels[i].n; f++) if (c[f * NC] > top) for (let q = 0; q < NC; q++) sd[q] += (c[f * NC + q] - mu[q]) ** 2; }); for (let q = 0; q < NC; q++) sd[q] = Math.sqrt(sd[q] / n) + 1e-3;
    return C.map((c, i) => { const n = mels[i].n, x = new Float32Array(n * S2), z = (f, q) => { f = Math.max(0, Math.min(n - 1, f)); let v = (c[f * NC + q] - mu[q]) / sd[q]; return q ? v : Math.max(-3.5, Math.min(2, v)); }; for (let f = 0; f < n; f++) for (let q = 0; q < NC; q++) { x[f * S2 + q] = z(f, q); x[f * S2 + NC + q] = 1.6 * ((z(f + 2, q) - z(f - 2, q)) * .5 + (z(f + 1, q) - z(f - 1, q)) * .25); } return { n, x }; });
  }
  const id = s => s.p + '.' + s.s;
  /** 시작 모형에 없는 드문 소리는 가장 비슷한 소리에서 시작한다 */
  function whole(D0) { const D = { ...D0 }; for (const p in LEN) for (let s = 0; s < (TWO.has(p) ? 2 : 1); s++) if (!D[p + '.' + s]) for (const a of [...(ALT[p] || '').split(' '), 'g', 'a']) { const v = D0[a + '.' + s] || D0[a + '.0']; if (v) { D[p + '.' + s] = v; break; } } return D; }
  function viterbi({ n, x }, S, D) {
    const T = []; S.forEach((s, j) => { for (let h = 0; h < (s.opt ? 1 : 2); h++) T.push({ j, h }); }); const m = T.length, first = [], last = []; T.forEach((t, i) => { first[t.j] ??= i; last[t.j] = i; });
    const P = S.map(s => { const [mu, v] = D[id(s)]; let g = 0; for (const a of v) g += Math.log(a); return { mu, iv: v.map(a => .5 / a), g: .5 * g }; }), skip = T.map((t, i) => t.h === 0 && t.j > 1 && S[t.j - 1].opt ? last[t.j - 2] : -1);
    let C = new Float64Array(m).fill(-1e18); const E = new Float64Array(S.length), em = f => { for (let j = 0; j < S.length; j++) { const { mu, iv, g } = P[j]; let s = g; for (let q = 0; q < S2; q++) { const d = x[f * S2 + q] - mu[q]; s += d * d * iv[q]; } E[j] = -s; } };
    em(0); C[0] = E[0]; C[first[1]] = E[1] - 5; const back = new Int16Array(n * m);
    for (let f = 1; f < n; f++) { em(f); const Z = new Float64Array(m); for (let i = 0; i < m; i++) { let b = -1, v = -1e18; if (i === last[T[i].j]) { v = C[i]; b = i; } if (i && C[i - 1] > v) { v = C[i - 1]; b = i - 1; } if (skip[i] >= 0 && C[skip[i]] > v) { v = C[skip[i]]; b = skip[i]; } Z[i] = v + E[T[i].j]; back[f * m + i] = b; } C = Z; }
    let i = C[m - 1] > C[last[S.length - 2]] ? m - 1 : last[S.length - 2]; const score = C[i] / n, path = new Int16Array(n); for (let f = n - 1; f >= 0; f--) { path[f] = T[i].j; if (f) i = Math.max(0, back[f * m + i]); } return { path, score };
  }
  function learn(X, L, S, D0, tau) {
    const gv = new Float64Array(S2), gm = new Float64Array(S2); let n = 0; for (const { n: k, x } of X) { n += k; for (let i = 0; i < x.length; i++) gm[i % S2] += x[i]; } for (let q = 0; q < S2; q++) gm[q] /= n; for (const { x } of X) for (let i = 0; i < x.length; i++) gv[i % S2] += (x[i] - gm[i % S2]) ** 2; for (let q = 0; q < S2; q++) gv[q] /= n;
    const O = {}; for (const k in D0) O[k] = { n: 0, a: new Float64Array(S2), b: new Float64Array(S2) }; X.forEach(({ n, x }, i) => { for (let f = 0; f < n; f++) { const o = O[id(S[i][L[i][f]])]; o.n++; for (let q = 0; q < S2; q++) { const v = x[f * S2 + q]; o.a[q] += v; o.b[q] += v * v; } } });
    const D = {}; for (const k in D0) { const o = O[k], [m0, v0] = D0[k], mu = [], v = []; for (let q = 0; q < S2; q++) { const u = (o.a[q] + tau * m0[q]) / (o.n + tau), s = o.b[q] - 2 * u * o.a[q] + o.n * u * u; mu.push(u); v.push(Math.max(.04 * gv[q], (s + tau * (v0[q] + (m0[q] - u) ** 2)) / (o.n + tau))); } D[k] = [mu, v]; } return D;
  }
  /** clips: 문장마다 읽은 소리(44.1 kHz). 반환: 소리 조각 자리표. 소리 자체는 clips에 그대로 있다 */
  function enroll(clips, texts = LINES.slice(0, clips.length), tell = () => {}) {
    const mels = clips.map(x => { const g = .09 / (rms(x) || 1); return mel(x.map(v => v * g)); }), X = feats(mels), S = texts.map(states); let best = null; tell(.2);
    for (const g of ['f', 'm']) { const D = whole(SM.voicePrior[g]); let s = 0; for (let i = 0; i < X.length; i += 4) s += viterbi(X[i], S[i], D).score; if (!best || s > best.s) best = { s, D, g }; }
    let D = best.D, R; for (let it = 0; it < 6; it++) { R = X.map((x, i) => viterbi(x, S[i], D)); tell(.3 + it * .1); if (it < 5) D = learn(X, R.map(r => r.path), S, best.D, it < 3 ? 6 : 3); }
    const seg = R.map(({ path }, i) => { const g = []; let k = -2; path.forEach((j, f) => { const s = S[i][j], key = s.p === 'SP' ? -1 - j : s.k; if (key !== k) { g.push([s.p, f, f + 1]); k = key; } else g.at(-1)[2] = f + 1; }); return g; });
    return { seg, kind: best.g, score: R.map(r => r.score), f0: pitchOf(clips) };
  }
  /** 읽은 목소리의 가운데 높이(MIDI). 몇 옥타브로 부를지 정한다 */
  function pitchOf(clips) {
    const v = []; for (const x of clips) { const r = 5, n = Math.floor(x.length / r), y = new Float32Array(n); for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < r; j++) s += x[i * r + j]; y[i] = s / r; } const sr = SR / r, W = 360; let top = 0; for (const a of y) top = Math.max(top, Math.abs(a));
      for (let a = 0; a + W * 2 < n; a += 441) { let e = 0; for (let i = 0; i < W; i++) e += y[a + i] ** 2; if (Math.sqrt(e / W) < top * .12) continue; let sum = 0, best = 0; const c = [1]; for (let t = 1; t < 150; t++) { let s = 0; for (let i = 0; i < W; i++) { const d = y[a + i] - y[a + i + t]; s += d * d; } sum += s; c[t] = s * t / (sum || 1); } for (let t = 18; t < 149; t++) if (c[t] < .15 && c[t] <= c[t + 1]) { best = t; break; } if (best) v.push(69 + 12 * Math.log2(sr / best / 440)); } }
    v.sort((a, b) => a - b); return v.length ? v[v.length >> 1] : 52;
  }
  /** 자리표와 소리 → 바로 쓸 수 있는 조각 묶음 */
  function open(clips, seg) {
    const M = clips.map(x => { const g = .09 / (rms(x) || 1), m = mel(x.map(v => v * g)); m.c = ceps(m, D128, B, K); return m; }), by = {}; let k = 0;
    seg.forEach((G, i) => G.forEach(([p, s, e], j) => { k++; if (p === 'SP') return; (by[p] ??= []).push({ p, l: G[j - 1]?.[0] || 'SP', r: G[j + 1]?.[0] || 'SP', a: Math.max(0, s - .5), b: e - .5, m: M[i], k }); })); return { by };
  }

  /* ── 노래 계획: 소리마다의 길이와 음높이 선 ── */
  const LEN = { g: 4, kk: 8, k: 8, d: 4, tt: 8, t: 8, b: 5, pp: 8, p: 8, j: 6, jj: 8, ch: 10, s: 10, ss: 12, h: 7, n: 5, m: 6, r: 3, y: 5, w: 5, K: 6, T: 6, P: 6, N: 8, M: 8, NG: 9, L: 8 };
  function dice(seed) { let a = seed >>> 0 || 1; const u = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; return { u, n: () => Math.sqrt(-2 * Math.log(u() + 1e-12)) * Math.cos(2 * Math.PI * u()) }; }
  function smooth(x, s, w = 1) { const n = x.length / w, r = Math.ceil(s * 4), g = []; let z = 0; for (let i = -r; i <= r; i++) { const v = Math.exp(-.5 * (i / s) ** 2); g.push(v); z += v; } const y = new Float32Array(x.length); for (let f = 0; f < n; f++) for (let i = -r; i <= r; i++) { let j = f + i; if (j < 0) j = -j - 1; if (j >= n) j = 2 * n - 1 - j; j = Math.max(0, Math.min(n - 1, j)); const v = g[i + r] / z; for (let q = 0; q < w; q++) y[f * w + q] += x[j * w + q] * v; } return y; }
  /** U: [{t, sp, s, l, p, more}] 초와 MIDI. 반환: 소리 이름, 길이(칸), 음높이 선(MIDI), 세기 */
  function plan(U, { seed = 1, vib = 1, orn = 1 } = {}) {
    const R = dice(seed), end0 = u => u.s + u.l, X = SM.say.sound(U.map((u, i) => ({ t: u.t, sp: u.sp, gap: i > 0 && u.s - end0(U[i - 1]) > .09 }))), W = [{ t: U[0].s - .5, ph: ['SP'] }];
    U.forEach((u, i) => { if (i && u.s - end0(U[i - 1]) > .09) W.push({ t: end0(U[i - 1]), ph: ['SP'] }); const f = SM.say.phones(X[i]); W.at(-1).ph.push(...f.pre.map(nm)); W.push({ t: u.s, ph: f.body.map(nm) }); });
    const end = end0(U.at(-1)), ph = [], ed = []; let t0 = W[0].t;
    W.forEach((w, j) => {
      const a = w.t, b = W[j + 1]?.t ?? end, L = (b - a) / FR, p = w.ph; let d;
      if (p[0] === 'SP') { let c = p.slice(1).map(q => LEN[q] || 5); const s = c.reduce((x, y) => x + y, 0), k = Math.min(1, .8 * L / Math.max(s, 1)); c = c.map(x => x * k); d = [L - s * k, ...c]; if (!j) { d[0] = 8; t0 = b - (8 + s * k) * FR; } }
      else { const vi = p.findIndex(q => VOWEL.has(q)); let o = p.map(q => LEN[q] || 5); o[vi] = 0; p.forEach((q, i) => { if (i !== vi && VOWEL.has(q)) o[i] = L * .45; else if (q === 'N' || q === 'M' || q === 'NG' || q === 'L') o[i] = Math.max(o[i], Math.min(L * .26, 12)); }); const s = o.reduce((x, y) => x + y, 0), mx = .62 * L; if (s > mx) o = o.map(x => x * mx / s); o[vi] = L - o.reduce((x, y) => x + y, 0); d = o; }
      ph.push(...p); ed.push(...d);
    }); ph.push('SP'); ed.push(8);
    let c = 0, prev = 0; const dur = ed.map(x => { c += x; const v = Math.round(c) - prev; prev = Math.round(c); return v; }); dur.forEach((v, i) => { if (v < 1) { dur[i] = 1; dur[dur.indexOf(Math.max(...dur))] -= 1 - v; } });
    const n = dur.reduce((a, b) => a + b, 0), t = Float64Array.from({ length: n }, (_, i) => t0 + (i + .5) * FR), Nn = U.flatMap(u => u.more?.length ? [{ s: u.s, l: u.more[0].s - u.s, p: u.p }, ...u.more] : [{ s: u.s, l: u.l, p: u.p }]), y = new Float32Array(n).fill(Nn[0].p), sig = x => 1 / (1 + Math.exp(-x));
    Nn.forEach((q, i) => {
      const o = Nn[i - 1], x = Nn[i + 1], gap = !o || q.s - o.s - o.l > .09, tail = x ? x.s - q.s - q.l : 9;
      if (o) { const w = gap ? .045 : Math.min(.11, .05 + .012 * Math.abs(q.p - o.p)), cc = q.s - .02, big = !gap && Math.abs(q.p - o.p) >= 2, sg = Math.sign(q.p - o.p) * orn; for (let f = 0; f < n; f++) { y[f] += (q.p - o.p) * sig((t[f] - cc) / (w / 4)); if (big) y[f] += sg * (.18 * Math.exp(-(((t[f] - cc - w * 1.2) / .045) ** 2)) - .12 * Math.exp(-(((t[f] - cc + w * 1.1) / .045) ** 2))); } }
      if (gap) for (let f = 0; f < n; f++) if (t[f] > q.s - .35 && t[f] < q.s + q.l) y[f] -= orn * .9 * Math.exp(-Math.max(0, t[f] - q.s + .03) / .05);
      if (q.l > .42 && vib) { const on = .22 + .12 * R.u(), rate = 5.4 + .35 * R.n(); let a = 0; for (let f = 0; f < n; f++) { if (t[f] < q.s) continue; a += 2 * Math.PI * FR * rate * (1 + .04 * Math.sin(t[f] * 2.1 + i)); const z = Math.max(0, Math.min(1, (t[f] - q.s - on) / .35)) * Math.max(0, Math.min(1, (q.s + q.l - t[f]) / .09)); y[f] += vib * .32 * Math.min(1, q.l) * z * Math.sin(a); } }
      if (tail > .09) for (let f = 0; f < n; f++) if (t[f] < q.s + q.l + .25) y[f] -= orn * .8 * Math.max(0, Math.min(1.2, (t[f] - (q.s + q.l - .07)) / .09));
    });
    const j1 = smooth(Float32Array.from({ length: n }, R.n), 9), j2 = smooth(Float32Array.from({ length: n }, R.n), 1.5); for (let f = 0; f < n; f++) y[f] += j1[f] * .34 + j2[f] * .058;
    const mid = Nn.reduce((s, q) => s + q.p, 0) / Nn.length; let e = new Float32Array(n); for (const q of Nn) for (let f = 0; f < n; f++) if (t[f] >= q.s - .05 && t[f] < q.s + q.l + .05) e[f] = .5 * (.045 * (q.p - mid) - (q.l > .5 ? .5 * Math.max(0, Math.min(1, (t[f] - q.s - .25) / Math.max(q.l - .25, .1))) : 0)); e = smooth(e, 4);
    return { ph, dur, n, t0, mid: y, e };
  }

  /* ── 조각 고르기와 잇기 ── */
  const PLACE = { g: 'k', kk: 'k', k: 'k', K: 'k', NG: 'k', d: 't', tt: 't', t: 't', T: 't', n: 't', N: 't', r: 't', L: 't', s: 't', ss: 't', j: 'c', jj: 'c', ch: 'c', b: 'p', pp: 'p', p: 'p', P: 'p', m: 'p', M: 'p', h: 'h', y: 'i', i: 'i', w: 'u', u: 'u', a: 'a', eo: 'a', o: 'u', eu: 'i', e: 'e', SP: '#' };
  const WAY = { g: 'q', kk: 'q', k: 'q', K: 'q', d: 'q', tt: 'q', t: 'q', T: 'q', b: 'q', pp: 'q', p: 'q', P: 'q', j: 'q', jj: 'q', ch: 'q', s: 'f', ss: 'f', h: 'f', n: 'n', N: 'n', m: 'n', M: 'n', NG: 'n', r: 'l', L: 'l' };
  const ALT = { K: 'T P', P: 'T K', T: 'K P', pp: 'b p', p: 'pp b', k: 'kk g', kk: 'k g', t: 'tt d', tt: 't d', ch: 'jj j', jj: 'ch j', j: 'jj ch', M: 'm', NG: 'N', L: 'r', d: 'r tt', y: 'i', w: 'u', eu: 'u', m: 'M', n: 'N' };
  const near = (a, b) => a === b ? 0 : (PLACE[a] === PLACE[b] ? .36 : .8) + (WAY[a] === WAY[b] ? 0 : .3);
  const HOLD = new Set([...VOWEL, 'L', 'N', 'M', 'NG']);
  const row = (x, w, n, t, out, q0 = 0, q1 = w) => { t = Math.max(0, Math.min(n - 1, t)); const a = Math.floor(t), b = Math.min(n - 1, a + 1), z = t - a; for (let q = q0; q < q1; q++) out[q - q0] = x[a * w + q] * (1 - z) + x[b * w + q] * z; return out; };
  function pick({ ph, dur }, { by }) {
    const cand = p => by[p] || (ALT[p] || '').split(' ').map(a => by[a]).find(Boolean) || by.a, H0 = []; let prev = null, k0 = -9;
    ph.forEach((p, k) => {
      if (p === 'SP') return; const L = ph[k - 1] || 'SP', R = ph[k + 1] || 'SP', C = cand(p), cost = new Float64Array(C.length), bk = new Int32Array(C.length).fill(-1), v = VOWEL.has(p); for (const b of C) { b.hd ??= row(b.m.c, K, b.m.n, b.a, new Float32Array(13), 1, 14); b.tl ??= row(b.m.c, K, b.m.n, b.b, new Float32Array(13), 1, 14); }
      const lo = prev ? prev.cost.indexOf(Math.min(...prev.cost)) : -1;
      C.forEach((b, i) => { let c = near(L, b.l) + near(R, b.r) + Math.max(0, (v ? Math.min(dur[k], 22) : 4) - (b.b - b.a)) * .05; if (prev) { if (k0 !== k - 1) { c += prev.cost[lo]; bk[i] = lo; } else { let m = 1e18; prev.C.forEach((a, j) => { let z = 0; if (b.k !== a.k + 1) { for (let q = 0; q < 13; q++) z += (a.tl[q] - b.hd[q]) ** 2; z = .35 + .06 * Math.sqrt(z); } z += prev.cost[j]; if (z < m) { m = z; bk[i] = j; } }); c += m; } } cost[i] = c; });
      H0.push({ k, C, bk }); prev = { C, cost }; k0 = k;
    }); let j = prev.cost.indexOf(Math.min(...prev.cost)); const o = new Map(); for (const h of H0.reverse()) { o.set(h.k, h.C[j]); j = h.bk[j]; } return o;
  }
  /** 계획과 조각 묶음 → 멜(n×128). base는 이 목소리가 편한 높이 */
  function build(P, bank, base = 52) {
    const { ph, dur, n } = P, S = pick(P, bank), out = new Float32Array(n * B), wt = new Float32Array(n), v = new Float32Array(B), X = 3, at = [0]; for (const d of dur) at.push(at.at(-1) + d);
    for (const [k, b] of S) {
      const d = dur[k], L = b.b - b.a, a0 = ph[k - 1] !== 'SP' ? X : 2, a1 = ph[k + 1] && ph[k + 1] !== 'SP' ? X : 2, len = d + a0 + a1, h = L * .4, hold = HOLD.has(ph[k]) && d > L;
      for (let i = 0; i < len; i++) { const f = at[k] - a0 + i; if (f < 0 || f >= n) continue; const t = i - a0 + .5, s = hold ? t < h ? t : t > d - h ? L - (d - t) : h + (t - h) / Math.max(d - 2 * h, 1e-6) * (L - 2 * h) : t / d * L; let w = 1; if (i < 2 * a0) w = (i + .5) / (2 * a0); const r = len - 1 - i; if (r < 2 * a1) w = Math.min(w, (r + .5) / (2 * a1)); row(b.m.m, B, b.m.n, b.a + s, v); for (let q = 0; q < B; q++) out[f * B + q] += v[q] * w; wt[f] += w; }
    }
    for (let f = 0; f < n; f++) { const w = Math.min(1, wt[f]); for (let q = 0; q < B; q++) out[f * B + q] = (wt[f] > .02 ? out[f * B + q] / wt[f] : -9) * w - 9 * (1 - w) + P.e[f] * w; }
    const M = smooth(out, .8, B), up = smooth(P.mid, 6), y = new Float32Array(n * B);
    for (let f = 0; f < n; f++) { const u = Math.max(0, Math.min(24, up[f] - base)), g = 1 + .006 * u, w = Math.min(1, wt[f]); let j = 0; for (let q = 0; q < B; q++) { const hz = MB[q] / g; while (j < B - 2 && MB[j + 1] < hz) j++; const z = Math.max(0, Math.min(1, (hz - MB[j]) / (MB[j + 1] - MB[j]))); y[f * B + q] = M[f * B + j] * (1 - z) + M[f * B + j + 1] * z - .022 * u * Math.max(0, Math.min(2.6, Math.log2(MB[q] / 700))) * w; } }
    return y;
  }
  /** 한 줄을 부르는 데 필요한 것 전부. shift는 반음 */
  function line(U, bank, base, shift = 0, o) { const P = plan(U.map(u => ({ ...u, p: u.p + shift, more: (u.more || []).map(m => ({ ...m, p: m.p + shift })) })), o); return { n: P.n, t0: P.t0, mel: build(P, bank, base), f0: P.mid.map(m => 440 * 2 ** ((m - 69) / 12)) }; }
  return { LINES, FIRST, SR, FR, mel, enroll, open, plan, build, line, resample, rms, split };
})();
