/*
 * Neon Hop – Spielerpass: eine Karte mit Figur, Titel und den wichtigsten Zahlen, als Bild zum Speichern oder Teilen, dazu der
 * Verlauf der letzten 14 Tage. Wahl von Titel und Hintergrund: neonhop.more.v1, Feld pass; Meter pro Tag: Feld tage (js/game.js).
 * Das Bild entsteht auf dem Gerät; nichts davon wird irgendwohin geschickt.
 */
(function () {
  'use strict';
  const N = window.NeonHop, A = window.GameAudio, G = N.gfx, $ = (id) => document.getElementById(id);
  const WORLD = window.NeonKarte.WORLD, DAYS = 14, W = 1200, H = 675;
  const BAR = '#2ba8e0', TRACK = 'rgba(43,168,224,0.24)';                   // eine Grösse, eine Farbe (auf dunklem Grund geprüft)
  const num = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '\'');  // 12'840 wie in der Schweiz
  const bits = (m) => { let n = 0; for (let q = m || 0; q; q >>= 1) n += q & 1; return n; };
  const sum = (o, fn) => Object.keys(o || {}).reduce((n, k) => n + fn(o[k]), 0);

  function facts() {
    const st = { levels: 0, coins: 0, world: Array(13).fill(0), size: Array(13).fill(0), tries: Array(13).fill(0) };
    window.LEVELS.forEach((d) => { st.size[d.world]++; const q = N.save.levels[d.id]; if (!q) return; st.coins += q.coins.length; st.tries[d.world] += q.attempts || 0; if (q.done) { st.levels++; st.world[d.world]++; } });
    st.stars = sum(N.more.stars, bits); st.ach = Object.keys(N.stats.ach).length; st.achAll = window.NeonCollect.ACHIEVEMENTS.length;
    const top = Math.max(...st.tries); st.fav = top > 0 ? st.tries.indexOf(top) : 0;
    return st;
  }
  // Titel: [Kennung, Name, wofür, Bedingung]. Nur Zahlen, die nie sinken, damit ein Titel bleibt.
  const TITLES = [
    ['neu', 'Frisch geschlüpft', 'Für alle', () => true],
    ['maus', 'Springmaus', '2000 Sprünge', () => N.stats.jumps >= 2000],
    ['zaeh', 'Stehaufmännchen', '1000 Stürze', () => N.stats.deaths >= 1000],
    ['magnet', 'Münzmagnet', '100 Münzen', (f) => f.coins >= 100],
    ['boss', 'Boss-Schreck', '12 besiegte Bosse', () => N.stats.bosses >= 12],
    ['duell', 'Duell-Profi', '6 Siege im Boss-Duell', () => bits(N.more.konter.won) >= 6],
    ['gold', 'Goldnase', '600 Punkte im Münzregen', () => N.more.regen.best >= 600],
    ['schlau', 'Schlaukopf', '15 Lektionen', () => Object.keys(N.more.school).length >= 15],
    ['takt', 'Taktgefühl pur', '5 Lieder mit 80 % Takt', () => sum(N.more.takt, (q) => (q >= 80 ? 1 : 0)) >= 5],
    ['stern', 'Sternenstaub', '50 Sterne aus Herausforderungen', (f) => f.stars >= 50],
    ['tour', 'Weltenbummler', '10 Abschnitte in einer Zufalls-Tour', () => N.more.tour.best >= 10],
    ['fest', 'Festtiger', 'Ein Fest-Level geschafft', () => sum(N.more.feste, (q) => (q && q.done ? 1 : 0)) >= 1],
    ['kunst', 'Wandelndes Kunstwerk', 'Erfolg „Farbkasten“', () => !!N.more.mal.win],
    ['bau', 'Baukopf', 'Ein Level veröffentlicht', () => N.stats.published >= 1],
    ['rennen', 'Rennsemmel', '10 gewonnene Rennen', () => N.stats.raceWins >= 10],
    ['weit', 'Marathonwürfel', '2000 m in Infinity', () => N.save.infBest >= 2000],
    ['astro', 'Astro-Würfel', 'Welt 12 ganz geschafft', (f) => f.world[12] === f.size[12]],
    ['hundert', 'Hunderter-Club', '100 Level geschafft', (f) => f.levels >= 100],
    ['legende', 'Lebende Legende', 'Alle Level geschafft', (f) => f.levels === window.LEVELS.length],
  ];
  const freeTitles = (f) => TITLES.filter((q) => q[3](f)), freeWorlds = (f) => WORLD.map((q, i) => i).filter((i) => i && (i === 1 || f.world[i] > 0));
  function chosen(f) {
    const t = freeTitles(f), w = freeWorlds(f), p = N.more.pass;
    return { title: t.find((q) => q[0] === p.title) || t[t.length - 1], bg: w.includes(p.bg) ? p.bg : w[w.length - 1] };
  }

  /** Die Karte: 1200 × 675 Pixel. */
  function paint(cv) {
    const f = facts(), me = chosen(f), c = cv.getContext('2d'), base = window.LEVELS.filter((d) => d.world === me.bg).pop().colors, wide = window.LEVELS.length;
    cv.width = W; cv.height = H;
    const text = (t, x, y, size, col, align, weight, max) => { c.font = (weight || 600) + ' ' + size + 'px ' + G.FONT; c.textAlign = align || 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = col; while (max && size > 14 && c.measureText(t).width > max) { size -= 2; c.font = (weight || 600) + ' ' + size + 'px ' + G.FONT; } c.fillText(t, x, y); };
    const rr = (x, y, w, h, r, fill, line, lw) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.strokeStyle = line; c.lineWidth = lw || 4; c.stroke(); } };
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, base.bgTop); g.addColorStop(1, base.bgBottom); c.fillStyle = g; c.fillRect(0, 0, W, H);
    // ruhiges Muster aus Würfeln, je Welt anders verteilt
    c.save(); c.globalAlpha = 0.26; c.strokeStyle = base.accent; c.lineWidth = 5;
    for (let i = 0; i < 26; i++) { const a = i * 2.399 + me.bg * 1.7, x = W / 2 + Math.cos(a) * i * 27, y = H / 2 + Math.sin(a) * i * 17, s = 26 + (i * 37 + me.bg * 11) % 70; c.save(); c.translate(x, y); c.rotate(a); if (me.bg % 3 === 0) { c.beginPath(); c.arc(0, 0, s / 2, 0, Math.PI * 2); c.stroke(); } else if (me.bg % 3 === 1) c.strokeRect(-s / 2, -s / 2, s, s); else { c.beginPath(); c.moveTo(0, -s / 2); c.lineTo(s / 2, s / 2); c.lineTo(-s / 2, s / 2); c.closePath(); c.stroke(); } c.restore(); } c.restore();
    rr(14, 14, W - 28, H - 28, 34, null, base.accent, 8); rr(26, 26, W - 52, H - 52, 25, 'rgba(24,14,58,0.66)');
    // Kopf
    text('NEON HOP', 58, 82, 36, '#ffd84a', 'left', 700); text('SPIELERPASS', W - 58, 80, 24, 'rgba(255,255,255,0.72)', 'right', 600);
    // Bühne mit Figur und Begleiter
    rr(56, 108, 336, 300, 24, base.bgTop, 'rgba(255,255,255,0.28)', 3); c.save(); rr(58, 110, 332, 296, 22, base.bgTop); c.clip(); const gr = c.createLinearGradient(0, 110, 0, 406); gr.addColorStop(0, base.bgTop); gr.addColorStop(1, base.bgBottom); rr(58, 110, 332, 296, 22, gr); c.fillStyle = base.ground || '#1a1240'; c.fillRect(58, 352, 332, 60); c.fillStyle = base.accent; c.fillRect(58, 350, 332, 4); c.restore();
    c.save(); c.translate(238, 274); c.shadowColor = G.playerColors()[0]; c.shadowBlur = 34; G.cubeOn(c, 148, G.playerColors(), N.face); c.restore();
    const pet = window.NeonPets.chosen(); if (pet) window.NeonPets.paint(c, pet, 108, 306, 34, { t: 0.4, stage: window.NeonPets.stageOf(pet), mood: 'happy' });
    // Name und Titel
    text(N.save.name || 'Ohne Namen', 224, 462, 42, '#ffffff', 'center', 700, 330);
    c.font = '600 24px ' + G.FONT; const tw = Math.min(330, c.measureText(me.title[1]).width + 44); rr(224 - tw / 2, 482, tw, 42, 21, '#ffd84a'); text(me.title[1], 224, 512, 24, '#1d1442', 'center', 600, tw - 30);
    if (f.fav) text('Meist gespielt: ' + WORLD[f.fav], 224, 560, 20, 'rgba(255,255,255,0.72)', 'center', 500, 330);
    // sechs Zahlen
    const tiles = [[f.levels, 'von ' + wide + ' Leveln'], [f.coins, f.coins === 1 ? 'Münze' : 'Münzen'], [f.ach, 'von ' + f.achAll + ' Erfolgen'], [N.save.infBest, 'Meter in Infinity'], [N.stats.bosses, N.stats.bosses === 1 ? 'Boss besiegt' : 'Bosse besiegt'], [f.stars, f.stars === 1 ? 'Stern' : 'Sterne']];
    tiles.forEach((q, i) => { const x = 424 + (i % 3) * 243, y = 108 + Math.floor(i / 3) * 146; rr(x, y, 229, 132, 20, 'rgba(255,255,255,0.09)'); text(num(q[0]), x + 22, y + 72, 56, '#ffffff', 'left', 700, 190); text(q[1], x + 22, y + 108, 22, 'rgba(255,255,255,0.75)', 'left', 500, 190); });
    // Fortschritt je Welt: zwölf Messbalken, gleiche Farbe, direkt beschriftet
    text('Geschaffte Level je Welt', 424, 440, 22, 'rgba(255,255,255,0.85)', 'left', 600);
    const bw = 34, gap = (715 - bw * 12) / 11, y0 = 582, hh = 112;
    for (let w = 1; w <= 12; w++) { const x = 424 + (w - 1) * (bw + gap), q = f.world[w] / f.size[w], h = Math.round(hh * q); rr(x, y0 - hh, bw, hh, 6, TRACK); if (h > 0) { c.save(); c.beginPath(); c.rect(x, y0 - h, bw, h); c.clip(); rr(x, y0 - h, bw, Math.max(h + 8, 14), 5, BAR); c.restore(); } text(String(w), x + bw / 2, y0 + 25, 19, 'rgba(255,255,255,0.75)', 'center', 500); if (q === 1) text('★', x + bw / 2, y0 - hh - 5, 17, '#ffd84a', 'center', 600); }
    text('neon-hop.playtoki.app', 58, H - 48, 19, 'rgba(255,255,255,0.6)', 'left', 500);
    return { f, me };
  }

  const cv = document.createElement('canvas');
  let view = null, blob = null;
  function draw() {
    view = paint(cv); blob = null; $('paImg').src = cv.toDataURL('image/png');
    $('paImg').alt = 'Spielerpass: ' + (N.save.name || 'Ohne Namen') + ', ' + view.me.title[1] + ', ' + view.f.levels + ' Level, ' + view.f.coins + ' Münzen, ' + view.f.ach + ' Erfolge';
    if (cv.toBlob) cv.toBlob((b) => { blob = b; share(); }, 'image/png');
    const t = freeTitles(view.f), w = freeWorlds(view.f);
    $('paTitle').textContent = view.me.title[1]; $('paTitleInfo').textContent = t.length + ' von ' + TITLES.length + ' Titeln · ' + view.me.title[2];
    $('paBg').textContent = WORLD[view.me.bg]; $('paBgInfo').textContent = w.length + ' von 12 Hintergründen';
    ['paTitlePrev', 'paTitleNext'].forEach((id) => { $(id).disabled = t.length < 2; }); ['paBgPrev', 'paBgNext'].forEach((id) => { $(id).disabled = w.length < 2; });
    share();
  }
  function step(kind, d) {
    const p = N.more.pass, list = kind === 'title' ? freeTitles(view.f).map((q) => q[0]) : freeWorlds(view.f), now = kind === 'title' ? view.me.title[0] : view.me.bg;
    p[kind] = list[(list.indexOf(now) + d + list.length) % list.length]; N.writeMore(); A.sfx('click'); draw();
  }

  /** Verlauf: Meter pro Tag, 14 Balken mit Anzeige beim Darüberfahren oder Antippen. */
  function chart() {
    const box = $('paBars'), days = []; box.textContent = '';
    for (let i = DAYS - 1; i >= 0; i--) { const d = new Date(N.nowMs() - i * 864e5).toISOString().slice(0, 10); days.push({ d, m: N.more.tage[d] || 0 }); }
    const top = Math.max(...days.map((q) => q.m), 1), all = days.reduce((n, q) => n + q.m, 0), best = days.findIndex((q) => q.m === top && top > 1);
    const day = (d) => Number(d.slice(8)) + '.' + Number(d.slice(5, 7)) + '.';
    $('paSum').textContent = num(all) + ' m';
    days.forEach((q, i) => {
      const b = document.createElement('button'), bar = document.createElement('i'), lab = document.createElement('span'), tip = document.createElement('em');
      b.type = 'button'; b.className = 'pa-day' + (i === best ? ' best' : ''); b.setAttribute('aria-label', (i === DAYS - 1 ? 'Heute' : day(q.d)) + ': ' + num(q.m) + ' Meter');
      bar.style.height = q.m ? Math.max(4, q.m / top * 100) + '%' : '0'; tip.textContent = (i === DAYS - 1 ? 'Heute' : day(q.d)) + ' · ' + num(q.m) + ' m';
      if (i < 3) tip.className = 'l'; else if (i > DAYS - 4) tip.className = 'r';
      lab.textContent = i === 0 || i === 7 ? day(q.d) : i === DAYS - 1 ? 'Heute' : ''; b.append(tip, bar, lab); box.appendChild(b);
    });
    $('paNone').classList.toggle('hidden', all > 0);
  }

  const file = () => { try { return new File([blob], 'neon-hop-spielerpass.png', { type: 'image/png' }); } catch (e) { return null; } };
  function share() { let ok = false; try { const q = blob && file(); ok = !!(q && navigator.canShare && navigator.canShare({ files: [q] })); } catch (e) { ok = false; } $('paShare').classList.toggle('hidden', !ok); }
  $('paShare').onclick = () => { A.sfx('click'); const q = blob && file(); if (q) navigator.share({ files: [q], title: 'Mein Neon-Hop-Spielerpass' }).catch(() => {}); };
  $('paSave').onclick = () => {
    A.sfx('click'); const a = document.createElement('a'); let url = '';
    a.download = 'neon-hop-spielerpass.png'; if (blob && window.URL && URL.createObjectURL) url = a.href = URL.createObjectURL(blob); else a.href = cv.toDataURL('image/png');
    document.body.appendChild(a); a.click(); a.remove(); if (url) setTimeout(() => URL.revokeObjectURL(url), 30000);
    N.toast('Klappt das Speichern nicht? Halte das Bild gedrückt oder klick mit rechts darauf.');
  };
  $('paTitlePrev').onclick = () => step('title', -1); $('paTitleNext').onclick = () => step('title', 1); $('paBgPrev').onclick = () => step('bg', -1); $('paBgNext').onclick = () => step('bg', 1);
  $('paClose').onclick = () => { A.sfx('click'); N.openWindow('pass', false); };
  function open() { draw(); chart(); N.openWindow('pass', true); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (!$('pass').classList.contains('hidden')) draw(); }); }
  window.NeonPass = { open, TITLES, facts, paint };
  window.NeonHall.add({
    id: 'pass', name: 'Spielerpass', text: 'Deine Zahlen, dein Titel, ein Bild zum Teilen', open, badge: () => '',
    paint: (el) => G.paintOn(el, 60, 60, (c) => { c.save(); c.translate(30, 31); c.rotate(-0.09); c.fillStyle = '#2b1d63'; c.strokeStyle = G.INK; c.lineWidth = 3; c.beginPath(); c.rect(-24, -17, 48, 34); c.fill(); c.stroke(); c.save(); c.translate(-11, -1); G.cubeOn(c, 17, G.playerColors(), N.face); c.restore(); c.fillStyle = '#ffd84a'; c.fillRect(4, -10, 16, 5); c.fillStyle = 'rgba(255,255,255,0.7)'; c.fillRect(4, -1, 16, 3); c.fillRect(4, 5, 11, 3); c.restore(); }),
  });
})();
