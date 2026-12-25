// Zufalls-Tour: Abschnitte, Karten, Belohnungen, Herzen, Boss, Ergebnis
'use strict';
const { until, wait } = require('../env.js');
module.exports = async (t) => {
  const { env } = t;
  const p = await env.open(await env.device({ viewport: { width: 1280, height: 720 } }));
  await p.click('#hallBtn'); await p.click('#hall-tour'); await p.click('#toAgain');
  await until(() => p.evaluate(() => document.querySelectorAll('#toCards .to-card').length === 3), 9000, 'Karten');
  // viele zufällige Abschnitte nachrechnen: alle gehen auf, Länge vernünftig
  t.eq(await p.evaluate(() => {
    const E = Engine, bad = [], none = [];
    let n = 0;
    LEVELS.forEach((d, i) => {
      let got = 0;
      for (const sec of [9, 13, 17]) for (const boss of [false, true]) {
        const q = NeonTour.section(i, sec, boss && (d.extras || []).some((e) => e.t === 'boss'));
        if (!q) continue;
        got++; n++;
        const rep = NeonWatch.wayOf(d).rep, level = NeonTour.calm(i).level, s = E.cloneState(q.from), dur = (q.x1 - q.x0) / E.C.SPEED;
        let step = Math.round(s.time / E.C.DT), k = 0, held = rep.h0;
        for (; !s.dead && !s.won && s.x < q.x1; step++) { while (k < rep.t.length && rep.t[k] <= step) { held = !held; k++; } E.step(s, level, held, E.C.DT); s.events.length = 0; }
        if (s.dead || dur < 4 || dur > 31 || q.from.mode !== 'cube' || q.from.twin) bad.push(d.name + ' ' + Math.round(q.x0) + '–' + Math.round(q.x1) + (s.dead ? ' tot' : ' ' + dur.toFixed(1) + ' s'));
      }
      if (!got) none.push(d.name);
    });
    return [bad, none.length < 12, n > 600];
  }), [[], true, true], 'über 600 Abschnitte nachgerechnet: alle schaffbar');
  t.ok(await p.evaluate(() => { const q = [...document.querySelectorAll('#toCards .to-card')].map((b) => b.dataset.perk); return new Set(q).size === 3 && ['herz', 'schatz', 'engel'].includes(q[2]); }), 'drei verschiedene Belohnungen, die schwere Karte lohnt sich');
  await t.shot(p, 'karten');
  // Abschnitt mit der Lösung im Zeitraffer spielen
  const play = async (n) => {
    await p.locator('#toCards .to-card').nth(n).click();
    await p.evaluate(() => { const g = NeonHop.game, r = NeonWatch.wayOf(g.level.def).rep; Object.defineProperty(g.mod, 'rate', { value: 4 }); g.auto = { h0: r.h0, t: r.t, step: 0, k: 0, held: r.h0 }; });
  };
  const ready = (r) => until(() => p.evaluate((q) => !document.getElementById('tour').classList.contains('hidden') && NeonTour.run && NeonTour.run.round === q, r), 40000, 'Runde ' + r);
  const perk = await p.locator('#toCards .to-card').nth(2).getAttribute('data-perk'), before = await p.evaluate(() => NeonHop.wallet().left);
  await play(2); await ready(2);
  t.ok(await p.evaluate(([k, w]) => { const T = NeonTour.run; return T.done === 1 && (k === 'herz' ? T.hearts === 4 : k === 'engel' ? T.engel === 1 : T.gold === 5 && NeonHop.wallet().left === w + 5) && NeonHop.more.tour.best === 1; }, [perk, before]), 'erster Abschnitt geschafft, Belohnung erhalten (' + perk + ')');
  await t.shot(p, 'runde2');
  // sterben: Schutzengel zuerst, dann Herzen; derselbe Abschnitt von vorne
  // Herzen mitschreiben statt nachschauen: Ohne Eingaben stirbt die Figur auf einem langsamen Rechner öfter, als der Test hinsieht
  await p.evaluate(() => { const r = NeonTour.run; let v = 2; r.engel = 1; window.heartLog = []; Object.defineProperty(r, 'hearts', { configurable: true, get: () => v, set(n) { window.heartLog.push(n); v = Math.max(2, n); } }); });
  await p.keyboard.press('Digit1');
  await until(() => p.evaluate(() => NeonHop.game.mod && NeonHop.game.mod.state === 'lauf'), 9000, 'läuft');
  const x0 = await p.evaluate(() => NeonHop.game.mod.tour.x0);
  t.ok(await p.evaluate(() => Math.abs(NeonHop.game.state.x - NeonHop.game.mod.tour.x0) < 12 && NeonHop.game.state.x > 11), 'Taste 1 wählt die erste Karte, der Lauf beginnt mitten im Level');
  await until(() => p.evaluate(() => NeonHop.game.state.dead), 20000, 'gestorben');
  t.eq(await p.evaluate(() => [NeonTour.run.engel, NeonTour.run.hearts]), [0, 2], 'der Schutzengel fängt den ersten Sturz ab');
  await until(() => p.evaluate(() => NeonHop.game.mod.state === 'lauf' && !NeonHop.game.state.dead), 9000, 'nochmals');
  t.ok(await p.evaluate((x) => NeonHop.game.mod.tour.x0 === x && NeonHop.game.state.x < x + 12, x0), 'derselbe Abschnitt beginnt von vorne');
  await until(() => p.evaluate(() => window.heartLog.length > 0), 20000, 'Herz verloren');
  t.eq(await p.evaluate(() => window.heartLog[0]), 1, 'dann kostet es ein Herz');
  // Boss-Runde
  await until(() => p.evaluate(() => NeonHop.game.mod.state === 'lauf' && !NeonHop.game.state.dead), 9000, 'nochmals');
  await p.evaluate(() => { NeonTour.run.round = 4; NeonHop.save.levels[LEVELS.find((d) => d.world === 9).id] = { best: 100, practice: 0, attempts: 1, coins: [], done: true }; NeonHop.game.state.x = NeonHop.game.mod.tour.x1; });
  await ready(5);
  t.ok(await p.evaluate(() => /Boss/.test(document.getElementById('toTitle').textContent)), 'jede fünfte Runde ist ein Boss');
  const g0 = await p.evaluate(() => NeonHop.more.tour.gold);
  await play(1);
  await until(() => p.evaluate(() => NeonHop.game.mod.state === 'lauf' && NeonHop.bossNear()), 20000, 'Boss');
  await t.shot(p, 'boss');
  await ready(6);
  t.ok(await p.evaluate((g) => NeonHop.more.tour.gold >= g + 3, g0), 'Boss überstanden: drei Münzen dazu');
  // Ende: letztes Herz weg
  await p.evaluate(() => { Object.defineProperty(NeonTour.run, 'hearts', { configurable: true, writable: true, value: 1 }); NeonTour.run.engel = 0; });
  await p.locator('#toCards .to-card').nth(0).click();
  await until(() => p.evaluate(() => NeonHop.game.state.dead), 20000, 'gestorben');
  await until(() => p.evaluate(() => /3 Abschnitte geschafft/.test(document.getElementById('toTitle').textContent) && NeonHop.game.scene === 'menu'), 9000, 'Ergebnis');
  await wait(300);
  t.eq(await p.evaluate(() => [NeonHop.more.tour.best, NeonHop.more.tour.runs, NeonTour.run, NeonHop.game.mod, GameAudio.isMenuSong(), Object.keys(NeonHop.save.levels).filter((k) => NeonHop.save.levels[k].attempts > 1).length]), [3, 1, null, null, true, 0], 'Ergebnis gespeichert, Level-Fortschritt unberührt, Menü-Musik läuft');
  await t.shot(p, 'ende');
  // Abbrechen über die Pause
  await p.click('#toAgain'); await until(() => p.evaluate(() => document.querySelectorAll('#toCards .to-card').length === 3), 9000, 'Karten');
  await p.locator('#toCards .to-card').nth(0).click(); await wait(1500);
  await p.keyboard.press('Escape'); await wait(200);
  t.ok(await p.evaluate(() => /Zufalls-Tour · Runde 1/.test(document.getElementById('pauseAttempt').textContent)), 'Pause zeigt die Runde');
  await p.click('#menuBtn'); await wait(300);
  t.eq(await p.evaluate(() => [NeonHop.game.scene, NeonHop.game.mod, document.getElementById('tour').classList.contains('hidden')]), ['menu', null, true], 'Abbrechen führt ins Menü');
};
