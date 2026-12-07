(function () {
  'use strict';
  var band = document.querySelector('.hero-seq');
  if (!band) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reduce.matches) return;

  var ANZAHL = 61;
  /* Bewegungs-Tabelle (Laurenz: „startet mit Bewegung zu spät“): Der Clip läuft erst langsam an. Statt den
     Scroll linear auf die Bildnummer zu legen, folgt der Index der aufsummierten Bildänderung je Frame
     (gemessen an m/001–061). So bewegt sich die Welle ab dem ersten Scroll-Pixel gleichmäßig. */
  var BEWEGUNG = [0.000,0.004,0.008,0.012,0.017,0.024,0.032,0.039,0.048,0.057,0.069,0.081,0.094,0.107,0.121,0.137,0.154,0.171,0.189,0.208,0.229,0.250,0.272,0.296,0.319,0.342,0.365,0.387,0.410,0.432,0.455,0.478,0.501,0.524,0.548,0.572,0.595,0.620,0.644,0.669,0.697,0.720,0.743,0.766,0.790,0.809,0.828,0.847,0.863,0.878,0.894,0.909,0.921,0.935,0.946,0.955,0.966,0.976,0.981,0.992,1.000];
  function bildZu(p) {
    var i = 0;
    while (i < ANZAHL - 1 && BEWEGUNG[i + 1] <= p) i++;
    return i;
  }
  var klein = window.matchMedia('(max-width: 767.98px)').matches;
  var ordner = 'assets/hero-faeden/' + (klein ? 'm' : 'd') + '/';
  var BREITE = klein ? 768 : 1280, HOEHE = klein ? 300 : 500;

  var canvas = document.createElement('canvas');
  canvas.className = 'hero-seq__canvas';
  canvas.width = BREITE; canvas.height = HOEHE;
  canvas.setAttribute('aria-hidden', 'true');
  band.appendChild(canvas);
  var ctx = canvas.getContext('2d');

  var bilder = new Array(ANZAHL), geladen = 0, letzter = -1, bereit = false;
  function pfad(i) { return ordner + String(i + 1).padStart(3, '0') + '.webp'; }

  /* Laden: erst Frame 1, damit sofort etwas steht, dann der Rest der Reihe nach. */
  function lade(i) {
    var img = new Image();
    img.decoding = 'async';
    img.onload = function () {
      bilder[i] = img; geladen++;
      if (i === 0) { bereit = true; band.classList.add('is-seq'); zeichne(true); }
      else if (geladen === ANZAHL) zeichne(true);
    };
    img.src = pfad(i);
  }
  lade(0);
  for (var i = 1; i < ANZAHL; i++) lade(i);

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  /* Nächstes geladenes Bild zum gewünschten Index (falls ein Frame noch fehlt). */
  function naechstes(idx) {
    for (var d = 0; d < ANZAHL; d++) {
      if (bilder[idx - d]) return idx - d;
      if (bilder[idx + d]) return idx + d;
    }
    return -1;
  }

  var ticking = false, sichtbar = true;
  function zeichne(erzwingen) {
    ticking = false;
    if (!bereit || !sichtbar) return;
    var r = band.getBoundingClientRect();
    var strecke = r.bottom + window.scrollY;            /* Seitenanfang bis Unterkante Hero (die Ebene füllt den Hero) */
    var p = clamp(window.scrollY / (strecke * 0.7));   /* Welle ist durch, bevor der Hero ganz verlassen ist */
    var idx = naechstes(bildZu(p));
    band.style.setProperty('--seq-y', (-24 * p).toFixed(1) + 'px');
    if (idx < 0 || (idx === letzter && !erzwingen)) return;
    letzter = idx;
    ctx.clearRect(0, 0, BREITE, HOEHE);
    ctx.drawImage(bilder[idx], 0, 0, BREITE, HOEHE);
  }
  function anstossen() { if (!ticking) { ticking = true; requestAnimationFrame(function () { zeichne(false); }); } }
  window.addEventListener('scroll', anstossen, { passive: true });
  window.addEventListener('resize', anstossen);

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e) { sichtbar = e[0].isIntersecting; if (sichtbar) anstossen(); }).observe(band);
  }
})();
