(function () {
  'use strict';
  if (!window.gsap || !window.ScrollTrigger) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return; // Endzustände stehen im CSS

  gsap.registerPlugin(ScrollTrigger);

  function vennBuehne() { return document.querySelector('[data-venn] .venn__buehne'); }
  function vennQuer() { var b = vennBuehne(); return b && b.offsetWidth > b.offsetHeight; }
  function vennWeg() {   // wie site.js: halbe Überlappung plus Luft, quer nie breiter als die Spalte
    var b = vennBuehne(), k = b && b.querySelector('.venn__kreis'); if (!k) return 0;
    var s = k.offsetWidth * 0.14 + 16;
    if (vennQuer()) s = Math.min(s, Math.max(0, (b.parentNode.clientWidth - b.offsetWidth) / 2));
    return s;
  }
  var vennEntscheid = null;   // einmal beim Start prüfen; später setzen wir die Fäden selbst
  function vennFrei() {   // site.js hat die Fäden schon vorbereitet? Dann nicht doppelt bewegen.
    if (vennEntscheid === null) {
      var l = document.querySelector('[data-venn] .venn__faden line');
      vennEntscheid = !!l && !l.style.strokeDasharray;
    }
    return vennEntscheid;
  }

  var SZENEN = [
    // 0 · Venn-Einstieg auf Unterseiten. Auf der Startseite bewegt site.js die Kreise; dessen Modul läuft
    //     aber nur dort (bricht ohne Startseiten-Elemente ab). Hier dieselbe Choreografie, nur wenn site.js sie nicht übernommen hat.
    { name: 'venn-strategie', gegen: 'venn-kultur', ziel: '[data-venn] .venn__kreis--strategie', auf: '[data-venn] .venn__buehne',
      wenn: vennFrei, von: 'center bottom', bis: 'center 55%', weiche: true,
      bei: { 0: { x: function () { return vennQuer() ? -vennWeg() : 0; }, y: function () { return vennQuer() ? 0 : -vennWeg(); } }, 1: { x: 0, y: 0 } } },
    { name: 'venn-kultur', gegen: 'venn-strategie', ziel: '[data-venn] .venn__kreis--kultur', auf: '[data-venn] .venn__buehne',
      wenn: vennFrei, von: 'center bottom', bis: 'center 55%', weiche: true,
      bei: { 0: { x: function () { return vennQuer() ? vennWeg() : 0; }, y: function () { return vennQuer() ? 0 : vennWeg(); } }, 1: { x: 0, y: 0 } } },
    { name: 'venn-faeden', gegen: 'venn-strategie und -kultur', ziel: '[data-venn] .venn__faden line', auf: '[data-venn] .venn__buehne',
      wenn: vennFrei, von: 'center 85%', bis: 'center 55%', weiche: true,
      bei: { 0: { strokeDasharray: '1 1', strokeDashoffset: 1 }, 1: { strokeDasharray: '1 1', strokeDashoffset: 0 } } },
    { name: 'venn-knoten', gegen: 'venn-faeden', ziel: '[data-venn] .venn__knoten', auf: '[data-venn] .venn__buehne',
      wenn: vennFrei, von: 'center 62%', bis: 'center 55%', weiche: true,
      bei: { 0: { opacity: 0 }, 1: { opacity: 1 } } },

    // 4 · Berater-Karten, kleine Bildmetaphern (bewusst leise)
    { name: 'overhead-haus', gegen: 'overhead-ihr', ziel: '.bild--overhead .bild__haus', zeile: '.berater-karte',
      von: 'top 88%', bis: 'top 40%', weiche: 0.5, staffel: 0.35, umgekehrt: true,
      bei: { 0: { y: -18, opacity: 0 }, 1: { y: 0, opacity: 1 } } },
    { name: 'overhead-ihr', gegen: 'overhead-haus', ziel: '.bild--overhead .bild__ihr', zeile: '.berater-karte',
      von: 'top 88%', bis: 'top 40%', weiche: 0.5,
      bei: { 0: { scaleY: 1.7, transformOrigin: '50% 100%' }, 1: { scaleY: 1, transformOrigin: '50% 100%' } } },
    { name: 'standard-kopie', gegen: 'standard-vorlage', ziel: '.bild--standard .bild__folie--kopie', zeile: '.berater-karte',
      von: 'top 88%', bis: 'top 40%', weiche: 0.5,
      bei: { 0: { x: function (el) { return 4 - el.querySelector('rect').x.baseVal.value; }, opacity: 0.3 }, 1: { x: 0, opacity: 1 } } },
    { name: 'standard-vorlage', gegen: 'standard-kopie', ziel: '.bild--standard .bild__folie--vorlage', zeile: '.berater-karte',
      von: 'top 88%', bis: 'top 40%', weiche: 0.5,
      bei: { 0: { y: 8 }, 1: { y: 0 } } },
    { name: 'abgang-team', gegen: 'abgang-sie', ziel: '.bild--abgang .bild__team', zeile: '.berater-karte',
      von: 'top 80%', bis: 'top 30%', weiche: 0.5, staffel: 0.2, umgekehrt: true,
      bei: { 0: { x: -34, opacity: 1 }, 1: { x: 0, opacity: 0.35 } } },
    { name: 'abgang-sie', gegen: 'abgang-team', ziel: '.bild--abgang .bild__sie', zeile: '.berater-karte',
      von: 'top 80%', bis: 'top 30%', weiche: 0.5,
      bei: { 0: { y: -12, opacity: 0.4 }, 1: { y: 0, opacity: 1 } } },

    // 5 · Change-Karten
    { name: 'strategie-aeste', gegen: 'strategie-initiativen', ziel: '.bild--strategie .bild__ast', zeile: '.berater-karte',
      von: 'top 88%', bis: 'top 40%', weiche: 0.5, staffel: 0.25,
      bei: { 0: { strokeDashoffset: 60 }, 1: { strokeDashoffset: 0 } } },
    { name: 'strategie-initiativen', gegen: 'strategie-aeste', ziel: '.bild--strategie .bild__initiative', zeile: '.berater-karte',
      von: 'top 80%', bis: 'top 35%', weiche: 0.5, staffel: 0.25,
      bei: { 0: { x: 10, opacity: 0 }, 1: { x: 0, opacity: 1 } } },
    { name: 'bleiben-spur', gegen: 'bleiben-workshop', ziel: '.bild--bleiben .bild__spur', zeile: '.berater-karte',
      von: 'top 88%', bis: 'top 35%', weiche: 0.5,
      bei: { 0: { scaleX: 0, transformOrigin: '0% 50%' }, 1: { scaleX: 1, transformOrigin: '0% 50%' } } },
    { name: 'bleiben-begleiter', gegen: 'bleiben-workshop', ziel: '.bild--bleiben .bild__begleiter', zeile: '.berater-karte',
      von: 'top 88%', bis: 'top 35%', weiche: 0.5,
      bei: { 0: { x: -86 }, 1: { x: 0 } } },
    { name: 'bleiben-workshop', gegen: 'bleiben-begleiter', ziel: '.bild--bleiben .bild__workshop', zeile: '.berater-karte',
      von: 'top 88%', bis: 'top 35%', weiche: 0.5,
      bei: { 0: { y: -8, opacity: 1 }, 1: { y: 0, opacity: 0.5 } } },
    { name: 'messbar-balken', gegen: 'messbar-ziel', ziel: '.bild--messbar .bild__balken', zeile: '.berater-karte',
      von: 'top 88%', bis: 'top 35%', weiche: 0.5, staffel: 0.3,
      bei: { 0: { scaleY: 0.15, transformOrigin: '50% 100%' }, 1: { scaleY: 1, transformOrigin: '50% 100%' } } },
    { name: 'messbar-ziel', gegen: 'messbar-balken', ziel: '.bild--messbar .bild__ziel', zeile: '.berater-karte',
      von: 'top 88%', bis: 'top 55%', weiche: 0.5,
      bei: { 0: { y: -10, opacity: 0 }, 1: { y: 0, opacity: 1 } } },

    // 1 · USP-Zeilen: Nummer steigt von unten, Text sinkt von oben ein
    { name: 'usp-nummer', gegen: 'usp-text', ziel: '.usp__nr', zeile: '.usp__zeile',
      von: 'top 92%', bis: 'top 40%', weiche: 0.6,
      bei: { 0: { yPercent: 45, opacity: 0.2 }, 1: { yPercent: 0, opacity: 1 } } },
    { name: 'usp-text', gegen: 'usp-nummer', ziel: '.usp__text', zeile: '.usp__zeile',
      von: 'top 92%', bis: 'top 45%', weiche: 0.6,
      bei: { 0: { y: -26, opacity: 0.35 }, 1: { y: 0, opacity: 1 } } },

    // 2 · Spur: die Bahn füllt sich in Leserichtung, die Schritte steigen quer dazu auf
    { name: 'spur-fuellung-quer', gegen: 'spur-schritte', ziel: '.spur__fuellung', auf: '.spur', breite: 'ab860',
      von: 'top 78%', bis: 'bottom 55%', weiche: true,
      bei: { 0: { scaleX: 0 }, 1: { scaleX: 1 } } },
    { name: 'spur-fuellung-laengs', gegen: 'spur-schritte', ziel: '.spur__fuellung', auf: '.spur', breite: 'bis859',
      von: 'top 70%', bis: 'bottom 60%', weiche: true,
      bei: { 0: { scaleY: 0 }, 1: { scaleY: 1 } } },
    { name: 'spur-schritte', gegen: 'spur-fuellung-quer und -laengs', ziel: '.spur__schritt', auf: '.spur',
      von: 'top 78%', bis: 'bottom 55%', weiche: 0.4, staffel: 0.28,
      bei: { 0: { y: 34, opacity: 0.3 }, 1: { y: 0, opacity: 1 } } },

    // 3 · Ergebnisse: Zahl wandert zur Mitte, Text kommt von unten dagegen
    { name: 'ergebnis-zahl', gegen: 'ergebnis-text', ziel: '.ergebnis__zahl', zeile: '.ergebnis__zeile',
      von: 'top 95%', bis: 'top 35%', weiche: 0.8,
      bei: { 0: { xPercent: function (el) { return el.closest('.ergebnis__zeile--gespiegelt') ? 14 : -14; }, scale: 0.86 },
             1: { xPercent: 0, scale: 1 } } },
    { name: 'ergebnis-text', gegen: 'ergebnis-zahl', ziel: '.ergebnis__text', zeile: '.ergebnis__zeile',
      von: 'top 90%', bis: 'top 40%', weiche: 0.8,
      bei: { 0: { y: 48, opacity: 0.35 }, 1: { y: 0, opacity: 1 } } }
  ];

  // Konflikte hart abfangen: Elemente mit eigener Transform (CSS-Staffel .reveal
  // oder Inline-Transform) bekommen keine zweite. Überspringen und melden.
  function belegt(el) {
    return el.classList.contains('reveal') || /transform/.test(el.getAttribute('style') || '');
  }

  function wert(v, el) { return typeof v === 'function' ? v(el) : v; }
  function auflösen(obj, el) {
    var aus = {};
    Object.keys(obj).forEach(function (k) { aus[k] = wert(obj[k], el); });
    return aus;
  }

  function baue(sz) {
    if (sz.wenn && !sz.wenn()) return;
    if (!sz.gegen) console.warn('[bereich] Szene ohne Gegenstück:', sz.name);
    var ziele = Array.prototype.slice.call(document.querySelectorAll(sz.ziel)).filter(function (el) {
      if (belegt(el)) { console.warn('[bereich] übersprungen, schon bewegt:', sz.name, el); return false; }
      return true;
    });
    if (!ziele.length) return;

    if (sz.zeile) {
      // je Zeile eine eigene Strecke; mehrere Ziele in derselben Zeile werden gestaffelt
      var gruppen = new Map();
      ziele.forEach(function (el) {
        var zeile = el.closest(sz.zeile) || el;
        if (!gruppen.has(zeile)) gruppen.set(zeile, []);
        gruppen.get(zeile).push(el);
      });
      gruppen.forEach(function (els, zeile) {
        if (sz.umgekehrt) els = els.slice().reverse();
        var tl = gsap.timeline({
          scrollTrigger: { trigger: zeile, start: sz.von, end: sz.bis, scrub: sz.weiche, invalidateOnRefresh: true }
        });
        els.forEach(function (el, i) {
          tl.fromTo(el, auflösen(sz.bei[0], el), Object.assign(auflösen(sz.bei[1], el), { ease: 'none', duration: 1 }), i * (sz.staffel || 0));
        });
      });
      return;
    }

    // alle Ziele auf einer gemeinsamen Strecke, gestaffelt
    var tl = gsap.timeline({
      scrollTrigger: { trigger: document.querySelector(sz.auf), start: sz.von, end: sz.bis, scrub: sz.weiche, invalidateOnRefresh: true }
    });
    ziele.forEach(function (el, i) {
      tl.fromTo(el, auflösen(sz.bei[0], el), Object.assign(auflösen(sz.bei[1], el), { ease: 'none', duration: 1 }), i * (sz.staffel || 0));
    });
  }

  var mm = gsap.matchMedia();
  mm.add({ breit: '(min-width: 860px)', schmal: '(max-width: 859px)' }, function (ctx) {
    document.documentElement.classList.add('js-bewegung');
    SZENEN.forEach(function (sz) {
      if (sz.breite === 'ab860' && !ctx.conditions.breit) return;
      if (sz.breite === 'bis859' && !ctx.conditions.schmal) return;
      baue(sz);
    });
  });

  // Schriften verschieben Zeilenhöhen: danach Marken neu messen
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
