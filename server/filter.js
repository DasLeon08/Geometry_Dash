/*
 * Neon Hop – Textfilter für Level- und Spielernamen.
 *
 * Abgelehnt werden: Links, E-Mail-Adressen, lange Zahlenfolgen (Telefon,
 * Karten), Codes aus Buchstaben und Ziffern und eine Liste grober Wörter
 * (Deutsch/Englisch). Auch mit Ersatzzeichen wie "f1ck" oder "a$$".
 * Vorlage für die Link-/Nummern-Regeln: shared/src/safety.ts in
 * DasLeon08/Scam_with_your_bros.
 */
'use strict';

const TLDS = 'com|net|org|ch|de|at|li|io|gg|app|dev|me|ly|xyz|info|biz|co|uk|eu|tv|link|site|online|shop|store|ru|cn|be|fr|it|nl|us|to|cc|ws|gl|gd|su|top|club|live|pro|page|art|fun';
const CONTACT_RULES = [
  /[^\s@]+@[^\s@]+\.[^\s@]+/,                                   // E-Mail
  /\b(?:https?|ftp):\/\//i,                                    // Link
  /\bwww\./i,
  new RegExp('\\b[a-z0-9-]+\\.(?:' + TLDS + ')\\b', 'i'),        // nackte Domain
  /\d(?:[\d\s./-]{5,})\d/,                                     // lange Zahlenfolge
  // Code-artig: Buchstaben und Ziffern mehrmals gemischt ("a7k2m9x4"), nicht "Neonwelle3" oder "Winter2026"
  /\b(?=[a-z0-9]{8,}\b)(?:[a-z]+\d+){3,}[a-z]*\b/i,
  /\b(?=[a-z0-9]{8,}\b)(?:\d+[a-z]+){3,}\d*\b/i,
];

// Teilwörter, die auch innerhalb anderer Wörter nicht vorkommen sollen
const BAD_PARTS = [
  'fick', 'fuck', 'fotze', 'wichs', 'hurens', 'arschloch', 'schlampe', 'missgeburt', 'schwuchtel',
  'nigg', 'neger', 'kanake', 'hitler', 'nazi', 'porn', 'penis', 'vagina', 'pussy',
  'bitch', 'whore', 'faggot', 'retard', 'vergewalt', 'killyourself', 'asshole',
];
// Ganze Wörter (wären als Teilwort zu oft harmlos, z.B. "Sechs" / "Essex")
const BAD_WORDS = ['sex', 'hure', 'arsch', 'spast', 'shit', 'dick', 'slut', 'nude', 'heil', 'kot', 'kys', 'rape', 'cunt', 'ass'];

const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', '@': 'a', $: 's', '!': 'i', '|': 'i' };

function normalize(text) {
  return String(text || '').toLowerCase()
    .replace(/[0134578@$!|]/g, (c) => LEET[c])
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
}

/** Steuerzeichen raus, Leerzeichen zusammenfassen, kürzen. */
function cleanText(input, max) {
  return String(typeof input === 'string' ? input : '')
    .replace(new RegExp('[\\u0000-\\u001f\\u007f\\u200b-\\u200f\\u2028-\\u202e\\u2060-\\u206f\\ufeff<>]', 'g'), ' ')
    .replace(/\s+/g, ' ').trim().slice(0, max);
}

/** true, wenn der Text nicht erlaubt ist. */
function isBlocked(text) {
  const raw = String(text || '');
  if (CONTACT_RULES.some((re) => re.test(raw))) return true;
  if (/^[\d\s.,:;_-]+$/.test(raw)) return false;     // nur Zahlen ("4 5 5"); Telefonnummern sind oben schon geprüft
  // reine Zahlen sind keine Wörter ("Level 455" ist nicht "Level ass")
  const parts = raw.split(/([\s\-,&+/]+)/).map((w) => (/^\d{2,}$/.test(w) ? '' : normalize(w)));
  // Innerhalb eines Wortes stören Zeichen nicht: "f.u.c.k" -> "fuck"
  const tokens = parts.filter((w, i) => i % 2 === 0).map((w) => w.replace(/[^a-z]/g, '')).filter(Boolean);
  // Über Leerzeichen hinweg nur zusammensetzen, was absichtlich zerlegt aussieht: "f u c k", "fi ck".
  // Sonst träfe es harmlose Namen wie "Anna Zimmer" oder "Open Island".
  const joined = [];
  let run = '', before = 0;
  tokens.forEach((w) => {
    const split = before && (w.length === 1 || before === 1 || (w.length <= 2 && before <= 2));
    if (!split) { if (run) joined.push(run); run = ''; }
    run += w;
    before = w.length;
  });
  if (run) joined.push(run);
  // Ein Wort in zwei Hälften ("fi cken", "Hit ler"): das zusammengesetzte Paar muss fast genau das Wort sein,
  // damit "Bit Chaos" oder "Anna Zimmer" erlaubt bleiben
  for (let i = 1; i < tokens.length; i++) {
    const pair = tokens[i - 1] + tokens[i];
    if (BAD_PARTS.some((w) => pair.startsWith(w) && tokens[i - 1].length < w.length && pair.length <= w.length + 2)) return true;
  }
  const all = tokens.concat(joined);
  if (all.some((t) => BAD_PARTS.some((w) => t.includes(w)))) return true;
  const words = parts.filter((w, i) => i % 2 === 0).join(' ').split(/[^a-z]+/).filter(Boolean);
  return words.concat(joined).some((w) => BAD_WORDS.includes(w));
}

module.exports = { cleanText, isBlocked, normalize };
