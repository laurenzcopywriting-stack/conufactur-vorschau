(function () {
  var hero = document.querySelector('.hero--solo');
  if (!hero || !window.matchMedia) return;
  var h1 = hero.querySelector('h1'), row = hero.querySelector('.hero__row'), kicker = hero.querySelector('.kicker');
  if (!h1 || !row) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reduce.matches) return;
  var cv = document.createElement('canvas');
  if (!cv.getContext) return;
  var ctx = cv.getContext('2d');
  if (!ctx) return;

  var root = document.documentElement;
  var SAND = [201, 180, 142], WEISS = [240, 236, 228];
  var messen = /[?&]messen\b/.test(location.search);   // ?messen: Zeichenzeit pro Frame in window.heroFadenZeit

  /* ---------- Doppelanimation abfangen (gleiches Prinzip wie konflikt() in site.js) ---------- */
  function konflikt(el, name) {
    var cs = getComputedStyle(el);
    var trans = (cs.transitionProperty || '') + '';
    var grund = /transform/.test(el.getAttribute('style') || '') ? 'trägt schon eine Inline-Transform'
      : (cs.animationName && cs.animationName !== 'none') ? 'hat eine CSS-Animation'
      : (/transform|opacity|all/.test(trans) && parseFloat(cs.transitionDuration) > 0) ? 'hat eine CSS-Transition'
      : (el.closest && el.closest('.reveal')) ? 'ist (in) einem .reveal'
      : '';
    if (grund) { console.warn('[Hero-Fäden] übersprungen (' + grund + '):', name, el); return true; }
    return false;
  }

  cv.className = 'hero-faden__feld';
  cv.setAttribute('aria-hidden', 'true');
  hero.insertBefore(cv, hero.firstChild);
  if (konflikt(hero, 'hero') || konflikt(cv, 'canvas')) { hero.removeChild(cv); return; }
  root.classList.add('hero-faden-an');

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function smooth(v) { return v * v * (3 - 2 * v); }
  function kf(arr, t) {
    if (t <= arr[0][0]) return arr[0][1];
    for (var i = 1; i < arr.length; i++) {
      if (t <= arr[i][0]) { var a = arr[i - 1], b = arr[i]; return a[1] + (b[1] - a[1]) * smooth((t - a[0]) / (b[0] - a[0])); }
    }
    return arr[arr.length - 1][1];
  }

  /* ---------- Bewegung als Datensatz ----------
     t = Fortschritt der Hero-Strecke: 0 = ganz oben, 1 = die Doppellinie steht im oberen Drittel des Bildschirms.
     Werte: krone = Lage der Wellenkrone in Hero-Breiten (links außerhalb bis rechts außerhalb), hub = Ausschlag in
     Pixeln, gewebe = Deckkraft der senkrechten Fadenstücke, buendeln = 0 freies Feld … 1 alles auf der Doppellinie,
     deck = Deckkraft des ganzen Feldes. Zu heftig? Zahl kleiner machen. */
  var SZENEN = {
    krone:   { kf: [[0, -0.2], [0.62, 1.2]],
               gegen: 'hub: Die Krone wandert nach rechts, der Ausschlag geht quer dazu, Sand nach oben, Off-white nach unten' },
    hub:     { kf: [[0, 0], [0.06, 1], [0.5, 1], [0.66, 0.25], [0.8, 0]], px: [18, 34],
               gegen: 'Sand hebt sich, Off-white senkt sich (gleich weit), so kreuzen sich Nachbarfäden in der Welle' },
    gewebe:  { kf: [[0, 0], [0.08, 1], [0.55, 1], [0.66, 0]],
               gegen: 'krone: die Stücke erscheinen hinter der Krone und verblassen, während sie weiterzieht' },
    buendeln:{ kf: [[0.42, 0], [1, 1]], staffel: 0.22,
               gegen: 'krone: Die Welle lief nach rechts, das Feld sinkt danach nach unten zusammen, links zuerst' },
    deck:    { kf: [[0, 1], [0.9, 1], [1, 0]],
               gegen: 'Linien-Szene: Wenn die Stränge auf der Doppellinie liegen, übernimmt das SVG aus site.js' }
  };

  /* ---------- Fadenfeld (nur bei Größenwechsel) ---------- */
  var geo = null, faeden = [], maske = null, dpr = 1;
  function rnd(i, k) { var x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); }   // fester Zufall je Faden

  function measure() {
    var hr = hero.getBoundingClientRect(), rr = row.getBoundingClientRect();
    var W = hero.clientWidth, H = hero.offsetHeight;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    var lineTop = rr.top - hr.top;
    var yS = lineTop + 0.75, yK = lineTop + 6.25;   // exakt wie site.js: Sand 1,5 px oben, Kultur 1 px darunter
    var top = Math.max(16, H * 0.06), bottom = lineTop - 18;
    var n = W < 560 ? 70 : W < 1000 ? 120 : 160;

    faeden = [];
    for (var i = 0; i < n; i++) {
      var sand = i % 2 === 0;
      var u = (i + 0.5) / n;
      faeden.push({
        sand: sand,
        y: top + (bottom - top) * u,
        ziel: sand ? yS : yK,
        a: 0.15 + 0.35 * rnd(i, 1),                     // Deckkraft 0,15 … 0,5
        w: 0.6 + 0.6 * rnd(i, 2),                       // Stärke 0,6 … 1,2 px
        hub: 0.6 + 0.4 * rnd(i, 3),
        // Verwirbelung: zwei langsame Sinuslagen, Phase gleitet über die Fäden, damit Nachbarn ähnlich laufen
        p1: u * 5.2 + rnd(i, 4) * 0.6, p2: u * 9.1 + rnd(i, 5) * 0.9,
        v1: 2 + 3 * rnd(i, 6), v2: 1 + 2 * rnd(i, 7)
      });
    }

    // Maske: Kicker und Überschrift (plus weicher Rand) nehmen dem Feld rund 80 % Deckkraft.
    maske = document.createElement('canvas');
    maske.width = cv.width; maske.height = cv.height;
    var m = maske.getContext('2d');
    m.scale(dpr, dpr);
    var feder = W < 560 ? 18 : 34;
    [kicker, h1].forEach(function (el) {
      if (!el) return;
      var rects = el.getClientRects ? el.getClientRects() : [el.getBoundingClientRect()];
      var range = document.createRange(); range.selectNodeContents(el);
      var zeilen = range.getClientRects();
      [].forEach.call(zeilen.length ? zeilen : rects, function (r) {
        if (r.width < 1) return;
        // Schatten-Trick für weiche Kanten ohne ctx.filter: Rechteck außerhalb zeichnen, nur sein Schatten fällt ins Bild
        m.save();
        m.shadowColor = 'rgba(0,0,0,0.8)'; m.shadowBlur = feder * dpr; m.shadowOffsetX = 100000 * dpr;
        m.fillStyle = '#000';
        m.fillRect(r.left - hr.left - 100000 - 6, r.top - hr.top - 4, r.width + 12, r.height + 8);
        m.restore();
      });
    });

    var rowPage = rr.top + window.scrollY;
    geo = { W: W, H: H, yS: yS, yK: yK, ende: Math.max(240, rowPage - window.innerHeight * 0.3), top: top, bottom: bottom, n: n };
  }

  /* ---------- Zeichnen (nur bei Scrolländerung) ---------- */
  var xs = [];
  function stuetzstellen(W, kx, sig) {
    // grob (28 px) im ruhigen Feld, fein (6 px) im Wellenbereich
    xs.length = 0;
    var a = kx - 3 * sig, b = kx + 3 * sig, x = 0;
    while (x < W) { xs.push(x); x += (x >= a && x <= b) ? 6 : 28; }
    xs.push(W);
  }
  function rgba(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a.toFixed(3) + ')'; }

  var lastT = -1, sichtbar = true, zeit = { letzte: 0, max: 0, summe: 0, n: 0 };
  function draw() {
    ticking = false;
    if (!geo || !sichtbar) return;
    var t = clamp(window.scrollY / geo.ende);
    var q = Math.round(t * 2000) / 2000;
    if (q === lastT) return;
    lastT = q;
    var t0 = messen ? performance.now() : 0;

    var W = geo.W, H = geo.H;
    var deck = kf(SZENEN.deck.kf, q);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    if (deck <= 0.001) { cv.style.visibility = 'hidden'; return; }
    cv.style.visibility = '';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var kx = kf(SZENEN.krone.kf, q) * W;
    var sig = Math.max(70, W * 0.11);
    var hubPx = kf(SZENEN.hub.kf, q) * (W < 560 ? SZENEN.hub.px[0] : SZENEN.hub.px[1]);
    var gew = kf(SZENEN.gewebe.kf, q);
    var bq = SZENEN.buendeln, st = bq.staffel;
    stuetzstellen(W, kx, sig);
    var nx = xs.length;
    // je Stützstelle: Hüllkurve der Welle und Bündelungsgrad (links früher als rechts)
    var env = new Float32Array(nx), bnd = new Float32Array(nx);
    for (var j = 0; j < nx; j++) {
      var d = (xs[j] - kx) / sig;
      env[j] = Math.exp(-d * d);
      var lauf = q - st * (xs[j] / W) * (1 - q);   // Staffel schrumpft gegen Ende, damit bei t = 1 alles liegt
      bnd[j] = smooth(clamp((lauf - bq.kf[0][0]) / (bq.kf[1][0] - bq.kf[0][0])));
    }

    // Fäden in Klassen sammeln (Farbe × Deckkraft-Stufe), damit nur wenige stroke()-Aufrufe nötig sind
    var klassen = {};
    var ys = new Float32Array(nx);
    for (var i = 0; i < faeden.length; i++) {
      var fd = faeden[i];
      var richtung = fd.sand ? -1 : 1;              // gegenläufig: Sand nach oben, Off-white nach unten
      for (j = 0; j < nx; j++) {
        var x = xs[j];
        var wirbel = Math.sin(x * 0.0042 + fd.p1) * fd.v1 + Math.sin(x * 0.011 + fd.p2) * fd.v2;
        var frei = fd.y + wirbel * (1 - 0.5 * env[j]) + richtung * hubPx * fd.hub * env[j];
        ys[j] = frei + (fd.ziel - frei) * bnd[j];
      }
      var stufe = Math.round(fd.a * 10) / 10, wst = fd.w > 0.9 ? 1 : 0;
      var key = (fd.sand ? 's' : 'w') + stufe + '_' + wst;
      var p = klassen[key] || (klassen[key] = { sand: fd.sand, a: stufe, w: wst ? 1.1 : 0.7, path: new Path2D() });
      p.path.moveTo(xs[0], ys[0]);
      for (j = 1; j < nx; j++) p.path.lineTo(xs[j], ys[j]);
    }
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    Object.keys(klassen).forEach(function (k) {
      var c = klassen[k];
      ctx.lineWidth = c.w;
      ctx.strokeStyle = rgba(c.sand ? SAND : WEISS, c.a * deck);
      ctx.stroke(c.path);
    });

    // Glanz entlang der Krone: dieselben Fäden noch einmal, mit einem waagerechten Verlauf, der nur an der Krone deckt
    if (hubPx > 0.5 && kx > -3 * sig && kx < W + 3 * sig) {
      ['s', 'w'].forEach(function (farbe) {
        var gr = ctx.createLinearGradient(kx - 2 * sig, 0, kx + 2 * sig, 0);
        var c = farbe === 's' ? SAND : WEISS;
        gr.addColorStop(0, rgba(c, 0)); gr.addColorStop(0.35, rgba(c, 0.08 * deck));
        gr.addColorStop(0.5, rgba(c, 0.42 * deck * (hubPx / SZENEN.hub.px[1] + 0.2)));
        gr.addColorStop(0.65, rgba(c, 0.08 * deck)); gr.addColorStop(1, rgba(c, 0));
        ctx.strokeStyle = gr; ctx.lineWidth = 0.9;
        Object.keys(klassen).forEach(function (k) { if (k.charAt(0) === farbe) ctx.stroke(klassen[k].path); });
      });
    }

    // Gewebe hinter der Krone: kurze senkrechte Stücke in Leinwandbindung (Schachbrett), sie erscheinen und verblassen
    if (gew > 0.01) {
      var sp = W < 560 ? 11 : 13, zeile = W < 560 ? 15 : 18;
      var xa = Math.max(0, kx - 2.6 * sig), xb = Math.min(W, kx - 0.15 * sig);
      var gS = new Path2D(), gW = new Path2D();
      var i0 = Math.ceil(xa / sp);
      for (var ci = i0; ci * sp <= xb; ci++) {
        var gx = ci * sp;
        var dd = (gx - (kx - 1.1 * sig)) / (0.9 * sig);
        var e = Math.exp(-dd * dd) * gew;            // am dichtesten ein Stück hinter der Krone
        if (e < 0.06) continue;
        var bLok = smooth(clamp((q - st * (gx / W) * (1 - q) - bq.kf[0][0]) / (bq.kf[1][0] - bq.kf[0][0])));
        var len = 4 + 9 * e;
        for (var ri = 0, gy = geo.top + zeile * 0.5; gy < geo.bottom; ri++, gy += zeile) {
          if ((ci + ri) % 2) continue;
          var yy = gy + Math.sin(gx * 0.0042 + ri * 0.7) * 3;
          yy = yy + (geo.yS - yy) * bLok;
          var pth = (ri % 4 === 0) ? gS : gW;
          pth.moveTo(gx, yy - len / 2); pth.lineTo(gx, yy + len / 2);
        }
      }
      ctx.lineWidth = 0.8;
      ctx.strokeStyle = rgba(SAND, 0.55 * gew * deck); ctx.stroke(gS);
      ctx.strokeStyle = rgba(WEISS, 0.42 * gew * deck); ctx.stroke(gW);
    }

    // Maske über dem Text: Deckkraft dort herausnehmen (Kontrast der Schrift bleibt)
    if (maske) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'destination-out';
      ctx.drawImage(maske, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
    }

    if (messen) {
      var ms = performance.now() - t0;
      zeit.letzte = ms; zeit.max = Math.max(zeit.max, ms); zeit.summe += ms; zeit.n++;
      window.heroFadenZeit = { letzte: ms, max: zeit.max, mittel: zeit.summe / zeit.n, frames: zeit.n, faeden: faeden.length };
    }
  }

  var ticking = false, measuring = false;
  function request() { if (!ticking) { ticking = true; window.requestAnimationFrame(draw); } }
  function remeasure() { measuring = false; measure(); lastT = -1; request(); }
  function scheduleMeasure() { if (!measuring) { measuring = true; window.requestAnimationFrame(remeasure); } }
  function aus() {   // reduzierte Bewegung während der Sitzung: Canvas weg, die ruhigen Linien bleiben
    window.removeEventListener('scroll', request);
    window.removeEventListener('resize', scheduleMeasure);
    if (cv.parentNode) cv.parentNode.removeChild(cv);
    root.classList.remove('hero-faden-an');
    geo = null;
  }
  // Pausieren, solange der Hero nicht im Bild ist
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      sichtbar = es[0].isIntersecting;
      if (sichtbar) { lastT = -1; request(); }
    }).observe(hero);
  }
  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', scheduleMeasure);
  window.addEventListener('load', scheduleMeasure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(scheduleMeasure);
  if ('ResizeObserver' in window) new ResizeObserver(scheduleMeasure).observe(hero);
  if (reduce.addEventListener) reduce.addEventListener('change', function () { if (reduce.matches) aus(); });
  measure();
  request();
})();
