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
    var BOUNDS = [292, 216, 146, 80];          // границы колец: Материя, Человек, Дух, центр
    var FILL = ['#3a1c62', '#24407a', '#1b6468'];
    var EDGE = ['#7c4fb3', '#5a7fc0', '#4fb0a6'];
    var LEVELS = ['Материя', 'Человек', 'Дух'];
    // время, мс: поле видно сразу, фишка ждёт, потом ходит по клетке
    var WAIT = 1600, HOP = 300, REST = 110, CORE = 1100;

    var grid = document.createElement('div'); grid.className = 'wrap field-grid';
    var copy = stage.querySelector('.journey-grid > div');
    copy.classList.add('field-copy');
    copy.classList.remove('reveal');
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 600 600');
    svg.setAttribute('class', 'field-svg');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Игровое поле «Прикосновение Рэйки»: три кольца по двенадцать клеток, Материя, Человек и Дух, фишка проходит их до центра');
    grid.appendChild(svg); grid.appendChild(copy);
    stage.innerHTML = ''; stage.appendChild(grid);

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
    var f = function (p) { return p[0].toFixed(2) + ' ' + p[1].toFixed(2); };
    // клетка 1 внизу, номера растут против часовой стрелки, как на поле
    var angleOf = function (k) { return 90 - k * 30; };

    var defs = el('defs', {});
    var bg = el('radialGradient', { id: 'fBg', cx: '50%', cy: '45%', r: '75%' }, defs);
    el('stop', { offset: '0', 'stop-color': '#1d3563' }, bg);
    el('stop', { offset: '.6', 'stop-color': '#21184a' }, bg);
    el('stop', { offset: '1', 'stop-color': '#160f33' }, bg);
    var core = el('radialGradient', { id: 'fCore' }, defs);
    el('stop', { offset: '0', 'stop-color': '#f4ec7a' }, core);
    el('stop', { offset: '.45', 'stop-color': '#9fcf6a' }, core);
    el('stop', { offset: '1', 'stop-color': '#1f7a70' }, core);
    var shine = el('radialGradient', { id: 'fShine' }, defs);
    el('stop', { offset: '0', 'stop-color': '#fff6b0', 'stop-opacity': '.9' }, shine);
    el('stop', { offset: '1', 'stop-color': '#fff6b0', 'stop-opacity': '0' }, shine);
    var pawnG = el('radialGradient', { id: 'fPawn', cx: '35%', cy: '30%', r: '70%' }, defs);
    el('stop', { offset: '0', 'stop-color': '#ff8cc6' }, pawnG);
    el('stop', { offset: '.55', 'stop-color': '#e0187a' }, pawnG);
    el('stop', { offset: '1', 'stop-color': '#8d0b4b' }, pawnG);

    // полотно поля со звёздами
    el('rect', { x: 0, y: 0, width: 600, height: 600, rx: 22, fill: 'url(#fBg)' });
    var seed = 7, rnd = function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    var stars = el('g', { fill: '#fff' });
    for (var s = 0; s < 70; s++) {
      var x = rnd() * 600, y = rnd() * 600;
      if (Math.hypot(x - C, y - C) < 300) continue;
      el('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: (0.6 + rnd() * 1.4).toFixed(2), opacity: (0.35 + rnd() * 0.6).toFixed(2) }, stars);
    }
    [[44, 52], [560, 70], [548, 540], [60, 560], [300, 14]].forEach(function (q) {
      el('path', { d: 'M' + q[0] + ' ' + (q[1] - 9) + ' L' + (q[0] + 2) + ' ' + (q[1] - 2) + ' L' + (q[0] + 9) + ' ' + q[1] + ' L' + (q[0] + 2) + ' ' + (q[1] + 2) + ' L' + q[0] + ' ' + (q[1] + 9) + ' L' + (q[0] - 2) + ' ' + (q[1] + 2) + ' L' + (q[0] - 9) + ' ' + q[1] + ' L' + (q[0] - 2) + ' ' + (q[1] - 2) + 'Z', fill: '#fff', opacity: '.85' });
    });

    // клетки: 3 кольца по 12
    var cells = [], marks = [], spots = [], nums = [];
    for (var j = 0; j < 3; j++) {
      var rO = BOUNDS[j], rI = BOUNDS[j + 1], rMid = (rO + rI) / 2;
      for (var k = 0; k < 12; k++) {
        var a0 = angleOf(k) - 15, a1 = angleOf(k) + 15;
        var d = 'M' + f(pt(rO, a0)) + ' A' + rO + ' ' + rO + ' 0 0 1 ' + f(pt(rO, a1)) +
          ' L' + f(pt(rI, a1)) + ' A' + rI + ' ' + rI + ' 0 0 0 ' + f(pt(rI, a0)) + 'Z';
        cells.push(el('path', { d: d, fill: FILL[j], stroke: EDGE[j], 'stroke-width': 1.4 }));
        marks.push(el('path', { d: d, fill: '#efc666', class: 'visit', opacity: 0 }));
        var n = el('text', { class: 'num', x: pt(rMid - 10, angleOf(k))[0].toFixed(2), y: pt(rMid - 10, angleOf(k))[1].toFixed(2) });
        n.textContent = String(j * 12 + k + 1);
        nums.push(n);
        spots.push(pt(rMid + 16, angleOf(k)));
      }
    }
    el('circle', { cx: C, cy: C, r: BOUNDS[0], fill: 'none', stroke: '#9b6bd6', 'stroke-width': 2.5 });
    el('circle', { cx: C, cy: C, r: BOUNDS[3], fill: 'url(#fCore)', stroke: EDGE[2], 'stroke-width': 1.4 });
    var glow = el('circle', { cx: C, cy: C, r: 150, fill: 'url(#fShine)', opacity: 0 });
    var kanji = el('text', { class: 'kanji', x: C, y: C }); kanji.textContent = '靈氣';

    // фишка
    var pawn = el('g', { class: 'pawn' });
    var shadow = el('ellipse', { rx: 12, ry: 6, cy: 9, fill: '#000', opacity: '.35' }, pawn);
    var body = el('g', {}, pawn);
    el('circle', { r: 12, fill: 'url(#fPawn)', stroke: '#5c0632', 'stroke-width': 1 }, body);
    el('circle', { r: 4, cx: -4, cy: -4, fill: '#fff', opacity: '.55' }, body);
    var place = function (p, lift) {
      pawn.setAttribute('transform', 'translate(' + p[0].toFixed(2) + ' ' + p[1].toFixed(2) + ')');
      body.setAttribute('transform', 'translate(0 ' + (-lift * 16).toFixed(2) + ') scale(' + (1 + lift * 0.18).toFixed(3) + ')');
      shadow.setAttribute('opacity', (0.35 - lift * 0.2).toFixed(2));
    };
    var start = pt(BOUNDS[0] + 22, 90);
    place(start, 0);

    // расписание: шаг 01 пока фишка ждёт, 02 на Материи и Человеке, 03 на Духе, 04 в центре
    var tWalk = WAIT, tCore = tWalk + 36 * (HOP + REST), tEnd = tCore + CORE;
    var STEP_AT = [0, tWalk, tWalk + 24 * (HOP + REST), tCore];

    var curStep = -1, curCell = -2;
    function showStep(n) {
      steps.forEach(function (s, i) {
        if (i === n) {
          s.classList.remove('is-hiding');
          s.classList.remove('is-shown'); void s.offsetHeight; s.classList.add('is-shown');
        } else if (s.classList.contains('is-shown')) {
          s.classList.add('is-hiding'); s.classList.remove('is-shown');
          (function (x) { setTimeout(function () { x.classList.remove('is-hiding'); }, 200); })(s);
        }
      });
    }
    function setCell(cell) {
      if (cell === curCell) return;
      curCell = cell;
      marks.forEach(function (m, i) { m.setAttribute('opacity', i === cell ? '.3' : '0'); });
      nums.forEach(function (t, i) { t.classList.toggle('lit', i === cell); });
      cellOut.textContent = cell < 0 ? '00' : String(cell + 1).padStart(2, '0');
      var lv = cell < 0 ? -1 : Math.floor(cell / 12);
      lvlOut.textContent = lv < 0 ? 'старт' : LEVELS[lv];
      lvlTabs.forEach(function (s, i) { s.classList.toggle('on', i === lv); });
    }
    function render(t) {
      var cell = -1;
      if (t < tWalk) {
        place(start, 0);
      } else if (t < tCore) {
        var u = t - tWalk, n = Math.floor(u / (HOP + REST)), q = clamp((u - n * (HOP + REST)) / HOP);
        var from = n === 0 ? start : spots[n - 1], to = spots[n];
        var e = q < 1 ? (1 - Math.cos(Math.PI * q)) / 2 : 1;
        place([from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e], Math.sin(Math.PI * q));
        cell = q > 0.5 ? n : n - 1;
      } else {
        var c = easeOut(range(t, tCore, tEnd));
        var a = spots[35];
        place([a[0] + (C - a[0]) * c, a[1] + (C - a[1]) * c], Math.sin(Math.PI * Math.min(1, c * 1.2)) * 0.8);
        cell = 35;
        glow.setAttribute('opacity', c.toFixed(3));
        kanji.style.opacity = String(c);
      }
      setCell(cell);
      if (t >= tCore) marks[35].setAttribute('opacity', ((1 - easeOut(range(t, tCore, tEnd))) * 0.3).toFixed(3));
      var step = 0;
      for (var i = 0; i < STEP_AT.length; i++) if (t >= STEP_AT[i]) step = i;
      if (step !== curStep) { curStep = step; showStep(step); }
      barFills.forEach(function (b, i) {
        b.style.transform = 'scaleX(' + range(t, STEP_AT[i], STEP_AT[i + 1] || tEnd).toFixed(3) + ')';
      });
    }
    render(0);

    // запускается само, когда поле на экране; доиграв, остаётся в центре
    var played = false;
    function play() {
      if (played) return; played = true;
      if (reduced) { render(tEnd); return; }
      var t0 = 0;
      subs.push(function (now) {
        if (!t0) t0 = now;
        var t = now - t0;
        if (t > tEnd + 50) return;
        render(Math.min(t, tEnd));
      });
    }
    if ('IntersectionObserver' in window) {
      var fo = new IntersectionObserver(function (es) {
        if (es[0].isIntersecting) { fo.disconnect(); play(); }
      }, { threshold: 0.45 });
      fo.observe(svg);
    } else play();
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
