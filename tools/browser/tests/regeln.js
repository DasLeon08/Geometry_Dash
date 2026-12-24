// Herausforderungen: Regeln, Sterne, Fortschritt des Levels bleibt unberührt
'use strict';
const { until, wait } = require('../env.js');
module.exports = async (t) => {
  const { env } = t;
  const p = await env.open(await env.device({ viewport: { width: 960, height: 540 } }));
  await p.evaluate(() => { NeonHop.save.levels.sonnenpfad = { best: 100, practice: 0, attempts: 3, coins: [0], done: true }; NeonHop.writeSave(); NeonHop.checkAch(true); NeonRules.open(3); });
  t.ok(await p.locator('#ruList .ru-cell:not(.locked)').count() === 1 && await p.locator('#ruList .ru-cell.locked').count() === await p.evaluate(() => LEVELS.length - 1), 'nur geschaffte Level sind spielbar');
  await p.locator('#ruList .ru-cell').nth(5).click();
  await until(async () => /zuerst ganz normal/.test(await p.evaluate(() => document.getElementById('toast').textContent)), 3000, 'Hinweis');
  t.ok(await p.evaluate(() => NeonHop.game.scene === 'menu'), 'gesperrtes Level sagt, was fehlt');
  // Turbo mit einer Lösung bis ins Ziel
  const coins0 = await p.evaluate(() => NeonHop.wallet().left);
  await p.evaluate(() => NeonWatch.load());
  const go = (r) => p.evaluate((k) => { NeonRules.play(1, k); const q = NeonSolutions.sonnenpfad; NeonHop.game.auto = { h0: !!q.h, t: NeonHop.unpackSteps(q.t), step: 0, k: 0, held: !!q.h }; }, r);
  await go(3);
  const a = await p.evaluate(() => [NeonHop.game.state.time, NeonHop.now()]); await wait(1500); const b = await p.evaluate(() => [NeonHop.game.state.time, NeonHop.now()]);
  const pace = (b[0] - a[0]) / (b[1] - a[1]);
  t.ok(pace > 1.2 && pace < 1.3, 'Turbo läuft ein Viertel schneller (' + pace.toFixed(2) + ')');
  await until(() => p.evaluate(() => !document.getElementById('win').classList.contains('hidden') || NeonHop.game.state.dead), 60000, 'Ziel');
  await wait(400);
  await t.shot(p, 'stern');
  t.eq(await p.evaluate(() => [document.getElementById('winTitle').textContent, NeonHop.more.stars.sonnenpfad, !!NeonHop.stats.ach['stern-1'], NeonHop.save.levels.sonnenpfad.attempts, NeonHop.save.levels.sonnenpfad.coins.length]), ['Stern geholt!', 8, true, 3, 1], 'Stern gespeichert, Versuche und Münzen des Levels unverändert');
  t.eq(await p.evaluate(() => NeonHop.wallet().left) - coins0, 1, 'ein Stern ist eine Münze wert');
  t.ok(/Weiter: Gedächtnis/.test(await p.locator('#nextBtn').textContent()), 'nächste Regel wird vorgeschlagen');
  // direkt weiter; sterben zählt nicht für den Level-Bestwert und behält die Regel
  await p.click('#nextBtn');
  await until(() => p.evaluate(() => NeonHop.game.mod && NeonHop.game.mod.fade && NeonHop.game.state.dead), 30000, 'ohne Tippen gestorben');
  await until(() => p.evaluate(() => NeonHop.game.attempts === 2 && !NeonHop.game.state.dead), 5000, 'nächster Versuch');
  t.ok(await p.evaluate(() => NeonHop.game.mod.rule.id === 'memo' && NeonHop.save.levels.sonnenpfad.best === 100 && !NeonHop.game.ghost), 'nach dem Sterben gilt die Regel weiter');
  for (const [r, name] of [[0, 'spiegel'], [1, 'kopfueber'], [2, 'lampe']]) { await go(r); await wait(3200); t.ok(await p.evaluate(() => !NeonHop.game.state.dead), name + ' läuft'); await t.shot(p, name); }
  // zweiter Tab: Sterne werden zusammengeführt, nicht überschrieben
  await p.evaluate(() => { const m = JSON.parse(localStorage.getItem('neonhop.more.v1')); m.stars = { sonnenpfad: 1, vulkan: 4 }; localStorage.setItem('neonhop.more.v1', JSON.stringify(m)); NeonHop.writeMore(); });
  t.eq(await p.evaluate(() => JSON.parse(localStorage.getItem('neonhop.more.v1')).stars), { sonnenpfad: 9, vulkan: 4 }, 'Sterne aus zwei Tabs werden vereint');
  // normaler Sieg: Angebot im Ziel-Fenster, danach wieder ohne Regel
  await p.evaluate(() => { NeonHop.startLevel(1, false); const g = NeonHop.game; g.state.x = g.level.length - 3; });
  await until(() => p.evaluate(() => !document.getElementById('winRule').classList.contains('hidden') && !document.getElementById('win').classList.contains('hidden')), 8000, 'Angebot');
  await t.shot(p, 'angebot');
  t.ok(await p.evaluate(() => !NeonHop.game.mod && /Kopfüber/.test(document.getElementById('winRule').textContent)), 'nach normalem Sieg wird die nächste offene Regel angeboten');
};
