/* FREQUENCY — İçerik verisi: sesler, profiller, kategoriler, koleksiyonlar, Solfeggio ve binaural bilgileri */
(function () {
  'use strict';
  const s = (id, vol, extra) => Object.assign({ type: 'sound', id, vol }, extra || {});
  const tone = (hz, vol, opt, label) => ({ type: 'tone', hz, wave: 'sine', vol, enabled: !opt, opt: !!opt, label: label || hz + ' Hz ton' });
  const bin = (base, beat, vol, opt, label) => ({ type: 'binaural', left: base, right: base + beat, vol, enabled: !opt, opt: !!opt, label: label || 'Binaural ' + beat + ' Hz' });
  const optS = (id, vol, label) => s(id, vol, { enabled: false, opt: true, label });

  const C = {
    rain: ['#1e3a8a', '#0b1027'], water: ['#0e7490', '#0b1a3a'], forest: ['#14532d', '#0b1d1a'], fire: ['#9a3412', '#1c0f1f'],
    night: ['#312e81', '#0b0b25'], noise: ['#475569', '#0f172a'], music: ['#6d28d9', '#1e1b4b'], air: ['#3b82f6', '#111c3a'],
    focus: ['#0891b2', '#172554'], med: ['#7c3aed', '#0e1a3a'], energy: ['#c026d3', '#1e1b4b'], mind: ['#4f46e5', '#0c1530']
  };

  /* ---------- Ses kütüphanesi (hepsi cihazda sentezlenir) ---------- */
  const SOUNDS = [
    { id: 'rain-light', name: 'Hafif yağmur', group: 'rain', icon: 'rain', desc: 'Yumuşak, düzenli çiseleyen yağmur.' },
    { id: 'rain-heavy', name: 'Şiddetli yağmur', group: 'rain', icon: 'rain', desc: 'Yoğun ve dolgun sağanak.' },
    { id: 'rain-window', name: 'Camda yağmur', group: 'rain', icon: 'window', desc: 'İçeriden dinlenen, cama vuran damlalar.' },
    { id: 'rain-roof', name: 'Çatıda yağmur', group: 'rain', icon: 'home', desc: 'Çatıya düşen tok damlalar.' },
    { id: 'rain-forest', name: 'Ormanda yağmur', group: 'rain', icon: 'tree', desc: 'Yapraklara düşen yağmur ve esinti.' },
    { id: 'rain-thunder', name: 'Gök gürültülü yağmur', group: 'rain', icon: 'storm', desc: 'Sağanak ve uzaklarda gürleyen gök.' },
    { id: 'thunder', name: 'Uzak gök gürültüsü', group: 'rain', icon: 'storm', mono: true, desc: 'Ara ara uzaktan gelen gürleme.' },
    { id: 'ocean', name: 'Okyanus dalgaları', group: 'water', icon: 'waves', desc: 'Geniş, yavaş ve derin dalgalar.' },
    { id: 'beach', name: 'Sahil dalgaları', group: 'water', icon: 'waves', desc: 'Kıyıya vuran köpüklü dalgalar.' },
    { id: 'waterfall', name: 'Şelale', group: 'water', icon: 'drop', desc: 'Güçlü ve sürekli su akışı.' },
    { id: 'stream', name: 'Dere', group: 'water', icon: 'drop', desc: 'Taşlar arasından akan berrak dere.' },
    { id: 'river', name: 'Nehir', group: 'water', icon: 'waves', desc: 'Geniş ve derin akan nehir.' },
    { id: 'waterflow', name: 'Hafif su akışı', group: 'water', icon: 'drop', desc: 'Sakin, şırıldayan su.' },
    { id: 'breathwaves', name: 'Nefes dalgaları', group: 'water', icon: 'waves', desc: '10 saniyelik ritimle gelen dalgalar (≈6 nefes/dk).' },
    { id: 'birds', name: 'Kuş sesleri', group: 'forest', icon: 'bird', desc: 'Sabah cıvıltıları ve ötüşler.' },
    { id: 'birds-far', name: 'Uzak kuş sesleri', group: 'forest', icon: 'bird', desc: 'Uzaktan, yankılı kuş ötüşleri.' },
    { id: 'forest-night', name: 'Gece ormanı', group: 'forest', icon: 'moon', desc: 'Esinti, cırcır böcekleri ve baykuş.' },
    { id: 'wind', name: 'Rüzgâr', group: 'forest', icon: 'wind', desc: 'Ağaçlar arasında esen rüzgâr.' },
    { id: 'leaves', name: 'Yaprak hışırtısı', group: 'forest', icon: 'leaf', desc: 'Rüzgârda hışırdayan yapraklar.' },
    { id: 'crickets', name: 'Cırcır böcekleri', group: 'forest', icon: 'cricket', desc: 'Yaz gecesi cırcır böcekleri.' },
    { id: 'forest', name: 'Doğal orman atmosferi', group: 'forest', icon: 'tree', desc: 'Kuşlar, yapraklar ve esinti bir arada.' },
    { id: 'fireplace', name: 'Şömine', group: 'other', icon: 'flame', desc: 'Sıcak, çıtırdayan şömine ateşi.' },
    { id: 'campfire', name: 'Kamp ateşi', group: 'other', icon: 'flame', desc: 'Açık havada çıtırdayan ateş.' },
    { id: 'wind-open', name: 'Rüzgâr (açık alan)', group: 'other', icon: 'wind', desc: 'Açık arazide uğuldayan rüzgâr.' },
    { id: 'snowstorm', name: 'Kar fırtınası', group: 'other', icon: 'snow', desc: 'Uğuldayan, sert kış fırtınası.' },
    { id: 'night', name: 'Gece atmosferi', group: 'other', icon: 'moon', desc: 'Sessiz gece, hafif esinti ve uzak böcekler.' },
    { id: 'cave', name: 'Mağara ambiyansı', group: 'other', icon: 'cave', desc: 'Yankılanan damlalar ve derin uğultu.' },
    { id: 'library', name: 'Kütüphane ambiyansı', group: 'other', icon: 'book', desc: 'Oda tonu, sayfa sesleri, uzak adımlar.' },
    { id: 'piano', name: 'Hafif piyano', group: 'music', icon: 'piano', mono: true, music: true, desc: 'Her seferinde yeniden üretilen sakin piyano.' },
    { id: 'pad', name: 'Atmosferik müzik', group: 'music', icon: 'music', mono: true, music: true, desc: 'Yavaş nefes alan sıcak akorlar.' },
    { id: 'atmos', name: 'Yumuşak atmosferik ses', group: 'music', icon: 'sparkle', mono: true, music: true, desc: 'Yüksek, havadar ve parlak doku.' },
    { id: 'drone', name: 'Derin ambiyans', group: 'music', icon: 'music', mono: true, music: true, desc: 'Düşük, sarıp sarmalayan drone.' },
    { id: 'bowls', name: 'Tibet çanakları', group: 'music', icon: 'bowl', mono: true, music: true, desc: 'Uzun çınlayan çanak vuruşları.' },
    { id: 'medmusic', name: 'Meditasyon müziği', group: 'music', icon: 'lotus', mono: true, music: true, desc: 'Sakin akorlar ve çanak vuruşları.' },
    { id: 'electronic', name: 'Hafif elektronik ambiyans', group: 'music', icon: 'pulse', mono: true, music: true, desc: 'Yumuşak arpejler ve yankılar.' },
    { id: 'white', name: 'Beyaz gürültü', group: 'noise', icon: 'noise', desc: 'Tüm frekanslarda eşit güç yoğunluğu.' },
    { id: 'pink', name: 'Pembe gürültü', group: 'noise', icon: 'noise', desc: 'Frekans arttıkça güç yoğunluğu azalır (1/f).' },
    { id: 'brown', name: 'Kahverengi gürültü', group: 'noise', icon: 'noise', desc: 'Düşük frekanslar baskın (1/f²).' }
  ];
  const GROUPS = { rain: 'Yağmur', water: 'Su', forest: 'Orman', other: 'Diğer', music: 'Müzik ve ambiyans', noise: 'Gürültü' };
  const GROUP_COLORS = { rain: C.rain, water: C.water, forest: C.forest, other: C.fire, music: C.music, noise: C.noise };
  const SOUND_MAP = {}; SOUNDS.forEach((x) => { x.colors = GROUP_COLORS[x.group]; SOUND_MAP[x.id] = x; });

  /* ---------- Hazır profiller ---------- */
  const P = [
    // Uyku merkezi
    { id: 'sleep-fall', name: 'Uykuya dalmak', icon: 'moon', colors: C.night, cats: ['sleep'], pop: 96, desc: 'Hafif yağmur, derin ambiyans ve pembe gürültüyle yavaşça gevşe.', layers: [s('rain-light', 0.5), s('drone', 0.22), s('pink', 0.12), bin(150, 2, 0.1, true, 'Delta binaural (2 Hz)')] },
    { id: 'sleep-night', name: 'Gece boyunca rahatlatıcı sesler', icon: 'stars', colors: C.night, cats: ['sleep'], pop: 80, desc: 'Bütün gece sabit kalan sakin okyanus ve kahverengi gürültü.', layers: [s('ocean', 0.45), s('wind', 0.12), s('brown', 0.2), tone(174, 0.06, true)] },
    { id: 'sleep-rain', name: 'Yağmur sesiyle uyumak', icon: 'rain', colors: C.rain, cats: ['sleep'], pop: 98, desc: 'Çatıya ve toprağa düşen yumuşak yağmur.', layers: [s('rain-light', 0.6), s('rain-roof', 0.22), tone(432, 0.07, true)] },
    { id: 'sleep-ocean', name: 'Okyanus sesiyle uyumak', icon: 'waves', colors: C.water, cats: ['sleep'], pop: 90, desc: 'Yavaş okyanus dalgaları ve derin bir zemin.', layers: [s('ocean', 0.6), s('drone', 0.18), optS('pink', 0.18, 'Pembe gürültü')] },
    { id: 'sleep-forest', name: 'Orman ambiyansıyla uyumak', icon: 'tree', colors: C.forest, cats: ['sleep'], pop: 74, desc: 'Gece ormanı, hafif rüzgâr ve cırcır böcekleri.', layers: [s('forest-night', 0.55), s('wind', 0.15), s('crickets', 0.18)] },
    { id: 'sleep-mind', name: 'Zihni dinlendirmek', icon: 'brain', colors: C.mind, cats: ['sleep', 'mind'], pop: 70, desc: 'Havadar dokular ve sakin su sesi.', layers: [s('atmos', 0.38), s('waterflow', 0.3), bin(200, 4, 0.1, true, 'Theta binaural (4 Hz)')] },
    { id: 'sleep-calm', name: 'Gece sakinliği', icon: 'moon', colors: C.night, cats: ['sleep'], pop: 66, desc: 'Sessiz bir gecenin hafif dokusu.', layers: [s('night', 0.55), s('drone', 0.16)] },
    { id: 'sleep-fire', name: 'Şömine sesiyle uyumak', icon: 'flame', colors: C.fire, cats: ['sleep'], pop: 78, desc: 'Çıtırdayan şömine, camda yağmur.', layers: [s('fireplace', 0.6), s('rain-window', 0.18), s('wind', 0.08)] },
    { id: 'sleep-white', name: 'Beyaz gürültü', icon: 'noise', colors: C.noise, cats: ['sleep', 'white'], pop: 72, desc: 'Ortam seslerini maskelemek için düz beyaz gürültü.', layers: [s('white', 0.45)] },
    { id: 'sleep-pink', name: 'Pembe gürültü', icon: 'noise', colors: ['#9d174d', '#1e1b4b'], cats: ['sleep', 'pink'], pop: 76, desc: 'Beyaz gürültüden daha yumuşak, dengeli uyku gürültüsü.', layers: [s('pink', 0.5)] },
    { id: 'sleep-brown', name: 'Kahverengi gürültü', icon: 'noise', colors: ['#78350f', '#1c1917'], cats: ['sleep', 'brown'], pop: 82, desc: 'Derin, gürleyen ve tok uyku gürültüsü.', layers: [s('brown', 0.55)] },
    { id: 'p-rainy-night', name: 'Yağmurlu Gece', icon: 'rain', colors: C.rain, cats: ['sleep'], featured: true, pop: 99, desc: 'Hafif yağmur, uzak gök gürültüsü ve yumuşak atmosfer.', layers: [s('rain-light', 0.55), s('thunder', 0.32), s('atmos', 0.16), tone(432, 0.06, true, '432 Hz frekans katmanı')] },
    { id: 'p-ocean-sleep', name: 'Okyanus Uykusu', icon: 'waves', colors: C.water, cats: ['sleep'], featured: true, pop: 93, desc: 'Okyanus dalgaları, hafif rüzgâr ve derin ambiyans.', layers: [s('ocean', 0.55), s('wind', 0.14), s('drone', 0.22), optS('pink', 0.18, 'Pembe gürültü')] },
    { id: 'p-forest-night', name: 'Orman Gecesi', icon: 'tree', colors: C.forest, cats: ['sleep'], featured: true, pop: 85, desc: 'Gece ormanı, rüzgâr, cırcır böcekleri ve uzak kuşlar.', layers: [s('forest-night', 0.45), s('wind', 0.14), s('crickets', 0.25), s('birds-far', 0.18)] },
    { id: 'p-deep-rest', name: 'Derin Dinlenme', icon: 'moon', colors: ['#3b0764', '#0b1027'], cats: ['sleep', 'mind', 'stress'], featured: true, pop: 88, desc: 'Kahverengi gürültü, hafif yağmur ve sakin atmosfer.', layers: [s('brown', 0.42), s('rain-light', 0.3), s('atmos', 0.14)] },

    // Rahatlama & stres
    { id: 'r-daily', name: 'Günlük rahatlama', icon: 'lotus', colors: C.med, cats: ['relax'], pop: 84, desc: 'Dere sesi, uzak kuşlar ve sıcak akorlar.', layers: [s('stream', 0.4), s('birds-far', 0.22), s('pad', 0.22)] },
    { id: 'r-quiet', name: 'Sessiz ortam', icon: 'sparkle', colors: C.mind, cats: ['relax', 'stress'], pop: 60, desc: 'Neredeyse sessiz; yalnızca yumuşak bir zemin.', layers: [s('pink', 0.14), s('atmos', 0.14)] },
    { id: 'r-nature', name: 'Doğa ile dinlenme', icon: 'tree', colors: C.forest, cats: ['relax', 'nature'], pop: 82, desc: 'Orman atmosferi ve dere.', layers: [s('forest', 0.5), s('stream', 0.28)] },
    { id: 'r-rain', name: 'Yağmur sesi', icon: 'rain', colors: C.rain, cats: ['relax', 'stress'], pop: 91, desc: 'Sade ve sakin hafif yağmur.', layers: [s('rain-light', 0.6)] },
    { id: 'r-sea', name: 'Deniz dalgaları', icon: 'waves', colors: C.water, cats: ['relax', 'stress', 'nature'], pop: 87, desc: 'Kıyıya vuran dalgalar.', layers: [s('beach', 0.6)] },
    { id: 'r-forest', name: 'Orman atmosferi', icon: 'leaf', colors: C.forest, cats: ['relax', 'nature'], pop: 75, desc: 'Kuşlar, yapraklar ve rüzgâr.', layers: [s('forest', 0.6), s('leaves', 0.15)] },
    { id: 'r-piano', name: 'Hafif piyano', icon: 'piano', colors: C.music, cats: ['relax', 'stress'], pop: 79, desc: 'Sakin piyano, camda hafif yağmur.', layers: [s('piano', 0.55), s('rain-window', 0.14)] },
    { id: 'r-medmusic', name: 'Meditasyon müzikleri', icon: 'lotus', colors: C.med, cats: ['relax'], pop: 73, desc: 'Akorlar ve çanak vuruşları.', layers: [s('medmusic', 0.55)] },
    { id: 'r-breath', name: 'Nefes egzersizi eşliğinde sesler', icon: 'breath', colors: C.water, cats: ['relax', 'stress'], breath: true, pop: 77, desc: '10 saniyelik dalga ritmi: dalga gelirken nefes al, çekilirken ver.', layers: [s('breathwaves', 0.5), s('drone', 0.18)] },
    { id: 's-unwind', name: 'Gerginliği bırak', icon: 'leaf', colors: C.mind, cats: ['stress'], pop: 81, desc: 'Yağmur ve derin ambiyans, isteğe bağlı 396 Hz.', layers: [s('rain-light', 0.42), s('drone', 0.24), tone(396, 0.06, true)] },
    { id: 's-evening', name: 'Akşam sakinliği', icon: 'moon', colors: C.night, cats: ['stress', 'relax'], pop: 68, desc: 'Gece atmosferi ve sakin piyano.', layers: [s('night', 0.4), s('piano', 0.35)] },

    // Odaklanma & ders
    { id: 'f-deep', name: 'Derin odaklanma', icon: 'target', colors: C.focus, cats: ['focus', 'study'], pop: 92, desc: 'Kahverengi gürültü; dikkat dağıtan sesleri maskeler.', layers: [s('brown', 0.5), bin(220, 10, 0.08, true, 'Alpha binaural (10 Hz)'), bin(220, 16, 0.08, true, 'Beta binaural (16 Hz)')] },
    { id: 'f-library', name: 'Kütüphane ortamı', icon: 'book', colors: ['#334155', '#0f172a'], cats: ['focus', 'study'], pop: 86, desc: 'Sessiz oda tonu, sayfa sesleri.', layers: [s('library', 0.55), s('pink', 0.08), bin(200, 10, 0.08, true, 'Alpha binaural (10 Hz)')] },
    { id: 'f-rain', name: 'Yağmur altında çalışma', icon: 'rain', colors: C.rain, cats: ['focus', 'study'], pop: 90, desc: 'Camda yağmur, hafif oda tonu.', layers: [s('rain-window', 0.5), s('rain-light', 0.25), s('brown', 0.12), bin(220, 14, 0.08, true, 'Beta binaural (14 Hz)')] },
    { id: 'f-white', name: 'Beyaz gürültü', icon: 'noise', colors: C.noise, cats: ['focus', 'white'], pop: 70, desc: 'Parlak, maskeleyici beyaz gürültü.', layers: [s('white', 0.4), bin(220, 10, 0.08, true, 'Alpha binaural (10 Hz)')] },
    { id: 'f-pink', name: 'Pembe gürültü', icon: 'noise', colors: ['#9d174d', '#1e1b4b'], cats: ['focus', 'pink', 'study'], pop: 74, desc: 'Dengeli pembe gürültü.', layers: [s('pink', 0.45), bin(220, 10, 0.08, true, 'Alpha binaural (10 Hz)')] },
    { id: 'f-brown', name: 'Kahverengi gürültü', icon: 'noise', colors: ['#78350f', '#1c1917'], cats: ['focus', 'brown', 'study'], pop: 88, desc: 'Derin ve tok kahverengi gürültü.', layers: [s('brown', 0.5), bin(220, 16, 0.08, true, 'Beta binaural (16 Hz)')] },
    { id: 'f-electro', name: 'Hafif elektronik ambiyans', icon: 'pulse', colors: C.energy, cats: ['focus', 'energy'], pop: 78, desc: 'Yumuşak arpejler ve sıcak akorlar.', layers: [s('electronic', 0.5), bin(220, 16, 0.07, true, 'Beta binaural (16 Hz)')] },
    { id: 'f-piano', name: 'Sakin piyano', icon: 'piano', colors: C.music, cats: ['focus', 'study'], pop: 80, desc: 'Arka planda dikkat çekmeyen piyano.', layers: [s('piano', 0.45), s('pink', 0.06), bin(220, 10, 0.07, true, 'Alpha binaural (10 Hz)')] },

    // Meditasyon
    { id: 'm-morning', name: 'Sabah meditasyonu', icon: 'sun', colors: ['#0e7490', '#312e81'], cats: ['meditation'], pop: 76, desc: 'Kuşlar, dere ve havadar doku.', layers: [s('birds', 0.3), s('stream', 0.25), s('atmos', 0.22)] },
    { id: 'm-evening', name: 'Akşam meditasyonu', icon: 'moon', colors: C.night, cats: ['meditation'], pop: 71, desc: 'Cırcır böcekleri, derin ambiyans ve çanaklar.', layers: [s('crickets', 0.18), s('drone', 0.28), s('bowls', 0.3)] },
    { id: 'm-breath', name: 'Nefes meditasyonu', icon: 'breath', colors: C.water, cats: ['meditation'], breath: true, pop: 83, desc: 'Nefes dalgaları ile ritmik nefes.', layers: [s('breathwaves', 0.45), s('drone', 0.2)] },
    { id: 'm-silent', name: 'Sessiz meditasyon', icon: 'sparkle', colors: C.mind, cats: ['meditation'], pop: 58, desc: 'Çok düşük seviyede zemin; başta ve sonda çan.', layers: [s('pink', 0.1), s('drone', 0.08)] },
    { id: 'm-nature', name: 'Doğa meditasyonu', icon: 'tree', colors: C.forest, cats: ['meditation', 'nature'], pop: 74, desc: 'Orman, dere ve rüzgâr.', layers: [s('forest', 0.4), s('stream', 0.3), s('wind', 0.1)] },
    { id: 'm-bowls', name: 'Tibet çanakları', icon: 'bowl', colors: C.med, cats: ['meditation'], pop: 86, desc: 'Çınlayan çanaklar ve derin zemin.', layers: [s('bowls', 0.6), s('drone', 0.14)] },
    { id: 'm-water', name: 'Su sesleri', icon: 'drop', colors: C.water, cats: ['meditation', 'nature'], pop: 70, desc: 'Şırıldayan su ve dere.', layers: [s('waterflow', 0.4), s('stream', 0.3)] },
    { id: 'm-piano', name: 'Hafif piyano', icon: 'piano', colors: C.music, cats: ['meditation'], pop: 69, desc: 'Piyano ve havadar doku.', layers: [s('piano', 0.5), s('atmos', 0.14)] },
    { id: 'm-atmos', name: 'Atmosferik müzik', icon: 'music', colors: C.music, cats: ['meditation', 'mind'], pop: 72, desc: 'Yavaş akorlar.', layers: [s('pad', 0.55)] },
    { id: 'm-theta', name: 'Theta binaural sesleri', icon: 'headphones', colors: C.med, cats: ['meditation'], headphones: true, pop: 79, desc: '6 Hz fark (theta aralığı), yumuşak atmosferle. Kulaklık gerekir.', layers: [bin(200, 6, 0.28), s('atmos', 0.18)] },

    // Enerji
    { id: 'e-morning', name: 'Güne başla', icon: 'sun', colors: C.energy, cats: ['energy'], pop: 77, desc: 'Kuş sesleri ve sahil dalgaları.', layers: [s('birds', 0.45), s('beach', 0.28), bin(250, 18, 0.07, true, 'Beta binaural (18 Hz)')] },
    { id: 'e-electro', name: 'Ritmik ambiyans', icon: 'pulse', colors: C.energy, cats: ['energy'], pop: 73, desc: 'Elektronik arpejler.', layers: [s('electronic', 0.55), bin(250, 40, 0.06, true, 'Gamma binaural (40 Hz)')] },
    { id: 'e-waterfall', name: 'Şelale enerjisi', icon: 'drop', colors: C.water, cats: ['energy', 'nature'], pop: 68, desc: 'Güçlü şelale ve kuşlar.', layers: [s('waterfall', 0.5), s('birds', 0.22)] },
    { id: 'e-528', name: '528 Hz + Doğa', icon: 'sine', colors: ['#0d9488', '#312e81'], cats: ['energy'], hz: 528, pop: 84, desc: 'Kuşlar ve dere üzerinde düşük seviyede 528 Hz ton.', layers: [s('birds', 0.3), s('stream', 0.3), tone(528, 0.1)] },
    { id: 'e-beta', name: 'Beta binaural (18 Hz)', icon: 'headphones', colors: C.focus, cats: ['energy', 'focus'], headphones: true, pop: 66, desc: '250/268 Hz, pembe gürültüyle. Kulaklık gerekir.', layers: [bin(250, 18, 0.25), s('pink', 0.14)] },

    // Zihinsel dinlenme
    { id: 'z-pause', name: 'Zihinsel mola', icon: 'brain', colors: C.mind, cats: ['mind'], pop: 78, desc: 'Sakin su ve havadar doku.', layers: [s('waterflow', 0.4), s('atmos', 0.24)] },
    { id: 'z-cloud', name: 'Bulutların arasında', icon: 'cloud', colors: C.air, cats: ['mind'], pop: 64, desc: 'Rüzgâr ve sıcak akorlar.', layers: [s('wind', 0.22), s('pad', 0.35)] },
    { id: 'z-cave', name: 'Mağara sessizliği', icon: 'cave', colors: ['#1f2937', '#0b0f1a'], cats: ['mind'], pop: 55, desc: 'Yankılanan damlalar.', layers: [s('cave', 0.55)] },
    { id: 'z-snow', name: 'Karlı kulübe', icon: 'snow', colors: ['#1e40af', '#1c0f1f'], cats: ['mind'], pop: 67, desc: 'Dışarıda kar fırtınası, içeride şömine.', layers: [s('snowstorm', 0.25), s('fireplace', 0.4)] },
    { id: 'z-alpha', name: 'Alpha dinlenme', icon: 'headphones', colors: C.mind, cats: ['mind', 'relax'], headphones: true, pop: 69, desc: '10 Hz fark (alpha aralığı) ve hafif yağmur. Kulaklık gerekir.', layers: [bin(200, 10, 0.24), s('rain-light', 0.3)] },

    // Doğa
    { id: 'n-camp', name: 'Kamp gecesi', icon: 'flame', colors: C.fire, cats: ['nature'], pop: 72, desc: 'Kamp ateşi, cırcır böcekleri, gece ormanı.', layers: [s('campfire', 0.5), s('crickets', 0.18), s('forest-night', 0.2)] },
    { id: 'n-river', name: 'Nehir kenarı', icon: 'waves', colors: C.water, cats: ['nature'], pop: 71, desc: 'Nehir ve kuş sesleri.', layers: [s('river', 0.5), s('birds', 0.24)] },
    { id: 'n-storm', name: 'Fırtına', icon: 'storm', colors: C.rain, cats: ['nature'], pop: 65, desc: 'Gök gürültülü sağanak ve rüzgâr.', layers: [s('rain-thunder', 0.6), s('wind-open', 0.18)] },

    // Gürültü varyasyonları
    { id: 'w-rain', name: 'Beyaz gürültü + yağmur', icon: 'noise', colors: C.noise, cats: ['white'], pop: 62, desc: 'Beyaz gürültü ile hafif yağmur.', layers: [s('white', 0.3), s('rain-light', 0.4)] },
    { id: 'w-sea', name: 'Beyaz gürültü + deniz', icon: 'noise', colors: C.noise, cats: ['white'], pop: 58, desc: 'Beyaz gürültü ile sahil dalgaları.', layers: [s('white', 0.28), s('beach', 0.4)] },
    { id: 'pk-rain', name: 'Pembe gürültü + yağmur', icon: 'noise', colors: ['#9d174d', '#1e1b4b'], cats: ['pink'], pop: 66, desc: 'Pembe gürültü ile hafif yağmur.', layers: [s('pink', 0.35), s('rain-light', 0.4)] },
    { id: 'pk-ocean', name: 'Pembe gürültü + okyanus', icon: 'noise', colors: ['#9d174d', '#1e1b4b'], cats: ['pink'], pop: 63, desc: 'Pembe gürültü ile okyanus.', layers: [s('pink', 0.32), s('ocean', 0.45)] },
    { id: 'br-fire', name: 'Kahverengi gürültü + şömine', icon: 'noise', colors: ['#78350f', '#1c1917'], cats: ['brown'], pop: 64, desc: 'Derin gürültü ve şömine.', layers: [s('brown', 0.4), s('fireplace', 0.35)] },
    { id: 'br-rain', name: 'Kahverengi gürültü + yağmur', icon: 'noise', colors: ['#78350f', '#1c1917'], cats: ['brown'], pop: 70, desc: 'Derin gürültü ve hafif yağmur.', layers: [s('brown', 0.4), s('rain-light', 0.35)] },

    // Frekans koleksiyonları
    { id: 'hz432-rain', name: '432 Hz + Yağmur', icon: 'sine', colors: ['#4338ca', '#0b1027'], cats: ['relax'], hz: 432, pop: 83, desc: 'Hafif yağmur üzerinde düşük seviyede 432 Hz.', layers: [s('rain-light', 0.45), tone(432, 0.1)] },
    { id: 'hz432-ocean', name: '432 Hz + Okyanus', icon: 'sine', colors: ['#0e7490', '#1e1b4b'], cats: ['relax'], hz: 432, pop: 78, desc: 'Okyanus dalgaları ve 432 Hz.', layers: [s('ocean', 0.45), tone(432, 0.1)] },
    { id: 'hz432-pad', name: '432 Hz + Atmosfer', icon: 'sine', colors: C.music, cats: ['meditation'], hz: 432, pop: 72, desc: 'Akorlar ve 432 Hz ton.', layers: [s('pad', 0.4), tone(432, 0.1)] },
    { id: 'hz528-sleep', name: '528 Hz + Gece', icon: 'sine', colors: ['#0d9488', '#0b0b25'], cats: ['sleep'], hz: 528, pop: 76, desc: 'Gece atmosferi ve çok düşük seviyede 528 Hz.', layers: [s('night', 0.45), tone(528, 0.07)] },
    { id: 'hz528-pad', name: '528 Hz + Meditasyon', icon: 'sine', colors: C.med, cats: ['meditation'], hz: 528, pop: 74, desc: 'Meditasyon müziği ve 528 Hz.', layers: [s('medmusic', 0.4), tone(528, 0.09)] }
  ];
  const PRESET_MAP = {}; P.forEach((p, i) => { p.added = i; PRESET_MAP[p.id] = p; });

  /* ---------- Kategoriler ---------- */
  const CATS = [
    { id: 'sleep', name: 'Uyku', icon: 'moon', colors: ['#4c1d95', '#1e1b4b'], route: '#/sleep', desc: 'Uykuya dalmayı kolaylaştıran sakin ses atmosferleri' },
    { id: 'relax', name: 'Rahatlama', icon: 'lotus', colors: ['#7c3aed', '#0e7490'], route: '#/cat/relax', desc: 'Günün yorgunluğunu bırakmak için', freqs: true },
    { id: 'stress', name: 'Stres ve gerginlik', icon: 'leaf', colors: ['#0f766e', '#312e81'], route: '#/cat/stress', desc: 'Yoğun bir günün ardından dinlenme sesleri', freqs: true },
    { id: 'focus', name: 'Odaklanma', icon: 'target', colors: ['#0891b2', '#1e3a8a'], route: '#/focus', desc: 'Dikkat dağıtan sesleri maskeleyen ortamlar' },
    { id: 'study', name: 'Ders çalışma', icon: 'book', colors: ['#1d4ed8', '#312e81'], route: '#/study', desc: 'Pomodoro zamanlayıcı ve çalışma sesleri' },
    { id: 'meditation', name: 'Meditasyon', icon: 'meditate', colors: ['#6d28d9', '#0f172a'], route: '#/meditation', desc: 'Meditasyon sesleri ve nefes rehberi' },
    { id: 'energy', name: 'Enerji ve motivasyon', icon: 'bolt', colors: ['#c026d3', '#4338ca'], route: '#/cat/energy', desc: 'Canlı ve parlak ses ortamları' },
    { id: 'mind', name: 'Zihinsel dinlenme', icon: 'brain', colors: ['#4f46e5', '#0e7490'], route: '#/cat/mind', desc: 'Zihnine küçük bir mola ver' },
    { id: 'nature', name: 'Doğa sesleri', icon: 'tree', colors: ['#15803d', '#0e7490'], route: '#/nature', desc: '30+ doğa sesi, istediğin gibi karıştır' },
    { id: 'white', name: 'Beyaz gürültü', icon: 'noise', colors: ['#64748b', '#1e293b'], route: '#/noise/white', desc: 'Eşit güç yoğunluğu' },
    { id: 'pink', name: 'Pembe gürültü', icon: 'noise', colors: ['#be185d', '#312e81'], route: '#/noise/pink', desc: 'Dengeli ve yumuşak' },
    { id: 'brown', name: 'Kahverengi gürültü', icon: 'noise', colors: ['#92400e', '#292524'], route: '#/noise/brown', desc: 'Derin ve tok' }
  ];
  const CAT_MAP = {}; CATS.forEach((c) => (CAT_MAP[c.id] = c));
  const CAT_PRESETS = {
    sleep: ['sleep-fall', 'sleep-night', 'sleep-rain', 'sleep-ocean', 'sleep-forest', 'sleep-mind', 'sleep-calm', 'sleep-fire', 'sleep-white', 'sleep-pink', 'sleep-brown'],
    sleepProfiles: ['p-rainy-night', 'p-ocean-sleep', 'p-forest-night', 'p-deep-rest'],
    relax: ['r-daily', 'r-quiet', 'r-nature', 'r-rain', 'r-sea', 'r-forest', 'r-piano', 'r-medmusic', 'r-breath'],
    stress: ['s-unwind', 'r-breath', 'r-rain', 'r-sea', 's-evening', 'r-quiet', 'r-piano', 'p-deep-rest'],
    focus: ['f-deep', 'f-library', 'f-rain', 'f-white', 'f-pink', 'f-brown', 'f-electro', 'f-piano'],
    study: ['f-library', 'f-rain', 'f-brown', 'f-piano', 'f-pink', 'f-deep', 'f-white', 'f-electro'],
    meditation: ['m-morning', 'm-evening', 'm-breath', 'm-silent', 'm-nature', 'm-bowls', 'm-water', 'm-piano', 'm-atmos', 'm-theta'],
    energy: ['e-morning', 'e-electro', 'e-waterfall', 'e-528', 'e-beta'],
    mind: ['z-pause', 'z-cloud', 'sleep-mind', 'z-cave', 'z-snow', 'z-alpha', 'p-deep-rest', 'm-atmos'],
    nature: ['r-nature', 'n-river', 'n-camp', 'n-storm', 'r-forest', 'm-water'],
    white: ['sleep-white', 'f-white', 'w-rain', 'w-sea'],
    pink: ['sleep-pink', 'f-pink', 'pk-rain', 'pk-ocean'],
    brown: ['sleep-brown', 'f-brown', 'br-rain', 'br-fire']
  };

  /* ---------- Solfeggio ---------- */
  const SOLF = [
    { hz: 174, name: 'Temel', trad: 'Geleneksel olarak fiziksel ve duygusal rahatlama, güven ve "topraklanma" hissiyle ilişkilendirilir.', desc: 'Dizinin en düşük frekansı. Kulağa sıcak ve derin gelir.' },
    { hz: 285, name: 'Yenilenme', trad: 'Bazı çevrelerde dokuların "yenilenmesi" ve enerji alanıyla ilişkilendirilir.', desc: 'Orta-düşük bölgede yumuşak bir ton.' },
    { hz: 396, name: 'Ut', trad: 'Korku ve suçluluk duygusundan "arınma" ile ilişkilendirilir; diziyi popülerleştirenler bunu "Ut" hecesine bağlar.', desc: 'Sol (G4) notasına yakın, sakin ve tok.' },
    { hz: 417, name: 'Re', trad: 'Değişimi kolaylaştırma ve geçmişi geride bırakma ile ilişkilendirilir.', desc: 'Sol diyez (G♯4) notasına yakın.' },
    { hz: 432, name: 'Verdi La', trad: 'Doğayla uyumlu ve "daha doğal" bir akort olduğu inancı yaygındır. Aslında orijinal Solfeggio dizisinin parçası değildir; La notasının 440 yerine 432 Hz akort edilmesidir.', desc: 'La (A4) notasının 432 Hz akortlu hali. 440 Hz\'e göre yaklaşık 32 sent daha pestir.' },
    { hz: 528, name: 'Mi', trad: '"Sevgi frekansı" olarak anılır; DNA onarımı gibi iddialar dolaşır. Bu iddialar bilimsel olarak kanıtlanmamıştır.', desc: 'Do (C5) notasına yakın, parlak ve net bir ton.' },
    { hz: 639, name: 'Fa', trad: 'İlişkiler, uyum ve iletişimle ilişkilendirilir.', desc: 'Mi bemol (E♭5) notasına yakın.' },
    { hz: 741, name: 'Sol', trad: 'Arınma, ifade ve sorun çözme ile ilişkilendirilir.', desc: 'Fa diyez (F♯5) notasına yakın, keskin ve parlak.' },
    { hz: 852, name: 'La', trad: 'Sezgi ve "iç farkındalık" ile ilişkilendirilir.', desc: 'Sol diyez (G♯5) ile La (A5) arasında, yüksek ve berrak.' },
    { hz: 963, name: 'Taç', trad: '"Bütünlük" ve "taç çakra" ile ilişkilendirilir.', desc: 'Dizinin en yüksek frekansı; Si (B5) notasına yakın.' }
  ];
  const SOLF_SCIENCE = {
    general: 'Bugün "Solfeggio frekansları" olarak bilinen dizi, 1970-90\'lı yıllarda sayısal yorumlarla oluşturulmuş modern bir sistemdir. Orta Çağ ilahilerinde mutlak perde standardı bulunmadığından bu frekansların tarihsel olarak kullanıldığına dair kanıt yoktur. Herhangi bir frekansın hastalık tedavi ettiğini, DNA onardığını veya organları iyileştirdiğini gösteren güvenilir bilimsel kanıt bulunmamaktadır. Hoş bir sesin dinlendirici hissettirmesi mümkündür; bu etki frekansın kendisine özgü değildir.',
    432: 'Küçük örneklemli bazı pilot çalışmalar 432 Hz akortlu müziğin 440 Hz\'e kıyasla nabzı hafifçe düşürebileceğini bildirmiştir. Örneklemler küçüktür ve bulgular tekrarlanarak doğrulanmamıştır; kesin sonuç olarak görülmemelidir.',
    528: '528 Hz üzerine yapılan birkaç çalışma çok küçük örneklemlere veya hücre/hayvan deneylerine dayanır. "DNA onarımı" iddiası bilimsel olarak desteklenmemektedir.'
  };

  /* ---------- Binaural ---------- */
  const BANDS = [
    { id: 'delta', name: 'Delta', lo: 0.5, hi: 4, beat: 2, base: 150, colors: ['#1e1b4b', '#4c1d95'], desc: 'EEG\'de derin uyku evresinde baskın olan aralık.' },
    { id: 'theta', name: 'Theta', lo: 4, hi: 8, beat: 6, base: 200, colors: ['#312e81', '#6d28d9'], desc: 'Uykuya geçiş ve derin gevşemeyle ilişkilendirilen aralık.' },
    { id: 'alpha', name: 'Alpha', lo: 8, hi: 13, beat: 10, base: 200, colors: ['#0e7490', '#4338ca'], desc: 'Gözler kapalı, sakin uyanıklık halinde belirgin olan aralık.' },
    { id: 'beta', name: 'Beta', lo: 13, hi: 30, beat: 18, base: 220, colors: ['#0891b2', '#1d4ed8'], desc: 'Aktif düşünme ve dikkat sırasında görülen aralık.' },
    { id: 'gamma', name: 'Gamma', lo: 30, hi: 100, beat: 40, base: 250, colors: ['#a21caf', '#4338ca'], desc: 'Yüksek frekanslı beyin aktivitesi. 30 Hz üzerindeki farklar binaural olarak daha zor algılanır.' }
  ];
  const BINAURAL_NOTE = 'Binaural vuruşlar, iki kulağa biraz farklı frekansta ton verildiğinde beynin fark frekansını "vuruş" olarak algılamasıdır. Beyin dalgalarını belirli bir duruma "çektiği" ve odaklanma, uyku veya kaygı üzerinde güvenilir bir etki yarattığı yönündeki araştırma sonuçları karışık ve tutarsızdır. Kesin bir etki beklemeyin; yalnızca kulaklıkla çalışır.';

  /* ---------- Koleksiyonlar ---------- */
  const COLLECTIONS = [
    { id: 'c-deep-sleep', name: 'Derin Uyku', icon: 'moon', colors: ['#4c1d95', '#0b0b25'], desc: 'Uzun ve kesintisiz uyku için en derin sesler.', items: ['p:p-deep-rest', 'p:sleep-fall', 'p:sleep-brown', 'p:p-ocean-sleep', 'f:174'] },
    { id: 'c-rainy-night', name: 'Yağmurlu Gece', icon: 'rain', colors: ['#1e3a8a', '#0b1027'], desc: 'Her türlü yağmur: cam, çatı, gök gürültüsü.', items: ['p:p-rainy-night', 'p:sleep-rain', 's:rain-window', 's:rain-roof', 's:rain-thunder'] },
    { id: 'c-ocean', name: 'Okyanus Yolculuğu', icon: 'waves', colors: ['#0e7490', '#0b1a3a'], desc: 'Kıyıdan açık denize dalga sesleri.', items: ['p:sleep-ocean', 's:ocean', 's:beach', 'p:hz432-ocean', 'p:r-breath'] },
    { id: 'c-forest', name: 'Ormanın Sessizliği', icon: 'tree', colors: ['#15803d', '#0b1d1a'], desc: 'Gündüzden geceye orman atmosferi.', items: ['p:p-forest-night', 's:forest', 's:birds', 'p:r-forest', 'p:n-river'] },
    { id: 'c-fireside', name: 'Şömine Başında', icon: 'flame', colors: ['#c2410c', '#1c0f1f'], desc: 'Çıtırdayan ateşin sıcaklığı.', items: ['p:sleep-fire', 's:fireplace', 'p:z-snow', 'p:n-camp', 'p:br-fire'] },
    { id: 'c-night-rain', name: 'Gece Yağmuru', icon: 'storm', colors: ['#312e81', '#0b1027'], desc: 'Gecenin karanlığında yağmur ve uzak gürlemeler.', items: ['s:rain-light', 's:rain-window', 's:thunder', 'p:n-storm', 'p:hz432-rain'] },
    { id: 'c-morning', name: 'Sakin Sabah', icon: 'sun', colors: ['#0891b2', '#7c3aed'], desc: 'Güne yumuşak bir başlangıç.', items: ['p:m-morning', 'p:e-morning', 's:birds', 's:stream', 'p:e-528'] },
    { id: 'c-meditation', name: 'Meditasyon Zamanı', icon: 'lotus', colors: ['#7c3aed', '#0e1a3a'], desc: 'Çanaklar, nefes ve theta.', items: ['p:m-bowls', 'p:m-breath', 'p:m-theta', 'p:m-atmos', 'p:m-silent'] },
    { id: 'c-mind', name: 'Zihinsel Dinlenme', icon: 'brain', colors: ['#4f46e5', '#0c1530'], desc: 'Zihnine kısa ve derin molalar.', items: ['p:z-pause', 'p:z-cloud', 'p:z-cave', 'p:z-alpha', 'p:sleep-mind'] },
    { id: 'c-focus', name: 'Odaklanma Modu', icon: 'target', colors: ['#0891b2', '#172554'], desc: 'Dikkat dağıtıcıları maskeleyen çalışma sesleri.', items: ['p:f-deep', 'p:f-electro', 'p:f-brown', 'p:f-rain', 'p:f-pink'] },
    { id: 'c-library', name: 'Kütüphane Atmosferi', icon: 'book', colors: ['#334155', '#0f172a'], desc: 'Sessiz bir okuma salonunun hissi.', items: ['p:f-library', 's:library', 'p:f-rain', 'p:f-piano'] },
    { id: 'c-white', name: 'Beyaz Gürültü', icon: 'noise', colors: ['#64748b', '#0f172a'], desc: 'Beyaz gürültü ve karışımları.', items: ['s:white', 'p:w-rain', 'p:w-sea', 'p:f-white'] },
    { id: 'c-pink', name: 'Pembe Gürültü', icon: 'noise', colors: ['#be185d', '#1e1b4b'], desc: 'Pembe gürültü ve karışımları.', items: ['s:pink', 'p:pk-rain', 'p:pk-ocean', 'p:sleep-pink'] },
    { id: 'c-brown', name: 'Kahverengi Gürültü', icon: 'noise', colors: ['#92400e', '#1c1917'], desc: 'Kahverengi gürültü ve karışımları.', items: ['s:brown', 'p:br-rain', 'p:br-fire', 'p:f-brown'] },
    { id: 'c-432', name: '432 Hz Koleksiyonu', icon: 'sine', colors: ['#4338ca', '#0e7490'], desc: '432 Hz ton ve doğa karışımları.', items: ['f:432', 'p:hz432-rain', 'p:hz432-ocean', 'p:hz432-pad'] },
    { id: 'c-528', name: '528 Hz Koleksiyonu', icon: 'sine', colors: ['#0d9488', '#6d28d9'], desc: '528 Hz ton ve karışımları.', items: ['f:528', 'p:e-528', 'p:hz528-sleep', 'p:hz528-pad'] },
    { id: 'c-solfeggio', name: 'Solfeggio Koleksiyonu', icon: 'sine', colors: ['#6d28d9', '#0b1027'], desc: '174 Hz\'den 963 Hz\'e tüm dizi.', items: SOLF.map((x) => 'f:' + x.hz) }
  ];
  const COL_MAP = {}; COLLECTIONS.forEach((c) => (COL_MAP[c.id] = c));

  /* ---------- Akıllı öneri ---------- */
  const MOODS = [
    { id: 'tired', label: 'Yorgunum', icon: 'battery', recs: ['z-pause', 'p-deep-rest', 'r-sea', 'm-breath'], go: '#/cat/mind' },
    { id: 'tense', label: 'Gerginim', icon: 'leaf', recs: ['s-unwind', 'r-breath', 'r-rain', 'm-bowls'], go: '#/cat/stress' },
    { id: 'sleepless', label: 'Uyuyamıyorum', icon: 'moon', recs: ['p-rainy-night', 'sleep-fall', 'p-ocean-sleep', 'sleep-brown'], go: '#/sleep' },
    { id: 'study', label: 'Ders çalışacağım', icon: 'book', recs: ['f-library', 'f-rain', 'f-brown', 'f-piano'], go: '#/study' },
    { id: 'focus', label: 'Odaklanmak istiyorum', icon: 'target', recs: ['f-deep', 'f-electro', 'f-pink', 'f-rain'], go: '#/focus' },
    { id: 'meditate', label: 'Meditasyon yapmak istiyorum', icon: 'meditate', recs: ['m-breath', 'm-bowls', 'm-theta', 'm-nature'], go: '#/meditation' },
    { id: 'nature', label: 'Sadece doğa sesleri dinlemek istiyorum', icon: 'tree', recs: ['r-nature', 'n-river', 'r-forest', 'n-camp'], go: '#/nature' }
  ];
  const DAILY_MIXES = ['p-rainy-night', 'r-daily', 'n-river', 'z-snow', 'm-morning', 'p-forest-night', 'hz432-ocean', 'sleep-fire', 'f-rain', 'z-cloud', 'n-camp', 'm-bowls', 'p-ocean-sleep', 'e-528'];

  window.FREQ_DATA = { SOUNDS, SOUND_MAP, GROUPS, GROUP_COLORS, PRESETS: P, PRESET_MAP, CATS, CAT_MAP, CAT_PRESETS, SOLF, SOLF_SCIENCE, BANDS, BINAURAL_NOTE, COLLECTIONS, COL_MAP, MOODS, DAILY_MIXES, C };
})();
