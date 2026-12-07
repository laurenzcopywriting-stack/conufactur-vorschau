(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var zahlen = [];
  document.querySelectorAll('[data-zaehlen]').forEach(function (row) {
    row.querySelectorAll('.stat__num').forEach(function (el) {
      var txt = el.textContent, m = txt.match(/^(\d+)(?:,(\d+))?(?:\u2013(\d+))?(.*)$/);
      if (!m) return;
      var bis = m[3] ? parseFloat(m[3]) : null; m[3] = m[4];
      var dec = m[2] ? m[2].length : 0;
      var echt = document.createElement('span'); echt.className = 'sr-only'; echt.textContent = txt;
      var anz = document.createElement('span'); anz.className = 'stat__zaehler'; anz.setAttribute('aria-hidden', 'true');
      el.textContent = ''; el.appendChild(echt); el.appendChild(anz);
      zahlen.push({ row: row, anz: anz, ziel: parseFloat(m[1] + (m[2] ? '.' + m[2] : '')), bis: bis, dec: dec, rest: m[3], last: '' });
    });
  });
  if (!zahlen.length) return;
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function smooth(p) { return p * p * (3 - 2 * p); }
  var ticking = false;
  function render() {
    ticking = false;
    var vh = window.innerHeight;
    zahlen.forEach(function (z) {
      var p = smooth(clamp((vh - z.row.getBoundingClientRect().top) / (vh * 0.45)));
      var v = z.ziel * p;
      var t = (z.dec ? v.toFixed(z.dec).replace('.', ',') : String(Math.round(v))) + (z.bis !== null ? '\u2013' + Math.round(z.bis * p) : '') + z.rest;
      if (t !== z.last) { z.anz.textContent = t; z.last = t; }
    });
  }
  function request() { if (!ticking) { ticking = true; requestAnimationFrame(render); } }
  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', request);
  render();
})();
