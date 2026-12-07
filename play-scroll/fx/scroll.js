(function () {
  var doc = document.documentElement;
  doc.classList.add('js');
  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  var clamp = function (v, a, b) { a = a == null ? 0 : a; b = b == null ? 1 : b; return Math.min(b, Math.max(a, v)); };
  var range = function (v, a, b) { return clamp((v - a) / (b - a)); };
  var easeOut = function (t) { return 1 - Math.pow(1 - t, 3); };

  /* ---------- один цикл на всю страницу (scrolltide engine) ---------- */
  var lenis = null;
  if (!reduced && window.Lenis) lenis = new window.Lenis({ lerp: 0.09, smoothWheel: true, wheelMultiplier: 0.9 });
  var subs = [];
  function loop(t) {
    if (lenis) lenis.raf(t);
    for (var i = 0; i < subs.length; i++) subs[i](t);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  function drive(section, render) {
    var last = -1;
    subs.push(function () {
      var r = section.getBoundingClientRect(), vh = window.innerHeight;
      if (r.bottom < 0 || r.top > vh) return;
      var p = clamp(-r.top / Math.max(1, r.height - vh));
      if (Math.abs(p - last) < 0.00005) return;
      last = p;
      render(p);
    });
  }
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var t = document.querySelector(a.getAttribute('href'));
      if (!t || !lenis) return;
      e.preventDefault();
      lenis.scrollTo(t, { duration: 1.4 });
    });
  });

  /* ---------- поле игры: 3 кольца по 12 клеток, фишка идёт к центру ---------- */
  var stage = document.querySelector('.field-stage');
  if (stage) buildField(stage);

  function buildField(stage) {
    var NS = 'http://www.w3.org/2000/svg';
    var C = 300;
    var BOUNDS = [290, 215, 145, 80];         // границы колец: Материя, Человек, Дух, центр
    var MID = [274, 200, 130];                // радиус дорожки фишки, у внешнего края кольца
    var NUM = [240, 172, 104];                // радиус цифр, ближе к центру, чтобы линия их не перечёркивала
    var LEVELS = ['Материя', 'Человек', 'Дух'];
    // 0.00–0.16  кольца и спицы прорисовываются, шаг 01
    // 0.16–0.86  фишка проходит клетки 1→36, шаги 02 и 03
    // 0.86–1.00  фишка входит в центр, загорается знак Рэйки, шаг 04
    var BEATS = { ink: [0, 0.16], walk: [0.16, 0.86], core: [0.86, 0.97] };
    var STEP_AT = [0, 0.16, 0.55, 0.86];

    var pin = document.createElement('div'); pin.className = 'field-pin';
    var grid = document.createElement('div'); grid.className = 'wrap field-grid';
    var copy = stage.querySelector('.journey-grid > div');
    copy.classList.add('field-copy');
    copy.classList.remove('reveal');
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 600 600');
    svg.setAttribute('class', 'field-svg');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Игровое поле: три кольца по двенадцать клеток, Материя, Человек и Дух, и путь фишки к центру');
    grid.appendChild(svg); grid.appendChild(copy);
    pin.appendChild(grid);
    stage.innerHTML = ''; stage.appendChild(pin);

    var h2 = copy.querySelector('h2'); h2.removeAttribute('style'); h2.style.marginBottom = '22px';
    var readout = document.createElement('p'); readout.className = 'readout'; readout.setAttribute('aria-live', 'off');
    readout.innerHTML = '<span>Клетка <b class="ro-cell">00</b> из 36</span><span>Уровень <b class="ro-lvl">старт</b></span>';
    h2.after(readout);
    var cellOut = readout.querySelector('.ro-cell'), lvlOut = readout.querySelector('.ro-lvl');
    var lvlTabs = [].slice.call(copy.querySelectorAll('.levels span'));
    var steps = [].slice.call(copy.querySelectorAll('.step'));
    steps.forEach(function (s) {
      s.classList.add('t-stagger');
      s.setAttribute('aria-live', 'polite');
      var h = s.querySelector('h3'), p = s.querySelector('p');
      if (h) h.classList.add('t-stagger-line', 't-stagger-line--1');
      if (p) p.classList.add('t-stagger-line', 't-stagger-line--2');
    });
    var bars = document.createElement('div'); bars.className = 'step-bars'; bars.setAttribute('aria-hidden', 'true');
    bars.innerHTML = steps.map(function () { return '<i><b></b></i>'; }).join('');
    copy.appendChild(bars);
    var barFills = [].slice.call(bars.querySelectorAll('b'));

    function el(tag, attrs, parent) {
      var n = document.createElementNS(NS, tag);
      for (var k in attrs) n.setAttribute(k, attrs[k]);
      (parent || svg).appendChild(n);
      return n;
    }
    var pt = function (r, deg) { var a = deg * Math.PI / 180; return [C + r * Math.cos(a), C + r * Math.sin(a)]; };
    // клетка 1 внизу, номера растут против часовой стрелки, как на поле
    var angleOf = function (k) { return 90 - k * 30; };

    var defs = el('defs', {});
    var grad = el('radialGradient', { id: 'coreGlow' }, defs);
    el('stop', { offset: '0', 'stop-color': '#efc666', 'stop-opacity': '.55' }, grad);
    el('stop', { offset: '1', 'stop-color': '#efc666', 'stop-opacity': '0' }, grad);

    var ghost = el('g', { class: 'ghost' });
    BOUNDS.forEach(function (r) { el('circle', { cx: C, cy: C, r: r }, ghost); });

    var glow = el('circle', { class: 'core-glow', cx: C, cy: C, r: 120, fill: 'url(#coreGlow)' });

    var rings = BOUNDS.map(function (r) {
      return el('circle', { class: 'ring', cx: C, cy: C, r: r, pathLength: 1, 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1, transform: 'rotate(90 300 300)' });
    });
    var spokes = [];
    for (var j = 0; j < 3; j++) {
      for (var k = 0; k < 12; k++) {
        var a = angleOf(k) + 15, p1 = pt(BOUNDS[j + 1], a), p2 = pt(BOUNDS[j], a);
        spokes.push(el('line', { class: 'spoke', x1: p1[0], y1: p1[1], x2: p2[0], y2: p2[1], pathLength: 1, 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1 }));
      }
    }

    // путь фишки: дуга по каждому кольцу, шаг внутрь между кольцами, потом в центр
    var centers = [], d = '', lens = [0], total = 0;
    for (j = 0; j < 3; j++) for (k = 0; k < 12; k++) centers.push(pt(MID[j], angleOf(k)));
    d = 'M' + centers[0][0].toFixed(2) + ' ' + centers[0][1].toFixed(2);
    for (var i = 1; i < centers.length; i++) {
      var sameRing = Math.floor(i / 12) === Math.floor((i - 1) / 12), seg;
      if (sameRing) {
        var r = MID[Math.floor(i / 12)];
        d += ' A' + r + ' ' + r + ' 0 0 0 ' + centers[i][0].toFixed(2) + ' ' + centers[i][1].toFixed(2);
        seg = r * Math.PI / 6;
      } else {
        d += ' L' + centers[i][0].toFixed(2) + ' ' + centers[i][1].toFixed(2);
        seg = Math.hypot(centers[i][0] - centers[i - 1][0], centers[i][1] - centers[i - 1][1]);
      }
      total += seg; lens.push(total);
    }
    var last = centers[centers.length - 1];
    total += Math.hypot(last[0] - C, last[1] - C); lens.push(total);
    d += ' L' + C + ' ' + C;
    // шаг 03 включается ровно когда фишка входит в «Дух» (клетка 25)
    STEP_AT[2] = BEATS.walk[0] + (BEATS.walk[1] - BEATS.walk[0]) * (lens[24] / lens[35]);
    var trail = el('path', { class: 'trail', d: d, pathLength: 1, 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1 });

    var nums = centers.map(function (c0, n) {
      var c = pt(NUM[Math.floor(n / 12)], angleOf(n % 12));
      var t = el('text', { class: 'num', x: c[0].toFixed(2), y: c[1].toFixed(2) });
      t.textContent = String(n + 1);
      return t;
    });
    var kanji = el('text', { class: 'kanji', x: C, y: C }); kanji.textContent = '靈氣';
    var rider = el('g', { class: 'rider' });
    el('circle', { class: 'rider-halo', r: 15 }, rider);
    el('circle', { class: 'rider-dot', r: 5.5 }, rider);
    rider.setAttribute('transform', 'translate(' + centers[0][0] + ' ' + centers[0][1] + ')');

    var curStep = -1, curCell = -2;
    function showStep(n) {
      steps.forEach(function (s, i) {
        if (i === n) {
          s.classList.remove('is-hiding', 's-off');
          s.classList.remove('is-shown'); void s.offsetHeight; s.classList.add('is-shown');
        } else if (s.classList.contains('is-shown')) {
          s.classList.add('is-hiding'); s.classList.remove('is-shown');
          (function (x) { setTimeout(function () { x.classList.remove('is-hiding'); }, 200); })(s);
        }
      });
    }

    drive(stage, function (p) {
      var ink = easeOut(range(p, BEATS.ink[0], BEATS.ink[1]));
      rings.forEach(function (c, i) { c.style.strokeDashoffset = String(1 - clamp(ink * 1.3 - i * 0.1)); });
      spokes.forEach(function (s, i) { s.style.strokeDashoffset = String(1 - clamp(ink * 1.6 - (i % 12) * 0.04 - Math.floor(i / 12) * 0.12)); });

      var w = range(p, BEATS.walk[0], BEATS.walk[1]);
      var core = easeOut(range(p, BEATS.core[0], BEATS.core[1]));
      var dist = w * lens[35] + core * (total - lens[35]);
      trail.style.strokeDashoffset = String(1 - dist / total);
      var at = trail.getPointAtLength(trail.getTotalLength() * (dist / total));
      rider.setAttribute('transform', 'translate(' + at.x.toFixed(2) + ' ' + at.y.toFixed(2) + ')');

      var cell = -1;
      while (cell < 35 && lens[cell + 1] <= dist + 0.5 && p >= BEATS.walk[0]) cell++;
      if (cell !== curCell) {
        curCell = cell;
        nums.forEach(function (t, i) { t.classList.toggle('lit', i <= cell); });
        cellOut.textContent = cell < 0 ? '00' : String(cell + 1).padStart(2, '0');
        var lv = cell < 0 ? -1 : Math.floor(cell / 12);
        lvlOut.textContent = lv < 0 ? 'старт' : LEVELS[lv];
        lvlTabs.forEach(function (s, i) { s.classList.toggle('on', i === lv); });
      }
      glow.style.opacity = String(core);
      kanji.style.opacity = String(core);

      var step = 0;
      for (var i = 0; i < STEP_AT.length; i++) if (p >= STEP_AT[i]) step = i;
      if (step !== curStep) { curStep = step; showStep(step); }
      barFills.forEach(function (b, i) {
        var a0 = STEP_AT[i], a1 = STEP_AT[i + 1] || 1;
        b.style.transform = 'scaleX(' + range(p, a0, a1).toFixed(3) + ')';
      });
    });
  }

  /* ---------- появление блоков ниже ---------- */
  var groups = [
    ['.request-group', 1], ['.audience-row', 1], ['.price-item', 1], ['.review-card', 1],
    ['.qa', 0], ['.about-text p', 1], ['.scene-text p', 1], ['.outcome-copy > *', 1], ['.final .wrap > *', 1]
  ];
  var items = [];
  groups.forEach(function (g) {
    [].slice.call(document.querySelectorAll(g[0])).forEach(function (n, i) {
      n.classList.add('rv'); n.style.setProperty('--i', g[1] ? String(i % 4) : '0'); items.push(n);
    });
  });
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach(function (n) { io.observe(n); });
  } else items.forEach(function (n) { n.classList.add('in'); });

  /* ---------- «Перед записью»: accordion из transitions.dev ---------- */
  [].slice.call(document.querySelectorAll('.qa details')).forEach(function (det, i) {
    var q = det.querySelector('summary').textContent, ans = det.querySelector('.answer');
    var box = document.createElement('div'); box.className = 't-acc'; box.setAttribute('data-open', 'false');
    var id = 'acc-' + i;
    box.innerHTML = '<button class="t-acc-head" aria-expanded="false" aria-controls="' + id + '"></button>' +
      '<div class="t-acc-panel" id="' + id + '"><div class="t-acc-panel-inner"></div></div>';
    var head = box.querySelector('.t-acc-head');
    head.textContent = q;
    head.insertAdjacentHTML('beforeend', '<span class="t-acc-chevron" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M4 6.5L8 10.5L12 6.5"/></svg></span>');
    box.querySelector('.t-acc-panel-inner').appendChild(ans);
    head.addEventListener('click', function () {
      var open = box.getAttribute('data-open') === 'true';
      box.setAttribute('data-open', String(!open));
      head.setAttribute('aria-expanded', String(!open));
    });
    det.replaceWith(box);
  });
})();
