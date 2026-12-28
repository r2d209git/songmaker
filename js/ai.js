/* 클로드 페이지 밖에서 AI에게 부탁하기: 답 읽기, 각자의 API 키로 부르기, 키 두는 곳. 화면은 모른다(화면은 ask_out.js).
   키는 고른 회사의 주소로 보내는 요청 머리글에만 넣는다. 곡, 작업 파일, 제작 기록, 오류 글, 콘솔에는 넣지 않는다.
   회사가 보낸 오류 글에는 키의 일부가 들어 있을 수 있어서 화면에도 콘솔에도 옮기지 않고, 상태 번호와 종류만 본다. */
(globalThis.SM ??= {}).ai = (() => {
  /* 근거로 읽은 공식 문서와 읽은 날은 README의 'GitHub 주소에서 AI에게 부탁하기'에 있다. 모델이 바뀌면 models만 고친다. 맨 앞이 기본 */
  const WHO = {
    gemini: {
      name: '제미나이', site: 'https://aistudio.google.com/apikey', place: 'Google AI Studio', models: [['gemini-3.8-flash', 'Gemini 3.8 Flash'], ['gemini-3.5-flash-lite', 'Gemini 3.5 Flash-Lite']],
      req: (key, model, t) => [`https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse`, { 'x-goog-api-key': key }, { contents: [{ role: 'user', parts: [{ text: t }] }] }],
      read(e, o) { if (e.error) throw err(kind(e.error.code, e.error)); if (e.promptFeedback?.blockReason) throw err('refused'); const c = e.candidates?.[0]; for (const p of c?.content?.parts || []) if (p.text && !p.thought) o.t += p.text; const f = c?.finishReason; if (f) { if (f === 'MAX_TOKENS') throw err('long'); if (f !== 'STOP') throw err('refused'); o.end = true; } }
    },
    claude: {
      name: '클로드', site: 'https://platform.claude.com/keys/api-keys', place: 'Claude Console', models: [['claude-opus-5-6', 'Claude Opus 5.6'], ['claude-sonnet-5-6', 'Claude Sonnet 5.6'], ['claude-haiku-5-5', 'Claude Haiku 5.5']],
      req: (key, model, t) => ['https://api.anthropic.com/v1/messages', { 'x-api-key': key, 'anthropic-version': '2026-10-21', 'anthropic-dangerous-direct-browser-access': 'true' }, { model, max_tokens: 32000, stream: true, output_config: { effort: 'medium' }, messages: [{ role: 'user', content: t }] }],
      read(e, o) { if (e.type === 'error') throw err({ overloaded_error: 'busy', api_error: 'busy', timeout_error: 'busy', rate_limit_error: 'rate', billing_error: 'money', authentication_error: 'key', permission_error: 'key', not_found_error: 'model' }[e.error?.type] || 'other'); if (e.type === 'content_block_delta' && e.delta?.type === 'text_delta') o.t += e.delta.text; if (e.type === 'message_delta') { const s = e.delta?.stop_reason; if (s === 'refusal') throw err('refused'); if (s === 'max_tokens') throw err('long'); } if (e.type === 'message_stop') o.end = true; }
    },
    openai: {
      name: 'OpenAI', site: 'https://platform.openai.com/api-keys', place: 'OpenAI Platform', models: [['gpt-6.2-sol', 'GPT-6.2 Sol'], ['gpt-6-luna', 'GPT-6 Luna']],
      req: (key, model, t) => ['https://api.openai.com/v1/responses', { authorization: 'Bearer ' + key }, { model, input: t, stream: true, store: false }],
      read(e, o) { if (e.type === 'error') throw err(kind(0, e.error || e)); if (e.type === 'response.failed') throw err(kind(0, e.response?.error)); if (e.type === 'response.incomplete') throw err(e.response?.incomplete_details?.reason === 'max_output_tokens' ? 'long' : 'refused'); if (e.type === 'response.output_text.delta') o.t += e.delta || ''; if (e.type === 'response.refusal.delta') o.no = true; if (e.type === 'response.completed') { if (o.no && !o.t) throw err('refused'); o.end = true; } }
    }
  };
  const WHY = {
    key: '키가 맞지 않거나 이 키로는 쓸 수 없대요. 키를 다시 넣어 주세요. 회사 계정은 브라우저에서 쓰는 것을 막아 둔 경우도 있어요.', money: '키를 만든 곳의 잔액이나 정해 둔 한도가 다 됐어요. 그곳에서 확인해 주세요.', rate: '짧은 시간에 많이 부탁했거나 오늘 쓸 수 있는 만큼을 다 썼어요. 조금 뒤 다시 눌러 주세요.', model: '이 키로는 고른 모델을 쓸 수 없어요. ‘키 바꾸기’에서 다른 모델을 골라 주세요.', place: '이 키로는 무료로 쓸 수 없는 곳이래요. 키를 만든 곳에서 결제를 켜야 쓸 수 있어요.', busy: '지금 그 AI가 붐비고 있어요. 조금 뒤 다시 눌러 주세요.', refused: 'AI가 이 내용으로는 쓰지 않겠다고 했어요. 아이디어를 조금 바꿔 주세요.', long: '답이 너무 길어져 중간에 끊겼어요. 다시 눌러 주세요.', cut: '답을 받다가 연결이 끊겼어요. 다시 눌러 주세요.', net: '연결하지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.', slow: '답이 너무 오래 오지 않아 멈췄어요. 다시 눌러 주세요.', other: '답을 받지 못했어요. 다시 눌러 주세요.', cancelled: ''
  };
  const err = code => Object.assign(new Error(code), { code, why: WHY[code] ?? WHY.other });
  /** 상태 번호와 오류 종류 → 우리 말 갈래. 오류 글(message)은 보지 않는다 */
  function kind(status, e) {
    const c = String(e?.code ?? ''), t = String(e?.type ?? ''), s = String(e?.status ?? ''), why = (Array.isArray(e?.details) ? e.details : []).map(d => d?.reason);
    if (why.includes('API_KEY_INVALID') || /^(invalid_api_key|authentication_error)$/.test(c) || t === 'authentication_error') return 'key';
    if (status === 402 || t === 'billing_error' || t === 'insufficient_quota' || /^(insufficient_quota|credit_balance_exhausted|.*_(spend|usage)_limit_exceeded)$/.test(c)) return 'money';
    if (s === 'FAILED_PRECONDITION') return 'place'; if (status === 401 || status === 403) return 'key'; if (status === 404 || c === 'model_not_found') return 'model'; if (status === 429 || /rate_limit|slow_down/.test(c + t)) return 'rate'; if (status >= 500 || /overloaded|server_error|unavailable/.test(c + t)) return 'busy'; return 'other';
  }

  /* ── 키 ── 기억하기를 고르지 않으면 이 화면의 기억에만 두고, 닫거나 새로 고치면 사라진다.
     기억하기는 localStorage다. 같은 주소(origin)의 다른 페이지도 읽을 수 있고, 암호로 감싸도 푸는 열쇠를 같은 곳에 두어야 해서 막지 못한다. 그래서 고른 때만 쓰고 화면에서 알린다 */
  const SPOT = 'song-app-keys', mem = {}, kept = () => { try { return JSON.parse(localStorage.getItem(SPOT)) || {}; } catch { return {}; } }, put = o => { try { Object.keys(o).length ? localStorage.setItem(SPOT, JSON.stringify(o)) : localStorage.removeItem(SPOT); return true; } catch { return false; } };
  const keyOf = w => mem[w] || kept()[w] || '';
  /** 키 모양 살피기: 다른 회사의 키를 엉뚱한 곳으로 보내지 않게 한다. 괜찮으면 '' */
  function wrong(w, k) {
    if (!/^[\x21-\x7e]{16,400}$/.test(k)) return '키는 띄어쓰기 없는 긴 영문과 숫자예요. 처음부터 끝까지 복사했는지 봐 주세요.';
    if (/^sk-ant-admin/.test(k)) return '이 키는 관리자용이에요. 일반 API 키를 만들어 넣어 주세요.';
    const is = /^sk-ant-/.test(k) ? 'claude' : /^sk-/.test(k) ? 'openai' : /^AIza/.test(k) ? 'gemini' : ''; return is && is !== w ? `${WHO[is].name} 키 같아요. 위에서 ${is === 'openai' ? 'OpenAI를' : WHO[is].name + '를'} 골라 주세요.` : '';
  }
  function save(w, k, keep) { const o = kept(); delete o[w]; delete mem[w]; if (keep) { o[w] = k; if (put(o)) return true; delete o[w]; } put(o); mem[w] = k; return !keep; }
  /** 넣어 둔 키를 기억하거나, 기억을 거두고 이 화면에만 둔다 */
  const move = (w, keep) => save(w, keyOf(w), keep);
  function drop(w) { const o = kept(); delete o[w]; delete mem[w]; put(o); }

  /* ── 부르기 ── */
  const IDLE = 150000;
  /** 답을 글로 받는다. 조각으로 흘려 받아서(SSE) 오래 걸려도 폰이 연결을 끊지 않는다 */
  async function call(w, model, text, signal) {
    const W = WHO[w], key = keyOf(w); if (!key) throw err('key'); if (!W.models.some(m => m[0] === model)) model = W.models[0][0];
    const [url, head, body] = W.req(key, model, text), stop = new AbortController(), off = () => stop.abort(); let slow = false, tm = 0; const tick = () => { clearTimeout(tm); tm = setTimeout(() => { slow = true; stop.abort(); }, IDLE); };
    if (signal?.aborted) throw err('cancelled'); signal?.addEventListener('abort', off); tick();
    try {
      /* redirect: 다른 주소로 넘기면 키가 따라가므로 멈춘다 */
      const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', ...head }, body: JSON.stringify(body), signal: stop.signal, credentials: 'omit', cache: 'no-store', redirect: 'error' });
      if (!r.ok) { let e = null; try { e = await r.json(); if (Array.isArray(e)) e = e[0]; } catch {} throw err(kind(r.status, e?.error)); }
      const o = { t: '', end: false }, rd = r.body.getReader(), dec = new TextDecoder(); let buf = '';
      const eat = line => { if (!line.startsWith('data:')) return; const d = line.slice(5).trim(); if (!d || d === '[DONE]') return; let e; try { e = JSON.parse(d); } catch { return; } W.read(e, o); };
      for (;;) { const { done, value } = await rd.read(); tick(); buf += done ? dec.decode() + '\n' : dec.decode(value, { stream: true }); const L = buf.split(/\r?\n/); buf = L.pop(); L.forEach(eat); if (done) break; }
      if (!o.end) throw err('cut'); return o.t;
    } catch (e) { if (e.why !== undefined) throw e; throw err(signal?.aborted ? 'cancelled' : slow ? 'slow' : e instanceof TypeError || e?.name === 'TypeError' ? 'net' : 'cut'); }
    finally { clearTimeout(tm); signal?.removeEventListener('abort', off); stop.abort(); }
  }

  /* ── 답 읽기 ── */
  const flat = t => String(t).replace(/[\s\u00a0\u200b\ufeff]+/g, ' ').trim();
  /** 글 속에서 맞는 JSON을 찾는다. 설명, 코드 칸, 감싼 이름이 앞뒤에 있어도 되고, 여러 개면 마지막 것 */
  function find(t, fits) {
    let best; for (let i = 0; i < t.length; i++) {
      if (t[i] !== '{' && t[i] !== '[') continue; let d = 0, q = false, end = 0; for (let j = i; j < t.length; j++) { const c = t[j]; if (q) { if (c === '\\') j++; else if (c === '"') q = false; } else if (c === '"') q = true; else if (c === '{' || c === '[') d++; else if ((c === '}' || c === ']') && !--d) { end = j + 1; break; } }
      if (!end) continue; let v; try { v = JSON.parse(t.slice(i, end)); } catch { continue; } if (fits(v)) { best = v; i = end - 1; }
    } return best;
  }
  /** 받은 글 → 답. fits: 쓸 수 있는 답인가, keys: 줄 이름(가사). 못 찾으면 undefined */
  function read(text, { fits, keys, prompt } = {}) {
    let t = String(text || '').slice(0, 200000); const p = prompt && flat(prompt); if (p && flat(t).includes(p)) t = flat(t).split(p).join(' ');
    const tidy = flat(t).replace(/[“”„‟″]/g, '"').replace(/,\s*([}\]])/g, '$1'); let r = find(t, fits) ?? find(tidy, fits); if (r !== undefined || !keys) return r;
    /* JSON이 깨졌어도 '줄 이름: 가사' 꼴이면 줄마다 건진다 */
    r = {}; for (const k of keys) for (const m of t.matchAll(new RegExp(`(?:^|[\\s{,"'“*\`-])${k.replace(/[^\w]/g, '\\$&')}["'”*\`]*\\s*[:：]\\s*["'“]?([^\\n"”]+)`, 'g'))) r[k] = m[1].replace(/[\s*`,}'\]]+$/, ''); return fits(r) ? r : undefined;
  }
  const mine = (text, prompt) => { const a = flat(text), b = flat(prompt); return a.length > 60 && (a.includes(b) || b.includes(a)); };
  return { WHO, call, read, mine, wrong, save, move, drop, has: w => !!keyOf(w), stays: w => !mem[w] && !!kept()[w], err };
})();
