/*
 * Neon Hop – Herausforderungen: geschaffte Level nochmals mit einer Spielregel. Jede Regel gibt pro Level einen Stern.
 * Die Physik bleibt immer gleich (jedes Level bleibt schaffbar), es ändert sich, was man sieht und wie schnell es läuft.
 * Sterne: neonhop.more.v1, Feld stars = { Level: Bitmuster der Regeln }. Bits bestehender Regeln nie umnummerieren.
 */
(function () {
  'use strict';
  const N = window.NeonHop, A = window.GameAudio, G = N.gfx, $ = (id) => document.getElementById(id);
  const RULES = [
    { id: 'spiegel', name: 'Spiegel', text: 'Alles läuft von rechts nach links.', mirror: true },
    { id: 'kopfueber', name: 'Kopfüber', text: 'Die Welt steht auf dem Kopf.', flip: true },
    { id: 'lampe', name: 'Taschenlampe', text: 'Es ist stockdunkel, nur um dich herum brennt Licht.', dark: 0.93 },
    { id: 'turbo', name: 'Turbo', text: 'Spiel und Musik laufen ein Viertel schneller.', rate: 1.25 },
    { id: 'memo', name: 'Gedächtnis', text: 'Hindernisse verschwinden, bevor du sie erreichst.', fade: true },
  ];
  const bits = (id) => N.more.stars[id] || 0, has = (id, r) => !!(bits(id) & (1 << r));
  const beaten = (def) => !!(N.save.levels[def.id] && N.save.levels[def.id].done);
  const total = () => window.LEVELS.reduce((n, d) => n + RULES.filter((q, r) => has(d.id, r)).length, 0);
  const next = (def, from) => { for (let k = 0; k < RULES.length; k++) { const r = (from + k) % RULES.length; if (!has(def.id, r)) return r; } return -1; };

  /** Spielregel als Zusatz-Modus (game.mod, siehe js/game.js). */
  function ruleMod(index, r) {
    const rule = RULES[r], def = window.LEVELS[index];
    return {
      rule, noLevel: true, rate: rule.rate, mirror: rule.mirror, flip: rule.flip, dark: rule.dark, fade: rule.fade,
      get label() { return rule.name + ' · ' + N.game.attempts; },
      finish() {
        const fresh = !has(def.id, r);
        N.report('regel', { id: def.id, rule: r, coins: N.game.state.coins.size, attempts: N.game.attempts });
        if (fresh) { N.more.stars[def.id] = bits(def.id) | (1 << r); N.writeMore(); N.checkAch(); }
        const go = next(def, r + 1), n = RULES.filter((q, k) => has(def.id, k)).length;
        $('winTitle').textContent = fresh ? 'Stern geholt!' : 'Geschafft!';
        $('winRec').textContent = '★'.repeat(n) + '☆'.repeat(RULES.length - n) + '  ' + (go < 0 ? 'Alle Sterne in diesem Level!' : rule.name + ' geschafft');
        $('winRec').classList.toggle('new', fresh);
        $('nextLabel').textContent = go < 0 ? 'Zur Übersicht' : 'Weiter: ' + RULES[go].name;
        this.next = go < 0 ? () => { N.goMenu(); open(r); } : () => play(index, go);
        N.openWindow('winRule', false);
        N.openWindow('win', true);
      },
      next: null,
      again() { play(index, r); },
    };
  }
  function play(index, r) {
    N.openWindow('rules', false); N.openWindow('hall', false);
    N.startLevel(index, false, false, false, ruleMod(index, r));
  }

  // ----- Fenster -----------------------------------------------------------
  let sel = 0;
  function paint(cv, r, z) {
    const px = z || 60;
    G.paintOn(cv, px, px, (c, w) => {
      const k = w / 60, me = G.colors[N.save.color];
      c.scale(k, k);
      const cube = (x, y, s, rot) => { c.save(); c.translate(x, y); c.rotate(rot || 0); G.cubeOn(c, s, me, N.face); c.restore(); };
      const arrow = (x, y, d) => { c.strokeStyle = '#ff6fa8'; c.lineWidth = 4; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x - 9 * d, y); c.lineTo(x + 9 * d, y); c.moveTo(x + 3 * d, y - 6); c.lineTo(x + 9 * d, y); c.lineTo(x + 3 * d, y + 6); c.stroke(); };
      if (r === 0) { cube(40, 34, 24); arrow(17, 34, -1); c.strokeStyle = '#2a8fd0'; c.lineWidth = 3; c.setLineDash([5, 5]); c.beginPath(); c.moveTo(30, 5); c.lineTo(30, 16); c.moveTo(30, 52); c.lineTo(30, 57); c.stroke(); c.setLineDash([]); }
      else if (r === 1) { c.fillStyle = '#4cc9f0'; c.fillRect(4, 7, 52, 5); cube(30, 25, 26, Math.PI); c.fillStyle = '#1d1442'; c.beginPath(); c.moveTo(44, 12); c.lineTo(50, 26); c.lineTo(56, 12); c.closePath(); c.fill(); c.beginPath(); c.moveTo(4, 12); c.lineTo(10, 26); c.lineTo(16, 12); c.closePath(); c.fill(); }
      else if (r === 2) { c.fillStyle = '#130d2e'; c.beginPath(); c.arc(30, 30, 27, 0, Math.PI * 2); c.fill(); const g = c.createRadialGradient(30, 32, 4, 30, 32, 24); g.addColorStop(0, 'rgba(255,240,170,0.95)'); g.addColorStop(1, 'rgba(255,240,170,0)'); c.fillStyle = g; c.beginPath(); c.arc(30, 30, 27, 0, Math.PI * 2); c.fill(); cube(30, 32, 20); }
      else if (r === 3) { cube(38, 30, 25); c.strokeStyle = '#ff8a3b'; c.lineWidth = 4; c.lineCap = 'round'; [[20, 14], [30, 8], [40, 14]].forEach((q) => { c.beginPath(); c.moveTo(q[1], q[0]); c.lineTo(q[1] + 12, q[0]); c.stroke(); }); }
      else if (r === 4) { cube(15, 40, 19); [[34, 0.12], [47, 0.5]].forEach((q) => { c.globalAlpha = q[1] + 0.15; c.fillStyle = '#1d1442'; c.beginPath(); c.moveTo(q[0] - 7, 50); c.lineTo(q[0], 32); c.lineTo(q[0] + 7, 50); c.closePath(); c.fill(); }); c.globalAlpha = 1; c.fillStyle = '#b980ff'; c.font = '700 21px ' + G.FONT; c.textAlign = 'center'; c.fillText('?', 34, 24); }
    });
  }
  function star(cv, px) {
    G.paintOn(cv, px, px, (c, w) => {
      const col = ['#4cc9f0', '#7dff9a', '#b980ff', '#ff8a3b', '#ff6fa8'];
      c.translate(w / 2, w * 0.53);
      c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = w * (i % 2 ? 0.2 : 0.44); c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath();
      c.fillStyle = '#ffe066'; c.strokeStyle = G.INK; c.lineWidth = w * 0.06; c.lineJoin = 'round'; c.stroke(); c.fill();
      col.forEach((q, i) => { const a = -Math.PI / 2 + i * Math.PI * 0.4; c.fillStyle = q; c.beginPath(); c.arc(Math.cos(a) * w * 0.27, Math.sin(a) * w * 0.27, w * 0.055, 0, Math.PI * 2); c.fill(); });
    });
  }
  function open(r) {
    if (r !== undefined) sel = r;
    const open1 = window.LEVELS.filter(beaten).length, tabs = $('ruTabs'), list = $('ruList');
    $('ruStats').textContent = total() + ' von ' + window.LEVELS.length * RULES.length + ' Sternen · jeder Stern ist eine Münze wert' + (open1 ? '' : ' · Schaffe zuerst ein Level!');
    tabs.textContent = '';
    RULES.forEach((q, i) => {
      const b = document.createElement('button'), cv = document.createElement('canvas'), t = document.createElement('b');
      b.className = 'ru-tab' + (i === sel ? ' on' : ''); b.title = q.text;
      paint(cv, i, 44); t.textContent = q.name;
      b.append(cv, t);
      b.onclick = () => { A.sfx('click'); open(i); };
      tabs.appendChild(b);
    });
    $('ruText').textContent = RULES[sel].text;
    list.textContent = '';
    let world = 0, box = null;
    window.LEVELS.forEach((d, i) => {
      if (d.world !== world) {
        world = d.world;
        const all = window.LEVELS.filter((q) => q.world === world), head = document.createElement('div');
        head.className = 'ds-label'; head.textContent = 'Welt ' + world + ' · ' + all.filter((q) => has(q.id, sel)).length + ' von ' + all.length;
        box = document.createElement('div'); box.className = 'ru-grid';
        list.append(head, box);
      }
      const b = document.createElement('button'), ok = beaten(d), got = has(d.id, sel);
      b.className = 'ru-cell d' + d.difficulty + (got ? ' got' : '') + (ok ? '' : ' locked');
      b.textContent = got ? '★' : String(i + 1);
      b.title = 'Level ' + (i + 1) + ': ' + d.name + (ok ? got ? ' (geschafft)' : '' : ' – erst normal schaffen');
      b.setAttribute('aria-label', b.title);
      b.onclick = () => { if (ok) play(i, sel); else N.toast('Schaffe „' + d.name + '“ zuerst ganz normal.'); };
      box.appendChild(b);
    });
    N.openWindow('rules', true);
    const first = [...list.querySelectorAll('.ru-cell')].find((b) => !b.classList.contains('locked') && !b.classList.contains('got'));
    if (first) list.scrollTop = Math.max(0, first.offsetTop - list.offsetTop - 60);
  }
  $('ruClose').onclick = () => { A.sfx('click'); N.openWindow('rules', false); N.buildMenu(); };
  // nach einem normalen Sieg: gleich eine passende Herausforderung anbieten
  $('winRule').onclick = () => { const i = N.game.levelIndex, r = next(window.LEVELS[i], 0); A.sfx('click'); if (r >= 0) play(i, r); };
  function offer(show) {
    const d = window.LEVELS[N.game.levelIndex], r = show && d ? next(d, 0) : -1;
    N.openWindow('winRule', r >= 0);
    if (r >= 0) $('winRule').lastChild.textContent = 'Herausforderung: ' + RULES[r].name;
  }

  window.NeonRules = { RULES, play, open, total, has, offer, star };
  window.NeonHall.add({ id: 'rules', name: 'Herausforderungen', text: 'Geschaffte Level mit Spielregel: Spiegel, Turbo, Dunkel …', paint: (cv) => star(cv, 60), badge: () => (total() ? total() + ' ★' : ''), open: () => open() });
})();
