(function () {
  var skalen = Array.prototype.slice.call(document.querySelectorAll('.skala'));
  var ausgabe = document.querySelector('.skala__ergebnis-text');
  var fussnote = document.querySelector('.skala__fussnote');
  var bewegt = false;

  /* Reihenfolge der Karten: Vertrauen, Veränderungsbereitschaft, Psychologische Sicherheit, Bindung */
  var NAMEN = ['Vertrauen', 'Veränderungsbereitschaft', 'psychologischer Sicherheit', 'Bindung'];

  var MUSTER = [
    { wenn: function (w) { return w.alle(function (x) { return x >= 4; }); },
      titel: 'Gute Ausgangslage für Wandel.',
      befund: 'Ihre Leute sind informiert, offen für Neues, sprechen Probleme an und wollen bleiben. Dann scheitert Wandel selten an der Kultur, sondern an Tempo und Prioritäten.',
      hebel: 'Goalset', ansatz: 'Ziele bis ins Team herunterbrechen, damit die Energie in die richtigen Initiativen geht.' },
    { wenn: function (w) { return w.alle(function (x) { return x <= 2; }); },
      titel: 'Erst das Fundament, dann der Wandel.',
      befund: 'Wenig Information, wenig Offenheit, wenig Bindung. Jedes neue Programm käme hier als nächste Zumutung an.',
      hebel: 'Goalset', ansatz: 'Klar sagen, was sich ändert und warum, bevor das erste Training startet.' },
    { wenn: function (w) { return w.b >= 4 && w.s <= 2; },
      titel: 'Bereit, aber vorsichtig.',
      befund: 'Ihre Leute wollen Veränderung, sprechen Probleme aber nicht offen an. Dann läuft der Wandel an, und Fehler bleiben versteckt, bis eine Initiative leise scheitert.',
      hebel: 'Ruleset', ansatz: 'Die Führung zeigt vor, dass Fehler und Einwände ausgesprochen werden dürfen.' },
    { wenn: function (w) { return w.b >= 4 && w.bi <= 2; },
      titel: 'Offen für Neues, aber nicht unbedingt bei Ihnen.',
      befund: 'Ihre Leute wollen Veränderung, sehen ihre Zukunft aber nicht im Unternehmen. Dann gehen ausgerechnet die Beweglichen mitten im Wandel.',
      hebel: 'Skillset', ansatz: 'Zeigen, welche Rolle und welche Entwicklung jeder im neuen Bild hat.' },
    { wenn: function (w) { return w.b <= 2 && w.bi >= 4; },
      titel: 'Treu, aber festgefahren.',
      befund: 'Ihre Leute bleiben gern, wollen aber, dass alles bleibt, wie es ist. Dann wird Wandel als Angriff auf das Bewährte erlebt.',
      hebel: 'Mindset', ansatz: 'Das Warum klären und die Erfahrenen früh beteiligen, statt sie zu überzeugen.' },
    { wenn: function (w) { return w.v <= 2 && w.s <= 2; },
      titel: 'Wenig Information, wenig Widerspruch.',
      befund: 'Ihre Leute erfahren wenig und sagen wenig. Dann ersetzen Gerüchte die Kommunikation, und Probleme kommen erst auf den Tisch, wenn es teuer wird.',
      hebel: 'Ruleset', ansatz: 'Regelmäßig und offen informieren und Rückfragen ausdrücklich einladen.' },
    { wenn: function (w) { return w.s <= 2 && w.v >= 4; },
      titel: 'Informiert, aber stumm.',
      befund: 'Ihre Leute wissen Bescheid, trauen sich aber nicht zu widersprechen. Dann nicken alle im Meeting, und im Alltag ändert sich nichts.',
      hebel: 'Ruleset', ansatz: 'Die Führung fragt nach Einwänden und reagiert sichtbar darauf.' },
    { wenn: function (w) { return w.v <= 2; },
      titel: 'Die Information kommt nicht an.',
      befund: 'Die Kultur trägt, aber Ihre Leute wissen zu wenig, um mitzuziehen. Dann wird Wandel als Ansage von oben erlebt, nicht als gemeinsames Ziel.',
      hebel: 'Goalset', ansatz: 'Ziele bis auf Team- und Personenebene herunterbrechen, damit jeder weiß, wofür sein Beitrag zählt.' },
    { wenn: function (w) { return w.b <= 2; },
      titel: 'Skepsis gegenüber Veränderung.',
      befund: 'Ihre Leute halten an ihren Rollen fest. Dann kostet jede Initiative doppelt Kraft, weil sie erst gegen Widerstand ankommen muss.',
      hebel: 'Mindset', ansatz: 'Das Warum klären und Betroffene beteiligen, bevor entschieden ist.' },
    { wenn: function (w) { return w.s <= 2; },
      titel: 'Probleme bleiben unausgesprochen.',
      befund: 'Ihre Leute trauen sich nicht, Fehler offen anzusprechen. Dann erfahren Sie zu spät, wo der Wandel stockt.',
      hebel: 'Ruleset', ansatz: 'Klare Regeln, wie im Team mit Fehlern umgegangen wird, und eine Führung, die sie vorlebt.' },
    { wenn: function (w) { return w.bi <= 2; },
      titel: 'Stabil heute, fragil morgen.',
      befund: 'Die Zusammenarbeit funktioniert, aber viele sehen ihre Zukunft woanders. Dann geht Wissen genau dann, wenn Sie es für den Wandel brauchen.',
      hebel: 'Skillset', ansatz: 'Entwicklungswege sichtbar machen, die es nur bei Ihnen gibt.' },
    { wenn: function () { return true; },
      titel: 'Solide Mitte, ohne klaren Motor.',
      befund: null, /* wird aus Stärke und Engpass gebaut */
      hebel: null, ansatz: null }
  ];

  function werte() {
    var v = skalen.map(function (s) { return +s.querySelector('.skala__regler').value; });
    return { liste: v, v: v[0], b: v[1], s: v[2], bi: v[3],
      alle: function (f) { return v.every(f); } };
  }
  function deuten() {
    if (!ausgabe || !bewegt) return;
    var w = werte(), m;
    for (var i = 0; i < MUSTER.length; i++) { if (MUSTER[i].wenn(w)) { m = MUSTER[i]; break; } }
    var befund = m.befund, hebel = m.hebel, ansatz = m.ansatz;
    if (!befund) {
      var max = Math.max.apply(null, w.liste), min = Math.min.apply(null, w.liste);
      if (max === min) {
        befund = 'Nichts ist kaputt, aber auch nichts zieht. Wo es zuerst hakt, zeigt erst die Befragung Ihres Teams.';
        hebel = 'Goalset'; ansatz = 'Ein gemeinsames Zielbild, das Energie freisetzt.';
      } else {
        var stark = NAMEN[w.liste.indexOf(max)], eng = NAMEN[w.liste.indexOf(min)];
        befund = 'Nichts ist kaputt, aber auch nichts zieht. Ihre Stärke liegt bei ' + stark + ', der Engpass bei ' + eng + '.';
        hebel = null; ansatz = 'Die Stärke bei ' + stark + ' nutzen, um ' + eng + ' gezielt anzuheben.';
      }
    }
    ausgabe.innerHTML =
      '<p class="skala__titel">' + m.titel + '</p>' +
      '<p>' + befund + '</p>' +
      '<p class="skala__ansatz"><span>Erster Ansatz' + (hebel ? ' · ' + hebel : '') + '</span>' + ansatz + '</p>';
    if (fussnote) fussnote.hidden = false;
  }
  skalen.forEach(function (skala) {
    var regler = skala.querySelector('.skala__regler');
    var bahn = skala.querySelector('.skala__bahn');
    var wert = skala.querySelector('.skala__wert');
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
