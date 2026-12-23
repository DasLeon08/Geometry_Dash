// Welt 9: Wasser, Luftblasen, Krake, Editor-Werkzeuge
'use strict';
const { until, wait } = require('../env.js');
const { solve } = require('../../verify-levels.js');
const LEVELS = require('../../../js/levels.js');
module.exports = async (t) => {
  const { env } = t;
  const p = await env.open(await env.device({ viewport: { width: 960, height: 540 } }));
  const first = LEVELS.findIndex((d) => d.world === 9), n = LEVELS.filter((d) => d.world === 9).length;
  await p.click('#world9');
  await until(() => p.evaluate(() => document.getElementById('world9').classList.contains('on')), 4000, 'Welt 9 gewählt');
  t.eq([first, n, await p.evaluate(() => LEVELS.length), await p.locator('#levels .card').nth(first).locator('h3').textContent()], [100, 12, 112, 'Tauchgang'], '12 neue Level in Welt 9');
  await wait(400);
  await t.shot(p, 'menue');
  // Lösung im echten Spiel: Wasser und Blasen werden gezeichnet, gezählt und das Ziel erreicht
  const idx = LEVELS.findIndex((d) => d.id === 'seifenblasen'), sol = solve(LEVELS[idx]);
  await p.evaluate(([i, r]) => { NeonHop.demo(i, r); }, [idx, sol]);
  const sums = await p.evaluate(() => NeonHop.stats.bubbles);
  await until(() => p.evaluate(() => NeonHop.game.state.bub > 0), 40000, 'in der Blase');
  await t.shot(p, 'blase');
  await until(() => p.evaluate(() => NeonHop.game.state.wet), 60000, 'im Wasser');
  await t.shot(p, 'wasser');
  t.ok(await p.evaluate((v) => NeonHop.stats.bubbles > v && !NeonHop.game.state.dead, sums), 'Blasen tragen und werden gezählt');
  t.ok(await p.evaluate(() => NeonHop.game.level.waters.length === 1 && NeonHop.game.level.waters[0].h === 10), 'Wasserfläche wird aus dem Level gelesen');
  // steigendes Wasser hat mehrere Stufen
  await p.evaluate((i) => { NeonHop.startLevel(i, true); }, LEVELS.findIndex((d) => d.id === 'wrack'));
  await wait(300);
  t.eq(await p.evaluate(() => NeonHop.game.level.waters.slice(0, 3).map((q) => q.h)), [3, 6, 10], 'steigendes Wasser in drei Stufen');
  // Krake erscheint
  await p.evaluate((i) => { NeonHop.startLevel(i, true); const g = NeonHop.game; g.state.x = 46; }, LEVELS.findIndex((d) => d.id === 'tiefenkrake'));
  await wait(1500);
  await t.shot(p, 'krake');
  t.ok(LEVELS.find((d) => d.id === 'tiefenkrake').extras.some((e) => e.t === 'boss' && e.p.kind === 9) && LEVELS.find((d) => d.id === 'auftauchen').extras.filter((e) => e.t === 'boss' && e.p.hp === 0).length === 5, 'Krake als Boss, in Level 112 fünf Bosse');
  // Editor: neue Werkzeuge und Bausteine
  await p.evaluate(() => { NeonHop.goMenu(); document.getElementById('cmBtn').click(); document.getElementById('cmTabMine').click(); document.getElementById('cmNew').click(); });
  t.ok(await p.evaluate(() => ['Wasser (Höhe)', 'Wasser endet', 'Luftblase'].every((x) => document.getElementById('edPalette').textContent.includes(x))), 'Editor hat Wasser und Luftblase');
  await p.click('#edStampBtn');
  await wait(200);
  await t.shot(p, 'bausteine');
  await p.evaluate(() => { [...document.querySelectorAll('#edStampList button')].find((b) => /Steigendes Wasser/.test(b.textContent)).click(); });
  await wait(300);
  t.ok(await p.evaluate(() => { const r = NeonEditor.current.rows.join(''); return r.split('h').length === 3 && r.includes('i'); }), 'Baustein „Steigendes Wasser“ eingefügt');
  await t.shot(p, 'editor');
};
