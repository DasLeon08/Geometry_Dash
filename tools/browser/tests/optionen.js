// Einstellungen: Lautstärken, eigene Taste, Sehhilfen, Speichern
'use strict';
const { until, wait } = require('../env.js');
module.exports = async (t) => {
  const { env } = t;
  const ctx = await env.device({ viewport: { width: 1100, height: 640 } });
  await ctx.addInitScript(() => { window.BUZZ = []; Object.defineProperty(Navigator.prototype, 'vibrate', { value: (p) => { window.BUZZ.push(p); return true; }, configurable: true }); });
  const p = await env.open(ctx);
  await p.click('#optBtn');
  const slide = (id, v) => p.evaluate(([i, x]) => { const e = document.getElementById(i); e.value = x; e.dispatchEvent(new Event('input')); e.dispatchEvent(new Event('change')); }, [id, v]);
  await slide('opMusic', 0); await slide('opSfx', 40); await slide('opLag', 170);
  t.eq(await p.evaluate(() => [document.getElementById('opMusicV').textContent, document.getElementById('opSfxV').textContent, document.getElementById('opLagV').textContent]), ['0 %', '40 %', '170 ms'], 'Regler zeigen ihren Wert');
  // eigene Taste: vergebene wird abgelehnt, Escape bricht ab
  await p.click('#opKey'); await p.keyboard.press('KeyR'); await wait(100);
  t.ok(await p.evaluate(() => /vergeben/.test(document.getElementById('toast').textContent) && !NeonHop.more.opt.key), 'vergebene Taste wird abgelehnt');
  await p.keyboard.press('Escape'); await p.click('#opKey'); await p.keyboard.press('KeyJ'); await wait(100);
  t.eq(await p.evaluate(() => [NeonHop.more.opt.key, document.getElementById('opKey').textContent]), ['KeyJ', 'J'], 'eigene Taste festgelegt');
  await p.click('#opContrast'); await p.click('#opCalm'); await p.click('#opVib');
  await t.shot(p, 'fenster');
  await p.click('#opClose');
  await p.reload(); await p.waitForFunction(() => window.NeonOptionen);
  t.eq(await p.evaluate(() => { const o = NeonHop.more.opt; return [o.music, o.sfx, o.lag, o.key, o.contrast, o.calm, o.vib]; }), [0, 40, 170, 'KeyJ', 1, 1, 1], 'alles bleibt nach dem Neuladen');
  // im Spiel: Taste springt, kein Blitzen, Vibration beim Sturz
  await p.evaluate(() => NeonHop.startLevel(0, false)); await wait(300);
  await p.keyboard.down('KeyJ');
  await until(() => p.evaluate(() => !NeonHop.game.state.onGround || NeonHop.game.jumps > 0), 4000, 'Sprung');
  await p.keyboard.up('KeyJ');
  t.ok(true, 'die eigene Taste springt');
  await until(() => p.evaluate(() => NeonHop.game.state.dead), 20000, 'gestorben');
  t.eq(await p.evaluate(() => window.BUZZ.slice(-1)), [70], 'Vibration beim Sturz');
  await t.shot(p, 'kontrast');
  // aus der Pause: Einstellungen öffnen und zurück in die Pause
  await until(() => p.evaluate(() => !NeonHop.game.state.dead), 5000, 'neu');
  await p.keyboard.press('Escape'); await wait(150); await p.click('#pauseOpt'); await wait(100);
  t.ok(await p.evaluate(() => document.getElementById('pause').classList.contains('hidden') && !document.getElementById('optionen').classList.contains('hidden')), 'Einstellungen aus der Pause');
  await p.click('#opKeyX'); await p.click('#opClose');
  t.ok(await p.evaluate(() => !document.getElementById('pause').classList.contains('hidden') && NeonHop.game.paused && NeonHop.more.opt.key === ''), 'danach wieder in der Pause, eigene Taste gelöscht');
  await p.click('#resumeBtn'); await p.evaluate(() => NeonHop.goMenu());
  // zweiter Tab übernimmt die Änderung, kaputte Werte werden begrenzt
  const q = await env.open(ctx);
  await p.evaluate(() => { NeonHop.more.opt.music = 65; NeonHop.writeMore(); });
  await until(() => q.evaluate(() => NeonHop.more.opt.music === 65), 4000, 'zweiter Tab');
  t.ok(true, 'der andere Tab übernimmt die Einstellung');
  await q.evaluate(() => { const m = JSON.parse(localStorage.getItem('neonhop.more.v1')); m.opt = { music: 900, sfx: -4, lag: 'x', key: '<b>', contrast: 'ja' }; localStorage.setItem('neonhop.more.v1', JSON.stringify(m)); });
  const r = await env.open(ctx);
  t.eq(await r.evaluate(() => { const o = NeonHop.more.opt; return [o.music, o.sfx, o.lag, o.key]; }), [100, 0, 0, ''], 'unsinnige Werte werden begrenzt');
};
