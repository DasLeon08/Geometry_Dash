/*
 * Umgebung für die Browser-Tests: Spielseite (statisch), echter Spielserver (server/server.js)
 * und eine nachgebaute Toki-Seite, die das Spiel wie auf Toki in einem iframe zeigt.
 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const ROOT = path.join(__dirname, '..', '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json' };
const ADMIN_TOKEN = 'test-admin-token';

function playwright() {
  try { return require('playwright'); } catch (e) {
    console.log('Für die Browser-Tests braucht es Playwright:  npm install -g playwright && npx playwright install chromium');
    process.exit(2);
  }
}
const listen = (server) => new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server.address().port)));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// Viele Fenster ohne Grafikkarte: das Spiel läuft zeitweise viel langsamer. Darum dreifache Wartezeit;
// klappt der Schritt, geht es sofort weiter, nur ein echter Hänger wird später gemeldet.
const PATIENCE = 3;
async function until(fn, ms, what) {
  const end = Date.now() + (ms || 5000) * PATIENCE;
  let last;
  while (Date.now() < end) { last = await fn(); if (last) return last; await wait(50); }
  throw new Error('Zeit abgelaufen: ' + (what || fn.toString().slice(0, 120)));
}

/** Nachbau von Toki: gibt den gespeicherten Stand zurück, merkt sich neue Stände, Punkte und Raum. */
const TOKI_PAGE = `<!doctype html><meta charset="utf-8"><title>Toki-Nachbau</title>
<style>html,body{margin:0;height:100%}iframe{border:0;width:100%;height:100%}</style><iframe id="g" allow="autoplay"></iframe>
<script>
  const q = new URLSearchParams(location.search), game = q.get('game');
  const KEY = 'toki-save';
  window.log = { score: [], room: [], host: null, names: false, stores: 0 };
  const f = document.getElementById('g');
  const post = (type, data) => f.contentWindow.postMessage({ toki: 1, type, data }, '*');
  window.post = post;
  addEventListener('message', (e) => {
    const m = e.data;
    if (e.source !== f.contentWindow || !m || m.toki !== 1) return;
    if (m.type === 'hello') { if (!window.silent) post('save', JSON.parse(localStorage.getItem(KEY) || 'null')); }
    else if (m.type === 'store') { log.stores++; localStorage.setItem(KEY, JSON.stringify(m.data)); }
    else if (m.type === 'score') log.score.push(m.data);
    else if (m.type === 'room') log.room.push(m.data);
    else if (m.type === 'host') log.host = m.data;
    else if (m.type === 'names') { log.names = true; if (q.get('name')) post('name', q.get('name')); }
  });
  f.src = game;
</script>`;

function staticServer(root) {
  return http.createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const file = path.join(root, p === '/' ? 'index.html' : p);
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    fs.createReadStream(file).pipe(res);
  });
}

/** Eigene Umgebung für eine Test-Gruppe (eigene Ports, eigener Spielserver). */
async function createEnv(browser, opts) {
  opts = opts || {};
  const site = staticServer(opts.root || ROOT);
  const sitePort = await listen(site);
  const toki = http.createServer((req, res) => { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); res.end(TOKI_PAGE); });
  const tokiPort = await listen(toki);
  // freien Port für den Spielserver finden
  const probe = http.createServer();
  const gamePort = await listen(probe);
  await new Promise((r) => probe.close(r));
  let proc = null;
  const env = {
    site: 'http://127.0.0.1:' + sitePort + '/',
    toki: 'http://127.0.0.1:' + tokiPort + '/',
    api: 'http://127.0.0.1:' + gamePort,
    adminToken: ADMIN_TOKEN, serverLog: [], errors: [], contexts: [],
    async startServer() {
      proc = spawn(process.execPath, [path.join(opts.serverRoot || ROOT, 'server', 'server.js')], {
        env: Object.assign({}, process.env, { HOST: '127.0.0.1', PORT: String(gamePort), ADMIN_TOKEN, ALLOWED_ORIGINS: '', DATABASE_URL: '' }),
      });
      proc.stdout.on('data', (d) => env.serverLog.push(String(d)));
      proc.stderr.on('data', (d) => env.serverLog.push('ERR ' + d));
      await until(() => fetch(env.api + '/health').then((r) => r.ok).catch(() => false), 8000, 'Spielserver startet');
    },
    async stopServer() {
      if (!proc) return;
      const p = proc; proc = null;
      await new Promise((r) => { p.on('exit', r); p.kill('SIGKILL'); });
    },
    /** Neues "Gerät" (eigener Speicher). */
    async device(o) {
      o = o || {};
      const ctx = await browser.newContext(Object.assign({ viewport: { width: 1280, height: 720 }, locale: process.env.NEONHOP_SPRACHE === 'en' ? 'en-US' : 'de-CH' }, o, { quality: undefined }));
      // Ohne Grafikkarte ist die volle Qualität sehr langsam (mehrere Fenster: 2 Bilder pro Sekunde). Abläufe laufen
      // darum in der sparsamen Stufe 2; volle Qualität für Bilder (SHOTS) oder mit quality: 0. 'auto' = wie beim Spieler.
      const quality = o.quality !== undefined ? o.quality : process.env.SHOTS ? 0 : 2;
      await ctx.addInitScript('window.NEONHOP_CONFIG = { server: "ws://127.0.0.1:' + gamePort + '"' + (quality === 'auto' ? '' : ', quality: ' + quality) + ' };');
      // Texte für die Übersetzung einsammeln (tools/sprache-pruefen.js): nichts wird übersetzt, jeder Text landet in der Datei
      if (process.env.NEONHOP_TEXTE) { await ctx.exposeBinding('NEONHOP_FEHLT', (src, key) => { fs.appendFileSync(process.env.NEONHOP_TEXTE, JSON.stringify(key) + '\n'); }); await ctx.addInitScript('window.NEONHOP_LANG = "en"; window.NEONHOP_FEHLT_ALLES = true;'); }
      env.contexts.push(ctx);
      return ctx;
    },
    /** Spiel direkt öffnen (ohne Toki). */
    async open(ctx, query) {
      const page = await ctx.newPage();
      watch(page);
      await page.goto(env.site + (query || ''));
      await page.waitForFunction(() => window.NeonHop && window.NeonCommunity);
      return page;
    },
    /** Spiel im Toki-Nachbau öffnen; liefert { page, game } (game = Frame des Spiels). */
    async openToki(ctx, o) {
      o = o || {};
      const page = await ctx.newPage();
      watch(page);
      await page.goto(env.toki + '?game=' + encodeURIComponent(env.site + (o.query || '')) + (o.name ? '&name=' + encodeURIComponent(o.name) : ''));
      const game = await until(() => page.frames().find((f) => f !== page.mainFrame() && f.url().startsWith(env.site)), 5000, 'Spiel-Frame');
      await until(() => game.evaluate(() => !!(window.NeonHop && window.NeonCommunity)).catch(() => false), 8000, 'Spiel im Toki-Nachbau geladen');
      return { page, game };
    },
    async close() {
      for (const c of env.contexts) await c.close().catch(() => {});
      await env.stopServer();
      site.close(); toki.close();
    },
  };
  function watch(page) {
    page.on('pageerror', (e) => env.errors.push('Seitenfehler: ' + (e.stack || e.message)));
    page.on('console', (m) => {
      if (m.type() !== 'error') return;
      const t = m.text();
      // erwartete Meldungen, wenn der Server absichtlich aus ist oder etwas ablehnt
      if (/ERR_CONNECTION|WebSocket connection|Failed to load resource|favicon/.test(t)) return;
      env.errors.push('Konsole: ' + t);
    });
  }
  if (!opts.noServer) await env.startServer();
  return env;
}

module.exports = { createEnv, playwright, until, wait, ROOT, ADMIN_TOKEN };
