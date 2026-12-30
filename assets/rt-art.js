/* Road to Skye — the pixel renderer.
   Everything is drawn into a 320 x 240 frame in plain JS, one hard-edged pixel at a time:
   a small stand-in for the canvas API (so shapes never get soft edges), a light that changes
   through the day, scenery strips for every region, people, faces and the Jazz. */
window.RTArt = function (cv) {
  'use strict';
  var W = 320, H = 150, FH = 240, GY = 108, RY = 117;
  var out = cv.getContext('2d'), frame = out.createImageData(W, FH), D = frame.data;
  // words are not pixels: they go on a finer layer of their own (see `ink`). M remembers which word, if any, shows in each pixel
  var M = new Uint16Array(W * FH), WORDS = [], mute = 0;
  var E = { now: 0, hour: 12, night: false, weather: 'sun', wet: 0, tint: [1, 1, 1], shade: false, scroll: 0, sky: null };
  var BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(function (v) { return (v + 0.5) / 16; });
  function bay(x, y) { return BAY[(y & 3) * 4 + (x & 3)]; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, p) { return a + (b - a) * p; }
  function mix(a, b, p) { return [lerp(a[0], b[0], p), lerp(a[1], b[1], p), lerp(a[2], b[2], p)]; }

  // ---- colours
  var PC = {};
  function col(c) {
    if (typeof c !== 'string') return c;
    if (PC[c]) return PC[c];
    var h = c.slice(1); if (h.length < 6) h = h.replace(/./g, '$&$&');
    var n = parseInt(h.slice(0, 6), 16);
    return (PC[c] = [n >> 16 & 255, n >> 8 & 255, n & 255, h.length > 6 ? parseInt(h.slice(6, 8), 16) / 255 : 1]);
  }
  // a colour as it looks in the light of the moment
  function cc(c) { c = col(c); var t = E.tint; return [Math.min(255, c[0] * t[0]), Math.min(255, c[1] * t[1]), Math.min(255, c[2] * t[2]), c[3] == null ? 1 : c[3]]; }

  // ---- a tiny canvas API with hard pixels
  function put(x, y, r, g, b, a) {
    if (x < 0 || y < 0 || x >= W || y >= FH) return;
    var i = (y * W + x) * 4;
    if (a >= 1) { D[i] = r; D[i + 1] = g; D[i + 2] = b; M[i >> 2] = 0; } else { if (a >= 0.5) M[i >> 2] = 0; D[i] += (r - D[i]) * a; D[i + 1] += (g - D[i + 1]) * a; D[i + 2] += (b - D[i + 2]) * a; }
  }
  var g = {
    fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, globalAlpha: 1, font: '8px sans-serif', textAlign: 'left', textBaseline: 'middle',
    m: [1, 0, 0, 1, 0, 0], st: [], ps: [], cur: null,
    save: function () { this.st.push([this.m.slice(), this.globalAlpha, this.fillStyle, this.strokeStyle, this.lineWidth]); },
    restore: function () { var s = this.st.pop(); if (!s) return; this.m = s[0]; this.globalAlpha = s[1]; this.fillStyle = s[2]; this.strokeStyle = s[3]; this.lineWidth = s[4]; },
    translate: function (x, y) { var m = this.m; m[4] += m[0] * x + m[2] * y; m[5] += m[1] * x + m[3] * y; },
    rotate: function (r) { var m = this.m, c = Math.cos(r), s = Math.sin(r); this.m = [m[0] * c + m[2] * s, m[1] * c + m[3] * s, m[2] * c - m[0] * s, m[3] * c - m[1] * s, m[4], m[5]]; },
    scale: function (x, y) { var m = this.m; m[0] *= x; m[1] *= x; m[2] *= y; m[3] *= y; },
    X: function (x, y) { var m = this.m; return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; },
    beginPath: function () { this.ps = []; this.cur = null; },
    moveTo: function (x, y) { this.cur = [this.X(x, y)]; this.ps.push(this.cur); this.lp = [x, y]; },
    lineTo: function (x, y) { if (!this.cur) return this.moveTo(x, y); this.cur.push(this.X(x, y)); this.lp = [x, y]; },
    quadraticCurveTo: function (a, b, x, y) { var p = this.lp || [a, b]; for (var i = 1; i <= 10; i++) { var t = i / 10, u = 1 - t; this.lineTo(u * u * p[0] + 2 * u * t * a + t * t * x, u * u * p[1] + 2 * u * t * b + t * t * y); } },
    ellipse: function (x, y, rx, ry, rot, a, b, ccw) {
      if (ccw || b < a) { if (b - a > 0) b -= Math.PI * 2; else if (b < a && !ccw) b += Math.PI * 2; }
      if (Math.abs(b - a) > Math.PI * 2) b = a + Math.PI * 2;
      var n = Math.max(8, Math.ceil(Math.max(rx, ry) * Math.abs(b - a) / 2)), full = Math.abs(b - a) > 6.28;
      for (var i = 0; i <= n; i++) { var q = a + (b - a) * i / n; if (i === 0 && (full || !this.cur)) this.moveTo(x + Math.cos(q) * rx, y + Math.sin(q) * ry); else this.lineTo(x + Math.cos(q) * rx, y + Math.sin(q) * ry); }
    },
    arc: function (x, y, r, a, b, ccw) { this.ellipse(x, y, r, r, 0, a, b, ccw); },
    closePath: function () { if (this.cur && this.cur.length) { this.cur.push(this.cur[0].slice()); this.cur = null; } },
    fill: function () { poly(this.ps, this.fillStyle, this.globalAlpha); },
    stroke: function () {
      var c = col(this.strokeStyle), s = Math.max(1, Math.round(this.lineWidth * Math.sqrt(Math.abs(this.m[0] * this.m[3] - this.m[1] * this.m[2])))), a = (c[3] == null ? 1 : c[3]) * this.globalAlpha, seen = {};
      this.ps.forEach(function (p) { for (var i = 1; i < p.length; i++) line(p[i - 1], p[i], s, c, a, seen); });
    },
    fillRect: function (x, y, w, h) {
      var m = this.m; if (w < 0) { x += w; w = -w; } if (h < 0) { y += h; h = -h; }
      if (m[1] || m[2]) { poly([[this.X(x, y), this.X(x + w, y), this.X(x + w, y + h), this.X(x, y + h)]], this.fillStyle, this.globalAlpha); return; }
      var p = this.X(x, y), q = this.X(x + w, y + h);
      block(Math.round(Math.min(p[0], q[0])), Math.round(p[1]), Math.round(Math.max(p[0], q[0])), Math.round(q[1]), this.fillStyle, this.globalAlpha);
    },
    strokeRect: function (x, y, w, h) { this.beginPath(); this.moveTo(x, y); this.lineTo(x + w - 1, y); this.lineTo(x + w - 1, y + h - 1); this.lineTo(x, y + h - 1); this.closePath(); this.stroke(); },
    createLinearGradient: function (x0, y0, x1, y1) { return { y0: y0, y1: y1, s: [], addColorStop: function (p, c) { this.s.push([p, col(c)]); } }; },
    fillText: function (s, x, y) { text(s, x, y, this.fillStyle); },
    strokeText: function () { rim = this.strokeStyle; },
    drawImage: function (im, x, y, w, h) { var b = bitmap(im, Math.round(w), Math.round(h)); if (b) stamp(b, x, y); }
  };
  function gradAt(f, x, y) { var t = clamp((y - f.y0) / (f.y1 - f.y0), 0, 1), n = 9, q = Math.floor(t * n + bay(x, y)) / n, a = f.s[0], b = f.s[f.s.length - 1]; return mix(a[1], b[1], clamp(q, 0, 1)); }
  // large shapes get a lit and a shaded side, dithered, so buildings are not flat cut-outs
  function shadeK(x, y, x0, y0, w, h) { var d = (x - x0) / w * 0.62 + (y - y0) / h * 0.38, b = bay(x, y) * 0.24; return d > 0.66 + b ? 0.84 : d < 0.04 + b ? 1.09 : 1; }
  // one plain colour over a rectangle, the quick way: most of every picture goes through here
  function flat(x0, y0, x1, y1, r, g0, b, a) {
    var k = 1 - a; r *= a; g0 *= a; b *= a;
    if (a < 1 && x1 - x0 >= W - 20 && y1 - y0 > 90) WORDS.forEach(function (o) { if (o.y >= y0 && o.y < y1) o.a *= k; }); // the picture fading out takes the words with it
    else if (a >= 0.5 && x1 > x0) for (var z = y0; z < y1; z++) M.fill(0, z * W + x0, z * W + x1);
    for (var y = y0; y < y1; y++) { var i = (y * W + x0) * 4, e = (y * W + x1) * 4; if (a >= 1) for (; i < e; i += 4) { D[i] = r; D[i + 1] = g0; D[i + 2] = b; } else for (; i < e; i += 4) { D[i] = D[i] * k + r; D[i + 1] = D[i + 1] * k + g0; D[i + 2] = D[i + 2] * k + b; } }
  }
  function block(x0, y0, x1, y1, f, al) {
    var w = x1 - x0, h = y1 - y0, sh = E.shade && w > 11 && h > 9, gr = f.s, c = gr ? null : col(f), a = gr ? al : (c[3] == null ? 1 : c[3]) * al;
    if (a <= 0) return;
    if (!gr && !sh) { flat(Math.max(0, x0), Math.max(0, y0), Math.min(W, x1), Math.min(FH, y1), c[0], c[1], c[2], a); return; }
    for (var y = Math.max(0, y0); y < Math.min(FH, y1); y++) for (var x = Math.max(0, x0); x < Math.min(W, x1); x++) {
      var q = gr ? gradAt(f, x, y) : c, k = sh ? shadeK(x, y, x0, y0, w, h) : 1; put(x, y, Math.min(255, q[0] * k), Math.min(255, q[1] * k), Math.min(255, q[2] * k), a);
    }
  }
  function poly(ps, f, al) {
    var gr = f.s, c = gr ? null : col(f), a = gr ? al : (c[3] == null ? 1 : c[3]) * al, y0 = 1e9, y1 = -1e9, x0 = 1e9, x1 = -1e9; if (a <= 0) return;
    ps.forEach(function (p) { p.forEach(function (q) { y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); }); });
    var sh = E.shade && x1 - x0 > 11 && y1 - y0 > 8, q;
    for (var y = Math.max(0, Math.floor(y0)); y < Math.min(FH, Math.ceil(y1)); y++) {
      var xs = [], yy = y + 0.5;
      ps.forEach(function (p) { for (var i = 0, n = p.length; i < n; i++) { var A = p[i], B = p[(i + 1) % n]; if ((A[1] <= yy) !== (B[1] <= yy)) xs.push(A[0] + (yy - A[1]) / (B[1] - A[1]) * (B[0] - A[0])); } });
      xs.sort(function (m, n) { return m - n; });
      if (!sh && !gr) { for (var e = 0; e + 1 < xs.length; e += 2) { var l0 = Math.max(0, Math.ceil(xs[e] - 0.5)), l1 = Math.min(W, Math.ceil(xs[e + 1] - 0.5)); if (l1 > l0) flat(l0, y, l1, y + 1, c[0], c[1], c[2], a); } continue; }
      for (var i = 0; i + 1 < xs.length; i += 2) for (var x = Math.max(0, Math.ceil(xs[i] - 0.5)); x < Math.min(W, Math.ceil(xs[i + 1] - 0.5)); x++) { var k = sh ? shadeK(x, y, x0, y0, x1 - x0, y1 - y0) : 1; q = gr ? gradAt(f, x, y) : c; put(x, y, Math.min(255, q[0] * k), Math.min(255, q[1] * k), Math.min(255, q[2] * k), a); }
    }
  }
  function line(A, B, s, c, a, seen) {
    var dx = B[0] - A[0], dy = B[1] - A[1], n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)))), o = Math.floor((s - 1) / 2); if (n > 900) return;
    for (var i = 0; i <= n; i++) { var x = Math.floor(A[0] + dx * i / n) - o, y = Math.floor(A[1] + dy * i / n) - o; for (var p = 0; p < s; p++) for (var q = 0; q < s; q++) { var k = (y + q) * 1000 + x + p; if (seen[k]) continue; seen[k] = 1; put(x + p, y + q, c[0], c[1], c[2], a); } }
  }

  // ---- words and pictures
  var tc = document.createElement('canvas'), tx = tc.getContext('2d', { willReadFrequently: true }), TB = {}, IB = {}, nTB = 0;
  var FONT = 'system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif';
  function sizeOf(px) { return px <= 8 ? 8 : px <= 11 ? 10 : 12; }
  function textBits(s, px) {
    var f = sizeOf(px), key = f + s; if (TB[key]) return TB[key];
    if (nTB++ > 500) { TB = {}; nTB = 0; }
    tx.font = '700 ' + f * 8 + 'px ' + FONT; tx.textBaseline = 'alphabetic'; tx.textAlign = 'left';
    var q = tx.measureText(s), up = q.actualBoundingBoxAscent / 8, dn = q.actualBoundingBoxDescent / 8; if (!(up + dn > 0)) { up = f * 0.75; dn = 0; }
    return (TB[key] = { f: f, w: Math.max(1, Math.ceil(q.width / 8) + 2), up: up, dn: dn, h: Math.ceil(up + dn) });
  }
  var rim = null; // the outline colour asked for by strokeText, used by the fillText that follows it
  function text(s, x, y, c) {
    s = String(s); var b = textBits(s, parseFloat(/(\d+(\.\d+)?)px/.exec(g.font)[1])), p = g.X(x, y), k = col(c), e = rim ? 1 : 0, o = rim; rim = null;
    if (mute || !s) return b.w;
    var x0 = Math.round(p[0] - (g.textAlign === 'center' ? b.w / 2 : g.textAlign === 'right' ? b.w : 0)) - e, y0 = Math.round(p[1] - b.h / 2) - e;
    word({ s: s, b: b, x: x0, y: y0, w: b.w + 2 * e, h: b.h + 2 * e, e: e, rim: o, c: 'rgb(' + [k[0], k[1], k[2]].map(function (v) { return Math.min(255, Math.round(v / 6) * 6); }) + ')', a: (k[3] == null ? 1 : k[3]) * g.globalAlpha, dx: 0, under: {} });
    return b.w;
  }
  // puts a word on the list and marks its pixels; `mask` (from a kept picture) says which of them were free
  function word(o, mask) {
    if (WORDS.length > 60000) return; WORDS.push(o); var id = WORDS.length;
    for (var j = 0; j < o.h; j++) for (var i = 0; i < o.w; i++) { var X = o.x + i, Y = o.y + j; if (X < 0 || Y < 0 || X >= W || Y >= FH || (mask && !mask[j * o.w + i])) continue; var q = Y * W + X; if (M[q]) o.under[M[q]] = 1; M[q] = id; }
  }
  function shows(o, id, i, j) { var X = o.x + i, Y = o.y + j; if (X < 0 || Y < 0 || X >= W || Y >= FH) return false; var q = M[Y * W + X]; return q === id || (q > id && !!WORDS[q - 1].under[id]); }
  // the layer itself: as sharp as the screen
  var ink = document.createElement('canvas'), ix = ink.getContext('2d'), IK = 0, WSP = {}, nWS = 0, sig = '';
  ink.className = 'rt-ink'; ink.setAttribute('aria-hidden', 'true'); cv.parentNode.insertBefore(ink, cv.nextSibling);
  function fitInk() { var k = clamp(Math.ceil(cv.clientWidth * (window.devicePixelRatio || 1) / W * 4) / 4 || 3, 1, 6); if (k !== IK) { IK = k; ink.width = W * k; ink.height = FH * k; WSP = {}; nWS = 0; sig = ''; } }
  fitInk(); window.addEventListener('resize', fitInk); if (window.ResizeObserver) new ResizeObserver(fitInk).observe(cv);
  function inked(o) {
    var key = o.b.f + o.c + (o.rim || '') + o.s; if (WSP[key]) return WSP[key];
    if (nWS++ > 260) { WSP = {}; nWS = 1; }
    var c = document.createElement('canvas'), x = c.getContext('2d'); c.width = Math.ceil(o.w * IK); c.height = Math.ceil(o.h * IK);
    x.scale(IK, IK); x.font = '700 ' + o.b.f + 'px ' + FONT; x.textBaseline = 'alphabetic'; x.textAlign = 'center'; x.lineJoin = 'round';
    var bx = o.w / 2, by = o.e + (o.b.h - o.b.up - o.b.dn) / 2 + o.b.up;
    if (o.rim) { x.strokeStyle = o.rim; x.lineWidth = 2; x.strokeText(o.s, bx, by); }
    x.fillStyle = o.c; x.fillText(o.s, bx, by);
    return (WSP[key] = c);
  }
  function paintInk() {
    var todo = [], now = IK + '';
    WORDS.forEach(function (o, n) {
      if (o.a < 0.03) return; var rows = [], full = true, r = '';
      for (var j = 0; j < o.h; j++) for (var i = 0, s = -1; i <= o.w; i++) { var on = i < o.w && shows(o, n + 1, i, j); if (!on && i < o.w) full = false; if (on && s < 0) s = i; else if (!on && s >= 0) { rows.push([s, j, i - s]); r += s + ',' + j + ',' + i + ';'; s = -1; } }
      if (!rows.length) return; todo.push([o, full ? null : rows]); now += '|' + [o.s, o.c, o.b.f, o.x + o.dx, o.y, o.a.toFixed(2), full ? '' : r].join('/');
    });
    if (now === sig) return; sig = now;
    ix.clearRect(0, 0, ink.width, ink.height);
    todo.forEach(function (q) {
      var o = q[0], c = inked(o), k = IK, x = (o.x + o.dx) * k, y = o.y * k; ix.globalAlpha = Math.min(1, o.a);
      if (!q[1]) { ix.drawImage(c, x, y); return; }
      ix.save(); ix.beginPath(); q[1].forEach(function (s) { ix.rect(x + s[0] * k, y + s[1] * k, s[2] * k, k); }); ix.clip(); ix.drawImage(c, x, y); ix.restore();
    });
    ix.globalAlpha = 1;
  }
  function wide(s, px) { return textBits(String(s), px).w; }
  function bitmap(im, w, h) {
    if (w < 1 || h < 1) return null;
    var k = im.src; if (IB[k] && IB[k].w === w && IB[k].h === h) return IB[k];
    try { tc.width = w; tc.height = h; tx.imageSmoothingEnabled = true; tx.drawImage(im, 0, 0, w, h); return (IB[k] = { w: w, h: h, d: tx.getImageData(0, 0, w, h).data }); } catch (e) { return null; }
  }
  function stamp(b, x, y) {
    var m = g.m, det = m[0] * m[3] - m[1] * m[2], c = [g.X(x, y), g.X(x + b.w, y), g.X(x + b.w, y + b.h), g.X(x, y + b.h)], xs = c.map(function (p) { return p[0]; }), ys = c.map(function (p) { return p[1]; });
    for (var Y = Math.floor(Math.min.apply(0, ys)); Y <= Math.max.apply(0, ys); Y++) for (var X = Math.floor(Math.min.apply(0, xs)); X <= Math.max.apply(0, xs); X++) {
      var u = X + 0.5 - m[4], v = Y + 0.5 - m[5], sx = Math.floor((m[3] * u - m[2] * v) / det - x), sy = Math.floor((m[0] * v - m[1] * u) / det - y);
      if (sx < 0 || sy < 0 || sx >= b.w || sy >= b.h) continue;
      var i = (sy * b.w + sx) * 4, a = b.d[i + 3] / 255; if (a > 0.1) put(X, Y, b.d[i] & 248, b.d[i + 1] & 248, b.d[i + 2] & 248, a * g.globalAlpha);
    }
  }

  // ---- shorthands
  function R(x, y, w, h, c) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  function C(x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  function P(p, c) { g.fillStyle = c; g.beginPath(); g.moveTo(p[0], p[1]); for (var i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); }
  function L(x1, y1, x2, y2, c, w) { g.strokeStyle = c; g.lineWidth = w || 1; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }
  function TX(s, x, y, c, size, al) { g.font = (size || 9) + 'px x'; g.textAlign = al || 'center'; g.fillStyle = c; g.fillText(s, x, y); }
  function TXo(s, x, y, c, size) { g.font = (size || 9) + 'px x'; g.textAlign = 'center'; g.strokeStyle = '#1b1c21'; g.strokeText(s, x, y); g.fillStyle = c; g.fillText(s, x, y); }
  function dots0(x, y, w, h, c, k) { dots(x, y, w, h, c, k); }
  function dots(x, y, w, h, c, k) { c = col(c); x = Math.round(x); y = Math.round(y); for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) if (bay(x + i, y + j) < k) put(x + i, y + j, c[0], c[1], c[2], g.globalAlpha); }

  // ---- the light, hour by hour: sky top, middle, horizon, and what it does to every other colour
  var DAY = [
    [0, '#0a0f26', '#151c42', '#293264', [0.4, 0.44, 0.68]], [4.4, '#0a0f26', '#1a2148', '#343a6c', [0.4, 0.44, 0.68]],
    [5.6, '#222a5c', '#6a4f86', '#d8806c', [0.62, 0.56, 0.74]], [6.6, '#4a74b4', '#c99aa6', '#f9c384', [1, 0.86, 0.82]],
    [8.5, '#4f9ada', '#8ac6ec', '#d8eef0', [1, 1, 1]], [16.5, '#4c94d6', '#8cc4e8', '#dcecE6', [1, 1, 1]],
    [18.8, '#4a7dc0', '#b0b2c4', '#f8d08e', [1.06, 0.95, 0.8]], [20.3, '#3a3d80', '#b85a80', '#ff9c52', [1, 0.74, 0.64]],
    [21.4, '#1d2356', '#5e4080', '#d86a74', [0.64, 0.54, 0.74]], [22.4, '#0d1330', '#1a2148', '#3a3868', [0.42, 0.45, 0.68]], [24, '#0a0f26', '#151c42', '#293264', [0.4, 0.44, 0.68]]
  ];
  function lightAt(h, w) {
    h = ((h % 24) + 24) % 24; var i = 0; while (DAY[i + 1][0] < h) i++;
    var a = DAY[i], b = DAY[i + 1], p = (h - a[0]) / (b[0] - a[0]), s = [1, 2, 3].map(function (k) { return mix(col(a[k]), col(b[k]), p); }), t = mix(a[4], b[4], p);
    var dull = w === 'rain' ? 0.72 : w === 'cloud' ? 0.36 : 0;
    if (dull) { s = s.map(function (c, k) { var l = c[0] * 0.3 + c[1] * 0.5 + c[2] * 0.2; return mix(c, [l * (0.86 + k * 0.05), l * (0.9 + k * 0.05), l * (0.98 + k * 0.03)], dull); }); var q = w === 'rain' ? 0.84 : 0.95; t = mix(t, [t[2] * q, t[2] * q, t[2] * q], dull * 0.5).map(function (v) { return v * q; }); }
    return { s: s, t: t, h: h };
  }
  var skyBuf = new Uint8ClampedArray(W * H * 4), skyKey = '';
  function sky(h, t, sc) {
    var l = lightAt(h, E.weather); E.hour = l.h; E.tint = l.t; E.sky = l.s; E.night = l.h < 5.6 || l.h > 21; 
    var key = Math.round(l.h * 24) + E.weather;
    if (key !== skyKey) {
      skyKey = key; var n = 13, dry = E.weather !== 'rain', f0 = (l.h - 5.2) / 16.2, up0 = Math.sin(clamp(f0, 0, 1) * Math.PI), low0 = l.h > 5 && l.h < 21.7 && dry ? clamp(1 - up0 * 1.4, 0, 1) : 0, sx0 = 20 + f0 * (W - 60), sy0 = 84 - up0 * 66, glow = [255, 190, 120], wisp = low0 > 0.2 ? [255, 196, 158] : [255, 255, 255], wk = l.h < 5 || l.h > 21.8 ? 0.05 : E.weather === 'cloud' ? 0.34 : 0.26;
      for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
        var u = clamp(y / 100, 0, 1), q = clamp(Math.floor(u * n + bay(x, y) * 1.1 - 0.05) / n, 0, 1), c = q < 0.55 ? mix(l.s[0], l.s[1], q / 0.55) : mix(l.s[1], l.s[2], (q - 0.55) / 0.45), i = (y * W + x) * 4;
        if (low0 > 0.05) { var ds = Math.sqrt((x - sx0) * (x - sx0) * 0.4 + (y - sy0) * (y - sy0) * 1.6), gk = clamp(Math.floor((1 - ds / 96) * 7 + bay(x, y) - 0.5) / 7, 0, 1); if (gk > 0) c = mix(c, glow, gk * low0 * 0.75); }
        if (dry && y > 12 && y < 78) { var ln = Math.sin(y * 0.83) + Math.sin(y * 0.31 + 2), ws = Math.sin(x / 47 + y * 0.21) + Math.sin(x / 19 - y * 0.37 + 1.3) * 0.5 + Math.sin(x / 101 + 4 + y * 0.05); if (ln > 0.7 && ws > 0.75) c = mix(c, wisp, wk * (ws > 1.25 ? 1 : 0.5)); }
        skyBuf[i] = c[0]; skyBuf[i + 1] = c[1]; skyBuf[i + 2] = c[2]; skyBuf[i + 3] = 255;
      }
    }
    D.set(skyBuf);
    var dark = clamp((0.62 - (l.t[0] + l.t[1]) / 2) / 0.2, 0, 1);
    if (dark > 0 && E.weather !== 'rain') {
      for (var mw = 0; mw < 150; mw++) { var ma = (mw * 61) % 320, mb = 66 - ma * 0.19 + Math.sin(mw * 7.3) * 13; g.globalAlpha = dark * (mw % 4 ? 0.16 : 0.34); R(ma, mb, mw % 5 ? 1 : 2, 1, mw % 3 ? '#a8b4f0' : '#e0d0f4'); }
      for (var i2 = 0; i2 < 84; i2++) { var tw = (i2 * 7 + Math.floor(t / 380)) % 11; g.globalAlpha = dark * (tw ? (i2 % 3 ? 0.5 : 0.95) : 0.2); R((i2 * 89 + 13) % W, (i2 * 41) % 78, 1, 1, i2 % 5 ? '#e8ecff' : '#ffe6b8'); }
      g.globalAlpha = dark * 0.1; C(W - 46, 24, 17, '#dfe6ff'); C(W - 46, 24, 12, '#dfe6ff'); g.globalAlpha = dark; C(W - 46, 24, 7, '#f3efd2'); R(W - 50, 20, 3, 2, '#d9d3ae'); R(W - 45, 26, 3, 3, '#d9d3ae'); R(W - 43, 20, 2, 1, '#d9d3ae'); g.globalAlpha = 1;
    }
    if (E.weather !== 'rain' && l.h > 5 && l.h < 21.7) {
      var f = (l.h - 5.2) / 16.2, sx = 20 + f * (W - 60), sy = 84 - Math.sin(clamp(f, 0, 1) * Math.PI) * 66, low = clamp(1 - Math.sin(clamp(f, 0, 1) * Math.PI) * 1.4, 0, 1), sc2 = low > 0.3 ? '#ffd9a0' : '#fff6cf';
      g.globalAlpha = 0.16 + low * 0.1; C(sx, sy, 17 + low * 12, sc2); g.globalAlpha = 0.28; C(sx, sy, 12 + low * 4, sc2); g.globalAlpha = E.weather === 'cloud' ? 0.6 : 1; C(sx, sy, 8, low > 0.5 ? '#ffe2b0' : '#fffbe6'); g.globalAlpha = 1; E.sun = [sx, sy, low];
    } else E.sun = null;
    clouds(t, sc || 0);
  }

  // ---- strips of scenery: indexed colours, painted once per region, recoloured by the light each frame
  function rng(s) { return function () { s = (s * 16807 + 11) % 2147483647; return (s & 0xffffff) / 0x1000000; }; }
  function Strip(w, h) { this.w = w; this.h = h; this.d = new Uint8Array(w * h); this.pal = [null]; this.lit = {}; }
  Strip.prototype = {
    c: function (hex, lit) { var k = hex + (lit || ''), i = this.pal.indexOf(k); if (i < 0) { i = this.pal.push(k) - 1; } if (lit) this.lit[i] = [hex, lit]; return i; },
    s: function (x, y, i) { x = Math.round(x); y = Math.round(y); if (y < 0 || y >= this.h) return; x = ((x % this.w) + this.w) % this.w; this.d[y * this.w + x] = i; },
    r: function (x, y, w, h, hex, lit) { var i = hex ? this.c(hex, lit) : 0; for (var b = 0; b < h; b++) for (var a = 0; a < w; a++) this.s(x + a, y + b, i); },
    blob: function (x, y, rx, ry, cs) { // leafy ball: light from the upper left
      var I = cs.map(function (c) { return this.c(c); }, this);
      for (var b = -Math.ceil(ry); b <= ry; b++) for (var a = -Math.ceil(rx); a <= rx; a++) { var d = a * a / rx / rx + b * b / ry / ry; if (d > 1 || (d > 0.8 && bay(x + a, y + b) > 0.7)) continue; var v = 0.5 - (a / rx * 0.35 + b / ry * 0.6) * 0.7 + (bay(x + a, y + b) - 0.5) * 0.45; this.s(x + a, y + b, I[clamp(Math.floor((1 - v) * I.length), 0, I.length - 1)]); }
    },
    tri: function (x, y0, y1, hw, cs) { var a = this.c(cs[0]), b = this.c(cs[1]); for (var y = y0; y <= y1; y++) { var w = Math.round(hw * (y - y0 + 0.6) / (y1 - y0 + 1)); for (var i = -w; i <= w; i++) this.s(x + i, y, i < w * 0.1 - bay(x + i, y) * 3 ? a : b); } },
    pine: function (x, y, h, cs) { this.r(x, y - 2, 1, 3, '#3a2c22'); for (var k = 0; k < 4; k++) this.tri(x, Math.round(y - h + k * h * 0.2), Math.round(y - h * 0.62 + k * h * 0.2), 1.5 + h * 0.07 * (k + 1), cs); },
    oak: function (x, y, s, cs) { this.r(x - 1, y - s, 2, s, '#4b3a2a'); this.blob(x - s * 0.45, y - s * 1.1, s * 0.55, s * 0.5, cs); this.blob(x + s * 0.45, y - s * 1.05, s * 0.55, s * 0.5, cs); this.blob(x, y - s * 1.45, s * 0.7, s * 0.62, cs); }
  };
  // smooth or jagged noise that joins up at the ends of the strip
  function noise(seed, w, cell, sharp) { var n = Math.max(1, Math.round(w / cell)), r = rng(seed * 7919 + 17), v = []; for (var i = 0; i < n; i++) v.push(r()); return function (x) { x = ((x % w) + w) % w; var u = x / w * n, k = Math.floor(u), f = u - k; if (!sharp) f = f * f * (3 - 2 * f); return lerp(v[k % n], v[(k + 1) % n], f); }; }
  function range(seed, o) { // a line of hills or mountains; o: top, amp, cell, sharp, cs [light, mid, dark, haze], snow
    var w = 640, S = new Strip(w, 110), n1 = noise(seed, w, o.cell, o.sharp), n2 = noise(seed + 3, w, o.cell / 2.9, o.sharp), n3 = noise(seed + 5, w, 5, true), rib = noise(seed + 9, w, o.rib || 11, true);
    var cs = o.cs.map(function (c) { return S.c(c); }), sn = o.snow ? [S.c(o.snow), S.c('#b9c6da')] : null, tops = [];
    for (var x = 0; x < w; x++) tops[x] = o.top + o.amp * (1 - (n1(x) * 0.68 + n2(x) * 0.27 + n3(x) * (o.sharp ? 0.09 : 0.02)));
    for (x = 0; x < w; x++) {
      var sl = (tops[(x + 9) % w] - tops[(x + w - 9) % w]) / 18, lean = clamp((tops[(x + 22) % w] - tops[(x + w - 22) % w]) / 20, -1.5, 1.5);
      for (var y = Math.round(tops[x]); y < 110; y++) {
        var d = y - tops[x], b = bay(x, y), v = 0.52 - sl * (o.sharp ? 0.42 : 0.5) + (rib(((x - d * lean) % w + w) % w) - 0.5) * (o.ribs || 0.7) + (b - 0.5) * 0.16 - d * 0.004;
        var i = v > 0.62 ? 0 : v > 0.34 ? 1 : 2;
        if (d > (o.haze || 34) * (0.9 + b * 0.25)) i = 3;
        S.d[y * w + x] = sn && tops[x] < o.top + o.amp * 0.42 && d < (o.top + o.amp * 0.44 - tops[x]) * (0.35 + rib(x) * 0.8) ? sn[v > 0.42 ? 0 : 1] : cs[i];
      }
    }
    S.tops = tops; return S;
  }
  var GREEN = ['#8fc25a', '#68a34a', '#467f3e', '#2f5f36'], DEEP = ['#5f9a4c', '#3f7a40', '#2b5a36', '#1f4430'], PINE = ['#3f6f4a', '#264a3a'], STONE = ['#b3aa98', '#8c8474', '#686152'];
  function wall(S, y, h, cs, r) { for (var x = 0; x < S.w;) { var w = 3 + Math.floor(r() * 4); for (var j = 0; j < h; j += 3) S.r(x + (j % 2), y - h + j, w - 1, 2, cs[Math.floor(r() * cs.length)]); x += w; } S.r(0, y - h - 1, S.w, 1, cs[0]); for (x = 0; x < S.w; x += 2) S.s(x + 1, y - h, S.c(cs[2])); }
  function sheepDot(S, x, y) { S.r(x, y, 5, 3, '#f1ede2'); S.r(x + 1, y + 3, 1, 1, '#3a3630'); S.r(x + 3, y + 3, 1, 1, '#3a3630'); S.r(x + 4, y, 2, 2, '#3a3630'); }
  function house(S, x, y, w, h, wallC, roofC, r) { // y: ground
    S.r(x, y - h, w, h, wallC); for (var j = 0; j < 7; j++) S.r(x - 1 + j, y - h - 1 - j, w + 2 - j * 2, 1, roofC); S.r(x + w - 5, y - h - 10, 3, 6, '#7a5a4a');
    for (var i = 0; i < Math.floor((w - 3) / 6); i++) for (var k = 0; k < Math.floor((h - 3) / 7); k++) S.r(x + 3 + i * 6, y - h + 3 + k * 7, 3, 4, '#4a5a6e', r() < 0.6 ? '#ffd27a' : '#ffb95a');
    S.r(x + Math.floor(w / 2) - 1, y - 5, 3, 5, '#5a3a30');
  }
  // far, mid: ranges; mids: things on the middle distance; near: row beside the road; front: whips past the camera
  var REG = {
    south: { far: { top: 62, amp: 22, cell: 128, cs: ['#a9cbb8', '#95bba6', '#84ab98', '#b4d0be'], ribs: 0.3 }, mid: { top: 74, amp: 16, cell: 91, cs: ['#a3c868', '#7fb157', '#649a4e', '#7fb157'], ribs: 0.4 }, ground: ['#7db754', '#68a34a', '#558c42'] },
    wales: { far: { top: 40, amp: 44, cell: 107, cs: ['#93acb8', '#7a96a6', '#668394', '#a3b8c0'] }, mid: { top: 62, amp: 30, cell: 80, cs: ['#86b45c', '#649a50', '#4b7f48', '#649a50'], ribs: 0.6 }, ground: ['#74ab50', '#5d9448', '#4a7c40'] },
    city: { far: { top: 70, amp: 14, cell: 128, cs: ['#a5abc0', '#979db4', '#8a90a8', '#b2b7c8'], ribs: 0.2 }, mid: { top: 88, amp: 10, cell: 107, cs: ['#86a06a', '#728c5c', '#5e784e', '#728c5c'], ribs: 0.3 }, ground: ['#86a55e', '#728f52', '#5f7a46'] },
    moor: { far: { top: 56, amp: 26, cell: 160, cs: ['#a99ab8', '#9688a6', '#847696', '#b5a8c0'], ribs: 0.4 }, mid: { top: 70, amp: 20, cell: 107, cs: ['#b28aa6', '#95805e', '#7c7048', '#95805e'], ribs: 0.9 }, ground: ['#a09a58', '#858a4a', '#6c743e'] },
    coast: { far: { top: 74, amp: 14, cell: 213, cs: ['#a6c2cc', '#94b2be', '#84a2b0', '#b0c8d0'], ribs: 0.3 }, mid: null, sea: [78, 100], ground: ['#d8c88a', '#a9b866', '#7fa254'] },
    lakes: { far: { top: 34, amp: 46, cell: 91, sharp: 1, cs: ['#93a6bc', '#768ca6', '#5f7590', '#9fb2c2'] }, mid: { top: 56, amp: 32, cell: 80, cs: ['#7da566', '#5a8656', '#426b4a', '#5a8656'], ribs: 0.8 }, water: [92, 104], ground: ['#6ea24e', '#588a46', '#46733e'] },
    high: { far: { top: 12, amp: 76, cell: 107, sharp: 1, rib: 19, haze: 44, cs: ['#8f9cb8', '#6f7d9c', '#566482', '#9aa8bf'], snow: '#eef2fa' }, mid: { top: 40, amp: 62, cell: 128, sharp: 1, rib: 17, haze: 60, cs: ['#ab9a5c', '#80804e', '#56603f', '#80804e'], ribs: 0.9 }, water: [97, 105], ground: ['#a18a4e', '#7d7c44', '#646a3c'] }
  };
  function mids(r, S, rnd) {
    var x, T = S.tops, i;
    if (r === 'south') {
      for (i = 0; i < 26; i++) { x = Math.floor(rnd() * 640); var y = Math.round(T[x]) + 6 + Math.floor(rnd() * 14), w = 22 + rnd() * 30, h = 5 + rnd() * 6, c = ['#d6c868', '#b8cf6c', '#8fbe58', '#c9b45c'][i % 4]; for (var b = 0; b < h; b++) for (var a = 0; a < w; a++) { var X = Math.round(x + a + b * 1.4), Y = Math.round(y + b + (T[X % 640] - T[x]) * 0.8); if (Y > T[X % 640] + 1 && (b < h - 1)) S.s(X, Y, S.c(b === 0 ? '#4d7c40' : (Math.round(a + b) % 5 === 0 ? '#9cba58' : c))); } }
      for (i = 0; i < 40; i++) { x = Math.floor(rnd() * 640); S.blob(x, Math.round(T[x]) + 1 + rnd() * 16, 3 + rnd() * 2, 2.6, DEEP); }
      x = 210; S.r(x, T[x] - 12, 5, 15, '#c9bfa8'); S.tri(x + 2, Math.round(T[x]) - 26, Math.round(T[x]) - 12, 3, ['#8a8f9c', '#6b7080']); S.r(x + 5, T[x] - 5, 13, 8, '#bcb198'); S.r(x + 4, T[x] - 8, 15, 3, '#7a6a5c');
    } else if (r === 'wales' || r === 'moor' || r === 'lakes') {
      for (i = 0; i < 9; i++) { x = i * 71 + rnd() * 30; for (b = 0; b < 44; b++) { X = Math.round(x + b * 0.6); S.s(X, T[X % 640] + b * 0.7 + 2, S.c('#8a8474')); } }
      for (i = 0; i < 26; i++) { x = Math.floor(rnd() * 640); if (r !== 'lakes' || i % 2) { S.r(x, T[x] + 5 + rnd() * 20, 2, 1, '#f1ede2'); } }
      for (i = 0; i < (r === 'moor' ? 3 : 14); i++) { x = Math.floor(rnd() * 640); if (r === 'lakes') S.pine(x, Math.round(T[x]) + 8 + rnd() * 12, 9, PINE); else S.blob(x, T[x] + 8 + rnd() * 10, 3, 2.6, DEEP); }
      if (r === 'moor') [90, 128, 420].forEach(function (q) { S.r(q, T[q] - 26, 1, 28, '#e9ecef'); S.turb = (S.turb || []).concat([[q, T[q] - 26]]); });
    } else if (r === 'city') {
      for (x = 0; x < 640;) { w = 12 + Math.floor(rnd() * 16); h = 14 + Math.floor(rnd() * 32); var gl = rnd() < 0.3; y = 104; c = gl ? '#7f96b4' : ['#a88a80', '#94909c', '#b09a84', '#8a8494'][Math.floor(rnd() * 4)]; S.r(x, y - h, w, h, c); S.r(x, y - h, w, 1, '#c6c2c8'); S.r(x + w - 2, y - h, 2, h, gl ? '#6a809e' : '#77707c'); for (a = 2; a < w - 3; a += 4) for (b = 4; b < h - 2; b += 5) S.r(x + a, y - h + b, 2, 3, '#56627a', rnd() < 0.55 ? '#ffd27a' : '#56627a'); if (rnd() < 0.3) S.r(x + w / 2, y - h - 8, 1, 8, '#6a6472'); x += w + (rnd() < 0.3 ? 4 : 0); }
      S.r(300, 40, 1, 64, '#d8a83a'); S.r(280, 42, 60, 1, '#d8a83a'); S.r(330, 43, 1, 12, '#8a8494');
    } else if (r === 'high') {
      for (i = 0; i < 24; i++) { x = Math.floor(rnd() * 640); S.pine(x, Math.min(106, Math.round(T[x]) + 24 + rnd() * 14), 8 + rnd() * 5, PINE); }
      [150, 470].forEach(function (q) { for (b = 4; b < 34; b++) { S.s(q + Math.round(Math.sin(b / 4)), T[q] + b, S.c('#dfe9f2')); if (b % 3) S.s(q + 1 + Math.round(Math.sin(b / 4)), T[q] + b, S.c('#b4c4d6')); } });
    }
  }
  function near(r) { // 96 px tall, ground line at y 90 (screen 108)
    var S = new Strip(960, 96), q = rng(r.length * 911 + 5), i, x, y = 90;
    if (r === 'south') { for (i = 0; i < 960; i += 4) S.blob(i, 87, 4, 4 + q() * 2, DEEP); for (i = 0; i < 9; i++) S.oak(40 + i * 108 + q() * 30, y, 15 + q() * 8, GREEN); house(S, 300, y, 30, 17, '#dcc48c', '#8a7860', q); house(S, 333, y, 24, 14, '#d2b87e', '#7c6a56', q); [600, 622, 650].forEach(function (c) { S.r(c, 80, 12, 6, '#f2ece0'); S.r(c + 3, 80, 4, 4, '#2f2a2a'); S.r(c + 11, 78, 4, 4, '#2f2a2a'); S.r(c + 1, 86, 1, 4, '#2f2a2a'); S.r(c + 9, 86, 1, 4, '#2f2a2a'); }); }
    else if (r === 'wales') { wall(S, y, 8, ['#a3a6a8', '#7d8288', '#5c626a'], q); for (i = 0; i < 7; i++) S.oak(60 + i * 137 + q() * 40, y, 12 + q() * 6, DEEP); house(S, 480, y, 28, 14, '#eae6dc', '#56606e', q); for (i = 0; i < 9; i++) sheepDot(S, 140 + i * 97, 78 - (i % 3)); }
    else if (r === 'city') { for (x = 0; x < 960; x += 160) { for (i = 0; i < 4; i++) house(S, x + i * 21, y, 21, 22, ['#b0685a', '#a86052', '#b8705e', '#c8a888'][(i + x / 160) % 4], '#5c5662', q); S.oak(x + 104, y, 13, GREEN); S.r(x + 134, 58, 1, 32, '#4c5260'); S.r(x + 134, 58, 7, 1, '#4c5260'); S.r(x + 139, 59, 4, 2, '#8a8f9c', '#ffe6a8'); } for (i = 88; i < 160; i += 3) for (x = 0; x < 960; x += 160) S.r(x + i, 85, 1, 5, '#3f4652'); for (x = 0; x < 960; x += 160) S.r(x + 88, 85, 72, 1, '#3f4652'); }
    else if (r === 'moor') { wall(S, y, 7, STONE, q); for (i = 0; i < 60; i++) S.blob(q() * 960, 89, 5, 3, ['#c48ab8', '#9a6a94', '#7a5a70']); S.oak(260, y, 16, ['#8f9a5a', '#6f7a48', '#505a38']); S.oak(720, y, 12, ['#8f9a5a', '#6f7a48', '#505a38']); for (i = 0; i < 6; i++) sheepDot(S, 90 + i * 151, 79); }
    else if (r === 'coast') { for (i = 0; i < 10; i++) { var bx = 60 + i * 13 + (i > 4 ? 440 : 0), bc = ['#e06a5a', '#4aa0c8', '#f0c04a', '#6ab88a', '#e8e2d4'][i % 5]; S.r(bx, 76, 11, 14, bc); S.tri(bx + 5, 69, 75, 7, ['#fbf6ea', '#dcd4c4']); S.r(bx + 4, 81, 4, 9, '#fbf6ea'); } for (i = 0; i < 130; i++) { x = q() * 960; S.r(x, 86 - q() * 4, 1, 6, i % 2 ? '#8a9a52' : '#b0b268'); } for (x = 200; x < 440; x += 9) { S.r(x, 80, 1, 10, '#e8e2d4'); } S.r(200, 82, 240, 1, '#e8e2d4'); S.r(200, 86, 240, 1, '#e8e2d4'); }
    else if (r === 'lakes') { wall(S, y, 7, ['#9aa29a', '#76807c', '#566060'], q); for (i = 0; i < 9; i++) S.pine(30 + i * 108 + q() * 40, y, 22 + q() * 12, PINE); for (i = 0; i < 5; i++) S.oak(84 + i * 190, y, 14, DEEP); house(S, 560, y, 28, 15, '#c8c8c0', '#5c6670', q); for (i = 0; i < 5; i++) sheepDot(S, 200 + i * 150, 79); }
    else { for (i = 0; i < 90; i++) S.blob(q() * 960, 89, 4 + q() * 3, 2.6, i % 3 ? ['#a58a52', '#7f7440', '#5f6038'] : ['#b880a8', '#8a5f86', '#64506a']); for (i = 0; i < 12; i++) { x = i * 80 + q() * 50; if (i % 3 !== 1) S.pine(x, y, 20 + q() * 16, PINE); } house(S, 380, y, 26, 11, '#f2efe6', '#4a525c', q); for (i = 0; i < 7; i++) S.blob(q() * 960, 88, 6, 4, ['#a9a79e', '#807f78', '#5c5c58']); [650, 664].forEach(function (c) { S.r(c, 77, 13, 8, '#a5582c'); S.r(c + 1, 82, 11, 5, '#8c4622'); S.r(c + 10, 74, 7, 7, '#b4642f'); S.r(c + 8, 73, 11, 1, '#efe2c4'); S.r(c + 1, 86, 2, 4, '#5a3018'); S.r(c + 9, 86, 2, 4, '#5a3018'); }); }
    return S;
  }
  var RS = {};
  function region(r) {
    if (RS[r]) return RS[r]; var o = REG[r], q = rng(r.length * 77 + r.charCodeAt(0)), k = r.charCodeAt(0) + r.length;
    var z = { far: range(k, o.far), mid: o.mid ? range(k + 31, o.mid) : null, near: near(r), sea: o.sea, water: o.water, ground: o.ground };
    if (z.mid) mids(r, z.mid, q);
    var G = z.gr = new Strip(320, 9), c = o.ground.map(function (h) { return G.c(h); }); for (var y = 0; y < 9; y++) for (var x = 0; x < 320; x++) G.d[y * 320 + x] = c[clamp(Math.floor(y / 3 + bay(x, y) + (q() - 0.5) * 0.9 - 0.4), 0, 2)];
    var i, F = z.front = new Strip(960, 30), fc = r === 'city' ? ['#aaacb4', '#8e9099', '#c4c6cc'] : r === 'coast' ? ['#d8c284', '#efdca4', '#b89c60'] : r === 'high' || r === 'moor' ? ['#8f8448', '#a89a58', '#66683a'] : ['#5f9a44', '#7ab552', '#457a38'];
    if (r === 'city') { F.r(0, 24, 960, 1, fc[2]); F.r(0, 25, 960, 5, fc[0]); for (x = 0; x < 960; x += 20) F.r(x, 25, 1, 5, fc[1]); F.r(0, 27, 960, 1, fc[1]); }
    else {
      F.r(0, 26, 960, 4, fc[0]); for (i = 0; i < 900; i++) { x = q() * 960; var fh = 2 + q() * (Math.sin(x / 960 * 25.13) > 0.4 ? 9 : 3); F.r(x, 28 - fh, 1, fh + 1, fc[Math.floor(q() * 3)]); }
      for (i = 0; i < 90; i++) F.r(q() * 960, 23 + q() * 5, 2, 2, (r === 'high' || r === 'moor' ? ['#c070a8', '#a85a94', '#e8c84a'] : r === 'coast' ? ['#ffffff', '#f0a890', '#ffd23f'] : ['#ffffff', '#ffd23f', '#ff8fab'])[i % 3]);
      if (r !== 'south') for (i = 0; i < 8; i++) { x = q() * 960; F.blob(x, 27, 6, 4, r === 'coast' ? ['#efdca4', '#d8c284', '#b89c60'] : ['#b4b2a8', '#8f8d84', '#686660']); }
    }
    return (RS[r] = z);
  }
  function tintPal(S, haze) { return S.pal.map(function (h, i) { if (!i || !h) return null; var l = S.lit[i]; if (l) return E.night || E.tint[1] < 0.7 ? col(l[1]) : cc(l[0]); var c = cc(h.slice(0, 7)); return haze && E.sky ? mix(c, E.sky[2], haze) : c; }); }
  function blit(S, off, y0, a, b, haze) {
    var p = tintPal(S, haze), w = S.w; off = Math.floor(off); a = Math.max(0, Math.round(a)); b = Math.min(W, Math.round(b));
    for (var y = 0; y < S.h; y++) { var Y = y + y0; if (Y < 0 || Y >= H) continue; var row = y * w; for (var x = a; x < b; x++) { var c = p[S.d[row + (((x + off) % w) + w) % w]]; if (c && (M1 > 1 || (bay(x, Y) >= M0 && bay(x, Y) < M1))) { var i = (Y * W + x) * 4; D[i] = c[0]; D[i + 1] = c[1]; D[i + 2] = c[2]; M[i >> 2] = 0; } } }
  }
  var M0 = 0, M1 = 2; // which part of the dither pattern is being painted
  // the next region slides in from the right, each layer at its own speed
  function split(sp) { if (!E.next) return W; return clamp(W + 6 - (E.scroll - E.nextAt) * sp, 0, W); }
  function layer(r, key, sc, sp, y, haze) {
    var A = region(r)[key], x = E.next ? split(sp) : W; if (A && x > 0) blit(A, sc * sp, y, 0, x, haze);
    if (E.next && x < W) { var B = region(E.next)[key]; if (B) blit(B, sc * sp, y, x, W, haze); }
  }
  function back(r, sc, still) {
    var z = region(r), wet = E.weather === 'rain' ? 0.45 : E.weather === 'cloud' ? 0.3 : 0.18;
    blit(z.far, sc * 0.1, 0, 0, W, wet); if (z.sea) sea(0, W);
    if (E.weather !== 'sun' && r === 'high' && M1 > 1) mist(74, 0.4);
    if (z.mid && (r !== 'city' || !still)) { blit(z.mid, sc * 0.3, 0, 0, W, wet * 0.4); if (r === 'moor' && M1 > 1) turbines(z.mid, sc * 0.3); }
    if (z.water) mirror(z.water[0], z.water[1], 0, W);
  }
  function hills(r, seed, sc, still) {
    sc += seed * 97; E.sc = sc; var k = E.next ? clamp((E.scroll - E.nextAt) / 230, 0, 1) : 0;
    if (k >= 1) return back(E.next, sc, still);
    if (k > 0) { M0 = k; M1 = 1; back(r, sc, still); M0 = 0; M1 = k; back(E.next, sc, still); M0 = 0; M1 = 2; } else back(r, sc, still);
  }
  function turbines(S, off) { (S.turb || []).forEach(function (q) { var x = ((q[0] - off) % 640 + 640) % 640; if (x > W + 12) return; for (var i = 0; i < 3; i++) { var a = E.now / 900 + i * 2.094; L(x, q[1], x + Math.cos(a) * 11, q[1] + Math.sin(a) * 11, cc('#f2f4f6')); } }); }
  function sea(a, b) {
    var c = [cc('#5f9cc0'), cc('#4a86b0'), cc('#a8d4e0')], y;
    for (y = 78; y < 101; y++) for (var x = Math.max(0, Math.round(a)); x < Math.min(W, b); x++) { var k = Math.sin(x * 0.21 + y * 1.7 + E.now / 700) + Math.sin(x * 0.07 - y * 0.9 - E.now / 1100); var q = k > 1.5 ? c[2] : bay(x, y) < (y - 78) / 23 ? c[0] : c[1]; if (M1 > 1 || (bay(x, y) >= M0 && bay(x, y) < M1)) put(x, y, q[0], q[1], q[2], 1); }
    if (M1 > 1 && E.sun && E.sun[2] > 0.1) for (y = 79; y < 100; y += 2) R(E.sun[0] - 5 + Math.sin(y + E.now / 300) * 4, y, 6 + (y % 3) * 2, 1, '#ffe2b0');
    for (var i = 0; i < 3; i++) { var gx = ((i * 130 + E.now * 0.012) % (W + 40)) - 20, gy = 40 + i * 12 + Math.sin(E.now / 600 + i) * 4, f = Math.sin(E.now / 160 + i) > 0 ? 1 : 0; R(gx, gy, 2, 1, cc('#ffffff')); R(gx - 3, gy - f, 3, 1, cc('#ffffff')); R(gx + 2, gy - f, 3, 1, cc('#ffffff')); }
    R(((90 - E.scroll * 0.05) % 400 + 400) % 400 - 30, 77, 16, 2, cc('#d8d4cc')); 
  }
  function mirror(y0, y1, a, b) {
    var t = cc('#6fa0c4');
    for (var y = y0; y < y1; y++) for (var x = Math.max(0, Math.round(a)); x < Math.min(W, b); x++) {
      if (M1 <= 1 && !(bay(x, y) >= M0 && bay(x, y) < M1)) continue;
      var sx = clamp(Math.round(x + Math.sin(y * 1.9 + E.now / 420) * ((y - y0) * 0.25)), 0, W - 1), sy = Math.max(0, Math.round(y0 - 1 - (y - y0) * 3.2)), i = (sy * W + sx) * 4, k = (y - y0) % 3 === 0 && (x + Math.floor(E.now / 260) + y * 13) % 37 < 9 ? 0.75 : 0.4;
      put(x, y, lerp(D[i], t[0] * (k > 0.7 ? 1.4 : 1), k), lerp(D[i + 1], t[1] * (k > 0.7 ? 1.3 : 1), k), lerp(D[i + 2], t[2] * (k > 0.7 ? 1.2 : 1), k), 1);
    }
  }
  // the air between here and there
  function haze(y0, y1, k) { var c = E.sky ? E.sky[2] : [200, 210, 220]; for (var y = y0; y < y1; y++) flat(0, y, W, y + 1, c[0], c[1], c[2], k * Math.min(1, (y - y0) / 40)); }
  function mist(y, k) { var c = E.sky ? E.sky[2] : [220, 225, 230]; for (var j = 0; j < 16; j++) for (var x = 0; x < W; x++) { var a = Math.floor(k * Math.sin((j + 0.5) / 16 * Math.PI) * (0.75 + 0.5 * Math.sin((x + E.now * 0.004) / 37 + j / 9)) * 6 + bay(x, y + j) * 0.7) / 6; if (a > 0) put(x, y + j, c[0], c[1], c[2], Math.min(0.85, a * 0.75)); } }
  function verge(r, sc, still) {
    if (still) { var z = region(r); var y0 = E.tint; blit(z.gr, 0, GY, 0, W); for (var i = 0; i < 4; i++) { var B = i < 2 ? i * 12 : W - 40 + i * 10; } void y0; if (r === 'high' || r === 'lakes') { sprite('pine', 10); sprite('pine2', 306); } else if (r !== 'city' && r !== 'coast') { sprite('oak', 12); sprite('oak', 308); } return; }
    layer(r, 'near', E.sc != null ? E.sc : sc, 0.8, GY - 90, 0); if (E.beside && !still) E.beside(); layer(r, 'gr', sc, 1.3, GY, 0);
  }
  var SP = {};
  function sprite(k, x) { var S = SP[k]; if (!S) { S = SP[k] = new Strip(320, 60); if (k === 'oak') S.oak(30, 59, 16, GREEN); else S.pine(30, 59, k === 'pine' ? 34 : 26, PINE); } blit(S, 30 - x, GY - 58, Math.max(0, x - 28), Math.min(W, x + 28)); }
  function road(sc, posts) {
    var a = cc('#5a5d68'), b = cc('#4c4f5a'), c = cc('#3f424c'), wet = E.wet;
    for (var y = RY; y < H; y++) for (var x = 0; x < W; x++) { var n = ((x + Math.floor(sc * 1.6)) * 7 + y * 31) % 53, q = n === 0 ? a : y < RY + 2 ? a : bay(x, y) < (y - RY) / 60 ? c : b, i = (y * W + x) * 4; D[i] = q[0]; D[i + 1] = q[1]; D[i + 2] = q[2]; }
    if (wet && E.sky) for (y = RY + 3; y < H; y++) for (x = 0; x < W; x++) if (bay(x + Math.floor(sc * 1.6), y) < 0.5 && Math.sin((x + sc * 1.6) / 19 + y) > 0.1) put(x, y, E.sky[1][0], E.sky[1][1], E.sky[1][2], 0.22);
    if (wet && E.sky) for (var pd = 0; pd < 4; pd++) { var pw = 26 + pd * 7, pq = ((pd * 131 + 40 - sc * 1.6) % (W + 180) + W + 180) % (W + 180) - 80, py0 = RY + 9 + (pd * 11) % 21, pc = mix(E.sky[2], [60, 70, 90], 0.35); g.globalAlpha = 0.55; R(pq + 4, py0 - 1, pw - 10, 1, pc); R(pq, py0, pw, 2, pc); R(pq + 6, py0 + 2, pw - 9, 1, pc); g.globalAlpha = 0.5; var rr = (E.now / 90 + pd * 5) % 12; R(pq + pw / 2 - rr, py0 + 1, 2, 1, '#eef4fa'); R(pq + pw / 2 + rr, py0 + 1, 2, 1, '#eef4fa'); g.globalAlpha = 1; }
    R(0, RY, W, 1, cc('#8a8d96')); R(0, RY + 2, W, 1, cc('#cfcabc'));
    var kind = E.road || 'a', m = function (p, w) { return ((p - sc * 1.6) % w + w) % w; };
    if (kind !== 'single') for (var d = 0; d < W + 32; d += 32) R(m(d, W + 32) - 16, 133, 14, 2, cc('#e6dfcc')); else for (d = 0; d < W + 80; d += 57) { var gx = m(d, W + 80) - 40; R(gx, 132, 18, 1, cc('#6a7a4a')); R(gx + 5, 133, 9, 1, cc('#5a6a40')); }
    if (posts !== false) { if (kind === 'mway') { R(0, 109, W, 2, cc('#c2c6cc')); R(0, 111, W, 1, cc('#8a8f98')); for (var p = 0; p < W + 40; p += 20) R(m(p, W + 40) - 20, 109, 2, 8, cc('#9a9fa8')); } else for (p = 0; p < W + 40; p += 60) { var px = m(p, W + 60) - 20; R(px, 110, 2, 7, cc('#e8e4d8')); R(px, 111, 2, 2, cc('#d8483a')); } }
  }
  function front(r, sc) { layer(r, 'front', sc, 2.6, H - 30, 0); if (E.weather === 'rain') return; }

  var CL = null;
  function clouds(t, sc) {
    if (!CL) { CL = []; var q = rng(977); [92, 58, 34, 108, 46, 24, 72, 40].forEach(function (w) {
      var S = new Strip(320, 44), n = Math.max(3, Math.round(w / 11)), cs = [S.c('#ffffff'), S.c('#eaf1f8'), S.c('#cfdcea'), S.c('#b2c3d8')];
      for (var i = 0; i < n; i++) { var u = i / (n - 1), r = (0.42 + Math.sin(u * 3.1416) * 0.58) * Math.min(15, w * 0.17) * (0.8 + q() * 0.4) + 1.5, cx = 6 + r + u * (w - r * 2), cy = 39 - r * 0.55 - Math.sin(u * 3.1416) * w * 0.05 - q() * 3;
        for (var y = -r; y <= r; y++) for (var x = -r; x <= r; x++) { var X = Math.round(cx + x), Y = Math.round(cy + y); if (x * x + y * y > r * r || Y > 39 || Y < 0) continue; var v = -y / r * 0.75 - x / r * 0.35 - (Y - 30) / 16 + (bay(X, Y) - 0.5) * 0.3, ci = v > 0.3 ? 0 : v > -0.25 ? 1 : v > -0.8 ? 2 : 3, old = S.d[Y * 320 + X]; if (!old || old > cs[ci]) S.s(X, Y, cs[ci]); } }
      CL.push({ S: S, w: w + 14 }); }); }
    var pl = E.place || 0;
    var many = E.weather === 'sun' ? 5 : 8, dark = E.weather === 'rain' ? 0.52 : 0.12;
    if (E.weather === 'rain') { var s0 = E.sky[0], s1 = E.sky[1]; for (var ly = 2; ly >= 0; ly--) { var kc = [0.72, 0.84, 0.95][ly], lc = [s0[0] * kc * 0.7 + s1[0] * 0.24, s0[1] * kc * 0.7 + s1[1] * 0.24, s0[2] * kc * 0.72 + s1[2] * 0.24, 1]; for (var a = 0; a < W; a += 2) { var ax = a + t * (0.004 + ly * 0.002) + sc * 0.03 + ly * 71 + pl * 37; R(a, 0, 2, 11 + ly * 9 + Math.abs(Math.sin(ax / 17)) * 7 + Math.abs(Math.sin(ax / 29 + 1)) * 6, lc); } } return; }
    for (var i = 0; i < many; i++) { var o = CL[(i + pl) % 8], span = W + 170, px = ((i * 101 + 30 + pl * 43 - t * (0.003 + i * 0.0006) - sc * (0.03 + (i % 2) * 0.03)) % span + span) % span - 120, py = -6 + (i * 17 + pl * 7) % 40; blitC(o.S, px, py, o.w, dark); }
  }
  function blitC(S, px, py, w, dark) { var c = [null, 1, 2, 3].map(function (i) { return i && mix(cc(S.pal[i]), E.sky[i === 1 && E.sun && E.sun[2] > 0.2 ? 2 : 1], i === 1 ? 0.22 + dark : 0.42 + dark); }); px = Math.round(px); for (var y = 0; y < 34; y++) for (var x = 0; x < w; x++) { var i = S.d[y * 320 + x]; if (i) put(px + x, py + y, c[i][0], c[i][1], c[i][2], 0.92); } }
  function rain(t, heavy) {
    var n = heavy ? 210 : 100, c = [205, 218, 232];
    for (var r = 0; r < n; r++) { var deep = r % 3, sp = 0.32 + deep * 0.13 + (heavy ? 0.25 : 0), h1 = Math.sin(r * 12.9898) * 43758.5453, h2 = Math.sin(r * 78.233) * 12543.123, y = ((h1 - Math.floor(h1)) * 160 + t * sp * (0.9 + r % 7 * 0.03)) % 160 - 5, x = (((h2 - Math.floor(h2)) * 340 - t * sp * 0.4 - E.scroll * 0.4) % (W + 20) + W + 20) % (W + 20), l = 3 + deep * 2 + (heavy ? 3 : 0); for (var i = 0; i < l; i++) put(Math.round(x + i * -0.35), Math.round(y + i) < H ? Math.round(y + i) : -1, c[0], c[1], c[2], 0.2 + deep * 0.16); }
    for (r = 0; r < (heavy ? 30 : 14); r++) { var ph = (t / 260 + r * 0.37) % 1, sx = (r * 73 + Math.floor(t / 260 + r * 0.37) * 41) % W, sy = RY + 4 + (r * 17) % 28; if (ph < 0.5) { R(sx - 1 - ph * 3, sy - ph * 4, 1, 1, '#dce8f4aa'); R(sx + 1 + ph * 3, sy - ph * 4, 1, 1, '#dce8f4aa'); } }
  }

  // ---- people. Skins, hair and clothes are shared by the small figures and the faces on the dashboard
  var LOOK = {
    jelly: { skin: '#f2c9a0', hair: '#221816', col: '#ff9f1c', style: 'short' }, nia: { skin: '#8a5a3c', hair: '#241814', col: '#e0563f', style: 'curly', extra: 'scarf' }, tom: { skin: '#f6d3b4', hair: '#c99a4a', col: '#3f7de0', style: 'mop', extra: 'specs' },
    mei: { skin: '#f4d0a8', hair: '#1c1416', col: '#9a5fd0', style: 'bob', extra: 'strap' }, priya: { skin: '#a86c42', hair: '#201410', col: '#e0a23f', style: 'long', extra: 'band' }, callum: { skin: '#f8d6bc', hair: '#c4501f', col: '#3fae6a', style: 'short', extra: 'beard' }, ted: { skin: '#eec4a0', hair: '#e8e4dc', col: '#7d8a99', style: 'cap', extra: 'tache' }
  };
  function sh(c, k) { c = col(c); return [c[0] * k, c[1] * k, c[2] * k, 1]; }
  function dog(x, y, o) {
    o = o || {}; var k = o.k || 1.25, b = cc('#2b2420'), w = cc('#f4efe6'), run = o.walk != null ? Math.sin(o.walk) : 0, d = o.dir < 0 ? -1 : 1, q = function (a, c, l, h, z) { R(d > 0 ? x + a * k : x - (a + l) * k, y + c * k, l * k, h * k, z); };
    q(-7, -9, 13, 5, b); q(-3, -5, 8, 2, w); q(4, -12, 4, 5, w); q(6, -14, 7, 5, b); q(9, -11, 5, 2, w); q(13, -11, 1, 1, '#111'); q(6, -16, 2, 3, b); q(10, -13, 1, 1, '#fff'); q(-5 + run * 2, -4, 2, 4, b); q(-1 - run * 2, -4, 2, 4, b); q(2 + run * 2, -4, 2, 4, w); q(5 - run * 2, -4, 2, 4, w); q(-11, Math.sin(E.now / 90) > 0 ? -12 : -9, 5, 2, b); q(-12, Math.sin(E.now / 90) > 0 ? -13 : -9, 2, 2, w);
    if (o.bark && Math.sin(E.now / 80) > 0) { q(16, -14, 3, 1, '#fff'); q(16, -11, 4, 1, '#fff'); }
  }
  // x: middle, feet: ground line. s keeps the old sizes: anything over 2 is a close-up
  function person(x, feet, o) {
    o = o || {}; var k = o.k || ((o.s || 1.6) > 2 ? 2 : 1.4), L0 = o.look || {}; x = Math.round(x); feet = Math.round(feet);
    if (o.dog) return dog(x, feet, { k: k, walk: o.walk, dir: o.dir });
    var m = k / 1.4, d = o.dir < 0 ? -1 : 1, top = cc(o.col || LOOK.jelly.col), dk = sh(top, 0.74), hi = sh(top, 1.16), skin = cc(o.skin || L0.skin || LOOK.jelly.skin), sd = sh(skin, 0.82), hair = cc(o.hair || LOOK.jelly.hair), hh1 = sh(hair, 1.5), leg = cc('#3a4a6a'), lk = cc('#28324a'), boot = cc('#4a3226'), sole = cc('#1d1c22'), w = o.walk != null ? Math.sin(o.walk) : 0, c = o.walk != null ? Math.cos(o.walk) : 0, y = 0, st = o.style, ex = o.extra || (o.beard ? 'beard' : '');
    if (o.walk != null) y = Math.abs(w) > 0.7 ? 1 : 0; else if (!o.sit) y = Math.sin(E.now / 700 + x) > 0.4 ? 1 : 0;
    // a is counted from the middle towards where they look, b up from the ground
    var q = function (a, b, ww, h, z) { var l = Math.round(d > 0 ? x + a * m : x - (a + ww) * m), r = Math.round(d > 0 ? x + (a + ww) * m : x - a * m), t = Math.round(feet + b * m); R(l, t, Math.max(1, r - l), Math.max(1, Math.round(feet + (b + h) * m) - t), z); };
    var u = function (a, b, ww, h, z) { q(a, b + y, ww, h, z); };
    if (!o.sit) [[-1, lk], [1, leg]].forEach(function (f) { var s = f[0] < 0 ? w : -w, a = f[0] < 0 ? -4 : 0, up = o.walk != null && (f[0] < 0 ? c : -c) > 0.2 ? 2 : 0, z = f[1]; if (o.walk == null && f[0] > 0) a = 1; q(a + Math.round(s * 2), -14, 4, 7, z); q(a + Math.round(s * 4), -8 - up, 4, 6, z); if (f[0] > 0) q(a + 3 + Math.round(s * 2), -13, 1, 5, sh(z, 1.2)); q(a + Math.round(s * 4), -3 - up, 5, 2, boot); q(a + Math.round(s * 4), -1 - up, 6, 1, sole); });
    else { q(-4, -12, 12, 4, leg); q(-4, -9, 9, 1, lk); q(5, -9, 4, 7, leg); q(5, -3, 5, 2, boot); q(5, -1, 6, 1, sole); }
    // jacket: a collar, a zip, a lit front and a hem
    u(-4, -27, 8, 1, top); u(-5, -26, 10, 14, top); u(-5, -26, 2, 14, dk); u(4, -25, 1, 11, hi); u(2, -26, 1, 12, dk); u(-5, -13, 10, 1, dk); u(3, -17, 1, 2, dk);
    u(-1, -29, 4, 3, sd); u(-1, -27, 5, 1, hi);
    // face
    u(-4, -38, 9, 9, skin); u(-3, -29, 7, 1, skin); u(-4, -38, 3, 9, sd); u(5, -34, 1, 2, skin); u(-2, -34, 2, 3, skin); u(-1, -33, 1, 1, sd); u(3, -35, 1, 2, '#1d1c22'); u(2, -37, 3, 1, hair); u(3, -31, 2, 1, sh(skin, 0.62)); u(1, -32, 1, 1, sh(skin, 0.92));
    // hair
    if (st !== 'cap') { u(-4, -42, 8, 1, hair); u(-5, -41, 10, 4, hair); u(-5, -38, 2, 6, hair); u(-3, -38, 2, 3, hair); u(4, -38, 1, 1, hair); u(-1, -41, 4, 1, hh1); u(-3, -40, 2, 1, hh1); }
    if (st === 'long') { u(-7, -39, 3, 17, hair); u(-5, -37, 2, 13, hair); u(-6, -36, 1, 10, hh1); } else if (st === 'bob') { u(-6, -40, 3, 10, hair); u(-4, -34, 2, 4, hair); u(3, -38, 3, 2, hair); u(-5, -38, 1, 5, hh1); }
    else if (st === 'curly') { u(-7, -41, 4, 10, hair); u(-6, -44, 10, 4, hair); u(3, -42, 3, 4, hair); u(-5, -32, 2, 2, hair); [[-5, -42], [-2, -43], [1, -42], [-6, -38], [-6, -35]].forEach(function (e) { u(e[0], e[1], 1, 1, hh1); }); } else if (st === 'mop') { u(-6, -42, 11, 3, hair); u(3, -39, 3, 2, hair); u(0, -43, 5, 1, hair); u(0, -42, 4, 1, hh1); }
    else if (st === 'cap') { u(-5, -36, 2, 5, hair); u(-4, -42, 8, 1, cc('#46566e')); u(-5, -41, 10, 4, cc('#37465c')); u(4, -38, 5, 1, cc('#22304a')); u(-5, -38, 10, 1, cc('#22304a')); }
    if (ex === 'beard') { u(-1, -31, 6, 3, hair); u(-3, -33, 2, 4, hair); u(1, -28, 4, 1, hair); u(3, -30, 2, 1, sh(skin, 0.6)); }
    else if (ex === 'tache') { u(2, -32, 4, 1, hair); u(-5, -24, 1, 1, dk); u(1, -26, 1, 5, cc('#ffffff')); u(1, -25, 1, 4, cc('#8a2430')); }
    else if (ex === 'scarf') { u(-4, -29, 8, 3, cc('#f0b83a')); u(-4, -27, 8, 1, cc('#c88a22')); u(-3, -26, 3, 6, cc('#f0b83a')); u(-3, -22, 3, 1, cc('#c88a22')); }
    else if (ex === 'specs') { u(2, -36, 4, 1, cc('#2a2c34')); u(2, -33, 4, 1, cc('#2a2c34')); u(-1, -35, 3, 1, cc('#2a2c34')); u(4, -35, 1, 1, '#dff2fa'); }
    else if (ex === 'strap') { u(-3, -26, 2, 2, cc('#3a2a22')); u(-1, -24, 2, 2, cc('#3a2a22')); u(1, -22, 5, 4, cc('#2a2c34')); u(1, -22, 5, 1, cc('#8a929e')); u(4, -21, 2, 2, cc('#9fd0e4')); }
    else if (ex === 'band') { u(-5, -39, 10, 2, cc('#d8405a')); u(-5, -39, 10, 1, cc('#f0708a')); u(-1, -31, 1, 1, cc('#ffd23f')); }
    // arms
    if (o.arm === 'up') { u(3, -36, 3, 13, dk); u(3, -37, 3, 1, hi); u(3, -40, 3, 3, skin); } else if (o.arm === 'wave') { var up = Math.sin(E.now / 110) > 0 ? 0 : 3; u(2, -26, 5, 4, dk); u(5, -31, 3, 8, dk); u(6 + (up ? 1 : 0), -35 + up / 3, 3, 5, dk); u(6 + (up ? 2 : 0), -36 + up / 3, 3, 1, hi); u(6 + (up ? 2 : 0), -39 + up / 3, 3, 3, skin); }
    else if (o.arm === 'fwd') { u(1, -24, 4, 4, dk); u(4, -23, 7, 3, dk); u(4, -23, 7, 1, top); u(11, -23, 1, 3, hi); u(12, -23, 3, 3, skin); }
    else if (o.arm === 'fiddle') { u(2, -24, 7, 3, dk); u(4, -29, 7, 4, '#8a4a22'); u(5, -29, 5, 1, '#b86a34'); u(11, -28, 6, 1, '#3a2418'); u(9, -26, 2, 2, skin); L(x + d * (3 + Math.sin(E.now / 90) * 4) * k, feet + (-23 + y) * k, x + d * (8 + Math.sin(E.now / 90) * 4) * k, feet + (-15 + y) * k, '#e8dcc0'); }
    else { var s2 = Math.round(w * 3); u(-1 + Math.round(w), -25, 3, 6, dk); u(-1 + s2, -20, 3, 5, dk); u(-1 + s2, -16, 3, 1, hi); u(-1 + s2, -15, 3, 3, skin); }
    if (o.eye) u(3, -35, 1, 2, skin);
  }
  function sheep(x, y, t, i, o) {
    o = o || {}; x = Math.round(x); y = Math.round(y); var z0 = 1.35, wk = o.walk ? Math.sin(t / 80 + i * 2) : 0, b = o.jump ? -Math.round(Math.abs(Math.sin(t / 120 + i)) * 5) : 0, d = o.dir < 0 ? -1 : 1, wool = cc('#f3efe4'), sd = cc('#cfc8b8'), dk = cc('#332f2e'), q = function (a, c, w, h, z) { var l = Math.round(d > 0 ? x + a * z0 : x - (a + w) * z0), r = Math.round(d > 0 ? x + (a + w) * z0 : x - a * z0), t0 = Math.round(y + (c + b) * z0); R(l, t0, Math.max(1, r - l), Math.max(1, Math.round(y + (c + b + h) * z0) - t0), z); };
    q(-6 + wk * 2, -4, 2, 5, dk); q(-2 - wk * 2, -4, 2, 5, dk); q(2 + wk * 2, -4, 2, 5, dk); q(5 - wk * 2, -4, 2, 5, dk);
    q(-8, -12, 16, 8, wool); q(-7, -14, 13, 2, wool); q(-9, -10, 1, 5, wool); q(-7, -5, 14, 2, sd); q(-5, -11, 2, 1, sd); q(0, -9, 2, 1, sd); q(3, -12, 2, 1, sd);
    var g2 = o.graze ? 4 : Math.sin(t / 500 + i) > 0.3 ? 1 : 0; q(7, -15 + g2, 6, 7, dk); q(6, -16 + g2, 5, 3, wool); q(6, -13 + g2, 2, 2, dk); q(11, -13 + g2, 1, 1, '#fff');
  }

  // ---- the light-blue Jazz and the other cars
  // paint jobs: the colour of the body
  var PAINT = { orange: '#ff9f3a', racing: '#2f7a4c', tartan: '#b8373e', pie: '#f0dfae', stars: '#39407e' };
  // the cars to choose from. All share the wheels and the nose. Where the parts go is set car by car:
  // load: from where to where a roof load may reach; bar: the feet it stands on; fr: the front edge of the roof; rad, cb: the feet of the radar and the aerial (own: a place of its own, clear of the roof)
  // scoop, ral: the turbo's scoop and the rally lights on the bonnet; ad: the pie shop's sign, x y and size; num: the racing number, x y and radius
  var CARS = {
    // a Honda Jazz: two boxes, a short nose, one line from the bonnet to the roof, and a tail that drops straight down
    jazz: { col: null, size: 0.94, hatch: 1, driver: 37.6, seats: [22.6, 14, 31], hy: 0.4, load: [7, 36], bar: [12, 30], fr: 33.4, rad: 8, scoop: [52.4, 56.2], ral: [58, 62], ad: [21.4, 11.2, 0.62], num: [37, 14.8, 4], cb: [-0.4, 18.6], cam: [38.4, 2.8], mirror: [45.2, 7], door: [29, 0, 16, 21], glint: [[13, 2, 6], [35, 1.6, 6]],
      body: [0, 23, 0, 13, 1, 9, 4, 1.6, 6.4, -0.4, 17, -1.4, 31, -1.4, 38.6, -0.2, 51.6, 9, 62, 11.6, 65.6, 14.6, 66, 23], hi: [[9, -1.1, 26], [3, 10, 50]], win: [[7.4, 9, 9.4, 2.6, 16, 1.2, 26.4, 0.8, 26.4, 9.2], [28.6, 0.8, 34, 0.8, 38, 2, 43, 5.4, 43, 9.2, 28.6, 9.2], [44.4, 6.4, 48.6, 9.2, 44.4, 9.2]], post: [[26.4, 0.6, 2.2, 8.8]], seam: [[27, 10, 1, 11], [51, 10.4, 1, 5], [21, 12, 4, 1], [40, 12, 4, 1]] },
    saloon: { col: '#3b4052', driver: 43, seats: [28, 21, 36], hy: 1, load: [18, 46], bar: [27.4, 39.4], fr: 41, rad: 4, own: 1, scoop: [53.6, 57.6], ral: [59, 62.8], ad: [21.4, 11.4, 0.62], num: [41, 15, 4], cb: [9, 9.4], cam: [43.4, 3.6], mirror: [50, 8], door: [34, 1, 14, 20], glint: [[25, 3, 6], [38, 3, 6]],
      body: [0, 23, 0, 12, 2, 10, 13, 9, 22, 1, 26, 0, 41, 0, 45, 2, 53, 10, 64, 12, 66, 15, 66, 23], hi: [[24, 0, 19], [2, 10, 54]], win: [[15, 10, 23, 2, 32, 2, 32, 10], [34, 2, 41, 2, 44, 3, 51, 10, 34, 10]], post: [[32, 1, 2, 10]], seam: [[33, 11, 1, 10], [15, 11, 1, 7], [27, 13, 4, 1], [45, 13, 4, 1]], trim: '#d5d9e2' },
    mpv: { col: '#7dbd9a', driver: 47, seats: [29, 38, 22, 13, 7], hy: -1, load: [10, 46], bar: [15, 41], fr: 45.6, rad: 9, scoop: [58, 61], ral: [62.6, 65.8], ad: [21.4, 11.2, 0.62], num: [42.6, 14.8, 4], cb: [-0.4, 18.6], cam: [48.2, -0.6], mirror: [56, 7], door: [35, -4, 16, 25], glint: [[8, -1, 8], [22, -1, 8], [43, -1, 8]],
      body: [0, 23, 0, 6, 3, -3, 8, -5, 46, -5, 51, -3, 60, 9, 65, 12, 66, 16, 66, 23], hi: [[8, -5, 39], [1, 10, 58]], win: [[3, 9, 5, -2, 17, -2, 17, 9], [19, -2, 33, -2, 33, 9, 19, 9], [35, -2, 47, -2, 50, 0, 57, 9, 35, 9]], post: [[17, -2, 2, 12], [33, -2, 2, 12]], seam: [[34, 10, 1, 11], [18, 10, 1, 11], [28, 12, 4, 1], [48, 12, 4, 1]] },
    truck: { col: '#e2ad3c', driver: 49, seats: [41], hy: -1, load: [2, 30], bar: [5, 27], fr: 47.6, rad: 2, scoop: [56.8, 59.8], ral: [61, 64.6], ad: [3.4, -4.4, 1.36], num: [43.4, 14.2, 4], cb: [-1, 19], cam: [48, 0.2], mirror: [55, 7], door: [36, -3, 15, 24], glint: [[39, 0, 7], [47, 0, 7]], band: 34,
      body: [34, 23, 34, -2, 36, -4, 49, -4, 52, -2, 57, 8, 64, 10, 66, 14, 66, 23], hi: [[36, -4, 14], [35, 10, 26]], win: [[37, 8, 37, -1, 48, -1, 50, 0, 54, 8]], post: [], seam: [[36, 9, 1, 12], [51, 10, 1, 10], [46, 11, 4, 1]], crate: [-2, -7, 35, 26] },
    sports: { col: '#dd3b34', driver: 39, seats: [28], hy: 1, load: [16, 43], bar: [28, 37], fr: 38, rad: 12, own: 1, scoop: [51.6, 55.6], ral: [57, 61], ad: [21.4, 12, 0.6], num: [39.2, 15.4, 3.8], cb: [15.4, 8.4], cam: [41, 5], mirror: [47, 9], door: [32, 3, 14, 18], glint: [[24, 5, 5], [36, 5, 5]],
      body: [0, 23, 0, 13, 3, 11, 11, 10, 24, 3, 28, 2, 38, 2, 42, 3, 51, 11, 61, 13, 66, 17, 66, 23], hi: [[26, 2, 14], [3, 11, 50]], win: [[15, 10, 25, 4, 31, 4, 31, 10], [33, 4, 39, 4, 42, 5, 48, 10, 33, 10]], post: [[31, 3, 2, 8]], seam: [[32, 11, 1, 10], [46, 12, 1, 7], [27, 13, 4, 1]], wing: 1 }
  };
  // a still part of the picture, painted once and kept until its key changes (the last few are remembered)
  var KEPT = {}, KEYS = [];
  function keep(key, draw, dx) {
    var k = KEPT[key], i;
    if (!k) {
      var real = D, a = g.globalAlpha, m = new Uint8ClampedArray(D.length), M0 = M, W0 = WORDS; M = new Uint16Array(W * FH); WORDS = []; for (i = 0; i < m.length; i += 4) { m[i] = 255; m[i + 1] = 0; m[i + 2] = 253; }
      g.globalAlpha = 1; D = m; var ws = [];
      try { draw(); WORDS.forEach(function (o, n) { var f = new Uint8Array(o.w * o.h), any = 0; for (var y = 0; y < o.h; y++) for (var x = 0; x < o.w; x++) if (shows(o, n + 1, x, y)) f[y * o.w + x] = any = 1; if (any) ws.push([o, f]); }); } finally { D = real; g.globalAlpha = a; M = M0; WORDS = W0; }
      var at = []; for (i = 0; i < m.length; i += 4) if (m[i] !== 255 || m[i + 1] !== 0 || m[i + 2] !== 253) at.push(i);
      var px = new Uint8Array(at.length * 3); for (i = 0; i < at.length; i++) { px[i * 3] = m[at[i]]; px[i * 3 + 1] = m[at[i] + 1]; px[i * 3 + 2] = m[at[i] + 2]; }
      k = KEPT[key] = { at: new Uint32Array(at), px: px, ws: ws }; KEYS.push(key); if (KEYS.length > 40) delete KEPT[KEYS.shift()];
    }
    var q = k.px; dx = Math.round(dx || 0);
    for (i = 0; i < k.at.length; i++) { var j = k.at[i]; if (dx) { var X = (j >> 2) % W + dx; if (X < 0 || X >= W) continue; j += dx * 4; } D[j] = q[i * 3]; D[j + 1] = q[i * 3 + 1]; D[j + 2] = q[i * 3 + 2]; M[j >> 2] = 0; }
    k.ws.forEach(function (w) { var o = {}; for (var n in w[0]) o[n] = w[0][n]; o.x += dx; o.under = {}; word(o, w[1]); });
  }
  // puts back what was there before, everywhere outside the shape
  function stencil(was, draw) {
    var real = D, m = new Uint8ClampedArray(D.length), a = g.globalAlpha, M0 = M; g.globalAlpha = 1; D = m; M = new Uint16Array(W * FH); mute++; draw(); mute--; M = M0; D = real; g.globalAlpha = a;
    for (var i = 0; i < m.length; i += 4) if (!m[i]) { D[i] = was[i]; D[i + 1] = was[i + 1]; D[i + 2] = was[i + 2]; }
  }
  // corners of a shape, rounded off by up to r
  function soft(p, r) {
    var o = [], n = p.length / 2;
    for (var i = 0; i < n; i++) {
      var a = [p[((i + n - 1) % n) * 2], p[((i + n - 1) % n) * 2 + 1]], b = [p[i * 2], p[i * 2 + 1]], c = [p[((i + 1) % n) * 2], p[((i + 1) % n) * 2 + 1]];
      var la = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, lc = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1, ka = Math.min(r, la / 2) / la, kc = Math.min(r, lc / 2) / lc, s = [lerp(b[0], a[0], ka), lerp(b[1], a[1], ka)], e = [lerp(b[0], c[0], kc), lerp(b[1], c[1], kc)];
      for (var k = 0; k <= 4; k++) { var t = k / 4, u = 1 - t; o.push(u * u * s[0] + 2 * u * t * b[0] + t * t * e[0], u * u * s[1] + 2 * u * t * b[1] + t * t * e[1]); }
    }
    return o;
  }
  // Every car is drawn in its own units (66 long, ground at 28.5) and put on the pixels at o.k pixels a unit, so a bigger car is a finer one.
  // x/y is where the old 66 x 28 drawing had its top left: the car grows out of the middle of that, a little nearer to you
  var CARK = 1.5, NEAR = 5;
  // the height of the roofline above a point of the car: whatever sits on the car stands on this
  function topAt(V, u) {
    var p = V.body, n = p.length, t = 23; if (V.crate && u < V.crate[0] + V.crate[2]) return V.crate[1];
    for (var i = 0; i < n; i += 2) { var a = p[i], b = p[(i + 2) % n], c = p[i + 1], d = p[(i + 3) % n]; if (a !== b && u >= Math.min(a, b) && u <= Math.max(a, b)) t = Math.min(t, c + (d - c) * (u - a) / (b - a)); }
    return t;
  }
  // how the roof is packed, from the bars up: solar panel, surfboard, then the box, the bikes or the tent
  function pack(V, f) {
    var a = V.load[0], b = V.load[1], big = f.box || f.rack || f.tent, any = big || f.surf || f.solar;
    if (!V.crate && f.speaker) { b = Math.min(b, V.fr - 3); a = Math.min(a, b - 25); } else if (!V.crate && f.amber && !big) b = Math.min(b, V.fr - 4.6);
    if (f.radar && !V.own && !(f.box || f.tent)) a = Math.max(a, V.rad + 3.4);
    var b0 = V.bar[0], b1 = Math.min(V.bar[1], b - 2), y0 = Math.min(topAt(V, b0), topAt(V, b1)) - 1.5, y1 = y0 - (f.solar ? 1.4 : 0), y2 = y1 - (f.surf ? 2.7 : 0), k = Math.min(1, (b - a) / 31), top = y2 - (f.tent ? 12 : f.box ? 6.4 : f.rack ? 0.8 + 14.6 * k : 0);
    return { any: any, a: a, b: b, b0: b0, b1: b1, y0: y0, y1: y1, y2: y2, k: k, top: any ? top : topAt(V, (b0 + b1) / 2) };
  }
  // the highest point of a car with all its parts on, the aerial apart
  function tall(ride, fit) {
    var V = CARS[ride] || CARS.jazz, f = {}; (fit || []).forEach(function (k) { f[k] = 1; }); var p = pack(V, f), t = Math.min(p.top, topAt(V, V.fr));
    if (f.speaker) t = Math.min(t, topAt(V, V.fr) - 9); if (f.radar) t = Math.min(t, p.top - 4.4); if (f.amber) t = Math.min(t, p.top - 3); if (f.exhaust && V.crate) t = Math.min(t, -11); return t - (f.lift ? 3 : 0);
  }
  function carAt(x, y, u, v, k, near) { k = k || CARK; return [x + 33 + (u - 33) * k, y + 28.5 + (near == null ? NEAR : near) + (v - 28.5) * k]; }
  function jazz(px0, py0, o, heads) {
    var V = CARS[o.ride] || CARS.jazz, K = (o.k || CARK) * (V.size || 1), x = 0, y = 0, org = carAt(Math.round(px0), Math.round(py0), 0, 0, K, o.lift ? 0 : NEAR), ox = Math.round(org[0]), oy = Math.round(org[1]), night = E.night;
    // the shorthands again, in the car's units and to the nearest pixel
    var R = function (x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }, dots = function (x, y, w, h, c, k) { var a = g.X(x, y), b = g.X(x + w, y + h); dots0(a[0], a[1], Math.round(b[0] - a[0]), Math.max(1, Math.round(b[1] - a[1])), c, k); };
    var S = function (p, r, c) { P(soft(p, r), c); }, T = function (x1, y1, x2, y2, c, w) { L(x1, y1, x2, y2, c, w || 0.5); }, A = function (cx, cy, r, a, b, c, w) { g.strokeStyle = c; g.lineWidth = w || 0.5; g.beginPath(); g.arc(cx, cy, r, a, b); g.stroke(); };
    var G = function (y0, y1, a, b) { var f = g.createLinearGradient(0, g.X(0, y0)[1], 0, g.X(0, y1)[1]); f.addColorStop(0, a); f.addColorStop(1, b); return f; };
    var path = function (p) { g.moveTo(p[0], p[1]); for (var i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); }, at = function (p) { return p.map(function (v, i) { return v + (i % 2 ? y : x); }); }, box = function (q, c) { R(x + q[0], y + q[1], q[2], q[3], c); };
    var f = {}; (o.fit || []).forEach(function (k) { f[k] = 1; });
    g.save(); g.translate(ox, oy); g.scale(K, K); if (o.tilt) { g.translate(32, 26); g.rotate(o.tilt); g.translate(-32, -26); }
    var pt = function (h) { var a = cc(h), k = (E.tint[0] + E.tint[1] + E.tint[2]) / 3; h = col(h); return [lerp(h[0] * k, a[0], 0.4), lerp(h[1] * k, a[1], 0.4), lerp(h[2] * k, a[2], 0.4), 1]; }, pc = PAINT[f.orange ? 'orange' : f.racing ? 'racing' : f.tartan ? 'tartan' : f.stars ? 'stars' : f.pie ? 'pie' : ''], own = pc; pc = pc || V.col; var b = pt(pc || '#9fcbe8'), hi = pt(pc ? mix(col(pc), [255, 255, 255], 0.45) : '#d8edf8'), md = mix(b, hi, 0.35), lo = pt(pc ? sh(pc, 0.8) : '#78a8cc'), dk = pt(pc ? sh(pc, 0.58) : '#5580a6'), tr = cc('#23262e'), t2 = cc('#383c47'), chr = cc('#dfe4ea');
    md[3] = 1; var sun = E.sun && !night ? E.sun[2] : 0, len = 4 + sun * 30; // the shadow stretches when the sun is low
    if (!o.lift) { var sl = E.sun && E.sun[0] > px0 + 32 ? -len : len; [[1, 0.3], [0.94, 0.35], [0.86, 0.45]].forEach(function (q) { g.globalAlpha = q[1]; g.fillStyle = '#0d0e15'; g.beginPath(); g.ellipse(33 + sl / 2, 28.2, (33 + len / 2) * q[0], 2.5 * q[0], 0, 0, 7); g.fill(); }); g.globalAlpha = 1; }
    if (f.glow) { [[0.98, 0.22], [0.86, 0.3], [0.7, 0.4]].forEach(function (q) { g.globalAlpha = q[1] * (night ? 1.3 : 1); g.fillStyle = '#c06bff'; g.beginPath(); g.ellipse(33, 28.2, 36 * q[0], 3.6 * q[0], 0, 0, 7); g.fill(); }); g.globalAlpha = 1; R(20, 25.4, 25, 0.8, '#e6b8ff'); }
    y += f.lift ? -3 : f.springs ? 1 : 0; // the body moves, the wheels stay on the road
    if (f.lift) [13, 52].forEach(function (u) { R(u - 2, y + 19, 4, 7, tr); for (var n = 0; n < 4; n++) T(u - 2, y + 20.5 + n * 1.2, u + 2, y + 20 + n * 1.2, '#e0453c', 0.4); });
    var tp = function (u) { return y + topAt(V, u); }, pk = pack(V, f), pa = pk.a, pb = pk.b, pm = (pa + pb) / 2, q;
    if (f.cb) { var cbx = V.cb[0], cby = y + V.cb[1], ch = Math.min(cby - 20, y - 12); L(cbx, cby, cbx - 5, ch, tr, 0.6); C(cbx - 5, ch - 0.6, 1, '#ff5a48'); T(cbx, cby, cbx - 0.9, cby - 3.6, cc('#c2c8d2'), 1); R(cbx - 1.2, cby - 0.8, 2.4, 1.8, t2); }
    if (pk.any) {
      var ry0 = y + pk.y0, ry1 = y + pk.y1, ry2 = y + pk.y2; // feet and a rail, then one thing on the other
      [pk.b0, pk.b1].forEach(function (u) { P([u - 1.3, tp(u - 1.3) + 0.5, u - 0.7, ry0, u + 0.7, ry0, u + 1.3, tp(u + 1.3) + 0.5], tr); }); R(Math.max(pa + 1, pk.b0 - 3), ry0, Math.min(pb - 1, pk.b1 + 3) - Math.max(pa + 1, pk.b0 - 3), 0.8, t2);
      if (f.solar) {
        R(pa + 1, ry1 - 0.3, pb - pa - 2, 1.7, cc('#24407a')); for (q = pa + 3; q < pb - 1; q += 3) R(q, ry1 - 0.3, 0.5, 1.7, cc('#8fb4e8')); R(pa + 1, ry1 - 0.4, pb - pa - 2, 0.5, cc('#9cc0f0'));
      }
      if (f.surf) { var sa = pa - 1.6, sb = pb + 2.6, sy = ry1; S([sa, sy - 1.6, sa + 3, sy - 2.5, sb - 7, sy - 2.6, sb, sy - 1.9, sb - 7, sy, sa + 3, sy], 1, G(sy - 2.6, sy, cc('#fffdf6'), cc('#e6d6a8'))); R(lerp(sa, sb, 0.28), sy - 2.4, (sb - sa) * 0.22, 2.2, cc('#ff7a5a')); R(lerp(sa, sb, 0.6), sy - 2.4, 2.6, 2.2, cc('#4cc9f0')); if (!(f.box || f.tent)) P([sa + 1.6, sy - 2, sa + 1.2, sy - 4.8, sa + 5, sy - 2.2], cc('#ff7a5a')); [pk.b0, pk.b1].forEach(function (u) { R(u - 0.4, sy - 2.6, 0.8, 2.7, tr); }); }
      if (f.box) { S([pa, ry2, pa, ry2 - 4, pa + 3, ry2 - 6.4, pb - 6, ry2 - 6.4, pb, ry2 - 3, pb, ry2], 1.6, G(ry2 - 6.4, ry2, cc('#6a7180'), cc('#2f343f'))); T(pa + 0.5, ry2 - 2.4, pb - 0.4, ry2 - 2.4, cc('#1f232b')); T(pa + 3, ry2 - 6, pb - 6.4, ry2 - 6, cc('#8d95a4'), 0.4); R(pm - 1.2, ry2 - 2.9, 2.4, 1.2, chr); }
      if (f.rack) {
        var bk = pk.k, by = ry2 - 0.8, BX = function (u) { return pm + (u - 33.5) * bk; }, BY = function (v) { return by - (v - 3.4) * bk; };
        R(pa, by, pb - pa, 0.8, tr); [26, 41].forEach(function (w) { A(BX(w), BY(7.6), 4.2 * bk, 0, 7, tr, 0.8); A(BX(w), BY(7.6), 3.6 * bk, 0, 7, cc('#d8d4c8'), 0.4); for (var n = 0; n < 4; n++) T(BX(w - Math.cos(n * 0.785) * 3.6), BY(7.6 + Math.sin(n * 0.785) * 3.6), BX(w + Math.cos(n * 0.785) * 3.6), BY(7.6 - Math.sin(n * 0.785) * 3.6), cc('#a8a49a'), 0.3); });
        [[26, 7.6, 31, 13], [31, 13, 39, 13], [41, 7.6, 38, 15], [26, 7.6, 33.6, 7.6], [33.6, 7.6, 39, 13], [33.6, 7.6, 30.4, 14.6]].forEach(function (l) { L(BX(l[0]), BY(l[1]), BX(l[2]), BY(l[3]), cc('#e0453c'), 0.8); }); R(BX(28.6), BY(15.4), 4 * bk, 1, tr); T(BX(37), BY(15.4), BX(40.4), BY(15), tr, 0.7); C(BX(33.6), BY(7.6), 1.1 * bk, tr);
        T(BX(33.6), by, BX(33.6), BY(12.6), t2, 0.6); // the arm that holds the bike
      }
      if (f.tent) { var ta = pa - 1, tb = pb + 1, tl0 = pm - (tb - ta) * 0.2, tl1 = pm + (tb - ta) * 0.2, td = pm - 1, th = ry2 - 1.4; R(ta, th, tb - ta, 1.4, cc('#6a4a30')); P([ta + 0.8, th, tl0, ry2 - 12, tl1, ry2 - 12, tb - 0.8, th], G(ry2 - 12, th, cc('#f0ae5c'), cc('#c8742a'))); P([tl1, ry2 - 12, tb - 0.8, th, tl1 + 1.6, th], cc('#b0641f')); P([td - 4, th, td, ry2 - 9.6, td + 4, th], night ? '#ffd98a' : cc('#6a4018')); T(td, ry2 - 9.6, td, th, night ? '#c8843a' : cc('#3f2610')); R(tl0 - 0.6, ry2 - 12.4, tl1 - tl0 + 1.2, 1, cc('#ffd08a')); }
    }
    if (f.speaker) { // on a post at the front edge of the roof, pointing down the road
      var hu = V.fr - 0.8, hv = tp(hu), hc = hv - 5; P([hu - 1.6, tp(hu - 1.6) + 0.5, hu - 0.6, hv - 4, hu + 0.6, hv - 4, hu + 1.6, tp(hu + 1.6) + 0.5], tr);
      P([hu + 1, hc - 1.2, hu + 7.4, hc - 3.8, hu + 7.4, hc + 3.4, hu + 1, hc + 1], G(hc - 4, hc + 3.6, cc('#e2e6ee'), cc('#9aa2b0'))); S([hu - 2.4, hc - 1.7, hu + 1.4, hc - 1.7, hu + 1.4, hc + 1.5, hu - 2.4, hc + 1.5], 0.8, cc('#8a919c')); R(hu + 7.2, hc - 4.2, 0.9, 8, cc('#5a606e'));
    }
    if (V.wing) { S([-2, y + 5.4, 8.4, y + 6.6, 8.4, y + 8, -2, y + 7.4], 0.6, G(y + 5.4, y + 8, b, dk)); R(1.6, y + 7.6, 1.2, 3.4, tr); R(5.6, y + 7.8, 1.2, 3, tr); R(-2.2, y + 4.8, 0.9, 3.4, dk); }
    if (V.crate) {
      var cr = V.crate, cb = own ? b : pt('#f2eddf'), cl = own ? lo : pt('#d5ccb4'), cw = own ? hi : pt('#ffffff'), cx = cr[0], cy = y + cr[1]; R(0, y + 18, 36, 4.6, tr); R(18, y + 19, 12, 4, t2); T(18, y + 19, 30, y + 19, cc('#6a707e')); // chassis and side bars
      R(cx, cy, cr[2], cr[3], G(cy, cy + cr[3], cb, mix(cb, cl, 0.5).concat(1))); for (var c0 = 3; c0 < 33; c0 += 3) { T(cx + c0, cy + 2, cx + c0, cy + cr[3] - 2.6, cl, 0.4); T(cx + c0 + 0.6, cy + 2, cx + c0 + 0.6, cy + cr[3] - 2.6, cw, 0.3); }
      R(cx, cy, cr[2], 1.3, cw); R(cx, cy + 1.3, cr[2], 0.5, cl); R(cx, cy + cr[3] - 2, cr[2], 2, cl); R(cx, cy + cr[3] - 0.7, cr[2], 0.7, own ? dk : pt('#a89f86')); R(cx, cy, 1, cr[3], cl); R(cx + cr[2] - 1, cy, 1, cr[3], cl); [4, 16, 28].forEach(function (u) { R(cx + u, cy + cr[3] - 1.6, 1.8, 0.8, '#ffb020'); });
    }
    // inside first: seats, wheel and everyone on board; the body goes over it with holes for the windows
    var gl0 = night ? '#121b28' : '#1d2b39', gl1 = night ? '#26364a' : '#4b6579', hy0 = y + 3 + V.hy;
    V.win.forEach(function (w) { P(at(w), o.fog ? '#c9d6e0' : G(y - 2, y + 10, gl0, gl1)); });
    if (!o.fog) {
      V.seats.concat(V.driver).forEach(function (u) { S([u - 4.6, hy0 + 9, u - 4.2, hy0 + 4.4, u - 1.6, hy0 + 4.4, u - 0.6, hy0 + 9], 0.9, f.bucket ? night ? '#5a1a20' : '#b8303a' : night ? '#0e141d' : '#2a303c'); S([u - 4.4, hy0 + 1.6, u - 2.4, hy0 + 1.6, u - 2, hy0 + 4, u - 4.2, hy0 + 4], 0.7, f.bucket ? night ? '#6a2028' : '#d0454c' : night ? '#141b26' : '#39404e'); if (f.seats) R(u - 4.4, hy0 + 5, 0.8, 4, '#ff9a3a'); });
      T(V.driver + 5.6, hy0 + 3.8, V.driver + 4.2, hy0 + 7.6, '#0c0f15', 0.7);
      (heads || []).forEach(function (h) { head(h, x + h.x + 0.4, hy0 + (h.up || 0) * 0.8, S, R, T, C); });
      V.glint.forEach(function (w) { P([w[0] + 2.6, y + w[1], w[0] + 4.6, y + w[1], w[0] + 1.6, y + w[1] + w[2], w[0] - 0.4, y + w[1] + w[2]], '#ffffff26'); P([w[0] + 5.4, y + w[1], w[0] + 6.1, y + w[1], w[0] + 3.1, y + w[1] + w[2], w[0] + 2.4, y + w[1] + w[2]], '#ffffff1c'); });
    } else V.win.forEach(function (w) { dots(w[2] + 1, y + w[3] + 1, 10, 5, '#ffffff', 0.4); });
    var was0 = f.curtain && new Uint8ClampedArray(D);
    if (f.curtain) V.win.forEach(function (w) { // hung inside, and cut by the glass below
      var us = w.filter(function (v, i) { return i % 2 === 0; }), vs = w.filter(function (v, i) { return i % 2; }), l = Math.min.apply(0, us), m = Math.max.apply(0, us), t = Math.min.apply(0, vs), e = Math.max.apply(0, vs); if (m - l < 8) return;
      (V.driver > l && V.driver < m ? [[l, 2.4]] : [[l, Math.min(5, (m - l) * 0.34)], [m - 2.8, 2.8]]).forEach(function (c) { R(c[0], y + t - 0.5, c[1], e - t + 1, '#5a3a6a'); for (var n = 0.8; n < c[1]; n += 1.4) T(c[0] + n, y + t - 0.5, c[0] + n, y + e, '#7d5590', 0.4); });
      R(l, y + t, m - l, 0.6, '#3a2648');
    });
    if (was0) stencil(was0, function () { V.win.forEach(function (w) { P(at(w), '#ffffff'); }); });
    if (f.satnav && !o.fog) { R(V.driver + 5.4, hy0 + 3.6, 2.6, 2.2, '#0c0f15'); R(V.driver + 5.8, hy0 + 4, 1.8, 1.3, '#6be0ff'); }
    if (f.dashcam) { R(V.cam[0], y + V.cam[1], 2.4, 1.7, '#0c0f15'); R(V.cam[0] + 1.3, y + V.cam[1] + 0.4, 0.9, 0.9, Math.floor(E.now / 700) % 2 ? '#ff3b4a' : '#5a606e'); }
    var b0 = V.band || 0, bot = 23, trim = V.trim ? pt(V.trim) : null;
    var shape = function (c) { g.fillStyle = c; g.beginPath(); path(soft(at(V.body), 2.2)); V.win.forEach(function (w) { path(soft(at(w), 1)); }); g.fill(); }, wrap = f.racing || f.rainbow || f.tartan || f.pie || f.stars, was = wrap && new Uint8ClampedArray(D);
    shape(G(y - 2, y + 21, md, lo));
    if (wrap) { paint(); stencil(was, function () { shape('#ffffff'); if (V.crate) R(V.crate[0], y + V.crate[1], V.crate[2], V.crate[3], '#ffffff'); }); }
    V.win.forEach(function (w) { g.strokeStyle = trim || tr; g.lineWidth = 0.5; g.beginPath(); path(soft(at(w), 1)); g.stroke(); });
    V.hi.forEach(function (h) { R(h[0], y + h[1], h[2], 0.6, hi); });
    // lower body: crease, sill, bumpers
    T(b0 + 2, y + 14.6, 58, y + 14.6, lo, 0.6); T(b0 + 2, y + 15.4, 58, y + 15.4, md, 0.5); R(b0 + 0.6, y + 17.6, 65 - b0, 2.6, lo); R(b0 + 0.4, y + 20, 65.4 - b0, bot - 20, dk); R(20, y + 21, 25, 2, tr); T(20, y + 20.6, 45, y + 20.6, t2);
    S([58.6, y + 18, 66.6, y + 17, 66.8, y + 21.4, 65, y + 23, 58.6, y + 23], 1, t2); T(60, y + 19.4, 66.4, y + 19.2, tr, 0.7); R(62.6, y + 20.4, 1.8, 1.2, on0() ? '#fff3b0' : cc('#c8ccd4'));
    if (!V.crate) { S([-0.8, y + 18, 7, y + 18.4, 7, y + 23, 1, y + 23, -0.8, y + 21.4], 1, t2); T(0, y + 19.8, 6.4, y + 19.8, tr, 0.6); R(-0.6, y + 14.4, 0.8, 2.8, cc('#f0c93a')); }
    if (trim) { T(2, y + 11.6, 58, y + 11.6, trim, 0.6); R(20, y + 19.8, 25, 0.7, trim); R(-0.6, y + 18, 7, 0.6, trim); R(59, y + 17.8, 7.4, 0.6, trim); }
    if (f.hybrid) { var hb = V.crate ? 37.6 : 9; S([hb, y + 11.4, hb + 3.8, y + 11.4, hb + 3.8, y + 13.6, hb, y + 13.6], 0.6, '#1f8a55'); R(hb + 0.7, y + 12.1, 2.4, 0.8, '#a8ffcb'); R(21.4, y + 18.6, 22, 0.7, '#5aff9a'); }
    if (V.hatch) { // the door at the back: its edge, a little spoiler over it, the crease along the side
      T(6, y + 0.8, 3.2, y + 10, lo, 0.5); T(3.2, y + 10, 3.2, y + 17.6, lo, 0.5); T(10, y + 13, 56, y + 11.4, hi, 0.4); S([2, y + 0.2, 9.4, y - 1.4, 9.4, y, 2.8, y + 1.4], 0.5, dk);
    }
    // wheel arches, doors, handles, filler cap
    [13, 52].forEach(function (u) { g.fillStyle = tr; g.beginPath(); g.arc(u, y + 22.6, 7.7, Math.PI, Math.PI * 2); g.closePath(); g.fill(); A(u, y + 22.6, 8, Math.PI, Math.PI * 2, V.crate && u < 20 ? t2 : lo, 0.6); });
    V.post.forEach(function (w) { R(w[0] + 0.4, y + w[1], w[2] - 0.8, w[3], tr); }); V.seam.forEach(function (w) { if (w[2] > w[3]) { R(w[0], y + w[1], w[2], 1, dk); R(w[0], y + w[1], w[2], 0.5, trim || hi); } else { T(w[0] + 0.4, y + w[1], w[0] + 0.4, y + w[1] + w[3], dk); T(w[0] + 1, y + w[1], w[0] + 1, y + w[1] + w[3], md, 0.3); } });
    if (!V.crate) { S([4.4, y + 11.8, 7.2, y + 11.8, 7.2, y + 14.2, 4.4, y + 14.2], 0.6, lo); }
    var mx = V.mirror[0], my = y + V.mirror[1]; S([mx - 0.4, my - 0.2, mx + 2.8, my, mx + 3, my + 2.4, mx, my + 2.8], 0.9, G(my, my + 3, hi, lo)); R(mx + 0.4, my + 2.6, 2, 0.6, tr);
    if (f.fairy) for (var q2 = 0, fa = V.crate ? -1 : V.load[0], fb = 65; q2 <= 18; q2++) { var fu = lerp(fa, fb, q2 / 18), lit = (q2 + Math.floor(E.now / 400)) % 3; C(fu, tp(fu) + 1.3 + (q2 % 2) * 0.8, 0.7, lit ? ['#ffd166', '#ff6b8a', '#6be0ff'][q2 % 3] : '#5a5a5a'); } // along the edge of the roof and down the bonnet
    if (f.turbo) { var s0 = V.scoop[0], s1 = V.scoop[1], sv0 = tp(s0), sv1 = tp(s1); S([s0 - 0.6, sv0 + 0.8, s0 + 1, Math.min(sv0, sv1) - 1.2, s1, sv1 - 2, s1 + 0.2, sv1 + 0.8], 0.6, G(sv0 - 2, sv1 + 1, md, dk)); R(s1 - 0.6, sv1 - 1.6, 1, 1.9, '#1b1c21'); }
    if (f.filter) for (var q3 = 0; q3 < 3; q3++) { var vx = V.door[0] + V.door[2] + 0.6 + q3 * 1.3; T(vx, y + 11.8, vx + 0.8, y + 13.8, '#14161c', 0.7); }
    if (f.tank) { S([24, y + 22, 41, y + 22, 40, y + 25.4, 25, y + 25.4], 1, G(y + 22, y + 25.4, cc('#8a919c'), cc('#4a505c'))); R(28, y + 22, 1, 3.4, tr); R(36, y + 22, 1, 3.4, tr); }
    if (f.shocks) [13, 52].forEach(function (u) { for (var n = 0; n < (f.lift ? 4 : 2); n++) T(u - 2.4, y + 16 + n * 1.1, u + 2.4, y + 15.5 + n * 1.1, '#ffd23f', 0.6); });
    if (f.radar) { var rb = (f.box || f.tent) && !V.own, ru = rb ? pm - 3 : V.rad, rv = rb ? y + pk.top : tp(ru), rh = f.rack || f.box || f.tent ? 4 : 5, ra = Math.cos(o.off && !o.lift ? 0 : E.now / 400) * 2.6; R(ru - 0.9, rv - 0.7, 1.8, 1.1, tr); T(ru, rv, ru, rv - rh, tr, 0.7); T(ru - ra, rv - rh, ru + ra, rv - rh, '#e8ecf2', 1); }
    if (f.guard) { S([49, y + 21.6, 66, y + 21.6, 63, y + 24.4, 50, y + 24.4], 0.8, G(y + 21, y + 24.4, cc('#e2e6ee'), cc('#8a919c'))); [53, 56, 59].forEach(function (u) { R(u, y + 22.6, 1.4, 0.7, tr); }); }
    if (f.exhaust && V.crate) { R(32.9, y - 9, 1.9, 29, cc('#c2c8d2')); R(33.3, y - 9, 0.6, 29, cc('#ffffff')); R(32.5, y - 3, 2.7, 13, cc('#8a919c')); for (var q4 = 0; q4 < 6; q4++) R(32.5, y - 2 + q4 * 2, 2.7, 0.7, tr); P([32.6, y - 8.8, 32, y - 10.6, 33.6, y - 10.6, 35, y - 8.8], '#2a2c34'); }
    else if (f.exhaust) { R(-3.4, y + 21, 7, 1.9, G(y + 21, y + 23, cc('#ffffff'), cc('#8a919c'))); R(-3.6, y + 20.8, 0.9, 2.3, '#2a2c34'); } else R(-1, y + 21.6, 2.4, 1, cc('#8a919c'));
    if (o.door) { var dr = V.door; S([dr[0], y + dr[1], dr[0] + dr[2], y + dr[1] + 1, dr[0] + dr[2], y + dr[1] + dr[3], dr[0], y + dr[1] + dr[3]], 1, G(y + dr[1], y + dr[1] + dr[3], b, dk)); S([dr[0] + 1.4, y + dr[1] + 1.4, dr[0] + dr[2] - 1.4, y + dr[1] + 2.4, dr[0] + dr[2] - 1.4, y + dr[1] + 9.4, dr[0] + 1.4, y + dr[1] + 9.4], 0.8, G(y + dr[1], y + dr[1] + 10, gl0, gl1)); R(dr[0], y + dr[1] + 0.6, 0.7, dr[3] - 1, hi); R(dr[0] + 2, y + dr[1] + 12, 4, 0.9, dk); }
    if (o.bonnet) { R(56, y + 9.4, 8, 3, tr); P([56, y + 9.6, 64.6, y - 3.4, 66.4, y - 2.6, 58.6, y + 10.6], G(y - 3, y + 10, md, lo)); T(56.4, y + 9.4, 64.8, y - 3.2, hi); }
    // paint jobs: drawn over everything, then kept only where there is bodywork
    function paint() {
      var white = pt('#f4efe0'), i, u, v, c;
      if (f.tartan) { for (u = -2; u < 68; u += 6) { R(u, y - 8, 1.8, 32, pt('#2a4a3a')); T(u + 3.8, y - 8, u + 3.8, y + 24, pt('#f0d060'), 0.4); } for (v = -6.6; v < 22; v += 6) { R(-3, y + v, 72, 1.6, pt('#2a4a3a')); T(-3, y + v + 3.6, 69, y + v + 3.6, pt('#f0d060'), 0.4); } }
      if (f.stars) for (i = 0; i < 46; i++) { u = (i * 23.7 + 3) % 68 - 1; v = (i * 11.3 + i * i * 0.7) % 27 - 6; c = i % 3 ? '#ffffff' : '#ffe08a'; var z = i % 4 ? 0.5 : 1.3; if (z < 1) R(u, y + v, 0.6, 0.6, c); else { T(u - z, y + v, u + z, y + v, c, 0.4); T(u, y + v - z, u, y + v + z, c, 0.4); } }
      if (f.racing) { R(-3, y + 12.4, 72, 2.6, white); R(-3, y + 15.8, 72, 0.7, white); if (V.crate) { R(-3, y - 5, 37, 1.6, white); num(15.5, y + 3.6, 6); } }
      if (f.rainbow) ['#ff5a5a', '#ffb03a', '#ffe95a', '#5ad87a', '#5a9aff', '#b070f0'].forEach(function (k, n) { R(-3, y + 11.2 + n, 72, 1.05, pt(k)); });
      if (f.racing) num(V.num[0], y + V.num[1], V.num[2]);
      if (f.pie) { // a sign as big as the side has room for
        var ax = V.ad[0], ay = y + V.ad[1], k = V.ad[2], Q = function (p) { return p.map(function (n, m) { return m % 2 ? ay + n * k : ax + n * k; }); };
        if (V.crate && f.racing) ax += 0; S(Q([0, 0, 18, 0, 18, 12.4, 0, 12.4]), 1, pt('#c8483a')); S(Q([2.6, 8.4, 3.6, 5, 6, 3, 12, 3, 14.4, 5, 15.4, 8.4]), 1.2, pt('#ffd98a')); T(Q([6.4, 3.6])[0], Q([0, 3.8])[1], Q([7.8, 0])[0], Q([0, 7])[1], pt('#c98a3a')); T(Q([10, 0])[0], Q([0, 3.8])[1], Q([11.4, 0])[0], Q([0, 7])[1], pt('#c98a3a')); R(ax + 1.8 * k, ay + 8.2 * k, 14.4 * k, 1.3 * k, pt('#8a5a24')); R(ax + 4 * k, ay + 10.4 * k, 10 * k, 0.8 * k, pt('#fff3d6'));
      }
      function num(cx, cy, z) { C(cx, cy, z, white); A(cx, cy, z, 0, 7, pt('#1b1c21'), 0.4); R(cx - z * 0.12, cy - z * 0.55, z * 0.3, z * 1.1, '#1b1c21'); R(cx - z * 0.38, cy - z * 0.45, z * 0.3, z * 0.22, '#1b1c21'); R(cx - z * 0.4, cy + z * 0.45, z * 0.86, z * 0.18, '#1b1c21'); }
    }
    // lights
    function on0() { return E.night || o.lights || E.weather === 'rain' || E.tint[1] < 0.7; }
    var on = on0(); S([58.4, y + 12, 62, y + 12.6, 65.4, y + 14.6, 65.8, y + 17, 62, y + 16.6, 59.6, y + 15], 0.8, on ? '#fffbe0' : cc('#dbe7ee')); g.strokeStyle = t2; g.lineWidth = 0.4; g.beginPath(); path(soft([58.4, y + 12, 62, y + 12.6, 65.4, y + 14.6, 65.8, y + 17, 62, y + 16.6, 59.6, y + 15], 0.8)); g.stroke(); C(63.4, y + 15.2, 1.1, on ? '#ffffff' : cc('#8fa6b4')); R(59.8, y + 13, 1.4, 1, cc('#ffb84a'));
    var tc = o.brake ? '#ff5a48' : on ? '#e0382e' : cc('#b8302a'), tg = o.brake || on ? '#ffd0c4' : cc('#e8b0a4');
    if (V.crate) { // a box truck's lamps sit on the end of the chassis, under the box
      R(-1.4, y + 18.6, 3.6, 3.6, tr); R(-1, y + 19, 2.8, 2.8, tc); R(-0.6, y + 19.6, 1.2, 0.8, tg); R(-1, y + 21, 2.8, 0.8, cc('#ffb020'));
      if (o.brake) { g.globalAlpha = 0.3; C(-0.8, y + 20.2, 5, '#ff5a48'); g.globalAlpha = 1; }
    } else { if (V.hatch) S([0.2, y + 12, 1.2, y + 8, 2.2, y + 5.6, 3.4, y + 6, 2.8, y + 9, 2.6, y + 12], 0.5, tc); S([-0.2, y + 11.4, 2.4, y + 11, 3, y + 14, 1.8, y + 17, -0.2, y + 17], 0.7, tc); R(0.2, y + 13.6, 1.8, 0.8, tg); if (o.brake) { g.globalAlpha = 0.3; C(-1, y + 14, 6, '#ff5a48'); g.globalAlpha = 1; } }
    if (f.lamps) { C(63.4, y + 21, 1.5, tr); C(63.4, y + 21, 1.1, on ? '#ffd23f' : '#c9b04a'); }
    if (f.rally) { L(V.ral[0] - 1.4, tp(V.ral[0] - 1.4) - 0.1, V.ral[1] + 0.2, tp(Math.min(65.4, V.ral[1])) - 0.1, tr, 0.9); var v = Math.min(tp(V.ral[0]), tp(Math.min(65.4, V.ral[1])) - 0.8) - 2; V.ral.forEach(function (u) { R(u - 0.5, v + 1.2, 1, tp(Math.min(65.4, u)) - v - 0.6, tr); C(u, v, 2.1, tr); C(u, v, 1.5, on ? '#fff3b0' : cc('#e8ecf2')); T(u, v - 1.3, u, v + 1.3, cc('#9aa2b0'), 0.3); }); }
    if (f.led) T(58.6, y + 11.8, 65.4, y + 14.2, '#c8f4ff', 0.8);
    if (f.amber) { var up = !V.crate && (f.box || f.tent || f.rack), ax0 = V.crate ? 40 : f.rack ? pb - 2.6 : up ? pm + 1 : V.fr - (f.speaker ? 7.4 : 4), av = up ? y + (f.rack ? pk.y2 - 0.8 : pk.top) : f.speaker && !V.crate && pk.any ? y + pk.y2 : tp(ax0 + 2), bl = Math.floor(E.now / 260) % 2; S([ax0, av, ax0, av - 3, ax0 + 4, av - 3, ax0 + 4, av], 1, bl ? '#ffb020' : '#a8640a'); R(ax0 - 0.4, av - 0.7, 4.8, 1, tr); if (bl && !o.off) { g.globalAlpha = 0.3; C(ax0 + 2, av - 2, 6, '#ffb020'); g.globalAlpha = 1; } }
    y = 0;
    if (o.hazard && Math.floor(E.now / 350) % 2) { var hy = V.crate ? 20.6 : 12; R(V.crate ? -1 : 0, hy, V.crate ? 2.8 : 2.4, V.crate ? 1.4 : 2.4, '#ffb020'); R(61.6, 12.6, 2.6, 2.2, '#ffb020'); g.globalAlpha = 0.3; C(0, hy + 1, 6, '#ffb020'); C(64, 13, 6, '#ffb020'); g.globalAlpha = 1; }
    [[13, 0], [52, 1]].forEach(function (w) {
      var u = w[0], v = 22.4, fl = o.flat && !w[1], rim = cc(f.alloy ? '#f0c040' : f.ecotyre ? '#9be0a4' : f.winter ? '#e8f4ff' : f.runflat ? '#5a606e' : f.tyres ? '#eef1f5' : '#c2cad2'), rd = cc(f.alloy ? '#9a7414' : '#7c858f'), a0 = o.spin || 0, r = f.mud ? 3.4 : f.alloy ? 4.7 : 4.1, n, a, i;
      g.fillStyle = cc('#17181d'); g.beginPath(); g.ellipse(u, v + (fl ? 1.6 : 0), 6.3, fl ? 4.5 : 6.1, 0, 0, 7); g.fill(); if (!fl) A(u, v, 5.2, 0, 7, cc('#33363f'), 0.4);
      if (f.mud) { C(u, v, 6.9, cc('#2a2622')); for (n = 0; n < 14; n++) { a = a0 + n * 0.449; R(u + Math.cos(a) * 6.4 - 0.5, v + Math.sin(a) * 6.4 - 0.5, 1.1, 1.1, cc(n % 2 ? '#8a6a44' : '#17181d')); } }
      if ((f.ecotyre || f.winter) && f.alloy) A(u, v, 5.4, 0, 7, cc(f.winter ? '#e8f4ff' : '#9be0a4'), 0.6);
      C(u, v, r, rd); C(u, v, r - 0.6, cc('#2a2d35')); C(u, v, r * 0.62, cc('#7f8790')); if (f.brakes || V.wing) { R(u + 0.8, v - 2.2, 1.5, 3, '#e0302c'); }
      if (V.crate && !f.alloy) { C(u, v, r - 0.5, rim); for (i = 0; i < 6; i++) { a = a0 + i * 1.047; C(u + Math.cos(a) * r * 0.62, v + Math.sin(a) * r * 0.62, 0.55, tr); } }
      else { n = V.trim ? 8 : 5; for (i = 0; i < n; i++) { a = a0 + i * 6.283 / n; var wd = V.trim ? 0.13 : 0.2; P([u + Math.cos(a - 0.7) * 0.9, v + Math.sin(a - 0.7) * 0.9, u + Math.cos(a - wd) * (r - 0.3), v + Math.sin(a - wd) * (r - 0.3), u + Math.cos(a + wd) * (r - 0.3), v + Math.sin(a + wd) * (r - 0.3), u + Math.cos(a + 0.7) * 0.9, v + Math.sin(a + 0.7) * 0.9], rim); } A(u, v, r - 0.2, 0, 7, rim, 0.5); }
      C(u, v, 1.2, rim); C(u, v, 0.6, cc('#5a606a'));
    });
    g.restore();
    if (on && !o.fog && !o.off) beam(ox + 65.6 * K, oy + (15.6 + (f.lift ? -3 : f.springs ? 1 : 0)) * K, f.lamps || f.rally || f.led ? 1.25 : 1);
    var gr = oy + Math.round(28.5 * K); if (E.wet && !o.lift) for (var ry = 0; ry < 12; ry++) for (var rx1 = 0; rx1 < 67 * K; rx1++) { var i2 = ((gr - 2 - ry * 2) * W + ox + rx1) * 4, X = ox + rx1, Y = gr + ry; if (X >= 0 && X < W && Y < H && gr - 2 - ry * 2 > 0 && bay(X, Y) < 0.62 - ry * 0.04) put(X, Y, D[i2], D[i2 + 1], D[i2 + 2], 0.38); }
  }
  // someone at a car window, 7 units high
  function head(h, x, y, S, R, T, C) {
    var n = E.night ? 0.64 : 1, s = sh(h.skin || '#888888', n), sd = sh(h.skin || '#888888', n * 0.8), a = sh(h.hair || '#333333', n), c = sh(h.col || '#888888', n), st = h.style || 'short';
    if (h.dog) { var B = sh('#2b2420', n), Wh = sh('#f4efe6', n); S([x - 3.4, y + 9, x - 2.6, y + 4, x + 2, y + 4, x + 3, y + 9], 1, B); S([x - 3, y + 0.4, x + 2, y + 0.4, x + 2.6, y + 5.6, x - 3, y + 5.6], 1.4, B); P([x - 3, y + 1, x - 2.6, y - 1.6, x - 0.8, y + 0.8], B); P([x + 0.2, y + 0.8, x + 1.4, y - 1.6, x + 2, y + 1], B); S([x + 0.4, y + 2.6, x + 4.6, y + 3, x + 4.6, y + 5, x + 0.4, y + 5.6], 0.9, Wh); R(x + 3.9, y + 2.8, 0.9, 0.9, '#111'); R(x + 0.4, y + 1.8, 0.8, h.sleep ? 0.4 : 0.9, h.sleep ? '#6a5a50' : '#e8c070'); return; }
    S([x - 4.2, y + 10, x - 3.6, y + 7.4, x - 1.2, y + 6.4, x + 1.4, y + 6.4, x + 3.4, y + 7.6, x + 3.8, y + 10], 1.2, c); R(x - 1.1, y + 5, 2.2, 1.9, sd);
    if (st === 'long' || st === 'bob' || st === 'curly') S([x - 3.6, y + 0.4, x + 0.6, y + 0.4, x + 0.4, y + (st === 'long' ? 8 : 5.8), x - 3.4, y + (st === 'long' ? 8.4 : 6)], 1.2, a);
    S([x - 2.6, y + 0.4, x + 2.6, y + 0.4, x + 2.6, y + 4.6, x + 1.4, y + 6, x - 1.4, y + 6, x - 2.6, y + 4.4], 1, s); R(x + 2.4, y + 3, 0.7, 1, s); R(x - 1.5, y + 2.8, 0.8, 1.2, sd);
    if (st === 'cap') { S([x - 2.9, y + 1.6, x - 2.6, y - 0.6, x + 2.2, y - 0.6, x + 2.8, y + 1.6], 1, sh('#2f3a4e', n)); R(x + 1.6, y + 1, 2.6, 0.7, sh('#222b3c', n)); R(x - 2.8, y + 1.6, 1.2, 2, a); }
    else { S([x - 3, y + 3.2, x - 3, y + 0.2, x - 1.4, y - 0.9, x + 1.6, y - 0.9, x + 2.9, y + 0.4, x + 2.8, y + 1.6, x - 1.4, y + 1.7, x - 1.8, y + 3.2], 0.9, a); if (st === 'curly') { C(x - 2.4, y, 1.4, a); C(x, y - 0.8, 1.5, a); C(x + 2, y + 0.2, 1.2, a); } }
    if (h.beard) { S([x - 1.8, y + 3.8, x + 2.7, y + 3.8, x + 2.4, y + 6.4, x - 0.8, y + 6.4], 0.8, a); }
    if (h.sleep) T(x + 0.7, y + 3, x + 1.9, y + 3, sh(h.skin, n * 0.5), 0.5); else { R(x + 0.7, y + 2.3, 1.4, 1.2, sh('#ffffff', n)); R(x + 1.3, y + 2.3, 0.8, 1.2, '#1d1c22'); }
    if (!h.beard) T(x + 1, y + 4.7, x + 2.2, y + 4.7, sh('#8a3a34', n), 0.5);
  }
  function beam(x, y, k) { var c = [255, 236, 176], n = 96 * k, s = E.night ? 0.34 : 0.13; for (var i = 0; i < n; i++) { var h = 2 + i * 0.2, y0 = y - 1 - i * 0.03; for (var j = -h * 0.35; j < h; j++) { var X = x + i, Y = Math.round(y0 + j); if (X < W && Y < H && bay(X, Y) < 1.05 - i / n) put(X, Y, c[0], c[1], c[2], s * (1 - i / n * 0.6)); } } }

  // ---- faces: 34 x 34, drawn from the same looks
  function face(id, x, y, o) {
    o = o || {}; var w = 34, cp = o.crop || 0, z = LOOK[id], blink = o.sleep || (E.now / 1000 + id.length * 1.7) % 3.9 < 0.13, talk = o.talk && Math.floor(E.now / 110) % 3, b = o.sleep ? Math.round(Math.sin(E.now / 900) + 2) : o.bob ? Math.round(Math.sin(E.now / 120 + id.length)) : Math.sin(E.now / 1100 + id.length) > 0.5 ? 1 : 0;
    var q = function (a, c, ww, hh, k) { var x0 = clamp(a, cp, w - cp) - cp, x1 = clamp(a + ww, cp, w - cp) - cp, y0 = clamp(c + b, 0, w), y1 = clamp(c + hh + b, 0, w); if (x1 > x0 && y1 > y0) R(x + x0, y + y0, x1 - x0, y1 - y0, k); };
    var t = E.night ? 0.84 : 1;
    if (id === 'biscuit') {
      var B = sh('#2f2723', t), Wh = sh('#f4efe6', t); q(6, 24, 22, 14, B); q(12, 25, 10, 12, Wh); q(8, 8, 18, 17, B); q(5, 5, 6, 8, B); q(23, 5, 6, 8, B); q(4, 9, 3, 5, B); q(27, 9, 3, 5, B); q(15, 8, 4, 10, Wh); q(11, 17, 12, 8, Wh); q(15, 17, 4, 3, '#151214'); if (blink) { q(11, 14, 3, 1, '#6a5a50'); q(20, 14, 3, 1, '#6a5a50'); } else { q(11, 12, 3, 3, '#c98a3a'); q(20, 12, 3, 3, '#8fc0e0'); q(12, 13, 1, 2, '#111'); q(21, 13, 1, 2, '#111'); } q(14, 22, 6, 1, '#5a3a3a'); if (!o.sleep) q(15, 23, 4, 4 + (talk ? 2 : 0), '#ee7a8a'); q(12, 27, 10, 2, '#c8323a'); q(16, 29, 2, 2, '#ffd166'); return;
    }
    var s = sh(z.skin, t), sd = sh(z.skin, t * 0.82), h = sh(z.hair, t), hh = sh(z.hair, t).map(function (v, i) { return i < 3 ? Math.min(255, v * 1.25 + 16) : v; }), c = sh(z.col, t), c2 = sh(z.col, t * 0.76);
    if (z.style === 'long') { q(6, 8, 22, 26, h); } if (z.style === 'bob') { q(6, 7, 22, 17, h); } if (z.style === 'curly') { [[8, 8], [13, 5], [20, 5], [25, 8], [27, 14], [6, 14], [6, 20], [28, 20]].forEach(function (p) { q(p[0] - 4, p[1] - 3, 9, 8, h); q(p[0] - 2, p[1] - 2, 2, 1, hh); }); }
    q(4, 28, 26, 10, c); q(7, 26, 20, 3, c); q(4, 28, 5, 10, c2); q(14, 24, 6, 5, sd); q(13, 27, 8, 2, sd);
    q(9, 8, 16, 16, s); q(10, 24, 14, 2, s); q(12, 26, 10, 1, sd); q(9, 9, 3, 15, sd); q(8, 14, 1, 4, sd); q(25, 14, 1, 4, s);
    if (blink) { q(13, 16, 3, 1, sh(z.skin, t * 0.5)); q(20, 16, 3, 1, sh(z.skin, t * 0.5)); } else { q(13, 14, 3, 3, '#fbf8f2'); q(20, 14, 3, 3, '#fbf8f2'); q(14, 14, 2, 3, '#2a1c18'); q(21, 14, 2, 3, '#2a1c18'); }
    var sad = o.mood < 30; q(12, sad ? 11 : 12, 4, 1, h); q(20, sad ? 11 : 12, 4, 1, h); q(18, 17, 2, 3, sd); q(12, 19, 2, 1, '#e88a7a66'); q(23, 19, 2, 1, '#e88a7a66');
    var mc = sh('#8a3a34', t); if (o.sleep) q(16, 22, 3, 1, mc); else if (talk) q(16, 21, 5, talk + 1, mc); else if (sad) { q(16, 21, 5, 1, mc); q(15, 22, 1, 1, mc); q(21, 22, 1, 1, mc); } else { q(16, 22, 5, 1, mc); q(15, 21, 1, 1, mc); q(21, 21, 1, 1, mc); }
    if (z.style === 'cap') { q(8, 5, 18, 5, sh('#2f3a4e', t)); q(7, 9, 21, 2, sh('#222b3c', t)); q(15, 6, 4, 2, '#d8b84a'); q(8, 11, 2, 6, h); q(24, 11, 2, 5, h); } else { q(9, 5, 16, 5, h); q(11, 3, 12, 3, h); q(8, 7, 2, 8, h); q(24, 7, 2, 6, h); q(12, 5, 6, 1, hh); if (z.style === 'mop') { q(10, 9, 5, 2, h); q(17, 9, 6, 3, h); q(7, 6, 3, 4, h); } if (z.style === 'bob') { q(9, 8, 16, 4, h); q(6, 9, 4, 14, h); q(24, 9, 4, 14, h); q(8, 8, 1, 10, hh); } if (z.style === 'long') { q(7, 7, 3, 24, h); q(24, 7, 4, 24, h); } }
    if (z.extra === 'specs') { [12, 19].forEach(function (a) { q(a - 1, 13, 6, 1, '#2a3040'); q(a - 1, 17, 6, 1, '#2a3040'); q(a - 1, 13, 1, 5, '#2a3040'); q(a + 4, 13, 1, 5, '#2a3040'); }); }
    if (z.extra === 'beard') { q(9, 19, 3, 6, h); q(11, 23, 13, 4, h); q(22, 19, 3, 6, h); q(14, 20, 8, 1, h); q(16, 22, 5, talk ? 2 : 1, mc); }
    if (z.extra === 'tache') q(14, 20, 8, 2, h); if (z.extra === 'band') { q(9, 7, 16, 2, '#d8483a'); q(24, 20, 1, 3, '#ffd166'); } if (z.extra === 'scarf') { q(8, 6, 18, 3, '#f0c04a'); q(10, 7, 2, 1, '#c8483a'); q(16, 7, 2, 1, '#c8483a'); q(22, 7, 2, 1, '#c8483a'); } if (z.extra === 'strap') { q(9, 28, 2, 8, '#2a2428'); q(23, 28, 2, 8, '#2a2428'); }
    if (o.sleep) { var pz = (E.now / 1400) % 1; TX('z', x + 28 - cp * 2, y + 9 - pz * 5, '#ffffff', 7); }
  }

  // the bottom of the picture: dashboard, everyone in the car, the radio and a nodding jellyfish
  function dash(o) {
    var y = H, dim = E.night ? 0.62 : E.tint[1] < 0.8 ? 0.85 : 1, c = function (h) { return sh(h, dim); };
    R(0, y, W, 50, c('#2c3040')); R(0, y, W, 2, c('#6a7088')); R(0, y + 2, W, 2, c('#41465a')); dots(0, y + 4, W, 4, c('#41465a'), 0.45); R(0, y + 48, W, 2, c('#1a1d28'));
    var ns = o.seats || 4, sp = ns > 4 ? 28 : 42, sw = sp - 4, cp = (38 - sw) / 2; // six faces only fit side by side a little trimmed
    for (var i = 0; i < ns; i++) {
      var x = 6 + i * sp, id = o.who[i], lit = E.sky ? mix(E.sky[1], [40, 46, 64], 0.45) : [80, 90, 110];
      R(x - 1, y + 7, sw, 38, c('#171a24')); R(x, y + 8, sw - 2, 36, '#000'); R(x + 1, y + 9, sw - 4, 34, lit); for (var k = 0; k < 3; k++) { var sx = ((k * 17 - E.scroll * 0.7) % 44 + 44) % 44 - 6; if (sx > 0 && sx < sw - 10) dots(x + 1 + sx, y + 9, 6, 20, mix(lit, [255, 255, 255], 0.12), 0.3); }
      if (id) { face(id, x + 1, y + 9, { crop: cp, sleep: o.sleep && o.sleep[id], talk: o.talk === id, mood: o.mood, bob: o.sing }); if (o.lv && o.lv[id]) for (k = 0; k < o.lv[id]; k++) R(x + 2 + k * 4, y + 40, 3, 2, '#ffd166'); if (o.talk === id) { R(x, y + 8, sw - 2, 1, '#ffd166'); R(x, y + 43, sw - 2, 1, '#ffd166'); R(x, y + 8, 1, 36, '#ffd166'); R(x + sw - 3, y + 8, 1, 36, '#ffd166'); } }
      else { R(x + 8 - cp, y + 23, 20, 20, c('#4a4f62')); R(x + 11 - cp, y + 14, 14, 9, c('#555b70')); R(x + 11 - cp, y + 14, 14, 1, c('#737a92')); }
    }
    if (ns < 3) { R(92, y + 9, 76, 14, c('#1f2330')); for (i = 0; i < 5; i++) R(94, y + 11 + i * 2, 72, 1, c('#4a5066')); R(92, y + 27, 76, 16, c('#383d50')); R(92, y + 27, 76, 1, c('#555b70')); R(126, y + 33, 8, 2, c('#171a24')); }
    // radio
    R(177, y + 8, 78, 35, c('#171a24')); R(178, y + 9, 76, 33, c('#383d50')); R(182, y + 13, 68, 13, '#0d1a18'); 
    if (o.on) { g.save(); TX(o.tape, 216, y + 19, '#7dffb0', 8); g.restore(); for (i = 0; i < 11; i++) { var v = 1 + Math.floor(Math.abs(Math.sin(E.now / (130 + i * 17) + i * 2)) * 8); R(183 + i * 6, y + 38 - v, 4, v, i % 3 ? '#4fd08c' : '#ffd166'); } } else { TX('OFF', 216, y + 19, '#2f6a50', 8); for (i = 0; i < 11; i++) R(183 + i * 6, y + 37, 4, 1, c('#5a6078')); }
    // dials
    [[272, o.fuel, '#ffd166', 'F'], [302, o.speed, '#9be7ff', '']].forEach(function (d) { C(d[0], y + 25, 13, c('#171a24')); C(d[0], y + 25, 12, c('#f2ecdc')); for (var k = 0; k < 7; k++) { var a = Math.PI * (0.8 + k * 0.2333); R(d[0] + Math.cos(a) * 10, y + 25 + Math.sin(a) * 10, 1, 1, '#3a3f4a'); } var q = Math.PI * (0.8 + clamp(d[1], 0, 1) * 1.4); L(d[0], y + 25, d[0] + Math.cos(q) * 9, y + 25 + Math.sin(q) * 9, '#d8323a'); C(d[0], y + 25, 2, '#2a2e3a'); TX(d[3], d[0], y + 32, '#3a3f4a', 8); });
    if (o.fuel < 0.2 && Math.floor(E.now / 500) % 2) R(271, y + 41, 3, 3, '#ff5a48');
    // the jellyfish on its spring
    var n = Math.round(Math.sin(E.now / (o.speed > 0.1 ? 150 : 600)) * (o.speed > 0.1 ? 2 : 1)), jx = 287; R(jx - 1, y - 3, 3, 4, c('#8a8f9c')); R(jx - 5 + n, y - 14, 11, 7, '#ff9f1c'); R(jx - 3 + n, y - 16, 7, 2, '#ff9f1c'); R(jx - 3 + n, y - 15, 3, 1, '#ffd38a'); R(jx - 3 + n, y - 11, 1, 2, '#15131c'); R(jx + 3 + n, y - 11, 1, 2, '#15131c'); for (i = 0; i < 4; i++) R(jx - 4 + i * 3 + n, y - 7, 1, 3 + (i % 2) + (Math.sin(E.now / 200 + i) > 0 ? 1 : 0), '#ffd23f');
  }
  function indoors() { E.tint = [1, 1, 1]; E.night = false; E.wet = 0; E.sun = null; }
  function shake(dx) { if (!dx) return; WORDS.forEach(function (o) { if (o.y < H) o.dx -= dx; }); var c = new Uint8ClampedArray(D); for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) { var i = (y * W + x) * 4, j = (y * W + clamp(x + dx, 0, W - 1)) * 4; D[i] = c[j]; D[i + 1] = c[j + 1]; D[i + 2] = c[j + 2]; } }
  function flush() { for (var i = 3; i < D.length; i += 4) D[i] = 255; out.putImageData(frame, 0, 0); paintInk(); WORDS = []; M.fill(0); g.m = [1, 0, 0, 1, 0, 0]; g.st = []; g.globalAlpha = 1; }
  return { wide: wide, g: g, E: E, W: W, H: H, GY: GY, RY: RY, LOOK: LOOK, cc: cc, R: R, C: C, P: P, L: L, TX: TX, TXo: TXo, dots: dots, sky: sky, hills: hills, verge: verge, road: road, front: front, rain: rain, mist: mist, person: person, dog: dog, sheep: sheep, jazz: jazz, carAt: carAt, CARK: CARK, keep: keep, haze: haze, topAt: function (ride, u) { return topAt(CARS[ride], u); }, tall: tall, CARS: CARS, face: face, dash: dash, shake: shake, indoors: indoors, flush: flush, lightAt: lightAt, lerp: lerp };
};
