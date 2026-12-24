/*
 * Neon Hop – Zu zweit an einem Gerät: zwei Figuren auf derselben endlosen Strecke, jede mit eigener Taste.
 * Handy und Tablet: linke und rechte Bildschirmhälfte. Tastatur: links W, A, S, D oder Leertaste, rechts Pfeiltasten oder Enter.
 *
 * Duell: jeder hat drei Herzen, wer zuletzt noch eines hat, gewinnt. Team: fünf gemeinsame Herzen, wie weit kommt ihr?
 * Wer stirbt, setzt kurz aus und steigt beim anderen wieder ein. Beide laufen immer gleichauf (gleiches x), darum reicht ein Bild.
 * Eigene Rechnung statt der des Spiels (game.mod.simulate), Strecke aus dem Infinity-Generator.
 */
(function () {
  'use strict';
  const N = window.NeonHop, E = window.Engine, I = window.NeonInfinite, A = window.GameAudio, G = N.gfx, $ = (id) => document.getElementById(id);
  const VERSION = 2;            // Strecken ohne Wechsel-Blöcke: ein Schalter gälte sonst für beide
  const KEYS = [new Set(['Space', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE']), new Set(['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft', 'Enter', 'NumpadEnter', 'Numpad0'])];
  const OUT = 1.1, SAFE = 1.4;  // so lange aussetzen, danach so lange unverwundbar
  const NAMES = ['Spieler 1', 'Spieler 2'];
  let mode = 'duell', tally = [0, 0];

  const mate = () => { const d = N.more.duo; return { color: d.color === N.save.color ? (d.color + 1) % G.colors.length : d.color, face: d.face }; };
  const look = (k) => (k ? mate() : { color: N.save.color, face: N.save.icon });

  function duoMod() {
    const gen = I.create(window.NeonDuo.seed || Math.floor(Math.random() * 2 ** 31), VERSION);
    const base = window.LEVELS[Math.floor(Math.random() * 40)];
    const level = E.endlessLevel({ id: 'draft:duo', name: 'Zu zweit', difficulty: 2, endless: true, colors: base.colors, music: base.music, extras: [], look: { bg: 1, ground: 2, area: 1, particles: 1 } });
    I.fill(gen, level, I.AHEAD + 40);
    const team = mode === 'team', hearts = team ? 5 : 3;
    const make = (k) => ({ k, s: E.createState(), held: false, queue: [], hearts, out: 0, safe: 0, rot: 0, rot2: 0, trail: [], trail2: [], gone: false, falls: 0 });
    let P = [make(0), make(1)], pool = hearts, history = [], tick = 0, over = 0, winner = -1, far = 0, born = -1, hit = [-9, -9];
    const alive = (p) => !p.out && !p.gone;
    const lead = () => P.find(alive) || P[0];

    function lose(p, why) {
      const s = p.s;
      const cols = G.colors[look(p.k).color];
      N.fx.explode(s, cols); if (s.twin) N.fx.explode(s.twin, cols);
      N.fx.shake(0.18);
      A.sfx('die');
      p.trail.length = 0; p.trail2.length = 0;
      hit[p.k] = N.now();
      if (p.safe > 0) { p.out = 0.5; return; }          // noch geschützt: kostet nichts
      p.falls++;
      if (team) pool--; else p.hearts--;
      if (team ? pool <= 0 : p.hearts <= 0) {
        p.gone = !team; over = 1.5; winner = team ? -1 : 1 - p.k;
        A.stopMusic(true); A.sfx(team ? 'boom' : 'win');
        return;
      }
      p.out = OUT;
    }
    /** Beide zugleich erwischt: ein kleines Stück zurück an eine ruhige Stelle. */
    function rewind() {
      const now = history.length ? history[history.length - 1].time : 0;
      const old = history.filter((h) => h.time < now - 1);
      let q = old.filter((h) => h.calm && h.time > now - 2.6).pop() || old.pop() || history[0];
      if (!q) q = { s: E.createState() };
      P.forEach((p) => { p.s = E.cloneState(q.s); p.s.dead = false; p.s.prevHeld = p.held; p.out = 0; p.safe = 0.5; p.trail.length = 0; p.trail2.length = 0; });      // nur kurz geschützt: sonst käme man an derselben Stelle ewig gratis zurück
      history = history.filter((h) => h.time <= (q.time || 0));
      N.game.state = P[0].s;
    }

    return {
      label: 'Zu zweit', noBar: true, noScore: true, noLevel: true, hideMain: true, endless: true, level, duo: true,
      get players() { return P; }, get over() { return over; }, get pool() { return pool; }, get winner() { return winner; },
      start(s) { P[0].s = s; P[1].s = E.cloneState(s); born = N.now(); },
      restart() { play(); },
      key(code, down) {
        const k = KEYS.findIndex((q) => q.has(code));
        if (k < 0) return false;
        this.press(k, down);
        return true;
      },
      press(k, down) { const p = P[k]; if (p.want !== down) { p.want = down; p.queue.push(down); } },
      /** Finger: links oder rechts der Mitte. */
      pointer(id, x, down) {
        this.touch = this.touch || new Map();
        if (down) { const k = x < window.innerWidth / 2 ? 0 : 1; this.touch.set(id, k); this.press(k, true); }
        else if (this.touch.has(id)) { const k = this.touch.get(id); this.touch.delete(id); if (![...this.touch.values()].includes(k)) this.press(k, false); }
      },
      release() { P.forEach((p) => { p.want = false; p.held = false; p.queue.length = 0; }); if (this.touch) this.touch.clear(); },
      simulate(dt) {
        if (over > 0) { over -= dt; if (over <= 0) { over = -1; finish(); } if (over < 0) return; }
        if (over < 0) return;
        P.forEach((p) => { if (p.queue.length) p.held = p.queue.shift(); });
        const act = P.filter(alive), speed0 = act[0].s.speed;
        if (act[0].s.x > level.length - I.AHEAD) { const from = level.objects.length; I.fill(gen, level, act[0].s.x + I.AHEAD + 40); N.fx.grown(from, act[0].s.x); }
        act.forEach((p) => {
          E.step(p.s, level, p.held, dt);
          const cols = G.colors[look(p.k).color];
          if (p.s.events.includes('twin')) { p.trail2.length = 0; p.rot2 = -p.rot; }
          N.fx.events(p.s, cols); N.fx.wake(p.s, dt, cols);
          p.rot = N.fx.turn(p.s, p.rot, dt);
          if (p.s.twin) { N.fx.events(p.s.twin, cols); p.rot2 = N.fx.turn(p.s.twin, p.rot2, dt); }
          if (p.safe > 0) p.safe -= dt;
        });
        // ein Tempo-Portal, das nur einer trifft, gilt für beide; beide bleiben gleichauf
        const fast = act.find((p) => p.s.speed !== speed0);
        act.forEach((p) => { if (fast) { p.s.speed = fast.s.speed; if (p.s.twin) p.s.twin.speed = fast.s.speed; } p.s.x = act[0].s.x; });
        const dead = act.filter((p) => p.s.dead);
        const before = act.filter((p) => !p.s.dead)[0];
        dead.forEach((p) => { if (!over) lose(p); });
        if (over > 0) { N.game.state = (before || act[0]).s; if (N.game.state.dead) { N.game.state = E.cloneState(N.game.state); N.game.state.dead = false; } return; }
        if (!before) { rewind(); return; }
        // wieder einsteigen: genau beim anderen
        P.forEach((p) => {
          if (p.out <= 0 || p.gone) return;
          p.out -= dt;
          if (p.out > 0) return;
          p.out = 0;
          p.s = E.cloneState(before.s); p.s.events = []; p.s.prevHeld = p.held; if (p.s.twin) p.s.twin.prevHeld = p.held;
          p.rot = before.rot; p.rot2 = before.rot2; p.safe = SAFE;
          A.sfx('checkpoint');
        });
        N.game.state = lead().s;
        far = Math.max(far, before.s.x);
        if (tick++ % 30 === 0) {
          const s = before.s;
          history.push({ time: s.time, s: E.cloneState(s), calm: s.onGround && s.mode === 'cube' && s.gs === 1 && !s.twin });
          if (history.length > 60) history.shift();
        }
      },
      /** Pro Bild: Spuren verlängern. */
      frame() {
        P.forEach((p) => {
          if (!alive(p)) return;
          const add = (list, b) => { list.push({ x: b.x + b.size / 2, y: b.y + b.size / 2 }); while (list.length > (b.mode === 'wave' ? 60 : 16)) list.shift(); };
          add(p.trail, p.s);
          if (p.s.twin) add(p.trail2, p.s.twin);
        });
      },
      world() {
        const ctx = G.ctx, t = N.now(), both = P.filter(alive).length === 2;
        P.forEach((p) => {
          const q = look(p.k), cols = G.colors[q.color], sh = both ? (p.k ? 0.16 : -0.16) : 0;
          if (!alive(p)) {
            // Geist beim anderen: gleich geht es weiter
            const o = P[1 - p.k];
            if (p.gone || !alive(o)) return;
            ctx.save(); ctx.globalAlpha = 0.35 + 0.2 * Math.sin(t * 12);
            G.drawAvatar(o.s.x - 1.2, o.s.y + 0.2 + Math.sin(t * 5) * 0.1, 0, o.s.mode, o.s.gs, cols, false, o.s.size * 0.8, q.face);
            ctx.restore();
            return;
          }
          ctx.save();
          if (p.safe > 0) ctx.globalAlpha = 0.45 + 0.4 * Math.abs(Math.sin(t * 10));
          ctx.translate(sh * G.TS, 0);
          G.drawTrail(p.trail, p.s, cols, q.face);
          G.drawAvatar(p.s.x, p.s.y, p.rot, p.s.mode, p.s.gs, cols, true, p.s.size, q.face);
          if (p.s.twin) { G.drawTrail(p.trail2, p.s.twin, cols, q.face); G.drawAvatar(p.s.twin.x, p.s.twin.y, p.rot2, p.s.twin.mode, p.s.twin.gs, cols, true, p.s.twin.size, q.face); }
          // Nummer über dem Kopf
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          G.outlinedText(String(p.k + 1), G.wx(p.s.x + p.s.size / 2), G.wy(p.s.y + p.s.size) - (p.s.gs === 1 ? 20 : -TSH(p) - 18), 15, cols[0], 4);
          ctx.restore();
        });
      },
      hud() {
        const ctx = G.ctx, t = N.now(), W = G.viewW, d = Math.floor(N.game.state.x), pad = 74 * W / window.innerWidth;     // Platz für den Pause-Knopf
        ctx.save();
        ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
        G.outlinedText(d + ' m', W / 2, 32, 28, '#fff', 6);
        if (team) { G.outlinedText('♥'.repeat(pool) + '♡'.repeat(hearts - pool), W / 2, 62, 22, '#ff6f91', 5); }
        else G.outlinedText('Wer hält länger durch?', W / 2, 60, 14, '#ffe066', 4);
        P.forEach((p) => {
          const right = p.k === 1, x = right ? W - pad : 14, shake = t - hit[p.k] < 0.5 ? Math.sin(t * 60) * 4 : 0, cols = G.colors[look(p.k).color];
          ctx.textAlign = right ? 'right' : 'left';
          G.outlinedText(NAMES[p.k], x + shake, 26, 17, cols[0], 5);
          if (!team) G.outlinedText('♥'.repeat(p.hearts) + '♡'.repeat(hearts - p.hearts), x + shake, 50, 22, '#ff6f91', 5);
          else G.outlinedText(p.falls + (p.falls === 1 ? ' Sturz' : ' Stürze'), x + shake, 48, 14, '#fff', 4);
        });
        // am Anfang zeigen, wem welche Seite gehört
        const a = Math.max(0, Math.min(1, 3.2 - (t - born)));
        if (a > 0) {
          ctx.globalAlpha = a * 0.75;
          [0, 1].forEach((k) => {
            const cols = G.colors[look(k).color], x = k ? W * 0.75 : W * 0.25;
            ctx.fillStyle = cols[0]; ctx.globalAlpha = a * 0.13; ctx.fillRect(k ? W / 2 : 0, 0, W / 2, G.viewH); ctx.globalAlpha = a;
            ctx.textAlign = 'center';
            G.outlinedText(NAMES[k], x, G.viewH * 0.36, 30, cols[0], 7);
            G.outlinedText(TOUCH ? 'tippt hier' : k ? 'Pfeiltaste oder Enter' : 'W oder Leertaste', x, G.viewH * 0.36 + 32, 17, '#fff', 5);
          });
        }
        if (over > 0) { ctx.globalAlpha = 1; ctx.textAlign = 'center'; G.outlinedText(team ? 'Zusammen ' + Math.floor(far) + ' m!' : NAMES[winner] + ' gewinnt!', W / 2, G.viewH * 0.36, 40, '#ffe066', 9); }
        ctx.restore();
        return true;
      },
    };
    function finish() {
      const d = Math.floor(far);
      N.more.duo.games++;
      let text;
      if (team) { const old = N.more.duo.best; N.more.duo.best = Math.max(old, d); text = d > old ? 'Neuer Team-Rekord!' + (old ? ' Vorher ' + old + ' m.' : '') : 'Euer Rekord: ' + old + ' m'; }
      else { tally[winner]++; text = 'Nach ' + d + ' m · Stand ' + tally[0] + ' : ' + tally[1]; }
      N.writeMore(); N.checkAch();
      N.goMenu();
      open({ title: team ? d + ' m im Team' : NAMES[winner] + ' gewinnt!', text, win: winner });
    }
  }
  const TOUCH = 'ontouchstart' in window || (window.matchMedia && matchMedia('(pointer: coarse)').matches);
  const TSH = (p) => p.s.size * G.TS;

  function play() {
    N.openWindow('duo', false); N.openWindow('hall', false);
    const m = duoMod();
    N.startCustom(m.level.def, { label: 'Zurück', mod: m, level: m.level, onExit() { N.goMenu(); open(); } });
  }

  // ----- Fenster: Auswahl und Ergebnis --------------------------------------
  function paintMate(cv, k, z) { const q = look(k), px = z || 72; G.paintOn(cv, px, px, (c, w) => { c.translate(w / 2, w * 0.56); G.cubeOn(c, w * 0.6, G.colors[q.color], q.face); }); }
  function open(res) {
    $('duTitle').textContent = res ? res.title : 'Zu zweit';
    $('duText').textContent = res ? res.text : mode === 'team' ? 'Fünf Herzen für beide. Wie weit kommt ihr zusammen?' + (N.more.duo.best ? ' Rekord: ' + N.more.duo.best + ' m' : '') : 'Drei Herzen für jeden. Wer zuletzt noch eines hat, gewinnt.';
    [0, 1].forEach((k) => { paintMate($('duP' + k), k); $('duBox' + k).classList.toggle('win', !!res && res.win === k); });
    $('duKey0').textContent = TOUCH ? 'linke Hälfte' : 'W oder Leertaste'; $('duKey1').textContent = TOUCH ? 'rechte Hälfte' : 'Pfeiltaste oder Enter';
    $('duDuell').classList.toggle('on', mode === 'duell'); $('duTeam').classList.toggle('on', mode === 'team');
    $('duGo').lastChild.textContent = res ? (mode === 'team' ? 'Nochmal' : 'Revanche') : 'Los geht\'s';
    N.openWindow('duo', true);
  }
  const setMode = (m) => { A.sfx('click'); if (mode !== m) tally = [0, 0]; mode = m; open(); };
  $('duDuell').onclick = () => setMode('duell');
  $('duTeam').onclick = () => setMode('team');
  $('duGo').onclick = () => { A.sfx('click'); N.blurActive(); play(); };
  $('duClose').onclick = () => { A.sfx('click'); N.openWindow('duo', false); };
  // Aussehen von Spieler 2: antippen wechselt Gesicht und Farbe durch das, was freigeschaltet ist
  $('duBox1').onclick = () => {
    const d = N.more.duo, step = (kind, i, n) => { for (let q = 1; q <= n; q++) { const x = (i + q) % n; if (N.unlocked(kind, x)) return x; } return i; };
    d.color = step('color', d.color, G.colors.length); if (d.color === N.save.color) d.color = step('color', d.color, G.colors.length);
    d.face = step('face', d.face, N.faces);
    N.writeMore(); A.sfx('click'); paintMate($('duP1'), 1);
  };

  window.NeonDuo = { seed: 0 /* feste Strecke für Tests */, play, open, setMode, get mode() { return mode; } };
  window.NeonHall.add({
    id: 'duo', name: 'Zu zweit', text: 'Zwei Spieler an einem Gerät: Duell oder Team', open: () => open(), badge: () => (N.more.duo.best ? N.more.duo.best + ' m' : ''),
    paint: (cv) => G.paintOn(cv, 60, 60, (c) => { [[20, 36, 0], [41, 27, 1]].forEach((q) => { const l = look(q[2]); c.save(); c.translate(q[0], q[1]); c.rotate(q[2] ? 0.25 : -0.12); G.cubeOn(c, 25, G.colors[l.color], l.face); c.restore(); }); }),
  });
})();
