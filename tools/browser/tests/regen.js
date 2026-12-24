// Münzregen: Zeit, Werte, Serie, Goldrausch, Sturz kostet Zeit, Ergebnis
'use strict';
const { until, wait } = require('../env.js');
module.exports = async (t) => {
  const { env } = t;
  const p = await env.open(await env.device({ viewport: { width: 960, height: 540 } }));
  const st = () => p.evaluate(() => NeonHop.game.mod.stand);
  await p.click('#hallBtn'); await p.click('#hall-regen');
  await t.shot(p, 'fenster');
  await p.click('#rgGo');
  await until(async () => (await st()).left < 59.5, 9000, 'läuft');
  t.ok((await st()).left > 57 && await p.evaluate(() => NeonHop.game.level.length > 740 && NeonHop.game.mod.rain), '60 Sekunden, die Strecke reicht');
  // Münzen: Werte nach Höhe, Serie vervielfacht, Goldrausch verdoppelt
  t.eq(await p.evaluate(() => [NeonRegen.value({ y: 0 }), NeonRegen.value({ y: 4 }), NeonRegen.value({ y: 8 })]), [1, 2, 5], 'hohe Münzen zählen mehr');
  // einen Lauf mit einer langen Münzen-Reihe am Boden unterschieben
  const swap = (sec) => p.evaluate((s) => {
    const row = ('.'.repeat(24) + 'c'.repeat(60)).padEnd(200, '.'), g = NeonHop.game, l = Engine.parseLevel({ map: [[row]] }), old = g.level;
    ['objects', 'cols', 'length', 'coinCount'].forEach((k) => { old[k] = l[k]; }); old.windAt = new Set(); old.deco = [];
    g.state.x = 14; g.state.y = 0; g.state.vy = 0; g.state.mode = 'cube'; g.state.gs = 1; g.state.twin = null; g.state.coins.clear(); g.mod.add(s);
  }, sec);
  const a = await st();
  await swap(58);
  await until(async () => (await st()).mult >= 4, 20000, 'Serie');
  const b = await st();
  t.ok(b.coins - a.coins >= 24 && b.score > (b.coins - a.coins) * 1.6, 'wer dranbleibt, vervielfacht (' + b.coins + ' Münzen, ' + b.score + ' Punkte, ×' + b.mult + ')');
  await t.shot(p, 'serie');
  await until(async () => (await st()).mult === 1, 20000, 'Serie vorbei');
  t.ok(true, 'ohne Münzen endet die Serie');
  await swap(44.6);
  const c0 = await st(); await until(async () => (await st()).coins >= c0.coins + 3, 15000, 'Goldrausch'); const c1 = await st();
  t.ok(c1.score - c0.score >= (c1.coins - c0.coins) * 2, 'im Goldrausch zählt alles doppelt'); await t.shot(p, 'goldrausch');
  // Sturz: drei Sekunden weg, weiter geht es, Münzen bleiben
  await wait(300);
  const d0 = await p.evaluate(() => { const q = NeonHop.game.mod.stand; NeonHop.game.state.dead = true; return q; });
  await until(async () => (await st()).falls === 1, 5000, 'Sturz'); const d1 = await st();
  t.ok(d0.left - d1.left > 2.9 && d0.left - d1.left < 4.2 && d1.score >= d0.score && await p.evaluate(() => !NeonHop.game.state.dead), 'ein Sturz kostet drei Sekunden, mehr nicht');
  // Tasten: halten und loslassen kommen an; Pause
  await p.keyboard.down('Space'); await until(() => p.evaluate(() => !NeonHop.game.state.onGround), 5000, 'Sprung'); await p.keyboard.up('Space');
  await p.keyboard.press('Escape'); const e0 = await st(); await wait(500); const e1 = await st();
  t.ok(e0.left === e1.left && await p.evaluate(() => NeonHop.game.paused), 'in der Pause steht die Zeit still');
  await p.click('#resumeBtn');
  // Ende
  await p.evaluate(() => NeonHop.game.mod.add(0.4));
  await until(() => p.evaluate(() => !document.getElementById('regen').classList.contains('hidden')), 20000, 'Ergebnis');
  t.ok(await p.evaluate(() => NeonHop.more.regen.best > 30 && NeonHop.more.regen.runs === 1 && /Neuer Rekord/.test(document.getElementById('rgText').textContent) && NeonHop.game.scene === 'menu' && !Object.keys(NeonHop.save.levels).some((k) => /draft/.test(k))), 'Rekord gespeichert, nichts im Level-Spielstand');
  await t.shot(p, 'ergebnis');
  await p.click('#rgGo'); await wait(900);
  t.ok(await p.evaluate(() => NeonHop.game.mod.stand.score === 0 && NeonHop.game.mod.stand.left > 58), 'Nochmal beginnt frisch');
  await p.keyboard.press('Escape'); await p.click('#menuBtn'); await wait(200);
  t.ok(await p.evaluate(() => NeonHop.game.scene === 'menu' && !NeonHop.game.mod), 'Abbrechen führt ins Menü');
};
