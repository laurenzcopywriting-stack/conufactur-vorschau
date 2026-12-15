/* co:nufactur – Runde 2 · Change & Transformation: die kleinen Linienmotive aus Runde 1.
   Ergänzt v3.js (unverändert). Bewegung ist ein Datensatz: Die m-Klasse jedes Elements sagt, was es tut (CSS),
   dieses Skript liefert nur den Fortschritt --p (0..1) aus der Scrollstrecke. Alles hängt am Scrub, nichts läuft von allein.
   Jedes Motiv kombiniert mindestens zwei gegenläufige Klassen (in-down gegen in-up, grow-x gegen grow-y, slide-l gegen slide-r).
   Strecke je Motiv: Oberkante bei 88 % bis 40 % der Fensterhöhe. Gleiche Klassen im selben Motiv laufen gestaffelt (STAFFEL).
   Ohne JS und bei reduzierter Bewegung steht der Endzustand (--p fehlt, CSS nimmt 1). Zu heftig? Werte in change-transformation.css kleiner machen. */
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

/* WKI-Regler aus Runde 1 (assets/skala.js in website-v2), Texte ohne „Sie“ (Feedback §6); seit 15.12.2026 auf Laurenz’ Wunsch wieder in Sie-Form.
   Deutet die KOMBINATION der vier Werte: zwölf Muster, von speziell nach allgemein, je Muster Befund und erster Hebel aus Five Sets.
   Schwellen: hoch = 4–5, tief = 1–2, Mitte = 3. Nichts wird gespeichert oder gesendet. Ohne Skript bleibt der Regler bedienbar.
   offen: Texte fachlich von Anna Mücklich / Daniel gegenlesen lassen (eigene Ergänzung Laurenz 08.12.2026). */
(function () {
  'use strict';
  var skalen = [].slice.call(document.querySelectorAll('.skala'));
  var ausgabe = document.querySelector('.skala__ergebnis-text');
  var fussnote = document.querySelector('.skala__fussnote');
  var bewegt = false;
  var NAMEN = ['Vertrauen', 'Veränderungsbereitschaft', 'psychologischer Sicherheit', 'Bindung'];
  var MUSTER = [
    { wenn: function (w) { return w.alle(function (x) { return x >= 4; }); }, titel: 'Gute Ausgangslage für Wandel.',
      befund: 'Die Leute sind informiert, offen für Neues, sprechen Probleme an und wollen bleiben. Dann scheitert Wandel selten an der Kultur, sondern an Tempo und Prioritäten.',
      hebel: 'Goalset', ansatz: 'Ziele bis ins Team herunterbrechen, damit die Energie in die richtigen Initiativen geht.' },
    { wenn: function (w) { return w.alle(function (x) { return x <= 2; }); }, titel: 'Erst das Fundament, dann der Wandel.',
      befund: 'Wenig Information, wenig Offenheit, wenig Bindung. Jedes neue Programm käme hier als nächste Zumutung an.',
      hebel: 'Goalset', ansatz: 'Klar sagen, was sich ändert und warum, bevor das erste Training startet.' },
    { wenn: function (w) { return w.b >= 4 && w.s <= 2; }, titel: 'Bereit, aber vorsichtig.',
      befund: 'Die Leute wollen Veränderung, sprechen Probleme aber nicht offen an. Dann läuft der Wandel an, und Fehler bleiben versteckt, bis eine Initiative leise scheitert.',
      hebel: 'Ruleset', ansatz: 'Die Führung zeigt vor, dass Fehler und Einwände ausgesprochen werden dürfen.' },
    { wenn: function (w) { return w.b >= 4 && w.bi <= 2; }, titel: 'Offen für Neues, aber nicht unbedingt hier.',
      befund: 'Die Leute wollen Veränderung, sehen ihre Zukunft aber nicht im Unternehmen. Dann gehen ausgerechnet die Beweglichen mitten im Wandel.',
      hebel: 'Skillset', ansatz: 'Zeigen, welche Rolle und welche Entwicklung jeder im neuen Bild hat.' },
    { wenn: function (w) { return w.b <= 2 && w.bi >= 4; }, titel: 'Treu, aber festgefahren.',
      befund: 'Die Leute bleiben gern, wollen aber, dass alles bleibt, wie es ist. Dann wird Wandel als Angriff auf das Bewährte erlebt.',
      hebel: 'Mindset', ansatz: 'Das Warum klären und die Erfahrenen früh beteiligen, statt sie zu überzeugen.' },
    { wenn: function (w) { return w.v <= 2 && w.s <= 2; }, titel: 'Wenig Information, wenig Widerspruch.',
      befund: 'Die Leute erfahren wenig und sagen wenig. Dann ersetzen Gerüchte die Kommunikation, und Probleme kommen erst auf den Tisch, wenn es teuer wird.',
      hebel: 'Ruleset', ansatz: 'Regelmäßig und offen informieren und Rückfragen ausdrücklich einladen.' },
    { wenn: function (w) { return w.s <= 2 && w.v >= 4; }, titel: 'Informiert, aber stumm.',
      befund: 'Die Leute wissen Bescheid, trauen sich aber nicht zu widersprechen. Dann nicken alle im Meeting, und im Alltag ändert sich nichts.',
      hebel: 'Ruleset', ansatz: 'Die Führung fragt nach Einwänden und reagiert sichtbar darauf.' },
    { wenn: function (w) { return w.v <= 2; }, titel: 'Die Information kommt nicht an.',
      befund: 'Die Kultur trägt, aber die Leute wissen zu wenig, um mitzuziehen. Dann wird Wandel als Ansage von oben erlebt, nicht als gemeinsames Ziel.',
      hebel: 'Goalset', ansatz: 'Ziele bis auf Team- und Personenebene herunterbrechen, damit jeder weiß, wofür sein Beitrag zählt.' },
    { wenn: function (w) { return w.b <= 2; }, titel: 'Skepsis gegenüber Veränderung.',
      befund: 'Die Leute halten an ihren Rollen fest. Dann kostet jede Initiative doppelt Kraft, weil sie erst gegen Widerstand ankommen muss.',
      hebel: 'Mindset', ansatz: 'Das Warum klären und Betroffene beteiligen, bevor entschieden ist.' },
    { wenn: function (w) { return w.s <= 2; }, titel: 'Probleme bleiben unausgesprochen.',
      befund: 'Die Leute trauen sich nicht, Fehler offen anzusprechen. Dann erfährt die Führung zu spät, wo der Wandel stockt.',
      hebel: 'Ruleset', ansatz: 'Klare Regeln, wie im Team mit Fehlern umgegangen wird, und eine Führung, die sie vorlebt.' },
    { wenn: function (w) { return w.bi <= 2; }, titel: 'Stabil heute, fragil morgen.',
      befund: 'Die Zusammenarbeit funktioniert, aber viele sehen ihre Zukunft woanders. Dann geht Wissen genau dann, wenn der Wandel es braucht.',
      hebel: 'Skillset', ansatz: 'Entwicklungswege sichtbar machen, die es nur in diesem Unternehmen gibt.' },
    { wenn: function () { return true; }, titel: 'Solide Mitte, ohne klaren Motor.', befund: null, hebel: null, ansatz: null }
  ];
  function werte() {
    var v = skalen.map(function (s) { return +s.querySelector('.skala__regler').value; });
    return { liste: v, v: v[0], b: v[1], s: v[2], bi: v[3], alle: function (f) { return v.every(f); } };
  }
  function deuten() {
    if (!ausgabe || !bewegt) return;
    var w = werte(), m;
    for (var i = 0; i < MUSTER.length; i++) { if (MUSTER[i].wenn(w)) { m = MUSTER[i]; break; } }
    var befund = m.befund, hebel = m.hebel, ansatz = m.ansatz;
    if (!befund) {
      var max = Math.max.apply(null, w.liste), min = Math.min.apply(null, w.liste);
      if (max === min) {
        befund = 'Nichts ist kaputt, aber auch nichts zieht. Wo es zuerst hakt, zeigt erst die Befragung des Teams.';
        hebel = 'Goalset'; ansatz = 'Ein gemeinsames Zielbild, das Energie freisetzt.';
      } else {
        var stark = NAMEN[w.liste.indexOf(max)], eng = NAMEN[w.liste.indexOf(min)];
        befund = 'Nichts ist kaputt, aber auch nichts zieht. Die Stärke liegt bei ' + stark + ', der Engpass bei ' + eng + '.';
        hebel = null; ansatz = 'Die Stärke bei ' + stark + ' nutzen, um ' + eng + ' gezielt anzuheben.';
      }
    }
    ausgabe.innerHTML = '<p class="skala__titel">' + m.titel + '</p><p>' + befund + '</p>' +
      '<p class="skala__ansatz"><span>Erster Ansatz' + (hebel ? ' · ' + hebel : '') + '</span>' + ansatz + '</p>';
    if (fussnote) fussnote.hidden = false;
  }
  skalen.forEach(function (skala) {
    var regler = skala.querySelector('.skala__regler'), bahn = skala.querySelector('.skala__bahn'), wert = skala.querySelector('.skala__wert');
    if (!regler || !bahn) return;
    function setzen() {
      var min = +regler.min, max = +regler.max, v = +regler.value;
      bahn.style.setProperty('--v', (v - min) / (max - min));
      if (wert) wert.textContent = v;
      regler.setAttribute('aria-valuetext', v + ' von ' + max);
    }
    regler.addEventListener('input', function () { bewegt = true; setzen(); deuten(); });
    setzen();
  });
})();


/* Ergebnis-Zeilen (Runde 1, bereich.js „ergebnis-zahl“): Fortschritt --p je Zeile, Oberkante bei 95 % bis 35 % der Fensterhöhe,
   weich nachgezogen (wie scrub 0.8). Die Bewegung selbst steht in change-transformation.css (.ct-erg__zahl / .ct-erg__text). */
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
