/*
 * Neon Hop – Werkstatt für den Editor: „Level würfeln“ (Startpunkt aus geprüften Mustern) und „Eigene Melodie“.
 *
 * Würfeln: setzt Muster aus js/infinite.js hintereinander, die zur gewählten Härte und zu den gewählten Figuren passen. Jedes beginnt
 * und endet am Boden im Würfel-Modus, darum geht jede Reihenfolge auf. Dazwischen drei Münzen. Prüfen: node tools/verify-wuerfel.js
 * Melodie: 32 Achtel (vier Takte), ein Zeichen je Achtel, '.' = Pause, 0–9 = Tonhöhe auf der Fünftonleiter des Lieds; klingt darum
 * nie falsch. Geprüft von Engine.cleanTune (auch auf dem Server), gespielt in js/audio.js (withTune).
 */
(function (root) {
  'use strict';
  const isNode = typeof module !== 'undefined' && module.exports;
  const I = isNode ? require('./infinite.js') : root.NeonInfinite;
  const flat = (q) => (Array.isArray(q[0]) ? q.reduce((a, b) => a.concat(flat(b)), []) : [q]);
  // Was vorkommen darf: [Kennung, Name, Zeichen in der Karte]
  const KINDS = [['cube', 'Würfel', ''], ['ship', 'Rakete', 'S'], ['ball', 'Kugel', 'B'], ['ufo', 'Ufo', 'F'], ['wave', 'Welle', 'W'], ['robot', 'Roboter', 'R'], ['spider', 'Spinne', 'P'], ['swing', 'Schaukel', 'X'], ['water', 'Wasser', 'hO'], ['space', 'Weltall', '0skG'], ['twin', 'Doppelt', 'Z'], ['boss', 'Geschosse', 'Q']];
  const LENGTHS = [['Kurz', 230], ['Mittel', 420], ['Lang', 680]], TIER = [null, [0, 1], [1, 3], [4, 6], [7, 9]];
  let table = null;
  /** Alle Muster mit ihren Figuren und der Stufe, in der sie zuerst vorkommen. */
  function patterns() {
    if (table) return table;
    table = Object.keys(I.PATTERNS).map((name) => {
      const has = new Set(); let tier = 99;
      for (let s = 1; s < 5; s++) flat(I.PATTERNS[name](I.rng(s * 77))).forEach((rows) => rows.forEach((row) => KINDS.forEach((k) => { if (k[2] && [...k[2]].some((ch) => row.includes(ch))) has.add(k[0]); })));
      if (!has.size) has.add('cube');
      const tiers = I.TIERS6.map((t, i) => (t.includes(name) ? i : -1)).filter((i) => i >= 0); if (tiers.length) tier = tiers[0];
      return { name, kinds: [...has], tiers, tier };
    }).filter((q) => q.tiers.length);
    return table;
  }
  /** Karte würfeln. opt = { level: 1–4, length: 0–2, kinds: [Kennungen] }. Gibt { rows, starts, used } zurück. */
  function roll(seed, opt) {
    const r = I.rng(seed), kinds = opt.kinds.length ? opt.kinds : ['cube'], [lo, hi] = TIER[opt.level], target = LENGTHS[opt.length][1];
    const fits = (q) => q.kinds.every((k) => kinds.includes(k));
    let pool = patterns().filter((q) => fits(q) && q.tiers.some((t) => t >= lo && t <= hi));
    // Gibt es in dieser Härte nichts mit den gewählten Figuren, dann das Nächstliegende
    kinds.forEach((k) => { if (!pool.some((q) => q.kinds.includes(k))) { const near = patterns().filter((q) => fits(q) && q.kinds.includes(k)).sort((a, b) => Math.abs(a.tier - lo) - Math.abs(b.tier - lo)); if (near.length) pool.push(near[0]); } });
    if (!pool.length) pool = patterns().filter((q) => q.kinds[0] === 'cube' && q.tier <= hi);
    const out = Array(10).fill(''), starts = [], used = []; let last = '', coins = 0;
    const add = (rows) => { const w = Math.max(...rows.map((q) => q.length)), pad = Array(10 - rows.length).fill('').concat(rows); pad.forEach((q, i) => { out[i] += (q + '.'.repeat(w)).slice(0, w); }); };
    const rest = (n, coin) => { const rows = Array(10).fill('.'.repeat(n)); if (coin) rows[7] = rows[7].slice(0, 5) + 'c' + rows[7].slice(6); add(rows); };
    rest(14, false);
    // jede gewählte Figur kommt mindestens einmal dran, danach frei nach Zufall
    const must = kinds.filter((k) => pool.some((q) => q.kinds.includes(k)));
    while (out[0].length < target) {
      let list = pool.filter((q) => q.name !== last);
      if (must.length) { const k = must.splice(r.int(must.length), 1)[0], some = list.filter((q) => q.kinds.includes(k)); if (some.length) list = some; } else {
        // sonst nähmen Figuren mit vielen Mustern überhand: zuerst die Figur, dann das Muster ziehen
        const k = r.pick(kinds), some = list.filter((q) => q.kinds.includes(k)); if (some.length) list = some;
      }
      if (!list.length) list = pool;
      const q = r.pick(list), rows = flat(I.PATTERNS[q.name](r)), w = rows.reduce((n, x) => n + Math.max(...x.map((y) => y.length)), 0);
      if (out[0].length + w > 980) break;
      last = q.name; starts.push(out[0].length); used.push(q.name); rows.forEach(add);
      if (coins < 3 && out[0].length > target * (coins + 1) / 4) { coins++; rest(12, true); } else rest(2, false);
    }
    while (coins < 3) { coins++; rest(12, true); }
    return { rows: out, starts, used };
  }
  /** Melodie würfeln: ein Motiv, eine Antwort, wieder das Motiv, ein Schluss. */
  function rollTune(seed) {
    const r = I.rng(seed), RH = ['x.x.x.xx', 'x.xx.xx.', 'xx.xx.x.', 'x..x..x.', 'x.x.xx.x', 'xxx.x.x.'], beat = r.pick(RH), other = r.pick(RH);
    const bar = (rh, start) => { let p = start, s = ''; for (const c of rh) { if (c === '.') { s += '.'; continue; } s += p; p = Math.max(1, Math.min(9, p + r.pick([-2, -1, -1, 1, 1, 2, 3, -3]))); } return s; };
    const a = bar(beat, 3 + r.int(4)), b = bar(other, 4 + r.int(4)), end = bar(beat, 4 + r.int(3)).split('');
    for (let i = 7; i >= 0; i--) if (end[i] !== '.') { end[i] = '5'; break; }
    return a + b + a + end.join('');
  }
  const pure = { KINDS, LENGTHS, patterns, roll, rollTune };
  if (isNode) { module.exports = pure; return; }

  // ----- Fenster ------------------------------------------------------------------------------------------------------------
  const N = root.NeonHop, E = root.Engine, A = root.GameAudio, G = N.gfx, ED = root.NeonEditor, L = root.LEVELS, $ = (id) => document.getElementById(id);
  const any = (n) => Math.floor(Math.random() * n), seedNow = () => (any(4294967295) + 1) >>> 0;
  const FIRST = ['Wirbel', 'Blitz', 'Neon', 'Mond', 'Funken', 'Pixel', 'Sturm', 'Kristall', 'Turbo', 'Schatten', 'Zucker', 'Donner', 'Glitzer', 'Laser'], SECOND = ['pfad', 'tunnel', 'sprint', 'gewitter', 'fabrik', 'garten', 'brücke', 'salat', 'party', 'kurve', 'treppe', 'jagd'];
  if (root.NeonSprache.lang === 'en') { FIRST.splice(0, FIRST.length, 'Swirl', 'Flash', 'Neon', 'Moon', 'Spark', 'Pixel', 'Storm', 'Crystal', 'Turbo', 'Shadow', 'Sugar', 'Thunder', 'Glitter', 'Laser'); SECOND.splice(0, SECOND.length, ' path', ' tunnel', ' sprint', ' storm', ' factory', ' garden', ' bridge', ' salad', ' party', ' curve', ' stairs', ' chase'); }
  let opt = { level: 1, length: 0, kinds: ['cube', 'ship', 'ball'] }, now = null;

  function throwDice() {
    const card = roll(seedNow(), opt), themes = [any(125), any(125), any(125)], w = card.rows[0].length, extras = [];
    card.starts.forEach((x, i) => { if (i && i % 3 === 0) extras.push({ x: Math.max(0, x - 1), y: 8, t: 'shock', p: { power: 2 } }); });
    [1, 2].forEach((k) => { const x = card.starts.find((q) => q > w * k / 3); if (x) extras.push({ x, y: 9, t: 'color', p: { theme: themes[k], fade: 0.8 } }, { x, y: 7, t: 'bg', p: { style: 1 + any(14), ground: any(12) } }); });
    let music = any(L.length); while (L[music].takt) music = any(L.length);
    now = { name: FIRST[any(FIRST.length)] + SECOND[any(SECOND.length)], theme: themes[0], music, difficulty: opt.level, rows: card.rows, extras: E.cleanExtras(extras, 1012), used: card.used };
    renderDice();
  }
  /** Übersicht der gewürfelten Karte in drei Zeilen. */
  function drawMap(cv, d) {
    const w = 560, h = 156, lines = 3, cols = Math.ceil(d.rows[0].length / lines), k = w / cols, hh = h / lines, u = Math.min(k, (hh - 8) / 10), col = L[d.theme].colors;
    G.paintOn(cv, w, h, (c) => {
      for (let q = 0; q < lines; q++) {
        const y0 = (q + 1) * hh - 4; const g = c.createLinearGradient(0, q * hh, 0, y0); g.addColorStop(0, col.bgTop); g.addColorStop(1, col.bgBottom); c.fillStyle = g; c.fillRect(0, q * hh + 1, w, hh - 3); c.fillStyle = col.accent; c.fillRect(0, y0 - 1, w, 2);
        d.rows.forEach((row, i) => { for (let x = q * cols; x < Math.min(row.length, (q + 1) * cols); x++) {
          const ch = row[x]; if (ch === '.') continue; const X = (x - q * cols) * k, Y = y0 - 1 - (10 - i) * u, W = Math.max(k, 1.6);
          if (ch === '#' || ch === 'a' || ch === 'e' || ch === 'G' || ch === 'M' || ch === 'L') { c.fillStyle = '#0c0a22'; c.fillRect(X, Y, W + 0.3, u + 0.3); }
          else if ('^vmzYyQ'.includes(ch)) { c.fillStyle = '#ff5a7a'; c.beginPath(); if (ch === 'v') { c.moveTo(X, Y); c.lineTo(X + W, Y); c.lineTo(X + W / 2, Y + u); } else { c.moveTo(X, Y + u); c.lineTo(X + W, Y + u); c.lineTo(X + W / 2, Y); } c.fill(); }
          else if (ch === 'c') { c.fillStyle = '#ffd84a'; c.beginPath(); c.arc(X + W / 2, Y + u / 2, 3.4, 0, Math.PI * 2); c.fill(); }
          else if ('SBFWRPXCNKZEUD01234hiT'.includes(ch)) { c.fillStyle = 'rgba(255,255,255,0.75)'; c.fillRect(X, q * hh + 3, 2, hh - 8); }
          else { c.fillStyle = '#ffffff'; c.beginPath(); c.arc(X + W / 2, Y + u / 2, 2, 0, Math.PI * 2); c.fill(); }
        } });
      }
    });
  }
  function renderDice() {
    const chips = (box, list, on, act) => { $(box).textContent = ''; list.forEach((name, i) => { const b = document.createElement('button'); b.textContent = name; b.className = on(i) ? 'on' : ''; b.setAttribute('aria-pressed', on(i)); b.onclick = () => { A.sfx('click'); act(i); throwDice(); }; $(box).appendChild(b); }); };
    chips('wuLevel', ['Leicht', 'Mittel', 'Schwer', 'Extrem'], (i) => opt.level === i + 1, (i) => { opt.level = i + 1; });
    chips('wuLength', LENGTHS.map((q) => q[0]), (i) => opt.length === i, (i) => { opt.length = i; });
    chips('wuKinds', KINDS.map((q) => q[1]), (i) => opt.kinds.includes(KINDS[i][0]), (i) => { const k = KINDS[i][0]; if (opt.kinds.includes(k)) { if (opt.kinds.length > 1) opt.kinds = opt.kinds.filter((q) => q !== k); } else opt.kinds.push(k); });
    drawMap($('wuMap'), now);
    $('wuInfo').textContent = '„' + now.name + '“ · ' + now.used.length + ' Muster · ' + Math.round(now.rows[0].length / 10.4) + ' Sekunden · Musik: ' + L[now.music].name;
  }
  function openDice() { throwDice(); N.openWindow('wuerfel', true); }
  $('cmDice').onclick = () => { A.sfx('click'); openDice(); };
  $('wuRoll').onclick = () => { A.sfx('switch'); throwDice(); };
  $('wuTake').onclick = () => { A.sfx('click'); if (ED.create(now)) N.openWindow('wuerfel', false); };
  $('wuClose').onclick = () => { A.sfx('click'); N.openWindow('wuerfel', false); };

  // ----- Melodie --------------------------------------------------------------------------------------------------------------
  const COLS = 32, ROWS = 10, REST = '.'.repeat(COLS);
  const HUE = ['#ff5a5a', '#ff9b3b', '#ffd84a', '#a8e04a', '#4ad07a', '#3ad0c8', '#4aa8ff', '#7a7aff', '#b06aff', '#ff6ac8'];
  let tune = REST, playing = null, down = null, raf = 0, erase = false;
  const base = () => L[ED.current.music].music;
  function store() { ED.setTune(E.cleanTune(tune)); }
  function set(x, y) { const old = tune[x], ch = erase ? '.' : String(y); if (old === ch) return; tune = tune.slice(0, x) + ch + tune.slice(x + 1); if (playing) playing.tune = E.cleanTune(tune) || REST; else if (ch !== '.') A.note(base(), y); }
  function drawTune() {
    const cv = $('meGrid'), box = cv.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2), w = Math.max(200, Math.round(box.width * dpr)), h = Math.max(100, Math.round(box.height * dpr)), c = cv.getContext('2d');
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    const cw = w / COLS, rh = h / ROWS; c.fillStyle = '#1d1442'; c.fillRect(0, 0, w, h);
    for (let x = 0; x < COLS; x++) { c.fillStyle = Math.floor(x / 8) % 2 ? 'rgba(255,255,255,0.09)' : 'rgba(255,255,255,0.045)'; c.fillRect(x * cw + 0.5, 0, cw - 1, h); if (x % 2 === 0) { c.fillStyle = 'rgba(255,255,255,0.04)'; c.fillRect(x * cw, 0, cw, h); } }
    c.fillStyle = 'rgba(255,255,255,0.10)'; for (let y = 1; y < ROWS; y++) c.fillRect(0, y * rh - 0.5, w, 1); c.fillStyle = 'rgba(255,255,255,0.35)'; for (let b = 1; b < 4; b++) c.fillRect(b * 8 * cw - 1, 0, 2, h);
    const at = playing && A.songTime() > 0 ? Math.floor(A.songTime() / (30 / playing.bpm)) % COLS : -1;
    if (at >= 0) { c.fillStyle = 'rgba(255,255,255,0.22)'; c.fillRect(at * cw, 0, cw, h); }
    for (let x = 0; x < COLS; x++) { if (tune[x] === '.') continue; const y = Number(tune[x]), Y = (ROWS - 1 - y) * rh; c.fillStyle = HUE[y]; c.fillRect(x * cw + 1.5, Y + 1.5, cw - 3, rh - 3); if (x === at) { c.strokeStyle = '#ffffff'; c.lineWidth = 2.5 * dpr; c.strokeRect(x * cw + 1.5, Y + 1.5, cw - 3, rh - 3); } }
  }
  function loop() { if ($('melodie').classList.contains('hidden')) { raf = 0; return; } drawTune(); raf = requestAnimationFrame(loop); }
  function renderTune() { $('mePlay').textContent = playing ? 'Stopp' : 'Anhören'; $('meInfo').textContent = tune === REST ? 'Tipp ins Feld: Jede Spalte ist ein Achtel, oben ist hoch. Nochmals tippen löscht den Ton.' : 'Begleitung aus „' + L[ED.current.music].name + '“. Ohne Töne läuft wieder das normale Lied.'; }
  function play(on) { if (on) { playing = A.withTune(base(), E.cleanTune(tune) || REST); A.playMusic(playing, 2); } else if (playing) { playing = null; A.playMenuMusic(); } renderTune(); }
  function openTune() { tune = ED.current.tune || REST; renderTune(); N.openWindow('melodie', true); if (!raf) raf = requestAnimationFrame(loop); }
  const cell = (e) => { const b = $('meGrid').getBoundingClientRect(); return [Math.max(0, Math.min(COLS - 1, Math.floor((e.clientX - b.left) / b.width * COLS))), Math.max(0, Math.min(ROWS - 1, ROWS - 1 - Math.floor((e.clientY - b.top) / b.height * ROWS)))]; };
  $('meGrid').addEventListener('pointerdown', (e) => { if (e.button > 0) return; e.preventDefault(); const [x, y] = cell(e); try { $('meGrid').setPointerCapture(e.pointerId); } catch (q) { /* ältere Browser */ } down = e.pointerId; erase = tune[x] === String(y); set(x, y); });
  $('meGrid').addEventListener('pointermove', (e) => { if (down !== e.pointerId) return; const [x, y] = cell(e); set(x, y); });
  ['pointerup', 'pointercancel'].forEach((t) => $('meGrid').addEventListener(t, (e) => { if (down === e.pointerId) { down = null; store(); renderTune(); } }));
  $('mePlay').onclick = () => play(!playing);
  $('meRoll').onclick = () => { tune = rollTune(seedNow()); if (playing) playing.tune = tune; else A.sfx('switch'); store(); renderTune(); };
  $('meClear').onclick = () => { tune = REST; if (playing) playing.tune = REST; A.sfx('click'); store(); renderTune(); };
  $('meDone').onclick = () => { A.sfx('click'); play(false); store(); N.openWindow('melodie', false); ED.showMusic(); };
  $('edTune').onclick = () => { A.sfx('click'); openTune(); };
  root.NeonWerkstatt = Object.assign({ openDice, openTune, get tune() { return tune; }, get card() { return now; } }, pure);
})(typeof window !== 'undefined' ? window : this);
