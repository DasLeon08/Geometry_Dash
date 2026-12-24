/*
 * Neon Hop – Landschaften und Bosse (nur Zeichnung, keine Spiel-Logik).
 *
 * Alle Funktionen bekommen den Canvas-Kontext c und die Ansicht v:
 *   v = { W, H, ground, cam, TS, time, soft, snow }   Pixel (logisch), Bodenlinie, Kamera in Kacheln,
 *   Pixel pro Kachel, Sekunden, soft = reduzierte Effekte, snow = Schneelandschaft
 */
(function (root) {
  'use strict';

  /** Feste "Zufalls"-Formen, damit die Landschaft immer gleich aussieht. */
  function shapes(seed, n, make) {
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const out = [];
    for (let i = 0; i < n; i++) out.push(make(i, rnd));
    return out;
  }
  const wrap = (x, span) => ((x % span) + span) % span;

  // ---------------------------------------------------------------------
  // Hintergründe 6–8
  // ---------------------------------------------------------------------
  /** Nordlicht: wehende Lichtbänder. */
  function aurora(c, v, colors, pulse) {
    const bands = v.soft ? 2 : 3;
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (let b = 0; b < bands; b++) {
      const base = v.H * (0.16 + b * 0.09), h = v.H * (0.34 + b * 0.05);
      const g = c.createLinearGradient(0, base - 30, 0, base + h);
      const col = b === 1 ? '120,110,255' : b === 2 ? '255,110,200' : '80,255,190';
      const a = (0.16 + pulse * 0.07) * (b === 0 ? 1.25 : 0.8);
      g.addColorStop(0, 'rgba(' + col + ',0)');
      g.addColorStop(0.25, 'rgba(' + col + ',' + a.toFixed(3) + ')');
      g.addColorStop(1, 'rgba(' + col + ',0)');
      c.fillStyle = g;
      c.beginPath();
      const wave = (x) => base + Math.sin(x / 170 + v.time * 0.35 + b * 2.1 + v.cam * 0.02) * 34 + Math.sin(x / 67 - v.time * 0.5 + b) * 12;
      for (let x = -20; x <= v.W + 40; x += 40) { if (x === -20) c.moveTo(x, wave(x)); else c.lineTo(x, wave(x)); }
      for (let x = v.W + 40; x >= -20; x -= 40) c.lineTo(x, wave(x) + h * (0.75 + 0.25 * Math.sin(x / 90 + v.time * 0.6 + b)));
      c.closePath(); c.fill();
    }
    c.restore();
  }

  const PINES = shapes(31, 34, (i, r) => ({ x: i * 72 + r() * 40, h: 70 + r() * 110, d: r() < 0.5 ? 0.3 : 0.45 }));
  /** Tannenwald als Silhouette, vordere Reihe mit Schnee. */
  function pines(c, v, colors) {
    c.save();
    for (const p of PINES) {
      const x = wrap(p.x - v.cam * v.TS * p.d, 2450) - 120;
      if (x > v.W + 60) continue;
      const near = p.d > 0.4, w = p.h * 0.46, y = v.ground;
      c.globalAlpha = near ? 0.75 : 0.45;
      c.fillStyle = colors.ground;
      for (let k = 0; k < 3; k++) {
        const top = y - p.h + k * p.h * 0.26, ww = w * (0.5 + k * 0.25), hh = p.h * 0.46;
        c.beginPath(); c.moveTo(x, top); c.lineTo(x + ww / 2, top + hh); c.lineTo(x - ww / 2, top + hh); c.closePath(); c.fill();
        if (near) {
          c.save(); c.globalAlpha = 0.35; c.fillStyle = '#ffffff';
          c.beginPath(); c.moveTo(x, top); c.lineTo(x + ww * 0.17, top + hh * 0.34); c.lineTo(x, top + hh * 0.26); c.lineTo(x - ww * 0.17, top + hh * 0.34); c.closePath(); c.fill();
          c.restore();
        }
      }
    }
    c.restore();
  }

  const PEAKS = shapes(53, 14, (i, r) => ({ x: i * 200 + r() * 90, h: 150 + r() * 170, w: 230 + r() * 160, d: i % 2 ? 0.12 : 0.24 }));
  /** Berge mit Schneekuppen und Mond. */
  function mountains(c, v, colors, pulse) {
    c.save();
    const mx = v.W * 0.78, my = v.H * 0.2;
    c.globalAlpha = 0.85; c.fillStyle = '#f6f3ff';
    c.beginPath(); c.arc(mx, my, 34 + pulse * 2, 0, Math.PI * 2); c.fill();
    c.globalAlpha = 0.1 + pulse * 0.05;
    c.beginPath(); c.arc(mx, my, 62 + pulse * 8, 0, Math.PI * 2); c.fill();
    [0.12, 0.24].forEach((d) => {
      for (const p of PEAKS) {
        if (p.d !== d) continue;
        const x = wrap(p.x - v.cam * v.TS * d, 2900) - 250;
        if (x - p.w > v.W) continue;
        const y = v.ground, top = y - p.h - (d < 0.2 ? 60 : 0);
        c.globalAlpha = d < 0.2 ? 0.4 : 0.7;
        c.fillStyle = colors.ground;
        c.beginPath(); c.moveTo(x - p.w / 2, y); c.lineTo(x, top); c.lineTo(x + p.w / 2, y); c.closePath(); c.fill();
        // Schneekuppe
        const k = 0.24, sx = p.w / 2 * k, sy = (y - top) * k;
        c.globalAlpha = (d < 0.2 ? 0.3 : 0.55) * (v.snow ? 1 : 0.45); c.fillStyle = v.snow ? '#ffffff' : colors.accent;
        c.beginPath(); c.moveTo(x, top); c.lineTo(x + sx, top + sy); c.lineTo(x + sx * 0.4, top + sy * 0.72); c.lineTo(x, top + sy * 1.15);
        c.lineTo(x - sx * 0.45, top + sy * 0.7); c.lineTo(x - sx, top + sy); c.closePath(); c.fill();
      }
    });
    c.restore();
  }

  const HOUSES = shapes(77, 26, (i, r) => ({ x: i * 96 + r() * 20, w: 60 + r() * 50, h: 90 + r() * 190, k: Math.floor(r() * 1000) }));
  /** Stadt bei Nacht mit Fenstern, die im Takt aufleuchten. */
  function city(c, v, colors, pulse) {
    c.save();
    for (const p of HOUSES) {
      const x = wrap(p.x - v.cam * v.TS * 0.3, 2496) - 130;
      if (x > v.W + 20) continue;
      const y = v.ground - p.h;
      c.globalAlpha = 0.6; c.fillStyle = colors.ground;
      c.fillRect(x, y, p.w, p.h);
      if (p.k % 3 === 0) c.fillRect(x + p.w / 2 - 2, y - 26, 4, 26);
      c.fillStyle = colors.accent;
      let n = p.k;
      for (let wy = y + 12; wy < v.ground - 16; wy += 22) {
        for (let wx = x + 9; wx < x + p.w - 12; wx += 17) {
          n = (n * 73 + 41) % 997;
          if (n % 5 > 1) continue;
          c.globalAlpha = n % 7 === 0 ? 0.25 + pulse * 0.6 : 0.3;
          c.fillRect(wx, wy, 7, 10);
        }
      }
    }
    c.restore();
  }

  const CONES = shapes(91, 12, (i, r) => ({ x: i * 240 + r() * 80, h: 130 + r() * 150, w: 260 + r() * 170, d: i % 2 ? 0.14 : 0.28, hot: r() < 0.7, k: r() * 6 }));
  /** Vulkane mit glühenden Kratern und Lavaströmen, darüber Rauch. */
  function volcanoes(c, v, colors, pulse) {
    c.save();
    // Glut am Horizont
    const g = c.createLinearGradient(0, v.ground - 170, 0, v.ground);
    g.addColorStop(0, 'rgba(255,90,20,0)'); g.addColorStop(1, 'rgba(255,110,30,' + (0.28 + pulse * 0.12).toFixed(3) + ')');
    c.fillStyle = g; c.fillRect(0, v.ground - 170, v.W, 170);
    [0.14, 0.28].forEach((d) => {
      for (const p of CONES) {
        if (p.d !== d) continue;
        const x = wrap(p.x - v.cam * v.TS * d, 2880) - 260;
        if (x - p.w > v.W) continue;
        const y = v.ground, top = y - p.h - (d < 0.2 ? 70 : 0), cr = p.w * 0.09;
        // Rauch
        if (p.hot && !v.soft) {
          c.fillStyle = '#0a0508';
          for (let k = 0; k < 4; k++) { const t = (v.time * 0.12 + k / 4 + p.k) % 1; c.globalAlpha = 0.22 * (1 - t); c.beginPath(); c.arc(x + Math.sin(t * 5 + p.k) * 16 + t * 34, top - 8 - t * 95, 9 + t * 26, 0, Math.PI * 2); c.fill(); }
        }
        c.globalAlpha = d < 0.2 ? 0.5 : 0.85; c.fillStyle = colors.ground;
        c.beginPath(); c.moveTo(x - p.w / 2, y); c.lineTo(x - cr, top); c.lineTo(x + cr, top); c.lineTo(x + p.w / 2, y); c.closePath(); c.fill();
        if (!p.hot) continue;
        // Krater und Lavastrom
        c.globalAlpha = (d < 0.2 ? 0.5 : 0.9) * (0.75 + pulse * 0.25);
        c.fillStyle = '#ff7a1f'; c.beginPath(); c.ellipse(x, top, cr, 4, 0, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#ff7a1f'; c.lineWidth = d < 0.2 ? 3 : 6; c.lineJoin = 'round';
        c.beginPath(); c.moveTo(x, top);
        { const h = (y - top) * 0.62, q = p.w * (p.k > 3 ? 0.05 : -0.05); c.bezierCurveTo(x + q, top + h * 0.25, x - q * 0.9, top + h * 0.45, x + q * 0.5, top + h * 0.7); c.quadraticCurveTo(x + q * 1.3, top + h * 0.88, x + q * 1.1, top + h); }
        c.stroke();
        c.strokeStyle = '#ffe08a'; c.lineWidth *= 0.35; c.stroke();
      }
    });
    c.restore();
  }

  const STREAMS = shapes(113, 44, (i, r) => ({ x: i * 34 + r() * 14, v: 60 + r() * 130, n: 5 + Math.floor(r() * 9), o: r() * 900, d: r() < 0.5 ? 0.1 : 0.22, k: Math.floor(r() * 997) }));
  /** Datenstrom: Spalten aus fallenden Zeichen-Klötzchen, dahinter ein Netz. */
  function dataRain(c, v, colors, pulse) {
    c.save();
    c.strokeStyle = colors.accent; c.lineWidth = 1; c.globalAlpha = 0.09 + pulse * 0.05;
    const off = wrap(-v.cam * v.TS * 0.06, 60);
    c.beginPath();
    for (let x = off - 60; x < v.W; x += 60) { c.moveTo(x, 0); c.lineTo(x, v.ground); }
    for (let y = v.ground % 60; y < v.ground; y += 60) { c.moveTo(0, y); c.lineTo(v.W, y); }
    c.stroke();
    for (const s of STREAMS) {
      const x = wrap(s.x - v.cam * v.TS * s.d, 1500) - 20;
      if (x > v.W + 10) continue;
      const len = s.n * 17, y = wrap(s.o + v.time * s.v, v.ground + len) - len;
      let q = s.k;
      for (let i = 0; i < s.n; i++) {
        q = (q * 73 + 41 + Math.floor(v.time * 3) % 7) % 997;
        const yy = y + i * 17;
        if (yy < -14 || yy > v.ground - 10) continue;
        c.globalAlpha = (i + 1) / s.n * (s.d > 0.2 ? 0.5 : 0.28);
        c.fillStyle = i === s.n - 1 ? '#ffffff' : q % 11 === 0 ? '#ff2bd6' : colors.accent;
        // Zeichen aus zwei, drei kleinen Balken
        if (q % 3) c.fillRect(x, yy, 3, 11);
        if (q % 2) c.fillRect(x + 6, yy, 3, 11);
        if (q % 5 < 3) c.fillRect(x, yy + (q % 4) * 3, 9, 2);
      }
    }
    c.restore();
  }

  /** Zahnrad als Pfad: Mitte x/y, Aussenradius r, n Zähne, Drehung rot; mit Loch in der Mitte. */
  function cogPath(c, x, y, r, n, rot, hole) {
    c.beginPath();
    const st = Math.PI * 2 / n, r1 = r * (1 - Math.min(0.22, 2.2 / n));
    for (let i = 0; i < n; i++) {
      const a = rot + i * st;
      [[0, r1], [0.18, r], [0.42, r], [0.6, r1]].forEach((q) => c.lineTo(x + Math.cos(a + q[0] * st) * q[1], y + Math.sin(a + q[0] * st) * q[1]));
    }
    c.closePath();
    if (hole) { c.moveTo(x + r * hole, y); c.arc(x, y, r * hole, 0, Math.PI * 2, true); }
  }
  // d = Tiefe (Mitlauf mit der Kamera), v = Drehtempo, h = Höhe als Anteil über dem Boden
  const COGS = shapes(29, 13, (i, r) => ({ x: i * 210 + r() * 90, h: 0.12 + r() * 0.8, r: 46 + r() * 105, n: 10 + Math.floor(r() * 9), d: i % 3 === 0 ? 0.22 : 0.1, v: (i % 2 ? 1 : -1) * (0.12 + r() * 0.25) }));
  /** Uhrwerk: grosse Zahnräder, dazwischen schwingt im Takt ein Pendel. */
  function clockwork(c, v, colors, pulse) {
    c.save();
    for (const g of COGS) {
      const x = wrap(g.x - v.cam * v.TS * g.d, 2800) - 180;
      if (x > v.W + g.r) continue;
      const y = v.ground * (1 - g.h), near = g.d > 0.2, rot = v.time * g.v + v.cam * g.v * 0.12;
      cogPath(c, x, y, g.r, g.n, rot, 0.62);
      c.globalAlpha = near ? 0.3 : 0.2; c.fillStyle = near ? '#05030a' : colors.accent; c.fill();
      if (!v.soft || near) { c.globalAlpha = (near ? 0.34 : 0.2) + pulse * 0.08; c.strokeStyle = colors.accent; c.lineWidth = near ? 2.5 : 1.5; c.stroke(); }
      // Speichen und Nabe
      c.globalAlpha = near ? 0.34 : 0.2; c.strokeStyle = near ? '#05030a' : colors.accent; c.lineWidth = g.r * 0.1;
      c.beginPath();
      for (let k = 0; k < 3; k++) { const a = rot + k * Math.PI / 3; c.moveTo(x + Math.cos(a) * g.r * 0.64, y + Math.sin(a) * g.r * 0.64); c.lineTo(x - Math.cos(a) * g.r * 0.64, y - Math.sin(a) * g.r * 0.64); }
      c.stroke();
    }
    const px = wrap(620 - v.cam * v.TS * 0.05, v.W + 700) - 200, a = Math.sin(v.time * 2.4) * 0.32, len = v.ground * 0.72;
    c.translate(px, -10); c.rotate(a);
    c.globalAlpha = 0.24; c.strokeStyle = colors.accent; c.lineWidth = 6; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, len); c.stroke();
    c.globalAlpha = 0.3 + pulse * 0.1; c.fillStyle = colors.accent; c.beginPath(); c.arc(0, len, 34, 0, Math.PI * 2); c.fill();
    c.globalAlpha = 0.35; c.fillStyle = '#05030a'; c.beginPath(); c.arc(0, len, 22, 0, Math.PI * 2); c.fill();
    c.restore();
  }

  // ---------------------------------------------------------------------
  // Besondere Böden: Schnee (4), Lava (5), Platine (6), Messing (7)
  // ---------------------------------------------------------------------
  const BULBS = ['#ff5a6e', '#ffd84a', '#5dff9a', '#5ec8ff', '#ff8ae0'];
  /** Verschneiter Boden mit Lichterkette. */
  function snowGround(c, v, pulse) {
    const off = v.cam * v.TS;
    c.save();
    c.fillStyle = '#eef6ff';
    c.beginPath(); c.moveTo(0, v.ground);
    for (let x = 0; x <= v.W + 16; x += 16) {
      const u = (x + off) / 46;
      c.lineTo(x, v.ground + 13 + Math.sin(u) * 4 + Math.sin(u * 0.43 + 1) * 5);
    }
    c.lineTo(v.W, v.ground); c.closePath(); c.fill();
    c.fillStyle = 'rgba(120,160,230,0.25)';
    c.fillRect(0, v.ground, v.W, 3);
    // Lichterkette: durchhängendes Kabel mit bunten Lampen, jede zweite leuchtet im Takt
    const span = v.TS * 5, y0 = v.ground + 34;
    c.strokeStyle = 'rgba(10,14,40,0.7)'; c.lineWidth = 2;
    const first = Math.floor(off / span) - 1;
    c.beginPath();
    for (let k = first; k * span - off < v.W + span; k++) {
      const x = k * span - off;
      c.moveTo(x, y0); c.quadraticCurveTo(x + span / 2, y0 + 34, x + span, y0);
    }
    c.stroke();
    for (let k = first; k * span - off < v.W + span; k++) {
      for (let i = 0; i < 5; i++) {
        const t = (i + 0.5) / 5, x = k * span - off + t * span;
        if (x < -8 || x > v.W + 8) continue;
        const y = y0 + 68 * t * (1 - t) + 6, id = wrap(k * 5 + i, 5), on = wrap(k * 5 + i, 2) === 0;
        c.globalAlpha = (on ? 0.55 + pulse * 0.45 : 1 - pulse * 0.45);
        c.fillStyle = BULBS[id];
        c.beginPath(); c.arc(x, y, 5, 0, Math.PI * 2); c.fill();
        c.globalAlpha *= 0.25;
        c.beginPath(); c.arc(x, y, 11, 0, Math.PI * 2); c.fill();
      }
    }
    c.restore();
  }
  /** Lavaboden: dunkle Kruste, darunter fliessende Glut mit Blasen. */
  function lavaGround(c, v, pulse) {
    const off = v.cam * v.TS, y = v.ground;
    c.save();
    const g = c.createLinearGradient(0, y + 10, 0, v.H);
    g.addColorStop(0, '#ffb03b'); g.addColorStop(0.25, '#ff5a1f'); g.addColorStop(1, '#7a1408');
    c.fillStyle = g; c.fillRect(0, y + 10, v.W, v.H - y);
    // Glutwellen
    c.globalAlpha = 0.35 + pulse * 0.2; c.strokeStyle = '#ffe08a'; c.lineWidth = 3;
    for (let k = 0; k < (v.soft ? 1 : 3); k++) {
      c.beginPath();
      for (let x = 0; x <= v.W + 24; x += 24) { const u = (x + off * (0.7 + k * 0.15)) / 60; const yy = y + 34 + k * 20 + Math.sin(u + v.time * 1.4 + k * 2) * 5; if (x) c.lineTo(x, yy); else c.moveTo(x, yy); }
      c.stroke();
    }
    // Kruste mit gezacktem Rand
    c.globalAlpha = 1; c.fillStyle = '#1a0a0c';
    c.beginPath(); c.moveTo(0, y);
    const first = Math.floor(off / 26);
    for (let k = first - 1; k * 26 - off < v.W + 40; k++) c.lineTo(k * 26 - off, y + 13 + (wrap(k * 37, 11)) * 1.1);
    c.lineTo(v.W + 40, y); c.closePath(); c.fill();
    c.strokeStyle = '#ff8a2b'; c.lineWidth = 2; c.globalAlpha = 0.8; c.stroke();
    c.restore();
  }
  /** Platine: Leiterbahnen, auf denen im Takt Lichtpunkte laufen. */
  function circuitGround(c, v, colors, pulse) {
    const off = v.cam * v.TS, y = v.ground, span = 160;
    c.save();
    c.strokeStyle = colors.accent; c.lineWidth = 2; c.lineJoin = 'round';
    for (let k = Math.floor(off / span) - 1; k * span - off < v.W; k++) {
      const x = k * span - off, h = wrap(k * 53, 4);
      c.globalAlpha = 0.3;
      for (let i = 0; i < 3; i++) {
        const y1 = y + 16 + i * 17, bend = 40 + wrap(k * 31 + i * 17, 60), d = (i + h) % 2 ? 9 : -5;
        c.beginPath(); c.moveTo(x, y1); c.lineTo(x + bend, y1); c.lineTo(x + bend + 9, y1 + d); c.lineTo(x + span - 12, y1 + d); c.lineTo(x + span, y1); c.stroke();
        const t = (v.time * (0.35 + i * 0.1) + wrap(k * 7 + i, 5) / 5) % 1, px = x + t * span;
        c.globalAlpha = 0.55 + pulse * 0.45; c.fillStyle = i === 1 ? '#ff2bd6' : '#ffffff';
        c.fillRect(px - 3, (px - x < bend ? y1 : px - x > span - 12 ? y1 : y1 + d) - 2.5, 7, 5);
        c.globalAlpha = 0.3;
      }
    }
    c.restore();
  }
  /** Messingboden: genietete Platte, darunter drehen sich halbe Zahnräder. */
  function brassGround(c, v, colors, pulse) {
    const off = v.cam * v.TS, y = v.ground, span = 96;
    c.save();
    for (let k = Math.floor(off / span) - 1; k * span - off < v.W + span; k++) {
      const x = k * span - off, r = k % 2 ? 50 : 38, dir = k % 2 ? 1 : -1;
      cogPath(c, x, y + 66, r, k % 2 ? 14 : 11, dir * (v.time * 0.7 + off * 0.004), 0.5);
      c.globalAlpha = 0.4; c.fillStyle = colors.accent; c.fill();
      c.globalAlpha = 0.55; c.strokeStyle = '#0a0608'; c.lineWidth = 2; c.stroke();
    }
    c.globalAlpha = 1;
    const g = c.createLinearGradient(0, y + 2, 0, y + 20);
    g.addColorStop(0, '#d9a24a'); g.addColorStop(0.5, '#8a5a22'); g.addColorStop(1, '#3a2410');
    c.fillStyle = g; c.fillRect(0, y + 2, v.W, 18);
    c.fillStyle = '#fff0c8'; c.globalAlpha = 0.5 + pulse * 0.3; c.fillRect(0, y + 2, v.W, 2);
    for (let k = Math.floor(off / 48) - 1; k * 48 - off < v.W + 48; k++) {
      const x = k * 48 - off;
      c.globalAlpha = 1; c.fillStyle = '#3a2410'; c.beginPath(); c.arc(x, y + 12, 4, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#ffe0a0'; c.beginPath(); c.arc(x - 1, y + 11, 2.2, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  }
  const CORALS = shapes(77, 26, (i, r) => ({ x: i * 96 + r() * 60, h: 60 + r() * 130, k: Math.floor(r() * 3), d: r() < 0.5 ? 0.22 : 0.42, s: r() * 6 }));
  const JELLIES = shapes(99, 7, (i, r) => ({ x: i * 380 + r() * 200, y: 0.12 + r() * 0.4, r: 14 + r() * 18, d: 0.1 + r() * 0.12, s: r() * 6 }));
  const SCHOOL = shapes(55, 14, (i, r) => ({ x: r() * 170, y: r() * 90, s: r() * 6 }));
  /** Riff unter Wasser: Lichtstrahlen, Quallen, Fischschwarm, Korallen und wiegender Tang. */
  function reef(c, v, colors, pulse) {
    c.save();
    // Licht von oben
    c.globalCompositeOperation = 'lighter';
    for (let k = 0; k < (v.soft ? 2 : 4); k++) {
      const x = wrap(k * 400 - v.cam * v.TS * 0.06, v.W + 500) - 250, sw = Math.sin(v.time * 0.4 + k * 1.7) * 40, w = 50 + (k % 3) * 34;
      const g = c.createLinearGradient(0, 0, 0, v.ground);
      g.addColorStop(0, 'rgba(190,255,250,' + (0.13 + pulse * 0.05).toFixed(3) + ')'); g.addColorStop(1, 'rgba(190,255,250,0)');
      c.fillStyle = g; c.beginPath(); c.moveTo(x, -5); c.lineTo(x + w, -5); c.lineTo(x + w * 1.9 - 120 + sw, v.ground); c.lineTo(x - 120 - w * 0.6 + sw, v.ground); c.closePath(); c.fill();
    }
    c.globalCompositeOperation = 'source-over';
    // Quallen: pulsieren im Takt
    for (const j of JELLIES) {
      const x = wrap(j.x - v.cam * v.TS * j.d, 2700) - 100;
      if (x > v.W + 60) continue;
      const y = v.ground * j.y + Math.sin(v.time * 0.7 + j.s) * 18, sq = 1 + Math.sin(v.time * 2.2 + j.s) * 0.12 + pulse * 0.08;
      c.globalAlpha = 0.26; c.fillStyle = colors.accent;
      c.beginPath(); c.ellipse(x, y, j.r * sq, j.r / sq, 0, Math.PI, 0); c.quadraticCurveTo(x, y + j.r * 0.35, x - j.r * sq, y); c.fill();
      c.globalAlpha = 0.2; c.strokeStyle = colors.accent; c.lineWidth = 2;
      for (let t = -2; t <= 2; t++) { c.beginPath(); c.moveTo(x + t * j.r * 0.36, y + 2); c.quadraticCurveTo(x + t * j.r * 0.36 + Math.sin(v.time * 2 + t + j.s) * 9, y + j.r, x + t * j.r * 0.3 + Math.sin(v.time * 1.6 + t) * 12, y + j.r * 2.1); c.stroke(); }
    }
    // Fischschwarm
    if (!v.soft) {
      const sx = wrap(v.W + 300 - v.time * 46 - v.cam * v.TS * 0.14, v.W + 900) - 300, sy = v.ground * 0.34 + Math.sin(v.time * 0.5) * 30;
      c.globalAlpha = 0.3; c.fillStyle = '#ffffff';
      for (const f of SCHOOL) { const x = sx + f.x, y = sy + f.y + Math.sin(v.time * 3 + f.s) * 4; c.beginPath(); c.ellipse(x, y, 8, 3.4, 0, 0, Math.PI * 2); c.moveTo(x + 6, y); c.lineTo(x + 13, y - 4); c.lineTo(x + 13, y + 4); c.closePath(); c.fill(); }
    }
    // Korallen und Tang
    for (const p of CORALS) {
      const x = wrap(p.x - v.cam * v.TS * p.d, 2560) - 120;
      if (x > v.W + 80) continue;
      const near = p.d > 0.3, y = v.ground + 2;
      c.globalAlpha = near ? 0.62 : 0.36; c.fillStyle = c.strokeStyle = colors.ground; c.lineCap = 'round';
      if (p.k === 0) {            // Tang
        for (let q = -1; q <= 1; q++) {
          c.lineWidth = near ? 11 : 7; c.beginPath(); c.moveTo(x + q * 15, y);
          for (let i = 1; i <= 5; i++) c.lineTo(x + q * 15 + Math.sin(v.time * 1.1 + i * 0.8 + p.s + q) * i * 4.4, y - p.h * (0.75 + q * 0.18) * i / 5);
          c.stroke();
        }
      } else if (p.k === 1) {     // Geweihkoralle
        c.lineWidth = near ? 10 : 7;
        [[-0.5, 0.62], [-0.16, 0.95], [0.24, 0.8], [0.56, 0.5]].forEach(([a, l]) => { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + a * p.h * 0.3, y - p.h * l * 0.5, x + a * p.h * 0.8, y - p.h * l * 0.8); c.stroke(); c.beginPath(); c.arc(x + a * p.h * 0.8, y - p.h * l * 0.8, c.lineWidth * 0.8, 0, Math.PI * 2); c.fill(); });
      } else {                    // Fels mit Bogen
        c.beginPath(); c.moveTo(x - p.h * 0.8, y); c.quadraticCurveTo(x - p.h * 0.6, y - p.h * 0.9, x, y - p.h * 0.85); c.quadraticCurveTo(x + p.h * 0.7, y - p.h * 0.8, x + p.h * 0.8, y); c.lineTo(x + p.h * 0.34, y); c.quadraticCurveTo(x + p.h * 0.1, y - p.h * 0.55, x - p.h * 0.2, y); c.closePath(); c.fill();
      }
    }
    c.restore();
  }
  /** Sandboden mit Wellen, Muscheln und Seesternen. */
  function sandGround(c, v, colors, pulse) {
    const off = v.cam * v.TS, y = v.ground;
    c.save();
    const g = c.createLinearGradient(0, y, 0, v.H);
    g.addColorStop(0, '#e8cf94'); g.addColorStop(0.16, '#b08a56'); g.addColorStop(1, colors.ground);
    c.fillStyle = g; c.fillRect(0, y + 1, v.W, v.H - y);
    c.fillStyle = '#fff6d8'; c.globalAlpha = 0.75 + pulse * 0.25; c.fillRect(0, y, v.W, 3);
    c.strokeStyle = '#6a4a2a'; c.lineWidth = 2.5;
    for (let k = 0; k < (v.soft ? 1 : 3); k++) {
      c.globalAlpha = 0.28 - k * 0.06; c.beginPath();
      for (let x = 0; x <= v.W + 20; x += 20) { const u = (x + off) / 46, yy = y + 20 + k * 19 + Math.sin(u + k * 1.9) * 4; if (x) c.lineTo(x, yy); else c.moveTo(x, yy); }
      c.stroke();
    }
    for (let k = Math.floor(off / 150) - 1; k * 150 - off < v.W + 40; k++) {
      const x = k * 150 - off + wrap(k * 47, 70), yy = y + 26 + wrap(k * 31, 26), t = wrap(k * 7, 3);
      c.globalAlpha = 0.9; c.lineWidth = 1.5; c.strokeStyle = '#5a3a22';
      if (t === 0) { c.fillStyle = '#ff8a6a'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + k, r = i % 2 ? 4.5 : 10; c.lineTo(x + Math.cos(a) * r, yy + Math.sin(a) * r); } c.closePath(); c.fill(); c.stroke(); }
      else if (t === 1) { c.fillStyle = '#ffe9f0'; c.beginPath(); c.arc(x, yy, 9, Math.PI, 0); c.closePath(); c.fill(); c.stroke(); c.beginPath(); [-5, 0, 5].forEach((d) => { c.moveTo(x, yy); c.lineTo(x + d, yy - 7); }); c.stroke(); }
      else { c.fillStyle = '#d8c0a0'; c.beginPath(); c.ellipse(x, yy, 7, 4.5, 0.4, 0, Math.PI * 2); c.fill(); c.stroke(); }
    }
    c.restore();
  }
  /** Kleiner Tang auf einem Block (x, y = linke obere Ecke). */
  function weedCap(c, x, y, TS, seed, time) {
    if (wrap(seed * 7, 3) === 0) return;
    c.save(); c.lineCap = 'round'; c.lineWidth = 4;
    for (let i = 0; i < 2 + wrap(seed * 5, 2); i++) {
      const bx = x + TS * (0.22 + i * 0.27), h = 7 + wrap(seed * 11 + i * 5, 7), sw = Math.sin(time * 1.6 + seed + i) * 3;
      c.strokeStyle = i % 2 ? '#2fc98a' : '#1f9a78'; c.beginPath(); c.moveTo(bx, y); c.quadraticCurveTo(bx + sw * 0.3, y - h * 0.6, bx + sw, y - h); c.stroke();
    }
    c.restore();
  }
  /** Seeigel (feste Säge) und Kugelfisch (Pendelsäge) in der Unterwasserwelt; Mitte 0,0. */
  function urchin(c, r, time) {
    c.save(); c.rotate(Math.sin(time * 1.4) * 0.2);
    c.strokeStyle = '#1a0a2c'; c.lineWidth = r * 0.2; c.lineCap = 'round'; c.beginPath();
    for (let i = 0; i < 14; i++) { const a = i * Math.PI / 7, q = r * (1.08 + 0.08 * Math.sin(time * 4 + i * 2)); c.moveTo(0, 0); c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.stroke();
    c.strokeStyle = '#d88aff'; c.lineWidth = r * 0.08; c.stroke();
    c.fillStyle = '#4a1a6a'; c.strokeStyle = '#1a0a2c'; c.lineWidth = r * 0.12; c.beginPath(); c.arc(0, 0, r * 0.6, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = '#e8b0ff'; c.beginPath(); c.arc(-r * 0.18, -r * 0.18, r * 0.14, 0, Math.PI * 2); c.fill();
    c.restore();
  }
  function puffer(c, r, time) {
    c.save(); c.lineJoin = 'round';
    const q = r * (1 + Math.sin(time * 5) * 0.04);
    c.fillStyle = '#ffb03b'; c.strokeStyle = '#2a1406'; c.lineWidth = r * 0.11;
    c.beginPath(); c.moveTo(q * 0.75, 0); c.lineTo(q * 1.35, -q * 0.36 + Math.sin(time * 12) * q * 0.1); c.lineTo(q * 1.35, q * 0.36 + Math.sin(time * 12) * q * 0.1); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); for (let i = 0; i < 28; i++) { const a = i * Math.PI / 14, d = i % 2 ? q * 0.84 : q * 1.12; c.lineTo(Math.cos(a) * d, Math.sin(a) * d); } c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#fff3d0'; c.beginPath(); c.arc(0, q * 0.1, q * 0.7, 0.15 * Math.PI, 0.85 * Math.PI); c.closePath(); c.fill();
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(-q * 0.4, -q * 0.2, q * 0.22, 0, Math.PI * 2); c.fill(); c.lineWidth = r * 0.07; c.stroke();
    c.fillStyle = '#10142e'; c.beginPath(); c.arc(-q * 0.46, -q * 0.18, q * 0.1, 0, Math.PI * 2); c.fill();
    c.lineWidth = r * 0.1; c.beginPath(); c.moveTo(-q * 0.62, -q * 0.44); c.lineTo(-q * 0.22, -q * 0.36); c.moveTo(-q * 0.72, q * 0.18); c.lineTo(-q * 0.42, q * 0.14); c.stroke();
    c.restore();
  }
  const TENTS = shapes(61, 16, (i, r) => ({ x: i * 170 + r() * 90, w: 90 + r() * 90, h: 60 + r() * 70, k: Math.floor(r() * 3), d: r() < 0.5 ? 0.24 : 0.4 }));
  /** Jahrmarkt: Riesenrad, Zelte und Lichterketten, die im Takt blinken. */
  function fair(c, v, colors, pulse) {
    c.save();
    // Riesenrad
    const R = v.ground * 0.36, x = wrap(v.W * 0.62 - v.cam * v.TS * 0.05, v.W + R * 3) - R, y = v.ground - R * 1.12, rot = v.time * 0.16 + v.cam * 0.01;
    c.strokeStyle = colors.accent; c.lineCap = 'round';
    c.globalAlpha = 0.3; c.lineWidth = 7; c.beginPath(); c.moveTo(x, y); c.lineTo(x - R * 0.5, v.ground); c.moveTo(x, y); c.lineTo(x + R * 0.5, v.ground); c.stroke();
    c.lineWidth = 4; c.beginPath(); c.arc(x, y, R, 0, Math.PI * 2); c.moveTo(x + R * 0.86, y); c.arc(x, y, R * 0.86, 0, Math.PI * 2); c.stroke();
    c.globalAlpha = 0.18; c.lineWidth = 2; c.beginPath();
    for (let i = 0; i < 12; i++) { const a = rot + i * Math.PI / 6; c.moveTo(x, y); c.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); } c.stroke();
    for (let i = 0; i < 12; i++) {
      const a = rot + i * Math.PI / 6, gx = x + Math.cos(a) * R, gy = y + Math.sin(a) * R, sw = Math.sin(v.time * 1.4 + i) * 0.12;
      c.globalAlpha = 0.5; c.fillStyle = BULBS[i % 5];
      c.save(); c.translate(gx, gy); c.rotate(sw); c.beginPath(); c.moveTo(-9, 5); c.lineTo(9, 5); c.lineTo(7, 17); c.lineTo(-7, 17); c.closePath(); c.fill(); c.beginPath(); c.arc(0, 5, 10, Math.PI, 0); c.fill(); c.restore();
      if (!v.soft) { c.globalAlpha = i % 2 ? 0.35 + pulse * 0.6 : 0.95 - pulse * 0.6; c.beginPath(); c.arc(x + Math.cos(a + 0.26) * R * 0.93, y + Math.sin(a + 0.26) * R * 0.93, 3.5, 0, Math.PI * 2); c.fill(); }
    }
    // Zelte mit Streifen und Fähnchen
    for (const t of TENTS) {
      const tx = wrap(t.x - v.cam * v.TS * t.d, 2720) - 180;
      if (tx > v.W + 20) continue;
      const near = t.d > 0.3, top = v.ground - t.h, roof = t.h * 0.46, n = 6;
      c.globalAlpha = near ? 0.6 : 0.34; c.fillStyle = colors.ground; c.fillRect(tx, top + roof, t.w, t.h - roof);
      c.beginPath(); c.moveTo(tx - 10, top + roof); c.quadraticCurveTo(tx + t.w * 0.4, top + roof * 0.7, tx + t.w / 2, top); c.quadraticCurveTo(tx + t.w * 0.6, top + roof * 0.7, tx + t.w + 10, top + roof); c.closePath(); c.fill();
      c.globalAlpha = near ? 0.34 : 0.2; c.fillStyle = BULBS[t.k];
      for (let i = 0; i < n; i += 2) { const a = tx + i * t.w / n; c.fillRect(a, top + roof, t.w / n, t.h - roof); c.beginPath(); c.moveTo(a, top + roof); c.lineTo(tx + t.w / 2, top); c.lineTo(a + t.w / n, top + roof); c.closePath(); c.fill(); }
      c.globalAlpha = 0.6; c.beginPath(); c.moveTo(tx + t.w / 2, top - 20); c.lineTo(tx + t.w / 2 + 14 + Math.sin(v.time * 5 + t.x) * 3, top - 15); c.lineTo(tx + t.w / 2, top - 9); c.closePath(); c.fill(); c.fillRect(tx + t.w / 2 - 1, top - 20, 2, 21);
    }
    // Lichterketten quer über den Himmel
    const span = 260, off = v.cam * v.TS * 0.5, y0 = v.H * 0.1;
    c.globalAlpha = 0.5; c.strokeStyle = colors.ground; c.lineWidth = 2; c.beginPath();
    for (let k = Math.floor(off / span) - 1; k * span - off < v.W + span; k++) { const a = k * span - off; c.moveTo(a, y0); c.quadraticCurveTo(a + span / 2, y0 + 62, a + span, y0); } c.stroke();
    for (let k = Math.floor(off / span) - 1; k * span - off < v.W + span; k++) for (let i = 0; i < 7; i++) {
      const t = (i + 0.5) / 7, bx = k * span - off + t * span, id = wrap(k * 7 + i, 5);
      if (bx < -8 || bx > v.W + 8) continue;
      c.globalAlpha = wrap(k * 7 + i, 2) ? 0.4 + pulse * 0.6 : 1 - pulse * 0.5; c.fillStyle = BULBS[id]; c.beginPath(); c.arc(bx, y0 + 124 * t * (1 - t) + 5, 4.5, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  }
  /** Bretterboden mit rot-weisser Blende und Glühbirnen. */
  function plankGround(c, v, colors, pulse) {
    const off = v.cam * v.TS, y = v.ground;
    c.save();
    const g = c.createLinearGradient(0, y, 0, v.H);
    g.addColorStop(0, '#b0703a'); g.addColorStop(0.3, '#7a4420'); g.addColorStop(1, '#2a1408');
    c.fillStyle = g; c.fillRect(0, y + 1, v.W, v.H - y);
    for (let k = Math.floor(off / 30) - 1; k * 30 - off < v.W + 30; k++) {
      const x = k * 30 - off;
      c.fillStyle = wrap(k, 2) ? '#f4ead8' : '#d8344a'; c.beginPath(); c.moveTo(x, y + 3); c.lineTo(x + 30, y + 3); c.lineTo(x + 30, y + 15); c.arc(x + 15, y + 15, 15, 0, Math.PI); c.closePath(); c.fill();
      c.globalAlpha = wrap(k, 2) ? 0.45 + pulse * 0.55 : 1 - pulse * 0.45; c.fillStyle = '#ffe9a0'; c.beginPath(); c.arc(x, y + 8, 3.6, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1;
    }
    c.globalAlpha = 0.5; c.strokeStyle = '#2a1408'; c.lineWidth = 2; c.beginPath();
    for (let k = Math.floor(off / 110) - 1; k * 110 - off < v.W + 110; k++) { const x = k * 110 - off; c.moveTo(x, y + 34); c.lineTo(x, y + 62); c.moveTo(x + 55, y + 62); c.lineTo(x + 55, y + 92); }
    c.moveTo(0, y + 33); c.lineTo(v.W, y + 33); c.moveTo(0, y + 62); c.lineTo(v.W, y + 62); c.stroke();
    c.globalAlpha = 0.9; c.fillStyle = '#fff6dc'; c.fillRect(0, y, v.W, 3);
    c.restore();
  }
  /** Schneehaube auf einem Block (x, y = linke obere Ecke). left/right = freie Seite. */
  // ----- Konzertsaal (Welt 11) -------------------------------------------------
  /** Saal: Orgelpfeifen, Ränge mit Publikum, Kronleuchter, Scheinwerfer und ein Vorhang; alles wippt im Takt. */
  function hall(c, v, colors, pulse) {
    const cam = v.cam * v.TS;
    c.save();
    // Orgel im Hintergrund
    const W0 = 620, o0 = cam * 0.06, base = v.ground - 40;
    for (let k = Math.floor(o0 / W0) - 1; k * W0 - o0 < v.W + W0; k++) {
      const x = k * W0 - o0;
      for (let i = 0; i < 15; i++) {
        const q = Math.abs(i - 7) / 7, h = v.ground * (0.72 - 0.34 * Math.sin(q * Math.PI * 0.5) + (i % 2) * 0.05), px = x + 90 + i * 30;
        c.globalAlpha = 0.2; c.fillStyle = i % 3 ? '#d8a84a' : '#ffe0a0'; c.fillRect(px, base - h, 22, h);
        c.globalAlpha = 0.28; c.fillStyle = colors.ground; c.beginPath(); c.moveTo(px + 4, base - h * 0.2); c.lineTo(px + 11, base - h * 0.2 - 16); c.lineTo(px + 18, base - h * 0.2); c.closePath(); c.fill();
      }
      c.globalAlpha = 0.34; c.fillStyle = colors.ground; c.fillRect(x + 70, base - 26, 490, 70);
    }
    // Ränge mit Köpfen
    const W1 = 190, o1 = cam * 0.15, y1 = v.ground * 0.56;
    for (let k = Math.floor(o1 / W1) - 1; k * W1 - o1 < v.W + W1; k++) {
      const x = k * W1 - o1;
      c.globalAlpha = 0.42; c.fillStyle = colors.ground;
      for (let i = 0; i < 6; i++) { const bob = v.soft ? 0 : (wrap(k + i, 2) ? pulse : 1 - pulse) * 4; c.beginPath(); c.arc(x + 20 + i * 30, y1 - 8 - bob, 10, 0, Math.PI * 2); c.fill(); c.fillRect(x + 9 + i * 30, y1 - 3 - bob, 22, 14); }
      c.globalAlpha = 0.5; c.beginPath(); c.moveTo(x, y1); c.quadraticCurveTo(x + W1 / 2, y1 + 16, x + W1, y1); c.lineTo(x + W1, y1 + 38); c.quadraticCurveTo(x + W1 / 2, y1 + 54, x, y1 + 38); c.closePath(); c.fill();
      c.globalAlpha = 0.55; c.strokeStyle = '#ffd88a'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y1); c.quadraticCurveTo(x + W1 / 2, y1 + 16, x + W1, y1); c.stroke();
      c.globalAlpha = 0.35 + pulse * 0.4; c.fillStyle = '#ffe9a0'; c.beginPath(); c.arc(x, y1 + 20, 5, 0, Math.PI * 2); c.fill();
      c.globalAlpha = 0.4; c.fillStyle = colors.ground; c.fillRect(x - 7, y1 + 38, 14, v.ground - y1 - 38);
    }
    // Scheinwerfer
    if (!v.soft) for (let i = 0; i < 4; i++) {
      const x = v.W * (0.14 + i * 0.25), a = Math.sin(v.time * (0.5 + i * 0.13) + i * 2) * 0.42, L = v.ground * 1.15;
      c.save(); c.translate(x, -10); c.rotate(a);
      const g = c.createLinearGradient(0, 0, 0, L); g.addColorStop(0, i % 2 ? 'rgba(255,240,190,0.30)' : 'rgba(255,190,230,0.24)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.globalAlpha = 0.5 + pulse * 0.5; c.fillStyle = g; c.beginPath(); c.moveTo(-8, 0); c.lineTo(8, 0); c.lineTo(L * 0.2, L); c.lineTo(-L * 0.2, L); c.closePath(); c.fill();
      c.restore();
    }
    // Kronleuchter
    const W2 = 560, o2 = cam * 0.28;
    for (let k = Math.floor(o2 / W2) - 1; k * W2 - o2 < v.W + W2; k++) {
      const x = k * W2 - o2 + 280, y = v.ground * 0.2 + wrap(k, 2) * 26, sw = Math.sin(v.time * 0.9 + k) * 0.04;
      c.save(); c.translate(x, 0); c.rotate(sw);
      c.globalAlpha = 0.55; c.strokeStyle = '#ffd88a'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, y); c.moveTo(-46, y + 4); c.quadraticCurveTo(0, y + 34, 46, y + 4); c.moveTo(-24, y - 8); c.quadraticCurveTo(0, y + 14, 24, y - 8); c.stroke();
      for (let i = 0; i < 7; i++) { const lx = -46 + i * 15.3, ly = y + 4 + 15 * (1 - Math.pow((i - 3) / 3, 2)); c.globalAlpha = 0.55 + pulse * 0.45; c.fillStyle = '#fff0b0'; c.beginPath(); c.arc(lx, ly - 7, 4.2, 0, Math.PI * 2); c.fill(); }
      c.restore();
    }
    // Vorhang oben
    const W3 = 120, o3 = cam * 0.42;
    for (let k = Math.floor(o3 / W3) - 1; k * W3 - o3 < v.W + W3; k++) {
      const x = k * W3 - o3;
      c.globalAlpha = 0.85; c.fillStyle = wrap(k, 2) ? '#8a1428' : '#a01a30'; c.beginPath(); c.moveTo(x, -2); c.lineTo(x + W3, -2); c.lineTo(x + W3, 14); c.quadraticCurveTo(x + W3 / 2, 54 + Math.sin(v.time * 1.2 + k) * 2, x, 14); c.closePath(); c.fill();
      c.strokeStyle = '#ffd88a'; c.lineWidth = 3; c.beginPath(); c.moveTo(x + W3, 14); c.quadraticCurveTo(x + W3 / 2, 54 + Math.sin(v.time * 1.2 + k) * 2, x, 14); c.stroke();
      c.fillStyle = '#ffd88a'; c.beginPath(); c.arc(x, 17, 5, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  }
  /** Klavier als Boden: eine weisse Taste pro Kachel, schwarze dazwischen wie auf einem echten Klavier. */
  function pianoGround(c, v, colors, pulse) {
    const off = v.cam * v.TS, y = v.ground, T = v.TS, h = Math.min(88, v.H - y);
    c.save();
    c.fillStyle = '#1a1018'; c.fillRect(0, y, v.W, v.H - y);
    for (let k = Math.floor(off / T) - 1; k * T - off < v.W + T; k++) {
      const x = k * T - off;
      c.fillStyle = '#d9cdb6'; c.fillRect(x + 1, y + 4, T - 2, h - 8); c.fillStyle = '#fdf6e6'; c.fillRect(x + 1, y + 4, T - 2, h - 16);
    }
    for (let k = Math.floor(off / T) - 1; k * T - off < v.W + T; k++) {
      const n = wrap(k, 7);
      if (n === 2 || n === 6) continue;
      const x = (k + 1) * T - off;
      c.fillStyle = '#17131f'; c.fillRect(x - 11, y + 4, 22, h * 0.52); c.fillStyle = '#3a3350'; c.fillRect(x - 8, y + 5, 16, h * 0.4);
    }
    c.fillStyle = '#a01a30'; c.fillRect(0, y, v.W, 5);
    c.globalAlpha = 0.5 + pulse * 0.5; c.fillStyle = colors.accent; c.fillRect(0, y - 1, v.W, 2.5);
    c.restore();
  }
  function snowCap(c, x, y, TS, left, right, seed) {
    c.fillStyle = '#f4f9ff';
    c.beginPath();
    const l = left ? -3 : 0, r = right ? 3 : 0;
    c.moveTo(x + l, y + 5);
    c.quadraticCurveTo(x + l, y - 4, x + l + 7, y - 4);
    c.lineTo(x + TS + r - 7, y - 4);
    c.quadraticCurveTo(x + TS + r, y - 4, x + TS + r, y + 5);
    const n = 4, w = (TS + r - l) / n;
    for (let i = n; i > 0; i--) {
      const d = 4 + ((seed * 7 + i * 13) % 5) * 1.6;
      c.quadraticCurveTo(x + l + (i - 0.5) * w, y + 5 + d, x + l + (i - 1) * w, y + 5);
    }
    c.closePath(); c.fill();
  }

  // ---------------------------------------------------------------------
  // Bosse: Mitte = (0, 0), Radius r. mad = 0…1 (wütender bei weniger Leben), hurt = 0…1
  // ---------------------------------------------------------------------
  // ----- Weltall (Welt 12): Planeten, Raumstation, Mondboden, Asteroiden -----
  const ROCKS = shapes(121, 26, (i, r) => ({ x: i * 110 + r() * 80, y: 0.1 + r() * 0.62, r: 5 + r() * 15, d: 0.1 + r() * 0.2, s: r() * 6 }));
  const RIDGE = shapes(131, 18, (i, r) => ({ x: i * 150 + r() * 60, w: 170 + r() * 150, h: 34 + r() * 60, d: i % 2 ? 0.16 : 0.3 }));
  function planet(c, x, y, r, a, b, ring) {
    const g = c.createRadialGradient(x - r * 0.4, y - r * 0.45, r * 0.1, x, y, r);
    g.addColorStop(0, a); g.addColorStop(1, b);
    const half = (from, to) => { c.save(); c.translate(x, y); c.rotate(-0.32); c.scale(1, 0.28); c.strokeStyle = ring; c.lineWidth = r * 0.2; c.beginPath(); c.arc(0, 0, r * 1.62, from, to); c.stroke(); c.globalAlpha *= 0.5; c.lineWidth = r * 0.1; c.beginPath(); c.arc(0, 0, r * 1.95, from, to); c.stroke(); c.restore(); };
    if (ring) half(Math.PI, Math.PI * 2);
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    c.save(); c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.clip(); c.globalAlpha *= 0.22; c.fillStyle = '#ffffff'; for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(x, y - r * 0.6 + i * r * 0.42, r * 1.1, r * 0.09, -0.32, 0, Math.PI * 2); c.fill(); } c.restore();
    if (ring) half(0, Math.PI);
  }
  function asteroid(c, r, time, seed) {
    c.save(); c.rotate(time * (0.8 + (Math.abs(seed) % 3) * 0.3) * (Math.floor(seed) % 2 ? -1 : 1) + seed);
    c.fillStyle = '#6a5a56'; c.strokeStyle = '#ffd8b0'; c.lineWidth = 2.5; c.lineJoin = 'round'; c.beginPath();
    for (let i = 0; i < 11; i++) { const a = i / 11 * Math.PI * 2, q = r * (0.86 + 0.2 * Math.sin(i * 2.7 + seed * 1.3)); c.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
    c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#4a3c3c'; [[-0.3, -0.25, 0.24], [0.32, 0.12, 0.18], [-0.1, 0.42, 0.14]].forEach((q) => { c.beginPath(); c.arc(q[0] * r, q[1] * r, q[2] * r, 0, Math.PI * 2); c.fill(); });
    c.restore();
  }
  function space(c, v, colors, pulse) {
    const cam = v.cam * v.TS, G = v.ground;
    c.save();
    // Nebel
    if (!v.soft) for (let i = 0; i < 4; i++) { const x = wrap(i * 420 - cam * 0.02, v.W + 700) - 350, y = G * (0.2 + (i % 3) * 0.22), g = c.createRadialGradient(x, y, 0, x, y, 280); g.addColorStop(0, ['rgba(255,110,200,0.17)', 'rgba(90,170,255,0.17)', 'rgba(160,110,255,0.19)', 'rgba(90,255,214,0.11)'][i]); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - 280, y - 280, 560, 560); }
    // Sterne in zwei Ebenen
    for (let i = 0; i < 70; i++) { const d = i % 3 ? 0.03 : 0.07, x = wrap(i * 173.3 - cam * d, v.W + 40) - 20, y = (i * 97.7) % (G * 0.94), tw = 0.35 + 0.65 * Math.abs(Math.sin(v.time * (0.8 + i % 5 * 0.3) + i)); c.globalAlpha = tw * 0.8; c.fillStyle = i % 9 === 0 ? colors.accent : '#ffffff'; const q = i % 7 === 0 ? 2.6 : 1.5; c.fillRect(x, y, q, q); }
    // Planeten ziehen langsam vorbei
    c.globalAlpha = 0.85;
    const W = v.W + 900, P = [[120, 0.24, 62, '#ffd9a0', '#b0603a', 'rgba(255,226,180,0.75)', 0.05], [760, 0.42, 30, '#c0f0ff', '#2a6ab0', '', 0.075], [1180, 0.2, 42, '#ff9ac8', '#7a2a8a', '', 0.06], [1520, 0.34, 26, '#c8ffb0', '#2a8a5a', 'rgba(200,255,220,0.6)', 0.09]];
    P.forEach((p) => { const x = wrap(p[0] - cam * p[6], W) - 300; planet(c, x, G * p[1], p[2], p[3], p[4], p[5]); });
    // Raumstation
    const sx = wrap(560 - cam * 0.1, 1700) - 300, sy = G * 0.5 + Math.sin(v.time * 0.5) * 6;
    c.save(); c.translate(sx, sy); c.rotate(-0.08); c.globalAlpha = 0.8; c.fillStyle = '#b8c4dc'; c.fillRect(-54, -7, 108, 14); c.fillStyle = '#e8eefc'; c.beginPath(); c.arc(0, 0, 21, 0, Math.PI * 2); c.fill(); c.fillStyle = '#2a4a8a';
    [-98, 58].forEach((x) => { c.fillStyle = '#2a4a8a'; c.fillRect(x, -24, 40, 48); c.strokeStyle = '#8ab8ff'; c.lineWidth = 1.5; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(x + i * 10, -24); c.lineTo(x + i * 10, 24); c.stroke(); } c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 40, 0); c.stroke(); });
    c.fillStyle = Math.floor(v.time * 1.6) % 2 ? '#ff5a5a' : '#5a1a1a'; c.beginPath(); c.arc(0, -26, 4, 0, Math.PI * 2); c.fill(); c.fillStyle = '#5ec8ff'; [-9, 0, 9].forEach((x) => { c.beginPath(); c.arc(x, 0, 3, 0, Math.PI * 2); c.fill(); }); c.restore();
    // Sternschnuppe
    if (!v.soft) { const q = wrap(v.time * 0.31, 1.9); if (q < 0.5) { const n = Math.floor(v.time * 0.31 / 1.9), x = v.W * (0.3 + (n * 0.37 % 0.6)) + q * 380, y = G * 0.08 + q * 190, g = c.createLinearGradient(x, y, x - 90, y - 45); g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.globalAlpha = 1 - q * 1.6 > 0 ? 1 - q * 1.6 : 0; c.strokeStyle = g; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 90, y - 45); c.stroke(); } }
    // kleine Felsen
    ROCKS.forEach((o) => { const x = wrap(o.x - cam * o.d, 2860) - 40; if (x > v.W + 40) return; c.save(); c.globalAlpha = 0.4; c.translate(x, G * o.y + Math.sin(v.time * 0.6 + o.s) * 6); c.rotate(v.time * 0.2 + o.s); c.fillStyle = '#8a8098'; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, q = o.r * (0.8 + 0.3 * Math.sin(i * 2.3 + o.s)); c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); c.fill(); c.restore(); });
    // Kraterränder am Horizont
    RIDGE.forEach((o) => { const x = wrap(o.x - cam * o.d, 2700) - 330; if (x > v.W) return; c.globalAlpha = o.d > 0.2 ? 0.75 : 0.42; c.fillStyle = o.d > 0.2 ? '#4a4a66' : '#6a6a8c'; c.beginPath(); c.moveTo(x, G + 60); c.lineTo(x, G + 2); c.quadraticCurveTo(x + o.w * 0.22, G - o.h, x + o.w * 0.34, G - o.h); c.quadraticCurveTo(x + o.w * 0.5, G - o.h * 0.62, x + o.w * 0.66, G - o.h); c.quadraticCurveTo(x + o.w * 0.78, G - o.h, x + o.w, G + 2); c.lineTo(x + o.w, G + 60); c.closePath(); c.fill(); });
    c.restore();
  }
  function moonGround(c, v, colors, pulse) {
    const off = v.cam * v.TS, y = v.ground;
    c.save();
    const g = c.createLinearGradient(0, y, 0, v.H); g.addColorStop(0, '#b6b8cc'); g.addColorStop(0.35, '#8486a2'); g.addColorStop(1, '#3a3b56'); c.fillStyle = g; c.fillRect(0, y, v.W, v.H - y);
    for (let k = Math.floor(off / 96) - 1; k * 96 - off < v.W + 96; k++) {
      const s1 = Math.abs(Math.sin(k * 12.9898) * 43758.5) % 1, s2 = Math.abs(Math.sin(k * 78.233) * 12543.1) % 1, x = k * 96 - off + s1 * 40, r = 10 + s2 * 20, cy = y + 17 + s1 * 38;
      c.fillStyle = '#6c6e8a'; c.beginPath(); c.ellipse(x, cy, r, r * 0.36, 0, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#d4d6e8'; c.lineWidth = 2; c.beginPath(); c.ellipse(x, cy + 1, r, r * 0.36, 0, 0.1, Math.PI - 0.1); c.stroke();
      if (s2 > 0.55) { c.fillStyle = '#9a9cb6'; c.beginPath(); c.ellipse(x + 46, y + 3, 9 + s1 * 8, 5, 0, Math.PI, 0); c.fill(); }
    }
    c.fillStyle = '#eceefa'; c.fillRect(0, y - 1, v.W, 3); c.globalAlpha = 0.35 + pulse * 0.5; c.fillStyle = colors.accent; c.fillRect(0, y - 1, v.W, 3);
    c.restore();
  }

  const BOSS_NAMES = ['', 'Frostkönig', 'Glutkern', 'Störbild', 'Taktgeber', 'Stachelbold', 'Wandler', 'Sternschlund', 'Zeitfresser', 'Tiefenkrake', 'Zampano', 'Maestro', 'Mondkaiser'];
  // Funken, wenn er getroffen wird
  const BOSS_COLORS = [['#ffffff'], ['#d8f4ff', '#6cc4ff'], ['#ff8a2b', '#ffe28a'], ['#2bf0ff', '#ff2bd6'], ['#ffcf6b', '#d98a3a'], ['#ff4f9a', '#8a9bff'], ['#5ee6ff', '#ffe14a'], ['#b980ff', '#ffb86b'], ['#ffe0a0', '#5effd8'], ['#ff7ab8', '#7a3ad0'], ['#ffd84a', '#d8344a'], ['#fff4c8', '#c9a0ff'], ['#fff2b8', '#8fa0ff']];
  /** Abstand vom Mittelpunkt zum Rand eines n-Ecks in Richtung a. */
  function edge(n, a) { const q = 2 * Math.PI / n; return Math.cos(Math.PI / n) / Math.cos(((a % q) + q) % q - Math.PI / n); }
  function face(c, r, look, mad, col) {
    // zwei schräge Augen und ein gezackter Mund
    c.fillStyle = col;
    [-1, 1].forEach((s) => {
      c.beginPath();
      c.moveTo(s * r * 0.5, -r * (0.26 + mad * 0.08)); c.lineTo(s * r * 0.13, -r * (0.12 - mad * 0.05)); c.lineTo(s * r * 0.16, r * 0.04); c.lineTo(s * r * 0.46, r * 0.02);
      c.closePath(); c.fill();
    });
    c.fillStyle = '#10142e';
    [-1, 1].forEach((s) => { c.beginPath(); c.arc(s * r * 0.3 + look * r * 0.06, -r * 0.05, r * 0.06, 0, Math.PI * 2); c.fill(); });
    c.fillStyle = col;
    c.beginPath(); c.moveTo(-r * 0.36, r * 0.24);
    for (let i = 0; i <= 6; i++) c.lineTo(-r * 0.36 + i * r * 0.12, r * (i % 2 ? 0.36 + mad * 0.06 : 0.24));
    c.lineTo(r * 0.3, r * (0.46 + mad * 0.1)); c.lineTo(-r * 0.3, r * (0.46 + mad * 0.1)); c.closePath(); c.fill();
  }
  function boss(c, kind, r, time, beat, mad, hurt) {
    c.save();
    c.lineJoin = 'round';
    if (hurt > 0) c.translate(Math.sin(time * 90) * r * 0.08 * hurt, Math.cos(time * 77) * r * 0.05 * hurt);
    const sc = 1 + beat * 0.05;
    c.scale(sc, sc);
    if (kind === 2) {
      // Glutkern: Kugel aus Lava mit Flammenzacken
      const n = 16;
      c.fillStyle = hurt > 0.5 ? '#ffffff' : '#ff6a1f';
      c.beginPath();
      for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n + time * 0.5, rr = i % 2 ? r * 0.86 : r * (1.16 + 0.1 * Math.sin(time * 6 + i)); c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
      c.closePath(); c.fill();
      const g = c.createRadialGradient(-r * 0.2, -r * 0.3, r * 0.1, 0, 0, r * 0.9);
      g.addColorStop(0, '#ffb347'); g.addColorStop(0.6, '#c22a0a'); g.addColorStop(1, '#4a0a05');
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * 0.86, 0, Math.PI * 2); c.fill();
      face(c, r, Math.sin(time), mad, '#ffe9a0');
    } else if (kind === 3) {
      // Störbild: Würfel aus verrutschten Streifen mit einem Auge
      const h = r * 0.28;
      for (let i = 0; i < 7; i++) {
        const dx = Math.sin(time * 9 + i * 2.3) > 0.72 - mad * 0.3 ? Math.sin(i * 9 + Math.floor(time * 12)) * r * 0.3 : 0;
        c.fillStyle = hurt > 0.5 ? '#ffffff' : i % 2 ? '#251050' : '#381a78';
        c.fillRect(-r + dx, -r + i * h, r * 2, h + 1);
        c.fillStyle = i % 2 ? '#ff2bd6' : '#2bf0ff';
        c.fillRect(-r + dx - 4, -r + i * h, 5, h); c.fillRect(r + dx - 1, -r + i * h, 5, h);
      }
      c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(0, 0, r * 0.5, r * (0.34 - 0.3 * Math.max(0, Math.sin(time * 1.7) - 0.96) * 25), 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = mad > 0.5 ? '#ff2b5a' : '#10142e'; c.beginPath(); c.arc(-r * 0.12, Math.sin(time * 2) * r * 0.06, r * 0.18, 0, Math.PI * 2); c.fill();
    } else if (kind === 4) {
      // Taktgeber: böses Metronom mit schwingendem Pendel
      const swing = Math.sin(time * (3.2 + mad * 2.6)) * 0.62;
      c.strokeStyle = '#1a0c06'; c.lineWidth = r * 0.07;
      cogPath(c, r * 0.78, r * 0.52, r * 0.42, 10, time * 1.4, 0.35); c.fillStyle = '#b87a2a'; c.fill(); c.stroke();
      cogPath(c, -r * 0.82, r * 0.6, r * 0.34, 9, -time * 1.8, 0.35); c.fillStyle = '#d9a24a'; c.fill(); c.stroke();
      const g = c.createLinearGradient(-r, 0, r, 0);
      g.addColorStop(0, '#6a2e14'); g.addColorStop(0.5, '#b0602a'); g.addColorStop(1, '#4a1c0c');
      c.fillStyle = hurt > 0.5 ? '#ffffff' : g;
      c.beginPath(); c.moveTo(-r * 0.36, -r); c.lineTo(r * 0.36, -r); c.lineTo(r * 0.86, r * 0.92); c.lineTo(-r * 0.86, r * 0.92); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#ffcf6b'; c.fillRect(-r * 0.94, r * 0.84, r * 1.88, r * 0.2); c.strokeRect(-r * 0.94, r * 0.84, r * 1.88, r * 0.2);
      c.beginPath(); c.moveTo(-r * 0.36, -r); c.lineTo(0, -r * 1.24); c.lineTo(r * 0.36, -r); c.closePath(); c.fill(); c.stroke();
      // Skala und Pendel mit Gewicht
      c.strokeStyle = 'rgba(255,224,160,0.6)'; c.lineWidth = r * 0.03; c.beginPath();
      for (let i = 0; i < 6; i++) { const yy = -r * 0.82 + i * r * 0.13; c.moveTo(-r * 0.12, yy); c.lineTo(r * 0.12, yy); } c.stroke();
      c.save(); c.translate(0, r * 0.62); c.rotate(swing);
      c.strokeStyle = '#1a0c06'; c.lineWidth = r * 0.12; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -r * 1.95); c.stroke();
      c.strokeStyle = '#ffe9b0'; c.lineWidth = r * 0.06; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -r * 1.95); c.stroke();
      c.fillStyle = mad > 0.5 ? '#ff4a3a' : '#ffcf6b'; c.strokeStyle = '#1a0c06'; c.lineWidth = r * 0.06;
      c.beginPath(); c.moveTo(-r * 0.2, -r * 1.72); c.lineTo(r * 0.2, -r * 1.72); c.lineTo(r * 0.12, -r * 1.4); c.lineTo(-r * 0.12, -r * 1.4); c.closePath(); c.fill(); c.stroke();
      c.restore();
      c.save(); c.translate(0, r * 0.12); c.scale(0.92, 0.92); face(c, r, Math.sin(time * 3.2), mad, mad > 0.6 ? '#ff8a5a' : '#fff0c0'); c.restore();
    } else if (kind === 5) {
      // Stachelbold: Kugel mit kreisenden Stacheln
      const n = 12;
      c.save(); c.rotate(time * (0.5 + mad));
      c.strokeStyle = '#150a2c'; c.lineWidth = r * 0.06;
      for (let i = 0; i < n; i++) {
        c.save(); c.rotate(i * 2 * Math.PI / n);
        c.fillStyle = hurt > 0.5 ? '#ffffff' : i % 2 ? '#ff4f9a' : '#ffd0e4';
        c.beginPath(); c.moveTo(r * 0.78, -r * 0.2); c.lineTo(r * (1.28 + 0.1 * Math.sin(time * 5 + i * 2)), 0); c.lineTo(r * 0.78, r * 0.2); c.closePath(); c.fill(); c.stroke();
        c.restore();
      }
      c.restore();
      const g = c.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r * 0.9);
      g.addColorStop(0, '#8a9bff'); g.addColorStop(0.55, '#4a3ac0'); g.addColorStop(1, '#1c1058');
      c.fillStyle = hurt > 0.5 ? '#ffffff' : g; c.strokeStyle = '#150a2c'; c.lineWidth = r * 0.07;
      c.beginPath(); c.arc(0, 0, r * 0.86, 0, Math.PI * 2); c.fill(); c.stroke();
      face(c, r, Math.sin(time), mad, mad > 0.6 ? '#ffd84a' : '#ffffff');
    } else if (kind === 6) {
      // Wandler: fliesst von Form zu Form
      const N = [4, 40, 3, 6], COL = [['#5ee6ff', '#1a5ad0'], ['#ffe14a', '#d0601a'], ['#7dff9a', '#0a7a5a'], ['#ff8ae0', '#8a1ab0']];
      const t = time * (0.42 + mad * 0.3), i = Math.floor(t) % 4, j = (i + 1) % 4, u = Math.max(0, Math.min(1, (t - Math.floor(t) - 0.6) / 0.4)), m = u * u * (3 - 2 * u);
      const shape = (k) => {
        c.beginPath();
        for (let q = 0; q <= 72; q++) { const a = q * Math.PI / 36, rr = r * k * (edge(N[i], a + Math.PI / 4) * (1 - m) + edge(N[j], a + Math.PI / 4) * m) * 1.12; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
        c.closePath();
      };
      c.save(); c.rotate(Math.sin(time * 0.8) * 0.3 + m * Math.PI / 2);
      const g = c.createLinearGradient(-r, -r, r, r), q = COL[m > 0.5 ? j : i];
      g.addColorStop(0, q[0]); g.addColorStop(1, q[1]);
      c.globalAlpha *= 0.35; c.fillStyle = q[0]; shape(1.16 + 0.06 * Math.sin(time * 6)); c.fill(); c.globalAlpha /= 0.35;
      c.fillStyle = hurt > 0.5 ? '#ffffff' : g; c.strokeStyle = '#0c1030'; c.lineWidth = r * 0.07; shape(1); c.fill(); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = r * 0.04; shape(0.82); c.stroke();
      c.restore();
      c.save(); c.scale(0.86, 0.86); face(c, r, Math.sin(time * 1.3), mad, '#ffffff'); c.restore();
    } else if (kind === 7) {
      // Sternschlund: Schwarzes Loch, das Sterne frisst
      const ringOf = (front) => {
        c.save(); c.translate(0, r * 0.3); c.rotate(-0.26);
        for (let k = 0; k < 4; k++) {
          c.strokeStyle = hurt > 0.5 ? '#ffffff' : ['#ffe9c0', '#ffb86b', '#ff6f8a', '#b980ff'][k];
          c.globalAlpha = 0.95 - k * 0.17; c.lineWidth = r * 0.11;
          c.beginPath(); c.ellipse(0, 0, r * (1.18 + k * 0.13), r * (0.3 + k * 0.05), 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2); c.stroke();
        }
        c.restore();
      };
      const a0 = c.globalAlpha;
      for (let k = 0; k < 14; k++) {      // Sterne auf dem Weg hinein
        const p = 1 - ((time * (0.35 + mad * 0.4) + k * 0.37) % 1), a = k * 2.4 - (1 - p) * 5;
        c.globalAlpha = a0 * (1 - p * 0.6); c.fillStyle = k % 3 ? '#ffffff' : '#ffd84a';
        const s = r * 0.06 * (0.5 + p); c.fillRect(Math.cos(a) * r * (0.8 + p * 1.1) - s / 2, Math.sin(a) * r * (0.8 + p * 0.9) - s / 2, s, s);
      }
      c.globalAlpha = a0;
      ringOf(false);
      const g = c.createRadialGradient(0, 0, r * 0.4, 0, 0, r);
      g.addColorStop(0, '#04000c'); g.addColorStop(0.8, '#140428'); g.addColorStop(1, '#7a3ad0');
      c.fillStyle = hurt > 0.5 ? '#ffffff' : g; c.beginPath(); c.arc(0, 0, r * 0.94, 0, Math.PI * 2); c.fill();
      c.save(); c.translate(0, -r * 0.34); c.scale(0.92, 0.92); face(c, r, Math.sin(time * 0.8), mad, mad > 0.6 ? '#ff8a5a' : '#ffd8a0'); c.restore();
      ringOf(true);
      c.globalAlpha = a0;
    } else if (kind === 10) {
      // Zampano: Zirkusdirektor mit Zylinder, Schnauz und breitem Grinsen
      const nod = Math.sin(time * 2.2) * 0.08;
      c.strokeStyle = '#1a0408'; c.lineCap = 'round';
      // roter Frack und Fliege
      c.fillStyle = hurt > 0.5 ? '#ffffff' : '#c02038'; c.lineWidth = r * 0.07;
      c.beginPath(); c.moveTo(-r * 0.95, r * 1.12); c.quadraticCurveTo(-r * 0.85, r * 0.5, -r * 0.3, r * 0.52); c.lineTo(r * 0.3, r * 0.52); c.quadraticCurveTo(r * 0.85, r * 0.5, r * 0.95, r * 1.12); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#fff6dc'; c.beginPath(); c.moveTo(-r * 0.24, r * 0.52); c.lineTo(r * 0.24, r * 0.52); c.lineTo(0, r * 1.12); c.closePath(); c.fill();
      c.save(); c.rotate(nod);
      // Kopf
      const g = c.createRadialGradient(-r * 0.2, -r * 0.3, r * 0.1, 0, 0, r * 0.9);
      g.addColorStop(0, '#ffe9d0'); g.addColorStop(1, '#e8a878');
      c.fillStyle = hurt > 0.5 ? '#ffffff' : g; c.beginPath(); c.arc(0, 0, r * 0.72, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = 'rgba(224,60,70,0.55)'; [-1, 1].forEach((s) => { c.beginPath(); c.arc(s * r * 0.44, r * 0.14, r * 0.13, 0, Math.PI * 2); c.fill(); });
      // Augen mit Monokel, Brauen je wütender desto schräger
      [-1, 1].forEach((s) => {
        c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(s * r * 0.27, -r * 0.12, r * 0.16, r * 0.18, 0, 0, Math.PI * 2); c.fill(); c.lineWidth = r * 0.04; c.stroke();
        c.fillStyle = mad > 0.6 ? '#d8142a' : '#1a0408'; c.beginPath(); c.arc(s * r * 0.27 + Math.sin(time * 1.3) * r * 0.05 - r * 0.03, -r * 0.1, r * 0.075, 0, Math.PI * 2); c.fill();
        c.lineWidth = r * 0.09; c.beginPath(); c.moveTo(s * r * 0.46, -r * (0.38 + mad * 0.1)); c.lineTo(s * r * 0.12, -r * (0.3 - mad * 0.06)); c.stroke();
      });
      c.strokeStyle = '#ffcf4a'; c.lineWidth = r * 0.05; c.beginPath(); c.arc(r * 0.27, -r * 0.12, r * 0.23, 0, Math.PI * 2); c.moveTo(r * 0.48, 0); c.quadraticCurveTo(r * 0.62, r * 0.3, r * 0.5, r * 0.6); c.stroke();
      // Grinsen und gezwirbelter Schnauz
      c.strokeStyle = '#1a0408'; c.fillStyle = '#3a0810'; c.lineWidth = r * 0.04; c.beginPath(); c.moveTo(-r * 0.36, r * 0.24); c.quadraticCurveTo(0, r * (0.62 + mad * 0.12), r * 0.36, r * 0.24); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(-r * 0.31, r * 0.26); c.lineTo(r * 0.31, r * 0.26); c.quadraticCurveTo(0, r * 0.42, -r * 0.31, r * 0.26); c.fill();
      const tw = Math.sin(time * 6) * r * 0.03;
      c.fillStyle = '#1a0408'; [-1, 1].forEach((s) => { c.beginPath(); c.moveTo(0, r * 0.1); c.quadraticCurveTo(s * r * 0.3, r * 0.04, s * r * 0.5, r * 0.22); c.quadraticCurveTo(s * r * 0.66, r * 0.26, s * r * 0.7, r * 0.04 + tw); c.quadraticCurveTo(s * r * 0.78, r * 0.36, s * r * 0.46, r * 0.36); c.quadraticCurveTo(s * r * 0.2, r * 0.32, 0, r * 0.2); c.closePath(); c.fill(); });
      c.fillStyle = '#e88a6a'; c.beginPath(); c.arc(0, r * 0.04, r * 0.12, 0, Math.PI * 2); c.fill(); c.stroke();
      // Zylinder
      c.fillStyle = hurt > 0.5 ? '#ffffff' : '#1c1424'; c.lineWidth = r * 0.06; c.strokeStyle = '#0a0410';
      c.beginPath(); c.moveTo(-r * 0.5, -r * 0.58); c.lineTo(-r * 0.58, -r * 1.42); c.lineTo(r * 0.58, -r * 1.42); c.lineTo(r * 0.5, -r * 0.58); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#d8344a'; c.beginPath(); c.moveTo(-r * 0.51, -r * 0.62); c.lineTo(-r * 0.535, -r * 0.84); c.lineTo(r * 0.535, -r * 0.84); c.lineTo(r * 0.51, -r * 0.62); c.closePath(); c.fill();
      c.fillStyle = '#1c1424'; c.beginPath(); c.ellipse(0, -r * 0.58, r * 0.92, r * 0.13, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      c.restore();
      c.fillStyle = '#ffd84a'; c.strokeStyle = '#1a0408'; c.lineWidth = r * 0.04; [-1, 1].forEach((s) => { c.beginPath(); c.moveTo(0, r * 0.72); c.lineTo(s * r * 0.26, r * 0.6); c.lineTo(s * r * 0.26, r * 0.86); c.closePath(); c.fill(); c.stroke(); });
    } else if (kind === 12) {
      // Mondkaiser: Mondsichel mit Krone, Schnauz und Umhang aus Nacht
      const ink = '#0c0a1e', nod = Math.sin(time * 1.6) * 0.06;
      c.strokeStyle = ink; c.lineCap = 'round'; c.lineWidth = r * 0.07;
      // Umhang mit Sternen, weht nach rechts
      c.fillStyle = hurt > 0.5 ? '#ffffff' : '#2a2a7a'; c.beginPath(); c.moveTo(r * 0.1, r * 0.62); c.quadraticCurveTo(r * 0.9, r * 0.5, r * 1.5, r * (0.95 + Math.sin(time * 4) * 0.12)); c.quadraticCurveTo(r * 1.2, r * 1.2, r * (1.35), r * (1.5 + Math.sin(time * 4 + 1) * 0.1)); c.quadraticCurveTo(r * 0.4, r * 1.5, -r * 0.5, r * 1.02); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#ffe066'; [[0.7, 0.85, 0.06], [1.05, 1.1, 0.05], [0.4, 1.15, 0.045]].forEach((q) => { c.beginPath(); c.arc(q[0] * r, q[1] * r, q[2] * r, 0, Math.PI * 2); c.fill(); });
      c.save(); c.rotate(nod);
      // Sichel, Öffnung nach links
      const g = c.createLinearGradient(-r * 0.4, -r, r, r); g.addColorStop(0, '#fffbe0'); g.addColorStop(1, '#e0b860');
      c.fillStyle = hurt > 0.5 ? '#ffffff' : g; c.lineWidth = r * 0.08; c.beginPath(); c.arc(0, 0, r * 1.02, -Math.PI * 0.72, Math.PI * 0.72); c.quadraticCurveTo(-r * 0.05, r * 0.5, -r * 0.42, r * 0.3); c.lineTo(-r * 0.72, r * 0.06); c.quadraticCurveTo(-r * 0.6, -r * 0.02, -r * 0.46, -r * 0.18); c.quadraticCurveTo(-r * 0.12, -r * 0.5, -r * 0.65, -r * 0.79); c.closePath(); c.fill(); c.stroke();
      c.globalAlpha = 0.28; c.fillStyle = '#a07a30'; [[0.55, -0.35, 0.16], [0.7, 0.25, 0.12], [0.35, 0.62, 0.1], [0.3, -0.68, 0.09]].forEach((q) => { c.beginPath(); c.arc(q[0] * r, q[1] * r, q[2] * r, 0, Math.PI * 2); c.fill(); }); c.globalAlpha = 1;
      // Auge mit strenger Braue und Monokel
      c.fillStyle = '#ffffff'; c.lineWidth = r * 0.05; c.beginPath(); c.ellipse(-r * 0.02, -r * 0.2, r * 0.17, r * (0.2 - mad * 0.04), 0, 0, Math.PI * 2); c.fill(); c.stroke(); c.fillStyle = mad > 0.6 ? '#e0203a' : ink; c.beginPath(); c.arc(-r * 0.08, -r * 0.18, r * 0.08, 0, Math.PI * 2); c.fill();
      c.lineWidth = r * 0.09; c.beginPath(); c.moveTo(-r * 0.24, -r * (0.36 - mad * 0.06)); c.lineTo(r * 0.2, -r * 0.5); c.stroke(); c.strokeStyle = '#ffd84a'; c.lineWidth = r * 0.05; c.beginPath(); c.arc(-r * 0.02, -r * 0.2, r * 0.24, 0, Math.PI * 2); c.stroke(); c.beginPath(); c.moveTo(r * 0.18, -r * 0.08); c.quadraticCurveTo(r * 0.3, r * 0.3, r * 0.16, r * 0.5); c.stroke();
      // Schnauz und Mund
      c.strokeStyle = ink; c.lineWidth = r * 0.05; c.fillStyle = '#5a1a3a'; c.beginPath(); c.ellipse(-r * 0.16, r * 0.44, r * 0.15, r * (0.06 + mad * 0.07 + Math.abs(Math.sin(time * 5)) * 0.03), 0.3, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = '#8f8fb8'; c.beginPath(); c.moveTo(-r * 0.4, r * 0.24); c.quadraticCurveTo(-r * 0.1, r * 0.16, r * 0.14, r * 0.34); c.quadraticCurveTo(r * 0.3, r * 0.4, r * 0.4, r * 0.24); c.quadraticCurveTo(r * 0.36, r * 0.56, r * 0.06, r * 0.46); c.quadraticCurveTo(-r * 0.2, r * 0.32, -r * 0.4, r * 0.24); c.fill(); c.stroke();
      // Krone
      c.fillStyle = '#ffd84a'; c.lineWidth = r * 0.06; c.save(); c.translate(r * 0.12, -r * 0.98); c.rotate(0.12); c.beginPath(); [[-0.5, 0.16], [-0.58, -0.44], [-0.3, -0.16], [0, -0.6], [0.3, -0.16], [0.58, -0.44], [0.5, 0.16]].forEach((q) => c.lineTo(q[0] * r, q[1] * r)); c.closePath(); c.fill(); c.stroke(); [['#5ec8ff', -0.28], ['#ff5a8a', 0], ['#7dff9a', 0.28]].forEach((q) => { c.fillStyle = q[0]; c.beginPath(); c.arc(q[1] * r, r * 0.02, r * 0.07, 0, Math.PI * 2); c.fill(); }); c.restore();
      c.restore();
    } else if (kind === 11) {
      // Maestro: Dirigent mit wilder Mähne, Frack und Taktstock
      const beatK = Math.sin(time * 7), ink = '#120a1a';
      c.strokeStyle = ink; c.lineCap = 'round'; c.lineJoin = 'round';
      // Taktstock im hinteren Arm (schlägt den Takt)
      c.save(); c.translate(-r * 0.75, r * 0.72); c.rotate(-0.9 + beatK * (0.35 + mad * 0.25));
      c.lineWidth = r * 0.26; c.beginPath(); c.moveTo(0, 0); c.lineTo(-r * 0.62, 0); c.stroke(); c.strokeStyle = '#241832'; c.lineWidth = r * 0.17; c.stroke();
      c.fillStyle = '#ffe9d0'; c.strokeStyle = ink; c.lineWidth = r * 0.05; c.beginPath(); c.arc(-r * 0.72, 0, r * 0.14, 0, Math.PI * 2); c.fill(); c.stroke();
      c.strokeStyle = ink; c.lineWidth = r * 0.1; c.beginPath(); c.moveTo(-r * 0.7, 0); c.lineTo(-r * 1.55, -r * 0.18); c.stroke(); c.strokeStyle = '#fff8e0'; c.lineWidth = r * 0.055; c.stroke();
      c.restore();
      // Frack mit weisser Weste und Fliege
      c.fillStyle = hurt > 0.5 ? '#ffffff' : '#241832'; c.strokeStyle = ink; c.lineWidth = r * 0.07;
      c.beginPath(); c.moveTo(-r * 0.95, r * 1.15); c.quadraticCurveTo(-r * 0.9, r * 0.5, -r * 0.3, r * 0.5); c.lineTo(r * 0.3, r * 0.5); c.quadraticCurveTo(r * 0.9, r * 0.5, r * 0.95, r * 1.15); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(-r * 0.3, r * 0.5); c.lineTo(r * 0.3, r * 0.5); c.lineTo(r * 0.1, r * 1.15); c.lineTo(-r * 0.1, r * 1.15); c.closePath(); c.fill();
      c.save(); c.rotate(Math.sin(time * 3.5) * 0.07);
      // Mähne: Strähnen, die bei jedem Schlag fliegen
      c.fillStyle = hurt > 0.5 ? '#ffffff' : '#f0ecff'; c.lineWidth = r * 0.06; c.beginPath();
      for (let i = 0; i <= 18; i++) { const a = Math.PI * 0.86 + i / 18 * Math.PI * 1.28, q = r * (i % 2 ? 0.82 : 1.22 + 0.12 * Math.sin(time * 9 + i * 2.1) + mad * 0.14); c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
      c.closePath(); c.fill(); c.stroke();
      // Kopf
      const g = c.createRadialGradient(-r * 0.2, -r * 0.25, r * 0.1, 0, 0, r * 0.8);
      g.addColorStop(0, '#ffeedd'); g.addColorStop(1, '#e6b090');
      c.fillStyle = hurt > 0.5 ? '#ffffff' : g; c.beginPath(); c.ellipse(0, r * 0.04, r * 0.6, r * 0.68, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      // Augen, Brillengläser und buschige Brauen
      [-1, 1].forEach((q) => {
        c.fillStyle = '#ffffff'; c.beginPath(); c.arc(q * r * 0.24, -r * 0.06, r * 0.17, 0, Math.PI * 2); c.fill();
        c.fillStyle = mad > 0.6 ? '#d8142a' : '#2a1a4a'; c.beginPath(); c.arc(q * r * 0.24 - r * 0.05, -r * 0.05, r * 0.07, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#c9a24a'; c.lineWidth = r * 0.045; c.beginPath(); c.arc(q * r * 0.24, -r * 0.06, r * 0.2, 0, Math.PI * 2); c.stroke();
        c.strokeStyle = '#d8d0ee'; c.lineWidth = r * 0.12; c.beginPath(); c.moveTo(q * r * 0.46, -r * (0.36 + mad * 0.1)); c.lineTo(q * r * 0.1, -r * (0.3 - mad * 0.08)); c.stroke();
      });
      c.strokeStyle = '#c9a24a'; c.lineWidth = r * 0.04; c.beginPath(); c.moveTo(-r * 0.05, -r * 0.07); c.lineTo(r * 0.05, -r * 0.07); c.stroke();
      c.fillStyle = '#e8a888'; c.strokeStyle = ink; c.lineWidth = r * 0.04; c.beginPath(); c.ellipse(-r * 0.02, r * 0.16, r * 0.09, r * 0.13, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      // offener Mund (ruft den Einsatz)
      c.fillStyle = '#4a0a18'; c.beginPath(); c.ellipse(0, r * 0.42, r * 0.2, r * (0.07 + 0.09 * Math.max(0, beatK) + mad * 0.04), 0, 0, Math.PI * 2); c.fill(); c.stroke();
      c.restore();
      c.fillStyle = '#ffffff'; c.strokeStyle = ink; c.lineWidth = r * 0.04; [-1, 1].forEach((q) => { c.beginPath(); c.moveTo(0, r * 0.68); c.lineTo(q * r * 0.24, r * 0.57); c.lineTo(q * r * 0.24, r * 0.8); c.closePath(); c.fill(); c.stroke(); });
    } else if (kind === 9) {
      // Tiefenkrake: Kopf mit acht schlängelnden Armen
      c.lineCap = 'round';
      for (let i = 0; i < 8; i++) {
        const s = i - 3.5, x0 = s * r * 0.2, pts = [];
        for (let k = 0; k <= 6; k++) pts.push([x0 + s * r * 0.13 * k + Math.sin(time * (2.4 + mad * 2) + i * 1.3 + k * 0.75) * r * 0.055 * k, r * 0.35 + k * r * (0.17 - Math.abs(s) * 0.012)]);
        const arm = () => { c.beginPath(); pts.forEach((p, k) => (k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); };
        c.strokeStyle = '#1c0626'; c.lineWidth = r * 0.27; arm();
        c.strokeStyle = hurt > 0.5 ? '#ffffff' : i % 2 ? '#c03a8a' : '#e85aa8'; c.lineWidth = r * 0.17; arm();
        c.fillStyle = '#ffd0e8'; pts.forEach((p, k) => { if (k > 1) { c.beginPath(); c.arc(p[0], p[1], r * 0.035, 0, Math.PI * 2); c.fill(); } });
      }
      const g = c.createRadialGradient(-r * 0.25, -r * 0.6, r * 0.1, 0, -r * 0.2, r * 1.15);
      g.addColorStop(0, '#ff9ed0'); g.addColorStop(0.55, '#d0408f'); g.addColorStop(1, '#6a1a70');
      c.fillStyle = hurt > 0.5 ? '#ffffff' : g; c.strokeStyle = '#1c0626'; c.lineWidth = r * 0.07;
      c.beginPath(); c.moveTo(-r * 0.8, r * 0.42); c.bezierCurveTo(-r * 1.2, -r * 0.5, -r * 0.75, -r * 1.35, 0, -r * 1.35); c.bezierCurveTo(r * 0.75, -r * 1.35, r * 1.2, -r * 0.5, r * 0.8, r * 0.42); c.quadraticCurveTo(0, r * 0.75, -r * 0.8, r * 0.42); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.28)'; [[-0.5, -0.85, 0.12], [-0.28, -1.08, 0.07], [0.5, -0.7, 0.09]].forEach((q) => { c.beginPath(); c.arc(q[0] * r, q[1] * r, q[2] * r, 0, Math.PI * 2); c.fill(); });
      c.save(); c.translate(0, -r * 0.16); face(c, r, Math.sin(time * 1.1), mad, mad > 0.6 ? '#ffe14a' : '#ffffff'); c.restore();
    } else if (kind === 8) {
      // Zeitfresser: Sanduhr mit Zähnen, in der der Sand läuft
      const p = (time * (0.16 + mad * 0.12)) % 1, tip = Math.sin(time * 1.6) * 0.12;
      c.save(); c.rotate(tip);
      c.strokeStyle = '#10181c'; c.lineJoin = 'round'; c.lineWidth = r * 0.07;
      const glass = () => { c.beginPath(); c.moveTo(-r * 0.78, -r * 0.92); c.lineTo(r * 0.78, -r * 0.92); c.quadraticCurveTo(r * 0.74, -r * 0.2, r * 0.13, 0); c.quadraticCurveTo(r * 0.74, r * 0.2, r * 0.78, r * 0.92); c.lineTo(-r * 0.78, r * 0.92); c.quadraticCurveTo(-r * 0.74, r * 0.2, -r * 0.13, 0); c.quadraticCurveTo(-r * 0.74, -r * 0.2, -r * 0.78, -r * 0.92); c.closePath(); };
      c.fillStyle = hurt > 0.5 ? '#ffffff' : '#0c4a52'; glass(); c.fill();
      c.save(); glass(); c.clip();
      c.fillStyle = '#ffcf6b';
      c.fillRect(-r, -r * (0.86 - p * 0.7), r * 2, r * 0.9);
      c.fillStyle = hurt > 0.5 ? '#ffffff' : '#0c4a52'; c.fillRect(-r, 0, r * 2, r);
      c.fillStyle = '#ffcf6b'; c.fillRect(-r * 0.05, -r * 0.05, r * 0.1, r);
      c.beginPath(); c.moveTo(-r, r); c.quadraticCurveTo(0, r * (0.86 - p * 0.9), r, r); c.closePath(); c.fill();
      c.restore();
      glass(); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.45)'; c.lineWidth = r * 0.05; c.beginPath(); c.moveTo(-r * 0.6, -r * 0.8); c.quadraticCurveTo(-r * 0.58, -r * 0.36, -r * 0.3, -r * 0.16); c.stroke();
      c.strokeStyle = '#10181c'; c.lineWidth = r * 0.07;
      [-1, 1].forEach((s) => { c.fillStyle = '#d9a24a'; c.beginPath(); c.rect(-r * 0.98, s * r * 1.02 - r * 0.12, r * 1.96, r * 0.24); c.fill(); c.stroke(); });
      c.restore();
      c.save(); c.translate(0, -r * 0.34); c.scale(1.02, 0.94); face(c, r, Math.sin(time * 2), mad, mad > 0.6 ? '#ff5a5a' : '#eafff8'); c.restore();
    } else {
      // Frostkönig: Eiskristall mit Krone, um ihn kreisen Splitter
      c.save(); c.globalAlpha = 0.85;
      for (let i = 0; i < 6; i++) {
        const a = time * (0.9 + mad) + i * Math.PI / 3, x = Math.cos(a) * r * 1.45, y = Math.sin(a) * r * 0.62;
        c.save(); c.translate(x, y); c.rotate(a * 2); c.fillStyle = i % 2 ? '#bfe9ff' : '#ffffff';
        c.beginPath(); c.moveTo(0, -r * 0.2); c.lineTo(r * 0.08, 0); c.lineTo(0, r * 0.2); c.lineTo(-r * 0.08, 0); c.closePath(); c.fill(); c.restore();
      }
      c.restore();
      const P = []; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6; P.push([Math.cos(a) * r, Math.sin(a) * r * 1.02]); }
      const g = c.createLinearGradient(-r, -r, r, r);
      g.addColorStop(0, '#e8fbff'); g.addColorStop(0.5, '#6cc4ff'); g.addColorStop(1, '#2456c8');
      c.fillStyle = hurt > 0.5 ? '#ffffff' : g; c.strokeStyle = '#0c1440'; c.lineWidth = r * 0.07;
      c.beginPath(); P.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.fill(); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.45)'; c.lineWidth = r * 0.035;
      c.beginPath(); P.forEach((p) => { c.moveTo(p[0] * 0.94, p[1] * 0.94); c.lineTo(p[0] * 0.62, p[1] * 0.62); }); c.stroke();
      // Krone aus Eiszapfen
      c.fillStyle = '#dff6ff'; c.strokeStyle = '#0c1440'; c.lineWidth = r * 0.06;
      c.beginPath(); c.moveTo(-r * 0.7, -r * 0.62);
      [[-0.78, -1.2], [-0.42, -0.86], [-0.3, -1.5], [0, -0.95], [0.3, -1.5], [0.42, -0.86], [0.78, -1.2], [0.7, -0.62]].forEach((p) => c.lineTo(p[0] * r, p[1] * r));
      c.closePath(); c.fill(); c.stroke();
      face(c, r, Math.sin(time), mad, mad > 0.6 ? '#ff5a78' : '#ffffff');
    }
    c.restore();
  }
  /** Geschoss des Bosses; fly = 1 direkt nach dem Schuss, 0 = an seinem Platz. */
  function shot(c, kind, r, time, fly, accent) {
    c.save();
    if (kind === 12) kind = 13;             // der Mondkaiser wirft Mondsicheln
    else if (kind === 11) kind = 12;        // der Maestro wirft Noten
    if (kind === 10) kind = 11;             // Zampano wirft Jonglierbälle
    else if (kind === 'fisch') kind = 10;
    // Schweif in Flugrichtung (nach rechts, zurück zum Boss)
    if (fly > 0) {
      const g = c.createLinearGradient(0, 0, r * 5, 0);
      g.addColorStop(0, kind === 2 ? 'rgba(255,140,40,0.7)' : kind === 3 ? 'rgba(255,43,214,0.6)' : kind === 4 || kind === 8 ? 'rgba(255,200,100,0.65)' : kind === 11 || kind === 12 ? 'rgba(255,216,74,0.6)' : kind === 9 ? 'rgba(70,20,110,0.75)' : kind === 5 ? 'rgba(255,79,154,0.6)' : kind === 7 ? 'rgba(185,128,255,0.65)' : 'rgba(210,240,255,0.7)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.beginPath(); c.moveTo(0, -r * 0.8); c.lineTo(r * 5, 0); c.lineTo(0, r * 0.8); c.closePath(); c.fill();
    }
    if (kind === 10) {
      // Leuchtfisch (Unterwasserwelt ohne Boss)
      const w = Math.sin(time * 14) * r * 0.25;
      c.fillStyle = 'rgba(184,255,94,0.22)'; c.beginPath(); c.arc(0, 0, r * 1.7, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#b8ff5e'; c.strokeStyle = '#0c2010'; c.lineWidth = 2.5; c.lineJoin = 'round';
      c.beginPath(); c.moveTo(r * 0.6, 0); c.lineTo(r * 1.4, -r * 0.6 + w); c.lineTo(r * 1.4, r * 0.6 + w); c.closePath(); c.fill(); c.stroke();
      c.beginPath(); c.ellipse(0, 0, r, r * 0.72, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = '#0c2010'; c.beginPath(); c.arc(-r * 0.42, -r * 0.14, r * 0.17, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.moveTo(-r * 0.92, r * 0.16); c.lineTo(-r * 0.5, r * 0.3); c.stroke();
      c.restore();
      return;
    }
    if (kind === 13) {
      // Mondsichel, dreht sich wie ein Bumerang
      c.rotate(-time * 9); c.fillStyle = '#fff2b8'; c.strokeStyle = '#2a2a5a'; c.lineWidth = 2.5; c.lineJoin = 'round';
      c.beginPath(); c.arc(0, 0, r * 1.05, -Math.PI * 0.78, Math.PI * 0.78); c.quadraticCurveTo(r * 0.5, 0, -r * 0.8, -r * 0.66); c.closePath(); c.fill(); c.stroke();
      c.restore();
      return;
    }
    if (kind === 12) {
      // Note des Maestros: schwarze Scheibe mit weissem Rand, darin eine Achtel
      c.fillStyle = '#241832'; c.strokeStyle = '#fff4c8'; c.lineWidth = 2.5; c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fill(); c.stroke();
      c.rotate(Math.sin(time * 6) * 0.2); c.fillStyle = '#ffe066';
      c.beginPath(); c.ellipse(-r * 0.14, r * 0.34, r * 0.28, r * 0.2, -0.35, 0, Math.PI * 2); c.fill();
      c.fillRect(r * 0.04, -r * 0.56, r * 0.11, r * 0.9); c.beginPath(); c.moveTo(r * 0.1, -r * 0.56); c.quadraticCurveTo(r * 0.24, -r * 0.2, r * 0.5, -r * 0.14); c.quadraticCurveTo(r * 0.46, r * 0.02, r * 0.36, r * 0.12); c.quadraticCurveTo(r * 0.36, -r * 0.1, r * 0.1, -r * 0.24); c.closePath(); c.fill();
      return;
    }
    c.rotate(-time * 5);
    c.strokeStyle = '#0c1024'; c.lineWidth = 3; c.lineJoin = 'round';
    if (kind === 2) {
      c.fillStyle = '#ff7a1f'; c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = '#ffe28a'; c.beginPath(); c.arc(-r * 0.2, -r * 0.2, r * 0.45, 0, Math.PI * 2); c.fill();
    } else if (kind === 3) {
      c.fillStyle = '#2bf0ff'; c.fillRect(-r * 0.8, -r * 0.8, r * 1.6, r * 1.6); c.strokeRect(-r * 0.8, -r * 0.8, r * 1.6, r * 1.6);
      c.fillStyle = '#ff2bd6'; c.fillRect(-r * 0.8, -r * 0.2, r * 1.6, r * 0.4);
    } else if (kind === 4) {
      cogPath(c, 0, 0, r * 1.1, 8, 0, 0.32); c.fillStyle = '#ffcf6b'; c.fill(); c.stroke();
    } else if (kind === 5) {
      c.fillStyle = '#ff4f9a'; c.beginPath();
      for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, rr = i % 2 ? r * 0.62 : r * 1.15; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
      c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#4a3ac0'; c.beginPath(); c.arc(0, 0, r * 0.45, 0, Math.PI * 2); c.fill(); c.stroke();
    } else if (kind === 6) {
      const n = 3 + Math.floor(time * 2) % 3;
      c.fillStyle = ['#7dff9a', '#5ee6ff', '#ff8ae0'][n - 3]; c.beginPath();
      for (let i = 0; i < n; i++) c.lineTo(Math.cos(i * 2 * Math.PI / n) * r * 1.1, Math.sin(i * 2 * Math.PI / n) * r * 1.1);
      c.closePath(); c.fill(); c.stroke();
    } else if (kind === 7) {
      c.fillStyle = '#ffe9c0'; c.beginPath();
      for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, rr = i % 2 ? r * 0.48 : r * 1.1; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
      c.closePath(); c.fill(); c.strokeStyle = '#7a3ad0'; c.stroke();
    } else if (kind === 11) {
      // Jonglierball
      c.fillStyle = '#ffffff'; c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fill();
      ['#d8344a', '#ffd84a', '#3a7ae0'].forEach((q, i) => { c.fillStyle = q; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r, i * Math.PI * 2 / 3, i * Math.PI * 2 / 3 + Math.PI / 3); c.closePath(); c.fill(); });
      c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.stroke();
    } else if (kind === 9) {
      c.fillStyle = '#3a1060'; c.strokeStyle = '#ff9ed0'; c.beginPath();
      for (let i = 0; i < 18; i++) { const a = i * Math.PI / 9, rr = r * (0.95 + 0.16 * Math.sin(i * 2.6)); c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
      c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#b06ae0'; c.beginPath(); c.arc(-r * 0.3, -r * 0.3, r * 0.24, 0, Math.PI * 2); c.fill();
    } else if (kind === 8) {
      c.fillStyle = '#ffcf6b'; c.beginPath(); c.moveTo(-r * 0.8, -r); c.lineTo(r * 0.8, -r); c.lineTo(-r * 0.8, r); c.lineTo(r * 0.8, r); c.closePath(); c.fill(); c.stroke();
    } else {
      // Eiskristall mit Zacken (ohne Boss in der Farbe des Levels)
      c.fillStyle = kind === 1 ? '#d8f4ff' : accent || '#ffffff';
      c.beginPath();
      for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, rr = i % 2 ? r * 0.55 : r * 1.05; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
      c.closePath(); c.fill(); c.stroke();
    }
    c.restore();
  }

  root.NeonScenery = { aurora, pines, mountains, city, volcanoes, dataRain, clockwork, cogPath, snowGround, lavaGround, circuitGround, brassGround, reef, sandGround, weedCap, urchin, puffer, hall, pianoGround, fair, plankGround, space, moonGround, asteroid, snowCap, boss, shot, BOSS_NAMES, BOSS_COLORS };
})(this);
