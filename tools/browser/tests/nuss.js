// Kopfnüsse: Marken setzen, ziehen, löschen, laufen lassen, Tipp, alle Karten mit ihrer Lösung im echten Spiel
'use strict';
const { until, wait } = require('../env.js');
module.exports = async (t) => {
  const { env } = t;
  const p = await env.open(await env.device({ viewport: { width: 960, height: 540 } }));
  const st = () => p.evaluate(() => (NeonKopfnuss.live ? NeonKopfnuss.live.stand : null)), txt = (id) => p.evaluate((i) => document.getElementById(i).textContent, id);
  await p.click('#hallBtn'); await p.click('#hall-nuss'); await wait(350); await t.shot(p, 'auswahl');
  t.eq(await p.evaluate(() => [document.querySelectorAll('.kn-row').length, document.querySelectorAll('.kn-row button:not(:disabled)').length === NeonKopfnuss.LIST.filter((q) => q.ch === 0).length]), [4, true], 'am Anfang ist nur das erste Kapitel offen');
  await p.click('#knGo'); await wait(400); await t.shot(p, 'plan');
  const size = await p.evaluate(() => { const q = NeonKopfnuss.LIST[0]; return { w: q.map[0].length, n: q.n, lsg: q.lsg }; });
  // Lage einer Spalte auf dem Bildschirm (Marken liegen gleichmässig über die Breite der Strecke)
  const px = (x) => p.evaluate(([v, w]) => { const G = NeonHop.gfx, z = Math.min((G.viewW - 24) / (w * 40), (G.viewH - 190) / (10.6 * 40), 1.15); return ((G.viewW - w * 40 * z) / 2 + v * 40 * z) * G.scale; }, [x, size.w]);
  const tap = async (x, y) => { await p.mouse.click(await px(x), y || 250); await wait(40); };
  await tap(12.5); t.ok(Math.abs((await st()).marks[0] - 12.5) < 0.12, 'antippen setzt eine Marke genau dort');
  await tap(20); t.eq([(await st()).marks.length, /Mehr als 1 Marke/.test(await txt('knText'))], [1, true], 'mehr Marken als erlaubt gibt es nicht');
  await p.mouse.move(await px(12.5), 250); await p.mouse.down(); await p.mouse.move(await px(15), 250, { steps: 4 }); await p.mouse.up(); t.ok(Math.abs((await st()).marks[0] - 15) < 0.15, 'ziehen verschiebt die Marke');
  await tap(15); t.eq((await st()).marks.length, 0, 'nochmals antippen löscht sie');
  // ohne Marke scheitert der Lauf, die Flugbahn bleibt stehen
  await p.click('#knStart'); await until(async () => (await st()).tries === 1, 9000, 'Lauf zu Ende'); const s1 = await st();
  t.ok(s1.phase === 'plan' && s1.end && ['tot', 'münze'].includes(s1.end.why), 'ohne Marke geht es nicht, danach darf man weiter planen (' + s1.end.why + ')'); await wait(200); await t.shot(p, 'gescheitert');
  // Stoppen mitten im Lauf, Leertaste startet
  await p.keyboard.press('Space'); await wait(500); t.eq((await st()).phase, 'lauf', 'Leertaste startet'); await p.click('#knStart'); t.eq((await st()).phase, 'plan', 'Stopp hält an');
  // Pause
  await p.keyboard.press('Escape'); t.ok(await p.evaluate(() => NeonHop.game.paused), 'Pause geht'); await p.click('#resumeBtn');
  // mit Tipp lösen
  await p.click('#knHint'); t.eq((await st()).marks, [size.lsg[0]], 'der Tipp setzt eine richtige Marke'); await p.click('#knStart'); await until(() => p.evaluate(() => !document.getElementById('kopfnuss').classList.contains('hidden')), 15000, 'gelöst');
  t.ok(await p.evaluate(() => NeonHop.more.nuss[NeonKopfnuss.LIST[0].id] === 1 && /Gelöst/.test(document.getElementById('knTitle').textContent) && document.getElementById('knBar').classList.contains('hidden') && NeonHop.game.scene === 'menu' && !Object.keys(NeonHop.save.levels).some((k) => /draft/.test(k))), 'gelöst mit Tipp: gespeichert, ohne Stern'); await t.shot(p, 'geloest');
  // jede Karte mit ihrer Lösung im echten Spiel, Marken von Hand gesetzt
  const bad = [];
  for (let i = 0; i < await p.evaluate(() => NeonKopfnuss.LIST.length); i++) {
    const q = await p.evaluate((k) => { NeonHop.goMenu(); const z = NeonKopfnuss.LIST[k]; NeonKopfnuss.play(z); const G = NeonHop.gfx, w = z.map[0].length, f = Math.min((G.viewW - 24) / (w * 40), (G.viewH - 190) / (10.6 * 40), 1.15); z.lsg.forEach((x) => { const at = ((G.viewW - w * 40 * f) / 2 + x * 40 * f) * G.scale; NeonKopfnuss.live.down(at, 250); NeonKopfnuss.live.up(); }); NeonKopfnuss.live.toggle(); return { id: z.id, n: z.n, set: NeonKopfnuss.live.stand.marks.length }; }, i);
    if (q.set !== q.n) { bad.push(q.id + ': nur ' + q.set + ' Marken gesetzt'); continue; }
    if (i % 9 === 8) { await wait(1500); await t.shot(p, 'karte-' + i); }
    // im Schnelldurchlauf bis zum Ende rechnen
    await p.evaluate(() => { const l = NeonKopfnuss.live; for (let n = 0; n < 6000 && l.stand.phase === 'lauf'; n++) l.simulate(1 / 240); });
    try { await until(() => p.evaluate(() => { const l = NeonKopfnuss.live; return !l || l.stand.phase === 'win' || l.stand.tries > 0; }), 9000, q.id); } catch (e) { bad.push(q.id + ': hängt'); continue; }
    if (await p.evaluate(() => { const l = NeonKopfnuss.live; return !!l && !!l.stand.end; })) bad.push(q.id + ': Lösung scheitert');
  }
  t.eq(bad, [], 'alle Karten gehen im echten Spiel mit ihrer Lösung auf');
  // Kapitel öffnen sich nach vier gelösten Karten
  t.eq(await p.evaluate(() => { NeonHop.goMenu(); const L = NeonKopfnuss.LIST, m = NeonHop.more; Object.keys(m.nuss).forEach((k) => delete m.nuss[k]); const n = () => { NeonKopfnuss.open(); return document.querySelectorAll('.kn-row:not(.shut)').length; }, a = n(); L.filter((q) => q.ch === 0).slice(0, 4).forEach((q) => { m.nuss[q.id] = 2; }); return [a, n(), document.querySelectorAll('.kn-row button i').length]; }), [1, 2, 4], 'vier gelöste Karten öffnen das nächste Kapitel, Sterne für ohne Tipp');
};
