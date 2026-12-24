// Feste im Jahr: Kalender, Fest-Level, Geschenke, Schmuck im Menü
'use strict';
const { until, wait } = require('../env.js');
module.exports = async (t) => {
  const { env } = t;
  /** Seite an einem bestimmten Tag (Ortszeit) öffnen. */
  const at = async (day, opts) => {
    const c = await env.device(Object.assign({ viewport: { width: 1280, height: 720 } }, opts));
    await c.addInitScript((ms) => { const D = Date, off = ms - D.now(); window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + off); } static now() { return D.now() + off; } }; }, new Date(day + 'T12:00:00').getTime());
    // ohne Server: das Spiel richtet sich sonst nach dessen Uhr (damit niemand ein Fest durch Verstellen der eigenen Uhr öffnet)
    const site = new URL(env.site).host;
    await c.route((u) => u.host !== site, (r) => r.abort());
    return env.open(c);
  };
  const old = (p) => p.evaluate(() => { NeonHop.save.levels['erster-sprung'] = { best: 100, practice: 0, attempts: 1, coins: [0], done: true }; NeonHop.goMenu(); });
  const run = (p, id) => p.evaluate((i) => { NeonFeste.play(NeonFeste.byId(i), false); const q = NeonFeste.card(i).run; NeonHop.game.auto = { h0: q.h, t: NeonHop.unpackSteps(q.t), step: 0, k: 0, held: q.h }; }, id);

  const p = await at('2027-03-25');
  t.eq(await p.evaluate(() => [2024, 2025, 2026, 2027, 2038].map((y) => new Date(NeonFeste.easter(y)).toISOString().slice(0, 10))), ['2024-03-31', '2025-04-20', '2026-04-05', '2027-03-28', '2038-04-25'], 'Ostern richtig berechnet');
  t.eq(await p.evaluate(() => { const out = {}; let two = 0; for (let y = 2026; y < 2046; y++) for (let d = Date.UTC(y, 0, 1); d < Date.UTC(y + 1, 0, 1); d += 864e5) { const on = NeonFeste.FESTE.filter((f) => NeonFeste.when(f, d).on); if (on.length > 1) two++; if (y === 2027 && on[0]) out[on[0].id] = (out[on[0].id] || 0) + 1; } return [two, out]; }), [0, { silvester: 10, fasnacht: 16, ostern: 22, 'erster-august': 16, halloween: 14, advent: 27 }], 'zwanzig Jahre lang nie zwei Feste zugleich');
  t.ok(await p.evaluate(() => !document.getElementById('schoolHint').classList.contains('hidden') && document.getElementById('festHint').classList.contains('hidden')), 'neue Spieler sehen zuerst die Schule');
  await old(p);
  t.ok(await p.evaluate(() => /Ostern/.test(document.getElementById('festHint').textContent) && !document.getElementById('festCv').classList.contains('hidden') && document.getElementById('hallBtn').dataset.fest === '🐣'), 'Ostern: Hinweis, Schmuck und Marke an der Spielhalle');
  await t.shot(p, 'menu');
  await p.click('#festHint');
  t.eq(await p.evaluate(() => [document.querySelectorAll('#feList .fe-item').length, document.querySelector('#feList .fe-item').id, document.querySelectorAll('#feList .locked').length]), [6, 'fest-ostern', 5], 'Kalender: laufendes Fest zuoberst, die anderen gesperrt');
  await t.shot(p, 'kalender');
  await run(p, 'ostern');
  await until(() => p.evaluate(() => NeonHop.game.state.time > 6), 20000, 'läuft');
  await t.shot(p, 'ostern');
  t.ok(await p.evaluate(() => NeonHop.game.state.coins.size >= 3 && !NeonHop.game.state.dead), 'Eier liegen auf dem Weg');
  let far = 0, back = false;
  await until(async () => { const q = await p.evaluate(() => [GameAudio.position(), !document.getElementById('feste').classList.contains('hidden')]); if (q[0] !== null) { if (q[0] < far - 10) back = true; far = Math.max(far, q[0]); } return q[1]; }, 70000, 'Ergebnis');
  t.ok(back, 'das Lied beginnt am Ende wieder von vorne');
  t.eq(await p.evaluate(() => { const q = NeonHop.more.feste.ostern; return [document.getElementById('feTitle').textContent, q.done, q.best === q.max && q.max > 30, NeonHop.unlocked('face', 58), !!NeonHop.stats.ach['fest-voll'], Object.keys(NeonHop.save.levels).filter((k) => k !== 'erster-sprung' && NeonHop.save.levels[k].attempts || /draft/.test(k))]; }), ['Geschafft!', 1, true, true, true, []], 'alle Eier: Geschenk, Erfolg, nichts im Level-Spielstand');
  t.ok(await p.evaluate(() => { const c = getComputedStyle(document.querySelector('#feste .eyebrow')).backgroundColor.match(/[\d.]+/g).map(Number); return c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11 > 110; }), 'Schildchen bleibt lesbar, auch bei dunkler Akzentfarbe');
  await t.shot(p, 'geschafft');
  await p.click('#feClose');
  t.ok(await p.evaluate(() => /Rekord \d+\/\d+/.test(document.getElementById('festHint').textContent) && !document.getElementById('hallBtn').classList.contains('fest')), 'danach zeigt das Menü den Rekord');
  // Üben: kein Geschenk, keine Wertung
  await p.evaluate(() => { NeonFeste.play(NeonFeste.byId('ostern'), true); NeonHop.game.state.x = NeonHop.game.level.length - 4; });
  await until(() => p.evaluate(() => document.getElementById('feTitle').textContent === 'Geübt!'), 20000, 'geübt');
  t.eq(await p.evaluate(() => NeonHop.more.feste.ostern.n), 1, 'Üben zählt nicht als Versuch');
  // zweiter Tab hat ein anderes Fest geschafft
  t.eq(await p.evaluate(() => { const m = JSON.parse(localStorage.getItem('neonhop.more.v1')); m.feste = { ostern: { n: 9, best: 2, max: 38, done: 0 }, advent: { n: 1, best: 20, max: 36, done: 1 }, 'Böse<b>': { n: 1 } }; localStorage.setItem('neonhop.more.v1', JSON.stringify(m)); NeonHop.writeMore(); const q = JSON.parse(localStorage.getItem('neonhop.more.v1')).feste; return [q.ostern.n, q.ostern.best, q.ostern.done, q.advent.done, Object.keys(q).length]; }), [9, await p.evaluate(() => NeonFeste.card('ostern').map[0].join('').match(/c/g).length), 1, 1, 2], 'Stände aus zwei Tabs werden vereint');

  // Silvester über den Jahreswechsel: der Countdown endet genau im Ziel
  const s = await at('2028-01-03');
  await old(s);
  await run(s, 'silvester');
  await until(() => s.evaluate(() => NeonHop.game.state.time > 44), 90000, 'fast Mitternacht');
  await t.shot(s, 'countdown');
  t.ok(await s.evaluate(() => { const g = NeonHop.game, d = NeonFeste.card('silvester'); return Math.abs(g.mod.left - (1 - g.state.time / d.seconds)) < 0.01; }), 'die Uhr am Turm läuft auf zwölf zu');
  await until(() => s.evaluate(() => NeonHop.game.state.won), 40000, 'Ziel');
  t.ok(await s.evaluate(() => Math.abs(NeonHop.game.state.time - NeonFeste.card('silvester').seconds) < 0.02), 'der Countdown ist genau im Ziel bei null');
  await until(() => s.evaluate(() => document.getElementById('feTitle').textContent === 'Prosit Neujahr!'), 20000, 'Neujahr');

  // ausserhalb der Zeit: gesperrt, ausser man hat es damals gespielt
  const j = await at('2027-06-15');
  await old(j);
  t.ok(await j.evaluate(() => document.getElementById('festHint').classList.contains('hidden') && document.getElementById('festCv').classList.contains('hidden') && !document.getElementById('tagline').classList.contains('hidden')), 'im Juni kein Schmuck');
  await j.evaluate(() => { NeonHop.more.feste = { halloween: { n: 1, best: 5, max: 36, done: 1 } }; NeonFeste.open(); });
  t.eq(await j.evaluate(() => [[...document.querySelectorAll('#feList .fe-item:not(.locked)')].map((e) => e.id), /1\. August ab 24\. Juli/.test(document.getElementById('feText').textContent)]), [['fest-halloween'], true], 'gespieltes Fest-Level bleibt, das nächste Fest wird angekündigt');
  await t.shot(j, 'juni');
  // Vorschau über die Adresse: spielbar, speichert nichts
  await j.goto(env.site + '?fest=fasnacht'); await j.waitForFunction(() => window.NeonFeste);
  await old(j);
  await j.evaluate(() => { NeonFeste.play(NeonFeste.byId('fasnacht'), false); NeonHop.game.state.x = NeonHop.game.level.length - 4; });
  await until(() => j.evaluate(() => /Vorschau/.test(document.getElementById('feTitle').textContent)), 20000, 'Vorschau');
  t.ok(await j.evaluate(() => !NeonHop.more.feste.fasnacht && !NeonHop.unlocked('face', 57)), 'Vorschau speichert nichts und schenkt nichts');
};
