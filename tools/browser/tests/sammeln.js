// Erfolge, Spuren, Todes-Effekte, Gesichter und Farben
'use strict';
const { until, wait } = require('../env.js');
module.exports = async (t) => {
  const { env } = t;
  const ctx = await env.device();
  // bisheriger Spielstand ohne Statistik: Erfolge werden nachgetragen
  await ctx.addInitScript(() => {
    if (localStorage.getItem('neonhop.save.v2')) return;
    const levels = {};
    ['erster-sprung', 'sonnenpfad', 'kristallhoehle'].forEach((id) => { levels[id] = { best: 100, practice: 0, attempts: 4, coins: [0, 1, 2], done: true }; });
    localStorage.setItem('neonhop.save.v2', JSON.stringify({ levels, color: 0, icon: 0, name: 'Pia', infBest: 640, seen: ['face0', 'face1'] }));
  });
  const page = await env.open(ctx);
  const txt = (id) => page.evaluate((i) => document.getElementById(i).textContent, id);
  t.eq(await page.evaluate(() => Object.keys(NeonHop.stats.ach).sort()), ['ankommen', 'inf-300', 'inf-600', 'perfekt-1'], 'Erfolge aus dem alten Spielstand nachgetragen');
  await page.click('#achBtn');
  await wait(300);
  t.ok(/4 von 42/.test(await txt('acStats')) && await page.locator('#acList li.done').count() === 4, 'Fenster „Erfolge“ zeigt 4 von 42');
  await t.shot(page, 'erfolge');
  await page.click('#acClose');
  await page.click('#designBtn');
  await wait(300);
  t.ok(await page.locator('#dsTrails .ds-item.locked').count() === 9 && await page.locator('#dsBooms .ds-item.locked').count() === 7, 'Spuren und Effekte passend frei oder gesperrt');
  await t.shot(page, 'designs');
  await page.locator('#dsTrails .ds-item').nth(5).click();
  await page.locator('#dsBooms .ds-item').nth(5).click();   // gesperrt
  await page.locator('#dsBooms .ds-item').nth(2).click();
  t.eq(await page.evaluate(() => [NeonHop.stats.trail, NeonHop.stats.boom]), [5, 2], 'freie Spur und freier Effekt wählbar, gesperrte nicht');
  await page.click('#dsDone');
  await page.reload();
  await page.waitForFunction(() => window.NeonCommunity);
  t.eq(await page.evaluate(() => [NeonHop.stats.trail, NeonHop.stats.boom, Object.keys(NeonHop.stats.ach).length]), [5, 2, 4], 'Auswahl und Erfolge bleiben nach dem Neuladen');
  // Erfolg im Spiel: beim ersten Versuch
  await page.evaluate(() => { NeonHop.startLevel(3, false); const g = NeonHop.game; g.state.x = g.level.length - 4; });
  await until(() => page.evaluate(() => !!NeonHop.stats.ach['auf-anhieb']), 5000, 'Erfolg');
  await until(async () => /Erfolg/.test(await txt('toast')), 3000, 'Meldung');
  t.ok(true, 'neuer Erfolg wird gemeldet (' + await txt('toast') + ')');
  // jede Spur, jeder Effekt, jedes Gesicht wird fehlerfrei gezeichnet
  for (let i = 0; i < 12; i++) {
    await page.evaluate(async (k) => {
      const N = NeonHop; N.stats.trail = k; N.stats.boom = k % 9; N.save.icon = 20 + k; N.save.color = 12 + k;
      N.startLevel(2, false);
      const g = N.game;
      await new Promise((r) => setTimeout(r, 420));
      if (k % 2) { g.state.mode = ['cube', 'ship', 'cube', 'ball', 'cube', 'ufo', 'cube', 'robot', 'cube', 'ship', 'cube', 'swing'][k]; g.state.y = 3; }
    }, i);
    await wait(160);
    await t.shot(page, 'spur-' + i);
    await page.evaluate(() => { NeonHop.game.level.objects.forEach((o) => { if (o.type === 'spike') o.hb = [o.x - 40, 0, o.x + 1, 10]; }); NeonHop.game.level.cols.forEach((c) => { const s = NeonHop.game.level.objects.find((o) => o.type === 'spike'); if (c.indexOf(s) < 0) c.push(s); }); });
    await wait(200);
    await t.shot(page, 'boom-' + i);
  }
  t.ok(true, 'alle Spuren, Effekte und Gesichter gezeichnet');
};
