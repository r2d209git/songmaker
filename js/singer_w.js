/* 워커: 목소리 만들기의 무거운 계산. 소리 조각 나누기, 한 줄 부르기(계획 → 멜 → 보코더). 모든 계산이 이 기기 안에서 끝난다. */
import * as ort from './ort.js';
import './pitch.js';
import './tune.js';
import './say.js';
import './voice_prior.js';
import './voice.js';
const V = SM.voice, banks = new Map(); let voc = null;
/** 울리는 곳의 크기를 직접 부른 노래와 같게(-18 dB) 맞추고 앞뒤를 부드럽게 연다 */
function even(y) { const g = .126 / (V.rms(y) || 1), n = 400; for (let i = 0; i < y.length; i++) y[i] *= g * Math.min(1, i / n, (y.length - 1 - i) / n); return y; }
const OPS = {
  async load({ run, model }) { ort.env.wasm.numThreads = 1; ort.env.wasm.wasmBinary = run; voc = await ort.InferenceSession.create(new Uint8Array(model), { executionProviders: ['wasm'], graphOptimizationLevel: 'all', enableCpuMemArena: false }); return true; },
  /** 녹음한 문장들 → 잡음을 줄인 소리와 자리표 */
  async enroll({ clips }) { const c = clips.map(({ x, sr, ok }) => { const f = Float32Array.from(x, v => v / 32768); return ok ? f : V.resample(SM.tune.clean(f, sr, { depth: 10, ess: 0 }).x, sr); }), e = V.enroll(c), mid = [...e.score].sort((a, b) => a - b)[e.score.length >> 1], bad = e.score.map((v, i) => v < mid - 6.5 ? i : -1).filter(i => i >= 0); if (bad.length <= c.length * .3) for (const i of bad) e.seg[i] = []; return { ...e, bad, clips: c.map(x => { const I = new Int16Array(x.length); for (let i = 0; i < x.length; i++) I[i] = Math.max(-1, Math.min(1, x[i])) * 32767; return I; }) }; },
  async open({ id, clips, seg }) { banks.set(id, V.open(clips.map(x => x instanceof Int16Array ? Float32Array.from(x, v => v / 32768) : x), seg)); if (banks.size > 2) banks.delete(banks.keys().next().value); return true; },
  async line({ id, U, base, shift, seed }) { const L = V.line(U, banks.get(id), base, shift, { seed }), r = await voc.run({ mel: new ort.Tensor('float32', L.mel, [1, L.n, 128]), f0: new ort.Tensor('float32', L.f0, [1, L.n]) }), o = r[Object.keys(r)[0]], y = even(Float32Array.from(o.data)); o.dispose?.(); const I = new Int16Array(y.length); for (let i = 0; i < y.length; i++) I[i] = Math.max(-1, Math.min(1, y[i])) * 32767; return { x: I, pre: -L.t0 }; }
};
onmessage = async e => { const { no, op, ...a } = e.data; try { const ok = await OPS[op](a); postMessage({ no, ok }); } catch (r) { postMessage({ no, err: String(r?.stack || r) }); } };
