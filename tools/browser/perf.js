#!/usr/bin/env node
/*
 * Tempo messen: Menü-Aufbau und Bildzeiten einiger Level mit gedrosselter CPU.
 *   node tools/browser/perf.js            # RATE=4 (wie ein einfaches Handy), Q=0|1|2 feste Qualität
 * Ohne Grafikkarte sind die Zahlen nur untereinander vergleichbar (vorher/nachher).
 */
'use strict';
const { createEnv, playwright, wait } = require('./env.js');
(async () => {
  const browser = await playwright().chromium.launch();
  const env = await createEnv(browser, { noServer: true });
  const ctx = await env.device({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, quality: process.env.Q || 'auto' });
  const page = await env.open(ctx);
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.RATE || 4) });
  await wait(500);
  const menu = await page.evaluate(async () => { const t = []; for (let i = 0; i < 3; i++) { const a = performance.now(); NeonHop.goMenu(); await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0))); t.push(Math.round(performance.now() - a)); await new Promise((r) => setTimeout(r, 200)); } return t; });
  console.log('Menü öffnen: ' + menu.join(', ') + ' ms');
  for (const [name, i, x] of [['Level 1', 0, 60], ['Level 30', 29, 300], ['Level 53 (Doppel)', 52, 40], ['Level 62 (Boss)', 61, 80], ['Level 74 (Vulkane)', 73, 80], ['Level 86 (Daten)', 85, 80], ['Level 99 (Uhrwerk)', 98, 80], ['Level 124 (Jahrmarkt)', 123, 80], ['Level 104 (Riff)', 103, 80], ['Level 111 (Krake)', 110, 150], ['Infinity', -1, 20]]) {
    const r = await page.evaluate(async ([k, at]) => {
      const st = Engine.step;
      Engine.step = (s, l, h, dt) => { st(s, l, h, dt); if (s.dead) { s.dead = false; if (s.twin) s.twin.dead = false; s.events = s.events.filter((e) => e !== 'die'); } return s; };
      if (k < 0) NeonHop.startInfinity(); else NeonHop.startLevel(k, false);
      NeonHop.game.state.x = at;
      const d = []; let last = performance.now();
      const end = last + 5000;
      while (performance.now() < end) { await new Promise((q) => requestAnimationFrame(q)); const n = performance.now(); d.push(n - last); last = n; }
      Engine.step = st;
      d.sort((a, b) => a - b);
      return { avg: d.reduce((a, b) => a + b, 0) / d.length, p95: d[Math.floor(d.length * 0.95)], q: NeonHop.quality ? NeonHop.quality() : '-' };
    }, [i, x]);
    console.log(name + ': ' + r.avg.toFixed(1) + ' ms pro Bild (' + Math.round(1000 / r.avg) + ' Bilder/s), 95 % unter ' + r.p95.toFixed(0) + ' ms, Qualität ' + r.q);
  }
  await env.close(); await browser.close();
})();
