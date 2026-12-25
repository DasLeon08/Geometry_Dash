// Spielerpass: Zahlen stimmen, Titel und Hintergründe, Bild lässt sich speichern, Meter pro Tag
'use strict';
const fs = require('fs');
const { until, wait } = require('../env.js');
module.exports = async (t) => {
  const { env } = t;
  const ctx = await env.device({ viewport: { width: 960, height: 540 }, acceptDownloads: true }), p = await env.open(ctx);
  const txt = (id) => p.evaluate((i) => document.getElementById(i).textContent, id), today = () => p.evaluate(() => { const k = Object.keys(NeonHop.more.tage); return k.length ? NeonHop.more.tage[k[k.length - 1]] : 0; });
  await p.click('#hallBtn'); await p.click('#hall-pass'); await wait(300);
  t.eq([await txt('paTitle'), await txt('paBg'), await p.evaluate(() => document.getElementById('paTitleNext').disabled && document.getElementById('paBgNext').disabled)], ['Frisch geschlüpft', 'Neon', true], 'neu: ein Titel, ein Hintergrund');
  t.ok(await p.evaluate(() => { const i = document.getElementById('paImg'); return i.naturalWidth === 1200 && i.naturalHeight === 675 && /0 Level, 0 Münzen/.test(i.alt); }), 'Karte ist ein Bild mit Beschreibung');
  await p.click('#paClose');
  // Meter: Sterben, Verlassen; Vorspielen und Pause zählen nicht
  await p.evaluate(() => NeonHop.startLevel(0, false));
  await until(async () => (await today()) >= 8, 15000, 'Meter nach dem Sturz');
  t.ok(await p.evaluate(() => Object.keys(NeonHop.more.tage)[0] === new Date(NeonHop.nowMs()).toISOString().slice(0, 10)), 'Meter zählen für heute');
  await p.evaluate(() => { NeonHop.goMenu(); }); const a = await today();
  await p.evaluate(() => NeonWatch.load().then(() => { NeonHop.startLevel(0, false); const q = NeonSolutions[LEVELS[0].id]; NeonHop.game.auto = { h0: !!q.h, t: NeonHop.unpackSteps(q.t), step: 0, k: 0, held: !!q.h }; }));
  await wait(1500); await p.evaluate(() => NeonHop.goMenu()); const b = await today();
  t.ok(b - a <= 2, 'Vorspielen zählt nicht (' + (b - a) + ' m)');
  // voller Stand
  await p.evaluate(() => {
    const N = NeonHop; LEVELS.forEach((l, i) => { if (i < 41) N.save.levels[l.id] = { best: 100, practice: 0, attempts: i > 29 ? 50 : 1, coins: [0, 1, 2], done: true }; });
    N.save.name = '<img src=x onerror=alert(1)>'; N.save.infBest = 2100; N.stats.jumps = 5000; N.writeSave(); N.writeStats(); N.more.tage['2020-01-01'] = 5; N.writeMore(); NeonPass.open();
  });
  await wait(300);
  const f = await p.evaluate(() => { const q = NeonPass.facts(); return [q.levels, q.coins, q.world[1], q.world[2], q.fav]; });
  t.eq(f, [41, 123, 15, 15, 3], 'Zahlen und meist gespielte Welt stimmen');
  t.ok(/^4 von 19 Titeln/.test(await txt('paTitleInfo')) && /^4 von 12/.test(await txt('paBgInfo')), 'Titel und Hintergründe freigespielt (' + await txt('paTitleInfo') + ')');
  const old = await txt('paTitle'); await p.click('#paTitleNext'); await p.click('#paBgNext'); const now = [await txt('paTitle'), await txt('paBg')];
  t.ok(now[0] !== old && now[1] === 'Neon', 'durchblättern geht im Kreis (' + now.join(', ') + ')');
  await t.shot(p, 'pass');
  t.eq(await p.evaluate(() => [document.querySelectorAll('.pa-day').length, document.querySelectorAll('#pass img').length, /^Heute: \d+ Meter$/.test(document.querySelector('.pa-day:last-child').getAttribute('aria-label'))]), [14, 1, true], '14 Tage, Name bleibt reiner Text');
  await p.hover('.pa-day:last-child'); t.ok(await p.evaluate(() => getComputedStyle(document.querySelector('.pa-day:last-child em')).display === 'block'), 'Balken zeigt beim Darüberfahren den Wert');
  // jeder Titel ist erreichbar: mit einem sehr vollen Stand sind alle 19 frei
  const locked = await p.evaluate(() => {
    const N = NeonHop, keep = JSON.stringify(N.save.levels); LEVELS.forEach((l) => { N.save.levels[l.id] = { best: 100, practice: 0, attempts: 1, coins: [0, 1, 2], done: true }; });
    Object.assign(N.stats, { jumps: 9999, deaths: 5000, bosses: 99, published: 3, raceWins: 20 }); N.save.infBest = 9000; N.more.konter.won = 4095; N.more.regen.best = 2000; N.more.tour.best = 30; N.more.mal.win = 1;
    NeonSchool.LESSONS.forEach((q) => { N.more.school[q.id] = 1; }); LEVELS.filter((d) => d.takt).forEach((d) => { N.more.takt[d.id] = 95; }); LEVELS.slice(0, 40).forEach((d) => { N.more.stars[d.id] = 31; }); N.more.feste.ostern = { n: 1, best: 30, max: 30, done: 1 };
    const f = NeonPass.facts(), out = NeonPass.TITLES.filter((q) => !q[3](f)).map((q) => q[0]); N.save.levels = JSON.parse(keep); return out;
  });
  t.eq(locked, [], 'alle 19 Titel sind erreichbar');
  // speichern
  const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 9000 }), p.click('#paSave')]);
  const file = fs.readFileSync(await dl.path());
  t.ok(dl.suggestedFilename() === 'neon-hop-spielerpass.png' && file.length > 20000 && file.slice(1, 4).toString() === 'PNG', 'Bild gespeichert (' + Math.round(file.length / 1024) + ' KB)');
  await p.keyboard.press('Escape'); await wait(150); t.ok(await p.evaluate(() => document.getElementById('pass').classList.contains('hidden')), 'Escape schliesst');
  await p.reload(); await until(() => p.evaluate(() => !!window.NeonPass), 9000, 'neu geladen'); await p.evaluate(() => NeonPass.open()); await wait(200);
  t.eq([await txt('paTitle'), await txt('paBg')], now, 'Wahl bleibt gespeichert');
};
