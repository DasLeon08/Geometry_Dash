/*
 * Neon Hop – Takt-Wertung für die Welt „Konzertsaal“: Jeder Tipp ist ein Ton.
 *
 * Aus dem eingebauten Lauf (def.takt) kommt die Lage jedes Tons auf dem Weg. Dort schwebt eine Note, am Boden leuchtet die
 * Klaviertaste. Gewertet wird, wie genau man auf dem Ton tippt; im Ziel gibt es Prozent und eine Medaille. Der beste Wert pro
 * Level steht in neonhop.more.v1 (takt). Das Spiel ruft über game.takt: reset, step, world, hud, result.
 */
(function () {
  'use strict';
  const E = window.Engine, A = window.GameAudio, DT = E.C.DT;
  // bis zu so vielen Sekunden daneben: Punkte (von 100) und Wort
  const JUDGE = [[0.045, 100, 'Perfekt!', '#ffe066'], [0.085, 75, 'Super', '#7dffea'], [0.13, 45, 'Gut', '#9dff9a'], [0.18, 20, 'Knapp', '#c9c2e8']];
  const MEDALS = [[90, 'Gold', '#ffd84a'], [75, 'Silber', '#dfe6f5'], [55, 'Bronze', '#e0a060']];
  const medal = (pct) => MEDALS.find((m) => pct >= m[0]) || null;

  /** Töne eines Levels mit Zeit und Ort (einmal durchspielen). */
  const cache = new Map();
  function marksOf(level) {
    const def = level.def;
    if (cache.has(def.id)) return cache.get(def.id);
    let n = 0;
    const t = def.takt.split(',').map((x) => (n += parseInt(x, 36))), out = [], s = E.createState();
    const notes = def.music.notes.split(';').map((q) => q.split(' ')).filter((q) => q[3][1] === '1').map((q) => parseInt(q[2], 36));
    let held = false, k = 0;
    for (let i = 0; !s.dead && !s.won && i < 60000 && k < t.length; i++) {
      while (k < t.length && t[k] === i) { held = !held; if (held) out.push({ t: i * DT, x: s.x, y: s.y, size: s.size, midi: notes[out.length] || 60 }); k++; }
      E.step(s, level, held, DT); s.events.length = 0;
    }
    cache.set(def.id, out);
    return out;
  }

  function create(level) {
    if (!level.def.takt) return null;
    const marks = marksOf(level).map((m) => Object.assign({ state: 0, at: -9 }, m)), pops = [];
    let next = 0, last = false, sum = 0, count = 0, combo = 0, bestCombo = 0, perfect = 0, sample = null, show = 0;
    return {
      marks, isTakt: true,
      get combo() { return combo; },
      reset(time, held) {
        marks.forEach((m) => { m.state = m.t < time - 0.05 ? 3 : 0; m.at = -9; });
        next = marks.findIndex((m) => m.state === 0); if (next < 0) next = marks.length;
        last = held; sum = 0; count = 0; combo = 0; bestCombo = 0; perfect = 0; sample = null; pops.length = 0; show = 0;
      },
      /** Vor jedem Rechenschritt: neuer Tastendruck? verpasste Töne? */
      step(s, held, now) {
        const t = s.time;
        if (held && !last) {
          // nächster noch offener Ton in Reichweite
          let best = null;
          for (let i = next; i < marks.length && marks[i].t < t + 0.18; i++) if (marks[i].state === 0 && Math.abs(marks[i].t - t) <= 0.18 && (!best || Math.abs(marks[i].t - t) < Math.abs(best.t - t))) best = marks[i];
          if (best) {
            const off = Math.abs(best.t - t), j = JUDGE.find((q) => off <= q[0]) || JUDGE[3];
            best.state = 1; best.at = now; best.col = j[3];
            sum += j[1]; count++;
            combo = j[1] >= 75 ? combo + 1 : 0; bestCombo = Math.max(bestCombo, combo);
            if (j[1] === 100) { perfect++; A.sfx('perfekt'); }
            sample = { word: j[2] + (off > 0.085 ? (best.t > t ? ' (zu früh)' : ' (zu spät)') : ''), col: j[3], t0: now, x: s.x, y: s.y };
            pops.push(sample); if (pops.length > 3) pops.shift();
          }
        }
        last = held;
        while (next < marks.length && (marks[next].state !== 0 || marks[next].t < t - 0.18)) {
          if (marks[next].state === 0) { marks[next].state = 2; marks[next].at = now; count++; combo = 0; }
          next++;
        }
      },
      pct() { return count ? Math.round(sum / count) : 0; },
      /** Ergebnis im Ziel; nur vollständige Läufe zählen. */
      result() { const n = marks.length; return { pct: n ? Math.floor(sum / n) : 0, full: marks.every((m) => m.state !== 3), perfect, n, combo: bestCombo }; },
      world(G, s, now) {
        const ctx = G.ctx, x0 = G.camX - 1, x1 = G.camX + G.viewW / G.TS + 1;
        ctx.save();
        for (const m of marks) {
          if (m.x < x0 || m.x > x1 || m.state === 3) continue;
          const cx = G.wx(m.x + m.size / 2), cy = G.wy(m.y + m.size / 2), gone = m.state ? (now - m.at) : 0;
          // Klaviertaste am Boden
          const gx = G.wx(Math.floor(m.x + 0.5)), gy = G.groundY;
          const near = Math.max(0, 1 - Math.abs(m.x - s.x) / 5);
          ctx.globalAlpha = m.state === 2 ? 0.18 : m.state === 1 ? Math.max(0.35, 1 - gone * 1.2) : 0.55 + near * 0.4;
          ctx.fillStyle = m.state === 1 ? m.col : m.state === 2 ? '#6a5f8a' : '#ffd84a';
          G.roundRect(gx + 2, gy + 4 + (m.state === 1 ? 4 : 0), G.TS - 4, 58, 5); ctx.fill();
          if (m.state === 1 && gone > 0.45) continue;
          // schwebende Note
          const up = m.state === 1 ? gone * 90 : m.state === 2 ? -gone * 60 : Math.sin(now * 3 + m.x) * 2, z = m.state === 1 ? 1 + gone * 1.6 : 1 + near * 0.18;
          ctx.globalAlpha = m.state === 1 ? Math.max(0, 1 - gone / 0.45) : m.state === 2 ? Math.max(0, 0.5 - gone) : 0.92;
          note(ctx, cx, cy - up, 11 * z, m.state === 2 ? '#8a80a8' : m.state === 1 ? m.col : '#fff4c8', G.INK, m.midi % 12 === 0 || m.midi % 12 === 5);
        }
        // Urteil über der Figur
        for (const p of pops) {
          const a = (now - p.t0) / 0.6;
          if (a >= 1) continue;
          ctx.globalAlpha = 1 - a * a; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          G.outlinedText(p.word, G.wx(p.x + 0.5) + a * 8, G.wy(p.y + 1.9) - a * 26, 19, p.col, 5);
        }
        ctx.restore();
      },
      hud(G, y) {
        const ctx = G.ctx, pct = this.pct();
        show += (pct - show) * 0.15;
        ctx.save();
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        const md = medal(pct);
        G.outlinedText('♪ Takt ' + Math.round(show) + ' %' + (combo >= 4 ? '  ·  Serie ' + combo : ''), G.viewW / 2, y, 15, count && md ? md[2] : '#fff', 4);
        ctx.restore();
      },
    };
  }
  /** Achtelnote bzw. Viertel zeichnen (Mitte des Kopfes bei x, y). */
  function note(c, x, y, r, col, ink, quarter) {
    c.save();
    c.translate(x, y); c.rotate(-0.12);
    c.strokeStyle = ink; c.lineWidth = r * 0.42; c.lineJoin = 'round';
    const body = () => {
      c.beginPath(); c.ellipse(0, 0, r * 0.62, r * 0.46, -0.35, 0, Math.PI * 2);
      c.moveTo(r * 0.44, -r * 0.1); c.lineTo(r * 0.44, -r * 1.9); c.lineTo(r * 0.64, -r * 1.9); c.lineTo(r * 0.64, -r * 0.1); c.closePath();
      if (!quarter) { c.moveTo(r * 0.64, -r * 1.9); c.quadraticCurveTo(r * 0.8, -r * 1.3, r * 1.25, -r * 1.05); c.quadraticCurveTo(r * 1.3, -r * 0.6, r * 1.05, -r * 0.35); c.quadraticCurveTo(r * 1.1, -r * 0.9, r * 0.64, -r * 1.15); c.closePath(); }
    };
    body(); c.stroke(); c.fillStyle = col; body(); c.fill();
    c.restore();
  }

  window.NeonTakt = { create, medal, note, MEDALS };
})();
