/* 클로드에게 부탁하기: 글자와 음표만 보낸다. 소리는 보내지 않는다. PWA로 옮길 때 이 파일만 바꾸면 된다. */
(globalThis.SM ??= {}).ask = (() => {
  let fn, state = 'wait'; const waiters = [];
  const set = s => { state = s; waiters.forEach(f => f(s)); };
  const ready = (async () => { try { fn = await window.claude?.use?.('sample'); } catch {} set(fn ? 'on' : 'off'); })();
  const WHY = { not_granted: '클로드에게 부탁하는 것을 허용하지 않으셨어요. 화면을 다시 열면 한 번 더 물어봐요.', sampling_disabled: '이 계정에서는 클로드에게 부탁할 수 없어요.', rate_limited: '지금은 클로드 사용량이 꽉 찼거나 부탁이 몰렸어요. 조금 뒤 다시 눌러 주세요.', session_expired: '클로드에 다시 로그인한 뒤 눌러 주세요.', refused: '클로드가 이 내용으로는 쓰지 않겠다고 했어요. 아이디어를 조금 바꿔 주세요.', cancelled: '' };
  const OFF = ['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed'];
  /** 답을 JSON으로 받는다. 실패하면 why에 화면에 보일 말을 담아 던진다 */
  async function json(prompt, { signal, fresh = true } = {}) {
    await ready; if (!fn) throw Object.assign(new Error('off'), { why: '이 화면에서는 클로드에게 부탁할 수 없어요. 클로드 웹에서 로그인한 뒤 열어 주세요.', off: true });
    try { return await fn.json(prompt, { signal, cache: fresh ? false : true }); }
    catch (e) { const c = e?.code || 'unknown'; if (OFF.includes(c)) set('off'); throw Object.assign(new Error(c), { code: c, off: OFF.includes(c), why: WHY[c] ?? '클로드의 답을 받지 못했어요. 다시 눌러 주세요.' }); }
  }
  return { json, ready, get state() { return state; }, on(f) { waiters.push(f); } };
})();
