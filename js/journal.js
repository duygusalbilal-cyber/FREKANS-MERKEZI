(() => {
  'use strict';
  const { pages, ic, fmtDur, esc } = App;
  const goal = () => Store.prefs().dailyMinutes || 15;
  const seconds = key => Store.state.stats.days[key] || 0;
  const percent = key => Math.min(100, Math.floor(seconds(key) / (goal() * 0.6)));
  const date = offset => {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() + offset);
    return d;
  };
  function summary() {
    const key = Store.today();
    return `<span class="jr-ring" style="--fill:${percent(key)}%">%${percent(key)}</span>
      <span><b>Dinleme günlüğü</b><small>Bugün ${fmtDur(seconds(key))} · Hedef ${goal()} dk</small></span>`;
  }
  App.refreshJournal = () => {
    const card = document.querySelector('.jr-links .jr-summary');
    if (card) card.innerHTML = summary();
  };
  App.journalCard = () => `<div class="jr-links">
    <button data-go="#/journal"><span class="jr-summary">${summary()}</span></button>
    <button data-go="#/offline">${ic('download')}<small>Çevrimdışı</small></button></div>`;
  const header = title => `<div class="phead"><button class="back" data-go="#/home" aria-label="Ana sayfa">${ic('back')}</button><h1>${title}</h1></div>`;
  const notes = () => Store.state.journal || {};
  pages.journal = () => {
    let selected = Store.today(), offset = 0, timer;
    return {
      html: header('Dinleme günlüğü') + `<div class="wrap jr">
        <section class="glass card-pad">
          <div class="jr-summary"></div>
          <label>Günlük hedef <select id="jrGoal">${[5,10,15,20,30,45,60].map(n => `<option value="${n}" ${goal() === n ? 'selected' : ''}>${n} dk</option>`).join('')}</select></label>
        </section>
        <section class="glass card-pad">
          <div class="jr-nav"><button aria-label="Önceki hafta">${ic('prev')}</button><b></b><button aria-label="Sonraki hafta">${ic('next')}</button></div>
          <div id="jrDays"></div><p id="jrTotal"></p>
          <label for="jrNote" id="jrLabel"></label>
          <textarea id="jrNote" maxlength="500" placeholder="Bugün hangi ses sana iyi geldi?"></textarea>
          <small id="jrSaved" role="status">Notlar bu cihazda saklanır ve JSON yedeğine eklenir.</small>
        </section>
        <button class="btn block" data-go="#/offline">${ic('download')} Çevrimdışı sesler</button>
      </div>`,
      mount(view) {
        const el = selector => view.querySelector(selector);
        const note = el('#jrNote');
        const [prev, next] = view.querySelectorAll('.jr-nav button');
        function draw() {
          const days = Array.from({length:7}, (_, i) => date(offset - 6 + i));
          const keys = days.map(d => Store.today(d));
          const short = d => d.toLocaleDateString('tr-TR', { day:'numeric', month:'short' });
          el('.jr-summary').innerHTML = summary();
          el('.jr-nav b').textContent = short(days[0]) + ' – ' + short(days[6]);
          next.disabled = offset === 0;
          el('#jrDays').innerHTML = days.map((d,i) => {
            const k = keys[i];
            return `<button data-day="${k}" aria-pressed="${selected === k}" aria-label="${short(d)}, ${fmtDur(seconds(k))}${notes()[k] ? ', not var' : ''}">
              <span><i style="height:${percent(k)}%"></i></span>${d.toLocaleDateString('tr-TR',{weekday:'short'})}
              <b>${d.getDate()}${notes()[k] ? '•' : ''}</b></button>`;
          }).join('');
          el('#jrTotal').textContent = `${fmtDur(keys.reduce((sum,k) => sum + seconds(k),0))} toplam · ${keys.filter(k => percent(k) === 100).length}/7 gün hedefe ulaştın`;
          el('#jrLabel').textContent = selected.split('-').reverse().join('.') + ' · ' + fmtDur(seconds(selected));
        }
        function select(key) {
          selected = key;
          note.value = notes()[key] || '';
          el('#jrSaved').textContent = 'Notlar bu cihazda saklanır ve JSON yedeğine eklenir.';
          draw();
        }
        el('#jrDays').onclick = e => {
          const btn = e.target.closest('[data-day]');
          if (btn) { select(btn.dataset.day); el('[aria-pressed=true]').focus({preventScroll:true}); }
        };
        prev.onclick = () => select(Store.today(date(offset -= 7)));
        next.onclick = () => select(Store.today(date(offset += 7)));
        el('#jrGoal').onchange = e => { Store.setPref('dailyMinutes', Number(e.target.value)); draw(); };
        note.oninput = () => {
          const data = notes();
          if (note.value.trim()) data[selected] = note.value;
          else delete data[selected];
          Store.set('journal', data);
          el('#jrSaved').textContent = note.value.length + ' / 500 · Otomatik kayıt';
        };
        select(selected);
        timer = setInterval(() => {
          if (!el('#jrDays').contains(document.activeElement)) draw();
        }, 5000);
      },
      unmount() { clearInterval(timer); }
    };
  };

  const files = FREQ_DATA.SOUNDS.filter(s => s.file).map(s => 'sounds/' + s.id + '.mp3');
  const base = new URL('./', location.href).href;
  const photos = Covers.files();
  // [önbellek adı, dosya] — sesler ve kapaklar ayrı saklanır
  const items = [...files.map(path => ['frequency-audio-' + base, path]), ...photos.map(path => ['frequency-photos-v1-' + base, path])];
  pages.offline = () => {
    const controller = new AbortController();
    const { signal } = controller;
    return {
      html: header('Çevrimdışı sesler') + `<div class="wrap jr"><section class="glass card-pad">
        <h2>Ses arşivi</h2><p>${files.length} orijinal kayıt ve kapak fotoğrafları · Yaklaşık 32 MB</p>
        <progress max="${items.length}" value="0"></progress><p role="status">Depolama kontrol ediliyor…</p>
        <button class="btn pri block" disabled></button>
        <small>Bu sayfadan ayrılırsan indirme durur. Kaldığın yerden devam edebilirsin. Tarayıcı, alan azaldığında kayıtları silebilir.</small>
        <button class="btn block" id="jrClear" hidden>İndirilenleri kaldır</button>
      </section></div>`,
      async mount(view) {
        const status = view.querySelector('[role=status]'), bar = view.querySelector('progress');
        const start = view.querySelector('.pri'), clear = view.querySelector('#jrClear');
        let missing;
        function display() {
          bar.value = items.length - missing.length;
          status.textContent = `${bar.value} / ${items.length} dosya hazır`;
        }
        async function refresh() {
          const saved = new Set();
          for (const name of new Set(items.map(([name]) => name))) {
            for (const req of await (await caches.open(name)).keys()) saved.add(req.url.split('?')[0]);
          }
          missing = items.filter(([, path]) => !saved.has(new URL(path, location.href).href));
          display();
          start.disabled = !missing.length;
          start.textContent = !missing.length ? 'Arşiv hazır' : bar.value ? 'İndirmeye devam et' : 'Tümünü indir';
          clear.hidden = !bar.value;
        }
        function error() {
          status.textContent = 'İşlem tamamlanamadı. Bağlantıyı ve boş alanı kontrol et.';
          start.disabled = false;
          start.textContent = 'Tekrar dene';
        }
        start.onclick = async () => {
          start.disabled = true;
          start.textContent = 'İndiriliyor…';
          clear.hidden = true;
          try {
            await refresh();
            start.disabled = clear.hidden = true;
            start.textContent = 'İndiriliyor…';
            while (missing.length && !signal.aborted) {
              const [name, path] = missing[0];
              const response = await fetch(path, { signal });
              if (response.status !== 200 || /text\/html/i.test(response.headers.get('content-type'))) throw Error();
              await (await caches.open(name)).put(path, response);
              missing.shift();
              display();
            }
            if (!signal.aborted) await refresh();
          } catch { if (!signal.aborted) { error(); clear.hidden = !bar.value; } }
        };
        clear.onclick = async () => {
          if (!confirm('İndirilen ses ve kapak kopyaları kaldırılsın mı? Favorilerin ve kayıtların silinmez.')) return;
          start.disabled = clear.hidden = true;
          try { for (const name of new Set(items.map(([name]) => name))) await caches.delete(name); await refresh(); } catch { error(); }
        };
        if (!navigator.serviceWorker?.controller && window.caches && navigator.serviceWorker) {
          navigator.serviceWorker.addEventListener('controllerchange', () => {
            refresh().catch(error);
          }, { once: true, signal });
        }
        if (!navigator.serviceWorker?.controller || !window.caches) {
          status.textContent = 'Çevrimdışı erişim için HTTPS veya localhost kullan. İlk kurulum için internet bağlantısı gerekir.';
          start.textContent = 'Arşiv kullanılamıyor';
          return;
        }
        try { await refresh(); } catch { error(); }
      },
      unmount() { controller.abort(); }
    };
  };
})();
