/*
 * Neon Hop – Begleiter: kleine Figuren, die hinter dem Würfel herfliegen und auf das Spiel reagieren. Jede Welt hat einen eigenen
 * (Bedingung in PETS, nie verschärfen: sonst verschwindet jemandem ein Begleiter). Mit den gemeinsam gelaufenen Metern wachsen
 * sie: klein → gross (mit Halstuch) → König (mit Krone). Nur Schmuck, sie ändern nichts am Spiel.
 * Stand: neonhop.more.v1, Felder pets (Begleiter → Meter) und pet (gewählt; '' = der neuste, '-' = keiner).
 */
(function () {
  'use strict';
  const N = window.NeonHop, A = window.GameAudio, G = N.gfx, $ = (id) => document.getElementById(id);
  const TAU = Math.PI * 2, INK = '#1d1442', GROW = [0, 1500, 8000], STAGE = ['Klein', 'Gross', 'König'];

  // ----- Zeichnen (Mitte 0,0, Radius etwa 1, schaut nach rechts) -------------------------------------------------------------
  const line = (c, w) => { c.lineWidth = w; c.strokeStyle = INK; c.stroke(); };
  const oval = (c, x, y, a, b, r) => { c.beginPath(); c.ellipse(x, y, a, b, r || 0, 0, TAU); };
  /** Zwei Augen (Abstand d um x) passend zur Laune. */
  function eyes(c, x, y, d, s, q) {
    [-1, 1].forEach((k) => {
      const ex = x + k * d;
      if (q.mood === 'happy') { c.beginPath(); c.arc(ex, y + s * 0.35, s * 0.9, 1.1 * Math.PI, 1.9 * Math.PI); line(c, s * 0.5); return; }
      if (q.mood === 'sleep' || q.blink) { c.beginPath(); c.moveTo(ex - s * 0.8, y + s * 0.2); c.lineTo(ex + s * 0.8, y + s * 0.2); line(c, s * 0.45); return; }
      const big = q.mood === 'scared' ? 1.35 : 1;
      c.fillStyle = '#ffffff'; oval(c, ex, y, s * big, s * 1.15 * big); c.fill(); line(c, s * 0.28);
      c.fillStyle = INK; oval(c, ex + (q.mood === 'scared' ? 0 : s * 0.25), y + (q.mood === 'sad' ? s * 0.4 : 0), s * (q.mood === 'scared' ? 0.32 : 0.55), s * (q.mood === 'scared' ? 0.32 : 0.65)); c.fill();
      if (q.mood !== 'scared') { c.fillStyle = '#ffffff'; oval(c, ex + s * 0.05, y - s * 0.3, s * 0.2, s * 0.2); c.fill(); }
      if (q.mood === 'sad') { c.beginPath(); c.moveTo(ex - k * s * 1.2, y - s * 1.5); c.lineTo(ex + k * s * 0.8, y - s * 1.15); line(c, s * 0.4); }
    });
    if (q.mood === 'sad') { const t = (q.t * 1.2) % 1; c.fillStyle = '#5ec8ff'; oval(c, x + d + s * 0.7, y + s + t * s * 3, s * 0.35, s * 0.5); c.globalAlpha *= 1 - t; c.fill(); c.globalAlpha /= Math.max(0.01, 1 - t); }
  }
  function mouth(c, x, y, w, q) {
    c.beginPath();
    if (q.mood === 'happy') { c.arc(x, y, w, 0.05 * Math.PI, 0.95 * Math.PI); c.closePath(); c.fillStyle = '#c0304a'; c.fill(); line(c, w * 0.35); }
    else if (q.mood === 'scared') { c.ellipse(x, y + w * 0.4, w * 0.5, w * 0.65, 0, 0, TAU); c.fillStyle = '#5a1a3a'; c.fill(); line(c, w * 0.3); }
    else if (q.mood === 'sad') { c.arc(x, y + w, w * 0.8, 1.15 * Math.PI, 1.85 * Math.PI); line(c, w * 0.4); }
    else { c.arc(x, y - w * 0.3, w * 0.8, 0.15 * Math.PI, 0.85 * Math.PI); line(c, w * 0.4); }
  }
  const wing = (c, x, y, a, l, w, col) => { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = col; oval(c, -l * 0.5, 0, l * 0.55, w); c.fill(); line(c, 0.07); c.restore(); };
  const flap = (q, v) => Math.sin(q.t * (v || 16)) * (q.mood === 'sleep' ? 0.1 : 1);

  const DRAW = {
    glimm(c, q) {        // Glühwürmchen
      const f = flap(q, 26), g = 0.75 + 0.25 * Math.sin(q.t * 4);
      wing(c, -0.1, -0.5, 0.7 + f * 0.35, 1, 0.34, 'rgba(220,245,255,0.85)'); wing(c, 0.1, -0.55, 1.25 + f * 0.35, 0.95, 0.32, 'rgba(220,245,255,0.95)');
      c.save(); c.globalAlpha *= 0.35 * g; c.fillStyle = '#ffe94a'; oval(c, -0.72, 0.3, 0.85, 0.85); c.fill(); c.restore();
      c.fillStyle = '#ffe94a'; oval(c, -0.62, 0.26, 0.5, 0.4, -0.3); c.fill(); line(c, 0.1); c.fillStyle = '#ffffff'; oval(c, -0.68, 0.16, 0.2, 0.1, -0.3); c.fill();
      c.fillStyle = '#5a3a8a'; oval(c, 0.18, 0, 0.68, 0.62); c.fill(); line(c, 0.1);
      c.beginPath(); c.moveTo(0.3, -0.58); c.quadraticCurveTo(0.35, -1, 0.62, -1.05); c.moveTo(0.02, -0.6); c.quadraticCurveTo(0, -1.02, 0.2, -1.14); line(c, 0.09); c.fillStyle = '#ffe94a'; oval(c, 0.62, -1.05, 0.11, 0.11); c.fill(); oval(c, 0.2, -1.14, 0.11, 0.11); c.fill();
      eyes(c, 0.34, -0.08, 0.24, 0.19, q); mouth(c, 0.36, 0.26, 0.15, q);
    },
    blip(c, q) {         // Mini-Ufo
      c.fillStyle = 'rgba(190,240,255,0.75)'; c.beginPath(); c.arc(0, -0.1, 0.62, Math.PI, 0); c.closePath(); c.fill(); line(c, 0.09);
      c.fillStyle = '#7dea6a'; oval(c, 0.04, -0.16, 0.4, 0.42); c.fill(); line(c, 0.07); eyes(c, 0.1, -0.24, 0.17, 0.14, q); mouth(c, 0.12, 0.02, 0.1, q);
      c.fillStyle = '#b8a8ff'; oval(c, 0, 0.18, 1.05, 0.34); c.fill(); line(c, 0.1);
      for (let i = 0; i < 4; i++) { c.fillStyle = (Math.floor(q.t * 5) + i) % 2 ? '#ffe066' : '#ff6fa8'; oval(c, -0.66 + i * 0.44, 0.22, 0.1, 0.09); c.fill(); }
      c.save(); c.globalAlpha *= 0.3; c.fillStyle = '#aef6ff'; c.beginPath(); c.moveTo(-0.35, 0.5); c.lineTo(0.35, 0.5); c.lineTo(0.55 + flap(q, 9) * 0.06, 1.05); c.lineTo(-0.55, 1.05); c.closePath(); c.fill(); c.restore();
    },
    kris(c, q) {         // Kristall
      const w = Math.sin(q.t * 2) * 0.05;
      c.save(); c.rotate(w);
      c.beginPath(); [[0, -1.05], [0.68, -0.42], [0.58, 0.55], [0, 1], [-0.58, 0.55], [-0.68, -0.42]].forEach((p) => c.lineTo(p[0], p[1])); c.closePath(); c.fillStyle = '#58c8ff'; c.fill();
      c.fillStyle = '#a8ecff'; c.beginPath(); [[0, -1.05], [0.68, -0.42], [0.1, -0.5]].forEach((p) => c.lineTo(p[0], p[1])); c.closePath(); c.fill(); c.fillStyle = '#2f8ae0'; c.beginPath(); [[-0.68, -0.42], [-0.4, -0.45], [-0.32, 0.6], [0, 1], [-0.58, 0.55]].forEach((p) => c.lineTo(p[0], p[1])); c.closePath(); c.fill();
      c.beginPath(); [[0, -1.05], [0.68, -0.42], [0.58, 0.55], [0, 1], [-0.58, 0.55], [-0.68, -0.42]].forEach((p) => c.lineTo(p[0], p[1])); c.closePath(); c.lineJoin = 'round'; line(c, 0.11);
      eyes(c, 0.14, -0.05, 0.23, 0.18, q); mouth(c, 0.16, 0.32, 0.14, q); c.restore();
    },
    nova(c, q) {         // Stern
      const p = 1 + Math.sin(q.t * 5) * 0.04;
      c.save(); c.scale(p, p); c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5 + Math.sin(q.t * 1.7) * 0.1, r = i % 2 ? 0.62 : 1.12; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath();
      c.lineJoin = 'round'; c.fillStyle = '#ffd84a'; line(c, 0.24); c.fill(); c.fillStyle = 'rgba(255,255,255,0.45)'; oval(c, -0.25, -0.35, 0.2, 0.12, -0.7); c.fill();
      eyes(c, 0.08, -0.06, 0.22, 0.18, q); mouth(c, 0.1, 0.26, 0.14, q); c.fillStyle = '#ff9a7a'; oval(c, -0.32, 0.2, 0.1, 0.07); c.fill(); oval(c, 0.5, 0.2, 0.1, 0.07); c.fill(); c.restore();
    },
    flocke(c, q) {       // Pinguin-Küken
      const f = flap(q, 14);
      c.fillStyle = '#ff9a2b'; oval(c, -0.25, 0.92, 0.26, 0.12); c.fill(); line(c, 0.07); oval(c, 0.28, 0.92, 0.26, 0.12); c.fill(); line(c, 0.07);
      c.fillStyle = '#3c5a8a'; oval(c, 0, 0, 0.78, 0.94); c.fill(); line(c, 0.11); c.fillStyle = '#ffffff'; oval(c, 0.16, 0.14, 0.52, 0.7); c.fill();
      wing(c, -0.5, 0.05, -1.1 - f * 0.5, 0.72, 0.2, '#2c4570');
      eyes(c, 0.24, -0.3, 0.22, 0.17, q); c.fillStyle = '#ff9a2b'; c.beginPath(); c.moveTo(0.12, -0.08); c.lineTo(0.62, 0.0); c.lineTo(0.14, 0.12); c.closePath(); c.fill(); line(c, 0.07);
    },
    glutzi(c, q) {       // kleiner Drache
      const f = flap(q, 13);
      c.fillStyle = '#ff6a2a'; c.beginPath(); c.moveTo(-0.5, 0.3); c.quadraticCurveTo(-1.1, 0.5, -1.25, 0 + f * 0.1); c.quadraticCurveTo(-0.95, 0.12, -0.45, -0.1); c.closePath(); c.fill(); line(c, 0.09);
      wing(c, -0.2, -0.35, 0.95 + f * 0.6, 1, 0.3, '#ffb03b');
      c.fillStyle = '#ff6a2a'; oval(c, 0, 0.1, 0.72, 0.7); c.fill(); line(c, 0.1); c.fillStyle = '#ffd88a'; oval(c, 0.14, 0.34, 0.4, 0.4); c.fill();
      c.fillStyle = '#ff6a2a'; oval(c, 0.32, -0.34, 0.56, 0.48); c.fill(); line(c, 0.1);
      c.fillStyle = '#ffe28a'; [[0.05, -0.76, -0.25], [0.42, -0.8, 0.2]].forEach((p) => { c.save(); c.translate(p[0], p[1]); c.rotate(p[2]); c.beginPath(); c.moveTo(-0.12, 0.08); c.lineTo(0, -0.34); c.lineTo(0.12, 0.08); c.closePath(); c.fill(); line(c, 0.07); c.restore(); });
      eyes(c, 0.42, -0.42, 0.2, 0.16, q); mouth(c, 0.56, -0.14, 0.13, q);
      if (q.mood === 'happy') { c.fillStyle = '#ffb03b'; c.beginPath(); c.moveTo(0.82, -0.16); c.quadraticCurveTo(1.2, -0.42, 1.55 + f * 0.1, -0.1); c.quadraticCurveTo(1.2, 0.1, 0.82, -0.04); c.fill(); }
    },
    bitti(c, q) {        // Pixel-Wesen aus der Störzone
      const j = Math.floor(q.t * 3) % 5 === 0 ? 0.12 : 0;
      [['#2bf0ff', -0.1 - j], ['#ff2bd6', 0.1 + j]].forEach((p) => { c.save(); c.globalAlpha *= 0.7; c.fillStyle = p[0]; c.fillRect(-0.7 + p[1], -0.62, 1.4, 1.2); c.restore(); });
      c.fillStyle = '#1c1240'; c.fillRect(-0.72, -0.64, 1.44, 1.24); c.fillStyle = '#ffffff'; [[-0.72, -0.64], [0.52, -0.64], [-0.72, 0.4]].forEach((p) => c.fillRect(p[0], p[1], 0.2, 0.2)); c.fillStyle = '#1c1240'; [[-0.6, 0.6], [-0.1, 0.6], [0.4, 0.6]].forEach((p, i) => c.fillRect(p[0], p[1], 0.24, 0.24 + (Math.floor(q.t * 6 + i) % 2) * 0.16));
      const e = q.mood === 'sleep' || q.blink ? 0.08 : q.mood === 'scared' ? 0.42 : 0.3; c.fillStyle = q.mood === 'sad' ? '#5ec8ff' : '#7dff9a';
      if (q.mood === 'happy') [[-0.3, 1], [0.3, 1]].forEach((p) => { c.fillRect(p[0] - 0.2, -0.2, 0.13, 0.13); c.fillRect(p[0] - 0.07, -0.33, 0.13, 0.13); c.fillRect(p[0] + 0.06, -0.2, 0.13, 0.13); });
      else [-0.3, 0.3].forEach((x) => c.fillRect(x - 0.11 + 0.05, -0.18 - e / 2, 0.24, e));
      c.fillRect(-0.18, q.mood === 'sad' ? 0.2 : 0.16, 0.44, 0.1); if (q.mood === 'happy') { c.fillRect(-0.29, 0.06, 0.12, 0.12); c.fillRect(0.25, 0.06, 0.12, 0.12); }
      c.strokeStyle = '#1c1240'; c.lineWidth = 0.1; c.beginPath(); c.moveTo(0, -0.62); c.lineTo(0, -0.95); c.stroke(); c.fillStyle = Math.floor(q.t * 4) % 2 ? '#ff2bd6' : '#2bf0ff'; c.fillRect(-0.11, -1.12, 0.22, 0.22);
    },
    tick(c, q) {         // Aufzieh-Käfer
      c.save(); c.translate(-0.78, -0.12); c.scale(Math.cos(q.t * 5), 1); c.strokeStyle = '#ffe0a0'; c.lineWidth = 0.17; [-1, 1].forEach((k) => { c.beginPath(); c.arc(k * 0.24, -0.16, 0.19, 0, TAU); c.stroke(); }); c.restore(); c.fillStyle = '#b87a2a'; c.fillRect(-0.95, -0.12, 0.32, 0.14);
      for (let i = 0; i < 3; i++) { const w = Math.sin(q.t * 14 + i * 2) * 0.12; c.beginPath(); c.moveTo(-0.35 + i * 0.36, 0.5); c.lineTo(-0.4 + i * 0.36 + w, 0.95); line(c, 0.11); }
      c.fillStyle = '#d99a3a'; oval(c, -0.05, 0.08, 0.76, 0.58); c.fill(); line(c, 0.1); c.beginPath(); c.moveTo(-0.1, -0.5); c.quadraticCurveTo(-0.22, 0.1, -0.1, 0.65); line(c, 0.07); c.fillStyle = '#8a5a22'; [[-0.42, -0.08], [-0.36, 0.3], [0.1, -0.24]].forEach((p) => { oval(c, p[0], p[1], 0.07, 0.07); c.fill(); });
      c.fillStyle = '#ffe0a0'; oval(c, 0.55, -0.04, 0.44, 0.42); c.fill(); line(c, 0.1); eyes(c, 0.62, -0.12, 0.18, 0.15, q); mouth(c, 0.66, 0.16, 0.1, q);
      c.beginPath(); c.moveTo(0.48, -0.44); c.lineTo(0.38, -0.86); c.moveTo(0.72, -0.42); c.lineTo(0.88, -0.8); line(c, 0.08); c.fillStyle = '#ff5a5a'; oval(c, 0.38, -0.88, 0.1, 0.1); c.fill(); oval(c, 0.88, -0.82, 0.1, 0.1); c.fill();
    },
    blubb(c, q) {        // Kugelfisch in der Blase
      const f = flap(q, 9), s = q.mood === 'scared' ? 1.16 : 1;
      c.save(); c.scale(s, s); c.fillStyle = '#ff9a6a'; c.beginPath(); c.moveTo(-0.6, 0.05); c.lineTo(-1.12, -0.36 + f * 0.12); c.lineTo(-1, 0.06); c.lineTo(-1.12, 0.46 - f * 0.12); c.closePath(); c.fill(); line(c, 0.09);
      if (q.mood === 'scared') for (let i = 0; i < 10; i++) { const a = i * TAU / 10; c.beginPath(); c.moveTo(Math.cos(a) * 0.72, Math.sin(a) * 0.66); c.lineTo(Math.cos(a) * 1, Math.sin(a) * 0.94); line(c, 0.1); }
      c.fillStyle = '#ffd84a'; oval(c, 0, 0, 0.78, 0.7); c.fill(); line(c, 0.1); c.fillStyle = '#fff6d8'; oval(c, 0.1, 0.32, 0.55, 0.32); c.fill(); c.fillStyle = '#ff9a6a'; oval(c, -0.28, -0.36, 0.12, 0.09); c.fill(); oval(c, -0.45, -0.1, 0.1, 0.08); c.fill();
      wing(c, -0.1, 0.12, 0.5 + f * 0.5, 0.42, 0.17, '#ff9a6a'); eyes(c, 0.3, -0.18, 0.25, 0.2, q); mouth(c, 0.5, 0.18, 0.12, q); c.restore();
      const b = (q.t * 0.7) % 1; c.save(); c.globalAlpha *= 0.8 * (1 - b); c.strokeStyle = '#ffffff'; c.lineWidth = 0.07; oval(c, 0.85 + Math.sin(q.t * 3) * 0.1, 0.1 - b * 1.2, 0.1 + b * 0.08, 0.1 + b * 0.08); c.stroke(); c.restore();
    },
    knoten(c, q) {       // Ballonhund
      const col = '#ff5a9a', b = (x, y, a, d, r) => { c.fillStyle = col; oval(c, x, y, a, d, r); c.fill(); line(c, 0.09); c.fillStyle = 'rgba(255,255,255,0.55)'; oval(c, x - a * 0.35, y - d * 0.4, a * 0.22, d * 0.18, r); c.fill(); }, w = Math.sin(q.t * 11) * 0.22;
      b(-0.95, -0.42 + w * 0.3, 0.14, 0.4, -0.5 + w); b(-0.62, 0.62, 0.17, 0.36, 0.12 + w * 0.5); b(-0.34, 0.64, 0.17, 0.36, -0.12 - w * 0.5); b(0.2, 0.64, 0.17, 0.36, 0.12 - w * 0.5); b(0.48, 0.62, 0.17, 0.36, -0.12 + w * 0.5); b(-0.08, 0.14, 0.66, 0.28, 0);
      b(0.5, -0.24, 0.17, 0.34, 0.2); b(0.38, -0.82, 0.14, 0.34, -0.5); b(0.68, -0.86, 0.14, 0.34, 0.25); b(0.76, -0.42, 0.44, 0.32, 0); eyes(c, 0.74, -0.5, 0.15, 0.13, q); mouth(c, 0.88, -0.28, 0.1, q); c.fillStyle = INK; oval(c, 1.17, -0.46, 0.08, 0.08); c.fill();
    },
    mezzo(c, q) {        // Note mit Flügeln
      const f = flap(q, 12);
      c.beginPath(); c.moveTo(0.46, 0.3); c.lineTo(0.46, -1.06); c.quadraticCurveTo(0.96, -0.86, 0.98, -0.3); line(c, 0.2);
      wing(c, -0.3, 0.05, 0.6 + f * 0.5, 0.86, 0.26, '#ffffff');
      c.fillStyle = '#b98bff'; oval(c, 0, 0.36, 0.68, 0.56, -0.24); c.fill(); line(c, 0.11); eyes(c, 0.12, 0.24, 0.2, 0.17, q); mouth(c, 0.14, 0.54, 0.13, q);
    },
    huiuh(c, q) {        // Gespenst
      const w = q.t * 5;
      c.save(); c.globalAlpha *= 0.92; c.fillStyle = '#f4f0ff'; c.beginPath(); c.moveTo(-0.7, 0.7); c.quadraticCurveTo(-0.82, -0.95, 0, -0.98); c.quadraticCurveTo(0.82, -0.95, 0.7, 0.7);
      for (let i = 0; i < 4; i++) { const x = 0.7 - i * 0.35; c.quadraticCurveTo(x - 0.09, 1.02 + Math.sin(w + i) * 0.12, x - 0.175, 0.76); c.quadraticCurveTo(x - 0.26, 0.6, x - 0.35, 0.72 + Math.sin(w + i + 1) * 0.06); } c.closePath(); c.fill(); line(c, 0.1); c.restore();
      eyes(c, 0.14, -0.26, 0.25, 0.2, q); mouth(c, 0.16, 0.12, 0.16, q); c.fillStyle = 'rgba(255,140,180,0.6)'; oval(c, -0.28, 0, 0.13, 0.08); c.fill(); oval(c, 0.56, 0, 0.13, 0.08); c.fill();
      wing(c, -0.52, 0.14, -0.5 + Math.sin(w) * 0.3, 0.34, 0.13, '#f4f0ff');
    },
  };
  // top = Platz der Krone, neck = Platz des Halstuchs [x, y, Breite]; world/need = so viele Level dieser Welt schaffen
  const PETS = [
    { id: 'glimm', name: 'Glimm', kind: 'Glühwürmchen', world: 1, need: 3, top: [0.2, -0.62], neck: [0.1, 0.5, 0.42] },
    { id: 'blip', name: 'Blip', kind: 'Mini-Ufo', world: 2, need: 4, top: [0.02, -0.7], neck: [0, 0.5, 0.4] },
    { id: 'kris', name: 'Kris', kind: 'Kristall', world: 3, need: 4, top: [0, -1], neck: [0, 0.6, 0.48] },
    { id: 'nova', name: 'Nova', kind: 'Sternchen', world: 4, need: 4, top: [0.05, -0.95], neck: [0.02, 0.52, 0.42] },
    { id: 'flocke', name: 'Flocke', kind: 'Pinguin-Küken', world: 5, need: 5, top: [0.05, -0.92], neck: [0.1, 0.22, 0.6] },
    { id: 'glutzi', name: 'Glutzi', kind: 'Drachenkind', world: 6, need: 5, top: [0.24, -0.84], neck: [0.2, 0.1, 0.42] },
    { id: 'bitti', name: 'Bitti', kind: 'Pixelwesen', world: 7, need: 5, top: [-0.36, -0.64], neck: [0, 0.5, 0.58] },
    { id: 'tick', name: 'Tick', kind: 'Aufzieh-Käfer', world: 8, need: 5, top: [0.6, -0.44], neck: [0.32, 0.36, 0.3] },
    { id: 'blubb', name: 'Blubb', kind: 'Kugelfisch', world: 9, need: 5, top: [0.05, -0.7], neck: [0.05, 0.56, 0.42] },
    { id: 'knoten', name: 'Knoten', kind: 'Ballonhund', world: 10, need: 5, top: [0.62, -0.72], neck: [0.46, 0.08, 0.24] },
    { id: 'mezzo', name: 'Mezzo', kind: 'Note', world: 11, need: 4, top: [-0.12, -0.18], neck: [0, 0.82, 0.4] },
    { id: 'huiuh', name: 'Huiuh', kind: 'Gespenst', inf: 300, top: [0, -0.96], neck: [0.04, 0.36, 0.6] },
  ];
  const byId = (id) => PETS.find((p) => p.id === id);
  const inWorld = (w) => window.LEVELS.filter((d) => d.world === w && N.save.levels[d.id] && N.save.levels[d.id].done).length;
  const progress = (p) => (p.inf ? [Math.min(p.inf, N.save.infBest || 0), p.inf] : [Math.min(p.need, inWorld(p.world)), p.need]);
  const open = (p) => p.id in N.more.pets;
  const wish = (p) => (p.inf ? 'Schaffe ' + p.inf + ' m im Infinity-Modus' : 'Schaffe ' + p.need + ' Level in Welt ' + p.world);
  const stageOf = (p) => { const m = N.more.pets[p.id] || 0; return m >= GROW[2] ? 2 : m >= GROW[1] ? 1 : 0; };
  /** Gewählter Begleiter; ohne Wahl der zuletzt gefundene. */
  function chosen() {
    const id = N.more.pet;
    if (id === '-') return null;
    if (id && byId(id) && open(byId(id))) return byId(id);
    return PETS.filter(open).pop() || null;
  }
  /** Begleiter zeichnen: x, y = Mitte, r = Grösse in Bildpunkten, look = { t, mood, stage, tilt }. */
  function paint(c, p, x, y, r, look) {
    const t = look.t, k = r * [0.8, 1, 1.14][look.stage || 0], q = { t, mood: look.mood || 'ok', blink: (t + PETS.indexOf(p) * 0.7) % 3.4 < 0.13 };
    c.save(); c.translate(x, y); c.rotate(look.tilt || 0); c.scale(k, k * (look.squash || 1)); c.lineJoin = 'round'; c.lineCap = 'round';
    DRAW[p.id](c, q);
    if (look.stage >= 1) {
      const [nx, ny, w] = p.neck; c.fillStyle = '#e0314f'; c.beginPath(); c.moveTo(nx - w, ny - 0.08); c.quadraticCurveTo(nx, ny + 0.2, nx + w, ny - 0.08); c.lineTo(nx + w * 0.95, ny + 0.1); c.quadraticCurveTo(nx, ny + 0.4, nx - w * 0.95, ny + 0.1); c.closePath(); c.fill(); line(c, 0.07);
      c.beginPath(); c.moveTo(nx - w * 0.8, ny + 0.08); c.lineTo(nx - w * 1.25, ny + 0.42 + Math.sin(t * 9) * 0.05); c.lineTo(nx - w * 0.55, ny + 0.36); c.closePath(); c.fill(); line(c, 0.07);
    }
    if (look.stage >= 2) {
      const [tx, ty] = p.top; c.save(); c.translate(tx, ty); c.rotate(-0.08); c.fillStyle = '#ffd84a'; c.beginPath(); [[-0.34, 0.06], [-0.4, -0.38], [-0.18, -0.16], [0, -0.48], [0.18, -0.16], [0.4, -0.38], [0.34, 0.06]].forEach((v) => c.lineTo(v[0], v[1])); c.closePath(); c.fill(); line(c, 0.08); c.fillStyle = '#ff5a9a'; oval(c, 0, -0.08, 0.07, 0.07); c.fill(); c.restore();
      if (!N.save.fxReduced) for (let i = 0; i < 3; i++) { const a = t * 1.8 + i * TAU / 3, s = 0.1 + 0.05 * Math.sin(t * 6 + i); c.fillStyle = '#fff3b0'; c.save(); c.translate(Math.cos(a) * 1.4, Math.sin(a) * 1.1); c.rotate(a); c.beginPath(); for (let j = 0; j < 8; j++) { const w = j * Math.PI / 4, d = j % 2 ? s * 0.35 : s; c.lineTo(Math.cos(w) * d, Math.sin(w) * d); } c.closePath(); c.fill(); c.restore(); }
    }
    c.restore();
  }

  // ----- Im Spiel: folgt der Figur ----------------------------------------------------------------------------------------------
  const F = { x: 0, y: 0, vy: 0, mood: 'ok', until: 0, say: '', sayAt: -9, spin: 0, squash: 1, walked: 0, lastX: 0, state: null, near: false };
  const feel = (mood, sec, say) => { F.mood = mood; F.until = N.now() + sec; if (say) { F.say = say; F.sayAt = N.now(); } };
  let current = null;
  /** Ereignisse aus dem Spiel (js/game.js). */
  function on(ev, s) {
    if (!current) return;
    if (ev === 'jump' || ev === 'orb' || ev === 'pad') { F.squash = 0.72; F.vy += 2.6 * (s ? s.gs : 1); if (ev === 'pad') feel('happy', 0.6); }
    else if (ev === 'coin') feel('happy', 1.1, '♥');
    else if (ev === 'portal' || ev === 'twin' || ev === 'dash') F.spin = TAU;
    else if (ev === 'teleport') { F.y = s.y; F.squash = 0.4; feel('scared', 0.5, '!'); }
    else if (ev === 'die') { flush(); feel('sad', 1.4); }
    else if (ev === 'win') { flush(); feel('happy', 9, '★'); }
  }
  /** Gemeinsam gelaufene Meter gutschreiben. */
  function flush() {
    const m = Math.floor(F.walked);
    if (m < 1 || !current) return;
    F.walked -= m;
    const before = stageOf(current);
    N.more.pets[current.id] = (N.more.pets[current.id] || 0) + m;
    N.writeMore();
    if (stageOf(current) > before) { N.toast(current.name + ' ist gewachsen: ' + (stageOf(current) === 2 ? 'jetzt mit Krone!' : 'jetzt mit Halstuch!')); feel('happy', 3, '♥'); N.checkAch(); }
  }
  function frame(dt) {
    const g = N.game, s = g.state;
    current = !s || (g.mod && g.mod.hideMain) ? null : chosen();
    if (!current) return;
    const gs = s.gs, tx = s.x - 1.05 - (s.dash > 0 ? 0.5 : 0), ty = s.y + s.size / 2 + gs * 0.62 + Math.sin(N.now() * 3.1) * 0.1;
    if (F.state !== s || Math.abs(F.x - tx) > 6) { if (F.state !== s) { F.lastX = s.x; } if (Math.abs(F.x - tx) > 6 || !F.state) { F.x = tx - 1.2; F.y = ty; F.vy = 0; } F.state = s; if (F.mood === 'sad') F.until = 0; }
    if (s.dead) { F.y += (Math.max(0.8, s.y + 0.9) - F.y) * Math.min(1, dt * 3); F.x += (s.x - 0.9 - F.x) * Math.min(1, dt * 3); }
    else {
      F.x += (tx - F.x) * Math.min(1, dt * 22);
      F.vy += ((ty - F.y) * 130 - F.vy * 17) * dt; F.y += F.vy * dt;
      F.y = Math.max(0.35, Math.min(9.65, F.y));
      if (s.x > F.lastX) { if (N.counts()) F.walked += s.x - F.lastX; F.lastX = s.x; }
    }
    F.squash += (1 - F.squash) * Math.min(1, dt * 9);
    F.spin = Math.max(0, F.spin - dt * 13);
    // Stimmung: Boss oder Dunkelheit macht Angst, lange gut unterwegs macht froh
    if (N.now() > F.until) {
      const scared = N.bossNear() || (g.scene === 'play' && N.darkNow() > 0.6);
      F.mood = scared ? 'scared' : 'ok';
      if (scared && !F.near) { F.say = '!'; F.sayAt = N.now(); }
      F.near = scared;
      if (!scared && Math.floor(s.time / 9) !== F.beat && s.time > 5) { F.beat = Math.floor(s.time / 9); feel('happy', 1, '♪'); }
    }
  }
  function world() {
    const g = N.game, s = g.state;
    if (!current || !s) return;
    const c = G.ctx, r = G.TS * 0.31, x = G.wx(F.x), y = G.wy(F.y), t = N.now();
    paint(c, current, x, y, r, { t, mood: F.mood, stage: stageOf(current), tilt: Math.max(-0.5, Math.min(0.5, -F.vy * 0.035)) + F.spin, squash: F.squash });
    const q = t - F.sayAt;
    if (F.say && q < 0.9) { c.save(); c.globalAlpha = Math.min(1, (0.9 - q) * 3); c.textAlign = 'center'; c.textBaseline = 'middle'; G.outlinedText(F.say, x - 4, y - r * 1.9 - q * 16, 17, F.say === '♥' ? '#ff6f91' : F.say === '!' ? '#ffb03b' : '#ffe066', 4); c.restore(); }
  }

  // ----- Fenster „Begleiter“ ------------------------------------------------------------------------------------------------------
  let sel = null, hearts = [], loving = 0, running = false;
  function icon(cv, p, px, mood) {
    G.paintOn(cv, px, px, (c, w) => {
      if (!p) { c.strokeStyle = '#b8aecb'; c.lineWidth = w * 0.07; c.beginPath(); c.arc(w / 2, w / 2, w * 0.3, 0, TAU); c.moveTo(w * 0.29, w * 0.71); c.lineTo(w * 0.71, w * 0.29); c.stroke(); return; }
      paint(c, p, w / 2, w * 0.54, w * 0.31, { t: 0.9, mood: mood || 'ok', stage: open(p) ? stageOf(p) : 0 });
      if (!open(p)) { c.globalCompositeOperation = 'source-in'; c.fillStyle = '#b8aecb'; c.fillRect(0, 0, w, w); c.globalCompositeOperation = 'source-over'; }
    });
  }
  function render() {
    const now = chosen(), p = sel, has = p && open(p), got = PETS.filter(open).length;
    $('peStats').textContent = got + ' von ' + PETS.length + ' gefunden';
    $('peName').textContent = !p ? 'Ohne Begleiter' : has ? p.name : '???';
    if (!p) { $('peText').textContent = 'Dein Würfel ist allein unterwegs.'; $('peBar').style.width = '0%'; $('peMeter').textContent = ''; }
    else if (has) {
      const m = N.more.pets[p.id], st = stageOf(p), to = GROW[st + 1];
      $('peText').textContent = p.kind + ' · ' + STAGE[st];
      $('peBar').style.width = (to ? (m - GROW[st]) / (to - GROW[st]) * 100 : 100) + '%';
      $('peMeter').textContent = to ? m + ' von ' + to + ' m bis „' + STAGE[st + 1] + '“' : m + ' m zusammen gelaufen';
    } else { const [a, b] = progress(p); $('peText').textContent = wish(p); $('peBar').style.width = a / b * 100 + '%'; $('peMeter').textContent = a + ' von ' + b; }
    const box = $('peList');
    box.textContent = '';
    PETS.concat([null]).forEach((q) => {
      const b = document.createElement('button'), cv = document.createElement('canvas'), on1 = q === now, ok = !q || open(q);
      b.className = 'pe-item' + (on1 ? ' on' : '') + (ok ? '' : ' locked') + (q === p ? ' sel' : ''); b.id = 'pet-' + (q ? q.id : 'none');
      b.title = q ? ok ? q.name : wish(q) : 'Ohne Begleiter'; b.setAttribute('aria-label', b.title);
      icon(cv, q, 46); b.appendChild(cv);
      b.onclick = () => { A.sfx('click'); sel = q; if (ok) { flushFor(q); N.more.pet = q ? q.id : '-'; N.writeMore(); } render(); };
      box.appendChild(b);
    });
  }
  function flushFor() { flush(); F.walked = 0; }
  function show() {
    sel = chosen() || PETS.find((p) => !open(p)) || PETS[0]; hearts = []; loving = 0;
    render(); N.openWindow('pets', true);
    if (!running) { running = true; requestAnimationFrame(live); }
  }
  let before = 0;
  function live(ms) {
    if ($('pets').classList.contains('hidden')) { running = false; return; }
    requestAnimationFrame(live);
    const dt = Math.min(0.05, (ms - before) / 1000), t = ms / 1000; before = ms; loving = Math.max(0, loving - dt);
    G.paintOn($('peView'), 190, 150, (c) => {
      const g = c.createRadialGradient(95, 118, 5, 95, 118, 78); g.addColorStop(0, 'rgba(90,60,200,0.30)'); g.addColorStop(1, 'rgba(90,60,200,0)'); c.fillStyle = g; c.beginPath(); c.ellipse(95, 124, 78, 18, 0, 0, TAU); c.fill();
      if (sel && open(sel)) paint(c, sel, 95, 74 + Math.sin(t * 2.4) * 5, 44, { t, mood: loving > 0 ? 'happy' : 'ok', stage: stageOf(sel), squash: 1 - Math.max(0, loving - 0.7) * 0.5 });
      else if (sel) { c.save(); c.fillStyle = '#fff6d8'; c.strokeStyle = INK; c.lineWidth = 4; c.translate(95, 80); c.rotate(Math.sin(t * 7) * 0.07 * (Math.sin(t * 1.3) > 0.4 ? 1 : 0)); c.beginPath(); c.ellipse(0, 0, 36, 46, 0, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#c89bff'; [[-12, -16, 8], [14, -4, 10], [-8, 18, 9], [12, 26, 5]].forEach((q) => { c.beginPath(); c.arc(q[0], q[1], q[2], 0, TAU); c.fill(); }); c.restore(); }
      hearts = hearts.filter((h) => { h.a += dt; if (h.a > 1.2) return false; c.save(); c.globalAlpha = 1 - h.a / 1.2; c.font = '700 ' + h.s + 'px ' + G.FONT; c.textAlign = 'center'; c.fillStyle = '#ff6f91'; c.fillText('♥', h.x + Math.sin(h.a * 5 + h.s) * 8, h.y - h.a * 60); c.restore(); return true; });
    });
  }
  $('peView').onclick = () => { if (!sel || !open(sel)) return; A.sfx('coin'); loving = 1.2; for (let i = 0; i < 4; i++) hearts.push({ x: 60 + i * 24, y: 60 + (i % 2) * 14, a: -i * 0.06, s: 18 + i * 3 }); };
  $('peClose').onclick = () => { A.sfx('click'); N.openWindow('pets', false); N.buildMenu(); };
  $('petBtn').onclick = () => { A.sfx('click'); show(); };

  /** Neue Begleiter finden (Menü und nach jedem Lauf). */
  function check() {
    const fresh = PETS.filter((p) => { const [a, b] = progress(p); return !open(p) && a >= b; });
    if (fresh.length) {
      fresh.forEach((p) => { N.more.pets[p.id] = 0; });
      if (N.more.pet !== '-') N.more.pet = fresh[fresh.length - 1].id;
      N.writeMore();
      N.toast(fresh.length === 1 ? 'Neuer Begleiter: ' + fresh[0].name + ' (' + fresh[0].kind + ')' : fresh.length + ' Begleiter sind geschlüpft! Schau unter „Begleiter“.');
      N.checkAch();
    }
  }
  /** Vom Menü aufgerufen. */
  function menu() {
    check();
    const p = chosen(), next = PETS.find((q) => !open(q));
    icon($('petPrev'), p || (N.more.pet === '-' ? null : next), 40);
    $('petBtn').title = p ? 'Begleiter: ' + p.name : 'Begleiter';
  }

  window.NeonPets = { PETS, GROW, open: show, menu, check, chosen, frame, world, on, flush, paint, stageOf, mood: () => F.mood };
  N.buildMenu();
})();
