/*
 * Neon Hop – Vorspielen und Weg zeigen.
 *
 * Für jedes eingebaute Level gibt es einen Lauf ins Ziel (js/solutions.js, erst bei Bedarf geladen). Im Vorspiel läuft er
 * mit eingezeichnetem Weg und Tasten-Anzeige; „Ab hier üben“ übergibt an den Übungsmodus. Im Übungsmodus lässt sich der
 * Weg einblenden, während man selbst spielt. Nichts davon zählt für Fortschritt oder Erfolge.
 */
(function () {
  'use strict';
  const N = window.NeonHop, E = window.Engine, A = window.GameAudio, G = N.gfx, $ = (id) => document.getElementById(id);
  const DT = E.C.DT, EVERY = 8;            // jeder 8. Schritt ein Punkt auf dem Weg
  let loading = null;

  function load() {
    if (window.NeonSolutions) return Promise.resolve(window.NeonSolutions);
    if (!loading) loading = new Promise((ok, no) => {
      const s = document.createElement('script');
      s.src = 'js/solutions.js';
      s.onload = () => ok(window.NeonSolutions);
      s.onerror = () => { loading = null; s.remove(); no(new Error('nicht geladen')); };
      document.head.appendChild(s);
    });
    return loading;
  }
  /** Lauf für ein Level oder null (Karte passt nicht mehr dazu). */
  function runOf(def) {
    const q = window.NeonSolutions && window.NeonSolutions[def.id];
    return q && q.m === N.mapHash(def) ? { h0: !!q.h, t: N.unpackSteps(q.t) } : null;
  }

  /** Weg eines Laufs ausrechnen: Punkte und alle Tasten-Wechsel mit der Lage der Figur. */
  function pathOf(def, rep) {
    const level = E.parseLevel(def), s = E.createState(), pts = [], keys = [];
    let held = rep.h0, k = 0;
    s.prevHeld = held;
    for (let i = 0; !s.dead && !s.won && i < 60000; i++) {
      while (k < rep.t.length && rep.t[k] === i) { held = !held; k++; keys.push({ x: s.x + s.size / 2, y: s.y + s.size / 2, down: held, step: i, y2: s.twin ? s.twin.y + s.twin.size / 2 : null }); }
      if (i % EVERY === 0) pts.push([s.x + s.size / 2, s.y + s.size / 2, held, s.twin ? s.twin.y + s.twin.size / 2 : null]);
      E.step(s, level, held, DT);
      s.events.length = 0;
    }
    // Dauer je Tastendruck: kurzer Tipp oder Halten
    keys.forEach((q, i) => { q.len = q.down ? ((keys[i + 1] ? keys[i + 1].step : q.step + 14) - q.step) * DT : 0; });
    return { pts, keys, won: s.won };
  }
  const cache = new Map();
  function wayOf(def) {
    if (!cache.has(def.id)) { const rep = runOf(def); cache.set(def.id, rep ? Object.assign({ rep }, pathOf(def, rep)) : null); }
    return cache.get(def.id);
  }

  /** Weg als Linie (gelb = Taste gedrückt), dazu Ringe, wo man drückt. */
  function drawWay(way, soft) {
    const ctx = G.ctx, x0 = G.camX - 1, x1 = G.camX + G.viewW / G.TS + 1, n = way.pts.length;
    let a = 0, b = n - 1;
    while (a < b) { const m = (a + b) >> 1; if (way.pts[m][0] < x0) a = m + 1; else b = m; }
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    [1, 3].forEach((yi) => {
      let from = a;
      while (from < n - 1 && way.pts[from][0] < x1) {
        // Stück mit gleicher Taste
        if (way.pts[from][yi] === null) { from++; continue; }
        const held = way.pts[from][2];
        ctx.beginPath(); ctx.moveTo(G.wx(way.pts[from][0]), G.wy(way.pts[from][yi]));
        let i = from + 1;
        for (; i < n && way.pts[i][0] < x1 + 1 && way.pts[i][yi] !== null; i++) {
          if (Math.abs(way.pts[i][yi] - way.pts[i - 1][yi]) > 2.5) ctx.moveTo(G.wx(way.pts[i][0]), G.wy(way.pts[i][yi]));   // Teleport, Spinne
          else ctx.lineTo(G.wx(way.pts[i][0]), G.wy(way.pts[i][yi]));
          if (way.pts[i][2] !== held) break;
        }
        ctx.globalAlpha = soft ? 0.5 : 0.7;
        ctx.strokeStyle = G.INK; ctx.lineWidth = held ? 9 : 6; ctx.stroke();
        ctx.strokeStyle = held ? '#ffe066' : '#ffffff'; ctx.lineWidth = held ? 5 : 2.5; ctx.stroke();
        from = Math.max(from + 1, i);
      }
    });
    way.keys.forEach((q) => {
      if (!q.down || q.x < x0 || q.x > x1) return;
      ctx.globalAlpha = soft ? 0.75 : 0.95;
      ctx.beginPath(); ctx.arc(G.wx(q.x), G.wy(q.y), 11, 0, Math.PI * 2);
      ctx.fillStyle = '#ffe066'; ctx.strokeStyle = G.INK; ctx.lineWidth = 3; ctx.fill(); ctx.stroke();
      if (q.len > 0.16) { ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; G.outlinedText('halten', G.wx(q.x), G.wy(q.y) - 22, 12, '#ffe066', 4); }
    });
    ctx.restore();
  }

  // ----- Vorspiel ----------------------------------------------------------
  function watchMod(index, way) {
    const back = [];           // letzte Zustände: „Ab hier üben“ beginnt an einer ruhigen Stelle davor
    let step = 0, k = 0, held = way.rep.h0, press = -9;
    return {
      label: 'Vorspiel', noBar: true, noScore: true, slow: true, watch: true,
      start() { step = 0; k = 0; held = way.rep.h0; back.length = 0; N.game.state.prevHeld = held; },
      input() {
        while (k < way.rep.t.length && way.rep.t[k] === step) { held = !held; k++; if (held) press = N.now(); }
        step++;
        return held;
      },
      step(s) {
        if (step % 24) return;
        back.push(E.cloneState(s));
        if (back.length > 24) back.shift();
      },
      world() { drawWay(way, false); },
      hud() {
        // Taste unter dem Balken: leuchtet, solange gedrückt wird
        const ctx = G.ctx, on = held || N.now() - press < 0.09, w = 130, x = G.viewW / 2, y = 66;
        ctx.save();
        ctx.fillStyle = G.INK; G.roundRect(x - w / 2, y - 17 + 6, w, 34, 11); ctx.fill();
        ctx.fillStyle = on ? '#ffe066' : 'rgba(255,255,255,0.85)'; ctx.strokeStyle = G.INK; ctx.lineWidth = 3.5;
        G.roundRect(x - w / 2, y - 17 + (on ? 4 : 0), w, 34, 11); ctx.fill(); ctx.stroke();
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '700 16px ' + G.FONT; ctx.fillStyle = G.INK;
        ctx.fillText(on ? 'gedrückt' : 'Taste', x, y + 1 + (on ? 4 : 0));
        ctx.restore();
        return false;
      },
      finish() { practise(index, null); N.toast('Jetzt du! Der Weg bleibt eingeblendet.'); },
      /** Ruhigster der letzten Zustände: am Boden, sonst etwa eine Sekunde zurück. */
      calm() {
        const s = N.game.state;
        if (s.dead || s.won || s.x < 12) return null;
        for (let i = back.length - 3; i >= Math.max(0, back.length - 18); i--) if (back[i].onGround && !back[i].twin && !(back[i].dash > 0) && !(back[i].bub > 0)) return back[i];
        return back[Math.max(0, back.length - 10)] || null;
      },
    };
  }
  function begin(index) {
    const def = window.LEVELS[index];
    load().then(() => {
      const way = wayOf(def);
      if (!way || !way.won) { N.toast('Für dieses Level gibt es gerade kein Vorspiel.'); return; }
      N.startLevel(index, true, false, false, watchMod(index, way));
    }).catch(() => N.toast('Das Vorspiel konnte nicht geladen werden. Bist du online?'));
  }
  /** In den Übungsmodus wechseln, wenn möglich genau an dieser Stelle; der Weg bleibt eingeblendet. */
  function practise(index, state) {
    N.startLevel(index, true);
    setHelper(true);
    if (!state) return;
    N.game.checkpoints.push({ state: E.cloneState(state), rot: 0, rot2: 0 });
    N.restartAttempt();
  }

  // ----- Weg im Übungsmodus ------------------------------------------------
  let wanted = false;
  function setHelper(on) {
    const g = N.game;
    wanted = on;
    const paint = () => { $('cpWay').lastChild.textContent = g.helper ? 'Weg: an' : 'Weg zeigen'; $('cpWay').classList.toggle('on', !!g.helper); };
    if (!on || g.levelIndex < 0 || g.mod) { g.helper = null; paint(); return; }
    const index = g.levelIndex;
    load().then(() => {
      if (!wanted || g.levelIndex !== index || !g.practice || g.mod) return;
      const way = wayOf(window.LEVELS[index]);
      g.helper = way ? { world() { if (g.practice) drawWay(way, true); } } : null;
      if (!way) N.toast('Für dieses Level gibt es gerade keinen Weg.');
      paint();
    }).catch(() => { paint(); N.toast('Der Weg konnte nicht geladen werden. Bist du online?'); });
  }
  $('cpWay').addEventListener('pointerdown', (e) => { e.stopPropagation(); A.sfx('click'); setHelper(!N.game.helper); });
  $('watchBtn').onclick = () => { A.sfx('click'); N.blurActive(); begin(N.game.levelIndex); };
  $('wtTake').addEventListener('pointerdown', (e) => { e.stopPropagation(); const g = N.game; if (g.mod && g.mod.calm && g.scene === 'play') { const s = g.mod.calm(); practise(g.levelIndex, s); N.toast(s ? 'Du bist dran!' : 'Du bist dran, von Anfang an!'); } });
  $('wtEnd').onclick = () => { A.sfx('click'); N.goMenu(); };

  window.NeonWatch = { begin, setHelper, load, wayOf, drawWay, practise };
})();
