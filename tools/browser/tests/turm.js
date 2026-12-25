// Endlos-Turm: Springen, Umkehren, Wasser, Herzen, Rekord; der Bot klettert mit echten Eingaben
'use strict';
const fs = require('fs'), path = require('path');
const { until, wait } = require('../env.js');
module.exports = async (t) => {
  const { env } = t;
  const p = await env.open(await env.device({ viewport: { width: 960, height: 540 } }));
  await p.addScriptTag({ content: fs.readFileSync(path.join(__dirname, '..', '..', 'turm-bot.js'), 'utf8') });
  const f = () => p.evaluate(() => { const q = NeonHop.game.mod && NeonHop.game.mod.tower; return q ? { x: q.x, y: q.y, side: q.side, air: q.air, turn: q.turn, hearts: q.hearts, water: q.water, t: q.t, top: q.top, vx: q.vx } : null; });
  await p.click('#hallBtn'); await p.click('#hall-turm'); await t.shot(p, 'fenster'); await p.click('#tuGo');
  await until(async () => (await f()).t > 0.05, 9000, 'los');
  // Leertaste springt hinüber, gehalten springt sie nicht nochmals; Tippen in der Luft kehrt um
  await p.keyboard.down('Space'); await until(async () => { const q = await f(); return q.side === 1 && !q.air; }, 4000, 'drüben'); await wait(300);
  t.ok(await p.evaluate(() => !NeonHop.game.mod.tower.air), 'Leertaste springt einmal hinüber, Halten springt nicht weiter'); await p.keyboard.up('Space');
  await p.evaluate(() => { const m = NeonHop.game.mod; m.tower.items = []; m.pointer(0, 0, true); setTimeout(() => m.pointer(0, 0, true), 110); });
  await until(async () => { const q = await f(); return q.air && !q.turn; }, 3000, 'umgekehrt'); await until(async () => !(await f()).air, 3000, 'gelandet');
  t.eq((await f()).side, 1, 'in der Luft getippt: zurück an dieselbe Wand');
  // Pause
  await p.keyboard.press('Escape'); const a = await f(); await wait(400); t.ok(a.t === (await f()).t, 'Pause hält das Wasser an'); await p.click('#resumeBtn');
  // Wasser kostet ein Herz und wirft hoch
  await p.evaluate(() => { const q = NeonHop.game.mod.tower; q.items = []; q.water = q.y - 1; }); const y0 = (await f()).y;
  await until(async () => (await f()).hearts === 2, 9000, 'Wasser'); await until(async () => (await f()).y > y0 + 3, 4000, 'hochgeworfen');
  t.ok(true, 'Wasser kostet ein Herz und wirft hoch'); await t.shot(p, 'wasser');
  // Stacheln kosten ein Herz, danach kurz geschützt
  await p.evaluate(() => { const q = NeonHop.game.mod.tower; q.air = false; q.vx = 0; q.side = -1; q.x = 0.5; q.safe = 0; q.items = [{ k: 'w', s: -1, y: q.y - 9, y1: q.y + 9, id: 1 }]; });
  await until(async () => (await f()).hearts === 1, 4000, 'Stacheln'); t.ok(await p.evaluate(() => NeonHop.game.mod.tower.safe > 0.5), 'Stacheln kosten ein Herz, danach ist man kurz geschützt');
  // Ende: nichts tun, bis das Wasser da ist
  await p.evaluate(() => { const q = NeonHop.game.mod.tower; q.items = []; q.safe = 0; q.water = q.y - 1; q.top = 37.8; });
  await until(() => p.evaluate(() => !document.getElementById('turm').classList.contains('hidden')), 15000, 'Ergebnis');
  t.ok(await p.evaluate(() => /Meter/.test(document.getElementById('tuTitle').textContent) && /Neuer Rekord/.test(document.getElementById('tuText').textContent) && NeonHop.more.turm.best >= 37 && NeonHop.more.turm.runs === 1 && !Object.keys(NeonHop.save.levels).some((k) => /draft/.test(k)) && NeonHop.game.scene === 'menu'), 'Rekord gespeichert, nichts im Level-Spielstand');
  // Bot klettert mit echten Tasten über 100 m
  await p.click('#tuGo');
  await p.evaluate(() => { const m = NeonHop.game.mod, sim = m.simulate.bind(m); let n = 0, k = 0, taps = []; m.simulate = (dt) => { if (n % 8 === 0) { if (n % 64 === 0 || !taps.length) { taps = TurmBot.plan(m.tower, { width: 40, depth: 36 }).taps; k = 0; } if (taps.includes(k)) { window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ' })); window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space', key: ' ' })); } k++; } n++; sim(dt); }; });
  await until(async () => { const q = await f(); return !q || q.top > 104; }, 60000, '100 m'); const q = await f();
  t.ok(q && q.top > 104 && q.hearts >= 2, 'Klettern bis ins Gewölbe (' + Math.round(q.top) + ' m, ' + q.hearts + ' Herzen)'); await t.shot(p, 'gewoelbe');
  await p.keyboard.press('Escape'); await p.click('#menuBtn'); await wait(200);
  t.ok(await p.evaluate(() => NeonHop.game.scene === 'menu' && !NeonHop.game.mod), 'Abbrechen führt ins Menü');
};
