/*
 * Neon Hop – Selber malen: eigenes Gesicht auf 12 × 12 Feldern, sechs Plätze. Stand: neonhop.more.v1, Feld mal
 * ({ use = getragener Platz (0 = keiner), pics: [{ p = 144 Zeichen, t = Stand }], win }). Ein Zeichen = eine Farbe aus PALETTE:
 * 0 ist die Würfelfarbe, 1 die zweite Farbe; so passt sich das Bild an, wenn man die Farbe wechselt. Gezeichnet wird es in
 * js/game.js (pixelCube). Mitspieler sehen das Bild nicht, sondern weiterhin das gewählte normale Gesicht.
 */
(function () {
  'use strict';
  const N = window.NeonHop, A = window.GameAudio, G = N.gfx, $ = (id) => document.getElementById(id);
  const Z = 12, EMPTY = '0'.repeat(Z * Z), HEX = '0123456789abcdef';
  const NAMES = ['Würfelfarbe', 'Zweite Farbe', 'Schwarz', 'Weiss', 'Grau', 'Rot', 'Orange', 'Gelb', 'Hellgrün', 'Dunkelgrün', 'Türkis', 'Blau', 'Violett', 'Rosa', 'Haut', 'Braun'];
  // Vorlagen zum Weitermalen (alle selbst gezeichnet)
  const SAMPLES = [
    ['Lachen', '000000000000 000000000000 000220022000 000220022000 000220022000 000000000000 020000000020 022000000220 002222222200 000222222000 000000000000 000000000000'],
    ['Katze', '211111111112 221111111122 2d21111112d2 2dd222222dd2 200000000002 203300003302 203200002302 200000000002 20000dd00002 200202202002 200020020002 222222222222'],
    ['Frosch', '888888888888 833388883338 832388883238 833388883338 888888888888 888888888888 898888888898 889999999988 8888dddd8888 888888888888 888888888888 999999999999'],
    ['Herz', '000000000000 005500005500 055550055550 553555555555 553555555555 555555555555 055555555550 005555555500 000555555000 000055550000 000005500000 000000000000'],
    ['Gespenst', 'bbbb3333bbbb bbb333333bbb bb33333333bb bb32233223bb bb32233223bb bb33333333bb bb33322333bb bb33322333bb bb33333333bb bb33333333bb bb33b33b33bb bb3bb33bb3bb'],
    ['Melone', '999999999999 933333333339 955555555559 955255525559 955555555559 955552555259 955555555559 952555525559 955555555559 955525555259 933333333339 999999999999'],
    ['Ninja', '222222222222 222222222222 555555555555 222222222222 2eeeeeeeeee2 2ee33ee33ee2 2ee32ee32ee2 2eeeeeeeeee2 222222222222 222222222222 222222222222 222222222222'],
    ['Roboter', '444444444444 4bbbbbbbbbb4 4baabbbbaab4 4baabbbbaab4 4bbbbbbbbbb4 4bb777777bb4 4bbbbbbbbbb4 444444444444 454444444484 444444444444 443434343444 444444444444'],
  ].map(([name, p]) => [name, p.replace(/ /g, '')]);
  let slot = 1, color = 2, tool = 'pen', mirror = false, pic = EMPTY, undo = [], last = null, down = false, sample = 0, raf = 0, hover = -1;

  const mal = () => N.more.mal, paint = (ch) => (ch === '0' ? G.playerColors()[0] : ch === '1' ? G.playerColors()[1] : N.PALETTE[HEX.indexOf(ch)]);
  function store() { const q = mal().pics[slot - 1], p = pic === EMPTY ? '' : pic; if (q.p === p) return; q.p = p; q.t++; if (!p && mal().use === slot) wear(0); N.writeMore(); }
  function wear(n) { mal().use = n; mal().ut++; N.writeMore(); }
  function push() { undo.push(pic); if (undo.length > 60) undo.shift(); }
  const put = (p, i, ch) => p.slice(0, i) + ch + p.slice(i + 1);
  function dot(x, y) {
    if (x < 0 || y < 0 || x >= Z || y >= Z) return;
    pic = put(pic, y * Z + x, HEX[color]); if (mirror) pic = put(pic, y * Z + Z - 1 - x, HEX[color]);
  }
  function line(a, b) { const n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]), 1); for (let i = 0; i <= n; i++) dot(Math.round(a[0] + (b[0] - a[0]) * i / n), Math.round(a[1] + (b[1] - a[1]) * i / n)); }
  function fill(x, y) {
    const from = pic[y * Z + x], to = HEX[color]; if (from === to) return;
    const todo = [[x, y]]; if (mirror && pic[y * Z + Z - 1 - x] === from) todo.push([Z - 1 - x, y]);
    while (todo.length) { const [a, b] = todo.pop(); if (a < 0 || b < 0 || a >= Z || b >= Z || pic[b * Z + a] !== from) continue; pic = put(pic, b * Z + a, to); todo.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]); }
  }

  function draw() {
    const cv = $('mlPad'), box = cv.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2), w = Math.max(120, Math.round(box.width * dpr));
    if (cv.width !== w) { cv.width = w; cv.height = w; }
    const c = cv.getContext('2d'), s = w / Z; c.clearRect(0, 0, w, w);
    for (let i = 0; i < Z * Z; i++) { c.fillStyle = paint(pic[i]); c.fillRect(Math.floor((i % Z) * s), Math.floor(Math.floor(i / Z) * s), Math.ceil(s), Math.ceil(s)); }
    c.strokeStyle = 'rgba(20,10,60,0.28)'; c.lineWidth = Math.max(1, dpr); c.beginPath(); for (let i = 1; i < Z; i++) { c.moveTo(i * s, 0); c.lineTo(i * s, w); c.moveTo(0, i * s); c.lineTo(w, i * s); } c.stroke();
    if (mirror) { c.strokeStyle = 'rgba(255,60,120,0.9)'; c.lineWidth = 2 * dpr; c.setLineDash([6 * dpr, 5 * dpr]); c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2, w); c.stroke(); c.setLineDash([]); }
    if (hover >= 0) { c.strokeStyle = '#ffffff'; c.lineWidth = 2.5 * dpr; c.strokeRect((hover % Z) * s + 1, Math.floor(hover / Z) * s + 1, s - 2, s - 2); }
  }
  /** Vorschau: So sieht das Bild im Spiel aus, springend und als Pilot. */
  function preview() {
    if ($('mal').classList.contains('hidden')) { raf = 0; return; }
    const t = performance.now() / 1000, q = (t * 0.9) % 1.6, y = q < 0.8 ? Math.sin(q / 0.8 * Math.PI) * 30 : 0, r = q < 0.8 ? q / 0.8 * Math.PI / 2 : 0, calm = N.save.fxReduced;
    // Fläche nur einmal anlegen: Bei jedem Bild neu kostet sie auf dem Handy mehr als alles andere
    const cv = $('mlShow'), dpr = Math.min(window.devicePixelRatio || 1, 2), c = cv.getContext('2d');
    if (cv.width !== 132 * dpr) { cv.width = 132 * dpr; cv.height = 76 * dpr; }
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, 132, 76);
    {
      c.fillStyle = '#2b1d63'; c.beginPath(); c.roundRect ? c.roundRect(0, 0, 132, 76, 12) : c.rect(0, 0, 132, 76); c.fill(); c.fillStyle = '#5ee6ff'; c.fillRect(8, 65, 116, 2.5);
      c.save(); c.translate(38, 50 - (calm ? 0 : y)); c.rotate(calm ? 0 : r); G.cubeOn(c, 28, G.playerColors(), pic); c.restore();
      c.save(); c.translate(94, 30 + (calm ? 0 : Math.sin(t * 2.4) * 5)); c.rotate(calm ? 0 : Math.cos(t * 2.4) * -0.14); c.save(); c.translate(-1, -6); G.cubeOn(c, 19, G.playerColors(), pic); c.restore();
      c.fillStyle = G.playerColors()[1]; c.strokeStyle = '#000'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-21, 0); c.lineTo(21, 2); c.lineTo(13, 14); c.lineTo(-19, 14); c.closePath(); c.fill(); c.stroke(); c.restore();
    }
    raf = requestAnimationFrame(preview);
  }
  function mini(cv, p, px) { G.paintOn(cv, px, px, (c) => { c.translate(px / 2, px / 2); G.cubeOn(c, px * 0.86, G.playerColors(), p); }); }
  function render() {
    const sl = $('mlSlots'); sl.textContent = '';
    for (let i = 1; i <= 6; i++) {
      const b = document.createElement('button'), p = i === slot ? pic : mal().pics[i - 1].p, cv = document.createElement('canvas');
      b.className = 'ml-slot' + (i === slot ? ' on' : ''); b.setAttribute('aria-label', 'Platz ' + i + (p && p !== EMPTY ? '' : ', leer') + (mal().use === i ? ', angezogen' : ''));
      if (p && p !== EMPTY) mini(cv, p, 34); else G.paintOn(cv, 34, 34, (c) => { c.strokeStyle = 'rgba(29,20,66,0.45)'; c.lineWidth = 3; c.setLineDash([5, 4]); c.strokeRect(4, 4, 26, 26); c.setLineDash([]); c.beginPath(); c.moveTo(17, 11); c.lineTo(17, 23); c.moveTo(11, 17); c.lineTo(23, 17); c.stroke(); });
      b.appendChild(cv); if (mal().use === i) { const e = document.createElement('i'); b.appendChild(e); }
      b.onclick = () => { A.sfx('click'); store(); choose(i); }; sl.appendChild(b);
    }
    const pl = $('mlPal'); pl.textContent = '';
    for (let i = 0; i < 16; i++) { const b = document.createElement('button'); b.className = 'ml-col' + (i === color ? ' on' : ''); b.style.background = paint(HEX[i]); b.title = NAMES[i]; b.setAttribute('aria-label', NAMES[i]); if (i < 2) b.textContent = i ? '2' : '1'; b.onclick = () => { color = i; A.sfx('click'); render(); }; pl.appendChild(b); }
    [['mlPen', tool === 'pen'], ['mlFill', tool === 'fill'], ['mlMirror', mirror]].forEach(([id, on]) => { $(id).classList.toggle('on', on); $(id).setAttribute('aria-pressed', on); });
    $('mlUndo').disabled = !undo.length; $('mlWear').disabled = pic === EMPTY; $('mlWear').lastChild.textContent = mal().use === slot ? 'Trage ich' : 'Anziehen';
    draw();
  }
  function choose(i) { slot = i; pic = mal().pics[i - 1].p || EMPTY; undo = []; sample = 0; render(); }

  const cell = (e) => { const b = $('mlPad').getBoundingClientRect(); return [Math.floor((e.clientX - b.left) / b.width * Z), Math.floor((e.clientY - b.top) / b.height * Z)]; };
  const inside = (p) => p[0] >= 0 && p[1] >= 0 && p[0] < Z && p[1] < Z;
  const pad = $('mlPad');
  pad.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return; e.preventDefault(); const p = cell(e); if (!inside(p)) return;
    try { pad.setPointerCapture(e.pointerId); } catch (x) { /* ältere Browser */ }
    push(); down = e.pointerId; last = p; if (tool === 'fill') { fill(p[0], p[1]); down = false; store(); render(); } else { line(p, p); draw(); }
  });
  pad.addEventListener('pointermove', (e) => {
    const p = cell(e); hover = e.pointerType === 'mouse' && inside(p) ? p[1] * Z + p[0] : -1;
    if (down === e.pointerId && tool === 'pen') { line(last, p); last = p; }
    draw();
  });
  const end = (e) => { if (down === false || down !== e.pointerId) return; down = false; if (undo[undo.length - 1] === pic) undo.pop(); store(); render(); };
  pad.addEventListener('pointerup', end); pad.addEventListener('pointercancel', end); pad.addEventListener('pointerleave', () => { hover = -1; draw(); });

  $('mlPen').onclick = () => { tool = 'pen'; A.sfx('click'); render(); };
  $('mlFill').onclick = () => { tool = 'fill'; A.sfx('click'); render(); };
  $('mlMirror').onclick = () => { mirror = !mirror; A.sfx('click'); render(); };
  $('mlUndo').onclick = () => { if (!undo.length) return; pic = undo.pop(); A.sfx('click'); store(); render(); };
  $('mlClear').onclick = () => { if (pic === EMPTY) return; push(); pic = EMPTY; A.sfx('click'); store(); render(); };
  $('mlSample').onclick = () => { push(); pic = SAMPLES[sample % SAMPLES.length][1]; sample++; A.sfx('click'); store(); render(); };
  $('mlWear').onclick = () => { store(); if (mal().use !== slot) wear(slot); A.sfx('orb'); close(); };
  $('mlClose').onclick = () => { A.sfx('click'); store(); close(); };
  function close() { N.openWindow('mal', false); N.designs(); N.buildMenu(); }
  function open(i) {
    const m = mal(), free = m.pics.findIndex((q) => !q.p) + 1;
    N.openWindow('designs', false); N.openWindow('mal', true);
    choose(i || m.use || free || 1); if (!raf) raf = requestAnimationFrame(preview);
  }
  window.addEventListener('resize', () => { if (!$('mal').classList.contains('hidden')) draw(); });
  window.NeonMalen = { open, wear, SAMPLES, EMPTY, get pic() { return pic; } };
})();
