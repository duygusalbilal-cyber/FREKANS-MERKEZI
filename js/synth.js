/* FREQUENCY — Prosedürel ses sentezi
 * Tüm doğa sesleri, gürültüler ve ambiyans müzikleri cihazda, matematiksel olarak üretilir.
 * Bu dosya hem Web Worker olarak hem de ana iş parçacığında (yedek) çalışır.
 */
(function (root) {
  'use strict';
  const TAU = Math.PI * 2;
  const R = Math.random;
  const rnd = (a, b) => a + (b - a) * R();
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

  /* ---------- Temel gürültüler ---------- */
  function white(n) { const a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = R() * 2 - 1; return a; }
  function pink(n) {
    const a = new Float32Array(n); let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < n; i++) {
      const w = R() * 2 - 1;
      b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
      b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
      a[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
    }
    return a;
  }
  function brown(n) { const a = new Float32Array(n); let l = 0; for (let i = 0; i < n; i++) { l = (l + 0.02 * (R() * 2 - 1)) / 1.02; a[i] = l * 3.5; } return a; }

  /* ---------- Filtreler ---------- */
  function Biquad(sr) { this.sr = sr; this.x1 = this.x2 = this.y1 = this.y2 = 0; }
  Biquad.prototype.set = function (type, fc, Q) {
    const w = TAU * Math.min(fc, this.sr * 0.45) / this.sr, cs = Math.cos(w), sn = Math.sin(w), al = sn / (2 * Q);
    let b0, b1, b2;
    if (type === 'lp') { b0 = (1 - cs) / 2; b1 = 1 - cs; b2 = b0; }
    else if (type === 'hp') { b0 = (1 + cs) / 2; b1 = -(1 + cs); b2 = b0; }
    else { b0 = al; b1 = 0; b2 = -al; }
    const a0 = 1 + al;
    this.b0 = b0 / a0; this.b1 = b1 / a0; this.b2 = b2 / a0; this.a1 = (-2 * cs) / a0; this.a2 = (1 - al) / a0;
    return this;
  };
  Biquad.prototype.reset = function () { this.x1 = this.x2 = this.y1 = this.y2 = 0; return this; };
  Biquad.prototype.p = function (x) {
    const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2;
    this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = y; return y;
  };
  function filt(a, sr, type, fc, Q) { const f = new Biquad(sr).set(type, fc, Q || 0.707); for (let i = 0; i < a.length; i++) a[i] = f.p(a[i]); return a; }

  function smoothRand(n, sr, interval, lo, hi) {
    lo = lo == null ? 0 : lo; hi = hi == null ? 1 : hi;
    const out = new Float32Array(n), step = Math.max(1, Math.floor(interval * sr));
    let a = R(), b = R();
    for (let i = 0; i < n; i++) {
      const k = i % step; if (k === 0 && i > 0) { a = b; b = R(); }
      const s = (1 - Math.cos(Math.PI * k / step)) / 2;
      out[i] = lo + (hi - lo) * (a + (b - a) * s);
    }
    return out;
  }

  // Sonu başına eşit güçte çapraz geçişle bağlanan kusursuz döngü
  function loopify(src, n, f) {
    const o = new Float32Array(n); o.set(src.subarray(0, n));
    for (let i = 0; i < f; i++) { const t = i / f; o[i] = src[i] * Math.sin(t * Math.PI / 2) + src[n + i] * Math.cos(t * Math.PI / 2); }
    return o;
  }

  function normalize(a, rms, peak) {
    peak = peak || 0.95; let s = 0, m = 0;
    for (let i = 0; i < a.length; i++) { const v = a[i]; s += v * v; const av = v < 0 ? -v : v; if (av > m) m = av; }
    const cur = Math.sqrt(s / a.length) || 1e-9;
    let g = rms ? rms / cur : peak / (m || 1);
    if (m * g > peak) {
      // Yumuşak sınırlayıcı: geçici tepeleri (damla, çıtırtı) bastırıp algılanan seviyeyi korur
      g = Math.min(g, (peak / m) * 3);
      const k = 0.6, r = peak - k;
      for (let i = 0; i < a.length; i++) { const v = a[i] * g, av = v < 0 ? -v : v; a[i] = av <= k ? v : Math.sign(v) * (k + r * Math.tanh((av - k) / r)); }
      return a;
    }
    for (let i = 0; i < a.length; i++) a[i] *= g;
    return a;
  }

  // Hafif Freeverb tarzı yankı
  function reverb(x, sr, o) {
    o = o || {}; const room = o.room || 0.84, damp = o.damp || 0.25, wet = o.wet == null ? 0.35 : o.wet, dry = o.dry == null ? 1 : o.dry;
    const sc = sr / 44100, n = x.length, out = new Float32Array(n);
    const combs = [1116, 1188, 1277, 1356, 1422, 1491].map(L => ({ b: new Float32Array(Math.floor(L * sc)), i: 0, s: 0 }));
    const aps = [556, 441, 341].map(L => ({ b: new Float32Array(Math.floor(L * sc)), i: 0 }));
    for (let i = 0; i < n; i++) {
      const inp = x[i] * 0.015; let acc = 0;
      for (let c = 0; c < 6; c++) {
        const C = combs[c], y = C.b[C.i]; C.s = y * (1 - damp) + C.s * damp; C.b[C.i] = inp + C.s * room;
        if (++C.i >= C.b.length) C.i = 0; acc += y;
      }
      for (let a = 0; a < 3; a++) {
        const A = aps[a], bo = A.b[A.i], v = -acc + bo; A.b[A.i] = acc + bo * 0.5; if (++A.i >= A.b.length) A.i = 0; acc = v;
      }
      out[i] = x[i] * dry + acc * wet * 3;
    }
    return out;
  }

  // Özyinelemeli sinüs osilatörü ile kısmi ekleme (hızlı)
  function addSine(o, s, L, f, sr, amp, tau, att, wrap) {
    const w = TAU * f / sr; if (w >= Math.PI) return;
    const k = 2 * Math.cos(w); let y1 = Math.sin(-w + 0.3), y2 = Math.sin(-2 * w + 0.3);
    const d = tau ? Math.exp(-1 / (tau * sr)) : 1; let e = amp; const A = Math.max(1, Math.floor((att || 0.004) * sr)); const N = o.length;
    for (let j = 0; j < L; j++) {
      const y = k * y1 - y2; y2 = y1; y1 = y;
      let idx = s + j; if (idx >= N) { if (!wrap) break; idx -= N; }
      o[idx] += y * e * (j < A ? j / A : 1); e *= d;
      if (e < 1e-5 && tau) break;
    }
  }

  /* ---------- Olay üreteçleri ---------- */
  const _bq = { b: null };
  function addDrops(o, sr, opt) {
    const N = o.length; const bq = new Biquad(sr); let t = R() * 0.05;
    for (;;) {
      t += -Math.log(1 - R()) / opt.rate; const s = Math.floor(t * sr); if (s >= N) break;
      const dec = rnd(opt.dLo, opt.dHi), f = rnd(opt.fLo, opt.fHi), a = opt.amp * Math.pow(R(), opt.pow || 2);
      const L = Math.min(N - s, Math.floor(dec * 6 * sr)), ds = dec * sr;
      if (opt.kind === 'noise') {
        bq.set('bp', f, rnd(1, 4)).reset();
        for (let j = 0; j < L; j++) o[s + j] += bq.p(R() * 2 - 1) * Math.exp(-j / ds) * a * 3;
      } else if (opt.kind === 'ping') {
        let ph = 0;
        for (let j = 0; j < L; j++) { ph += TAU * f * (1 - 0.18 * j / L) / sr; o[s + j] += Math.sin(ph) * Math.exp(-j / ds) * a * (j < 20 ? j / 20 : 1); }
      } else { // thud
        let ph = 0;
        for (let j = 0; j < L; j++) { ph += TAU * f * (1 - 0.3 * j / L) / sr; const e = Math.exp(-j / ds); o[s + j] += (Math.sin(ph) * 0.8 + (j < sr * 0.002 ? (R() * 2 - 1) * 0.5 : 0)) * e * a; }
      }
    }
  }
  function rainBed(N, sr, hp, lp, amp) {
    const a = pink(N), w = white(N); for (let i = 0; i < N; i++) a[i] = a[i] * 0.7 + w[i] * 0.25;
    filt(a, sr, 'hp', hp); filt(a, sr, 'lp', lp);
    const m = smoothRand(N, sr, 1.7, 0.72, 1); for (let i = 0; i < N; i++) a[i] *= amp * m[i];
    return a;
  }
  function addThunder(o, sr, start, dur, amp) {
    const s = Math.floor(start * sr), L = Math.min(o.length - s, Math.floor(dur * sr)); if (L <= 0) return;
    const b = brown(L); const fc = rnd(110, 240); filt(b, sr, 'lp', fc); filt(b, sr, 'lp', fc * 1.4);
    const rum = smoothRand(L, sr, 0.11, 0.15, 1), rum2 = smoothRand(L, sr, 0.6, 0.4, 1), att = rnd(0.25, 0.9) * sr, tl = dur * 0.3 * sr;
    for (let j = 0; j < L; j++) { const env = j < att ? Math.pow(j / att, 2) : Math.exp(-(j - att) / tl); o[s + j] += b[j] * env * rum[j] * rum2[j] * amp; }
  }
  function waveEnv(N, sr, pLo, pHi, fixed) {
    const env = new Float32Array(N); let s = 0;
    while (s < N) {
      const P = Math.floor((fixed || rnd(pLo, pHi)) * sr), peak = fixed ? 1 : rnd(0.6, 1), crest = fixed ? 0.4 : rnd(0.42, 0.6), dk = fixed ? 3.2 : rnd(4, 7);
      for (let j = 0; j < P && s + j < N; j++) {
        const p = j / P;
        env[s + j] = 0.08 + peak * (p < crest ? Math.pow(Math.sin(p / crest * Math.PI / 2), 2) : Math.exp(-(p - crest) * dk));
      }
      s += P;
    }
    return env;
  }
  function oceanGen(N, sr, opt) {
    const env = waveEnv(N, sr, opt.pLo, opt.pHi, opt.fixed);
    const bn = brown(N), pn = pink(N), wn = filt(white(N), sr, 'hp', 2500), o = new Float32Array(N);
    let y1 = 0, y2 = 0;
    for (let i = 0; i < N; i++) {
      const e = env[i], fc = 140 + opt.lp * Math.pow(e, 1.6), a = 1 - Math.exp(-TAU * fc / sr);
      const x = bn[i] * 0.55 + pn[i] * 0.6; y1 += a * (x - y1); y2 += a * (y1 - y2);
      o[i] = y2 * (0.25 + 0.75 * e) + wn[i] * Math.pow(e, 4) * opt.foam;
    }
    return o;
  }
  function windGen(N, sr, opt) {
    const src = pink(N), lf = smoothRand(N, sr, opt.iv), gust = smoothRand(N, sr, opt.iv * 1.8), o = new Float32Array(N);
    let low = 0, band = 0, f = 0.05; const q = 1 / opt.Q;
    for (let i = 0; i < N; i++) {
      if ((i & 31) === 0) f = 2 * Math.sin(Math.PI * Math.min(opt.base + opt.range * lf[i], sr / 7) / sr);
      low += f * band; const high = src[i] - low - q * band; band += f * high;
      const g = opt.floor + (1 - opt.floor) * gust[i] * gust[i];
      o[i] = (band * 0.9 + low * 0.25) * g;
    }
    if (opt.hiss) { const h = filt(white(N), sr, 'hp', 3500); for (let i = 0; i < N; i++) o[i] += h[i] * gust[i] * gust[i] * opt.hiss; }
    return o;
  }
  function leavesGen(N, sr) {
    const w = filt(filt(white(N), sr, 'hp', 1400), sr, 'lp', 7000), fast = smoothRand(N, sr, 0.09), slow = smoothRand(N, sr, 2.2);
    for (let i = 0; i < N; i++) { const g = Math.pow(fast[i], 3) * (0.25 + slow[i]); w[i] *= g; }
    return w;
  }
  function addCrickets(o, sr, opt) {
    const N = o.length, T = N / sr;
    for (let c = 0; c < opt.count; c++) {
      const fc = rnd(3900, 5200), pr = rnd(26, 44), pulses = Math.floor(rnd(2, 5)), iv = rnd(0.32, 0.85), a = opt.amp * rnd(0.25, 1);
      const pl = 0.5 / pr, L = Math.floor(pl * sr); let t = rnd(0, iv);
      while (t < T - 1) {
        const s0 = Math.floor(t * sr);
        for (let p = 0; p < pulses; p++) {
          const ps = s0 + Math.floor(p / pr * sr);
          for (let j = 0; j < L && ps + j < N; j++) { const e = Math.sin(Math.PI * j / L); o[ps + j] += Math.sin(TAU * fc * (ps + j) / sr) * e * e * a; }
        }
        t += iv * rnd(0.92, 1.08); if (R() < 0.07) t += rnd(0.8, 3);
      }
    }
  }
  function chirp(o, sr, s, f0, f1, dur, amp, vib) {
    const L = Math.floor(dur * sr); let ph = 0;
    for (let j = 0; j < L && s + j < o.length; j++) {
      const p = j / L, f = f0 + (f1 - f0) * p + (vib ? Math.sin(TAU * vib * j / sr) * f0 * 0.035 : 0);
      ph += TAU * f / sr; const e = Math.pow(Math.sin(Math.PI * p), 2);
      o[s + j] += (Math.sin(ph) + 0.15 * Math.sin(2 * ph)) * e * amp;
    }
  }
  function birdSong(o, sr, t, type, amp, base) {
    let s = Math.floor(t * sr);
    if (type === 0) { // tril
      const n = Math.floor(rnd(6, 12)), d = rnd(0.035, 0.06), g = rnd(0.018, 0.035);
      for (let k = 0; k < n; k++) { const f = base * (1 - k * 0.015); chirp(o, sr, s, f, f * 0.74, d, amp); s += Math.floor((d + g) * sr); }
    } else if (type === 1) { // ıslık
      const n = Math.floor(rnd(2, 4));
      for (let k = 0; k < n; k++) { const f = base * 0.6 * (k % 2 ? 1.22 : 1), d = rnd(0.16, 0.38); chirp(o, sr, s, f, f * rnd(0.95, 1.06), d, amp * 0.8, rnd(5, 9)); s += Math.floor((d + 0.09) * sr); }
    } else if (type === 2) { // cik-cik
      const n = Math.floor(rnd(2, 5));
      for (let k = 0; k < n; k++) { chirp(o, sr, s, base * 0.55, base * 1.15, rnd(0.06, 0.1), amp); s += Math.floor(rnd(0.12, 0.18) * sr); }
    } else { // cıvıltı
      const n = Math.floor(rnd(5, 9));
      for (let k = 0; k < n; k++) { const f = rnd(0.6, 1.25) * base, d = rnd(0.05, 0.09); chirp(o, sr, s, f, f * rnd(0.8, 1.25), d, amp * 0.9); s += Math.floor((d + 0.02) * sr); }
    }
  }
  function addBirds(o, sr, opt) {
    const T = o.length / sr;
    for (let b = 0; b < opt.count; b++) {
      const type = Math.floor(R() * 4), base = rnd(2600, 4600), amp = opt.amp * rnd(0.25, 1);
      let t = rnd(0, 3);
      while (t < T - 2.5) { birdSong(o, sr, t, type, amp, base * rnd(0.97, 1.03)); t += rnd(opt.gLo, opt.gHi); }
    }
  }
  function addOwl(o, sr, t, amp) {
    const s = Math.floor(t * sr);
    chirp(o, sr, s, 410, 380, 0.38, amp, 0);
    chirp(o, sr, s + Math.floor(0.65 * sr), 400, 360, 0.75, amp * 0.9, 4);
  }
  function addBubbles(o, sr, opt) {
    const N = o.length; let t = 0;
    for (;;) {
      t += -Math.log(1 - R()) / opt.rate; const s = Math.floor(t * sr); if (s >= N) break;
      const f0 = rnd(opt.fLo, opt.fHi), dec = rnd(opt.dLo, opt.dHi), a = opt.amp * Math.pow(R(), 1.6), sg = rnd(3, 9);
      const L = Math.min(N - s, Math.floor(dec * 5 * sr)); let ph = 0;
      for (let j = 0; j < L; j++) { const tt = j / sr; ph += TAU * f0 * (1 + sg * tt) / sr; o[s + j] += Math.sin(ph) * Math.exp(-tt / dec) * Math.min(1, j / (0.001 * sr)) * a; }
    }
  }
  function fireGen(N, sr, opt) {
    const o = filt(brown(N), sr, 'lp', 380), fl = smoothRand(N, sr, 0.22, 0.45, 1);
    for (let i = 0; i < N; i++) o[i] *= opt.bed * fl[i];
    const h = filt(white(N), sr, 'hp', 2800), hm = smoothRand(N, sr, 0.35);
    for (let i = 0; i < N; i++) o[i] += h[i] * hm[i] * hm[i] * opt.hiss;
    let t = 0;
    for (;;) {
      t += (-Math.log(1 - R()) / opt.rate) * (R() < 0.35 ? 0.12 : 1); const s = Math.floor(t * sr); if (s >= N) break;
      const L = Math.floor(rnd(0.0006, 0.004) * sr), a = opt.amp * Math.pow(R(), 2.5), dl = L * 0.3;
      for (let j = 0; j < L && s + j < N; j++) o[s + j] += (R() * 2 - 1) * a * Math.exp(-j / dl);
    }
    addDrops(o, sr, { kind: 'noise', rate: opt.pop, fLo: 900, fHi: 2600, dLo: 0.006, dHi: 0.018, amp: opt.amp * 0.9, pow: 1.5 });
    return o;
  }
  function pianoNote(o, sr, s, f, amp, wrap) {
    const B = 0.00035, L = Math.floor(6 * sr);
    for (let k = 1; k <= 7; k++) {
      const fk = k * f * Math.sqrt(1 + B * k * k); if (fk > sr * 0.42) break;
      const ak = amp * Math.pow(k, -1.25) * (k === 1 ? 1 : 0.65), tau = (2.6 * Math.pow(220 / f, 0.35)) / (1 + 0.5 * (k - 1));
      addSine(o, s, L, fk, sr, ak, tau, 0.003, wrap);
      addSine(o, s, L, fk * 1.0012, sr, ak * 0.35, tau * 0.9, 0.003, wrap);
    }
  }
  function bowlStrike(o, sr, s, f, amp, wrap) {
    const ratios = [1, 2.76, 5.4, 8.93], amps = [1, 0.55, 0.28, 0.12], L = Math.floor(14 * sr);
    for (let k = 0; k < 4; k++) {
      const fk = f * ratios[k]; if (fk > sr * 0.42) break; const tau = 9 / (1 + k * 0.7);
      addSine(o, s, L, fk, sr, amp * amps[k] * 0.55, tau, 0.008, wrap);
      addSine(o, s, L, fk + rnd(0.6, 2.4), sr, amp * amps[k] * 0.45, tau, 0.008, wrap);
    }
    for (let j = 0; j < sr * 0.004; j++) { const idx = (s + j) % o.length; o[idx] += (R() * 2 - 1) * amp * 0.08 * (1 - j / (sr * 0.004)); }
  }
  // Döngüye tam oturan (frekansları 1/süre ızgarasına hizalı) pad
  function padInto(o, sr, sec, notes, opt) {
    opt = opt || {}; const q = (f) => Math.max(1, Math.round(f * sec)) / sec, N = o.length;
    notes.forEach((m, ni) => {
      const f = mtof(m);
      [-1, 1].forEach((det) => {
        const fd = f * (1 + det * 0.0028);
        for (let h = 1; h <= (opt.harm || 3); h++) {
          const fh = q(fd * h); if (fh > sr * 0.4) continue;
          const w = TAU * fh / sr, lf = q(rnd(0.04, 0.13)), lph = R() * TAU, amp = (opt.amp || 1) * Math.pow(h, -1.6) * (ni === 0 ? 1.2 : 1);
          const k = 2 * Math.cos(w); let y1 = Math.sin(-w + lph), y2 = Math.sin(-2 * w + lph);
          const wl = TAU * lf / sr, kl = 2 * Math.cos(wl); let l1 = Math.sin(-wl + lph * 2), l2 = Math.sin(-2 * wl + lph * 2);
          for (let i = 0; i < N; i++) {
            const y = k * y1 - y2; y2 = y1; y1 = y; const l = kl * l1 - l2; l2 = l1; l1 = l;
            o[i] += y * amp * (0.55 + 0.45 * l);
          }
        }
      });
    });
    return o;
  }
  function lpCircular(o, sr, fc) { // döngüyü bozmadan tek kutuplu alçak geçiren (iki tur)
    const a = 1 - Math.exp(-TAU * fc / sr), N = o.length; let y = 0;
    for (let i = 0; i < N; i++) y += a * (o[i] - y);
    const out = new Float32Array(N); for (let i = 0; i < N; i++) { y += a * (o[i] - y); out[i] = y; }
    return out;
  }
  function delayCircular(o, sr, sec, fb, mix) {
    const D = Math.floor(sec * sr), N = o.length, y = new Float32Array(o);
    for (let pass = 0; pass < 4; pass++) for (let i = 0; i < N; i++) y[i] = o[i] + fb * y[(i - D + N) % N];
    for (let i = 0; i < N; i++) o[i] = o[i] * (1 - mix) + y[i] * mix;
    return o;
  }

  /* ---------- Tarifler ---------- */
  // Her tarif: [süre(sn), çapraz geçiş(sn), üreteç(N, sr) -> Float32Array, hedef RMS (null = tepe)]
  const RECIPES = {
    white: [20, 1, (N) => white(N), 0.17],
    pink: [20, 1, (N) => pink(N), 0.17],
    brown: [20, 1, (N) => brown(N), 0.2],

    'rain-light': [16, 1.5, (N, sr) => { const o = rainBed(N, sr, 600, 7000, 0.5); addDrops(o, sr, { kind: 'noise', rate: 60, fLo: 2000, fHi: 7000, dLo: 0.004, dHi: 0.012, amp: 0.55 }); addDrops(o, sr, { kind: 'ping', rate: 3, fLo: 1500, fHi: 3500, dLo: 0.02, dHi: 0.04, amp: 0.12 }); return o; }, 0.12],
    'rain-heavy': [16, 1.5, (N, sr) => { const o = rainBed(N, sr, 180, 9000, 1); addDrops(o, sr, { kind: 'noise', rate: 300, fLo: 1500, fHi: 8000, dLo: 0.003, dHi: 0.01, amp: 0.45 }); addDrops(o, sr, { kind: 'thud', rate: 12, fLo: 200, fHi: 600, dLo: 0.01, dHi: 0.03, amp: 0.25 }); return o; }, 0.17],
    'rain-window': [16, 1.5, (N, sr) => { const o = rainBed(N, sr, 250, 2200, 0.35); addDrops(o, sr, { kind: 'ping', rate: 14, fLo: 2500, fHi: 5500, dLo: 0.008, dHi: 0.02, amp: 0.45 }); addDrops(o, sr, { kind: 'noise', rate: 25, fLo: 3000, fHi: 8000, dLo: 0.003, dHi: 0.008, amp: 0.35 }); return o; }, 0.1],
    'rain-roof': [16, 1.5, (N, sr) => { const o = rainBed(N, sr, 150, 3000, 0.5); addDrops(o, sr, { kind: 'thud', rate: 45, fLo: 250, fHi: 900, dLo: 0.01, dHi: 0.03, amp: 0.55 }); addDrops(o, sr, { kind: 'noise', rate: 40, fLo: 1500, fHi: 4000, dLo: 0.004, dHi: 0.01, amp: 0.3 }); return o; }, 0.13],
    'rain-forest': [16, 1.5, (N, sr) => { const o = rainBed(N, sr, 400, 6000, 0.6); addDrops(o, sr, { kind: 'noise', rate: 90, fLo: 1800, fHi: 6500, dLo: 0.004, dHi: 0.012, amp: 0.5 }); addDrops(o, sr, { kind: 'ping', rate: 6, fLo: 800, fHi: 2000, dLo: 0.02, dHi: 0.05, amp: 0.18 }); const w = windGen(N, sr, { base: 250, range: 300, iv: 3, Q: 0.8, floor: 0.3 }); normalize(w, 0.05); for (let i = 0; i < N; i++) o[i] += w[i]; return o; }, 0.12],
    'rain-thunder': [40, 2, (N, sr) => { const o = rainBed(N, sr, 200, 8000, 0.9); addDrops(o, sr, { kind: 'noise', rate: 220, fLo: 1500, fHi: 8000, dLo: 0.003, dHi: 0.01, amp: 0.45 }); addThunder(o, sr, rnd(3, 6), 9, 9); addThunder(o, sr, rnd(21, 26), 10, 7); return o; }, 0.16],
    thunder: [44, 2, (N, sr) => { const o = new Float32Array(N); const bg = filt(brown(N), sr, 'lp', 90); for (let i = 0; i < N; i++) o[i] = bg[i] * 0.05; addThunder(o, sr, rnd(2, 5), 10, 1); addThunder(o, sr, rnd(22, 27), 12, 0.8); return o; }, null],

    ocean: [42, 3, (N, sr) => oceanGen(N, sr, { pLo: 8, pHi: 12, lp: 2600, foam: 0.12 }), 0.15],
    beach: [36, 2, (N, sr) => oceanGen(N, sr, { pLo: 5, pHi: 7.5, lp: 4200, foam: 0.3 }), 0.14],
    breathwaves: [40, 1, (N, sr) => { const o = oceanGen(N, sr, { fixed: 10, lp: 2200, foam: 0.08 }); return o; }, 0.14],
    waterfall: [18, 1.5, (N, sr) => { const p = pink(N), w = white(N), b = brown(N), fm = smoothRand(N, sr, 0.05, 0.8, 1); const o = new Float32Array(N); for (let i = 0; i < N; i++) o[i] = (p[i] * 0.8 + w[i] * 0.25) * fm[i] + b[i] * 0.4; filt(o, sr, 'lp', 5500); filt(o, sr, 'hp', 60); return o; }, 0.18],
    stream: [20, 1.5, (N, sr) => { const o = filt(pink(N), sr, 'lp', 2200); for (let i = 0; i < N; i++) o[i] *= 0.35; addBubbles(o, sr, { rate: 70, fLo: 500, fHi: 1700, dLo: 0.008, dHi: 0.03, amp: 0.4 }); return o; }, 0.12],
    river: [20, 1.5, (N, sr) => { const o = filt(pink(N), sr, 'lp', 1500); const b = filt(brown(N), sr, 'lp', 400); const m = smoothRand(N, sr, 1.2, 0.8, 1); for (let i = 0; i < N; i++) o[i] = (o[i] * 0.8 + b[i] * 0.6) * m[i]; addBubbles(o, sr, { rate: 30, fLo: 350, fHi: 1100, dLo: 0.01, dHi: 0.04, amp: 0.3 }); return o; }, 0.15],
    waterflow: [20, 1.5, (N, sr) => { const o = filt(pink(N), sr, 'lp', 1800); for (let i = 0; i < N; i++) o[i] *= 0.2; addBubbles(o, sr, { rate: 28, fLo: 600, fHi: 1500, dLo: 0.01, dHi: 0.035, amp: 0.3 }); return o; }, 0.09],

    birds: [30, 2, (N, sr) => { const o = filt(pink(N), sr, 'hp', 800); for (let i = 0; i < N; i++) o[i] *= 0.015; addBirds(o, sr, { count: 6, amp: 0.35, gLo: 2, gHi: 6 }); return o; }, 0.07],
    'birds-far': [30, 2, (N, sr) => { const o = new Float32Array(N); addBirds(o, sr, { count: 4, amp: 0.3, gLo: 4, gHi: 9 }); const r = reverb(filt(o, sr, 'lp', 3500), sr, { wet: 0.6, dry: 0.5 }); return r; }, 0.035],
    'forest-night': [32, 2, (N, sr) => { const o = windGen(N, sr, { base: 220, range: 250, iv: 3.5, Q: 0.9, floor: 0.25 }); normalize(o, 0.05); addCrickets(o, sr, { count: 5, amp: 0.09 }); addOwl(o, sr, rnd(8, 14), 0.12); return o; }, 0.08],
    wind: [30, 2, (N, sr) => windGen(N, sr, { base: 260, range: 520, iv: 2.6, Q: 1.3, floor: 0.2 }), 0.13],
    leaves: [24, 2, (N, sr) => leavesGen(N, sr), 0.09],
    crickets: [24, 1.5, (N, sr) => { const o = filt(pink(N), sr, 'lp', 600); for (let i = 0; i < N; i++) o[i] *= 0.02; addCrickets(o, sr, { count: 9, amp: 0.25 }); return o; }, 0.08],
    forest: [32, 2, (N, sr) => { const o = windGen(N, sr, { base: 300, range: 400, iv: 3, Q: 0.8, floor: 0.3 }); normalize(o, 0.05); const l = leavesGen(N, sr); normalize(l, 0.025); for (let i = 0; i < N; i++) o[i] += l[i]; addBirds(o, sr, { count: 4, amp: 0.22, gLo: 3, gHi: 8 }); return o; }, 0.09],

    fireplace: [24, 1.5, (N, sr) => fireGen(N, sr, { bed: 0.9, hiss: 0.04, rate: 18, pop: 1.2, amp: 0.7 }), 0.11],
    campfire: [24, 1.5, (N, sr) => { const o = fireGen(N, sr, { bed: 0.6, hiss: 0.06, rate: 30, pop: 2.5, amp: 0.8 }); const w = windGen(N, sr, { base: 300, range: 300, iv: 3, Q: 0.8, floor: 0.3 }); normalize(w, 0.03); for (let i = 0; i < N; i++) o[i] += w[i]; return o; }, 0.11],
    'wind-open': [30, 2, (N, sr) => windGen(N, sr, { base: 180, range: 700, iv: 3.2, Q: 2.2, floor: 0.15, hiss: 0.02 }), 0.14],
    snowstorm: [30, 2, (N, sr) => windGen(N, sr, { base: 350, range: 900, iv: 1.8, Q: 4.5, floor: 0.25, hiss: 0.06 }), 0.15],
    night: [32, 2, (N, sr) => { const o = windGen(N, sr, { base: 160, range: 160, iv: 4, Q: 0.7, floor: 0.3 }); normalize(o, 0.035); padInto(o, sr, 32, [33, 40], { amp: 0.012, harm: 2 }); addCrickets(o, sr, { count: 3, amp: 0.035 }); addOwl(o, sr, rnd(10, 18), 0.05); return o; }, 0.06],
    cave: [30, 2, (N, sr) => { const o = filt(brown(N), sr, 'lp', 90); for (let i = 0; i < N; i++) o[i] *= 0.5; addDrops(o, sr, { kind: 'ping', rate: 0.9, fLo: 900, fHi: 2600, dLo: 0.04, dHi: 0.12, amp: 0.5, pow: 1 }); return reverb(o, sr, { room: 0.93, damp: 0.15, wet: 0.7, dry: 0.6 }); }, 0.07],
    library: [30, 2, (N, sr) => {
      const o = filt(brown(N), sr, 'lp', 140), p = filt(pink(N), sr, 'lp', 900);
      for (let i = 0; i < N; i++) o[i] = o[i] * 0.5 + p[i] * 0.12;
      const T = N / sr; let t = rnd(1, 4); const bq = new Biquad(sr);
      while (t < T - 1) { // sayfa çevirme
        const s = Math.floor(t * sr), L = Math.floor(rnd(0.18, 0.35) * sr); bq.set('bp', rnd(2500, 4500), 0.8).reset(); const fl = rnd(18, 35);
        for (let j = 0; j < L; j++) { const p2 = j / L; o[s + j] += bq.p(R() * 2 - 1) * Math.sin(Math.PI * p2) * (0.6 + 0.4 * Math.sin(TAU * fl * j / sr)) * 0.5; }
        t += rnd(3, 8);
      }
      t = rnd(2, 6);
      while (t < T - 1) { const s = Math.floor(t * sr); for (let k = 0; k < 2; k++) { const ss = s + Math.floor(k * 0.55 * sr); let ph = 0; for (let j = 0; j < sr * 0.08; j++) { ph += TAU * 90 / sr; o[ss + j] += Math.sin(ph) * Math.exp(-j / (sr * 0.02)) * 0.25; } } t += rnd(7, 14); }
      return o;
    }, 0.06],

    piano: [32, 3, (N, sr) => {
      const o = new Float32Array(N), sc = [57, 60, 62, 64, 67, 69, 72, 74, 76, 79], chords = [[45, 52, 57], [41, 48, 57], [48, 55, 60], [43, 50, 59]], beat = 0.75, T = N / sr;
      let ci = 0; for (let t = 0.2; t < T - 2; t += beat * 8) { chords[ci % 4].forEach((m, k) => pianoNote(o, sr, Math.floor((t + k * 0.06) * sr), mtof(m), 0.16)); ci++; }
      let idx = 4; for (let t = beat * 2; t < T - 2; t += beat) { if (R() < 0.55) { idx = Math.max(0, Math.min(sc.length - 1, idx + Math.round(rnd(-2.4, 2.4)))); pianoNote(o, sr, Math.floor((t + rnd(-0.03, 0.03)) * sr), mtof(sc[idx]), rnd(0.12, 0.22)); } }
      return reverb(o, sr, { room: 0.86, damp: 0.35, wet: 0.4 });
    }, 0.1],
    bowls: [40, 0, (N, sr) => {
      const o = new Float32Array(N), fs = [196, 261.6, 329.6, 220]; let t = 0.3, k = 0;
      while (t < 40 - 0.5) { bowlStrike(o, sr, Math.floor(t * sr), fs[k % fs.length] * rnd(0.995, 1.005), rnd(0.6, 1), true); t += rnd(8.5, 12); k++; }
      return o;
    }, 0.1],
    pad: [30, 0, (N, sr) => lpCircular(padInto(new Float32Array(N), sr, 30, [45, 52, 57, 59, 64], { amp: 0.3 }), sr, 1600), 0.1],
    atmos: [30, 0, (N, sr) => { const o = lpCircular(padInto(new Float32Array(N), sr, 30, [57, 64, 69, 71, 76], { amp: 0.25 }), sr, 2400); return o; }, 0.08],
    drone: [30, 0, (N, sr) => lpCircular(padInto(new Float32Array(N), sr, 30, [33, 40, 45, 52], { amp: 0.4, harm: 4 }), sr, 700), 0.11],
    medmusic: [32, 0, (N, sr) => { const o = lpCircular(padInto(new Float32Array(N), sr, 32, [50, 57, 62, 64, 69], { amp: 0.22 }), sr, 1500); bowlStrike(o, sr, Math.floor(1 * sr), 293.7, 0.35, true); bowlStrike(o, sr, Math.floor(17 * sr), 220, 0.3, true); return o; }, 0.09],
    electronic: [21.3333, 0, (N, sr) => {
      const sec = N / sr, o = lpCircular(padInto(new Float32Array(N), sr, sec, [45, 52, 60, 64], { amp: 0.14, harm: 2 }), sr, 1100);
      const arp = [57, 60, 64, 67, 71, 67, 64, 60], e = sec / 64; const pl = new Float32Array(N);
      for (let i = 0; i < 64; i++) { if (i % 8 === 7 && R() < 0.5) continue; const m = arp[i % 8] + (Math.floor(i / 16) % 2 ? -2 : 0); const s = Math.floor(i * e * sr); addSine(pl, s, Math.floor(1.2 * sr), mtof(m), sr, 0.12, 0.22, 0.003, true); addSine(pl, s, Math.floor(0.6 * sr), mtof(m) * 2, sr, 0.03, 0.1, 0.002, true); }
      delayCircular(pl, sr, e * 3, 0.42, 0.45);
      for (let i = 0; i < N; i++) o[i] += pl[i];
      return o;
    }, 0.1]
  };

  function generate(id, sr) {
    const r = RECIPES[id]; if (!r) throw new Error('Bilinmeyen ses: ' + id);
    const n = Math.floor(r[0] * sr), f = Math.floor(r[1] * sr);
    let data = r[2](n + f, sr);
    if (f > 0) data = loopify(data, n, f); else if (data.length !== n) data = data.subarray(0, n);
    normalize(data, r[3], 0.95);
    return data;
  }

  const API = { generate, ids: Object.keys(RECIPES) };
  root.FreqSynth = API;

  if (typeof window === 'undefined' && typeof self !== 'undefined' && typeof self.postMessage === 'function') {
    self.onmessage = (e) => {
      const { id, sound, sr } = e.data;
      try { const d = generate(sound, sr); self.postMessage({ id, data: d }, [d.buffer]); }
      catch (err) { self.postMessage({ id, error: String(err && err.message || err) }); }
    };
  }
})(typeof self !== 'undefined' ? self : this);
