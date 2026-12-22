#!/usr/bin/env node
/*
 * Browser-Tests für Neon Hop (Spielablauf und alle Anbindungen).
 *
 *   node tools/browser/run.js                 # alle Gruppen, je 3 gleichzeitig
 *   node tools/browser/run.js infinity toki   # nur diese Gruppen
 *   SHOTS=ordner node tools/browser/run.js    # Bildschirmfotos ablegen
 *
 * Braucht Playwright mit Chromium und einmal  cd server && npm ci
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { createEnv, playwright } = require('./env.js');

const dir = path.join(__dirname, 'tests');
const all = fs.readdirSync(dir).filter((f) => f.endsWith('.js')).map((f) => f.slice(0, -3));
const want = process.argv.slice(2);
const names = want.length ? want : all;
const PARALLEL = Number(process.env.PARALLEL || 3);
const SHOTS = process.env.SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

(async () => {
  const browser = await playwright().chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  let failed = 0;
  const queue = names.slice();
  async function worker() {
    while (queue.length) {
      const name = queue.shift();
      const lines = [];
      const t0 = Date.now();
      const env = await createEnv(browser);
      const t = {
        env,
        ok(cond, text) { lines.push((cond ? 'OK     ' : 'FEHLER ') + text); if (!cond) failed++; return !!cond; },
        eq(a, b, text) { const same = JSON.stringify(a) === JSON.stringify(b); return t.ok(same, text + (same ? '' : '  (ist ' + JSON.stringify(a) + ', soll ' + JSON.stringify(b) + ')')); },
        async shot(page, file) { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name + '-' + file + '.png') }); },
      };
      try {
        const limit = new Promise((r, no) => setTimeout(() => no(new Error('Gruppe dauert zu lange')), 120000).unref());
        await Promise.race([require(path.join(dir, name + '.js'))(t), limit]);
      } catch (e) {
        failed++;
        lines.push('FEHLER Abbruch: ' + (e && e.stack));
      }
      if (env.errors.length) { failed += env.errors.length; env.errors.slice(0, 5).forEach((e) => lines.push('FEHLER ' + e)); }
      await env.close();
      console.log('--- ' + name + ' (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)\n' + lines.join('\n'));
    }
  }
  await Promise.all(Array.from({ length: PARALLEL }, worker));
  await browser.close();
  console.log(failed ? failed + ' Fehler' : 'Alle Browser-Tests bestanden');
  process.exit(failed ? 1 : 0);
})();
