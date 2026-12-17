/* co:nufactur – Runde 2. Wenige, ruhige Bewegungen (Feedback: „keine 13 Animationen“):
   1. Farbwechsel des Grunds je Abschnitt, 2. Überschriften Wort für Wort, 3. ruhiges Einblenden,
   4. die zwei Kreise laufen beim Scrollen zusammen (gescrubbt), 5. Menü. Dazu Film-Pause und Kopfzeile.
   Reduzierte Bewegung: alles steht im Endzustand, der Farbwechsel springt ohne Übergang (CSS). */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var body = document.body;

  /* ---------- 1 · Farbwechsel ---------- */
  var flaechen = [].slice.call(document.querySelectorAll('[data-farbe]'));
  function farbe() {
    var mitte = window.innerHeight * 0.5, aktiv = null;
    for (var i = 0; i < flaechen.length; i++) {
      var r = flaechen[i].getBoundingClientRect();
      if (r.top <= mitte && r.bottom > mitte) { aktiv = flaechen[i]; break; }
    }
    if (!aktiv && flaechen.length) aktiv = flaechen[flaechen.length - 1];
    if (aktiv) { var f = aktiv.getAttribute('data-farbe'); if (body.getAttribute('data-bg') !== f) body.setAttribute('data-bg', f); }
  }

  /* ---------- Kopfzeile: Grund, sobald der Film verlassen ist ---------- */
  var kopf = document.querySelector('[data-kopf]'), hero = document.querySelector('.hero');
  function kopfzeile() {
    var ueber = hero ? hero.getBoundingClientRect().bottom > 72 : false;
    kopf.classList.toggle('ist-gescrollt', !ueber && window.scrollY > 10);
    kopf.classList.toggle('ist-ueber-film', ueber);
  }

  /* ---------- 2 · Überschriften Wort für Wort ---------- */
  function zerlege(el) {
    el.setAttribute('aria-label', (el.innerText || el.textContent).replace(/\s+/g, ' ').trim());
    var n = 0;
    (function lauf(knoten) {
      [].slice.call(knoten.childNodes).forEach(function (k) {
        if (k.nodeType === 3) {
          var teile = k.textContent.split(/(\s+)/), frag = document.createDocumentFragment();
          teile.forEach(function (t) {
            if (!t) return;
            if (/^\s+$/.test(t)) { frag.appendChild(document.createTextNode(' ')); return; }
            var w = document.createElement('span'), i = document.createElement('span');
            w.className = 'wort'; w.setAttribute('aria-hidden', 'true');
            i.textContent = t; i.style.setProperty('--n', n++);
            w.appendChild(i); frag.appendChild(w);
          });
          k.parentNode.replaceChild(frag, k);
        } else if (k.nodeType === 1) { lauf(k); }
      });
    })(el);
  }
  var worte = [].slice.call(document.querySelectorAll('[data-worte]'));
  var ruhig = [].slice.call(document.querySelectorAll('.ruhig'));
  if (!reduce.matches && 'IntersectionObserver' in window) {
    worte.forEach(zerlege);
    var io = new IntersectionObserver(function (eintraege) {
      eintraege.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('ist-sichtbar'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.15 });
    worte.concat(ruhig).forEach(function (el) { io.observe(el); });
  } else {
    worte.concat(ruhig).forEach(function (el) { el.classList.add('ist-sichtbar'); });
  }

  /* ---------- 4 · Kreise (gescrubbt, gegenläufig) ----------
     Die Kreise laufen beim Scrollen zusammen. Das Gewebe ist immer auf die tatsächliche Schnittmenge beschnitten
     (Clip-Kreise wandern mit), es wächst also aus der Überlappung heraus und steht nie neben den Kreisen. */
  var buehne = document.querySelector('[data-kreise]'), K = null;
  if (buehne && !reduce.matches) {
    K = { k1: buehne.querySelector('.kreis--strategie'), k2: buehne.querySelector('.kreis--change'),
          ca: buehne.querySelector('[data-clip="a"]'), cb: buehne.querySelector('[data-clip="b"]'),
          gewebe: buehne.querySelector('.kreise__gewebe'), last: -1 };
  }
  function clamp(v) { return Math.max(0, Math.min(1, v)); }
  function smooth(t) { return t * t * (3 - 2 * t); }
  function kreise() {
    if (!K) return;
    var vh = window.innerHeight, r = buehne.getBoundingClientRect();
    var q = Math.round(smooth(clamp((vh - (r.top + r.height / 2)) / (vh * 0.5))) * 400) / 400;
    if (q === K.last) return;
    K.last = q;
    var quer = buehne.offsetWidth > buehne.offsetHeight;
    var d = K.k1.offsetWidth, s = d * 0.14 + 12;
    if (quer) s = Math.min(s, Math.max(0, (buehne.parentNode.clientWidth - buehne.offsetWidth) / 2));
    var off = (1 - q) * s, ax = quer ? 'translateX' : 'translateY';
    K.k1.style.transform = q >= 1 ? '' : ax + '(-' + off.toFixed(1) + 'px)';
    K.k2.style.transform = q >= 1 ? '' : ax + '(' + off.toFixed(1) + 'px)';
    var u = off / d * 100;                 /* Versatz in SVG-Einheiten (Kreisdurchmesser = 100) */
    K.ca.setAttribute('cx', (50 - u).toFixed(2));
    K.cb.setAttribute('cx', (122 + u).toFixed(2));
    K.gewebe.style.opacity = clamp((q - 0.3) / 0.5).toFixed(3);
  }

  /* ---------- gemeinsamer Takt ---------- */
  var tick = false;
  function render() { tick = false; farbe(); kopfzeile(); kreise(); }
  function anfrage() { if (!tick) { tick = true; window.requestAnimationFrame(render); } }
  window.addEventListener('scroll', anfrage, { passive: true });
  window.addEventListener('resize', anfrage);
  render();

  /* ---------- 5 · Menü ---------- */
  var menue = document.querySelector('[data-menue]'), auf = document.querySelector('[data-menue-auf]');
  var rest = [document.querySelector('main'), document.querySelector('footer'), kopf];
  var zuletzt = null;
  function oeffnen() {
    zuletzt = document.activeElement;
    menue.classList.add('ist-offen'); auf.setAttribute('aria-expanded', 'true');
    rest.forEach(function (el) { if (el) el.inert = true; });
    document.documentElement.style.overflow = 'hidden';
    var erstes = menue.querySelector('.menue__zu'); if (erstes) erstes.focus();
  }
  function schliessen(zurueck) {
    menue.classList.remove('ist-offen'); auf.setAttribute('aria-expanded', 'false');
    rest.forEach(function (el) { if (el) el.inert = false; });
    document.documentElement.style.overflow = '';
    if (zurueck !== false && zuletzt) zuletzt.focus();
  }
  if (menue && auf) {
    auf.addEventListener('click', oeffnen);
    [].slice.call(menue.querySelectorAll('[data-menue-zu]')).forEach(function (b) { b.addEventListener('click', function () { schliessen(); }); });
    [].slice.call(menue.querySelectorAll('a[href^="#"]')).forEach(function (a) { a.addEventListener('click', function () { schliessen(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menue.classList.contains('ist-offen')) schliessen(); });
  }

  /* ---------- Film: anhalten und fortsetzen; bei reduzierter Bewegung startet er angehalten ---------- */
  var film = document.querySelector('[data-film]'), fk = document.querySelector('[data-film-knopf]');
  function filmStatus(an) { fk.setAttribute('aria-pressed', an ? 'false' : 'true'); fk.setAttribute('aria-label', an ? 'Film anhalten' : 'Film abspielen'); }
  if (film && fk) {
    if (reduce.matches) { film.removeAttribute('autoplay'); film.pause(); filmStatus(false); }
    fk.addEventListener('click', function () {
      if (film.paused) { film.play(); filmStatus(true); } else { film.pause(); filmStatus(false); }
    });
  }
})();

/* ---------- Schwebende Zahlen (Laurenz, 13.12.2026: „reinschweben … leicht größer … in den Raum“, wie Runde 1) ----------
   Gilt für jede Kennzahl mit .zahl in einer Liste .zahlen. Gescrubbt, nichts läuft von allein:
   Fortschritt --p (0..1) aus der Scrollstrecke (Oberkante bei 90 % bis 45 % der Fensterhöhe).
   Die Zahl zählt von 0 auf ihren Wert hoch und gleitet dabei leicht vergrößert von der Seite (abwechselnd links/rechts),
   der Text darunter steigt gegenläufig (gegen: Zahl seitlich, Text vertikal).
   Ohne JS und bei reduzierter Bewegung: Endwert, keine Bewegung. Screenreader lesen den Endwert aus aria-label. */
(function () {
  'use strict';
  var zahlen = [].slice.call(document.querySelectorAll('.zahlen .zahl'));
  if (!zahlen.length) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var VON = 0.90, BIS = 0.45;
  var Z = zahlen.map(function (el, i) {
    var roh = el.textContent.trim();
    var m = roh.match(/^([^\d]*)([\d.,]+)(.*)$/);
    var li = el.closest('li');
    if (li && !li.getAttribute('aria-label')) li.setAttribute('aria-label', [].slice.call(li.children).map(function (c) { return c.textContent.trim(); }).join(' '));
    if (li) [].slice.call(li.children).forEach(function (c) { c.setAttribute('aria-hidden', 'true'); });
    if (li) li.style.setProperty('--seite', i % 2 ? 1 : -1);
    if (!m) return { el: el, li: li, roh: roh };
    var dezimal = m[2].indexOf(',') > -1 ? m[2].split(',')[1].length : 0;
    var ziel = parseFloat(m[2].replace(/\./g, '').replace(',', '.'));
    return { el: el, li: li, roh: roh, vor: m[1], nach: m[3], ziel: ziel, dez: dezimal, last: -1 };
  });
  var fmt = function (v, d) { return v.toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d }); };
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function ease(t) { return 1 - Math.pow(1 - t, 3); }
  function render() {
    var vh = window.innerHeight;
    Z.forEach(function (z) {
      if (!z.li) return;
      var p = reduce.matches ? 1 : clamp((vh * VON - z.li.getBoundingClientRect().top) / (vh * (VON - BIS)));
      p = Math.round(p * 200) / 200;
      if (p === z.last) return;
      z.last = p;
      z.li.style.setProperty('--p', p.toFixed(3));
      if (z.ziel !== undefined) z.el.textContent = p >= 1 ? z.roh : z.vor + fmt(z.ziel * ease(p), z.dez) + z.nach;
    });
  }
  var tick = false;
  function anfrage() { if (!tick) { tick = true; window.requestAnimationFrame(function () { tick = false; render(); }); } }
  window.addEventListener('scroll', anfrage, { passive: true });
  window.addEventListener('resize', anfrage);
  if (reduce.addEventListener) reduce.addEventListener('change', anfrage);
  render();
})();

/* ---------- Ziffern der Kette: Fortschritt --p je Listenpunkt (gescrubbt, Oberkante bei 92 % bis 50 % der Fensterhöhe) ---------- */
(function () {
  'use strict';
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var punkte = [].slice.call(document.querySelectorAll('.kette li'));
  if (!punkte.length) return;
  var VON = 0.92, BIS = 0.50;
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function render() {
    var vh = window.innerHeight;
    punkte.forEach(function (li) {
      var p = clamp((vh * VON - li.getBoundingClientRect().top) / (vh * (VON - BIS)));
      li.style.setProperty('--p', (Math.round(p * 200) / 200).toFixed(3));
    });
  }
  var tick = false;
  function anfrage() { if (!tick) { tick = true; window.requestAnimationFrame(function () { tick = false; render(); }); } }
  window.addEventListener('scroll', anfrage, { passive: true });
  window.addEventListener('resize', anfrage);
  render();
})();

/* ---------- Team-Reihe und Kartenschienen (.schiene-mobil, Unterseiten): seitwärts am Scroll (Laurenz 15.12.2026: „automatische Scroll-Animation seitwärts“) ----------
   Nur wo die Reihe breiter ist als ihr Platz (mobil, .team--kompakt als Wischreihe). Während die Reihe vom unteren
   Bildschirmrand (90 %) bis 20 % Höhe wandert, läuft sie von der ersten bis zur letzten Person durch. Gescrubbt, nichts
   läuft von allein: Hält man an, steht die Reihe. Wischen bleibt möglich. Bei reduzierter Bewegung bleibt sie stehen. */
(function () {
  'use strict';
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var reihen = [].slice.call(document.querySelectorAll('.team--kompakt, .schiene-mobil')).map(function (el) { return { el: el, ist: null }; });
  if (!reihen.length) return;
  var VON = 0.9, BIS = 0.2, WEICHE = 0.14, laeuft = false, letzteY = window.scrollY;
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function ziel(r) {
    var max = r.el.scrollWidth - r.el.clientWidth;
    if (max <= 2) return null;
    var vh = window.innerHeight, box = r.el.getBoundingClientRect(), von = vh * VON, bis = vh * BIS;
    /* Ab 700 px (17.12.2026): erst loslaufen, wenn Porträts und Namen im Bild stehen, fertig kurz unter der Kopfzeile */
    if (window.innerWidth >= 700) { von = Math.min(von, vh - box.height); bis = Math.min(vh * 0.11, von - 120); }
    return clamp((von - box.top) / (von - bis)) * max;
  }
  function schritt() {
    var weiter = false;
    reihen.forEach(function (r) {
      var z = ziel(r); if (z === null) return;
      if (r.ist === null) r.ist = r.el.scrollLeft;
      var d = z - r.ist;
      if (Math.abs(d) > 0.5) { r.ist += d * WEICHE; weiter = true; } else { r.ist = z; }
      r.el.scrollLeft = r.ist;
    });
    laeuft = weiter;
    if (weiter) window.requestAnimationFrame(schritt);
  }
  window.addEventListener('scroll', function () {
    if (Math.abs(window.scrollY - letzteY) < 1) return;   /* nur senkrechtes Scrollen treibt die Reihe */
    letzteY = window.scrollY;
    if (!laeuft) { laeuft = true; window.requestAnimationFrame(schritt); }
  }, { passive: true });
  reihen.forEach(function (r) { r.el.addEventListener('touchstart', function () { r.ist = null; }, { passive: true }); });
})();

(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('[data-kin]').forEach(function (kin) {
    if (reduce) return;
    var cells = Array.prototype.slice.call(kin.children), words = kin.dataset.kin.split(' ');
    function show(word) {
      var letters = word.split(''), hi = Math.floor(Math.random() * letters.length);
      cells.forEach(function (c, i) {
        setTimeout(function () { c.classList.add('out'); }, i * 35);
        setTimeout(function () {
          c.className = 'pre';
          c.textContent = i < letters.length ? letters[i] : (i === letters.length ? ':' : '');
          if (i === hi) c.classList.add('hi');
          if (i === letters.length) c.classList.add('cur');
          void c.offsetWidth; c.classList.remove('pre');
        }, 420 + i * 45);
      });
    }
    function start() { words.forEach(function (w, i) { setTimeout(function () { show(w); }, 200 + i * 1700); }); }
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { io.disconnect(); start(); } }, { threshold: .4 });
      io.observe(kin);
    } else start();
  });
})();
