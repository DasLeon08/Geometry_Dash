/*
 * Neon Hop – Musik und Soundeffekte.
 * Alles wird live mit der Web-Audio-API erzeugt (keine Audiodateien nötig).
 *
 * Jeder Song folgt einem festen Aufbau (Intro → Drop → Break → Drop 2 → …).
 * Die Level-Daten bestimmen Tempo, Tonart, Akkordfolge und Melodie-Kontur,
 * die Schwierigkeit des Levels die Energie (Dichte von Hi-Hats und Bass).
 */
(function (root) {
  'use strict';

  let ctx = null;
  let master = null;     // Gesamtlautstärke (stumm schalten)
  let musicBus = null;   // alle Musik
  let duck = null;       // Bass, Flächen, Melodie – "pumpt" mit der Bassdrum
  let reverb = null;     // Hall
  let echo = null;       // Echo-Eingang (links punktierte Achtel, rechts Viertel)
  let echoL = null, echoR = null;
  let sfxBus = null;
  let musicVol = null, sfxVol = null, levels = [1, 1], userLag = 0;      // Einstellungen: Musik, Effekte (0–1), Funk-Kopfhörer (Sekunden)
  let noiseBuf = null;
  let muted = false;
  let song = null;
  let timer = null;

  const MUSIC_LEVEL = 0.5;
  const MENU_SONG = {
    bpm: 104, root: 48, scale: [0, 2, 4, 7, 9], prog: [0, 5, 3, 4], lead: [4, 2, 0, 2, 5, 4, 2, 1], menu: true,
  };
  const RHYTHMS = [
    [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 0],
    [1, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0],
    [1, 0, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0],
    [1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0],
  ];

  function midiToHz(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  function makeImpulse(seconds, decay) {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  }

  function ensure() {
    if (ctx) return true;
    const AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.85;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -12; comp.knee.value = 10; comp.ratio.value = 4;
    comp.attack.value = 0.003; comp.release.value = 0.2;
    master.connect(comp);
    comp.connect(ctx.destination);

    musicBus = ctx.createGain();
    musicBus.gain.value = MUSIC_LEVEL;
    musicVol = ctx.createGain(); musicVol.gain.value = levels[0];      // Lautstärke aus den Einstellungen
    musicBus.connect(musicVol); musicVol.connect(master);
    duck = ctx.createGain();
    duck.connect(musicBus);

    reverb = ctx.createConvolver();
    reverb.buffer = makeImpulse(2.4, 3);
    const rv = ctx.createGain();
    rv.gain.value = 0.32;
    reverb.connect(rv); rv.connect(musicBus);

    // Stereo-Echo: zwei Verzögerungen, eine links, eine rechts
    echo = ctx.createGain();
    [[-0.7, 'L'], [0.7, 'R']].forEach(([pan, side]) => {
      const d = ctx.createDelay(2);
      d.delayTime.value = 0.3;
      const fb = ctx.createGain(); fb.gain.value = 0.3;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;
      const out = ctx.createGain(); out.gain.value = 0.4;
      echo.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d);
      lp.connect(out);
      route(panned(out, pan), [duck]);
      if (side === 'L') echoL = d; else echoR = d;
    });

    sfxBus = ctx.createGain();
    sfxBus.gain.value = 0.9;
    sfxVol = ctx.createGain(); sfxVol.gain.value = levels[1];
    sfxBus.connect(sfxVol); sfxVol.connect(master);

    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return true;
  }

  function unlock() {
    if (document.hidden) return;      // im Hintergrund nie Musik starten
    if (!ensure()) return;
    if (ctx.state !== 'running') ctx.resume();     // auch 'interrupted' (iPhone nach einem Anruf)
  }

  // ---- Bausteine für Klänge --------------------------------------------
  /** Hüllkurve: Anstieg a, Halten h, Ausklingen r. */
  function env(t, a, peak, h, r) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
    g.gain.setValueAtTime(Math.max(0.0002, peak), t + a + h);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + h + r);
    return g;
  }
  /** Ausgang verbinden: outs = [Knoten | [Knoten, Anteil], …] */
  function route(node, outs) {
    outs.forEach((o) => {
      if (Array.isArray(o)) {
        const s = ctx.createGain(); s.gain.value = o[1];
        node.connect(s); s.connect(o[0]);
      } else node.connect(o);
    });
  }
  function panned(node, pan) {
    if (!pan || !ctx.createStereoPanner) return node;
    const p = ctx.createStereoPanner(); p.pan.value = pan;
    node.connect(p);
    return p;
  }
  function osc(type, freq, t, detune) {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (detune) o.detune.setValueAtTime(detune, t);
    return o;
  }
  function noise(t, dur, peak, type, freq, outs, q) {
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = type; f.frequency.value = freq;
    if (q) f.Q.value = q;
    const g = env(t, 0.002, peak, 0, dur);
    s.connect(f); f.connect(g);
    route(g, outs);
    s.start(t, Math.random() * 0.5);
    s.stop(t + dur + 0.05);
    return g;
  }

  // ---- Instrumente ------------------------------------------------------
  function kick(t, vol) {
    const o = osc('sine', 165, t);
    o.frequency.exponentialRampToValueAtTime(44, t + 0.11);
    const g = env(t, 0.002, vol, 0.03, 0.34);
    o.connect(g); g.connect(musicBus);
    o.start(t); o.stop(t + 0.5);
    noise(t, 0.012, vol * 0.25, 'highpass', 2500, [musicBus]);
    // Pump-Effekt: Bass/Flächen kurz leiser
    duck.gain.setValueAtTime(0.3, t);
    duck.gain.linearRampToValueAtTime(1, t + song.stepDur * 2.4);
  }
  function snare(t, vol) {
    noise(t, 0.17, vol, 'bandpass', 1900, [musicBus, [reverb, 0.3]], 0.8);
    const o = osc('triangle', 200, t);
    o.frequency.exponentialRampToValueAtTime(150, t + 0.08);
    const g = env(t, 0.002, vol * 0.6, 0, 0.09);
    o.connect(g); g.connect(musicBus);
    o.start(t); o.stop(t + 0.2);
  }
  function hat(t, vol, open, pan) {
    const g = noise(t, open ? 0.22 : 0.035, vol, 'highpass', open ? 7000 : 8500, []);
    route(panned(g, pan), [musicBus]);
  }
  function crash(t, vol) { noise(t, 1.5, vol, 'highpass', 4200, [musicBus, [reverb, 0.6]]); }
  function riser(t, dur, vol) {
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf; s.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass'; f.Q.value = 2;
    f.frequency.setValueAtTime(350, t);
    f.frequency.exponentialRampToValueAtTime(7000, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + dur);
    g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.02);
    s.connect(f); f.connect(g); route(g, [musicBus, [reverb, 0.4]]);
    s.start(t); s.stop(t + dur + 0.05);
  }
  function tom(t, vol, f0) {
    const o = osc('sine', f0, t);
    o.frequency.exponentialRampToValueAtTime(f0 * 0.5, t + 0.2);
    const g = env(t, 0.002, vol, 0, 0.22);
    o.connect(g); route(g, [musicBus, [reverb, 0.2]]);
    o.start(t); o.stop(t + 0.3);
  }
  function bass(t, midi, dur, vol, bright) {
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass'; f.Q.value = 5;
    f.frequency.setValueAtTime(bright * 3, t);
    f.frequency.exponentialRampToValueAtTime(bright, t + Math.min(dur, 0.25));
    const g = env(t, 0.004, vol * 0.88, dur * 0.6, 0.08);
    [-8, 8].forEach((dt) => { const o = osc('sawtooth', midiToHz(midi), t, dt); o.connect(f); o.start(t); o.stop(t + dur + 0.15); });
    f.connect(g);
    const sub = osc('sine', midiToHz(midi - 12), t);
    const sg = env(t, 0.004, vol * 0.75, dur * 0.6, 0.08);
    sub.connect(sg); sg.connect(duck);
    sub.start(t); sub.stop(t + dur + 0.15);
    g.connect(duck);
  }
  function pad(t, midis, dur, vol) {
    midis.forEach((m, i) => {
      [-11, 11].forEach((dt) => {
        const f = ctx.createBiquadFilter();
        f.type = 'lowpass'; f.frequency.value = 1100 + i * 150; f.Q.value = 0.7;
        const g = env(t, 0.35, vol, Math.max(0.05, dur - 0.5), 0.7);
        const o = osc('sawtooth', midiToHz(m), t, dt);
        o.connect(f); f.connect(g);
        o.start(t); o.stop(t + dur + 0.9);
        route(panned(g, dt < 0 ? -0.75 : 0.75), [duck, [reverb, 0.6]]);
      });
    });
  }
  function lead(t, midi, dur, vol) {
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass'; f.Q.value = 3;
    f.frequency.setValueAtTime(4200, t);
    f.frequency.exponentialRampToValueAtTime(1500, t + dur + 0.1);
    const g = env(t, 0.006, vol, dur * 0.7, 0.14);
    const a = osc('square', midiToHz(midi), t);
    const b = osc('sawtooth', midiToHz(midi), t, 7);
    // leichtes Vibrato
    const lfo = osc('sine', 5.5, t);
    const lg = ctx.createGain(); lg.gain.value = 6;
    lfo.connect(lg); lg.connect(a.detune); lg.connect(b.detune);
    [a, b, lfo].forEach((o) => { o.start(t); o.stop(t + dur + 0.3); });
    a.connect(f); b.connect(f); f.connect(g);
    route(g, [duck, [echo, 0.35], [reverb, 0.25]]);
  }
  function pluck(t, midi, vol, pan) {
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.setValueAtTime(5000, t); f.frequency.exponentialRampToValueAtTime(900, t + 0.15);
    const g = env(t, 0.002, vol, 0, 0.16);
    const o = osc('square', midiToHz(midi), t);
    o.connect(f); f.connect(g);
    o.start(t); o.stop(t + 0.25);
    route(panned(g, pan), [duck, [echo, 0.3]]);
  }

  /** Glöckchen (Winter-Level): heller Klang mit unharmonischen Obertönen. */
  function bell(t, midi, vol, pan) {
    [[1, 1, 0.9], [2.76, 0.4, 0.5], [5.4, 0.18, 0.25]].forEach(([k, v, len]) => {
      const f = midiToHz(midi) * k;
      if (f > 12000) return;
      const o = osc('sine', f, t), g = env(t, 0.002, vol * v, 0, len);
      o.connect(g);
      route(panned(g, pan), [musicBus, [reverb, 0.35], [echo, 0.15]]);
      o.start(t); o.stop(t + len + 0.1);
    });
  }
  function sleigh(t, vol) { noise(t, 0.05, vol, 'bandpass', 9500, [musicBus, [reverb, 0.2]], 3); }

  // ---- Harmonie ---------------------------------------------------------
  /** Passende 7-Ton-Leiter zur Leiter des Levels (für saubere Akkorde). */
  function heptatonic(scale) {
    if (scale.length >= 7) return scale.slice(0, 7);
    if (scale.indexOf(4) !== -1) return [0, 2, 4, 5, 7, 9, 11];        // Dur
    if (scale.indexOf(1) !== -1) return [0, 1, 3, 5, 7, 8, 10];        // Phrygisch
    if (scale.indexOf(3) !== -1 && scale.indexOf(9) !== -1) return [0, 2, 3, 5, 7, 9, 10]; // Dorisch
    return [0, 2, 3, 5, 7, 8, 10];                                     // Moll
  }
  function semis(hept, deg) {
    const o = Math.floor(deg / 7);
    return hept[((deg % 7) + 7) % 7] + 12 * o;
  }
  /** Nächster Akkordton (Grundton, Terz, Quinte, Oktave) zu einer Stufe. */
  function snapToChord(chord, deg) {
    let best = chord, bd = 99;
    [0, 2, 4, 7].forEach((k) => { const d = Math.abs(chord + k - deg); if (d < bd) { bd = d; best = chord + k; } });
    return best;
  }

  function sectionAt(bar, menu) {
    if (menu) return { name: 'menu', i: bar % 8, len: 8 };
    if (bar < 4) return { name: 'intro', i: bar, len: 4 };
    const b = (bar - 4) % 20;
    if (b < 8) return { name: 'drop', i: b, len: 8 };
    if (b < 12) return { name: 'break', i: b - 8, len: 4 };
    return { name: 'drop2', i: b - 12, len: 8 };
  }

  // ---- Sequenzer ---------------------------------------------------------
  function scheduleStep(sg, step, t) {
    const def = sg.def, E = sg.energy, H = sg.hept;
    const s = step % 16;
    const bar = Math.floor(step / 16);
    const sec = sectionAt(bar, def.menu);
    const chord = def.prog[bar % def.prog.length];
    const rootMidi = def.root + semis(H, chord);
    const lastBar = sec.i === sec.len - 1;
    const isDrop = sec.name === 'drop' || sec.name === 'drop2';

    // --- Schlagzeug
    if (isDrop) {
      if (s % 4 === 0) kick(t, 0.95);
      if (s === 4 || s === 12) snare(t, 0.42);
      if (E >= 2 || sec.name === 'drop2') { if (s % 2 === 1 || E >= 3) hat(t, s % 2 ? 0.1 : 0.05, false, s % 4 === 1 ? 0.45 : -0.45); }
      else if (s % 2 === 0) hat(t, 0.08, false, s % 4 === 0 ? -0.35 : 0.35);
      if (s % 4 === 2) hat(t, 0.08, true, 0.3);
      if (sec.i === 0 && s === 0) crash(t, 0.22);
      if (lastBar && s >= 14) snare(t, 0.3);
      if (E >= 3 && lastBar && s >= 8 && s % 2 === 0) tom(t, 0.4, 220 - (s - 8) * 15);
    } else if (sec.name === 'intro') {
      if (s === 0 || (bar >= 2 && s % 4 === 0)) kick(t, 0.75);
      if (s % 2 === 0) hat(t, 0.05, false, s % 4 === 0 ? -0.35 : 0.35);
      if (bar >= 2 && s === 12) snare(t, 0.3);
      if (lastBar && s === 0) riser(t, sg.stepDur * 16, 0.18);
      if (lastBar && s >= 12) snare(t, 0.18 + (s - 12) * 0.06);
    } else if (sec.name === 'break') {
      if (sec.i >= 2 && s % 4 === 0) kick(t, 0.4);
      if (s % 4 === 2) hat(t, 0.04, false, 0.2);
      if (sec.i === sec.len - 2 && s === 0) riser(t, sg.stepDur * 32, 0.2);
      if (lastBar && s >= 8 && (s % 2 === 0 || s >= 12)) snare(t, 0.12 + (s - 8) * 0.04);
    } else { // Menü: ruhig
      if (s === 0 || s === 10) kick(t, 0.45);
      if (s === 8 && sec.i % 2 === 1) snare(t, 0.12);
      if (s % 4 === 2) hat(t, 0.035, s === 14, 0.2);
    }

    // --- Bass
    if (isDrop) {
      if (E <= 1) { if (s % 4 === 2) bass(t, rootMidi, sg.stepDur * 1.8, 0.26, 600); }
      else if (E === 2) { if ([0, 3, 6, 8, 11, 14].indexOf(s) !== -1) bass(t, rootMidi + (s === 6 || s === 14 ? 12 : 0), sg.stepDur * 1.8, 0.26, 700); }
      else if (s % 4 !== 0) bass(t, rootMidi + (s % 8 === 6 ? 12 : 0), sg.stepDur * 0.9, 0.24, 800);
    } else if (s === 0) {
      bass(t, rootMidi, sg.stepDur * (sec.name === 'menu' ? 7 : 15), sec.name === 'menu' ? 0.16 : 0.2, 260);
    } else if (sec.name === 'menu' && s === 8) {
      bass(t, rootMidi + 7, sg.stepDur * 6, 0.14, 260);
    }

    // --- Flächen (Akkord pro Takt)
    if (s === 0) {
      const tones = (sec.name === 'menu' || sec.name === 'break') ? [0, 2, 4, 6] : [0, 2, 4];
      const midis = tones.map((k) => def.root + 12 + semis(H, chord + k));
      const vol = sec.name === 'drop' ? 0.022 : 0.035;
      pad(t, midis, sg.stepDur * 16, vol);
    }

    // --- Melodie
    if (def.tune) {
      // selbst gemacht (js/werkstatt.js): vier Takte Achtel im Kreis, im Intro und in der Pause leiser
      const k = Math.floor(step / 2) % 32, ch = def.tune[k];
      if (step % 2 === 0 && ch && ch !== '.') {
        let len = 1; while (len < 4 && def.tune[(k + len) % 32] === '.') len++;
        lead(t, tuneMidi(def, H, Number(ch)), sg.stepDur * 2 * len * 0.9, isDrop ? 0.085 : 0.05);
      }
    }
    const leadOn = !def.tune && (isDrop || (sec.name === 'menu' && sec.i >= 4));
    if (leadOn) {
      const pattern = RHYTHMS[sg.rhythm];
      if (pattern[s]) {
        let len = 1;
        while (s + len < 16 && !pattern[s + len] && len < 4) len++;
        if (lastBar && s >= 12) len = 16 - s;
        sg.noteCount++;
        const half = bar % 2;
        const v = def.lead[(sg.noteCount + half * 3) % def.lead.length];
        let deg = chord + v;
        if (s % 8 === 0) deg = snapToChord(chord, deg);
        const oct = sec.name === 'drop2' ? 36 : 24;
        const vol = sec.name === 'menu' ? 0.05 : 0.075;
        lead(t, def.root + oct + semis(H, deg), sg.stepDur * len * 0.9, vol);
      }
    } else if (s === 0) {
      sg.noteCount = 0;
    }

    // --- Arpeggio
    const arpOn = sec.name === 'drop2' || sec.name === 'break' || (sec.name === 'menu' && sec.i >= 2) ||
      (sec.name === 'drop' && E >= 3);
    const arpEvery = sec.name === 'menu' ? 2 : 1;
    if (arpOn && s % arpEvery === 0) {
      const seq = [0, 2, 4, 7, 9, 7, 4, 2];
      const k = seq[(s / arpEvery) % seq.length];
      const m = def.root + 24 + semis(H, chord + k);
      pluck(t, m, sec.name === 'menu' ? 0.035 : 0.04, (s / arpEvery) % 2 ? 0.7 : -0.7);
    }
  }

  /** Tonhöhe 0–9 der eigenen Melodie: Fünftonleiter aus der Tonleiter des Lieds, zwei Oktaven. */
  function tuneMidi(def, H, n) { const five = H[2] === 4 ? [0, 1, 2, 4, 5] : [0, 2, 3, 4, 6]; return def.root + 24 + semis(H, five[n % 5] + 7 * Math.floor(n / 5)); }
  /** Lied mit eigener Melodie: Schlagzeug, Bass und Akkorde bleiben, die Melodiestimme kommt aus tune. */
  function withTune(music, tune) {
    if (!tune) return music;
    const m = music.style === 'klang' ? { bpm: music.bpm, root: MENU_SONG.root, scale: MENU_SONG.scale, prog: MENU_SONG.prog, lead: MENU_SONG.lead } : music;
    return Object.assign({}, m, { tune, style: undefined, bells: undefined });
  }
  /** Ein einzelner Ton beim Malen der Melodie. */
  function note(music, n) { if (!ensure() || muted) return; unlock(); lead(ctx.currentTime + 0.02, tuneMidi(withTune(music, '.'), heptatonic(withTune(music, '.').scale), n), 0.22, 0.09); }
  /** Winter-Schmuck: Schellen auf den Achteln, Glöckchen-Melodie über Intro, Break und Drop 2. */
  function scheduleBells(sg, step, t) {
    const s = step % 16, bar = Math.floor(step / 16), sec = sectionAt(bar, false);
    if (s % 2 === 0) sleigh(t, s % 4 === 2 ? 0.11 : 0.06);
    if (sec.name === 'drop') { if (s !== 0 || sec.i % 2) return; }
    const seq = [0, -1, 4, 2, -1, 4, 7, -1, 9, -1, 7, 4, -1, 2, 4, -1];
    const k = seq[(s + (bar % 2) * 3) % 16];
    if (k < 0) return;
    const chord = sg.def.prog[bar % sg.def.prog.length];
    bell(t, sg.def.root + 36 + semis(sg.hept, chord + k), sec.name === 'break' || sec.name === 'intro' ? 0.055 : 0.035, s % 4 < 2 ? -0.4 : 0.4);
  }

  /** Glutland: Trommeln und tiefes Grollen zusätzlich zum normalen Schlagzeug. */
  function scheduleGlut(sg, step, t) {
    const s = step % 16, bar = Math.floor(step / 16), sec = sectionAt(bar, false);
    const hits = sec.name === 'break' ? [0, 6, 10] : [0, 3, 6, 8, 11, 14];
    if (hits.indexOf(s) !== -1) tom(t, s === 0 ? 0.5 : 0.3, s % 8 === 0 ? 110 : s % 3 === 0 ? 165 : 140);
    if (s === 0 && bar % 2 === 0) { const o = osc('sawtooth', midiToHz(sg.def.root - 12 + semis(sg.hept, sg.def.prog[bar % sg.def.prog.length])), t), f = ctx.createBiquadFilter(), g = env(t, 0.4, 0.09, sg.stepDur * 20, 0.8); f.type = 'lowpass'; f.frequency.value = 220; o.connect(f); f.connect(g); route(g, [duck, [reverb, 0.4]]); o.start(t); o.stop(t + sg.stepDur * 32); }
  }
  /** Störzone: schnelle Chip-Läufe und kurze Störgeräusche. */
  function scheduleChip(sg, step, t) {
    const s = step % 16, bar = Math.floor(step / 16), sec = sectionAt(bar, false);
    const chord = sg.def.prog[bar % sg.def.prog.length];
    if (sec.name !== 'break' || s % 2 === 0) {
      const seq = [0, 4, 7, 4, 9, 7, 4, 2], m = sg.def.root + 36 + semis(sg.hept, chord + seq[(s + bar * 3) % 8]);
      const o = osc('square', midiToHz(m), t), g = env(t, 0.001, 0.028, 0.02, 0.05);
      o.connect(g); route(panned(g, s % 4 < 2 ? -0.6 : 0.6), [duck, [echo, 0.25]]); o.start(t); o.stop(t + 0.12);
    }
    if ((sec.name === 'drop2' || sec.name === 'drop') && (s === 7 || (s === 15 && bar % 2))) noise(t, 0.04, 0.16, 'bandpass', 900 + ((step * 733) % 5000), [musicBus], 9);
  }

  /** Uhrwerk: Ticken auf jedem Schlag, Glockenschläge zur vollen Runde. */
  /** Jahrmarkt: Tuba auf den Schlag, Akkorde dazwischen, darüber eine Drehorgel. */
  function scheduleZirkus(sg, step, t) {
    const s = step % 16, bar = Math.floor(step / 16), sec = sectionAt(bar, false), calm = sec.name === 'break' || sec.name === 'intro';
    const chord = sg.def.prog[bar % sg.def.prog.length];
    if (s % 8 === 0) {
      const o = osc('triangle', midiToHz(sg.def.root - 12 + semis(sg.hept, chord + (s === 8 ? 4 : 0))), t), g = env(t, 0.01, 0.12, 0.05, 0.14);
      o.connect(g); g.connect(musicBus); o.start(t); o.stop(t + 0.3);
    }
    if (s % 8 === 4) [0, 2, 4].forEach((k, i) => pluck(t, sg.def.root + 12 + semis(sg.hept, chord + k), 0.045, (i - 1) * 0.4));
    const seq = [7, -1, 9, 7, -1, 4, -1, 5, 7, -1, 11, 9, -1, 7, -1, -1], k = seq[(s + (bar % 2) * 5) % 16];
    if (k >= 0) {
      const o = osc('square', midiToHz(sg.def.root + 24 + semis(sg.hept, chord + k)), t), v = osc('sine', 6.5, t), d = ctx.createGain(), g = env(t, 0.012, calm ? 0.028 : 0.018, 0.05, 0.09);
      d.gain.value = 9; v.connect(d); d.connect(o.detune); o.connect(g); g.connect(musicBus); o.start(t); v.start(t); o.stop(t + 0.22); v.stop(t + 0.22);
    }
    if (s === 0 && bar % 4 === 0) bell(t, sg.def.root + 36, 0.05, 0.3);
  }
  /** Weltall: rollende Synthesizer-Läufe mit Echo, weite Flächen, ab und zu ein Funkspruch. */
  function scheduleSternen(sg, step, t) {
    const s = step % 16, bar = Math.floor(step / 16), sec = sectionAt(bar, false), calm = sec.name === 'break' || sec.name === 'intro';
    const chord = sg.def.prog[bar % sg.def.prog.length], seq = [0, 4, 7, 11, 7, 4, 9, 7, 0, 4, 7, 14, 11, 7, 4, 2], k = seq[(s + (bar % 2) * 4) % 16];
    if (!calm || s % 2 === 0) {
      const o = osc('sawtooth', midiToHz(sg.def.root + 24 + semis(sg.hept, chord + k)), t, s % 2 ? 7 : -7), f = ctx.createBiquadFilter(), g = env(t, 0.004, calm ? 0.034 : 0.027, 0.01, 0.13);
      f.type = 'lowpass'; f.Q.value = 6; f.frequency.setValueAtTime(700 + 1500 * (0.5 + 0.5 * Math.sin(step * 0.11)), t); f.frequency.exponentialRampToValueAtTime(380, t + 0.16);
      o.connect(f); f.connect(g); route(g, [musicBus, [echo, 0.4]]); o.start(t); o.stop(t + 0.2);
    }
    if (s === 0 && bar % 2 === 0) pad(t, [0, 2, 4].map((q) => sg.def.root + 24 + semis(sg.hept, chord + q)), sg.stepDur * 26, calm ? 0.034 : 0.02);
    if (calm && s === 12 && bar % 4 === 3) [0, 0.07, 0.21].forEach((d, i) => { const o = osc('square', 1240 + i * 180, t + d), g = env(t + d, 0.003, 0.018, 0.03, 0.02); o.connect(g); route(g, [musicBus, [echo, 0.5]]); o.start(t + d); o.stop(t + d + 0.08); });
    if (s === 8 && bar % 8 === 7) bell(t, sg.def.root + 48, 0.05, 0.4);
  }
  /** Unterwasser: Sonar, aufsteigende Blasen und weiche Glocken. */
  function scheduleMeer(sg, step, t) {
    const s = step % 16, bar = Math.floor(step / 16), sec = sectionAt(bar, false), calm = sec.name === 'break' || sec.name === 'intro';
    const chord = sg.def.prog[bar % sg.def.prog.length];
    if (s === 0 && bar % 2 === 0) { bell(t, sg.def.root + 36, 0.07, -0.35); bell(t + 0.32, sg.def.root + 36, 0.03, 0.4); }
    const seq = [0, -1, -1, 2, -1, -1, 4, -1, -1, 7, -1, -1, 4, -1, 2, -1], k = seq[(s + (bar % 2) * 3) % 16];
    if (k >= 0) pluck(t, sg.def.root + 24 + semis(sg.hept, chord + k), calm ? 0.07 : 0.04, s < 8 ? 0.4 : -0.4);
    if (s % 8 === 3 || (calm && s % 8 === 6)) {
      const o = osc('sine', 320 + ((step * 37) % 5) * 90, t), g = env(t, 0.005, 0.05, 0, 0.09);
      o.frequency.exponentialRampToValueAtTime(1100 + ((step * 53) % 4) * 160, t + 0.09);
      o.connect(g); g.connect(musicBus); o.start(t); o.stop(t + 0.15);
    }
    if (s % 4 === 2 && !calm) noise(t, 0.05, 0.05, 'bandpass', 900, [musicBus], 2);
  }
  function scheduleUhr(sg, step, t) {
    const s = step % 16, bar = Math.floor(step / 16), sec = sectionAt(bar, false);
    const chord = sg.def.prog[bar % sg.def.prog.length];
    if (s % 4 === 0) noise(t, 0.022, s % 8 === 0 ? 0.3 : 0.2, 'bandpass', s % 8 === 0 ? 3600 : 2300, [musicBus], 12);
    else if (s % 2 === 0 && sec.name !== 'break') noise(t, 0.014, 0.09, 'bandpass', 5200, [musicBus], 10);
    if (s === 0 && bar % 4 === 0) { bell(t, sg.def.root + 12, 0.09, 0); bell(t + 0.02, sg.def.root + 24, 0.05, 0.3); }
    // Spieluhr über der Melodie
    const seq = [0, -1, -1, 4, -1, -1, 7, -1, 4, -1, -1, 9, -1, 7, -1, -1], k = seq[(s + (bar % 2) * 8) % 16];
    if (k >= 0) bell(t, sg.def.root + 36 + semis(sg.hept, chord + k), sec.name === 'break' || sec.name === 'intro' ? 0.05 : 0.028, s < 8 ? -0.45 : 0.45);
  }

  // ====================================================================
  // Konzertsaal (Welt 11): Melodie und Akkorde stehen als Noten im Level, die Begleitung entsteht daraus.
  // Das Lied hängt an der Spielzeit (sync), damit jeder Tipp genau auf seinem Ton liegt.
  // ====================================================================
  /** Zeitplan eines Konzert-Liedes: sec(Schritt) = Sekunden ab Levelstart; vor den Noten liegt ein leerer Takt. */
  function klangPlan(def) {
    const m = def.meter, T = def.tempo, at = new Map();
    const sec = (k) => {
      let n = k - m, t = m * 15 / T[0][1];
      if (n < 0) return t + n * 15 / T[0][1];
      for (let i = 0; i < T.length; i++) { const end = i + 1 < T.length ? Math.min(n, T[i + 1][0]) : n; if (end > T[i][0]) t += (end - T[i][0]) * 15 / T[i][1]; }
      return t;
    };
    def.notes.split(';').forEach((q) => {
      const [n, len, midi, kind] = q.split(' '), k = parseInt(n, 36) + m;
      if (!at.has(k)) at.set(k, []);
      at.get(k).push({ len: parseInt(len, 36), midi: parseInt(midi, 36), kind: kind[0], tap: Number(kind[1]) });
    });
    const last = (list, n) => { let r = list[0]; for (const q of list) if (q[0] <= n) r = q; return r; };
    return { m, sec, notes: at, total: def.total + m, end: def.total + m * (def.loop ? 1 : 2), chord: (k) => last(def.chords, Math.max(0, k - m)), arr: (k) => (k < m ? 0 : last(def.arr, k - m)[1]), fresh: (k) => def.arr.some((q) => q[0] + m === k) || def.chords.some((q) => q[0] + m === k) };
  }
  /** Melodie-Instrument je Fähigkeit; getippte Töne vorne, die übrigen leiser. */
  function melody(kind, t, midi, dur, tap) {
    const v = tap === 1 ? 1 : tap === 2 ? 0.4 : 0.5;
    if (kind === 's' || kind === 'w') { lead(t, midi, Math.min(dur * 0.85, 1.2), 0.1 * v); return; }
    if (kind === 'x') {        // Schaukel: weiche Flöte
      const o = osc('triangle', midiToHz(midi), t), g = env(t, 0.03, 0.2 * v, dur * 0.6, 0.16), l = osc('sine', 5, t), lg = ctx.createGain();
      lg.gain.value = 7; l.connect(lg); lg.connect(o.detune); o.connect(g); route(g, [musicBus, [reverb, 0.45], [echo, 0.25]]);
      o.start(t); l.start(t); o.stop(t + dur + 0.3); l.stop(t + dur + 0.3); return;
    }
    if (kind === 'b') {        // Kugel: Marimba
      [[1, 0.26, 0.4], [3.93, 0.06, 0.1]].forEach(([k, p, r]) => { const o = osc('sine', midiToHz(midi) * k, t), g = env(t, 0.002, p * v, 0, r); o.connect(g); route(g, [musicBus, [reverb, 0.3]]); o.start(t); o.stop(t + r + 0.1); });
      return;
    }
    if (kind === 'r') {        // Roboter: Blech
      const f = ctx.createBiquadFilter(), g = env(t, 0.02, 0.13 * v, dur * 0.5, 0.12);
      f.type = 'lowpass'; f.Q.value = 2; f.frequency.setValueAtTime(500, t); f.frequency.linearRampToValueAtTime(2600, t + 0.06); f.frequency.linearRampToValueAtTime(1300, t + dur);
      [-6, 6].forEach((d) => { const o = osc('sawtooth', midiToHz(midi), t, d); o.connect(f); o.start(t); o.stop(t + dur + 0.3); });
      f.connect(g); route(g, [musicBus, [reverb, 0.3]]); return;
    }
    if (kind === 'p') { pluck(t, midi, 0.17 * v, 0); bell(t, midi + 12, 0.035 * v, 0.2); return; }
    // Würfel und Ufo: Klavier-Glocke
    bell(t, midi, 0.17 * v, 0); pluck(t, midi, 0.1 * v, 0); pluck(t, midi + 12, 0.035 * v, 0.3);
  }
  function scheduleKlang(sg, k, t) {
    const P = sg.plan, s = k % P.m, arr = P.arr(k), ch = P.chord(k), step = (P.sec(k + 1) - P.sec(k)) / rate;
    const root = 36 + ch[1], tones = ch[2] ? [0, 3, 7] : [0, 4, 7], beat = 4, waltz = P.m === 12, sway = sg.def.feel === 'wiegend';
    sg.stepDur = step;
    if (k < P.m) {
      // Einzähler im leeren Takt
      if (s % (sway ? 6 : beat) === 0) noise(t, 0.03, s === 0 ? 0.35 : 0.22, 'bandpass', s === 0 ? 2600 : 1900, [musicBus, [reverb, 0.2]], 9);
      return;
    }
    if (k >= P.total) {
      if (k === P.total) { bass(t, root, step * 10, 0.24, 500); pad(t, tones.map((q) => root + 24 + q), step * 12, 0.05); tones.concat(12).forEach((q, i) => bell(t + i * 0.05, root + 36 + q, 0.08, i * 0.2 - 0.3)); crash(t, 0.14); }
      return;
    }
    (P.notes.get(k) || []).forEach((n) => melody(n.kind, t, n.midi, n.len * step, n.tap));
    // Begleitung: Flächen bei jedem Akkord, Bass auf der Eins, Nachschläge, Schlagzeug nach Dichte
    if (P.fresh(k)) { pad(t, tones.map((q) => root + 24 + q), step * Math.min(16, 8), arr ? 0.024 : 0.04); if (arr === 3 && sg.def.arr.some((q) => q[0] + P.m === k)) crash(t, 0.2); }
    if (waltz && !sway) {
      if (s === 0) { bass(t, root, step * 3, 0.26, 500); if (arr >= 2) kick(t, 0.7); }
      if (s === 4 || s === 8) { tones.forEach((q, i) => pluck(t, root + 24 + q, 0.035, i * 0.4 - 0.4)); if (arr >= 2) hat(t, 0.1, s === 8 && arr === 3, 0.2); }
      if (arr === 3 && s === 8) snare(t, 0.2);
      return;
    }
    if (sway) {
      if (s === 0 || (s === 6 && arr >= 2)) bass(t, root + (s ? 7 : 0), step * 5, 0.22, 420);
      if (arr >= 1 && s % 2 === 0) pluck(t, root + 24 + [tones[0], tones[1], tones[2], 12, tones[2], tones[1]][s / 2], 0.036, s % 4 ? 0.5 : -0.5);
      if (arr >= 2) { if (s === 0) kick(t, 0.55); if (s === 6) snare(t, 0.16); if (arr === 3 && s % 2 === 0) hat(t, 0.05, false, 0.3); }
      return;
    }
    if (arr === 0) { if (s % 8 === 0) bass(t, root, step * 7, 0.2, 260); return; }
    if (s % 8 === 0) bass(t, root + (s === 8 && arr < 3 ? 7 : 0), step * 3, 0.25, 600);
    else if (arr === 3 && s % 2 === 0) bass(t, root + (s % 4 === 0 ? 0 : 12), step * 1.5, 0.2, 800);
    if (s % 8 === 4) tones.forEach((q, i) => pluck(t, root + 24 + q, 0.034, i * 0.4 - 0.4));
    if (arr === 1) { if (s === 0) kick(t, 0.6); if (s % 4 === 2) hat(t, 0.05, false, 0.3); return; }
    if (s % 4 === 0) kick(t, arr === 3 ? 0.9 : 0.75);
    if (s === 4 || s === 12) snare(t, arr === 3 ? 0.36 : 0.26);
    if (s % 2 === 0) hat(t, s % 4 === 2 ? 0.1 : 0.05, arr === 3 && s % 4 === 2, s % 4 ? 0.35 : -0.35);
    if (arr === 3) { pluck(t, root + 36 + [0, tones[1], 7, 12][s % 4], 0.018, s % 2 ? 0.8 : -0.8); }
  }
  function tickKlang(sg) {
    const now = ctx.currentTime, lag = Math.min(0.2, ctx.outputLatency || ctx.baseLatency || 0), when = (k) => sg.ref.c + (sg.plan.sec(k) - sg.ref.s) / rate - lag - userLag;
    // nach einer Lücke (Pause im Hintergrund) nicht alles auf einmal nachholen
    while (sg.step < sg.plan.end && when(sg.step) < now - 0.07) sg.step++;
    while (when(sg.step) < now + 0.15) {
      scheduleKlang(sg, sg.step, Math.max(now, when(sg.step)));
      sg.step++;
      if (sg.step >= sg.plan.end) {       // Musikbox und Editor: von vorne
        const len = sg.plan.sec(sg.plan.end) - sg.plan.sec(sg.plan.m);
        sg.ref = { c: sg.ref.c + len / rate, s: sg.ref.s }; sg.step = sg.plan.m;
        break;
      }
    }
  }
  /** Lied an die Spielzeit binden (Sekunden im Level). Nur Konzert-Lieder; kleine Abweichungen werden sanft ausgeglichen. */
  function sync(sim) {
    if (!song || !song.plan || !ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime, d = sim - (song.ref.s + (now - song.ref.c) * rate);
    if (Math.abs(d) > 0.3) {
      song.ref = { c: now, s: sim };
      let k = 0;
      while (k < song.plan.end && song.plan.sec(k) < sim + 0.02) k++;
      song.step = k;
    } else if (Math.abs(d) > 0.012) song.ref = { c: now, s: sim - d * 0.6 };
  }

  function tick() {
    if (!song || !ctx) return;
    if (song.plan) { tickKlang(song); return; }
    const now = ctx.currentTime;
    // Nach einer Pause im Hintergrund nicht alle verpassten Töne auf einmal spielen
    while (song.nextTime < now - 0.05) { song.step++; song.nextTime += song.stepDur; }
    const ahead = now + 0.15;
    while (song.nextTime < ahead) {
      scheduleStep(song, song.step, song.nextTime);
      if (song.def.bells) scheduleBells(song, song.step, song.nextTime);
      if (song.def.style === 'glut') scheduleGlut(song, song.step, song.nextTime);
      else if (song.def.style === 'chip') scheduleChip(song, song.step, song.nextTime);
      else if (song.def.style === 'uhr') scheduleUhr(song, song.step, song.nextTime);
      else if (song.def.style === 'meer') scheduleMeer(song, song.step, song.nextTime);
      else if (song.def.style === 'zirkus') scheduleZirkus(song, song.step, song.nextTime);
      else if (song.def.style === 'sternen') scheduleSternen(song, song.step, song.nextTime);
      song.step++;
      song.nextTime += song.stepDur;
    }
  }

  /** Song starten. def = Musik-Daten des Levels, energy = Schwierigkeit 1–4. */
  function playMusic(def, energy, volume) {
    stopMusic();
    if (!ensure()) return;
    unlock();
    const stepDur = 60 / def.bpm / 4 / rate;
    const start = ctx.currentTime + 0.06;
    song = {
      def, energy: energy || 1, step: 0, stepDur, nextTime: start, startTime: start,
      hept: heptatonic(def.scale), rhythm: (def.root + def.bpm) % RHYTHMS.length, noteCount: 0,
    };
    if (def.style === 'klang') { song.plan = klangPlan(def); song.ref = { c: ctx.currentTime, s: 0 }; }
    echoL.delayTime.setValueAtTime(stepDur * 3, ctx.currentTime);   // punktierte Achtel
    echoR.delayTime.setValueAtTime(stepDur * 4, ctx.currentTime);   // Viertel
    musicBus.gain.cancelScheduledValues(ctx.currentTime);
    musicBus.gain.setValueAtTime(MUSIC_LEVEL * (def.menu ? 1.5 : volume || 1), ctx.currentTime);
    duck.gain.cancelScheduledValues(ctx.currentTime);
    duck.gain.setValueAtTime(1, ctx.currentTime);
    tick();
    timer = setInterval(tick, 25);
  }

  /** Tempo der Musik (Zeitlupe beim Üben): 1 = normal. Läuft das Lied schon, geht es an derselben Stelle weiter. */
  let rate = 1;
  function setRate(r) {
    if (r === rate) return;
    const k = rate / r;
    rate = r;
    if (!song || !ctx) return;
    const now = ctx.currentTime;
    if (song.plan) { song.ref = { c: now, s: song.ref.s + (now - song.ref.c) * rate * k }; return; }
    song.stepDur *= k;
    song.nextTime = now + (song.nextTime - now) * k;
    song.startTime = now + (song.startTime - now) * k;
  }

  // Lied im Menü: das Original oder eines aus der Musikbox (dort etwas leiser)
  let menuSong = null, menuEnergy = 0;
  function setMenuSong(def, energy) { menuSong = def || null; menuEnergy = energy || 1; }
  const isMenuSong = () => !!song && song.def === (menuSong || MENU_SONG);
  function playMenuMusic() {
    if (isMenuSong()) return;
    if (menuSong) playMusic(menuSong, menuEnergy, 0.72); else playMusic(MENU_SONG, 0);
  }
  // Bild zur Musik (Musikbox): Frequenzen und Schwingung der laufenden Musik. Hängt nur zum Messen am Ausgang der Musik.
  let ear = null, earData = null;
  function spectrum() {
    if (!ctx || !song) return null;
    if (!ear) { ear = ctx.createAnalyser(); ear.fftSize = 1024; ear.smoothingTimeConstant = 0.72; musicBus.connect(ear); earData = { freq: new Uint8Array(ear.frequencyBinCount), wave: new Uint8Array(ear.fftSize) }; }
    ear.getByteFrequencyData(earData.freq); ear.getByteTimeDomainData(earData.wave);
    return earData;
  }
  /** Ein Durchgang des Lieds in Sekunden (bei Tempo 1): Konzert-Lieder ganz, sonst 24 Takte. */
  function songLength(def) { if (def.style !== 'klang') return 24 * 240 / def.bpm; const p = klangPlan(def); return p.sec(p.end) - p.sec(p.m); }
  /** So weit ist das laufende Lied (bei Tempo 1 gerechnet). */
  function songTime() { if (!song || !ctx) return 0; return song.plan ? song.ref.s + (ctx.currentTime - song.ref.c) * rate - song.plan.sec(song.plan.m) : (ctx.currentTime - song.startTime) * rate; }

  function stopMusic(fade) {
    if (timer) clearInterval(timer);
    timer = null;
    if (ctx && musicBus) {
      const now = ctx.currentTime;
      musicBus.gain.cancelScheduledValues(now);
      musicBus.gain.setValueAtTime(musicBus.gain.value, now);
      musicBus.gain.setTargetAtTime(0.0001, now, fade ? 0.15 : 0.02);
    }
    song = null;
  }

  /** Alles anhalten (Pause) und später genau an derselben Stelle weiterspielen. */
  function pauseAll() { if (ctx && ctx.state === 'running') ctx.suspend(); }
  function resumeAll() { if (ctx && ctx.state !== 'running') ctx.resume(); }

  /** 0..1 – wie weit wir im aktuellen Schlag sind (für pulsierende Grafik). */
  function beat() {
    if (!song || !ctx) return (performance.now() / 1000 * 2) % 1;
    if (song.plan) {
      const P = song.plan, sim = song.ref.s + (ctx.currentTime - song.ref.c) * rate;
      let k = Math.max(0, song.step - 12);
      while (k > 0 && P.sec(k) > sim) k = Math.max(0, k - 8);
      while (P.sec(k + 1) <= sim && k < P.end) k++;
      return Math.max(0, Math.min(0.999, ((k % 4) + Math.min(1, Math.max(0, (sim - P.sec(k)) / Math.max(0.01, P.sec(k + 1) - P.sec(k))))) / 4));
    }
    const beatDur = song.stepDur * 4;
    const t = ctx.currentTime - song.startTime;
    return t < 0 ? 0 : (t % beatDur) / beatDur;
  }

  // ---- Effekte ---------------------------------------------------------
  function blip(type, f0, f1, t, dur, vol) {
    const o = osc(type, f0, t);
    if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = env(t, 0.004, vol, 0, dur);
    o.connect(g); g.connect(sfxBus);
    o.start(t); o.stop(t + dur + 0.05);
  }
  function sfx(name) {
    if (!ctx || muted || ctx.state !== 'running') return;
    const t = ctx.currentTime;
    switch (name) {
      case 'die':
        noise(t, 0.5, 0.55, 'lowpass', 1800, [sfxBus]);
        blip('sawtooth', 260, 40, t, 0.45, 0.22);
        break;
      case 'orb':
        blip('sine', 700, 1400, t, 0.14, 0.22);
        blip('triangle', 1050, 2100, t + 0.02, 0.12, 0.08);
        break;
      case 'pad':
        blip('triangle', 280, 1000, t, 0.22, 0.3);
        break;
      case 'portal':
        blip('sine', 420, 1700, t, 0.35, 0.18);
        blip('sine', 630, 2400, t + 0.05, 0.3, 0.1);
        break;
      case 'coin':
        blip('square', 988, 0, t, 0.08, 0.1);
        blip('square', 1319, 0, t + 0.08, 0.3, 0.1);
        break;
      case 'checkpoint':
        blip('sine', 880, 0, t, 0.1, 0.14);
        blip('sine', 1320, 0, t + 0.07, 0.14, 0.1);
        break;
      case 'win':
        [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => blip('square', midiToHz(72 + n), 0, t + i * 0.08, 0.35, 0.07));
        noise(t + 0.56, 1.2, 0.18, 'highpass', 5000, [sfxBus]);
        break;
      case 'dash':
        noise(t, 0.28, 0.3, 'bandpass', 2400, [sfxBus], 1.2);
        blip('sawtooth', 300, 900, t, 0.22, 0.1);
        break;
      case 'splash':
        noise(t, 0.22, 0.2, 'bandpass', 900, [sfxBus], 0.9);
        blip('sine', 420, 150, t, 0.14, 0.1);
        break;
      case 'bubble':
        blip('sine', 260, 620, t, 0.12, 0.2); blip('sine', 420, 900, t + 0.06, 0.1, 0.12);
        break;
      case 'pop':
        blip('sine', 900, 240, t, 0.07, 0.24); noise(t, 0.03, 0.16, 'highpass', 2600, [sfxBus]);
        break;
      case 'lift':
        noise(t, 0.05, 0.16, 'bandpass', 1500, [sfxBus], 5);
        blip('triangle', 180, 330, t + 0.02, 0.16, 0.12);
        break;
      case 'switch':
        blip('square', 660, 0, t, 0.05, 0.1);
        blip('square', 990, 0, t + 0.06, 0.09, 0.1);
        break;
      case 'bosshit':
        noise(t, 0.16, 0.4, 'lowpass', 1400, [sfxBus]); blip('square', 220, 70, t, 0.2, 0.2); blip('sawtooth', 880, 220, t, 0.14, 0.1);
        break;
      case 'bossdown':
        noise(t, 1.1, 0.5, 'lowpass', 1200, [sfxBus]); blip('sawtooth', 320, 30, t, 0.9, 0.24);
        [0, 4, 7, 12, 16].forEach((n, i) => blip('square', midiToHz(67 + n), 0, t + 0.55 + i * 0.09, 0.32, 0.08));
        break;
      case 'star':
        [1320, 1760, 2640].forEach((f, i) => blip('sine', f, 0, t + i * 0.045, 0.16, 0.13));
        break;
      case 'starjump':
        blip('triangle', 520, 1900, t, 0.16, 0.24); blip('sine', 2100, 2800, t + 0.05, 0.12, 0.1);
        break;
      case 'key':
        [988, 1319, 1976].forEach((f, i) => blip('square', f, 0, t + i * 0.07, 0.12, 0.09));
        break;
      case 'bounce':
        blip('sine', 260, 420, t, 0.09, 0.16);
        break;
      case 'zero':
        blip('sine', 300, 900, t, 0.5, 0.16); blip('sine', 600, 1500, t + 0.05, 0.45, 0.07);
        break;
      case 'twin':
        blip('sine', 520, 1560, t, 0.3, 0.16);
        blip('sine', 1560, 520, t, 0.3, 0.12);
        break;
      case 'solo':
        blip('sine', 1200, 500, t, 0.25, 0.16);
        break;
      case 'boss':
        blip('sawtooth', 70, 160, t, 0.9, 0.3);
        blip('square', 104, 55, t + 0.15, 0.9, 0.14);
        noise(t, 0.9, 0.25, 'lowpass', 700, [sfxBus]);
        break;
      case 'hit':
        noise(t, 0.2, 0.45, 'lowpass', 2600, [sfxBus]);
        blip('square', 420, 110, t, 0.22, 0.2);
        break;
      case 'boom':
        noise(t, 1.1, 0.6, 'lowpass', 1400, [sfxBus]);
        blip('sawtooth', 190, 28, t, 1.0, 0.3);
        [0, 4, 7, 12].forEach((n, i) => blip('square', midiToHz(76 + n), 0, t + 0.35 + i * 0.09, 0.3, 0.06));
        break;
      case 'perfekt':
        blip('sine', 1760, 0, t, 0.05, 0.05); blip('sine', 2637, 0, t + 0.03, 0.09, 0.05);
        break;
      case 'click':
        blip('sine', 560, 0, t, 0.05, 0.12);
        break;
      default:
    }
  }

  /** Münzregen: jede Münze einer Serie klingt einen Schritt höher. */
  function coinNote(n) { if (!ctx || muted) return; const P = [0, 2, 4, 7, 9], k = Math.min(n - 1, 19), f = midiToHz(76 + Math.floor(k / 5) * 12 % 36 + P[k % 5]), t = ctx.currentTime; blip('sine', f, 0, t, 0.12, 0.2); blip('triangle', f * 2, 0, t + 0.02, 0.08, 0.07); }
  /** Lautstärke von Musik und Effekten, 0 bis 1 (Einstellungen). Leise Werte feiner: das Ohr hört nicht linear. */
  function setLevels(music, sfxs) {
    levels = [music * music, sfxs * sfxs];
    if (musicVol) { musicVol.gain.setTargetAtTime(levels[0], ctx.currentTime, 0.03); sfxVol.gain.setTargetAtTime(levels[1], ctx.currentTime, 0.03); }
  }
  /** Funk-Kopfhörer spielen verspätet: Konzert-Lieder um so viele Sekunden früher spielen. */
  function setLag(sec) { userLag = sec; }
  function setMuted(m) {
    muted = !!m;
    if (master) master.gain.setTargetAtTime(muted ? 0 : 0.85, ctx.currentTime, 0.02);
  }

  root.GameAudio = {
    MENU_SONG, unlock, playMusic, playMenuMusic, setMenuSong, isMenuSong, spectrum, songLength, songTime, setRate, sync, withTune, note, coinNote, setLevels, setLag,
    /** Stelle im Konzert-Lied in Sekunden (zum Vergleich mit der Spielzeit), sonst null. */
    position: () => (song && song.plan && ctx ? song.ref.s + (ctx.currentTime - song.ref.c) * rate : null),
    stopMusic, pauseAll, resumeAll, beat, sfx, setMuted,
    isMuted: () => muted,
    isPlaying: () => !!song,
  };
})(this);
