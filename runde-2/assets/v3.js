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

  /* ---------- 4 · Kreise (gescrubbt, gegenläufig) ---------- */
  var buehne = document.querySelector('[data-kreise]'), K = null;
  if (buehne && !reduce.matches) {
    var k1 = buehne.querySelector('.kreis--strategie'), k2 = buehne.querySelector('.kreis--change');
    var faeden = [].slice.call(buehne.querySelectorAll('.faden line'));
    var knoten = buehne.querySelector('.knoten');
    faeden.forEach(function (l) { l.style.strokeDasharray = '1 1'; });
    K = { k1: k1, k2: k2, faeden: faeden, knoten: knoten, last: -1 };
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
    var s = K.k1.offsetWidth * 0.14 + 12;
    if (quer) s = Math.min(s, Math.max(0, (buehne.parentNode.clientWidth - buehne.offsetWidth) / 2));
    var off = ((1 - q) * s).toFixed(1);
    var ax = quer ? 'translateX' : 'translateY';
    K.k1.style.transform = q >= 1 ? '' : ax + '(-' + off + 'px)';
    K.k2.style.transform = q >= 1 ? '' : ax + '(' + off + 'px)';
    var w = clamp((q - 0.4) / 0.55);
    K.faeden.forEach(function (l) { l.style.strokeDashoffset = (1 - w).toFixed(3); });
    if (K.knoten) K.knoten.style.opacity = clamp((q - 0.85) / 0.15).toFixed(3);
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
