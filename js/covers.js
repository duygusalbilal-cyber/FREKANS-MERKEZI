/* FREQUENCY — Kapak fotoğrafları
 * covers/ içinde 34 fotoğraf var: covers/k/ küçük (400 px), covers/ büyük (800 px). Çevrimiçi hizmet veya anahtar gerekmez.
 * Aşağıdaki tablo hangi kartın hangi fotoğrafı kullandığını söyler.
 * s: ses · p: profil · c: koleksiyon · cat: kategori · f: frekans · bin: binaural · vt: rehberli meditasyon teması · grp: ses grubu
 */
(function () {
  'use strict';
  const PHOTOS = {
    yagmur: 's:rain-calm s:wind-chimes p:s-unwind p:f-library p:br-rain vt:gratitude',
    yaprak: 's:rain-drizzle s:leaves p:r-rain p:e-528 cat:stress',
    gol: 's:rain-light s:forest-night s:temple s:medmusic p:x-pond p:r-medmusic p:x-temple p:w-rain p:hz528-sleep c:c-mind vt:breath',
    saganak: 's:rain-heavy s:cafe p:x-cafe',
    cam: 's:rain-window s:library p:sleep-rain p:f-rain c:c-library cat:study grp:rain',
    cati: 's:rain-roof s:brown p:sleep-brown p:field-cabin c:c-brown cat:brown',
    orman: 's:rain-forest s:wind p:r-forest p:m-nature p:field-dawn c:c-forest grp:forest',
    firtina: 's:rain-thunder p:n-storm',
    simsek: 's:thunder p:e-electro c:c-night-rain cat:energy f:852 bin:Gamma',
    cadir: 's:rain-tent s:campfire p:x-tent',
    semsiye: 's:rain-umbrella p:p-rainy-night p:pk-rain c:c-rainy-night',
    araba: 's:rain-car s:train p:x-train p:f-brown',
    okyanus: 's:ocean s:whale p:sleep-night p:p-ocean-sleep p:r-breath p:m-breath p:w-sea p:pk-ocean p:hz432-ocean c:c-ocean f:174 grp:water',
    sahil: 's:beach s:seagulls s:pink p:sleep-pink p:r-sea p:x-harbour c:c-pink cat:pink f:417 vt:body',
    selale: 's:waterfall s:jungle s:white p:sleep-white p:r-nature p:e-waterfall c:c-white cat:white grp:noise',
    dere: 's:stream s:forest p:r-daily p:x-jungle f:639',
    nehir: 's:river s:birds-far s:wind-open p:f-deep p:z-cloud p:n-river vt:morning',
    pinar: 's:waterflow s:frog p:m-water p:z-pause f:285',
    damla: 's:droplets s:bowls p:m-bowls p:hz432-rain c:c-432 cat:meditation f:432 vt:focus',
    su: 's:underwater s:singing-bowl p:x-deep p:field-bay p:hz528-pad c:c-528 f:528',
    halka: 's:breathwaves s:atmos p:sleep-mind p:r-quiet p:m-silent p:f-white c:c-meditation f:741 tone',
    deniz_gece: 's:sailboat s:piano p:sleep-ocean p:p-deep-rest p:m-evening p:f-pink c:c-solfeggio vt:stress',
    samanyolu: 's:crickets s:night s:pad p:sleep-calm p:s-evening p:m-atmos p:hz432-pad c:c-deep-sleep cat:mind f:963 vt:sleep',
    kus: 's:birds p:m-morning p:e-morning c:c-morning cat:nature',
    baykus: 's:owl p:sleep-forest p:p-forest-night p:field-dusk',
    kedi: 's:cat p:x-cat cat:relax',
    somine: 's:fireplace s:clock p:sleep-fire p:n-camp p:br-fire c:c-fireside f:396 grp:other',
    magara: 's:cave p:z-cave',
    kulube: 's:snowstorm p:z-snow',
    yatak: 's:fan p:sleep-fall cat:sleep bin:Delta',
    klavye: 's:keyboard p:x-desk',
    kulaklik: 's:vinyl s:electronic p:f-electro p:m-theta cat:focus bin:Beta bin:x grp:music',
    kulaklik_gol: 's:drone p:r-piano p:f-piano p:m-piano p:z-alpha bin:Theta',
    kulaklik_tas: 'p:e-beta c:c-focus bin:Alpha'
  };
  const MAP = {};
  for (const [photo, keys] of Object.entries(PHOTOS)) for (const k of keys.split(' ')) MAP[k] = photo;
  const ready = new Set(); // bu oturumda yüklenenler: sayfa yeniden çizilince titremeden görünür

  // Tabloda olmayan anahtar için en yakın fotoğraf
  function photoOf(k) {
    if (!k) return null;
    if (MAP[k]) return MAP[k];
    const t = k.split(':')[0];
    return t === 'f' ? MAP.tone : t === 'bin' ? MAP['bin:x'] : t === 'vt' ? MAP['cat:meditation'] : null;
  }
  const path = (photo, big) => 'covers/' + (big ? '' : 'k/') + photo + '.webp';
  const Covers = {
    enabled: () => Store.prefs().aiCovers !== false,
    get(k, big) { const p = this.enabled() && photoOf(k); return p ? path(p, big) : null; },
    // Karışımın kapağı: en baskın katmanın fotoğrafı
    forLayers(layers) {
      const l = (layers || []).filter((x) => x.enabled !== false).sort((a, b) => (b.type === 'sound') - (a.type === 'sound') || b.vol - a.vol)[0];
      return !l ? null : l.type === 'sound' ? 's:' + l.id : l.type === 'binaural' ? 'bin:x' : 'tone';
    },
    img(k, big) {
      const u = this.get(k, big); if (!u) return '';
      return ready.has(u) ? `<img class="cv-img" src="${u}" alt="" decoding="sync">` : `<img class="cv-img" src="${u}" alt="" loading="lazy" decoding="async">`;
    },
    ready(k, big) { return ready.has(this.get(k, big)); },
    has: (k) => k in MAP,
    files: () => Object.keys(PHOTOS).flatMap((p) => [path(p), path(p, true)]).concat('covers/hero.webp', 'covers/hero-genis.webp')
  };
  document.addEventListener('load', (e) => {
    const i = e.target; if (!i.classList || !i.classList.contains('cv-img')) return;
    ready.add(i.getAttribute('src')); i.parentElement.classList.add('has-img');
  }, true);
  document.addEventListener('error', (e) => { const i = e.target; if (i.classList && i.classList.contains('cv-img')) i.remove(); }, true); // renkli zemin ve simge kalır

  window.Covers = Covers;
  if (window.caches) caches.delete('frequency-covers-v1').catch(() => {}); // eski çevrimiçi üretim önbelleği
})();
