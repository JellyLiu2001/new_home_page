/* Pocket Jelly: a tiny pixel virtual pet of me.
   State lives in localStorage ('pj-v1') and keeps ticking in real time while the page is closed. */
(function () {
  'use strict';
  var root = document.getElementById('pocket-jelly');
  if (!root) return;

  var cv = root.querySelector('.pj-screen');
  var ctx = cv.getContext('2d');
  var W = 96, H = 72, FLOOR = 62;
  var bubble = root.querySelector('.pj-bubble');
  var menu = root.querySelector('.pj-menu');
  var toastEl = root.querySelector('.pj-toast');
  var KEY = 'pj-v1', HOUR = 3600e3, DAY = 86400e3;

  function L(en, zh) { return '<span lang="en">' + en + '</span><span lang="zh">' + zh + '</span>'; }
  function clamp(v) { return Math.max(0, Math.min(100, v)); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function isZh() { return document.documentElement.getAttribute('data-lang') === 'zh'; }

  /* ------------------------------------------------------------------ state */
  function fresh() {
    var t = Date.now();
    return { v: 1, born: t, last: t, hunger: 70, mood: 75, energy: 80, clean: 90, phd: 0,
             grads: 0, dishes: 0, sick: false, asleep: false, outfit: 0, meals: 0, pats: 0 };
  }
  function load() {
    try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) return s; } catch (e) {}
    return null;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

  var S = load(), firstVisit = !S, away = 0;
  if (!S) S = fresh();

  // stat changes per real hour
  function advance(ms) {
    var h = ms / HOUR;
    if (S.asleep) {
      S.energy = clamp(S.energy + 20 * h);
      S.hunger = clamp(S.hunger - 3 * h);
      S.clean = clamp(S.clean - 1 * h);
    } else {
      S.hunger = clamp(S.hunger - 8 * h);
      S.energy = clamp(S.energy - 5 * h);
      S.mood = clamp(S.mood - (S.sick ? 10 : 5) * h - (S.hunger < 20 ? 4 * h : 0));
      S.clean = clamp(S.clean - (3 + 3 * S.dishes) * h);
    }
  }
  function checks(quiet) {
    if (!S.sick && (S.hunger <= 5 || S.clean <= 5 || S.dishes >= 5)) {
      S.sick = true;
      if (!quiet) say("I don't feel well. Doctor?", '我不太舒服……带我看医生？', 3500);
    }
    if (S.asleep && S.energy >= 100) {
      S.asleep = false;
      if (!quiet) say('Good morning! ☀️', '早上好！☀️');
    }
    if (!S.asleep && S.energy <= 0) {
      S.asleep = true;
      if (!quiet) say('…passed out 💤', '……直接睡着了 💤');
    }
  }
  // catch up on time spent away (capped at two days, he never dies)
  away = Date.now() - S.last;
  // step through the gap so he naps when exhausted and wakes up rested, like he would have
  for (var left = Math.min(Math.max(away, 0), 2 * DAY); left > 0; left -= 600e3) { advance(Math.min(left, 600e3)); checks(true); }
  S.last = Date.now();
  checks(true);

  /* ------------------------------------------------------------------ pixel helpers */
  function rect(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x | 0, y | 0, w, h); }
  function px(x, y, c) { rect(x, y, 1, 1, c); }
  function grid(rows, pal, x, y, maxCols) {
    for (var r = 0; r < rows.length; r++) {
      var row = rows[r], n = maxCols == null ? row.length : Math.min(row.length, maxCols);
      for (var c = 0; c < n; c++) { var col = pal[row[c]]; if (col) px(x + c, y + r, col); }
    }
  }

  /* ------------------------------------------------------------------ the sprite */
  var BASE = [
    '....k..k.k..k...',
    '...kk.kkkkk.kk..',
    '..kkkkkkkkkkkk..',
    '..kkkkkkkkkkkk..',
    '..kssssssssssk..',
    '..ssssssssssss..',
    '..ssssssssssss..',
    '..ssssssssssss..',
    '..ssssssssssss..',
    '..ssssssssssss..',
    '...ssssssssss...',
    '....ssssssss....',
    '......ssss......',
    '...jjwwsswwjj...',
    '..jjjjwwwwjjjj..',
    '..jjjjjwwjjjjj..',
    '.jjjjjjjjjjjjjj.',
    '.jjjjjjjjjjjjjj.',
    '.jjjjjjjjjjjjjj.',
    '.ssjjjjjjjjjjss.',
    '...pppppppppp...',
    '...pppp..pppp...',
    '...pppp..pppp...',
    '..bbbbb..bbbbb..'
  ];
  var COMMON = { k: '#17171b', s: '#f2c9a5', u: '#2e62c2', U: '#234e9c' };
  var OUTFITS = [
    { en: 'Black jacket', zh: '黑夹克', pal: { j: '#1d1f24', w: '#f3f3ef', p: '#c6a979', b: '#3a2b22' } },
    { en: 'Windbreaker & beanie', zh: '冲锋衣 + 毛线帽', pal: { j: '#6a707a', w: '#25282e', p: '#c6a979', b: '#25262b' },
      rows: { 0: '................', 1: '....uuuuuuuu....', 2: '...uuuuuuuuuu...', 3: '..uuuuuuuuuuuu..', 4: '..UUUUUUUUUUUU..' } },
    { en: 'Summer tee', zh: '夏天 T 恤', pal: { j: '#f4f1e8', w: '#f4f1e8', p: '#3d5d8f', b: '#f0f0f0' },
      rows: { 17: '.sjjjjjjjjjjjjs.', 18: '.sjjjjjjjjjjjjs.' } }
  ];
  var SW = 18, SH = 26, OUTLINE = '#22242b';
  var spriteCache = {};
  function sprite(i) {
    if (spriteCache[i]) return spriteCache[i];
    var o = OUTFITS[i], pal = {}, k;
    for (k in COMMON) pal[k] = COMMON[k];
    for (k in o.pal) pal[k] = o.pal[k];
    var rows = BASE.map(function (r, n) { return (o.rows && o.rows[n]) || r; });
    var c = document.createElement('canvas'); c.width = SW; c.height = SH;
    var g = c.getContext('2d');
    var filled = function (x, y) { return y >= 0 && y < rows.length && x >= 0 && x < 16 && pal[rows[y][x]]; };
    for (var y = -1; y <= rows.length; y++) {
      for (var x = -1; x <= 16; x++) {
        var col = filled(x, y);
        if (!col && (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1))) col = OUTLINE;
        if (col) { g.fillStyle = col; g.fillRect(x + 1, y + 1, 1, 1); }
      }
    }
    return (spriteCache[i] = c);
  }

  // face overlays, in BASE coordinates (+1 for the outline padding)
  function fpx(x, y, c, r, col) { px(x + 1 + c, y + 1 + r, col); }
  // thin dark frames, clear lenses, double bridge
  function glasses(x, y, glint, blink) {
    var F = '#141519', G = '#f7ead9', E = '#2a1d16';
    for (var c = 3; c <= 12; c++) fpx(x, y, c, 5, F);
    [6, 7].forEach(function (r) {
      [3, 6, 9, 12].forEach(function (c) { fpx(x, y, c, r, F); });
      [4, 5, 10, 11].forEach(function (c) { fpx(x, y, c, r, G); });
    });
    [4, 5, 10, 11].forEach(function (c) { fpx(x, y, c, 8, F); });
    fpx(x, y, 7, 6, F); fpx(x, y, 8, 6, F); // second bridge
    if (blink) { [4, 5, 10, 11].forEach(function (c) { fpx(x, y, c, 7, E); }); }
    else { [6, 7].forEach(function (r) { fpx(x, y, 5, r, E); fpx(x, y, 10, r, E); }); }
    if (glint) fpx(x, y, 4, 6, '#ffffff');
  }
  function mouth(x, y, kind) {
    var M = '#7a3b2e';
    if (kind === 'happy') { fpx(x, y, 6, 10, M); fpx(x, y, 9, 10, M); fpx(x, y, 7, 11, M); fpx(x, y, 8, 11, M); }
    else if (kind === 'sad') { fpx(x, y, 7, 10, M); fpx(x, y, 8, 10, M); fpx(x, y, 6, 11, M); fpx(x, y, 9, 11, M); }
    else if (kind === 'open') { fpx(x, y, 7, 10, M); fpx(x, y, 8, 10, M); fpx(x, y, 7, 11, '#b4473a'); fpx(x, y, 8, 11, '#b4473a'); }
    else { fpx(x, y, 7, 10, M); fpx(x, y, 8, 10, M); }
  }
  function closedEyes(x, y) { [4, 5, 10, 11].forEach(function (c) { fpx(x, y, c, 7, '#3a2a22'); }); }

  function drawJelly(x, y, o) {
    o = o || {};
    ctx.drawImage(sprite(S.outfit), x | 0, y | 0);
    if (S.sick) { ctx.globalAlpha = 0.3; rect(x + 4, y + 5, 10, 8, '#6fae4f'); ctx.globalAlpha = 1; fpx(x, y, 14, 6, '#7ec3ff'); fpx(x, y, 14, 7, '#7ec3ff'); }
    if (o.eyesClosed) closedEyes(x, y); else glasses(x, y, o.glint, o.blink);
    if (o.blush) { fpx(x, y, 3, 9, '#ef9a9a'); fpx(x, y, 12, 9, '#ef9a9a'); }
    mouth(x, y, o.mouth || 'flat');
  }

  /* ------------------------------------------------------------------ props */
  var ICON = {
    heart: ['.r.r.', 'rrrrr', 'rrrrr', '.rrr.', '..r..'],
    z: ['zzzz', '..z.', '.z..', 'zzzz'],
    pork: ['.r.g.r.r.', 'wrrrrrrrw', 'wwwwwwwww', '.wwwwwww.', '..wwwww..'],
    coffee: ['.s.s..', '......', 'wwwww.', 'wbbbww', 'wbbbw.', '.www..'],
    apple: ['...g..', '.rrgr.', 'rrrrrr', 'rrrrrr', 'rrrrrr', '.rr.r.'],
    pill: ['.rrww.', 'rrrwww', '.rrww.'],
    dish: ['wcwcccw', '.wwwww.', '..www..'],
    laptop: ['..dddddddd..', '..dbccbbbd..', '..dbbbcbbd..', '..dddddddd..', 'dddddddddddd', '.dddddddddd.'],
    jazz: ['..PPPPPPPPPP......', '.PGGGGGPGGGGP.....', '.PGGGGGPGGGGGP....', 'PPPPPPPPPPPPPPPPP.', 'PPPPPPPPPPPPPPPPPh', 'PPPPPPPPPPPPPPPPPP', '..kkk.......kkk...', '..kkk.......kkk...'],
    pad: ['.ddddddd.', 'dwddddrdd', 'wwwdddrdr', 'dwdddddrd', '.dd...dd.'],
    camera: ['.dd...', 'dddddd', 'dd.ldd', 'dddddd'],
    cap: ['....kkk....', '..kkkkkkk..', 'kkkkkkkkkkk', '..kkkkkkky.', '...kkkkk.y.', '...kkkkk.y.'],
    spark: ['..y..', '..y..', 'yyyyy', '..y..', '..y..'],
    bang: ['wwwww', 'wwrww', 'wwrww', 'wwwww', 'wwrww', 'wwwww']
  };
  var IP = { r: '#e0453a', g: '#3f9b4b', w: '#f6f5ef', b: '#6b4423', s: '#c9ccd2', c: '#d9a36b', d: '#2b2d34',
             l: '#6ab0ff', p: '#9aa0aa', e: '#ff3b3b', P: '#ff2e88', G: '#2a1640', h: '#fff6c8', k: '#1b1b20', y: '#ffd23f', z: '#e9ecff' };

  function hourKind() {
    var h = new Date().getHours();
    return h >= 7 && h < 18 ? 'day' : h >= 18 && h < 21 ? 'dusk' : 'night';
  }

  function room(t) {
    var tod = hourKind();
    rect(0, 0, W, FLOOR, tod === 'night' ? '#b7c0ad' : '#dde7d0');
    rect(0, FLOOR - 2, W, 2, '#b4bfa5');
    rect(0, FLOOR, W, H - FLOOR, '#c9b48e');
    rect(0, FLOOR, W, 1, '#a8916b');
    for (var i = 6; i < W; i += 16) rect(i, FLOOR + 4 + (i % 3), 1, 4, '#b39e78');
    // window
    rect(7, 7, 26, 20, '#8b7a60');
    var sky = tod === 'day' ? '#9fd3f2' : tod === 'dusk' ? '#f2a65a' : '#1d2a4d';
    rect(9, 9, 22, 16, sky);
    if (tod === 'day') { rect(25, 11, 4, 4, '#ffd23f'); rect(11, 17, 7, 2, '#ffffff'); rect(13, 16, 3, 1, '#ffffff'); }
    else if (tod === 'dusk') { rect(21, 18, 6, 4, '#ffd27a'); }
    else { rect(25, 11, 3, 3, '#f6efc6'); px(25, 11, '#1d2a4d'); px(12, 12, '#fff'); px(18, 20, '#fff'); px(15, 10, '#cfd6ff'); }
    rect(19, 9, 2, 16, '#8b7a60'); rect(9, 16, 22, 2, '#8b7a60');
    // plant grows with the pet's age
    var age = Math.floor((Date.now() - S.born) / DAY), stage = Math.min(3, Math.floor(age / 2));
    rect(83, 55, 8, 7, '#c0663f'); rect(82, 54, 10, 2, '#a85433');
    var leaf = ['#4f9a4f', '#6dbb5c'];
    rect(86, 49 - stage * 3, 2, 5 + stage * 3, leaf[0]);
    for (var s = 0; s <= stage; s++) { rect(83 + (s % 2) * 5, 50 - s * 3, 3, 2, leaf[s % 2]); }
    if (stage === 3) { rect(85, 38, 4, 3, '#ff8fb1'); px(86, 39, '#ffd23f'); }
    // dishes
    for (var d = 0; d < Math.min(S.dishes, 5); d++) grid(ICON.dish, IP, 70, FLOOR - 3 - d * 3);
    if (S.dishes >= 2) {
      for (var f = 0; f < S.dishes - 1; f++) px(70 + 3 + Math.round(6 * Math.sin(t / 300 + f * 2)), FLOOR - 6 - S.dishes * 3 + Math.round(3 * Math.cos(t / 210 + f)), '#222');
    }
  }

  function bedroom(t) {
    rect(0, 0, W, FLOOR, '#1b2036');
    rect(0, FLOOR, W, H - FLOOR, '#2a2833');
    rect(7, 7, 26, 20, '#3b3a46');
    rect(9, 9, 22, 16, '#0f1630');
    rect(25, 11, 3, 3, '#f6efc6'); px(25, 11, '#0f1630');
    if (Math.floor(t / 700) % 2) px(12, 12, '#fff'); px(16, 20, '#cfd6ff'); px(28, 21, '#fff');
    rect(19, 9, 2, 16, '#3b3a46'); rect(9, 16, 22, 2, '#3b3a46');
    // bed
    rect(18, 54, 62, 6, '#6a4e36'); rect(18, 46, 3, 16, '#6a4e36'); rect(77, 50, 3, 12, '#6a4e36');
    rect(22, 46, 12, 7, '#dfe3ee');
    var hx = 20, hy = 33;
    ctx.save(); ctx.beginPath(); ctx.rect(hx, hy, SW, 14); ctx.clip();
    ctx.drawImage(sprite(S.outfit), hx, hy);
    ctx.restore();
    closedEyes(hx, hy); mouth(hx, hy, 'flat');
    rect(32, 45, 45, 10, '#5468a6'); rect(32, 45, 45, 2, '#6f84c4');
    for (var i = 36; i < 76; i += 8) rect(i, 49, 3, 3, '#4a5c94');
    // Z z z
    for (var n = 0; n < 3; n++) {
      var p = ((t / 1600) + n / 3) % 1;
      ctx.globalAlpha = 1 - p;
      grid(ICON.z, IP, hx + 14 + n * 4 + Math.round(p * 6), hy - 2 - Math.round(p * 22));
      ctx.globalAlpha = 1;
    }
  }

  /* ------------------------------------------------------------------ animation state */
  var act = null;
  var jx = 39, tx = 39, nextWander = 0, lastFrame = -1, confetti = [];
  function start(type, dur, data) { act = { type: type, t0: performance.now(), dur: dur, data: data || {} }; tx = 39; }
  function busy() { return act && performance.now() - act.t0 < act.dur; }

  function draw(t) {
    if (S.asleep) { bedroom(t); return; }
    room(t);
    var a = busy() ? act : null, at = a ? t - a.t0 : 0, frame = Math.floor(t / 125);
    var x = Math.round(jx), y = FLOOR - SH + 1;
    var o = { mouth: S.sick || S.mood < 30 ? 'sad' : S.mood >= 60 ? 'happy' : 'flat', glint: frame % 40 < 2, blink: frame % 32 === 0 };
    if (!a && Math.abs(tx - jx) > 0.5 && frame % 2) y -= 1; // walking bob

    if (a && a.type === 'game') { // TV on the left
      rect(2, 33, 24, 18, '#1f2026'); rect(4, 35, 20, 13, '#0b0d14');
      for (var i = 0; i < 6; i++) rect(5 + ((frame * 3 + i * 7) % 17), 36 + ((i * 5 + frame) % 11), 3, 2, ['#ff6a3d', '#57c7ff', '#ffd23f', '#8ef08e'][i % 4]);
      rect(11, 51, 6, 3, '#1f2026');
    }
    if (a && a.type === 'no') x += frame % 2 ? 1 : -1;
    if (a && (a.type === 'eat')) o.mouth = frame % 3 ? 'open' : 'flat';
    if (a && /pat|game|drive|photo|grad|spin|pill/.test(a.type)) o.mouth = 'happy';
    if (a && a.type === 'pat') o.blush = true;
    if (a && a.type === 'no') o.mouth = 'sad';
    if (!(a && a.type === 'drive')) drawJelly(x, y, o); // he is inside the car while driving

    if (a) {
      var p = at / a.dur;
      if (a.type === 'eat') {
        var ic = ICON[a.data.icon], keep = Math.ceil(ic[0].length * (1 - Math.min(p * 1.15, 1)));
        if (keep > 0) grid(ic, IP, x + 14, y + 12, keep);
      } else if (a.type === 'pill') {
        if (p < 0.5) grid(ICON.pill, IP, x + 14, y + 14);
        else for (var s = 0; s < 3; s++) grid(ICON.spark, IP, x - 4 + s * 10, y - 4 + ((frame + s) % 3) * 3);
      } else if (a.type === 'game') {
        grid(ICON.pad, IP, x + 4, y + 18);
      } else if (a.type === 'photo') {
        grid(ICON.camera, IP, x + 6, y + 17);
        if (at > 900 && at < 1060) rect(0, 0, W, H, '#ffffff');
        if (at >= 1060) { rect(60, 8, 18, 20, '#f6f5ef'); rect(62, 10, 14, 12, '#9fd3f2'); rect(62, 18, 14, 4, '#6dbb5c'); rect(70, 12, 3, 3, '#ffd23f'); }
      } else if (a.type === 'drive') { // a lap of the room in the Jazz
        var cx = Math.round(-20 + (W + 22) * p), cy = FLOOR - 8 + (frame % 2);
        grid(ICON.jazz, IP, cx, cy);
        rect(cx + 9, cy + 1, 2, 1, '#17171b'); px(cx + 9, cy + 2, '#f2c9a5'); px(cx + 10, cy + 2, '#141519');
      } else if (a.type === 'study') {
        rect(28, 55, 40, 3, '#8a6240'); rect(30, 58, 2, 4, '#8a6240'); rect(64, 58, 2, 4, '#8a6240');
        grid(ICON.laptop, IP, 42, 49);
        px(45 + (frame % 5), 50 + (frame % 2), '#e6f3ff'); px(46 + ((frame * 2) % 4), 51, '#57c7ff');
      } else if (a.type === 'grad') {
        grid(ICON.cap, IP, x + 3, y - 4);
        confetti.forEach(function (c) { var cy = (c.y + c.v * at / 1000) % H; rect(c.x + Math.round(2 * Math.sin(at / 200 + c.x)), cy, 2, 1, c.c); });
      } else if (a.type === 'clean') {
        for (var k = 0; k < 4; k++) grid(ICON.spark, IP, 66 + ((k * 7 + frame) % 14), FLOOR - 10 - ((k * 5 + frame * 2) % 14));
        grid(ICON.spark, IP, x - 6, y + ((frame * 3) % 20));
      } else if (a.type === 'spin') {
        for (var m = 0; m < 4; m++) grid(ICON.spark, IP, x - 6 + (m % 2) * 24, y + 2 + Math.floor(m / 2) * 12 + (frame % 2));
      } else if (a.type === 'pat') {
        for (var h = 0; h < 3; h++) {
          var hp = (p + h / 3) % 1;
          ctx.globalAlpha = 1 - hp; grid(ICON.heart, IP, x + 2 + h * 6, y - 2 - Math.round(hp * 14)); ctx.globalAlpha = 1;
        }
      }
    }
    if (needsAttention() && frame % 8 < 5) grid(ICON.bang, IP, 89, 2);
  }

  function needsAttention() { return S.sick || S.dishes >= 3 || S.hunger < 25 || S.mood < 25 || S.energy < 20 || S.clean < 25; }

  function loop(now) {
    var dt = Math.min(now - (loop.prev || now), 100); loop.prev = now;
    var walking = !busy() && !S.asleep;
    if (walking) {
      if (now > nextWander) { tx = 6 + Math.random() * 46; nextWander = now + 3000 + Math.random() * 5000; }
      var d = tx - jx; if (Math.abs(d) > 0.5) jx += Math.sign(d) * Math.min(Math.abs(d), dt * 0.008);
    } else if (busy()) { jx = 39; }
    var f = Math.floor(now / 125);
    if (f !== lastFrame) { lastFrame = f; draw(now); }
    requestAnimationFrame(loop);
  }

  /* ------------------------------------------------------------------ speech + UI */
  var bubbleTimer, toastTimer;
  function say(en, zh, ms) {
    bubble.innerHTML = L(en, zh); bubble.hidden = false;
    clearTimeout(bubbleTimer); bubbleTimer = setTimeout(function () { bubble.hidden = true; }, ms || 2800);
  }
  var NAMES = { hunger: ['full', '饱腹'], mood: ['mood', '心情'], energy: ['energy', '精力'], clean: ['tidy', '整洁'], phd: ['PhD', '博士进度'] };
  function apply(d) {
    var en = [], zh = [];
    for (var k in d) {
      S[k] = clamp(S[k] + d[k]);
      var sign = d[k] > 0 ? '+' : '';
      en.push(sign + d[k] + ' ' + NAMES[k][0]); zh.push(NAMES[k][1] + ' ' + sign + d[k]);
    }
    toast(en.join(' · '), zh.join(' · '));
  }
  function toast(en, zh) {
    toastEl.innerHTML = L(en, zh); toastEl.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { toastEl.hidden = true; }, 2200);
  }
  function refuse(en, zh) { start('no', 700); say(en, zh); }

  var stats = {};
  ['hunger', 'mood', 'energy', 'clean', 'phd'].forEach(function (k) {
    var el = root.querySelector('[data-stat="' + k + '"]');
    stats[k] = { el: el, bar: el.querySelector('i'), num: el.querySelector('b') };
  });
  var metaEl = root.querySelector('.pj-meta'), led = root.querySelector('.pj-led'), lastMeta = '';
  var sleepBtn = root.querySelector('[data-act="sleep"]');
  function render() {
    for (var k in stats) {
      var v = Math.round(S[k]);
      stats[k].bar.style.width = v + '%';
      stats[k].num.textContent = v + (k === 'phd' ? '%' : '');
      stats[k].el.classList.toggle('low', k !== 'phd' && v < 25);
    }
    var age = Math.floor((Date.now() - S.born) / DAY);
    var m = L('Age: ' + age + (age === 1 ? ' day' : ' days'), '年龄：' + age + ' 天') + ' · ' +
            L('Graduated ×' + S.grads, '毕业 ×' + S.grads) + ' · ' + L('Meals: ' + S.meals, '吃了 ' + S.meals + ' 顿') +
            (S.sick ? ' · ' + L('Sick 🤒', '生病了 🤒') : '') + (S.asleep ? ' · ' + L('Asleep 💤', '睡着了 💤') : '') +
            (S.dishes ? ' · ' + L(S.dishes + (S.dishes === 1 ? ' dirty dish' : ' dirty dishes'), S.dishes + ' 个脏碗') : '');
    if (m !== lastMeta) { metaEl.innerHTML = m; lastMeta = m; }
    led.classList.toggle('on', needsAttention());
    sleepBtn.querySelector('.pj-sleep-en').textContent = S.asleep ? 'Wake up' : 'Sleep';
    sleepBtn.querySelector('.pj-sleep-zh').textContent = S.asleep ? '叫醒' : '睡觉';
    sleepBtn.querySelector('i').textContent = S.asleep ? '☀️' : '🌙';
    root.classList.toggle('is-asleep', S.asleep);
  }

  /* ------------------------------------------------------------------ actions */
  var FOODS = [
    { id: 'pork', icon: 'pork', emoji: '🌶️', en: 'Spicy boiled pork', zh: '水煮肉片', d: { hunger: 40, mood: 12 }, dish: true,
      say: [['Spicy! Tastes like home 🌶️', '辣！就是家里的味道 🌶️'], ['Need rice. More rice.', '米饭，再来一碗米饭。']] },
    { id: 'coffee', icon: 'coffee', emoji: '☕', en: 'Coffee', zh: '咖啡', d: { energy: 20, hunger: 3, mood: 4 },
      say: [['Coffee = PhD fuel ☕', '咖啡＝博士燃料 ☕'], ['OK, I can read one more paper', '好，还能再读一篇论文']] },
    { id: 'apple', icon: 'apple', emoji: '🍎', en: 'Apple', zh: '苹果', d: { hunger: 15, mood: 2 },
      say: [['Crunchy. Healthy-ish 🍎', '嘎嘣脆，算健康吧 🍎']] }
  ];
  var DOCTOR = { id: 'pill', emoji: '💊', en: 'See the doctor', zh: '看医生' };
  var GAMES = [
    { id: 'photo', emoji: '📷', en: 'Photo walk', zh: '扫街拍照', d: { mood: 20, energy: -8, hunger: -4 },
      say: [['Say cheese 📷', '茄子～📷'], ['Friends > compositions', '朋友比构图重要']] },
    { id: 'game', emoji: '🎮', en: 'PS5', zh: '打 PS5', d: { mood: 25, energy: -10, hunger: -5 },
      say: [['One more round…', '再来一局……'], ['GG!', 'GG！']] },
    { id: 'drive', emoji: '🚗', en: 'Drive the Jazz', zh: '开 Jazz 兜风', d: { mood: 22, energy: -8, hunger: -4 },
      say: [['Beep beep! 🚗', '嘀嘀！🚗'], ['So easy to park 😎', '小车就是好停 😎']] }
  ];
  var STUDY = [['Reading papers 📄', '在读论文 📄'], ['Simulation crashed. Again.', '仿真又崩了。'], ['Supervisor: good progress!', '导师：进展不错！'],
               ['Debugging at 2am', '凌晨两点在 debug'], ['Writing the literature review', '在写文献综述'], ['Soldering a new board 🔧', '在焊新板子 🔧']];
  var IDLE = [['Fancy a drive in the Jazz? 🚗', '开 Jazz 去兜风？🚗'], ['Trying to be the laziest person alive 😴', '力争全世界最懒的人 😴'],
              ['Photo walk this weekend? 📷', '周末去扫街拍照？📷'], ['Did I lock the car? 🔑', '车锁了吗？🔑'],
              ['Which Walkman today? 🎧', '今天用哪台随身听？🎧'], ['Did I water the plants? 🌱', '我浇花了吗？🌱']];
  var ASLEEP = ['Zzz… (he\'s asleep)', 'Zzz……（睡着了）'];

  function doFeed(o) {
    if (o.id === 'pill') {
      S.sick = false; start('pill', 1800); apply({ mood: 5 }); say('Feeling better already 💊', '感觉好多了 💊'); return;
    }
    if (o.id === 'coffee' && S.energy >= 95) return refuse('Already buzzing ⚡', '已经很精神了 ⚡');
    if (o.id !== 'coffee' && S.hunger >= 95) return refuse("I'm full, really", '真的吃不下了');
    S.meals++; start('eat', 2200, { icon: o.icon }); apply(o.d);
    var line = pick(o.say); say(line[0], line[1]);
    if (o.dish) setTimeout(function () { S.dishes = Math.min(5, S.dishes + 1); checks(); render(); }, 2200);
  }
  function doPlay(o) {
    if (S.sick) return refuse('Not feeling well…', '不太舒服……');
    if (S.energy < 15) return refuse('Too tired to play', '累了，玩不动');
    start(o.id, o.id === 'drive' ? 3200 : 2600); apply(o.d);
    var line = pick(o.say); say(line[0], line[1]);
  }
  function doStudy() {
    if (S.sick) return refuse('Not feeling well…', '不太舒服……');
    if (S.hunger < 25) return refuse("Can't think on an empty stomach", '饿着肚子学不进去');
    if (S.energy < 20) return refuse('Brain.exe not responding', '大脑停止响应');
    var gain = 8 + Math.floor(Math.random() * 5);
    start('study', 2600); apply({ phd: gain, energy: -10, hunger: -6, mood: -3 });
    var line = pick(STUDY); say(line[0], line[1]);
    if (S.phd >= 100) setTimeout(graduate, 2600);
  }
  function graduate() {
    S.phd = 0; S.grads++; S.mood = clamp(S.mood + 30);
    confetti = [];
    for (var i = 0; i < 36; i++) confetti.push({ x: Math.random() * W, y: -Math.random() * H, v: 18 + Math.random() * 30, c: pick(['#ff6a3d', '#ffd23f', '#57c7ff', '#8ef08e', '#ff8fb1']) });
    start('grad', 4200); say('Dr. Jelly! 🎓', '刘博士！🎓', 4200); toast('PhD complete 🎓', '博士毕业 🎓'); render(); save();
  }
  function doSleep() {
    if (S.asleep) {
      S.asleep = false;
      if (S.energy < 80) { S.mood = clamp(S.mood - 8); say('Five more minutes…', '再睡五分钟……'); }
      else say('Good morning! ☀️', '早上好！☀️');
    } else {
      closeMenu(); act = null; S.asleep = true; say('Good night 🌙', '晚安 🌙');
    }
    render(); save();
  }
  function doClean() {
    if (S.dishes === 0 && S.clean >= 95) return say('Already tidy', '已经很干净了');
    start('clean', 1500);
    setTimeout(function () { S.dishes = 0; render(); }, 1500);
    apply({ clean: Math.round(100 - S.clean), mood: 3 }); say('Sparkling ✨', '干干净净 ✨');
  }
  function doWear() {
    S.outfit = (S.outfit + 1) % OUTFITS.length; start('spin', 800);
    var o = OUTFITS[S.outfit]; say(o.en, o.zh); save();
  }
  var lastPat = 0;
  function pat() {
    if (S.asleep) return say(ASLEEP[0], ASLEEP[1]);
    if (busy() || Date.now() - lastPat < 900) return;
    lastPat = Date.now(); S.pats++; S.mood = clamp(S.mood + 3); start('pat', 1200);
    var l = pick([['Hehe', '嘿嘿'], ['Thanks 😊', '谢谢 😊'], ['Again!', '再摸一下！'], ['My hair! 😆', '发型！😆']]);
    say(l[0], l[1], 1500); render();
  }

  var menuFrom = null;
  function openMenu(kind, from) {
    menuFrom = from;
    var opts = kind === 'feed' ? (S.sick ? [DOCTOR].concat(FOODS) : FOODS) : GAMES;
    menu.innerHTML = '';
    var h = document.createElement('p'); h.className = 'pj-menu-h';
    h.innerHTML = kind === 'feed' ? L('What to eat?', '吃什么？') : L('Play what?', '玩什么？');
    menu.appendChild(h);
    opts.forEach(function (o) {
      var b = document.createElement('button'); b.type = 'button';
      b.innerHTML = '<i aria-hidden="true">' + o.emoji + '</i>' + L(o.en, o.zh);
      b.addEventListener('click', function () { closeMenu(); (kind === 'feed' ? doFeed : doPlay)(o); render(); save(); });
      menu.appendChild(b);
    });
    var x = document.createElement('button'); x.type = 'button'; x.className = 'pj-menu-x';
    x.setAttribute('aria-label', 'Close'); x.textContent = '×';
    x.addEventListener('click', closeMenu);
    menu.appendChild(x);
    menu.hidden = false;
    menu.querySelector('button').focus();
  }
  function closeMenu() {
    if (menu.hidden) return;
    menu.hidden = true;
    if (menuFrom) menuFrom.focus();
  }
  menu.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); closeMenu(); } });

  root.querySelectorAll('.pj-actions button').forEach(function (b) {
    b.addEventListener('click', function () {
      var a = b.dataset.act;
      if (a === 'sleep') return doSleep();
      if (S.asleep) return say(ASLEEP[0], ASLEEP[1]);
      if (busy()) return;
      if (a === 'feed' || a === 'play') return openMenu(a, b);
      closeMenu();
      if (a === 'study') doStudy();
      else if (a === 'clean') doClean();
      else if (a === 'wear') doWear();
      render(); save();
    });
  });
  cv.setAttribute('role', 'button');
  cv.setAttribute('tabindex', '0');
  cv.setAttribute('aria-label', 'Pat Pocket Jelly / 摸摸头');
  cv.addEventListener('click', pat);
  cv.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pat(); } });
  root.querySelector('.pj-reset').addEventListener('click', function () {
    if (!confirm(isZh() ? '确定要重新开始吗？口袋金哲会回到第一天。' : 'Start over? Pocket Jelly goes back to day one.')) return;
    S = fresh(); act = null; save(); render(); say('Hi! I\'m Pocket Jelly 👋', '你好！我是口袋金哲 👋');
  });

  /* ------------------------------------------------------------------ clock */
  var ticks = 0;
  setInterval(function () {
    var now = Date.now();
    advance(now - S.last); S.last = now; checks(); render();
    if (++ticks % 5 === 0) save();
    if (ticks % 28 === 0 && !S.asleep && !busy() && bubble.hidden) {
      var l = S.sick ? ["I don't feel well…", '不太舒服……'] :
              S.hunger < 30 ? ['Hungry… 水煮肉片?', '饿了……来份水煮肉片？'] :
              S.energy < 25 ? ['So sleepy…', '好困……'] :
              (S.dishes >= 2 || S.clean < 30) ? ['The dishes are piling up 😬', '碗越堆越多了 😬'] :
              S.mood < 30 ? ["Bored. Let's play?", '好无聊，陪我玩？'] : pick(IDLE);
      say(l[0], l[1]);
    }
  }, 1000);
  document.addEventListener('visibilitychange', function () { if (document.hidden) save(); });
  window.addEventListener('pagehide', save);

  render(); save();
  if (firstVisit) say("Hi! I'm Pocket Jelly 👋", '你好！我是口袋金哲 👋', 3500);
  else if (S.asleep) say(ASLEEP[0], ASLEEP[1]);
  else if (away > HOUR) say("You're back! Missed you", '你回来啦！想你了', 3200);
  requestAnimationFrame(loop);
})();
