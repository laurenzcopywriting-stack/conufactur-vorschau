(function () {
  'use strict';
  if (!window.gsap || !window.ScrollTrigger) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  gsap.registerPlugin(ScrollTrigger);

  var K = '.card', V = 'top 88%', B = 'top 40%';
  function cx(el) { return el.cx.baseVal.value; }
  var SZENEN = [
    // wer-wir-sind · Vertrauenskarten
    { name: 'stationen-weg', gegen: 'stationen-kasten', ziel: '.motiv--stationen .motiv__weg', bei: { 0: { strokeDashoffset: 1 }, 1: { strokeDashoffset: 0 } } },
    { name: 'stationen-kasten', gegen: 'stationen-weg', ziel: '.motiv--stationen .motiv__station', staffel: 0.3,
      bei: { 0: { y: -14, opacity: 0 }, 1: { y: 0, opacity: 1 } } },
    { name: 'frist-balken', gegen: 'frist-linie', ziel: '.motiv--frist .motiv__fortschritt',
      bei: { 0: { scaleX: 0, transformOrigin: '0% 50%' }, 1: { scaleX: 1, transformOrigin: '0% 50%' } } },
    { name: 'frist-linie', gegen: 'frist-balken', ziel: '.motiv--frist .motiv__frist',
      bei: { 0: { y: -16, opacity: 0 }, 1: { y: 0, opacity: 1 } } },
    { name: 'naehe-oben', gegen: 'naehe-unten', ziel: '.motiv--naehe .motiv__oben', bei: { 0: { y: -14 }, 1: { y: 0 } } },
    { name: 'naehe-unten', gegen: 'naehe-oben', ziel: '.motiv--naehe .motiv__unten', staffel: 0.2, bei: { 0: { y: 14 }, 1: { y: 0 } } },
    { name: 'naehe-wir', gegen: 'naehe-oben und -unten', ziel: '.motiv--naehe .motiv__wir',
      bei: { 0: { scale: 0.3, transformOrigin: '50% 50%' }, 1: { scale: 1, transformOrigin: '50% 50%' } } },
    { name: 'eigen-auftrag', gegen: 'eigen-nutzen', ziel: '.motiv--eigen .motiv__auftrag',
      bei: { 0: { scaleX: 1.5, transformOrigin: '0% 50%' }, 1: { scaleX: 1, transformOrigin: '0% 50%' } } },
    { name: 'eigen-nutzen', gegen: 'eigen-auftrag', ziel: '.motiv--eigen .motiv__nutzen',
      bei: { 0: { scaleY: 0.2, transformOrigin: '50% 100%' }, 1: { scaleY: 1, transformOrigin: '50% 100%' } } },

    // wirkung · Fallkarten: Foto zoomt zurück, das Ergebnis steigt dagegen auf
    { name: 'fall-foto', gegen: 'fall-ergebnis', ziel: '.case__bild img', zeile: '.case-card', von: 'top 95%', bis: 'top 25%', weiche: 0.6,
      bei: { 0: { scale: 1.16 }, 1: { scale: 1 } } },
    { name: 'fall-ergebnis', gegen: 'fall-foto', ziel: '.case-card .case__row--ergebnis', zeile: '.case-card', von: 'top 80%', bis: 'top 20%', weiche: 0.6,
      bei: { 0: { y: 28, opacity: 0.35 }, 1: { y: 0, opacity: 1 } } },

    // karriere · Vorteile
    { name: 'woche-tage', gegen: 'woche-grenze', ziel: '.motiv--woche .motiv__tag', staffel: 0.2,
      bei: { 0: { scaleY: 0.15, transformOrigin: '50% 100%' }, 1: { scaleY: 1, transformOrigin: '50% 100%' } } },
    { name: 'woche-grenze', gegen: 'woche-tage', ziel: '.motiv--woche .motiv__grenze', bei: { 0: { y: -16, opacity: 0 }, 1: { y: 0, opacity: 1 } } },
    { name: 'gehalt-spanne', gegen: 'gehalt-punkt', ziel: '.motiv--gehalt .motiv__spanne', bei: { 0: { strokeDashoffset: 1 }, 1: { strokeDashoffset: 0 } } },
    { name: 'gehalt-punkt', gegen: 'gehalt-spanne', ziel: '.motiv--gehalt .motiv__punkt', bei: { 0: { x: -60, opacity: 0.3 }, 1: { x: 0, opacity: 1 } } },
    { name: 'eins-du', gegen: 'eins-fk', ziel: '.motiv--einsaufeins .motiv__du', bei: { 0: { x: -26 }, 1: { x: 0 } } },
    { name: 'eins-fk', gegen: 'eins-du', ziel: '.motiv--einsaufeins .motiv__fk', bei: { 0: { x: 26 }, 1: { x: 0 } } },
    { name: 'eins-wochen', gegen: 'eins-du und -fk', ziel: '.motiv--einsaufeins .motiv__woche', staffel: 0.25,
      bei: { 0: { y: 8, opacity: 0 }, 1: { y: 0, opacity: 1 } } },
    { name: 'puls-linie', gegen: 'puls-herz', ziel: '.motiv--puls .motiv__puls', bei: { 0: { strokeDashoffset: 1 }, 1: { strokeDashoffset: 0 } } },
    { name: 'puls-herz', gegen: 'puls-linie', ziel: '.motiv--puls .motiv__herz', bei: { 0: { y: 16, opacity: 0 }, 1: { y: 0, opacity: 1 } } },
    { name: 'ort-ringe', gegen: 'ort-punkt', ziel: '.motiv--ort .motiv__ring', staffel: 0.3,
      bei: { 0: { scale: 0.4, opacity: 0, transformOrigin: '50% 50%' }, 1: { scale: 1, opacity: 1, transformOrigin: '50% 50%' } } },
    { name: 'ort-punkt', gegen: 'ort-ringe', ziel: '.motiv--ort .motiv__ort', bei: { 0: { y: -20, opacity: 0 }, 1: { y: 0, opacity: 1 } } },
    { name: 'miteinander-leute', gegen: 'miteinander-mitte', ziel: '.motiv--miteinander .motiv__person',
      bei: { 0: { x: function (el) { return (cx(el) - 60) * 0.5; }, opacity: 0.35 }, 1: { x: 0, opacity: 1 } } },
    { name: 'miteinander-mitte', gegen: 'miteinander-leute', ziel: '.motiv--miteinander .motiv__mitte',
      bei: { 0: { scale: 0.3, transformOrigin: '50% 50%' }, 1: { scale: 1, transformOrigin: '50% 50%' } } },

    // karriere · Rollen
    { name: 'aeste', gegen: 'aeste-initiativen', ziel: '.motiv--aeste .motiv__ast', staffel: 0.25,
      bei: { 0: { strokeDashoffset: 1 }, 1: { strokeDashoffset: 0 } } },
    { name: 'aeste-initiativen', gegen: 'aeste', ziel: '.motiv--aeste .motiv__initiative', staffel: 0.25,
      bei: { 0: { x: 12, opacity: 0 }, 1: { x: 0, opacity: 1 } } },
    { name: 'stufen', gegen: 'stufen-gipfel', ziel: '.motiv--stufen .motiv__stufe', staffel: 0.25,
      bei: { 0: { scaleY: 0, transformOrigin: '50% 100%' }, 1: { scaleY: 1, transformOrigin: '50% 100%' } } },
    { name: 'stufen-gipfel', gegen: 'stufen', ziel: '.motiv--stufen .motiv__gipfel', bei: { 0: { y: 44, opacity: 0 }, 1: { y: 0, opacity: 1 } } },

    // karriere · Bewerbungsspur (wie business-strategy): die Bahn füllt sich nach unten, die Schritte steigen dagegen auf
    { name: 'bewerbung-fuellung', gegen: 'bewerbung-schritte', ziel: '.spur--bewerbung .spur__fuellung', zeile: '.spur--bewerbung',
      von: 'top 70%', bis: 'bottom 60%', weiche: true, bei: { 0: { scaleY: 0 }, 1: { scaleY: 1 } } },
    { name: 'bewerbung-schritte', gegen: 'bewerbung-fuellung', ziel: '.spur--bewerbung .spur__schritt', zeile: '.spur--bewerbung',
      von: 'top 78%', bis: 'bottom 60%', weiche: 0.4, staffel: 0.28, bei: { 0: { y: 34, opacity: 0.3 }, 1: { y: 0, opacity: 1 } } },

    // Startseite · Schmerzkarten (li.pain, keine .card): Scrollstrecke je Karte über zeile '.pain' (07.12.2026)
    { name: 'alltag-flaeche', gegen: 'alltag-vorhaben', ziel: '.motiv--alltag .motiv__alltag', zeile: '.pain',
      bei: { 0: { scaleX: 0, transformOrigin: '0% 50%' }, 1: { scaleX: 1, transformOrigin: '0% 50%' } } },
    { name: 'alltag-vorhaben', gegen: 'alltag-flaeche', ziel: '.motiv--alltag .motiv__vorhaben', zeile: '.pain',
      bei: { 0: { scaleX: 2.4, transformOrigin: '0% 50%' }, 1: { scaleX: 1, transformOrigin: '0% 50%' } } },
    { name: 'gehen-team', gegen: 'gehen-weg', ziel: '.motiv--gehen .motiv__team', zeile: '.pain', staffel: 0.15,
      bei: { 0: { y: 12, opacity: 0.35 }, 1: { y: 0, opacity: 1 } } },
    { name: 'gehen-weg', gegen: 'gehen-team', ziel: '.motiv--gehen .motiv__geht', zeile: '.pain', bei: { 0: { x: -40 }, 1: { x: 0 } } },
    { name: 'schulung-spitze', gegen: 'schulung-danach', ziel: '.motiv--schulung .motiv__schulung', zeile: '.pain',
      bei: { 0: { scaleY: 0.12, transformOrigin: '50% 100%' }, 1: { scaleY: 1, transformOrigin: '50% 100%' } } },
    { name: 'schulung-danach', gegen: 'schulung-spitze', ziel: '.motiv--schulung .motiv__danach', zeile: '.pain',
      bei: { 0: { scaleX: 0, transformOrigin: '0% 50%' }, 1: { scaleX: 1, transformOrigin: '0% 50%' } } },
    { name: 'zeit-last', gegen: 'zeit-rest', ziel: '.motiv--zeit .motiv__last', zeile: '.pain', staffel: 0.2,
      bei: { 0: { scaleY: 0.12, transformOrigin: '50% 100%' }, 1: { scaleY: 1, transformOrigin: '50% 100%' } } },
    { name: 'zeit-rest', gegen: 'zeit-last', ziel: '.motiv--zeit .motiv__rest', zeile: '.pain', staffel: 0.2,
      bei: { 0: { y: -14, opacity: 0 }, 1: { y: 0, opacity: 1 } } },
    { name: 'zahl-weg', gegen: 'zahl-optionen', ziel: '.motiv--zahl .motiv__weg', zeile: '.pain', bei: { 0: { strokeDashoffset: 1 }, 1: { strokeDashoffset: 0 } } },
    { name: 'zahl-optionen', gegen: 'zahl-weg', ziel: '.motiv--zahl .motiv__option', zeile: '.pain', staffel: 0.25,
      bei: { 0: { scale: 0.3, opacity: 0, transformOrigin: '50% 50%' }, 1: { scale: 1, opacity: 1, transformOrigin: '50% 50%' } } },
    { name: 'stocken-jahre', gegen: 'stocken-decke', ziel: '.motiv--stocken .motiv__jahr', zeile: '.pain', staffel: 0.2,
      bei: { 0: { scaleY: 0.12, transformOrigin: '50% 100%' }, 1: { scaleY: 1, transformOrigin: '50% 100%' } } },
    { name: 'stocken-decke', gegen: 'stocken-jahre', ziel: '.motiv--stocken .motiv__decke', zeile: '.pain',
      bei: { 0: { y: -14, opacity: 0 }, 1: { y: 0, opacity: 1 } } }
  ];

  // Allgemeine Motive (motiv--gen, change-transformation und impulse): Die Bewegung steckt in der
  // m-Klasse jedes Elements. Jedes Motiv kombiniert mindestens zwei gegenläufige Klassen
  // (z. B. m-in-down gegen m-in-up, m-grow-x gegen m-grow-y, m-slide-l gegen m-slide-r).
  [['m-in-down', { y: -14, opacity: 0 }, { y: 0, opacity: 1 }],
   ['m-in-up', { y: 14, opacity: 0 }, { y: 0, opacity: 1 }],
   ['m-grow-y', { scaleY: 0.12, transformOrigin: '50% 100%' }, { scaleY: 1, transformOrigin: '50% 100%' }],
   ['m-grow-x', { scaleX: 0, transformOrigin: '0% 50%' }, { scaleX: 1, transformOrigin: '0% 50%' }],
   ['m-shrink-x', { scaleX: 2.4, transformOrigin: '0% 50%' }, { scaleX: 1, transformOrigin: '0% 50%' }],
   ['m-draw', { strokeDashoffset: 1 }, { strokeDashoffset: 0 }],
   ['m-pop', { scale: 0.3, opacity: 0, transformOrigin: '50% 50%' }, { scale: 1, opacity: 1, transformOrigin: '50% 50%' }],
   ['m-slide-l', { x: -40, opacity: 0.3 }, { x: 0, opacity: 1 }],
   ['m-slide-r', { x: 40, opacity: 0.3 }, { x: 0, opacity: 1 }]
  ].forEach(function (g) {
    SZENEN.push({ name: 'gen-' + g[0], gegen: 'Gegenklasse im selben Motiv', ziel: '.motiv--gen .' + g[0], staffel: 0.18, bei: { 0: g[1], 1: g[2] } });
  });

  // data-karten="aus": Bereich, den schon ein anderes Skript bewegt (Startseite: Fallzeilen über site.js), bleibt außen vor.
  function belegt(el) { return el.classList.contains('reveal') || /transform/.test(el.getAttribute('style') || '') || !!el.closest('[data-karten="aus"]'); }
  function auf(obj, el) { var o = {}; Object.keys(obj).forEach(function (k) { o[k] = typeof obj[k] === 'function' ? obj[k](el) : obj[k]; }); return o; }

  SZENEN.forEach(function (sz) {
    if (!sz.gegen) console.warn('[karten] Szene ohne Gegenstück:', sz.name);
    var ziele = Array.prototype.slice.call(document.querySelectorAll(sz.ziel)).filter(function (el) {
      if (belegt(el)) { console.warn('[karten] übersprungen, schon bewegt:', sz.name, el); return false; }
      return true;
    });
    var gruppen = new Map();
    ziele.forEach(function (el) {
      var z = el.closest(sz.zeile || K) || el;
      if (!gruppen.has(z)) gruppen.set(z, []);
      gruppen.get(z).push(el);
    });
    gruppen.forEach(function (els, z) {
      var tl = gsap.timeline({ scrollTrigger: { trigger: z, start: sz.von || V, end: sz.bis || B, scrub: sz.weiche || 0.5, invalidateOnRefresh: true } });
      els.forEach(function (el, i) {
        tl.fromTo(el, auf(sz.bei[0], el), Object.assign(auf(sz.bei[1], el), { ease: 'none', duration: 1 }), i * (sz.staffel || 0));
      });
    });
  });

  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
