// Life home: a moving background — a drifting dot grid, floating candy shapes and hobby stickers,
// with a little mouse parallax. Everything is transform/opacity only, so it stays cheap.
(function () {
  if (!document.body.classList.contains('page-life')) return;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var COLORS = ['#ff9f1c', '#3ddc97', '#ffd23f', '#ff5964', '#4cc9f0'];
  var SHAPES = [
    '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="14" fill="C"/></svg>',
    '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="13" fill="none" stroke="C" stroke-width="5"/></svg>',
    '<svg viewBox="0 0 40 40"><path d="M20 3l4.6 11.4L37 15l-9.5 8 3 12.3L20 28.6 9.5 35.3l3-12.3L3 15l12.4-.6z" fill="C"/></svg>',
    '<svg viewBox="0 0 60 24"><path d="M4 16c6-10 10-10 14 0s8 10 14 0 8-10 14 0 6 6 10 2" fill="none" stroke="C" stroke-width="5" stroke-linecap="round"/></svg>',
    '<svg viewBox="0 0 40 40"><path d="M20 6v28M6 20h28" stroke="C" stroke-width="6" stroke-linecap="round"/></svg>',
    '<svg viewBox="0 0 40 40"><rect x="8" y="8" width="24" height="24" rx="6" fill="C"/></svg>'
  ];
  var EMOJI = ['📷', '🎧', '🌶️', '🚗', '🍊', '🎮', '📻', '🌱', '✈️', '🍜'];

  var bg = document.createElement('div'); bg.className = 'life-bg'; bg.setAttribute('aria-hidden', 'true');
  var grid = document.createElement('div'); grid.className = 'lb-grid'; bg.appendChild(grid);
  var narrow = innerWidth < 700;
  var nShapes = narrow ? 12 : 22, nEmoji = narrow ? 6 : 10;
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function add(html, cls, size, depth) {
    var wrap = document.createElement('span'); wrap.className = 'lb-item ' + cls;
    wrap.style.left = rnd(-3, 97).toFixed(1) + '%';
    wrap.style.top = rnd(-5, 135).toFixed(1) + '%';
    wrap.style.setProperty('--d', depth.toFixed(2));
    var inner = document.createElement('i');
    inner.innerHTML = html;
    if (cls === 'lb-emoji') inner.style.fontSize = size + 'px'; else inner.style.width = size + 'px';
    inner.style.setProperty('--dur', rnd(16, 34).toFixed(1) + 's');
    inner.style.setProperty('--spin', (Math.random() < .5 ? -1 : 1) * Math.round(rnd(90, 360)) + 'deg');
    inner.style.setProperty('--dx', rnd(-60, 60).toFixed(0) + 'px');
    inner.style.setProperty('--dy', rnd(-120, -40).toFixed(0) + 'px');
    inner.style.animationDelay = (-rnd(0, 30)).toFixed(1) + 's';
    wrap.appendChild(inner); bg.appendChild(wrap);
  }
  for (var i = 0; i < nShapes; i++) {
    var c = COLORS[i % COLORS.length];
    add(SHAPES[Math.floor(Math.random() * SHAPES.length)].replace(/C/g, c), 'lb-shape', Math.round(rnd(14, 42)), rnd(.3, 1.2));
  }
  for (var j = 0; j < nEmoji; j++) add('<b>' + EMOJI[j % EMOJI.length] + '</b>', 'lb-emoji', Math.round(rnd(26, 40)), rnd(.8, 1.8));
  // jellyfish — Jelly is short for jellyfish (海蜇)
  if (window.Jellyfish) for (var k = 0; k < (narrow ? 3 : 6); k++) add(Jellyfish.svg(k, false), 'lb-jelly', Math.round(rnd(30, 62)), rnd(.5, 1.4));
  document.body.insertBefore(bg, document.body.firstChild);
  if (reduce) return;

  // mouse parallax, eased
  var tx = 0, ty = 0, x = 0, y = 0, raf = 0;
  function step() {
    x += (tx - x) * .06; y += (ty - y) * .06;
    bg.style.setProperty('--px', x.toFixed(2)); bg.style.setProperty('--py', y.toFixed(2));
    raf = Math.abs(tx - x) + Math.abs(ty - y) > .01 ? requestAnimationFrame(step) : 0;
  }
  addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse') return;
    tx = (e.clientX / innerWidth - .5) * 2; ty = (e.clientY / innerHeight - .5) * 2;
    if (!raf) raf = requestAnimationFrame(step);
  }, { passive: true });
  // a light scroll parallax too
  var sy = 0;
  addEventListener('scroll', function () {
    var v = Math.min(scrollY, 4000) / 4000;
    if (Math.abs(v - sy) > .002) { sy = v; bg.style.setProperty('--sy', v.toFixed(3)); }
  }, { passive: true });
})();
