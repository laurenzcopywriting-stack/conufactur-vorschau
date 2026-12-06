(function () {
  var show = document.querySelector('.stadtshow');
  if (!show) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var stage = show.querySelector('.stadtshow__stage');
  var slides = Array.prototype.slice.call(show.querySelectorAll('.stadtshow__slide'));
  var interval = parseInt(show.getAttribute('data-interval'), 10) || 3000;
  var current = 0, timer = null, inView = false;

  function go(i) {
    slides[current].classList.remove('is-active');
    slides[current].setAttribute('aria-hidden', 'true');
    current = (i + slides.length) % slides.length;
    slides[current].classList.add('is-active');
    slides[current].removeAttribute('aria-hidden');
    var next = slides[(current + 1) % slides.length].querySelector('img');
    if (next && next.loading === 'lazy') next.loading = 'eager';
  }
  function sync() {
    var run = inView && !document.hidden;
    if (run && !timer) timer = setInterval(function () { go(current + 1); }, interval);
    if (!run && timer) { clearInterval(timer); timer = null; }
  }
  document.addEventListener('visibilitychange', sync);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) { inView = entries[0].isIntersecting; sync(); }, { threshold: 0.35 }).observe(stage);
  } else { inView = true; sync(); }
})();
