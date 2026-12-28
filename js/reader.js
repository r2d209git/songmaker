/* 워커: 음 읽기를 따로 돌려 화면이 멈추지 않게 한다 */
importScripts('pitch.js');
onmessage = e => { try { postMessage({ ok: SM.pitch.read(e.data.x, e.data.sr, e.data.o) }); } catch (r) { postMessage({ err: String(r) }); } };
