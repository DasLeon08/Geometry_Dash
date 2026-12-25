/*
 * Neon Hop – Sprache. Das Spiel ist deutsch geschrieben; für Englisch übersetzt diese Schicht am Ausgang: Texte auf der Seite (über
 * einen MutationObserver) und auf jeder Zeichenfläche (fillText, strokeText, measureText). Der übrige Code bleibt deutsch.
 *
 * Wörterbuch: js/englisch.js (wird nur auf Englisch geladen). Schlüssel = deutscher Text, wie er erscheint, dabei
 *   #      steht für jede Zahl („Noch 5 bis Gold“ → 'Noch # bis Gold'); in der Übersetzung der Reihe nach, sonst #1, #2 …
 *   „~“    steht für einen Namen in Anführungszeichen (wird selbst übersetzt, wenn er im Wörterbuch steht)
 *   {}     steht für beliebigen Text (Namen); in der Übersetzung {} bzw. {1}, {2} …
 * Fremder Text (Spielernamen, Online-Level) steht in Elementen mit translate="no" und bleibt, wie er ist.
 * Fehlende Texte: node tools/sprache-pruefen.js. Wahl: Einstellungen (localStorage neonhop.lang), sonst Sprache des Browsers.
 */
(function () {
  'use strict';
  const KEY = 'neonhop.lang';
  let lang = '';
  try { lang = localStorage.getItem(KEY) || ''; } catch (e) { /* gesperrt */ }
  if (lang !== 'de' && lang !== 'en') lang = /^(de|gsw|als|lb|nds)\b/i.test(navigator.language || 'de') ? 'de' : 'en';
  if (window.NEONHOP_LANG) lang = window.NEONHOP_LANG;      // Tests

  const cache = new Map(), missing = new Set(); let book = Object.create(null), wild = [];
  const NUM = /\d+(?:['’.,:]\d+)*/g, QUOTE = /„([^“]*)“/g, LETTERS = /[A-Za-zÄÖÜäöüß]{2}/;
  const many = (str, what) => str.split(what).length - 1;
  /** Übersetzung mit den Zahlen und Namen des Originals füllen. */
  function fill(out, nums, names) {
    let i = 0, k = 0;
    return out.replace(/#(\d)?/g, (m, n) => { const v = nums[n ? n - 1 : i++]; return v === undefined ? m : v; }).replace(/„~“/g, () => '“' + T(names[k++] || '', true) + '”');
  }
  // So lassen sich zusammengesetzte Texte zerlegen: Sätze, dann „ · “, „ – “, „: “, „, “
  const CUTS = [[/(?<=[^\d][.!?…]) (?=\S)/, ' '], [/ · /, ' · '], [/ – /, ' – '], [/(?<=:) /, ' '], [/, /, ', '], [/ \+ /, ' + ']];
  /** Sucht die Übersetzung; undefined, wenn auch nur ein Teil fehlt. */
  function find(src, deep) {
    if (!LETTERS.test(src)) return src;
    if (book[src] !== undefined && !src.includes('#')) return book[src];
    const names = [], nums = [], key = src.replace(QUOTE, (m, n) => { names.push(n); return '„~“'; }).replace(/„~“|\d+(?:['’.,:]\d+)*/g, (n) => { if (n === '„~“') return n; nums.push(n); return '#'; });
    if (book[key] !== undefined) return fill(book[key], nums, names);
    // Aufzählungen mit „ · “ zuerst Stück für Stück, sonst greifen freie Muster über das ganze Stück hinweg
    const dots = src.split(' · '); if (dots.length > 1) { const r = dots.map((x) => find(x, (deep || 0) + 1)); if (r.every((x) => x !== undefined)) return r.join(' · '); }
    let second;      // Muster, bei dem ein freier Teil unbekannt ist (z.B. ein Name): nur, wenn keines ganz passt
    for (const q of wild) {
      const m = key.match(q.re); if (!m) continue;
      // Zahlen und Namen der Reihe nach verteilen: Muster-Stück, freier Teil, Muster-Stück, …
      const n = nums.slice(), a = names.slice(), own = { n: [], a: [] }, parts = []; let sure = true, odd = false; const take = (str) => ({ n: n.splice(0, many(str, '#')), a: a.splice(0, many(str, '„~“')) });
      q.pieces.forEach((piece, i) => { const t = take(piece); own.n.push(...t.n); own.a.push(...t.a); if (i < q.pieces.length - 1) { const raw = m[i + 1], u = take(raw); const de = raw.replace(/#/g, () => u.n.shift()).replace(/„~“/g, () => '„' + u.a.shift() + '“'), en = find(de, (deep || 0) + 1); if (en === undefined) { sure = false; if (de.length > 18) odd = true; } parts.push(en === undefined ? de : en); } });
      if (odd) continue;      // so lang ist kein Name: das Muster passt nicht
      let w = 0; const out = fill(q.out, own.n, own.a).replace(/\{(\d)?\}/g, (z, i) => parts[i ? i - 1 : w++]); if (sure) return out; if (second === undefined) second = out;
    }
    if (second !== undefined && !(/ (und|von|bis|mit|der|die|das|ist|in|im|noch) /.test(src) && src.length > 40)) return second;
    const sym = src.match(/^([^\p{L}\d„(]+)(.+)$/u); if (sym) { const r = find(sym[2], deep); if (r !== undefined) return sym[1] + r; }
    for (const [cut, glue] of CUTS) { if (deep > 5) break; const p = src.split(cut); if (p.length < 2) continue;
      // Sätze: Ein Eintrag kann mehrere umfassen, darum zuerst das längste bekannte Stück am Anfang
      if (cut === CUTS[0][0]) for (let n = p.length - 1; n > 1; n--) { const a = find(p.slice(0, n).join(' '), 9), b = a === undefined ? undefined : find(p.slice(n).join(' '), (deep || 0) + 1); if (b !== undefined) return a + ' ' + b; }
      const r = p.map((x) => find(x, (deep || 0) + 1)); if (r.every((x) => x !== undefined)) return r.join(glue); }
    const end = src.match(/^(.*[\p{L}\d“)])([^\p{L}\d“)]+)$/u); if (end) { const r = find(end[1], 9); if (r !== undefined) return r + end[2]; }
    return second;
  }
  /** Deutscher Text → gewählte Sprache. Unbekanntes bleibt deutsch und wird für die Prüfung gemerkt (quiet: nicht merken, z.B. Namen). */
  function T(text, quiet) {
    if (lang === 'de' || typeof text !== 'string' || !LETTERS.test(text)) return text;
    let out = cache.get(text); if (out !== undefined) return out;
    const src = text.trim().replace(/\s+/g, ' '), hit = find(src);
    if (hit === undefined && !quiet) { const key = src.replace(QUOTE, '„~“').replace(NUM, '#'); if (!missing.has(key)) { missing.add(key); if (window.NEONHOP_FEHLT) window.NEONHOP_FEHLT(key); } }
    out = hit === undefined ? text : text.match(/^\s*/)[0] + hit + text.match(/\s*$/)[0]; if (cache.size > 6000) cache.clear(); if (hit !== undefined || !quiet) cache.set(text, out); return out;
  }
  /** Text ist schon übersetzt (z.B. eine Zeile eines umbrochenen Satzes): unverändert lassen. */
  function known(text) { if (lang !== 'de') cache.set(text, text); return text; }
  function load(text) {
    book = Object.create(null);
    text.split('\n').forEach((line) => line.split(' | ').forEach((q) => { const [de, en] = q.split(' ⇒ ').map((x) => x.trim()); if (de) book[de] = en === undefined ? de : en; }));
    wild = Object.keys(book).filter((k) => k.includes('{}')).sort((a, b) => b.replace(/\{\}/g, '').length - a.replace(/\{\}/g, '').length)
      .map((k) => ({ pieces: k.split('{}'), re: new RegExp('^' + k.split('{}').map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('(.+?)') + '$'), out: book[k] })); cache.clear(); missing.clear();
    if (lang !== 'de' && document.body) tree(document.body);
  }
  function set(next) { try { localStorage.setItem(KEY, next); } catch (e) { /* gesperrt */ } location.reload(); }

  // ----- Seite -----------------------------------------------------------------------------------------------------------------
  const ATTR = ['title', 'aria-label', 'placeholder', 'alt'], done = new WeakMap(), doneAttr = new WeakMap();
  const foreign = (el) => !!(el && el.closest && el.closest('[translate="no"], .nm, script, style'));
  function node(n) { const old = done.get(n); if (old === n.data) return; if (!LETTERS.test(n.data) || foreign(n.parentElement) || (n.parentElement && n.parentElement.tagName === 'TEXTAREA')) return; const out = T(n.data); if (out !== n.data) { done.set(n, out); n.data = out; } }
  function attrs(el) { for (const a of ATTR) { const v = el.getAttribute && el.getAttribute(a); if (!v || !LETTERS.test(v)) continue; let m = doneAttr.get(el); if (m && m[a] === v) continue; if (foreign(el)) continue; const out = T(v); if (out !== v) { if (!m) doneAttr.set(el, m = {}); m[a] = out; el.setAttribute(a, out); } } }
  function tree(root) {
    if (root.nodeType === 3) { node(root); return; } if (root.nodeType !== 1) return;
    attrs(root); root.querySelectorAll('[title], [aria-label], [placeholder], [alt]').forEach(attrs);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); while (w.nextNode()) node(w.currentNode);
  }
  function start() {
    document.documentElement.lang = lang; if (lang === 'de') return;
    new MutationObserver((list) => { for (const m of list) { if (m.type === 'characterData') node(m.target); else if (m.type === 'attributes') attrs(m.target); else m.addedNodes.forEach(tree); } })
      .observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR });
    if (document.body) tree(document.body);
    const P = CanvasRenderingContext2D.prototype; ['fillText', 'strokeText', 'measureText'].forEach((f) => { const real = P[f]; P[f] = function (text, ...rest) { return real.call(this, T(String(text)), ...rest); }; });
  }
  window.NeonSprache = { T, load, set, known, find, start, missing, get lang() { return lang; } };
  start();
  if (lang !== 'de' && !window.NEONHOP_FEHLT_ALLES) document.write('<script src="js/englisch.js"><\/script>');      // sofort, noch vor dem Rest der Seite
})();
