// Tages-Kopfnuss: für alle gleich, Wochentag passt, Serie, Teilen, Tageswechsel, ohne Netz
'use strict';
const { until, wait } = require('../env.js');
const LIST = require('../../../js/kopfnuss-tage.js');
module.exports = async (t) => {
  const { env } = t;
  const ctx = await env.device({ viewport: { width: 960, height: 540 }, permissions: ['clipboard-read', 'clipboard-write'] }), p = await env.open(ctx);
  t.eq([LIST.length, new Set(LIST.map((q) => q.id)).size, LIST.every((q) => q.map.length === 10 && q.map.every((r) => r.length === q.map[0].length))], [182, 182, true], '182 verschiedene Karten, 26 volle Wochen');
  const txt = (id) => p.evaluate((i) => document.getElementById(i).textContent, id), state = () => p.evaluate(() => { const s = NeonHop.more.nusstag, k = Object.keys(s.d).sort(); return { last: new Date(k[k.length - 1] * 864e5).toISOString().slice(0, 10), streak: NeonKopfnuss.streak(), best: s.best, n: s.n, t: s.d[k[k.length - 1]] >> 1, h: s.d[k[k.length - 1]] & 1 }; });
  // Datum festhalten: Freitag, 25. Dezember 2026
  // (Spieluhr, nicht Date.now: Die wird mit dem Server abgeglichen und käme sonst von selbst zurück)
  await p.evaluate(() => { const at = Date.UTC(2026, 11, 25, 9) - Date.now(); window.shift = at; NeonHop.nowMs = () => Date.now() + window.shift; });
  await p.click('#hallBtn'); await p.click('#hall-nuss'); await wait(300);
  t.ok(/^Freitag, schwer$/.test(await txt('knDayInfo')) && await p.evaluate(() => document.getElementById('knShare').classList.contains('hidden')), 'Freitag ist schwer, noch nichts zu teilen'); await t.shot(p, 'fenster');
  t.eq(await p.evaluate(async () => { const l = await NeonKopfnuss.pool(), a = NeonKopfnuss.ofDay(l, '2026-12-25'), days = []; for (let i = 0; i < 400; i++) { const d = new Date(Date.UTC(2026, 11, 21) + i * 864e5).toISOString().slice(0, 10), q = NeonKopfnuss.ofDay(l, d); if (l.indexOf(l.find((x) => x.id === q.id)) % 7 !== i % 7) days.push(d); } return [a.day, days.length, NeonKopfnuss.ofDay(l, '2026-12-25').id === a.id, NeonKopfnuss.ofDay(l, '2026-12-26').id === a.id]; }), ['2026-12-25', 0, true, false], '400 Tage: jeder Wochentag bekommt seine Härte');
  // lösen: erst daneben, dann richtig
  const solve = async (bad) => {
    await p.click('#knDay'); await until(() => p.evaluate(() => !!NeonKopfnuss.live && NeonHop.game.mod === NeonKopfnuss.live), 9000, 'Karte offen');
    await p.evaluate(async (wrong) => { const l = NeonKopfnuss.live, q = NeonKopfnuss.ofDay(await NeonKopfnuss.pool(), new Date(NeonHop.nowMs()).toISOString().slice(0, 10)), run = () => { l.toggle(); for (let n = 0; n < 6000 && l.stand.phase === 'lauf'; n++) l.simulate(1 / 240); }; for (let i = 0; i < wrong; i++) run(); const G = NeonHop.gfx, w = q.map[0].length, z = Math.min((G.viewW - 24) / (w * 40), (G.viewH - 190) / (10.6 * 40), 1.15); q.lsg.forEach((x) => { l.down(((G.viewW - w * 40 * z) / 2 + x * 40 * z) * G.scale, 250); l.up(); }); run(); }, bad);
    await until(() => p.evaluate(() => !document.getElementById('kopfnuss').classList.contains('hidden')), 9000, 'gelöst');
  };
  await solve(2); const s = await state();
  t.eq([s.last, s.streak, s.n, s.t, s.h], ['2026-12-25', 1, 1, 3, 0], 'gelöst im dritten Versuch'); await t.shot(p, 'geloest');
  t.ok(/Heute gelöst im 3\. Versuch/.test(await txt('knDayInfo')) && Object.keys(await p.evaluate(() => NeonHop.more.nuss)).length === 0, 'zählt nicht zu den festen Karten');
  await p.click('#knShare'); await wait(150); const share = await p.evaluate(() => navigator.clipboard.readText());
  t.ok(/Tages-Kopfnuss 25\.12\.\n🟨🟨🟩 Gelöst im 3\. Versuch\n🔥 1 Tag in Folge/.test(share), 'Text zum Teilen verrät nichts: ' + share.replace(/\n/g, ' / '));
  // nochmals am selben Tag zählt nicht, nächster Tag verlängert die Serie, eine Lücke beginnt neu
  await solve(0); t.eq([(await state()).n, (await state()).t], [1, 3], 'nochmals gelöst ändert nichts');
  const next = async (n) => { await p.evaluate((k) => { window.shift += k * 864e5; NeonHop.goMenu(); NeonKopfnuss.open(); }, n); };
  await next(1); t.ok(/^Samstag, schwer · 1 Tag in Folge$/.test(await txt('knDayInfo')), 'am nächsten Tag wartet eine neue'); await solve(0); t.eq([(await state()).streak, (await state()).t], [2, 1], 'Serie wächst');
  await next(2); t.eq([await p.evaluate(() => NeonKopfnuss.streak()), await txt('knDayInfo')], [0, 'Montag, leicht'], 'einen Tag ausgelassen: Serie zu Ende'); await solve(0); t.eq([(await state()).streak, (await state()).best, (await state()).n], [1, 2, 3], 'beste Serie bleibt');
  // jede Karte des Vorrats geht im echten Spiel mit ihrer Musterlösung auf
  t.eq(await p.evaluate(async () => {
    const N = NeonHop, l = await NeonKopfnuss.pool(), bad = [];
    for (const q of l) { NeonKopfnuss.play(q); const m = NeonKopfnuss.live, G = N.gfx, w = q.map[0].length, z = Math.min((G.viewW - 24) / (w * 40), (G.viewH - 190) / (10.6 * 40), 1.15); q.lsg.forEach((x) => { m.down(((G.viewW - w * 40 * z) / 2 + x * 40 * z) * G.scale, 250); m.up(); }); m.toggle(); for (let n = 0; n < 9000 && m.stand.phase === 'lauf'; n++) m.simulate(1 / 240); if (m.stand.phase !== 'win') bad.push(q.id); N.goMenu(); }
    return bad;
  }), [], 'alle 182 Karten gehen im echten Spiel auf');
  // beschädigter Stand und zwei Geräte: Die Tage werden zusammengelegt, nichts geht verloren
  t.eq(await p.evaluate(() => {
    const N = NeonHop, KEY = Object.keys(localStorage).find((k) => /^neonhop\.more/.test(k)), mix = (v) => { const o = JSON.parse(localStorage.getItem(KEY)); o.nusstag = v; localStorage.setItem(KEY, JSON.stringify(o)); N.writeMore(); return JSON.parse(localStorage.getItem(KEY)).nusstag; };
    const mine = Object.keys(N.more.nusstag.d).map(Number).sort(), bad = [null, [], 'x', { d: [], n: -4 }, { d: { x: 3, 20002: 'nein', 20003: -5 }, n: 'viel' }].every((v) => Object.keys(mix(v).d).length === mine.length);
    const gap = mine[1] + 1, both = mix({ d: { [gap]: 6 }, n: 9, best: 3 }), many = {}; for (let i = 0; i < 900; i++) many[19000 + i] = 2;
    return [bad, Object.keys(both.d).length, both.n, both.best, NeonKopfnuss.streak(), Object.keys(mix({ d: many }).d).length, mine.every((k) => N.more.nusstag.d[k])];
  }), [true, 4, 9, 3, 4, 400, true], 'Stand wird geprüft, zwei Geräte ergeben zusammen vier Tage in Folge');
  // Vorrat nicht erreichbar
  const q = await (await env.device({ viewport: { width: 960, height: 540 } })).newPage(); await q.route('**/kopfnuss-tage.js', (r) => r.abort()); await q.goto(env.site); await until(() => q.evaluate(() => !!window.NeonKopfnuss), 9000, 'geladen'); await q.evaluate(() => { NeonKopfnuss.open(); document.getElementById('knDay').click(); }); await wait(400);
  t.ok(await q.evaluate(() => /konnte nicht geladen werden/.test(document.getElementById('toast').textContent) && NeonHop.game.scene === 'menu'), 'ohne Netz: Meldung statt Absturz');
  env.errors.splice(0, env.errors.length, ...env.errors.filter((e) => !/kopfnuss-tage/.test(e)));
};
