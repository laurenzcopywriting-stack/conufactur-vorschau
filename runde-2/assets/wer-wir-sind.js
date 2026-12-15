/* co:nufactur Runde 2 · „Wer wir sind“: die Trust Equation lebt beim Scrollen.
   Eine Bewegung als Datensatz, alles am Scroll, nichts läuft von allein:
   - Bruchstrich zieht sich von links (gegen: Nenner schrumpft darunter)
   - drei Zähler werden nacheinander voll
   - „Eigeninteresse“ wird kleiner, „Vertrauen“ gegenläufig größer
   Auf breiten Schirmen bleibt die Gleichung dabei stehen (sticky), wenn sie in den Bildschirm passt.
   Ohne JS und bei reduzierter Bewegung gilt der Endzustand aus wer-wir-sind.css. */
(function () {
  'use strict';
  var buehne = document.querySelector('[data-gleichung]');
  if (!buehne) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reduce.matches) return;
  var gl = buehne.querySelector('.gleichung');
  var terme = [].slice.call(buehne.querySelectorAll('[data-term]'));
  var breit = window.matchMedia('(min-width: 1000px)');
  var pin = false, raf = 0;

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  function messen() {
    buehne.classList.remove('ist-gepinnt');
    pin = breit.matches && gl.offsetHeight < window.innerHeight - 160;
    buehne.classList.toggle('ist-gepinnt', pin);
    /* im Bildschirm mittig stehen, aber nie unter die Kopfzeile */
    gl.style.top = pin ? Math.max(104, Math.round((window.innerHeight - gl.offsetHeight) / 2)) + 'px' : '';
    zeichnen();
  }

  function zeichnen() {
    raf = 0;
    var r = buehne.getBoundingClientRect(), vh = window.innerHeight, p;
    if (pin) {
      var oben = parseFloat(getComputedStyle(gl).top) || 0;
      var weg = r.height - gl.offsetHeight;
      p = weg > 0 ? clamp((oben - r.top) / weg) : 1;
    } else {
      p = clamp((vh * 0.8 - r.top) / (r.height * 0.85));
    }
    buehne.style.setProperty('--p', p.toFixed(3));
    var schwellen = [0.12, 0.3, 0.48, 0.66];
    terme.forEach(function (t, i) { t.classList.toggle('ist-voll', p >= schwellen[i]); });
    motivZeichnen(p, schwellen);
  }

  /* Motive: jedes Motiv läuft kurz vor „seinem“ Teil der Gleichung an (Strecke 0,2), gleiche Klassen gestaffelt */
  var BEWEGT = /^m-(in-up|in-down|grow-x|grow-y|shrink-x|draw|pop)$/, STAFFEL = 0.18;
  var motive = terme.map(function (t) {
    var m = t.querySelector('.motiv'), gruppen = {}, els = [];
    if (!m) return null;
    [].slice.call(m.querySelectorAll('*')).forEach(function (el) {
      var k = [].slice.call(el.classList).filter(function (c) { return BEWEGT.test(c); }).join(' ');
      if (k) (gruppen[k] = gruppen[k] || []).push(el);
    });
    Object.keys(gruppen).forEach(function (k) { gruppen[k].forEach(function (el, i) { els.push({ el: el, i: i, n: gruppen[k].length }); }); });
    return els;
  });
  function motivZeichnen(p, schwellen) {
    motive.forEach(function (els, j) {
      if (!els) return;
      var lokal = clamp((p - (schwellen[j] - 0.12)) / 0.2);
      els.forEach(function (e) {
        var lang = 1 + (e.n - 1) * STAFFEL;
        e.el.style.setProperty('--p', clamp(lokal * lang - e.i * STAFFEL).toFixed(3));
      });
    });
  }

  function anstossen() { if (!raf) raf = requestAnimationFrame(zeichnen); }

  buehne.classList.add('lebt');
  window.addEventListener('scroll', anstossen, { passive: true });
  window.addEventListener('resize', messen);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(messen);
  window.addEventListener('load', messen);
  messen();
})();


/* Eckdaten im Kopf: Zahl schwebt von der Seite und leicht größer in den Raum, Text steigt gegenläufig auf
   (gleiches Muster wie die Ergebnis-Zahlen auf Change & Transformation). Oberkante 95 % bis 35 % der Fensterhöhe, weich nachgezogen. */
(function () {
  'use strict';
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var VON = 0.95, BIS = 0.35, WEICHE = 0.1;
  var zeilen = [].slice.call(document.querySelectorAll('[data-scrub]')).map(function (el) { return { el: el, ist: 0, soll: 0 }; });
  if (!zeilen.length) return;
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function messen() {
    var vh = window.innerHeight;
    zeilen.forEach(function (z) { z.soll = clamp((vh * VON - z.el.getBoundingClientRect().top) / (vh * (VON - BIS))); });
  }
  var laeuft = false;
  function schritt() {
    var weiter = false;
    zeilen.forEach(function (z) {
      var d = z.soll - z.ist;
      if (Math.abs(d) > 0.001) { z.ist += d * WEICHE; weiter = true; } else { z.ist = z.soll; }
      z.el.style.setProperty('--p', z.ist.toFixed(3));
    });
    laeuft = weiter;
    if (weiter) window.requestAnimationFrame(schritt);
  }
  function anstoss() { messen(); if (!laeuft) { laeuft = true; window.requestAnimationFrame(schritt); } }
  messen();
  zeilen.forEach(function (z) { z.ist = z.soll; z.el.style.setProperty('--p', z.ist.toFixed(3)); });
  window.addEventListener('scroll', anstoss, { passive: true });
  window.addEventListener('resize', anstoss);
})();
