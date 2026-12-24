// Welt 11 „Konzertsaal“: Musik und Spiel im Gleichschritt, Takt-Wertung, Medaille, Maestro
'use strict';
const { until, wait } = require('../env.js');
const E = require('../../../js/engine.js');
const LEVELS = require('../../../js/levels.js');
module.exports = async (t) => {
  const { env } = t;
  const list = LEVELS.filter((d) => d.world === 11), first = LEVELS.indexOf(list[0]);
  const unpack = (s) => { let n = 0; return s.split(',').map((x) => (n += parseInt(x, 36))); };
  t.eq([first, list.length], [125, 13], '13 Konzert-Level hinten angehängt');
  t.ok(list.every((d) => E.runReplay(d, { h0: false, t: unpack(d.takt) }).won), 'jedes Stück geht genau auf den Tönen auf');
  // gleich viele getippte Töne wie Tastendrücke, und jeder zur richtigen Zeit
  const off = list.map((d) => {
    const m = d.music, T = m.tempo, sec = (n) => { let s = m.meter * 15 / T[0][1]; T.forEach((q, i) => { const end = i + 1 < T.length ? Math.min(n, T[i + 1][0]) : n; if (end > q[0]) s += (end - q[0]) * 15 / q[1]; }); return s; };
    const notes = m.notes.split(';').map((q) => q.split(' ')).filter((q) => q[3][1] === '1').map((q) => sec(parseInt(q[0], 36))), press = unpack(d.takt).filter((x, i) => i % 2 === 0).map((x) => x / 240);
    return notes.length === press.length ? Math.max(...notes.map((n, i) => Math.abs(n - press[i]))) : 99;
  });
  t.ok(Math.max(...off) < 0.004, 'jeder Tipp liegt auf seinem Ton (höchstens ' + (Math.max(...off) * 1000).toFixed(1) + ' ms daneben)');

  const p = await env.open(await env.device({ viewport: { width: 960, height: 540 } }));
  await p.click('#world11');
  await until(() => p.evaluate(() => document.getElementById('world11').classList.contains('on')), 4000, 'Welt 11 gewählt');
  await wait(300);
  await t.shot(p, 'menue');
  t.ok(/Beethoven/.test(await p.locator('#levels .card').nth(first + 2).textContent()), 'Komponist steht auf der Karte');
  // echter Lauf mit genau den richtigen Tipps
  const play = (id, shift) => p.evaluate(([i, sh]) => {
    let q = 0; const tt = LEVELS[i].takt.split(',').map((x) => (q += parseInt(x, 36)) + sh);
    NeonHop.startLevel(i, false);
    NeonHop.game.auto = { h0: false, t: tt, step: 0, k: 0, held: false };
  }, [LEVELS.findIndex((d) => d.id === id), shift]);
  await play('fuer-elise', 0);
  // Gleichschritt messen: Stelle im Lied gegen Spielzeit
  // (im selben Bild wie das Spiel, sonst misst man die Bildrate mit)
  const gap = (n) => p.evaluate((k) => new Promise((ok) => { const out = [], from = performance.now(); (function f() { requestAnimationFrame(() => { const a = GameAudio.position(), s = NeonHop.game.state; if (a !== null && s && !s.dead && !NeonHop.game.paused) out.push(Math.abs(a - s.time)); if (out.length < k) f(); else { out.sort((x, y) => x - y); ok([out[k >> 1], out[Math.floor(k * 0.8)], (performance.now() - from) / 1000 / k]); } }); })(); }), n);
  // bricht die Bildrate ein (viele Test-Browser zugleich), darf es bis zu einem Bild abweichen
  const close = (q) => q[0] < Math.max(0.05, q[2] * 1.2);
  await wait(800);
  const d1 = await gap(90);
  t.ok(d1[0] < Math.max(0.03, d1[2]) && d1[1] < Math.max(0.09, d1[2] * 2), 'Lied und Spiel laufen gleich (Mitte ' + Math.round(d1[0] * 1000) + ' ms, 80 % unter ' + Math.round(d1[1] * 1000) + ' ms auseinander)');
  await until(() => p.evaluate(() => NeonHop.game.takt.combo > 3 || NeonHop.game.state.dead), 30000, 'Serie');
  await t.shot(p, 'elise');
  t.ok(await p.evaluate(() => NeonHop.game.takt.pct() === 100 && NeonHop.game.takt.combo > 3 && !NeonHop.game.state.dead), 'genau auf dem Ton: 100 % und Serie');
  // Pause: das Lied bleibt stehen und läuft an derselben Stelle weiter
  await p.keyboard.press('Escape'); await wait(1200); await p.keyboard.press('Escape'); await wait(700);
  t.ok(close(await gap(20)), 'nach der Pause wieder gleich');
  await until(() => p.evaluate(() => !document.getElementById('win').classList.contains('hidden')), 90000, 'im Ziel');
  await t.shot(p, 'ziel');
  t.ok(await p.evaluate(() => /Takt 100 % · Gold · 50 von 50 Tönen perfekt/.test(document.getElementById('winRec').textContent) && NeonHop.more.takt['fuer-elise'] === 100), 'im Ziel: 100 %, Gold, gespeichert');
  t.ok(await p.evaluate(() => !!NeonHop.stats.ach['takt-90'] && !NeonHop.stats.ach['takt-alle']), 'Erfolg „Taktgefühl“');
  // 15 Schritte (62 ms) zu spät: gewertet, aber schlechter; der Rekord bleibt
  await play('fuer-elise', 15);
  await until(() => p.evaluate(() => NeonHop.game.state.x > 90 || NeonHop.game.state.dead), 30000, 'verspäteter Lauf');
  const late = await p.evaluate(() => [NeonHop.game.takt.pct(), NeonHop.more.takt['fuer-elise']]);
  t.ok(late[0] >= 60 && late[0] < 95 && late[1] === 100, '62 ms daneben: ' + late[0] + ' %, Rekord bleibt');
  // Übung ab Checkpoint: Lied springt an die richtige Stelle, zählt aber nicht
  await p.evaluate((i) => {
    const def = LEVELS[i], lv = Engine.parseLevel(def), s = Engine.createState(); let q = 0, h = false, k = 0; const tt = def.takt.split(',').map((x) => (q += parseInt(x, 36)));
    for (let j = 0; s.x < 200; j++) { while (tt[k] === j) { h = !h; k++; } Engine.step(s, lv, h, Engine.C.DT); s.events.length = 0; }
    NeonHop.startLevel(i, true); const g = NeonHop.game; g.auto = { h0: false, t: tt, step: 0, k: 0, held: h }; g.checkpoints.push({ state: s, rot: 0, rot2: 0 }); NeonHop.restartAttempt();
  }, LEVELS.findIndex((d) => d.id === 'bergkoenig'));
  await wait(900);
  t.ok(close(await gap(20)) && await p.evaluate(() => NeonHop.game.state.x > 200), 'Übung mitten im Stück: das Lied springt mit');
  await t.shot(p, 'berg');
  // Maestro
  await p.evaluate((i) => { NeonHop.startLevel(i, true); NeonHop.game.state.x = 30; }, LEVELS.findIndex((d) => d.id === 'toccata'));
  await wait(1500);
  await t.shot(p, 'maestro');
  const boss = LEVELS.find((d) => d.id === 'toccata').extras.filter((e) => e.t === 'boss');
  t.ok(boss.length > 3 && boss.every((e) => e.p.kind === 11) && boss[boss.length - 1].p.hp === 0, 'der Maestro wird besiegt');
  // andere Level haben keine Takt-Wertung
  await p.evaluate(() => NeonHop.startLevel(0, false));
  t.ok(await p.evaluate(() => !NeonHop.game.takt && GameAudio.position() === null), 'andere Level unverändert');
};
