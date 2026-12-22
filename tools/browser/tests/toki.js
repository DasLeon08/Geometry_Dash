// Anbindung an Toki: Spielstand, Punkte, Name, Einladung, Raumcode
'use strict';
const { until, wait } = require('../env.js');
module.exports = async (t) => {
  const { env } = t;
  const best = (f) => f.evaluate(() => NeonHop.save.infBest);

  // 1. Neues Gerät ohne Stand: Fortschritt landet bei Toki
  const a = await env.device();
  const A = await env.openToki(a, { name: 'Mira' });
  await until(() => A.game.evaluate(() => NeonHop.save.name === 'Mira'), 3000, 'Name von Toki');
  t.ok(true, 'Name kommt von Toki');
  t.ok(await A.page.evaluate(() => log.host === true), 'Spiel meldet, dass Toki Räume öffnen darf');
  await A.game.evaluate(() => { NeonHop.save.levels['erster-sprung'] = { best: 77, practice: 5, attempts: 3, coins: [1], done: false }; NeonHop.writeSave(); });
  await until(() => A.page.evaluate(() => log.stores > 0 && (localStorage.getItem('toki-save') || '').includes('77')), 4000, 'Stand bei Toki');
  t.ok(true, 'Fortschritt wird bei Toki gesichert');
  const saved = await A.page.evaluate(() => localStorage.getItem('toki-save'));

  // 2. Neu laden: Stand bleibt
  await A.page.reload();
  const g2 = await until(() => A.page.frames().find((f) => f.url().startsWith(env.site)), 4000);
  await until(() => g2.evaluate(() => !!window.NeonCommunity).catch(() => false), 6000);
  await wait(800);
  t.eq(await g2.evaluate(() => (NeonHop.save.levels['erster-sprung'] || {}).best), 77, 'Fortschritt bleibt nach dem Neuladen');

  // 3. Anderes Gerät: Stand kommt von Toki
  const b = await env.device();
  await b.addInitScript('if (location.origin === "' + env.toki.replace(/\/$/, '') + '" && !localStorage.getItem("toki-save")) localStorage.setItem("toki-save", ' + JSON.stringify(saved) + ');');
  const B = await env.openToki(b);
  await until(() => B.game.evaluate(() => (NeonHop.save.levels['erster-sprung'] || {}).best === 77).catch(() => false), 6000, 'Stand auf dem zweiten Gerät');
  t.ok(true, 'Fortschritt folgt auf ein anderes Gerät');

  // 4. Alter Spielstand v1 (alte Version schreibt weiter): neuer Stand bleibt
  await B.game.evaluate(() => localStorage.setItem('neonhop.save.v1', JSON.stringify({ levels: {}, name: 'Alt' })));
  await wait(600);
  await B.page.reload();
  const b2 = await until(() => B.page.frames().find((f) => f.url().startsWith(env.site)), 4000);
  await until(() => b2.evaluate(() => !!window.NeonCommunity).catch(() => false), 6000);
  await wait(500);
  t.eq(await b2.evaluate(() => (NeonHop.save.levels['erster-sprung'] || {}).best), 77, 'alter Spielstand löscht den neuen nicht');

  // 5. Erster Infinity-Lauf auf einem neuen Gerät: Bestwert und Punkte
  const c = await env.device();
  const Cc = await env.openToki(c);
  t.eq(await best(Cc.game), 0, 'neuer Spielstand beginnt mit Bestwert 0');
  await Cc.game.evaluate(() => NeonHop.startInfinity());
  // ohne Tippen spätestens nach 100 m vorbei; auf einem ausgelasteten Rechner läuft das Spiel langsamer
  await Cc.game.waitForFunction(() => !document.getElementById('infResult').classList.contains('hidden'), null, { timeout: 60000 }).catch(async (e) => {
    const at = await Cc.game.evaluate(() => { const g = NeonHop.game, s = g.state; return JSON.stringify({ scene: g.scene, paused: g.paused, x: s && Math.round(s.x), dead: s && s.dead, focus: document.hasFocus(), seed: g.infinite && g.infinite.seed }); });
    throw new Error('Infinity-Lauf endet nicht: ' + at + ' (' + e.message + ')');
  });
  const dist = await best(Cc.game);
  t.ok(dist > 10, 'erster Infinity-Bestwert wird gespeichert (' + dist + ' m)');
  await until(() => Cc.page.evaluate(() => log.score.length > 0), 3000, 'Punkte an Toki');
  t.eq(await Cc.page.evaluate(() => log.score[log.score.length - 1]), dist, 'Bestwert geht an die Toki-Bestenliste');
  t.ok(!/NaN|undefined/.test(await Cc.game.evaluate(() => document.getElementById('infResult').textContent)), 'Ergebnis-Fenster ohne NaN/undefined');

  // 6. Einladung über Toki, während ein Fenster offen ist
  await Cc.game.evaluate(() => { NeonHop.goMenu(); document.getElementById('designBtn').click(); });
  await Cc.page.evaluate(() => post('host'));
  const code = await until(() => Cc.page.evaluate(() => log.room.filter(Boolean).pop()), 8000, 'Raumcode an Toki');
  t.ok(/^[A-Z0-9]{5}$/.test(code), 'Einladung öffnet einen Raum und meldet den Code (' + code + ')');
  t.ok(await Cc.game.evaluate(() => ['designs', 'board', 'community', 'infResult'].every((id) => document.getElementById(id).classList.contains('hidden'))), 'andere Fenster sind dabei geschlossen');
  // 7. Freund kommt mit ?room=CODE dazu
  const d = await env.device();
  const D = await env.openToki(d, { query: '?room=' + code, name: 'Freund' });
  await until(() => D.game.evaluate(() => NeonHop.mp.inRoom && NeonHop.mp.players.length === 2), 8000, 'Freund im Raum');
  t.ok(await Cc.game.evaluate(() => NeonHop.mp.players.some((p) => p.name === 'Freund')), 'Freund kommt über den Einladungslink in den Raum');
  await D.game.evaluate(() => document.getElementById('mpLeave').click());
  await until(() => D.page.evaluate(() => log.room[log.room.length - 1] === null), 3000, 'Raum verlassen gemeldet');
  t.ok(true, 'Verlassen des Raums wird Toki gemeldet');
};
