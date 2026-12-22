// Tages-Strecke (Serie, Rangliste, Nachreichen) und Infinity-Rennen im Mehrspieler
'use strict';
const { until, wait } = require('../env.js');
const V = require('../../../js/infinite.js').VERSION;
module.exports = async (t) => {
  const { env } = t;
  // langsam abfragen: der Server erlaubt 120 Anfragen pro Minute und Adresse
  const top = async () => { await wait(600); return (await (await fetch(env.api + '/api/infinity/top?range=tag&v=' + V)).json()).items; };
  const page = await env.open(await env.device());
  const other = await env.open(await env.device());
  const vis = (id, p) => (p || page).evaluate((i) => !document.getElementById(i).classList.contains('hidden'), id);
  const txt = (id, p) => (p || page).evaluate((i) => document.getElementById(i).textContent, id);
  // gestern gespielt: Serie läuft weiter
  await page.evaluate(() => { NeonHop.save.name = 'Lia'; NeonHop.writeSave(); const d = new Date(Date.now() - 864e5).toISOString().slice(0, 10); Object.assign(NeonHop.stats, { streak: 4, streakLast: d }); NeonHop.goMenu(); });
  t.ok(/neu/.test(await txt('dayBtn')), 'Menü zeigt die neue Tages-Strecke');
  await page.click('#dayBtn');
  await other.evaluate(() => NeonHop.startInfinity({ mode: 'tag' }));
  const rows = (p) => p.evaluate(() => NeonHop.game.level.objects.slice(0, 80).map((o) => o.type + o.x + ',' + o.y).join());
  t.eq(await rows(page), await rows(other), 'alle bekommen dieselbe Strecke');
  await until(() => vis('infResult'), 25000, 'Ergebnis');
  await until(async () => /Rang auf der heutigen Strecke: \d/.test(await txt('infRank')), 6000, 'Rang');
  t.ok(/Tages-Strecke/.test(await txt('infTitle')) && /5 Tage in Folge/.test(await txt('infBest')), 'Ergebnis mit Serie (5 Tage in Folge)');
  await t.shot(page, 'ergebnis');
  t.eq(await page.evaluate(() => NeonHop.save.infBest), 0, 'zählt nicht als normaler Infinity-Bestwert');
  await page.click('#infBoard');
  await until(async () => /Lia/.test(await txt('bdList')), 4000, 'Tages-Rangliste');
  t.ok(await page.evaluate(() => document.getElementById('bdTag').classList.contains('on')), 'Rangliste öffnet gleich die Tages-Strecke');
  await page.click('#bdClose');
  await page.click('#infAgain');
  t.eq(await page.evaluate(() => NeonHop.game.infinite.mode), 'tag', '„Nochmal“ bleibt auf der Tages-Strecke');
  await until(async () => (await top()).length === 2, 25000, 'beide in der Liste');
  await until(() => vis('infResult'), 25000);
  t.eq(await page.evaluate(() => NeonHop.stats.streak), 5, 'zweiter Lauf am selben Tag erhöht die Serie nicht');
  const best = await page.evaluate(() => NeonHop.stats.tag.best);
  await env.stopServer(); await env.startServer();
  await page.reload();
  await until(async () => (await top()).some((x) => x.name === 'Lia' && x.distance === best), 8000, 'Tages-Bestwert nachgereicht');
  t.ok(true, 'auch der Tages-Bestwert übersteht einen Neustart des Servers');

  // Infinity-Rennen zu dritt
  const small = { viewport: { width: 640, height: 360 } };
  const P = [];
  for (const n of ['Eins', 'Zwei', 'Drei']) { const p = await env.open(await env.device(small)); await p.evaluate((x) => { NeonHop.save.name = x; NeonHop.save.nameTyped = true; NeonHop.writeSave(); }, n); P.push(p); }
  const [a, b, c] = P;
  await a.click('#mpBtn'); await a.click('#mpCreate');
  const code = await until(() => a.evaluate(() => NeonHop.mp.code), 6000);
  for (const p of [b, c]) await p.evaluate((k) => NeonHop.joinRoom(k), code);
  await until(() => a.evaluate(() => NeonHop.mp.players.length === 3), 6000);
  await a.click('#mpLvlPrev');
  await until(async () => /Infinity/.test(await txt('mpLevel', c)), 3000, 'Infinity gewählt');
  t.ok(await vis('mpInfHint', c) && !(await vis('mpModeRow', c)), 'Lobby: Infinity-Rennen gewählt');
  await t.shot(a, 'lobby');
  await a.click('#mpStart2');
  await until(async () => (await Promise.all(P.map((p) => p.evaluate(() => NeonHop.game.scene === 'play' && !!NeonHop.game.infinite)))).every(Boolean), 5000, 'alle auf der Strecke');
  t.ok(await rows(a) === await rows(b) && await rows(b) === await rows(c), 'alle drei laufen auf derselben Strecke');
  // „Zwei“ ist unverwundbar und läuft weiter
  await b.evaluate(() => { const st = Engine.step; window.god = true; Engine.step = (s, l, h, dt) => { st(s, l, h, dt); if (s.dead && window.god) { s.dead = false; if (s.twin) s.twin.dead = false; s.events = s.events.filter((e) => e !== 'die'); } return s; }; });
  await until(() => a.evaluate(() => NeonHop.game.state.dead && NeonHop.game.infinite.shown), 20000, 'Eins ist raus');
  await until(() => a.evaluate(() => NeonHop.gfx.camX > NeonHop.game.state.x - 6), 8000, 'Kamera folgt dem weitesten Spieler');
  await t.shot(a, 'zuschauen');
  t.ok(true, 'wer raus ist, schaut dem weitesten Spieler zu');
  t.ok(await b.evaluate(() => NeonHop.mp.racing), 'das Rennen läuft weiter, solange jemand übrig ist');
  await b.evaluate(() => { window.god = false; });
  await until(() => c.evaluate(() => NeonHop.game.scene === 'menu' && NeonHop.mp.results.length === 3), 20000, 'Ergebnis in der Lobby');
  const res = await c.evaluate(() => NeonHop.mp.results.map((r) => [r.name, r.d]));
  t.ok(res[0][0] === 'Zwei' && res[0][1] > res[1][1], 'Sieger ist, wer am weitesten kam (' + res.map((r) => r.join(' ') + ' m').join(', ') + ')');
  t.eq(await b.evaluate(() => NeonHop.stats.raceWins), 1, 'Sieg zählt in der Statistik');
  t.ok(/ m/.test(await txt('mpResults', a)), 'Lobby zeigt die Distanzen');
};
