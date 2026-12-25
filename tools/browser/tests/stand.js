// Fortschritt geht nie verloren: zwei Tabs, zwei Geräte über Toki, vorzeitig verlassen, neu laden, veröffentlichen
'use strict';
const { until, wait } = require('../env.js');
module.exports = async (t) => {
  const { env } = t;
  const small = { viewport: { width: 900, height: 520 } };

  // 1. Zwei Tabs desselben Spielers: keiner überschreibt den anderen
  const ctx = await env.device(small), a = await env.open(ctx), b = await env.open(ctx);
  await a.evaluate(() => {
    const S = NeonHop.save; S.levels['erster-sprung'] = { best: 100, practice: 0, attempts: 3, coins: [0, 2], done: true }; S.levels['neon-himmel'] = { best: 60, practice: 0, attempts: 1, coins: [], done: false };
    S.infBest = 321; S.color = 3; NeonHop.stats.jumps = 500; NeonHop.stats.ach['ankommen'] = 1; NeonHop.tasksToday(); NeonHop.stats.today.done = [1]; NeonHop.writeSave(); NeonHop.writeStats();
  });
  await b.evaluate(() => {
    // so tun, als hätte dieser Tab nichts mitbekommen (eingefroren), und trotzdem schreiben
    NeonHop.save.levels = { 'erster-sprung': { best: 40, practice: 70, attempts: 5, coins: [1], done: false }, 'kristallhoehle': { best: 100, practice: 0, attempts: 1, coins: [1], done: true } };
    NeonHop.save.infBest = 50; NeonHop.stats.jumps = 20; NeonHop.stats.ach = {}; NeonHop.stats.today.done = [0]; NeonHop.writeSave(); NeonHop.writeStats();
  });
  await wait(700);     // schrieb b, bevor es vom Stand aus a wusste, ergänzt a das Fehlende von selbst
  const both = await b.evaluate(() => { const s = JSON.parse(localStorage.getItem('neonhop.save.v2')), q = JSON.parse(localStorage.getItem('neonhop.stats.v1')); return [s.levels['erster-sprung'], s.levels['neon-himmel'].best, s.levels['kristallhoehle'].best, s.infBest, q.jumps, q.ach.ankommen, q.today.done]; });
  t.eq([both[0].best, both[0].practice, both[0].done, both[0].coins.slice().sort(), ...both.slice(1)], [100, 70, true, [0, 1, 2], 60, 100, 321, 500, 1, [0, 1]], 'zwei Tabs: Bestwerte, Münzen, Erfolge und Aufgaben beider bleiben');
  // genau gleichzeitig, viele Male: am Ende steht immer alles da, und die Tabs kommen zur Ruhe
  await a.evaluate(() => { window.writes = 0; const s = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (/^neonhop/.test(k)) window.writes++; return s.call(this, k, v); }; });
  for (let i = 0; i < 12; i++) {
    await Promise.all([a, b].map((q, k) => q.evaluate(([n, who]) => { NeonHop.stats.ach['test-' + who + n] = 1; NeonHop.more.stars['s' + who + n] = 1; NeonHop.save.levels['online:t' + who + n] = { best: 50, practice: 0, attempts: 1, coins: [], done: false }; NeonHop.writeSave(); NeonHop.writeStats(); NeonHop.writeMore(); }, [i, k])));
  }
  await wait(1200);
  const calm = await a.evaluate(() => window.writes); await wait(800);
  t.eq(await b.evaluate(() => { const j = (k) => JSON.parse(localStorage.getItem(k)), n = (o, r) => Object.keys(o).filter((k) => r.test(k)).length; return [n(j('neonhop.stats.v1').ach, /^test-/), n(j('neonhop.more.v1').stars, /^s\d/), n(j('neonhop.save.v2').levels, /^online:t\d/)]; }), [24, 24, 24], 'zwölfmal genau gleichzeitig gespeichert: nichts fehlt');
  t.eq(await a.evaluate(() => window.writes), calm, 'danach schreibt kein Tab mehr von selbst');
  await until(() => a.evaluate(() => (NeonHop.save.levels['kristallhoehle'] || {}).best === 100), 4000, 'Tab A erfährt es');
  t.ok(await a.evaluate(() => { NeonHop.save.color = 5; NeonHop.writeSave(); return true; }) && await until(() => b.evaluate(() => NeonHop.save.color === 5), 4000, 'Design im anderen Tab'), 'der andere Tab übernimmt neuen Fortschritt und Design sofort');

  // Entwürfe: beide bauen gleichzeitig, einer löscht
  const make = (p, name) => p.evaluate((n) => { NeonHop.goMenu(); document.getElementById('cmBtn').click(); document.getElementById('cmTabMine').click(); document.getElementById('cmNew').click(); NeonEditor.current.name = n; NeonEditor.current.updated = Date.now(); NeonEditor.saveNow(); return NeonEditor.current.id; }, name);
  const idA = await make(a, 'Von A'), idB = await make(b, 'Von B');
  await wait(300);
  await a.evaluate(() => { NeonEditor.current.name = 'Von A neu'; NeonEditor.current.updated = Date.now(); NeonEditor.saveNow(); });
  const names = () => b.evaluate(() => JSON.parse(localStorage.getItem('neonhop.editor.v1')).drafts.map((d) => d.name).sort());
  t.eq(await names(), ['Von A neu', 'Von B'], 'Entwürfe aus beiden Tabs bleiben');
  await a.evaluate(() => { document.getElementById('edBack').click(); });
  await until(() => a.evaluate(() => document.querySelectorAll('#cmMineList .cm-item').length === 2), 4000, 'beide in der Liste');
  await a.evaluate(() => { const it = [...document.querySelectorAll('#cmMineList .cm-item')].find((x) => /Von A neu/.test(x.textContent)), del = it.querySelector('[aria-label="Löschen"]'); del.click(); del.click(); });
  await wait(300);
  await b.evaluate(() => NeonEditor.saveNow());
  t.eq(await names(), ['Von B'], 'gelöschte Entwürfe kommen nicht aus dem anderen Tab zurück');
  void idA; void idB;

  // 2. Vorzeitig verlassen: was geschafft ist, zählt
  await a.evaluate(() => { NeonHop.goMenu(); NeonHop.startLevel(4, false); NeonHop.game.state.x = NeonHop.game.level.length * 0.6; });
  await a.evaluate(() => { document.getElementById('pauseBtn').click(); document.getElementById('menuBtn').click(); });
  t.eq(await a.evaluate(() => NeonHop.save.levels[LEVELS[4].id].best), 60, 'Level bei 60 % verlassen: der Bestwert bleibt');
  await a.evaluate(() => {
    NeonHop.save.infBest = 0; const st = Engine.step; window.god = true;
    Engine.step = (s, l, h, dt) => { st(s, l, h, dt); if (s.dead && window.god) { s.dead = false; if (s.twin) s.twin.dead = false; s.events = s.events.filter((e) => e !== 'die'); } return s; };
    NeonHop.startInfinity();
  });
  await until(() => a.evaluate(() => NeonHop.game.state.x > 45), 20000, '45 m');
  const left = await a.evaluate(() => { const m = NeonHop.stats.meters, r = NeonHop.stats.runs, x = Math.floor(NeonHop.game.state.x); window.god = false; NeonHop.goMenu(); return { x, best: NeonHop.save.infBest, m: NeonHop.stats.meters - m, runs: NeonHop.stats.runs - r }; });
  t.ok(left.best >= left.x && left.m >= left.x && left.runs === 1, 'Infinity verlassen: Bestwert und Meter zählen (' + JSON.stringify(left) + ')');
  // Seite geschlossen: Bestwert steht im Speicher; Rückkehr aus dem Hintergrund zählt nicht doppelt
  await a.evaluate(() => { NeonHop.save.infBest = 0; window.god = true; NeonHop.startInfinity(); });
  await until(() => a.evaluate(() => NeonHop.game.state.x > 40), 20000, '40 m');
  const twice = await a.evaluate(() => { const r = NeonHop.stats.runs, m = NeonHop.stats.meters; for (let i = 0; i < 3; i++) window.dispatchEvent(new Event('pagehide')); const out = [NeonHop.stats.runs - r, NeonHop.stats.meters - m === Math.floor(NeonHop.game.state.x), JSON.parse(localStorage.getItem('neonhop.save.v2')).infBest >= 40]; window.god = false; NeonHop.goMenu(); return out; });
  t.eq(twice, [1, true, true], 'Seite geschlossen mitten im Lauf: gespeichert und nur einmal gezählt');

  // 3. Editor-Test im Ziel, sofort neu geladen: „geschafft“ bleibt
  await a.evaluate(() => {
    document.getElementById('cmBtn').click(); document.getElementById('cmTabMine').click(); document.getElementById('cmNew').click();
    const d = NeonEditor.current, i = 9; for (let k = 0; k < 6; k++) d.rows[i] = d.rows[i].slice(0, 8 + k * 3) + 'c' + d.rows[i].slice(9 + k * 3);
    d.name = 'Sofort weg'; NeonEditor.saveNow(); document.getElementById('edTest').click();
  });
  await until(() => a.evaluate(() => NeonHop.game.scene === 'win'), 25000, 'Ziel im Test');
  await a.reload(); await a.waitForFunction(() => window.NeonCommunity);
  t.ok(await a.evaluate(() => NeonEditor.isVerified(NeonEditor.drafts.find((d) => d.name === 'Sofort weg'))), 'im Ziel sofort neu geladen: das Level gilt als geschafft');

  // 4. Entwurf weg, Level noch online: lässt sich trotzdem entfernen
  await a.evaluate(async () => { const d = NeonEditor.drafts.find((x) => x.name === 'Sofort weg'); await NeonCommunity.publish(d); });
  await a.evaluate(() => { document.getElementById('cmBtn').click(); document.getElementById('cmTabMine').click(); });
  await a.evaluate(() => { const del = [...document.querySelectorAll('#cmMineList .cm-item')].find((x) => /Sofort weg/.test(x.textContent)).querySelector('[aria-label="Löschen"]'); del.click(); del.click(); });
  await until(() => a.evaluate(() => /kein Entwurf auf diesem Gerät/.test(document.getElementById('cmMineList').textContent)), 6000, 'verwaistes Level wird gezeigt');
  await a.evaluate(() => { const off = document.querySelector('#cmMineList [aria-label="Online entfernen"]'); off.click(); off.click(); });
  await until(async () => (await (await fetch(env.api + '/api/levels')).json()).total === 0, 6000, 'entfernt');
  t.ok(true, 'Online-Level ohne Entwurf wird angezeigt und lässt sich entfernen');

  // 5. Toki: Gerät A bleibt offen, auf B wird weitergespielt, dann zurück zu A
  const da = await env.device(small), A = await env.openToki(da);
  await A.game.evaluate(() => { NeonHop.save.infBest = 100; NeonHop.writeSave(); });
  // erst weiter, wenn genau dieser Stand angekommen ist und nichts mehr nachkommt (sonst überschreibt er unten den neueren)
  await until(() => A.page.evaluate(() => { try { return JSON.parse(JSON.parse(localStorage.getItem('toki-save')).keys['neonhop.save.v2']).infBest === 100; } catch (e) { return false; } }), 15000, 'Stand bei Toki');
  for (let n = -1; ;) { const k = await A.page.evaluate(() => window.log.stores); if (k === n) break; n = k; await wait(2500); }
  await A.page.evaluate(() => { const s = JSON.parse(localStorage.getItem('toki-save')), g = JSON.parse(s.keys['neonhop.save.v2']); g.infBest = 777; s.keys['neonhop.save.v2'] = JSON.stringify(g); s.t = Date.now() + 5000; localStorage.setItem('toki-save', JSON.stringify(s)); });
  await A.game.evaluate(() => { const D = Date, off = 10 * 60000; window.Date = class extends D { constructor(...x) { if (x.length) super(...x); else super(D.now() + off); } static now() { return D.now() + off; } }; window.dispatchEvent(new Event('focus')); }).catch(() => {});
  await until(async () => { const f = A.page.frames().find((x) => x.url().startsWith(env.site)); return f && f.evaluate(() => !!window.NeonCommunity && NeonHop.save.infBest === 777).catch(() => false); }, 10000, 'neuer Stand von Toki');
  t.ok(true, 'nach längerer Pause holt sich das Spiel den neueren Stand von Toki');
};
