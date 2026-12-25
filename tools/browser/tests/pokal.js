// Wochen-Pokal: Stationen gültig und für alle gleich, Stempel aus allen Modi, Regal, Guthaben, Wochenwechsel
'use strict';
const { until, wait } = require('../env.js');
module.exports = async (t) => {
  const { env } = t;
  const ctx = await env.device({ viewport: { width: 960, height: 540 } }), p = await env.open(ctx);
  // 520 Wochen: fünf Stationen, gültige Level, alle sechs Modi innert zwei Wochen, keine zwei gleichen Wochen hintereinander
  const plan = await p.evaluate(() => {
    const P = NeonPokal, a = P.now(), bad = [], sig = (w) => P.week(w).stations.map((s) => s.name).join('|');
    for (let w = a; w < a + 520; w++) {
      const s = P.week(w).stations, both = new Set(s.concat(P.week(w + (w % 2 ? -1 : 1)).stations).map((q) => q.kind));
      if (s.length !== 5 || s.some((q) => !q.name || /undefined|Level 0|null/.test(q.name) || q.goals.length !== 3)) bad.push(w + ': ' + sig(w));
      if (both.size !== 8) bad.push(w + ' nicht alle Modi'); if (sig(w) === sig(w + 1)) bad.push(w + ' doppelt');
    }
    return bad;
  });
  t.eq(plan, [], '520 Wochen: gültige Stationen, in zwei Wochen kommt jeder Modus vor');
  t.eq(await p.evaluate(() => [NeonPokal.kw(NeonPokal.weekOf(Date.UTC(2026, 11, 31))), NeonPokal.kw(NeonPokal.weekOf(Date.UTC(2027, 0, 3))), NeonPokal.kw(NeonPokal.weekOf(Date.UTC(2027, 0, 4))), NeonPokal.kw(NeonPokal.weekOf(Date.UTC(2025, 5, 18)))]), [53, 53, 1, 25], 'Kalenderwochen stimmen auch am Jahreswechsel');
  await p.click('#hallBtn'); await p.click('#hall-pokal'); await wait(400); await t.shot(p, 'neu');
  t.eq(await p.locator('.po-item').count(), 5, 'fünf Stationen');
  // jede Station lässt sich starten
  for (let i = 0; i < 5; i++) {
    await p.evaluate(() => { NeonHop.goMenu(); NeonPokal.open(); }); await p.click('#po-' + i);
    await until(() => p.evaluate(() => NeonHop.game.scene === 'play' || !document.getElementById('tour').classList.contains('hidden')), 9000, 'Station ' + (i + 1));
  }
  t.ok(true, 'alle Stationen starten');
  await p.evaluate(() => NeonHop.goMenu());
  // echter Lauf: die Level-Station mit dem geprüften Lauf ins Ziel bringen
  const st = await p.evaluate(async () => {
    const q = NeonPokal.week(NeonPokal.now()).stations[0], i = LEVELS.findIndex((d) => q.name.endsWith(': ' + d.name)); await NeonWatch.load(); q.go();
    const g = NeonHop.game, sol = NeonSolutions[LEVELS[i].id], T = NeonHop.unpackSteps(sol.t); let n = 0, k = 0, h = !!sol.h; const step = Engine.step;
    Engine.step = (s, l, held, dt) => { if (l !== g.level) return step(s, l, held, dt); while (k < T.length && T[k] <= n) { h = !h; k++; } n++; return step(s, l, h, dt); };
    window.restoreStep = () => { Engine.step = step; }; g.rate = 1; return q.name;
  });
  await until(() => p.evaluate(() => NeonHop.game.scene === 'win' || NeonHop.game.attempts > 1), 90000, 'Ziel');
  await p.evaluate(() => window.restoreStep());
  t.ok(await p.evaluate(() => NeonPokal.points(NeonPokal.now()) >= 1), 'echter Lauf ins Ziel gibt Stempel (' + st + ', ' + await p.evaluate(() => NeonPokal.points(NeonPokal.now())) + ')');
  // die übrigen Stationen über gemeldete Ergebnisse; ein schlechteres Ergebnis nimmt nichts weg
  const before = await p.evaluate(() => { NeonHop.goMenu(); return NeonHop.wallet().left; });
  await p.evaluate(() => {
    const best = { regen: { score: 2000 }, inf: { dist: 5000 }, tour: { done: 20 }, rush: { bosses: 12 } };
    const w = NeonPokal.week(NeonPokal.now());
    w.stations.forEach((s) => { if (best[s.kind]) NeonHop.report(s.kind, best[s.kind]); });
    LEVELS.forEach((d) => { NeonHop.report('level', { id: d.id, coins: 3, attempts: 1 }); for (let r = 0; r < 5; r++) NeonHop.report('regel', { id: d.id, rule: r, attempts: 1, coins: 0 }); NeonHop.report('takt', { id: d.id, pct: 95 }); });
    for (let i = 0; i < 12; i++) NeonHop.report('duell', { index: i, win: true, hearts: 3 });
    NeonHop.report('level', { id: 'erster-sprung', coins: 0, attempts: 99 });
  });
  t.eq(await p.evaluate(() => [NeonPokal.points(NeonPokal.now()), NeonPokal.tierOf(15), NeonPokal.tierOf(8), NeonPokal.tierOf(4)]), [15, 3, 1, 0], 'alle Stempel: Gold');
  t.eq(await p.evaluate(() => NeonHop.wallet().left) - before, 10, 'Gold bringt 10 Münzen Guthaben');
  t.ok(await p.evaluate(() => !!NeonHop.stats.ach['pokal-gold'] && !!NeonHop.stats.ach['pokal-1'] && !NeonHop.stats.ach['pokal-8']), 'Erfolge');
  // Regal mit früheren Wochen
  await p.evaluate(() => { const w = NeonPokal.now(); for (let i = 1; i < 11; i++) NeonHop.more.pokal['w' + (w - i)] = { 0: 3, 1: i % 3 + 1, 2: 3, 3: i % 4 }; NeonHop.writeMore(); NeonPokal.open(); }); await wait(300); await t.shot(p, 'regal');
  t.ok(await p.evaluate(() => document.querySelectorAll('#poShelf canvas').length === 10 && document.getElementById('poState').textContent === '15 von 15 Stempeln'), 'Regal zeigt frühere Pokale');
  // nächste Woche: neue Stationen, leerer Pokal, der alte steht im Regal
  await p.evaluate(() => { const real = Date.now; Date.now = () => real() + 7 * 864e5; NeonPokal.open(); });
  t.eq(await p.evaluate(() => [NeonPokal.points(NeonPokal.now()), document.querySelectorAll('#poShelf canvas').length]), [0, 11], 'nächste Woche beginnt leer, der alte Pokal bleibt');
  // kaputte Daten
  await p.evaluate(() => { const k = 'neonhop.more.v1', o = JSON.parse(localStorage.getItem(k)); o.pokal = { w2900: { 0: 99, 1: 'x', 7: 3 }, böse: { 0: 3 }, w2901: 'quatsch', w2902: [3, 3] }; localStorage.setItem(k, JSON.stringify(o)); });
  await p.reload(); await until(() => p.evaluate(() => !!window.NeonPokal), 9000, 'neu geladen');
  t.eq(await p.evaluate(() => NeonHop.more.pokal), { w2900: { 0: 3 }, w2902: { 0: 3, 1: 3 } }, 'kaputte Stände werden bereinigt');
};
