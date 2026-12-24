// Schule: Anhalten, Vorschau, Führung mit echten Tasten, Fortschritt, Hilfe nach zwei Fehlern
'use strict';
const { until, wait } = require('../env.js');
const { LESSONS, follow } = require('../../../js/school.js');
const E = require('../../../js/engine.js');
module.exports = async (t) => {
  const { env } = t;
  LESSONS.forEach((l) => { const r = follow(E, l); if (!r.s.won || r.bad || r.k !== l.cues.length) t.ok(false, 'Lektion ' + l.name + ' geht mit den Tipps nicht auf'); });
  const collect = require('fs').readFileSync(require('path').join(__dirname, '../../../js/collect.js'), 'utf8');
  t.ok(/a\('schule', 'Schulabschluss', '[^']*', 15,/.test(collect) && LESSONS.length >= 15, 'Erfolg verlangt weiterhin 15 Lektionen, auch wenn es mehr gibt (' + LESSONS.length + ')');

  // ganze Lektionen geführt spielen: nur auf das hören, was das Spiel verlangt
  const run = async (id, touch) => {
    const p = await env.open(await env.device({ viewport: { width: 844, height: 390 }, hasTouch: !!touch, isMobile: !!touch }));
    const i = LESSONS.findIndex((l) => l.id === id);
    const res = await p.evaluate(async ([k]) => {
      const L = NeonSchool.LESSONS[k];
      L.stop = 99;                                                      // alles geführt
      NeonSchool.play(k);
      const key = (type) => window.dispatchEvent(new KeyboardEvent(type, { code: 'Space', key: ' ', bubbles: true }));
      const seen = new Set(), t0 = performance.now();
      let down = false, deaths = 0, was = false;
      while (NeonHop.game.scene !== 'menu' && performance.now() - t0 < 70000) {
        await new Promise((r) => requestAnimationFrame(r));
        const g = NeonHop.game, w = g.mod && g.mod.waiting;
        if (g.state && g.state.dead && !was) deaths++;
        was = !!(g.state && g.state.dead);
        if (!w) { if (down && !/halten/i.test(down)) { key('keyup'); down = false; } continue; }
        seen.add(w.text || 'Text');
        if (w.say || w.press) { if (down) key('keyup'); key('keydown'); down = w.text || 'Text'; } else if (down) { key('keyup'); down = false; }
      }
      return { deaths, seen: [...seen].sort(), done: !!NeonHop.more.school[L.id], secs: Math.round((performance.now() - t0) / 1000), open: !document.getElementById('school').classList.contains('hidden') };
    }, [i]);
    t.ok(res.done && res.deaths === 0 && res.open, LESSONS[i].name + ': geführt ins Ziel, ' + res.secs + ' s, verlangt: ' + res.seen.join(', ') + (res.deaths ? ', Tode: ' + res.deaths : ''));
    return p;
  };
  const pages = await Promise.all([run('springen'), run('rakete', true), run('roboter'), run('sprint')]);

  // Fortschritt bleibt nach dem Neuladen, unbekannte Felder einer neueren Version auch
  const p = pages[0];
  await t.shot(p, 'fenster');
  await p.evaluate(() => { const m = JSON.parse(localStorage.getItem('neonhop.more.v1')); m.zukunft = { a: [1, 2] }; localStorage.setItem('neonhop.more.v1', JSON.stringify(m)); });
  await p.reload();
  await p.waitForFunction(() => window.NeonSchool);
  await p.evaluate(() => { NeonHop.more.school.bloecke = 1; NeonHop.writeMore(); });
  t.eq(await p.evaluate(() => { const m = JSON.parse(localStorage.getItem('neonhop.more.v1')); return [Object.keys(m.school).sort(), m.zukunft]; }), [['bloecke', 'springen'], { a: [1, 2] }], 'Fortschritt bleibt, unbekannte Felder werden nicht gelöscht');
  t.ok(await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('neonhop.save.v2')); return !Object.keys(s.levels).some((k) => /schule/.test(k)); }), 'Lektionen stehen nicht im Spielstand der Level');
  t.ok(await p.evaluate(() => document.getElementById('schoolHint').classList.contains('hidden')), 'Hinweis „Neu hier?“ verschwindet nach der ersten Lektion');

  // ohne Führung zweimal an derselben Stelle scheitern: dort hilft das Spiel wieder
  await p.evaluate(() => { const l = NeonSchool.LESSONS[0]; l.stop = 0; l.say = []; NeonSchool.play(0); });
  await until(() => p.evaluate(() => NeonHop.game.mod.waiting && NeonHop.game.mod.waiting.cue === 0), 30000, 'Hilfe nach zwei Fehlern');
  await wait(300);
  await t.shot(p, 'hilfe');
  t.ok(await p.evaluate(() => NeonHop.game.attempts >= 3 && NeonHop.stats.deaths === 0), 'zweimal gescheitert: das Spiel hält an und zeigt es nochmals; zählt nicht als Tod');
  await p.keyboard.press('Space');
  await until(() => p.evaluate(() => !NeonHop.game.mod.waiting && NeonHop.game.state.x > 27), 5000, 'geführter Sprung');
  await p.keyboard.press('Escape');
  await wait(200);
  await t.shot(p, 'pause');
  await p.click('#menuBtn');
  t.ok(await p.evaluate(() => NeonHop.game.scene === 'menu' && !NeonHop.game.mod && !document.getElementById('school').classList.contains('hidden')), 'aus der Pause zurück ins Schulfenster');
  // danach ganz normales Level: keine Reste der Schule
  await p.click('#scClose');
  await p.evaluate(() => NeonHop.startLevel(0, true));
  t.ok(await p.evaluate(() => !NeonHop.game.mod && !document.getElementById('practiceBar').classList.contains('hidden')), 'normale Übung unverändert');
};
