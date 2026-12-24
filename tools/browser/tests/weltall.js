// Welt 12 „Weltall“: Level, neue Teile im echten Spiel, Boss, Infinity, Editor
'use strict';
const { until, wait } = require('../env.js');
module.exports = async (t) => {
  const { env } = t;
  const p = await env.open(await env.device({ viewport: { width: 960, height: 540 } }));
  const info = await p.evaluate(() => { const i = LEVELS.findIndex((d) => d.world === 12); return [i, LEVELS.filter((d) => d.world === 12).length, LEVELS.length, LEVELS.every((d, k) => k === 0 || d.world >= LEVELS[k - 1].world)]; });
  t.eq(info, [138, 13, 151, true], '13 neue Level hinten angehängt');
  await p.evaluate(() => document.getElementById('world12').click()); await wait(900);
  t.ok(await p.evaluate(() => document.getElementById('world12').classList.contains('on')), 'Knopf für Welt 12');
  await t.shot(p, 'menu');
  await p.evaluate(() => NeonWatch.load());
  const go = (id) => p.evaluate((x) => { NeonHop.startLevel(LEVELS.findIndex((d) => d.id === x), false); const q = NeonSolutions[x]; NeonHop.game.auto = { h0: !!q.h, t: NeonHop.unpackSteps(q.t), step: 0, k: 0, held: !!q.h }; }, id);
  const state = (fn) => p.evaluate('(() => { const s = NeonHop.game.state, l = NeonHop.game.level; return (' + fn + '); })()');
  // schwerelos
  await go('startrampe');
  await until(() => state('s.zg !== 0'), 30000, 'schwerelos');
  await wait(500); await t.shot(p, 'schwerelos');
  t.ok(await state('Math.abs(s.vy) === Engine.C.ZERO_V && !s.onGround'), 'in der Zone treibt man gleichmässig');
  await until(() => state('s.zg === 0 && s.onGround'), 30000, 'wieder unten');
  t.ok(await state('!s.dead'), 'danach zieht die Schwerkraft wieder');
  await until(() => state('s.star > 0'), 40000, 'Stern'); await wait(120); await t.shot(p, 'stern');
  const jumps = await p.evaluate(() => NeonHop.game.jumps);
  await until(() => state('s.star === 0'), 20000, 'Stern benutzt');
  t.ok(await p.evaluate((n) => NeonHop.game.jumps > n && !NeonHop.game.state.dead, jumps), 'der Stern trägt über das lange Stachelfeld');
  // Schlüssel und Tor
  await go('luftschleuse');
  await until(() => state('s.key > 0'), 30000, 'Schlüssel'); await wait(300); await t.shot(p, 'tor');
  t.ok(await state('l.objects.some((o) => o.type === "gate" && o.need === s.key)'), 'das nächste Tor passt zum Schlüssel');
  await until(() => state('s.x > l.objects.find((o) => o.type === "gate").x + 2 || s.dead'), 20000, 'durch');
  t.ok(await state('!s.dead'), 'mit Schlüssel geht es durchs Tor');
  await p.evaluate(() => { const g = NeonHop.game; NeonHop.startLevel(LEVELS.findIndex((d) => d.id === 'luftschleuse'), false); g.auto = null; const gate = g.level.objects.find((o) => o.type === 'gate'); g.state.x = gate.x - 4; });
  await until(() => state('s.dead || s.x > l.objects.find((o) => o.type === "gate").x + 2'), 9000, 'Tor');
  t.ok(await state('s.dead'), 'ohne Schlüssel prallt man ans Tor');
  // Boss
  await go('mondkaiser');
  await until(() => p.evaluate(() => NeonHop.bossNear() && NeonHop.game.state.x > 80), 40000, 'Boss'); await t.shot(p, 'boss');
  await p.evaluate(() => { NeonHop.startLevel(LEVELS.findIndex((d) => d.id === 'mondkaiser'), false); const g = NeonHop.game; g.state.x = g.level.length - 3; });
  await until(() => p.evaluate(() => !!NeonHop.stats.ach.mondkaiser), 9000, 'Erfolg');
  t.eq(await p.evaluate(() => [NeonHop.unlocked('face', 63), NeonHop.unlocked('trail', 23), NeonHop.unlocked('face', 62)]), [true, true, false], 'Mondkaiser besiegt: Gesicht und Spur, das andere erst für die ganze Welt');
  // Checkpoint mitten in der Zone: Übung rechnet dort weiter
  await p.evaluate(() => { NeonHop.startLevel(LEVELS.findIndex((d) => d.id === 'startrampe'), true); const q = NeonSolutions.startrampe; NeonHop.game.auto = { h0: !!q.h, t: NeonHop.unpackSteps(q.t), step: 0, k: 0, held: !!q.h }; });
  await until(() => state('s.zg !== 0'), 30000, 'Zone'); await wait(300);
  await p.keyboard.press('KeyZ'); await wait(900);
  await p.evaluate(() => { NeonHop.game.auto = null; NeonHop.game.state.dead = true; NeonHop.game.deathTimer = 0.1; });
  await until(() => state('!s.dead'), 9000, 'zurück');
  t.ok(await state('s.zg !== 0'), 'Checkpoint in der Zone: es geht schwerelos weiter');
  // Infinity: neue Version mit neuen Mustern
  t.eq(await p.evaluate(() => { const set = new Set(); for (let k = 1; k < 60; k++) { const g = NeonInfinite.create(k * 31, NeonInfinite.VERSION); while (g.length < 1500) g.next().rows.forEach((r) => r.forEach((l) => { for (const ch of l) if ('09skG'.includes(ch)) set.add(ch); })); } return [NeonInfinite.VERSION, [...set].sort().join('')]; }), [6, '09Gks'], 'Infinity benutzt die neuen Teile');
  // Editor: Bausteine einfügen, Tor wird auch dort gezeichnet (vorher lief ein anderes Level), der Entwurf läuft
  const q = await env.open(await env.device({ viewport: { width: 960, height: 540 } }));
  await q.evaluate(() => { NeonHop.startLevel(0, false); NeonHop.goMenu(); });
  await q.click('#cmBtn'); await until(() => q.evaluate(() => !!document.getElementById('cmNew') || !!document.querySelector('#community:not(.hidden)')), 5000, 'Bauen-Fenster');
  await q.evaluate(() => { const b = document.getElementById('cmNew'); if (b) b.click(); });
  await until(() => q.evaluate(() => NeonHop.game.scene === 'editor'), 6000, 'Editor');
  for (const name of ['Schleuse', 'Schwerelos', 'Stern-Feld']) { await q.click('#edStampBtn'); await wait(150); await q.locator('.st-item', { hasText: new RegExp('^' + name + '$') }).click(); await wait(150); }
  t.eq(await q.evaluate(() => { const r = NeonEditor.current.rows.join(''); return ['k', 'G', '0', '9', 's'].map((c) => r.includes(c)); }), [true, true, true, true, true], 'neue Bausteine im Editor');
  await wait(500); await t.shot(q, 'editor');
  await q.evaluate(() => { document.querySelector('.ed-tool[data-ch="G"]').click(); }); await q.mouse.move(500, 250); await wait(300);
  await t.shot(q, 'editor-tor');
  t.ok(await q.evaluate(() => NeonHop.game.scene === 'editor'), 'Tor als Werkzeug: Vorschau am Zeiger ohne Absturz');
};
