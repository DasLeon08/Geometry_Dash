#!/usr/bin/env node
/*
 * Prüft die englische Fassung (js/englisch.js, js/sprache.js): Ist jeder Text übersetzt, der im Spiel vorkommt?
 *   node tools/sprache-pruefen.js              prüft gegen tools/sprache-texte.txt (Texte aus dem letzten Sammeln) und feste Listen
 *   NEONHOP_TEXTE=datei node tools/browser/run.js   sammelt beim Browser-Lauf alle Texte, die erscheinen
 *   node tools/sprache-pruefen.js datei        prüft die gesammelte Datei und trägt Neues in tools/sprache-texte.txt ein, das übersetzt ist
 */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), LIST = path.join(__dirname, 'sprache-texte.txt'), read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
// So tun, als wäre es ein Browser: js/sprache.js braucht hier nur die Suche
const g = global; g.window = { NEONHOP_LANG: 'en', NEONHOP_FEHLT_ALLES: true }; try { g.navigator = { language: 'en' }; } catch (e) { /* neuere Node-Version hat schon eines */ }
g.localStorage = { getItem: () => null }; g.document = { documentElement: {}, body: null }; g.MutationObserver = class { observe() {} }; g.NodeFilter = {}; g.CanvasRenderingContext2D = class {}; ['fillText', 'strokeText', 'measureText'].forEach((f) => { g.CanvasRenderingContext2D.prototype[f] = () => {}; });
(0, eval)(read('js/sprache.js')); (0, eval)(read('js/englisch.js'));
const S = window.NeonSprache, sample = (t) => t.replace(/„~“/g, '„Vulkan“').replace(/#/g, '7'), has = (t) => S.find(sample(t)) !== undefined;
const texts = new Set(fs.readFileSync(LIST, 'utf8').split('\n').filter(Boolean));
// feste Listen direkt aus dem Code: Level, Bosse, Erfolge, Titel, Lektionen, Hinweise der Bosse, Farben und Vorlagen
require(path.join(ROOT, 'js', 'levels.js')).concat(require(path.join(ROOT, 'js', 'feste-karten.js'))).forEach((d) => { texts.add(d.name); if (d.by) texts.add(d.by); });
const grab = (file, re) => { let n = 0; for (const m of read(file).matchAll(re)) m.slice(1).forEach((t) => { if (t) { texts.add(t.replace(/\\'/g, "'")); n++; } }); if (!n) { console.log('FEHLER ' + file + ': Muster findet nichts mehr'); process.exitCode = 1; } };
grab('js/collect.js', /^ {4}a\('[a-z0-9-]+', '((?:[^'\\]|\\.)+)', '((?:[^'\\]|\\.)+)'/gm); grab('js/konter.js', /tip: '([^']+)'/g); grab('js/school.js', /\[\d+, '([^']+)'\]/g); grab('js/school.js', /name: '([^']+)', icon/g); grab('js/pass.js', /^ {4}\['[a-z]+', '([^']+)', '([^']+)'/gm); grab('js/regeln.js', /name: '([^']+)', text: '([^']+)'/g); grab('js/feste.js', /text: '([^']+)' \}/g);
grab('js/album.js', /^ {4}'((?:[^'\\]|\\.)+\.)',$/gm); grab('js/album.js', /[a-z]+: '([^']{20,})'/g); grab('js/album.js', /\['[a-z]+', '([^']+)', '([^']+)', '[a-z]+'\]/g);
// „so bekommt man die Karte“ erscheint mit Punkt, die Welt mit ihrer Nummer
[...texts].filter((t) => /^(Schaffe ein Level in Welt $|Besiege diesen Boss|Finde diesen Begleiter|Schaffe ein Level oder eine Lektion)/.test(t)).forEach((t) => { texts.delete(t); texts.add(/ $/.test(t) ? t + '#.' : t + '.'); });
// Meldungen des Servers
['server/levels.js', 'server/infinity.js'].forEach((f) => { const m = read(f).match(/const MESSAGES = \{([\s\S]*?)\n\s*\};/); if (m) for (const q of m[1].matchAll(/: '((?:[^'\\]|\\.)+)'/g)) texts.add(q[1]); });
if (process.argv[2]) {
  const fresh = [...new Set(fs.readFileSync(process.argv[2], 'utf8').trim().split('\n').map((l) => JSON.parse(l)))].filter((t) => !texts.has(t) && t.length < 400), open = fresh.filter((t) => !has(t)), done = fresh.filter(has);
  console.log(fresh.length + ' neue Texte, davon ' + open.length + ' ohne Übersetzung (Testnamen sind normal):'); open.forEach((t) => console.log('  ' + t));
  fs.writeFileSync(LIST, [...new Set(fs.readFileSync(LIST, 'utf8').split('\n').filter(Boolean).concat(done))].sort((a, b) => a.localeCompare(b, 'de')).join('\n') + '\n'); process.exit(0);
}
const open = [...texts].filter((t) => !has(t)); open.forEach((t) => console.log('FEHLER ohne Übersetzung: ' + t));
// Zahlen und Namen dürfen beim Übersetzen nicht verloren gehen
const lost = [...texts].filter((t) => has(t) && !/^(Hintergrund|Umgebung|Ein Boss fliegt)/.test(t)).filter((t) => { let i = 11; const src = t.replace(/„~“/g, '„Vulkan“').replace(/#/g, () => String(i++)), out = S.find(src) || ''; for (let k = 11; k < i; k++) if (!out.includes(String(k))) return true; return false; });
lost.forEach((t) => console.log('FEHLER Zahl geht verloren: ' + t + '  =>  ' + S.find(sample(t))));
// Reste: Übersetzungen, in denen noch deutsche Wörter stehen (ein zu freies Muster hat gegriffen)
const rest = [...texts].filter((t) => { const out = S.find(sample(t)); return out !== undefined && /[äöüßÄÖÜ]|(^|[^A-Za-z])(und|von|bis|mit|der|die|das|den|ist|noch|nicht|ein|eine|heute|neue|geschafft|gesperrt|insgesamt|Felder|Münzen|Stufe|Woche)([^A-Za-z]|$)/i.test(out.replace(/Für Elise|“die “/g, '')); });
rest.forEach((t) => console.log('FEHLER deutscher Rest: ' + t + '  =>  ' + S.find(sample(t))));
const bad = open.length + lost.length + rest.length; console.log(bad ? bad + ' Fehler' : 'Englisch in Ordnung: ' + texts.size + ' Texte übersetzt'); if (bad) process.exitCode = 1;
