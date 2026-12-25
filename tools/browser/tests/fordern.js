// Freunde fordern: Lauf als Code verschicken, einfügen, gegen den Geist laufen, Ergebnis; kaputte und gefälschte Codes
'use strict';
const { until, wait } = require('../env.js');
const { solve } = require('../../verify-levels.js');
const LEVELS = require('../../../js/levels.js');
module.exports = async (t) => {
  const { env } = t;
  const size = { viewport: { width: 960, height: 540 } }, i = LEVELS.findIndex((d) => d.id === 'sonnenpfad'), sol = solve(LEVELS[i]);
  const a = await env.open(await env.device(size)), b = await env.open(await env.device(size));
  const txt = (p, id) => p.evaluate((q) => document.getElementById(q).textContent, id);
  // Lauf mit den Tasten der Lösung, kurz vor dem Ziel weitergespielt
  const finish = async (p, keys, coins) => {
    await p.evaluate(([h0, k, c]) => { const g = NeonHop.game; g.rec = { h0, last: k.length % 2 ? !h0 : h0, steps: 9000, t: k }; g.state.x = g.level.length - 3; g.state.y = 0; g.state.mode = 'cube'; g.state.gs = 1; g.state.twin = null; g.level.objects.filter((o) => o.type === 'coin').slice(0, c).forEach((o) => g.state.coins.add(o.id)); }, [sol.h0, keys, coins]);
    await until(() => p.evaluate(() => !document.getElementById('win').classList.contains('hidden')), 9000, 'Ziel');
  };
  await a.evaluate((k) => { NeonHop.save.name = 'Pia'; NeonHop.save.color = 3; NeonHop.save.icon = 2; NeonHop.startLevel(k, false); }, i); await finish(a, sol.t, 3);      // die Lösung holt alle drei Münzen
  t.ok(await a.evaluate(() => !document.getElementById('winSend').classList.contains('hidden')), 'im Ziel lässt sich der Lauf verschicken'); await t.shot(a, 'ziel');
  await a.click('#winSend'); const message = await a.evaluate(() => document.getElementById('foOut').value);
  t.ok(/NH1-[A-Za-z0-9_-]+$/.test(message) && message.length < 700 && /Sonnenpfad|Level/.test(message), 'Nachricht mit Code (' + message.length + ' Zeichen)'); await t.shot(a, 'verschicken');
  await a.click('#foCopy'); await wait(200); t.ok(/Kopiert|Markier/.test(await txt(a, 'toast')), 'kopieren gibt Bescheid');
  await a.click('#foClose'); t.ok(await a.evaluate(() => document.getElementById('fordern').classList.contains('hidden') && !document.getElementById('win').classList.contains('hidden')), 'zurück im Ziel-Fenster');

  // Freund fügt die ganze Nachricht ein
  await b.click('#hallBtn'); await b.click('#hall-freunde'); t.ok(await b.evaluate(() => document.getElementById('foGo').disabled && document.getElementById('foMineRow').classList.contains('hidden')), 'ohne Code nichts anzunehmen');
  await b.fill('#foIn', message); const taps = await b.evaluate((m) => NeonFordern.decode(m).n, message);
  t.ok(/^Pia fordert dich heraus/.test(await txt(b, 'foFound')) && !(await b.evaluate(() => document.getElementById('foGo').disabled)), 'Code erkannt: ' + await txt(b, 'foFound')); await t.shot(b, 'annehmen');
  await b.click('#foGo'); await until(() => b.evaluate(() => NeonHop.game.scene === 'play' && NeonHop.game.state.x > 9), 9000, 'läuft');
  t.eq(await b.evaluate(() => { const q = NeonHop.game.ghost; return [q.friend.name, q.friend.color, q.friend.icon, q.g.n]; }), ['Pia', 3, 2, taps], 'der Geist hat Name, Farbe und Gesicht des Freundes'); await t.shot(b, 'lauf');
  // schlechter: mehr Tipper bei gleich vielen Münzen, oder weniger Münzen; besser: alle Münzen mit einem Tipper weniger
  const more = sol.t.concat([sol.t[sol.t.length - 1] + 400, sol.t[sol.t.length - 1] + 410]);
  await finish(b, more, 3); t.ok(/Pia war besser/.test(await txt(b, 'winTitle')), 'mehr Tipper bei gleichen Münzen: verloren (' + await txt(b, 'winRec') + ')');
  await b.click('#againBtn'); await until(() => b.evaluate(() => NeonHop.game.scene === 'play' && !!NeonHop.game.ghost && !!NeonHop.game.ghost.friend), 5000, 'nochmal gegen Pia');
  await finish(b, sol.t.slice(0, -2), 2); t.ok(/Pia war besser/.test(await txt(b, 'winTitle')), 'weniger Münzen: verloren, auch mit weniger Tippern');
  await b.click('#againBtn'); await until(() => b.evaluate(() => NeonHop.game.scene === 'play'), 5000, 'nochmal');
  await finish(b, sol.t.slice(0, -2), 3); t.ok(/Gegen Pia gewonnen/.test(await txt(b, 'winTitle')) && await b.evaluate(() => NeonHop.more.freunde.won === 1 && !!NeonHop.stats.ach['freunde-1']), 'gleich viele Münzen, weniger Tipper: gewonnen, Erfolg'); await t.shot(b, 'gewonnen');
  await b.evaluate(() => { NeonHop.goMenu(); NeonFordern.open(); }); await wait(200);
  t.eq(await b.evaluate(() => [document.querySelectorAll('#foList button').length, document.querySelector('#foList em').textContent, !document.getElementById('foMineRow').classList.contains('hidden')]), [1, 'gewonnen', true], 'Liste zeigt das Ergebnis, eigener Rekord lässt sich zurückschicken'); await t.shot(b, 'liste');
  await b.click('#foMineGo'); t.ok(await b.evaluate(() => /NH1-/.test(document.getElementById('foOut').value) || /nicht mehr abspielen/.test(document.getElementById('toast').textContent)), 'Rekord verschicken');
  // ohne Herausforderung läuft wieder der eigene Geist
  await b.evaluate((k) => { NeonHop.goMenu(); NeonHop.startLevel(k, false); }, i); t.ok(await b.evaluate(() => !NeonHop.game.friend && !(NeonHop.game.ghost && NeonHop.game.ghost.friend)), 'danach wieder der eigene Geist');

  // kaputte, gefälschte und böse Codes
  const code = message.match(/NH1-\S+/)[0];
  t.eq(await b.evaluate((c) => {
    const D = NeonFordern.decode, err = (x) => (D(x).error || 'ok').split(' ').slice(0, 3).join(' '), i = c.length >> 1;
    return [err('hallo'), err(c.slice(0, -5)), err(c.slice(0, i) + (c[i] === 'A' ? 'B' : 'A') + c.slice(i + 1)), err('NH1-' + 'A'.repeat(400)), err(c)];
  }, code), ['Darin steckt kein', 'Der Code ist', 'Der Code ist', 'Der Code ist', 'ok'], 'unvollständige und veränderte Codes werden abgelehnt');
  t.eq(await b.evaluate(([k, h, keys]) => {
    const make = (run, name) => NeonFordern.decode(NeonFordern.encode(run, { name, color: 250, icon: 255 }));
    const bad = make({ index: k, h: !h, t: [5, 90] }, 'Mogel'), evil = make({ index: k, h, t: keys }, '<img src=x onerror=alert(1)>');
    return [/nicht ins Ziel/.test(bad.error || ''), evil.name, evil.color < NeonHop.gfx.colors.length, evil.icon < NeonHop.faces];
  }, [i, sol.h0, sol.t]), [true, 'img srcx onerror', true, true], 'Mogel-Lauf abgelehnt, Name ohne Sonderzeichen');
  // alle eingebauten Vorspiel-Läufe lassen sich als Code verschicken und wieder lesen
  t.eq(await b.evaluate(async () => { await NeonWatch.load(); const out = []; let max = 0; LEVELS.forEach((d, k) => { if (k % 5) return; const q = NeonSolutions[d.id], c = NeonFordern.encode({ index: k, h: !!q.h, t: NeonHop.unpackSteps(q.t) }, { name: 'Ä b', color: 1, icon: 1 }), r = NeonFordern.decode(c); max = Math.max(max, c.length); if (r.error || r.index !== k || r.name !== 'Ä b') out.push(d.id + ': ' + r.error); }); return out.concat(max > 1500 ? ['zu lang: ' + max] : []); }), [], 'Codes für alle Welten gehen hin und zurück');
  // Adresse mit Code
  const c = await (await env.device(size)).newPage(); await c.goto(env.site.replace(/\/$/, '') + '/#' + code); await until(() => c.evaluate(() => !!window.NeonFordern && !document.getElementById('fordern').classList.contains('hidden') && /Pia/.test(document.getElementById('foFound').textContent)), 9000, 'Adresse mit Code');
  t.ok(await c.evaluate(() => location.hash === ''), 'Adresse mit Code öffnet die Herausforderung');
};
