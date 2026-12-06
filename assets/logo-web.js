(function () {
  var SVGNS = "http://www.w3.org/2000/svg";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var css = [
    ".logo{position:relative;display:inline-block}",
    ".logo__text{position:relative;z-index:1}",
    ".logo__text .logo__dp{color:var(--sand,#C9B48E)}",
    ".logo-web{position:absolute;left:0;right:0;bottom:1px;width:100%;height:9px;overflow:visible;pointer-events:none}",
    ".logo-web path,.logo-web line{fill:none;vector-effect:non-scaling-stroke;stroke-linecap:round}",
    ".logo-web .schuss{stroke:var(--sand,#C9B48E);stroke-width:1.4}",
    ".logo-web .schuss--b{stroke-opacity:.55}",
    ".logo-web .kette{stroke:currentColor;stroke-opacity:.35;stroke-width:1}",
    ".logo.is-weaving .schuss{stroke-dasharray:1;animation:logoWeben 1.15s cubic-bezier(.65,0,.35,1) both}",
    ".logo.is-weaving .schuss--b{animation-delay:.12s}",
    ".logo.is-weaving .kette{animation:logoKette .5s ease-out both}",
    ".logo.is-weaving .logo__dp{animation:logoKnoten .45s 1s cubic-bezier(.34,1.56,.64,1) both;display:inline-block}",
    "@keyframes logoWeben{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}",
    "@keyframes logoKette{from{stroke-opacity:0;transform:scaleY(.2)}to{stroke-opacity:.35;transform:scaleY(1)}}",
    "@keyframes logoKnoten{0%{transform:scale(.4);opacity:.2}100%{transform:scale(1);opacity:1}}",
    "@media (prefers-reduced-motion:reduce){.logo.is-weaving .schuss,.logo.is-weaving .kette,.logo.is-weaving .logo__dp{animation:none}}"
  ].join("");
  var st = document.createElement("style");
  st.textContent = css;
  document.head.appendChild(st);

  // Naht im Koordinatensystem 0..100 x 0..8 (wird auf die Wortbreite gestreckt)
  var N = 8;                 // Anzahl Kreuzungen
  function welle(phase) {   // Sinus, der zwischen den Kettfäden die Seite wechselt
    var d = "", schritte = N * 10;
    for (var s = 0; s <= schritte; s++) {
      var x = (s / schritte) * 100;
      var y = 4 - 2.6 * phase * Math.sin(Math.PI * x / (100 / N));
      d += (s ? " L" : "M") + x.toFixed(2) + " " + y.toFixed(2);
    }
    return d;
  }
  function el(name, attrs) {
    var e = document.createElementNS(SVGNS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  }
  function baueNaht() {
    var svg = el("svg", { "class": "logo-web", viewBox: "0 0 100 8", preserveAspectRatio: "none", "aria-hidden": "true", focusable: "false" });
    // Reihenfolge erzeugt das Über-unter: Schuss B liegt unter den Kettfäden, Schuss A darüber
    svg.appendChild(el("path", { "class": "schuss schuss--b", d: welle(-1), pathLength: "1" }));
    for (var i = 1; i < N; i++) {
      var x = ((i / N) * 100).toFixed(2);
      var k = el("line", { "class": "kette", x1: x, x2: x, y1: "0.6", y2: "7.4" });
      k.style.transformOrigin = x + "px 4px";
      k.style.animationDelay = (0.05 * i) + "s";
      svg.appendChild(k);
    }
    svg.appendChild(el("path", { "class": "schuss schuss--a", d: welle(1), pathLength: "1" }));
    return svg;
  }

  function weben(a) {
    if (reduce) return;
    a.classList.remove("is-weaving");
    void a.offsetWidth;      // Animation neu starten
    a.classList.add("is-weaving");
  }

  function init() {
    var logos = document.querySelectorAll("a.logo");
    var schonGesehen = false;
    try { schonGesehen = sessionStorage.getItem("cnf-logo-web") === "1"; sessionStorage.setItem("cnf-logo-web", "1"); } catch (e) {}
    Array.prototype.forEach.call(logos, function (a) {
      if (a.querySelector(".logo-web")) return;
      var txt = a.textContent.trim();                       // „co:nufactur“
      var i = txt.indexOf(":");
      var span = document.createElement("span");
      span.className = "logo__text";
      if (i > -1) {
        span.appendChild(document.createTextNode(txt.slice(0, i)));
        var dp = document.createElement("span");
        dp.className = "logo__dp";
        dp.textContent = ":";
        span.appendChild(dp);
        span.appendChild(document.createTextNode(txt.slice(i + 1)));
      } else {
        span.textContent = txt;
      }
      a.textContent = "";
      a.appendChild(span);
      a.appendChild(baueNaht());
      if (!schonGesehen) weben(a);
      a.addEventListener("mouseenter", function () { weben(a); });
      a.addEventListener("focus", function () { weben(a); });
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
