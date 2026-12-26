/* FREQUENCY — Uygulama çekirdeği: yönlendirme, bileşenler, oynatıcı, bildirimler */
(function () {
  'use strict';
  const D = window.FREQ_DATA;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ic = (n, cls) => `<svg${cls ? ` class="${cls}"` : ''}><use href="#i-${n}"/></svg>`;
  const fmtHz = (hz) => (hz >= 1000 ? (Math.round(hz) >= 10000 ? Math.round(hz) : Math.round(hz * 10) / 10).toLocaleString('tr-TR') : (Math.round(hz * 100) / 100).toLocaleString('tr-TR'));
  const fmtTime = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
  const fmtDur = (sec) => { sec = Math.round(sec); if (sec < 60) return sec + ' sn'; const m = Math.round(sec / 60); if (m < 60) return m + ' dk'; return Math.floor(m / 60) + ' sa ' + (m % 60) + ' dk'; };
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const NOTE_NAMES = ['Do', 'Do♯', 'Re', 'Re♯', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'La♯', 'Si'];
  const NOTE_EN = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
  function noteOf(hz) {
    if (!(hz > 0)) return null; const m = 69 + 12 * Math.log2(hz / 440), r = Math.round(m), cents = Math.round((m - r) * 100), oct = Math.floor(r / 12) - 1, i = ((r % 12) + 12) % 12;
    return { name: NOTE_NAMES[i], en: NOTE_EN[i] + oct, oct, cents, midi: r };
  }

  /* ---------- Öğeleri çözümleme ---------- */
  const clone = (o) => JSON.parse(JSON.stringify(o));
  function resolve(ref) {
    if (!ref) return null; const i = ref.indexOf(':'), t = ref.slice(0, i), id = ref.slice(i + 1);
    if (t === 'p') { const p = D.PRESET_MAP[id]; if (!p) return null; return { ref, ck: ref, kind: 'preset', title: p.name, sub: p.desc, icon: p.icon, colors: p.colors, layers: clone(p.layers), hz: p.hz, cat: p.cats[0], headphones: p.headphones || p.layers.some((l) => l.type === 'binaural' && l.enabled !== false), breath: p.breath }; }
    if (t === 's') { const s = D.SOUND_MAP[id]; if (!s) return null; const isNoise = s.group === 'noise'; return { ref, ck: ref, kind: 'sound', title: s.name, sub: s.desc, icon: s.icon, colors: s.colors, layers: [{ type: 'sound', id, vol: isNoise ? 0.5 : 0.6 }], cat: isNoise ? id : 'nature' }; }
    if (t === 'f') { const hz = parseFloat(id), so = D.SOLF.find((x) => x.hz === hz); return { ref, ck: so ? 'f:' + hz : 'tone', kind: 'freq', title: fmtHz(hz) + ' Hz', sub: so ? 'Solfeggio · ' + so.name : 'Saf sinüs ton', icon: 'sine', colors: so ? ['#6d28d9', '#0e7490'] : ['#4338ca', '#0f172a'], layers: [{ type: 'tone', hz, wave: 'sine', vol: 0.22 }], hz, cat: 'freq' }; }
    if (t === 'b') { const [l, r] = id.split('_').map(parseFloat); const d = Math.round(Math.abs(r - l) * 100) / 100; return { ref, ck: 'bin:' + bandOf(d).name, kind: 'binaural', title: 'Binaural ' + fmtHz(d) + ' Hz', sub: fmtHz(l) + ' Hz sol · ' + fmtHz(r) + ' Hz sağ · ' + bandOf(d).name, icon: 'headphones', colors: bandOf(d).colors, layers: [{ type: 'binaural', left: l, right: r, vol: 0.3 }], hz: d, cat: 'binaural', headphones: true }; }
    if (t === 'm') { const m = Store.getItem('mixes', id); if (!m) return null; return { ref, kind: 'mix', title: m.name, sub: m.desc || (m.layers.length + ' katmanlı özel karışım'), icon: 'sliders', colors: m.colors || ['#312e81', '#0e7490'], layers: clone(m.layers), cat: 'mix', image: m.cover, headphones: m.layers.some((l) => l.type === 'binaural' && l.enabled !== false) }; }
    if (t === 'g') { const g = Store.getItem('freqs', id); if (!g) return null; return { ref, ck: 'tone', kind: 'freq', title: g.name, sub: fmtHz(g.hz) + ' Hz · ' + waveName(g.wave), icon: g.wave || 'sine', colors: ['#0e7490', '#312e81'], layers: [{ type: 'tone', hz: g.hz, wave: g.wave, vol: g.vol || 0.25, pan: 0 }], hz: g.hz, cat: 'freq' }; }
    if (t === 'bc') { const b = Store.getItem('binaurals', id); if (!b) return null; const d = Math.abs(b.right - b.left); return { ref, ck: 'bin:' + bandOf(d).name, kind: 'binaural', title: b.name, sub: fmtHz(b.left) + ' / ' + fmtHz(b.right) + ' Hz · ' + bandOf(d).name, icon: 'headphones', colors: bandOf(d).colors, layers: clone(b.layers || [{ type: 'binaural', left: b.left, right: b.right, vol: b.vol || 0.3 }]), hz: d, cat: 'binaural', headphones: true }; }
    if (t === 'v') { const v = Store.getItem('voices', id); if (!v) return null; return { ref, ck: 'vt:' + v.theme, kind: 'voice', title: v.name, sub: 'Yapay zekâ rehberli meditasyon · ' + Math.round(v.dur / 60) + ' dk', icon: 'meditate', colors: ['#6d28d9', '#0e7490'], layers: [{ type: 'voice', id, vol: 0.95 }].concat(clone(v.bg || [])), cat: 'meditation', voice: true }; }
    return null;
  }
  const waveName = (w) => ({ sine: 'Sinüs', square: 'Kare', triangle: 'Üçgen', sawtooth: 'Testere dişi' }[w || 'sine']);
  function bandOf(d) { return D.BANDS.find((b) => d >= b.lo && d < b.hi) || (d < 0.5 ? { name: 'Delta altı', colors: D.BANDS[0].colors } : { name: 'Gamma üstü', colors: D.BANDS[4].colors }); }
  function layerName(def) {
    if (def.type === 'sound') return (D.SOUND_MAP[def.id] || {}).name || def.id;
    if (def.type === 'tone') return fmtHz(def.hz) + ' Hz ' + (def.wave && def.wave !== 'sine' ? waveName(def.wave).toLowerCase() : 'ton');
    if (def.type === 'binaural') return 'Binaural ' + fmtHz(Math.abs(def.right - def.left)) + ' Hz';
    if (def.type === 'voice') return 'Yapay zekâ anlatımı';
    return '?';
  }
  function layerSub(def) {
    if (def.type === 'sound') { const s = D.SOUND_MAP[def.id]; return s ? D.GROUPS[s.group] : ''; }
    if (def.type === 'tone') { const n = noteOf(def.hz); return 'Frekans · ' + (n ? n.en : ''); }
    if (def.type === 'binaural') return fmtHz(def.left) + ' / ' + fmtHz(def.right) + ' Hz · ' + bandOf(Math.abs(def.right - def.left)).name;
    if (def.type === 'voice') return 'Gemini sesli rehber';
    return '';
  }
  function layerIcon(def) { if (def.type === 'sound') return (D.SOUND_MAP[def.id] || {}).icon || 'music'; if (def.type === 'tone') return def.wave || 'sine'; if (def.type === 'voice') return 'meditate'; return 'headphones'; }
  function layerColors(def) { if (def.type === 'sound') return (D.SOUND_MAP[def.id] || {}).colors || D.C.music; if (def.type === 'tone') return ['#0e7490', '#4338ca']; return ['#7c3aed', '#0891b2']; }

  /* ---------- Bileşenler ---------- */
  function art(seed) {
    const h = hash(seed); let p = '';
    for (let k = 0; k < 4; k++) {
      const amp = 6 + ((h >> (k * 3)) & 7) * 1.6, fr = 1 + ((h >> (k * 5)) & 3), y0 = 58 + k * 10, ph = ((h >> (k * 4)) & 15) / 2.5;
      let d = 'M0 ' + y0; for (let x = 0; x <= 100; x += 4) d += ' L' + x + ' ' + (y0 + Math.sin(x / 100 * Math.PI * 2 * fr + ph) * amp).toFixed(1);
      p += `<path d="${d}" stroke="rgba(255,255,255,${0.12 + k * 0.08})" stroke-width="${1.2 - k * 0.15}" fill="none"/>`;
    }
    for (let k = 0; k < 6; k++) { const x = ((h >> k) * 37) % 100, y = ((h >> (k + 3)) * 13) % 45; p += `<circle cx="${x}" cy="${y}" r="${0.6 + (k % 3) * 0.4}" fill="rgba(255,255,255,.7)"/>`; }
    return `<svg class="cv-art" viewBox="0 0 100 100" preserveAspectRatio="none">${p}</svg>`;
  }
  function cover(it, cls, style, big) {
    const c = it.colors || ['#312e81', '#0e7490'];
    if (it.image) return `<div class="cover has-img ${cls || ''}" style="background:url('${esc(it.image)}') center/cover,linear-gradient(135deg,${c[0]},${c[1]});${style || ''}"></div>`;
    const ck = it.ck || Covers.forLayers(it.layers);
    return `<div class="cover ${Covers.ready(ck, big) ? 'has-img ' : ''}${cls || ''}" style="background:linear-gradient(135deg,${c[0]},${c[1]});${style || ''}">${art(it.ref || it.id || it.title || 'x')}${Covers.img(ck, big)}${ic(it.icon || 'music', 'cv-ic')}</div>`;
  }
  const qreg = {}; let qn = 0;
  function q(list) { const id = 'q' + (++qn); qreg[id] = list; return id; }
  const isCur = (ref) => Engine.session && Engine.session.ref === ref;
  const isOn = (ref) => isCur(ref) && Engine.state === 'playing';
  function playIcon(ref) { return isOn(ref) ? ic('pause') : ic('play'); }
  function favBtn(ref) { const f = Store.isFav(ref); return `<button class="icon-btn ${f ? 'fav-on' : 'dim'}" data-act="fav" data-ref="${esc(ref)}" aria-label="Favori">${ic(f ? 'heartf' : 'heart')}</button>`; }
  function layerTags(it) {
    return '<div class="lay">' + it.layers.slice(0, 5).map((l) => `<span class="tag${l.opt ? ' belief' : ''}">${l.opt ? '+ ' : ''}${esc(l.label && l.opt ? l.label : layerName(l))}</span>`).join('') + '</div>';
  }
  function row(ref, qid, opts) {
    opts = opts || {}; const it = resolve(ref); if (!it) return '';
    return `<div class="item${isOn(ref) ? ' playing' : ''}" data-ref="${esc(ref)}">
      <button class="row grow" data-act="play" data-ref="${esc(ref)}" data-q="${qid || ''}" style="gap:12px;text-align:left">
        ${cover(it)}
        <div class="meta"><b>${isOn(ref) ? '<span class="eqmini"><i></i><i></i><i></i></span>' : ''}${esc(it.title)}</b><small>${esc(opts.sub || it.sub)}</small>${opts.layers ? layerTags(it) : ''}</div>
      </button>
      <div class="acts">${opts.noFav ? '' : favBtn(ref)}${opts.extra || ''}<button class="ip" data-act="play" data-ref="${esc(ref)}" data-q="${qid || ''}" aria-label="Oynat">${playIcon(ref)}</button></div>
    </div>`;
  }
  function tile(ref, qid, big) {
    const it = resolve(ref); if (!it) return '';
    return `<button class="tile${big ? ' big' : ''}" data-act="play" data-ref="${esc(ref)}" data-q="${qid || ''}">${cover(it, '', '', big)}<b>${esc(it.title)}</b><small>${esc(it.sub)}</small></button>`.replace('</div><b>', `<span class="tp" data-ref="${esc(ref)}">${playIcon(ref)}</span></div><b>`);
  }
  function colTile(c) { return `<button class="tile" data-go="#/collection/${c.id}">${cover({ ref: c.id, ck: 'c:' + c.id, colors: c.colors, icon: c.icon })}<b>${esc(c.name)}</b><small>${c.items.length} ses · ${esc(c.desc)}</small></button>`; }
  function section(title, sub, more, body) {
    return `<section class="sec"><div class="sec-h"><div><h2>${title}</h2>${sub ? `<small>${sub}</small>` : ''}</div>${more ? `<button class="more" data-go="${more}">Tümü</button>` : ''}</div>${body}</section>`;
  }
  function waveSvg(seed, cls) { const h = hash(String(seed)); let d = 'M0 20'; for (let x = 0; x <= 100; x += 2) d += ' L' + x + ' ' + (20 + Math.sin(x / 100 * Math.PI * (4 + (h % 6))) * 12).toFixed(1); return `<svg class="${cls || 'wv'}" viewBox="0 0 100 40" preserveAspectRatio="none"><path d="${d}" stroke="url(#gradA)" stroke-width="1.6" fill="none"/></svg>`; }
  const TIMER_OPTS = [5, 10, 15, 30, 45, 60, 90, 120];
  function timerBlock(list, opts) {
    opts = opts || {}; list = list || TIMER_OPTS;
    const T = Engine.timer, cur = T ? Math.round(T.total / 60000) : null;
    return `<div class="tgrid">${list.map((m) => `<button class="chip${cur === m ? ' on' : ''}" data-act="timer" data-min="${m}" data-chime="${opts.chime ? 1 : ''}">${m} dk</button>`).join('')}
      ${opts.morning ? `<button class="chip${T && T.label === 'morning' ? ' on' : ''}" data-act="timer" data-min="morning" style="grid-column:span 2">Sabaha kadar</button>` : ''}
      <button class="chip" data-act="timerCustom" style="grid-column:span ${opts.morning ? 2 : 4}">Özel süre</button></div>
      <div class="timer-live" data-timer-box ${T ? '' : 'hidden'}>${ic('timer')}<div class="grow"><small class="dim">Kalan süre${Store.prefs().fadeSec ? ' · sonda kademeli azalır' : ''}</small><br><b data-timer-live>${T ? fmtTime(T.remaining || T.total) : ''}</b></div><button class="btn sm ghost" data-act="timerCancel">İptal</button></div>`;
  }
  function slider(val, attrs) { const p = Math.round(val * 100); return `<input type="range" min="0" max="100" value="${p}" style="--p:${p}%" ${attrs}>`; }
  function setRangeFill(el) { const min = +el.min || 0, max = +el.max || 100; el.style.setProperty('--p', ((el.value - min) / (max - min) * 100) + '%'); }

  /* ---------- Bildirim (toast) ---------- */
  function toast(msg, type, ms) {
    const el = document.createElement('div'); el.className = 'toast ' + (type || ''); el.innerHTML = ic(type === 'warn' ? 'alert' : type === 'ok' ? 'check' : 'info') + '<span>' + msg + '</span>';
    $('#toasts').appendChild(el); setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 320); }, ms || 3200);
  }

  /* ---------- Alt sayfa (sheet) ---------- */
  let sheetClose = null;
  function sheet(html, onMount, onClose) {
    const w = $('#sheetWrap'), s = $('#sheet'); s.innerHTML = '<div class="grab"></div>' + html; w.hidden = false; sheetClose = onClose || null;
    if (onMount) onMount(s); return s;
  }
  function closeSheet() { $('#sheetWrap').hidden = true; $('#sheet').innerHTML = ''; const f = sheetClose; sheetClose = null; if (f) f(); }
  function prompt2(title, sub, value, ok) {
    sheet(`<h3>${title}</h3>${sub ? `<p class="sub">${sub}</p>` : ''}<input class="field" id="pIn" maxlength="40" value="${esc(value || '')}"><div class="row" style="margin-top:14px"><button class="btn grow" data-act="closeSheet">Vazgeç</button><button class="btn pri grow" id="pOk">Kaydet</button></div>`, (s) => {
      const inp = $('#pIn', s); setTimeout(() => inp.focus(), 250);
      const go = () => { const v = inp.value.trim(); if (!v) { inp.focus(); return; } closeSheet(); ok(v); };
      $('#pOk', s).onclick = go; inp.onkeydown = (e) => { if (e.key === 'Enter') go(); };
    });
  }

  /* ---------- Oynatma ---------- */
  let hpOk = false;
  function needHeadphones(it, go) {
    if (!it.headphones || hpOk) return go();
    sheet(`<div style="text-align:center"><div style="width:70px;height:70px;margin:4px auto 10px;border-radius:22px;background:var(--grad2);display:grid;place-items:center">${ic('headphones')}</div>
      <h3>Kulaklık gerekli</h3><p class="sub">Binaural sesler, sol ve sağ kulağa farklı frekans gönderir. Hoparlörden dinlenirse iki kanal havada karışır ve etki oluşmaz. Lütfen stereo kulaklık takın ve ses seviyesini düşük tutun.</p>
      <p class="sub" style="color:var(--warn)">Epilepsi veya nörolojik hassasiyetiniz varsa kullanmadan önce bir sağlık uzmanına danışın.</p></div>
      <button class="btn pri block" id="hpGo">Kulaklık takılı, devam et</button><button class="btn ghost block" data-act="closeSheet" style="margin-top:8px">Vazgeç</button>`, (s) => { $('#hpGo', s).onclick = () => { hpOk = true; closeSheet(); go(); }; });
  }
  function play(ref, qid, opts) {
    const it = resolve(ref); if (!it) { toast('Bu içerik bulunamadı.', 'warn'); return; }
    needHeadphones(it, () => {
      try { Engine.init(); } catch (e) { toast(e.message, 'warn'); return; }
      Engine.play(it, { queue: qid && qreg[qid] ? qreg[qid] : null, keepQueue: opts && opts.keepQueue });
      Store.addHistory(it);
      if (opts && opts.timerMin) Engine.setTimer(opts.timerMin * 60000, { fadeSec: Store.prefs().fadeSec });
    });
  }
  function togglePlay(ref, qid) { if (isCur(ref) && Engine.state !== 'stopped') Engine.toggle(); else play(ref, qid); }
  function refreshStates() {
    $$('[data-ref]').forEach((el) => {
      const ref = el.dataset.ref;
      if (el.classList.contains('item')) { el.classList.toggle('playing', isOn(ref)); const b = el.querySelector('.meta b'); if (b) { const eq = b.querySelector('.eqmini'); if (isOn(ref) && !eq) b.insertAdjacentHTML('afterbegin', '<span class="eqmini"><i></i><i></i><i></i></span>'); if (!isOn(ref) && eq) eq.remove(); } }
      if (el.classList.contains('ip') || el.classList.contains('tp') || el.classList.contains('play-fab')) { el.innerHTML = playIcon(ref); el.classList.toggle('playing', isOn(ref)); }
    });
    $$('[data-play-state]').forEach((el) => { el.innerHTML = ic(Engine.state === 'playing' ? 'pause' : 'play'); el.classList.toggle('on', Engine.state === 'playing'); });
  }

  /* ---------- Mini oynatıcı ---------- */
  function updateMini() {
    const s = Engine.session, m = $('#mini'), view = $('#view');
    const show = !!s && Engine.state !== 'stopped';
    m.hidden = !show; view.classList.toggle('no-mini', !show);
    if (!show) return;
    const mc = $('#miniCover'), mu = s.image || Covers.get(s.ck || Covers.forLayers(s.layers || Engine.getLayers().map((l) => l.def)));
    mc.style.background = mu ? `url('${mu}') center/cover` : `linear-gradient(135deg,${(s.colors || [])[0] || '#312e81'},${(s.colors || [])[1] || '#0e7490'})`;
    mc.innerHTML = mu ? '' : ic(s.icon || 'music');
    $('#miniTitle').textContent = s.title;
    $('#miniToggle').innerHTML = ic(Engine.state === 'playing' ? 'pause' : 'play');
    miniSub();
  }
  function miniSub() {
    const s = Engine.session; if (!s) return; const T = Engine.timer, F = App.focus && App.focus.active ? App.focus : null;
    const n = Engine.layers.size;
    let sub = F ? (F.phase === 'work' ? 'Çalışma · ' : 'Mola · ') + fmtTime(F.endAt - Date.now()) : T ? '⏱ ' + fmtTime(T.remaining != null ? T.remaining : T.total) : (Engine.state === 'paused' ? 'Duraklatıldı · ' : '') + (n > 1 ? n + ' katman' : (s.sub || ''));
    $('#miniSub').textContent = sub;
    $('#miniProg').style.width = T ? (100 - (T.remaining / T.total) * 100) + '%' : '0';
  }

  /* ---------- Tam ekran oynatıcı ---------- */
  let plViz = null, plOpen = false;
  function openPlayer() {
    if (!Engine.session) return; plOpen = true; const p = $('#player'); renderPlayer(); p.classList.add('open'); p.setAttribute('aria-hidden', 'false');
    history.pushState({ player: 1 }, '');
  }
  function closePlayer(fromPop) { if (!plOpen) return; plOpen = false; const p = $('#player'); p.classList.remove('open'); p.setAttribute('aria-hidden', 'true'); if (plViz) Viz.remove(plViz); plViz = null; if (!fromPop && history.state && history.state.player) history.back(); }
  function renderPlayer() {
    const s = Engine.session, p = $('#player'); if (!s) return closePlayer();
    const pref = Store.prefs().visual || 'ring', fav = Store.isFav(s.ref), canFav = !/^mix:/.test(s.ref);
    p.style.setProperty('--pc1', (s.colors || [])[0] || '#312e81');
    const hzLine = s.hz ? fmtHz(s.hz) + ' Hz' : '';
    p.innerHTML = `
      <div class="pl-top"><button class="icon-btn" data-act="closePlayer" aria-label="Kapat">${ic('down')}</button><small>Şimdi çalıyor</small><button class="icon-btn" data-act="itemMenu" data-ref="${esc(s.ref)}" aria-label="Seçenekler">${ic('more')}</button></div>
      <div class="pl-art"><canvas id="plCanvas"></canvas>${cover(Object.assign({ layers: Engine.getLayers().map((l) => l.def) }, s), 'spin' + (Engine.state === 'playing' ? '' : ' paused'), '', true)}</div>
      <div class="vizmodes">${Object.entries(Viz.modes).map(([k, v]) => `<button class="${k === pref ? 'on' : ''}" data-act="vizMode" data-mode="${k}">${v}</button>`).join('')}</div>
      <div class="pl-title"><h2>${esc(s.title)}</h2><p>${esc([hzLine, s.sub].filter(Boolean).join(' · '))}</p></div>
      <div class="pl-ctrl">
        <button class="icon-btn ${Engine.repeat === 'list' ? 'on' : ''}" data-act="repeat" aria-label="Tekrar modu" title="Tekrar modu">${ic(Engine.repeat === 'list' ? 'list' : 'repeat')}</button>
        <button class="icon-btn" data-act="prev" aria-label="Önceki" ${Engine.queue.length < 2 ? 'disabled style="opacity:.3"' : ''}>${ic('prev')}</button>
        <button class="big-play" data-act="toggle" data-play-state aria-label="Oynat / duraklat">${ic(Engine.state === 'playing' ? 'pause' : 'play')}</button>
        <button class="icon-btn" data-act="next" aria-label="Sonraki" ${Engine.queue.length < 2 ? 'disabled style="opacity:.3"' : ''}>${ic('next')}</button>
        <button class="icon-btn ${Engine.timer ? 'on' : ''}" data-act="timerSheet" aria-label="Zamanlayıcı">${ic('timer')}</button>
      </div>
      <p class="dim" style="text-align:center;font-size:11.5px" id="plRepeat">${Engine.repeat === 'list' ? 'Listede ilerle: her ' + Store.prefs().listMinutes + ' dakikada sıradakine geçer' : 'Sonsuz döngü: sesler kesintisiz tekrar eder'}${Engine.queue.length > 1 ? ' · ' + (Engine.qIndex + 1) + '/' + Engine.queue.length : ''}</p>
      <div class="pl-vol">${ic('vol0')}${slider(Engine.volume, 'data-in="volume" aria-label="Ses seviyesi"')}${ic('volume')}</div>
      <div class="timer-live" data-timer-box ${Engine.timer ? '' : 'hidden'} style="max-width:380px;margin:12px auto 0">${ic('timer')}<div class="grow"><small class="dim">Zamanlayıcı</small><br><b data-timer-live>${Engine.timer ? fmtTime(Engine.timer.remaining || Engine.timer.total) : ''}</b></div><button class="btn sm ghost" data-act="timerCancel">İptal</button></div>
      <div class="pl-row">
        ${canFav ? `<button class="chip ${fav ? 'on' : ''}" data-act="fav" data-ref="${esc(s.ref)}" data-rerender="player">${ic(fav ? 'heartf' : 'heart')} Favori</button>` : ''}
        <button class="chip" data-act="saveMix">${ic('save')} Karışım olarak kaydet</button>
        <button class="chip" data-go="#/studio/mixer" data-act="closePlayer">${ic('sliders')} Mikser</button>
        ${s.breath ? `<button class="chip" data-go="#/breath" data-act="closePlayer">${ic('breath')} Nefes rehberi</button>` : ''}
      </div>
      <div class="pl-layers"><div class="sec-h"><div><h2 style="font-size:16px">Ses katmanları</h2><small>Aç / kapat ve seviyeyi ayarla</small></div><button class="more" data-act="addLayerSheet">+ Katman</button></div><div class="list" id="plLayerList">${layersHTML()}</div></div>
      <div class="note warn" style="max-width:480px;margin:18px auto 0">${ic('ear')}<span>İşitme sağlığın için düşük–orta seviyede dinle. Uzun süreli yüksek ses kalıcı işitme kaybına yol açabilir.</span></div>`;
    if (plViz) Viz.remove(plViz);
    plViz = Viz.add($('#plCanvas'), pref, { persist: true, count: 110, inner: 0.36 });
    $$('input[type=range]', p).forEach(setRangeFill);
  }
  function layersHTML() {
    const L = Engine.getLayers(); if (!L.length) return '<div class="empty">Katman yok.</div>';
    const total = L.reduce((a, l) => a + (l.enabled ? l.def.vol : 0), 0) || 1;
    return L.map((l) => {
      const c = layerColors(l.def), lk = l.def.type === 'voice' ? 'cat:meditation' : Covers.forLayers([Object.assign({}, l.def, { enabled: true })]), name = l.def.opt && l.def.label ? l.def.label : layerName(l.def);
      return `<div class="layer${l.enabled ? '' : ' off'}" data-key="${esc(l.key)}">
        <div class="lh"><div class="lic${Covers.ready(lk) ? ' has-img' : ''}" style="background:linear-gradient(135deg,${c[0]},${c[1]})">${Covers.img(lk)}${ic(layerIcon(l.def))}</div>
        <div class="ln"><b>${esc(name)}</b><small>${esc(layerSub(l.def))}${l.loading ? ' · <span class="lload">hazırlanıyor…</span>' : ''}${l.error ? ' · üretilemedi' : ''}${l.enabled ? ' · karışımın %' + Math.round(l.def.vol / total * 100) + "'i" : ''}</small></div>
        <button class="switch ${l.enabled ? 'on' : ''}" data-act="layerToggle" data-key="${esc(l.key)}" aria-label="Katmanı aç/kapat"></button>
        <button class="icon-btn dim" data-act="layerRemove" data-key="${esc(l.key)}" aria-label="Katmanı kaldır">${ic('x')}</button></div>
        <div class="row">${slider(l.def.vol, `data-in="layerVol" data-key="${esc(l.key)}" aria-label="Seviye"`)}<span class="pct">%${Math.round(l.def.vol * 100)}</span></div></div>`;
    }).join('');
  }
  function refreshLayerLists() {
    $$('[data-layer-list]').forEach((el) => { el.innerHTML = layersHTML(); $$('input[type=range]', el).forEach(setRangeFill); });
    const pl = $('#plLayerList'); if (pl) { pl.innerHTML = layersHTML(); $$('input[type=range]', pl).forEach(setRangeFill); }
    $$('[data-mixbar]').forEach((el) => (el.innerHTML = mixBar()));
  }
  function mixBar() {
    const L = Engine.getLayers().filter((l) => l.enabled), t = L.reduce((a, l) => a + l.def.vol, 0) || 1;
    return L.map((l) => { const c = layerColors(l.def); return `<i style="width:${l.def.vol / t * 100}%;background:linear-gradient(90deg,${c[0]},${c[1]})" title="${esc(layerName(l.def))}"></i>`; }).join('');
  }

  /* ---------- Katman ekleme sayfası ---------- */
  function addLayerSheet() {
    const groups = ['rain', 'water', 'forest', 'other', 'music', 'noise'];
    const active = new Set(Engine.getLayers().map((l) => l.key));
    sheet(`<h3>Katman ekle</h3><p class="sub">Seçtiğin ses mevcut karışıma eklenir.</p>
      ${groups.map((g) => `<div class="lbl" style="margin-top:14px">${D.GROUPS[g]}</div><div class="chips">${D.SOUNDS.filter((s) => s.group === g).map((s) => `<button class="chip ${active.has('s:' + s.id) ? 'on' : ''}" data-act="sheetAddSound" data-id="${s.id}">${ic(s.icon)}${esc(s.name)}</button>`).join('')}</div>`).join('')}
      <div class="lbl" style="margin-top:18px">Frekans tonu</div>
      <div class="row"><input class="field" id="alHz" type="number" inputmode="decimal" min="1" max="20000" placeholder="Örn. 432" style="flex:1"><button class="btn pri" data-act="sheetAddTone">Ekle</button></div>
      <div class="chips" style="margin-top:8px">${[174, 396, 417, 432, 528, 639].map((h) => `<button class="chip" data-act="sheetAddTone" data-hz="${h}">${h} Hz</button>`).join('')}</div>
      <div class="lbl" style="margin-top:18px">Binaural (kulaklık gerekir)</div>
      <div class="chips">${D.BANDS.map((b) => `<button class="chip" data-act="sheetAddBin" data-band="${b.id}">${b.name} · ${b.beat} Hz</button>`).join('')}</div>
      <button class="btn block" data-act="closeSheet" style="margin-top:20px">Bitti</button>`);
  }

  /* ---------- Zamanlayıcı ---------- */
  function msUntilMorning() { const n = new Date(), t = new Date(n); t.setHours(7, 0, 0, 0); if (t <= n) t.setDate(t.getDate() + 1); return t - n; }
  function setTimer(min, chime) {
    if (!Engine.session || Engine.state === 'stopped') { toast('Önce bir ses başlat, sonra zamanlayıcı kur.', 'warn'); return false; }
    const ms = min === 'morning' ? msUntilMorning() : min * 60000;
    Engine.setTimer(ms, { fadeSec: Store.prefs().fadeSec, fade: Store.prefs().fadeSec > 0, chime: !!chime, label: min === 'morning' ? 'morning' : '' });
    toast(min === 'morning' ? 'Sabah 07:00\'a kadar çalacak (' + fmtTime(ms) + ')' : min + ' dakikalık zamanlayıcı kuruldu' + (Store.prefs().fadeSec ? ', sonda ses yavaşça azalacak' : ''), 'ok');
    return true;
  }
  function timerSheet() {
    const p = Store.prefs();
    sheet(`<h3>Uyku ve ses zamanlayıcısı</h3><p class="sub">Süre dolunca ses durur. Kademeli azaltma açıksa son ${Math.round(p.fadeSec / 60) || 0} dakikada ses yavaşça kısılır.</p>
      ${timerBlock(TIMER_OPTS, { morning: true })}
      <div class="setting" style="margin-top:10px"><div class="st"><b>Kademeli azaltma (Fade Out)</b><small>Sesin süre sonunda yavaşça azalması</small></div><button class="switch ${p.fadeSec ? 'on' : ''}" data-act="prefFade"></button></div>
      <button class="btn block" data-act="closeSheet" style="margin-top:12px">Kapat</button>`);
  }
  function customTimer(chime) {
    sheet(`<h3>Özel süre</h3><p class="sub">1 ile 600 dakika arasında bir süre gir.</p><div class="row"><input class="field" id="ctMin" type="number" inputmode="numeric" min="1" max="600" value="20" style="flex:1"><span class="muted">dakika</span></div><button class="btn pri block" id="ctOk" style="margin-top:14px">Zamanlayıcıyı başlat</button>`, (s) => {
      $('#ctOk', s).onclick = () => { const v = Math.round(+$('#ctMin', s).value); if (!(v >= 1 && v <= 600)) { toast('1–600 dakika arası gir.', 'warn'); return; } closeSheet(); setTimer(v, chime); refreshTimerUI(); };
    });
  }
  function refreshTimerUI() {
    const T = Engine.timer;
    $$('[data-timer-box]').forEach((b) => (b.hidden = !T));
    $$('[data-timer-live]').forEach((b) => (b.textContent = T ? fmtTime(T.remaining != null ? T.remaining : T.total) : ''));
    $$('[data-act="timer"]').forEach((b) => b.classList.toggle('on', !!T && (b.dataset.min === 'morning' ? T.label === 'morning' : T.label !== 'morning' && Math.round(T.total / 60000) === +b.dataset.min)));
    miniSub();
  }

  /* ---------- Bildirimler ---------- */
  function notifSheet() {
    const N = Store.state.notifications;
    sheet(`<h3>Bildirimler</h3>${N.length ? N.map((n) => `<div class="notif ${n.read ? '' : 'unread'}"><div class="ni">${ic(n.icon || 'bell')}</div><div class="grow"><b>${esc(n.title)}</b><p>${esc(n.body)}</p><small>${new Date(n.t).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</small></div></div>`).join('') : `<div class="empty">${ic('bell')}<br>Henüz bildirim yok.</div>`}
      ${'Notification' in window && Notification.permission === 'default' ? `<button class="btn block" data-act="askNotif" style="margin-top:14px">${ic('bell')} Sistem bildirimlerine izin ver</button>` : ''}
      <button class="btn block ghost" data-act="closeSheet" style="margin-top:8px">Kapat</button>`);
    Store.markRead(); updateBadge();
  }
  function updateBadge() { const n = Store.unread(), b = $('#notifBadge'); b.hidden = !n; b.textContent = n > 9 ? '9+' : n; }
  function pushNotify(title, body, icon) {
    Store.notify(title, body, icon); updateBadge();
    if (document.hidden && Store.prefs().notify && 'Notification' in window && Notification.permission === 'granted') {
      try { new Notification(title, { body, icon: 'icon.png', silent: true }); } catch (e) { navigator.serviceWorker && navigator.serviceWorker.ready.then((r) => r.showNotification(title, { body, icon: 'icon.png', silent: true })).catch(() => {}); }
    }
  }

  /* ---------- Güvenlik ve ruh hali ---------- */
  function safetySheet(then) {
    sheet(`<div style="text-align:center"><img src="icon.png" width="64" height="64" style="border-radius:18px;box-shadow:0 0 30px rgba(139,92,246,.6)" alt=""><h3 style="margin-top:12px">FREQUENCY'ye hoş geldin</h3></div>
      <div class="list" style="margin-top:12px">
        <div class="note">${ic('shield')}<span><b>Bu bir sağlık veya tedavi uygulaması değildir.</b> Sesler rahatlama, uyku ortamı ve odaklanma ortamı oluşturmak içindir; hiçbir hastalığı teşhis etmez veya tedavi etmez.</span></div>
        <div class="note sci">${ic('info')}<span>Frekanslara atfedilen geleneksel anlamları ve bilimsel olarak bilinenleri <b>ayrı ayrı</b> gösteriyoruz. Binaural seslerin etkileri kesin değildir.</span></div>
        <div class="note warn">${ic('ear')}<span>Ses düşük seviyede başlar. Yüksek seste uzun süre dinleme işitmene zarar verebilir.</span></div>
        <div class="note warn">${ic('alert')}<span>Epilepsi, nöbet geçmişi veya nörolojik hassasiyetin varsa binaural ve titreşimli sesleri kullanmadan önce doktoruna danış. Araç kullanırken binaural ses dinleme.</span></div>
      </div><button class="btn pri block" id="sfOk" style="margin-top:16px">Anladım, başla</button>`, (s) => { $('#sfOk', s).onclick = () => { Store.state.flags.safetyOk = Date.now(); Store.save(); closeSheet(); then && then(); }; });
  }
  function moodSheet() {
    const cur = Store.state.mood && Store.state.mood.date === Store.today() ? Store.state.mood.id : null;
    sheet(`<h3>Bugün nasıl hissediyorsun?</h3><p class="sub">Seçimine göre sana uygun ses profillerini önereceğiz.</p>
      <div class="mood-grid">${D.MOODS.map((m) => `<button class="mood ${cur === m.id ? 'on' : ''}" data-act="mood" data-id="${m.id}">${ic(m.icon)}${esc(m.label)}</button>`).join('')}</div>
      <button class="btn ghost block" data-act="closeSheet" style="margin-top:12px">Şimdi değil</button>`);
  }
  function moodResult(id) {
    const m = D.MOODS.find((x) => x.id === id); Store.set('mood', { id, date: Store.today() });
    const recs = App.recommend(m.recs), qid = q(recs.map((r) => 'p:' + r));
    sheet(`<h3>${esc(m.label)}</h3><p class="sub">Sana özel öneriler${Object.keys(Store.state.stats.cats).length ? ' (dinleme alışkanlıklarına göre sıralandı)' : ''}:</p>
      <div class="list">${recs.map((r) => row('p:' + r, qid, { noFav: true })).join('')}</div>
      <button class="btn pri block" data-go="${m.go}" data-act="closeSheet" style="margin-top:14px">Bu kategoriye git</button>`);
    if (App.page && App.page.name === 'home') App.render();
  }

  /* ---------- Yapay zekâ (isteğe bağlı, kullanıcının kendi anahtarı) ---------- */
  const AI_KEY = 'frequency.ai';
  const AI = {
    get() { try { return Object.assign({ gemini: '', model: 'gemini-3-flash-preview', pollinations: '' }, JSON.parse(localStorage.getItem(AI_KEY) || '{}')); } catch (e) { return { gemini: '', model: 'gemini-3-flash-preview', pollinations: '' }; } },
    set(o) { localStorage.setItem(AI_KEY, JSON.stringify(Object.assign(AI.get(), o))); },
    has() { return !!AI.get().gemini; },
    async call(prompt, json) {
      const c = AI.get(); if (!c.gemini) throw new Error('Gemini API anahtarı girilmemiş (Profil › Yapay zekâ).');
      const models = [c.model || 'gemini-3-flash-preview', 'gemini-2.5-flash'].filter((v, i, a) => a.indexOf(v) === i);
      let last;
      for (const model of models) {
        const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', {
          method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': c.gemini },
          body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: Object.assign({ temperature: 0.8 }, json ? { responseMimeType: 'application/json' } : {}) })
        });
        if (r.ok) { const j = await r.json(); const t = (((j.candidates || [])[0] || {}).content || {}).parts; return (t || []).map((p) => p.text || '').join(''); }
        last = r.status + ' ' + ((await r.json().catch(() => ({}))).error || {}).message;
        if (r.status !== 404 && r.status !== 400) break;
      }
      throw new Error('Gemini hatası: ' + last);
    },
    async mix(desc) {
      const ids = D.SOUNDS.map((s) => s.id + ' (' + s.name + ')').join(', ');
      const txt = await AI.call(`Sen FREQUENCY adlı rahatlama/odak ses uygulamasının ses tasarımcısısın. Kullanıcının isteği: "${desc}".
Yalnızca şu ses kimliklerini kullanabilirsin: ${ids}.
2-5 katmanlı bir karışım tasarla. İsteğe bağlı olarak 1 adet saf ton (hz 100-1000) veya 1 adet binaural (base 100-300, beat 1-40) ekleyebilirsin; bunların seviyesi 0.12'yi geçmesin. Ses katmanı seviyeleri 0.1-0.7 arası olsun.
Sağlık, tedavi, şifa veya kesin etki iddiası KULLANMA. Türkçe kısa bir isim ve tek cümlelik açıklama yaz.
Sadece şu JSON'u döndür: {"name":"...","desc":"...","layers":[{"id":"rain-light","vol":0.5}],"tone":null,"binaural":null}
tone örneği {"hz":432,"vol":0.08}; binaural örneği {"base":200,"beat":6,"vol":0.1}.`, true);
      let o; try { o = JSON.parse(txt.replace(/^```json|```$/g, '').trim()); } catch (e) { throw new Error('Yapay zekâ yanıtı okunamadı.'); }
      const layers = (o.layers || []).filter((l) => D.SOUND_MAP[l.id]).slice(0, 6).map((l) => ({ type: 'sound', id: l.id, vol: Math.max(0.05, Math.min(0.8, +l.vol || 0.4)) }));
      if (o.tone && o.tone.hz >= 20 && o.tone.hz <= 2000) layers.push({ type: 'tone', hz: Math.round(o.tone.hz), wave: 'sine', vol: Math.min(0.12, +o.tone.vol || 0.08) });
      if (o.binaural && o.binaural.base >= 60 && o.binaural.beat > 0 && o.binaural.beat <= 45) layers.push({ type: 'binaural', left: Math.round(o.binaural.base), right: Math.round(o.binaural.base) + Math.round(o.binaural.beat * 10) / 10, vol: Math.min(0.12, +o.binaural.vol || 0.1) });
      if (!layers.length) throw new Error('Uygun katman üretilemedi, farklı bir tarif dene.');
      return { name: String(o.name || 'Yapay zekâ karışımı').slice(0, 40), desc: String(o.desc || '').slice(0, 140), layers };
    },
    coverUrl(name, desc) {
      const c = AI.get(), prompt = encodeURIComponent((desc || name) + ', ' + name + ', realistic professional photograph, natural light, fine detail, no text, no people'), seed = hash(name) % 100000;
      return c.pollinations ? 'https://gen.pollinations.ai/image/' + prompt + '?model=flux&width=512&height=512&nologo=true&seed=' + seed + '&key=' + encodeURIComponent(c.pollinations)
        : 'https://image.pollinations.ai/prompt/' + prompt + '?width=512&height=512&nologo=true&seed=' + seed;
    }
  };
  function aiMixSheet() {
    if (!AI.has()) {
      sheet(`<h3>Yapay zekâ ile karışım</h3><p class="sub">Bu özellik isteğe bağlıdır ve kendi Gemini API anahtarınla çalışır. Anahtarı Profil › Yapay zekâ bölümünden ekleyebilirsin. Anahtar yalnızca bu cihazda saklanır.</p><button class="btn pri block" data-go="#/profile/ai" data-act="closeSheet">Anahtarı ekle</button>`);
      return;
    }
    sheet(`<h3>Yapay zekâ ile karışım</h3><p class="sub">Nasıl bir ortam istediğini yaz; uygulamadaki seslerden bir karışım tasarlansın.</p>
      <textarea class="field" id="aiDesc" rows="3" style="height:auto;padding:12px 14px" placeholder="Örn. dağ evinde yağmurlu bir akşam, şöminenin yanında kitap okuyorum"></textarea>
      <button class="btn pri block" id="aiGo" style="margin-top:12px">${ic('sparkle')} Karışımı oluştur</button><div id="aiOut" style="margin-top:12px"></div>`, (s) => {
      $('#aiGo', s).onclick = async () => {
        const d = $('#aiDesc', s).value.trim(); if (!d) return; const b = $('#aiGo', s); b.disabled = true; b.innerHTML = 'Tasarlanıyor…';
        try {
          const m = await AI.mix(d); closeSheet();
          const item = { ref: 'mix:ai', kind: 'mix', title: m.name, sub: m.desc || 'Yapay zekâ karışımı', icon: 'sparkle', colors: ['#6d28d9', '#0891b2'], layers: m.layers, cat: 'mix', headphones: m.layers.some((l) => l.type === 'binaural') };
          needHeadphones(item, () => { Engine.play(item); toast('“' + esc(m.name) + '” çalıyor. Beğendiysen kaydedebilirsin.', 'ok', 4200); openPlayer(); });
        } catch (e) { $('#aiOut', s).innerHTML = `<div class="note warn">${ic('alert')}<span>${esc(e.message)}</span></div>`; b.disabled = false; b.innerHTML = ic('sparkle') + ' Tekrar dene'; }
      };
    });
  }

  /* ---------- Karışım kaydetme ---------- */
  function saveCurrentMix() {
    const s = Engine.session; if (!s || !Engine.layers.size) { toast('Kaydedilecek katman yok.', 'warn'); return; }
    const existing = s.ref.startsWith('m:') ? Store.getItem('mixes', s.ref.slice(2)) : null;
    prompt2(existing ? 'Karışımı güncelle' : 'Karışımı kaydet', 'Kombinasyonuna bir isim ver. Tüm katmanlar ve seviyeleri kaydedilir.', existing ? existing.name : (s.kind === 'mix' && s.title !== 'Karışımım' ? s.title : s.title + ' (özel)'), async (name) => {
      const layers = Engine.getLayers().map((l) => { const d = Object.assign({}, l.def, { enabled: l.enabled }); delete d.opt; if (d.enabled) delete d.label; return d; });
      const obj = existing ? Object.assign(existing, { name, layers }) : { name, layers, colors: s.colors, desc: layers.length + ' katman · ' + layers.slice(0, 3).map(layerName).join(', ') };
      const m = await Store.put('mixes', obj);
      Engine.session = Object.assign(Engine.session, { ref: 'm:' + m.id, title: name, kind: 'mix', cat: 'mix' }); Engine.emit('session', Engine.session);
      toast('“' + esc(name) + '” kaydedildi. Favoriler › Karışımlarım', 'ok');
      if (plOpen) renderPlayer(); if (App.page && App.page.onEngine) App.page.onEngine('saved');
    });
  }

  /* ---------- Öğe menüsü ---------- */
  function itemMenu(ref) {
    const it = resolve(ref); if (!it) return; const fav = Store.isFav(ref), cols = Store.list('collections');
    sheet(`<div class="row" style="margin-bottom:10px">${cover(it, '', 'width:54px;height:54px;border-radius:14px')}<div><h3 style="margin:0">${esc(it.title)}</h3><small class="dim">${esc(it.sub)}</small></div></div>
      <button class="menu-item" data-act="play" data-ref="${esc(ref)}">${ic('play')} Oynat</button>
      <button class="menu-item" data-act="fav" data-ref="${esc(ref)}" data-close="1">${ic(fav ? 'heartf' : 'heart')} ${fav ? 'Favorilerden çıkar' : 'Favorilere ekle'}</button>
      <button class="menu-item" data-act="addToCol" data-ref="${esc(ref)}">${ic('folder')} Koleksiyona ekle${cols.length ? ' (' + cols.length + ')' : ''}</button>
      <button class="menu-item" data-act="openInMixer" data-ref="${esc(ref)}">${ic('sliders')} Mikserde aç</button>
      ${it.layers.map((l) => `<div class="tag" style="margin:4px 4px 0 0">${esc(l.opt && l.label ? l.label + ' (isteğe bağlı)' : layerName(l))}</div>`).join('')}`);
  }
  function addToColSheet(ref) {
    const cols = Store.list('collections');
    sheet(`<h3>Koleksiyona ekle</h3><p class="sub">Kendi koleksiyonlarını oluştur ve sesleri grupla.</p>
      ${cols.map((c) => `<button class="menu-item" data-act="colAdd" data-col="${c.id}" data-ref="${esc(ref)}">${ic('folder')} ${esc(c.name)} <small class="dim" style="margin-left:auto">${c.items.includes(ref) ? '✓ ekli' : c.items.length + ' öğe'}</small></button>`).join('')}
      <button class="btn pri block" data-act="colNew" data-ref="${esc(ref)}" style="margin-top:12px">${ic('plus')} Yeni koleksiyon</button>`);
  }

  /* ---------- Öneri motoru ---------- */
  function recommend(base) {
    const S = Store.state.stats, catScore = S.cats, hist = new Set(Store.state.history.slice(0, 5).map((h) => h.ref));
    const scored = base.map((id, i) => { const p = D.PRESET_MAP[id]; let sc = 100 - i * 6; if (p) { p.cats.forEach((c) => (sc += Math.min(30, (catScore[c] || 0) / 120))); if (hist.has('p:' + id)) sc -= 8; sc += (S.items['p:' + id] || 0) / 600; } return { id, sc }; });
    return scored.sort((a, b) => b.sc - a.sc).map((x) => x.id);
  }
  function forYou() {
    const S = Store.state.stats, hr = new Date().getHours();
    const topCats = Object.entries(S.cats).sort((a, b) => b[1] - a[1]).map((x) => x[0]).filter((c) => D.CAT_PRESETS[c]);
    let pool = [];
    const timeCat = hr >= 21 || hr < 5 ? 'sleep' : hr < 10 ? 'meditation' : hr < 18 ? 'focus' : 'relax';
    [...topCats.slice(0, 2), timeCat].forEach((c) => (pool = pool.concat(D.CAT_PRESETS[c] || [])));
    if (Store.state.mood && Store.state.mood.date === Store.today()) pool = D.MOODS.find((m) => m.id === Store.state.mood.id).recs.concat(pool);
    const played = new Set(Object.keys(S.items));
    pool = [...new Set(pool)];
    return pool.sort((a, b) => (played.has('p:' + a) ? 1 : 0) - (played.has('p:' + b) ? 1 : 0)).slice(0, 8);
  }

  /* ---------- Yönlendirme ---------- */
  const App = {
    pages: {}, page: null, focus: null,
    $, $$, esc, ic, fmtHz, fmtTime, fmtDur, noteOf, resolve, cover, row, tile, colTile, section, q, qreg, waveSvg, timerBlock, slider, setRangeFill, toast, sheet, closeSheet, prompt2,
    play, togglePlay, isOn, isCur, layerName, layerSub, layerIcon, layerColors, layersHTML, mixBar, bandOf, waveName, recommend, forYou, AI, aiMixSheet, addLayerSheet, refreshLayerLists, refreshStates, setTimer, customTimer, openPlayer, saveCurrentMix, pushNotify, moodSheet, hash, needHeadphones, refreshTimerUI,
    render() {
      const h = location.hash || '#/home', parts = h.slice(2).split('/').map(part => {
        try { return decodeURIComponent(part); } catch { return ''; }
      });
      const name = Object.prototype.hasOwnProperty.call(this.pages, parts[0]) ? parts[0] : 'home';
      const fn = this.pages[name] || this.pages.home;
      if (this.page && this.page.unmount) try { this.page.unmount(); } catch (e) {}
      Viz.clearPage();
      for (const id of Object.keys(qreg)) delete qreg[id];
      const out = fn(parts.slice(1)) || {}; out.name = name; this.page = out;
      const v = $('#view'); v.innerHTML = `<div class="page">${out.html || ''}</div>`; v.scrollTop = 0;
      $$('input[type=range]', v).forEach(setRangeFill);
      if (out.mount) out.mount(v);
      const tabMap = { home: 'home', explore: 'explore', search: 'explore', cat: 'explore', sleep: 'home', nature: 'explore', noise: 'explore', collection: 'explore', focus: 'home', study: 'home', meditation: 'home', breath: 'home', studio: 'studio', freq: 'studio', favorites: 'favorites', mycol: 'favorites', profile: 'profile' };
      $$('#tabbar button').forEach((b) => b.classList.toggle('on', b.dataset.tab === (tabMap[name] || 'home')));
    }
  };
  window.App = App;
  App.recommend = recommend; App.updateMini = updateMini;

  /* ---------- Olay delegasyonu ---------- */
  const actions = {
    play: (el) => { togglePlay(el.dataset.ref, el.dataset.q); if (el.closest('#sheet') && el.classList.contains('menu-item')) closeSheet(); },
    toggle: () => { if (Engine.state === 'stopped' && Engine.session) Engine.resume(); else Engine.toggle(); },
    stop: () => { Engine.stop(); },
    openPlayer: () => openPlayer(),
    closePlayer: () => closePlayer(),
    prev: () => { if (!Engine.prev()) toast('Listede başka öğe yok.'); },
    next: () => { if (!Engine.next()) toast('Listede başka öğe yok.'); },
    repeat: () => { Engine.setRepeat(Engine.repeat === 'loop' ? 'list' : 'loop'); renderPlayer(); toast(Engine.repeat === 'list' ? 'Listede ilerle modu: her ' + Store.prefs().listMinutes + ' dakikada sıradakine geçer.' : 'Sonsuz döngü modu.', 'ok'); },
    vizMode: (el) => { Store.setPref('visual', el.dataset.mode); if (plViz) Viz.setMode(plViz, el.dataset.mode); $$('.vizmodes button').forEach((b) => b.classList.toggle('on', b === el)); },
    fav: (el) => { const on = Store.toggleFav(el.dataset.ref); toast(on ? 'Favorilere eklendi' : 'Favorilerden çıkarıldı', on ? 'ok' : ''); $$(`[data-act="fav"][data-ref="${CSS.escape(el.dataset.ref)}"]`).forEach((b) => { if (b.classList.contains('icon-btn')) { b.classList.toggle('fav-on', on); b.classList.toggle('dim', !on); b.innerHTML = ic(on ? 'heartf' : 'heart'); } else { b.classList.toggle('on', on); b.innerHTML = ic(on ? 'heartf' : 'heart') + (b.classList.contains('menu-item') ? (on ? ' Favorilerden çıkar' : ' Favorilere ekle') : ' Favori'); } }); if (el.dataset.close) closeSheet(); if (App.page && App.page.onFav) App.page.onFav(); },
    itemMenu: (el) => itemMenu(el.dataset.ref),
    addToCol: (el) => addToColSheet(el.dataset.ref),
    colAdd: async (el) => { const c = Store.getItem('collections', el.dataset.col); if (!c) return; if (!c.items.includes(el.dataset.ref)) c.items.push(el.dataset.ref); await Store.put('collections', c); closeSheet(); toast('“' + esc(c.name) + '” koleksiyonuna eklendi', 'ok'); },
    colNew: (el) => { const ref = el.dataset.ref; prompt2('Yeni koleksiyon', 'Koleksiyonuna bir isim ver.', '', async (name) => { await Store.put('collections', { name, items: ref ? [ref] : [] }); toast('Koleksiyon oluşturuldu', 'ok'); if (App.page && App.page.onEngine) App.render(); }); },
    openInMixer: (el) => { closeSheet(); play(el.dataset.ref); location.hash = '#/studio/mixer'; },
    timer: (el) => { if (setTimer(el.dataset.min === 'morning' ? 'morning' : +el.dataset.min, el.dataset.chime)) refreshTimerUI(); },
    timerCustom: (el) => customTimer(el.dataset.chime),
    timerCancel: () => { Engine.clearTimer(true); refreshTimerUI(); toast('Zamanlayıcı iptal edildi'); if (plOpen) renderPlayer(); },
    timerSheet: () => timerSheet(),
    prefFade: (el) => { const on = !Store.prefs().fadeSec; Store.setPref('fadeSec', on ? 120 : 0); el.classList.toggle('on', on); },
    layerToggle: (el) => { Engine.toggleLayer(el.dataset.key); },
    layerRemove: (el) => { Engine.removeLayer(el.dataset.key); },
    addLayerSheet: () => addLayerSheet(),
    sheetAddSound: (el) => { const k = 's:' + el.dataset.id; if (Engine.layers.has(k)) { Engine.removeLayer(k); el.classList.remove('on'); } else { Engine.addLayer({ type: 'sound', id: el.dataset.id, vol: D.SOUND_MAP[el.dataset.id].group === 'noise' ? 0.3 : 0.4 }); el.classList.add('on'); } },
    sheetAddTone: (el) => { const hz = +(el.dataset.hz || ($('#alHz') || {}).value); if (!(hz >= 1 && hz <= 20000)) { toast('1–20.000 Hz arasında bir değer gir.', 'warn'); return; } Engine.addLayer({ type: 'tone', hz, wave: 'sine', vol: 0.1 }); toast(fmtHz(hz) + ' Hz katmanı eklendi', 'ok'); },
    sheetAddBin: (el) => { const b = D.BANDS.find((x) => x.id === el.dataset.band); needHeadphones({ headphones: true }, () => { Engine.addLayer({ type: 'binaural', left: b.base, right: b.base + b.beat, vol: 0.12 }); toast(b.name + ' binaural eklendi', 'ok'); }); },
    saveMix: () => saveCurrentMix(),
    closeSheet: () => closeSheet(),
    notifications: () => notifSheet(),
    askNotif: () => { Notification.requestPermission().then((p) => { toast(p === 'granted' ? 'Bildirim izni verildi' : 'Bildirim izni verilmedi', p === 'granted' ? 'ok' : 'warn'); closeSheet(); }); },
    mood: (el) => moodResult(el.dataset.id),
    moodOpen: () => moodSheet(),
    aiMix: () => aiMixSheet()
  };
  App.actions = actions;
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-act]'), g = e.target.closest('[data-go]');
    if (a && !a.disabled && actions[a.dataset.act]) { e.preventDefault(); try { actions[a.dataset.act](a, e); } catch (err) { console.error(err); toast('Bir hata oluştu: ' + esc(err.message), 'warn'); } }
    if (g) { e.preventDefault(); const to = g.dataset.go; if (plOpen && a && a.dataset.act === 'closePlayer') setTimeout(() => (location.hash = to), 60); else if (location.hash === to) App.render(); else location.hash = to; }
  });
  const inputs = {
    volume: (el) => { const v = el.value / 100; Engine.setVolume(v); Store.setPref('volume', v); if (v > 0.8 && !App._volWarned) { App._volWarned = true; toast('Yüksek ses seviyesi. Uzun süre bu seviyede dinlemek işitmene zarar verebilir.', 'warn', 5000); } },
    layerVol: (el) => { Engine.setLayerVol(el.dataset.key, el.value / 100); const p = el.parentElement.querySelector('.pct'); if (p) p.textContent = '%' + el.value; $$('[data-mixbar]').forEach((m) => (m.innerHTML = mixBar())); }
  };
  App.inputs = inputs;
  document.addEventListener('input', (e) => { const el = e.target; if (el.type === 'range') setRangeFill(el); const n = el.dataset && el.dataset.in; if (n && inputs[n]) inputs[n](el, e); });
  document.addEventListener('change', (e) => { const el = e.target; if (el.dataset && el.dataset.in === 'layerVol') refreshLayerLists(); });

  /* ---------- Motor olayları ---------- */
  Engine.on((type, data) => {
    if (type === 'state' || type === 'session') {
      updateMini(); refreshStates(); if (plOpen) { if (Engine.state === 'stopped') closePlayer(); else if (type === 'session') renderPlayer(); else { const c = $('#player .pl-art .cover'); if (c) c.classList.toggle('paused', Engine.state !== 'playing'); } }
      if (type === 'state' && Engine.state === 'stopped') refreshTimerUI();
    }
    if (type === 'layers') { refreshLayerLists(); miniSub(); }
    if (type === 'tick') { $$('[data-timer-live]').forEach((b) => (b.textContent = fmtTime(data.remaining))); miniSub(); }
    if (type === 'timer') refreshTimerUI();
    if (type === 'timerdone') { toast('Zamanlayıcı tamamlandı, ses durduruldu.', 'ok', 5000); pushNotify('Zamanlayıcı tamamlandı', 'Ses ' + new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) + ' itibarıyla kademeli olarak durduruldu.', 'timer'); if (navigator.vibrate) navigator.vibrate(120); }
    if (type === 'queue') { play(data, null, { keepQueue: true }); }
    if (type === 'error') toast(esc(data), 'warn');
    if (App.page && App.page.onEngine) try { App.page.onEngine(type, data); } catch (e) { console.error(e); }
  });
  // Pause aninda kapak dönmesini durdur
  const st = document.createElement('style'); st.textContent = '.cover.spin.paused,.cover.spin.paused .cv-img{animation-play-state:paused}'; document.head.appendChild(st);

  /* ---------- İstatistik ve son oturum ---------- */
  let lastTick = Date.now();
  setInterval(() => {
    const now = Date.now(), dt = Math.min(60000, now - lastTick); lastTick = now;
    if (Engine.state === 'playing' && Engine.session && Engine.layers.size) { Store.track(dt / 1000, Engine.session, Engine.getLayers()); App.refreshJournal?.(); Store.setLast(Engine.session, Engine.getLayers()); }
  }, 5000);

  /* ---------- Açılış ---------- */
  window.addEventListener('hashchange', () => { if (plOpen) closePlayer(true); closeSheetIfOpen(); App.render(); });
  function closeSheetIfOpen() { if (!$('#sheetWrap').hidden) closeSheet(); }
  window.addEventListener('popstate', () => { if (plOpen) closePlayer(true); });

  async function boot() {
    await Store.ready.catch(() => {});
    const p = Store.prefs(); Engine.volume = p.volume; Engine.maxVolume = p.maxVolume;
    const prof = Store.state.profile; $('#topAvatar').textContent = (prof.name || 'M').trim().charAt(0).toLocaleUpperCase('tr-TR');
    // Günlük bildirim
    const td = Store.today();
    if (Store.state.flags.daily !== td) {
      const dayN = Math.floor(Date.now() / 864e5), so = D.SOLF[dayN % D.SOLF.length], mx = D.PRESET_MAP[D.DAILY_MIXES[dayN % D.DAILY_MIXES.length]];
      Store.notify('Günün frekansı: ' + so.hz + ' Hz', so.name + ' · ' + so.desc, 'sine');
      Store.notify('Günün ses kombinasyonu', mx.name + ' – ' + mx.desc, 'sparkle');
      Store.state.flags.daily = td; Store.save();
    }
    updateBadge();
    if (!location.hash) history.replaceState(null, '', '#/home');
    App.render(); updateMini();
    const sp = $('#splash'); let gone = false;
    const hide = () => {
      if (gone) return; gone = true; sp.classList.add('out'); setTimeout(() => sp.remove(), 800);
      const ask = () => { if (Store.prefs().askMood && !(Store.state.mood && Store.state.mood.date === td)) setTimeout(moodSheet, 350); };
      if (!Store.state.flags.safetyOk) setTimeout(() => safetySheet(ask), 400); else ask();
    };
    sp.addEventListener('click', hide); setTimeout(hide, 2700);
    if ('serviceWorker' in navigator && window.isSecureContext && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 0));
})();
