// 시험용 가짜 클로드: 정해 둔 멜로디와 가사로 답한다. window.__fake 로 일부러 틀린 답도 낸다
(() => {
  const log = window.__asks = [], F = window.__fake = { bad: 0 };
  const mel = { note: '첫 두 마디의 통통 튀는 느낌을 후렴에서 더 높이 되풀이했어요.',
    verse: [[0,3,56],[3,3,59],[6,4,61],[10,2,59],[12,6,56],[18,2,54],[20,2,56],[22,4,59],[34,2,56],[36,3,57],[39,3,59],[42,2,57],[44,3,56],[47,2,54],[49,7,52],[64,3,56],[67,3,59],[70,4,61],[74,2,59],[76,4,63],[80,2,61],[82,2,59],[84,7,56],[98,2,56],[100,2,57],[102,3,59],[105,3,61],[108,2,59],[110,2,61],[112,3,63],[115,9,61]],
    chorus: [[0,4,64],[4,2,63],[6,4,61],[10,2,59],[12,2,61],[14,8,59],[26,2,56],[28,2,59],[30,2,61],[32,4,64],[36,2,63],[38,4,61],[42,2,59],[44,2,61],[46,8,63],[60,2,59],[62,2,61],[64,4,66],[68,2,64],[70,4,63],[74,2,61],[76,2,59],[78,8,61],[92,2,56],[94,2,59],[96,3,61],[99,3,59],[102,3,57],[105,3,54],[108,16,52]],
    verseChords: ['Amaj9','G♯m7','F♯m9','B9sus4 B13','Amaj9','G♯7(b9)','C♯m9','B9sus4'], chorusChords: ['Amaj9','B9sus4 B13','G♯m7','C♯m9','F♯m9','B13','Emaj9 C♯m9','E6/9'] };
  const word = '한강 다리 위로 번지는 불빛 사이 네가 웃던 그 여름밤이 자꾸 떠올라서 창문을 열고 천천히 달려 본다 이대로 조금만 더 멀리 가자 '.repeat(9).replace(/[^가-힣]/g, ''); let p = 0;
  const make = n => { const t = word.slice(p, p + n); p = (p + n) % 200; return t.replace(/(.{3,4})(?=.)/g, '$1 '); };
  const json = async q => { log.push(q); await new Promise(r => setTimeout(r, 250)); if (F.fail) throw { code: F.fail, message: 'x' };
    if (q.includes('topline')) { if (F.bad-- > 0) return { ...mel, chorus: mel.chorus.map(n => [n[0], n[1], n[2] + 14]) }; return mel; }
    if (q.includes('세 가지로 구체화')) return [['막차 대신 강변', '조금 더 달려'], ['네온이 번지는 창', '창을 열어 줘'], ['다리 위의 전화', '아직 거기니']].map(([title, hook]) => ({ title, hook, theme: '돌아가기 싫은 밤의 마음', scene: '퇴근길 한강 다리, 창문이 반쯤 열린 차 안', speaker: '내가 오래 못 본 친구에게' }));
    const o = {}; const need = /새로 쓸 줄: (.*)/.exec(q)[1].split(', '), fix = q.includes('글자 수가 틀린'); for (const k of need) { const n = +new RegExp(`^${k} .*?: (\\d+)글자`, 'm').exec(q)[1]; o[k] = make(!fix && k === need[1] ? n + 1 : n); } return o; };
  window.claude = { use: async n => n === 'sample' ? Object.assign(async () => ({ text: '' }), { json, limits: async () => ({}) }) : null };
})();
