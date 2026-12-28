/* 녹음 부품(AudioWorklet): 들어온 소리를 그대로 모아 넘긴다 */
class Capture extends AudioWorkletProcessor {
  constructor() { super(); this.b = new Float32Array(2048); this.n = 0; this.f = 0; }
  process(i) { const x = i[0][0]; if (x) { if (!this.n) this.f = currentFrame; this.b.set(x, this.n); this.n += x.length; if (this.n >= 2048) { this.port.postMessage({ f: this.f, x: this.b.slice(0, this.n) }); this.n = 0; } } return true; }
}
registerProcessor('capture', Capture);
