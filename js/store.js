/* FREQUENCY — Veri katmanı
 * Küçük durumlar (tercihler, favoriler, geçmiş, istatistik) localStorage'da;
 * kullanıcı içerikleri (karışımlar, koleksiyonlar, frekanslar, binaural) IndexedDB'de.
 * Tüm erişim bu modül üzerinden yapılır; ileride Firebase gibi bir uzak depoya
 * geçmek için yalnızca `Remote` adaptörünü uygulamak yeterlidir.
 */
(function () {
  'use strict';
  const LS_KEY = 'frequency.v1';
  const DB_NAME = 'frequency-db', DB_VER = 2, STORES = ['mixes', 'collections', 'freqs', 'binaurals', 'voices'];
  const today = (d) => { d = d || new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

  const defaults = () => ({
    prefs: { aiCovers: true, volume: 0.5, maxVolume: 0.85, fadeSec: 120, listMinutes: 10, askMood: true, pauseOnBreak: true, autoBreak: true, notify: true, visual: 'ring' },
    profile: { name: 'Misafir', created: Date.now() },
    favorites: [], history: [], notifications: [],
    stats: { days: {}, items: {}, cats: {}, freqs: {}, titles: {} },
    focus: { days: {} },
    flags: {}, mood: null, last: null
  });

  let state = defaults();
  try { const raw = localStorage.getItem(LS_KEY); if (raw) state = Object.assign(defaults(), JSON.parse(raw)); state.prefs = Object.assign(defaults().prefs, state.prefs); state.stats = Object.assign(defaults().stats, state.stats); } catch (e) { console.warn('Depolama okunamadı', e); }
  let saveT = 0;
  const persist = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch (e) { console.warn(e); } }, 150); };
  const flush = () => { clearTimeout(saveT); try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch (e) {} };
  window.addEventListener('pagehide', flush);

  /* ---------- IndexedDB (localStorage yedekli) ---------- */
  const mem = {}; STORES.forEach((s) => (mem[s] = []));
  let db = null;
  function openDB() {
    return new Promise((res) => {
      if (!('indexedDB' in window)) return res(null);
      let req; try { req = indexedDB.open(DB_NAME, DB_VER); } catch (e) { return res(null); }
      req.onupgradeneeded = () => { const d = req.result; STORES.forEach((s) => { if (!d.objectStoreNames.contains(s)) d.createObjectStore(s, { keyPath: 'id' }); }); };
      req.onsuccess = () => res(req.result); req.onerror = () => res(null); req.onblocked = () => res(null);
      setTimeout(() => res(null), 2500);
    });
  }
  const idb = (store, mode, fn) => new Promise((res, rej) => { const tx = db.transaction(store, mode), st = tx.objectStore(store), r = fn(st); tx.oncomplete = () => res(r && r.result); tx.onerror = () => rej(tx.error); });
  const lsFallbackKey = (s) => 'frequency.' + s;

  const Store = {
    ready: null, today,
    get state() { return state; },
    prefs() { return state.prefs; },
    setPref(k, v) { state.prefs[k] = v; persist(); },
    set(path, v) { state[path] = v; persist(); },
    save: persist, flush,

    // Favoriler
    isFav(ref) { return state.favorites.includes(ref); },
    toggleFav(ref) { const i = state.favorites.indexOf(ref); if (i >= 0) state.favorites.splice(i, 1); else state.favorites.unshift(ref); persist(); return i < 0; },

    // Geçmiş
    addHistory(item) {
      state.history = state.history.filter((h) => h.ref !== item.ref);
      state.history.unshift({ ref: item.ref, title: item.title, t: Date.now() });
      if (state.history.length > 80) state.history.length = 80; persist();
    },
    clearHistory() { state.history = []; persist(); },

    // Son oturum (kaldığın yerden devam)
    setLast(session, layers) { state.last = { item: { ref: session.ref, ck: session.ck, image: session.image, kind: session.kind, title: session.title, sub: session.sub, icon: session.icon, colors: session.colors, hz: session.hz, cat: session.cat }, layers: layers.map((l) => Object.assign({}, l.def, { enabled: l.enabled })), t: Date.now() }; persist(); },

    // İstatistik (saniye)
    track(sec, session, layers) {
      if (!session || sec <= 0) return; const d = today(), S = state.stats;
      S.days[d] = (S.days[d] || 0) + sec;
      S.items[session.ref] = (S.items[session.ref] || 0) + sec; S.titles[session.ref] = session.title;
      if (session.cat) S.cats[session.cat] = (S.cats[session.cat] || 0) + sec;
      layers.forEach((l) => { if (!l.enabled) return; if (l.def.type === 'tone') { const k = Math.round(l.def.hz) + ''; S.freqs[k] = (S.freqs[k] || 0) + sec; } if (l.def.type === 'binaural') { const k = 'Δ' + Math.round(Math.abs(l.def.right - l.def.left) * 10) / 10; S.freqs[k] = (S.freqs[k] || 0) + sec; } });
      persist();
    },
    focusLog(min) { const d = today(), F = state.focus.days[d] || { sessions: 0, min: 0 }; F.sessions += 1; F.min += min; state.focus.days[d] = F; persist(); },

    // Bildirimler
    notify(title, body, icon) { state.notifications.unshift({ id: Date.now() + Math.random(), title, body, icon: icon || 'bell', t: Date.now(), read: false }); if (state.notifications.length > 40) state.notifications.length = 40; persist(); },
    unread() { return state.notifications.filter((n) => !n.read).length; },
    markRead() { state.notifications.forEach((n) => (n.read = true)); persist(); },

    // Kullanıcı içerikleri
    list(store) { return mem[store].slice().sort((a, b) => b.updated - a.updated); },
    getItem(store, id) { return mem[store].find((x) => x.id === id); },
    async put(store, obj) {
      obj.id = obj.id || store.slice(0, 2) + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      obj.updated = Date.now(); obj.created = obj.created || obj.updated;
      const i = mem[store].findIndex((x) => x.id === obj.id); if (i >= 0) mem[store][i] = obj; else mem[store].push(obj);
      if (db) { try { await idb(store, 'readwrite', (st) => st.put(obj)); } catch (e) { this._lsWrite(store); } } else this._lsWrite(store);
      return obj;
    },
    async remove(store, id) {
      mem[store] = mem[store].filter((x) => x.id !== id);
      if (db) { try { await idb(store, 'readwrite', (st) => st.delete(id)); } catch (e) { this._lsWrite(store); } } else this._lsWrite(store);
    },
    _lsWrite(store) { if (store === 'voices') return; try { localStorage.setItem(lsFallbackKey(store), JSON.stringify(mem[store])); } catch (e) {} },

    async reset() {
      state = defaults(); flush();
      for (const s of STORES) { mem[s] = []; try { localStorage.removeItem(lsFallbackKey(s)); } catch (e) {} if (db) { try { await idb(s, 'readwrite', (st) => st.clear()); } catch (e) {} } }
    },
    exportJSON() { const data = Object.assign({}, mem, { voices: mem.voices.map((v) => ({ id: v.id, name: v.name, theme: v.theme, script: v.script })) }); return JSON.stringify({ app: 'FREQUENCY', version: 1, exported: new Date().toISOString(), state, data }, null, 2); },

    // Gelecekteki bulut senkronizasyonu için adaptör noktası (ör. Firebase Firestore)
    Remote: { enabled: false, async push() {}, async pull() {} }
  };

  Store.ready = (async () => {
    db = await openDB();
    for (const s of STORES) {
      let items = [];
      if (db) { try { items = (await idb(s, 'readonly', (st) => st.getAll())) || []; } catch (e) { items = []; } }
      try { const ls = JSON.parse(localStorage.getItem(lsFallbackKey(s)) || '[]'); ls.forEach((x) => { if (!items.find((y) => y.id === x.id)) items.push(x); }); } catch (e) {}
      mem[s] = items;
    }
    return true;
  })();

  window.Store = Store;
})();
