/*
 * Neon Hop – Einstellungen: Lautstärken, eigene Taste, Sehhilfen, Vibration, Ausgleich für Funk-Kopfhörer.
 * Werte in neonhop.more.v1, Feld opt (Grenzen und Vorgaben: MORE.opt in js/game.js). Gelesen werden sie dort über more.opt.
 */
(function () {
  'use strict';
  const N = window.NeonHop, A = window.GameAudio, $ = (id) => document.getElementById(id);
  const opt = () => N.more.opt;
  const TAKEN = ['Escape', 'KeyP', 'KeyR', 'KeyZ', 'KeyX', 'KeyT', 'Tab', 'F5', 'F11', 'F12', 'MetaLeft', 'MetaRight', 'ArrowLeft', 'ArrowRight'];
  let waiting = false, save = null, from = null;

  function apply() { const o = opt(); A.setLevels(o.music / 100, o.sfx / 100); A.setLag(o.lag / 1000); }
  function store() { clearTimeout(save); save = setTimeout(() => N.writeMore(), 250); apply(); }
  /** Taste so, wie sie auf der Tastatur steht (sonst der Name der Lage). */
  function keyName(code, key) {
    if (!code) return 'keine';
    const names = { ShiftLeft: 'Umschalt links', ShiftRight: 'Umschalt rechts', ControlLeft: 'Strg links', ControlRight: 'Strg rechts', AltLeft: 'Alt', AltRight: 'Alt Gr', Backspace: 'Rücktaste', ArrowDown: 'Pfeil runter', CapsLock: 'Feststelltaste' };
    return names[code] || (key && key.length === 1 && key.trim() ? key.toUpperCase() : code.replace(/^Key|^Digit/, '').replace('Numpad', 'Ziffernblock '));
  }
  function render() {
    const o = opt();
    [['opMusic', 'music', ' %'], ['opSfx', 'sfx', ' %'], ['opLag', 'lag', ' ms']].forEach(([id, k, unit]) => { $(id).value = o[k]; $(id + 'V').textContent = o[k] + unit; });
    [['opCalm', 'calm'], ['opContrast', 'contrast'], ['opVib', 'vib'], ['opTips', 'tips']].forEach(([id, k]) => { $(id).setAttribute('aria-checked', String(!!o[k])); $(id).classList.toggle('on', !!o[k]); });
    $('opKey').textContent = waiting ? 'Drück eine Taste …' : o.key ? keyName(o.key, o.keyName) : 'Festlegen';
    N.openWindow('opKeyX', !!o.key && !waiting);
    N.openWindow('opVibRow', 'vibrate' in navigator);
  }
  function open() { waiting = false; from = N.game.scene === 'play' ? 'pause' : null; if (from) N.openWindow('pause', false); render(); N.openWindow('optionen', true); }
  function close() { waiting = false; clearTimeout(save); N.writeMore(); N.openWindow('optionen', false); if (from) N.openWindow('pause', true); from = null; }

  [['opMusic', 'music'], ['opSfx', 'sfx'], ['opLag', 'lag']].forEach(([id, k]) => {
    $(id).addEventListener('input', () => { opt()[k] = Number($(id).value); store(); render(); });
    $(id).addEventListener('change', () => { if (k === 'sfx') A.sfx('coin'); });
  });
  [['opCalm', 'calm'], ['opContrast', 'contrast'], ['opVib', 'vib'], ['opTips', 'tips']].forEach(([id, k]) => {
    $(id).onclick = () => { A.sfx('click'); opt()[k] = opt()[k] ? 0 : 1; store(); render(); if (k === 'vib' && opt().vib) N.buzz([30, 40, 60]); };
  });
  // Sprache: wird gleich gespeichert, die Seite lädt neu (js/sprache.js)
  [['opDe', 'de'], ['opEn', 'en']].forEach(([id, l]) => { const on = window.NeonSprache.lang === l; $(id).classList.toggle('on', on); $(id).setAttribute('aria-pressed', on); $(id).onclick = () => { A.sfx('click'); if (window.NeonSprache.lang !== l) window.NeonSprache.set(l); }; });
  $('opKey').onclick = () => { A.sfx('click'); waiting = !waiting; render(); };
  $('opKeyX').onclick = () => { A.sfx('click'); opt().key = ''; opt().keyName = ''; store(); render(); };
  window.addEventListener('keydown', (e) => {
    if (!waiting || $('optionen').classList.contains('hidden')) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (e.code === 'Escape') { waiting = false; render(); return; }
    if (TAKEN.indexOf(e.code) !== -1 || !e.code) { N.toast('Diese Taste ist schon vergeben.'); return; }
    opt().key = e.code; opt().keyName = e.key && e.key.length === 1 ? e.key : '';
    waiting = false; store(); render();
  }, true);
  $('optBtn').onclick = $('pauseOpt').onclick = () => { A.sfx('click'); open(); };
  $('opClose').onclick = () => { A.sfx('click'); close(); };
  window.addEventListener('storage', () => setTimeout(apply, 0));      // in einem anderen Tab geändert
  apply();

  window.NeonOptionen = { open, close, apply, keyName };
})();
