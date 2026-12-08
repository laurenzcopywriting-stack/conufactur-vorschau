(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Sanftes Einblenden: nur mit IntersectionObserver und ohne reduzierte Bewegung.
  if (!reduce && 'IntersectionObserver' in window) {
    root.classList.add('js');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    document.querySelectorAll('.reveal').forEach(function (el) { io.observe(el); });
  }

  // Laufband anhalten und fortsetzen (WCAG 2.2.2).
  document.querySelectorAll('.marquee').forEach(function (m) {
    var btn = m.querySelector('.marquee__toggle');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var paused = m.classList.toggle('is-paused');
      btn.setAttribute('aria-pressed', paused ? 'true' : 'false');
    });
  });

  // Menü: mit Escape oder Klick daneben schließen.
  var menus = document.querySelectorAll('details.menu');
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    menus.forEach(function (d) {
      if (d.open) { d.open = false; d.querySelector('summary').focus(); }
    });
  });
  document.addEventListener('click', function (e) {
    menus.forEach(function (d) { if (d.open && !d.contains(e.target)) d.open = false; });
  });

  // Kontaktformular: Vorlage ohne Backend. Nichts wird gesendet.
  var form = document.querySelector('form[data-vorlage]');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var status = form.querySelector('.form__status');
      form.querySelectorAll('input, textarea').forEach(function (f) {
        f.setAttribute('aria-invalid', f.checkValidity() ? 'false' : 'true');
      });
      var firstInvalid = form.querySelector('input:invalid, textarea:invalid');
      if (firstInvalid) {
        status.textContent = 'Bitte füllen Sie die markierten Felder aus.';
        firstInvalid.focus();
        return;
      }
      status.textContent = 'Vorlage: Das Formular ist noch nicht angebunden. Bitte schreiben Sie an dbw@conufactur.com.';
    });
  }
})();


/* Linien- und Formel-Szene (Startseite). Ein System, ein Scroll-Handler, ein Renderdurchlauf.

   1) Linien: Zwei feine Linien laufen vom Hero bis in die Growth Formula.
      Oben „Strategie“ (Sand, 1,5 px), darunter „Mensch/Kultur“ (gebrochenes Weiß, 1 px).
      Zustände entlang der Seite:
        Start       Hero: beide parallel über die volle Breite, biegen rechts in den Randstreifen ab.
        Auseinander Sechs Schmerzkarten: Kultur driftet nach links, Strategie bleibt rechts.
        Vorbei      „Beide laufen aneinander vorbei.“: beide stehen am weitesten auseinander (Randspuren links und
                    rechts des Satzes) und kreuzen sich direkt darunter im Leerraum vor der Doppelpunkt-Zeile
                    (Strategie wechselt nach links, Kultur nach rechts). Die Kreuzung liegt bewusst nicht im Text.
        Zusammen    Growth Formula: Strategie läuft von links, Kultur von rechts in den Bruchstrich ein;
                    der Strich selbst ist der Doppelstrich aus beiden Linien.
      Die Pfade werden nur bei Größenwechsel aus Ankerpunkten der Seite berechnet. Beim Scrollen ändern sich
      ausschließlich stroke-dashoffset (Zeichnen bis zur „Feder“ auf Höhe der Formel) und transform
      (gegenläufiges Pendeln, Höhepunkt in der Mitte per sin-Kurve, an Start und Ziel exakt null).
      Gescrubbt, kein Autoplay. Reduzierte Bewegung: beide Linien vollständig und unbewegt.
      Ohne JS: kein SVG; der ruhige Endzustand steht im CSS (Doppelstrich im Hero und im Bruch).

   2) Formel (PAISA, ab 1100 px): Die Scroll-Position durch die rechte Spalte steuert die Growth Formula.
      Nur transform und opacity. Unter 1100 px und bei reduzierter Bewegung bleibt der Endzustand aus dem CSS.

   Doppelanimation wird hart abgefangen: Jedes Ziel, das schon eine Inline-Transform trägt, per CSS animiert
   oder transitioniert wird, ein .reveal ist (oder in einem steckt) oder schon von der anderen Szene belegt
   ist, wird übersprungen und in der Konsole gemeldet. */
(function () {
  var fig = document.querySelector('.formel--szene');
  var heroRow = document.querySelector('.hero--solo .hero__row');
  var main = document.querySelector('main');
  if (!fig || !heroRow || !main || !window.matchMedia) return;
  var wide = window.matchMedia('(min-width: 1100px)');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var stepVorbei = document.querySelector('[data-step="vorbei"]');
  var stepZusammen = document.querySelector('[data-step="zusammen"]');
  var reasons = document.querySelector('.reasons');
  var painGrid = document.querySelector('.pain-grid');
  var bruch = fig.querySelector('.formel__bruch');
  var strich = fig.querySelector('[data-formel="strich"]');
  var formelCol = document.querySelector('.paisa__formel');
  var stepsCol = document.querySelector('.paisa__steps');
  if (!stepVorbei || !stepZusammen || !reasons || !painGrid || !bruch || !strich) return;

  var root = document.documentElement;
  var belegt = [];
  function konflikt(el, name) {
    var cs = getComputedStyle(el);
    var trans = (cs.transitionProperty || '') + '';
    var hasTransition = /transform|opacity|stroke-dashoffset|all/.test(trans) && parseFloat(cs.transitionDuration) > 0;
    var inlineTransform = /transform/.test(el.getAttribute('style') || '');
    var inReveal = el.closest && el.closest('.reveal');
    var grund = belegt.indexOf(el) !== -1 ? 'schon von einer Szene belegt'
      : inlineTransform ? 'trägt schon eine Inline-Transform'
      : (cs.animationName && cs.animationName !== 'none') ? 'hat eine CSS-Animation'
      : hasTransition ? 'hat eine CSS-Transition'
      : inReveal ? 'ist (in) einem .reveal'
      : '';
    if (grund) { console.warn('[Linien-/Formel-Szene] übersprungen (' + grund + '):', name, el); return true; }
    belegt.push(el);
    return false;
  }
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function smooth(v) { return v * v * (3 - 2 * v); }

  /* ---------- Formel ---------- */
  var t = {};
  ['oben', 'unten', 'strich', 'lhs', 'legende'].forEach(function (k) {
    var el = fig.querySelector('[data-formel="' + k + '"]');
    if (el && !konflikt(el, 'formel:' + k)) t[k] = el;
  });
  var lineEl = stepZusammen.querySelector('.paisa__resolve') || stepZusammen;
  var formelAktiv = false;
  // Fortschritt über die Mitte eines Elements: 1, sobald seine Mitte die Bildschirmmitte erreicht.
  function centerProg(el, span) {
    var vh = window.innerHeight, r = el.getBoundingClientRect();
    return clamp((vh * 0.5 + span * vh - (r.top + r.height / 2)) / (span * vh));
  }
  // Sticky-Höhe und Endabstand: Die Formel löst sich genau dann, wenn die Mitte der Doppelpunkt-Zeile auf ihrer Mitte steht.
  function measureFormel() {
    if (!formelAktiv) return;
    var fh = fig.offsetHeight;
    fig.style.setProperty('--formel-h', fh + 'px');
    stepZusammen.style.paddingBottom = Math.max(0, Math.round(fh / 2 - lineEl.offsetHeight / 2)) + 'px';
  }
  function set(el, tr, op) {
    if (!el) return;
    el.style.transform = tr;
    if (op !== null) el.style.opacity = op;
  }
  function renderFormel() {
    if (!formelAktiv) return;
    var z = smooth(centerProg(lineEl, 0.3));                 // zusammensetzen, fertig wenn die Zeile mittig neben der Formel steht
    var a = smooth(centerProg(stepVorbei, 0.3)) * (1 - z);    // auseinanderdriften beim Schritt „aneinander vorbei“
    var gap = (1 - z) * 18;
    set(t.oben, 'translate(' + (-a * 12).toFixed(2) + '%, ' + (-gap).toFixed(1) + 'px)', (1 - a * 0.35).toFixed(3));
    set(t.unten, 'translate(' + (a * 12).toFixed(2) + '%, ' + gap.toFixed(1) + 'px)', (1 - a * 0.35).toFixed(3));
    set(t.strich, 'scaleX(' + z.toFixed(3) + ')', null);
    set(t.lhs, 'translateY(' + ((1 - z) * 8).toFixed(1) + 'px)', z.toFixed(3));
    set(t.legende, 'translateY(' + ((1 - z) * 6).toFixed(1) + 'px)', z.toFixed(3));
    fig.setAttribute('data-zustand', z > 0.98 ? 'zusammen' : a > 0.5 ? 'auseinander' : 'start');
  }
  function clearFormel() {
    Object.keys(t).forEach(function (k) { t[k].style.transform = ''; t[k].style.opacity = ''; });
    stepZusammen.style.paddingBottom = ''; fig.style.removeProperty('--formel-h');
    fig.setAttribute('data-zustand', 'zusammen');
  }

  /* ---------- Linien ---------- */
  var NS = 'http://www.w3.org/2000/svg';
  var svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'linien');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  function linie(cls) {
    var g = document.createElementNS(NS, 'g'), p = document.createElementNS(NS, 'path');
    p.setAttribute('class', cls); g.appendChild(p); svg.appendChild(g);
    return { g: g, p: p, len: 0, ys: [], step: 4, floor: 0 };
  }
  var L = { s: linie('l-strategie'), k: linie('l-kultur') };
  main.insertBefore(svg, main.firstChild);
  var linienOk = true;
  [L.s.g, L.s.p, L.k.g, L.k.p].forEach(function (el, i) { if (konflikt(el, 'linie:' + i)) linienOk = false; });
  if (!linienOk) { svg.parentNode.removeChild(svg); }
  else root.classList.add('linien-an');

  var geo = null;     // Messwerte der letzten Messung
  function pageRect(el, mainTop, mainLeft) {
    var r = el.getBoundingClientRect();
    return { top: r.top + window.scrollY - mainTop, bottom: r.bottom + window.scrollY - mainTop,
             left: r.left - mainLeft, right: r.right - mainLeft, width: r.width, height: r.height };
  }
  function f(n) { return Math.round(n * 100) / 100; }
  function measureLinien() {
    if (!linienOk) return;
    var mr = main.getBoundingClientRect();
    var mainTop = mr.top + window.scrollY, mainLeft = mr.left;
    var W = main.clientWidth;
    var wrap = heroRow.parentNode;
    var wcs = getComputedStyle(wrap);
    var side = wrap.getBoundingClientRect().left - mainLeft + parseFloat(wcs.paddingLeft);
    var inset = Math.max(8, Math.min(72, side / 2));
    var xL = inset, xR = W - inset;
    var dd = 5.5;                                   // Abstand der Linien (CSS: --linien-d)
    var r = W < 640 ? 26 : 44;

    var hr = pageRect(heroRow, mainTop, mainLeft);
    var yS = hr.top + 0.75, yK = hr.top + 5.75 + 0.5;
    var pg = pageRect(painGrid, mainTop, mainLeft);
    // „Vorbei“: Am Satz „Beide laufen aneinander vorbei.“ stehen beide Linien am weitesten auseinander (in den Randspuren,
    // links und rechts des Textes). Direkt darunter, im Leerraum vor der Doppelpunkt-Zeile, kreuzen sie sich: P.
    var endEl = stepVorbei.querySelector('.reasons__end') || reasons;
    var en = pageRect(endEl, mainTop, mainLeft), nx = pageRect(lineEl, mainTop, mainLeft);
    var sc = pageRect(stepsCol || endEl, mainTop, mainLeft);
    var y0 = en.bottom + 6, y1 = nx.top - 6;
    var P = { x: (sc.left + sc.right) / 2, y: (y0 + y1) / 2 };
    var a = (y1 - y0) / 2;
    var br = pageRect(bruch, mainTop, mainLeft);
    var barTop;
    if (formelAktiv && formelCol) {
      // Sticky-Formel: Endlage = Unterkante der Spalte minus Formelhöhe (dort löst sie sich und läuft mit).
      var fr = pageRect(fig, mainTop, mainLeft), sr = pageRect(strich, mainTop, mainLeft);
      var col = pageRect(formelCol, mainTop, mainLeft);
      barTop = col.bottom - fig.offsetHeight + (sr.top - fr.top);
    } else {
      barTop = pageRect(strich, mainTop, mainLeft).top;
    }
    var bSy = barTop + 0.75, bKy = barTop + 6.5;
    // Rechte Zielspur der Kultur-Linie: ab 1100 px die Lücke zwischen Formel- und Schrittspalte, sonst der rechte Rand.
    var xKr = xR;
    if (formelAktiv && formelCol && stepsCol) {
      var c1 = formelCol.getBoundingClientRect(), c2 = stepsCol.getBoundingClientRect();
      xKr = ((c1.right + c2.left) / 2) - mainLeft;
    }
    // Einlauf in den Bruchstrich: weiche Kurve aus der Randspur, endet waagerecht genau am Strichende
    var span = Math.max(40, Math.min(220, (bSy - y1) * 0.6));
    var cx = xR - r;
    var h = pg.bottom - pg.top;
    function kreuz(xa, xb) {     // von Spur xa durch P nach Spur xb, senkrechte Tangenten an allen drei Punkten
      return ' V' + f(y0) +
        ' C' + f(xa) + ' ' + f(y0 + a / 2) + ' ' + f(P.x) + ' ' + f(P.y - a / 2) + ' ' + f(P.x) + ' ' + f(P.y) +
        ' C' + f(P.x) + ' ' + f(P.y + a / 2) + ' ' + f(xb) + ' ' + f(y1 - a / 2) + ' ' + f(xb) + ' ' + f(y1);
    }

    var dS = 'M0 ' + f(yS) + ' H' + f(cx) + ' A' + r + ' ' + r + ' 0 0 1 ' + f(xR) + ' ' + f(yS + r) +
      kreuz(xR, xL) +
      ' V' + f(bSy - span) +
      ' C' + f(xL) + ' ' + f(bSy - span * 0.45) + ' ' + f(br.left - (br.left - xL) * 0.55) + ' ' + f(bSy) + ' ' + f(br.left) + ' ' + f(bSy);
    var rk = r - dd;
    var dK = 'M0 ' + f(yK) + ' H' + f(cx) + ' A' + rk + ' ' + rk + ' 0 0 1 ' + f(xR - dd) + ' ' + f(yS + r) +
      ' V' + f(pg.top) +
      ' C' + f(xR - dd) + ' ' + f(pg.top + h / 2) + ' ' + f(xL) + ' ' + f(pg.bottom - h / 2) + ' ' + f(xL) + ' ' + f(pg.bottom) +
      kreuz(xL, xKr) +
      ' V' + f(bKy - span) +
      ' C' + f(xKr) + ' ' + f(bKy - span * 0.45) + ' ' + f(br.right + (xKr - br.right) * 0.55) + ' ' + f(bKy) + ' ' + f(br.right) + ' ' + f(bKy);

    var H = Math.ceil(Math.max(bKy, bSy) + 24);
    svg.setAttribute('width', W); svg.setAttribute('height', H);
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.style.height = H + 'px';
    L.s.p.setAttribute('d', dS); L.k.p.setAttribute('d', dK);
    [L.s, L.k].forEach(function (o) {
      o.len = o.p.getTotalLength();
      var n = Math.ceil(o.len / o.step), ys = new Array(n + 1), m = -Infinity;
      for (var i = 0; i <= n; i++) { var y = o.p.getPointAtLength(Math.min(o.len, i * o.step)).y; m = y > m ? y : m; ys[i] = m; }
      o.ys = ys;
      o.floor = cx;                                    // die Parallelen im Hero stehen immer
      o.p.style.strokeDasharray = o.len + ' ' + o.len;
    });
    // Feder: Höhe im Viewport, bis zu der gezeichnet ist. Ab 1100 px exakt auf Höhe des Bruchstrichs der Sticky-Formel,
    // damit beide Linien im selben Moment ankommen, in dem sich die Formel schließt.
    var feder = window.innerHeight * 0.6;
    if (formelAktiv) {
      var fh = fig.offsetHeight;
      feder = window.innerHeight / 2 - fh / 2 + (strich.getBoundingClientRect().top - fig.getBoundingClientRect().top) + 3;
    }
    geo = { mainTop: mainTop, yStart: yS, yEnd: bKy, yPain: pg.top, yVorbei: en.top, feder: feder, amp: Math.min(12, inset * 0.5) };
  }
  function drawnLen(o, penY) {
    var ys = o.ys, lo = 0, hi = ys.length - 1;
    if (penY >= ys[hi]) return o.len;
    if (penY < ys[0]) return o.floor;
    while (lo < hi) { var mid = (lo + hi + 1) >> 1; if (ys[mid] <= penY) lo = mid; else hi = mid - 1; }
    var len = lo * o.step;
    var y0 = ys[lo], y1 = ys[Math.min(lo + 1, ys.length - 1)];
    if (y1 > y0) len += o.step * (penY - y0) / (y1 - y0);
    return Math.max(o.floor, Math.min(o.len, len));
  }
  function renderLinien() {
    if (!linienOk || !geo) return;
    if (reduce.matches) {
      [L.s, L.k].forEach(function (o) { o.p.style.strokeDashoffset = '0'; o.g.removeAttribute('transform'); });
      svg.setAttribute('data-zustand', 'ruhig');
      return;
    }
    var penY = window.scrollY + geo.feder - geo.mainTop;
    [L.s, L.k].forEach(function (o) { o.p.style.strokeDashoffset = (o.len - drawnLen(o, penY)).toFixed(1); });
    var p = clamp((penY - geo.yStart) / (geo.yEnd - geo.yStart));
    var sw = Math.sin(Math.PI * p) * geo.amp;         // gegenläufig: Strategie nach links, Kultur nach rechts
    L.s.g.setAttribute('transform', 'translate(' + (-sw).toFixed(2) + ' 0)');
    L.k.g.setAttribute('transform', 'translate(' + sw.toFixed(2) + ' 0)');
    svg.setAttribute('data-zustand', p >= 0.999 ? 'zusammen' : penY >= geo.yVorbei ? 'vorbei' : penY >= geo.yPain ? 'auseinander' : 'start');
  }

  /* ---------- Zahlen (Kennzahlen unter dem Laufband) ----------
     Gescrubbt wie die Linien: Jede Zahl zählt von 0 bis zum Zielwert, während die Zahlenreihe vom unteren
     Bildschirmrand bis auf 55 % Bildschirmhöhe steigt, danach bleibt der Zielwert stehen. Scrollt man zurück,
     zählt sie zurück. Der echte Wert bleibt im HTML (sr-only-Span für Screenreader und Crawler), die zählende
     Anzeige ist aria-hidden. Format bleibt: Dezimalkomma, Leerzeichen und %-Zeichen wie im Text, tabular-nums.
     Ohne JS und bei reduzierter Bewegung wird nichts umgebaut: Es stehen die Endwerte. */
  /* Gilt für die Kennzahlenreihe (.stats) und das Zahlenband im Fineline-Fall (.numband); jede Reihe
     hängt an ihrer eigenen Position. */
  var zahlen = [];
  if (!reduce.matches) {
    [['.stats', '.stat__num'], ['.numband', '.numband__num']].forEach(function (gr, gi) {
      var row = document.querySelector(gr[0]);
      if (!row) return;
      row.querySelectorAll(gr[1]).forEach(function (el, i) {
      var txt = el.textContent, m = txt.match(/^(\d+)(?:,(\d+))?(.*)$/);
      if (!m) return;
      if (konflikt(el, 'zahl:' + gi + ':' + i)) return;
      var dec = m[2] ? m[2].length : 0;
      var ziel = parseFloat(m[1] + (m[2] ? '.' + m[2] : ''));
      var echt = document.createElement('span'); echt.className = 'sr-only'; echt.textContent = txt;
      var anz = document.createElement('span'); anz.className = 'stat__zaehler'; anz.setAttribute('aria-hidden', 'true');
      el.textContent = ''; el.appendChild(echt); el.appendChild(anz);
      zahlen.push({ row: row, anz: anz, ziel: ziel, dec: dec, rest: m[3], last: '' });
      });
    });
  }
  function zahlText(z, p) {
    var v = z.ziel * p;
    return (z.dec ? v.toFixed(z.dec).replace('.', ',') : String(Math.round(v))) + z.rest;
  }
  function renderZahlen() {
    if (!zahlen.length) return;
    var vh = window.innerHeight;
    zahlen.forEach(function (z) {
      var p = reduce.matches ? 1 : smooth(clamp((vh - z.row.getBoundingClientRect().top) / (vh * 0.45)));
      var t = zahlText(z, p); if (t !== z.last) { z.anz.textContent = t; z.last = t; } });
  }

  /* ---------- Listen (Kreuz-, Häkchen-, Analyse-, Fallzeilen) ----------
     Gescrubbt, kein Autoplay: Jeder Punkt hängt an seiner eigenen Position. Er beginnt, wenn er 85 % der
     Bildschirmhöhe erreicht, und steht bei 65 %. Der Punkt steigt um 20 px und blendet von 0,15 auf 1 auf;
     gegenläufig dazu kommt die Marke (×, ✓, Sandstrich, Feldname) von links (−8 px) und der Text von rechts (+8 px).
     Die Container tragen bewusst kein .reveal mehr, damit nichts doppelt animiert. Endzustand = CSS-Normalzustand:
     ohne JS und bei reduzierter Bewegung stehen alle Punkte sichtbar und unbewegt. */
  var listen = [];
  if (!reduce.matches) {
    var listSel = [
      ['.crosses > li', '> svg'], ['.checks > li', '> svg'],
      ['.map-list__item', '> .map-mark'], ['.case > .case__row', '> dt']
    ];
    listSel.forEach(function (ls) {
      document.querySelectorAll('main ' + ls[0]).forEach(function (li, i) {
        var mark = li.querySelector(':scope ' + ls[1]);
        var text = mark ? mark.nextElementSibling : null;
        if (konflikt(li, 'liste:' + ls[0] + ':' + i)) return;
        if (mark && konflikt(mark, 'liste-marke:' + i)) mark = null;
        if (text && konflikt(text, 'liste-text:' + i)) text = null;
        listen.push({ li: li, mark: mark, text: text, base: 0, ty: 0, last: -1 });
      });
    });
  }
  function measureListen() {
    var sy = window.scrollY;
    listen.forEach(function (o) { o.base = o.li.getBoundingClientRect().top + sy - o.ty; });
  }
  function renderListen() {
    if (!listen.length) return;
    var vh = window.innerHeight, sy = window.scrollY;
    listen.forEach(function (o) {
      var p = reduce.matches ? 1 : smooth(clamp((vh * 0.85 - (o.base - sy)) / (vh * 0.2)));
      var q = Math.round(p * 200) / 200;
      if (q === o.last) return;
      o.last = q;
      if (q >= 1) {
        o.ty = 0; o.li.style.transform = ''; o.li.style.opacity = '';
        if (o.mark) o.mark.style.transform = ''; if (o.text) o.text.style.transform = '';
        return;
      }
      o.ty = (1 - q) * 20;
      o.li.style.transform = 'translateY(' + o.ty.toFixed(1) + 'px)';
      o.li.style.opacity = (0.15 + 0.85 * q).toFixed(3);
      if (o.mark) o.mark.style.transform = 'translateX(' + (-(1 - q) * 8).toFixed(1) + 'px)';
      if (o.text) o.text.style.transform = 'translateX(' + ((1 - q) * 8).toFixed(1) + 'px)';
    });
  }

  /* ---------- Venn-Einstieg (Lösungs-Abschnitt) ----------
     Gescrubbt: Sobald die Mitte des Diagramms den unteren Bildschirmrand erreicht, starten die Kreise getrennt
     (ohne Überlappung) und laufen gegeneinander zusammen, bis die Mitte auf 55 % steht. Ab knapp der Hälfte des
     Weges zeichnen sich die Fäden ein (stroke-dashoffset), zuletzt erscheinen die Über-Stellen der Bindung.
     Nur transform, opacity und stroke-dashoffset. Reduzierte Bewegung und ohne JS: Endzustand aus dem CSS. */
  var venn = document.querySelector('[data-venn] .venn__buehne');
  var V = null;
  if (venn && !reduce.matches) {
    var k1 = venn.querySelector('.venn__kreis--strategie'), k2 = venn.querySelector('.venn__kreis--kultur');
    var gew = venn.querySelector('.venn__gewebe'), knoten = venn.querySelector('.venn__knoten');
    if (k1 && k2 && gew && knoten && !konflikt(k1, 'venn:strategie') && !konflikt(k2, 'venn:kultur') && !konflikt(gew, 'venn:gewebe') && !konflikt(knoten, 'venn:knoten')) {
      var faeden = [].slice.call(gew.querySelectorAll('.venn__faden line'));
      faeden.forEach(function (l) { l.style.strokeDasharray = '1 1'; });
      V = { k1: k1, k2: k2, faeden: faeden, knoten: knoten, last: -1 };
    }
  }
  function renderVenn() {
    if (!V) return;
    var p = 1;
    if (!reduce.matches) {
      var vh = window.innerHeight, r = venn.getBoundingClientRect();
      p = smooth(clamp((vh - (r.top + r.height / 2)) / (vh * 0.45)));
    }
    var q = Math.round(p * 400) / 400;
    if (q === V.last) return;
    V.last = q;
    var quer = venn.offsetWidth > venn.offsetHeight;
    var d = V.k1.offsetWidth, s = d * 0.14 + 16;           // halbe Überlappung plus Luft: bei p = 0 berühren sich die Kreise nicht
    if (quer) s = Math.min(s, Math.max(0, (venn.parentNode.clientWidth - venn.offsetWidth) / 2));   // nie breiter als die Spalte (kein Querscroll)
    var off = ((1 - q) * s).toFixed(1);
    if (q >= 1) { V.k1.style.transform = ''; V.k2.style.transform = ''; }
    else if (quer) { V.k1.style.transform = 'translateX(-' + off + 'px)'; V.k2.style.transform = 'translateX(' + off + 'px)'; }
    else { V.k1.style.transform = 'translateY(-' + off + 'px)'; V.k2.style.transform = 'translateY(' + off + 'px)'; }
    var w = clamp((q - 0.45) / 0.5);
    V.faeden.forEach(function (l) { l.style.strokeDashoffset = (1 - w).toFixed(3); });
    V.knoten.style.opacity = clamp((q - 0.85) / 0.15).toFixed(3);
  }
  function clearVenn() {
    if (!V) return;
    V.k1.style.transform = ''; V.k2.style.transform = ''; V.knoten.style.opacity = '';
    V.faeden.forEach(function (l) { l.style.strokeDasharray = ''; l.style.strokeDashoffset = ''; });
  }
  if (reduce.addEventListener) reduce.addEventListener('change', function () { if (reduce.matches) { clearVenn(); V = null; } });

  /* ---------- gemeinsamer Takt ---------- */
  var ticking = false, measuring = false;
  function render() { ticking = false; renderFormel(); renderLinien(); renderZahlen(); renderListen(); renderVenn(); }
  function request() { if (!ticking) { ticking = true; window.requestAnimationFrame(render); } }
  function measureAll() { measureFormel(); measureLinien(); measureListen(); request(); }
  function update() {
    var should = wide.matches && !reduce.matches;
    if (should !== formelAktiv) {
      formelAktiv = should;
      root.classList.toggle('formel-szene', formelAktiv);
      if (!formelAktiv) clearFormel();
    }
    measureAll();
  }
  function scheduleMeasure() {
    if (measuring) return;
    measuring = true;
    window.requestAnimationFrame(function () { measuring = false; update(); });
  }
  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', scheduleMeasure);
  window.addEventListener('load', scheduleMeasure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(scheduleMeasure);
  if ('ResizeObserver' in window) new ResizeObserver(scheduleMeasure).observe(main);
  if (wide.addEventListener) { wide.addEventListener('change', update); reduce.addEventListener('change', update); }
  update();
})();

/* ---------- Fäden im Footer (alle Seiten, 07.12.2026) ----------
   Higgsfield-Bildfolge (assets/hero-faeden/d|m/001–061.webp, Schwarzgrund) als Band über den Footer-Links.
   Gescrubbt, kein Autoplay: Die Welle läuft von links nach rechts, während man die letzten
   (Footerhöhe + 60 % Bildschirmhöhe) Pixel bis zum Seitenende scrollt. Bildnummer über die Bewegungs-Tabelle,
   damit die Welle ab dem ersten Pixel gleichmäßig läuft (der Clip selbst läuft langsam an).
   Bilder laden erst, wenn der Footer in die Nähe kommt. Reduzierte Bewegung: nur das Standbild. */
(function () {
  var footer = document.querySelector('.site-footer');
  if (!footer || !document.createElement('canvas').getContext) return;
  var skript = document.currentScript || document.querySelector('script[src*="site.js"]');
  var basis = new URL('hero-faeden/', skript ? skript.src : location.href.replace(/[^/]*$/, 'assets/'));
  var klein = window.matchMedia('(max-width: 767.98px)').matches;
  var ordner = new URL((klein ? 'm' : 'd') + '/', basis).href;
  var BREITE = klein ? 768 : 1280, HOEHE = klein ? 300 : 500, ANZAHL = 61;
  var BEWEGUNG = [0.000,0.004,0.008,0.012,0.017,0.024,0.032,0.039,0.048,0.057,0.069,0.081,0.094,0.107,0.121,0.137,0.154,0.171,0.189,0.208,0.229,0.250,0.272,0.296,0.319,0.342,0.365,0.387,0.410,0.432,0.455,0.478,0.501,0.524,0.548,0.572,0.595,0.620,0.644,0.669,0.697,0.720,0.743,0.766,0.790,0.809,0.828,0.847,0.863,0.878,0.894,0.909,0.921,0.935,0.946,0.955,0.966,0.976,0.981,0.992,1.000];
  function pfad(i) { return ordner + String(i + 1).padStart(3, '0') + '.webp'; }

  var band = document.createElement('div');
  band.className = 'footer-faeden';
  band.setAttribute('aria-hidden', 'true');
  var still = document.createElement('img');
  still.alt = ''; still.decoding = 'async'; still.loading = 'lazy'; still.width = BREITE; still.height = HOEHE;
  still.src = pfad(44);                                   /* Standbild: Welle auf der rechten Hälfte */
  band.appendChild(still);
  footer.insertBefore(band, footer.firstChild);

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var canvas = document.createElement('canvas');
  canvas.width = BREITE; canvas.height = HOEHE;
  band.appendChild(canvas);
  var ctx = canvas.getContext('2d');
  var bilder = [], bereit = false, letzter = -1, ticking = false, gestartet = false;

  function bildZu(p) { var i = 0; while (i < ANZAHL - 1 && BEWEGUNG[i + 1] <= p) i++; return i; }
  function naechstes(idx) {
    for (var d = 0; d < ANZAHL; d++) { if (bilder[idx - d]) return idx - d; if (bilder[idx + d]) return idx + d; }
    return -1;
  }
  function zeichne() {
    ticking = false;
    if (!bereit) return;
    var vh = window.innerHeight;
    var maxScroll = document.documentElement.scrollHeight - vh;
    var span = footer.offsetHeight + vh * 0.6;
    var p = Math.min(1, Math.max(0, (window.scrollY - (maxScroll - span)) / span));
    band.style.setProperty('--p', p.toFixed(3));   /* diagonale Drift, CSS: .footer-faeden */
    var idx = naechstes(bildZu(p));
    if (idx < 0 || idx === letzter) return;
    letzter = idx;
    ctx.clearRect(0, 0, BREITE, HOEHE);
    ctx.drawImage(bilder[idx], 0, 0, BREITE, HOEHE);
  }
  function anstossen() { if (!ticking) { ticking = true; requestAnimationFrame(zeichne); } }
  function starte() {
    if (gestartet) return; gestartet = true;
    for (var i = 0; i < ANZAHL; i++) (function (i) {
      var img = new Image(); img.decoding = 'async';
      img.onload = function () {
        bilder[i] = img;
        if (!bereit && i === 0) { bereit = true; band.classList.add('is-seq'); }
        anstossen();
      };
      img.src = pfad(i);
    })(i);
    window.addEventListener('scroll', anstossen, { passive: true });
    window.addEventListener('resize', anstossen);
  }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { starte(); io.disconnect(); } }, { rootMargin: '0px 0px 800px 0px' });
    io.observe(footer);
  } else starte();
})();

/* „mit PS auf die Straße.“ in Buchstaben zerlegen, damit die Feder-Animation die Abstände dehnen kann
   (CSS: strasse-feder). Die h1 bekommt den ganzen Satz als aria-label, sonst liest der Screenreader Buchstabe für Buchstabe. */
(function () {
  var s = document.querySelector('.hero--solo h1 .h1-schuss');
  if (!s || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var h = s.closest('h1');
  h.setAttribute('aria-label', h.textContent.replace(/­/g, '').replace(/\s+/g, ' ').trim());
  var i = 0;
  (function zerlege(el) {
    Array.prototype.slice.call(el.childNodes).forEach(function (n) {
      if (n.nodeType === 3) {
        var f = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(function (teil) {
          if (!teil) return;
          if (/^\s+$/.test(teil)) { f.appendChild(document.createTextNode(teil)); i++; return; }
          var w = document.createElement('span');
          w.className = 'w'; w.setAttribute('aria-hidden', 'true');
          Array.from(teil).forEach(function (c) {
            var z = document.createElement('span');
            z.className = 'z'; z.style.setProperty('--i', i++); z.textContent = c; w.appendChild(z);
          });
          f.appendChild(w);
        });
        el.replaceChild(f, n);
      } else if (n.nodeType === 1) { zerlege(n); }
    });
  })(s);
  s.classList.add('gesplittet');
})();
