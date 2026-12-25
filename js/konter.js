/*
 * Neon Hop – Boss-Duell: goldene Kugeln mit einem Sprung zurückschlagen, dunklen ausweichen.
 *
 * Gold tut nie weh, Dunkel immer. Wer Gold genau in der Mitte trifft, schlägt „perfekt“: Das zählt doppelt, und der Boss kann
 * nicht zurückspielen. Sonst spielen die späteren Bosse den Ball zurück, jedes Mal schneller. Drei Herzen pro Kampf.
 *
 * Jeder Boss hat drei Phasen mit Angriffen als Zeichenkette: ein Zeichen = ein Achtel, Klammern = gleichzeitig. Das Zeichen steht
 * dort, wo die Kugel ankommt (nicht wo sie losfliegt). Gold steht immer am Schluss.
 *   l tief   h hoch   w Wand (zwei übereinander)   f schnell   s/S Schlange, kommt tief/hoch an   d fällt herunter   r steigt hoch
 *   z bleibt kurz stehen   t wird unsichtbar   b kommt von hinten zurück   x/X Strahl unten/oben   v Schwerkraft dreht sich
 *   g Gold   G Gold weit oben   . Pause
 * Der obere Teil ist reine Rechnung (auch in Node); prüfen: node tools/verify-konter.js
 */
(function (root) {
  'use strict';
  const isNode = typeof module !== 'undefined' && module.exports;
  const E = isNode ? require('./engine.js') : root.Engine;
  const JUMP = E.C.JUMP_V, GRAV = E.C.GRAVITY, FALL = E.C.MAX_FALL;
  const FAR = 12, ROOM = 8.5, LOW = 0.45, HIGH = 2.4, LEAD = 1.25, HEARTS = 3, BOSS_H = 3.3;
  const R_BAD = 0.24, R_GOLD = 0.52, PERFECT = 0.28;       // Trefferflächen: dunkel eher zu klein, Gold eher zu gross

  // kind = Boss in js/scenery.js, back = so oft spielt er höchstens zurück (je Phase)
  const BOSSES = [
    { kind: 5, bpm: 120, hp: 6, back: [0, 0, 0], tip: 'Spring über Dunkles, spring ins Gold!', acts: [['l...g', 'l...l...g'], ['l.l...G', 'h...l...g'], ['l.l.l...g', 'l..h..l...G']] },
    { kind: 6, bpm: 124, hp: 6, back: [0, 0, 0], tip: 'Seine Kugeln schlängeln sich. Schau, wo sie ankommen.', acts: [['s...g', 'S...s...G'], ['s.s...g', 'S..s..S...g'], ['s.s..S..s...G', 'l..S..s...(lg)']] },
    { kind: 7, bpm: 124, hp: 7, back: [0, 0, 1], tip: 'Er dreht die Schwerkraft um. Achte auf die Pfeile.', acts: [['v....l...g', 'l...v....g'], ['v....l.l...G', 'l.l..v....h...g'], ['v....l...v....l...g', 'h..l..v....l.l...G']] },
    { kind: 8, bpm: 128, hp: 8, back: [0, 1, 1], tip: 'Seine Kugeln halten kurz an und schiessen dann los.', acts: [['z...g', 'l...z...G'], ['z..l...g', 'l.z...l...g'], ['z..l..z...G', 'l.l..z...(lg)']] },
    { kind: 1, bpm: 128, hp: 8, back: [0, 1, 1], tip: 'Eisstrahl: Die dünne Linie zeigt, wo er gleich trifft.', acts: [['x...g', 'x...X...g'], ['x..l...G', 'X..x..l...g'], ['x..x..X...g', 'l..x..l...(lG)']] },
    { kind: 2, bpm: 132, hp: 9, back: [1, 1, 1], tip: 'Lava fällt herunter oder steigt auf. Warte auf den Knick.', acts: [['d...g', 'd...l...G'], ['d..r...g', 'l..d..d...g'], ['d..d..r..l...G', 'r..d..l...(dg)']] },
    { kind: 3, bpm: 132, hp: 10, back: [1, 1, 2], tip: 'Seine Kugeln verschwinden unterwegs. Zähl mit!', acts: [['t...g', 't...r...g'], ['t..t...G', 'r..t..t...g'], ['t..t..r..t...g', 't..d..r...(tg)']] },
    { kind: 4, bpm: 138, hp: 10, back: [1, 2, 2], tip: 'Immer im Takt bleiben. Manche Kugeln sind blitzschnell.', acts: [['l.l.l...g', 'f...l...g'], ['l.l.l.l...G', 'f..l.l...g'], ['l.l..f..l.l...g', 'f..f..l.l...(lG)']] },
    { kind: 9, bpm: 136, hp: 11, back: [1, 2, 2], tip: 'Was über dich hinwegfliegt, kommt von hinten zurück.', acts: [['b...g', 'l...b...g'], ['b..l...G', 'b..b..l...g'], ['b..l..b..l...g', 'l..b..w...(lg)']] },
    { kind: 10, bpm: 138, hp: 12, back: [2, 2, 3], tip: 'Er jongliert mit allem, was die anderen können.', acts: [['d..r..l...g', 's..S..s...G'], ['z..l..d...g', 'r..r..l...G'], ['d..l..r..z..l...g', 's..d..b..l...(lg)']] },
    { kind: 11, bpm: 144, hp: 13, back: [2, 2, 3], tip: 'Hör auf die Musik: Alles kommt genau auf den Schlag.', acts: [['l.l..l.l...g', 'x..l.l...G'], ['l..x..l.l...g', 'X..l.l..x...G'], ['x..x..l..l...g', 'l.l..X..l.l..x...(lG)']] },
    { kind: 12, bpm: 144, hp: 15, back: [2, 3, 3], tip: 'Der Letzte. Er kann alles.', acts: [['v....l...g', 'w...d...G'], ['b..w..l...g', 'v....x..l...g', 'z..t..l...G'], ['v....l.l..v....w...g', 'b..d..x..l...(lG)', 'f..w..z..r...(lG)']] },
  ];

  const smooth = (q) => { q = Math.max(0, Math.min(1, q)); return q * q * (3 - 2 * q); };
  /** Zeichen → Kugeln mit Ankunftszeit (Sekunden ab der ersten Ankunft). */
  function parse(act, step) {
    const out = []; let i = 0, group = false;
    for (const ch of act) {
      if (ch === '(') { group = true; continue; }
      if (ch === ')') { group = false; i++; continue; }
      const at = i * step;
      if (ch === 'w') out.push({ ty: 'l', at, h: LOW }, { ty: 'l', at, h: 1.12 });
      else if (ch !== '.') out.push({ ty: ch, at, h: ch === 'G' ? 2.35 : ch === 'g' ? 1.6 : ch === 'h' || ch === 'S' || ch === 'r' || ch === 'X' ? HIGH : LOW });
      if (!group) i++;
    }
    return { balls: out, len: i * step };
  }
  const isGold = (b) => b.ty === 'g' || b.ty === 'G';
  const isBeam = (b) => b.ty === 'x' || b.ty === 'X';
  const isBall = (b) => !isBeam(b) && b.ty !== 'v';
  /** So lange vor der Ankunft erscheint die Kugel. */
  function lead(b) { return b.v ? FAR / b.v : b.ty === 'f' ? 0.62 : b.ty === 'z' ? 1.15 : b.ty === 'b' ? 1.25 : isBeam(b) ? 0.85 : b.ty === 'v' ? 0.8 : 1.04; }
  /** Lage: d = Abstand vor der Figur, h = Höhe über ihrem Boden; q = Sekunden bis zur Ankunft (danach negativ). */
  function where(b, q) {
    if (b.ty === 'z') return { d: q < 0.3 ? 16 * q : q < 0.75 ? 4.8 : 4.8 + 18 * (q - 0.75), h: b.h };
    if (b.ty === 'b') { const T = 0.55; return q < T ? { d: -10.5 * q, h: LOW + 3.6 * smooth((q - T + 0.16) / 0.2) } : { d: -10.5 * T + (FAR + 10.5 * T) / (1.25 - T) * (q - T), h: LOW + 3.6 }; }
    const d = (FAR / lead(b)) * q;
    if (b.ty === 's') return { d, h: LOW + 0.97 * (1 - Math.cos(q * 6.5)) };
    if (b.ty === 'S') return { d, h: HIGH - 0.97 * (1 - Math.cos(q * 6.5)) };
    if (b.ty === 'd') return { d, h: LOW + 3.3 * smooth((d - 1.3) / 4.2) };
    if (b.ty === 'r') return { d, h: HIGH - 1.95 * smooth((d - 1.3) / 4.2) };
    return { d, h: b.h };
  }
  /** Trifft die Kugel die Figur (Unterkante h)? slack = Sicherheitsabstand in Sekunden für die Prüfung. */
  function touches(b, q, h, slack) {
    if (isBeam(b)) return Math.abs(q) < 0.06 + (slack || 0) && (b.ty === 'x' ? h < 0.75 : h > 0.75);
    const e = slack || 0;
    for (const k of e ? [q - e, q, q + e] : [q]) { const w = where(b, k), r = 0.5 + R_BAD; if (Math.abs(w.d) < r && Math.abs(w.h - h - 0.5) < r) return true; }
    return false;
  }

  /** Figur: h = Höhe, v = Geschwindigkeit, up = in der Luft. Gleiche Sprungkraft wie im Spiel. */
  function move(p, dt, held) {
    if (!p.up && held) { p.up = true; p.v = JUMP; p.t = 0; }
    if (!p.up) return;
    p.v = Math.max(-FALL, p.v - GRAV * dt); p.h += p.v * dt; p.t += dt;
    if (p.h <= 0 && p.v <= 0) { p.h = 0; p.v = 0; p.up = false; }
  }
  const flip = (p) => { p.h = ROOM - 1 - p.h; p.v = -p.v; p.up = true; };

  function create(index) {
    const b = BOSSES[index];
    return { index, step: 30 / b.bpm, t: 0, p: { h: 0, v: 0, up: false, t: 0 }, gs: 1, hearts: HEARTS, hp: b.hp, max: b.hp, safe: 0, balls: [], fly: null, last: 0.6, n: [0, 0, 0], was: false, tap: 0, over: '', hits: 0, perfect: 0, rally: 0, ev: [] };
  }
  const phase = (f) => Math.min(2, Math.floor((1 - f.hp / f.max) * 3 + 0.001));
  function attack(f) {
    const k = phase(f), list = BOSSES[f.index].acts[k], a = parse(list[f.n[k]++ % list.length], f.step), grid = f.step * 2;
    const t0 = Math.ceil((f.t + LEAD) / grid - 1e-6) * grid;
    a.balls.forEach((b) => { b.at += t0; f.balls.push(b); });
    f.last = Math.max(...a.balls.map((b) => b.at));
  }
  /** Ein Rechenschritt. Meldungen für Bild und Ton stehen danach in f.ev. */
  function step(f, dt, held) {
    if (f.over) return f;
    f.t += dt; f.safe = Math.max(0, f.safe - dt); f.tap = Math.max(0, f.tap - dt);
    if (held && !f.was) f.tap = 0.1;                                  // kurz vor der Landung getippt zählt noch
    f.was = held;
    const up = f.p.up; move(f.p, dt, held || f.tap > 0);
    if (!up && f.p.up) { f.tap = 0; f.ev.push({ e: 'jump' }); } else if (up && !f.p.up) f.ev.push({ e: 'land' });
    if (!f.fly && f.t > f.last + 0.12 && !f.balls.some((b) => isGold(b) && b.at > f.t - 0.12)) attack(f);
    // zurückgeschlagener Ball ist beim Boss
    if (f.fly && f.t >= f.fly.at) {
      const y = f.fly; f.fly = null;
      if (!y.perfect && y.n < BOSSES[f.index].back[phase(f)]) {
        const q = [0.95, 0.82, 0.72, 0.64][y.n];
        f.balls.push({ ty: 'g', at: f.t + q, h: [2.1, 1.6, 2.35, 1.8][y.n], v: FAR / q, n: y.n + 1 }); f.last = f.t + q; f.ev.push({ e: 'back', n: y.n + 1 });
      } else {
        f.hp = Math.max(0, f.hp - (y.perfect ? 2 : 1)); f.last = f.t + 0.35;
        f.ev.push({ e: 'hurt', by: y.perfect ? 2 : 1 });
        if (f.hp <= 0) { f.over = 'win'; f.ev.push({ e: 'win' }); return f; }
      }
    }
    for (let i = 0; i < f.balls.length; i++) {
      const b = f.balls[i], q = b.at - f.t;
      if (b.ty === 'v') { if (q <= 0) { flip(f.p); f.gs = -f.gs; f.ev.push({ e: 'flip' }); f.balls.splice(i--, 1); } continue; }
      if (isGold(b)) {
        const w = where(b, q), dy = w.h - f.p.h - 0.5;
        if (f.p.up && Math.abs(w.d) < 0.5 && Math.abs(dy) < 0.5 + R_GOLD) {
          const perfect = Math.abs(dy) < PERFECT;
          f.fly = { from: f.t, at: f.t + (perfect ? 0.3 : 0.45), h: w.h, n: b.n || 0, perfect }; f.hits++; if (perfect) f.perfect++;
          f.rally = Math.max(f.rally, (b.n || 0) + 1);
          f.ev.push({ e: 'counter', perfect, h: w.h, n: b.n || 0 }); f.balls.splice(i--, 1); continue;
        }
        if (q < -0.7) { f.balls.splice(i--, 1); } else if (q < -0.06 && !b.gone) { b.gone = true; f.ev.push({ e: 'miss' }); }
        continue;
      }
      if (q < -0.8) { f.balls.splice(i--, 1); continue; }
      if (isBeam(b) && !b.fired && q <= 0.06) { b.fired = true; f.ev.push({ e: 'beam', ty: b.ty }); }
      if (f.safe <= 0 && !b.done && touches(b, q, f.p.h, 0)) {
        b.done = true; f.hearts--; f.safe = 1.3; f.ev.push({ e: 'hit', h: f.p.h });
        if (f.hearts <= 0) { f.over = 'lose'; f.ev.push({ e: 'lose' }); return f; }
      }
    }
    return f;
  }

  const pure = { BOSSES, parse, where, touches, move, flip, create, step, lead, phase, isGold, isBeam, isBall, FAR, ROOM, HEARTS, BOSS_H, PERFECT, R_GOLD };
  if (isNode) { module.exports = pure; return; }
  root.NeonKonterRules = pure;
})(typeof window !== 'undefined' ? window : this);

// ----- Bild, Ton, Fenster ---------------------------------------------------------------------------------------------------
if (typeof window !== 'undefined' && window.NeonHop) (function () {
  'use strict';
  const K = window.NeonKonterRules, N = window.NeonHop, E = window.Engine, A = window.GameAudio, G = N.gfx, SC = window.NeonScenery, $ = (id) => document.getElementById(id);
  const TS = G.TS, B = K.BOSSES, GOLD = '#ffd84a', BAD = '#ff4a6a';
  const LEVEL = [15, 30, 40, 50, 62, 74, 86, 99, 111, 124, 137, 150];      // Farben, Kulisse und Lied kommen aus diesem Level
  const nameOf = (i) => SC.BOSS_NAMES[B[i].kind];
  const open = (i) => i === 0 || !!(N.more.konter.won & (1 << (i - 1)));
  const count = (m) => { let n = 0; for (let q = m; q; q >>= 1) n += q & 1; return n; };

  function arena(i) {
    const base = window.LEVELS[LEVEL[i] - 1], music = base.takt ? N.RUSH_MUSIC : base.music;
    const def = { id: 'draft:konter', name: 'Boss-Duell', difficulty: 4, colors: base.colors, look: base.look, extras: [], music: Object.assign({}, music, { bpm: B[i].bpm }), map: [['.'.repeat(9000)]] };
    return { def, level: E.parseLevel(def) };
  }

  function duel(index) {
    const boss = B[index], glow = SC.BOSS_COLORS[boss.kind];
    let f = K.create(index), s = null, held = false, queue = [], rot = 0, trail = [], pops = [], born = 0, ready = false, over = 0, stop = 0, slow = 0, base = 0;
    let hurtAt = -9, hitAt = -9, shotAt = -9, backAt = -9, beam = null, flash = 0;
    const cols = () => G.colors[N.save.color], calm = () => N.save.fxReduced || N.more.opt.calm;
    const up = (h) => (f.gs === 1 ? h : K.ROOM - h);                          // Höhe über dem Boden der Figur → Welt
    const px = () => s.x + 0.5;
    const reach = () => Math.min(K.FAR, G.viewW / TS - 7.5 - 2.4);            // schmaler Bildschirm: Boss näher, Kugeln passend dazu
    const far = (d) => (d > 0 ? d * reach() / K.FAR : d);
    const bossAt = () => { const t = N.now(); return { x: s.x + 0.5 + reach() + Math.sin(t * 1.3) * 0.25, y: K.BOSS_H + 0.6 + Math.sin(t * 2.1) * 0.45 }; };
    const say = (text, x, y, size, color) => { pops.push({ text, x, y, size, color, t: N.now() }); if (pops.length > 12) pops.shift(); };
    function place() {
      s.gs = f.gs; s.y = f.gs === 1 ? f.p.h : K.ROOM - 1 - f.p.h; s.vy = f.p.v * f.gs; s.onGround = !f.p.up;
    }
    function events() {
      const c = cols(), x = px();
      for (const ev of f.ev) {
        if (ev.e === 'hit') { hurtAt = N.now(); N.fx.explode(s, c); N.fx.shake(0.22); A.sfx('hit'); N.buzz(70); say('−1 Herz', x, up(ev.h + 1.8), 22, BAD); }
        else if (ev.e === 'counter') {
          const y = up(ev.h); stop = ev.perfect ? 0.075 : 0.035; A.sfx(ev.perfect ? 'starjump' : 'orb'); A.coinNote(4 + ev.n * 3 + (ev.perfect ? 5 : 0)); N.buzz(ev.perfect ? 35 : 15);
          N.fx.burst(x + 0.4, y, [GOLD, '#ffffff'], ev.perfect ? 26 : 14, ev.perfect ? 10 : 7); N.fx.shock(x + 0.4, y, GOLD, ev.perfect ? 18 : 10); if (ev.perfect) N.fx.shake(0.12);
          say(ev.perfect ? 'Perfekt!' : ev.n ? 'Ballwechsel ' + (ev.n + 1) : 'Konter!', x + 1, y + 1.3, ev.perfect ? 32 : 24, ev.perfect ? '#5ee6ff' : GOLD);
        } else if (ev.e === 'back') { backAt = N.now(); shotAt = N.now(); A.sfx('bounce'); const b = bossAt(); N.fx.shock(b.x - 1.4, b.y, '#ffffff', 8); }
        else if (ev.e === 'hurt') {
          hitAt = N.now(); const b = bossAt(); N.fx.burst(b.x, b.y, glow, 30, 11); N.fx.shock(b.x, b.y, glow[0], 18); N.fx.shake(ev.by > 1 ? 0.25 : 0.15); A.sfx('bosshit');
          say('−' + ev.by, b.x, b.y + 1.6, ev.by > 1 ? 40 : 30, '#ffffff');
        } else if (ev.e === 'flip') { A.sfx('portal'); N.fx.shake(0.1); trail = []; }
        else if (ev.e === 'beam') { beam = { ty: ev.ty, t: N.now() }; shotAt = N.now(); A.sfx('dash'); if (!calm()) flash = N.now(); }
        else if (ev.e === 'win') { over = 1.9; slow = 0.7; A.stopMusic(true); A.sfx('bossdown'); const b = bossAt(); for (let i = 0; i < 5; i++) setTimeout(() => { if (N.game.mod === mod) N.fx.burst(b.x + (Math.random() - 0.5) * 3, b.y + (Math.random() - 0.5) * 3, glow.concat('#ffffff'), 24, 11); }, i * 150); }
        else if (ev.e === 'lose') { over = 1.5; A.stopMusic(true); A.sfx('die'); }
      }
      f.ev.length = 0;
    }
    const mod = {
      label: 'Boss-Duell', noBar: true, noLevel: true, hideMain: true, endless: true,
      get rate() { return slow > 0 ? 0.35 : undefined; }, get fight() { return f; }, set fight(v) { f = v; },
      start(q) { s = q; born = N.now(); place(); },
      restart() { play(index); },
      key(code, down) { const own = N.more.opt.key; if (['Space', 'ArrowUp', 'KeyW', 'Enter', 'NumpadEnter'].indexOf(code) === -1 && (!own || code !== own)) return false; queue.push(down); return true; },
      pointer(id, x, down) { queue.push(down); },
      release() { held = false; queue = []; },
      simulate(dt) {
        if (slow > 0) slow -= dt * 2.6;
        if (over > 0) { over -= dt; if (f.over === 'win') s.x += E.C.SPEED * dt; if (over <= 0) { over = -1; done(); } return; }
        if (over < 0) return;
        if (!ready) {
          // Kampf beginnt auf einem Schlag der Musik (ohne Ton nach einer Sekunde)
          const m = A.songTime(), beat = 60 / boss.bpm, wait = N.now() - born;
          if (wait > 0.5 && (m <= 0 ? wait > 1 : m % beat < 0.012 || wait > 2)) ready = true;
          s.x += E.C.SPEED * dt; s.time += dt; return;
        }
        if (stop > 0) { stop -= dt; return; }                                   // kurzer Stillstand beim Treffer
        if (queue.length) held = queue.shift();
        K.step(f, dt, held); s.x += E.C.SPEED * dt; s.time += dt; place(); events();
        rot = N.fx.turn(s, rot, dt); N.fx.wake(s, dt, cols());
        for (const b of f.balls) if (!b.seen && !K.isBeam(b) && b.ty !== 'v' && b.at - f.t <= K.lead(b)) { b.seen = true; shotAt = N.now(); if (!b.n) A.sfx('pop'); }
        // weiter vorne wieder anfangen, falls ein Kampf sehr lange dauert (man sieht nichts davon)
        if (s.x > 8800) s.x = 8800;
      },
      frame() { if (!s || over) return; trail.push({ x: s.x + 0.5, y: s.y + 0.5 }); while (trail.length > 20) trail.shift(); },
      behind() {
        // Decke, solange die Schwerkraft gedreht ist oder gleich dreht
        const c = G.ctx, turn = f.balls.find((b) => b.ty === 'v'), soon = turn ? turn.at - f.t : 9;
        if (boss.acts.some((l) => l.some((a) => a.includes('v')))) {
          const y = G.wy(K.ROOM); c.save(); c.fillStyle = 'rgba(16,10,40,0.82)'; c.fillRect(0, -20, G.viewW, y + 20); c.fillStyle = N.game.level.def.colors.accent; c.fillRect(0, y - 3, G.viewW, 3); c.restore();
        }
        if (soon < 0.8) { const up1 = f.gs === 1, q = 1 - soon / 0.8; c.save(); c.globalAlpha = 0.25 + 0.5 * q; c.fillStyle = up1 ? '#ffd84a' : '#4aa8ff'; for (let x = 60; x < G.viewW; x += 130) for (let k = 0; k < 3; k++) { const y0 = G.groundY - 60 - k * 95 - (up1 ? 1 : -1) * q * 40, d = up1 ? -1 : 1; c.beginPath(); c.moveTo(x - 22, y0); c.lineTo(x, y0 + d * 24); c.lineTo(x + 22, y0); c.lineTo(x + 22, y0 + 12 * -d); c.lineTo(x, y0 + d * 12); c.lineTo(x - 22, y0 + 12 * -d); c.closePath(); c.fill(); } c.restore(); }
      },
      world() {
        const c = G.ctx, t = N.now(), cs = cols(), age = t - born;
        // Strahlen: erst eine dünne Linie, dann der Treffer
        for (const b of f.balls) if (K.isBeam(b)) {
          const q = b.at - f.t; if (q > K.lead(b) || q < 0.06) continue;
          const low = b.ty === 'x', y = G.wy(up(low ? 0.38 : 2.2)), k = 1 - q / K.lead(b);
          c.save(); c.globalAlpha = 0.35 + 0.5 * k; c.strokeStyle = BAD; c.lineWidth = 1.5 + 2.5 * k; c.setLineDash([12, 9]); c.lineDashOffset = -t * 90; c.beginPath(); c.moveTo(0, y); c.lineTo(G.wx(bossAt().x), y); c.stroke();
          c.globalAlpha = 0.12 + 0.12 * k; c.fillStyle = BAD; const h = TS * (low ? 0.75 : 2.7); c.fillRect(0, y - h / 2, G.wx(bossAt().x), h); c.restore();
        }
        if (beam && t - beam.t < 0.26) { const q = (t - beam.t) / 0.26, low = beam.ty === 'x', y = G.wy(up(low ? 0.38 : 2.2)), h = TS * (low ? 0.75 : 2.7) * (1 - q * q); c.save(); c.globalAlpha = 1 - q * 0.6; c.fillStyle = glow[0]; c.fillRect(0, y - h / 2, G.wx(bossAt().x), h); c.fillStyle = '#ffffff'; c.fillRect(0, y - h / 5, G.wx(bossAt().x), h / 2.5); c.restore(); }
        // Boss
        const b = bossAt(), r = TS * 1.7, come = Math.pow(Math.max(0, 1 - age / 0.9), 2) * 9, kick = Math.max(0, 1 - (t - shotAt) / 0.22), hurt = Math.max(0, 1 - (t - hitAt) / 0.6), gone = f.over === 'win' ? 1 - Math.max(0, over) / 1.9 : 0;
        const back = Math.max(0, 1 - (t - backAt) / 0.3);
        if (gone < 0.75) { c.save(); c.globalAlpha = Math.max(0, 1 - gone / 0.7); c.translate(G.wx(b.x + come) + kick * 12 - back * 34, G.wy(b.y)); c.rotate(back * -0.35 + gone * 2.2); SC.boss(c, boss.kind, r * (1 + gone * 0.5), t, 0.2 + 0.6 * Math.pow(1 - (Math.max(0, A.songTime()) * boss.bpm / 60) % 1, 3), 1 - f.hp / f.max, hurt); c.restore(); }
        // Kugeln
        for (const q of f.balls) {
          const left = q.at - f.t; if (!K.isBall(q) || left > K.lead(q) || q.done) continue;
          const w = K.where(q, left), x = G.wx(px() + far(w.d)), start = smooth((K.lead(q) - left) / 0.3), y = G.wy(b.y + (up(w.h) - b.y) * start);
          if (K.isGold(q)) gold(c, x, y, TS * 0.42, t, q.gone ? 0.35 : 1, w.d);
          else {
            const back1 = q.ty === 'b' && left < 0.55; let al = 1;
            if (q.ty === 't') al = w.d > 8.5 ? 1 : w.d > 7 ? 0.08 + 0.92 * (w.d - 7) / 1.5 : w.d > 2.6 ? 0.08 : w.d > 1.6 ? 0.08 + 0.92 * (2.6 - w.d) : 1;
            if (N.more.opt.contrast) al = Math.max(al, 0.4);
            c.save(); c.globalAlpha = al; c.translate(x + (q.ty === 'z' && left > 0.3 && left < 0.75 ? Math.sin(t * 70) * 2.5 : 0), y);
            c.fillStyle = 'rgba(12,6,30,0.55)'; c.strokeStyle = BAD; c.lineWidth = N.more.opt.contrast ? 5 : 3; c.beginPath(); c.arc(0, 0, TS * 0.46, 0, Math.PI * 2); c.fill(); c.stroke();
            if (back1) c.scale(-1, 1); SC.shot(c, boss.kind, TS * 0.32, t + q.at, 1, glow[0]); c.restore();
          }
        }
        if (f.fly) { const y = f.fly, k = Math.min(1, (f.t - y.from) / (y.at - y.from)), x0 = G.wx(px()), y0 = G.wy(up(y.h)), x1 = G.wx(b.x), y1 = G.wy(b.y), x = x0 + (x1 - x0) * k, yy = y0 + (y1 - y0) * k - Math.sin(k * Math.PI) * 26; c.save(); c.globalAlpha = 0.5; c.strokeStyle = y.perfect ? '#5ee6ff' : GOLD; c.lineWidth = y.perfect ? 13 : 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(x0 + (x - x0) * 0.55, y0 + (yy - y0) * 0.55); c.lineTo(x, yy); c.stroke(); c.restore(); gold(c, x, yy, TS * 0.42, t * 3, 1, 9); }
        // Figur
        if (f.over !== 'lose') {
          c.save(); if (f.safe > 0) c.globalAlpha = 0.45 + 0.4 * Math.abs(Math.sin(t * 13));
          G.drawTrail(trail, s, cs, N.face); G.drawAvatar(s.x, s.y, rot, 'cube', s.gs, cs, true, 1, N.face); c.restore();
        }
        c.save(); c.textAlign = 'center'; c.textBaseline = 'middle'; pops = pops.filter((p) => t - p.t < 0.9);
        pops.forEach((p) => { const q = (t - p.t) / 0.9; c.globalAlpha = 1 - q * q * q; G.outlinedText(p.text, Math.max(80, Math.min(G.viewW - 80, G.wx(p.x))), G.wy(p.y) - q * 34, p.size * (q < 0.12 ? 0.7 + q * 2.5 : 1), p.color, 7); }); c.restore();
        if (flash && t - flash < 0.1) { c.save(); c.globalAlpha = 0.16 * (1 - (t - flash) / 0.1); c.fillStyle = '#ffffff'; c.fillRect(0, 0, G.viewW, G.viewH); c.restore(); }
      },
      hud() {
        const c = G.ctx, t = N.now(), V = G.viewW, w = Math.min(330, V * 0.38), x = V / 2 - w / 2, shake = t - hurtAt < 0.5 ? Math.sin(t * 60) * 5 : 0;
        c.save(); c.textBaseline = 'middle'; c.textAlign = 'center';
        G.outlinedText(nameOf(index), V / 2, 22, 19, '#ffffff', 5);
        c.fillStyle = G.INK; G.roundRect(x - 4, 36, w + 8, 18, 9); c.fill();
        for (let i = 0; i < f.max; i++) { c.fillStyle = i < f.hp ? (f.hp <= f.max / 3 ? '#ff8a3b' : '#ff5a78') : 'rgba(255,255,255,0.16)'; G.roundRect(x + i * w / f.max + 1, 40, w / f.max - 2, 10, 4); c.fill(); }
        c.textAlign = 'left'; G.outlinedText('♥'.repeat(f.hearts) + '♡'.repeat(K.HEARTS - f.hearts), 16 + shake, 32, 30, '#ff6f91', 6);
        const a = Math.max(0, 3.4 - (t - born));
        if (a > 0) { c.globalAlpha = Math.min(1, a * 1.4); c.textAlign = 'center'; G.outlinedText(boss.tip, V / 2, 82, Math.min(20, V / 40), '#ffe066', 6); c.globalAlpha = 1; }
        // Beim ersten Kampf steht an den Kugeln, was zu tun ist
        if (index === 0 && !N.more.konter.won && f.t < 22) for (const b of f.balls) { const q = b.at - f.t; if (!K.isBall(b) || q > K.lead(b) - 0.15 || q < 0.1) continue; const p = K.where(b, q); c.textAlign = 'center'; G.outlinedText(K.isGold(b) ? 'Reinspringen!' : 'Ausweichen!', G.wx(px() + far(p.d)), G.wy(up(p.h)) - 36, 17, K.isGold(b) ? GOLD : BAD, 5); }
        if (over) { c.textAlign = 'center'; G.outlinedText(f.over === 'win' ? 'Besiegt!' : 'Verloren …', V / 2, G.viewH * 0.36, 54, f.over === 'win' ? '#ffe066' : '#ff6f91', 11); }
        c.restore();
        return true;
      },
    };
    function done() {
      const m = N.more.konter, bit = 1 << index, win = f.over === 'win', first = win && !(m.won & bit), clean = win && f.hearts === K.HEARTS, newClean = clean && !(m.heil & bit);
      m.runs++; m.rally = Math.max(m.rally, f.rally); if (win) m.won |= bit; if (clean) m.heil |= bit;
      N.writeMore(); N.checkAch(); N.goMenu(); N.report('duell', { index, win, hearts: f.hearts });
      show({ index, win, first, clean, newClean, f });
    }
    return mod;
  }
  const smooth = (q) => { q = Math.max(0, Math.min(1, q)); return q * q * (3 - 2 * q); };
  /** Goldene Kugel mit Strahlenkranz; nahe an der Figur zieht sich ein Ring zusammen. */
  function gold(c, x, y, r, t, al, d) {
    c.save(); c.globalAlpha *= al; c.translate(x, y);
    c.save(); c.rotate(t * 2.4); c.fillStyle = 'rgba(255,216,74,0.42)'; for (let i = 0; i < 8; i++) { c.rotate(Math.PI / 4); c.beginPath(); c.moveTo(-r * 0.2, -r); c.lineTo(0, -r * (1.62 + 0.14 * Math.sin(t * 9 + i))); c.lineTo(r * 0.2, -r); c.closePath(); c.fill(); } c.restore();
    c.fillStyle = GOLD; c.strokeStyle = '#8a5a00'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = '#fff6c0'; c.beginPath(); c.arc(-r * 0.3, -r * 0.32, r * 0.28, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, r * 0.52, 0, Math.PI * 2); c.stroke();
    if (d > 0 && d < 5) { c.globalAlpha = 0.8 * (1 - d / 5); c.strokeStyle = '#ffffff'; c.lineWidth = 2.5; c.beginPath(); c.arc(0, 0, r * (1.2 + d * 0.5), 0, Math.PI * 2); c.stroke(); }
    c.restore();
  }

  function play(i) {
    N.openWindow('konter', false); N.openWindow('hall', false);
    const a = arena(i);
    N.startCustom(a.def, { label: 'Zurück', mod: duel(i), level: a.level, onExit() { N.goMenu(); show(); } });
  }
  function show(r) {
    const m = N.more.konter, n = count(m.won);
    $('koTitle').textContent = !r ? 'Boss-Duell' : r.win ? nameOf(r.index) + ' besiegt!' : nameOf(r.index) + ' gewinnt';
    $('koText').textContent = !r ? 'Goldene Kugeln: hineinspringen und zurückschlagen. Dunkle: ausweichen. Genau in der Mitte getroffen zählt doppelt.'
      : r.win ? (r.newClean ? 'Ohne einen Kratzer! ' : r.clean ? 'Wieder ohne Kratzer. ' : '') + r.f.perfect + ' von ' + r.f.hits + ' Schlägen perfekt, ' + Math.round(r.f.t) + ' Sekunden.' + (r.first && r.index < 11 ? ' ' + nameOf(r.index + 1) + ' wartet schon.' : r.first ? ' Das waren alle!' : '')
        : 'Ihm fehlten noch ' + r.f.hp + ' von ' + r.f.max + ' Leben. ' + (r.f.hits ? 'Gleich nochmal!' : 'Tipp: Spring in die goldenen Kugeln hinein.');
    const box = $('koList'); box.textContent = '';
    B.forEach((b, i) => {
      const e = document.createElement('button'), cv = document.createElement('canvas'), nm = document.createElement('span'), free = open(i), won = m.won & (1 << i), heil = m.heil & (1 << i);
      e.className = 'ko-item' + (won ? ' won' : '') + (free ? '' : ' shut'); e.disabled = !free; e.id = 'ko-' + i;
      G.paintOn(cv, 64, 64, (c) => { c.translate(32, 33); if (!free) { c.filter = 'brightness(0)'; c.globalAlpha = 0.35; } SC.boss(c, b.kind, 19, 1.2, 0, 0, 0); });
      nm.textContent = free ? nameOf(i) : '???'; e.append(cv, nm);
      if (won) { const k = document.createElement('em'); k.textContent = heil ? '★' : '✓'; k.title = heil ? 'Besiegt, ohne ein Herz zu verlieren' : 'Besiegt'; e.appendChild(k); }
      e.setAttribute('aria-label', (free ? nameOf(i) : 'Noch gesperrt') + (heil ? ', ohne Treffer besiegt' : won ? ', besiegt' : ''));
      e.onclick = () => { A.sfx('click'); N.blurActive(); play(i); };
      box.appendChild(e);
    });
    const next = r ? (r.win && r.index < 11 ? r.index + 1 : r.index) : Math.min(11, B.findIndex((b, i) => !(m.won & (1 << i))) === -1 ? 11 : B.findIndex((b, i) => !(m.won & (1 << i))));
    $('koGo').lastChild.textContent = r && next === r.index ? 'Nochmal' : 'Gegen ' + nameOf(next); $('koGo').onclick = () => { A.sfx('click'); N.blurActive(); play(next); };
    $('koCount').textContent = n + ' von 12 besiegt' + (m.heil ? ' · ' + count(m.heil) + ' ohne Kratzer ★' : '');
    N.openWindow('konter', true);
  }
  $('koClose').onclick = () => { A.sfx('click'); N.openWindow('konter', false); N.buildMenu(); };
  window.NeonKonter = { play, open: () => show(), count };
  window.NeonHall.add({
    id: 'konter', name: 'Boss-Duell', text: 'Schlag dem Boss seine Kugeln zurück', open: () => show(), badge: () => (N.more.konter.won ? count(N.more.konter.won) + '/12' : ''),
    paint: (cv) => G.paintOn(cv, 60, 60, (c) => { c.save(); c.translate(42, 21); SC.boss(c, 5, 12, 0.6, 0, 0.4, 0); c.restore(); c.save(); c.translate(15, 45); c.rotate(-0.3); c.fillStyle = '#5ee6ff'; c.strokeStyle = G.INK; c.lineWidth = 3; c.fillRect(-9, -9, 18, 18); c.strokeRect(-9, -9, 18, 18); c.fillStyle = G.INK; c.fillRect(-5, -4, 3, 5); c.fillRect(2, -4, 3, 5); c.restore(); c.strokeStyle = 'rgba(255,216,74,0.6)'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(20, 38); c.lineTo(28, 31); c.stroke(); gold(c, 30, 30, 6, 0.3, 1, 9); }),
  });
})();
