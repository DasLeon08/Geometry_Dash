// Mehrspieler: Raum, vier Spieler, Rennen, Ergebnisse, verschiedene Spielversionen
'use strict';
const { until, wait } = require('../env.js');
module.exports = async (t) => {
  const { env } = t;
  const small = { viewport: { width: 640, height: 360 } };
  const pages = [];
  for (const name of ['Host', 'Gast A', 'Gast B', 'Gast C']) {
    const p = await env.open(await env.device(small));
    await p.evaluate((n) => { NeonHop.save.name = n; NeonHop.save.nameTyped = true; NeonHop.writeSave(); }, name);
    pages.push(p);
  }
  const [host, a, b, c] = pages;
  await host.click('#mpBtn');
  await host.click('#mpCreate');
  const code = await until(() => host.evaluate(() => NeonHop.mp.code), 6000, 'Raum');
  t.ok(/^[A-Z0-9]{5}$/.test(code), 'Raum ' + code + ' ist offen');
  for (const p of [a, b, c]) await p.evaluate((k) => NeonHop.joinRoom(k), code);
  await until(() => host.evaluate(() => NeonHop.mp.players.length === 4), 6000, 'vier Spieler');
  t.ok(true, 'vier Spieler im Raum');
  await t.shot(host, 'lobby');
  await host.evaluate(() => { NeonHop.mp.level = 3; document.getElementById('mpLvlNext').click(); });
  await until(() => a.evaluate(() => NeonHop.mp.level === 4), 3000, 'Level bei den Gästen');
  t.ok(/^5\. /.test(await a.evaluate(() => document.getElementById('mpLevel').textContent)), 'Level-Wahl kommt bei den Gästen an');
  await host.click('#mpStart2');
  await until(async () => (await Promise.all(pages.map((p) => p.evaluate(() => NeonHop.game.scene === 'play' && NeonHop.game.levelIndex === 4)))).every(Boolean), 5000, 'alle im Rennen');
  t.ok(true, 'das Rennen startet bei allen');
  await wait(4500);
  t.ok(await host.evaluate(() => Object.keys(NeonHop.mp.remote).length === 3), 'der Host sieht drei Mitspieler');
  await t.shot(host, 'rennen');
  // A kommt zuerst ins Ziel
  const finish = (p) => p.evaluate(() => { const g = NeonHop.game; g.state = Engine.createState(); g.state.x = g.level.length - 3; g.deathTimer = 0; });
  await finish(a);
  await until(() => host.evaluate(() => NeonHop.mp.results.length === 1), 5000, 'erstes Ergebnis');
  await finish(host);
  await until(() => b.evaluate(() => NeonHop.mp.results.length === 2), 5000, 'zweites Ergebnis');
  t.eq(await c.evaluate(() => NeonHop.mp.results.map((r) => r.name)), ['Gast A', 'Host'], 'alle sehen dieselbe Reihenfolge');
  // Host hat neuere Version mit unbekanntem Level
  await b.evaluate(() => { document.getElementById('mpToLobby').dispatchEvent(new PointerEvent('pointerdown')); });
  await host.evaluate(() => { document.getElementById('mpToLobby').dispatchEvent(new PointerEvent('pointerdown')); });
  await until(() => b.evaluate(() => NeonHop.game.scene === 'menu'), 3000);
  await host.evaluate(() => { LEVELS.push(Object.assign({}, LEVELS[0], { id: 'level-aus-der-zukunft', name: 'Zukunft' })); NeonHop.mp.level = LEVELS.length - 2; document.getElementById('mpLvlNext').click(); });
  await until(() => b.evaluate(() => /neuere Spielversion/.test(document.getElementById('mpLobbyStatus').textContent)), 3000, 'Hinweis');
  await host.click('#mpStart2');
  await wait(400);
  t.ok(await b.evaluate(() => NeonHop.game.scene === 'menu'), 'unbekanntes Level: Gast bleibt in der Lobby und bekommt einen Hinweis');
  // Host geht: alle zurück
  await host.evaluate(() => { NeonHop.goMenu(); document.getElementById('mpBtn').click(); document.getElementById('mpLeave').click(); });
  await until(() => c.evaluate(() => !NeonHop.mp.inRoom && NeonHop.game.scene === 'menu'), 4000, 'Raum zu');
  t.ok(/Host hat den Raum verlassen/.test(await c.evaluate(() => document.getElementById('mpStatus').textContent)), 'verlässt der Host den Raum, erfahren es alle');
};
