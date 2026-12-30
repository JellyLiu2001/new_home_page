/* Road to Skye: wildflowers. What grows where, how each one looks, and the ones that line the road.
   A flower is a small picture made of letters; each letter is a colour in its `c`, g and G are stem and leaf. */
window.RTBloom = function (ART) {
  'use strict';
  var R = ART.R, cc = ART.cc, W = ART.W;
  var F = {
    poppy: { r: 'south', en: 'Poppy', zh: '虞美人', c: { a: '#ff6a52', b: '#d8323a', k: '#2a1a22' }, d: { en: 'Turns up wherever the ground has been disturbed.', zh: '哪里的土被翻动过，它就从哪里长出来。' }, p: ['..aaaaa..', '.aaaaaaa.', '.aabbbaa.', '.abbkbba.', '..bbbbb..', '...bbb...', '....g....', '....g....', '..G.g....', '..GGg.G..', '....gGG..', '....g....'] },
    bluebell: { r: 'south', en: 'Bluebell', zh: '蓝铃花', c: { a: '#8a9cff', b: '#5a68d8' }, d: { en: 'Whole woods go blue for about three weeks.', zh: '每年有三个星期左右，整片树林都是蓝的。' }, p: ['...gggg..', '..g...ag.', '..gaa.aa.', '.g.aa.bb.', '.gaa.a.b.', '.gaa.....', '.gbb.....', '.gb......', '.g.......', '.g..G....', 'Gg.G.....', '.GgG.....'] },
    daffodil: { r: 'wales', en: 'Daffodil', zh: '黄水仙', c: { a: '#ffe45a', o: '#ff9f2a', O: '#d8701a' }, d: { en: 'The Welsh wear one on the first of March.', zh: '每年三月一日，威尔士人会把它别在衣服上。' }, p: ['...a.a...', '.aaaaaaa.', '..aoooaa.', '.aaoOoaa.', '..aoooa..', '.aaaaaaa.', '...a.a...', '....g....', '....g.G..', '.G..g.G..', '.G..gG...', '..G.g....', '...Gg....'] },
    foxglove: { r: 'wales', en: 'Foxglove', zh: '毛地黄', c: { a: '#f08ad0', b: '#c04a9a', w: '#fff0fa' }, d: { en: 'Bees climb right inside. Look, don\'t taste.', zh: '蜜蜂会整只钻进去。能看，不能尝。' }, p: ['....a....', '...aab...', '...abb...', '..aa.bb..', '..aab.bb.', '...aabb..', '.aab.aab.', '.awb.awb.', '..aabab..', '.aab.aab.', '.awb.awb.', '....g....', '.GG.g.GG.', '..GGgGG..'] },
    buddleia: { r: 'city', en: 'Buddleia', zh: '醉鱼草', c: { a: '#c08af0', b: '#8a54c8', o: '#ffb84a' }, d: { en: 'Grows out of railway walls. Butterflies don\'t mind.', zh: '从铁路边的砖缝里长出来，蝴蝶一点也不介意。' }, p: ['......a..', '.....aab.', '....aabb.', '...aaob..', '...aabb..', '..aaob...', '..aabb...', '...bb....', '.G.g..G..', '..Gg.G...', '...gG....', '...g.....', '...g.....'] },
    dandelion: { r: 'city', en: 'Dandelion', zh: '蒲公英', c: { a: '#ffd83a', b: '#f0a81a' }, d: { en: 'One crack in the pavement is enough.', zh: '人行道上有一条缝，它就够了。' }, p: ['..aaaaa..', '.abababa.', '.aabbbaa.', '.abbbbba.', '..aaaaa..', '....g....', '....g....', '....g....', '.G..g..G.', '..GGgGG..', '.G.GgG.G.'] },
    gorse: { r: 'moor', en: 'Gorse', zh: '荆豆', c: { a: '#ffd21f' }, d: { en: 'Smells of coconut, and scratches.', zh: '闻起来像椰子，碰一下很扎手。' }, p: ['....a....', '..aG.Ga..', '.aGaGaGa.', '..GaGaG..', '.aGaGaGa.', 'aGaGGaGaG', '.GaGaGaG.', '..GGgGG..', '...GgG...', '....g....'] },
    cotton: { r: 'moor', en: 'Cotton grass', zh: '羊胡子草', c: { w: '#fffdf6', v: '#d8d2c4' }, d: { en: 'If you see it, the ground is wet. Mind your shoes.', zh: '看到它，说明脚下是湿的，当心鞋子。' }, p: ['..w...w..', '.www.www.', '.wwwwwww.', '.wwvwwvw.', '..v...v..', '..g.w.g..', '..gwwwg..', '..gwvwg..', '...g.g...', '...ggg...', '....g....', '..G.g.G..', '...GgG...'] },
    thrift: { r: 'coast', en: 'Thrift', zh: '海石竹', c: { a: '#ffa8cc', b: '#e0709e' }, d: { en: 'Lives on salt and wind and looks delighted.', zh: '每天喝咸风，看上去还挺开心。' }, p: ['...aaa...', '..aabaa..', '..ababa..', '...bbb...', '....g.aa.', '.aa.gabba', 'abbag.bb.', '.bb.g.g..', '..g.g.g..', '..g.g.g..', '.GGGGGGG.', 'GGGgGgGGG'] },
    primrose: { r: 'lakes', en: 'Primrose', zh: '报春花', c: { a: '#fff2a8', o: '#f0b02a' }, d: { en: 'First one up, every year.', zh: '每年都是它第一个醒。' }, p: ['..aa.aa..', '.aaaaaaa.', '.aaoaoaa.', '..aaaaa..', '.aa.a.aa.', '.aoaaaoa.', '..a.g.a..', '...ggg...', '.GG.g.GG.', 'GGGGgGGGG', '.GG...GG.'] },
    heather: { r: 'high', en: 'Heather', zh: '石楠', c: { a: '#d88ae0', b: '#a056b0' }, d: { en: 'One is nothing much. A hillside of it is everything.', zh: '一株不起眼，一整座山就不一样了。' }, p: ['..a...a..', '..ab.ab..', '.ab..aba.', '.aba.ab..', '..ab.aba.', '.abaaab..', '..ab.ab..', '..g.a.g..', '...gabg..', '...gag...', '...GgG...', '..GGgGG..'] },
    thistle: { r: 'high', en: 'Thistle', zh: '苏格兰蓟', c: { a: '#d07af0', b: '#9048c0' }, d: { en: 'Scotland\'s own. Pick it with a glove, or a friend.', zh: '苏格兰的国花。摘的时候戴手套，或者叫朋友来。' }, p: ['..a.a.a..', '..aaaaa..', '.aababaa.', '..bbbbb..', '..GgGgG..', '..gGgGg..', '...GgG...', '....g....', '.G..g..G.', '..G.g.G..', '.GGGgGGG.', 'G..Gg..G.', '....g....'] }
  };
  var KEYS = Object.keys(F), LEAF = { g: '#4f9a4a', G: '#357a3e' }, ICON = {};
  function hue(k, ch) { return F[k].c[ch] || LEAF[ch]; }
  // one flower: middle of the stem at x, foot at y, s times as big; rim: a dark edge, so it stands out from the road
  function draw(k, x, y, s, rim, sway) {
    var p = F[k].p, h = p.length, i, j; x = Math.round(x - 4.5 * s); y = Math.round(y - h * s);
    for (var pass = rim ? 0 : 1; pass < 2; pass++) for (j = 0; j < h; j++) { var dx = sway && j < h * 0.6 ? sway : 0; for (i = 0; i < 9; i++) { var ch = p[j][i]; if (ch === '.') continue; if (pass) R(x + i * s + dx, y + j * s, s, s, cc(hue(k, ch))); else R(x + i * s - 1 + dx, y + j * s - 1, s + 2, s + 2, '#15182a'); } }
  }
  function icon(k) { // for the travel book
    if (!ICON[k]) { var p = F[k].p, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 13; c.height = 16; var y0 = 15 - p.length; [0, 1].forEach(function (pass) { p.forEach(function (r, j) { for (var i = 0; i < 9; i++) if (r[i] !== '.') { x.fillStyle = pass ? hue(k, r[i]) : '#1b1c21'; if (pass) x.fillRect(i + 2, y0 + j, 1, 1); else x.fillRect(i + 1, y0 + j - 1, 3, 3); } }); }); ICON[k] = c.toDataURL(); }
    return '<img class="px" src="' + ICON[k] + '" alt="" draggable="false">';
  }
  function of(r) { return KEYS.filter(function (k) { return F[k].r === r; }); }
  function top(k) { return F[k].c.a || F[k].c.w; }
  function small(x, y, k, i) { var c = cc(top(k)), d = cc(F[k].c.b || F[k].c.o || F[k].c.v || F[k].c.a); R(x, y - 4 - i % 3, 1, 4 + i % 3, cc('#3f8a42')); y -= 5 + i % 3; R(x - 1, y - 1, 3, 1, c); R(x, y - 2, 1, 3, c); R(x, y - 1, 1, 1, d); if (i % 3 === 0) { R(x - 2, y - 1, 5, 1, c); R(x, y - 3, 1, 5, c); R(x - 1, y - 2, 3, 3, c); R(x, y - 1, 1, 1, d); R(x + 1, y + 3, 2, 1, cc('#3f8a42')); } }
  // the ones beside the road: n of them, in the colours of where you are and of what you have picked
  function line(n, sc, y0, y1, r, mine) {
    var own = of(r), all = own.concat(own, mine || []), w = W + 24; if (!all.length) return;
    for (var i = 0; i < n; i++) { var x = ((i * 83 + (i * i * 7) % 31 - sc) % w + w) % w - 12; small(Math.round(x), y0 + (i * 5) % (y1 - y0 + 1), all[(i * 7 + (i >> 2)) % all.length], i); }
  }
  // the jar on the dashboard: up to nine stems
  function jar(x, y, ks, t, go) {
    var n = Math.min(9, ks.length), sw = go > 0.1 ? Math.round(Math.sin(t / 170)) : 0;
    for (var i = 0; i < n; i++) { var a = (i - (n - 1) / 2) * 2.4, h = 9 + (i * 5) % 4 - Math.abs(a) * 0.3, k = ks[ks.length - 1 - i]; for (var j = 0; j < h; j += 1) R(x + a * j / h, y - 6 - j, 1, 1, '#4f9a4a'); var X = Math.round(x + a) + sw, Y = Math.round(y - 6 - h); R(X - 1, Y - 1, 3, 3, top(k)); R(X, Y, 1, 1, F[k].c.o || F[k].c.b || F[k].c.v || '#d8901a'); }
    R(x - 4, y - 8, 9, 8, '#a8d0e066'); R(x - 4, y - 5, 9, 5, '#7ab8d888'); R(x - 5, y - 9, 11, 1, '#e8f6ff'); R(x - 4, y - 8, 1, 7, '#e8f6ff'); R(x + 4, y - 8, 1, 7, '#9ac0d0'); R(x - 4, y - 1, 9, 1, '#9ac0d0');
  }
  return { all: F, keys: KEYS, draw: draw, icon: icon, of: of, top: top, line: line, jar: jar };
};
