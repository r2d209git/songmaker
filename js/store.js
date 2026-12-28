/* 보관함: 곡과 원본 녹음, 앨범. 지금은 이 브라우저(IndexedDB)에 둔다. PWA로 옮길 때 이 파일만 갈아 끼우면 된다. */
(globalThis.SM ??= {}).store = (() => {
  const mem = { songs: new Map(), audio: new Map(), albums: new Map(), mixes: new Map() }; let dbp = null, sdp = null, ok = true;
  const open = () => dbp ??= new Promise((r, j) => { const q = indexedDB.open('song-app', 1); q.onupgradeneeded = () => { q.result.createObjectStore('songs', { keyPath: 'id' }); q.result.createObjectStore('audio', { keyPath: 'id' }); }; q.onsuccess = () => r(q.result); q.onerror = () => j(q.error); q.onblocked = () => j(new Error('blocked')); });
  /* 앨범은 따로 둔 자리에 저장한다. 곡 자리(song-app)의 판 번호를 올리지 않아서 예전 화면이 열려 있어도 곡이 막히지 않는다 */
  const side = () => sdp ??= new Promise((r, j) => { const q = indexedDB.open('song-app-albums', 1); q.onupgradeneeded = () => { q.result.createObjectStore('albums', { keyPath: 'id' }); q.result.createObjectStore('mixes', { keyPath: 'id' }); }; q.onsuccess = () => r(q.result); q.onerror = () => j(q.error); q.onblocked = () => j(new Error('blocked')); });
  const run = async (st, mode, f) => { try { const d = await (st === 'albums' || st === 'mixes' ? side() : open()); return await new Promise((r, j) => { const t = d.transaction(st, mode), q = f(t.objectStore(st)); t.oncomplete = () => r(q?.result); t.onerror = t.onabort = () => j(t.error); }); } catch (e) { if (st !== 'mixes') ok = false; throw e; } };
  const both = st => ({
    async get(id) { try { return await run(st, 'readonly', s => s.get(id)) ?? mem[st].get(id); } catch { return mem[st].get(id); } },
    async put(o) { if (st !== 'mixes') mem[st].set(o.id, o); try { await run(st, 'readwrite', s => s.put(o)); return true; } catch { return false; } },
    async all() { try { return await run(st, 'readonly', s => s.getAll()); } catch { return [...mem[st].values()]; } },
    async del(id) { mem[st].delete(id); try { await run(st, 'readwrite', s => s.delete(id)); } catch {} }
  });
  const pref = { get(k, d) { try { return JSON.parse(localStorage.getItem('song-app.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('song-app.' + k, JSON.stringify(v)); } catch {} } };
  /** 녹음을 지우지 말아 달라고 브라우저에 부탁하고, 남은 자리를 잰다 */
  const keep = async () => { try { await navigator.storage?.persist?.(); } catch {} }, room = async () => { try { const e = await navigator.storage.estimate(); return { used: e.usage || 0, left: (e.quota || 0) - (e.usage || 0) }; } catch { return null; } };
  return { songs: both('songs'), audio: both('audio'), albums: both('albums'), mixes: both('mixes'), pref, keep, room, get durable() { return ok; } };
})();
