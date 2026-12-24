// Tipps beim Festhängen: Satz nach vier Stürzen, Ring nach acht, abschaltbar
'use strict';
const { until, wait } = require('../env.js');
module.exports = async (t) => {
  const { env } = t;
  const p = await env.open(await env.device({ viewport: { width: 960, height: 540 } }));
  const tip = () => p.evaluate(() => { const b = document.getElementById('tipBox'); return b.classList.contains('hidden') ? '' : b.textContent; });
  const dead = async (n) => { for (let i = 0; i < n; i++) { const a = await p.evaluate(() => NeonHop.game.attempts); await until(() => p.evaluate((x) => NeonHop.game.attempts > x, a), 20000, 'Versuch'); } };
  // wirklich viermal ohne Tippen gegen den ersten Stachel
  await p.evaluate(() => NeonHop.startLevel(0, false));
  await dead(3);
  t.eq(await tip(), '', 'nach drei Stürzen noch nichts');
  await dead(1);
  await until(async () => /fehlt ein Tipp: springen/.test(await tip()), 4000, 'Tipp');
  t.ok(true, 'viermal an derselben Stelle: „Hier fehlt ein Tipp“');
  await t.shot(p, 'satz');
  await dead(4);
  await until(() => p.evaluate(() => NeonTipps.state().ring), 4000, 'Ring');
  t.ok(true, 'nach acht Stürzen zeigt ein Ring die Stelle');
  await until(() => p.evaluate(() => NeonHop.game.state.x > 6), 9000, 'nah'); await t.shot(p, 'ring');
  // Stelle geschafft: Lob, Ring weg, Zähler von vorne
  await p.evaluate(() => { const s = NeonHop.game.state; NeonTipps.step({ x: NeonTipps.state().at + 8, y: 0, size: 1 }, false); });
  t.eq([await tip(), await p.evaluate(() => NeonTipps.state().ring || NeonTipps.state().count)], ['💡 Geschafft, weiter so!', 0], 'geschafft: Lob, dann wieder still');
  // zu früh, zu spät, zu kurz: mit dem geprüften Lauf verglichen
  const ask = (id, off, len, n) => p.evaluate(async ([lv, d, hold, nth]) => {
    await NeonWatch.load();
    NeonHop.startLevel(0, false); const i = LEVELS.findIndex((q) => q.id === lv); NeonHop.startLevel(i, false); NeonHop.game.paused = true;
    const k = NeonWatch.wayOf(LEVELS[i]).keys.filter((q) => q.down)[nth], s = NeonHop.game.state;
    s.mode = nth ? s.mode : 'cube';
    for (let r = 0; r < 4; r++) { NeonTipps.start(s); const q = { x: k.x - s.size / 2 + d, y: k.y - s.size / 2, size: s.size, mode: 'cube' }; if (hold >= 0) for (let j = 0; j < Math.max(1, Math.round((k.len + hold) * 240)); j++) NeonTipps.step(q, true); NeonTipps.step(q, false); NeonTipps.death({ x: k.x + 1.6, y: 0, size: 1, mode: 'cube' }); }
    await new Promise((r) => setTimeout(r, 60));
    return document.getElementById('tipBox').textContent;
  }, [id, off, len, n || 0]);
  const early = await ask('sonnenpfad', -1.2, 0), late = await ask('sonnenpfad', 0.7, 0), close = await ask('sonnenpfad', 0.1, 0);
  t.ok(/später.*zu früh/.test(early) && /etwas/.test(early), 'zu früh getippt (' + early + ')');
  t.ok(/früher.*zu spät/.test(late) && /kleines bisschen/.test(late), 'zu spät getippt (' + late + ')');
  t.ok(/Fast/.test(close), 'fast richtig (' + close + ')');
  // andere Stelle: Zähler beginnt neu; aus in den Einstellungen und in Modi
  t.eq(await p.evaluate(() => { const s = NeonHop.game.state; NeonTipps.death({ x: 200, y: 0, size: 1, mode: 'cube' }); return NeonTipps.state().count; }), 1, 'andere Stelle zählt von vorne');
  t.eq(await p.evaluate(() => { NeonHop.more.opt.tips = 0; for (let i = 0; i < 9; i++) NeonTipps.death({ x: 200, y: 0, size: 1, mode: 'cube' }); const a = NeonTipps.state().count; NeonHop.more.opt.tips = 1; return a; }), 0, 'in den Einstellungen abschaltbar');
  await p.evaluate(() => { NeonHop.game.paused = false; NeonRules.play(1, 0); });
  t.eq(await p.evaluate(() => { for (let i = 0; i < 9; i++) NeonTipps.death({ x: 200, y: 0, size: 1, mode: 'cube' }); return NeonTipps.state().count; }), 0, 'in Herausforderungen keine Tipps');
  await p.evaluate(() => NeonHop.goMenu());
  t.eq(await tip(), '', 'im Menü ist der Tipp weg');
};
