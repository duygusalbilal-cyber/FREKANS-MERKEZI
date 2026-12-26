/* FREQUENCY — Yapay zekâ entegrasyonları (kullanıcının kendi anahtarlarıyla, isteğe bağlı)
 * Guide: Gemini ile Türkçe meditasyon metni + Gemini TTS ile sesli anlatım
 */
(function () {
  'use strict';
  const A = window.App;
  const THEMES = [
    { id: 'sleep', name: 'Uyku öncesi gevşeme' },
    { id: 'breath', name: 'Nefes farkındalığı' },
    { id: 'body', name: 'Beden taraması' },
    { id: 'stress', name: 'Stres ve kaygıyı bırakma' },
    { id: 'morning', name: 'Sabah niyeti' },
    { id: 'gratitude', name: 'Şükür ve huzur' },
    { id: 'focus', name: 'Odak için kısa mola' }
  ];

  /* ================= GEMINI SESLİ REHBERLİ MEDİTASYON ================= */
  const VOICES = [{ id: 'Kore', n: 'Kore · sakin, kadın' }, { id: 'Aoede', n: 'Aoede · yumuşak, kadın' }, { id: 'Charon', n: 'Charon · derin, erkek' }, { id: 'Orus', n: 'Orus · sıcak, erkek' }];
  const BGS = [{ id: 'rain', n: 'Sakin yağmur', l: [{ type: 'sound', id: 'rain-calm', vol: 0.32 }] }, { id: 'ocean', n: 'Okyanus', l: [{ type: 'sound', id: 'ocean', vol: 0.3 }] }, { id: 'bowls', n: 'Çanaklar', l: [{ type: 'sound', id: 'bowls', vol: 0.25 }, { type: 'sound', id: 'drone', vol: 0.12 }] }, { id: 'forest', n: 'Orman', l: [{ type: 'sound', id: 'forest', vol: 0.28 }] }, { id: 'fire', n: 'Şömine', l: [{ type: 'sound', id: 'fireplace', vol: 0.3 }] }, { id: 'none', n: 'Sessiz', l: [] }];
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
})();
