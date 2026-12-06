(function () {
  var hero = document.querySelector('.hero--solo');
  if (!hero || !window.matchMedia || !document.createElementNS) return;
  var h1 = hero.querySelector('h1'), row = hero.querySelector('.hero__row'), wrap = hero.querySelector('.wrap');
  if (!h1 || !row || !wrap) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var schmal = window.matchMedia('(max-width: 639.98px)');   // gleiche Grenze wie das Band im CSS („Hero-Fäden“)
  if (reduce.matches) return;

  var root = document.documentElement;
  var NS = 'http://www.w3.org/2000/svg';

  var belegt = [];
  function konflikt(el, name) {
    var cs = getComputedStyle(el);
    var trans = (cs.transitionProperty || '') + '';
    var hasTransition = /transform|opacity|stroke-dashoffset|all/.test(trans) && parseFloat(cs.transitionDuration) > 0;
    var inlineTransform = /transform/.test(el.getAttribute('style') || '') || el.hasAttribute('transform');
    var grund = belegt.indexOf(el) !== -1 ? 'schon von einer Szene belegt'
      : inlineTransform ? 'trägt schon eine Transform'
      : (cs.animationName && cs.animationName !== 'none') ? 'hat eine CSS-Animation'
      : hasTransition ? 'hat eine CSS-Transition'
      : (el.closest && el.closest('.reveal')) ? 'ist (in) einem .reveal'
      : '';
    if (grund) { console.warn('[Hero-Fäden] übersprungen (' + grund + '):', name, el); return true; }
    belegt.push(el);
    return false;
  }

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function smooth(v) { return v * v * (3 - 2 * v); }
  function f(n) { return Math.round(n * 100) / 100; }

  var svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'hero-faden');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  function g(cls) { var e = document.createElementNS(NS, 'g'); e.setAttribute('class', cls); svg.appendChild(e); return e; }
  function path(parent, cls) { var e = document.createElementNS(NS, 'path'); e.setAttribute('class', cls); parent.appendChild(e); return e; }
  var G = {
    luecke: g('hero-faden__luecke'),        // deckt das Linienstück unter dem Knoten ab (Grundfarbe)
    knotenW: g('hero-faden__knoten-w'),     // Off-white-Schlaufe, unten
    knotenS: g('hero-faden__knoten-s'),     // Sand-Schlaufe, darüber
    knotenW2: g('hero-faden__knoten-w2'),   // Off-white an den Kreuzungen, an denen Off-white oben liegt
    gewebeW: g('hero-faden__gewebe-w'),     // Kette, unten
    gewebeS: g('hero-faden__gewebe-s'),     // Schuss, darüber
    gewebeW2: g('hero-faden__gewebe-w2')    // Kette an den Kreuzungen, an denen sie oben liegt
  };
  var P = {
    luecke: path(G.luecke, 'hero-faden__halo hero-faden__halo--luecke'),
    kWa: path(G.knotenW, 'hero-faden__w'),
    kWbH: path(G.knotenW, 'hero-faden__halo'), kWb: path(G.knotenW, 'hero-faden__w'),
    kSaH: path(G.knotenS, 'hero-faden__halo'), kSa: path(G.knotenS, 'hero-faden__s'),
    kSbH: path(G.knotenS, 'hero-faden__halo'), kSb: path(G.knotenS, 'hero-faden__s'),
    kW2H: path(G.knotenW2, 'hero-faden__halo'), kW2: path(G.knotenW2, 'hero-faden__w'),
    gW: path(G.gewebeW, 'hero-faden__w'),
    gSH: path(G.gewebeS, 'hero-faden__halo'), gS: path(G.gewebeS, 'hero-faden__s')
  };
  var flicken = [];   // kurze Kettstücke über dem Schuss (gewebeW2), je eines pro Kreuzung, an der die Kette oben liegt

  hero.insertBefore(svg, hero.firstChild);
  var ok = !konflikt(hero, 'hero');
  Object.keys(G).forEach(function (k) { if (konflikt(G[k], 'gruppe:' + k)) ok = false; });
  if (!ok) { svg.parentNode.removeChild(svg); return; }
  root.classList.add('hero-faden-an');

  var SZENEN = [
    { ziel: 'knotenS', ziele: ['knotenS'],
      x: [[0, 0], [0.42, -0.34]], y: [[0, 0], [0.42, -0.05]], o: [[0, 1], [0.14, 1], [0.42, 0]],
      gegen: 'knotenW: Sand zieht nach links oben, Off-white gleich weit nach rechts unten, so öffnet sich die Verhakung' },
    { ziel: 'knotenW', ziele: ['knotenW', 'knotenW2'],
      x: [[0, 0], [0.42, 0.34]], y: [[0, 0], [0.42, 0.05]], o: [[0, 1], [0.14, 1], [0.42, 0]],
      gegen: 'knotenS: Gegenzug nach rechts unten' },
    { ziel: 'gewebeS', ziele: ['gewebeS'], pfade: ['gSH', 'gS'], linie: 'yS',
      x: [[0.3, 0.2], [0.7, 0], [1, -0.03]], zeichnen: [[0.3, 0], [0.68, 1]],
      o: [[0.3, 0], [0.36, 1], [0.86, 1], [1, 0]], sy: [[0, 1], [0.72, 1], [1, 0.04]],
      gegen: 'gewebeW: Der Schuss läuft von rechts nach links ein, die Kette von links nach rechts; am Ende drückt Sand leicht nach links, Off-white nach rechts (wie die Linien-Szene danach)' },
    { ziel: 'gewebeW', ziele: ['gewebeW', 'gewebeW2'], pfade: ['gW'], linie: 'yK',
      x: [[0.3, -0.2], [0.7, 0], [1, 0.03]], zeichnen: [[0.32, 0], [0.7, 1]],
      o: [[0.3, 0], [0.36, 1], [0.86, 1], [1, 0]], sy: [[0, 1], [0.72, 1], [1, 0.04]],
      gegen: 'gewebeS: Gegenlauf von links nach rechts' },
    { ziel: 'luecke', ziele: ['luecke'],
      o: [[0, 1], [0.8, 1], [0.96, 0]],
      gegen: 'gewebeS/gewebeW: Während sich das Gewebe in die Linie legt, schließt sich die Lücke, die Linie wird wieder durchgehend' }
  ];
  function kf(arr, t, def) {
    if (!arr) return def;
    if (t <= arr[0][0]) return arr[0][1];
    for (var i = 1; i < arr.length; i++) {
      if (t <= arr[i][0]) {
        var a = arr[i - 1], b = arr[i], u = smooth((t - a[0]) / (b[0] - a[0]));
        return a[1] + (b[1] - a[1]) * u;
      }
    }
    return arr[arr.length - 1][1];
  }

  var geo = null, len = {};
  function samplePts(fn, u0, u1, n) {
    var pts = [];
    for (var i = 0; i <= n; i++) pts.push(fn(u0 + (u1 - u0) * i / n));
    return pts;
  }
  function polyD(pts) {
    var d = 'M' + f(pts[0][0]) + ' ' + f(pts[0][1]);
    for (var i = 1; i < pts.length; i++) d += ' L' + f(pts[i][0]) + ' ' + f(pts[i][1]);
    return d;
  }
  function schnitte(a, b) {   // Schnittpunkte zweier Polylinien, sortiert nach Lage auf a
    var out = [];
    for (var i = 0; i < a.length - 1; i++) {
      var p = a[i], r = [a[i + 1][0] - p[0], a[i + 1][1] - p[1]];
      for (var j = 0; j < b.length - 1; j++) {
        var q = b[j], s = [b[j + 1][0] - q[0], b[j + 1][1] - q[1]];
        var den = r[0] * s[1] - r[1] * s[0];
        if (Math.abs(den) < 1e-9) continue;
        var t = ((q[0] - p[0]) * s[1] - (q[1] - p[1]) * s[0]) / den;
        var u = ((q[0] - p[0]) * r[1] - (q[1] - p[1]) * r[0]) / den;
        if (t >= 0 && t < 1 && u >= 0 && u < 1) out.push({ x: p[0] + t * r[0], y: p[1] + t * r[1], ia: i + t, ib: j + u });
      }
    }
    return out.sort(function (m, n) { return m.ia - n.ia; });
  }

  function measure() {
    var hr = hero.getBoundingClientRect();
    var W = hero.clientWidth, H = hero.offsetHeight;
    var h1r = h1.getBoundingClientRect(), rr = row.getBoundingClientRect(), wr = wrap.getBoundingClientRect();
    var wcs = getComputedStyle(wrap);
    var cRight = wr.right - parseFloat(wcs.paddingRight) - hr.left;
    var lineTop = rr.top - hr.top;
    var yS = lineTop + 0.75, yK = lineTop + 6.25;          // exakt wie site.js (Sand 1,5 px oben, Kultur 1 px darunter)

    // Rechter Bogen der Linien-Szene (gleiche Rechnung wie site.js): Dort biegt die Doppellinie in die Randspur ab.
    var side = wr.left - hr.left + parseFloat(wcs.paddingLeft);
    var inset = Math.max(8, Math.min(72, side / 2));
    var bogen = W - inset - (W < 640 ? 26 : 44);

    // Bühne S: breit neben der Überschrift, schmal im Band zwischen Überschrift und Linie (Band reserviert das CSS).
    var S, cx;
    if (schmal.matches) {
      var top = h1r.bottom - hr.top + 10;
      S = Math.max(60, Math.min(150, lineTop - 4 - top));
      cx = Math.min(cRight - S * 0.5, bogen - S * 0.62);
    } else {
      var x1 = h1r.right - hr.left + 40, avail = cRight - x1;
      S = Math.min(avail, lineTop - (h1r.top - hr.top), 260);
      if (S < 110) { geo = null; svg.style.display = 'none'; return; }   // kein Platz neben dem Text: lieber nichts als über dem Text
      cx = x1 + avail / 2;
    }
    svg.style.display = '';
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.setAttribute('width', W); svg.setAttribute('height', H);

    // Lücke in der Doppellinie unter dem Knoten. Liegt ihr rechtes Ende kurz vor dem Bogen, reicht sie bis an den
    // Bogen, damit kein kurzer Linienrest stehen bleibt.
    var gapL = cx - S * 0.6, gapR = cx + S * 0.6;
    if (bogen - gapR < 90) gapR = bogen;

    var k = S / 2.4, off = 0.2;
    var cy = lineTop - 0.18 * S - 1.31 * k;
    var U = Math.PI * 0.85, N = 90;
    function faden(sgn, yLinie) {
      var ox = cx + sgn * off * k;
      function c(u) { return [ox + sgn * (0.42 * u - Math.sin(u)) * k, cy + (0.42 - Math.cos(u)) * k]; }
      function tang(u) { return [sgn * (0.42 - Math.cos(u)), Math.sin(u)]; }
      var kern = samplePts(c, -U, U, 2 * N);
      // Zuläufe: waagerecht aus dem Linienende, tangential in das Schlaufenende (kubische Kurve, abgetastet)
      function zulauf(E, T, tg, rein) {
        var h = Math.hypot(T[0] - E[0], T[1] - E[1]) * 0.5, dx = T[0] > E[0] ? 1 : -1;
        var c1 = [E[0] + dx * h, E[1]], c2 = rein ? [T[0] - tg[0] * h * 0.6, T[1] - tg[1] * h * 0.6] : [T[0] + tg[0] * h * 0.6, T[1] + tg[1] * h * 0.6];
        var pts = [];
        for (var i = 0; i <= 24; i++) {
          var s = i / 24, a = (1 - s) * (1 - s) * (1 - s), b = 3 * (1 - s) * (1 - s) * s, d = 3 * (1 - s) * s * s, e = s * s * s;
          pts.push([a * E[0] + b * c1[0] + d * c2[0] + e * T[0], a * E[1] + b * c1[1] + d * c2[1] + e * T[1]]);
        }
        return pts;
      }
      var t0 = kern[0], t1 = kern[kern.length - 1];
      var eA = [t0[0] < cx ? gapL : gapR, yLinie], eB = [t1[0] < cx ? gapL : gapR, yLinie];
      var tg0 = tang(-U), tg1 = tang(U);
      var n0 = Math.hypot(tg0[0], tg0[1]), n1 = Math.hypot(tg1[0], tg1[1]);
      tg0 = [tg0[0] / n0, tg0[1] / n0]; tg1 = [tg1[0] / n1, tg1[1] / n1];
      var vor = zulauf(eA, t0, tg0, true);
      var nach = zulauf(eB, t1, tg1, false).reverse();
      var all = vor.concat(kern.slice(1), nach.slice(1));
      var mid = vor.length - 1 + N;
      return { a: all.slice(0, mid + 1), b: all.slice(mid) };
    }
    var fs = faden(1, yS), fw = faden(-1, yK);
    var sA = fs.a, sB = fs.b, wA = fw.a, wB = fw.b;
    P.kSa.setAttribute('d', polyD(sA)); P.kSaH.setAttribute('d', polyD(sA));
    P.kSb.setAttribute('d', polyD(sB)); P.kSbH.setAttribute('d', polyD(sB));
    P.kWa.setAttribute('d', polyD(wA));
    P.kWb.setAttribute('d', polyD(wB)); P.kWbH.setAttribute('d', polyD(wB));
    // Über/unter im Wechsel entlang des Sandfadens: jede zweite Kreuzung liegt Off-white oben.
    var sAll = sA.concat(sB.slice(1)), wAll = wA.concat(wB.slice(1));
    var xs = schnitte(sAll, wAll), dW2 = '';
    xs.forEach(function (x, i) {
      if (i % 2 === 0) return;
      var j = Math.floor(x.ib), lo = Math.max(0, j - 4), hi = Math.min(wAll.length - 1, j + 5);
      dW2 += ' ' + polyD(wAll.slice(lo, hi + 1));
    });
    P.kW2.setAttribute('d', dW2.trim() || 'M0 0'); P.kW2H.setAttribute('d', dW2.trim() || 'M0 0');

    var n = 5, F = S * 0.62, gp = F / n, m = gp * 0.42, tail = gp * 0.9;
    var L = cx - F / 2, T = lineTop - 0.2 * S - F;   // Gewebe knapp über der Linie, mittig unter dem Knoten
    function rowY(i) { return T + gp * (i + 0.5); }
    function colX(j) { return L + gp * (j + 0.5); }
    var r = gp / 2;
    var dS = 'M' + f(L - m - tail) + ' ' + f(rowY(0));
    for (var i = 0; i < n; i++) {
      var rechts = i % 2 === 0, last = i === n - 1;
      var xe = rechts ? L + F + m : L - m;
      dS += ' H' + f(last ? (rechts ? xe + tail : xe - tail) : xe);
      if (!last) dS += ' A' + f(r) + ' ' + f(r) + ' 0 0 ' + (rechts ? 1 : 0) + ' ' + f(xe) + ' ' + f(rowY(i + 1));
    }
    var dW = 'M' + f(colX(0)) + ' ' + f(T - m - tail);
    for (var j2 = 0; j2 < n; j2++) {
      var runter = j2 % 2 === 0, lastC = j2 === n - 1;
      var ye = runter ? T + F + m : T - m;
      dW += ' V' + f(lastC ? (runter ? ye + tail : ye - tail) : ye);
      if (!lastC) dW += ' A' + f(r) + ' ' + f(r) + ' 0 0 ' + (runter ? 0 : 1) + ' ' + f(colX(j2 + 1)) + ' ' + f(ye);
    }
    P.gS.setAttribute('d', dS); P.gSH.setAttribute('d', dS); P.gW.setAttribute('d', dW);
    len.gS = P.gS.getTotalLength(); len.gSH = len.gS; len.gW = P.gW.getTotalLength();
    ['gS', 'gSH', 'gW'].forEach(function (k2) { P[k2].style.strokeDasharray = len[k2] + ' ' + len[k2]; });

    // Kettstücke über dem Schuss: Kreuzung (Reihe i, Kette j) mit ungerader Summe. Position auf beiden Fäden
    // (Bogenlänge) merken, damit das Stück erst erscheint, wenn beide Fäden dort gezeichnet sind.
    while (G.gewebeW2.firstChild) G.gewebeW2.removeChild(G.gewebeW2.firstChild);
    flicken = [];
    var segS = (F + 2 * m) + Math.PI * r, segW = segS;   // Länge einer Reihe/Spalte inklusive Wendebogen
    for (var ri = 0; ri < n; ri++) {
      for (var cj = 0; cj < n; cj++) {
        if ((ri + cj) % 2 === 0) continue;
        var x = colX(cj), y = rowY(ri), h = gp * 0.34;
        var posS = tail + ri * segS + (ri % 2 === 0 ? (x - (L - m)) : ((L + F + m) - x));
        var posW = tail + cj * segW + (cj % 2 === 0 ? (y - (T - m)) : ((T + F + m) - y));
        var d = 'M' + f(x) + ' ' + f(y - h) + ' V' + f(y + h);
        var fl = document.createElementNS(NS, 'g');
        path(fl, 'hero-faden__halo hero-faden__halo--flicken').setAttribute('d', d);
        path(fl, 'hero-faden__w').setAttribute('d', d);
        G.gewebeW2.appendChild(fl);
        flicken.push({ el: fl, posS: posS, posW: posW, last: -1 });
      }
    }

    var yMid = (yS + yK) / 2;
    P.luecke.setAttribute('d', 'M' + f(gapL) + ' ' + f(yMid) + ' H' + f(gapR));

    var rowPage = rr.top + window.scrollY;
    var ende = Math.max(240, rowPage - window.innerHeight * 0.3);
    geo = { S: S, yS: yS, yK: yK, ende: ende };
  }

  var last = -1;
  function render() {
    ticking = false;
    if (!geo) return;
    var t = clamp(window.scrollY / geo.ende);
    var q = Math.round(t * 1000) / 1000;
    if (q === last) return;
    last = q;
    svg.style.visibility = q >= 1 ? 'hidden' : '';
    var zeichnen = {};
    SZENEN.forEach(function (sz) {
      var x = kf(sz.x, q, 0) * geo.S, y = kf(sz.y, q, 0) * geo.S, sy = kf(sz.sy, q, 1), o = kf(sz.o, q, 1);
      var tr = null;
      if (sz.x || sz.y || sz.sy) {
        var piv = sz.linie ? geo[sz.linie] : 0;
        tr = 'translate(' + f(x) + ' ' + f(y + (1 - sy) * piv) + ')' + (sy !== 1 ? ' scale(1 ' + sy.toFixed(4) + ')' : '');
      }
      sz.ziele.forEach(function (k) {
        if (tr) G[k].setAttribute('transform', tr);
        G[k].style.opacity = o.toFixed(3);
      });
      if (sz.pfade) {
        var z = kf(sz.zeichnen, q, 1);
        zeichnen[sz.ziel] = z;
        sz.pfade.forEach(function (k) { P[k].style.strokeDashoffset = f(len[k] * (1 - z)); });
      }
    });
    var dS = (zeichnen.gewebeS || 0) * len.gS, dW = (zeichnen.gewebeW || 0) * len.gW;
    flicken.forEach(function (fl) {
      var v = clamp(Math.min(dS - fl.posS, dW - fl.posW) / 6);
      if (v !== fl.last) { fl.el.style.opacity = v.toFixed(2); fl.last = v; }
    });
  }

  var ticking = false, measuring = false;
  function request() { if (!ticking) { ticking = true; window.requestAnimationFrame(render); } }
  function remeasure() { measuring = false; measure(); last = -1; request(); }
  function scheduleMeasure() { if (!measuring) { measuring = true; window.requestAnimationFrame(remeasure); } }
  function aus() {   // reduzierte Bewegung während der Sitzung: SVG weg, ruhige Linien bleiben
    window.removeEventListener('scroll', request);
    window.removeEventListener('resize', scheduleMeasure);
    if (svg.parentNode) svg.parentNode.removeChild(svg);
    root.classList.remove('hero-faden-an');
    geo = null;
  }
  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', scheduleMeasure);
  window.addEventListener('load', scheduleMeasure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(scheduleMeasure);
  if ('ResizeObserver' in window) new ResizeObserver(scheduleMeasure).observe(hero);
  if (schmal.addEventListener) schmal.addEventListener('change', scheduleMeasure);
  if (reduce.addEventListener) reduce.addEventListener('change', function () { if (reduce.matches) aus(); });
  measure();
  request();
})();
