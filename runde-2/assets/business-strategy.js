/* co:nufactur – Runde 2 · Business Strategy: die kleinen Linienmotive aus Runde 1.
   1:1 aus change-transformation.js übernommen (Stand 13.12.2026, ohne WKI-Regler), damit die Seiten nicht voneinander abhängen.
   Ergänzt v3.js (unverändert). Bewegung ist ein Datensatz: Die m-Klasse jedes Elements sagt, was es tut (CSS),
   dieses Skript liefert nur den Fortschritt --p (0..1) aus der Scrollstrecke. Alles hängt am Scrub, nichts läuft von allein.
   Jedes Motiv kombiniert mindestens zwei gegenläufige Klassen (in-down gegen in-up, grow-x gegen grow-y, slide-l gegen slide-r).
   Strecke je Motiv: Oberkante bei 88 % bis 40 % der Fensterhöhe. Gleiche Klassen im selben Motiv laufen gestaffelt (STAFFEL).
   Ohne JS und bei reduzierter Bewegung steht der Endzustand (--p fehlt, CSS nimmt 1). Zu heftig? Werte in business-strategy.css kleiner machen. */
(function () {
  'use strict';
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var VON = 0.88, BIS = 0.40, STAFFEL = 0.18, WEICHE = 0.16;
  var BEWEGT = /^m-(in-up|in-down|grow-x|grow-y|shrink-x|draw|pop|slide-l|slide-r|lauf)$/;

  var motive = [].slice.call(document.querySelectorAll('.motiv')).map(function (m) {
    var gruppen = {};
    [].slice.call(m.querySelectorAll('*')).forEach(function (el) {
      var k = [].slice.call(el.classList).filter(function (c) { return BEWEGT.test(c); }).join(' ');
      if (!k) return;
      if (el.style.transform) { console.warn('[motive] übersprungen, schon bewegt:', el); return; }
      (gruppen[k] = gruppen[k] || []).push(el);
    });
    var els = [];
    Object.keys(gruppen).forEach(function (k) {
      var g = gruppen[k], n = g.length;
      g.forEach(function (el, i) { els.push({ el: el, i: i, n: n }); });
    });
    return { m: m, els: els, ist: 0, soll: 0 };
  });
  if (!motive.length) return;

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function setzen(mo) {
    mo.els.forEach(function (e) {
      var lang = 1 + (e.n - 1) * STAFFEL;
      e.el.style.setProperty('--p', clamp(mo.ist * lang - e.i * STAFFEL).toFixed(3));
    });
  }
  var laeuft = false;
  function messen() {
    var vh = window.innerHeight;
    motive.forEach(function (mo) {
      var top = mo.m.getBoundingClientRect().top;
      mo.soll = clamp((vh * VON - top) / (vh * (VON - BIS)));
    });
  }
  function schritt() {
    var weiter = false;
    motive.forEach(function (mo) {
      var d = mo.soll - mo.ist;
      if (Math.abs(d) > 0.001) { mo.ist += d * WEICHE; weiter = true; } else if (mo.ist !== mo.soll) { mo.ist = mo.soll; }
      setzen(mo);
    });
    laeuft = weiter;
    if (weiter) window.requestAnimationFrame(schritt);
  }
  function anstoss() { messen(); if (!laeuft) { laeuft = true; window.requestAnimationFrame(schritt); } }
  messen();
  motive.forEach(function (mo) { mo.ist = mo.soll; setzen(mo); });
  window.addEventListener('scroll', anstoss, { passive: true });
  window.addEventListener('resize', anstoss);
})();

/* Ergebnis-Zeilen (Runde 1, bereich.js „ergebnis-zahl“): Fortschritt --p je Zeile, Oberkante bei 95 % bis 35 % der Fensterhöhe,
   weich nachgezogen (wie scrub 0.8). Die Bewegung selbst steht in business-strategy.css (.bs-erg__zahl / .bs-erg__text). */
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
