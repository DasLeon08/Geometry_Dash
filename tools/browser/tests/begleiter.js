// Begleiter: finden, wählen, gemeinsam gelaufene Meter, Wachsen, Stimmungen
'use strict';
const { until, wait } = require('../env.js');
module.exports = async (t) => {
  const { env } = t;
  const ctx = await env.device({ viewport: { width: 1280, height: 720 } });
  const p = await env.open(ctx);
  t.eq(await p.evaluate(() => [NeonPets.PETS.length, NeonPets.chosen(), Object.keys(NeonHop.more.pets).length]), [12, null, 0], 'am Anfang noch kein Begleiter');
  await p.click('#petBtn');
  t.ok(await p.locator('#peList .pe-item.locked').count() === 12 && /Schaffe 3 Level in Welt 1/.test(await p.locator('#peText').textContent()), 'Fenster sagt, wie man den ersten findet');
  await p.click('#pet-nova');
  t.eq(await p.evaluate(() => [NeonHop.more.pet, NeonPets.chosen(), document.getElementById('peName').textContent]), ['', null, '???'], 'gesperrter Begleiter lässt sich nicht wählen');
  await p.click('#peClose');
  // Level mit einer Lösung schaffen → Begleiter schlüpft
  await p.evaluate(() => { ['erster-sprung', 'kristallhoehle'].forEach((id) => { NeonHop.save.levels[id] = { best: 100, practice: 0, attempts: 1, coins: [0], done: true }; }); NeonHop.goMenu(); });
  t.ok(await p.evaluate(() => !NeonPets.chosen()), 'zwei Level reichen noch nicht');
  await p.evaluate(() => { NeonHop.save.levels.sonnenpfad = { best: 100, practice: 0, attempts: 1, coins: [0], done: true }; NeonHop.goMenu(); });
  await until(async () => /Neuer Begleiter: Glimm/.test(await p.evaluate(() => document.getElementById('toast').textContent)), 9000, 'Meldung');
  t.eq(await p.evaluate(() => [NeonPets.chosen().id, JSON.parse(localStorage.getItem('neonhop.more.v1')).pets]), ['glimm', { glimm: 0 }], 'Glimm schlüpft nach drei Leveln und kommt gleich mit');
  // Meter zählen im normalen Lauf
  await p.evaluate(() => NeonHop.startLevel(0, false));
  await until(() => p.evaluate(() => NeonHop.game.state.dead), 20000, 'gestorben');
  const far = await p.evaluate(() => Math.floor(NeonHop.game.state.x));
  const m1 = await p.evaluate(() => NeonHop.more.pets.glimm);
  t.ok(Math.abs(m1 - far) <= 1 && m1 > 5, 'gelaufene Meter werden gutgeschrieben (' + m1 + ' von ' + far + ')');
  t.eq(await p.evaluate(() => NeonPets.mood()), 'sad', 'nach dem Sturz ist er traurig');
  await t.shot(p, 'traurig');
  await until(() => p.evaluate(() => !NeonHop.game.state.dead && NeonHop.game.state.time > 0.3), 9000, 'neuer Versuch');
  t.eq(await p.evaluate(() => { NeonHop.togglePause && NeonHop.togglePause(); return NeonPets.mood(); }), 'ok', 'beim nächsten Versuch wieder gut gelaunt');
  // Verlassen zählt auch, Vorführung nicht
  await wait(500);
  await p.evaluate(() => NeonHop.goMenu());
  const m2 = await p.evaluate(() => NeonHop.more.pets.glimm);
  t.ok(m2 > m1 && m2 < m1 + 60, 'auch abgebrochene Läufe zählen');
  await p.evaluate(() => NeonWatch.load());
  await p.evaluate(() => { NeonHop.startLevel(1, false); const q = NeonSolutions.sonnenpfad; NeonHop.game.auto = { h0: !!q.h, t: NeonHop.unpackSteps(q.t), step: 0, k: 0, held: !!q.h }; });
  await wait(2500);
  t.eq(await p.evaluate(() => { NeonPets.flush(); return NeonHop.more.pets.glimm; }), m2, 'Vorführungen zählen nicht');
  // Münze macht froh; wachsen mit Halstuch und Krone
  await p.evaluate(() => { const g = NeonHop.game; g.auto = null; NeonPets.on('coin', g.state); });
  t.eq(await p.evaluate(() => NeonPets.mood()), 'happy', 'eine Münze macht ihn froh');
  await p.evaluate(() => { NeonHop.more.pets.glimm = 7995; NeonHop.startLevel(0, false); });
  await until(() => p.evaluate(() => NeonHop.game.state.dead), 20000, 'gestorben');
  t.eq(await p.evaluate(() => [NeonPets.stageOf(NeonPets.PETS[0]), !!NeonHop.stats.ach['pet-gross'], NeonHop.unlocked('color', 45)]), [2, true, true], 'nach 8000 m trägt er eine Krone, Erfolg mit Farbe');
  // Fenster: streicheln, keinen wählen
  await p.evaluate(() => { ['kugelblitz', 'schwebeflug', 'zickzack', 'blechpark'].forEach((id) => { NeonHop.save.levels[id] = { best: 100, practice: 0, attempts: 1, coins: [], done: true }; }); NeonHop.goMenu(); });
  t.eq(await p.evaluate(() => NeonPets.chosen().id), 'blip', 'ein neuer Begleiter kommt gleich mit');
  await p.click('#petBtn'); await p.click('#pet-glimm'); await p.click('#peView'); await wait(250);
  await t.shot(p, 'fenster');
  t.eq(await p.evaluate(() => [NeonHop.more.pet, document.getElementById('peName').textContent, document.getElementById('pet-glimm').classList.contains('on')]), ['glimm', 'Glimm', true], 'gewählter Begleiter');
  await p.click('#pet-none'); await p.click('#peClose');
  await p.evaluate(() => { NeonHop.startLevel(0, false); });
  await wait(600);
  t.eq(await p.evaluate(() => [NeonPets.chosen(), NeonHop.more.pet]), [null, '-'], 'ohne Begleiter geht auch');
  await p.evaluate(() => { NeonHop.goMenu(); });
  // zweiter Tab: Funde und Meter werden vereint; nach dem Neuladen ist alles noch da
  await p.evaluate(() => { const m = JSON.parse(localStorage.getItem('neonhop.more.v1')); m.pets = { kris: 40, glimm: 5 }; m.pet = 'kris'; localStorage.setItem('neonhop.more.v1', JSON.stringify(m)); NeonHop.writeMore(); });
  await p.reload(); await p.waitForFunction(() => window.NeonPets);
  t.eq(await p.evaluate(() => [Object.keys(NeonHop.more.pets).sort(), NeonHop.more.pets.glimm > 7990, NeonHop.more.pets.kris, NeonHop.more.pet]), [['blip', 'glimm', 'kris'], true, 40, '-'], 'Stände aus zwei Tabs vereint, Wahl bleibt nach dem Neuladen');
};
