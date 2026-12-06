(function () {
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var boxes = [].slice.call(document.querySelectorAll('.way-anim'));
  if (!boxes.length) return;

  function setup(box) {
    var own = box.getAttribute('data-way') === 'own';
    var item = { box: box, own: own };
    if (own) {
      item.path = box.querySelector('.done');
      item.dot = box.querySelector('.own-dot');
      item.stones = [].slice.call(box.querySelectorAll('.stone'));
      item.len = item.path.getTotalLength();
      item.stones.forEach(function (st) {
        var pt = item.path.getPointAtLength(item.len * parseFloat(st.getAttribute('data-t')));
        st.setAttribute('cx', pt.x.toFixed(1)); st.setAttribute('cy', pt.y.toFixed(1));
      });
    }
    return item;
  }
  var items = boxes.map(setup);

  function progress(el) {
    var r = el.getBoundingClientRect(), vh = window.innerHeight || 800;
    var start = vh * 0.95, end = vh * 0.4;
    var p = (start - r.top) / (start - end);
    return p < 0 ? 0 : p > 1 ? 1 : p;
  }

  function render() {
    items.forEach(function (it) {
      var p = progress(it.box);
      if (it.last === p) return;
      it.last = p;
      it.box.style.setProperty('--p', p.toFixed(4));
      if (it.own) {
        var pt = it.path.getPointAtLength(it.len * p);
        it.dot.setAttribute('cx', pt.x.toFixed(1)); it.dot.setAttribute('cy', pt.y.toFixed(1));
        it.stones.forEach(function (st) {
          st.classList.toggle('is-reached', p >= parseFloat(st.getAttribute('data-t')) - 0.005);
        });
      }
    });
    requestAnimationFrame(render);
  }
  requestAnimationFrame(render);
})();
