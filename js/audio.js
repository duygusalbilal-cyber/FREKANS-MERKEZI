/* FREQUENCY — Ses motoru (Web Audio API)
 * Zincir: katmanlar -> bus -> fadeGain (zamanlayıcı) -> master -> limiter -> analyser -> çıkış
 */
(function () {
  'use strict';
  const SR_GEN = 32000;           // sentez örnekleme hızı
  const CACHE_MAX = 8;
  const WAVE_TRIM = { sine: 1, triangle: 0.8, square: 0.32, sawtooth: 0.38 };

  const Engine = {
    ctx: null, bus: null, fadeGain: null, master: null, limiter: null, analyser: null, analyserL: null, analyserR: null,
    layers: new Map(), cache: new Map(), pending: new Map(), worker: null, reqId: 0,
    state: 'stopped', session: null, queue: [], qIndex: -1,
    volume: 0.5, maxVolume: 0.85, timer: null, listeners: new Set(), keepAlive: null, repeat: 'loop', listTimer: null,

    on(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); },
    emit(type, data) { this.listeners.forEach((fn) => { try { fn(type, data); } catch (e) { console.error(e); } }); },

    /* ---------- Başlatma (iOS: kullanıcı etkileşimi içinde çağrılmalı) ---------- */
    init() {
      if (this.ctx) { if (this.ctx.state !== 'running' && this.state === 'playing') this.ctx.resume(); return this.ctx; }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) throw new Error('Bu tarayıcı Web Audio API desteklemiyor.');
      try { this.ctx = new AC({ latencyHint: 'playback' }); } catch (e) { this.ctx = new AC(); }
      const c = this.ctx;
      this.bus = c.createGain();
      this.fadeGain = c.createGain();
      this.master = c.createGain(); this.master.gain.value = this._vol(this.volume);
      this.limiter = c.createDynamicsCompressor();
      this.limiter.threshold.value = -4; this.limiter.knee.value = 4; this.limiter.ratio.value = 14; this.limiter.attack.value = 0.003; this.limiter.release.value = 0.25;
      this.analyser = c.createAnalyser(); this.analyser.fftSize = 4096; this.analyser.smoothingTimeConstant = 0.82;
      this.bus.connect(this.fadeGain); this.fadeGain.connect(this.master); this.master.connect(this.limiter);
      this.limiter.connect(this.analyser); this.analyser.connect(c.destination);
      // Sol / sağ kanal ölçümü (gerçek stereo doğrulaması)
      const split = c.createChannelSplitter(2);
      this.analyserL = c.createAnalyser(); this.analyserR = c.createAnalyser();
      this.analyserL.fftSize = this.analyserR.fftSize = 2048;
      this.limiter.connect(split); split.connect(this.analyserL, 0); split.connect(this.analyserR, 1);
      this.freqData = new Uint8Array(this.analyser.frequencyBinCount);
      this.floatFreq = new Float32Array(this.analyser.frequencyBinCount);
      this.timeData = new Uint8Array(this.analyser.fftSize);
      this.timeL = new Float32Array(2048); this.timeR = new Float32Array(2048);
      this._unlockIOS();
      this._setupWorker();
      c.onstatechange = () => this.emit('ctxstate', c.state);
      return c;
    },
    _vol(v) { return Math.pow(Math.max(0, Math.min(1, v)) * this.maxVolume, 1.6); },

    _unlockIOS() {
      // iOS: sessiz anahtarı açıkken de çalması ve arka planda devam edebilmesi için "playback" oturumu
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
      try {
        const b = this.ctx.createBuffer(1, 1, 22050), s = this.ctx.createBufferSource(); s.buffer = b; s.connect(this.ctx.destination); s.start(0);
      } catch (e) {}
      if (!this.keepAlive) {
        const a = document.createElement('audio'); a.setAttribute('playsinline', ''); a.setAttribute('webkit-playsinline', ''); a.loop = true; a.preload = 'auto';
        a.src = this._silentWav(); a.volume = 0.01; this.keepAlive = a;
      }
    },
    _silentWav() {
      const sr = 8000, n = sr, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
      const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
      w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
      v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
      return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
    },
    _setupWorker() {
      try {
        this.worker = new Worker('js/synth.js?v=1.2.2');
        this.worker.onmessage = (e) => { const p = this.pending.get(e.data.id); if (!p) return; this.pending.delete(e.data.id); e.data.error ? p.reject(new Error(e.data.error)) : p.resolve(e.data.data); };
        this.worker.onerror = () => { this.worker = null; this.pending.forEach((p) => p.retry()); };
      } catch (e) { this.worker = null; }
    },
    _ensureSynth() {
      if (window.FreqSynth) return Promise.resolve(window.FreqSynth);
      return new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'js/synth.js'; s.onload = () => res(window.FreqSynth); s.onerror = rej; document.head.appendChild(s); });
    },
    _generate(sound) {
      const local = () => this._ensureSynth().then((S) => new Promise((r) => setTimeout(() => r(S.generate(sound, SR_GEN)), 0)));
      if (!this.worker) return local();
      return new Promise((resolve, reject) => {
        const id = ++this.reqId;
        this.pending.set(id, { resolve, reject, retry: () => local().then(resolve, reject) });
        this.worker.postMessage({ id, sound, sr: SR_GEN });
      });
    },
    getBuffer(sound) {
      if (this.cache.has(sound)) { const v = this.cache.get(sound); this.cache.delete(sound); this.cache.set(sound, v); return v; }
      const meta = (window.FREQ_DATA && window.FREQ_DATA.SOUND_MAP[sound]) || {};
      const synth = () => this._generate(sound).then((data) => {
        const b = this.ctx.createBuffer(1, data.length, SR_GEN); b.getChannelData(0).set(data); return b;
      });
      const p = meta.file ? this._loadFile(sound).catch((e) => { console.warn('Kayıt yüklenemedi, sentez kullanılıyor:', sound, e); if (window.FreqSynth || this.worker) return synth().catch(() => { throw e; }); throw e; }) : synth();
      this.cache.set(sound, p);
      p.catch(() => this.cache.delete(sound));
      while (this.cache.size > CACHE_MAX) {
        const k = this.cache.keys().next().value;
        if ([...this.layers.values()].some((l) => l.def.type === 'sound' && l.def.id === k)) { this.cache.set(k, this.cache.get(k)); this.cache.delete(k); break; }
        this.cache.delete(k);
      }
      return p;
    },
    // Gerçek kayıt: indir, çöz, seviyeyi dengele ve uçlarını çapraz geçişle birleştirerek kusursuz döngü yap
    _loadFile(id) {
      return fetch('sounds/' + id + '.mp3').then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); })
        .then((ab) => new Promise((res, rej) => { const pr = this.ctx.decodeAudioData(ab, res, rej); if (pr && pr.then) pr.then(res, rej); }))
        .then((src) => {
          const sr = src.sampleRate, ch = src.numberOfChannels, len = Math.min(src.length, Math.floor(sr * 62)), F = Math.min(Math.floor(sr * 2), Math.floor(len / 4)), n = len - F; // bellek için en fazla ~60 sn
          const out = this.ctx.createBuffer(ch, n, sr); let sum = 0, peak = 0;
          for (let c = 0; c < ch; c++) {
            const a = src.getChannelData(c), o = out.getChannelData(c); o.set(a.subarray(0, n));
            for (let i = 0; i < F; i++) { const t = i / F; o[i] = a[i] * Math.sin(t * Math.PI / 2) + a[n + i] * Math.cos(t * Math.PI / 2); }
            for (let i = 0; i < n; i += 7) { const v = o[i]; sum += v * v; if (Math.abs(v) > peak) peak = Math.abs(v); }
          }
          const rms = Math.sqrt(sum / (ch * n / 7)) || 1e-6, g = Math.min(0.11 / rms, 4, (0.95 / (peak || 1)) * 3);
          const soft = peak * g > 0.95, k = 0.6, r = 0.35;
          for (let c = 0; c < ch; c++) { const o = out.getChannelData(c); for (let i = 0; i < n; i++) { const v = o[i] * g; if (soft) { const av = v < 0 ? -v : v; o[i] = av <= k ? v : (v < 0 ? -1 : 1) * (k + r * Math.tanh((av - k) / r)); } else o[i] = v; } }
          out._real = true; return out;
        });
    },
    preload(ids) { if (!this.ctx) return; ids.forEach((id) => this.getBuffer(id)); },

    /* ---------- Katmanlar ---------- */
    keyOf(def) {
      if (def.key) return def.key;
      if (def.type === 'sound') return 's:' + def.id;
      if (def.type === 'tone') return 't:' + def.hz + ':' + (def.wave || 'sine');
      if (def.type === 'binaural') return 'b:' + def.left + '-' + def.right;
      if (def.type === 'voice') return 'v:' + def.id;
      return 'x:' + Math.random();
    },
    _buildLayer(def) {
      const c = this.ctx, key = this.keyOf(def);
      const L = { key, def: Object.assign({}, def), gain: c.createGain(), nodes: [], enabled: def.enabled !== false, ready: false, alive: true };
      L.gain.gain.value = 0; L.gain.connect(this.bus);
      const target = () => (L.enabled ? L.def.vol : 0);
      const fadeIn = () => { const t = c.currentTime; L.gain.gain.cancelScheduledValues(t); L.gain.gain.setValueAtTime(L.gain.gain.value, t); L.gain.gain.linearRampToValueAtTime(target(), t + 1.6); };
      if (def.type === 'sound') {
        const meta = (window.FREQ_DATA && window.FREQ_DATA.SOUND_MAP[def.id]) || {};
        L.loading = true;
        this.getBuffer(def.id).then((buf) => {
          if (!L.alive) return;
          const mono = !!meta.mono || !!buf._real, n = mono ? 1 : 2;
          for (let i = 0; i < n; i++) {
            const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
            if (!mono && i === 1) src.playbackRate.value = meta.music ? 1 : 0.987;
            const pan = c.createStereoPanner ? c.createStereoPanner() : null, g = c.createGain();
            g.gain.value = mono ? 1 : 0.62;
            if (pan) { pan.pan.value = mono ? 0 : (i === 0 ? -0.55 : 0.55); src.connect(g); g.connect(pan); pan.connect(L.gain); } else { src.connect(g); g.connect(L.gain); }
            src.start(c.currentTime + 0.02, i === 0 ? Math.random() * buf.duration * (buf._real ? 0.8 : 0.3) : buf.duration * (0.45 + Math.random() * 0.2));
            L.nodes.push(src, g); if (pan) L.nodes.push(pan);
          }
          L.loading = false; L.ready = true; fadeIn(); this.emit('layers');
        }).catch((e) => { L.loading = false; L.error = true; console.error(e); this.emit('error', 'Ses üretilemedi: ' + (meta.name || def.id)); this.emit('layers'); });
      } else if (def.type === 'voice') {
        // Yapay zekâ anlatımı: bir kez çalar, bitince 'voiceend' olayı
        L.loading = true;
        Promise.resolve(this.voiceSource ? this.voiceSource(def.id) : null).then((buf) => {
          if (!L.alive) return; if (!buf) throw new Error('Anlatım bulunamadı');
          const src = c.createBufferSource(); src.buffer = buf; src.connect(L.gain);
          src.onended = () => { if (L.alive && this.layers.get(L.key) === L) this.emit('voiceend', def.id); };
          src.start(c.currentTime + 1.2); L.nodes.push(src); L.voiceDur = buf.duration;
          L.loading = false; L.ready = true; fadeIn(); this.emit('layers');
        }).catch((e) => { L.loading = false; L.error = true; this.emit('error', e.message); this.emit('layers'); });
      } else if (def.type === 'tone') {
        const o = c.createOscillator(); o.type = def.wave || 'sine'; o.frequency.value = def.hz;
        const trim = c.createGain(); trim.gain.value = WAVE_TRIM[o.type] || 1;
        const pan = c.createStereoPanner ? c.createStereoPanner() : null;
        o.connect(trim); if (pan) { pan.pan.value = def.pan || 0; trim.connect(pan); pan.connect(L.gain); } else trim.connect(L.gain);
        o.start(); L.osc = o; L.trim = trim; L.pan = pan; L.nodes.push(o, trim); if (pan) L.nodes.push(pan);
        L.ready = true; fadeIn();
      } else if (def.type === 'binaural') {
        // Gerçek stereo: sol ve sağ kanala ayrı osilatör (ChannelMerger)
        const oL = c.createOscillator(), oR = c.createOscillator(), merger = c.createChannelMerger(2);
        oL.frequency.value = def.left; oR.frequency.value = def.right;
        const gl = c.createGain(), gr = c.createGain(); gl.gain.value = gr.gain.value = 0.9;
        oL.connect(gl); oR.connect(gr); gl.connect(merger, 0, 0); gr.connect(merger, 0, 1); merger.connect(L.gain);
        oL.start(); oR.start(); L.oL = oL; L.oR = oR; L.nodes.push(oL, oR, gl, gr, merger);
        L.ready = true; fadeIn();
      }
      L.fadeIn = fadeIn;
      return L;
    },
    _killLayer(L, fade) {
      if (!L) return; L.alive = false; const c = this.ctx, t = c.currentTime; fade = fade == null ? 0.6 : fade;
      L.gain.gain.cancelScheduledValues(t); L.gain.gain.setValueAtTime(L.gain.gain.value, t); L.gain.gain.linearRampToValueAtTime(0, t + fade);
      setTimeout(() => { L.nodes.forEach((n) => { try { n.stop && n.stop(); } catch (e) {} try { n.disconnect(); } catch (e) {} }); try { L.gain.disconnect(); } catch (e) {} }, fade * 1000 + 120);
    },
    addLayer(def, opts) {
      this.init();
      const key = this.keyOf(def);
      if (this.layers.has(key)) { const L = this.layers.get(key); if (!L.enabled) this.toggleLayer(key, true); return L; }
      if (!this.session) this.session = { ref: 'mix:live', kind: 'mix', title: 'Karışımım', sub: 'Canlı karışım', icon: 'sliders', colors: ['#312e81', '#0e7490'] };
      const L = this._buildLayer(def); this.layers.set(key, L);
      if (this.state !== 'playing') this._startPlayback();
      if (!opts || !opts.silent) this.emit('layers');
      return L;
    },
    removeLayer(key) {
      const L = this.layers.get(key); if (!L) return; this.layers.delete(key); this._killLayer(L);
      if (this.layers.size === 0) this.stop(); else this.emit('layers');
    },
    toggleLayer(key, on) {
      const L = this.layers.get(key); if (!L) return; L.enabled = on == null ? !L.enabled : on; L.def.enabled = L.enabled;
      const t = this.ctx.currentTime; L.gain.gain.cancelScheduledValues(t); L.gain.gain.setValueAtTime(L.gain.gain.value, t);
      L.gain.gain.linearRampToValueAtTime(L.enabled && L.ready ? L.def.vol : 0, t + 0.5); this.emit('layers');
    },
    setLayerVol(key, v) {
      const L = this.layers.get(key); if (!L) return; L.def.vol = v; if (!L.enabled || !L.ready) return;
      L.gain.gain.cancelScheduledValues(this.ctx.currentTime); L.gain.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05);
    },
    updateTone(key, p) {
      const L = this.layers.get(key); if (!L || !L.osc) return; const t = this.ctx.currentTime;
      if (p.hz != null) { L.def.hz = p.hz; L.osc.frequency.cancelScheduledValues(t); L.osc.frequency.setTargetAtTime(p.hz, t, 0.015); }
      if (p.wave) { L.def.wave = p.wave; L.osc.type = p.wave; L.trim.gain.setTargetAtTime(WAVE_TRIM[p.wave] || 1, t, 0.02); }
      if (p.pan != null && L.pan) { L.def.pan = p.pan; L.pan.pan.setTargetAtTime(p.pan, t, 0.03); }
      this.emit('tone');
    },
    updateBinaural(key, left, right) {
      const L = this.layers.get(key); if (!L || !L.oL) return; const t = this.ctx.currentTime;
      L.def.left = left; L.def.right = right; L.oL.frequency.setTargetAtTime(left, t, 0.02); L.oR.frequency.setTargetAtTime(right, t, 0.02);
      this.emit('tone');
    },
    getLayers() { return [...this.layers.values()]; },

    /* ---------- Oturum ---------- */
    play(item, opts) {
      opts = opts || {};
      this.init();
      if (this.ctx.state !== 'running') this.ctx.resume();
      const old = [...this.layers.values()]; this.layers.clear(); old.forEach((L) => this._killLayer(L, 0.9));
      this.session = Object.assign({}, item, { startedAt: Date.now() });
      if (opts.queue) { this.queue = opts.queue; this.qIndex = Math.max(0, opts.queue.indexOf(item.ref)); }
      else if (!opts.keepQueue) { this.queue = [item.ref]; this.qIndex = 0; }
      (item.layers || []).forEach((d) => { const L = this._buildLayer(d); this.layers.set(L.key, L); });
      this._startPlayback();
      this._scheduleListAdvance();
      this.emit('session', this.session); this.emit('layers');
    },
    _startPlayback() {
      const c = this.ctx; if (c.state !== 'running') c.resume();
      const t = c.currentTime;
      if (this.state === 'stopped') { this.fadeGain.gain.cancelScheduledValues(t); this.fadeGain.gain.setValueAtTime(1, t); }
      this.master.gain.cancelScheduledValues(t); this.master.gain.setValueAtTime(this.master.gain.value, t); this.master.gain.linearRampToValueAtTime(this._vol(this.volume), t + 0.3);
      const wasPaused = this.state === 'paused';
      this.state = 'playing';
      if (wasPaused) this._resumeTimer();
      if (this.keepAlive) { const p = this.keepAlive.play(); if (p && p.catch) p.catch(() => {}); }
      this._media(); this.emit('state', this.state);
    },
    pause() {
      if (this.state !== 'playing') return;
      this.state = 'paused'; const c = this.ctx, t = c.currentTime;
      this.master.gain.cancelScheduledValues(t); this.master.gain.setValueAtTime(this.master.gain.value, t); this.master.gain.linearRampToValueAtTime(0, t + 0.25);
      this._pauseTimer();
      setTimeout(() => { if (this.state === 'paused') c.suspend(); }, 300);
      if (this.keepAlive) this.keepAlive.pause();
      this._media(); this.emit('state', this.state);
    },
    resume() {
      if (this.state === 'playing') return;
      if (this.state === 'stopped') { if (this.session) this.play(this.session, { keepQueue: true }); return; }
      this.init(); const c = this.ctx;
      c.resume().then(() => { const t = c.currentTime; this.master.gain.cancelScheduledValues(t); this.master.gain.setValueAtTime(0, t); this.master.gain.linearRampToValueAtTime(this._vol(this.volume), t + 0.4); });
      this.state = 'playing'; this._resumeTimer();
      if (this.keepAlive) { const p = this.keepAlive.play(); if (p && p.catch) p.catch(() => {}); }
      this._media(); this.emit('state', this.state);
    },
    toggle() { if (this.state === 'playing') this.pause(); else this.resume(); },
    stop(reason) {
      if (!this.ctx) return;
      const fade = reason === 'timer' ? 0.05 : 0.5;
      const old = [...this.layers.values()]; this.layers.clear(); old.forEach((L) => this._killLayer(L, fade));
      this.clearTimer(false); clearInterval(this.listTimer);
      { const g = this.fadeGain.gain, t0 = this.ctx.currentTime; g.cancelScheduledValues(t0); g.setValueAtTime(g.value, t0); g.setValueAtTime(1, t0 + fade + 0.25); }
      const wasPlaying = this.state !== 'stopped'; this.state = 'stopped';
      if (this.ctx.state !== 'running') this.ctx.resume();
      const t = this.ctx.currentTime; this.master.gain.cancelScheduledValues(t); this.master.gain.setValueAtTime(this._vol(this.volume), t);
      if (this.keepAlive) this.keepAlive.pause();
      this._media(); if (wasPlaying) this.emit('state', this.state, reason); this.emit('layers');
    },
    next() { if (this.queue.length < 2) return false; this.qIndex = (this.qIndex + 1) % this.queue.length; this.emit('queue', this.queue[this.qIndex]); return true; },
    prev() { if (this.queue.length < 2) return false; this.qIndex = (this.qIndex - 1 + this.queue.length) % this.queue.length; this.emit('queue', this.queue[this.qIndex]); return true; },
    setRepeat(m) { this.repeat = m; this._scheduleListAdvance(); this.emit('repeat', m); },
    _scheduleListAdvance() {
      clearInterval(this.listTimer);
      if (this.repeat !== 'list' || this.queue.length < 2) return;
      const mins = (window.Store && Store.prefs().listMinutes) || 10; let started = Date.now();
      this.listTimer = setInterval(() => { if (this.state !== 'playing') { started += 1000; return; } if (Date.now() - started >= mins * 60000) { started = Date.now(); this.next(); } }, 1000);
    },

    setVolume(v) {
      this.volume = Math.max(0, Math.min(1, v));
      if (this.ctx && this.state === 'playing') this.master.gain.setTargetAtTime(this._vol(this.volume), this.ctx.currentTime, 0.05);
      this.emit('volume', this.volume);
    },
    setMaxVolume(m) { this.maxVolume = m; this.setVolume(this.volume); },

    /* ---------- Zamanlayıcı + kademeli azaltma (ses saatine planlanır; arka planda JS kısılsa bile ses azalır) ---------- */
    setTimer(ms, opts) {
      opts = opts || {}; this.init(); this.clearTimer(true);
      const fadeSec = opts.fade === false ? 0 : Math.min(opts.fadeSec || 60, ms / 1000 / 3);
      this.timer = { total: ms, endAt: Date.now() + ms, fadeSec, chime: !!opts.chime, label: opts.label || '', remaining: ms };
      this._armTimer();
      this.emit('timer', this.timer);
    },
    _armTimer() {
      const T = this.timer; if (!T) return; const c = this.ctx, now = c.currentTime, rem = (T.endAt - Date.now()) / 1000;
      const g = this.fadeGain.gain; g.cancelScheduledValues(now); g.setValueAtTime(g.value || 1, now);
      if (T.fadeSec > 0) {
        const fs = Math.max(now, now + rem - T.fadeSec);
        if (fs > now) g.setValueAtTime(1, fs);
        g.linearRampToValueAtTime(0.0001, now + Math.max(0.05, rem));
      }
      clearInterval(T.iv);
      T.iv = setInterval(() => this._tick(), 500);
    },
    _tick() {
      const T = this.timer; if (!T) return;
      if (this.state !== 'playing') return;
      T.remaining = Math.max(0, T.endAt - Date.now());
      this.emit('tick', T);
      if (T.remaining <= 0) this._timerDone();
    },
    _timerDone() {
      const T = this.timer; this.clearTimer(false);
      if (T.chime) this.chime();
      const lbl = T.label;
      setTimeout(() => this.stop('timer'), T.chime ? 50 : 0);
      this.emit('timerdone', { label: lbl });
    },
    _pauseTimer() { const T = this.timer; if (!T) return; T.remaining = Math.max(0, T.endAt - Date.now()); T.paused = true; clearInterval(T.iv); const g = this.fadeGain.gain, t = this.ctx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); },
    _resumeTimer() { const T = this.timer; if (!T || !T.paused) return; T.paused = false; T.endAt = Date.now() + T.remaining; this._armTimer(); },
    clearTimer(resetGain) {
      const T = this.timer; if (T) clearInterval(T.iv); this.timer = null;
      if (resetGain && this.ctx) { const g = this.fadeGain.gain, t = this.ctx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(1, t + 0.5); }
      this.emit('timer', null);
    },
    checkTimer() { if (this.timer && !this.timer.paused && Date.now() >= this.timer.endAt) this._timerDone(); },

    /* Bitiş çanı (fadeGain'i atlar) */
    chime(freq) {
      this.init(); const c = this.ctx, t = c.currentTime + 0.05, f = freq || 528;
      if (c.state !== 'running') c.resume();
      const g = c.createGain(); g.gain.value = 0.0001; g.connect(this.master.gain.value > 0.001 ? this.master : this.limiter);
      [[1, 0.5, 5], [2.76, 0.22, 3], [5.4, 0.1, 1.8]].forEach(([r, a, d]) => {
        const o = c.createOscillator(), og = c.createGain(); o.frequency.value = f * r; og.gain.setValueAtTime(0, t); og.gain.linearRampToValueAtTime(a, t + 0.01); og.gain.exponentialRampToValueAtTime(0.0001, t + d);
        o.connect(og); og.connect(g); o.start(t); o.stop(t + d + 0.1);
      });
      g.gain.setValueAtTime(0.5, t);
      setTimeout(() => { try { g.disconnect(); } catch (e) {} }, 6000);
    },

    /* ---------- Nefes rehberi tonu ---------- */
    breathTone(on) {
      this.init();
      if (!on) { if (this._bt) { this._killLayer(this._bt, 0.8); this._bt = null; } return; }
      if (this._bt) return this._bt;
      const L = { key: 'breath', def: { vol: 0 }, gain: this.ctx.createGain(), nodes: [], alive: true };
      L.gain.gain.value = 0; L.gain.connect(this.master);
      [174, 261.6, 348].forEach((f, i) => { const o = this.ctx.createOscillator(); o.frequency.value = f; const g = this.ctx.createGain(); g.gain.value = [0.5, 0.25, 0.12][i]; o.connect(g); g.connect(L.gain); o.start(); L.nodes.push(o, g); });
      this._bt = L; if (this.ctx.state !== 'running') this.ctx.resume();
      return L;
    },
    breathPhase(phase, sec) {
      const L = this._bt; if (!L) return; const g = L.gain.gain, t = this.ctx.currentTime;
      g.cancelScheduledValues(t); g.setValueAtTime(g.value, t);
      const target = phase === 'in' ? 0.22 : phase === 'out' ? 0.02 : g.value;
      g.linearRampToValueAtTime(target, t + Math.max(0.2, sec));
    },

    /* ---------- Analiz ---------- */
    getFreq() { if (!this.analyser) return null; this.analyser.getByteFrequencyData(this.freqData); return this.freqData; },
    getWave() { if (!this.analyser) return null; this.analyser.getByteTimeDomainData(this.timeData); return this.timeData; },
    getLevels() {
      if (!this.analyserL) return [0, 0];
      this.analyserL.getFloatTimeDomainData(this.timeL); this.analyserR.getFloatTimeDomainData(this.timeR);
      let a = 0, b = 0; for (let i = 0; i < 2048; i++) { a += this.timeL[i] * this.timeL[i]; b += this.timeR[i] * this.timeR[i]; }
      return [Math.sqrt(a / 2048), Math.sqrt(b / 2048)];
    },
    peakFrequency() {
      if (!this.analyser) return 0; this.analyser.getFloatFrequencyData(this.floatFreq);
      const d = this.floatFreq; let mi = 1, mv = -Infinity; for (let i = 1; i < d.length - 1; i++) if (d[i] > mv) { mv = d[i]; mi = i; }
      if (mv < -90) return 0;
      const a = d[mi - 1], b = d[mi], cc = d[mi + 1], p = 0.5 * (a - cc) / (a - 2 * b + cc || 1);
      return (mi + p) * this.ctx.sampleRate / this.analyser.fftSize;
    },

    /* ---------- Kilit ekranı / Media Session ---------- */
    _media() {
      if (!('mediaSession' in navigator)) return;
      const ms = navigator.mediaSession, s = this.session;
      try {
        if (s) ms.metadata = new MediaMetadata({ title: s.title, artist: 'FREQUENCY', album: s.sub || '', artwork: [{ src: 'icon.png', sizes: '192x192', type: 'image/png' }, { src: 'assets/icon-512.png', sizes: '512x512', type: 'image/png' }] });
        ms.playbackState = this.state === 'playing' ? 'playing' : this.state === 'paused' ? 'paused' : 'none';
        if (!this._msBound) {
          this._msBound = true;
          ms.setActionHandler('play', () => this.resume());
          ms.setActionHandler('pause', () => this.pause());
          try { ms.setActionHandler('stop', () => this.stop()); } catch (e) {}
          try { ms.setActionHandler('nexttrack', () => this.next()); ms.setActionHandler('previoustrack', () => this.prev()); } catch (e) {}
        }
      } catch (e) {}
    }
  };

  // Sekme / uygulama geri döndüğünde: askıya alınmış bağlamı sürdür, süresi dolmuş zamanlayıcıyı uygula
  document.addEventListener('visibilitychange', () => {
    if (!Engine.ctx) return;
    if (document.visibilityState === 'visible') {
      Engine.checkTimer();
      if (Engine.state === 'playing' && Engine.ctx.state !== 'running') Engine.ctx.resume();
      Engine.emit('visible');
    }
  });

  window.Engine = Engine;
})();
