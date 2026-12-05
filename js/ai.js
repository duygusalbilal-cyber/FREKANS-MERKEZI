/* FREQUENCY — Yapay zekâ entegrasyonları (kullanıcının kendi anahtarlarıyla, isteğe bağlı)
 *  1) Covers: Pollinations ile kapak görselleri, Cache Storage'da kalıcı önbellek
 *  2) Guide: Gemini ile Türkçe meditasyon metni + Gemini TTS ile sesli anlatım
 */
(function () {
  'use strict';
  const D = window.FREQ_DATA, A = window.App;
  const STYLE = 'dreamy night atmosphere, glowing purple and turquoise light, moonlight, cinematic, serene, ultra detailed digital painting, soft focus, no text, no letters, no watermark, no people';
  const CAT_ART = {
    sleep: 'full moon over a calm lake at night, stars', relax: 'lotus flower floating on a glowing lake', stress: 'calm green leaves with dew drops at dawn',
    focus: 'minimal desk with warm lamp, rain outside window', study: 'open books and a glowing lamp in a quiet library', meditation: 'zen stones and lotus in moonlight',
    energy: 'sunrise over mountains with vibrant sky', mind: 'clouds and soft aurora, dreamy', nature: 'magical forest with river and fireflies',
    white: 'abstract white light particles', pink: 'abstract pink violet light waves', brown: 'abstract amber brown smoke waves'
  };
  const GRP_ART = { rain: 'rain at night', water: 'ocean waves under moonlight', forest: 'enchanted forest', other: 'cozy fireplace and snowy window', music: 'glowing piano and aurora', noise: 'abstract light particles' };
  const BIN_ART = 'two glowing sound waves merging between headphones in cosmic space';
  const TONE_ART = 'glowing sine wave of light above a calm lake, sacred geometry';
  const THEMES = [
    { id: 'sleep', name: 'Uyku öncesi gevşeme', art: 'person-free bedroom window with moon and stars, soft blankets' },
    { id: 'breath', name: 'Nefes farkındalığı', art: 'mist rising over calm water at dawn' },
    { id: 'body', name: 'Beden taraması', art: 'soft golden light flowing over a quiet meadow' },
    { id: 'stress', name: 'Stres ve kaygıyı bırakma', art: 'storm clouds parting to reveal stars' },
    { id: 'morning', name: 'Sabah niyeti', art: 'sunrise over misty mountains' },
    { id: 'gratitude', name: 'Şükür ve huzur', art: 'warm candle light and lotus' },
    { id: 'focus', name: 'Odak için kısa mola', art: 'single glowing light point in calm darkness' }
  ];

  function artFor(key) {
    const [t, id] = [key.slice(0, key.indexOf(':') < 0 ? key.length : key.indexOf(':')), key.slice(key.indexOf(':') + 1)];
    if (key === 'tone') return TONE_ART;
    if (t === 's') return (D.SOUND_MAP[id] || {}).art || id;
    if (t === 'p') { const p = D.PRESET_MAP[id]; if (!p) return id; const arts = p.layers.filter((l) => l.type === 'sound' && !l.opt).slice(0, 2).map((l) => (D.SOUND_MAP[l.id] || {}).art).filter(Boolean); if (p.layers.some((l) => l.type === 'binaural' && !l.opt)) arts.push(BIN_ART); if (p.hz) arts.push('subtle glowing sine wave'); return arts.join(', ') || TONE_ART; }
    if (t === 'c') { const c = D.COL_MAP[id]; if (!c) return id; const first = c.items[0]; return first.startsWith('f:') ? TONE_ART + ', ' + c.name : artFor(first.startsWith('s:') ? first : first); }
    if (t === 'cat') return CAT_ART[id] || id;
    if (t === 'grp') return GRP_ART[id] || id;
    if (t === 'f') return TONE_ART + ', number ' + id + ' as glowing rings';
    if (t === 'bin') return BIN_ART;
    if (t === 'vt') return (THEMES.find((x) => x.id === id) || {}).art || 'meditation';
    return key;
  }

  // Aynı sahneyi paylaşan öğeler tek görsel kullanır (daha az istek, daha hızlı)
  function canon(k) {
    if (!k) return k; const i = k.indexOf(':'), t = i < 0 ? k : k.slice(0, i), id = k.slice(i + 1);
    if (t === 'p') { const p = D.PRESET_MAP[id]; if (!p) return k; const l = p.layers.find((x) => x.type === 'sound' && !x.opt); if (l) return 's:' + l.id; return p.layers.some((x) => x.type === 'binaural') ? 'bin:x' : 'tone'; }
    if (t === 'c') { const c = D.COL_MAP[id]; return c ? (c.items[0].startsWith('f:') ? 'tone' : canon(c.items[0])) : k; }
    if (t === 'f') return 'tone';
    if (t === 'bin') return 'bin:x';
    if (t === 'cat' && ['white', 'pink', 'brown'].includes(id)) return 's:' + id;
    if (t === 'grp') return { rain: 's:rain-light', water: 's:ocean', forest: 's:forest', other: 's:fireplace', music: 's:pad', noise: 's:pink' }[id] || k;
    return k;
  }
  /* ================= KAPAKLAR ================= */
  const CACHE = 'frequency-covers-v1';
  const Covers = {
    mem: new Map(), queue: [], queued: new Set(), active: 0, failed: new Set(), io: null, count: 0,
    enabled() { return Store.prefs().aiCovers !== false; },
    get(k) { return this.mem.get(canon(k)) || null; },
    canon, mode: null, warned: false,
    urls(k) {
      const key = A.AI.get().pollinations, prompt = encodeURIComponent(artFor(k) + ', ' + STYLE), seed = A.hash(k) % 1000000, q = `model=zimage&width=512&height=512&seed=${seed}&nologo=true`;
      const legacy = { u: `https://image.pollinations.ai/prompt/${prompt}?width=512&height=512&seed=${seed}&nologo=true`, m: 'legacy' };
      if (!key) return [legacy];
      const list = [{ u: `https://gen.pollinations.ai/image/${prompt}?${q}`, h: { Authorization: 'Bearer ' + key }, m: 'header' }, { u: `https://gen.pollinations.ai/image/${prompt}?${q}&key=${encodeURIComponent(key)}`, m: 'param' }, legacy];
      if (this.mode === 'legacy') return [legacy];
      return this.mode ? list.filter((x) => x.m === this.mode).concat(list.filter((x) => x.m !== this.mode)) : list;
    },
    url(k) { return this.urls(k)[0].u; },
    stats: { ok: 0, fail: 0, last: '' },
    async boot() {
      if (!('caches' in window)) return;
      try {
        const c = await caches.open(CACHE), keys = await c.keys();
        this.count = keys.length;
        // Görünür olanlar istendikçe önbellekten anında yüklenir
      } catch (e) {}
    },
    scan(root) {
      if (!this.enabled()) return;
      const els = (root || document).querySelectorAll('[data-ck]');
      if (!this.io && 'IntersectionObserver' in window) this.io = new IntersectionObserver((ents) => ents.forEach((e) => { if (e.isIntersecting) { this.io.unobserve(e.target); this.request(canon(e.target.dataset.ck)); } }), { rootMargin: '250px' });
      els.forEach((el) => { const k = canon(el.dataset.ck); if (this.mem.has(k)) this.paint(el, this.mem.get(k)); else if (this.io) this.io.observe(el); else this.request(k); });
    },
    request(k) { if (!k || this.mem.has(k) || this.queued.has(k) || this.failed.has(k)) return; this.queued.add(k); this.queue.push(k); this.els(k).forEach((el) => el.classList.add('loading-img')); this.pump(); },
    els(k) { return [...document.querySelectorAll('[data-ck]')].filter((el) => canon(el.dataset.ck) === k); },
    pump() {
      const conc = A.AI.get().pollinations ? 3 : 1;
      while (this.active < conc && this.queue.length) {
        const k = this.queue.shift(); this.active++;
        this.load(k).catch(() => { this.failed.add(k); this.els(k).forEach((el) => el.classList.remove('loading-img')); }).finally(() => { this.active--; this.queued.delete(k); setTimeout(() => this.pump(), A.AI.get().pollinations ? 50 : 1500); });
      }
    },
    async load(k) {
      const ck = 'https://frequency.local/cover/' + encodeURIComponent(k);
      let c = null; try { c = await caches.open(CACHE); } catch (e) {}
      if (c) { try { const hit = await c.match(ck); if (hit) { this.set(k, URL.createObjectURL(await hit.blob())); return; } } catch (e) {} }
      const img = (u) => new Promise((res, rej) => { const im = new Image(); const t = setTimeout(() => rej(new Error('zaman aşımı')), 120000); im.onload = () => { clearTimeout(t); im.naturalWidth > 16 ? res() : rej(new Error('boş görsel')); }; im.onerror = () => { clearTimeout(t); rej(new Error('görsel yüklenemedi')); }; im.src = u; });
      let lastErr = null;
      for (const o of this.urls(k)) {
        const host = o.m === 'legacy' ? 'anahtarsız' : 'anahtarlı';
        try {
          const r = await fetch(o.u, { mode: 'cors', headers: o.h || {} });
          if (!r.ok) { let m = ''; try { m = (await r.text()).replace(/<[^>]+>/g, '').slice(0, 100); } catch (e) {} throw Object.assign(new Error(host + ' HTTP ' + r.status + (m ? ' – ' + m : '')), { http: r.status }); }
          const b = await r.blob(); if (!/^image\//.test(b.type) || b.size < 1500) throw Object.assign(new Error(host + ': görsel yerine ' + (b.type || 'boş yanıt')), { http: 1 });
          if (c) c.put(ck, new Response(b, { headers: { 'Content-Type': b.type } })).then(() => this.count++).catch(() => {});
          this.mode = o.m; if (o.m === 'legacy') this.legacy = true;
          this.set(k, URL.createObjectURL(b)); this.stats.ok++; return;
        } catch (e) {
          lastErr = e;
          if (o.m !== 'legacy' && e.http) { if (e.http === 402 || e.http === 401 || e.http === 403) this.mode = 'legacy'; if (!this.warned && A.AI.get().pollinations) { this.warned = true; A.toast(e.http === 402 ? 'Pollinations hesabında görsel üretmek için yeterli bakiye (pollen) yok. Anahtarsız ücretsiz modda devam ediliyor.' : 'Pollinations anahtarı kabul edilmedi (HTTP ' + e.http + '). Anahtarsız devam ediliyor.', 'warn', 6000); } }
          if (e.http) continue;
          if (o.h) continue; // başlıklı istek CORS'a takıldıysa ?key= biçimini dene
          try { await img(o.u); this.mode = o.m; this.set(k, o.u); this.stats.ok++; return; } catch (e2) { lastErr = new Error(host + ': ' + e2.message); }
        }
      }
      this.stats.fail++; this.stats.last = lastErr ? lastErr.message : 'bilinmeyen hata';
      setTimeout(() => { this.failed.delete(k); this.els(k).forEach((el) => { if (this.io) this.io.observe(el); }); }, 45000); // 1,5 dk sonra yeniden denenebilir
      throw lastErr || new Error('yüklenemedi');
    },
    async test() {
      const k = 'cat:sleep'; this.mem.delete(k); this.mode = null; this.failed.delete(k);
      try { const c = await caches.open(CACHE); await c.delete('https://frequency.local/cover/' + encodeURIComponent(k)); } catch (e) {}
      const t0 = Date.now(); await this.load(k); return Math.round((Date.now() - t0) / 1000) + ' sn · yöntem: ' + ({ header: 'anahtar (başlık)', param: 'anahtar (adres)', legacy: 'anahtarsız' }[this.mode] || '?');
    },
    set(k, url) { this.mem.set(k, url); this.els(k).forEach((el) => this.paint(el, url)); const m = document.getElementById('miniCover'); if (m && canon(m.dataset.mini) === k && window.Engine && Engine.session) A.updateMini(); },
    paint(el, url) {
      el.classList.remove('loading-img'); let i = el.querySelector(':scope > .cv-img');
      if (!i) { i = document.createElement('i'); i.className = 'cv-img'; el.prepend(i); }
      if (!i.style.backgroundImage) { const im = new Image(); im.onload = () => { i.style.backgroundImage = `url('${url}')`; el.classList.add('has-img'); }; im.src = url; } else el.classList.add('has-img');
    },
    async clear() { this.mem.clear(); this.failed.clear(); this.count = 0; try { await caches.delete(CACHE); } catch (e) {} },
    prefetchAll(progress) {
      const keys = [...new Set([...D.CATS.map((c) => 'cat:' + c.id), ...D.SOUNDS.map((s) => 's:' + s.id), ...D.PRESETS.map((p) => 'p:' + p.id), ...THEMES.map((t) => 'vt:' + t.id), 'tone', 'bin:x'].map(canon))];
      keys.forEach((k) => this.request(k));
      const total = keys.length, iv = setInterval(() => { const done = keys.filter((k) => this.mem.has(k) || this.failed.has(k)).length; progress && progress(done, total); if (done >= total) clearInterval(iv); }, 1000);
      return total;
    }
  };
  window.Covers = Covers;
  Covers.boot();

  /* ================= GEMINI SESLİ REHBERLİ MEDİTASYON ================= */
  const VOICES = [{ id: 'Kore', n: 'Kore · sakin, kadın' }, { id: 'Aoede', n: 'Aoede · yumuşak, kadın' }, { id: 'Charon', n: 'Charon · derin, erkek' }, { id: 'Orus', n: 'Orus · sıcak, erkek' }];
  const BGS = [{ id: 'rain', n: 'Hafif yağmur', l: [{ type: 'sound', id: 'rain-light', vol: 0.32 }] }, { id: 'ocean', n: 'Okyanus', l: [{ type: 'sound', id: 'ocean', vol: 0.3 }] }, { id: 'bowls', n: 'Çanaklar', l: [{ type: 'sound', id: 'bowls', vol: 0.25 }, { type: 'sound', id: 'drone', vol: 0.12 }] }, { id: 'forest', n: 'Orman', l: [{ type: 'sound', id: 'forest', vol: 0.28 }] }, { id: 'fire', n: 'Şömine', l: [{ type: 'sound', id: 'fireplace', vol: 0.3 }] }, { id: 'none', n: 'Sessiz', l: [] }];
  const voiceBufs = new Map();

  async function geminiTTS(text, voice) {
    const c = A.AI.get(); if (!c.gemini) throw new Error('Gemini API anahtarı girilmemiş.');
    const models = ['gemini-2.5-flash-preview-tts', 'gemini-2.5-pro-preview-tts']; let last;
    for (const m of models) {
      const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + m + ':generateContent', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': c.gemini },
        body: JSON.stringify({ contents: [{ parts: [{ text: 'Türkçe, çok sakin, yavaş, yumuşak ve sıcak bir meditasyon rehberi sesiyle, acele etmeden oku: ' + text }] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } } } })
      });
      if (r.ok) {
        const j = await r.json(), part = (((j.candidates || [])[0] || {}).content || {}).parts || [], inl = (part.find((p) => p.inlineData) || {}).inlineData;
        if (!inl) throw new Error('Ses verisi alınamadı');
        const rate = +((inl.mimeType || '').match(/rate=(\d+)/) || [0, 24000])[1], bin = atob(inl.data), n = bin.length >> 1, pcm = new Int16Array(n);
        for (let i = 0; i < n; i++) { const lo = bin.charCodeAt(i * 2), hi = bin.charCodeAt(i * 2 + 1); let v = (hi << 8) | lo; if (v >= 32768) v -= 65536; pcm[i] = v; }
        return { pcm, rate };
      }
      last = r.status + ' ' + (((await r.json().catch(() => ({}))).error || {}).message || '');
      if (r.status !== 404 && r.status !== 400) break;
    }
    throw new Error('Gemini ses hatası: ' + last);
  }
  // Bölümleri aralarına sessizlik koyarak birleştir
  function joinPCM(parts, rate, gapSec) {
    const gap = Math.floor(rate * gapSec), lead = Math.floor(rate * 1.5), total = lead + parts.reduce((a, p) => a + p.length + gap, 0), out = new Int16Array(total);
    let o = lead; parts.forEach((p) => { out.set(p, o); o += p.length + gap; }); return out;
  }
  function toBuffer(v) {
    const ctx = Engine.init(), n = v.pcm.length, b = ctx.createBuffer(1, n, v.rate), d = b.getChannelData(0); let s = 0;
    for (let i = 0; i < n; i++) { d[i] = v.pcm[i] / 32768; s += d[i] * d[i]; }
    const rms = Math.sqrt(s / n) || 1e-6, g = Math.min(4, 0.16 / rms); for (let i = 0; i < n; i++) d[i] *= g;
    return b;
  }
  Engine.voiceSource = (id) => { if (voiceBufs.has(id)) return voiceBufs.get(id); const v = Store.getItem('voices', id) || (A._tmpVoice && A._tmpVoice.id === id ? A._tmpVoice : null); if (!v) return null; const b = toBuffer(v); voiceBufs.set(id, b); return b; };
  Engine.on((t, d) => {
    if (t === 'voiceend') { A.toast('Rehberli meditasyon tamamlandı. Arka plan sesi 30 saniyede kısılacak.', 'ok', 5000); Engine.chime(396); if (Engine.layers.size > 1) Engine.setTimer(30000, { fadeSec: 25 }); else setTimeout(() => Engine.stop(), 1500); }
  });

  const G = { theme: 'sleep', mins: 5, voice: 'Kore', bg: 'rain' };
  function guideSheet() {
    if (!A.AI.has()) { A.aiMixSheet(); return; }
    const { esc, ic } = A;
    A.sheet(`<h3>Yapay zekâ rehberli meditasyon</h3><p class="sub">Gemini sana özel bir Türkçe meditasyon metni yazar ve seçtiğin sesle seslendirir. Hazırlanması 30–90 saniye sürebilir; kaydedilir ve tekrar dinlenebilir.</p>
      <div class="lbl">Tema</div><div class="chips">${THEMES.map((t) => `<button class="chip ${G.theme === t.id ? 'on' : ''}" data-gset="theme" data-v="${t.id}">${esc(t.name)}</button>`).join('')}</div>
      <div class="lbl" style="margin-top:14px">Süre</div><div class="chips">${[3, 5, 8].map((m) => `<button class="chip ${G.mins === m ? 'on' : ''}" data-gset="mins" data-v="${m}">${m} dk</button>`).join('')}</div>
      <div class="lbl" style="margin-top:14px">Ses</div><div class="chips">${VOICES.map((v) => `<button class="chip ${G.voice === v.id ? 'on' : ''}" data-gset="voice" data-v="${v.id}">${v.n}</button>`).join('')}</div>
      <div class="lbl" style="margin-top:14px">Arka plan</div><div class="chips">${BGS.map((b) => `<button class="chip ${G.bg === b.id ? 'on' : ''}" data-gset="bg" data-v="${b.id}">${b.n}</button>`).join('')}</div>
      <textarea class="field" id="gNote" rows="2" style="height:auto;padding:10px 14px;margin-top:14px" placeholder="İsteğe bağlı not: ör. yarın sınavım var, sakinleşmek istiyorum"></textarea>
      <button class="btn pri block" id="gGo" style="margin-top:14px">${ic('sparkle')} Oluştur ve dinle</button><div id="gOut" style="margin-top:12px"></div>`, (s) => {
      s.addEventListener('click', (e) => { const b = e.target.closest('[data-gset]'); if (!b) return; const k = b.dataset.gset; G[k] = k === 'mins' ? +b.dataset.v : b.dataset.v; s.querySelectorAll(`[data-gset="${k}"]`).forEach((x) => x.classList.toggle('on', x === b)); });
      s.querySelector('#gGo').onclick = () => build(s);
    });
  }
  async function build(s) {
    const btn = s.querySelector('#gGo'), out = s.querySelector('#gOut'), { ic, esc } = A, th = THEMES.find((t) => t.id === G.theme), note = s.querySelector('#gNote').value.trim();
    const step = (t) => { out.innerHTML = `<div class="note">${'<span class="voice-wave">' + '<i></i>'.repeat(5) + '</span>'}<span>${t}</span></div>`; };
    btn.disabled = true;
    try {
      step('Meditasyon metni yazılıyor…');
      const words = { 3: 260, 5: 420, 8: 650 }[G.mins];
      const txt = await A.AI.call(`"${th.name}" temalı, yaklaşık ${words} kelimelik, Türkçe, sıcak ve sade bir rehberli meditasyon metni yaz.${note ? ' Kullanıcının notu: "' + note.slice(0, 200) + '".' : ''}
Kurallar: İkinci tekil şahıs ("sen") kullan. Kısa cümleler. Metni 6–9 bölüme ayır; her bölüm 2-4 cümle olsun ve bölümleri yalnızca "###" satırıyla ayır. Başlık, emoji, markdown, köşeli parantez veya sahne yönergesi yazma. Tıbbi iddia, tedavi veya kesin sonuç vaadi kullanma. Son bölüm kullanıcıyı nazikçe şimdiki ana veya uykuya bıraksın.`);
      const parts = txt.replace(/\*\*/g, '').split(/\n?\s*#{2,}\s*\n?/).map((x) => x.replace(/\s+/g, ' ').trim()).filter((x) => x.length > 8).slice(0, 10);
      if (parts.length < 2) throw new Error('Metin bölümlenemedi, tekrar dene.');
      const pcms = []; let rate = 24000;
      for (let i = 0; i < parts.length; i += 2) {
        step(`Seslendiriliyor… ${Math.min(i + 2, parts.length)}/${parts.length}`);
        const res = await Promise.all(parts.slice(i, i + 2).map((p) => geminiTTS(p, G.voice)));
        res.forEach((r) => { pcms.push(r.pcm); rate = r.rate; });
      }
      const speech = pcms.reduce((a, p) => a + p.length, 0) / rate, gap = Math.max(3, Math.min(14, (G.mins * 60 - speech) / Math.max(1, parts.length)));
      const pcm = joinPCM(pcms, rate, gap), dur = pcm.length / rate;
      const bg = (BGS.find((b) => b.id === G.bg) || BGS[0]).l;
      const name = th.name + ' · ' + new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
      let obj = { name, theme: th.id, voice: G.voice, mins: G.mins, rate, pcm, dur, bg, script: parts.join('\n\n') };
      try { const list = Store.list('voices'); if (list.length >= 6) await Store.remove('voices', list[list.length - 1].id); obj = await Store.put('voices', obj); } catch (e) { obj.id = 'tmp' + Date.now(); A._tmpVoice = obj; }
      A.closeSheet();
      const it = A.resolve('v:' + obj.id) || { ref: 'v:' + obj.id, ck: 'vt:' + th.id, kind: 'voice', title: name, sub: 'Yapay zekâ rehberli meditasyon', icon: 'meditate', colors: ['#6d28d9', '#0e7490'], layers: [{ type: 'voice', id: obj.id, vol: 0.95 }].concat(bg), cat: 'meditation' };
      Engine.play(it); Store.addHistory(it); A.toast('Meditasyon hazır (' + Math.round(dur / 60) + ' dk). Rahatça yerleş…', 'ok', 4500);
      if (A.page && A.page.name === 'meditation') A.render();
    } catch (e) { out.innerHTML = `<div class="note warn">${ic('alert')}<span>${esc(e.message)}</span></div>`; btn.disabled = false; btn.innerHTML = ic('sparkle') + ' Tekrar dene'; }
  }
  A.actions.aiGuide = () => guideSheet();
  A.actions.voiceScript = (el) => { const v = Store.getItem('voices', el.dataset.id); if (!v) return; A.sheet(`<h3>${A.esc(v.name)}</h3><p class="sub">Ses: ${A.esc(v.voice)} · ${Math.round(v.dur / 60)} dk</p><div class="prose" style="white-space:pre-line">${A.esc(v.script)}</div><button class="btn block" data-act="closeSheet" style="margin-top:14px">Kapat</button>`); };
  A.Guide = { THEMES, open: guideSheet };
  A.Covers = Covers;
})();
