// Vorspielen, Weg zeigen und Zeitlupe
'use strict';
const { until, wait } = require('../env.js');
const E = require('../../../js/engine.js');
const LEVELS = require('../../../js/levels.js');
const SOL = require('../../../js/solutions.js');
module.exports = async (t) => {
  const { env } = t;
  // jeder gespeicherte Lauf passt zur Karte und kommt ins Ziel
  const unpack = (s) => { let n = 0; return s ? s.split(',').map((x) => (n += parseInt(x, 36))) : []; };
  const bad = LEVELS.filter((d) => !SOL[d.id] || !E.runReplay(d, { h0: !!SOL[d.id].h, t: unpack(SOL[d.id].t) }).won);
  t.ok(!bad.length, 'für alle ' + LEVELS.length + ' Level kommt der Lauf ins Ziel' + (bad.length ? ', ausser ' + bad.map((d) => d.name).join(', ') : ''));

  const p = await env.open(await env.device({ viewport: { width: 1280, height: 720 } }));
  const at = (id) => LEVELS.findIndex((d) => d.id === id);
  t.ok(await p.evaluate(() => !window.NeonSolutions), 'Läufe werden erst bei Bedarf geladen');
  await p.evaluate((i) => NeonHop.startLevel(i, false), at('erster-flug'));
  await wait(300);
  await p.keyboard.press('Escape');
  await wait(200);
  await p.click('#watchBtn');
  await until(() => p.evaluate(() => NeonHop.game.mod && NeonHop.game.mod.watch && NeonHop.game.state.x > 4), 8000, 'Vorspiel läuft');
  const before = await p.evaluate(() => JSON.stringify([NeonHop.stats.jumps, NeonHop.stats.today, NeonHop.save.levels['erster-flug'].practice]));
  await p.keyboard.press('Space');                                    // eigene Tasten stören das Vorspiel nicht
  await until(() => p.evaluate(() => NeonHop.game.state.x > 75 || NeonHop.game.state.dead), 20000, 'Vorspiel bei 75');
  await t.shot(p, 'vorspiel');
  t.ok(await p.evaluate(() => !NeonHop.game.state.dead && NeonHop.game.attempts === 1), 'Vorspiel läuft ohne Tod, eigene Tasten stören nicht');
  t.eq(await p.evaluate(() => JSON.stringify([NeonHop.stats.jumps, NeonHop.stats.today, NeonHop.save.levels['erster-flug'].practice])), before, 'Vorspiel zählt nirgends (Sprünge, Aufgaben, Übungswert)');
  // Zeitlupe: halbe Strecke in der gleichen Zeit
  await p.keyboard.press('t'); await p.keyboard.press('t');
  // Spielzeit im Verhältnis zur Uhr des Spiels (unabhängig davon, wie schnell der Rechner gerade zeichnet)
  const pace = async () => { const a = await p.evaluate(() => [NeonHop.game.state.time, NeonHop.now()]); await wait(1200); const b = await p.evaluate(() => [NeonHop.game.state.time, NeonHop.now()]); return (b[0] - a[0]) / (b[1] - a[1]); };
  const slow = await pace();
  t.ok(slow > 0.45 && slow < 0.55, 'halbes Tempo (' + slow.toFixed(2) + ')');
  // übernehmen: Übungsmodus an einer Stelle kurz davor, der Weg bleibt
  await p.dispatchEvent('#wtTake', 'pointerdown');
  await until(() => p.evaluate(() => NeonHop.game.practice && !NeonHop.game.mod && !!NeonHop.game.helper), 4000, 'Übungsmodus');
  t.ok(await p.evaluate(() => NeonHop.game.checkpoints.length === 1 && NeonHop.game.state.x > 40 && !document.getElementById('practiceBar').classList.contains('hidden') && document.getElementById('watchBar').classList.contains('hidden')), '„Ab hier üben“: gleiche Stelle, eigener Checkpoint, Weg eingeblendet');
  await t.shot(p, 'uebernommen');
  await until(() => p.evaluate(() => NeonHop.game.state.dead), 30000, 'gestorben');
  t.eq(await p.evaluate(() => NeonHop.save.levels['erster-flug'].practice), 0, 'in Zeitlupe zählt der Übungswert nicht');
  // Ende des Vorspiels: danach übt man selbst
  await p.evaluate((i) => { NeonHop.game.rate = 1; NeonWatch.begin(i); }, at('erster-flug'));
  await until(() => p.evaluate(() => NeonHop.game.mod && NeonHop.game.state.x > 3), 8000, 'Vorspiel');
  await until(() => p.evaluate(() => NeonHop.game.scene === 'win' || NeonHop.game.state.dead), 60000, 'Ziel');
  await until(() => p.evaluate(() => NeonHop.game.scene === 'play' && NeonHop.game.practice && !NeonHop.game.mod), 8000, 'Übung danach');
  t.eq(await p.evaluate(() => [NeonHop.save.levels['erster-flug'].practice, NeonHop.save.levels['erster-flug'].done, NeonHop.stats.wins]), [0, false, 0], 'Vorspiel im Ziel: nichts gutgeschrieben, danach Übungsmodus');
  // Musik und Tempo in normalen Läufen unverändert
  await p.evaluate(() => { NeonHop.game.rate = 0.5; NeonHop.startLevel(0, false); });
  await wait(300);
  const full = await pace();
  t.ok(full > 0.95 && full < 1.05, 'normaler Versuch immer in vollem Tempo (' + full.toFixed(2) + ')');
  t.ok(await p.evaluate(() => !NeonHop.game.helper), 'kein Weg im normalen Versuch');
  // geänderte Karte: ehrliche Meldung statt falscher Weg; Laden scheitert: Meldung
  await p.evaluate((i) => { NeonSolutions[LEVELS[i].id].m = 1; NeonWatch.begin(i); }, at('vulkan'));
  await until(async () => /kein Vorspiel/.test(await p.evaluate(() => document.getElementById('toast').textContent)), 3000, 'Meldung');
  t.ok(true, 'passt der Lauf nicht zur Karte, gibt es kein falsches Vorspiel');
  const ctx = await env.device({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
  await ctx.route('**/js/solutions.js', (r) => r.abort());
  const q = await env.open(ctx);
  await q.evaluate(() => NeonWatch.begin(0));
  await until(async () => /nicht geladen/.test(await q.evaluate(() => document.getElementById('toast').textContent)), 5000, 'Meldung');
  t.ok(await q.evaluate(() => NeonHop.game.scene === 'menu'), 'ohne Netz: Meldung, Menü bleibt bedienbar');
  await ctx.unroute('**/js/solutions.js');
  await q.evaluate(() => { NeonHop.startLevel(0, true); });
  await wait(300);
  t.ok(await q.evaluate(() => ['cpAdd', 'cpDel', 'cpWay', 'cpRate'].every((i) => { const r = document.getElementById(i).getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && r.height < 45; })), 'Handy: vier Knöpfe im Übungsmodus passen');
  await q.dispatchEvent('#cpWay', 'pointerdown');
  await until(() => q.evaluate(() => !!NeonHop.game.helper), 5000, 'Weg nach zweitem Laden');
  await t.shot(q, 'handy');
  t.ok(true, 'zweiter Ladeversuch klappt');
  env.errors.length = env.errors.filter((e) => !/ERR_FAILED/.test(e)).length;
};
