/*
 * Neon Hop – Kopfnüsse: erst denken, dann laufen lassen. Die ganze Strecke ist zu sehen; man setzt Marken, an denen die Figur tippt,
 * und drückt Start. Gelöst ist eine Karte mit allen Münzen im Ziel. Die Zahl der Marken ist die kleinste, mit der es geht.
 * Karten: js/kopfnuss-karten.js (erzeugt, siehe tools/make-kopfnuss.js), Rechnung: js/kopfnuss-regeln.js.
 * Stand: more.nuss ({ Karte: 1 = gelöst, 2 = ohne Tipp gelöst }).
 * Tages-Kopfnuss: für alle dieselbe Karte aus js/kopfnuss-tage.js (erst bei Bedarf geladen), Stand more.nusstag.
 */
(function () {
  'use strict';
  const N = window.NeonHop, E = window.Engine, A = window.GameAudio, G = N.gfx, R = window.NeonKopfnussRegeln, LIST = window.NeonKopfnussKarten, $ = (id) => document.getElementById(id);
  const TS = G.TS, CH = ['Springen', 'Ringe und Felder', 'Kopfüber', 'Alles zusammen'];
  const LOOK = [{ bgTop: '#12224f', bgBottom: '#2f62c8', accent: '#8adcff', ground: '#16286a' }, { bgTop: '#2c0d4a', bgBottom: '#8f38b8', accent: '#ffd84a', ground: '#3a1160' }, { bgTop: '#062a3a', bgBottom: '#1f8a8a', accent: '#8affea', ground: '#0a3a48' }, { bgTop: '#0c0826', bgBottom: '#4a2a8a', accent: '#ffb86b', ground: '#1a1040' }];
  const done = (id) => N.more.nuss[id] || 0, count = () => LIST.filter((p) => done(p.id)).length;
  const openFrom = (ch) => ch === 0 || LIST.filter((p) => p.ch === ch - 1 && done(p.id)).length >= 4;       // vier gelöste öffnen das nächste Kapitel
  let live = null;

  function puzzleMod(p, level) {
    const need = R.coinsOf(level), W = level.length, colors = LOOK[p.ch];
    let marks = [], run = null, phase = 'plan', path = [], paths = [], trail = [], drag = -1, dragOff = 0, moved = false, end = null, tries = 0, hinted = false, wait = 0, rot = 0, hoverX = -1;
    const me = {
      label: 'Kopfnuss', noBar: true, noLevel: true, hideMain: true, endless: true,
      get stand() { return { marks: marks.slice(), phase, tries, end, hinted }; },
      start() {}, restart() { stop(); }, release() {},
      key(code, down) {
        if (code === 'Space' || code === 'Enter' || code === 'NumpadEnter') { if (down) toggle(); return true; }
        if ((code === 'Delete' || code === 'Backspace') && down) { clear(); return true; } return false;
      },
      pointer(id, x, down) { if (!down) up(); },
      simulate(dt) {
        if (phase === 'win') { wait -= dt; if (wait <= 0) { phase = 'fertig'; finish(); } return; }
        if (phase !== 'lauf') return; if (wait > 0) { wait -= dt; return; }
        run.step(); const s = run.s;
        if (run.tapped) { N.fx.shock(s.x + s.size / 2, s.y + s.size / 2, '#ffffff', 5); }
        N.fx.events(s, G.playerColors()); rot = N.fx.turn(s, rot, dt); if (Math.round(s.time * 240) % 4 === 0) path.push([s.x + s.size / 2, s.y + s.size / 2]);
        if (run.over) over();
      },
      frame() { if (phase === 'lauf' && run) { trail.push({ x: run.s.x + run.s.size / 2, y: run.s.y + run.s.size / 2 }); if (trail.length > 22) trail.shift(); } },
      world: paint, hud: () => true,
      down, move, up, toggle, clear, hint,
    };
    function over() {
      tries++; paths = [path].concat(paths).slice(0, 2); const s = run.s;
      if (run.over === 'gelöst') { phase = 'win'; wait = 1.1; A.stopMusic(true); A.sfx('win'); end = null; for (let i = 0; i < 3; i++) setTimeout(() => { if (live === me) N.fx.burst(W - 2, 2 + i * 1.6, ['#ffd84a', '#5ee6ff', '#ff5ec8'], 18, 8); }, i * 140); bar(); return; }
      end = { x: Math.min(W - 0.7, s.x + s.size / 2), y: s.y + s.size / 2, why: run.over, coins: s.coins.size }; phase = 'plan'; if (run.over === 'tot') { N.fx.explode(s, G.playerColors()); A.sfx('die'); } else A.sfx('hit');
      bar(run.over === 'münze' ? 'Im Ziel, aber es fehlt noch ' + (need - s.coins.size === 1 ? 'eine Münze.' : (need - s.coins.size) + ' Münzen.') : tries === 3 && !hinted ? 'Die gestrichelte Linie zeigt den letzten Lauf. Unten gibt es auch einen Tipp.' : '');
    }
    function toggle() { if (phase === 'plan') { run = R.runner(level, marks); N.game.state = run.s; path = [[0.5, 0.5]]; trail = []; rot = 0; end = null; phase = 'lauf'; wait = 0.25; A.sfx('click'); if (!A.isPlaying()) A.playMusic(N.game.level.def.music, 2); bar(); } else if (phase === 'lauf') stop(); }
    function stop() { if (phase === 'lauf') { paths = [path].concat(paths).slice(0, 2); phase = 'plan'; A.sfx('click'); } fresh(); bar(); }
    function fresh() { run = null; N.game.state = E.createState(); }
    function clear() { if (phase !== 'plan') return; marks = []; A.sfx('click'); bar(); }
    function hint() {
      if (phase !== 'plan') return; hinted = true; A.sfx('star');
      // die erste Marke der Lösung, die noch nicht (ungefähr) stimmt
      const sorted = marks.slice().sort((a, b) => a - b), i = p.lsg.findIndex((x, k) => sorted[k] === undefined || Math.abs(sorted[k] - x) > 0.2);
      if (i < 0) { bar('Deine Marken stimmen schon. Drück Start!'); return; }
      marks = p.lsg.slice(0, i + 1).concat(sorted.slice(i + 1).filter((x) => x > p.lsg[i] + R.GAP)); bar('Marke ' + (i + 1) + ' sitzt jetzt richtig.');
    }
    // ----- Marken setzen: antippen setzt oder löscht, ziehen verschiebt --------------------------------------------------------------
    const view = () => { const V = G.viewW, H = G.viewH, z = Math.min((V - 24) / (W * TS), (H - 190) / (10.6 * TS), 1.15); return { z, ox: (V - W * TS * z) / 2, base: Math.min(H - 118, 66 + 10.4 * TS * z + Math.max(0, (H - 190 - 10.6 * TS * z) / 2)) }; };
    const toX = (px) => { const v = view(); return (px / G.scale - v.ox) / (TS * v.z); };
    const clamp = (x) => Math.max(1, Math.min(W - 1, Math.round(x * 20) / 20)), free = (x, not) => marks.every((m, i) => i === not || Math.abs(m - x) >= R.GAP);
    function down(px, py) {
      if (phase !== 'plan') return; const x = toX(px), v = view(), y = py / G.scale; if (y < v.base - 10.6 * TS * v.z || y > v.base + 64 || x < -0.5 || x > W + 0.5) return;
      const reach = Math.max(0.9, 26 / (TS * v.z)); let i = -1; marks.forEach((m, k) => { if (Math.abs(m - x) < reach && (i < 0 || Math.abs(m - x) < Math.abs(marks[i] - x))) i = k; });
      moved = false; if (i >= 0) { drag = i; dragOff = marks[i] - x; return; }
      if (marks.length >= p.n) { A.sfx('hit'); bar('Mehr als ' + p.n + (p.n === 1 ? ' Marke' : ' Marken') + ' gibt es nicht. Zieh eine an einen anderen Ort oder tipp sie an, um sie zu löschen.'); return; }
      if (!free(clamp(x), -1)) return; marks.push(clamp(x)); drag = marks.length - 1; dragOff = 0; moved = true; A.sfx('pop'); bar('');
    }
    function move(px) {
      hoverX = toX(px); if (drag < 0 || phase !== 'plan') return; const x = clamp(toX(px) + dragOff);
      if (Math.abs(x - marks[drag]) > 0.04 && (moved || Math.abs(x - marks[drag]) > 0.15) && free(x, drag)) { marks[drag] = x; moved = true; }
    }
    function up() { if (drag < 0) return; if (!moved) { marks.splice(drag, 1); A.sfx('click'); } drag = -1; bar(''); }

    function bar(text) {
      $('knStart').textContent = phase === 'lauf' ? 'Stopp' : 'Start'; $('knStart').disabled = phase === 'win'; $('knLeft').textContent = marks.length + ' von ' + p.n + (p.n === 1 ? ' Marke' : ' Marken'); $('knClear').disabled = phase !== 'plan' || !marks.length; $('knHint').disabled = phase !== 'plan';
      if (text !== undefined) $('knText').textContent = text || (marks.length ? 'Tipp eine Marke an, um sie zu löschen, oder zieh sie.' : 'Tipp in die Strecke: Dort springt die Figur.');
      else if (phase === 'lauf') $('knText').textContent = '';
    }
    function finish() {
      if (p.day) { finishDay(p, tries, hinted); return; }
      const old = done(p.id), val = hinted ? 1 : 2; N.more.nuss[p.id] = Math.max(old, val); N.writeMore(); N.checkAch(); N.goMenu(); N.report('nuss', { id: p.id, tries }); show({ p, tries, hinted });
    }
    // ----- Bild -----------------------------------------------------------------------------------------------------------------------
    function paint() {
      const c = G.ctx, V = G.viewW, H = G.viewH, v = view(), u = TS * v.z, X = (x) => v.ox + x * u, Y = (y) => v.base - y * u, top = Y(10.4);
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, colors.bgTop); g.addColorStop(1, colors.bgBottom); c.fillStyle = g; c.fillRect(0, 0, V, H);
      // Karopapier wie auf einem Bauplan
      c.save(); c.beginPath(); c.rect(X(0), top, W * u, Y(0) - top); c.clip(); c.fillStyle = 'rgba(8,6,30,0.28)'; c.fillRect(X(0), top, W * u, Y(0) - top); c.strokeStyle = 'rgba(255,255,255,0.09)'; c.lineWidth = 1; c.beginPath(); for (let x = 0; x <= W; x++) { c.moveTo(X(x), top); c.lineTo(X(x), Y(0)); } for (let y = 0; y <= 10; y++) { c.moveTo(X(0), Y(y)); c.lineTo(X(W), Y(y)); } c.stroke(); c.restore();
      c.fillStyle = colors.ground; c.fillRect(X(0), Y(0), W * u, u * 0.5); c.fillStyle = colors.accent; c.fillRect(X(0), Y(0), W * u, 3);
      // Marken-Linien hinter der Strecke
      marks.forEach((m, i) => { c.save(); c.strokeStyle = i === drag ? '#ffffff' : '#ffe066'; c.globalAlpha = i === drag ? 0.9 : 0.5; c.lineWidth = 2; c.setLineDash([5, 6]); c.beginPath(); c.moveTo(X(m), top); c.lineTo(X(m), Y(0)); c.stroke(); c.restore(); });
      if (phase === 'plan' && drag < 0 && hoverX > 0 && hoverX < W && marks.length < p.n) { c.save(); c.globalAlpha = 0.25; c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.beginPath(); c.moveTo(X(hoverX), top); c.lineTo(X(hoverX), Y(0)); c.stroke(); c.restore(); }
      // Teile mit den Zeichnungen des Spiels, verkleinert
      c.save(); c.translate(v.ox, v.base); c.scale(v.z, v.z); c.translate(0, -G.groundY); G.camX = 0; me.wide = 1 / v.z; G.drawObjects(level, colors, 0.3, 0);
      // Flugbahnen der letzten Läufe
      paths.concat().reverse().forEach((q, i, all) => { c.save(); c.globalAlpha = i === all.length - 1 ? 0.75 : 0.25; line(c, q); c.restore(); }); if (phase === 'lauf' || phase === 'win') { c.save(); c.globalAlpha = 0.75; line(c, path); c.restore(); }
      if (phase === 'lauf' || phase === 'win') { const s = run.s; G.drawTrail(trail, s, G.playerColors(), N.face); G.drawAvatar(s.x, s.y, rot, s.mode, s.gs, G.playerColors(), true, s.size, N.face); N.carry(s); } else G.drawAvatar(0, 0, 0, 'cube', 1, G.playerColors(), true, 1, N.face);
      G.drawParticles();
      if (end) { const ex = G.wx(end.x), ey = G.wy(end.y); c.strokeStyle = end.why === 'tot' ? '#ff4a6a' : '#ffd84a'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(ex - 13, ey - 13); c.lineTo(ex + 13, ey + 13); c.moveTo(ex + 13, ey - 13); c.lineTo(ex - 13, ey + 13); c.stroke(); }
      c.restore();
      // Zielfahne
      const fx = X(W) - 4; c.fillStyle = '#ffffff'; c.fillRect(fx, Y(3.4), 3.5, Y(0) - Y(3.4)); for (let i = 0; i < 12; i++) { c.fillStyle = (i % 4 + Math.floor(i / 4)) % 2 ? '#1d1442' : '#ffffff'; c.fillRect(fx - 4 * u * 0.26 + (i % 4) * u * 0.26, Y(3.4) + Math.floor(i / 4) * u * 0.26, u * 0.26 + 0.5, u * 0.26 + 0.5); }
      // Griffe der Marken unter dem Boden
      marks.forEach((m, i) => { const x = X(m), y = Y(0) + 30, n = marks.filter((q) => q < m).length + 1, r = i === drag ? 19 : 16, lit = phase === 'lauf' && run && run.s.x + 0.5 >= m; c.fillStyle = lit ? '#ffffff' : '#ffe066'; c.strokeStyle = G.INK; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 7, y - r + 3); c.lineTo(x, Y(0) + 5); c.lineTo(x + 7, y - r + 3); c.closePath(); c.fill(); c.stroke(); c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); c.stroke(); c.fillStyle = G.INK; c.font = '700 17px ' + G.FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(n), x, y + 1); });
      // Kopf
      c.textBaseline = 'middle'; c.textAlign = 'left'; G.outlinedText(p.day ? 'Tages-Kopfnuss' : CH[p.ch] + ' ' + (LIST.filter((q) => q.ch === p.ch).indexOf(p) + 1), 16, 28, 22, '#ffffff', 6); c.textAlign = 'center'; G.outlinedText('Alle Münzen und ins Ziel, mit ' + p.n + (p.n === 1 ? ' Marke' : ' Marken'), V / 2, 28, Math.min(19, V / 42), '#ffe066', 5);
      if (phase === 'win') G.outlinedText('Gelöst!', V / 2, H * 0.36, 56, '#ffe066', 11);
    }
    function line(c, q) { if (q.length < 2) return; c.strokeStyle = '#ffffff'; c.lineWidth = 3.5; c.setLineDash([2, 9]); c.lineCap = 'round'; c.beginPath(); q.forEach((a, i) => (i ? c.lineTo(G.wx(a[0]), G.wy(a[1])) : c.moveTo(G.wx(a[0]), G.wy(a[1])))); c.stroke(); c.setLineDash([]); }
    me.bar = bar; return me;
  }

  // Zeiger direkt auf dem Spielfeld: Marken brauchen auch die Bewegung
  const field = $('game');
  field.addEventListener('pointerdown', (e) => { if (!live || N.game.mod !== live || N.game.paused || e.button > 0) return; live.move(e.clientX); live.down(e.clientX, e.clientY); });
  window.addEventListener('pointermove', (e) => { if (live && N.game.mod === live && !N.game.paused) live.move(e.clientX); });
  $('knStart').onclick = () => { if (live) { N.blurActive(); live.toggle(); } }; $('knClear').onclick = () => { if (live) { N.blurActive(); live.clear(); } }; $('knHint').onclick = () => { if (live) { N.blurActive(); live.hint(); } };
  $('knBack').onclick = () => { A.sfx('click'); N.goMenu(); show(); };

  function play(p) {
    N.openWindow('kopfnuss', false); N.openWindow('hall', false);
    const base = window.LEVELS[[3, 21, 47, 90][p.ch]], def = { id: 'draft:kopfnuss', name: 'Kopfnuss', difficulty: 2, colors: LOOK[p.ch], music: base.music, extras: [], look: {}, map: [p.map] }, level = E.parseLevel(def);
    live = puzzleMod(p, level); N.startCustom(def, { label: 'Zurück', mod: live, level, onExit() { N.goMenu(); show(); } }); N.openWindow('knBar', true); live.bar('');
  }
  /** Beim Verlassen (js/game.js, goMenu): Leiste weg. */
  function leave() { live = null; N.openWindow('knBar', false); }

  // ----- Tages-Kopfnuss -------------------------------------------------------------------------------------------------------------
  const DAY = 864e5, WEEKDAYS = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
  const today = () => new Date(N.nowMs()).toISOString().slice(0, 10), dayNo = (d) => Math.floor(Date.parse(d + 'T00:00:00Z') / DAY), weekday = (d) => (dayNo(d) + 3) % 7;
  let loading = null;
  /** Vorrat laden (einmal). */
  function pool() {
    if (window.NeonKopfnussTage) return Promise.resolve(window.NeonKopfnussTage);
    if (!loading) loading = new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'js/kopfnuss-tage.js'; s.onload = () => ok(window.NeonKopfnussTage); s.onerror = () => { loading = null; s.remove(); no(new Error('nicht geladen')); }; document.head.appendChild(s); });
    return loading;
  }
  /** Karte eines Tages: Der Vorrat beginnt mit einem Montag, darum passt der Wochentag immer. */
  const ofDay = (list, d) => { const n = dayNo(d) + 3; return Object.assign({ day: d }, list[((n % list.length) + list.length) % list.length]); };
  /** Tage in Folge; gestern gelöst zählt noch. */
  const runTo = (n) => { let k = 0; while (N.more.nusstag.d[n - k]) k++; return k; };
  const streak = () => { const n = dayNo(today()); return runTo(n) || runTo(n - 1); };
  /** Ergebnis von heute oder null. */
  const result = () => { const v = N.more.nusstag.d[dayNo(today())]; return v ? { tries: v >> 1, hinted: !!(v & 1) } : null; };
  function playDay() { const d = today(); pool().then((list) => play(ofDay(list, d))).catch(() => N.toast('Die Tages-Kopfnuss konnte nicht geladen werden. Bist du online?')); }
  function finishDay(p, tries, hinted) {
    const s = N.more.nusstag, n = dayNo(p.day), first = !s.d[n];
    if (first) { s.d[n] = Math.min(9999, tries) * 2 + (hinted ? 1 : 0); s.n++; s.best = Math.max(s.best, runTo(n)); }
    N.writeMore(); N.checkAch(); N.goMenu(); N.report('nusstag', { tries }); show({ p, tries, hinted, first });
  }
  /** Text zum Teilen: verrät die Lösung nicht. */
  function dayText() {
    const r = result(), T = window.NeonSprache.T, d = today(), n = streak(); if (!r) return '';
    return ['Neon Hop · ' + T('Tages-Kopfnuss') + ' ' + Number(d.slice(8)) + '.' + Number(d.slice(5, 7)) + '.', (r.tries > 1 ? '🟨'.repeat(Math.min(7, r.tries - 1)) : '') + '🟩 ' + T('Gelöst im ' + r.tries + '. Versuch') + (r.hinted ? ' 💡' : ''), '🔥 ' + T(n + (n === 1 ? ' Tag in Folge' : ' Tage in Folge')), 'neon-hop.playtoki.app'].join('\n');
  }
  $('knDay').onclick = () => { A.sfx('click'); N.blurActive(); playDay(); };
  $('knShare').onclick = () => {
    A.sfx('click'); const text = dayText(); if (!text) { show(); return; } const done = () => N.toast('Kopiert!'), hand = () => N.toast(text);
    if (navigator.share && /Mobi|Android|iPhone|iPad/.test(navigator.userAgent)) navigator.share({ text }).catch(() => {}); else if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, hand); else hand();
  };
  function banner() {
    const d = today(), r = result(), solved = !!r, n = streak();
    $('knDayName').textContent = 'Tages-Kopfnuss'; $('knDayInfo').textContent = (solved ? 'Heute gelöst im ' + r.tries + '. Versuch. Morgen gibt es eine neue.' : WEEKDAYS[weekday(d)] + ', ' + ['leicht', 'leicht', 'mittel', 'mittel', 'schwer', 'schwer', 'schwer'][weekday(d)]) + (n ? ' · ' + n + (n === 1 ? ' Tag in Folge' : ' Tage in Folge') : '');
    leaf(); $('knDay').classList.toggle('ok', solved); $('knDayGo').textContent = solved ? '✓' : '▶'; N.openWindow('knShare', solved);
  }

  function show(r) {
    banner();
    const n = count(), next = LIST.find((p) => !done(p.id) && openFrom(p.ch));
    $('knTitle').textContent = r ? 'Gelöst!' : 'Kopfnüsse';
    $('knInfo').textContent = r && r.p.day ? (r.tries === 1 ? 'Gleich beim ersten Versuch! ' : 'Nach ' + r.tries + ' Versuchen. ') + 'Morgen wartet die nächste.' : r ? (r.tries === 1 ? 'Gleich beim ersten Versuch! ' : 'Nach ' + r.tries + ' Versuchen. ') + (r.hinted ? 'Mit Tipp. Ohne gibt es einen Stern.' : 'Ganz ohne Tipp!') + ' ' + n + ' von ' + LIST.length + ' gelöst.' : 'Erst denken, dann laufen lassen: Setz Marken, wo die Figur springen soll, und drück Start.';
    const box = $('knList'); box.textContent = '';
    CH.forEach((name, ch) => {
      const row = document.createElement('div'), h = document.createElement('b'), free = openFrom(ch); row.className = 'kn-row' + (free ? '' : ' shut'); h.textContent = free ? name : name + ' 🔒'; if (!free) h.title = 'Löse vier Karten aus „' + CH[ch - 1] + '“'; row.appendChild(h);
      LIST.filter((p) => p.ch === ch).forEach((p, i) => { const b = document.createElement('button'), d = done(p.id); b.textContent = i + 1; b.className = d ? 'ok' : ''; b.disabled = !free; b.id = 'kn-' + p.id; b.setAttribute('aria-label', name + ' ' + (i + 1) + (d ? ', gelöst' : '')); if (d === 2) { const s = document.createElement('i'); s.textContent = '★'; b.appendChild(s); } b.onclick = () => { A.sfx('click'); N.blurActive(); play(p); }; row.appendChild(b); });
      box.appendChild(row);
    });
    $('knGo').disabled = !next; $('knGo').lastChild.textContent = next ? (r ? 'Nächste Kopfnuss' : n ? 'Weiter' : 'Los geht\'s') : 'Alle gelöst!'; $('knGo').onclick = () => { if (next) { A.sfx('click'); N.blurActive(); play(next); } };
    N.openWindow('kopfnuss', true);
  }
  // Kalenderblatt mit dem heutigen Datum
  function leaf() { G.paintOn($('knDayPic'), 40, 40, (c) => { c.fillStyle = '#ffffff'; c.strokeStyle = G.INK; c.lineWidth = 2.5; c.lineJoin = 'round'; c.beginPath(); c.rect(5, 6, 30, 30); c.fill(); c.stroke(); c.fillStyle = '#e0554a'; c.fillRect(6, 7, 28, 8); c.fillStyle = G.INK; c.fillRect(12, 2, 3, 8); c.fillRect(25, 2, 3, 8); c.font = '700 17px ' + G.FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(Number(today().slice(8))), 20, 26); }); }
  $('knClose').onclick = () => { A.sfx('click'); N.openWindow('kopfnuss', false); N.buildMenu(); };
  window.NeonKopfnuss = { playDay, pool, ofDay, streak, dayText, play, open: () => show(), leave, count, LIST, get live() { return live; } };
  window.NeonHall.add({
    id: 'nuss', name: 'Kopfnüsse', text: 'Erst denken, dann laufen lassen', open: () => show(), badge: () => (!result() ? 'heute neu' : count() ? count() + '/' + LIST.length : ''),
    paint: (cv) => G.paintOn(cv, 60, 60, (c) => { c.strokeStyle = 'rgba(29,20,66,0.35)'; c.lineWidth = 3; c.setLineDash([3, 6]); c.lineCap = 'round'; c.beginPath(); c.moveTo(9, 40); c.quadraticCurveTo(22, 4, 34, 38); c.quadraticCurveTo(43, 14, 52, 30); c.stroke(); c.setLineDash([]); [[13, 49, 1], [35, 49, 2]].forEach(([x, y, n]) => { c.fillStyle = '#ffe066'; c.strokeStyle = G.INK; c.lineWidth = 2.5; c.beginPath(); c.arc(x, y, 8, 0, Math.PI * 2); c.fill(); c.stroke(); c.fillStyle = G.INK; c.font = '700 11px ' + G.FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(n), x, y + 0.5); }); c.save(); c.translate(22, 20); c.rotate(0.3); G.cubeOn(c, 15, G.playerColors(), N.face); c.restore(); c.fillStyle = '#ffd84a'; c.strokeStyle = '#8a5a00'; c.lineWidth = 2; c.beginPath(); c.arc(51, 24, 5, 0, Math.PI * 2); c.fill(); c.stroke(); }),
  });
})();
