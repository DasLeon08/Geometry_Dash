/*
 * Neon Hop – Infinity-Rangliste.
 *
 *   POST /api/infinity/start    { v?, player?, mode? }  -> { run, seed, v, best, bestDay, bestTag }   neuer Lauf, Seed vom Server
 *   POST /api/infinity/submit   { run, replay, name, playerKey, late? }
 *                               -> { distance, rankDay, rankAll, bestDay, bestAll }
 *   POST /api/infinity/name     { playerKey, name }      Namen in der Rangliste ändern
 *   GET  /api/infinity/top?range=day|all|tag&player=<Schlüssel>   Top 50 (+ eigener Rang)
 *   GET  /api/admin/infinity                  Top 100 insgesamt (Kopfzeile x-admin-token)
 *   POST /api/admin/infinity/:player/delete   Spieler aus der Rangliste entfernen
 *
 * Der Server vergibt den Seed, spielt den Lauf mit js/infinite.js nach und bestimmt
 * die Distanz selbst. Jeder vergebene Lauf zählt nur einmal und verfällt nach 2 Stunden.
 *
 * Die Lauf-ID trägt alles Nötige in sich (Version, Seed, Zeit, Spieler) und ist vom Server
 * signiert. Darum bleibt ein Lauf gültig, auch wenn der Server zwischendurch neu startet
 * (kostenlose Hoster legen ihn schlafen).
 *
 * Schläft der Server noch, startet das Spiel ohne ihn: Lauf-ID "o<Version>.<Sekunde>.<Zufall>",
 * der Seed ergibt sich aus Spieler-Schlüssel und Lauf-ID (Infinite.seedFor).
 *
 * Tages-Strecke: Lauf-ID "t<Version>.<Tag>.<Sekunde>.<Zufall>", Seed = Infinite.daySeed(Tag), für alle
 * gleich, beliebig viele Versuche, eigene Rangliste pro Tag (in infinity_day unter
 * "T<Tag>", ab Generator 3 "T<Tag>.<Version>": verschiedene Versionen haben verschiedene Strecken).
 *
 * Nachreichen (late): Kennt der Server den Bestwert eines Spielers nicht mehr (z.B. Neustart
 * ohne Datenbank), schickt das Spiel den besten Lauf nochmal. Er wird genauso nachgespielt und
 * zählt für den Tag, an dem er begonnen wurde. Das geht nur mit Läufen, die auf den Spieler
 * ausgestellt sind.
 * Begrenzung (in levels.js): pro Spieler 20 Abgaben pro Minute und 800 pro Tag, pro Adresse mehr.
 * now in der Antwort auf start: Uhrzeit des Servers, damit eine falsch gestellte Uhr nicht stört.
 */
'use strict';

const crypto = require('crypto');
const { cleanText, isBlocked } = require('./filter');

const RUN_TTL = 2 * 60 * 60 * 1000;
const AHEAD = 15 * 60 * 1000;   // so weit darf die Uhr eines Geräts vorgehen
const LATE_TTL = 120 * 24 * 60 * 60 * 1000;   // so lange lässt sich ein Bestwert nachreichen
const MAX_TOGGLES = 20000;
const MAX_STEPS = 240 * 60 * 30;   // höchstens 30 Minuten Lauf
const STEPS_PER_SLICE = 6000;      // so viele Schritte am Stück nachspielen, dann kommen andere dran
const TOP = 50;

const MESSAGES = {
  run: 'Dieser Lauf ist abgelaufen oder wurde schon eingetragen.',
  name: 'Dieser Name ist nicht erlaubt. Bitte wähle einen anderen.',
};

function hash(text) { return crypto.createHash('sha256').update(String(text)).digest('hex'); }
function validKey(k) { return typeof k === 'string' && /^[A-Za-z0-9_-]{16,64}$/.test(k); }
/** Tag in UTC, z.B. "2026-11-26" (die Tages-Rangliste beginnt um Mitternacht UTC neu). */
function dayOf(ms) { return new Date(ms).toISOString().slice(0, 10); }

function createInfinityApi({ store, infinite, log, now, secret }) {
  const clock = now || (() => Date.now());
  // ohne festes Geheimnis (lokal) gelten Läufe nur bis zum Neustart
  const signKey = crypto.createHash('sha256').update('neonhop-lauf:' + (secret || crypto.randomBytes(24).toString('hex'))).digest();
  const used = new Map();   // schon eingetragene Läufe -> verfällt um
  const dayRuns = new Map();   // Tages-Strecke: Tag|Eingaben -> Spieler
  setInterval(() => { const t = clock(), old = dayOf(t - 36 * 60 * 60 * 1000); for (const k of dayRuns.keys()) if (k.slice(0, 10) <= old) dayRuns.delete(k); for (const [k, v] of used) if (v < t) used.delete(k); }, 10 * 60 * 1000).unref();

  const sign = (text) => crypto.createHmac('sha256', signKey).update(text).digest('hex').slice(0, 32);
  const playerId = (key) => hash('infinity:' + key);

  const tagKey = (day, v) => 'T' + day + (v >= 3 ? '.' + v : '');

  /** Lauf-ID: Version.Seed.Sekunde.Zufall.Spieler.Unterschrift */
  function issue(v, seed, player) {
    const body = ['i' + v, seed.toString(36), Math.floor(clock() / 1000).toString(36), crypto.randomBytes(5).toString('hex'),
      player ? player.slice(0, 16) : '0'].join('.');
    return body + '.' + sign(body);
  }
  function read(run, playerKey) {
    if (typeof run !== 'string' || run.length > 120) return null;
    const tag = /^t(\d{1,2})\.(\d{4}-\d{2}-\d{2})\.([a-z0-9]{1,8})\.[a-z0-9]{8,16}$/.exec(run);
    if (tag) {
      const v = Number(tag[1]), at = parseInt(tag[3], 36) * 1000;
      if (v < 1 || v > infinite.VERSION) return null;
      return { v, seed: infinite.daySeed(tag[2]), at, day: tag[2], player: playerId(playerKey).slice(0, 16) };
    }
    const own = /^o(\d{1,2})\.([a-z0-9]{1,8})\.[a-z0-9]{8,16}$/.exec(run);
    if (own) {
      const v = Number(own[1]);
      if (v < 1 || v > infinite.VERSION) return null;
      return { v, seed: infinite.seedFor(playerKey + ':' + run), at: parseInt(own[2], 36) * 1000, player: playerId(playerKey).slice(0, 16) };
    }
    const m = /^(i(\d{1,2})\.([a-z0-9]{1,7})\.([a-z0-9]{1,8})\.[a-f0-9]{10}\.([a-f0-9]{16}|0))\.([a-f0-9]{32})$/.exec(run);
    if (!m) return null;
    const want = Buffer.from(sign(m[1])), got = Buffer.from(m[6]);
    if (!crypto.timingSafeEqual(want, got)) return null;
    return { v: Number(m[2]), seed: parseInt(m[3], 36) >>> 0, at: parseInt(m[4], 36) * 1000, player: m[5] === '0' ? null : m[5] };
  }

  async function start(b) {
    b = b && typeof b === 'object' ? b : {};
    // alte Spielversionen schicken keine Version: sie kennen nur den ersten Generator
    const v = Math.max(1, Math.min(infinite.VERSION || 1, typeof b.v === 'number' ? Math.floor(b.v) || 1 : 1));
    const player = validKey(b.player) ? playerId(b.player) : null;
    const seed = crypto.randomBytes(4).readUInt32BE(0);
    const day = dayOf(clock());
    const [all, today, tag] = player ? await Promise.all([store.infRank('all', '', player), store.infRank('day', day, player), store.infRank('day', tagKey(day, v), player)]) : [null, null, null];
    return { status: 200, body: { run: issue(v, seed, player), seed, v, now: clock(), best: all ? all.distance : 0, bestDay: today ? today.distance : 0, bestTag: tag ? tag.distance : 0 } };
  }

  /** Lauf nachspielen, in Häppchen: so ruckeln Mehrspieler-Rennen auf dem kleinen Server nicht. */
  async function replay(run, rp) {
    const player = infinite.replayer(run.seed, { h0: rp.h0 === true, t: rp.t }, MAX_STEPS, run.v);
    while (!player.advance(STEPS_PER_SLICE)) await new Promise((r) => setImmediate(r));
    return player.result;
  }

  async function submit(b) {
    if (!b || typeof b !== 'object') return { status: 400, error: 'format' };
    const rp = b.replay;
    if (typeof b.run !== 'string' || !validKey(b.playerKey) || !rp || typeof rp !== 'object' || !Array.isArray(rp.t) || rp.t.length > MAX_TOGGLES) {
      return { status: 400, error: 'format' };
    }
    for (let i = 0; i < rp.t.length; i++) {
      if (!Number.isInteger(rp.t[i]) || rp.t[i] < 0 || rp.t[i] > MAX_STEPS || (i && rp.t[i] <= rp.t[i - 1])) return { status: 400, error: 'format' };
    }
    const name = cleanText(b.name, 16) || 'Spieler';
    if (isBlocked(name)) return { status: 400, error: 'name', message: MESSAGES.name };
    const run = read(b.run, b.playerKey);
    const player = playerId(b.playerKey);
    const useKey = player.slice(0, 16) + '|' + b.run;
    const t = clock();
    const late = b.late === true;
    const age = run ? t - run.at : Infinity;
    const wrongPlayer = run && run.player && run.player !== player.slice(0, 16);
    if (!run || wrongPlayer || age < -AHEAD || (late ? !run.player || age > LATE_TTL : age > RUN_TTL || used.has(run.player ? useKey : b.run))) {
      return { status: 409, error: 'run', message: MESSAGES.run };
    }
    // aus der Rangliste entfernte Spieler können ihren alten Lauf nicht wieder nachreichen
    if (late && (await store.infRemovedAt(player)) >= run.at) return { status: 409, error: 'run', message: MESSAGES.run };
    const today = dayOf(t);
    if (run.day) {
      // Tages-Strecke: heute, oder kurz nach Mitternacht noch ein Lauf von gestern
      if (dayOf(run.at) !== run.day || (run.day !== today && t - Date.parse(today + 'T00:00:00Z') > RUN_TTL)) return { status: 409, error: 'run', message: MESSAGES.run };
      // die Strecke ist für alle gleich: denselben Lauf darf nur einer eintragen
      const same = run.day + '|' + run.v + hash(rp.t.join());
      if (rp.t.length > 12 && dayRuns.has(same) && dayRuns.get(same) !== player) return { status: 409, error: 'run', message: MESSAGES.run };
      if (rp.t.length > 12) dayRuns.set(same, player);
      used.set(useKey, run.at + RUN_TTL);
      const { distance } = await replay(run, rp);
      await store.infSave({ player, name, distance, day: tagKey(run.day, run.v), at: late ? run.at : t, best: false });
      const rank = await store.infRank('day', tagKey(run.day, run.v), player);
      log('Tages-Strecke ' + run.day + ': ' + name + ' ' + distance + ' m' + (late ? ' (nachgereicht)' : ''));
      return { status: 200, body: { distance, day: run.day, rankTag: rank ? rank.rank : null, bestTag: rank ? rank.distance : distance } };
    }
    used.set(run.player ? useKey : b.run, run.at + RUN_TTL);
    const { distance } = await replay(run, rp);
    const day = late ? dayOf(run.at) : today;
    await store.infSave({ player, name, distance, day: day === today ? day : null, at: late ? run.at : t });
    const [rd, ra] = await Promise.all([store.infRank('day', today, player), store.infRank('all', '', player)]);
    log('Infinity: ' + name + ' ' + distance + ' m' + (late ? ' (nachgereicht)' : ''));
    return { status: 200, body: { distance, rankDay: rd ? rd.rank : null, rankAll: ra ? ra.rank : null, bestDay: rd ? rd.distance : distance, bestAll: ra ? ra.distance : distance } };
  }

  async function rename(b) {
    if (!b || typeof b !== 'object' || !validKey(b.playerKey)) return { status: 400, error: 'format' };
    const name = cleanText(b.name, 16);
    if (!name || isBlocked(name)) return { status: 400, error: 'name', message: MESSAGES.name };
    await store.infRename(playerId(b.playerKey), name);
    return { status: 200, body: { ok: true, name } };
  }

  async function top(range, playerKey, version) {
    range = range === 'day' || range === 'tag' ? range : 'all';
    const day = dayOf(clock());
    const me = validKey(playerKey) ? playerId(playerKey) : null;
    const list = range === 'all' ? 'all' : 'day', key = range === 'tag' ? tagKey(day, Number(version) || 2) : day;
    const rows = await store.infTop(list, key, TOP);
    const items = rows.map((r, i) => ({ rank: i + 1, name: r.name, distance: r.distance, me: r.player === me }));
    const mine = me ? await store.infRank(list, key, me) : null;
    return { status: 200, body: { range, day, items, me: mine } };
  }

  async function adminList() {
    const rows = await store.infTop('all', dayOf(clock()), 100);
    return { status: 200, body: { items: rows.map((r, i) => ({ rank: i + 1, id: r.player.slice(0, 24), name: r.name, distance: r.distance, created: r.created_at })) } };
  }
  async function adminDelete(idPrefix) {
    const rows = await store.infTop('all', dayOf(clock()), 1000);
    const hit = rows.find((r) => r.player.slice(0, 24) === idPrefix);
    if (!hit) return { status: 404, error: 'notfound' };
    await store.infRemove(hit.player, clock());
    log('Verwaltung: Infinity-Eintrag entfernt (' + hit.name + ')');
    return { status: 200, body: { ok: true } };
  }

  return { start, submit, rename, top, adminList, adminDelete, read };
}

module.exports = { createInfinityApi, MESSAGES };
