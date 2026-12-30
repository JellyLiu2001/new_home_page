/* Celebrate: fireworks, confetti, champagne and a party, all drawn on one canvas, with synthesized sound. */
(function () {
  'use strict';
  var root = document.documentElement;
  var $ = function (s) { return document.querySelector(s); };
  var zh = function () { return root.getAttribute('data-lang') === 'zh'; };
  var T = function (en, z) { return zh() ? z : en; };
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var rnd = function (a, b) { return a + Math.random() * (b - a); };
  var pick = function (a) { return a[(Math.random() * a.length) | 0]; };
  var store = { get: function (k, d) { try { var v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }, set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };

  /* ------------------------------------------------------------------ canvas */
  var cv = $('#cel-fx'), ctx = cv.getContext('2d'), W = 0, H = 0, DPR = 1;
  var resize = function () { DPR = Math.min(Math.min(innerWidth, innerHeight) < 500 ? 1.25 : 1.5, window.devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * DPR; cv.height = H * DPR; ctx.setTransform(DPR, 0, 0, DPR, 0, 0); if (typeof emo === 'object') emo = {}; };
  resize(); addEventListener('resize', resize);
  var PAL = ['#ffd23f', '#ff7ac8', '#4cc9f0', '#3ddc97', '#ff9f1c', '#b48cff', '#ff5964', '#ffffff'];
  var GOLD = ['#ffd23f', '#ffe9a8', '#ffb347', '#fff4cc'];
  var scale = reduce ? 0.35 : (Math.min(W, H) < 500 ? 0.55 : 0.85);
  var P = [], R = [], MAX = reduce ? 400 : (Math.min(W, H) < 500 ? 900 : 1600), running = false, last = 0;

  var add = function (p) { if (P.length < MAX) P.push(p); };
  // a spark of a firework
  var spark = function (x, y, vx, vy, c, o) {
    o = o || {};
    add({ k: 'spark', x: x, y: y, vx: vx, vy: vy, c: c, life: 0, max: o.max || rnd(55, 85), g: o.g == null ? 0.045 : o.g, drag: o.drag || 0.975, s: o.s || rnd(1.6, 2.6), tw: o.tw || 0, tail: o.tail || 3, c2: o.c2 });
  };
  var flashDot = function (x, y, r, c) { add({ k: 'glow', x: x, y: y, vx: 0, vy: 0, r: Math.max(1, r || 1), c: c || '#fff', life: 0, max: 16 }); };

  var shapes = ['sphere', 'ring', 'heart', 'star', 'willow', 'double', 'palm', 'crossette', 'spiral', 'smile', 'butterfly', 'jelly'];
  // shapes drawn as a set of points, each [x, y, colour] within -1..1
  var DRAWN = {
    smile: function (n) { var o = [], i, a; for (i = 0; i < n * 0.6; i++) { a = i / (n * 0.6) * 6.283; o.push([Math.cos(a), Math.sin(a), '#ffd23f']); } for (i = 0; i < n * 0.22; i++) { a = 0.35 + i / (n * 0.22) * 2.44; o.push([Math.cos(a) * 0.58, Math.sin(a) * 0.58, '#ff9f1c']); } for (i = 0; i < n * 0.18; i++) { a = i * 0.9; o.push([(i % 2 ? 0.34 : -0.34) + Math.cos(a) * 0.07, -0.28 + Math.sin(a) * 0.12, '#ffffff']); } return o; },
    spiral: function (n) { var o = [], c = pick(PAL), d = pick(PAL); for (var i = 0; i < n; i++) { var k = i / n, a = k * 12.5 + (i % 2 ? 3.14 : 0); o.push([Math.cos(a) * k, Math.sin(a) * k, i % 2 ? c : d]); } return o; },
    butterfly: function (n) { var o = [], c = pick(['#ff7ac8', '#4cc9f0', '#b48cff']); for (var i = 0; i < n * 1.3; i++) { var t = i / (n * 1.3) * 6.283, r = Math.exp(Math.sin(t)) - 2 * Math.cos(4 * t) + Math.pow(Math.sin((2 * t - 3.1416) / 24), 5); o.push([Math.cos(t) * r / 3.6, -Math.sin(t) * r / 3.6, i % 4 ? c : '#ffffff']); } return o; },
    jelly: function (n) { var o = [], i, k; for (i = 0; i < n * 0.5; i++) { k = Math.PI + i / (n * 0.5) * Math.PI; o.push([Math.cos(k) * 0.8, Math.sin(k) * 0.85, '#ff9f1c']); } for (i = 0; i < n * 0.2; i++) { k = i / (n * 0.2); o.push([-0.8 + k * 1.6, Math.abs(Math.sin(k * 12.57)) * 0.1, '#ffd23f']); } for (i = 0; i < n * 0.4; i++) { k = (i >> 2) / (n * 0.1); o.push([-0.54 + (i % 4) * 0.36 + Math.sin(k * 6) * 0.07, 0.16 + k * 0.8, '#ffc37a']); } o.push([-0.28, -0.3, '#fff'], [0.28, -0.3, '#fff'], [-0.26, -0.27, '#fff'], [0.3, -0.27, '#fff']); return o; }
  };
  var burst = function (x, y, shape, opt) {
    opt = opt || {};
    var c1 = opt.c || pick(PAL), c2 = opt.c2 || pick(PAL), S = (opt.size || rnd(4.2, 6)) * (W < 500 ? 0.8 : 1), n = Math.round((opt.n || 110) * scale), i, a, v;
    flashDot(x, y, 70 * (opt.size || 5) / 5, c1);
    if (DRAWN[shape]) {
      DRAWN[shape](Math.max(60, n)).forEach(function (p) { spark(x, y, p[0] * S * 1.05 + rnd(-0.05, 0.05), p[1] * S * 1.05 + rnd(-0.05, 0.05), p[2], { g: 0.012, max: 88, tail: 2 }); });
    } else if (shape === 'heart') {
      for (i = 0; i < n; i++) { var t = i / n * Math.PI * 2, hx = 16 * Math.pow(Math.sin(t), 3), hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)); spark(x, y, hx * S / 17, hy * S / 17, i % 2 ? '#ff7ac8' : '#ff5964', { g: 0.02, max: 80 }); }
    } else if (shape === 'star') {
      for (i = 0; i < n; i++) { a = i / n * Math.PI * 2; var f = Math.abs(((a / (Math.PI * 2 / 5)) % 1) - 0.5) * 2; v = S * (0.45 + 0.55 * f); spark(x, y, Math.cos(a - Math.PI / 2) * v, Math.sin(a - Math.PI / 2) * v, i % 3 ? c1 : '#fff', { g: 0.02 }); }
    } else if (shape === 'ring') {
      var tilt = rnd(0.3, 1);
      for (i = 0; i < n; i++) { a = i / n * Math.PI * 2; spark(x, y, Math.cos(a) * S, Math.sin(a) * S * tilt, c1, { g: 0.03 }); }
      for (i = 0; i < n / 3; i++) { a = Math.random() * Math.PI * 2; v = Math.random() * S * 0.4; spark(x, y, Math.cos(a) * v, Math.sin(a) * v, c2, { g: 0.03, max: 50 }); }
    } else if (shape === 'willow') {
      for (i = 0; i < n; i++) { a = Math.random() * Math.PI * 2; v = Math.sqrt(Math.random()) * S * 0.75; spark(x, y, Math.cos(a) * v, Math.sin(a) * v, pick(GOLD), { g: 0.05, drag: 0.985, max: rnd(110, 160), tw: 1, tail: 7, s: 1.6 }); }
    } else if (shape === 'palm') {
      var arms = 8; for (i = 0; i < arms; i++) { a = i / arms * Math.PI * 2 + rnd(-0.1, 0.1); for (var j = 0; j < Math.round(14 * scale) + 2; j++) { v = S * (0.6 + j * 0.035); spark(x, y, Math.cos(a) * v, Math.sin(a) * v, j % 3 ? c1 : pick(GOLD), { g: 0.055, max: 90, tail: 5 }); } }
    } else if (shape === 'crossette') {
      for (i = 0; i < 12; i++) { a = i / 12 * Math.PI * 2; add({ k: 'cross', x: x, y: y, vx: Math.cos(a) * S * 0.7, vy: Math.sin(a) * S * 0.7, c: c1, life: 0, max: 34, g: 0.03, drag: 0.97, s: 2.6 }); }
    } else {
      for (i = 0; i < n; i++) { a = Math.random() * Math.PI * 2; v = Math.pow(Math.random(), 0.35) * S; spark(x, y, Math.cos(a) * v, Math.sin(a) * v, shape === 'double' && i % 2 ? c2 : c1, { tw: Math.random() < 0.25 ? 1 : 0 }); }
      if (shape === 'double') for (i = 0; i < n / 2; i++) { a = Math.random() * Math.PI * 2; v = S * 0.45; spark(x, y, Math.cos(a) * v, Math.sin(a) * v, '#fff', { max: 45, g: 0.03 }); }
    }
    sfx.boom(y / H, opt.big);
    if (shape === 'willow' || Math.random() < 0.4) setTimeout(function () { sfx.crackle(); }, 450);
    kick();
  };
  // a rocket that rises from the bottom and bursts at (tx, ty)
  var rocket = function (tx, ty, shape, opt) {
    var x0 = tx + rnd(-60, 60), h = H + 10 - ty, g = 0.12, vy = -Math.sqrt(2 * g * h);
    R.push({ x: x0, y: H + 10, vx: (tx - x0) / (-vy / g), vy: vy, g: g, shape: shape || pick(shapes), opt: opt || {}, c: (opt && opt.c) || '#ffe9a8' });
    sfx.whistle(); kick();
  };
  // confetti from a cannon in the bottom corner
  var cannon = function (side, n, colors) {
    n = Math.round((n || 120) * scale);
    var x0 = side < 0 ? -10 : W + 10, y0 = H * 0.92;
    for (var i = 0; i < n; i++) {
      var ang = side < 0 ? rnd(-1.35, -0.75) : Math.PI - rnd(-1.35, -0.75), sp = rnd(10, 22) * Math.min(1.25, Math.max(0.75, H / 800));
      var ribbon = Math.random() < 0.18;
      add({ k: ribbon ? 'ribbon' : 'conf', x: x0, y: y0, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, c: pick(colors || PAL), life: 0, max: rnd(220, 320), g: 0.22, drag: 0.955,
        w: ribbon ? rnd(3, 4) : rnd(7, 12), h: ribbon ? rnd(18, 30) : rnd(4, 7), rot: rnd(0, 6.28), vr: rnd(-0.25, 0.25), flip: rnd(0, 6.28), vf: rnd(0.08, 0.22), sway: rnd(0, 6.28) });
    }
    sfx.pop(); kick();
  };
  var rain = function (n, set) {
    n = Math.round((n || 40) * scale);
    for (var i = 0; i < n; i++) add({ k: 'emoji', x: rnd(0, W), y: rnd(-H * 0.6, -30), vx: rnd(-0.6, 0.6), vy: rnd(1.5, 4), e: pick(set || ['🎉', '🥳', '✨', '🎊', '🍾', '🎈', '⭐', '💥']), s: rnd(22, 40), life: 0, max: 400, g: 0.03, drag: 0.995, rot: rnd(-0.5, 0.5), vr: rnd(-0.04, 0.04) });
    kick();
  };
  var champagne = function () {
    var x = W / 2, y = H + 5;
    sfx.cork();
    add({ k: 'cork', x: x, y: y - 20, vx: rnd(-2, 2), vy: -rnd(18, 22) * Math.min(1.2, H / 800), life: 0, max: 160, g: 0.28, drag: 0.995, rot: 0, vr: rnd(-0.4, 0.4) });
    var t0 = 0, spray = setInterval(function () {
      t0++;
      for (var i = 0; i < Math.round(26 * scale) + 4; i++) {
        var a = -Math.PI / 2 + rnd(-0.32, 0.32) * (1 + t0 / 30), sp = rnd(9, 19) * Math.min(1.2, H / 800);
        add({ k: 'foam', x: x + rnd(-8, 8), y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, c: Math.random() < 0.7 ? '#fff8e1' : pick(GOLD), life: 0, max: rnd(70, 120), g: 0.25, drag: 0.985, s: rnd(2, 5.5) });
      }
      if (t0 > 45) clearInterval(spray);
      kick();
    }, 33);
    setTimeout(function () { sfx.fizz(); }, 150);
  };

  // fireworks that write: every letter is its own shell
  var skyWord = function (word, power) {
    var chars = Array.from ? Array.from(word.replace(/\s+/g, ' ').trim()) : word.split(''), t = document.createElement('canvas'), g = t.getContext('2d', { willReadFrequently: true }), F = '900 64px system-ui, "PingFang SC", "Microsoft YaHei", sans-serif';
    g.font = F; var wd = chars.map(function (c) { return g.measureText(c).width; }), sum = wd.reduce(function (a, b) { return a + b; }, 0) || 1, k = Math.min(W * 0.9 / sum, H * 0.26 / 64, 3.4), x = W / 2 - sum * k / 2, y = Math.max(120, H * 0.27), each = Math.min(230, Math.floor(MAX * 0.8 / Math.max(1, chars.length)));
    chars.forEach(function (c, i) {
      var cx = x + wd[i] * k / 2, w0 = wd[i]; x += wd[i] * k; if (c === ' ') return;
      later(120 + i * 230, function () {
        t.width = 84; t.height = 84; g.font = F; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(c, 42, 44);
        var d = g.getImageData(0, 0, 84, 84).data, on = [], a, b; for (b = 0; b < 84; b += 2) for (a = 0; a < 84; a += 2) if (d[(b * 84 + a) * 4 + 3] > 120) on.push([a - 42, b - 42]);
        var c1 = PAL[i % (PAL.length - 1)], step = Math.max(1, on.length / each); flashDot(cx, y, 60, c1);
        for (a = 0; a < on.length; a += step) { var q = on[a | 0]; add({ k: 'spark', x: cx, y: y, vx: q[0] * k * 0.077, vy: q[1] * k * 0.077, c: Math.random() < 0.2 ? '#ffffff' : c1, life: 0, max: rnd(215, 260), g: 0, drag: 0.925, s: Math.max(2.2, k * 1.7), tail: 0.6, hold: 3.6, tw: Math.random() < 0.12 ? 1 : 0 }); }
        sfx.boom(0.3); kick();
      });
    });
    later(400 + chars.length * 230, function () { sfx.crackle(); for (var i = 0; i < 3 * power; i++) rocket(rnd(W * 0.1, W * 0.9), rnd(H * 0.45, H * 0.62)); });
  };
  // balloons float up; a tap pops one
  var BALL = {}, ballOf = function (c) {
    if (BALL[c]) return BALL[c]; var t = document.createElement('canvas'); t.width = 140; t.height = 260; var g = t.getContext('2d'); g.scale(2, 2);
    g.strokeStyle = '#ffffff66'; g.lineWidth = 1; g.beginPath(); g.moveTo(35, 78); g.bezierCurveTo(28, 92, 42, 104, 35, 126); g.stroke();
    g.fillStyle = c; g.beginPath(); g.moveTo(35, 74); g.bezierCurveTo(12, 62, 4, 46, 4, 33); g.bezierCurveTo(4, 14, 18, 3, 35, 3); g.bezierCurveTo(52, 3, 66, 14, 66, 33); g.bezierCurveTo(66, 46, 58, 62, 35, 74); g.fill(); g.beginPath(); g.moveTo(35, 73); g.lineTo(30, 80); g.lineTo(40, 80); g.fill();
    var s = g.createRadialGradient(24, 22, 2, 35, 35, 42); s.addColorStop(0, '#ffffffb0'); s.addColorStop(0.35, '#ffffff22'); s.addColorStop(1, '#00000038'); g.globalCompositeOperation = 'source-atop'; g.fillStyle = s; g.fillRect(0, 0, 70, 82);
    return (BALL[c] = t);
  };
  var balloons = function (n) { n = Math.max(4, Math.round(n * (reduce ? 0.4 : W < 500 ? 0.6 : 1))); for (var i = 0; i < n; i++) add({ k: 'ball', x: rnd(W * 0.04, W * 0.96), y: H + rnd(60, H * 0.9), vx: 0, vy: -rnd(2, 3.6), c: PAL[i % (PAL.length - 1)], s: rnd(0.65, 1.15), sway: rnd(0, 6), life: 0, max: 900, g: 0, drag: 1 }); kick(); };
  var popAt = function (x, y) {
    for (var i = P.length - 1; i >= 0; i--) { var p = P[i]; if (p.k !== 'ball' || Math.abs(x - p.x) > 34 * p.s || Math.abs(y - p.y) > 40 * p.s) continue;
      P.splice(i, 1); sfx.pop(); for (var j = 0; j < 26; j++) { var a = Math.random() * 6.283, v = rnd(2, 8); add({ k: 'conf', x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, c: j % 3 ? p.c : pick(PAL), life: 0, max: rnd(110, 170), g: 0.2, drag: 0.95, w: rnd(6, 10), h: rnd(4, 6), rot: rnd(0, 6), vr: rnd(-0.2, 0.2), flip: 0, vf: rnd(0.1, 0.25), sway: rnd(0, 6) }); } kick(); return true; }
    return false;
  };
  // coins fall, spin and bounce once
  var gold = function (n) {
    n = Math.round(n * scale); for (var i = 0; i < n; i++) { var z = rnd(0.6, 1.25); add({ k: 'coin', x: rnd(0, W), y: rnd(-H * 1.1, -20), vx: rnd(-0.7, 0.7), vy: rnd(2, 5), s: 13 * z, flip: rnd(0, 6), vf: rnd(0.1, 0.24), hit: 0, life: 0, max: 420, g: 0.12, drag: 0.994 }); }
    for (i = 0; i < n * 1.4; i++) spark(rnd(0, W), rnd(-H * 0.5, H * 0.3), rnd(-0.3, 0.3), rnd(0.6, 2), pick(GOLD), { max: rnd(90, 190), g: 0.008, tw: 1, tail: 2, s: 1.5 });
    sfx.coins(); kick();
  };

  // one soft white glow, drawn once and tinted by 'lighter' blending
  var glowImg = (function () { var c = document.createElement('canvas'); c.width = c.height = 128; var g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, 'rgba(255,240,200,.55)'); gr.addColorStop(1, 'rgba(255,200,150,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return c; })();
  var emo = {}, emoji = function (e, size) {
    var k = e + (size = Math.round(size / 6) * 6), c = emo[k]; if (c) return c;
    c = document.createElement('canvas'); c.width = c.height = Math.ceil(size * 1.3 * DPR); var g = c.getContext('2d');
    g.scale(DPR, DPR); g.font = size + 'px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(e, size * 0.65, size * 0.7);
    c.sz = size * 1.3; return (emo[k] = c);
  };
  var op = '', setOp = function (o) { if (o !== op) { ctx.globalCompositeOperation = o; op = o; } };
  // light beams for the party: long thin triangles that swing from the top and from the bottom
  var discoFrom = 0, discoTo = 0, BEAMS = ['#ff7ac8', '#4cc9f0', '#ffd23f', '#3ddc97', '#b48cff', '#ff5964'];
  var beams = function (now) {
    var t = reduce ? 0 : now / 1000, len = Math.sqrt(W * W + H * H), a = Math.min(1, (now - discoFrom) / 400, (discoTo + 500 - now) / 500); if (a <= 0) return;
    setOp('lighter');
    for (var i = 0; i < 12; i++) {
      var top = i < 6, y = top ? -30 : H + 30, dir = (top ? Math.PI / 2 : -Math.PI / 2) + Math.sin(t * (top ? 1.1 : 0.8) + i * 1.05) * 1.25, w = 0.055;
      ctx.globalAlpha = a * (top ? 0.3 : 0.17) * (0.75 + 0.25 * Math.sin(t * 12.5 + i)); ctx.fillStyle = BEAMS[i % 6];
      ctx.beginPath(); ctx.moveTo(W / 2, y); ctx.lineTo(W / 2 + Math.cos(dir - w) * len, y + Math.sin(dir - w) * len); ctx.lineTo(W / 2 + Math.cos(dir + w) * len, y + Math.sin(dir + w) * len); ctx.fill();
    }
  };
  var kick = function () { if (!running) { running = true; last = performance.now(); requestAnimationFrame(loop); } };
  var loop = function (now) {
    var dt = Math.max(0, Math.min(3, (now - last) / 16.667)); last = now;
    ctx.clearRect(0, 0, W, H);
    var i, p, k;
    op = ''; ctx.lineCap = 'round';
    var B = {};
    if (discoTo > now - 500) beams(now);
    // rockets
    setOp('lighter');
    for (i = R.length - 1; i >= 0; i--) {
      p = R[i]; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (Math.random() < 0.9) add({ k: 'spark', x: p.x + rnd(-1.5, 1.5), y: p.y + 4, vx: rnd(-0.4, 0.4), vy: rnd(0.5, 1.6), c: Math.random() < 0.5 ? '#ffb347' : '#fff1c1', life: 0, max: rnd(18, 30), g: 0.02, drag: 0.96, s: rnd(1, 1.8), tail: 1 });
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(p.x, p.y, 2.4, 0, 6.283); ctx.fill();
      if (p.vy >= -0.4) { burst(p.x, p.y, p.shape, p.opt); R.splice(i, 1); }
    }
    for (i = P.length - 1; i >= 0; i--) {
      p = P[i]; p.life += dt;
      if (p.life >= p.max || (p.y > H + 80 && p.k !== 'ball') || p.x < -120 || p.x > W + 120) {
        if (p.k === 'cross' && p.life >= p.max) { for (k = 0; k < 4; k++) { var a = k * Math.PI / 2 + Math.PI / 4; spark(p.x, p.y, Math.cos(a) * 2.2, Math.sin(a) * 2.2, '#fff', { max: 40, g: 0.04 }); } if (Math.random() < 0.3) sfx.crackle(0.3); }
        P.splice(i, 1); continue;
      }
      var dr = Math.pow(p.drag || 1, dt);
      p.vx *= dr; p.vy = p.vy * dr + (p.g || 0) * dt;
      if (!isFinite(p.x) || !isFinite(p.y)) { P.splice(i, 1); continue; }
      var px = p.x, py = p.y;
      p.x += p.vx * dt; p.y += p.vy * dt;
      var f = 1 - p.life / p.max;
      if (p.k === 'spark' || p.k === 'cross') {
        // batched below: one path per colour, brightness step and width step
        var al = Math.min(1, f * (p.hold || 1.6)); if (p.tw && Math.random() < 0.35) al *= 0.2;
        var key = p.c + '|' + Math.min(4, Math.round(al * 4)) + '|' + Math.max(1, Math.round(p.s * (0.5 + f * 0.6)));
        var seg = B[key] || (B[key] = []); seg.push(px - p.vx * (p.tail || 3), py - p.vy * (p.tail || 3), p.x, p.y);
      } else if (p.k === 'glow') {
        setOp('lighter');
        ctx.globalAlpha = f * 0.7; ctx.drawImage(glowImg, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
      } else if (p.k === 'conf' || p.k === 'ribbon') {
        setOp('source-over');
        p.rot += p.vr * dt; p.flip += p.vf * dt; p.sway += 0.05 * dt;
        if (p.vy > 0) { p.vy = Math.min(p.vy, p.k === 'ribbon' ? 2.2 : 3); p.vx += Math.sin(p.sway) * 0.05 * dt; }
        var cf = Math.cos(p.flip), cr = Math.cos(p.rot), sr = Math.sin(p.rot);
        ctx.globalAlpha = Math.min(1, f * 4) * (cf < 0 ? 0.7 : 1);
        ctx.setTransform(DPR * cr, DPR * sr, -DPR * sr * cf, DPR * cr * cf, DPR * p.x, DPR * p.y);
        ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      } else if (p.k === 'foam') {
        setOp('source-over');
        ctx.globalAlpha = Math.min(1, f * 2) * 0.9; ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.s * (0.6 + f * 0.5), 0, 6.283); ctx.fill();
      } else if (p.k === 'ball') {
        setOp('source-over'); p.sway += 0.03 * dt; p.x += Math.sin(p.sway) * 0.6 * dt; if (p.y < -90 * p.s) { P.splice(i, 1); continue; }
        ctx.globalAlpha = 0.95; ctx.drawImage(ballOf(p.c), p.x - 35 * p.s, p.y - 38 * p.s, 70 * p.s, 130 * p.s);
      } else if (p.k === 'coin') {
        setOp('source-over'); p.flip += p.vf * dt; if (!p.hit && p.y > H - p.s) { p.hit = 1; p.y = H - p.s; p.vy *= -0.42; p.vx *= 2; }
        var cw = Math.max(0.12, Math.abs(Math.cos(p.flip))) * p.s; ctx.globalAlpha = 1;
        ctx.fillStyle = '#b8791a'; ctx.beginPath(); ctx.ellipse(p.x + 1.5, p.y + 1.5, cw, p.s, 0, 0, 6.283); ctx.fill(); ctx.fillStyle = Math.cos(p.flip * 2) > 0.8 ? '#fff3b8' : '#ffd23f'; ctx.beginPath(); ctx.ellipse(p.x, p.y, cw, p.s, 0, 0, 6.283); ctx.fill();
        if (cw > p.s * 0.3) { ctx.strokeStyle = '#c98a1e'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(p.x, p.y, cw * 0.68, p.s * 0.68, 0, 0, 6.283); ctx.stroke(); }
      } else if (p.k === 'emoji') {
        setOp('source-over');
        p.rot += p.vr * dt; ctx.globalAlpha = Math.min(1, f * 3);
        var im = emoji(p.e, p.s), c2 = Math.cos(p.rot), s2 = Math.sin(p.rot);
        ctx.setTransform(DPR * c2, DPR * s2, -DPR * s2, DPR * c2, DPR * p.x, DPR * p.y); ctx.drawImage(im, -im.sz / 2, -im.sz / 2, im.sz, im.sz); ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      } else if (p.k === 'cork') {
        setOp('source-over'); p.rot += p.vr * dt; ctx.globalAlpha = 1;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = '#c98f4e'; ctx.fillRect(-7, -10, 14, 20); ctx.fillStyle = '#a06a33'; ctx.fillRect(-7, 4, 14, 6); ctx.restore();
      }
    }
    setOp('lighter');
    for (var key2 in B) {
      var parts = key2.split('|'), a2 = +parts[1]; if (!a2) continue;
      var sg = B[key2]; ctx.strokeStyle = parts[0]; ctx.globalAlpha = a2 / 4; ctx.lineWidth = +parts[2];
      ctx.beginPath(); for (var q = 0; q < sg.length; q += 4) { ctx.moveTo(sg[q], sg[q + 1]); ctx.lineTo(sg[q + 2], sg[q + 3]); } ctx.stroke();
    }
    ctx.globalAlpha = 1; setOp('source-over');
    if (P.length || R.length || discoTo > now - 500) requestAnimationFrame(loop); else { running = false; ctx.clearRect(0, 0, W, H); }
  };

  /* ------------------------------------------------------------------ sound (all synthesized) */
  var sfx = (function () {
    var AC = null, master = null, noise = null, on = store.get('cel-sound', true);
    var ok = function () { return on && AC && AC.state === 'running'; };
    var init = function () {
      if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
      var C = window.AudioContext || window.webkitAudioContext; if (!C) return;
      AC = new C(); master = AC.createGain(); master.gain.value = 0.55;
      var comp = AC.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6;
      master.connect(comp); comp.connect(AC.destination);
      noise = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); var d = noise.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    };
    var env = function (g, t, a, peak, dec) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); };
    var nz = function (t, dur, type, f, peak, dec, f2) {
      var s = AC.createBufferSource(); s.buffer = noise; var fl = AC.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dec);
      var g = AC.createGain(); env(g, t, 0.005, peak, dec); s.connect(fl); fl.connect(g); g.connect(master); s.start(t, Math.random()); s.stop(t + dur);
    };
    var tone = function (t, type, f, peak, a, dec, f2) {
      var o = AC.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + a + dec);
      var g = AC.createGain(); env(g, t, a, peak, dec); o.connect(g); g.connect(master); o.start(t); o.stop(t + a + dec + 0.05);
    };
    var api = {
      init: init,
      get on() { return on; },
      set: function (v) { on = v; store.set('cel-sound', v); },
      boom: function (h, big) { if (!ok()) return; var t = AC.currentTime, v = (big ? 1 : 0.7) * (0.6 + 0.4 * (1 - h)); nz(t, 1.6, 'lowpass', 900, v, 1.3, 90); tone(t, 'sine', 90, v * 0.9, 0.005, 0.5, 38); },
      crackle: function (amt) { if (!ok()) return; var t = AC.currentTime, n = Math.round(22 * (amt || 1)); for (var i = 0; i < n; i++) nz(t + Math.random() * 0.7, 0.05, 'highpass', 3000, rnd(0.05, 0.22), 0.03); },
      whistle: function () { if (!ok()) return; var t = AC.currentTime; tone(t, 'sine', rnd(500, 700), 0.05, 0.05, 0.75, rnd(1500, 2200)); nz(t, 0.9, 'bandpass', 2500, 0.05, 0.8); },
      pop: function () { if (!ok()) return; var t = AC.currentTime; nz(t, 0.3, 'bandpass', 1400, 0.8, 0.18); tone(t, 'triangle', 220, 0.4, 0.003, 0.12, 90); },
      coins: function () { if (!ok()) return; var t = AC.currentTime; for (var i = 0; i < 26; i++) { var s = t + 0.15 + Math.random() * 2.6, f = pick([1568, 1760, 2093, 2349, 2637]); tone(s, 'triangle', f, rnd(0.02, 0.06), 0.002, 0.16); tone(s + 0.05, 'sine', f * 1.5, 0.025, 0.002, 0.22); } },
      cork: function () { if (!ok()) return; var t = AC.currentTime; tone(t, 'sine', 700, 0.7, 0.002, 0.09, 160); nz(t, 0.12, 'bandpass', 2000, 0.5, 0.08); },
      fizz: function () { if (!ok()) return; var t = AC.currentTime; nz(t, 2, 'highpass', 5000, 0.12, 1.7); },
      fanfare: function (big) {
        if (!ok()) return; var t = AC.currentTime + 0.02, notes = big ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : [523.25, 659.25, 783.99, 1046.5];
        notes.forEach(function (f, i) { var s = t + i * 0.09, last = i === notes.length - 1; tone(s, 'sawtooth', f, 0.09, 0.01, last ? 1.1 : 0.22); tone(s, 'square', f / 2, 0.04, 0.01, last ? 1.1 : 0.2); });
        var end = t + notes.length * 0.09; [523.25, 659.25, 783.99].forEach(function (f) { tone(end, 'triangle', f, 0.08, 0.02, 1.4); });
      },
      birthday: function () {
        if (!ok()) return; var t = AC.currentTime + 0.05, b = 0.34;
        [[392, .75], [392, .25], [440, 1], [392, 1], [523.25, 1], [493.88, 2], [392, .75], [392, .25], [440, 1], [392, 1], [587.33, 1], [523.25, 2]].forEach(function (n) { tone(t, 'triangle', n[0], 0.2, 0.01, n[1] * b * 1.1); tone(t, 'square', n[0] * 2, 0.025, 0.01, n[1] * b * 0.8); t += n[1] * b; });
      },
      beat: function (sec) {
        if (!ok()) return; var t = AC.currentTime + 0.05, step = 0.25, bass = [65.4, 65.4, 82.4, 98];
        for (var i = 0; i < Math.floor(sec / step); i++) {
          var s = t + i * step;
          if (i % 2 === 0) tone(s, 'sine', 150, 0.9, 0.002, 0.22, 42);
          nz(s + (i % 2 ? 0 : step / 2), 0.06, 'highpass', 7000, 0.12, 0.04);
          if (i % 4 === 2) nz(s, 0.2, 'bandpass', 1800, 0.35, 0.14);
          if (i % 2 === 0) tone(s, 'sawtooth', bass[(i >> 2) % 4], 0.08, 0.01, 0.2);
        }
      },
      charge: function () {
        if (!ok()) return null; var o = AC.createOscillator(), g = AC.createGain(); o.type = 'sawtooth'; o.frequency.value = 110; g.gain.value = 0.0001;
        var fl = AC.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 900; o.connect(fl); fl.connect(g); g.connect(master); o.start();
        g.gain.exponentialRampToValueAtTime(0.08, AC.currentTime + 0.2);
        return { set: function (p) { o.frequency.setTargetAtTime(110 + p * 500, AC.currentTime, 0.05); fl.frequency.setTargetAtTime(900 + p * 3000, AC.currentTime, 0.05); }, stop: function () { g.gain.setTargetAtTime(0.0001, AC.currentTime, 0.03); o.stop(AC.currentTime + 0.2); } };
      }
    };
    return api;
  })();

  /* ------------------------------------------------------------------ words */
  var EX = { en: ['YES!!!', 'WOOHOO!', 'LET\'S GO!', 'NAILED IT!', 'BOOM!', 'HOORAY!', 'LEGEND!', 'WOW!', 'AMAZING!', 'BRAVO!', 'EPIC!', 'YOU ROCK!', 'SUPER!', 'TA-DA!'], zh: ['太棒了！', '冲啊！', '牛！', '耶！！！', '干杯！', '绝了！', '好耶！', '漂亮！', '厉害！', '起飞！', '完美！', '赢麻了！', '太强了！', '满分！', '嗨起来！'] };
  // some reasons get their own words, their own rain and, for a birthday, their own tune
  var THEMES = [
    { r: /熬过来|got through/i, en: ['YOU DID IT!', 'STILL HERE!'], zh: ['熬过来了！', '挺过来了！'], e: ['🌈', '☀️', '💪', '✨'], l: { en: ['That was hard, and you did it anyway.', 'Look how far back it is now.'], zh: ['那么难，你也走过来了。', '回头看，它已经在很后面了。'] } },
    { r: /生日|birthday/i, en: ['BIRTHDAY!', 'HOORAY!'], zh: ['生日快乐！', '又长一岁！'], e: ['🎂', '🎁', '🎈', '🥳', '🧁'], l: { en: ['Make a wish before the candles go.', 'The first slice is yours.'], zh: ['先许愿，再吹蜡烛。', '第一块蛋糕归你。'] }, tune: 1 },
    { r: /新年|跨年|元旦|春节|new year/i, en: ['NEW YEAR!'], zh: ['新年快乐！', '新年好！'], e: ['🎆', '🧧', '🥂', '✨', '🏮'], l: { en: ['A whole new year, nothing spilled on it yet.', 'May this one be kind to you.'], zh: ['新的一年，平平安安。', '愿今年好事多一点。'] } },
    { r: /工资|奖金|发钱|涨薪|payday|salary|bonus|paid/i, en: ['CHA-CHING!', 'RICH!', 'MONEY!'], zh: ['发财了！', '有钱了！', '到账！'], e: ['💰', '💸', '🪙', '🤑', '💵'], l: { en: ['Buy yourself something small and silly.', 'Enjoy it before the rent does.'], zh: ['先给自己买点好吃的。', '趁房租还没扣，先高兴一会儿。'] }, gold: 1 },
    { r: /offer|录取|入职|升职|找到工作|new job|promot|hired/i, en: ['HIRED!', 'YOU GOT IT!'], zh: ['拿下！', '稳了！'], e: ['💼', '🎉', '🚀', '📈', '🍾'], l: { en: ['They are lucky to get you.', 'All those applications were for this one.'], zh: ['他们捡到宝了。', '投了那么多份，就等这一份。'] } },
    { r: /考过|考试过|及格|满分|拿证|驾照|passed|exam|driving test/i, en: ['PASSED!', 'TOP MARKS!'], zh: ['过了！', '考过了！'], e: ['💯', '✅', '📗', '🖊️', '⭐'], l: { en: ['You can close the books now.', 'Go and sleep. You earned it.'], zh: ['书可以合上了。', '今晚可以睡个好觉。'] } },
    { r: /论文|毕业|答辩|投稿|录用|paper|thesis|graduat|viva|accept/i, en: ['BRILLIANT!', 'GENIUS!'], zh: ['太牛了！', '搞定了！', '学术之星！'], e: ['📄', '🎓', '📚', '✍️', '🏆'], l: { en: ['Every late night is in there somewhere.', 'Close all forty tabs. Tonight is off.'], zh: ['那些熬过的夜，都算数。', '把那四十个网页关掉，今晚放假。'] } },
    { r: /bug|代码|修好|跑通|实验|code|fixed|works|experiment/i, en: ['IT WORKS!', 'FIXED!'], zh: ['跑通了！', '修好了！'], e: ['🐛', '✅', '💻', '🔧', '🚀'], l: { en: ['Commit it now, before you touch anything.', 'It was one line, was it not?'], zh: ['先保存，别再动它了。', '是不是就差那一行？'] } },
    { r: /周五|周末|放假|下班|friday|weekend|holiday/i, en: ['FREEDOM!', 'WEEKEND!'], zh: ['下班！', '自由了！', '放假咯！'], e: ['🍻', '🍕', '🎮', '🛋️', '😎'], l: { en: ['No alarm tomorrow.', 'Mute the work chat.'], zh: ['明天不用闹钟。', '工作群可以静音了。'] } },
    { r: /结婚|恋爱|脱单|纪念日|订婚|wedding|married|anniversary|engaged/i, en: ['SO SWEET!', 'LOVE!'], zh: ['好甜！', '百年好合！'], e: ['💖', '🌹', '💍', '🥂', '💐'], l: { en: ['Look after each other.', 'Take a photo together today.'], zh: ['要好好照顾彼此。', '今天记得合张影。'] } },
    { r: /宝宝|宝贝出生|怀孕|baby|newborn/i, en: ['WELCOME!'], zh: ['欢迎你！'], e: ['👶', '🍼', '🧸', '🐣', '💛'], l: { en: ['Hello, little one.', 'Sleep when you can.'], zh: ['你好呀，小朋友。', '能睡的时候赶紧睡。'] } },
    { r: /旅行|旅游|出发|机票|回家|travel|trip|flight|going home/i, en: ['LET\'S GO!', 'BON VOYAGE!'], zh: ['出发！', '走起！'], e: ['✈️', '🧳', '🗺️', '🏖️', '🚗'], l: { en: ['Passport, phone, keys.', 'Send a postcard.'], zh: ['身份证、手机、钥匙，都带了吗？', '记得寄张明信片。'] } },
    { r: /健身|跑步|马拉松|减肥|瘦了|gym|marathon|ran|workout/i, en: ['STRONG!', 'BEAST!'], zh: ['真能跑！', '太猛了！'], e: ['🏃', '💪', '🏅', '🔥', '👟'], l: { en: ['Your legs will complain tomorrow.', 'Drink some water, then brag.'], zh: ['明天腿会酸，今天先得意。', '先喝水，再去炫耀。'] } },
    { r: /买车|新车|新家|搬家|买房|new car|new home|new house|moved/i, en: ['ALL YOURS!'], zh: ['拿下！', '新的！'], e: ['🚗', '🏠', '🔑', '🛋️', '🎀'], l: { en: ['Leave the film on for one more day.', 'The keys look good on you.'], zh: ['先别急着撕膜，多看两眼。', '钥匙拿在手里真好看。'] } },
    { r: /赢了|冠军|第一名|won|champion|first place/i, en: ['CHAMPION!', 'VICTORY!'], zh: ['冠军！', '赢了！'], e: ['🏆', '🥇', '👑', '🎖️', '🔥'], l: { en: ['Say hello to number one.', 'Take the lap. Wave a bit.'], zh: ['第一名就是你。', '绕场一圈，挥挥手。'] } }
  ];
  var LINES = { en: ['Today is yours.', 'Write this one down.', 'Cake counts as dinner tonight.', 'Be happy first. The rest is for tomorrow.', 'Go and tell somebody.', 'You waited long enough for this.', 'Do a little dance. Nobody is looking.', 'Keep a bit of this for a rainy day.'], zh: ['今天你最大。', '这一刻值得记下来。', '今晚蛋糕可以当饭吃。', '先高兴，别的明天再说。', '快去告诉一个人。', '等了这么久，该你高兴了。', '跳一下吧，没人看见。', '把这份开心存一点，下雨天用。'] };
  var themeOf = function (why) { return THEMES.filter(function (q) { return why && q.r.test(why); })[0]; };
  var shout = $('.cel-shout'), shoutT = 0;
  // the words go in the space above the button; with the button off the screen, in the middle
  var place = function () { var r = go.getBoundingClientRect(), h = $('.nav').offsetHeight, ok = r.top > h + 170 && r.top < innerHeight; shout.style.top = ok ? h + 'px' : ''; shout.style.bottom = ok ? innerHeight - r.top + 26 + 'px' : ''; shout.classList.toggle('mid', !ok); root.classList.add('cel-saying'); };
  // smaller letters if the three lines would not fit between the header and the button
  var fit = function () { shout.style.setProperty('--k', 1); if (shout.classList.contains('mid')) return; var w = shout.firstChild, big = w.querySelector('.s-ex'); if (!big) return; var over = w.offsetHeight + 22 - shout.clientHeight, h = big.offsetHeight; if (over > 0) shout.style.setProperty('--k', Math.max(0.35, (h - over) / h).toFixed(3)); };
  var showWords = function (why, power, quiet) { // quiet: the big word is being written by fireworks instead
    var th = themeOf(why), ex = pick((th || EX)[zh() ? 'zh' : 'en']);
    if (!th && power >= 2.6) ex = zh() ? '超级庆祝！' : 'MEGA!!!';
    if (why.replace(/[!！\s]/g, '').toLowerCase() === ex.replace(/[!！\s]/g, '').toLowerCase()) why = '';
    ex = ex.replace(/！/g, '!'); shout.style.setProperty('--n', Array.prototype.reduce.call(ex, function (n, ch) { return n + (/[\u3400-\u9fff]/.test(ch) ? 1.02 : ch === '!' ? 0.36 : 0.72); }, 0).toFixed(2));
    var exH = Array.prototype.map.call(Array.from ? Array.from(ex) : ex.split(''), function (ch, i) { return '<span style="animation-delay:' + (i * 55) + 'ms">' + (ch === ' ' ? '&nbsp;' : esc(ch)) + '</span>'; }).join('');
    var words = (why || '').split(/(\s+)/), whyH = words.map(function (w, i) { return '<span style="animation-delay:' + (350 + i * 70) + 'ms">' + esc(w) + '</span>'; }).join('');
    shout.classList.remove('out'); place();
    shout.innerHTML = '<div class="s-wrap">' + (quiet ? '' : '<span class="s-ex">' + exH + '</span>') + (why ? '<span class="s-why">' + whyH + '</span>' : '') + '<span class="s-line">' + esc(pick((th ? th.l : LINES)[zh() ? 'zh' : 'en'])) + '</span></div>'; shout.classList.toggle('low', !!quiet); fit();
    clearTimeout(shoutT); shoutT = setTimeout(function () { shout.classList.add('out'); root.classList.remove('cel-saying'); shoutT = setTimeout(function () { shout.innerHTML = ''; shout.classList.remove('out'); }, 650); }, (quiet ? 4600 : 3200) + power * 400);
  };
  var go = $('#cel-go');
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  /* ------------------------------------------------------------------ the show */
  var stage = $('.cel-stage'), flash = $('.cel-flash');
  var jolt = function (k) {
    flash.classList.remove('go'); void flash.offsetWidth; flash.classList.add('go');
    if (reduce) return;
    stage.style.setProperty('--k', k + 'px'); stage.classList.remove('shake'); void stage.offsetWidth; stage.classList.add('shake');
    if (navigator.vibrate) try { navigator.vibrate([25, 40, 60]); } catch (e) {}
  };
  var mode = store.get('cel-mode', 'all');
  var timers = [];
  var later = function (ms, fn) { timers.push(setTimeout(fn, ms)); };
  var partyOff = 0;
  var party = function (sec) {
    root.classList.add('cel-party'); sfx.beat(sec); discoFrom = performance.now(); discoTo = discoFrom + sec * 1000; kick(); clearTimeout(partyOff);
    partyOff = setTimeout(function () { root.classList.remove('cel-party'); }, sec * 1000);
  };
  var fireworks = function (count, span) {
    for (var i = 0; i < count; i++) (function (i) { later(i * span / count + rnd(0, 120), function () { rocket(rnd(W * 0.12, W * 0.88), rnd(H * 0.12, H * 0.45)); }); })(i);
  };
  var finale = function (at, n) {
    later(at, function () { for (var i = 0; i < n; i++) (function (i) { later(i * 90, function () { rocket(W * (0.15 + 0.7 * i / Math.max(1, n - 1)), rnd(H * 0.1, H * 0.32), i % 2 ? 'willow' : pick(shapes), { big: true }); }); })(i); });
  };

  var celebrate = function (power, opts) {
    opts = opts || {};
    power = Math.max(1, Math.min(3, power || 1));
    sfx.init();
    var why = (opts.why != null ? opts.why : input.value).trim();
    jolt(4 + power * 4);
    var m = opts.mode || mode, p = power, sky = '';
    if (m === 'words') { sky = why && (/[\u3400-\u9fff]/.test(why) ? why.length <= 8 : why.length <= 12) ? why : pick((themeOf(why) || EX)[zh() ? 'zh' : 'en']); }
    showWords(sky === why ? '' : why, power, !!sky);
    var th = themeOf(why), em = th && th.e;
    if (th && th.tune) sfx.birthday(); else sfx.fanfare(power >= 2);
    if (sky) skyWord(sky.replace(/！/g, '!'), p);
    if (m === 'balloons') { balloons(26 * p); later(1500, function () { cannon(-1, 50 * p); cannon(1, 50 * p); }); if (!store.get('cel-popped', false)) later(2600, function () { toast(T('Tap a balloon to pop it.', '点一下气球，可以戳破。')); }); }
    if (m === 'gold' || (th && th.gold && m === 'all')) { gold(70 * p); if (m === 'gold') later(500, function () { burst(W * 0.3, H * 0.3, 'willow', { size: 6 }); burst(W * 0.7, H * 0.26, 'willow', { size: 6 }); }); }
    if (m === 'all') pick([function () { balloons(12 * p); }, function () { gold(26 * p); }, function () { later(900, function () { [0.2, 0.5, 0.8].forEach(function (q, i) { rocket(W * q, H * (i === 1 ? 0.16 : 0.26), 'heart', { size: 5.5 }); }); }); }, function () { later(900, function () { rocket(W * 0.25, H * 0.25, 'jelly', { size: 6.5 }); rocket(W * 0.75, H * 0.25, 'smile', { size: 6 }); }); }])(); // a different extra every time
    if (m === 'fireworks') { burst(W * 0.2, H * 0.34, pick(shapes), { size: 5 }); later(160, function () { burst(W * 0.8, H * 0.3, pick(shapes), { size: 5 }); }); } // something at once, while the rockets are still climbing
    if (m === 'fireworks' || m === 'all') { fireworks(Math.round((m === 'all' ? 5 : 8) * p), 1400 + p * 500); finale(1500 + p * 500, Math.round(3 + p * 2)); }
    if (m === 'confetti' || m === 'all') { cannon(-1, 110 * p); cannon(1, 110 * p); later(700, function () { cannon(-1, 70 * p); cannon(1, 70 * p); }); rain(m === 'all' ? 20 * p : 40 * p, em); } else if (em) later(sky ? 3800 : 0, function () { rain(16 * p, em); }); // not in front of the letters in the sky
    if (m === 'champagne' || (m === 'all' && p >= 2)) { champagne(); later(900, function () { cannon(-1, 60 * p, GOLD); cannon(1, 60 * p, GOLD); }); later(400, function () { burst(W / 2, H * 0.3, 'willow', { size: 6, big: true }); }); }
    if (m === 'party' || (m === 'all' && p >= 2.6)) { party(m === 'party' ? 7 : 5); fireworks(Math.round(6 * p), 5000); later(300, function () { cannon(-1, 90 * p); cannon(1, 90 * p); }); later(2500, function () { cannon(-1, 90); cannon(1, 90); }); rain(25, ['🪩', '🎶', '🕺', '💃', '✨', '🎉']); }
    if (!opts.replay) record(why, power);
  };

  /* ------------------------------------------------------------------ diary and stats */
  var log = store.get('cel-log', []);
  var best = store.get('cel-best', 1);
  var list = $('#cel-list'), nEl = $('#cel-n'), stEl = $('#cel-streak'), bestEl = $('#cel-best'), clearBtn = $('#cel-clear');
  var dayKey = function (d) { d = new Date(d); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  var streak = function () {
    var days = {}; log.forEach(function (e) { days[dayKey(e.t)] = 1; });
    var d = new Date(), n = 0; if (!days[dayKey(d)]) d.setDate(d.getDate() - 1);
    while (days[dayKey(d)]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  };
  // "Today 14:05", "Yesterday 09:30", then the date
  var fmt = function (t) {
    var d = new Date(t), n = new Date(), p = function (x) { return (x < 10 ? '0' : '') + x; }, day = function (x) { return new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(); }, ago = Math.round((day(n) - day(d)) / 864e5), hm = ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
    if (ago === 0) return T('Today', '今天') + hm; if (ago === 1) return T('Yesterday', '昨天') + hm;
    return (d.getFullYear() === n.getFullYear() ? '' : d.getFullYear() + '.') + p(d.getMonth() + 1) + '.' + p(d.getDate()) + hm;
  };
  var render = function (fresh) {
    var total = store.get('cel-total', log.length);
    nEl.textContent = total; stEl.textContent = streak(); bestEl.textContent = '×' + best.toFixed(1).replace(/\.0$/, '');
    if (!log.length) { list.innerHTML = '<li class="empty">' + T('Nothing yet. Press the button!', '还没有记录，快按按钮！') + '</li>'; clearBtn.hidden = true; return; }
    list.innerHTML = log.slice(0, 12).map(function (e, i) {
      return '<li' + (fresh && i === 0 ? ' class="new"' : '') + '><time>' + fmt(e.t) + '</time><span class="why">' + esc(e.r || T('Just because', '没有理由，就是想庆祝')) + '</span>' + (e.p > 1.2 ? '<span class="pow">×' + e.p.toFixed(1) + '</span>' : '') + '<button type="button" class="com-ok" data-i="' + i + '">' + T('Again', '再放一次') + '</button></li>';
    }).join('');
    clearBtn.hidden = false;
  };
  var record = function (why, power) {
    log.unshift({ t: Date.now(), r: why, p: Math.round(power * 10) / 10 }); log = log.slice(0, 200); store.set('cel-log', log);
    var total = store.get('cel-total', log.length - 1) + 1; store.set('cel-total', total);
    if (power > best) { best = Math.round(power * 10) / 10; store.set('cel-best', best); }
    render(true);
    [nEl, stEl].forEach(function (b) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); });
    if (total % 10 === 0) later(1800, function () { toast(T('Celebration number ' + total + '! Here is a bonus.', '第 ' + total + ' 次庆祝！送你一场加场烟花。')); finale(0, 7); rain(30, ['🏆', '👑', '✨', '🥇']); });
  };
  list.addEventListener('click', function (ev) { var b = ev.target.closest('.com-ok'), q = b && log[+b.getAttribute('data-i')]; if (q) celebrate(q.p, { why: q.r || '', replay: true }); });
  clearBtn.addEventListener('click', function () {
    if (!confirm(T('Clear the whole diary?', '确定清空全部庆祝日记吗？'))) return;
    log = []; store.set('cel-log', log); store.set('cel-total', 0); best = 1; store.set('cel-best', 1); render();
  });

  /* ------------------------------------------------------------------ controls */
  var input = $('#cel-why');
  var IDEAS = [['Paper submitted', '论文投出去了'], ['Payday', '发工资了'], ['The bug is fixed', 'Bug 修好了'], ["It's Friday", '周五了'], ['Birthday!', '过生日！'], ['Just happy', '就是开心'], ['Got the offer', '拿到 offer 了'], ['Passed the exam', '考试过了'], ['Off on a trip', '出发去旅行'], ['Went for a run', '今天去跑步了'], ['New car', '提新车了'], ['Anniversary', '纪念日'], ['We won', '我们赢了'], ['Graduated', '毕业了'], ['New home', '搬新家了'], ['Going home', '要回家了']];
  // around New Year the first idea is the obvious one
  (function () { var d = new Date(), k = (d.getMonth() + 1) * 100 + d.getDate(); if (k >= 1230 || k <= 103) IDEAS.unshift(['Happy New Year!', '新年快乐！']); })();
  // ideas under the box: phones slide through all of them, wider screens show a few and can ask for others
  var chips = $('.cel-chips'), chipAt = 0;
  var fillChips = function () {
    var all = innerWidth <= 600, n = all ? IDEAS.length : 6, h = '';
    for (var i = 0; i < n; i++) { var c = IDEAS[(chipAt + i) % IDEAS.length]; h += '<button type="button" data-en="' + esc(c[0]) + '" data-zh="' + esc(c[1]) + '"><span lang="en">' + esc(c[0]) + '</span><span lang="zh">' + esc(c[1]) + '</span></button>'; }
    chips.innerHTML = h + (all ? '' : '<button type="button" class="cel-more" aria-label="' + T('Other ideas', '换一批') + '" title="' + T('Other ideas', '换一批') + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 6.3M20 4v7h-7"/></svg></button>');
  };
  fillChips();
  var syncPh = function () { input.placeholder = input.getAttribute(zh() ? 'data-ph-zh' : 'data-ph-en'); render(); };
  new MutationObserver(syncPh).observe(root, { attributes: true, attributeFilter: ['data-lang'] });
  syncPh();
  input.value = store.get('cel-last', '');
  input.addEventListener('input', function () { store.set('cel-last', input.value); });
  input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); input.blur(); celebrate(1); } });
  chips.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.classList.contains('cel-more')) { chipAt = (chipAt + 6) % IDEAS.length; fillChips(); return; }
    input.value = b.getAttribute(zh() ? 'data-zh' : 'data-en'); store.set('cel-last', input.value); sfx.init(); sfx.pop(); var r = b.getBoundingClientRect(); for (var i = 0; i < 18; i++) { var a = Math.random() * 6.28; spark(r.left + r.width / 2, r.top + r.height / 2, Math.cos(a) * 3, Math.sin(a) * 3, pick(PAL), { max: 30, g: 0.05 }); } kick();
  });
  var modeBtns = document.querySelectorAll('.cel-modes button');
  var paintModes = function () { Array.prototype.forEach.call(modeBtns, function (b) { b.setAttribute('aria-checked', b.dataset.mode === mode ? 'true' : 'false'); }); };
  Array.prototype.forEach.call(modeBtns, function (b) { b.addEventListener('click', function () { mode = b.dataset.mode; store.set('cel-mode', mode); paintModes(); if (b.scrollIntoView && innerWidth <= 600) b.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest', inline: 'center' }); }); });
  paintModes();
  var soundBtn = $('#cel-sound');
  var paintSound = function () { soundBtn.setAttribute('aria-pressed', sfx.on ? 'true' : 'false'); };
  soundBtn.addEventListener('click', function () { sfx.set(!sfx.on); sfx.init(); paintSound(); if (sfx.on) sfx.pop(); });
  paintSound();

  // the big button: tap, or hold to charge (up to x3)
  var meter = $('.cel-meter b'), hold = null;
  var startHold = function () {
    if (hold) return; sfx.init();
    hold = { t0: performance.now(), p: 0, snd: sfx.charge(), raf: 0 };
    go.classList.add('down');
    var tick = function () {
      if (!hold) return;
      hold.p = Math.min(1, (performance.now() - hold.t0 - 150) / 1600); if (hold.p < 0) hold.p = 0;
      go.style.setProperty('--p', hold.p.toFixed(3)); meter.style.width = (hold.p * 100) + '%';
      if (hold.snd) hold.snd.set(hold.p);
      if (hold.p > 0.15 && Math.random() < hold.p * 0.6) { var r = go.getBoundingClientRect(), a = Math.random() * 6.28, rr = r.width * 0.62; spark(r.left + r.width / 2 + Math.cos(a) * rr, r.top + r.height / 2 + Math.sin(a) * rr, -Math.cos(a) * 2.5, -Math.sin(a) * 2.5, pick(PAL), { max: 22, g: 0 }); kick(); }
      hold.raf = requestAnimationFrame(tick);
    };
    tick();
  };
  var endHold = function (fire) {
    if (!hold) return;
    var p = hold.p; cancelAnimationFrame(hold.raf); if (hold.snd) hold.snd.stop(); hold = null;
    go.classList.remove('down'); go.style.setProperty('--p', 0); meter.style.width = '0';
    if (fire) celebrate(1 + p * 2);
  };
  go.addEventListener('pointerdown', function (e) { if (e.button > 0) return; e.preventDefault(); try { go.setPointerCapture(e.pointerId); } catch (x) {} startHold(); });
  go.addEventListener('pointerup', function () { endHold(true); });
  go.addEventListener('pointercancel', function () { endHold(false); });
  go.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  go.addEventListener('keydown', function (e) { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); startHold(); } });
  go.addEventListener('keyup', function (e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); endHold(true); } });
  document.addEventListener('keydown', function (e) {
    if (e.key !== ' ' || e.repeat || e.target.closest('input, textarea, button, a, select, [contenteditable]')) return;
    e.preventDefault(); startHold();
  });
  document.addEventListener('keyup', function (e) { if (e.key === ' ' && hold && !e.target.closest('input, textarea, button, a')) endHold(true); });

  // tap the sky for a single firework
  stage.addEventListener('click', function (e) {
    if (e.target.closest('button, a, input, label, .cel-log li, .cel-stats')) return;
    if (popAt(e.clientX, e.clientY)) { store.set('cel-popped', true); return; }
    sfx.init(); rocket(e.clientX, Math.min(e.clientY, H * 0.6), pick(shapes));
  });

  // share: a link that opens straight into the celebration
  var toastEl = $('.cel-toast'), toastT = 0;
  var toast = function (msg) { toastEl.textContent = msg; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('on'); }, 2600); };
  $('#cel-share').addEventListener('click', function () {
    var why = input.value.trim(), url = location.origin + location.pathname + (why ? '?for=' + encodeURIComponent(why) : '');
    var text = why ? T('Celebrate with me: ' + why, '和我一起庆祝：' + why) : T('Celebrate with me!', '和我一起庆祝！');
    if (navigator.share) { navigator.share({ title: 'Celebrate', text: text, url: url }).catch(function () {}); return; }
    (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { toast(T('Link copied. Send it to a friend!', '链接已复制，发给朋友吧！')); }, function () { prompt(T('Copy this link', '复制这个链接'), url); });
  });

  render();
  // opened from a shared link: start the show (visuals only until the visitor taps)
  var q = new URLSearchParams(location.search).get('for');
  if (q) {
    input.value = q.slice(0, 40);
    setTimeout(function () { celebrate(1.6, { why: input.value, mode: 'all', replay: true }); toast(T('Someone is celebrating! Press the button to join in.', '有人在庆祝！按下按钮一起庆祝吧。')); }, 700);
  }
  if (/[?&]celdebug/.test(location.search)) window.__cel = { celebrate: celebrate, burst: burst, rocket: rocket, cannon: cannon, champagne: champagne, party: party, P: function () { return P.length; } };
})();
