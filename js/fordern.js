/*
 * Neon Hop – Freunde fordern: den eigenen Lauf als kurzen Code verschicken. Der andere fügt ihn ein und läuft gegen den Geist mit
 * Farbe, Gesicht und Namen. Mehr Münzen gewinnen, bei gleich vielen weniger Tipper. Geht ohne Server und ohne Konto.
 *
 * Code = „NH1-“ + Base64 (ohne Sonderzeichen) aus: Level-Nummer, Fingerabdruck der Karte, Farbe, Gesicht, Name, Tastendrücke,
 * Prüfsumme. Beim Einfügen wird der Lauf nachgespielt (Engine.runReplay): Münzen und Tipper kommen daraus, nicht aus dem Code.
 * Der Name ist fremder Text: gekürzt, gefiltert, nur über textContent bzw. auf die Zeichenfläche. Stand: more.freunde.
 */
(function () {
  'use strict';
  const N = window.NeonHop, E = window.Engine, A = window.GameAudio, G = N.gfx, L = window.LEVELS, $ = (id) => document.getElementById(id);
  const HEAD = 'NH1-', MAX_TOGGLES = 4000;
  const tapsOf = (h, t) => (h ? 1 + Math.floor(t.length / 2) : Math.ceil(t.length / 2));
  const plain = (s) => String(s || '').replace(/[^\p{L}\p{N} ._!?-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16);
  const sum = (b) => { let h = 0x811c9dc5; for (const x of b) { h ^= x; h = Math.imul(h, 0x01000193) >>> 0; } return h & 0xffff; };

  /** Lauf → Code. run = { index, h, t (Schritte) } */
  function encode(run, who) {
    const b = [], num = (n) => { while (n > 127) { b.push((n & 127) | 128); n = Math.floor(n / 128); } b.push(n); };
    const m = N.mapHash(L[run.index]), name = new TextEncoder().encode(plain(who.name) || 'Jemand');
    num(run.index); b.push(m & 255, (m >>> 8) & 255, (m >>> 16) & 255, m >>> 24, who.color & 255, who.icon & 255, name.length, ...name, run.h ? 1 : 0);
    num(run.t.length); let last = 0; run.t.forEach((x) => { num(x - last); last = x; });
    const s = sum(b); b.push(s & 255, s >> 8);
    let bin = ''; b.forEach((x) => { bin += String.fromCharCode(x); });
    return HEAD + btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  const known = new Map();
  /** Wie read(), merkt sich aber das Ergebnis: Das Nachspielen dauert einen Moment. */
  function decode(text) { const k = String(text || ''); if (!known.has(k)) { if (known.size > 40) known.clear(); known.set(k, read(k)); } return known.get(k); }
  /** Text (auch eine ganze Nachricht mit Code darin) → Herausforderung oder { error }. */
  function read(text) {
    const hit = String(text || '').slice(0, 20000).match(/NH1-([A-Za-z0-9_-]{16,12000})/);
    if (!hit) return { error: 'Darin steckt kein Code. Er beginnt mit NH1-' };
    const broken = { error: 'Der Code ist unvollständig. Kopiere ihn nochmals ganz.' }; let b;
    try { b = Uint8Array.from(atob(hit[1].replace(/-/g, '+').replace(/_/g, '/')), (q) => q.charCodeAt(0)); } catch (e) { return broken; }
    if (b.length < 14) return broken;
    const s = sum(b.subarray(0, b.length - 2)); if (b[b.length - 2] !== (s & 255) || b[b.length - 1] !== s >> 8) return broken;
    let i = 0; const num = () => { let n = 0, k = 1; for (let j = 0; j < 5; j++) { const x = b[i++]; if (x === undefined) return NaN; n += (x & 127) * k; if (x < 128) return n; k *= 128; } return NaN; };
    const index = num(), def = L[index]; if (!def) return { error: 'Dieses Level kennt deine Version noch nicht. Lade das Spiel neu.' };
    const m = (b[i] | (b[i + 1] << 8) | (b[i + 2] << 16) | (b[i + 3] << 24)) >>> 0; i += 4;
    if (m !== N.mapHash(def)) return { error: 'Das Level wurde seither geändert, dieser Lauf passt nicht mehr dazu.' };
    const color = b[i++] % G.colors.length, icon = b[i++] % N.faces, len = b[i++]; let name = '';
    try { name = plain(new TextDecoder().decode(b.subarray(i, i + len))); } catch (e) { /* bleibt leer */ } i += len;
    const h = b[i++] === 1, n = num(); if (!(n >= 0 && n <= MAX_TOGGLES)) return broken;
    const t = []; let at = 0; for (let k = 0; k < n; k++) { const d = num(); if (!(d >= 0) || (k && !d)) return broken; at += d; t.push(at); }
    const r = E.runReplay(def, { h0: h, t }); if (!r.won) return { error: 'Dieser Lauf kommt nicht ins Ziel.' };
    return { code: HEAD + hit[1], id: def.id, index, name: name || 'Jemand', color, icon, h, t, coins: r.coins, n: tapsOf(h, t) };
  }
  const better = (a, b) => (a.coins !== b.coins ? Math.sign(a.coins - b.coins) : Math.sign(b.n - a.n));      // 1 = a gewinnt
  const words = (c, n) => c + (c === 1 ? ' Münze' : ' Münzen') + ', ' + n + ' Tipper';

  // ----- Laufen ---------------------------------------------------------------------------------------------------------------
  let last = null;        // letzter geschaffter Lauf, zum Verschicken
  function accept(f) {
    remember(f, 0); close(); N.game.friend = f;
    N.startLevel(f.index, false);
    N.toast(f.name + ': ' + words(f.coins, f.n) + '. Schaffst du mehr?');
  }
  function remember(f, result) {
    const m = N.more.freunde, old = m.list.find((q) => q.c === f.code);
    if (old) { if (result) old.r = Math.max(old.r, result); } else m.list.unshift({ c: f.code, r: result });
    m.list = m.list.slice(0, 12); N.writeMore();
  }
  /** Im Ziel (js/game.js): merken, was verschickt werden könnte; läuft eine Herausforderung, das Ergebnis zeigen. */
  function finish(rec, coins, def) {
    const index = L.indexOf(def); last = index >= 0 && rec ? { index, h: rec.h0, t: rec.t.slice(), coins, n: tapsOf(rec.h0, rec.t) } : null;
    N.openWindow('winSend', !!last && last.t.length <= MAX_TOGGLES);
    const f = N.game.friend; if (!f || f.id !== def.id || !last) return;
    const w = better(last, f), m = N.more.freunde; if (w > 0 && (m.list.find((q) => q.c === f.code) || { r: 0 }).r < 3) m.won++;
    remember(f, w > 0 ? 3 : w === 0 ? 2 : 1); N.checkAch();
    $('winTitle').textContent = w > 0 ? 'Gegen ' + f.name + ' gewonnen!' : w === 0 ? 'Unentschieden!' : f.name + ' war besser';
    $('winRec').textContent = 'Du: ' + words(last.coins, last.n) + ' · ' + f.name + ': ' + words(f.coins, f.n); $('winRec').classList.toggle('new', w > 0);
    if (w > 0) A.sfx('star');
  }

  // ----- Fenster --------------------------------------------------------------------------------------------------------------
  let found = null, sending = null;
  const meNow = () => ({ name: N.save.name, color: N.save.color, icon: N.save.icon });
  const EN = window.NeonSprache.T;
  const message = (run) => EN('Schlag meinen Lauf in Neon Hop! Level ' + (run.index + 1) + ' „' + L[run.index].name + '“ mit ' + words(run.coins, run.n) + '.') + '\n' + EN('Spielhalle → Freunde fordern → Code einfügen:') + '\n' + encode(run, meNow());
  function send(run) {
    sending = run; $('foOut').value = message(run); $('foSendInfo').textContent = 'Level ' + (run.index + 1) + ' „' + L[run.index].name + '“: ' + words(run.coins, run.n);
    N.openWindow('foSend', true); N.openWindow('foMain', false); $('foTitle').textContent = 'Lauf verschicken'; N.openWindow('foShare', !!navigator.share); N.openWindow('fordern', true);
  }
  function check() {
    const text = $('foIn').value; found = null;
    if (!text.trim()) { $('foFound').textContent = 'Füge hier den Code ein, den dir jemand geschickt hat.'; $('foGo').disabled = true; paintGhost(); return; }
    const f = decode(text); if (f.error) { $('foFound').textContent = f.error; $('foGo').disabled = true; paintGhost(); return; }
    found = f; $('foGo').disabled = false; $('foFound').textContent = f.name + ' fordert dich heraus: Level ' + (f.index + 1) + ' „' + L[f.index].name + '“, ' + words(f.coins, f.n) + '.'; paintGhost();
  }
  function paintGhost() { G.paintOn($('foPic'), 60, 60, (c) => { c.globalAlpha = found ? 1 : 0.3; c.translate(30, 34); G.cubeOn(c, 34, found ? G.colors[found.color] : ['#c9c3e0', '#8f87b5'], found ? found.icon : 0); }); }
  function list() {
    const box = $('foList'); box.textContent = ''; const all = N.more.freunde.list.map((q) => ({ q, f: decode(q.c) })).filter((x) => !x.f.error);
    all.slice(0, 6).forEach(({ q, f }) => { const b = document.createElement('button'), t = document.createElement('span'), e = document.createElement('em'); t.textContent = f.name + ' · Level ' + (f.index + 1) + ' „' + L[f.index].name + '“'; e.textContent = ['offen', 'verloren', 'unentschieden', 'gewonnen'][q.r]; e.className = 'r' + q.r; b.append(t, e); b.onclick = () => { A.sfx('click'); accept(f); }; box.appendChild(b); });
    // eigene Rekorde verschicken: Level mit einem fertigen Geist, die neusten zuerst
    const sel = $('foMine'), runs = Object.keys(N.ghosts).reverse().filter((id) => N.ghosts[id].w).map((id) => ({ g: N.ghosts[id], index: L.findIndex((d) => d.id === id) })).filter((x) => x.index >= 0 && x.g.m === N.mapHash(L[x.index]));
    sel.textContent = ''; runs.forEach((x) => { const o = document.createElement('option'); o.value = x.index; o.textContent = (x.index + 1) + '. ' + L[x.index].name + ' (' + x.g.n + ' Tipper)'; sel.appendChild(o); });
    N.openWindow('foMineRow', runs.length > 0); $('foNone').textContent = runs.length ? 'Oder verschick einen deiner Rekorde:' : 'Schaff ein Level, dann kannst du deinen Lauf verschicken.';
  }
  function open(text) {
    N.openWindow('foSend', false); N.openWindow('foMain', true); $('foTitle').textContent = 'Freunde fordern'; $('foIn').value = text || ''; check(); list(); N.openWindow('fordern', true);
  }
  function close() { N.openWindow('fordern', false); }
  $('foIn').addEventListener('input', check);
  $('foIn').addEventListener('focus', () => $('foIn').select());
  $('foGo').onclick = () => { if (found) { A.sfx('click'); accept(found); } };
  $('foMineGo').onclick = () => { A.sfx('click'); const index = Number($('foMine').value), g = N.ghosts[L[index].id], t = N.unpackSteps(g.t), r = E.runReplay(L[index], { h0: g.h, t }); if (!r.won) { N.toast('Dieser Lauf lässt sich nicht mehr abspielen.'); return; } send({ index, h: g.h, t, coins: r.coins, n: tapsOf(g.h, t) }); };
  $('foCopy').onclick = () => {
    A.sfx('click'); const text = $('foOut').value, done = () => { N.toast('Kopiert! Schick es jetzt deinem Freund.'); };
    const old = () => { $('foOut').focus(); $('foOut').select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; } if (ok) done(); else N.toast('Markier den Text und kopier ihn von Hand.'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, old); else old();
    N.more.freunde.sent++; N.writeMore();
  };
  $('foShare').onclick = () => { A.sfx('click'); navigator.share({ text: $('foOut').value }).then(() => { N.more.freunde.sent++; N.writeMore(); }).catch(() => {}); };
  $('foClose').onclick = () => { A.sfx('click'); if (sending && N.game.scene !== 'menu') { sending = null; close(); return; } if (sending) { sending = null; open(); return; } close(); };
  $('winSend').onclick = () => { A.sfx('click'); if (last) send(last); };

  // Adresse mit Code dahinter (…/#NH1-…): gleich zeigen
  if (/^#NH1-/.test(location.hash)) { const code = location.hash.slice(1); try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* egal */ } setTimeout(() => { if (N.game.scene === 'menu') open(code); }, 300); }
  window.NeonFordern = { encode, decode, better, accept, finish, open: () => open(), send, get last() { return last; } };
  window.NeonHall.add({
    id: 'freunde', name: 'Freunde fordern', text: 'Deinen Lauf als Code verschicken oder einen schlagen', open: () => open(), badge: () => (N.more.freunde.won ? N.more.freunde.won + ' ✓' : ''),
    paint: (cv) => G.paintOn(cv, 60, 60, (c) => { c.save(); c.globalAlpha = 0.45; c.translate(38, 24); c.rotate(0.2); G.cubeOn(c, 24, ['#ff5ec8', '#ffffff'], 3); c.restore(); c.save(); c.translate(22, 36); c.rotate(-0.15); G.cubeOn(c, 26, G.playerColors(), N.face); c.restore(); c.fillStyle = '#ffd84a'; c.strokeStyle = G.INK; c.lineWidth = 2.5; c.lineJoin = 'round'; c.beginPath(); c.moveTo(36, 44); c.lineTo(54, 50); c.lineTo(38, 56); c.lineTo(41, 50); c.closePath(); c.fill(); c.stroke(); }),
  });
})();
