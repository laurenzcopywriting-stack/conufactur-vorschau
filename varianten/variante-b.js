(() => {
  const ANZAHL = 241;
  const breite = Math.min(innerWidth, innerHeight * 1.77) * devicePixelRatio > 1000 ? 1600 : 900;
  const pfad = (i) => `varianten/weben/${breite}/${String(i + 1).padStart(4, '0')}.webp`;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const c = document.createElement('canvas');
  c.className = 'gewebe'; c.setAttribute('aria-hidden', 'true');
  document.body.prepend(c);
  const ctx = c.getContext('2d');
  const bilder = new Array(ANZAHL);
  let soll = 0, ist = 0, zuletzt = -1;

  function groesse() { c.width = innerWidth * devicePixelRatio; c.height = innerHeight * devicePixelRatio; zuletzt = -1; }
  function malen(i) {
    let j = i; while (j > 0 && !bilder[j]) j--;
    const img = bilder[j]; if (!img || j === zuletzt) return;
    zuletzt = j;
    const s = Math.max(c.width / img.width, c.height / img.height);
    const w = img.width * s, h = img.height * s;
    ctx.drawImage(img, (c.width - w) / 2, (c.height - h) / 2, w, h);
  }
  function laden(i) {
    return new Promise((ok) => { const im = new Image(); im.onload = () => { bilder[i] = im; ok(); }; im.onerror = ok; im.src = pfad(i); });
  }
  function fortschritt() {
    const max = document.documentElement.scrollHeight - innerHeight;
    return max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
  }
  async function start() {
    groesse(); addEventListener('resize', groesse);
    if (still) { await laden(ANZAHL - 1); malen(ANZAHL - 1); return; }
    const reihe = []; const drin = new Set();
    for (const schritt of [16, 8, 4, 2, 1]) for (let i = 0; i < ANZAHL; i += schritt) if (!drin.has(i)) { drin.add(i); reihe.push(i); }
    await laden(0); malen(0);
    (async () => { for (const i of reihe) await laden(i); })();
    addEventListener('scroll', () => { soll = fortschritt(); }, { passive: true });
    const tick = () => { ist += (soll - ist) * 0.12; malen(Math.round(ist * (ANZAHL - 1))); requestAnimationFrame(tick); };
    tick();
  }
  start();
})();
