/*
 * Neon Hop – Spielhalle: Fenster mit allem, was es neben den Leveln gibt (Schule und weitere Modi).
 * Ein Eintrag: { id, name, text, paint(canvas), badge() = kurzer Stand, open() }. Weitere Dateien hängen ihre mit
 * NeonHall.add(…) an; die Reihenfolge ist die der Skripte in index.html.
 */
(function () {
  'use strict';
  const N = window.NeonHop, A = window.GameAudio, $ = (id) => document.getElementById(id);
  const list = [];

  function render() {
    const box = $('hlList');
    box.textContent = '';
    list.forEach((q) => {
      const b = document.createElement('button'), cv = document.createElement('canvas'), mid = document.createElement('span'), name = document.createElement('b'), text = document.createElement('small');
      b.className = 'hl-item'; b.id = 'hall-' + q.id;
      q.paint(cv);
      name.textContent = q.name; text.textContent = q.text;
      mid.append(name, text);
      b.append(cv, mid);
      const badge = q.badge ? q.badge() : '';
      if (badge) { const e = document.createElement('em'); e.textContent = badge; b.appendChild(e); }
      b.onclick = () => { A.sfx('click'); N.openWindow('hall', false); q.open(); };
      box.appendChild(b);
    });
  }
  function open() { render(); N.openWindow('hall', true); }
  $('hallBtn').onclick = () => { A.sfx('click'); open(); };
  $('hlClose').onclick = () => { A.sfx('click'); N.openWindow('hall', false); };

  window.NeonHall = { list, add(q) { list.push(q); }, open };

  const S = window.NeonSchool;
  window.NeonHall.add({
    id: 'school', name: 'Schule', text: 'Alle Fähigkeiten Schritt für Schritt', paint: (cv) => S.paint(cv, 'cap'),
    badge: () => (S.done() === S.LESSONS.length ? 'Bestanden' : S.done() + '/' + S.LESSONS.length), open: () => S.open(),
  });
})();
