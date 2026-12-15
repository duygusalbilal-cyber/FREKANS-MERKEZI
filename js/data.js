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
  // file: gerçek kayıt (sounds/*.mp3). file yoksa ses cihazda sentezlenir. art: kapak görseli sahnesi (Pollinations)
  const SOUNDS = [
    { id: 'rain-calm', name: 'Sakin yağmur', group: 'rain', icon: 'rain', file: 1, src: 'calm', art: 'calm rain in a blue garden at dusk', desc: 'Yumuşak, aralıklı damlalar ve uzakta yağmur.' },
    { id: 'rain-drizzle', name: 'İnce çiseleme', group: 'rain', icon: 'rain', file: 1, src: 'drizzle', art: 'delicate raindrops on wet leaves', desc: 'Yakından duyulan küçük damlalar ve hafif su akışı.' },
    { id: 'rain-light', name: 'Hafif yağmur', group: 'rain', icon: 'rain', file: 1, src: 'M', art: 'gentle rain falling at night, wet leaves, soft bokeh', desc: 'Yumuşak, düzenli çiseleyen yağmur.' },
    { id: 'rain-heavy', name: 'Şiddetli yağmur', group: 'rain', icon: 'rain', file: 1, src: 'M', art: 'heavy rainstorm downpour at night', desc: 'Yoğun ve dolgun sağanak.' },
    { id: 'rain-window', name: 'Camda yağmur', group: 'rain', icon: 'window', file: 1, src: 'M', art: 'raindrops on a window glass at night, cozy room, city lights blurred', desc: 'İçeriden dinlenen, cama vuran damlalar.' },
    { id: 'rain-roof', name: 'Çatıda yağmur', group: 'rain', icon: 'home', art: 'rain on old wooden cabin roof at night', desc: 'Çatıya düşen tok damlalar.' },
    { id: 'rain-forest', name: 'Ormanda yağmur', group: 'rain', icon: 'tree', file: 1, src: 'M', art: 'rain falling on green forest leaves, misty', desc: 'Yapraklara düşen yağmur.' },
    { id: 'rain-thunder', name: 'Gök gürültülü yağmur', group: 'rain', icon: 'storm', file: 1, src: 'B-storm', art: 'thunderstorm with lightning over dark sea, rain', desc: 'Sağanak ve gürleyen gök.' },
    { id: 'thunder', name: 'Uzak gök gürültüsü', group: 'rain', icon: 'storm', file: 1, src: 'M', art: 'distant lightning in purple night clouds', desc: 'Ara ara uzaktan gelen gürleme.' },
    { id: 'rain-tent', name: 'Çadırda yağmur', group: 'rain', icon: 'rain', file: 1, src: 'M', art: 'glowing camping tent in the rain at night in the mountains', desc: 'Kamp çadırının üzerine düşen yağmur.' },
    { id: 'rain-umbrella', name: 'Şemsiyede yağmur', group: 'rain', icon: 'rain', file: 1, src: 'M', art: 'umbrella in rain on a quiet night street, reflections', desc: 'Şemsiyeye vuran damlalar.' },
    { id: 'rain-car', name: 'Arabada yağmur', group: 'rain', icon: 'rain', file: 1, src: 'M', art: 'rain on car windshield at night, blurred lights', desc: 'Park halindeki arabanın tavanında yağmur.' },
    { id: 'ocean', name: 'Okyanus dalgaları', group: 'water', icon: 'waves', file: 1, src: 'B-waves', art: 'vast ocean waves under full moon', desc: 'Geniş ve derin dalgalar.' },
    { id: 'beach', name: 'Sahil dalgaları', group: 'water', icon: 'waves', file: 1, src: 'M', art: 'waves washing on sandy beach at twilight', desc: 'Kıyıya vuran köpüklü dalgalar.' },
    { id: 'waterfall', name: 'Şelale', group: 'water', icon: 'drop', file: 1, src: 'M', art: 'majestic waterfall in a misty night forest', desc: 'Güçlü ve sürekli su akışı.' },
    { id: 'stream', name: 'Dere', group: 'water', icon: 'drop', file: 1, src: 'B-stream', art: 'clear forest stream over mossy stones', desc: 'Taşlar arasından akan berrak dere.' },
    { id: 'river', name: 'Nehir', group: 'water', icon: 'waves', file: 1, src: 'M', art: 'wide calm river in a valley at dusk', desc: 'Geniş ve derin akan nehir.' },
    { id: 'waterflow', name: 'Hafif su akışı', group: 'water', icon: 'drop', art: 'small gentle water trickle among pebbles', desc: 'Sakin, şırıldayan su (sentez).' },
    { id: 'droplets', name: 'Su damlaları', group: 'water', icon: 'drop', file: 1, src: 'M', art: 'water droplets falling into a still pool, ripples', desc: 'Damlayan su.' },
    { id: 'underwater', name: 'Su altı', group: 'water', icon: 'waves', file: 1, src: 'M', art: 'deep underwater scene with light rays', desc: 'Boğuk, derin su altı ambiyansı.' },
    { id: 'whale', name: 'Balina şarkısı', group: 'water', icon: 'waves', file: 1, src: 'M', art: 'humpback whale swimming in deep blue ocean', desc: 'Uzaktan gelen balina sesleri.' },
    { id: 'seagulls', name: 'Martılar', group: 'water', icon: 'bird', file: 1, src: 'M', art: 'seagulls flying over a harbour at sunrise', desc: 'Kıyıda martılar.' },
    { id: 'sailboat', name: 'Yelkenli', group: 'water', icon: 'waves', file: 1, src: 'M', art: 'sailboat on calm sea at night under stars', desc: 'Yelkenli teknede dalga ve ahşap sesleri.' },
    { id: 'breathwaves', name: 'Nefes dalgaları', group: 'water', icon: 'waves', art: 'calm sea with slow waves, meditative', desc: '10 saniyelik ritimle gelen dalgalar (sentez, ≈6 nefes/dk).' },
    { id: 'birds', name: 'Kuş sesleri', group: 'forest', icon: 'bird', file: 1, src: 'M', art: 'songbirds on branches in morning forest light', desc: 'Sabah cıvıltıları ve ötüşler.' },
    { id: 'birds-far', name: 'Uzak kuş sesleri', group: 'forest', icon: 'bird', art: 'birds far away over misty hills', desc: 'Uzaktan, yankılı ötüşler (sentez).' },
    { id: 'forest', name: 'Doğal orman atmosferi', group: 'forest', icon: 'tree', file: 1, src: 'B-birds', art: 'enchanted forest with tall trees and soft light', desc: 'Kuşlarla dolu orman.' },
    { id: 'forest-night', name: 'Gece ormanı', group: 'forest', icon: 'moon', file: 1, src: 'B-night', art: 'dark forest at night with fireflies and moon', desc: 'Yaz gecesi, cırcır böcekleri.' },
    { id: 'crickets', name: 'Cırcır böcekleri', group: 'forest', icon: 'cricket', file: 1, src: 'M', art: 'summer meadow at night with fireflies', desc: 'Yaz gecesi cırcır böcekleri.' },
    { id: 'wind', name: 'Rüzgâr', group: 'forest', icon: 'wind', file: 1, src: 'M', art: 'wind blowing through tall pine trees', desc: 'Ağaçlar arasında esen rüzgâr.' },
    { id: 'leaves', name: 'Yaprak hışırtısı', group: 'forest', icon: 'leaf', art: 'autumn leaves swirling in the wind', desc: 'Rüzgârda hışırdayan yapraklar (sentez).' },
    { id: 'frog', name: 'Kurbağalar', group: 'forest', icon: 'leaf', file: 1, src: 'M', art: 'frog on a lily pad in a pond at night', desc: 'Gölde kurbağa sesleri.' },
    { id: 'owl', name: 'Baykuş', group: 'forest', icon: 'bird', file: 1, src: 'M', art: 'owl on a branch under full moon', desc: 'Gece baykuşu.' },
    { id: 'jungle', name: 'Yağmur ormanı', group: 'forest', icon: 'tree', file: 1, src: 'M', art: 'lush tropical rainforest with mist', desc: 'Canlı tropikal orman.' },
    { id: 'fireplace', name: 'Şömine', group: 'other', icon: 'flame', file: 1, src: 'B-fire', art: 'cozy fireplace with crackling fire, warm room', desc: 'Sıcak, çıtırdayan şömine.' },
    { id: 'campfire', name: 'Kamp ateşi', group: 'other', icon: 'flame', file: 1, src: 'M', art: 'campfire under starry sky in the mountains', desc: 'Açık havada çıtırdayan ateş.' },
    { id: 'wind-open', name: 'Rüzgâr (açık alan)', group: 'other', icon: 'wind', file: 1, src: 'M', art: 'wind over open grassland hills at night', desc: 'Açık arazide esen rüzgâr.' },
    { id: 'snowstorm', name: 'Kar fırtınası', group: 'other', icon: 'snow', file: 1, src: 'M', art: 'snowstorm in a winter forest at night', desc: 'Uğuldayan kış fırtınası.' },
    { id: 'night', name: 'Gece atmosferi', group: 'other', icon: 'moon', file: 1, src: 'M', art: 'quiet village at night under the stars', desc: 'Sessiz köy gecesi.' },
    { id: 'cave', name: 'Mağara ambiyansı', group: 'other', icon: 'cave', art: 'glowing crystal cave with water drops', desc: 'Yankılanan damlalar (sentez).' },
    { id: 'library', name: 'Kütüphane ambiyansı', group: 'other', icon: 'book', file: 1, src: 'M', art: 'old library with warm lamps and bookshelves at night', desc: 'Sessiz okuma salonu.' },
    { id: 'cafe', name: 'Kafe', group: 'other', icon: 'home', file: 1, src: 'M', art: 'cozy cafe interior at night, warm lights, rain outside', desc: 'Hafif sohbet ve fincan sesleri.' },
    { id: 'temple', name: 'Tapınak', group: 'other', icon: 'bowl', file: 1, src: 'M', art: 'serene mountain temple at dawn with mist', desc: 'Huzurlu tapınak ambiyansı.' },
    { id: 'train', name: 'Tren yolculuğu', group: 'other', icon: 'home', file: 1, src: 'M', art: 'night train window view with passing lights', desc: 'Raylarda ritmik tren sesi.' },
    { id: 'cat', name: 'Kedi mırlaması', group: 'other', icon: 'heart', file: 1, src: 'M', art: 'cat sleeping peacefully on a blanket by the window', desc: 'Sakinleştirici mırlama.' },
    { id: 'wind-chimes', name: 'Rüzgâr çanları', group: 'other', icon: 'sparkle', file: 1, src: 'M', art: 'wind chimes on a porch at twilight', desc: 'Esintide çınlayan çanlar.' },
    { id: 'clock', name: 'Saat tik-tak', group: 'other', icon: 'clock', file: 1, src: 'M', art: 'antique clock in a dim room', desc: 'Düzenli tik-tak.' },
    { id: 'keyboard', name: 'Klavye', group: 'other', icon: 'book', file: 1, src: 'M', art: 'mechanical keyboard on a desk at night, lamp light', desc: 'Yazı yazma sesi.' },
    { id: 'vinyl', name: 'Plak cızırtısı', group: 'other', icon: 'music', file: 1, src: 'M', art: 'vinyl record player spinning, warm light', desc: 'Sıcak plak cızırtısı.' },
    { id: 'fan', name: 'Vantilatör', group: 'other', icon: 'wind', file: 1, src: 'M', art: 'ceiling fan in a dim bedroom at night', desc: 'Düzenli vantilatör uğultusu.' },
    { id: 'piano', name: 'Hafif piyano', group: 'music', icon: 'piano', mono: true, music: true, art: 'grand piano in moonlit room', desc: 'Her seferinde yeniden üretilen sakin piyano.' },
    { id: 'pad', name: 'Atmosferik müzik', group: 'music', icon: 'music', mono: true, music: true, art: 'aurora borealis over snowy mountains', desc: 'Yavaş nefes alan sıcak akorlar.' },
    { id: 'atmos', name: 'Yumuşak atmosferik ses', group: 'music', icon: 'sparkle', mono: true, music: true, art: 'nebula clouds in space, soft glow', desc: 'Yüksek, havadar ve parlak doku.' },
    { id: 'drone', name: 'Derin ambiyans', group: 'music', icon: 'music', mono: true, music: true, art: 'deep cosmic void with distant galaxy', desc: 'Düşük, sarıp sarmalayan drone.' },
    { id: 'bowls', name: 'Tibet çanakları', group: 'music', icon: 'bowl', mono: true, music: true, art: 'tibetan singing bowls with candles', desc: 'Uzun çınlayan çanak vuruşları (sentez).' },
    { id: 'singing-bowl', name: 'Şarkı söyleyen çanak', group: 'music', icon: 'bowl', file: 1, src: 'M', art: 'brass singing bowl glowing on a meditation cushion', desc: 'Gerçek çanak kaydı.' },
    { id: 'medmusic', name: 'Meditasyon müziği', group: 'music', icon: 'lotus', mono: true, music: true, art: 'lotus flower on calm lake at night', desc: 'Sakin akorlar ve çanak vuruşları.' },
    { id: 'electronic', name: 'Hafif elektronik ambiyans', group: 'music', icon: 'pulse', mono: true, music: true, art: 'neon synthwave horizon at night', desc: 'Yumuşak arpejler ve yankılar.' },
    { id: 'white', name: 'Beyaz gürültü', group: 'noise', icon: 'noise', art: 'abstract white static light particles', desc: 'Tüm frekanslarda eşit güç yoğunluğu.' },
    { id: 'pink', name: 'Pembe gürültü', group: 'noise', icon: 'noise', art: 'abstract pink and violet soft light waves', desc: 'Frekans arttıkça güç yoğunluğu azalır (1/f).' },
    { id: 'brown', name: 'Kahverengi gürültü', group: 'noise', icon: 'noise', art: 'abstract deep amber and brown smoke waves', desc: 'Düşük frekanslar baskın (1/f²).' }
  ];
  const SOURCES = {
    calm: { by: 'Zuvji — Calm rain (kesit, EQ ve MP3 dönüşümü)', lic: 'CC BY-SA 4.0', url: 'https://commons.wikimedia.org/wiki/File:Calm_rain.wav' },
    drizzle: { by: 'Mijesty — Sound of light rainfall (kesit, EQ ve MP3 dönüşümü)', lic: 'CC BY-SA 4.0', url: 'https://commons.wikimedia.org/wiki/File:Sound_of_light_rainfall.ogg' },
    M: { by: 'Moodist (remvze/moodist) ses kütüphanesi', lic: 'Pixabay İçerik Lisansı / CC0', url: 'https://github.com/remvze/moodist' },
    'B-storm': { by: 'Digifish music (Freesound #41739), düzenleme: Porrumentzio', lic: 'CC BY', url: 'https://freesound.org/people/digifishmusic/sounds/41739/' },
    'B-waves': { by: 'Luftrum (Freesound #48412), düzenleme: Porrumentzio', lic: 'CC BY', url: 'https://freesound.org/people/Luftrum/sounds/48412/' },
    'B-stream': { by: 'gluckose (Freesound #333987)', lic: 'CC0', url: 'https://freesound.org/people/gluckose/sounds/333987/' },
    'B-birds': { by: 'kvgarlic (Freesound #156826), düzenleme: Porrumentzio', lic: 'CC0', url: 'https://freesound.org/people/kvgarlic/sounds/156826/' },
    'B-night': { by: 'Lisa Redfern (SoundBible)', lic: 'Kamu malı', url: 'https://soundbible.com/2083-Crickets-Chirping-At-Night.html' },
    'B-fire': { by: 'ezwa (SoundBible)', lic: 'Kamu malı', url: 'https://soundbible.com/1543-Fireplace.html' }
  };
  const GROUPS = { rain: 'Yağmur', water: 'Su', forest: 'Orman', other: 'Diğer', music: 'Müzik ve ambiyans', noise: 'Gürültü' };
  const GROUP_COLORS = { rain: C.rain, water: C.water, forest: C.forest, other: C.fire, music: C.music, noise: C.noise };
  const SOUND_MAP = {}; SOUNDS.forEach((x) => { x.colors = GROUP_COLORS[x.group]; SOUND_MAP[x.id] = x; });

  /* ---------- Hazır profiller ---------- */
  const P = [
    // Uyku merkezi
    { id: 'sleep-fall', name: 'Uykuya dalmak', icon: 'moon', colors: C.night, cats: ['sleep'], pop: 96, desc: 'Sakin yağmur ve uzakta esen rüzgâr.', layers: [s('rain-calm', 0.48), s('wind-open', 0.08), optS('pink', 0.12, 'Pembe gürültü'), bin(150, 2, 0.1, true, 'Delta binaural (2 Hz)')] },
    { id: 'sleep-night', name: 'Gece boyunca rahatlatıcı sesler', icon: 'stars', colors: C.night, cats: ['sleep'], pop: 80, desc: 'Okyanus ve hafif rüzgâr. Kahverengi gürültü isteğe bağlı.', layers: [s('ocean', 0.45), s('wind-open', 0.08), optS('brown', 0.2, 'Kahverengi gürültü'), tone(174, 0.06, true)] },
    { id: 'sleep-rain', name: 'Yağmur sesiyle uyumak', icon: 'rain', colors: C.rain, cats: ['sleep'], pop: 98, desc: 'Yumuşak yağmur ve yakından gelen damlalar.', layers: [s('rain-calm', 0.44), s('rain-drizzle', 0.14), tone(432, 0.07, true)] },
    { id: 'sleep-ocean', name: 'Okyanus sesiyle uyumak', icon: 'waves', colors: C.water, cats: ['sleep'], pop: 90, desc: 'Yavaş okyanus dalgaları. Derin ton isteğe bağlı.', layers: [s('ocean', 0.6), optS('drone', 0.18, 'Derin ton'), optS('pink', 0.18, 'Pembe gürültü')] },
    { id: 'sleep-forest', name: 'Orman ambiyansıyla uyumak', icon: 'tree', colors: C.forest, cats: ['sleep'], pop: 74, desc: 'Gece ormanı, hafif rüzgâr ve cırcır böcekleri.', layers: [s('forest-night', 0.55), s('wind', 0.15), s('crickets', 0.18)] },
    { id: 'sleep-mind', name: 'Zihni dinlendirmek', icon: 'brain', colors: C.mind, cats: ['sleep', 'mind'], pop: 70, desc: 'Havadar dokular ve sakin su sesi.', layers: [s('atmos', 0.38), s('waterflow', 0.3), bin(200, 4, 0.1, true, 'Theta binaural (4 Hz)')] },
    { id: 'sleep-calm', name: 'Gece sakinliği', icon: 'moon', colors: C.night, cats: ['sleep'], pop: 66, desc: 'Sessiz bir gecenin hafif dokusu.', layers: [s('night', 0.55), optS('drone', 0.16, 'Derin ton')] },
    { id: 'sleep-fire', name: 'Şömine sesiyle uyumak', icon: 'flame', colors: C.fire, cats: ['sleep'], pop: 78, desc: 'Çıtırdayan şömine, camda yağmur.', layers: [s('fireplace', 0.6), s('rain-window', 0.18), s('wind', 0.08)] },
    { id: 'sleep-white', name: 'Beyaz gürültü', icon: 'noise', colors: C.noise, cats: ['sleep', 'white'], pop: 72, desc: 'Ortam seslerini maskelemek için düz beyaz gürültü.', layers: [s('white', 0.45)] },
    { id: 'sleep-pink', name: 'Pembe gürültü', icon: 'noise', colors: ['#9d174d', '#1e1b4b'], cats: ['sleep', 'pink'], pop: 76, desc: 'Beyaz gürültüden daha yumuşak, dengeli uyku gürültüsü.', layers: [s('pink', 0.5)] },
    { id: 'sleep-brown', name: 'Kahverengi gürültü', icon: 'noise', colors: ['#78350f', '#1c1917'], cats: ['sleep', 'brown'], pop: 82, desc: 'Derin, gürleyen ve tok uyku gürültüsü.', layers: [s('brown', 0.55)] },
    { id: 'p-rainy-night', name: 'Yağmurlu Gece', icon: 'rain', colors: C.rain, cats: ['sleep'], featured: true, pop: 99, desc: 'Sakin yağmur ve uzaktan gelen gök gürültüsü.', layers: [s('rain-calm', 0.52), s('thunder', 0.11), tone(432, 0.06, true, '432 Hz frekans katmanı')] },
    { id: 'p-ocean-sleep', name: 'Okyanus Uykusu', icon: 'waves', colors: C.water, cats: ['sleep'], featured: true, pop: 93, desc: 'Okyanus dalgaları ve hafif rüzgâr.', layers: [s('ocean', 0.55), s('wind-open', 0.09), optS('drone', 0.22, 'Derin ton'), optS('pink', 0.18, 'Pembe gürültü')] },
    { id: 'p-forest-night', name: 'Orman Gecesi', icon: 'tree', colors: C.forest, cats: ['sleep'], featured: true, pop: 85, desc: 'Gece ormanı, rüzgâr, cırcır böcekleri ve uzak kuşlar.', layers: [s('forest-night', 0.45), s('wind-open', 0.09), s('crickets', 0.08), s('birds', 0.06)] },
    { id: 'p-deep-rest', name: 'Derin Dinlenme', icon: 'moon', colors: ['#3b0764', '#0b1027'], cats: ['sleep', 'mind', 'stress'], featured: true, pop: 88, desc: 'Sakin yağmur. Ek atmosfer ve kahverengi gürültü isteğe bağlı.', layers: [optS('brown', 0.42, 'Kahverengi gürültü'), s('rain-calm', 0.3), optS('atmos', 0.14, 'Atmosfer')] },

    // Rahatlama & stres
    { id: 'r-daily', name: 'Günlük rahatlama', icon: 'lotus', colors: C.med, cats: ['relax'], pop: 84, desc: 'Dere sesi ve uzaktan kuşlar. Akorlar isteğe bağlı.', layers: [s('stream', 0.4), s('birds', 0.12), optS('pad', 0.22, 'Akorlar')] },
    { id: 'r-quiet', name: 'Sessiz ortam', icon: 'sparkle', colors: C.mind, cats: ['relax', 'stress'], pop: 60, desc: 'Neredeyse sessiz; yalnızca yumuşak bir zemin.', layers: [s('pink', 0.14), s('atmos', 0.14)] },
    { id: 'r-nature', name: 'Doğa ile dinlenme', icon: 'tree', colors: C.forest, cats: ['relax', 'nature'], pop: 82, desc: 'Orman atmosferi ve dere.', layers: [s('forest', 0.5), s('stream', 0.28)] },
    { id: 'r-rain', name: 'Yağmur sesi', icon: 'rain', colors: C.rain, cats: ['relax', 'stress'], pop: 91, desc: 'Sade ve sakin hafif yağmur.', layers: [s('rain-drizzle', 0.53)] },
    { id: 'r-sea', name: 'Deniz dalgaları', icon: 'waves', colors: C.water, cats: ['relax', 'stress', 'nature'], pop: 87, desc: 'Kıyıya vuran dalgalar.', layers: [s('beach', 0.6)] },
    { id: 'r-forest', name: 'Orman atmosferi', icon: 'leaf', colors: C.forest, cats: ['relax', 'nature'], pop: 75, desc: 'Kuşlar, yapraklar ve rüzgâr.', layers: [s('forest', 0.6), s('wind-open', 0.08)] },
    { id: 'r-piano', name: 'Hafif piyano', icon: 'piano', colors: C.music, cats: ['relax', 'stress'], pop: 79, desc: 'Sakin piyano, camda hafif yağmur.', layers: [s('piano', 0.55), s('rain-window', 0.14)] },
    { id: 'r-medmusic', name: 'Meditasyon müzikleri', icon: 'lotus', colors: C.med, cats: ['relax'], pop: 73, desc: 'Akorlar ve çanak vuruşları.', layers: [s('medmusic', 0.55)] },
    { id: 'r-breath', name: 'Nefes egzersizi eşliğinde sesler', icon: 'breath', colors: C.water, cats: ['relax', 'stress'], breath: true, pop: 77, desc: '10 saniyelik dalga ritmi: dalga gelirken nefes al, çekilirken ver.', layers: [s('breathwaves', 0.5), s('drone', 0.18)] },
    { id: 's-unwind', name: 'Gerginliği bırak', icon: 'leaf', colors: C.mind, cats: ['stress'], pop: 81, desc: 'Sakin yağmur ve isteğe bağlı 396 Hz.', layers: [s('rain-calm', 0.42), optS('drone', 0.24, 'Derin ton'), tone(396, 0.06, true)] },
    { id: 's-evening', name: 'Akşam sakinliği', icon: 'moon', colors: C.night, cats: ['stress', 'relax'], pop: 68, desc: 'Gece atmosferi ve sakin piyano.', layers: [s('night', 0.4), s('piano', 0.35)] },

    // Odaklanma & ders
    { id: 'f-deep', name: 'Derin odaklanma', icon: 'target', colors: C.focus, cats: ['focus', 'study'], pop: 92, desc: 'Kahverengi gürültü; dikkat dağıtan sesleri maskeler.', layers: [s('brown', 0.5), bin(220, 10, 0.08, true, 'Alpha binaural (10 Hz)'), bin(220, 16, 0.08, true, 'Beta binaural (16 Hz)')] },
    { id: 'f-library', name: 'Kütüphane ortamı', icon: 'book', colors: ['#334155', '#0f172a'], cats: ['focus', 'study'], pop: 86, desc: 'Sessiz oda tonu, sayfa sesleri.', layers: [s('library', 0.55), optS('pink', 0.08, 'Pembe gürültü'), bin(200, 10, 0.08, true, 'Alpha binaural (10 Hz)')] },
    { id: 'f-rain', name: 'Yağmur altında çalışma', icon: 'rain', colors: C.rain, cats: ['focus', 'study'], pop: 90, desc: 'Camda yağmur, hafif oda tonu.', layers: [s('rain-window', 0.14), s('rain-calm', 0.43), optS('brown', 0.12, 'Kahverengi gürültü'), bin(220, 14, 0.08, true, 'Beta binaural (14 Hz)')] },
    { id: 'f-white', name: 'Beyaz gürültü', icon: 'noise', colors: C.noise, cats: ['focus', 'white'], pop: 70, desc: 'Parlak, maskeleyici beyaz gürültü.', layers: [s('white', 0.4), bin(220, 10, 0.08, true, 'Alpha binaural (10 Hz)')] },
    { id: 'f-pink', name: 'Pembe gürültü', icon: 'noise', colors: ['#9d174d', '#1e1b4b'], cats: ['focus', 'pink', 'study'], pop: 74, desc: 'Dengeli pembe gürültü.', layers: [s('pink', 0.45), bin(220, 10, 0.08, true, 'Alpha binaural (10 Hz)')] },
    { id: 'f-brown', name: 'Kahverengi gürültü', icon: 'noise', colors: ['#78350f', '#1c1917'], cats: ['focus', 'brown', 'study'], pop: 88, desc: 'Derin ve tok kahverengi gürültü.', layers: [s('brown', 0.5), bin(220, 16, 0.08, true, 'Beta binaural (16 Hz)')] },
    { id: 'f-electro', name: 'Hafif elektronik ambiyans', icon: 'pulse', colors: C.energy, cats: ['focus', 'energy'], pop: 78, desc: 'Yumuşak arpejler ve sıcak akorlar.', layers: [s('electronic', 0.5), bin(220, 16, 0.07, true, 'Beta binaural (16 Hz)')] },
    { id: 'f-piano', name: 'Sakin piyano', icon: 'piano', colors: C.music, cats: ['focus', 'study'], pop: 80, desc: 'Arka planda dikkat çekmeyen piyano.', layers: [s('piano', 0.45), s('pink', 0.06), bin(220, 10, 0.07, true, 'Alpha binaural (10 Hz)')] },

    // Meditasyon
    { id: 'm-morning', name: 'Sabah meditasyonu', icon: 'sun', colors: ['#0e7490', '#312e81'], cats: ['meditation'], pop: 76, desc: 'Kuşlar, dere ve havadar doku.', layers: [s('birds', 0.3), s('stream', 0.25), optS('atmos', 0.22, 'Atmosfer')] },
    { id: 'm-evening', name: 'Akşam meditasyonu', icon: 'moon', colors: C.night, cats: ['meditation'], pop: 71, desc: 'Cırcır böcekleri, derin ambiyans ve çanaklar.', layers: [s('crickets', 0.18), s('drone', 0.28), s('bowls', 0.3)] },
    { id: 'm-breath', name: 'Nefes meditasyonu', icon: 'breath', colors: C.water, cats: ['meditation'], breath: true, pop: 83, desc: 'Nefes dalgaları ile ritmik nefes.', layers: [s('breathwaves', 0.45), s('drone', 0.2)] },
    { id: 'm-silent', name: 'Sessiz meditasyon', icon: 'sparkle', colors: C.mind, cats: ['meditation'], pop: 58, desc: 'Çok düşük seviyede zemin; başta ve sonda çan.', layers: [s('pink', 0.1), s('drone', 0.08)] },
    { id: 'm-nature', name: 'Doğa meditasyonu', icon: 'tree', colors: C.forest, cats: ['meditation', 'nature'], pop: 74, desc: 'Orman, dere ve rüzgâr.', layers: [s('forest', 0.4), s('stream', 0.3), s('wind', 0.1)] },
    { id: 'm-bowls', name: 'Tibet çanakları', icon: 'bowl', colors: C.med, cats: ['meditation'], pop: 86, desc: 'Çınlayan çanaklar ve derin zemin.', layers: [s('bowls', 0.6), s('drone', 0.14)] },
    { id: 'm-water', name: 'Su sesleri', icon: 'drop', colors: C.water, cats: ['meditation', 'nature'], pop: 70, desc: 'Şırıldayan su ve dere.', layers: [s('river', 0.17), s('stream', 0.42)] },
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
    { id: 'z-alpha', name: 'Alpha dinlenme', icon: 'headphones', colors: C.mind, cats: ['mind', 'relax'], headphones: true, pop: 69, desc: '10 Hz fark (alpha aralığı) ve hafif yağmur. Kulaklık gerekir.', layers: [bin(200, 10, 0.24), s('rain-calm', 0.3)] },

    // Doğa
    { id: 'field-dawn', name: 'Şafakta orman', icon: 'tree', colors: C.forest, cats: ['nature'], pop: 0, desc: 'Orman uğultusunun içinde kuşlar ve uzakta akan bir dere.', layers: [s('forest', .47), s('birds', .23), s('stream', .13)] },
    { id: 'field-cabin', name: 'Yağmurlu bir akşam', icon: 'rain', colors: C.rain, cats: ['nature'], pop: 0, desc: 'Pencerede yağmur, içeride hafif bir şömine sesi.', layers: [s('rain-window', .52), s('fireplace', .17)] },
    { id: 'field-bay', name: 'Issız koy', icon: 'waves', colors: C.water, cats: ['nature'], pop: 0, desc: 'Kıyıya vuran dalgalar, uzaktan gelen martılar ve esinti.', layers: [s('beach', .53), s('seagulls', .10), s('wind-open', .09)] },
    { id: 'field-dusk', name: 'Ormanda gece', icon: 'moon', colors: C.forest, cats: ['nature'], pop: 0, desc: 'Gece ormanı, aralıklı baykuş sesleri ve hafif bir nehir uğultusu.', layers: [s('forest-night', .52), s('owl', .15), s('river', .12)] },
    { id: 'n-camp', name: 'Kamp gecesi', icon: 'flame', colors: C.fire, cats: ['nature'], pop: 72, desc: 'Kamp ateşi, cırcır böcekleri, gece ormanı.', layers: [s('campfire', 0.5), s('crickets', 0.18), s('forest-night', 0.2)] },
    { id: 'n-river', name: 'Nehir kenarı', icon: 'waves', colors: C.water, cats: ['nature'], pop: 71, desc: 'Nehir ve kuş sesleri.', layers: [s('river', 0.5), s('birds', 0.24)] },
    { id: 'n-storm', name: 'Fırtına', icon: 'storm', colors: C.rain, cats: ['nature'], pop: 65, desc: 'Gök gürültülü sağanak ve rüzgâr.', layers: [s('rain-thunder', 0.6), s('wind-open', 0.18)] },

    // Gerçek kayıtlarla yeni profiller
    { id: 'x-tent', name: 'Çadırda yağmurlu gece', icon: 'rain', colors: C.forest, cats: ['sleep', 'nature'], pop: 89, desc: 'Çadırda yağmur ve uzakta cırcır böcekleri. Kamp ateşi isteğe bağlı.', layers: [s('rain-tent', 0.15), s('rain-calm', 0.38), optS('campfire', 0.1, 'Kamp ateşi'), s('crickets', 0.05)] },
    { id: 'x-cat', name: 'Kedi ve şömine', icon: 'heart', colors: C.fire, cats: ['sleep', 'relax'], pop: 84, desc: 'Mırlayan kedi, çıtırdayan şömine, camda yağmur.', layers: [s('cat', 0.4), s('fireplace', 0.4), s('rain-window', 0.2)] },
    { id: 'x-train', name: 'Gece treni', icon: 'moon', colors: C.night, cats: ['sleep', 'focus'], pop: 80, desc: 'Ritmik tren yolculuğu ve camda yağmur.', layers: [s('train', 0.5), s('rain-window', 0.22)] },
    { id: 'x-cafe', name: 'Yağmurlu kafe', icon: 'home', colors: ['#78350f', '#1e1b4b'], cats: ['focus', 'study'], pop: 87, desc: 'Kafe uğultusu, dışarıda yağmur. Odaklanmak için sosyal bir arka plan.', layers: [s('cafe', 0.45), s('rain-calm', 0.25), bin(220, 14, 0.07, true, 'Beta binaural (14 Hz)')] },
    { id: 'x-harbour', name: 'Liman sabahı', icon: 'sun', colors: C.water, cats: ['energy', 'relax', 'nature'], pop: 74, desc: 'Martılar, kıyı dalgaları ve rüzgâr çanları.', layers: [s('seagulls', 0.3), s('beach', 0.45), s('wind-chimes', 0.2)] },
    { id: 'x-deep', name: 'Balinalarla derinlik', icon: 'waves', colors: ['#0c4a6e', '#0b1027'], cats: ['mind', 'sleep'], pop: 77, desc: 'Su altı ambiyansı ve uzak balina şarkıları.', layers: [s('underwater', 0.45), s('whale', 0.35)] },
    { id: 'x-temple', name: 'Tapınak sabahı', icon: 'bowl', colors: C.med, cats: ['meditation'], pop: 82, desc: 'Tapınak ambiyansı, gerçek şarkı söyleyen çanak ve kuşlar.', layers: [s('temple', 0.4), s('singing-bowl', 0.35), s('birds', 0.15)] },
    { id: 'x-jungle', name: 'Yağmur ormanı', icon: 'tree', colors: C.forest, cats: ['nature', 'energy'], pop: 70, desc: 'Canlı tropikal orman ve damlalar.', layers: [s('jungle', 0.5), s('droplets', 0.2)] },
    { id: 'x-pond', name: 'Gece göleti', icon: 'moon', colors: C.night, cats: ['sleep', 'nature'], pop: 72, desc: 'Kurbağalar, baykuş ve gece ormanı.', layers: [s('frog', 0.4), s('owl', 0.2), s('forest-night', 0.3)] },
    { id: 'x-desk', name: 'Gece mesaisi', icon: 'book', colors: ['#334155', '#0f172a'], cats: ['focus', 'study'], pop: 76, desc: 'Klavye, saat tik-takı ve plak cızırtısı.', layers: [s('keyboard', 0.25), s('clock', 0.15), s('vinyl', 0.3), s('rain-window', 0.15)] },
    // Gürültü varyasyonları
    { id: 'w-rain', name: 'Beyaz gürültü + yağmur', icon: 'noise', colors: C.noise, cats: ['white'], pop: 62, desc: 'Beyaz gürültü ile hafif yağmur.', layers: [s('white', 0.3), s('rain-calm', 0.4)] },
    { id: 'w-sea', name: 'Beyaz gürültü + deniz', icon: 'noise', colors: C.noise, cats: ['white'], pop: 58, desc: 'Beyaz gürültü ile sahil dalgaları.', layers: [s('white', 0.28), s('beach', 0.4)] },
    { id: 'pk-rain', name: 'Pembe gürültü + yağmur', icon: 'noise', colors: ['#9d174d', '#1e1b4b'], cats: ['pink'], pop: 66, desc: 'Pembe gürültü ile hafif yağmur.', layers: [s('pink', 0.35), s('rain-calm', 0.4)] },
    { id: 'pk-ocean', name: 'Pembe gürültü + okyanus', icon: 'noise', colors: ['#9d174d', '#1e1b4b'], cats: ['pink'], pop: 63, desc: 'Pembe gürültü ile okyanus.', layers: [s('pink', 0.32), s('ocean', 0.45)] },
    { id: 'br-fire', name: 'Kahverengi gürültü + şömine', icon: 'noise', colors: ['#78350f', '#1c1917'], cats: ['brown'], pop: 64, desc: 'Derin gürültü ve şömine.', layers: [s('brown', 0.4), s('fireplace', 0.35)] },
    { id: 'br-rain', name: 'Kahverengi gürültü + yağmur', icon: 'noise', colors: ['#78350f', '#1c1917'], cats: ['brown'], pop: 70, desc: 'Derin gürültü ve hafif yağmur.', layers: [s('brown', 0.4), s('rain-calm', 0.35)] },

    // Frekans koleksiyonları
    { id: 'hz432-rain', name: '432 Hz + Yağmur', icon: 'sine', colors: ['#4338ca', '#0b1027'], cats: ['relax'], hz: 432, pop: 83, desc: 'Hafif yağmur üzerinde düşük seviyede 432 Hz.', layers: [s('rain-calm', 0.45), tone(432, 0.1)] },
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
    { id: 'nature', name: 'Doğa sesleri', icon: 'tree', colors: ['#15803d', '#0e7490'], route: '#/nature', desc: '50+ gerçek ve sentez ses, istediğin gibi karıştır' },
    { id: 'white', name: 'Beyaz gürültü', icon: 'noise', colors: ['#64748b', '#1e293b'], route: '#/noise/white', desc: 'Eşit güç yoğunluğu' },
    { id: 'pink', name: 'Pembe gürültü', icon: 'noise', colors: ['#be185d', '#312e81'], route: '#/noise/pink', desc: 'Dengeli ve yumuşak' },
    { id: 'brown', name: 'Kahverengi gürültü', icon: 'noise', colors: ['#92400e', '#292524'], route: '#/noise/brown', desc: 'Derin ve tok' }
  ];
  const CAT_MAP = {}; CATS.forEach((c) => (CAT_MAP[c.id] = c));
  const CAT_PRESETS = {
    sleep: ['x-tent', 'x-cat', 'x-train', 'x-pond', 'sleep-fall', 'sleep-night', 'sleep-rain', 'sleep-ocean', 'sleep-forest', 'sleep-mind', 'sleep-calm', 'sleep-fire', 'sleep-white', 'sleep-pink', 'sleep-brown'],
    sleepProfiles: ['p-rainy-night', 'p-ocean-sleep', 'p-forest-night', 'p-deep-rest'],
    relax: ['x-cat', 'r-daily', 'r-quiet', 'r-nature', 'r-rain', 'r-sea', 'r-forest', 'r-piano', 'r-medmusic', 'r-breath'],
    stress: ['s-unwind', 'r-breath', 'r-rain', 'r-sea', 's-evening', 'r-quiet', 'r-piano', 'p-deep-rest'],
    focus: ['x-cafe', 'x-desk', 'f-deep', 'f-library', 'f-rain', 'f-white', 'f-pink', 'f-brown', 'f-electro', 'f-piano'],
    study: ['f-library', 'x-cafe', 'x-desk', 'f-rain', 'f-brown', 'f-piano', 'f-pink', 'f-deep', 'f-white', 'f-electro'],
    meditation: ['x-temple', 'm-morning', 'm-evening', 'm-breath', 'm-silent', 'm-nature', 'm-bowls', 'm-water', 'm-piano', 'm-atmos', 'm-theta'],
    energy: ['x-harbour', 'e-morning', 'e-electro', 'e-waterfall', 'e-528', 'e-beta'],
    mind: ['x-deep', 'z-pause', 'z-cloud', 'sleep-mind', 'z-cave', 'z-snow', 'z-alpha', 'p-deep-rest', 'm-atmos'],
    nature: ['field-dawn', 'field-cabin', 'field-bay', 'field-dusk', 'x-tent', 'x-jungle', 'x-pond', 'x-harbour', 'r-nature', 'n-river', 'n-camp', 'n-storm', 'r-forest', 'm-water'],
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
    { id: 'c-rainy-night', name: 'Yağmurlu Gece', icon: 'rain', colors: ['#1e3a8a', '#0b1027'], desc: 'Çiseleme, camda yağmur ve gök gürültüsü.', items: ['p:p-rainy-night', 'p:sleep-rain', 's:rain-calm', 's:rain-drizzle', 's:rain-window', 's:rain-thunder'] },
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
  const DAILY_MIXES = ['x-tent', 'x-cat', 'x-cafe', 'x-temple', 'p-rainy-night', 'r-daily', 'n-river', 'z-snow', 'm-morning', 'p-forest-night', 'hz432-ocean', 'sleep-fire', 'f-rain', 'z-cloud', 'n-camp', 'm-bowls', 'p-ocean-sleep', 'e-528'];

  window.FREQ_DATA = { SOURCES, SOUNDS, SOUND_MAP, GROUPS, GROUP_COLORS, PRESETS: P, PRESET_MAP, CATS, CAT_MAP, CAT_PRESETS, SOLF, SOLF_SCIENCE, BANDS, BINAURAL_NOTE, COLLECTIONS, COL_MAP, MOODS, DAILY_MIXES, C };
})();
