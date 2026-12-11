// Entry page sky: twinkling stars with a little parallax, and a glowing dot flying along a dashed path.
(function () {
  function eggRec(id) { if (window.JellyEggs) return JellyEggs.hit(id); try { var f = JSON.parse(localStorage.getItem('jelly-eggs')) || {}; if (!f[id]) { f[id] = Date.now(); localStorage.setItem('jelly-eggs', JSON.stringify(f)); } } catch (e) {} }
  var c = document.querySelector('.sky'); if (!c) return;
  var x = c.getContext('2d'), dpr = Math.min(2, window.devicePixelRatio || 1), W, H, stars = [], t = 0;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var mx = 0, my = 0, px = 0, py = 0;
  function size() {
    W = c.width = innerWidth * dpr; H = c.height = innerHeight * dpr;
    var n = Math.round(innerWidth * innerHeight / 5200); stars = [];
    for (var i = 0; i < n; i++) stars.push({ x: Math.random() * W, y: Math.random() * H * .9, r: (Math.random() * 1.3 + .3) * dpr, p: Math.random() * 6.3, d: Math.random() * .8 + .2 });
  }
  size(); addEventListener('resize', size);
  addEventListener('pointermove', function (e) { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true });
  var shoot = null, jf = null;
  function frame() {
    t += .004; px += (mx - px) * .05; py += (my - py) * .05;
    x.clearRect(0, 0, W, H);
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      x.globalAlpha = .3 + .4 * (.5 + .5 * Math.sin(t * 5 + s.p));
      x.fillStyle = '#fff'; x.beginPath();
      x.arc(s.x - px * 30 * dpr * s.d, s.y - py * 20 * dpr * s.d, s.r, 0, 6.29); x.fill();
    }
    // a shooting star now and then
    if (!shoot && Math.random() < .004) shoot = { x: Math.random() * W * .7 + W * .2, y: Math.random() * H * .3, k: 0 };
    if (shoot) {
      shoot.k += .02; var len = 160 * dpr, sx = shoot.x - shoot.k * 420 * dpr, sy = shoot.y + shoot.k * 180 * dpr;
      var g = x.createLinearGradient(sx, sy, sx + len, sy - len * .43);
      g.addColorStop(0, '#ffffffcc'); g.addColorStop(1, '#ffffff00');
      x.globalAlpha = 1 - shoot.k; x.strokeStyle = g; x.lineWidth = 1.4 * dpr;
      x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + len, sy - len * .43); x.stroke();
      shoot.hx = sx / dpr; shoot.hy = sy / dpr;
      if (shoot.k >= 1) shoot = null;
    }
    // a glowing jellyfish drifts up now and then (Jelly is short for jellyfish)
    if (!jf && t > .25 && Math.random() < .004) jf = { x: (Math.random() * .7 + .15) * W, y: H + 90 * dpr, s: (Math.random() * .5 + .8) * dpr, k: Math.random() * 6 };
    if (jf) {
      jf.y -= H / 1500; jf.k += .06;
      var bw = 17 * jf.s, bh = 15 * jf.s / (1 + .14 * Math.sin(jf.k)), jx = jf.x + Math.sin(jf.k * .25) * 14 * dpr - px * 18 * dpr, jy = jf.y - py * 12 * dpr;
      jf.sx = jx / dpr; jf.sy = jy / dpr;
      var spinA = 0; if (jf.spin) { var sk = (performance.now() - jf.spin) / 900; if (sk >= 1) jf.spin = 0; else spinA = (1 - Math.pow(1 - sk, 3)) * Math.PI * 2; }
      x.save(); x.translate(jx, jy); if (spinA) x.rotate(spinA); x.globalAlpha = jf.spin ? .9 : .62; x.shadowColor = '#7fe7ff'; x.shadowBlur = 22 * dpr;
      x.strokeStyle = '#7fe7ffaa'; x.lineWidth = 1.5 * dpr;
      for (var q = 0; q < 4; q++) {
        var ox = -bw * .72 + q * bw * .48; x.beginPath(); x.moveTo(ox, 0);
        for (var m = 1; m <= 9; m++) x.lineTo(ox + Math.sin(jf.k * .8 + m * .7 + q) * 3.2 * dpr, m * 5 * jf.s);
        x.stroke();
      }
      var jg = x.createRadialGradient(-bw * .25, -bh * .6, 1, 0, -bh * .3, bw * 1.2);
      jg.addColorStop(0, '#e6fbff'); jg.addColorStop(1, '#4cc9f0');
      x.fillStyle = jg; x.beginPath(); x.ellipse(0, 0, bw, bh, 0, Math.PI, 0); x.closePath(); x.fill();
      x.restore();
      if (jf.y < -120 * dpr) jf = null;
    }
    // the flight path
    x.globalAlpha = 1;
    var pts = [], N = 140;
    for (var j = 0; j <= N; j++) { var u = j / N; pts.push([W * (.02 + .96 * u), H * (.74 - .17 * Math.sin(u * Math.PI * 1.3 + t) - .045 * Math.sin(u * 9 + t * 3))]); }
    x.setLineDash([4 * dpr, 11 * dpr]); x.lineDashOffset = -t * 420 * dpr;
    x.strokeStyle = '#ffb27a80'; x.lineWidth = 1.5 * dpr; x.beginPath();
    pts.forEach(function (p, k) { k ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]); }); x.stroke(); x.setLineDash([]);
    var k2 = (t * .55) % 1, p = pts[Math.floor(k2 * N)];
    x.fillStyle = '#ffd9a0'; x.shadowColor = '#ffb27a'; x.shadowBlur = 20 * dpr;
    x.beginPath(); x.arc(p[0], p[1], 4.2 * dpr, 0, 6.29); x.fill(); x.shadowBlur = 0;
    if (!reduce) requestAnimationFrame(frame);
  }
  frame();

  // Easter eggs: tap the jellyfish to make it spin, tap a shooting star to make a wish
  var root = document.documentElement, T = function (en, zh) { return root.getAttribute('data-lang') === 'zh' ? zh : en; };
  var toastEl, toastT;
  function toast(msg) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'egg-toast'; toastEl.setAttribute('role', 'status'); document.body.appendChild(toastEl); }
    toastEl.textContent = msg; toastEl.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('on'); }, 3600);
  }
  var WISHES = [
    ['a free afternoon with nothing to do', '一个什么都不用做的下午'],
    ['your code compiles first time', '代码一次编译通过'],
    ['spice pork for dinner tonight', '今晚吃水煮肉片'],
    ['sunshine in Bristol tomorrow (rare)', '布里斯托明天出太阳（稀有）'],
    ['every drone lands the right way up', '每架无人机都稳稳落地'],
    ['someone you miss messages you today', '今天有个你想念的人给你发消息']
  ];
  document.addEventListener('click', function (e) {
    if (e.target.closest('a, button')) return;
    var X = e.clientX, Y = e.clientY;
    if (jf && jf.sx != null && Math.abs(X - jf.sx) < 46 && Y > jf.sy - 40 && Y < jf.sy + 70) {
      jf.spin = performance.now(); eggRec('spin');
      toast(T('🪼 Jelly as in jellyfish. Wheee!', '🪼 Jelly 是海蜇的 Jelly，转个圈！'));
      return;
    }
    if (shoot && shoot.hx != null && Math.hypot(X - shoot.hx, Y - shoot.hy) < 90) {
      var w = WISHES[Math.floor(Math.random() * WISHES.length)]; eggRec('wish');
      toast('🌠 ' + T('Wish granted: ' + w[0] + '.', '愿望成真：' + w[1] + '。'));
      shoot = null;
    }
  });
})();
