// Boss-Duell: ganzer Kampf mit echten Eingaben, Niederlage, Pause, Freischaltung, Speichern
'use strict';
const fs = require('fs'), path = require('path');
const { until, wait } = require('../env.js');
module.exports = async (t) => {
  const { env } = t;
  const p = await env.open(await env.device({ viewport: { width: 960, height: 540 } }));
  await p.addScriptTag({ content: fs.readFileSync(path.join(__dirname, '..', '..', 'konter-bot.js'), 'utf8') });
  const f = () => p.evaluate(() => { const q = NeonHop.game.mod && NeonHop.game.mod.fight; return q ? { t: q.t, hp: q.hp, max: q.max, hearts: q.hearts, over: q.over, hits: q.hits, up: q.p.up, gs: q.gs } : null; });
  const shown = () => p.evaluate(() => !document.getElementById('konter').classList.contains('hidden'));
  await p.click('#hallBtn'); await p.click('#hall-konter');
  t.eq(await p.evaluate(() => Array.from(document.querySelectorAll('.ko-item')).map((b) => b.disabled)), [false].concat(Array(11).fill(true)), 'am Anfang ist nur der erste Boss offen');
  await t.shot(p, 'auswahl');
  // Taste, Finger: springt
  await p.click('#koGo');
  await until(async () => (await f()).t > 0.05, 9000, 'Kampf beginnt');
  await p.keyboard.down('Space'); await until(async () => (await f()).up, 3000, 'Sprung'); await p.keyboard.up('Space');
  await until(async () => !(await f()).up, 3000, 'Landung');
  await p.mouse.move(500, 300); await p.mouse.down(); await until(async () => (await f()).up, 3000, 'Tippen'); await p.mouse.up();
  t.ok(true, 'Leertaste und Tippen springen');
  await p.keyboard.press('Escape'); const a = await f(); await wait(400); const b = await f();
  t.ok(a.t === b.t && await p.evaluate(() => NeonHop.game.paused), 'Pause hält den Kampf an');
  await p.click('#resumeBtn');
  // Wer nichts tut, verliert drei Herzen und dann den Kampf
  await until(shown, 60000, 'verloren');
  t.ok(await p.evaluate(() => /gewinnt/.test(document.getElementById('koTitle').textContent) && NeonHop.more.konter.won === 0 && NeonHop.more.konter.runs === 1 && document.getElementById('ko-1').disabled), 'ohne Ausweichen verliert man, nichts wird freigeschaltet');
  // Kampf gewinnen: der Bot drückt die Leertaste
  const fight = async (i, soft) => {
    await p.evaluate(([k, s]) => { NeonKonter.play(k); const m = NeonHop.game.mod, sim = m.simulate.bind(m); let n = 0, h = false; m.simulate = (dt) => { if (n++ % 4 === 0) { const w = KonterBot.plan(m.fight, { soft: s }); if (w !== h) { h = w; window.dispatchEvent(new KeyboardEvent(w ? 'keydown' : 'keyup', { code: 'Space', key: ' ' })); } } sim(dt); }; }, [i, soft]);
  };
  await fight(0, false);
  await until(async () => { const q = await f(); return q && q.hits > 0; }, 30000, 'Konter'); await t.shot(p, 'konter');
  await until(shown, 60000, 'gewonnen');
  t.ok(await p.evaluate(() => /Stachelbold besiegt/.test(document.getElementById('koTitle').textContent) && NeonHop.more.konter.won === 1 && NeonHop.more.konter.heil === 1 && !document.getElementById('ko-1').disabled && document.getElementById('ko-2').disabled), 'gewonnen ohne Kratzer: nächster Boss offen');
  t.ok(await p.evaluate(() => !Object.keys(NeonHop.save.levels).some((k) => /draft/.test(k)) && NeonHop.game.scene === 'menu'), 'nichts im Level-Spielstand');
  await t.shot(p, 'gewonnen');
  // Schwerkraft dreht sich, Figur steht an der Decke; Ballwechsel mit einem späteren Boss
  await p.evaluate(() => { NeonHop.more.konter.won = 2047; NeonHop.writeMore(); });
  await fight(2, false);
  await until(async () => { const q = await f(); return q && q.gs === -1 && !q.up; }, 30000, 'Decke');
  t.ok(await p.evaluate(() => { const s = NeonHop.game.state; return s.gs === -1 && Math.abs(s.y - 7.5) < 0.01; }), 'Sternschlund dreht die Schwerkraft, man steht an der Decke'); await t.shot(p, 'decke');
  await fight(9, true);
  await until(() => p.evaluate(() => NeonHop.game.mod && NeonHop.game.mod.fight.rally >= 3), 60000, 'Ballwechsel');
  t.ok(true, 'Zampano spielt den Ball mehrmals zurück'); await t.shot(p, 'ballwechsel');
  await p.keyboard.press('Escape'); await p.click('#menuBtn'); await wait(200);
  t.ok(await p.evaluate(() => NeonHop.game.scene === 'menu' && !NeonHop.game.mod), 'Abbrechen führt ins Menü');
  // gespeichert und nach dem Neuladen noch da; kaputte Werte werden begrenzt
  await p.evaluate(() => { const k = 'neonhop.more.v1', o = JSON.parse(localStorage.getItem(k)); o.konter.heil = 99999; localStorage.setItem(k, JSON.stringify(o)); });
  await p.reload(); await until(() => p.evaluate(() => !!(window.NeonKonter && window.NeonHop)), 9000, 'neu geladen');
  t.eq(await p.evaluate(() => [NeonHop.more.konter.won, NeonHop.more.konter.heil <= 4095]), [2047, true], 'Siege bleiben gespeichert');
};
