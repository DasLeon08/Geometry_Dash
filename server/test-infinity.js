/*
 * Tests für die Infinity-Rangliste:  npm test
 * Läuft mit dem Arbeitsspeicher und mit Postgres (nachgebildet durch pg-mem).
 */
'use strict';
const http = require('http');
const path = require('path');
const { newDb } = require('pg-mem');
const engine = require(path.join(__dirname, '..', 'js', 'engine.js'));
const infinite = require(path.join(__dirname, '..', 'js', 'infinite.js'));
const { MemoryStore, PgStore } = require('./store');
const { createLevelApi } = require('./levels');
const { createInfinityApi } = require('./infinity');

let failed = 0;
function ok(cond, text) {
  console.log((cond ? 'OK     ' : 'FEHLER ') + text);
  if (!cond) failed++;
}
function request(port, method, p, body, headers) {
  return new Promise((resolve, reject) => {
    const data = body === undefined ? null : (typeof body === 'string' ? body : JSON.stringify(body));
    const req = http.request({ host: '127.0.0.1', port, method, path: p, headers: Object.assign({ 'content-type': 'application/json' }, headers || {}) }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        let json = null;
        try { json = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch (e) { json = null; }
        resolve({ status: res.statusCode, json });
      });
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}
/** Zufällige Läufe (fester Zufall) ausprobieren und den weitesten nehmen. */
function bestReplay(seed, tries) {
  let best = { distance: -1 };
  let z = 12345;
  const rnd = () => { z = (z * 1103515245 + 12345) % 2147483648; return z / 2147483648; };
  for (let k = 0; k < tries; k++) {
    const t = [];
    let step = 0;
    while (step < 6000) { step += 20 + Math.floor(rnd() * 120); t.push(step); }
    const rp = { h0: false, t };
    const r = infinite.runReplay(seed, rp, 20000);
    if (r.distance > best.distance) best = { distance: r.distance, replay: rp };
  }
  return best;
}

const KEY_A = 'spieler-schluessel-aaaaaaaa';
const KEY_B = 'spieler-schluessel-bbbbbbbb';

async function suite(label, store) {
  console.log('--- ' + label);
  const api = createLevelApi({
    store, engine, infinite, adminToken: 'admin-geheim-123',
    originAllowed: (o) => o === 'https://toki.example', log: () => {},
  });
  await api.init();
  const srv = http.createServer(async (req, res) => { if (!(await api.handle(req, res))) { res.writeHead(404); res.end(); } });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const port = srv.address().port;
  let ip = 1;
  const fresh = () => ({ 'x-forwarded-for': '10.1.0.' + (ip++) });

  // Lauf holen und ohne Eingabe abgeben
  let r = await request(port, 'POST', '/api/infinity/start', {}, fresh());
  ok(r.status === 200 && /^i1\.[a-z0-9.]+$/.test(r.json.run) && Number.isInteger(r.json.seed) && r.json.v === 1, 'Start ohne Angaben (alte Spielversion) liefert Lauf und Seed für Generator 1');
  const runA = r.json;
  const none = infinite.runReplay(runA.seed, { h0: false, t: [] });
  r = await request(port, 'POST', '/api/infinity/submit', { run: runA.run, replay: { h0: false, t: [] }, name: 'Anna', playerKey: KEY_A, distance: 99999 }, fresh());
  ok(r.status === 200 && r.json.distance === none.distance, 'Server bestimmt die Distanz selbst (' + (r.json && r.json.distance) + ' m, behauptet 99999)');
  ok(r.json.rankDay === 1 && r.json.rankAll === 1, 'erster Eintrag ist Rang 1');
  r = await request(port, 'POST', '/api/infinity/submit', { run: runA.run, replay: { h0: false, t: [] }, name: 'Anna', playerKey: KEY_A }, fresh());
  ok(r.status === 409 && r.json.error === 'run', 'derselbe Lauf zählt nur einmal');
  r = await request(port, 'POST', '/api/infinity/submit', { run: 'abcdefabcdefabcdef', replay: { h0: false, t: [] }, name: 'Anna', playerKey: KEY_A }, fresh());
  ok(r.status === 409, 'unbekannter Lauf wird abgelehnt');

  // Ben läuft weiter
  r = await request(port, 'POST', '/api/infinity/start', {}, fresh());
  const runB = r.json;
  const best = bestReplay(runB.seed, 150);
  r = await request(port, 'POST', '/api/infinity/submit', { run: runB.run, replay: best.replay, name: 'Ben', playerKey: KEY_B }, fresh());
  ok(r.status === 200 && r.json.distance === best.distance, 'Lauf mit Eingaben wird genau nachgespielt (' + best.distance + ' m)');
  const benBetter = best.distance > none.distance;

  r = await request(port, 'GET', '/api/infinity/top?range=all&player=' + KEY_A, undefined, fresh());
  ok(r.status === 200 && r.json.items.length === 2, 'Rangliste hat zwei Einträge');
  if (benBetter) ok(r.json.items[0].name === 'Ben' && r.json.items[1].name === 'Anna' && r.json.items[1].me && !r.json.items[0].me, 'sortiert nach Distanz, eigener Eintrag markiert');
  ok(r.json.me && r.json.me.rank === (benBetter ? 2 : 1), 'eigener Rang wird mitgeliefert');
  ok(!JSON.stringify(r.json).includes(KEY_A) && r.json.items.every((x) => !('player' in x)), 'Schlüssel und Spieler-Kennung werden nicht verraten');
  r = await request(port, 'GET', '/api/infinity/top?range=day', undefined, fresh());
  ok(r.status === 200 && r.json.items.length === 2 && /^\d{4}-\d{2}-\d{2}$/.test(r.json.day), 'Tages-Rangliste');

  // schlechterer Lauf ändert den Bestwert nicht
  r = await request(port, 'POST', '/api/infinity/start', {}, fresh());
  const runB2 = r.json;
  r = await request(port, 'POST', '/api/infinity/submit', { run: runB2.run, replay: { h0: true, t: [1] }, name: 'Benjamin', playerKey: KEY_B }, fresh());
  ok(r.status === 200 && r.json.bestAll === Math.max(best.distance, r.json.distance), 'pro Spieler zählt der beste Lauf');
  r = await request(port, 'GET', '/api/infinity/top?range=all', undefined, fresh());
  ok(r.json.items.some((x) => x.name === 'Benjamin') && r.json.items.length === 2, 'Name wird übernommen, kein zweiter Eintrag');

  // Fehlerfälle
  r = await request(port, 'POST', '/api/infinity/start', {}, fresh());
  const runC = r.json;
  r = await request(port, 'POST', '/api/infinity/submit', { run: runC.run, replay: { h0: false, t: [] }, name: 'fuck', playerKey: KEY_A }, fresh());
  ok(r.status === 400 && r.json.error === 'name', 'Schimpfwort als Name wird abgelehnt');
  r = await request(port, 'POST', '/api/infinity/submit', { run: runC.run, replay: { h0: false, t: [5, 3] }, name: 'Anna', playerKey: KEY_A }, fresh());
  ok(r.status === 400 && r.json.error === 'format', 'ungeordnete Aufnahme wird abgelehnt');
  r = await request(port, 'POST', '/api/infinity/submit', { run: runC.run, replay: { h0: false, t: [] }, name: 'Anna' }, fresh());
  ok(r.status === 400, 'ohne Spieler-Schlüssel abgelehnt');
  const sameIp = { 'x-forwarded-for': '10.9.9.9' };
  const codes = [], many = async (n, key) => { const out = []; for (let i = 0; i < n; i++) out.push((await request(port, 'POST', '/api/infinity/submit', { run: 'ffffffffffffffff0' + (i % 10), replay: { h0: false, t: [] }, name: 'Anna', playerKey: key(i) }, sameIp)).status); return out; };
  codes.push(...await many(21, () => 'viel-spieler-schluessel-aaaa'));
  ok(codes.slice(0, 20).every((c) => c === 409) && codes[20] === 429, 'höchstens 20 Abgaben pro Minute und Spieler');
  ok((await many(3, (i) => 'geschwister-schluessel-000' + i)).every((c) => c === 409), 'andere Spieler im selben WLAN sind davon nicht betroffen');
  ok((await many(70, (i) => 'immer-neuer-schluessel-00' + (100 + i))).slice(-5).every((c) => c === 429), 'mit immer neuen Schlüsseln ist nach 80 pro Adresse Schluss');
  r = await request(port, 'POST', '/api/infinity/start', {}, { origin: 'https://boese.example' });
  ok(r.status === 403, 'fremde Seite wird abgewiesen (CORS)');
  r = await request(port, 'POST', '/api/infinity/start', {}, Object.assign({ origin: 'https://toki.example' }, fresh()));
  ok(r.status === 200, 'Toki darf');

  // Lauf-ID: gefälscht, fremder Spieler
  r = await request(port, 'POST', '/api/infinity/start', { v: 99, player: KEY_B }, fresh());
  const runD = r.json;
  ok(r.json.v === infinite.VERSION && r.json.best === Math.max(best.distance, 0), 'Start kennt den Bestwert des Spielers und gibt die neuste Version');
  const seedPart = runD.run.split('.');
  seedPart[1] = '1';
  r = await request(port, 'POST', '/api/infinity/submit', { run: seedPart.join('.'), replay: { h0: false, t: [] }, name: 'Ben', playerKey: KEY_B }, fresh());
  ok(r.status === 409, 'Lauf mit gefälschtem Seed wird abgelehnt');
  r = await request(port, 'POST', '/api/infinity/submit', { run: runD.run, replay: { h0: false, t: [] }, name: 'Anna', playerKey: KEY_A }, fresh());
  ok(r.status === 409, 'Lauf eines anderen Spielers wird abgelehnt');

  // Name ändern
  r = await request(port, 'POST', '/api/infinity/name', { playerKey: KEY_B, name: '  Ben  2 ' }, fresh());
  ok(r.status === 200 && r.json.name === 'Ben 2', 'Name ändern');
  r = await request(port, 'GET', '/api/infinity/top?range=day', undefined, fresh());
  ok(r.json.items.some((x) => x.name === 'Ben 2') && !r.json.items.some((x) => x.name === 'Benjamin'), 'neuer Name steht in der Rangliste');
  r = await request(port, 'POST', '/api/infinity/name', { playerKey: KEY_B, name: 'fuck' }, fresh());
  ok(r.status === 400 && r.json.error === 'name', 'Schimpfwort beim Umbenennen abgelehnt');
  r = await request(port, 'POST', '/api/infinity/name', { name: 'Ohne' }, fresh());
  ok(r.status === 400, 'Umbenennen ohne Schlüssel abgelehnt');

  // Verwaltung
  r = await request(port, 'GET', '/api/admin/status', undefined, Object.assign({ 'x-admin-token': 'admin-geheim-123' }, fresh()));
  ok(r.status === 200 && r.json.store === store.kind, 'Verwaltung sieht, ob eine Datenbank verbunden ist (' + (r.json && r.json.store) + ')');
  r = await request(port, 'GET', '/api/admin/infinity', undefined, fresh());
  ok(r.status === 403, 'Verwaltung ohne Token gesperrt');
  r = await request(port, 'GET', '/api/admin/infinity', undefined, Object.assign({ 'x-admin-token': 'admin-geheim-123' }, fresh()));
  ok(r.status === 200 && r.json.items.length === 2, 'Verwaltung sieht die Rangliste');
  const del = r.json.items.find((x) => x.name === 'Anna');
  r = await request(port, 'POST', '/api/admin/infinity/' + del.id + '/delete', {}, Object.assign({ 'x-admin-token': 'admin-geheim-123' }, fresh()));
  ok(r.status === 200, 'Verwaltung entfernt einen Eintrag');
  r = await request(port, 'GET', '/api/infinity/top?range=all', undefined, fresh());
  ok(r.json.items.length === 1 && r.json.items[0].name !== 'Anna', 'Eintrag ist weg');

  srv.close();
}

(async () => {
  await suite('Arbeitsspeicher', new MemoryStore());
  const db = newDb();
  const { Pool } = db.adapters.createPg();
  await suite('Postgres (pg-mem)', new PgStore(new Pool()));

  // Läufe verfallen nach 2 Stunden
  let t = Date.parse('2026-12-22T10:00:00Z');
  const HOUR = 60 * 60 * 1000;
  const make = (store, secret) => createInfinityApi({ store, infinite, log: () => {}, now: () => t, secret });
  const none = { h0: false, t: [] };
  {
    const api = make(new MemoryStore(), 'geheim');
    const s = (await api.start()).body;
    t += 3 * HOUR;
    let r = await api.submit({ run: s.run, replay: none, name: 'Zu spät', playerKey: KEY_A });
    ok(r.status === 409, 'abgelaufener Lauf wird abgelehnt');
    r = await api.submit({ run: s.run, replay: none, name: 'Zu spät', playerKey: KEY_A, late: true });
    ok(r.status === 409, 'Nachreichen geht nur mit einem Lauf, der auf den Spieler ausgestellt ist');
  }
  {
    // Server schlief beim Start: das Spiel hat den Seed selbst abgeleitet
    const api = make(new MemoryStore(), 'geheim');
    const run = 'o1.' + Math.floor(t / 1000).toString(36) + '.zufall1234';
    const mine = infinite.runReplay(infinite.seedFor(KEY_A + ':' + run), none);
    let r = await api.submit({ run, replay: none, name: 'Anna', playerKey: KEY_A });
    ok(r.status === 200 && r.body.distance === mine.distance && r.body.rankDay === 1, 'Lauf ohne Server-Start zählt (' + mine.distance + ' m)');
    r = await api.submit({ run, replay: none, name: 'Anna', playerKey: KEY_A });
    ok(r.status === 409, 'auch er zählt nur einmal');
    const theirs = infinite.runReplay(infinite.seedFor(KEY_B + ':' + run), none);
    ok(infinite.seedFor(KEY_B + ':' + run) !== infinite.seedFor(KEY_A + ':' + run), 'für einen anderen Spieler ergibt dieselbe Lauf-ID eine andere Strecke');
    r = await api.submit({ run, replay: none, name: 'Ben', playerKey: KEY_B });
    ok(r.status === 200 && r.body.distance === theirs.distance, 'kopierte Läufe werden auf der eigenen Strecke nachgespielt');
    r = await api.submit({ run: 'o1.' + Math.floor((t + 9 * HOUR) / 1000).toString(36) + '.zufall1234', replay: none, name: 'Anna', playerKey: KEY_A });
    ok(r.status === 409, 'Lauf aus der Zukunft wird abgelehnt');
    r = await api.submit({ run: 'o' + (infinite.VERSION + 1) + '.' + Math.floor(t / 1000).toString(36) + '.zufall1234', replay: none, name: 'Anna', playerKey: KEY_A });
    ok(r.status === 409, 'unbekannte Generator-Version wird abgelehnt');
    r = await api.start({ player: KEY_A });
    ok(r.body.best === mine.distance && r.body.bestDay === mine.distance, 'Start nennt Bestwert insgesamt und heute');
  }
  // Tages-Strecke
  for (const [label, st] of [['Arbeitsspeicher', new MemoryStore()], ['Postgres', new PgStore(new (newDb().adapters.createPg().Pool)())]]) {
    console.log('--- Tages-Strecke (' + label + ')');
    t = Date.parse('2026-12-22T10:00:00Z');
    await st.init();
    const api = make(st, 'geheim');
    let n = 0;
    const id = (day, at) => 't2.' + day + '.' + Math.floor((at || t) / 1000).toString(36) + '.zufall' + String(1000 + n++);
    const seed = infinite.daySeed('2026-12-22');
    ok(seed !== infinite.daySeed('2026-12-23'), 'jeden Tag eine andere Strecke');
    const play = (() => { let best = { distance: -1 }; for (let k = 1; k < 60; k++) { const rp = { h0: false, t: [] }; let s = 60 + k * 3; while (s < 5000) { rp.t.push(s, s + 15); s += 70 + ((k * 37 + s) % 90); } const d = infinite.runReplay(seed, rp, 0, 2).distance; if (d > best.distance) best = { distance: d, rp }; } return best; })();
    let r = await api.submit({ run: id('2026-12-22'), replay: play.rp, name: 'Anna', playerKey: KEY_A });
    ok(r.status === 200 && r.body.distance === play.distance && r.body.rankTag === 1, 'Lauf auf der Tages-Strecke (' + play.distance + ' m)');
    r = await api.submit({ run: id('2026-12-22'), replay: play.rp, name: 'Anna', playerKey: KEY_A });
    ok(r.status === 200, 'beliebig viele Versuche');
    r = await api.submit({ run: id('2026-12-22'), replay: play.rp, name: 'Ben', playerKey: KEY_B });
    ok(r.status === 409, 'kopierter Lauf eines anderen Spielers wird abgelehnt');
    r = await api.submit({ run: id('2026-12-22'), replay: none, name: 'Ben', playerKey: KEY_B });
    ok(r.status === 200 && r.body.rankTag === 2, 'zweiter Spieler auf Rang 2');
    r = await api.top('tag', KEY_B);
    ok(r.body.items.map((x) => x.name).join() === 'Anna,Ben' && r.body.me.rank === 2, 'eigene Rangliste für die Tages-Strecke');
    ok((await api.top('all')).body.items.length === 0 && (await api.top('day')).body.items.length === 0, 'zählt nicht für die normalen Infinity-Listen');
    ok((await api.start({ player: KEY_A })).body.bestTag === play.distance, 'Start nennt den Bestwert der Tages-Strecke');
    // Generator 3 hat eine andere Strecke und darum eine eigene Liste
    r = await api.submit({ run: id('2026-12-22').replace('t2.', 't3.'), replay: none, name: 'Dora', playerKey: 'spieler-schluessel-dddddddd' });
    ok(r.status === 200 && r.body.rankTag === 1 && (await api.top('tag', '', 3)).body.items.map((x) => x.name).join() === 'Dora' && (await api.top('tag', '')).body.items.length === 2, 'jede Generator-Version hat ihre eigene Tagesliste');
    r = await api.submit({ run: id('2026-12-21'), replay: none, name: 'Ben', playerKey: KEY_B });
    ok(r.status === 409, 'Strecke von gestern zählt nicht mehr');
    r = await api.submit({ run: id('2026-12-23'), replay: none, name: 'Ben', playerKey: KEY_B });
    ok(r.status === 409, 'Strecke von morgen zählt noch nicht');
    const before = Date.parse('2026-12-22T23:50:00Z'), late = id('2026-12-22', before);
    t = Date.parse('2026-12-23T00:10:00Z');
    r = await api.submit({ run: late, replay: none, name: 'Cara', playerKey: 'spieler-schluessel-cccccccc' });
    ok(r.status === 200 && r.body.day === '2026-12-22' && r.body.rankTag === 3, 'über Mitternacht gespielt: zählt für den alten Tag');
    ok((await api.top('tag')).body.items.length === 0, 'am neuen Tag beginnt die Liste leer');
  }
  // Server-Neustart: der Lauf bleibt gültig, Bestwert lässt sich nachreichen
  for (const [label, store2] of [['Arbeitsspeicher', () => new MemoryStore()], ['Postgres', () => { const d = newDb(); return new PgStore(new (d.adapters.createPg().Pool)()); }]]) {
    console.log('--- Neustart (' + label + ')');
    t = Date.parse('2026-12-22T10:00:00Z');
    const first = store2(); await first.init();
    let api = make(first, 'geheim');
    const s = (await api.start({ v: 1, player: KEY_A })).body;
    const best = bestReplay(s.seed, 60);
    t += 0.5 * HOUR;
    const second = store2(); await second.init();
    api = make(second, 'geheim');                      // neuer Prozess, leerer Speicher
    let r = await api.submit({ run: s.run, replay: best.replay, name: 'Anna', playerKey: KEY_A });
    ok(r.status === 200 && r.body.distance === best.distance, 'Lauf übersteht einen Neustart des Servers');
    r = await api.submit({ run: s.run, replay: best.replay, name: 'Anna', playerKey: KEY_A });
    ok(r.status === 409, 'zählt danach trotzdem nur einmal');
    t += 5 * HOUR;
    const third = store2(); await third.init();
    api = make(third, 'geheim');
    r = await api.start({ v: 1, player: KEY_A });
    ok(r.body.best === 0, 'nach dem Verlust kennt der Server den Bestwert nicht');
    r = await api.submit({ run: s.run, replay: best.replay, name: 'Anna', playerKey: KEY_A, late: true });
    ok(r.status === 200 && r.body.distance === best.distance && r.body.rankDay === 1 && r.body.rankAll === 1, 'Bestwert nachgereicht (gleicher Tag: auch Tages-Rangliste)');
    r = await api.submit({ run: s.run, replay: best.replay, name: 'Ben', playerKey: KEY_B, late: true });
    ok(r.status === 409, 'ein anderer Spieler kann ihn nicht nachreichen');
    t += 48 * HOUR;
    const fourth = store2(); await fourth.init();
    api = make(fourth, 'geheim');
    r = await api.submit({ run: s.run, replay: best.replay, name: 'Anna', playerKey: KEY_A, late: true });
    ok(r.status === 200 && r.body.rankAll === 1 && r.body.rankDay === null, 'zwei Tage später zählt er nur für die Allzeit-Liste');
    const id = (await api.adminList()).body.items[0].id;
    await api.adminDelete(id);
    r = await api.submit({ run: s.run, replay: best.replay, name: 'Anna', playerKey: KEY_A, late: true });
    ok(r.status === 409, 'von der Verwaltung entfernt: lässt sich nicht wieder nachreichen');
    const other = make(fourth, 'anderes-geheimnis');
    r = await other.submit({ run: s.run, replay: best.replay, name: 'Anna', playerKey: KEY_A, late: true });
    ok(r.status === 409, 'mit anderem Server-Geheimnis ungültig');
  }

  console.log(failed ? failed + ' Test(s) fehlgeschlagen' : 'Alle Infinity-Tests bestanden');
  process.exit(failed ? 1 : 0);
})();
