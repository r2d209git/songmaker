/* 워커: 노래 다듬기를 따로 돌려 화면이 멈추지 않게 한다 */
importScripts('pitch.js', 'tune.js');
onmessage = e => { const { id, x, sr, notes, o } = e.data; try { const r = SM.tune.run(x, sr, notes, o); postMessage({ id, ok: r }, [r.y.buffer]); } catch (r) { postMessage({ id, err: String(r?.stack || r) }); } };
