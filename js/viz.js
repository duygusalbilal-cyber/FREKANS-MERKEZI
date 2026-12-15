/* FREQUENCY — Gerçek zamanlı görselleştirme (AnalyserNode verisi) + yıldızlı arka plan */
(function () {
  'use strict';
  const items = new Map(); let uid = 0, raf = 0, fData = null, wData = null, frame = 0;

  function fit(c) {
    const d = Math.min(window.devicePixelRatio || 1, 2), r = c.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width * d)), h = Math.max(1, Math.round(r.height * d));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    return { w, h, d };
  }
  function grad(ctx, x0, y0, x1, y1) { const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, '#22d3ee'); g.addColorStop(0.55, '#818cf8'); g.addColorStop(1, '#c084fc'); return g; }
  // Logaritmik frekans eksenine göre örnekleme
  function logBins(n, count, sr, size) {
    const out = [], fMin = 20, fMax = Math.min(20000, sr / 2);
    for (let i = 0; i <= count; i++) { const f = fMin * Math.pow(fMax / fMin, i / count); out.push(Math.min(n - 1, Math.round(f / (sr / size)))); }
    return out;
  }

  const draw = {
    bars(it, ctx, w, h) {
      const n = it.opts.count || 48, gap = w / n * 0.28, bw = w / n - gap;
      const bins = it.bins || (it.bins = logBins(fData.length, n, Engine.ctx.sampleRate, Engine.analyser.fftSize));
      ctx.fillStyle = grad(ctx, 0, h, w, 0);
      for (let i = 0; i < n; i++) {
        let m = 0; for (let k = bins[i]; k <= Math.max(bins[i], bins[i + 1] - 1); k++) m = Math.max(m, fData[k]);
        const v = Math.pow(m / 255, 1.4), bh = Math.max(2, v * h * 0.95);
        it.peaks = it.peaks || new Float32Array(n); it.peaks[i] = Math.max(bh, it.peaks[i] - h * 0.012);
        const x = i * (bw + gap) + gap / 2;
        ctx.globalAlpha = 0.9; ctx.fillRect(x, h - bh, bw, bh);
        ctx.globalAlpha = 0.6; ctx.fillRect(x, h - it.peaks[i] - 3, bw, 2);
      }
      ctx.globalAlpha = 1;
    },
    spectrum(it, ctx, w, h) {
      const n = 180, bins = it.bins || (it.bins = logBins(fData.length, n, Engine.ctx.sampleRate, Engine.analyser.fftSize));
      ctx.beginPath(); ctx.moveTo(0, h);
      for (let i = 0; i <= n; i++) { const v = fData[bins[i]] / 255; ctx.lineTo(i / n * w, h - v * h * 0.92); }
      ctx.lineTo(w, h); ctx.closePath();
      const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(129,140,248,.55)'); g.addColorStop(1, 'rgba(34,211,238,.02)');
      ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 2 * (it.d || 1); ctx.strokeStyle = grad(ctx, 0, 0, w, 0); ctx.stroke();
      if (it.opts.axis) {
        ctx.fillStyle = 'rgba(167,171,214,.6)'; ctx.font = (10 * it.d) + 'px Sora,sans-serif';
        [50, 100, 500, 1000, 5000, 10000].forEach((f) => { const x = Math.log(f / 20) / Math.log(Math.min(20000, Engine.ctx.sampleRate / 2) / 20) * w; ctx.fillRect(x, 0, 1, h); ctx.fillText(f >= 1000 ? f / 1000 + 'k' : f, x + 3, 12 * it.d); });
      }
    },
    wave(it, ctx, w, h) {
      // Sabit görüntü için yükselen sıfır geçişinden tetikle
      let st = 0; for (let i = 1; i < wData.length / 2; i++) if (wData[i - 1] < 128 && wData[i] >= 128) { st = i; break; }
      const len = Math.min(wData.length - st, it.opts.len || 1024);
      ctx.lineWidth = 2.2 * (it.d || 1); ctx.strokeStyle = grad(ctx, 0, 0, w, 0); ctx.shadowColor = '#818cf8'; ctx.shadowBlur = 12 * (it.d || 1);
      ctx.beginPath();
      for (let i = 0; i < len; i++) { const x = i / (len - 1) * w, y = h / 2 + (wData[st + i] - 128) / 128 * h * 0.45 * (it.opts.gain || 1.6); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke(); ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255,255,255,.06)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke();
    },
    level(it, ctx, w, h) {
      const [l, r] = Engine.getLevels(), toDb = (v) => 20 * Math.log10(v || 1e-6), dl = toDb(l), dr = toDb(r);
      it.pl = Math.max(dl, (it.pl || -90) - 0.6); it.pr = Math.max(dr, (it.pr || -90) - 0.6);
      const norm = (db) => Math.max(0, Math.min(1, (db + 60) / 60)), bw = w * 0.26;
      [[dl, it.pl, w * 0.18, 'L'], [dr, it.pr, w * 0.56, 'R']].forEach(([db, pk, x, lab]) => {
        ctx.fillStyle = 'rgba(255,255,255,.06)'; ctx.fillRect(x, 10, bw, h - 40);
        const vh = norm(db) * (h - 40); ctx.fillStyle = grad(ctx, 0, h, 0, 0); ctx.fillRect(x, 10 + h - 40 - vh, bw, vh);
        ctx.fillStyle = '#fff'; ctx.fillRect(x, 10 + (h - 40) * (1 - norm(pk)) - 2, bw, 3);
        ctx.fillStyle = '#a7abd6'; ctx.font = (12 * it.d) + 'px Sora,sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(lab + '  ' + (db < -89 ? '−∞' : db.toFixed(1)) + ' dBFS', x + bw / 2, h - 10);
      });
      ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(167,171,214,.5)'; ctx.font = (10 * it.d) + 'px Sora,sans-serif';
      [0, -12, -24, -36, -48].forEach((db) => ctx.fillText(db, 4, 10 + (h - 40) * (1 - norm(db)) + 4));
    },
    ring(it, ctx, w, h) {
      const n = it.opts.count || 96, cx = w / 2, cy = h / 2, R0 = Math.min(w, h) * (it.opts.inner || 0.36), R1 = Math.min(w, h) * 0.5;
      const bins = it.bins || (it.bins = logBins(fData.length, n / 2, Engine.ctx.sampleRate, Engine.analyser.fftSize));
      it.rot = (it.rot || 0) + (Engine.state === 'playing' ? 0.0025 : 0);
      ctx.lineCap = 'round'; ctx.lineWidth = Math.max(2, (2 * Math.PI * R0 / n) * 0.5);
      for (let i = 0; i < n; i++) {
        const bi = i < n / 2 ? i : n - 1 - i, v = Math.pow(fData[bins[bi]] / 255, 1.3), a = i / n * Math.PI * 2 + it.rot - Math.PI / 2;
        const r2 = R0 + 3 + v * (R1 - R0 - 6), hue = 190 + (i / n) * 100;
        ctx.strokeStyle = 'hsla(' + (hue > 270 ? 540 - hue : hue) + ',90%,70%,' + (0.35 + v * 0.65) + ')';
        ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * (R0 + 2), cy + Math.sin(a) * (R0 + 2)); ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2); ctx.stroke();
      }
      let s = 0; for (let i = 0; i < 64; i++) s += fData[i]; const e = s / 64 / 255;
      ctx.strokeStyle = 'rgba(129,140,248,' + (0.15 + e * 0.5) + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, R0 - 2 + e * 6, 0, Math.PI * 2); ctx.stroke();
    }
  };

  function loop() {
    raf = requestAnimationFrame(loop); frame++;
    if (!items.size || !Engine.analyser || document.hidden) return;
    fData = Engine.getFreq(); wData = Engine.getWave();
    items.forEach((it) => {
      if (!it.c.isConnected) { items.delete(it.id); return; }
      if (it.c.offsetParent === null && it.c !== document.getElementById('miniViz')) return;
      const { w, h, d } = fit(it.c); it.d = d; const ctx = it.c.getContext('2d'); ctx.clearRect(0, 0, w, h);
      try { draw[it.mode](it, ctx, w, h); } catch (e) { /* analyser henüz yok */ }
      if (it.after) it.after();
    });
  }

  const Viz = {
    add(canvas, mode, opts) { const id = ++uid; items.set(id, { id, c: canvas, mode, opts: opts || {} }); if (!raf) loop(); return id; },
    setMode(id, mode) { const it = items.get(id); if (it) { it.mode = mode; it.bins = null; it.peaks = null; } },
    remove(id) { items.delete(id); },
    clearPage() { items.forEach((it, id) => { if (!it.opts.persist) items.delete(id); }); },
    modes: { spectrum: 'Spektrum', wave: 'Dalga', bars: 'Çubuklar', ring: 'Halka', level: 'Seviye' }
  };
  window.Viz = Viz;

  /* ---------- Yıldızlı gökyüzü ---------- */
  (function sky() {
    const c = document.getElementById('sky'); if (!c) return; const ctx = c.getContext('2d');
    let stars = [], shoot = null, W = 0, H = 0, D = 1;
    function resize() { D = Math.min(window.devicePixelRatio || 1, 2); W = c.width = innerWidth * D; H = c.height = innerHeight * D; stars = Array.from({ length: Math.round(innerWidth * innerHeight / 5200) }, () => ({ x: Math.random() * W, y: Math.random() * H, r: (Math.random() * 1.2 + 0.2) * D, p: Math.random() * 6.28, s: 0.4 + Math.random() * 1.6 })); }
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let t = 0, last = 0, frameId = 0;
    function aurora() {
      ctx.lineCap = "round";
      const ink = ctx.createLinearGradient(0, 0, W, 0);
      ink.addColorStop(0, '#2deaff');
      ink.addColorStop(.48, '#618bff');
      ink.addColorStop(1, '#ee65ff');
      ctx.strokeStyle = ink;
      const amp = Math.min(H * .10, W * .19);
      for (let band = 0; band < 2; band++) {
        const phase = band ? -t * .29 : t * .42;
        const center = H * (band ? .72 : .32);
        for (let i = -6; i <= 6; i++) {
          const path = new Path2D();
          for (let n = 0; n <= 96; n++) {
            const u = n / 96;
            const a = u * 6 + phase;
            const y = center + amp * (.67 * Math.sin(a + i * .11)
              + .33 * Math.cos(9 * u - phase * .8) + i * .05 * Math.sin(a * .5));
            path.lineTo(u * W, y);
          }
          if (i === 0) {
            for (let width = 1.6; width > .1; width -= .15) {
              ctx.lineWidth = amp * width;
              ctx.globalAlpha = (band ? .011 : .022) * (1 - width / 1.8);
              ctx.stroke(path);
            }
          }
          ctx.globalAlpha = (band ? .14 : .31) * (1 - Math.abs(i) / 9);
          ctx.lineWidth = D * (i === 0 ? 1.4 : .8);
          ctx.stroke(path);
        }
      }
    }
    function tick(now) {
      if (!reduced.matches) {
        frameId = requestAnimationFrame(tick);
        if (now - last < 32) return;
        t += Math.min(now - last, 60) / 1000;
      }
      last = now;
      ctx.clearRect(0, 0, W, H);
      aurora();
      for (const s of stars) { const a = 0.35 + 0.65 * Math.abs(Math.sin(t * s.s * 0.6 + s.p)); ctx.globalAlpha = a * 0.85; ctx.fillStyle = s.r > 1.1 * D ? '#c7d2fe' : '#ffffff'; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283); ctx.fill(); }
      if (!reduced.matches && !shoot && Math.random() < 0.003) shoot = { x: Math.random() * W * 0.7 + W * 0.2, y: Math.random() * H * 0.35, l: 0 };
      if (shoot) { shoot.l += 1; const len = 90 * D, x = shoot.x - shoot.l * 9 * D, y = shoot.y + shoot.l * 4 * D, g = ctx.createLinearGradient(x, y, x + len, y - len * 0.45); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(129,140,248,0)'); ctx.globalAlpha = Math.max(0, 1 - shoot.l / 45); ctx.strokeStyle = g; ctx.lineWidth = 1.5 * D; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y - len * 0.45); ctx.stroke(); if (shoot.l > 45) shoot = null; }
      ctx.globalAlpha = 1;
    }
    function restart() {
      cancelAnimationFrame(frameId);
      if (document.hidden) return;
      resize();
      shoot = null;
      last = 0;
      tick(performance.now());
    }
    addEventListener('resize', restart);
    document.addEventListener('visibilitychange', restart);
    reduced.addEventListener('change', restart);
    restart();
  })();
})();
