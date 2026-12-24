/*
 * Neon Hop – Kulissen und Sammelsachen der Fest-Level (nur Zeichnung, gehört zu js/scenery.js).
 * Hintergründe 15 Advent, 16 Silvester, 17 Fasnacht, 18 Ostern, 19 1. August, 20 Halloween; Böden 11 Pflaster, 12 Ziegeldach,
 * 13 Wiese, 14 Friedhof. v = Ansicht aus js/game.js (sceneView): W, H, ground, cam, TS, time, soft (weniger Effekte).
 */
(function (root) {
  'use strict';
  const TAU = Math.PI * 2;
  const wrap = (x, n) => ((x % n) + n) % n;
  /** Zufall, der für dieselbe Nummer immer gleich ist. */
  const rnd = (i, k) => { const s = Math.sin(i * 127.1 + (k || 0) * 311.7) * 43758.5453; return s - Math.floor(s); };
  /** Wiederholte Teile einer Ebene: draw(Nummer, x). speed = wie stark die Ebene mitzieht. */
  function tiles(v, width, speed, draw) {
    const o = v.cam * v.TS * speed;
    for (let k = Math.floor(o / width) - 1; k * width - o < v.W + width; k++) draw(k, k * width - o);
  }
  const poly = (c, pts) => { c.beginPath(); for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.fill(); };
  const disc = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
  function glow(c, x, y, r, col, a) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.save(); c.globalAlpha = a; c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore();
  }
  /** Leine mit Lichtern oder Fähnchen, von Pfosten zu Pfosten durchhängend. */
  function garland(c, v, y, speed, cols, pulse, flags) {
    tiles(v, 210, speed, (k, x) => {
      c.globalAlpha = 0.55; c.strokeStyle = '#120a26'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 105, y + 46, x + 210, y); c.stroke();
      for (let i = 0; i < 7; i++) {
        const t = (i + 0.5) / 7, px = x + 210 * t, py = y + 46 * 2 * t * (1 - t), col = cols[wrap(k * 7 + i, cols.length)], on = wrap(k * 7 + i + Math.floor(v.time * 2), 2) ? 0.95 : 0.55 + pulse * 0.4;
        c.globalAlpha = flags ? 0.85 : on; c.fillStyle = col;
        if (flags) poly(c, [px - 10, py, px + 10, py + 1, px + Math.sin(v.time * 3 + i + k) * 3, py + 22]);
        else { disc(c, px, py + 7, 6); if (!v.soft) glow(c, px, py + 7, 22, col, on * 0.35); }
      }
    });
    c.globalAlpha = 1;
  }
  const HUES = ['#ff5a6e', '#ffd84a', '#5dff9a', '#5ec8ff', '#ff8ae0'];

  // ----- 15 Advent: verschneites Dorf, Lichterkette, Schlitten vor dem Mond ----------------------------------------------
  function advent(c, v, colors, pulse) {
    const G = v.ground;
    c.save();
    // Mond mit Schlitten und zwei Rentieren
    const mx = v.W * 0.76 - wrap(v.cam * v.TS * 0.012, v.W * 1.5), X = mx < -120 ? mx + v.W * 1.5 : mx;
    c.globalAlpha = 0.9; c.fillStyle = '#fff6d8'; disc(c, X, G * 0.24, 46); glow(c, X, G * 0.24, 130, '#ffe9b0', 0.35);
    const q = wrap(v.time * 0.05, 1.6) - 0.3, sx = X - 160 + q * 320, sy = G * 0.24 + 6 - Math.sin(q * Math.PI) * 22;
    if (q > -0.2 && q < 1.2) {
      c.globalAlpha = 0.95; c.fillStyle = '#1a1030'; c.strokeStyle = '#1a1030'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(sx - 14, sy - 8); c.quadraticCurveTo(sx - 12, sy + 6, sx + 8, sy + 5); c.lineTo(sx + 11, sy - 3); c.lineTo(sx - 4, sy - 2); c.closePath(); c.fill(); disc(c, sx - 3, sy - 8, 5);
      [24, 42].forEach((d, i) => { const b = Math.sin(v.time * 9 + i * 2) * 2; c.beginPath(); c.ellipse(sx + d, sy - 1 + b, 7, 3.4, -0.15, 0, TAU); c.fill(); disc(c, sx + d + 8, sy - 6 + b, 2.6); c.beginPath(); c.moveTo(sx + d + 8, sy - 8 + b); c.lineTo(sx + d + 6, sy - 14 + b); c.moveTo(sx + d + 9, sy - 8 + b); c.lineTo(sx + d + 12, sy - 14 + b); c.moveTo(sx + d - 4, sy + b); c.lineTo(sx + d - 8, sy + 7 + b); c.moveTo(sx + d + 4, sy + b); c.lineTo(sx + d + 9, sy + 6 + b); c.stroke(); });
      c.beginPath(); c.moveTo(sx + 10, sy - 2); c.lineTo(sx + 50, sy - 2); c.stroke();
    }
    // ferne Hügel
    tiles(v, 420, 0.08, (k, x) => { c.globalAlpha = 0.35; c.fillStyle = '#c8dcff'; c.beginPath(); c.moveTo(x, G); c.quadraticCurveTo(x + 210, G - 130 - rnd(k) * 70, x + 420, G); c.fill(); });
    // Häuser mit Schneedächern und warmen Fenstern
    tiles(v, 170, 0.2, (k, x) => {
      const w = 92 + rnd(k) * 40, h = 64 + rnd(k, 1) * 58, r = 44 + rnd(k, 2) * 18, y = G - h;
      c.globalAlpha = 0.86; c.fillStyle = ['#3a2348', '#2a2a52', '#4a2438'][wrap(k, 3)]; c.fillRect(x + 20, y, w, h + 6);
      c.fillRect(x + 20 + w * 0.68, y - r * 0.9, 14, r);
      c.fillStyle = '#eef6ff'; poly(c, [x + 8, y + 4, x + 20 + w / 2, y - r, x + 32 + w, y + 4]); c.fillRect(x + 17 + w * 0.68, y - r * 0.9 - 5, 20, 7);
      c.globalAlpha = 0.24; c.fillStyle = '#5a78b0'; poly(c, [x + 20 + w / 2, y - r, x + 32 + w, y + 4, x + 20 + w / 2, y + 4]);
      // Rauch aus dem Kamin
      if (!v.soft) for (let i = 0; i < 3; i++) { const t = wrap(v.time * 0.25 + i / 3 + rnd(k, 5), 1); c.globalAlpha = 0.2 * (1 - t); c.fillStyle = '#ffffff'; disc(c, x + 27 + w * 0.68 + t * 22, y - r - t * 50, 5 + t * 9); }
      for (let i = 0; i < 2; i++) for (let j = 0; j < Math.floor(h / 42); j++) {
        const lit = rnd(k * 9 + i, j + 3) > 0.2; if (!lit) continue;
        const px = x + 32 + i * (w - 42), py = y + 16 + j * 38;
        c.globalAlpha = 0.75 + pulse * 0.2; c.fillStyle = '#ffd27a'; c.fillRect(px, py, 18, 20); c.globalAlpha = 0.6; c.fillStyle = '#3a2348'; c.fillRect(px + 8, py, 2, 20); c.fillRect(px, py + 9, 18, 2);
        if (!v.soft) glow(c, px + 9, py + 10, 34, '#ffb04a', 0.3);
      }
    });
    // Tannen mit Lichtern
    tiles(v, 260, 0.36, (k, x) => {
      const h = 110 + rnd(k, 7) * 50, px = x + 60 + rnd(k, 8) * 90;
      c.globalAlpha = 0.95; c.fillStyle = '#0f3a34';
      for (let i = 0; i < 3; i++) { const t = G - h * (0.34 + i * 0.33), w = h * (0.34 - i * 0.08); poly(c, [px - w, t + h * 0.34, px, t - h * 0.05, px + w, t + h * 0.34]); }
      c.fillStyle = '#eef6ff'; for (let i = 0; i < 3; i++) { const t = G - h * (0.34 + i * 0.33), w = h * (0.34 - i * 0.08) * 0.42; c.globalAlpha = 0.8; poly(c, [px - w, t + h * 0.11, px, t - h * 0.05, px + w, t + h * 0.11, px + w * 0.3, t + h * 0.07, px - w * 0.2, t + h * 0.12]); }
      for (let i = 0; i < 9; i++) { const yy = rnd(k * 5 + i, 2), xx = (rnd(k * 5 + i, 4) - 0.5) * h * 0.5 * (1 - yy * 0.75); c.globalAlpha = wrap(i + Math.floor(v.time * 2.2), 3) ? 0.95 : 0.35; c.fillStyle = HUES[i % 5]; disc(c, px + xx, G - 12 - yy * h * 0.85, 3.6); }
      c.globalAlpha = 0.7 + pulse * 0.3; c.fillStyle = '#ffe066'; star(c, px, G - h * 1.05, 9, 0); if (!v.soft) glow(c, px, G - h * 1.05, 34, '#ffe066', 0.5);
    });
    garland(c, v, 26, 0.5, HUES, pulse);
    c.restore();
  }
  function star(c, x, y, r, a) { c.beginPath(); for (let i = 0; i < 10; i++) { const w = a - Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(w) * q, y + Math.sin(w) * q); } c.closePath(); c.fill(); }

  // ----- 16 Silvester: Stadt am Wasser, Uhrturm kurz vor zwölf, Feuerwerk im Takt ---------------------------------------
  function burst(c, x, y, t, r, col, n) {
    const R = r * (1 - Math.pow(1 - Math.min(1, t * 1.4), 3)), a = t < 0.7 ? 1 : (1 - t) / 0.3;
    c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 2; c.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const w = i / n * TAU, q = i % 2 ? 1 : 0.68, px = x + Math.cos(w) * R * q, py = y + Math.sin(w) * R * q + t * t * 34;
      c.globalAlpha = a * 0.8; c.beginPath(); c.moveTo(x + Math.cos(w) * R * q * 0.6, y + Math.sin(w) * R * q * 0.6 + t * t * 20); c.lineTo(px, py); c.stroke();
      c.globalAlpha = a; disc(c, px, py, 2.6);
    }
  }
  function silvester(c, v, colors, pulse) {
    const G = v.ground, cols = ['#ffd84a', '#ff6fa8', '#5ee6ff', '#7dff9a', '#c89bff', '#ff8a3b'];
    c.save();
    // Feuerwerk: jede Rakete hat ihre eigene Uhr
    for (let i = 0; i < (v.soft ? 3 : 6); i++) {
      const p = 2.1 + rnd(i) * 1.4, n = Math.floor(v.time / p + i * 0.37), t = wrap(v.time / p + i * 0.37, 1);
      const x = v.W * (0.08 + rnd(n * 7 + i, 1) * 0.86), y = G * (0.14 + rnd(n * 7 + i, 2) * 0.34), col = cols[Math.floor(rnd(n * 7 + i, 3) * 6)], r = 60 + rnd(n * 7 + i, 4) * 60;
      if (t < 0.34) { const q = t / 0.34; c.globalAlpha = 0.8; c.strokeStyle = '#fff3c0'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x, G * 0.75 + (y - G * 0.75) * q); c.lineTo(x, G * 0.75 + (y - G * 0.75) * Math.max(0, q - 0.14)); c.stroke(); }
      else { const q = (t - 0.34) / 0.66; if (!v.soft) glow(c, x, y, r * 1.7, col, 0.4 * (1 - q)); burst(c, x, y, q, r, col, 18); }
    }
    // zwei Reihen Häuser
    [[0.1, 0.42, 120, 0.45], [0.2, 0.3, 96, 0.8]].forEach(([sp, top, w, a], row) => tiles(v, w, sp, (k, x) => {
      const h = G * top * (0.55 + rnd(k, row) * 0.75); c.globalAlpha = a; c.fillStyle = row ? '#160c34' : '#2a1a56'; c.fillRect(x, G - h, w * 0.86, h);
      if (rnd(k, 5 + row) > 0.55) poly(c, [x, G - h, x + w * 0.43, G - h - 26, x + w * 0.86, G - h]); else c.fillRect(x + 12, G - h - 14, 8, 14);
      for (let i = 0; i < 4; i++) for (let j = 0; j < Math.floor(h / 24); j++) if (rnd(k * 31 + i * 7 + j, row) > 0.5) { c.globalAlpha = a * 0.75; c.fillStyle = rnd(k + i, j) > 0.7 ? '#9adfff' : '#ffdf8a'; c.fillRect(x + 9 + i * w * 0.2, G - h + 10 + j * 24, 8, 11); }
    }));
    // Uhrturm: der grosse Zeiger wandert auf die Zwölf
    tiles(v, 1500, 0.26, (k, x0) => {
      const x = x0 + 560, h = G * 0.7, y = G - h, r = 40; c.globalAlpha = 0.95; c.fillStyle = '#24134a'; c.fillRect(x - 46, y, 92, h); poly(c, [x - 58, y, x, y - 74, x + 58, y]); c.fillStyle = '#ffd84a'; disc(c, x, y - 78, 5);
      c.fillStyle = '#fff6d8'; disc(c, x, y + 58, r); if (!v.soft) glow(c, x, y + 58, 90, '#ffe9a0', 0.3 + pulse * 0.25); c.strokeStyle = '#ffd84a'; c.lineWidth = 5; c.beginPath(); c.arc(x, y + 58, r, 0, TAU); c.stroke();
      c.strokeStyle = '#24134a'; c.lineCap = 'round'; for (let i = 0; i < 12; i++) { const w = i * TAU / 12; c.lineWidth = i % 3 ? 2 : 4; c.beginPath(); c.moveTo(x + Math.cos(w) * 31, y + 58 + Math.sin(w) * 31); c.lineTo(x + Math.cos(w) * 35, y + 58 + Math.sin(w) * 35); c.stroke(); }
      const left = v.left === undefined ? 0.2 : v.left, a = -Math.PI / 2 - left * TAU, b = -Math.PI / 2 - left * TAU / 12;
      c.lineWidth = 5; c.beginPath(); c.moveTo(x, y + 58); c.lineTo(x + Math.cos(b) * 19, y + 58 + Math.sin(b) * 19); c.stroke(); c.lineWidth = 3.5; c.beginPath(); c.moveTo(x, y + 58); c.lineTo(x + Math.cos(a) * 29, y + 58 + Math.sin(a) * 29); c.stroke();
    });
    // Luftschlangen
    if (!v.soft) tiles(v, 330, 0.44, (k, x) => { c.globalAlpha = 0.55; c.strokeStyle = cols[wrap(k, 6)]; c.lineWidth = 4; c.beginPath(); for (let i = 0; i <= 26; i++) c.lineTo(x + Math.sin(i * 0.7 + v.time * 1.4 + k) * (8 + i * 0.3), -4 + i * 6.5); c.stroke(); });
    c.restore();
  }

  // ----- 17 Fasnacht: Altstadt in der Nacht, grosse gemalte Laternen und Larven ziehen vorbei ---------------------------
  function larve(c, r, k, time) {
    const cols = [['#ffd8b0', '#ff5a3a', '#ffdc3a'], ['#f8e6d0', '#3ab0ff', '#ff4fa0'], ['#ffe0c0', '#7ade4a', '#b04aff']][wrap(k, 3)];
    c.fillStyle = cols[2]; for (let i = 0; i < 11; i++) { const a = Math.PI + (i - 0.5) / 10 * Math.PI, w = 1 + Math.sin(time * 4 + i) * 0.04; c.beginPath(); c.ellipse(Math.cos(a) * r * 0.95 * w, Math.sin(a) * r * 0.95 * w, r * 0.34, r * 0.24, a, 0, TAU); c.fill(); }
    c.fillStyle = cols[0]; c.beginPath(); c.ellipse(0, 0, r * 0.84, r, 0, 0, TAU); c.fill();
    c.fillStyle = '#ffffff'; [-1, 1].forEach((s) => { c.beginPath(); c.ellipse(s * r * 0.34, -r * 0.26, r * 0.24, r * 0.2, 0, 0, TAU); c.fill(); });
    c.fillStyle = '#1a1030'; [-1, 1].forEach((s) => disc(c, s * r * 0.34, -r * 0.24, r * 0.1));
    c.fillStyle = cols[1]; c.beginPath(); c.moveTo(-r * 0.16, -r * 0.2); c.quadraticCurveTo(r * 0.7, -r * 0.12, r * 0.5, r * 0.36); c.quadraticCurveTo(r * 0.1, r * 0.46, -r * 0.22, r * 0.24); c.closePath(); c.fill();
    c.fillStyle = '#a01a3a'; c.beginPath(); c.arc(0, r * 0.42, r * 0.36, 0.08 * Math.PI, 0.92 * Math.PI); c.closePath(); c.fill(); c.fillStyle = '#ffffff'; c.fillRect(-r * 0.2, r * 0.45, r * 0.16, r * 0.13); c.fillRect(r * 0.06, r * 0.45, r * 0.16, r * 0.13);
  }
  function fasnacht(c, v, colors, pulse) {
    const G = v.ground;
    c.save();
    // Münster-Türme im Hintergrund
    tiles(v, 900, 0.07, (k, x) => { c.globalAlpha = 0.4; c.fillStyle = '#2a1446'; [120, 190].forEach((d) => { c.fillRect(x + d, G - 250, 44, 250); poly(c, [x + d - 4, G - 250, x + d + 22, G - 350, x + d + 48, G - 250]); }); c.fillRect(x + 90, G - 130, 230, 130); });
    // Altstadt: schmale Häuser mit Riegeln und Läden
    tiles(v, 108, 0.2, (k, x) => {
      const h = 120 + rnd(k) * 90, y = G - h, w = 100; c.globalAlpha = 0.85; c.fillStyle = ['#4a2a4a', '#2f3a5a', '#5a3a36', '#33485a'][wrap(k, 4)]; c.fillRect(x, y, w, h); c.fillStyle = '#241030';
      if (wrap(k, 3)) poly(c, [x - 5, y, x + w / 2, y - 46, x + w + 5, y]); else poly(c, [x - 5, y, x + 12, y - 26, x + w - 12, y - 26, x + w + 5, y]);
      c.globalAlpha = 0.35; c.strokeStyle = '#e8c8a0'; c.lineWidth = 3; if (wrap(k, 2)) { c.beginPath(); c.moveTo(x, y + 38); c.lineTo(x + w, y + 38); c.moveTo(x + 10, y); c.lineTo(x + 36, y + 38); c.moveTo(x + w - 10, y); c.lineTo(x + w - 36, y + 38); c.stroke(); }
      for (let i = 0; i < 3; i++) for (let j = 0; j < Math.floor(h / 48); j++) { const on = rnd(k * 13 + i, j) > 0.55; c.globalAlpha = on ? 0.8 : 0.4; c.fillStyle = on ? '#ffd88a' : '#160a26'; c.fillRect(x + 12 + i * 30, y + 14 + j * 46, 16, 22); c.globalAlpha = 0.6; c.fillStyle = ['#c0403a', '#3a8a5a', '#3a6ac0'][wrap(k + 1, 3)]; c.fillRect(x + 7 + i * 30, y + 14 + j * 46, 4, 22); c.fillRect(x + 29 + i * 30, y + 14 + j * 46, 4, 22); }
    });
    // Zug: grosse Laternen (von innen beleuchtet) und Larven auf Stecken
    tiles(v, 300, 0.4, (k, x) => {
      const sw = v.soft ? 0 : Math.sin(v.time * 2.4 + k * 1.7) * 0.05, bob = Math.abs(Math.sin(v.time * 2.4 + k)) * 6;
      c.save(); c.translate(x + 90, G - bob); c.rotate(sw);
      c.globalAlpha = 0.9; c.fillStyle = '#1a0e2a'; c.fillRect(-4, -70, 8, 70);
      const lc = [['#ff6a3a', '#ffe07a'], ['#3ab0ff', '#d8f6ff'], ['#ff5ab0', '#ffe0f4'], ['#6ade5a', '#f6ffc0']][wrap(k, 4)], g = c.createLinearGradient(0, -210, 0, -70); g.addColorStop(0, lc[1]); g.addColorStop(1, lc[0]);
      if (!v.soft) glow(c, 0, -140, 130, lc[0], 0.45 + pulse * 0.2);
      c.globalAlpha = 0.95; c.fillStyle = g; poly(c, [-50, -200, 50, -200, 40, -72, -40, -72]); c.fillStyle = lc[1]; poly(c, [-56, -200, 0, -232, 56, -200]);
      c.strokeStyle = '#1a0e2a'; c.lineWidth = 4; c.strokeRect(-44, -196, 88, 120); c.save(); c.translate(0, -136); larve(c, 34, k, v.time); c.restore();
      c.restore();
      c.save(); c.translate(x + 226, G - 88 - Math.abs(Math.sin(v.time * 2.4 + k + 1.2)) * 9); c.globalAlpha = 0.9; c.fillStyle = '#1a0e2a'; c.fillRect(-3, 20, 6, 80); larve(c, 28, k + 1, v.time); c.restore();
    });
    garland(c, v, 20, 0.52, HUES, pulse, true);
    c.restore();
  }

  // ----- 18 Ostern: Hügel, Blumen, grosse bemalte Eier, Hasenohren, Schmetterlinge --------------------------------------
  const EGGS = [['#ff8ab0', '#fff0a0', '#ffffff'], ['#7ac8ff', '#ffffff', '#ffe066'], ['#ffd45a', '#ff7a5a', '#ffffff'], ['#a88aff', '#d8ffb0', '#ffffff'], ['#7ade9a', '#ffffff', '#ff8ae0']];
  function egg(c, r, k) {
    const q = EGGS[wrap(k, 5)];
    c.save(); c.beginPath(); c.moveTo(0, -r * 1.25); c.bezierCurveTo(r * 0.75, -r * 1.2, r * 1.05, -r * 0.1, r * 0.98, r * 0.25); c.bezierCurveTo(r * 0.9, r * 1.05, -r * 0.9, r * 1.05, -r * 0.98, r * 0.25); c.bezierCurveTo(-r * 1.05, -r * 0.1, -r * 0.75, -r * 1.2, 0, -r * 1.25); c.closePath();
    c.fillStyle = q[0]; c.fill(); c.clip();
    c.strokeStyle = q[1]; c.lineWidth = r * 0.2; c.beginPath(); for (let i = -6; i <= 6; i++) c.lineTo(i * r * 0.2, -r * 0.35 + (i % 2 ? r * 0.16 : -r * 0.1)); c.stroke();
    c.fillStyle = q[2]; for (let i = -3; i <= 3; i++) disc(c, i * r * 0.36, r * 0.12, r * 0.12); c.fillStyle = q[1]; c.fillRect(-r, r * 0.38, r * 2, r * 0.17);
    c.globalAlpha *= 0.35; c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(-r * 0.4, -r * 0.55, r * 0.16, r * 0.34, 0.45, 0, TAU); c.fill();
    c.restore();
  }
  function ostern(c, v, colors, pulse) {
    const G = v.ground;
    c.save();
    c.globalAlpha = 0.95; c.fillStyle = '#fff6c0'; disc(c, v.W * 0.84, G * 0.2, 34); glow(c, v.W * 0.84, G * 0.2, 150, '#ffe9a0', 0.4 + pulse * 0.15);
    tiles(v, 340, 0.05, (k, x) => { const y = G * (0.16 + rnd(k) * 0.22), s = 0.7 + rnd(k, 1) * 0.6; c.globalAlpha = 0.85; c.fillStyle = '#ffffff'; [[0, 0, 26], [28, -10, 32], [62, -2, 25], [30, 8, 28]].forEach((q) => disc(c, x + 80 + q[0] * s, y + q[1] * s, q[2] * s)); });
    [[0.1, 170, '#8ad07a', 520], [0.2, 110, '#62b45a', 400]].forEach(([sp, h, col, w], r) => tiles(v, w, sp, (k, x) => {
      const q = h * (0.75 + rnd(k, r) * 0.5); c.globalAlpha = 1; c.fillStyle = col; c.beginPath(); c.moveTo(x - 30, G + 4); c.quadraticCurveTo(x + w / 2, G - q * 1.7, x + w + 30, G + 4); c.fill();
      // grosse Eier liegen auf den Hügeln, dahinter gucken Hasen hervor
      const ex = x + w * 0.5 + (rnd(k, r + 4) - 0.5) * 60, ey = G - q * 0.85;
      if (wrap(k, 2) === r) { const up = v.soft ? 0.7 : 0.5 + 0.5 * Math.sin(v.time * 1.3 + k * 2.1); c.fillStyle = '#f6ece4'; [-1, 1].forEach((s) => { c.save(); c.translate(ex + 30 + s * 9, ey + 24 - up * 30); c.rotate(s * 0.14); c.beginPath(); c.ellipse(0, -22, 7, 24, 0, 0, TAU); c.fill(); c.fillStyle = '#ffb0c8'; c.beginPath(); c.ellipse(0, -20, 3.4, 17, 0, 0, TAU); c.fill(); c.fillStyle = '#f6ece4'; c.restore(); }); disc(c, ex + 30, ey + 24 - up * 30, 19); c.fillStyle = '#3a2434'; disc(c, ex + 23, ey + 20 - up * 30, 2.6); disc(c, ex + 37, ey + 20 - up * 30, 2.6); c.fillStyle = col; c.beginPath(); c.ellipse(ex + 30, ey + 48, 46, 24, 0, 0, TAU); c.fill(); }
      c.save(); c.translate(ex - 40, ey + 8); c.rotate((rnd(k, 9) - 0.5) * 0.5); egg(c, 24 + r * 12, k + r); c.restore();
      c.fillStyle = col; c.beginPath(); c.ellipse(ex - 40, ey + 40 + r * 10, 60, 18, 0, 0, TAU); c.fill();
    }));
    // Blumen vorne
    tiles(v, 74, 0.42, (k, x) => { const h = 26 + rnd(k) * 34, px = x + rnd(k, 1) * 40, sw = Math.sin(v.time * 1.6 + k) * 3; c.globalAlpha = 0.95; c.strokeStyle = '#2f8a3a'; c.lineWidth = 3; c.beginPath(); c.moveTo(px, G); c.quadraticCurveTo(px, G - h / 2, px + sw, G - h); c.stroke(); c.fillStyle = ['#ff6a8a', '#ffd84a', '#ffffff', '#c89bff'][wrap(k, 4)];
      if (wrap(k, 2)) { for (let i = 0; i < 6; i++) { const a = i * TAU / 6; disc(c, px + sw + Math.cos(a) * 6, G - h + Math.sin(a) * 6, 4.6); } c.fillStyle = '#ffb02a'; disc(c, px + sw, G - h, 4); } else { c.beginPath(); c.moveTo(px + sw - 9, G - h - 9); c.lineTo(px + sw - 4, G - h - 3); c.lineTo(px + sw, G - h - 11); c.lineTo(px + sw + 4, G - h - 3); c.lineTo(px + sw + 9, G - h - 9); c.quadraticCurveTo(px + sw + 9, G - h + 7, px + sw, G - h + 7); c.quadraticCurveTo(px + sw - 9, G - h + 7, px + sw - 9, G - h - 9); c.fill(); } });
    // Schmetterlinge
    if (!v.soft) for (let i = 0; i < 6; i++) { const x = wrap(i * 230 - v.cam * v.TS * 0.3 + Math.sin(v.time * 0.7 + i) * 60, v.W + 60) - 30, y = G * (0.4 + 0.3 * rnd(i, 3)) + Math.sin(v.time * 1.7 + i * 2) * 26, f = Math.abs(Math.sin(v.time * 9 + i)); c.globalAlpha = 0.9; c.fillStyle = HUES[i % 5]; [-1, 1].forEach((s) => { c.beginPath(); c.ellipse(x + s * 6 * f, y - 3, 7 * f + 1, 7, s * 0.4, 0, TAU); c.fill(); c.beginPath(); c.ellipse(x + s * 5 * f, y + 5, 5 * f + 1, 5, 0, 0, TAU); c.fill(); }); c.fillStyle = '#3a2434'; c.fillRect(x - 1, y - 7, 2, 15); }
    c.restore();
  }

  // ----- 19 1. August: See, Alpen mit Höhenfeuern, Lampions, Schiff -----------------------------------------------------
  function lampion(c, r, k, time) {
    const cols = [['#e0202a', '#ffffff'], ['#ffb02a', '#ffe9a0'], ['#ffffff', '#e0202a'], ['#ff6a3a', '#ffd84a']][wrap(k, 4)], fl = 0.85 + 0.15 * Math.sin(time * 9 + k);
    c.fillStyle = '#2a1a1a'; c.fillRect(-r * 0.4, -r * 1.05, r * 0.8, r * 0.2); c.fillRect(-r * 0.4, r * 0.85, r * 0.8, r * 0.2);
    c.fillStyle = cols[0]; c.beginPath(); c.ellipse(0, 0, r * 0.95, r * 0.95, 0, 0, TAU); c.fill();
    c.save(); c.globalAlpha *= 0.3 * fl; c.fillStyle = '#fff6b0'; c.beginPath(); c.ellipse(0, 0, r * 0.5, r * 0.62, 0, 0, TAU); c.fill(); c.restore();
    if (wrap(k, 4) === 0) { c.fillStyle = cols[1]; c.fillRect(-r * 0.15, -r * 0.5, r * 0.3, r); c.fillRect(-r * 0.5, -r * 0.15, r, r * 0.3); }
    else { c.strokeStyle = cols[1]; c.lineWidth = r * 0.1; [0.35, 0.72].forEach((q) => { c.beginPath(); c.ellipse(0, 0, r * 0.95 * q, r * 0.95, 0, 0, TAU); c.stroke(); }); }
  }
  function august(c, v, colors, pulse) {
    const G = v.ground, lake = G * 0.8;
    c.save();
    // Alpen in zwei Reihen, auf den Gipfeln brennen Feuer
    [[0.05, 360, 0.62, '#2a2450', '#f0e6ff'], [0.1, 300, 0.42, '#1a1c3e', '']].forEach(([sp, w, h, col, snow], r) => tiles(v, w, sp, (k, x) => {
      const H = G * h * (0.75 + rnd(k, r) * 0.4), top = lake - H + 20, m = x + w * (0.4 + rnd(k, r + 2) * 0.2); c.globalAlpha = 1; c.fillStyle = col; poly(c, [x - 60, lake + 2, m, top, x + w + 60, lake + 2]);
      if (snow) { c.globalAlpha = 0.75; c.fillStyle = snow; poly(c, [m - H * 0.17, top + H * 0.2, m, top, m + H * 0.19, top + H * 0.2, m + H * 0.09, top + H * 0.15, m + 2, top + H * 0.24, m - H * 0.08, top + H * 0.14]); }
      else { const f = 1 + Math.sin(v.time * 11 + k * 3) * 0.15; if (!v.soft) glow(c, m, top - 6, 60, '#ff7a1f', 0.75 + pulse * 0.2); c.globalAlpha = 1; c.fillStyle = '#ff7a1f'; c.beginPath(); c.moveTo(m - 9, top + 4); c.quadraticCurveTo(m - 9, top - 12 * f, m, top - 24 * f); c.quadraticCurveTo(m + 9, top - 12 * f, m + 9, top + 4); c.fill(); c.fillStyle = '#ffe066'; c.beginPath(); c.moveTo(m - 5, top + 4); c.quadraticCurveTo(m - 4, top - 6 * f, m, top - 13 * f); c.quadraticCurveTo(m + 4, top - 6 * f, m + 5, top + 4); c.fill(); }
    }));
    // ein paar Raketen
    for (let i = 0; i < (v.soft ? 1 : 3); i++) { const p = 3 + i * 0.7, n = Math.floor(v.time / p + i * 0.3), t = wrap(v.time / p + i * 0.3, 1), x = v.W * (0.15 + rnd(n, i) * 0.7), y = G * (0.12 + rnd(n, i + 5) * 0.16), col = ['#ff5a4a', '#ffffff', '#ffd84a'][i]; if (t > 0.3) burst(c, x, y, (t - 0.3) / 0.7, 58, col, 16); }
    // See mit Spiegelung
    const g = c.createLinearGradient(0, lake, 0, G); g.addColorStop(0, '#c0503e'); g.addColorStop(1, '#1a2458'); c.globalAlpha = 1; c.fillStyle = g; c.fillRect(0, lake, v.W, G - lake + 1);
    c.strokeStyle = '#ffd0a0'; c.lineWidth = 2; for (let i = 0; i < 22; i++) { const x = wrap(rnd(i) * 1400 - v.cam * v.TS * 0.12, v.W + 80) - 40, y = lake + 8 + rnd(i, 1) * (G - lake - 12); c.globalAlpha = 0.25 + 0.25 * Math.sin(v.time * 2 + i); c.beginPath(); c.moveTo(x, y); c.lineTo(x + 24 + rnd(i, 2) * 30, y); c.stroke(); }
    // Dampfschiff
    tiles(v, 1300, 0.17, (k, x0) => { const x = x0 + 500, y = lake + 26 + Math.sin(v.time * 1.1) * 2; c.globalAlpha = 1; c.fillStyle = '#ffffff'; poly(c, [x - 90, y - 10, x + 100, y - 10, x + 82, y + 14, x - 76, y + 14]); c.fillRect(x - 56, y - 30, 112, 20); c.fillStyle = '#d0202a'; c.fillRect(x - 6, y - 62, 17, 32); c.fillStyle = '#1a1c3e'; c.fillRect(x - 6, y - 62, 17, 7); for (let i = 0; i < 6; i++) { c.fillStyle = '#ffd87a'; c.fillRect(x - 48 + i * 18, y - 25, 10, 9); } c.fillStyle = '#d0202a'; c.fillRect(x - 88, y - 36, 24, 20); c.fillStyle = '#ffffff'; c.fillRect(x - 78, y - 33, 4, 14); c.fillRect(x - 83, y - 28, 14, 4); if (!v.soft) for (let i = 0; i < 4; i++) { const t = wrap(v.time * 0.3 + i / 4, 1); c.globalAlpha = 0.3 * (1 - t); c.fillStyle = '#ffffff'; disc(c, x + 2 - t * 60, y - 66 - t * 40, 6 + t * 14); } });
    // Lampions an der Schnur
    tiles(v, 240, 0.46, (k, x) => { c.globalAlpha = 0.6; c.strokeStyle = '#120a26'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, 18); c.quadraticCurveTo(x + 120, 70, x + 240, 18); c.stroke(); for (let i = 0; i < 3; i++) { const t = (i + 0.5) / 3, px = x + 240 * t, py = 18 + 104 * t * (1 - t); if (!v.soft) glow(c, px, py + 20, 46, '#ffb04a', 0.4 + pulse * 0.2); c.save(); c.globalAlpha = 0.97; c.translate(px, py + 20); c.rotate(Math.sin(v.time * 1.4 + k + i) * 0.09); lampion(c, 15, k * 3 + i, v.time); c.restore(); } });
    c.restore();
  }

  // ----- 20 Halloween: Mond, Spukschloss, kahle Bäume, Grabsteine, Fledermäuse, Kürbisse --------------------------------
  function pumpkin(c, r, k, pulse) {
    c.fillStyle = '#d8641a'; [-0.62, 0.62, -0.3, 0.3, 0].forEach((d) => { c.beginPath(); c.ellipse(d * r, 0, r * 0.5, r * 0.78, 0, 0, TAU); c.fill(); }); c.fillStyle = '#3a7a2a'; c.fillRect(-r * 0.1, -r * 1.05, r * 0.2, r * 0.36);
    c.fillStyle = pulse === undefined ? '#ffe066' : 'rgba(255,224,102,' + (0.7 + pulse * 0.3) + ')';
    poly(c, [-r * 0.52, -r * 0.12, -r * 0.3, -r * 0.46, -r * 0.1, -r * 0.12]); poly(c, [r * 0.52, -r * 0.12, r * 0.3, -r * 0.46, r * 0.1, -r * 0.12]);
    c.beginPath(); c.moveTo(-r * 0.62, r * 0.12); if (wrap(k, 2)) { c.lineTo(-r * 0.3, r * 0.26); c.lineTo(-r * 0.12, r * 0.12); c.lineTo(r * 0.12, r * 0.28); c.lineTo(r * 0.3, r * 0.12); } c.lineTo(r * 0.62, r * 0.12); c.quadraticCurveTo(0, r * 0.82, -r * 0.62, r * 0.12); c.fill();
  }
  function halloween(c, v, colors, pulse) {
    const G = v.ground;
    c.save();
    const mx = v.W * 0.3; c.globalAlpha = 0.95; c.fillStyle = '#ffd88a'; disc(c, mx, G * 0.3, 74); c.globalAlpha = 0.16; c.fillStyle = '#c07a2a'; disc(c, mx - 24, G * 0.27, 15); disc(c, mx + 26, G * 0.36, 20); disc(c, mx + 12, G * 0.2, 9); glow(c, mx, G * 0.3, 210, '#ffb04a', 0.3);
    // Spukschloss auf dem Hügel
    tiles(v, 1100, 0.09, (k, x0) => {
      const x = x0 + 640; c.globalAlpha = 0.9; c.fillStyle = '#1a0a2a'; c.beginPath(); c.moveTo(x - 260, G); c.quadraticCurveTo(x, G - 210, x + 280, G); c.fill();
      [[-70, 90, 34], [-24, 140, 48], [40, 104, 36]].forEach(([d, h, w]) => { c.fillRect(x + d, G - 100 - h, w, h + 20); poly(c, [x + d - 8, G - 100 - h, x + d + w / 2, G - 150 - h, x + d + w + 8, G - 100 - h]); });
      [[-60, 160], [-8, 215], [-8, 180], [52, 172]].forEach(([d, h], i) => { c.globalAlpha = 0.5 + 0.5 * Math.max(0, Math.sin(v.time * 1.1 + i * 2)); c.fillStyle = '#ffcf5a'; c.beginPath(); c.arc(x + d + 8, G - h, 6, Math.PI, 0); c.lineTo(x + d + 14, G - h + 12); c.lineTo(x + d + 2, G - h + 12); c.fill(); });
    });
    // kahle Bäume
    tiles(v, 310, 0.22, (k, x) => { const px = x + 90 + rnd(k) * 90, h = 130 + rnd(k, 1) * 80; c.globalAlpha = 0.9; c.strokeStyle = '#12061e'; c.lineCap = 'round'; const limb = (x0, y0, a, l, w, n) => { const x1 = x0 + Math.cos(a) * l, y1 = y0 + Math.sin(a) * l; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); if (n > 0) { limb(x1, y1, a - 0.45 - rnd(k + n, 3) * 0.4, l * 0.7, w * 0.62, n - 1); limb(x1, y1, a + 0.4 + rnd(k + n, 4) * 0.4, l * 0.66, w * 0.62, n - 1); } }; limb(px, G + 2, -Math.PI / 2 + (rnd(k, 2) - 0.5) * 0.24, h * 0.42, 13, v.soft ? 2 : 3); });
    // Fledermäuse
    for (let i = 0; i < (v.soft ? 3 : 7); i++) { const x = wrap(i * 190 + v.time * (26 + i * 5) - v.cam * v.TS * 0.2, v.W + 100) - 50, y = G * (0.14 + rnd(i) * 0.4) + Math.sin(v.time * 2 + i * 1.7) * 16, f = Math.sin(v.time * 12 + i) * 8, s = 0.7 + rnd(i, 2) * 0.7; c.save(); c.translate(x, y); c.scale(s, s); c.globalAlpha = 0.95; c.fillStyle = '#0c0418'; c.beginPath(); c.moveTo(0, 5); c.quadraticCurveTo(-10, -2, -26, -f); c.quadraticCurveTo(-20, 5 - f * 0.4, -14, 6); c.quadraticCurveTo(-7, 6, 0, 12); c.quadraticCurveTo(7, 6, 14, 6); c.quadraticCurveTo(20, 5 - f * 0.4, 26, -f); c.quadraticCurveTo(10, -2, 0, 5); c.fill(); disc(c, 0, 3, 5); poly(c, [-5, 1, -4, -7, 0, -1]); poly(c, [5, 1, 4, -7, 0, -1]); c.restore(); }
    // Grabsteine und Kürbisse
    tiles(v, 230, 0.4, (k, x) => {
      c.globalAlpha = 0.95; const px = x + 40; c.save(); c.translate(px, G); c.rotate((rnd(k) - 0.5) * 0.24); c.fillStyle = '#3a2c4e'; if (wrap(k, 3)) { c.beginPath(); c.moveTo(-24, 4); c.lineTo(-24, -44); c.arc(0, -44, 24, Math.PI, 0); c.lineTo(24, 4); c.fill(); c.fillStyle = '#5c4a74'; c.fillRect(-12, -46, 24, 4); c.fillRect(-8, -36, 16, 4); } else { c.fillRect(-7, -76, 14, 80); c.fillRect(-26, -58, 52, 13); } c.restore();
      c.save(); c.translate(x + 150, G - 20); if (!v.soft) glow(c, 0, 0, 62, '#ff9a2b', 0.4 + pulse * 0.3); c.globalAlpha = 1; pumpkin(c, 26, k, pulse); c.restore();
    });
    // Nebel
    if (!v.soft) for (let i = 0; i < 5; i++) { const x = wrap(i * 330 + v.time * 14 - v.cam * v.TS * 0.5, v.W + 500) - 250, g = c.createRadialGradient(x, G - 6, 0, x, G - 6, 240); g.addColorStop(0, 'rgba(210,180,255,0.30)'); g.addColorStop(1, 'rgba(210,180,255,0)'); c.globalAlpha = 1; c.fillStyle = g; c.save(); c.translate(0, G - 6); c.scale(1, 0.24); c.translate(0, -(G - 6)); c.fillRect(x - 240, G - 246, 480, 480); c.restore(); }
    c.restore();
  }

  // ----- Böden ------------------------------------------------------------------------------------------------------------
  function strip(c, v, top, bottom) { const g = c.createLinearGradient(0, v.ground, 0, v.H); g.addColorStop(0, top); g.addColorStop(1, bottom); c.fillStyle = g; c.fillRect(0, v.ground, v.W, v.H - v.ground); }
  function cobbles(c, v) {         // 11 Pflaster
    c.save(); strip(c, v, '#4a3a5c', '#1a1026');
    for (let r = 0; r < Math.ceil((v.H - v.ground) / 24); r++) tiles(v, 44, 1, (k, x) => { const s = rnd(k * 3, r); c.globalAlpha = 0.9 - r * 0.16; c.fillStyle = s > 0.66 ? '#6a5a80' : s > 0.33 ? '#5a4a70' : '#7a6a8c'; c.beginPath(); c.roundRect ? c.roundRect(x + (r % 2) * 22 + 2, v.ground + 5 + r * 24, 40, 20, 7) : c.rect(x + (r % 2) * 22 + 2, v.ground + 5 + r * 24, 40, 20); c.fill(); });
    c.globalAlpha = 1; c.fillStyle = '#c8b8e0'; c.fillRect(0, v.ground - 1, v.W, 3); c.restore();
  }
  function roof(c, v, colors) {    // 12 Ziegeldach
    c.save(); strip(c, v, '#7a2e3c', '#2a0e22');
    for (let r = 0; r < Math.ceil((v.H - v.ground) / 20); r++) tiles(v, 32, 1, (k, x) => { c.globalAlpha = 0.85 - r * 0.13; const px = x + (r % 2) * 16, py = v.ground + r * 20; c.fillStyle = rnd(k, r) > 0.5 ? '#9a3e48' : '#8a3442'; c.beginPath(); c.moveTo(px + 1, py); c.lineTo(px + 31, py); c.lineTo(px + 31, py + 9); c.arc(px + 16, py + 9, 15, 0, Math.PI); c.closePath(); c.fill(); });
    c.globalAlpha = 1; c.fillStyle = colors.accent; c.fillRect(0, v.ground - 1, v.W, 3); c.restore();
  }
  function meadow(c, v) {          // 13 Wiese
    c.save(); strip(c, v, '#4aa03e', '#1c4a24');
    tiles(v, 26, 1, (k, x) => { const h = 7 + rnd(k) * 8, sw = Math.sin(v.time * 1.8 + k * 0.7) * 2; c.globalAlpha = 1; c.fillStyle = rnd(k, 1) > 0.5 ? '#6cc85a' : '#58b44a'; for (let i = 0; i < 3; i++) poly(c, [x + i * 8, v.ground + 3, x + i * 8 + 3 + sw, v.ground - h + i * 2, x + i * 8 + 6, v.ground + 3]); if (rnd(k, 2) > 0.78) { c.fillStyle = ['#ffffff', '#ffe066', '#ff9ac0'][wrap(k, 3)]; disc(c, x + 12, v.ground + 18 + rnd(k, 3) * 26, 3.6); } });
    c.globalAlpha = 0.9; c.fillStyle = '#a8f08a'; c.fillRect(0, v.ground - 1, v.W, 3); c.restore();
  }
  function graves(c, v) {          // 14 Friedhof
    c.save(); strip(c, v, '#2e1c3a', '#0c0414');
    tiles(v, 90, 1, (k, x) => { c.globalAlpha = 0.8; const y = v.ground + 20 + rnd(k) * 34; if (rnd(k, 1) > 0.6) { c.strokeStyle = '#d8ccb8'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + 20, y); c.lineTo(x + 46, y + 7); c.stroke(); c.fillStyle = '#d8ccb8'; [[18, -3], [16, 3], [49, 4], [47, 11]].forEach((q) => disc(c, x + q[0], y + q[1], 4)); } else { c.fillStyle = '#4a3458'; disc(c, x + 40, y, 5 + rnd(k, 2) * 7); disc(c, x + 62, y + 12, 4); } });
    tiles(v, 34, 1, (k, x) => { c.globalAlpha = 1; c.fillStyle = '#4c3a5e'; const h = 5 + rnd(k) * 9; poly(c, [x, v.ground + 3, x + 4 - rnd(k, 1) * 5, v.ground - h, x + 7, v.ground + 3]); poly(c, [x + 9, v.ground + 3, x + 15, v.ground - h * 0.7, x + 15, v.ground + 3]); });
    c.globalAlpha = 1; c.fillStyle = '#b48ad8'; c.fillRect(0, v.ground - 1, v.W, 3); c.restore();
  }

  // ----- Sammelsachen (Mitte 0,0; r = halbe Grösse) -----------------------------------------------------------------------
  function loot(c, kind, r, k, time) {
    c.lineJoin = 'round'; c.lineCap = 'round';
    if (kind === 'paeckli') {
      const q = [['#e0314f', '#ffe066'], ['#2f9e5a', '#ffffff'], ['#3a7ae0', '#ffd84a'], ['#b04ad8', '#d8ffb0']][wrap(k, 4)];
      c.fillStyle = q[0]; c.strokeStyle = '#1d1442'; c.lineWidth = r * 0.14; c.beginPath(); c.rect(-r * 0.8, -r * 0.5, r * 1.6, r * 1.3); c.fill(); c.stroke(); c.fillStyle = q[1]; c.fillRect(-r * 0.16, -r * 0.5, r * 0.32, r * 1.3); c.fillRect(-r * 0.8, -r * 0.02, r * 1.6, r * 0.28);
      c.strokeStyle = q[1]; c.lineWidth = r * 0.2; [-1, 1].forEach((s) => { c.beginPath(); c.ellipse(s * r * 0.32, -r * 0.74, r * 0.3, r * 0.2, s * 0.5, 0, TAU); c.stroke(); });
    } else if (kind === 'klee') {
      c.strokeStyle = '#1f7a34'; c.lineWidth = r * 0.18; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(r * 0.1, r * 0.6, r * 0.45, r * 0.95); c.stroke();
      for (let i = 0; i < 4; i++) { c.save(); c.rotate(i * Math.PI / 2 + 0.785); c.fillStyle = '#3fd06a'; c.strokeStyle = '#17602a'; c.lineWidth = r * 0.09; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-r * 0.75, -r * 0.35, -r * 0.5, -r * 1.02, 0, -r * 0.72); c.bezierCurveTo(r * 0.5, -r * 1.02, r * 0.75, -r * 0.35, 0, 0); c.fill(); c.stroke(); c.restore(); }
    } else if (kind === 'larve') { c.scale(0.95, 0.95); larve(c, r, k, time); }
    else if (kind === 'ei') { c.translate(0, r * 0.14); egg(c, r * 0.84, k); }
    else if (kind === 'lampion') lampion(c, r, k, time);
    else {
      const q = [['#ff5a8a', '#ffd0e0'], ['#8a5aff', '#e0d0ff'], ['#ff9a2b', '#fff0b0'], ['#5ad86a', '#e0ffd0']][wrap(k, 4)];
      c.fillStyle = q[0]; c.strokeStyle = '#1d1442'; c.lineWidth = r * 0.12; [-1, 1].forEach((s) => { c.beginPath(); c.moveTo(s * r * 0.45, 0); c.lineTo(s * r * 1.05, -r * 0.45); c.lineTo(s * r * 0.9, 0); c.lineTo(s * r * 1.05, r * 0.45); c.closePath(); c.fill(); c.stroke(); });
      c.beginPath(); c.arc(0, 0, r * 0.62, 0, TAU); c.fill(); c.stroke(); c.save(); c.beginPath(); c.arc(0, 0, r * 0.56, 0, TAU); c.clip(); c.strokeStyle = q[1]; c.lineWidth = r * 0.2; for (let i = -1; i < 2; i++) { c.beginPath(); c.moveTo(i * r * 0.46 - r * 0.3, r * 0.7); c.quadraticCurveTo(i * r * 0.46, 0, i * r * 0.46 + r * 0.3, -r * 0.7); c.stroke(); } c.restore();
    }
  }

  const BACK = { 15: advent, 16: silvester, 17: fasnacht, 18: ostern, 19: august, 20: halloween }, GROUND = { 11: cobbles, 12: roof, 13: meadow, 14: graves };
  // Farbe unter der Kulisse: hebt sich die Kamera, sieht man sonst einen Spalt zwischen Kulisse und Boden
  const BASE = { 15: '#8fa8d8', 16: '#160c34', 17: '#2a1636', 18: '#62b45a', 19: '#1a2458', 20: '#1a0a2a' };
  root.NeonFestBild = {
    back(style, c, v, colors, pulse) {
      if (!BACK[style]) return;
      BACK[style](c, v, colors, pulse);
      c.fillStyle = BASE[style]; c.fillRect(0, v.ground, v.W, v.H - v.ground);
    },
    ground(style, c, v, colors, pulse) { if (GROUND[style]) GROUND[style](c, v, colors, pulse); },
    loot, star, pumpkin, larve, egg,
  };
})(this);
