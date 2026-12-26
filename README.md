# FREQUENCY – Frekans, Ses ve Rahatlama

Uyku, rahatlama, meditasyon, odaklanma ve ders çalışma için kapsamlı bir **frekans ve ses merkezi**. Saf HTML5 + CSS3 + JavaScript, Web Audio API.

## Özellikler
- **61 ses**: 45'i gerçek doğa/ortam kaydı (`sounds/`, CC0 / Pixabay / CC BY / CC BY-SA / kamu malı — lisanslar uygulamada Profil › Ses kaynakları bölümünde ve aşağıda); diğerleri (müzik, piyano, çanaklar, beyaz/pembe/kahverengi gürültü, nefes dalgaları) Web Worker içinde prosedürel sentezlenir. Bir kayıt yüklenemezse oynatıcı hata mesajı gösterir.
- **Hazır profiller ve 17 koleksiyon**: Uyku merkezi, Rahatlama, Stres, Odaklanma, Ders çalışma, Meditasyon, Enerji, Zihinsel dinlenme.
- **Akıllı ses karıştırma stüdyosu**: katman ekle/çıkar, aç/kapat, ayrı seviye, oran çubuğu, isimlendirip kaydetme.
- **Frekans oluşturucu**: 1–20.000 Hz, logaritmik kaydırıcı, manuel giriş, 4 dalga biçimi, denge, kişisel koleksiyon.
- **Binaural stüdyosu**: sol/sağ kanal ayrı Hz (ChannelMerger ile gerçek stereo), otomatik fark hesaplama, Delta–Gamma hazır ayarları, L/R seviye ölçerleri, kayıt.
- **Solfeggio kütüphanesi**: 10 frekans, detay sayfaları; geleneksel inanış ve bilimsel bilgi ayrı etiketlerle; karşılaştırma aracı.
- **Zamanlayıcı + Fade Out**: ses saatine planlanan kademeli azaltma; 5–120 dk, özel süre, “Sabaha kadar”.
- **Pomodoro** (25/50 dk, 5/10 dk mola, otomatik mola, günlük istatistik), **meditasyon süresi + bitiş çanı**, **animasyonlu nefes rehberi**.
- **Gerçek zamanlı analizör** (AnalyserNode): spektrum, dalga, çubuklar, halka, seviye (dBFS).
- Favoriler, kişisel koleksiyonlar, geçmiş, kaldığın yerden devam, istatistik grafikleri, arama (isim/Hz/kategori/popülerlik/yeni).
- Akıllı öneri: “Bugün nasıl hissediyorsun?” + saat ve dinleme alışkanlığına göre kişiselleştirme.
- **Gerçekçi kapak fotoğrafları**: bütün ses, profil, koleksiyon, kategori ve frekans kartlarında (`covers/`). Çevrimiçi hizmet veya anahtar gerekmez.
- İsteğe bağlı yapay zekâ (kullanıcının kendi anahtarları, yalnızca cihazda saklanır):
  - **Pollinations**: yalnızca kullanıcının kendi karışımlarına özel kapak.
  - **Gemini**: ruh haline göre karışım tasarımı ve **Gemini TTS ile Türkçe sesli rehberli meditasyon** (tema, süre, ses, arka plan seçimi; kaydedilir).
- PWA: çevrimdışı çalışma, Ana Ekrana ekleme, kilit ekranı kontrolleri (Media Session).

## Veri
`js/store.js`: tercihler/favoriler/istatistik localStorage'da; karışımlar, koleksiyonlar, frekanslar IndexedDB'de. Firebase gibi bir bulut depo için `Store.Remote` adaptör noktası hazır.

## Kapaklar
`covers/` içindeki 34 fotoğraf RealVisXL V5 (ComfyUI) ile üretildi; gerçek yer veya olay göstermez.
- `covers/<ad>.webp` 800 px (oynatıcı, büyük kartlar), `covers/k/<ad>.webp` 400 px (listeler), `covers/hero.webp` ve `covers/hero-genis.webp` ana sayfa başlığı.
- Hangi kartın hangi fotoğrafı kullandığı `js/covers.js` başındaki tablodadır; bir kartı değiştirmek için anahtarını başka satıra taşımak yeterlidir.
- Bir fotoğrafı aynı adla değiştirirsen `sw.js` ve `js/journal.js` içindeki `frequency-photos-v1` sürümünü artır.

## Güvenlik
Bu bir sağlık veya tedavi uygulaması değildir. Frekanslara atfedilen şifa iddiaları bilimsel gerçek olarak sunulmaz; binaural etkiler kesin değildir. Güvenli varsayılan ses seviyesi, maksimum ses sınırı, kulaklık ve epilepsi uyarıları bulunur.

## Mobil notlar
iOS Safari'de ses ilk dokunuşla başlatılır, `navigator.audioSession = 'playback'` ve sessiz bir `<audio>` ile oynatma oturumu kurulur. Uygulama içinde sayfa değiştirmek sesi kesmez. Ekran kilitlendiğinde tarayıcı sesi durdurabilir; en iyi deneyim için Ana Ekrana ekleyin.

## Ses lisansları
- Moodist ses kütüphanesi (github.com/remvze/moodist): Pixabay İçerik Lisansı / CC0
- Blanket (github.com/rafaelmardojai/blanket): Okyanus — Luftrum (CC BY), Gök gürültülü yağmur — Digifish music (CC BY), Dere — gluckose (CC0), Orman — kvgarlic (CC0), Gece ormanı — Lisa Redfern (kamu malı), Şömine — ezwa (kamu malı)


### Yeni yağmur kayıtları

- [Calm rain](https://commons.wikimedia.org/wiki/File:Calm_rain.wav) — Zuvji, 2021. 02:55–03:57 arasındaki bölümden düşük frekanslar ve tizler yumuşatılarak MP3 oluşturuldu (`rain-calm.mp3`).
- [Sound of light rainfall](https://commons.wikimedia.org/wiki/File:Sound_of_light_rainfall.ogg) — Mijesty, 2023. 00:09–00:35 arasındaki bölümden rüzgâr uğultusu ve tizler azaltılarak MP3 oluşturuldu (`rain-drizzle.mp3`).

Bu iki kaydın özgün ve düzenlenmiş sürümleri [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) lisansı altındadır.
