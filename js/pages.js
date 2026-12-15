/* FREQUENCY — Sayfalar */
(function () {
  'use strict';
  const A = window.App, D = window.FREQ_DATA, P = A.pages;
  const { $, $$, esc, ic, fmtHz, fmtTime, fmtDur, row, tile, colTile, section, q, cover, waveSvg, timerBlock, slider, toast } = A;
  const back = (to) => `<button class="back" ${to ? `data-go="${to}"` : 'onclick="history.length>1?history.back():location.hash=\'#/home\'"'} aria-label="Geri">${ic('back')}</button>`;
  const phead = (title, desc, colors, icon, backTo) => `<div class="phead"><div class="phead-bg" style="background:linear-gradient(160deg,${colors[0]},transparent 75%)"></div><div class="ph-ic">${ic(icon)}</div>${back(backTo)}<h1>${title}</h1>${desc ? `<p>${desc}</p>` : ''}</div>`;
  const presetList = (ids, opts) => { const refs = ids.map((i) => 'p:' + i), qid = q(refs); return `<div class="list">${refs.map((r) => row(r, qid, Object.assign({ layers: true }, opts || {}))).join('')}</div>`; };
  const catHz = { relax: [396, 417, 432], stress: [396, 417, 432] };

  /* =============== ANA SAYFA =============== */
  P.home = () => {
    const hr = new Date().getHours(), greet = hr < 5 ? 'İyi geceler' : hr < 11 ? 'Günaydın' : hr < 17 ? 'İyi günler' : hr < 22 ? 'İyi akşamlar' : 'İyi geceler';
    const name = Store.state.profile.name, dayN = Math.floor(Date.now() / 864e5);
    const so = D.SOLF[dayN % D.SOLF.length], mix = D.DAILY_MIXES[dayN % D.DAILY_MIXES.length];
    const last = Store.state.last, mood = Store.state.mood && Store.state.mood.date === Store.today() ? D.MOODS.find((m) => m.id === Store.state.mood.id) : null;
    const fy = A.forYou(), fyq = q(fy.map((x) => 'p:' + x));
    const S = Store.state.stats, top = Object.entries(S.items).sort((a, b) => b[1] - a[1]).map((x) => x[0]).filter((r) => A.resolve(r)).slice(0, 8);
    const popular = D.PRESETS.slice().sort((a, b) => b.pop - a.pop).slice(0, 8).map((p) => 'p:' + p.id);
    const topList = top.length ? top : popular, tq = q(topList);
    const featured = D.PRESETS.filter((p) => p.featured).map((p) => 'p:' + p.id).concat(['p:m-bowls', 'p:f-rain', 'p:r-daily']), fq = q(featured);
    const hist = Store.state.history.map((h) => h.ref).filter((r) => A.resolve(r)).slice(0, 10), hq = q(hist);
    const favs = Store.state.favorites.filter((r) => A.resolve(r)).slice(0, 10), fvq = q(favs);
    const hzPop = [432, 528, 396, 174, 639, 963];
    return {
      html: `
      <div class="hero"><div class="hero-bg"></div><div class="hero-in">
        <div class="greet">${ic('moon')} ${greet}${name && name !== 'Misafir' ? ', ' + esc(name) : ''}</div>
        <h1>Şu anda neye <em>ihtiyacın</em> var?</h1>
        <div class="row wrapx mood-btn">
          <button class="chip on" data-act="moodOpen">${ic('sparkle')} ${mood ? 'Bugün: ' + esc(mood.label) : 'Bugün nasıl hissediyorsun?'}</button>
          <button class="chip" data-act="aiMix">${ic('sparkle')} Yapay zekâ karışımı</button>
        </div></div></div>
      <div class="wrap">
        ${A.journalCard?.() || ""}
        <div class="cat-grid">${D.CATS.map((c) => `<button class="cat" data-go="${c.route}" data-ck="cat:${c.id}" style="background:linear-gradient(145deg,${c.colors[0]},${c.colors[1]})"><i class="cv-img"></i><span class="ci">${ic(c.icon)}</span><b>${esc(c.name)}</b>${waveSvg(c.id, 'wv')}</button>`).join('')}</div>
        ${last && !(Engine.session && Engine.session.ref === last.item.ref && Engine.state !== 'stopped') ? `<section class="sec"><button class="feature" data-act="resume" style="width:100%;text-align:left">${cover(Object.assign({ ref: last.item.ref }, last.item))}<div class="f-meta"><small>Kaldığın yerden devam et</small><h3>${esc(last.item.title)}</h3><p>${last.layers.length} katman · ${new Date(last.t).toLocaleString('tr-TR', { weekday: 'long', hour: '2-digit', minute: '2-digit' })}</p></div><span class="play-fab">${ic('play')}</span></button></section>` : ''}
        ${section('Günün frekansı', 'Her gün farklı bir frekans', null, `<div class="feature">${cover(A.resolve('f:' + so.hz))}<div class="f-meta" data-go="#/freq/${so.hz}"><small>${so.name}</small><h3>${so.hz} Hz</h3><p>${esc(so.desc)}</p></div><button class="play-fab" data-act="play" data-ref="f:${so.hz}">${ic('play')}</button></div>`)}
        <section class="sec"><div class="feature" style="background:linear-gradient(135deg,rgba(168,85,247,.25),rgba(8,145,178,.12))">${cover(A.resolve('p:' + mix))}<div class="f-meta"><small>Günün ses kombinasyonu</small><h3>${esc(D.PRESET_MAP[mix].name)}</h3><p>${D.PRESET_MAP[mix].layers.filter((l) => !l.opt).map(A.layerName).join(' · ')}</p></div><button class="play-fab" data-act="play" data-ref="p:${mix}">${ic('play')}</button></div></section>
        ${section(mood ? 'Senin için · ' + esc(mood.label) : 'Senin için', 'Saate ve dinleme alışkanlıklarına göre', null, `<div class="hscroll">${fy.map((x) => tile('p:' + x, fyq)).join('')}</div>`)}
        ${section('Popüler frekanslar', 'Ayrıntılar için dokun', '#/studio/solfeggio', `<div class="hscroll">${hzPop.map((h) => { const s = D.SOLF.find((x) => x.hz === h); return `<button class="hz-pill" data-go="#/freq/${h}"><b>${h}</b><small>Hz · ${esc(s.name)}</small>${waveSvg(h)}</button>`; }).join('')}</div>`)}
        ${section('En çok dinlenenler', top.length ? 'Senin dinleme geçmişine göre' : 'Henüz geçmişin yok — editörün seçtikleri', null, `<div class="hscroll">${topList.map((r) => tile(r, tq)).join('')}</div>`)}
        ${section('Önerilen ses deneyimleri', 'Özenle hazırlanmış profiller', null, `<div class="hscroll">${featured.map((r) => tile(r, fq, true)).join('')}</div>`)}
        ${hist.length ? section('Son dinlenenler', null, '#/favorites/history', `<div class="hscroll">${hist.map((r) => tile(r, hq)).join('')}</div>`) : ''}
        ${section('Favoriler', favs.length ? null : 'Kalbe dokunarak favori ekleyebilirsin', '#/favorites', favs.length ? `<div class="hscroll">${favs.map((r) => tile(r, fvq)).join('')}</div>` : `<div class="note">${ic('heart')}<span>Henüz favorin yok. Beğendiğin seslerdeki kalp simgesine dokun; burada ve Favoriler sekmesinde görünecek.</span></div>`)}
        ${section('Hazır ses koleksiyonları', D.COLLECTIONS.length + ' koleksiyon', '#/explore', `<div class="hscroll">${D.COLLECTIONS.map(colTile).join('')}</div>`)}
      </div>`,
      onFav() { A.render(); }
    };
  };
  A.actions.resume = () => { const l = Store.state.last; if (!l) return; const it = Object.assign({}, l.item, { layers: l.layers }); A.needHeadphones({ headphones: l.layers.some((x) => x.type === 'binaural' && x.enabled !== false) }, () => { Engine.play(it); Store.addHistory(it); }); };

  /* =============== KEŞFET =============== */
  P.explore = () => {
    const allCats = ['sleep', 'relax', 'focus', 'meditation', 'energy', 'mind'];
    return {
      html: `<div class="wrap" style="padding-top:6px"><h1 style="font-size:26px">Keşfet</h1>
      <button class="field row" data-go="#/search" style="margin-top:14px;color:var(--tx3);text-align:left">${ic('search')} Ses, frekans veya Hz ara…</button>
      <div class="chips scroll" style="margin-top:12px">${D.CATS.map((c) => `<button class="chip" data-go="${c.route}">${ic(c.icon)}${esc(c.name)}</button>`).join('')}</div>
      ${section('Doğa sesleri kütüphanesi', D.SOUNDS.filter((s) => s.group !== 'noise' && s.group !== 'music').length + ' doğa sesi · aynı anda karıştır', '#/nature', `<div class="grid2">${['rain', 'water', 'forest', 'other'].map((g) => `<button class="cat" data-go="#/nature/${g}" data-ck="grp:${g}" style="aspect-ratio:1.6;background:linear-gradient(145deg,${D.GROUP_COLORS[g][0]},${D.GROUP_COLORS[g][1]})"><span class="ci">${ic({ rain: 'rain', water: 'waves', forest: 'tree', other: 'flame' }[g])}</span><b>${D.GROUPS[g]} · ${D.SOUNDS.filter((s) => s.group === g).length}</b></button>`).join('')}</div>`)}
      ${section('Gürültü renkleri', 'Gerçek zamanlı üretilir', null, `<div class="grid2" style="grid-template-columns:repeat(3,1fr)">${['white', 'pink', 'brown'].map((n) => { const c = D.CAT_MAP[n]; return `<button class="cat" data-go="#/noise/${n}" data-ck="cat:${n}" style="aspect-ratio:1;background:linear-gradient(145deg,${c.colors[0]},${c.colors[1]})"><span class="ci">${ic('noise')}</span><b>${c.name}</b></button>`; }).join('')}</div>`)}
      ${section('Solfeggio frekansları', 'Geleneksel anlamlar ve bilimsel bilgiler ayrı ayrı', '#/studio/solfeggio', `<div class="hscroll">${D.SOLF.map((s) => `<button class="hz-pill" data-go="#/freq/${s.hz}"><b>${s.hz}</b><small>Hz · ${esc(s.name)}</small>${waveSvg(s.hz)}</button>`).join('')}</div>`)}
      ${section('Binaural stüdyosu', 'Sol ve sağ kulak için ayrı frekans', '#/studio/binaural', `<div class="band-grid">${D.BANDS.map((b) => `<button class="band" data-go="#/studio/binaural/${b.id}"><b>${b.name}</b><small>${b.lo}–${b.hi} Hz</small></button>`).join('')}</div>`)}
      ${section('Hazır koleksiyonlar', null, null, `<div class="hscroll">${D.COLLECTIONS.map(colTile).join('')}</div>`)}
      ${allCats.map((c) => { const cat = D.CAT_MAP[c], ids = D.CAT_PRESETS[c], qq = q(ids.map((i) => 'p:' + i)); return section(cat.name, cat.desc, cat.route, `<div class="hscroll">${ids.map((i) => tile('p:' + i, qq)).join('')}</div>`); }).join('')}
      </div>`
    };
  };

  /* =============== ARAMA =============== */
  let srch = { q: '', type: 'all', cat: 'all', sort: 'rel', fav: false };
  function searchIndex() {
    const idx = [];
    D.PRESETS.forEach((p) => idx.push({ ref: 'p:' + p.id, type: 'preset', title: p.name, text: (p.name + ' ' + p.desc + ' ' + p.layers.map(A.layerName).join(' ')).toLocaleLowerCase('tr-TR'), cats: p.cats, pop: p.pop, added: p.added, hz: [p.hz].concat(p.layers.filter((l) => l.type === 'tone').map((l) => l.hz)).filter(Boolean) }));
    D.SOUNDS.forEach((s, i) => idx.push({ ref: 's:' + s.id, type: 'sound', title: s.name, text: (s.name + ' ' + s.desc + ' ' + D.GROUPS[s.group]).toLocaleLowerCase('tr-TR'), cats: s.group === 'noise' ? [s.id] : ['nature'], pop: 60, added: 100 + i, hz: [] }));
    D.SOLF.forEach((s, i) => idx.push({ ref: 'f:' + s.hz, type: 'freq', title: s.hz + ' Hz', text: (s.hz + ' hz solfeggio ' + s.name + ' ' + s.desc).toLocaleLowerCase('tr-TR'), cats: ['freq'], pop: s.hz === 432 || s.hz === 528 ? 95 : 70, added: 200 + i, hz: [s.hz] }));
    D.BANDS.forEach((b, i) => idx.push({ ref: 'b:' + b.base + '_' + (b.base + b.beat), type: 'binaural', title: b.name + ' binaural · ' + b.beat + ' Hz', text: (b.name + ' binaural ' + b.desc).toLocaleLowerCase('tr-TR'), cats: ['binaural'], pop: 65, added: 300 + i, hz: [b.beat] }));
    D.COLLECTIONS.forEach((c, i) => idx.push({ go: '#/collection/' + c.id, type: 'collection', title: c.name, sub: c.desc, colors: c.colors, icon: c.icon, text: (c.name + ' ' + c.desc + ' koleksiyon').toLocaleLowerCase('tr-TR'), cats: [], pop: 75, added: 400 + i, hz: (c.name.match(/\d+/) || []).map(Number) }));
    Store.list('mixes').forEach((m) => idx.push({ ref: 'm:' + m.id, type: 'mix', title: m.name, text: m.name.toLocaleLowerCase('tr-TR'), cats: ['mix'], pop: 80, added: 1000 + m.created / 1e10, hz: m.layers.filter((l) => l.type === 'tone').map((l) => l.hz) }));
    Store.list('freqs').forEach((g) => idx.push({ ref: 'g:' + g.id, type: 'freq', title: g.name, text: (g.name + ' ' + g.hz + ' hz').toLocaleLowerCase('tr-TR'), cats: ['freq'], pop: 80, added: 1000 + g.created / 1e10, hz: [g.hz] }));
    return idx;
  }
  function runSearch() {
    const qs = srch.q.trim().toLocaleLowerCase('tr-TR'), num = parseFloat(qs.replace(',', '.').replace(/hz/i, ''));
    const isHz = /^\d+([.,]\d+)?\s*(hz)?$/i.test(qs);
    const S = Store.state.stats.items;
    let res = searchIndex().map((x) => {
      let score = 0;
      if (!qs) score = 1;
      else if (isHz) { x.hz.forEach((h) => { const d = Math.abs(h - num) / num; if (d < 0.001) score = Math.max(score, 100); else if (d < 0.08) score = Math.max(score, 50 - d * 300); }); if (x.text.includes(qs)) score = Math.max(score, 30); }
      else { const words = qs.split(/\s+/); if (words.every((w) => x.text.includes(w))) score = 40 + (x.title.toLocaleLowerCase('tr-TR').startsWith(words[0]) ? 30 : 0) + (x.title.toLocaleLowerCase('tr-TR').includes(qs) ? 20 : 0); }
      return Object.assign({ score }, x);
    }).filter((x) => x.score > 0);
    if (srch.type !== 'all') res = res.filter((x) => x.type === srch.type);
    if (srch.cat !== 'all') res = res.filter((x) => x.cats.includes(srch.cat));
    if (srch.fav) res = res.filter((x) => x.ref && Store.isFav(x.ref));
    const popOf = (x) => x.pop + (x.ref ? (S[x.ref] || 0) / 60 : 0);
    if (srch.sort === 'pop') res.sort((a, b) => popOf(b) - popOf(a));
    else if (srch.sort === 'new') res.sort((a, b) => b.added - a.added);
    else if (srch.sort === 'az') res.sort((a, b) => a.title.localeCompare(b.title, 'tr'));
    else res.sort((a, b) => b.score - a.score || popOf(b) - popOf(a));
    return { res, isHz, num };
  }
  function searchResultsHTML() {
    const { res, isHz, num } = runSearch(), refs = res.filter((x) => x.ref).map((x) => x.ref), qid = q(refs);
    let h = '';
    if (isHz && num >= 1 && num <= 20000) h += `<div class="feature" style="margin-bottom:12px"><div class="cover" style="width:60px;height:60px;background:var(--grad2)">${ic('sine', 'cv-ic')}</div><div class="f-meta"><small>Frekans oluşturucu</small><h3>${fmtHz(num)} Hz oluştur</h3><p>Kendi tonunu jeneratörde dinle ve kaydet.</p></div><button class="play-fab" data-go="#/studio/gen/${num}">${ic('chev')}</button></div>`;
    h += `<p class="dim" style="font-size:12px;margin:4px 0 10px">${res.length} sonuç</p>`;
    h += res.length ? `<div class="list">${res.slice(0, 60).map((x) => x.ref ? row(x.ref, qid, { sub: { preset: 'Hazır profil', sound: 'Ses', freq: 'Frekans', binaural: 'Binaural', mix: 'Karışımım' }[x.type] + ' · ' + (A.resolve(x.ref) || {}).sub }) : `<button class="item" data-go="${x.go}" style="text-align:left">${cover({ ref: x.go, colors: x.colors, icon: x.icon })}<div class="meta"><b>${esc(x.title)}</b><small>Koleksiyon · ${esc(x.sub)}</small></div>${ic('chev')}</button>`).join('')}</div>` : `<div class="empty">${ic('search')}<br>Sonuç bulunamadı. Farklı bir kelime veya Hz değeri dene.</div>`;
    return h;
  }
  P.search = () => ({
    html: `<div class="search-top"><div class="row">${back('#/explore')}<div class="search-box grow">${ic('search')}<input class="field" id="sq" type="search" placeholder="İsim, kategori veya Hz (ör. 528)" value="${esc(srch.q)}" autocomplete="off"></div></div>
      <div class="chips scroll" style="margin-top:10px">${[['all', 'Tümü'], ['preset', 'Profiller'], ['sound', 'Sesler'], ['freq', 'Frekanslar'], ['binaural', 'Binaural'], ['collection', 'Koleksiyonlar'], ['mix', 'Karışımlarım']].map(([k, v]) => `<button class="chip ${srch.type === k ? 'on' : ''}" data-act="sType" data-v="${k}">${v}</button>`).join('')}</div>
      <div class="row" style="margin-top:8px"><select class="field" id="sCat" style="height:40px;font-size:13px"><option value="all">Tüm kategoriler</option>${D.CATS.map((c) => `<option value="${c.id}" ${srch.cat === c.id ? 'selected' : ''}>${c.name}</option>`).join('')}<option value="freq" ${srch.cat === 'freq' ? 'selected' : ''}>Frekanslar</option></select>
      <select class="field" id="sSort" style="height:40px;font-size:13px"><option value="rel">Alaka</option><option value="pop" ${srch.sort === 'pop' ? 'selected' : ''}>Popülerlik</option><option value="new" ${srch.sort === 'new' ? 'selected' : ''}>Yeni eklenenler</option><option value="az" ${srch.sort === 'az' ? 'selected' : ''}>A–Z</option></select>
      <button class="chip ${srch.fav ? 'on' : ''}" data-act="sFav" style="height:40px">${ic('heart')}</button></div></div>
      <div class="wrap" id="sRes">${searchResultsHTML()}</div>`,
    mount(v) {
      const inp = $('#sq', v); setTimeout(() => inp.focus(), 200);
      let t; inp.oninput = () => { clearTimeout(t); t = setTimeout(() => { srch.q = inp.value; $('#sRes').innerHTML = searchResultsHTML(); }, 120); };
      $('#sCat', v).onchange = (e) => { srch.cat = e.target.value; $('#sRes').innerHTML = searchResultsHTML(); };
      $('#sSort', v).onchange = (e) => { srch.sort = e.target.value; $('#sRes').innerHTML = searchResultsHTML(); };
    },
    onFav() { if (srch.fav) $('#sRes').innerHTML = searchResultsHTML(); }
  });
  A.actions.sType = (el) => { srch.type = el.dataset.v; $$('[data-act="sType"]').forEach((b) => b.classList.toggle('on', b === el)); $('#sRes').innerHTML = searchResultsHTML(); };
  A.actions.sFav = (el) => { srch.fav = !srch.fav; el.classList.toggle('on', srch.fav); $('#sRes').innerHTML = searchResultsHTML(); };

  /* =============== KATEGORİ =============== */
  function optFreqBlock(cat) {
    const hz = catHz[cat] || [];
    const has = (k) => Engine.layers.has(k);
    return `<div class="glass card-pad" style="margin-top:16px"><div class="lbl">İsteğe bağlı frekans katmanı <b></b></div>
      <div class="chips">${hz.map((h) => `<button class="chip ${has('t:' + h + ':sine') ? 'on' : ''}" data-act="optTone" data-hz="${h}">${ic('sine')}${h} Hz</button>`).join('')}
      <button class="chip ${has('b:200-210') ? 'on' : ''}" data-act="optBin" data-l="200" data-r="210">${ic('headphones')}Alpha binaural (10 Hz)</button></div>
      <p class="dim" style="font-size:11.5px;margin-top:10px;line-height:1.5">Çalan sese düşük seviyede eklenir. Geleneksel kullanımları vardır; rahatlatıcı etkileri bilimsel olarak kanıtlanmış değildir.</p></div>`;
  }
  A.actions.optTone = (el) => { const hz = +el.dataset.hz, k = 't:' + hz + ':sine'; if (Engine.layers.has(k)) { Engine.removeLayer(k); el.classList.remove('on'); } else { Engine.addLayer({ type: 'tone', hz, wave: 'sine', vol: 0.07 }); el.classList.add('on'); toast(hz + ' Hz katmanı eklendi', 'ok'); } };
  A.actions.optBin = (el) => { const l = +el.dataset.l, r = +el.dataset.r, k = 'b:' + l + '-' + r; if (Engine.layers.has(k)) { Engine.removeLayer(k); el.classList.remove('on'); return; } A.needHeadphones({ headphones: true }, () => { Engine.addLayer({ type: 'binaural', left: l, right: r, vol: 0.1 }); el.classList.add('on'); }); };
  P.cat = ([id]) => {
    const c = D.CAT_MAP[id]; if (!c) return P.explore();
    if (c.route !== '#/cat/' + id) { setTimeout(() => (location.hash = c.route), 0); return { html: '' }; }
    const ids = D.CAT_PRESETS[id];
    return {
      html: phead(esc(c.name), esc(c.desc) + (id === 'stress' ? '. Kısa bir nefes egzersiziyle başlamak da iyi gelebilir.' : ''), c.colors, c.icon) + `<div class="wrap">
        ${id === 'stress' || id === 'relax' ? `<button class="feature" data-go="#/breath" style="width:100%;text-align:left;margin-bottom:14px"><div class="cover" style="width:64px;height:64px;background:var(--grad2)">${ic('breath', 'cv-ic')}</div><div class="f-meta"><small>Nefes egzersizi</small><h3>Animasyonlu nefes rehberi</h3><p>Nefes al · bekle · nefes ver</p></div>${ic('chev')}</button>` : ''}
        ${presetList(ids)}
        ${c.freqs ? optFreqBlock(id) : ''}
        ${section('Zamanlayıcı', 'Süre sonunda ses yavaşça azalır ve durur', null, timerBlock())}
      </div>`,
      onEngine(t) { if (t === 'layers' && c.freqs) { $$('[data-act="optTone"]').forEach((b) => b.classList.toggle('on', Engine.layers.has('t:' + b.dataset.hz + ':sine'))); } }
    };
  };

  /* =============== UYKU MERKEZİ =============== */
  P.sleep = () => {
    const c = D.CAT_MAP.sleep, prof = D.CAT_PRESETS.sleepProfiles, pq = q(prof.map((x) => 'p:' + x));
    return {
      html: phead('Uyku merkezi', 'Uyumakta zorlanıyorsan bir ses seç, zamanlayıcıyı kur ve gözlerini kapat. Ses süre sonunda yavaşça kısılarak durur.', c.colors, 'moon', '#/home') + `<div class="wrap">
        <div class="sec-h"><div><h2>Hazır uyku profilleri</h2><small>Katmanlar oynatıcıda ayrı ayrı ayarlanabilir</small></div></div>
        <div class="list">${prof.map((id) => { const p = D.PRESET_MAP[id], r = 'p:' + id; return `<div class="feature" data-ref="${r}" style="align-items:flex-start">${cover(A.resolve(r))}<div class="f-meta"><small>Profil</small><h3>${esc(p.name)}</h3><p style="-webkit-line-clamp:3">${p.layers.map((l) => (l.opt ? '+ ' + (l.label || A.layerName(l)) + ' (isteğe bağlı)' : A.layerName(l))).join(' · ')}</p></div><button class="play-fab ${A.isOn(r) ? 'playing' : ''}" data-act="play" data-ref="${r}" data-q="${pq}">${ic(A.isOn(r) ? 'pause' : 'play')}</button></div>`; }).join('')}</div>
        <button class="feature" data-act="aiGuide" style="width:100%;text-align:left;margin-top:12px">${cover({ ck: 'vt:sleep', icon: 'sparkle', colors: ['#4c1d95', '#0b1027'] }, '', 'width:64px;height:64px')}<div class="f-meta"><small>Gemini · sesli rehber</small><h3>Uyku öncesi rehberli gevşeme</h3><p>Yapay zekâ sesiyle, yağmur eşliğinde</p></div>${ic('chev')}</button>
        ${section('Uyku zamanlayıcısı', 'Fade Out: son ' + Math.round(Store.prefs().fadeSec / 60) + ' dakikada ses kademeli azalır', null, timerBlock([15, 30, 45, 60, 90, 120], { morning: true }) + `<div class="setting"><div class="st"><b>Kademeli azaltma (Fade Out)</b><small>Uyurken ani sessizlik yerine yavaş kısılma</small></div><button class="switch ${Store.prefs().fadeSec ? 'on' : ''}" data-act="prefFade"></button></div>`)}
        ${section('Uyku seçenekleri', 'Her seçeneğin kendine özel ses kombinasyonu var', null, presetList(D.CAT_PRESETS.sleep))}
        <div class="note" style="margin-top:18px">${ic('info')}<span>İpucu: Telefonu yastıktan uzak tut, sesi duyulabilir en düşük seviyeye ayarla. iPhone'da ekran kilitlenince tarayıcı sesi durdurabilir; uygulamayı <b>Ana Ekrana Ekle</b> ile açmak ve ekranı açık bırakmak devamlılığı artırır.</span></div>
      </div>`
    };
  };

  /* =============== DOĞA SESLERİ =============== */
  function scard(s) {
    const k = 's:' + s.id, L = Engine.layers.get(k), on = !!L && L.enabled;
    return `<div class="scard ${on ? 'on' : ''}" data-sid="${s.id}">
      <div class="sh"><div class="sic" style="background:linear-gradient(135deg,${s.colors[0]},${s.colors[1]})">${ic(s.icon)}</div><div class="grow"><b>${esc(s.name)}</b></div></div>
      <small>${esc(s.desc)} <span class="tag ${s.file ? 'sci' : ''}" style="font-size:9.5px;padding:1px 6px">${s.file ? 'Gerçek kayıt' : 'Sentez'}</span></small>
      <div class="sctl"><button class="sbtn" data-act="natToggle" data-id="${s.id}" aria-label="${esc(s.name)} çal/durdur">${ic(on ? 'pause' : 'play')}</button>${slider(L ? L.def.vol : 0.5, `data-in="natVol" data-id="${s.id}" aria-label="Seviye" ${on ? '' : 'style="opacity:.4"'}`)}</div>
      <div class="row" style="gap:4px"><button class="chip" data-act="play" data-ref="s:${s.id}" style="height:28px;font-size:11px;padding:0 10px">Yalnız çal</button><button class="icon-btn ${Store.isFav('s:' + s.id) ? 'fav-on' : 'dim'}" data-act="fav" data-ref="s:${s.id}" style="width:30px;height:30px">${ic(Store.isFav('s:' + s.id) ? 'heartf' : 'heart')}</button></div>
    </div>`;
  }
  function refreshScards() { $$('.scard').forEach((c) => { const s = D.SOUND_MAP[c.dataset.sid]; const L = Engine.layers.get('s:' + s.id), on = !!L && L.enabled; c.classList.toggle('on', on);
    if (s.file) {
      const tag = c.querySelector('.tag'), fallback = L?.recorded === false;
      tag.textContent = fallback ? 'Yedek sentez' : 'Gerçek kayıt';
      tag.classList.toggle('sci', !fallback);
    }
    c.querySelector('.sbtn').innerHTML = ic(on ? 'pause' : 'play'); const r = c.querySelector('input'); r.style.opacity = on ? 1 : 0.4; }); const mb = $('#natMix'); if (mb) { const n = Engine.getLayers().filter((l) => l.enabled).length; mb.hidden = !n; $('#natCount').textContent = n + ' ses aynı anda çalıyor'; } }
  A.actions.natToggle = (el) => {
    const id = el.dataset.id, k = 's:' + id, L = Engine.layers.get(k), vol = +((el.parentElement.querySelector('input') || {}).value || 50) / 100;
    if (L && L.enabled) Engine.removeLayer(k);
    else if (L) Engine.toggleLayer(k, true);
    else { if (!Engine.session || Engine.state === 'stopped') Engine.session = { ref: 'mix:nature', kind: 'mix', title: 'Doğa karışımım', sub: 'Canlı karışım', icon: 'tree', colors: ['#15803d', '#0e7490'], cat: 'nature' }; Engine.addLayer({ type: 'sound', id, vol: vol || 0.5 }); }
    refreshScards();
  };
  A.inputs.natVol = (el) => { const k = 's:' + el.dataset.id; if (Engine.layers.has(k)) Engine.setLayerVol(k, el.value / 100); };
  A.inputs.recordingSoftness = el => {
    Engine.setRecordingSoftness(Number(el.value));
    $('#softnessValue').textContent = el.value === '0' ? 'Kapalı' : '−' + el.value + ' dB';
  };
  P.nature = ([grp]) => {
    const softness = Engine.recordingSoftness();
    const recordings = grp === 'recordings';
    const groups = grp && D.GROUPS[grp] ? [grp] : ['rain', 'water', 'forest', 'other', 'music'];
    return {
      html: phead('Doğa sesleri', 'Her sesin kendi oynatıcısı var. Birden fazla sese dokunarak aynı anda çal ve seviyelerini ayarla. Çoğu ses gerçek doğa kaydıdır; “Sentez” etiketliler cihazında üretilir.', ['#15803d', '#0e7490'], 'tree', '#/explore') + `<div class="wrap">
        <div class="chips scroll" style="margin-bottom:10px"><button class="chip ${!grp ? 'on' : ''}" data-go="#/nature">Tümü</button><button class="chip ${recordings ? 'on' : ''}" data-go="#/nature/recordings">Gerçek kayıtlar</button>${['rain', 'water', 'forest', 'other', 'music', 'noise'].map((g) => `<button class="chip ${grp === g ? 'on' : ''}" data-go="#/nature/${g}">${D.GROUPS[g]}</button>`).join('')}</div>
        <div class="glass card-pad" style="margin-bottom:12px">
          <div class="row between"><label for="softness">Tiz yumuşatma</label><output id="softnessValue" for="softness">${softness ? '−' + softness + ' dB' : 'Kapalı'}</output></div>
          <input id="softness" data-in="recordingSoftness" type="range" min="0" max="9" step="1" value="${softness}" style="width:100%">
          <small class="dim">Gerçek kayıtlardaki ince tıslamayı azaltır. Filtreyi kapatmak için sola kaydır.</small>
        </div>
        <div class="glass card-pad" id="natMix" ${Engine.getLayers().filter((l) => l.enabled).length ? '' : 'hidden'} style="margin-bottom:14px;position:sticky;top:4px;z-index:3"><div class="row between"><b id="natCount" style="font-size:13px"></b><div class="row" style="gap:6px"><button class="btn sm" data-go="#/studio/mixer">${ic('sliders')}Mikser</button><button class="btn sm pri" data-act="saveMix">${ic('save')}Kaydet</button></div></div><div class="mix-bar" data-mixbar style="margin-top:10px">${A.mixBar()}</div></div>
        ${recordings ? section('Gerçek kayıtlardan karışımlar', 'Sentez veya ek frekans içermeyen dört ortam', null, presetList(D.CAT_PRESETS.nature.filter(id => id.startsWith('field-')))) : ''}
        ${(grp === 'noise' ? ['noise'] : groups).map((g) => `<div class="sec-h" style="margin-top:18px"><h2>${D.GROUPS[g]}</h2></div><div class="sgrid">${D.SOUNDS.filter((s) => s.group === g && (!recordings || s.file)).map(scard).join('')}</div>`).join('')}
        ${!grp ? section('Hazır doğa karışımları', null, null, presetList(D.CAT_PRESETS.nature)) : ''}
        ${section('Zamanlayıcı', null, null, timerBlock())}
      </div>`,
      mount() { refreshScards(); },
      onEngine(t) { if (t === 'layers' || t === 'state') refreshScards(); }
    };
  };

  /* =============== GÜRÜLTÜ =============== */
  const NOISE_INFO = {
    white: { t: 'Beyaz gürültü', d: 'Duyulabilir aralıktaki tüm frekanslarda eşit güç yoğunluğuna sahiptir. Kulağa parlak ve "tıslayan" gelir. Ortam seslerini maskelemede etkilidir.', s: 'Spektrumu düzdür: her frekans bandı birim Hz başına aynı enerjiyi taşır. Kulağımız yüksek frekanslara daha duyarlı olduğundan tiz algılanır.' },
    pink: { t: 'Pembe gürültü', d: 'Frekans arttıkça güç yoğunluğu azalır (1/f). Her oktav eşit enerji taşıdığı için kulağa beyaz gürültüden daha dengeli ve yumuşak gelir; yağmur veya şelaleye benzer.', s: 'Güç yoğunluğu oktav başına yaklaşık 3 dB düşer. Bazı küçük çalışmalar uyku kalitesiyle ilişkisini incelemiştir; bulgular sınırlıdır.' },
    brown: { t: 'Kahverengi gürültü', d: 'Düşük frekanslar baskındır (1/f²). Derin, tok ve gürleyen bir sestir; uzak gök gürültüsüne veya güçlü bir nehre benzer.', s: 'Güç yoğunluğu oktav başına yaklaşık 6 dB düşer. Adını rengin değil, Brown hareketinin (rastgele yürüyüş) matematiğinden alır.' }
  };
  P.noise = ([type]) => {
    type = NOISE_INFO[type] ? type : 'pink'; const N = NOISE_INFO[type], c = D.CAT_MAP[type], ref = 's:' + type, k = 's:' + type, L = Engine.layers.get(k);
    const nat = ['rain-light', 'ocean', 'fireplace', 'wind', 'stream', 'crickets'];
    return {
      html: phead(N.t, N.d, c.colors, 'noise', '#/explore') + `<div class="wrap">
        <div class="seg" style="margin-bottom:16px">${['white', 'pink', 'brown'].map((t) => `<button class="${t === type ? 'on' : ''}" data-go="#/noise/${t}">${NOISE_INFO[t].t.split(' ')[0]}</button>`).join('')}</div>
        <div class="glass card-pad"><canvas class="scope" id="nzScope" style="height:150px"></canvas>
          <div class="row" style="margin-top:14px;gap:14px"><button class="big-play ${A.isOn(ref) || (L && Engine.state === 'playing') ? 'on' : ''}" data-act="nzPlay" data-type="${type}" id="nzBtn">${ic(L && Engine.state === 'playing' ? 'pause' : 'play')}</button>
          <div class="grow"><div class="lbl">Ses seviyesi <b id="nzPct">%${Math.round((L ? L.def.vol : 0.5) * 100)}</b></div>${slider(L ? L.def.vol : 0.5, `data-in="nzVol" data-type="${type}"`)}</div>
          ${A.row ? `<button class="icon-btn ${Store.isFav(ref) ? 'fav-on' : 'dim'}" data-act="fav" data-ref="${ref}">${ic(Store.isFav(ref) ? 'heartf' : 'heart')}</button>` : ''}</div>
          <p class="dim" style="font-size:11.5px;margin-top:8px">Yukarıdaki spektrum gerçek ses çıkışının analizidir; ${type === 'white' ? 'düz' : type === 'pink' ? 'sağa doğru hafif eğimli' : 'sağa doğru dik eğimli'} bir eğri görmelisin.</p></div>
        ${section('Doğa sesleriyle karıştır', 'Dokununca mevcut sese eklenir', null, `<div class="chips">${nat.map((id) => `<button class="chip ${Engine.layers.has('s:' + id) ? 'on' : ''}" data-act="nzMix" data-id="${id}">${ic(D.SOUND_MAP[id].icon)}${D.SOUND_MAP[id].name}</button>`).join('')}</div>`)}
        ${section('Zamanlayıcı', null, null, timerBlock())}
        ${section('Hazır karışımlar', null, null, presetList(D.CAT_PRESETS[type]))}
        <div class="note sci" style="margin-top:18px">${ic('info')}<span><b>Bilimsel not:</b> ${N.s}</span></div>
      </div>`,
      mount(v) { Viz.add($('#nzScope', v), 'spectrum', { axis: true }); },
      onEngine(t) { if (t === 'layers' || t === 'state') { const on = Engine.layers.has(k) && Engine.state === 'playing'; const b = $('#nzBtn'); if (b) { b.innerHTML = ic(on ? 'pause' : 'play'); b.classList.toggle('on', on); } $$('[data-act="nzMix"]').forEach((x) => x.classList.toggle('on', Engine.layers.has('s:' + x.dataset.id))); } }
    };
  };
  A.actions.nzPlay = (el) => {
    const t = el.dataset.type, k = 's:' + t, vol = +$('[data-in="nzVol"]').value / 100;
    if (Engine.layers.has(k)) { if (Engine.state === 'playing') Engine.pause(); else Engine.resume(); return; }
    if (Engine.session && Engine.state !== 'stopped' && Engine.session.ref !== 's:' + t) { Engine.addLayer({ type: 'sound', id: t, vol }); return; }
    const it = A.resolve('s:' + t); it.layers[0].vol = vol; Engine.play(it); Store.addHistory(it);
  };
  A.inputs.nzVol = (el) => { $('#nzPct').textContent = '%' + el.value; Engine.setLayerVol('s:' + el.dataset.type, el.value / 100); };
  A.actions.nzMix = (el) => { const k = 's:' + el.dataset.id; if (Engine.layers.has(k)) Engine.removeLayer(k); else Engine.addLayer({ type: 'sound', id: el.dataset.id, vol: 0.35 }); };

  /* =============== KOLEKSİYON =============== */
  P.collection = ([id]) => {
    const c = D.COL_MAP[id]; if (!c) return P.explore(); const qid = q(c.items);
    return {
      html: `<div class="phead"><div class="phead-bg" style="background:linear-gradient(160deg,${c.colors[0]},transparent 80%)"></div>${back()}
        <div class="row" style="gap:16px;align-items:flex-end">${cover({ ref: c.id, ck: 'c:' + c.id, colors: c.colors, icon: c.icon }, '', 'width:130px;height:130px;border-radius:26px;box-shadow:0 20px 40px rgba(0,0,0,.5)')}<div class="grow"><small class="dim" style="letter-spacing:.14em;text-transform:uppercase;font-size:11px">Koleksiyon</small><h1 style="font-size:24px;margin-top:4px">${esc(c.name)}</h1><p>${esc(c.desc)}</p><p class="dim" style="font-size:12px">${c.items.length} ses</p></div></div>
        <div class="row" style="margin-top:16px"><button class="btn pri" data-act="play" data-ref="${c.items[0]}" data-q="${qid}">${ic('play')} Oynat</button><button class="btn" data-act="colRepeat" data-ref="${c.items[0]}" data-q="${qid}">${ic('list')} Sırayla çal</button></div></div>
        <div class="wrap"><div class="list">${c.items.map((r) => row(r, qid, { layers: r.startsWith('p:') })).join('')}</div>
        ${/432|528|solfeggio/.test(id) ? `<div class="note sci" style="margin-top:16px">${ic('info')}<span>${esc(D.SOLF_SCIENCE.general)}</span></div>` : ''}</div>`
    };
  };
  A.actions.colRepeat = (el) => { Engine.setRepeat('list'); A.play(el.dataset.ref, el.dataset.q); toast('Sırayla çalma: her ' + Store.prefs().listMinutes + ' dakikada bir sonraki sese geçer.', 'ok', 4000); };

  /* =============== ODAKLANMA / POMODORO =============== */
  const F = A.focus = { active: false, phase: 'work', work: 25, brk: 5, endAt: 0, remaining: 25 * 60000, paused: false, cycle: 0, sound: 'f-deep', iv: null };
  function fTick() {
    if (!F.active || F.paused) return; const rem = F.endAt - Date.now(); F.remaining = rem;
    $$('[data-pomo-time]').forEach((e) => (e.textContent = fmtTime(rem)));
    const ring = $('#pomoRing'); if (ring) { const tot = (F.phase === 'work' ? F.work : F.brk) * 60000; ring.style.strokeDashoffset = 754 * (1 - Math.max(0, rem) / tot); }
    if (rem <= 0) fPhaseEnd();
  }
  function fPhaseEnd() {
    Engine.chime(F.phase === 'work' ? 528 : 396); if (navigator.vibrate) navigator.vibrate([100, 60, 100]);
    if (F.phase === 'work') {
      Store.focusLog(F.work); F.cycle++;
      A.pushNotify('Çalışma tamamlandı', F.work + ' dakikalık odak oturumu bitti. ' + (Store.prefs().autoBreak ? F.brk + ' dakikalık mola başladı.' : 'Mola zamanı.'), 'target');
      toast('Harika! ' + F.work + ' dakika tamamlandı. Mola zamanı.', 'ok', 4500);
      F.phase = 'break';
      if (Store.prefs().pauseOnBreak && Engine.state === 'playing') Engine.pause();
      if (Store.prefs().autoBreak) { F.endAt = Date.now() + F.brk * 60000; } else { F.active = false; F.remaining = F.brk * 60000; clearInterval(F.iv); }
    } else {
      A.pushNotify('Mola bitti', 'Yeni çalışma oturumu ' + (Store.prefs().autoBreak ? 'başladı.' : 'için hazır.'), 'target');
      toast('Mola bitti, yeni oturum!', 'ok');
      F.phase = 'work';
      if (Store.prefs().autoBreak) { F.endAt = Date.now() + F.work * 60000; if (Engine.state === 'paused') Engine.resume(); else if (Engine.state === 'stopped') A.play('p:' + F.sound); } else { F.active = false; F.remaining = F.work * 60000; clearInterval(F.iv); }
    }
    if (A.page && (A.page.name === 'focus' || A.page.name === 'study')) A.render();
  }
  A.actions.pomoStart = () => {
    if (F.active && !F.paused) { F.paused = true; F.remaining = F.endAt - Date.now(); if (Engine.state === 'playing') Engine.pause(); }
    else {
      if (!F.active) { F.remaining = F.remaining > 0 ? F.remaining : (F.phase === 'work' ? F.work : F.brk) * 60000; }
      F.active = true; F.paused = false; F.endAt = Date.now() + F.remaining;
      if (F.phase === 'work') { if (Engine.state === 'paused') Engine.resume(); else if (Engine.state === 'stopped' || !Engine.session) A.play('p:' + F.sound); }
      clearInterval(F.iv); F.iv = setInterval(fTick, 500);
    }
    A.render();
  };
  A.actions.pomoReset = () => { F.active = false; F.paused = false; F.phase = 'work'; F.remaining = F.work * 60000; clearInterval(F.iv); A.render(); };
  A.actions.pomoSkip = () => { if (!F.active) { F.active = true; clearInterval(F.iv); F.iv = setInterval(fTick, 500); } F.endAt = Date.now(); fTick(); };
  A.actions.pomoSet = (el) => { if (F.active && !F.paused) { toast('Önce zamanlayıcıyı duraklat veya sıfırla.', 'warn'); return; } const w = el.dataset.w, b = el.dataset.b; if (w) F.work = +w; if (b) F.brk = +b; F.active = false; F.paused = false; F.phase = w ? 'work' : F.phase; F.remaining = (F.phase === 'work' ? F.work : F.brk) * 60000; A.render(); };
  A.actions.pomoCustom = () => { A.sheet(`<h3>Özel zamanlayıcı</h3><div class="stepper" style="margin-top:12px"><span>Çalışma (dk)</span><input class="field" id="pcW" type="number" min="1" max="180" value="${F.work}" style="width:90px;height:40px"></div><div class="stepper" style="margin-top:8px"><span>Mola (dk)</span><input class="field" id="pcB" type="number" min="1" max="60" value="${F.brk}" style="width:90px;height:40px"></div><button class="btn pri block" id="pcOk" style="margin-top:14px">Uygula</button>`, (s) => { $('#pcOk', s).onclick = () => { const w = Math.round(+$('#pcW', s).value), b = Math.round(+$('#pcB', s).value); if (!(w >= 1 && w <= 180 && b >= 1 && b <= 60)) { toast('Geçerli bir süre gir.', 'warn'); return; } F.work = w; F.brk = b; F.active = false; F.phase = 'work'; F.remaining = w * 60000; A.closeSheet(); A.render(); }; }); };
  A.actions.pomoSound = (el) => { F.sound = el.dataset.id; A.play('p:' + F.sound); $$('[data-act="pomoSound"]').forEach((b) => b.classList.toggle('on', b === el)); };
  A.actions.prefToggle = (el) => { const k = el.dataset.k, v = !Store.prefs()[k]; Store.setPref(k, v); el.classList.toggle('on', v); };
  function last7() { const out = []; for (let i = 6; i >= 0; i--) { const d = new Date(Date.now() - i * 864e5); out.push({ d, k: Store.today(d) }); } return out; }
  function barChart(canvas, labels, values, unit) {
    const dpr = Math.min(devicePixelRatio || 1, 2), r = canvas.getBoundingClientRect(), w = canvas.width = r.width * dpr, h = canvas.height = r.height * dpr, ctx = canvas.getContext('2d');
    const max = Math.max(1, ...values), n = values.length, bw = w / n * 0.56, pad = 22 * dpr;
    ctx.font = (10.5 * dpr) + 'px Sora,sans-serif'; ctx.textAlign = 'center';
    values.forEach((v, i) => {
      const x = (i + 0.5) * (w / n), bh = (h - pad * 2) * (v / max), y = h - pad - bh;
      const g = ctx.createLinearGradient(0, y, 0, h - pad); g.addColorStop(0, '#a78bfa'); g.addColorStop(1, '#22d3ee');
      ctx.fillStyle = 'rgba(255,255,255,.06)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x - bw / 2, pad, bw, h - pad * 2, 6 * dpr) : ctx.rect(x - bw / 2, pad, bw, h - pad * 2); ctx.fill();
      ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x - bw / 2, y, bw, Math.max(bh, 2), 6 * dpr) : ctx.rect(x - bw / 2, y, bw, Math.max(bh, 2)); ctx.fill();
      ctx.fillStyle = '#a7abd6'; ctx.fillText(labels[i], x, h - 6 * dpr);
      if (v) { ctx.fillStyle = '#eef0ff'; ctx.fillText(Math.round(v) + (unit || ''), x, y - 6 * dpr); }
    });
  }
  A.barChart = barChart;
  function focusPage(kind) {
    const isStudy = kind === 'study', c = D.CAT_MAP[kind], tot = (F.phase === 'work' ? F.work : F.brk) * 60000, rem = F.active ? (F.paused ? F.remaining : F.endAt - Date.now()) : F.remaining;
    const td = Store.state.focus.days[Store.today()] || { sessions: 0, min: 0 }, ids = D.CAT_PRESETS[kind];
    return {
      html: phead(isStudy ? 'Ders çalışma' : 'Odaklanma', isStudy ? 'Pomodoro tekniğiyle çalış: belirli süre odaklan, kısa molalar ver. Ses mola sırasında duraklar.' : 'Dikkat dağıtan sesleri maskeleyen ortamlar ve otomatik molalı odak zamanlayıcısı.', c.colors, c.icon) + `<div class="wrap">
        <div class="glass card-pad">
          <div class="seg">${[25, 50].map((w) => `<button class="${F.work === w ? 'on' : ''}" data-act="pomoSet" data-w="${w}">${w} dk çalışma</button>`).join('')}<button class="${![25, 50].includes(F.work) ? 'on' : ''}" data-act="pomoCustom">Özel</button></div>
          <div class="seg" style="margin-top:8px">${[5, 10].map((b) => `<button class="${F.brk === b ? 'on' : ''}" data-act="pomoSet" data-b="${b}">${b} dk mola</button>`).join('')}</div>
          <div class="pomo"><svg class="ring" viewBox="0 0 260 260"><circle cx="130" cy="130" r="120" stroke="rgba(255,255,255,.07)" stroke-width="10" fill="none"/><circle id="pomoRing" cx="130" cy="130" r="120" stroke="url(#gradA)" stroke-width="10" fill="none" stroke-linecap="round" stroke-dasharray="754" style="stroke-dashoffset:${754 * (1 - Math.max(0, rem) / tot)};transition:stroke-dashoffset .5s linear"/></svg>
            <div class="pt"><small>${F.phase === 'work' ? 'Çalışma' : 'Mola'} · ${F.cycle + 1}. tur</small><b data-pomo-time>${fmtTime(rem)}</b><small>${F.active ? (F.paused ? 'Duraklatıldı' : 'Devam ediyor') : 'Hazır'}</small></div></div>
          <div class="row" style="justify-content:center;gap:14px"><button class="icon-btn" data-act="pomoReset" aria-label="Sıfırla">${ic('resume')}</button><button class="big-play ${F.active && !F.paused ? 'on' : ''}" data-act="pomoStart">${ic(F.active && !F.paused ? 'pause' : 'play')}</button><button class="icon-btn" data-act="pomoSkip" aria-label="Aşamayı atla">${ic('next')}</button></div>
          <div class="setting" style="margin-top:8px"><div class="st"><b>Otomatik mola sistemi</b><small>Çalışma bitince mola, mola bitince yeni oturum kendiliğinden başlar</small></div><button class="switch ${Store.prefs().autoBreak ? 'on' : ''}" data-act="prefToggle" data-k="autoBreak"></button></div>
          <div class="setting"><div class="st"><b>Molada sesi duraklat</b><small>Mola sırasında sessizlik; çalışma başlayınca ses devam eder</small></div><button class="switch ${Store.prefs().pauseOnBreak ? 'on' : ''}" data-act="prefToggle" data-k="pauseOnBreak"></button></div>
        </div>
        ${section('Çalışma sesi', 'Pomodoro başlarken bu ses çalar', null, `<div class="chips">${ids.slice(0, 8).map((id) => `<button class="chip ${F.sound === id ? 'on' : ''}" data-act="pomoSound" data-id="${id}">${ic(D.PRESET_MAP[id].icon)}${esc(D.PRESET_MAP[id].name)}</button>`).join('')}</div>`)}
        ${section('Günlük çalışma istatistikleri', null, null, `<div class="stat-grid"><div class="stat"><small>Bugün tamamlanan</small><b>${td.sessions} oturum</b></div><div class="stat"><small>Bugün odak süresi</small><b>${td.min} dk</b></div></div><div class="glass card-pad" style="margin-top:10px"><div class="lbl">Son 7 gün (dakika)</div><canvas class="chart" id="fChart"></canvas></div>`)}
        ${section(isStudy ? 'Ders çalışma profilleri' : 'Odak profilleri', 'İsteğe bağlı Alpha / Beta binaural katmanları oynatıcıdan açılabilir', null, presetList(ids))}
        <div class="note" style="margin-top:16px">${ic('info')}<span>Alpha ve Beta binaural sesler isteğe bağlıdır ve kulaklık gerektirir. Odaklanmayı kesin olarak artırdıklarına dair güçlü bilimsel kanıt yoktur; bazı kişiler yalnızca bir arka plan sesi olarak yararlı bulur.</span></div>
      </div>`,
      mount(v) { const L = last7(); barChart($('#fChart', v), L.map((x) => x.d.toLocaleDateString('tr-TR', { weekday: 'short' })), L.map((x) => (Store.state.focus.days[x.k] || {}).min || 0)); }
    };
  }
  P.focus = () => focusPage('focus');
  P.study = () => focusPage('study');

  /* =============== MEDİTASYON =============== */
  let medDur = 10;
  P.meditation = () => {
    const c = D.CAT_MAP.meditation, ids = D.CAT_PRESETS.meditation, qid = q(ids.map((i) => 'p:' + i));
    return {
      html: phead('Meditasyon merkezi', 'Bir süre seç, sesi başlat. Süre bitiminde yumuşak bir çan çalar ve ses kademeli olarak durur.', c.colors, 'meditate') + `<div class="wrap">
        <button class="feature" data-go="#/breath" style="width:100%;text-align:left"><div class="cover" style="width:72px;height:72px;background:var(--grad2)">${ic('breath', 'cv-ic')}</div><div class="f-meta"><small>Nefes egzersizi</small><h3>Dairesel nefes rehberi</h3><p>Nefes al · Bekle · Nefes ver — süreleri sen belirle</p></div>${ic('chev')}</button>
        <button class="feature" data-act="aiGuide" style="width:100%;text-align:left;margin-top:10px;background:linear-gradient(135deg,rgba(168,85,247,.3),rgba(8,145,178,.15))">${cover({ ck: 'vt:breath', icon: 'sparkle', colors: ['#6d28d9', '#0e7490'] }, '', 'width:72px;height:72px')}<div class="f-meta"><small>Gemini · sesli rehber</small><h3>Yapay zekâ rehberli meditasyon</h3><p>Sana özel Türkçe metin, seçtiğin ses ve arka plan</p></div>${ic('chev')}</button>
        ${(() => { const V = Store.list('voices'), vq = q(V.map((v) => 'v:' + v.id)); return V.length ? section('Yapay zekâ meditasyonlarım', V.length + ' kayıt · cihazında saklanır', null, `<div class="list">${V.map((v) => row('v:' + v.id, vq, { extra: `<button class="icon-btn dim" data-act="voiceScript" data-id="${v.id}" aria-label="Metin">${ic('book')}</button><button class="icon-btn dim" data-act="delItem" data-store="voices" data-id="${v.id}">${ic('trash')}</button>` })).join('')}</div>`) : ''; })()}
        ${section('Meditasyon süresi', null, null, `<div class="tgrid" style="grid-template-columns:repeat(6,1fr)">${[5, 10, 15, 20, 30, 45].map((m) => `<button class="chip ${medDur === m ? 'on' : ''}" data-act="medDur" data-m="${m}">${m}</button>`).join('')}</div><p class="dim" style="font-size:12px;margin-top:8px">Seçili: ${medDur} dakika. Aşağıdan bir ses seçtiğinde zamanlayıcı otomatik kurulur.</p>`)}
        ${section('Meditasyon kütüphanesi', null, null, `<div class="list">${ids.map((i) => { const r = 'p:' + i; return row(r, qid, { layers: true }).replace(/data-act="play"/g, 'data-act="medPlay"'); }).join('')}</div>`)}
        <div class="timer-live" data-timer-box ${Engine.timer ? '' : 'hidden'}>${ic('timer')}<div class="grow"><small class="dim">Meditasyonun bitmesine</small><br><b data-timer-live>${Engine.timer ? fmtTime(Engine.timer.remaining || Engine.timer.total) : ''}</b></div><button class="btn sm ghost" data-act="timerCancel">İptal</button></div>
      </div>`
    };
  };
  A.actions.medDur = (el) => { medDur = +el.dataset.m; A.render(); };
  A.actions.medPlay = (el) => {
    const ref = el.dataset.ref;
    if (A.isCur(ref) && Engine.state !== 'stopped') { Engine.toggle(); return; }
    const it = A.resolve(ref);
    A.needHeadphones(it, () => { Engine.play(it, { queue: A.qreg[el.dataset.q] }); Store.addHistory(it); Engine.chime(396); Engine.setTimer(medDur * 60000, { fadeSec: Math.min(60, Store.prefs().fadeSec || 30), chime: true }); toast(medDur + ' dakikalık meditasyon başladı', 'ok'); A.refreshTimerUI(); });
  };

  /* =============== NEFES REHBERİ =============== */
  const PATTERNS = [{ id: '444', n: 'Dengeli 4-4-4', v: [4, 4, 4, 0] }, { id: 'box', n: 'Kutu nefesi 4-4-4-4', v: [4, 4, 4, 4] }, { id: '478', n: '4-7-8', v: [4, 7, 8, 0] }, { id: '55', n: 'Uyumlu 5-5', v: [5, 0, 5, 0] }];
  const B = A.breath = { v: [4, 4, 4, 0], mins: 3, tone: true, running: false, t: null, iv: null, phaseEnd: 0, endAt: 0 };
  const PH = [['in', 'Nefes al'], ['hold', 'Bekle'], ['out', 'Nefes ver'], ['hold2', 'Bekle']];
  function bStep(i) {
    if (!B.running) return;
    if (Date.now() >= B.endAt) return bStop(true);
    let k = i % 4, guard = 0; while (B.v[k] === 0 && guard++ < 4) k = (k + 1) % 4;
    const sec = B.v[k], [ph, label] = PH[k], ball = $('#bBall'), txt = $('#bLabel');
    if (ball) { ball.style.transitionDuration = sec + 's'; ball.style.transform = ph === 'in' ? 'scale(1.55)' : ph === 'out' ? 'scale(.62)' : ball.style.transform; }
    if (txt) txt.textContent = label;
    if (B.tone) Engine.breathPhase(ph === 'in' ? 'in' : ph === 'out' ? 'out' : 'hold', sec);
    if (navigator.vibrate) navigator.vibrate(30);
    B.phaseEnd = Date.now() + sec * 1000;
    B.t = setTimeout(() => bStep(k + 1), sec * 1000);
  }
  function bStop(done) {
    B.running = false; clearTimeout(B.t); clearInterval(B.iv); Engine.breathTone(false);
    if (done) { Engine.chime(396); toast('Nefes egzersizi tamamlandı. Kendine iyi bak.', 'ok'); }
    if (A.page && A.page.name === 'breath') A.render();
  }
  A.actions.bStart = () => {
    if (B.running) return bStop(false);
    Engine.init(); if (B.tone) Engine.breathTone(true);
    B.running = true; B.endAt = Date.now() + B.mins * 60000; A.render();
    B.iv = setInterval(() => { const n = $('#bCount'), rg = $('#bRing'); if (n) n.textContent = Math.max(1, Math.ceil((B.phaseEnd - Date.now()) / 1000)); if (rg) rg.style.strokeDashoffset = 1005 * ((B.endAt - Date.now()) / (B.mins * 60000)); const r = $('#bRemain'); if (r) r.textContent = fmtTime(B.endAt - Date.now()); }, 200);
    setTimeout(() => bStep(0), 60);
  };
  A.actions.bPat = (el) => { if (B.running) return; B.v = PATTERNS.find((p) => p.id === el.dataset.id).v.slice(); A.render(); };
  A.actions.bStep = (el) => { if (B.running) return; const i = +el.dataset.i, d = +el.dataset.d; B.v[i] = Math.max(i === 0 || i === 2 ? 1 : 0, Math.min(12, B.v[i] + d)); A.render(); };
  A.actions.bMins = (el) => { if (B.running) return; B.mins = +el.dataset.m; A.render(); };
  A.actions.bTone = (el) => { B.tone = !B.tone; el.classList.toggle('on', B.tone); if (B.running && !B.tone) Engine.breathTone(false); };
  P.breath = () => ({
    html: phead('Nefes egzersizi', 'Daireyle birlikte nefes al: büyürken al, küçülürken ver. Baş dönmesi hissedersen normal nefese dön.', ['#0e7490', '#312e81'], 'breath') + `<div class="wrap">
      <div class="breath-stage"><div class="halo"></div><div class="halo h2"></div><div class="halo h3"></div>
        <svg class="breath-ring" viewBox="0 0 330 330"><circle cx="165" cy="165" r="160" stroke="url(#gradA)" stroke-width="3" fill="none" stroke-linecap="round" stroke-dasharray="1005" id="bRing" style="stroke-dashoffset:${B.running ? 0 : 1005}"/></svg>
        <div class="breath-ball" id="bBall"></div>
        <div class="breath-txt"><b id="bLabel">${B.running ? '' : 'Hazır'}</b><span id="bCount">${B.running ? '' : B.v.filter(Boolean).join('·')}</span></div></div>
      <div class="row" style="justify-content:center;gap:12px"><button class="big-play ${B.running ? 'on' : ''}" data-act="bStart">${ic(B.running ? 'stop' : 'play')}</button><div><small class="dim">${B.running ? 'Kalan' : 'Süre'}</small><br><b id="bRemain" style="font-size:20px">${fmtTime(B.mins * 60000)}</b></div></div>
      ${section('Nefes düzeni', null, null, `<div class="chips">${PATTERNS.map((p) => `<button class="chip ${p.v.join() === B.v.join() ? 'on' : ''}" data-act="bPat" data-id="${p.id}">${p.n}</button>`).join('')}</div>
        <div class="list" style="margin-top:12px">${PH.map(([, l], i) => `<div class="stepper"><span>${l}${i === 3 ? ' (dışarıda)' : ''}</span><div class="sv"><button data-act="bStep" data-i="${i}" data-d="-1">−</button><b>${B.v[i]} sn</b><button data-act="bStep" data-i="${i}" data-d="1">+</button></div></div>`).join('')}</div>`)}
      ${section('Egzersiz süresi', null, null, `<div class="chips">${[1, 3, 5, 10].map((m) => `<button class="chip ${B.mins === m ? 'on' : ''}" data-act="bMins" data-m="${m}">${m} dk</button>`).join('')}</div>
        <div class="setting"><div class="st"><b>Rehber tonu</b><small>Nefes alırken yükselen, verirken alçalan yumuşak ton</small></div><button class="switch ${B.tone ? 'on' : ''}" data-act="bTone"></button></div>`)}
      ${section('Eşlik eden sesler', null, null, presetList(['r-breath', 'm-breath']))}
    </div>`,
    unmount() { if (B.running) bStop(false); }
  });

  /* =============== FREKANS STÜDYOSU =============== */
  const G = A.gen = { hz: 528, wave: 'sine', vol: 0.3, pan: 0 };
  const BN = A.bin = { left: 200, right: 210, vol: 0.3, noise: false };
  const genOn = () => Engine.session && Engine.session.ref === 'gen:live' && Engine.layers.has('gen');
  const binOn = () => Engine.session && Engine.session.ref === 'bin:live' && Engine.layers.has('bin');
  const toSl = (hz) => Math.round(Math.log(hz) / Math.log(20000) * 1000), fromSl = (v) => Math.round(Math.pow(20000, v / 1000) * 100) / 100;
  function genTitle() { return fmtHz(G.hz) + ' Hz · ' + A.waveName(G.wave); }
  function genUpdate(src) {
    G.hz = Math.max(1, Math.min(20000, G.hz));
    if (genOn()) { Engine.updateTone('gen', { hz: G.hz, wave: G.wave, pan: G.pan }); Engine.session.title = genTitle(); Engine.session.hz = G.hz; Engine.emit('session', Engine.session); }
    const inp = $('#gHz'); if (inp && src !== 'input') inp.value = G.hz;
    const sl = $('#gSl'); if (sl && src !== 'slider') { sl.value = toSl(G.hz); A.setRangeFill(sl); }
    const n = A.noteOf(G.hz), nl = $('#gNote');
    if (nl) nl.textContent = n ? `En yakın nota: ${n.name} (${n.en}) ${n.cents >= 0 ? '+' : ''}${n.cents} sent · Periyot ${(1000 / G.hz).toFixed(G.hz > 100 ? 3 : 1)} ms · Dalga boyu ${(343 / G.hz).toFixed(G.hz > 343 ? 3 : 2)} m` : '';
    const w = $('#gWarn'); if (w) w.innerHTML = G.hz < 20 ? `<div class="note warn">${ic('alert')}<span>20 Hz altı insan kulağının duyma eşiğinin altındadır (infrases). Telefon hoparlörleri bu frekansları üretemez; kulaklıkta hissedilebilir. Ses seviyesini artırmayın.</span></div>` : G.hz > 15000 ? `<div class="note warn">${ic('alert')}<span>15 kHz üzerini birçok yetişkin duyamaz. Duymasanız bile ses var olabilir; seviyeyi yükseltmeyin.</span></div>` : G.hz > 4000 ? `<div class="note">${ic('ear')}<span>Yüksek frekanslar kulağa keskin gelebilir; düşük seviyede dinleyin.</span></div>` : '';
  }
  A.actions.genPlay = () => {
    if (genOn()) { Engine.toggle(); return; }
    Engine.play({ ref: 'gen:live', kind: 'gen', title: genTitle(), sub: 'Frekans oluşturucu', icon: G.wave, colors: ['#0e7490', '#4338ca'], hz: G.hz, cat: 'freq', layers: [{ key: 'gen', type: 'tone', hz: G.hz, wave: G.wave, vol: G.vol, pan: G.pan }] });
  };
  A.actions.genStep = (el) => { const d = el.dataset.d; if (d === 'x2') G.hz *= 2; else if (d === 'h') G.hz /= 2; else G.hz = Math.round((G.hz + +d) * 100) / 100; genUpdate(); };
  A.actions.genWave = (el) => { G.wave = el.dataset.w; $$('[data-act="genWave"]').forEach((b) => b.classList.toggle('on', b === el)); genUpdate(); };
  A.actions.genPreset = (el) => { G.hz = +el.dataset.hz; genUpdate(); };
  A.actions.genSave = () => A.prompt2('Frekansı kaydet', fmtHz(G.hz) + ' Hz · ' + A.waveName(G.wave) + ' dalga kişisel koleksiyonuna eklenecek.', fmtHz(G.hz) + ' Hz ' + A.waveName(G.wave).toLowerCase(), async (name) => { await Store.put('freqs', { name, hz: G.hz, wave: G.wave, vol: G.vol }); toast('Kaydedildi: ' + esc(name), 'ok'); A.render(); });
  A.actions.delItem = async (el) => { const st = el.dataset.store, id = el.dataset.id; const it = Store.getItem(st, id); if (!it) return; A.sheet(`<h3>Silinsin mi?</h3><p class="sub">“${esc(it.name)}” kalıcı olarak silinecek.</p><div class="row"><button class="btn grow" data-act="closeSheet">Vazgeç</button><button class="btn danger grow" id="dOk">Sil</button></div>`, (s) => { $('#dOk', s).onclick = async () => { await Store.remove(st, id); const pre = { mixes: 'm:', freqs: 'g:', binaurals: 'bc:', voices: 'v:', collections: '' }[st]; if (pre) { const i = Store.state.favorites.indexOf(pre + id); if (i >= 0) { Store.state.favorites.splice(i, 1); Store.save(); } } A.closeSheet(); toast('Silindi'); A.render(); }; }); };
  A.inputs.gHzSl = (el) => { G.hz = fromSl(+el.value); genUpdate('slider'); };
  A.inputs.gHz = (el) => { const v = parseFloat(String(el.value).replace(',', '.')); if (v >= 1 && v <= 20000) { G.hz = v; genUpdate('input'); } };
  A.inputs.gVol = (el) => { G.vol = el.value / 100; $('#gVolP').textContent = '%' + el.value; if (genOn()) Engine.setLayerVol('gen', G.vol); };
  A.inputs.gPan = (el) => { G.pan = el.value / 100; $('#gPanP').textContent = G.pan === 0 ? 'Orta' : G.pan < 0 ? 'Sol ' + Math.round(-G.pan * 100) : 'Sağ ' + Math.round(G.pan * 100); if (genOn()) Engine.updateTone('gen', { pan: G.pan }); };

  function tabGen() {
    const saved = Store.list('freqs'), sq = q(saved.map((g) => 'g:' + g.id));
    return {
      html: `<div class="glass" style="padding:8px 14px 16px">
        <div class="hz-display"><div class="hz-in"><input id="gHz" type="number" inputmode="decimal" min="1" max="20000" step="any" value="${G.hz}" data-in="gHz" aria-label="Frekans (Hz)"><span>Hz</span></div><div class="note-l" id="gNote"></div></div>
        <canvas class="scope" id="gScope"></canvas>
        <input type="range" id="gSl" min="0" max="1000" value="${toSl(G.hz)}" data-in="gHzSl" aria-label="Frekans kaydırıcısı (logaritmik)" style="margin-top:10px">
        <div class="row between dim" style="font-size:10.5px;margin-top:-2px"><span>1 Hz</span><span>100</span><span>1 k</span><span>20 kHz</span></div>
        <div class="step-row" style="margin-top:10px">${[['h', '÷2'], ['-10', '−10'], ['-1', '−1'], ['1', '+1'], ['10', '+10'], ['x2', '×2']].map(([d, l]) => `<button data-act="genStep" data-d="${d}">${l}</button>`).join('')}</div>
        <div class="chips scroll" style="margin-top:10px">${[40, 100, 174, 432, 440, 528, 639, 963, 1000].map((h) => `<button class="chip" data-act="genPreset" data-hz="${h}">${h}</button>`).join('')}</div>
        <div class="lbl" style="margin-top:14px">Dalga biçimi</div>
        <div class="wave-pick">${['sine', 'square', 'triangle', 'sawtooth'].map((w) => `<button class="${G.wave === w ? 'on' : ''}" data-act="genWave" data-w="${w}">${ic(w)}${A.waveName(w)}</button>`).join('')}</div>
        <div class="row" style="margin-top:16px;gap:14px"><button class="big-play ${genOn() && Engine.state === 'playing' ? 'on' : ''}" data-act="genPlay" id="gPlay">${ic(genOn() && Engine.state === 'playing' ? 'pause' : 'play')}</button>
          <div class="grow"><div class="lbl">Ses seviyesi <b id="gVolP">%${Math.round(G.vol * 100)}</b></div>${slider(G.vol, 'data-in="gVol"')}<div class="lbl" style="margin-top:4px">Denge <b id="gPanP">Orta</b></div><input type="range" min="-100" max="100" value="${Math.round(G.pan * 100)}" data-in="gPan"></div></div>
        <div id="gWarn" style="margin-top:12px"></div>
        <div class="row" style="margin-top:12px"><button class="btn grow" data-act="genSave">${ic('save')} Frekansı kaydet</button>${genOn() ? `<button class="btn" data-act="stop">${ic('stop')} Durdur</button>` : ''}</div></div>
        ${section('Kişisel frekans koleksiyonum', saved.length ? saved.length + ' kayıtlı frekans' : 'Kaydettiğin frekanslar burada listelenir', null, saved.length ? `<div class="list">${saved.map((g) => row('g:' + g.id, sq, { extra: `<button class="icon-btn dim" data-act="delItem" data-store="freqs" data-id="${g.id}">${ic('trash')}</button>` })).join('')}</div>` : `<div class="note">${ic('info')}<span>Bir frekans ayarla ve <b>Frekansı kaydet</b>'e dokun.</span></div>`)}
        <div class="note" style="margin-top:16px">${ic('ear')}<span>Tonlar Web Audio API ile anlık üretilir. Saf tonlar uzun süre ve yüksek seviyede dinlendiğinde yorucu olabilir; düşük seviyede kullan.</span></div>`,
      mount(v) { genUpdate(); Viz.add($('#gScope', v), 'wave', { len: 900, gain: 1.4 }); },
      onEngine(t) { if (t === 'state' || t === 'session' || t === 'layers') { const b = $('#gPlay'); if (b) { const on = genOn() && Engine.state === 'playing'; b.innerHTML = ic(on ? 'pause' : 'play'); b.classList.toggle('on', on); } } }
    };
  }

  function binUpdate() {
    BN.left = Math.max(20, Math.min(1500, BN.left)); BN.right = Math.max(20, Math.min(1500, BN.right));
    const d = Math.round(Math.abs(BN.right - BN.left) * 100) / 100, b = A.bandOf(d);
    if (binOn()) { Engine.updateBinaural('bin', BN.left, BN.right); Engine.session.title = 'Binaural ' + fmtHz(d) + ' Hz'; Engine.session.sub = fmtHz(BN.left) + ' / ' + fmtHz(BN.right) + ' Hz · ' + b.name; Engine.session.hz = d; Engine.emit('session', Engine.session); }
    const set = (id, v) => { const e = $(id); if (e && document.activeElement !== e) e.value = v; };
    set('#bL', BN.left); set('#bR', BN.right);
    const sl = $('#bLs'), sr = $('#bRs'); if (sl) { sl.value = BN.left; A.setRangeFill(sl); } if (sr) { sr.value = BN.right; A.setRangeFill(sr); }
    const dd = $('#bDiff'); if (dd) dd.textContent = fmtHz(d) + ' Hz';
    const bn = $('#bBand'); if (bn) bn.textContent = b.name + (b.lo != null ? ' (' + b.lo + '–' + b.hi + ' Hz)' : '');
    $$('.band').forEach((x) => x.classList.toggle('on', x.dataset.band === (D.BANDS.find((y) => d >= y.lo && d < y.hi) || {}).id));
    const cw = $('#bCarr'); if (cw) cw.textContent = 'Taşıyıcı ≈ ' + fmtHz((BN.left + BN.right) / 2) + ' Hz';
    const w = $('#bWarn'); if (w) w.hidden = !(d > 30 || BN.left > 1000 || BN.right > 1000);
  }
  A.actions.binPlay = () => {
    if (binOn()) { Engine.toggle(); return; }
    A.needHeadphones({ headphones: true }, () => {
      const d = Math.abs(BN.right - BN.left), layers = [{ key: 'bin', type: 'binaural', left: BN.left, right: BN.right, vol: BN.vol }];
      if (BN.noise) layers.push({ type: 'sound', id: 'pink', vol: 0.15 });
      Engine.play({ ref: 'bin:live', kind: 'binaural', title: 'Binaural ' + fmtHz(d) + ' Hz', sub: fmtHz(BN.left) + ' / ' + fmtHz(BN.right) + ' Hz · ' + A.bandOf(d).name, icon: 'headphones', colors: A.bandOf(d).colors, hz: d, cat: 'binaural', headphones: true, layers });
    });
  };
  A.actions.binBand = (el) => { const b = D.BANDS.find((x) => x.id === el.dataset.band); BN.left = b.base; BN.right = b.base + b.beat; binUpdate(); };
  A.actions.binNoise = (el) => { BN.noise = !BN.noise; el.classList.toggle('on', BN.noise); if (binOn()) { if (BN.noise) Engine.addLayer({ type: 'sound', id: 'pink', vol: 0.15 }); else Engine.removeLayer('s:pink'); } };
  A.actions.binSave = () => A.prompt2('Kombinasyonu kaydet', 'Sol ' + fmtHz(BN.left) + ' Hz · Sağ ' + fmtHz(BN.right) + ' Hz', A.bandOf(Math.abs(BN.right - BN.left)).name + ' ' + fmtHz(Math.abs(BN.right - BN.left)) + ' Hz', async (name) => { const layers = [{ type: 'binaural', left: BN.left, right: BN.right, vol: BN.vol }]; if (BN.noise) layers.push({ type: 'sound', id: 'pink', vol: 0.15 }); await Store.put('binaurals', { name, left: BN.left, right: BN.right, vol: BN.vol, layers }); toast('Kaydedildi', 'ok'); A.render(); });
  A.inputs.bL = (el) => { const v = parseFloat(el.value); if (v >= 20 && v <= 1500) { BN.left = v; binUpdate(); } };
  A.inputs.bR = (el) => { const v = parseFloat(el.value); if (v >= 20 && v <= 1500) { BN.right = v; binUpdate(); } };
  A.inputs.bLs = (el) => { BN.left = +el.value; binUpdate(); };
  A.inputs.bRs = (el) => { BN.right = +el.value; binUpdate(); };
  A.inputs.bCarrier = (el) => { const d = BN.right - BN.left; BN.left = +el.value; BN.right = BN.left + d; binUpdate(); };
  A.inputs.bBeat = (el) => { BN.right = BN.left + (+el.value) / 10; binUpdate(); };
  A.inputs.bVol = (el) => { BN.vol = el.value / 100; $('#bVolP').textContent = '%' + el.value; if (binOn()) Engine.setLayerVol('bin', BN.vol); };
  function tabBinaural(bandId) {
    if (bandId) { const b = D.BANDS.find((x) => x.id === bandId); if (b) { BN.left = b.base; BN.right = b.base + b.beat; } }
    const saved = Store.list('binaurals'), sq = q(saved.map((x) => 'bc:' + x.id)), d = Math.abs(BN.right - BN.left);
    let mIv = null;
    return {
      html: `<div class="note warn" style="margin-bottom:12px">${ic('headphones')}<span><b>Kulaklık gerekli.</b> Sol ve sağ kanallara ayrı sinyal gönderilir; hoparlörde etki oluşmaz. Epilepsi veya nörolojik hassasiyetin varsa kullanmadan önce doktoruna danış.</span></div>
        <div class="band-grid">${D.BANDS.map((b) => `<button class="band" data-act="binBand" data-band="${b.id}"><b>${b.name}</b><small>${b.lo}–${b.hi} Hz</small></button>`).join('')}</div>
        <div class="grid2" style="margin-top:12px">
          <div class="ch-box L"><h4>${ic('headphones')} Sol kulak</h4><div class="row" style="margin-top:6px"><input class="field hzv" id="bL" type="number" inputmode="decimal" step="any" min="20" max="1500" data-in="bL" value="${BN.left}" style="height:48px;font-size:22px;font-weight:800;padding:0 10px;color:var(--cyan)"><span class="dim">Hz</span></div><input type="range" id="bLs" min="20" max="1000" step="0.5" value="${BN.left}" data-in="bLs"></div>
          <div class="ch-box R"><h4>${ic('headphones')} Sağ kulak</h4><div class="row" style="margin-top:6px"><input class="field hzv" id="bR" type="number" inputmode="decimal" step="any" min="20" max="1500" data-in="bR" value="${BN.right}" style="height:48px;font-size:22px;font-weight:800;padding:0 10px;color:#c084fc"><span class="dim">Hz</span></div><input type="range" id="bRs" min="20" max="1000" step="0.5" value="${BN.right}" data-in="bRs"></div>
        </div>
        <div class="diff-big" style="margin-top:12px"><small class="dim">Frekans farkı (algılanan vuruş) — otomatik hesaplanır</small><br><b id="bDiff">${fmtHz(d)} Hz</b><div class="muted" id="bBand" style="font-size:13px"></div><div class="dim" id="bCarr" style="font-size:11.5px;margin-top:4px"></div></div>
        <div class="note warn" id="bWarn" hidden style="margin-top:10px">${ic('alert')}<span>30 Hz üzerindeki farklar ve 1000 Hz üzerindeki taşıyıcılar binaural vuruş olarak zayıf algılanır; iki ayrı ton gibi duyulabilir.</span></div>
        <div class="glass card-pad" style="margin-top:12px">
          <div class="lbl">Hızlı ayar: fark (vuruş) <b></b></div><input type="range" min="5" max="450" value="${Math.round(d * 10)}" data-in="bBeat">
          <div class="lbl" style="margin-top:6px">Taşıyıcı frekans</div><input type="range" min="60" max="800" value="${BN.left}" data-in="bCarrier">
          <div class="lbl" style="margin-top:12px">Gerçek stereo çıkış <b>Sol / Sağ seviye</b></div>
          <div class="meters"><div><div class="meter L"><i id="mL"></i></div><small class="dim">Sol</small></div><div><div class="meter R"><i id="mR"></i></div><small class="dim">Sağ</small></div></div>
          <div class="row" style="margin-top:14px;gap:14px"><button class="big-play ${binOn() && Engine.state === 'playing' ? 'on' : ''}" data-act="binPlay" id="bPlay">${ic(binOn() && Engine.state === 'playing' ? 'pause' : 'play')}</button><div class="grow"><div class="lbl">Ses seviyesi <b id="bVolP">%${Math.round(BN.vol * 100)}</b></div>${slider(BN.vol, 'data-in="bVol"')}</div></div>
          <div class="setting"><div class="st"><b>Arka planda pembe gürültü</b><small>Tonları daha yumuşak duyurur</small></div><button class="switch ${BN.noise ? 'on' : ''}" data-act="binNoise"></button></div>
          <button class="btn block" data-act="binSave">${ic('save')} Özel kombinasyonu kaydet</button></div>
        ${section('Kayıtlı binaural kombinasyonlarım', null, null, saved.length ? `<div class="list">${saved.map((x) => row('bc:' + x.id, sq, { extra: `<button class="icon-btn dim" data-act="delItem" data-store="binaurals" data-id="${x.id}">${ic('trash')}</button>` })).join('')}</div>` : `<div class="note">${ic('info')}<span>Ayarladığın kombinasyonu kaydet; burada ve Favoriler › Frekanslarım'da görünür.</span></div>`)}
        ${section('Bantlar hakkında', null, null, `<div class="list">${D.BANDS.map((b) => `<div class="note"><b style="color:var(--tx);min-width:60px">${b.name}</b><span>${b.lo}–${b.hi} Hz · ${b.desc}</span></div>`).join('')}</div><div class="note sci" style="margin-top:10px">${ic('info')}<span>${D.BINAURAL_NOTE}</span></div>`)}`,
      mount() {
        binUpdate();
        mIv = setInterval(() => { const [l, r] = Engine.getLevels(), mL = $('#mL'), mR = $('#mR'); if (!mL) return clearInterval(mIv); mL.style.width = Math.min(100, l * 260) + '%'; mR.style.width = Math.min(100, r * 260) + '%'; }, 60);
      },
      unmount() { clearInterval(mIv); },
      onEngine(t) { if (t === 'state' || t === 'session' || t === 'layers') { const b = $('#bPlay'); if (b) { const on = binOn() && Engine.state === 'playing'; b.innerHTML = ic(on ? 'pause' : 'play'); b.classList.toggle('on', on); } } }
    };
  }

  const TEMPLATES = [
    { n: 'Yağmurlu uyku', l: [{ type: 'sound', id: 'rain-light', vol: 0.5 }, { type: 'sound', id: 'ocean', vol: 0.25 }, { type: 'sound', id: 'pink', vol: 0.15 }, { type: 'tone', hz: 432, wave: 'sine', vol: 0.08, enabled: false, opt: true, label: '432 Hz (isteğe bağlı)' }] },
    { n: 'Orman meditasyonu', l: [{ type: 'sound', id: 'birds', vol: 0.35 }, { type: 'sound', id: 'wind', vol: 0.2 }, { type: 'sound', id: 'stream', vol: 0.35 }, { type: 'sound', id: 'piano', vol: 0.3 }] },
    { n: 'Odaklanma', l: [{ type: 'sound', id: 'brown', vol: 0.45 }, { type: 'sound', id: 'rain-light', vol: 0.3 }, { type: 'sound', id: 'library', vol: 0.35 }] },
    { n: 'Örnek oranlar', l: [{ type: 'sound', id: 'rain-light', vol: 0.5 }, { type: 'sound', id: 'ocean', vol: 0.25 }, { type: 'sound', id: 'wind', vol: 0.15 }, { type: 'tone', hz: 432, wave: 'sine', vol: 0.1 }] }
  ];
  A.actions.mixTpl = (el) => { const t = TEMPLATES[+el.dataset.i]; Engine.play({ ref: 'mix:tpl' + el.dataset.i, kind: 'mix', title: t.n, sub: 'Şablon karışım', icon: 'sliders', colors: ['#312e81', '#0e7490'], cat: 'mix', layers: JSON.parse(JSON.stringify(t.l)) }); };
  A.actions.mixStopAll = () => Engine.stop();
  A.actions.mixRename = (el) => { const m = Store.getItem('mixes', el.dataset.id); A.prompt2('Yeniden adlandır', null, m.name, async (n) => { m.name = n; await Store.put('mixes', m); A.render(); }); };
  A.actions.mixCover = async (el) => { const m = Store.getItem('mixes', el.dataset.id); if (!m) return; m.cover = A.AI.coverUrl(m.name, m.layers.map(A.layerName).join(', ')); await Store.put('mixes', m); toast('Kapak görseli Pollinations ile üretiliyor (10–20 sn sürebilir)…', 'ok', 4500); A.render(); };
  function tabMixer() {
    const s = Engine.session, active = !!s && Engine.state !== 'stopped', mixes = Store.list('mixes'), mq = q(mixes.map((m) => 'm:' + m.id));
    return {
      html: `<div class="glass card-pad">
        <div class="row between"><div><small class="dim" style="font-size:11px;letter-spacing:.12em;text-transform:uppercase">Akıllı ses karıştırma</small><h3 style="font-size:18px;margin-top:2px" id="mxTitle">${active ? esc(s.title) : 'Kendi atmosferini oluştur'}</h3></div>${active ? `<button class="big-play" data-act="toggle" data-play-state style="width:54px;height:54px">${ic(Engine.state === 'playing' ? 'pause' : 'play')}</button>` : ''}</div>
        ${active ? `<div class="lbl" style="margin-top:14px">Karışım oranları</div><div class="mix-bar" data-mixbar>${A.mixBar()}</div>` : `<p class="dim" style="font-size:13px;margin-top:6px;line-height:1.5">Katman ekleyerek başla veya bir şablon seç. Her sesin seviyesini ayrı ayarlayabilir, katmanları açıp kapatabilir ve karışımını isimlendirip kaydedebilirsin.</p>`}
        <div class="lbl" style="margin-top:14px">Genel ses seviyesi <b id="mxVol">%${Math.round(Engine.volume * 100)}</b></div>${slider(Engine.volume, 'data-in="volume" id="mxVolR"')}</div>
        <div class="chips scroll" style="margin-top:12px">${TEMPLATES.map((t, i) => `<button class="chip" data-act="mixTpl" data-i="${i}">${ic('sliders')}${t.n}</button>`).join('')}<button class="chip" data-act="aiMix">${ic('sparkle')}Yapay zekâ</button></div>
        <div class="list" data-layer-list style="margin-top:12px">${active ? A.layersHTML() : ''}</div>
        <button class="add-layer" data-act="addLayerSheet" style="margin-top:10px">${ic('plus')} Katman ekle</button>
        ${active ? `<div class="row" style="margin-top:12px"><button class="btn pri grow" data-act="saveMix">${ic('save')} Kombinasyonu kaydet</button><button class="btn" data-act="timerSheet">${ic('timer')}</button><button class="btn" data-act="mixStopAll">${ic('stop')}</button></div>` : ''}
        ${section('Kayıtlı karışımlarım', mixes.length ? mixes.length + ' karışım' : null, null, mixes.length ? `<div class="list">${mixes.map((m) => row('m:' + m.id, mq, { extra: `<button class="icon-btn dim" data-act="mixMenu" data-id="${m.id}">${ic('more')}</button>` })).join('')}</div>` : `<div class="note">${ic('save')}<span>Henüz kayıtlı karışım yok. Bir karışım oluştur ve <b>Kombinasyonu kaydet</b>'e dokun.</span></div>`)}`,
      onEngine(t) { if (t === 'session' || (t === 'state' && Engine.state === 'stopped') || t === 'saved') A.render(); if (t === 'volume') { const v = $('#mxVol'); if (v) v.textContent = '%' + Math.round(Engine.volume * 100); } }
    };
  }
  A.actions.mixMenu = (el) => { const id = el.dataset.id, m = Store.getItem('mixes', id); A.sheet(`<h3>${esc(m.name)}</h3><p class="sub">${esc(m.desc || '')}</p>
    <button class="menu-item" data-act="play" data-ref="m:${id}">${ic('play')} Oynat</button>
    <button class="menu-item" data-act="openInMixer" data-ref="m:${id}">${ic('sliders')} Mikserde düzenle</button>
    <button class="menu-item" data-act="mixRename" data-id="${id}">${ic('edit')} Yeniden adlandır</button>
    <button class="menu-item" data-act="mixCover" data-id="${id}">${ic('sparkle')} Yapay zekâ kapak görseli üret</button>
    <button class="menu-item" data-act="addToCol" data-ref="m:${id}">${ic('folder')} Koleksiyona ekle</button>
    <button class="menu-item" data-act="delItem" data-store="mixes" data-id="${id}" style="color:var(--danger)">${ic('trash')} Sil</button>`); };

  function tabSolf() {
    return {
      html: `<p class="muted" style="font-size:13px;line-height:1.55;margin-bottom:12px">Her frekansın detay sayfasında açıklama, geleneksel anlamlar, bilimsel olarak bilinen özellikler, zamanlayıcı ve karşılaştırma bulunur.</p>
        <div class="solf-grid">${D.SOLF.map((s) => `<button class="solf ${A.isOn('f:' + s.hz) ? 'on' : ''}" data-go="#/freq/${s.hz}"><b>${s.hz}</b><small>Hz · ${esc(s.name)}</small>${waveSvg(s.hz)}</button>`).join('')}</div>
        ${section('Özel koleksiyonlar', null, null, `<div class="hscroll">${['c-432', 'c-528', 'c-solfeggio'].map((id) => colTile(D.COL_MAP[id])).join('')}</div>`)}
        <div class="note sci" style="margin-top:16px">${ic('info')}<span><b>Bilimsel durum:</b> ${esc(D.SOLF_SCIENCE.general)}</span></div>`
    };
  }

  function tabAnalyzer() {
    const mode = Store.state.flags.anMode || 'spectrum'; let id = null, iv = null;
    return {
      html: `<div class="seg" style="margin-bottom:12px">${Object.entries(Viz.modes).map(([k, v]) => `<button class="${k === mode ? 'on' : ''}" data-act="anMode" data-m="${k}">${v}</button>`).join('')}</div>
        <canvas class="viz-big" id="anCv"></canvas>
        <div class="kv" style="margin-top:12px"><div><small>Baskın frekans</small><b id="anPeak">—</b></div><div><small>Seviye (L / R)</small><b id="anLvl">—</b></div><div><small>Örnekleme hızı</small><b>${Engine.ctx ? Engine.ctx.sampleRate + ' Hz' : '—'}</b></div><div><small>FFT çözünürlüğü</small><b>${Engine.ctx ? (Engine.ctx.sampleRate / 4096).toFixed(1) + ' Hz/bin' : '4096 nokta'}</b></div></div>
        <div id="anIdle" ${Engine.state === 'playing' ? 'hidden' : ''} class="glass card-pad" style="margin-top:12px"><p class="muted" style="font-size:13px;margin-bottom:10px">Analiz için bir ses başlat. Görselleştirme, AnalyserNode ile gerçek ses çıkışından üretilir.</p><div class="chips"><button class="chip" data-act="play" data-ref="s:pink">Pembe gürültü</button><button class="chip" data-act="play" data-ref="f:528">528 Hz</button><button class="chip" data-act="play" data-ref="s:rain-light">Hafif yağmur</button><button class="chip" data-act="play" data-ref="p:m-bowls">Tibet çanakları</button></div></div>
        <div class="note" style="margin-top:12px">${ic('info')}<span>Spektrum logaritmik frekans eksenindedir (20 Hz – 20 kHz). Seviye göstergesi dBFS cinsindendir; 0 dBFS dijital tavanı temsil eder, cihazının gerçek ses basıncını değil.</span></div>`,
      mount(v) {
        id = Viz.add($('#anCv', v), mode, { axis: true, count: 64, inner: 0.3 });
        iv = setInterval(() => { if (Engine.state !== 'playing') return; const p = Engine.peakFrequency(), [l, r] = Engine.getLevels(), db = (x) => (x > 1e-5 ? (20 * Math.log10(x)).toFixed(0) : '−∞'); const pe = $('#anPeak'); if (!pe) return; pe.textContent = p ? fmtHz(Math.round(p * 10) / 10) + ' Hz' : '—'; $('#anLvl').textContent = db(l) + ' / ' + db(r) + ' dB'; }, 250);
        A._anId = () => id;
      },
      unmount() { clearInterval(iv); },
      onEngine(t) { if (t === 'state') { const e = $('#anIdle'); if (e) e.hidden = Engine.state === 'playing'; } }
    };
  }
  A.actions.anMode = (el) => { Store.state.flags.anMode = el.dataset.m; Store.save(); if (A._anId) Viz.setMode(A._anId(), el.dataset.m); $$('[data-act="anMode"]').forEach((b) => b.classList.toggle('on', b === el)); };

  P.studio = ([tab, arg]) => {
    const tabs = [['gen', 'Jeneratör', 'sine'], ['binaural', 'Binaural', 'headphones'], ['mixer', 'Mikser', 'sliders'], ['solfeggio', 'Solfeggio', 'sparkle'], ['analyzer', 'Analizör', 'chart']];
    tab = tabs.find((t) => t[0] === tab) ? tab : 'gen';
    if (tab === 'gen' && arg) G.hz = Math.max(1, Math.min(20000, parseFloat(arg) || G.hz));
    const inner = { gen: tabGen, binaural: () => tabBinaural(arg), mixer: tabMixer, solfeggio: tabSolf, analyzer: tabAnalyzer }[tab]();
    return Object.assign({}, inner, {
      html: `<div class="studio-tabs"><h1 style="font-size:22px;margin:2px 0 10px">Frekans stüdyosu</h1><div class="seg">${tabs.map(([k, n, i]) => `<button class="${k === tab ? 'on' : ''}" data-go="#/studio/${k}">${ic(i)}${n}</button>`).join('')}</div></div><div class="wrap">${inner.html}</div>`
    });
  };

  /* =============== FREKANS DETAYI =============== */
  const INTERVALS = ['Aynı ses (unison)', 'Küçük ikili', 'Büyük ikili', 'Küçük üçlü', 'Büyük üçlü', 'Tam dörtlü', 'Artık dörtlü', 'Tam beşli', 'Küçük altılı', 'Büyük altılı', 'Küçük yedili', 'Büyük yedili'];
  function compareHTML(a, b) {
    const r = b / a, cents = 1200 * Math.log2(r), semis = Math.round(Math.abs(cents) / 100), oct = Math.floor(semis / 12), name = (semis % 12 === 0 && oct > 0 ? oct + ' oktav' : INTERVALS[semis % 12] + (oct ? ' + ' + oct + ' oktav' : ''));
    return `<div class="cmp"><div class="cb"><small class="dim">A</small><br><b>${fmtHz(a)}</b><small class="dim"> Hz</small></div><div class="dim">${ic('chev')}</div><div class="cb"><small class="dim">B</small><br><b>${fmtHz(b)}</b><small class="dim"> Hz</small></div></div>
      <div class="kv" style="margin-top:10px"><div><small>Oran (B/A)</small><b>${r.toFixed(4)}</b></div><div><small>Fark</small><b>${fmtHz(Math.abs(b - a))} Hz</b></div><div><small>Müzikal aralık (yaklaşık)</small><b>${name}</b></div><div><small>Sent farkı</small><b>${cents >= 0 ? '+' : ''}${Math.round(cents)}</b></div></div>
      <p class="dim" style="font-size:11.5px;margin-top:8px">${Math.abs(b - a) < 20 ? 'Birlikte çalındığında saniyede ' + fmtHz(Math.abs(b - a)) + ' kez dalgalanan bir "vuruş" (akustik interferans) duyulur.' : 'Birlikte çalındığında iki ayrı ton olarak duyulur.'}</p>
      <div class="row" style="margin-top:10px"><button class="btn sm grow" data-act="cmpPlay" data-m="a" data-a="${a}" data-b="${b}">A'yı çal</button><button class="btn sm grow" data-act="cmpPlay" data-m="b" data-a="${a}" data-b="${b}">B'yi çal</button><button class="btn sm pri grow" data-act="cmpPlay" data-m="ab" data-a="${a}" data-b="${b}">Birlikte</button></div>`;
  }
  A.actions.cmpPlay = (el) => {
    const a = +el.dataset.a, b = +el.dataset.b, m = el.dataset.m, layers = [];
    if (m !== 'b') layers.push({ type: 'tone', hz: a, wave: 'sine', vol: 0.18 }); if (m !== 'a') layers.push({ type: 'tone', hz: b, wave: 'sine', vol: 0.18 });
    Engine.play({ ref: 'cmp:' + m + a + '_' + b, kind: 'freq', title: m === 'ab' ? fmtHz(a) + ' + ' + fmtHz(b) + ' Hz' : fmtHz(m === 'a' ? a : b) + ' Hz', sub: 'Frekans karşılaştırma', icon: 'sine', colors: ['#6d28d9', '#0e7490'], cat: 'freq', hz: m === 'b' ? b : a, layers });
  };
  A.actions.freqWith = (el) => {
    const hz = +el.dataset.hz, id = el.dataset.id;
    Engine.play({ ref: 'fw:' + hz + ':' + id, kind: 'mix', title: hz + ' Hz + ' + D.SOUND_MAP[id].name, sub: 'Frekans ve doğa', icon: D.SOUND_MAP[id].icon, colors: ['#6d28d9', D.SOUND_MAP[id].colors[0]], cat: 'freq', hz, layers: [{ type: 'sound', id, vol: 0.5 }, { type: 'tone', hz, wave: 'sine', vol: 0.1 }] });
  };
  P.freq = ([hzS]) => {
    const hz = parseFloat(hzS) || 528, so = D.SOLF.find((x) => x.hz === hz), n = A.noteOf(hz), ref = 'f:' + hz;
    const others = D.SOLF.map((x) => x.hz).filter((x) => x !== hz).concat([440]);
    let cmpB = hz === 432 ? 440 : hz === 528 ? 432 : others[0];
    return {
      html: `<div class="phead" style="text-align:center"><div class="phead-bg" style="background:radial-gradient(70% 90% at 50% 0%,#6d28d9,transparent 70%)"></div><div style="text-align:left">${back()}</div>
        <small class="dim" style="letter-spacing:.16em;text-transform:uppercase;font-size:11px">${so ? 'Solfeggio · ' + esc(so.name) : 'Frekans'}</small>
        <div class="big-hz" style="margin-top:8px">${fmtHz(hz)}<span style="font-size:24px"> Hz</span></div>
        <p>${n ? `En yakın nota ${n.name} (${n.en}), ${n.cents >= 0 ? '+' : ''}${n.cents} sent` : ''}</p>
        <canvas class="scope" id="fqScope" style="height:90px;margin-top:14px"></canvas>
        <div class="row" style="justify-content:center;gap:16px;margin-top:14px"><button class="icon-btn ${Store.isFav(ref) ? 'fav-on' : 'dim'}" data-act="fav" data-ref="${ref}">${ic(Store.isFav(ref) ? 'heartf' : 'heart')}</button><button class="big-play play-fab ${A.isOn(ref) ? 'playing' : ''}" data-act="play" data-ref="${ref}" style="width:72px;height:72px">${ic(A.isOn(ref) ? 'pause' : 'play')}</button><button class="icon-btn dim" data-go="#/studio/gen/${hz}" aria-label="Jeneratörde aç">${ic('sliders')}</button></div></div>
      <div class="wrap">
        ${so ? `<div class="glass card-pad"><h3 style="font-size:16px">Frekans hakkında</h3><p class="prose" style="margin-top:6px">${esc(so.desc)}</p></div>
        <div class="glass card-pad" style="margin-top:10px"><div class="row between"><h3 style="font-size:16px">Geleneksel olarak atfedilen anlamlar</h3><span class="tag belief">İnanış</span></div><p class="prose" style="margin-top:6px">${esc(so.trad)}</p><p class="dim" style="font-size:11.5px;margin-top:8px">Bu anlamlar kültürel ve spiritüel geleneklere dayanır; bilimsel olarak doğrulanmış etkiler değildir.</p></div>` : ''}
        <div class="glass card-pad" style="margin-top:10px"><div class="row between"><h3 style="font-size:16px">Bilimsel olarak bilinen özellikler</h3><span class="tag sci">Fizik</span></div>
          <div class="kv" style="margin-top:10px"><div><small>Periyot</small><b>${(1000 / hz).toFixed(3)} ms</b></div><div><small>Havada dalga boyu (20 °C)</small><b>${(343 / hz).toFixed(3)} m</b></div><div><small>Bir oktav aşağı / yukarı</small><b>${fmtHz(hz / 2)} / ${fmtHz(hz * 2)} Hz</b></div><div><small>Duyulabilirlik</small><b>${hz < 20 ? 'İnfrases' : hz > 16000 ? 'Çok yüksek' : 'Duyulabilir aralık'}</b></div></div>
          <p class="prose" style="margin-top:10px">${esc(D.SOLF_SCIENCE[hz] || '')} ${so ? esc(D.SOLF_SCIENCE.general) : 'Saf bir sinüs tonu tek bir frekanstan oluşur; harmonik içermez.'}</p></div>
        ${section('Zamanlayıcı', null, null, timerBlock([5, 10, 15, 30, 45, 60]))}
        ${section('Doğa sesiyle birlikte çal', 'Frekans düşük seviyede arka plana eklenir', null, `<div class="chips">${['rain-light', 'ocean', 'stream', 'forest', 'pad', 'bowls'].map((id) => `<button class="chip" data-act="freqWith" data-hz="${hz}" data-id="${id}">${ic(D.SOUND_MAP[id].icon)}${D.SOUND_MAP[id].name}</button>`).join('')}</div>`)}
        ${section('Diğer frekanslarla karşılaştır', null, null, `<select class="field" id="cmpSel">${others.map((o) => `<option value="${o}" ${o === cmpB ? 'selected' : ''}>${o} Hz${o === 440 ? ' (standart La)' : ''}</option>`).join('')}</select><div id="cmpOut" style="margin-top:12px">${compareHTML(hz, cmpB)}</div>`)}
        ${section('Diğer Solfeggio frekansları', null, null, `<div class="hscroll">${D.SOLF.filter((x) => x.hz !== hz).map((s) => `<button class="hz-pill" data-go="#/freq/${s.hz}"><b>${s.hz}</b><small>Hz · ${esc(s.name)}</small>${waveSvg(s.hz)}</button>`).join('')}</div>`)}
      </div>`,
      mount(v) { Viz.add($('#fqScope', v), 'wave', { len: 700 }); $('#cmpSel', v).onchange = (e) => { $('#cmpOut').innerHTML = compareHTML(hz, +e.target.value); }; }
    };
  };

  /* =============== FAVORİLER =============== */
  P.favorites = ([tab]) => {
    tab = tab || 'fav';
    const tabs = [['fav', 'Favoriler'], ['cols', 'Koleksiyonlarım'], ['mixes', 'Karışımlarım'], ['freqs', 'Frekanslarım'], ['history', 'Geçmiş']];
    const last = Store.state.last; let body = '';
    if (tab === 'fav') { const f = Store.state.favorites.filter((r) => A.resolve(r)), fq = q(f); body = f.length ? `<div class="list">${f.map((r) => row(r, fq, { extra: `<button class="icon-btn dim" data-act="itemMenu" data-ref="${esc(r)}">${ic('more')}</button>` })).join('')}</div>` : `<div class="empty">${ic('heart')}<br>Henüz favorin yok.<br>Herhangi bir sesteki kalp simgesine dokunarak ekleyebilirsin.</div>`; }
    if (tab === 'cols') { const c = Store.list('collections'); body = `<button class="add-layer" data-act="colNew">${ic('plus')} Yeni koleksiyon oluştur</button><div class="list" style="margin-top:10px">${c.map((x) => `<button class="item" data-go="#/mycol/${x.id}" style="text-align:left">${cover({ ref: x.id, colors: ['#4338ca', '#0e7490'], icon: 'folder' })}<div class="meta"><b>${esc(x.name)}</b><small>${x.items.length} öğe</small></div>${ic('chev')}</button>`).join('')}</div>${c.length ? '' : `<div class="empty">Kendi koleksiyonlarını oluştur; seslerdeki ⋯ menüsünden “Koleksiyona ekle” ile doldur.</div>`}`; }
    if (tab === 'mixes') { const m = Store.list('mixes'), mq = q(m.map((x) => 'm:' + x.id)); body = m.length ? `<div class="list">${m.map((x) => row('m:' + x.id, mq, { extra: `<button class="icon-btn dim" data-act="mixMenu" data-id="${x.id}">${ic('more')}</button>` })).join('')}</div>` : `<div class="empty">${ic('sliders')}<br>Kayıtlı karışımın yok.<br><button class="btn sm pri" data-go="#/studio/mixer" style="margin-top:12px">Miksere git</button></div>`; }
    if (tab === 'freqs') { const g = Store.list('freqs'), b = Store.list('binaurals'), refs = g.map((x) => 'g:' + x.id).concat(b.map((x) => 'bc:' + x.id)), fq = q(refs); body = refs.length ? `<div class="list">${g.map((x) => row('g:' + x.id, fq, { extra: `<button class="icon-btn dim" data-act="delItem" data-store="freqs" data-id="${x.id}">${ic('trash')}</button>` })).join('')}${b.map((x) => row('bc:' + x.id, fq, { extra: `<button class="icon-btn dim" data-act="delItem" data-store="binaurals" data-id="${x.id}">${ic('trash')}</button>` })).join('')}</div>` : `<div class="empty">${ic('sine')}<br>Jeneratörde veya Binaural stüdyosunda kaydettiğin frekanslar burada.<br><button class="btn sm pri" data-go="#/studio/gen" style="margin-top:12px">Frekans oluştur</button></div>`; }
    if (tab === 'history') { const h = Store.state.history.filter((x) => A.resolve(x.ref)), hq = q(h.map((x) => x.ref)); body = h.length ? `<div class="list">${h.map((x) => row(x.ref, hq, { sub: new Date(x.t).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) + ' · ' + (A.resolve(x.ref).sub || '') })).join('')}</div><button class="btn block ghost" data-act="histClear" style="margin-top:12px">${ic('trash')} Geçmişi temizle</button>` : `<div class="empty">${ic('clock')}<br>Dinleme geçmişin boş.</div>`; }
    return {
      html: `<div class="wrap" style="padding-top:6px"><h1 style="font-size:26px">Kitaplığım</h1>
        ${last ? `<button class="feature" data-act="resume" style="width:100%;text-align:left;margin-top:14px">${cover(Object.assign({}, last.item))}<div class="f-meta"><small>Son dinlediğin yerden devam et</small><h3>${esc(last.item.title)}</h3><p>${last.layers.map(A.layerName).slice(0, 4).join(' · ')}</p></div><span class="play-fab">${ic('play')}</span></button>` : ''}
        <div class="seg" style="margin:16px 0 14px">${tabs.map(([k, n]) => `<button class="${k === tab ? 'on' : ''}" data-go="#/favorites/${k}">${n}</button>`).join('')}</div>${body}</div>`,
      onFav() { if (tab === 'fav') A.render(); },
      onEngine(t) { if (t === 'saved') A.render(); }
    };
  };
  A.actions.histClear = () => { Store.clearHistory(); A.render(); };
  P.mycol = ([id]) => {
    const c = Store.getItem('collections', id); if (!c) return P.favorites(['cols']);
    const items = c.items.filter((r) => A.resolve(r)), qid = q(items);
    return {
      html: phead(esc(c.name), items.length + ' öğe · kişisel koleksiyon', ['#4338ca', '#0e7490'], 'folder', '#/favorites/cols') + `<div class="wrap">
        <div class="row">${items.length ? `<button class="btn pri" data-act="play" data-ref="${esc(items[0])}" data-q="${qid}">${ic('play')} Oynat</button>` : ''}<button class="btn" data-act="colRename" data-id="${id}">${ic('edit')} Adlandır</button><button class="btn danger" data-act="delItem" data-store="collections" data-id="${id}">${ic('trash')}</button></div>
        <div class="list" style="margin-top:14px">${items.map((r) => row(r, qid, { extra: `<button class="icon-btn dim" data-act="colRemove" data-id="${id}" data-ref="${esc(r)}">${ic('x')}</button>` })).join('') || `<div class="empty">Bu koleksiyon boş. Herhangi bir sesin ⋯ menüsünden “Koleksiyona ekle”yi kullan.</div>`}</div></div>`
    };
  };
  A.actions.colRename = (el) => { const c = Store.getItem('collections', el.dataset.id); A.prompt2('Yeniden adlandır', null, c.name, async (n) => { c.name = n; await Store.put('collections', c); A.render(); }); };
  A.actions.colRemove = async (el) => { const c = Store.getItem('collections', el.dataset.id); c.items = c.items.filter((r) => r !== el.dataset.ref); await Store.put('collections', c); A.render(); };

  /* =============== PROFİL ve İSTATİSTİK =============== */
  function donut(canvas, entries) {
    const dpr = Math.min(devicePixelRatio || 1, 2), r = canvas.getBoundingClientRect(), w = canvas.width = r.width * dpr, h = canvas.height = r.height * dpr, ctx = canvas.getContext('2d');
    const tot = entries.reduce((a, e) => a + e[1], 0) || 1, cx = h / 2 + 4 * dpr, cy = h / 2, R = h / 2 - 6 * dpr, cols = ['#22d3ee', '#818cf8', '#c084fc', '#f472b6', '#2dd4bf', '#fbbf24'];
    let a = -Math.PI / 2;
    entries.forEach((e, i) => { const s = e[1] / tot * Math.PI * 2; ctx.strokeStyle = cols[i % cols.length]; ctx.lineWidth = 16 * dpr; ctx.beginPath(); ctx.arc(cx, cy, R - 8 * dpr, a + 0.02, a + s - 0.02); ctx.stroke(); a += s; });
    ctx.font = (12 * dpr) + 'px Sora,sans-serif'; ctx.textBaseline = 'middle';
    entries.forEach((e, i) => { const y = 16 * dpr + i * 22 * dpr, x = h + 20 * dpr; ctx.fillStyle = cols[i % cols.length]; ctx.fillRect(x, y - 5 * dpr, 10 * dpr, 10 * dpr); ctx.fillStyle = '#eef0ff'; ctx.fillText(e[0] + '  ' + Math.round(e[1] / tot * 100) + '%', x + 18 * dpr, y); });
  }
  const catName = (c) => (D.CAT_MAP[c] ? D.CAT_MAP[c].name : { nature: 'Doğa sesleri', freq: 'Frekanslar', binaural: 'Binaural', mix: 'Karışımlarım' }[c] || c);
  P.profile = ([sec]) => {
    const S = Store.state.stats, p = Store.prefs(), prof = Store.state.profile, td = S.days[Store.today()] || 0;
    const L = last7(), week = L.reduce((a, x) => a + (S.days[x.k] || 0), 0), total = Object.values(S.days).reduce((a, b) => a + b, 0);
    let streak = 0; for (let i = 0; i < 365; i++) { const k = Store.today(new Date(Date.now() - i * 864e5)); if (S.days[k] > 30) streak++; else if (i > 0) break; }
    const topItems = Object.entries(S.items).filter(([r]) => !/^(gen|bin|mix|cmp|fw):/.test(r) || S.titles[r]).sort((a, b) => b[1] - a[1]).slice(0, 6), maxI = topItems[0] ? topItems[0][1] : 1;
    const topF = Object.entries(S.freqs).sort((a, b) => b[1] - a[1]).slice(0, 6), maxF = topF[0] ? topF[0][1] : 1;
    const cats = Object.entries(S.cats).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([c, v]) => [catName(c), v]);
    const ai = A.AI.get();
    return {
      html: `<div class="wrap" style="padding-top:6px">
        <div class="prof-card"><div class="avatar">${esc((prof.name || 'M').charAt(0).toLocaleUpperCase('tr-TR'))}</div><div class="grow"><h2 style="font-size:20px">${esc(prof.name)}</h2><small class="dim">${Object.keys(S.days).length ? Object.keys(S.days).length + ' gün dinleme · ' + streak + ' günlük seri' : 'Dinlemeye başladıkça istatistiklerin burada oluşur'}</small></div><button class="icon-btn" data-act="profName">${ic('edit')}</button></div>
        <section class="sec"><div class="stat-grid"><div class="stat"><small>Bugün</small><b>${fmtDur(td)}</b></div><div class="stat"><small>Bu hafta</small><b>${fmtDur(week)}</b></div><div class="stat"><small>Toplam</small><b>${fmtDur(total)}</b></div><div class="stat"><small>Favoriler</small><b>${Store.state.favorites.length}</b></div></div></section>
        ${section('Haftalık dinleme süresi', 'dakika', null, `<div class="glass card-pad"><canvas class="chart" id="pWeek"></canvas></div>`)}
        ${section('En çok dinlenen sesler', null, null, topItems.length ? `<div class="glass card-pad">${topItems.map(([r, v]) => `<div class="bar-row"><span class="bt">${esc(S.titles[r] || (A.resolve(r) || {}).title || r)}</span><span class="bb"><i style="width:${v / maxI * 100}%"></i></span><span class="bv">${fmtDur(v)}</span></div>`).join('')}</div>` : `<div class="note">${ic('chart')}<span>Henüz veri yok.</span></div>`)}
        ${section('En çok kullanılan frekanslar', null, null, topF.length ? `<div class="glass card-pad">${topF.map(([f, v]) => `<div class="bar-row"><span class="bt">${f.startsWith('Δ') ? 'Binaural ' + f.slice(1) + ' Hz' : f + ' Hz'}</span><span class="bb"><i style="width:${v / maxF * 100}%"></i></span><span class="bv">${fmtDur(v)}</span></div>`).join('')}</div>` : `<div class="note">${ic('sine')}<span>Frekans içeren sesleri dinledikçe burada görünür.</span></div>`)}
        ${section('Favori kategoriler', null, null, cats.length ? `<div class="glass card-pad"><canvas class="chart" id="pCats" style="height:${Math.max(140, cats.length * 24 + 20)}px"></canvas></div>` : `<div class="note">${ic('compass')}<span>Henüz veri yok.</span></div>`)}
        ${section('Dinleme geçmişi', null, '#/favorites/history', Store.state.history.length ? `<div class="glass card-pad">${Store.state.history.slice(0, 5).map((h) => `<div class="bar-row"><span class="bt" style="width:auto;flex:1">${esc(h.title)}</span><span class="bv" style="width:auto">${new Date(h.t).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span></div>`).join('')}</div>` : '<div class="note">Henüz geçmiş yok.</div>')}

        ${section('Ses ve güvenlik', null, null, `<div class="glass card-pad">
          <div class="setting"><div class="st"><b>Ses seviyesi</b><small>Güvenli varsayılan %50</small></div><div style="width:45%">${slider(Engine.volume, 'data-in="volume"')}</div></div>
          <div class="setting"><div class="st"><b>Maksimum ses sınırı</b><small>Uygulamanın çıkışını bu oranla sınırlar: %${Math.round(p.maxVolume * 100)}</small></div><div style="width:45%"><input type="range" min="40" max="100" value="${Math.round(p.maxVolume * 100)}" data-in="maxVol"></div></div>
          <div class="setting"><div class="st"><b>Fade Out süresi</b><small>Zamanlayıcı bitmeden önce kademeli azaltma</small></div><select class="field" id="pFade" style="width:120px;height:40px">${[[0, 'Kapalı'], [30, '30 sn'], [60, '1 dk'], [120, '2 dk'], [300, '5 dk'], [600, '10 dk']].map(([v, n]) => `<option value="${v}" ${p.fadeSec === v ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
          <div class="setting"><div class="st"><b>Listede ilerleme süresi</b><small>“Listede ilerle” tekrar modunda her öğenin süresi</small></div><select class="field" id="pList" style="width:120px;height:40px">${[5, 10, 15, 20, 30].map((v) => `<option value="${v}" ${p.listMinutes === v ? 'selected' : ''}>${v} dk</option>`).join('')}</select></div>
          <div class="setting"><div class="st"><b>Açılışta ruh hali sorusu</b><small>“Bugün nasıl hissediyorsun?” günde bir kez</small></div><button class="switch ${p.askMood ? 'on' : ''}" data-act="prefToggle" data-k="askMood"></button></div>
          <div class="setting"><div class="st"><b>Sistem bildirimleri</b><small>${'Notification' in window ? 'İzin: ' + ({ granted: 'verildi', denied: 'reddedildi', default: 'sorulmadı' }[Notification.permission]) : 'Bu tarayıcı desteklemiyor (iPhone’da Ana Ekrana ekledikten sonra kullanılabilir)'}</small></div>${'Notification' in window && Notification.permission === 'default' ? '<button class="btn sm" data-act="askNotif">İzin ver</button>' : ''}</div>
          <button class="btn block" data-act="safety" style="margin-top:10px">${ic('shield')} Güvenlik ve bilimsel doğruluk bilgisi</button></div>`)}

        <section class="sec" id="aiSec"><div class="sec-h"><div><h2>Yapay zekâ (isteğe bağlı)</h2><small>Anahtarlar yalnızca bu cihazın tarayıcısında saklanır, GitHub'daki koda girmez</small></div></div><div class="glass card-pad">
          <div class="lbl">Gemini API anahtarı</div><div class="row"><input class="field" id="aiKey" type="password" autocomplete="off" value="${esc(ai.gemini)}" placeholder="AIza… / AQ…"><button class="btn sm" data-act="aiShow">Göster</button></div>
          <p id="aiFmt" style="font-size:12px;margin-top:6px;color:var(--teal)">${ai.gemini ? '✓ Anahtar kayıtlı (…' + esc(ai.gemini.slice(-4)) + ')' : ''}</p>
          <div class="lbl" style="margin-top:10px">Model</div><input class="field" id="aiModel" value="${esc(ai.model)}">
          <div class="lbl" style="margin-top:14px">Pollinations anahtarı (kapak görselleri için, isteğe bağlı)</div><input class="field" id="aiPoll" type="password" autocomplete="off" value="${esc(ai.pollinations)}" placeholder="Anahtarsız da çalışır">
          <div class="row" style="margin-top:12px"><button class="btn pri grow" data-act="aiSave">${ic('save')} Kaydet</button><button class="btn grow" data-act="aiTest">Bağlantıyı test et</button></div>
          <p class="dim" style="font-size:11.5px;margin-top:10px;line-height:1.5">Gemini, yazdığın tarife göre uygulamadaki seslerden karışım tasarlar (Ana sayfa ve Mikser › Yapay zekâ). Pollinations, kayıtlı karışımlarına kapak görseli üretir. Anahtar girmeden uygulamanın diğer tüm özellikleri çalışır.</p></div></section>

        ${section('Yapay zekâ görselleri', 'Kapaklar Pollinations ile üretilir ve cihazında önbelleğe alınır', null, `<div class="glass card-pad">
          <div class="setting"><div class="st"><b>Yapay zekâ kapak görselleri</b><small>${A.AI.get().pollinations ? 'Pollinations anahtarınla hızlı üretim' : 'Anahtarsız (yavaş: ~15 sn/görsel). Anahtar eklersen hızlanır.'} · Önbellekte: <span id="cvCount">${window.Covers ? Covers.count : 0}</span></small></div><button class="switch ${p.aiCovers !== false ? 'on' : ''}" data-act="cvToggle"></button></div>
          <div class="row" style="margin-top:10px"><button class="btn grow" data-act="cvAll">${ic('sparkle')} Tüm kapakları üret</button><button class="btn" data-act="cvTest">Test</button><button class="btn" data-act="cvClear">${ic('trash')}</button></div><p class="dim" id="cvProg" style="font-size:12px;margin-top:8px">${window.Covers ? `Bu oturum: ${Covers.stats.ok} hazır · ${Covers.queue.length + Covers.active} sırada · ${Covers.stats.fail} hata${Covers.stats.last ? ' · Son hata: ' + esc(Covers.stats.last) : ''}` : ''}</p></div>`)}
        ${section('Ses kaynakları ve lisanslar', null, null, `<div class="glass card-pad prose" style="font-size:12.5px">${D.SOUNDS.filter((x) => x.file).length} ses gerçek kayıttır; diğerleri cihazda Web Audio ile sentezlenir.<div style="margin-top:8px">${Object.entries(D.SOURCES).map(([k, v]) => `<div style="margin:6px 0"><b>${esc(D.SOUNDS.filter((x) => x.src === k).map((x) => x.name).join(', '))}</b><br>${esc(v.by)} · ${esc(v.lic)} · <a href="${v.url}" target="_blank" rel="noopener">kaynak</a></div>`).join('')}</div></div>`)}
        ${section('Veriler', 'Tüm veriler bu cihazda saklanır (localStorage + IndexedDB)', null, `<div class="row"><button class="btn grow" data-act="exportData">${ic('download')} Dışa aktar</button><button class="btn danger grow" data-act="resetData">${ic('trash')} Sıfırla</button></div>`)}
        <div class="note" style="margin-top:16px">${ic('info')}<span><b>iPhone / Android'de arka plan sesi:</b> Uygulama içinde sayfa değiştirdiğinde ses kesilmez. Ekran kilitlendiğinde veya başka uygulamaya geçildiğinde tarayıcılar sesi durdurabilir; FREQUENCY bunu en aza indirmek için oynatma oturumu ve kilit ekranı kontrollerini (Media Session) kullanır. En iyi sonuç için Safari'de <b>Paylaş › Ana Ekrana Ekle</b> ile uygulama olarak aç ve sessiz modu kapat.</span></div>
        <p class="dim" style="text-align:center;font-size:11px;margin:22px 0 6px">FREQUENCY 1.1 · Gerçek kayıtlar + Web Audio sentezi · Bu bir tıbbi cihaz değildir</p>
      </div>`,
      mount(v) {
        barChart($('#pWeek', v), L.map((x) => x.d.toLocaleDateString('tr-TR', { weekday: 'short' })), L.map((x) => Math.round((S.days[x.k] || 0) / 60)));
        if (cats.length) donut($('#pCats', v), cats);
        $('#pFade', v).onchange = (e) => Store.setPref('fadeSec', +e.target.value);
        $('#pList', v).onchange = (e) => Store.setPref('listMinutes', +e.target.value);
        $('#aiKey', v).oninput = (e) => { const k = e.target.value.trim(), f = $('#aiFmt'); f.style.color = /^(AIza|AQ\.)[\w.-]{20,}$/.test(k) ? 'var(--teal)' : 'var(--warn)'; f.textContent = k ? (/^(AIza|AQ\.)[\w.-]{20,}$/.test(k) ? '✓ Biçim doğru (' + k.length + ' karakter, …' + k.slice(-4) + ')' : 'Biçim beklenenden farklı görünüyor') : ''; };
        if (sec === 'ai') setTimeout(() => $('#aiSec').scrollIntoView({ behavior: 'smooth' }), 100);
      }
    };
  };
  A.inputs.maxVol = (el) => { const m = el.value / 100; Store.setPref('maxVolume', m); Engine.setMaxVolume(m); };
  A.actions.profName = () => A.prompt2('Adın', 'Karşılama ekranında görünür.', Store.state.profile.name, (n) => { Store.state.profile.name = n; Store.save(); $('#topAvatar').textContent = n.charAt(0).toLocaleUpperCase('tr-TR'); A.render(); });
  A.actions.safety = () => A.sheet(`<h3>Güvenlik ve bilimsel doğruluk</h3><div class="list" style="margin-top:8px">
    <div class="note">${ic('shield')}<span><b>Sağlık uygulaması değildir.</b> FREQUENCY hiçbir hastalığı teşhis etmez, tedavi etmez veya önlemez. Sağlık sorunlarında bir uzmana başvur.</span></div>
    <div class="note">${ic('info')}<span><b>Frekans iddiaları:</b> Frekansların hastalıkları iyileştirdiği, DNA onardığı veya organları etkilediği yönündeki iddialar bilimsel olarak kanıtlanmamıştır. Uygulamada geleneksel inanışlar “İnanış”, fiziksel bilgiler “Fizik” etiketiyle ayrılmıştır.</span></div>
    <div class="note">${ic('headphones')}<span><b>Binaural sesler:</b> Etkileri üzerine yapılan araştırmaların sonuçları karışıktır; kesin sonuç beklenmemelidir. Yalnızca kulaklıkla çalışır. Araç kullanırken veya dikkat gerektiren işlerde dinleme.</span></div>
    <div class="note warn">${ic('alert')}<span><b>Epilepsi ve nörolojik hassasiyet:</b> Nöbet geçmişin, epilepsin veya nörolojik bir rahatsızlığın varsa binaural/ritmik sesleri kullanmadan önce doktoruna danış. Rahatsızlık hissedersen hemen durdur.</span></div>
    <div class="note warn">${ic('ear')}<span><b>İşitme sağlığı:</b> Sesler %50 güvenli varsayılan seviyede başlar ve yumuşakça açılır. Maksimum ses sınırını Profil'den ayarlayabilirsin. Uzun süre yüksek seste dinleme kalıcı işitme kaybına yol açabilir.</span></div>
    <div class="note">${ic('moon')}<span><b>Uyku:</b> Uyurken sesi duyulabilir en düşük seviyede tut ve zamanlayıcı kullan.</span></div></div>
    <button class="btn pri block" data-act="closeSheet" style="margin-top:14px">Anladım</button>`);
  A.actions.aiShow = (el) => { const i = $('#aiKey'); i.type = i.type === 'password' ? 'text' : 'password'; el.textContent = i.type === 'password' ? 'Göster' : 'Gizle'; };
  A.actions.aiSave = () => { A.AI.set({ gemini: $('#aiKey').value.trim(), model: $('#aiModel').value.trim() || 'gemini-3-flash-preview', pollinations: $('#aiPoll').value.trim() }); toast('Yapay zekâ ayarları bu cihaza kaydedildi', 'ok'); };
  A.actions.aiTest = async (el) => { A.actions.aiSave(); el.disabled = true; el.textContent = 'Test ediliyor…'; try { const t = await A.AI.call('Sadece "tamam" yaz.'); toast('Bağlantı başarılı: ' + esc(t.trim().slice(0, 30)), 'ok'); } catch (e) { toast(esc(e.message), 'warn', 6000); } el.disabled = false; el.textContent = 'Bağlantıyı test et'; };
  A.actions.exportData = () => { const b = new Blob([Store.exportJSON()], { type: 'application/json' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'frequency-yedek-' + Store.today() + '.json'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); toast('Yedek dosyası indirildi', 'ok'); };
  A.actions.resetData = () => A.sheet(`<h3>Tüm veriler silinsin mi?</h3><p class="sub">Favoriler, geçmiş, istatistikler, kayıtlı karışımlar, frekanslar ve koleksiyonlar silinir. Bu işlem geri alınamaz.</p><div class="row"><button class="btn grow" data-act="closeSheet">Vazgeç</button><button class="btn danger grow" id="rsOk">Sil</button></div>`, (s) => { $('#rsOk', s).onclick = async () => { Engine.stop(); await Store.reset(); A.closeSheet(); toast('Veriler sıfırlandı'); location.hash = '#/home'; A.render(); }; });
})();

(function () {
  const A = window.App, $ = A.$;
  A.actions.cvToggle = (el) => { const v = Store.prefs().aiCovers === false; Store.setPref('aiCovers', v); el.classList.toggle('on', v); if (v) Covers.scan(); };
  A.actions.cvTest = async (el) => { el.disabled = true; el.textContent = '…'; const out = $('#cvProg'); out.textContent = 'Pollinations\'a test görseli isteniyor (en fazla 2 dk)…'; try { const sec = await Covers.test(); out.innerHTML = '✓ Görsel geldi: ' + sec + '. Kapaklar çalışıyor.'; out.style.color = 'var(--teal)'; Covers.scan(); } catch (e) { out.textContent = '✗ ' + e.message; out.style.color = 'var(--warn)'; } el.disabled = false; el.textContent = 'Test'; };
  A.actions.cvClear = async () => { await Covers.clear(); A.toast('Görsel önbelleği temizlendi'); A.render(); };
  A.actions.cvAll = () => { if (Store.prefs().aiCovers === false) Store.setPref('aiCovers', true); const n = Covers.prefetchAll((d, t) => { const e = $('#cvProg'); if (e) e.textContent = d + ' / ' + t + ' görsel hazır' + (d >= t ? ' ✓' : '…'); const c = $('#cvCount'); if (c) c.textContent = Covers.count; }); A.toast(n + ' kapak sıraya alındı. Uygulamayı kullanmaya devam edebilirsin.', 'ok', 4500); };
})();
