#!/usr/bin/env node
/*
 * Bildschirmfotos aus echten, vom Löser gespielten Läufen.
 *
 *   node tools/browser/shots.js ordner 51:30 62:20,45,70      # Level:Prozent[,Prozent…]
 *   W=1280 H=720 SCALE=2 node tools/browser/shots.js ordner 53:40
 *   LOOK='{"color":2,"icon":16,"trail":2}' …   # anderes Design, Anzeige wie im normalen Spiel
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { createEnv, playwright, wait } = require('./env.js');
const { solve } = require('../verify-levels.js');
const LEVELS = require('../../js/levels.js');

/** Level im Browser an eine Stelle spulen und von dort mit der Lösung weiterspielen. */
async function seek(page, index, rep, pct, settle) {
  await page.evaluate(async ([i, r, p]) => {
    NeonHop.demo(i, r);
    const g = NeonHop.game, s = Engine.createState(), lv = g.level;
    let n = 0, k = 0, held = r.h0;
    s.prevHeld = held;
    const goal = Math.max(0, lv.length * p / 100 - 12);      // etwas früher einsteigen, damit Effekte und Spur laufen
    while (s.x < goal && !s.dead) { while (k < r.t.length && r.t[k] === n) { held = !held; k++; } Engine.step(s, lv, held, Engine.C.DT); s.events.length = 0; n++; }
    g.checkpoints.push({ state: s, rot: 0, rot2: 0 });
    g.state.dead = true; g.deathTimer = 0;
    while (g.state.x < goal - 0.1) await new Promise((q) => requestAnimationFrame(q));
  }, [index, rep, pct]);
  await page.waitForFunction((p) => NeonHop.game.state.x >= NeonHop.game.level.length * p / 100, pct, { timeout: 15000 });
  if (settle) await wait(settle);
}
module.exports = { seek };
if (require.main !== module) return;

(async () => {
  const [out, ...jobs] = process.argv.slice(2);
  fs.mkdirSync(out, { recursive: true });
  const browser = await playwright().chromium.launch();
  const env = await createEnv(browser, { noServer: true });
  const queue = jobs.map((j) => { const [n, p] = j.split(':'); return { i: Number(n) - 1, pcts: p.split(',').map(Number) }; });
  await Promise.all([0, 1, 2].map(async () => {
    const ctx = await env.device({ viewport: { width: Number(process.env.W || 960), height: Number(process.env.H || 540) }, deviceScaleFactor: Number(process.env.SCALE || 1) });
    const page = await env.open(ctx);
    const look = process.env.LOOK ? JSON.parse(process.env.LOOK) : null;
    if (look) await page.evaluate((l) => { NeonHop.save.color = l.color || 0; NeonHop.save.icon = l.icon || 0; NeonHop.stats.trail = l.trail || 0; }, look);
    while (queue.length) {
      const job = queue.shift();
      const rep = solve(LEVELS[job.i]);
      for (const p of job.pcts) {
        await seek(page, job.i, rep, p);
        if (look) await page.evaluate(() => { NeonHop.game.practice = false; NeonHop.game.attempts = 3; });
        await page.evaluate(() => { document.getElementById('hud').classList.add('hidden'); document.getElementById('practiceBar').classList.add('hidden'); document.getElementById('toast').classList.add('hidden'); });
        await page.screenshot({ path: path.join(out, String(job.i + 1).padStart(2, '0') + '-' + p + '.png') });
      }
    }
  }));
  if (env.errors.length) console.log(env.errors.slice(0, 5).join('\n'));
  await env.close(); await browser.close();
})();
