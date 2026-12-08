(function () {
  if (!window.gsap || !window.ScrollTrigger) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  gsap.registerPlugin(ScrollTrigger);

  var SZENE = { name: 'schiene-reihe', gegen: 'schiene-fortschritt', scrub: 0.6,
                start: 'center center', bei: { 0: { x: 0 }, 1: { x: 'ende' } } };

  document.querySelectorAll('.schiene').forEach(function (schiene) {
    var leiste = schiene.querySelector('.schiene__leiste');
    var spur = schiene.querySelector('.schiene__spur');
    var linie = schiene.querySelector('.schiene__fortschritt span');
    if (!leiste || !spur) return;
    if (spur.style.transform) { console.warn('[schiene] übersprungen, schon bewegt:', spur); return; }
    schiene.classList.add('schiene--scrub');

    function weg() {
      var cs = getComputedStyle(leiste);
      var innen = leiste.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      return Math.max(0, spur.scrollWidth - innen);
    }
    var tl = gsap.timeline({
      scrollTrigger: {
        trigger: schiene, start: SZENE.start, end: function () { return '+=' + weg(); },
        pin: true, scrub: SZENE.scrub, anticipatePin: 1, invalidateOnRefresh: true, refreshPriority: 1
      }
    });
    tl.fromTo(spur, { x: 0 }, { x: function () { return -weg(); }, ease: 'none' }, 0);
    if (linie) tl.fromTo(linie, { scaleX: 0 }, { scaleX: 1, ease: 'none' }, 0);

    /* Tastatur: Springt der Fokus auf einen Link in einer Karte außerhalb des Bildes, scrollt die Seite
       an die Stelle, an der diese Karte sichtbar ist (statt dass der Browser die Leiste seitlich verschiebt). */
    leiste.addEventListener('scroll', function () { if (leiste.scrollLeft) leiste.scrollLeft = 0; });
    leiste.addEventListener('focusin', function (e) {
      leiste.scrollLeft = 0;
      var karten = Array.prototype.slice.call(spur.children);
      var karte = karten.filter(function (k) { return k.contains(e.target); })[0];
      var st = tl.scrollTrigger;
      if (!karte || !st || karten.length < 2) return;
      var anteil = Math.min(1, Math.max(0, (karte.offsetLeft - karten[0].offsetLeft) / Math.max(1, weg())));
      var ziel = st.start + (st.end - st.start) * anteil;
      // erst nach dem eigenen Scroll des Browsers zum Fokus, sonst überschreibt er die Position
      setTimeout(function () { leiste.scrollLeft = 0; window.scrollTo(0, ziel); }, 60);
    });
  });

  ScrollTrigger.sort();
  ScrollTrigger.refresh();
  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
