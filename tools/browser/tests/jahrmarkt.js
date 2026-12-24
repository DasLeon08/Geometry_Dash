// Welt 10: Jahrmarkt mit Zampano, Belohnungen und Editor-Farben
'use strict';
const { until, wait } = require('../env.js');
const { solve } = require('../../verify-levels.js');
const LEVELS = require('../../../js/levels.js');
module.exports = async (t) => {
  const { env } = t;
  const p = await env.open(await env.device({ viewport: { width: 960, height: 540 } }));
  const at = (id) => LEVELS.findIndex((d) => d.id === id);
  const first = LEVELS.findIndex((d) => d.world === 10), n = LEVELS.filter((d) => d.world === 10).length;
  await p.click('#world10');
  await until(() => p.evaluate(() => document.getElementById('world10').classList.contains('on')), 4000, 'Welt 10 gewählt');
  t.eq([first, n, await p.evaluate(() => LEVELS.length), await p.locator('#levels .card').nth(first).locator('h3').textContent()], [112, 13, 151, 'Kassenhäuschen'], '13 neue Level in Welt 10');
  await wait(400);
  await t.shot(p, 'menue');
  // die gekürzten und neu gebauten Karten kommen im Browser gleich an wie im Prüf-Werkzeug
  const lens = LEVELS.map((d) => d.map.reduce((a, b) => a + b[0].length, 0));
  t.eq(await p.evaluate(() => LEVELS.map((d) => d.map.reduce((a, b) => a + b[0].length, 0))), lens, 'alle ' + lens.length + ' Karten sind im Browser gleich lang');
  // Lösung im echten Spiel bis ins Ziel
  const idx = at('kassenhaeuschen'), sol = solve(LEVELS[idx]);
  await p.evaluate(([i, r]) => { NeonHop.demo(i, r); }, [idx, sol]);
  const end = await until(() => p.evaluate(() => (NeonHop.game.state.dead ? 'tot bei ' + NeonHop.game.state.x.toFixed(1) : NeonHop.game.state.x > 60 && 'läuft')), 60000, 'Kassenhäuschen läuft');
  await t.shot(p, 'kasse');
  t.eq(end, 'läuft', 'Kassenhäuschen läuft mit der Lösung ohne Tod');
  t.ok(await until(() => p.evaluate(() => NeonHop.game.state.won), 90000, 'im Ziel'), 'und kommt ins Ziel');
  // Zampano erscheint und wirft Bälle
  await p.evaluate((i) => { NeonHop.startLevel(i, true); const g = NeonHop.game; g.state.x = 46; }, at('zampano'));
  await wait(1500);
  await t.shot(p, 'zampano');
  const bosses = (id) => LEVELS[at(id)].extras.filter((e) => e.t === 'boss');
  t.ok(bosses('zampano').every((e) => e.p.kind === 10) && bosses('zampano').some((e) => e.p.hp === 0), 'Zampano ist der Boss und wird besiegt');
  const won = new Set(bosses('grosse-parade').filter((e) => e.p.hp === 0).map((e) => e.p.kind));
  t.ok(won.size >= 5 && won.has(10), 'grosse Parade: ' + won.size + ' verschiedene Bosse');
  // Belohnungen
  await p.evaluate((ids) => { NeonHop.goMenu(); ids.forEach((id) => { NeonHop.save.levels[id] = { best: 100, practice: 0, attempts: 1, coins: [], done: true }; }); NeonHop.checkAch(); }, LEVELS.filter((d) => d.world === 10).map((d) => d.id));
  t.eq(await p.evaluate(() => ['welt-10', 'zampano', 'parade'].map((k) => !!NeonHop.stats.ach[k])), [true, true, true], 'Erfolge für Welt 10');
};
