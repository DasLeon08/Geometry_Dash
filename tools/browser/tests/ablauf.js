// Spielablauf: Menü, Level, Pause, Sterben, Ziel, Münzen, Übung, Designs, alle Level laden
'use strict';
const { until, wait } = require('../env.js');
module.exports = async (t) => {
  const { env } = t;
  const page = await env.open(await env.device());
  const vis = (id) => page.evaluate((i) => !document.getElementById(i).classList.contains('hidden'), id);
  await wait(500);
  await t.shot(page, 'menue');
  const n = await page.evaluate(() => LEVELS.length);
  t.eq(await page.locator('.card').count(), n, 'jede Karte im Menü ist da (' + n + ')');
  // Welten-Tabs
  const worlds = await page.evaluate(() => Math.max(...LEVELS.map((l) => l.world)));
  for (let w = 1; w <= worlds; w++) {
    await page.click('#world' + w);
    await wait(700);
    t.ok(await page.evaluate((k) => document.getElementById('world' + k).classList.contains('on'), w), 'Tab Welt ' + w + ' springt hin');
  }
  // Level starten, sterben, Pause
  await page.evaluate(() => NeonHop.startLevel(0, false));
  await wait(300);
  t.ok(await vis('hud') && !(await vis('menu')), 'Level 1 startet');
  await page.keyboard.press('Escape');
  t.ok(await vis('pause'), 'Pause geht auf');
  const x1 = await page.evaluate(() => NeonHop.game.state.x);
  await wait(300);
  t.eq(await page.evaluate(() => NeonHop.game.state.x), x1, 'in der Pause steht das Spiel');
  await page.click('#resumeBtn');
  await until(() => page.evaluate(() => NeonHop.game.attempts > 1), 8000, 'neuer Versuch');
  t.ok(true, 'nach dem Sterben beginnt ein neuer Versuch');
  t.ok(await page.evaluate(() => NeonHop.save.levels['erster-sprung'].best > 0), 'Bestwert wird gespeichert');
  // Ziel mit Münzen
  await page.evaluate(() => { const g = NeonHop.game, s = g.state; g.level.objects.filter((o) => o.type === 'coin').forEach((o) => s.coins.add(o.id)); s.x = g.level.length - 4; s.y = 0; });
  await until(() => vis('win'), 6000, 'Ziel-Fenster');
  await t.shot(page, 'ziel');
  t.eq(await page.evaluate(() => { const s = NeonHop.save.levels['erster-sprung']; return [s.best, s.done, s.coins.length]; }), [100, true, 3], 'Ziel: 100 %, geschafft, 3 Münzen');
  await page.click('#nextBtn');
  await wait(200);
  t.eq(await page.evaluate(() => NeonHop.game.levelIndex), 1, 'Nächstes Level startet');
  // Übungsmodus
  await page.evaluate(() => NeonHop.startLevel(2, true));
  await wait(200);
  await page.keyboard.press('z');
  t.ok(await page.evaluate(() => NeonHop.game.checkpoints.length === 1), 'Checkpoint im Übungsmodus');
  // Designs
  await page.evaluate(() => NeonHop.goMenu());
  await page.click('#designBtn');
  await wait(150);
  await t.shot(page, 'designs');
  t.ok(await page.evaluate(() => /Münzen: 3 /.test(document.getElementById('dsStats').textContent)), 'Designs zählen die Münzen');
  await page.click('#dsDone');
  // alle Level kurz unverwundbar durchfahren: keine Fehler beim Zeichnen
  const bad = await page.evaluate(async () => {
    const out = [];
    const step = Engine.step;
    Engine.step = (s, l, h, dt) => { step(s, l, h, dt); if (s.dead) { s.dead = false; if (s.twin) s.twin.dead = false; s.events = s.events.filter((e) => e !== 'die'); } return s; };
    try {
      for (let i = 0; i < LEVELS.length; i++) {
        NeonHop.startLevel(i, false);
        const g = NeonHop.game;
        for (const k of [0.15, 0.5, 0.85]) { g.state.x = g.level.length * k; await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); }
        if (!isFinite(g.state.x) || !isFinite(g.state.y)) out.push(i + 1);
      }
    } finally { Engine.step = step; }
    NeonHop.goMenu();
    return out;
  });
  t.eq(bad, [], 'alle ' + n + ' Level lassen sich zeichnen');
};
