/* FREQUENCY — Yavaş yükselen alarm ve uyku günlüğü */
(() => {
  'use strict';
  const { pages, ic, esc, toast, sheet } = App, p2 = (n) => String(n).padStart(2, '0');
  const LS = 'frequency.alarm';
  const SES = { birds: 'Kuş sesleri', 'singing-bowl': 'Çanak', ocean: 'Okyanus', 'wind-chimes': 'Rüzgâr çanı', stream: 'Dere' };
  let A = { on: 0, at: 0, time: '07:00', sound: 'birds', ramp: 5 };
  try { A = Object.assign(A, JSON.parse(localStorage.getItem(LS) || '{}')); } catch (e) {}
  const put = () => { try { localStorage.setItem(LS, JSON.stringify(A)); } catch (e) {} };
  const S = () => Store.state.sleep || {};
  let el = null, bed = null, iv = 0, wake = null, t0 = 0, night = null;

  /* ---------- Alarm ---------- */
  const sonraki = (t) => { const [h, m] = t.split(':'), d = new Date(); d.setHours(+h, +m, 0, 0); if (d <= new Date()) d.setDate(d.getDate() + 1); return d.getTime(); };
  const kalan = () => { const m = Math.max(0, Math.round((A.at - Date.now()) / 6e4)); return (m >= 60 ? Math.floor(m / 60) + ' sa ' : '') + (m % 60) + ' dk'; };
  function ac() { // dokunma anında çağrılır: iOS sesi yalnızca böyle açar
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    if (!bed) { bed = new Audio(Engine._silentWav()); bed.loop = true; bed.setAttribute('playsinline', ''); }
    bed.volume = 0.01; bed.play().catch(() => {});
    if (!el) { el = new Audio(); el.loop = true; el.setAttribute('playsinline', ''); }
    el.src = 'sounds/' + A.sound + '.mp3'; el.muted = true;
    el.play().then(() => { if (!t0) { el.pause(); el.currentTime = 0; } el.muted = false; }).catch(() => { el.muted = false; });
    ses();
  }
  /* iPhone <audio>.volume değerini yok sayar; yükselme Web Audio kazancıyla yapılır */
  let g = null;
  function ses() {
    if (g) return; try { Engine.init(); const c = Engine.ctx; g = c.createGain(); g.gain.value = 0; c.createMediaElementSource(el).connect(g); g.connect(c.destination); } catch (e) { g = null; }
  }
  function kur() { A.at = sonraki(A.time); A.on = 1; A.set = Date.now(); put(); ac(); bekle(); toast('Alarm ' + A.time + ' için kuruldu · ' + kalan(), 'ok'); }
  function kapat() { A.on = 0; put(); clearInterval(iv); iv = 0; if (bed) bed.pause(); sus(); }
  const sus = () => { t0 = 0; if (el) el.pause(); if (g) { g.gain.cancelScheduledValues(0); g.gain.value = 0; } };
  function bekle() { clearInterval(iv); iv = setInterval(tik, 1000); }
  function tik() {
    if (A.on && !t0 && Date.now() >= A.at) { if (Date.now() - A.at > 36e5) { kapat(); ciz(); return; } cal(); }
    ciz();
  }
  function cal() {
    t0 = Date.now(); if (Engine.state === 'playing') Engine.stop();
    if (!el) ac();
    const c = Engine.ctx, sn = Math.max(5, A.ramp * 60);
    if (c && c.state !== 'running') c.resume();
    if (g) { g.gain.cancelScheduledValues(c.currentTime); g.gain.setValueAtTime(0.03, c.currentTime); g.gain.exponentialRampToValueAtTime(1, c.currentTime + sn); }
    el.muted = false; el.play().catch(() => {});
    gece(); if (navigator.vibrate) setTimeout(() => t0 && navigator.vibrate([400, 300, 400]), sn * 500);
  }
  function ertele() { sus(); A.at = Date.now() + 9 * 6e4; put(); toast('9 dakika ertelendi'); ciz(); }
  function uyandim() {
    const b = A.set, w = Date.now(); kapat(); if (night) night.close();
    if (b && w - b > 2 * 36e5 && w - b < 16 * 36e5) { const d = Store.today(), n = Object.assign({}, S()); if (!n[d]) { n[d] = { b, w, q: 0, n: '' }; Store.set('sleep', n); } }
    location.hash = '#/sleeplog'; toast('Günaydın. Uykunu puanlamak ister misin?', 'ok');
  }

  /* ---------- Gece saati ---------- */
  async function gece() {
    if (!night) {
      night = document.createElement('dialog'); night.className = 'night';
      night.innerHTML = '<time></time><p></p><div class="row"><button class="btn" data-n="snooze">9 dk ertele</button><button class="btn pri" data-n="up">Uyandım</button></div><button class="btn ghost" data-n="close">Ekrana dön</button>';
      document.body.append(night);
      night.onclick = (e) => { const k = e.target.dataset && e.target.dataset.n; if (k === 'snooze') ertele(); if (k === 'up') uyandim(); if (k === 'close') night.close(); };
      night.oncancel = (e) => { if (t0) e.preventDefault(); };
      night.onclose = () => { if (wake) { wake.release().catch(() => {}); wake = null; } };
    }
    if (!night.open) night.showModal(); ciz();
    try { wake = await navigator.wakeLock.request('screen'); } catch (e) {}
  }
  function ciz() {
    if (night && night.open) {
      const d = new Date(); night.querySelector('time').textContent = p2(d.getHours()) + ':' + p2(d.getMinutes()); night.classList.toggle('cal', !!t0);
      night.querySelector('p').textContent = t0 ? 'Günaydın' : A.on ? 'Alarma ' + kalan() : 'Alarm kurulu değil';
      night.querySelector('.row').hidden = !t0; night.querySelector('[data-n=close]').hidden = !!t0;
    }
    const s = document.querySelector('[data-alarm-durum]'); if (s) s.textContent = A.on ? p2(new Date(A.at).getHours()) + ':' + p2(new Date(A.at).getMinutes()) + ' için kurulu · ' + kalan() + ' kaldı' : 'Kurulu değil';
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { tik(); if (night && night.open && !wake) navigator.wakeLock && navigator.wakeLock.request('screen').then((w) => (wake = w)).catch(() => {}); } else wake = null; });

  const header = (t, geri) => `<div class="phead"><button class="back" data-go="${geri}" aria-label="Geri">${ic('back')}</button><h1>${t}</h1></div>`;
  pages.alarm = () => ({
    html: header('Yavaş yükselen alarm', '#/sleep') + `<div class="wrap jr">
      <section class="glass card-pad"><input type="time" id="alT" value="${A.time}" aria-label="Alarm saati"><p data-alarm-durum></p>
        <label>Ses <select id="alS">${Object.entries(SES).map(([k, v]) => `<option value="${k}" ${A.sound === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
        <label>Tam sese ulaşma <select id="alR">${[1, 3, 5, 10, 15].map((n) => `<option value="${n}" ${A.ramp === n ? 'selected' : ''}>${n} dk</option>`).join('')}</select></label>
        <button class="btn pri block" id="alOn"></button><button class="btn block" id="alGece">${ic('moon')} Gece saatini aç</button><button class="btn ghost block" id="alDene">Sesi dene</button></section>
      <div class="note">${ic('info')}<span>Alarm bu sayfa açıkken çalar. En güvenlisi telefonu şarja takıp <b>gece saatini</b> açık bırakmak; o sırada ekran kapanmaz. Kaçırmaman gereken bir sabah için telefonunun kendi alarmını da kur.</span></div>
      <button class="btn block" data-go="#/sleeplog">Uyku günlüğü</button></div>`,
    mount(v) {
      const q = (s) => v.querySelector(s), bt = () => { q('#alOn').textContent = A.on ? 'Alarmı kapat' : 'Alarmı kur'; ciz(); }; let dn = 0;
      const degis = () => { A.time = q('#alT').value || A.time; A.sound = q('#alS').value; A.ramp = +q('#alR').value; put(); if (A.on) kur(); bt(); };
      q('#alT').onchange = q('#alS').onchange = q('#alR').onchange = degis;
      q('#alOn').onclick = () => { if (A.on) kapat(); else { degis(); kur(); } bt(); };
      q('#alGece').onclick = () => { if (!A.on) { degis(); kur(); bt(); } gece(); };
      q('#alDene').onclick = () => { if (dn) { clearTimeout(dn); dn = 0; sus(); q('#alDene').textContent = 'Sesi dene'; return; } ac(); if (g) { g.gain.value = 0.05; g.gain.linearRampToValueAtTime(0.7, Engine.ctx.currentTime + 8); } Engine.ctx && Engine.ctx.resume(); setTimeout(() => { el.muted = false; el.play().catch(() => {}); }, 250); q('#alDene').textContent = 'Durdur'; dn = setTimeout(() => q('#alDene') && q('#alDene').click(), 10000); };
      bt(); this.t = setInterval(ciz, 5000);
    },
    unmount() { clearInterval(this.t); if (!t0 && el && !el.paused) sus(); }
  });

  /* ---------- Uyku günlüğü ---------- */
  const QL = ['', 'Çok kötü', 'Kötü', 'Orta', 'İyi', 'Çok iyi'], sa = (r) => (r.w - r.b) / 36e5;
  const sure = (h) => Math.floor(h + 1e-6) + ' sa ' + Math.round((h % 1) * 60) % 60 + ' dk', hm = (t) => { const d = new Date(t); return p2(d.getHours()) + ':' + p2(d.getMinutes()); };
  pages.sleeplog = () => {
    let gun = Store.today();
    return {
      html: header('Uyku günlüğü', '#/sleep') + `<div class="wrap jr"><section class="glass card-pad"><div id="slOz"></div><div id="slG" class="sl-g"></div></section>
        <section class="glass card-pad"><label>Uyandığın gün <input type="date" id="slD" max="${gun}" value="${gun}"></label><label>Yattım <input type="time" id="slB"></label><label>Kalktım <input type="time" id="slW"></label>
        <div class="sl-q" id="slQ">${[1, 2, 3, 4, 5].map((n) => `<button data-q="${n}">${n}<small>${QL[n]}</small></button>`).join('')}</div>
        <textarea id="slN" maxlength="300" placeholder="Seni ne uyuttu, ne uyandırdı?" aria-label="Not"></textarea><button class="btn pri block" id="slK">Kaydet</button><button class="btn ghost block" id="slS">Bu geceyi sil</button></section>
        <button class="btn block" data-go="#/alarm">Yavaş yükselen alarm</button></div>`,
      mount(v) {
        const q = (s) => v.querySelector(s); let kal = 0;
        const oz = () => {
          const n = S(), g14 = Array.from({ length: 14 }, (_, i) => { const d = new Date(); d.setHours(12); d.setDate(d.getDate() - 13 + i); return Store.today(d); }), r = g14.filter((k) => n[k]).map((k) => n[k]);
          const ort = r.reduce((a, x) => a + sa(x), 0) / (r.length || 1), pu = r.filter((x) => x.q), dk = r.map((x) => { const d = new Date(x.b); return ((d.getHours() + 12) % 24) * 60 + d.getMinutes(); }), oy = dk.reduce((a, b) => a + b, 0) / (dk.length || 1), sp = Math.round(Math.sqrt(dk.reduce((a, b) => a + (b - oy) ** 2, 0) / (dk.length || 1)));
          q('#slOz').innerHTML = r.length ? `<b class="sl-b">${sure(ort)}</b><p>Son 14 günde ${r.length} gecenin ortalaması${pu.length ? ' · puan ' + (pu.reduce((a, x) => a + x.q, 0) / pu.length).toFixed(1).replace('.', ',') : ''}${r.length > 2 ? ' · yatış saatin ortalama ' + sp + ' dk oynuyor' : ''}</p>` : '<b>Henüz kayıt yok</b><p>Aşağıdan dün geceyi ekle. Alarmı buradan kurarsan yatış ve kalkış saatin kendiliğinden yazılır.</p>';
          q('#slG').innerHTML = g14.map((k) => `<button data-g="${k}" class="${k === gun ? 'on' : ''}" aria-label="${k}${n[k] ? ' ' + sure(sa(n[k])) : ' kayıt yok'}"><i class="q${n[k] ? n[k].q : ''}" style="height:${n[k] ? Math.min(100, sa(n[k]) * 10) : 2}%"></i><small>${+k.slice(8)}</small></button>`).join('');
        };
        const yuk = () => { const r = S()[gun]; q('#slD').value = gun; q('#slB').value = r ? hm(r.b) : '23:30'; q('#slW').value = r ? hm(r.w) : '07:30'; kal = r ? r.q : 0; q('#slN').value = r ? r.n : ''; q('#slS').hidden = !r; sec(); oz(); };
        const sec = () => v.querySelectorAll('#slQ button').forEach((b) => b.classList.toggle('on', +b.dataset.q === kal));
        q('#slQ').onclick = (e) => { const b = e.target.closest('[data-q]'); if (b) { kal = +b.dataset.q; sec(); } };
        q('#slG').onclick = (e) => { const b = e.target.closest('[data-g]'); if (b) { gun = b.dataset.g; yuk(); } };
        q('#slD').onchange = (e) => { if (e.target.value) { gun = e.target.value; yuk(); } };
        q('#slK').onclick = () => {
          const w = new Date(gun + 'T' + q('#slW').value), b = new Date(gun + 'T' + q('#slB').value); if (isNaN(w) || isNaN(b)) return toast('Saatleri doldur', 'warn');
          if (b >= w) b.setDate(b.getDate() - 1); if (w - b > 16 * 36e5) return toast('Süre 16 saatten uzun görünüyor, saatleri kontrol et', 'warn');
          Store.set('sleep', Object.assign({}, S(), { [gun]: { b: +b, w: +w, q: kal, n: q('#slN').value.trim() } })); yuk(); toast('Kaydedildi', 'ok');
        };
        q('#slS').onclick = () => { const n = Object.assign({}, S()); delete n[gun]; Store.set('sleep', n); yuk(); };
        yuk();
      }
    };
  };
  /* Uyku merkezine giriş düğmeleri */
  const eski = pages.sleep;
  pages.sleep = () => { const p = eski(); p.html = p.html.replace('<div class="wrap">', `<div class="wrap"><div class="sl-gir"><button data-go="#/alarm">${ic('sun')}<b>Yavaş yükselen alarm</b><small data-alarm-durum></small></button><button data-go="#/sleeplog">${ic('book')}<b>Uyku günlüğü</b><small>${Object.keys(S()).length} gece kayıtlı</small></button></div>`); const m = p.mount; p.mount = function (v) { ciz(); if (m) return m.call(this, v); }; return p; };
  if (A.on) { if (Date.now() - A.at > 36e5) kapat(); else { bekle(); document.addEventListener('pointerdown', () => { if (A.on && !el) ac(); }, { once: true }); } }
})();
