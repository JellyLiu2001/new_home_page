/* Pocket Jelly: a tiny pixel virtual pet of me.
   State lives in localStorage ('pj-v1') and keeps ticking in real time while the page is closed. */
(function () {
  'use strict';
  var root = document.getElementById('pocket-jelly');
  if (!root) return;

  var cv = root.querySelector('.pj-screen');
  var W = 96, H = 72, FLOOR = 62;
  var ctx = cv.getContext('2d'); cv.width = W * 2; cv.height = H * 2; ctx.setTransform(2, 0, 0, 2, 0, 0); ctx.imageSmoothingEnabled = false;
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
             grads: 0, dishes: 0, sick: false, asleep: false, outfit: 0, meals: 0, pats: 0,
             coins: 50, studies: 0, plays: 0, cleans: 0, papers: 0, rejected: 0, research: 0,
             reviewAt: 0, reviewNotice: 0, owned: [0, 1, 2], furniture: [], badges: [],
             daily: { day: '', feed: 0, study: 0, play: 0, claimed: false }, giftDay: '', gameDay: '',
             autoLife: true, nextAuto: t + 20*60000, autoCount: 0, lastAuto: 0, refusals: 0,
             project: 'morph', projects: {morph:0, ear:0, swarm:0, writing:0}, journal: 'basic', reviewJournal: 'basic', lastJournal: 'basic', published: {}, failures: 0, failStreak: 0, rejectStreak: 0,
             fuel: 100, mileage: 0, carClean:100, serviceKm:0, visits: [], lastTrip:'', collections: [], stockDay:'', stock:[],
             devices:[], lamp:0, heater:false, plugOn:false, temperature:18, powerCost:0, heaterHours:0, autoLight:true,
             hamsterFood:100, hamsterWater:100, hamsterClean:100, hamsterCareDays:0, hamsterDay:'', hamsterStreak:0,
             scene:'home', eventDay:'', events:[], weatherDay:'', weather:'clear', nightStudy:0 };
  }
  function load() {
    try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) { var defaults = fresh(); Object.keys(defaults).forEach(function(k) { if (s[k] == null) s[k] = defaults[k]; }); return s; } } catch (e) {}
    return null;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

  var S = load(), firstVisit = !S, away = 0;
  if (!S) S = fresh();
  if (!Array.isArray(S.owned)) S.owned = [0, 1, 2];
  if (!Array.isArray(S.furniture)) S.furniture = [];
  if (!Array.isArray(S.badges)) S.badges = [];
  if (!S.owned.includes(S.outfit) || S.outfit < 0 || S.outfit > 7) S.outfit = 0;
  // Recover a graduation saved by the original version before its animation finished.
  if (S.phd >= 100) { S.phd = 0; S.grads++; S.mood = clamp(S.mood + 30); }
  function dayKey() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth()+1) + '-' + d.getDate(); }
  function daily() { if (!S.daily || S.daily.day !== dayKey()) S.daily = {day: dayKey(), feed: 0, study: 0, play: 0, claimed: false}; return S.daily; }
  function earn(n) { S.coins += n; }
  function catchUp(ms) { var end=Date.now(), gap=Math.min(Math.max(ms,0),2*DAY), time=end-gap; for(var left=gap;left>0;left-=600e3){var step=Math.min(left,600e3);advance(step);time+=step;checks(true);autoStep(time,true);} }


  // stat changes per real hour
  function advance(ms) {
    var h = ms / HOUR;
    if(S.furniture.includes('hamster')) { S.hamsterFood=clamp(S.hamsterFood-4*h); S.hamsterWater=clamp(S.hamsterWater-5*h); S.hamsterClean=clamp(S.hamsterClean-2*h); }
    var target=S.heater?22:16; S.temperature=target+(S.temperature-target)*Math.exp(-h/2);
    if(S.heater){S.heaterHours+=h;S.powerCost+=h*2;var charge=Math.floor(S.powerCost);if(charge){var paid=Math.min(S.coins,charge);S.coins-=paid;S.powerCost-=charge;if(paid<charge||S.coins===0)S.heater=false;}}
    if(S.temperature<17&&!S.asleep)S.mood=clamp(S.mood-h);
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
  function autoStep(time,quiet){
    if(!S.autoLife||time<S.nextAuto)return;
    S.nextAuto=time+20*60000;
    if(S.asleep||(!quiet&&(document.hidden||busy()||!menu.hidden||(!extraPanel.hidden&&currentTab==='memory'))))return;
    var h=new Date(time).getHours(), night=h<7||h>=18, msg, anim;
    if(S.sick){S.sick=false;S.hunger=Math.max(25,S.hunger);S.clean=Math.max(25,S.clean);S.dishes=Math.min(3,S.dishes);msg=['I took my medicine.','我自己吃药啦。'];anim='pill';}
    else if(S.energy<25||(night&&h>=3&&h<7&&S.energy<85)){S.asleep=true;msg=['Time for bed.','困了，睡觉去。'];}
    else if(S.hunger<40){S.hunger=clamp(S.hunger+25);S.mood=clamp(S.mood+4);S.meals++;msg=['I made myself lunch.','我自己弄了点吃的。'];anim='eat';}
    else if(S.dishes>=3||S.clean<35){S.dishes=0;S.clean=100;msg=['Time to tidy up.','收拾一下房间。'];anim='clean';}
    else if(S.furniture.includes('hamster')&&(S.hamsterFood<40||S.hamsterWater<40||S.hamsterClean<40)){S.hamsterFood=100;S.hamsterWater=100;S.hamsterClean=100;msg=['Hamster care time.','该照顾仓鼠啦。'];anim='pat';}
    else if(night&&S.hunger>=45&&S.energy>=40&&S.mood>=45&&S.phd<95){S.phd=Math.min(99,S.phd+4);S.research=clamp(S.research+4);S.projects[S.project]=clamp((S.projects[S.project]||0)+4);S.energy=clamp(S.energy-6);S.hunger=clamp(S.hunger-4);S.mood=clamp(S.mood-2);msg=['A little late-night research.','深夜搞一点科研。'];anim='study';}
    else if(S.mood<75&&S.energy>=30){S.mood=clamp(S.mood+10);S.energy=clamp(S.energy-4);S.hunger=clamp(S.hunger-2);msg=['A little music break.','听会儿音乐。'];anim='music';}
    else return;
    S.autoCount++;S.lastAuto=time;
    if(!quiet){if(anim==='study')S.scene='lab';if(anim)start(anim,2200,anim==='eat'?{icon:'rice'}:{});say(msg[0],msg[1]);save();}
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
  catchUp(away);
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
    '.....kkkkkk.....',
    '....kkkkkkkk....',
    '...kkkkkkkkkk...',
    '...kkkkkkkkkk...',
    '...kksksssskk...',
    '...kssssssssk...',
    '..ssssssssssss..',
    '..ssssssssssss..',
    '...ssssssssss...',
    '...ssssssssss...',
    '....ssssssss....',
    '.....stttts.....',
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
  var COMMON = { k: '#17171b', s: '#f2c9a5', t: '#e4b796', u: '#2e62c2', U: '#234e9c' };
  var OUTFITS = [
    { en: 'Black jacket', zh: '黑夹克', pal: { j: '#1d1f24', w: '#3a3e47', p: '#c6a979', b: '#3a2b22' },
      rows: { 12: '.....jjjjjj.....', 13: '...jjwwjjwwjj...', 14: '..jjjjjwwjjjjj..', 15: '..jjjjjwwjjjjj..' } },
    { en: 'Windbreaker & beanie', zh: '冲锋衣 + 毛线帽', pal: { j: '#6a707a', w: '#25282e', p: '#c6a979', b: '#25262b' },
      rows: { 0: '................', 1: '....uuuuuuuu....', 2: '...uuuuuuuuuu...', 3: '..uuuuuuuuuuuu..', 4: '..UUUUUUUUUUUU..' } },
    { en: 'Summer tee', zh: '夏天 T 恤', pal: { j: '#f4f1e8', w: '#f4f1e8', p: '#3d5d8f', b: '#f0f0f0' },
      rows: { 17: '.sjjjjjjjjjjjjs.', 18: '.sjjjjjjjjjjjjs.' } },
    { en: 'Lab coat', zh: '实验室白大褂', pal: {j:'#e8edf3', w:'#326b9a', p:'#444852', b:'#28272a'} },
    { en: 'Cosy pyjamas', zh: '星星睡衣', pal: {j:'#8a78ba', w:'#f6dc80', p:'#8a78ba', b:'#eee2ce'} },
    { en: 'Formal suit', zh: '正式西装', pal: {j:'#2c384c', w:'#f4eee3', p:'#2c384c', b:'#17171b'} },
    { en:'Maid outfit',zh:'女仆装',pal:{j:'#24242b',w:'#f5f1ea',p:'#34313b',b:'#19191f'},rows:{14:'..jjjwwwwwjjjj..',16:'.jjjwwwwwwjjjjj.',17:'.jjjwwwwwwjjjjj.',18:'.jjjwwwwwwjjjjj.'}},
    { en:'Christmas jumper',zh:'圣诞毛衣',pal:{j:'#a43e49',w:'#e8e4cf',p:'#354f43',b:'#312a26'}}
  ];
  var HEAD = [
    '...........kkkkkkkkkk...........',
    '.........kkkkkhhhhkkkkk.........',
    '........kkkkhhhhhhhhkkkk........',
    '.......kkkkhhhkkkhhhhkkkk.......',
    '......kkkkkkkkkkkkkkkkkkkk......',
    '......kkkkkkkkkkkkkkkkkkkk......',
    '......kkkkkkkkkkkkkkkkkkkk......',
    '......kkkkssskkssssssskkkk......',
    '......kkksssssssssssssskkk......',
    '......kksssssssssssssssskk......',
    '......kssssssssssssssssssk......',
    '......ssssssssssssssssssss......',
    '....esssssssssssssssssssssse....',
    '....sesssssssssssssssssssses....',
    '....sesssssssssssssssssssses....',
    '....sesssssssssssssssssssses....',
    '.....ssssssssssssssssssssss.....',
    '......ssssssssssssssssssss......',
    '.......ssssssssssssssssss.......',
    '.......ssssssssssssssssss.......',
    '........ssssssssssssssss........',
    '.........ssssssssssssss.........',
    '..........ssttttttttss..........',
    '............stttttts............'
  ];
  // the sprite is drawn at twice the screen's resolution: every canvas that shows him is scaled 2x,
  // so the room stays chunky and his face gets the extra detail (HEAD is his head in that finer grid)
  var SW = 18, SH = 26, OUTLINE = '#22242b', HR = 2;
  var HPAL = { h: '#33343c', e: '#dfa585', n: '#e3b393' };
  var spriteCache = {};
  function up(r) { return r.split('').map(function (ch) { return ch + ch; }).join(''); }
  function sprite(i) {
    if (spriteCache[i]) return spriteCache[i];
    var o = OUTFITS[i], pal = {}, k;
    for (k in COMMON) pal[k] = COMMON[k];
    for (k in HPAL) pal[k] = HPAL[k];
    for (k in o.pal) pal[k] = o.pal[k];
    var rows = [];
    BASE.forEach(function (r, n) {
      var ov = o.rows && o.rows[n];
      if (n < 12 && !ov) { rows.push(HEAD[n * 2], HEAD[n * 2 + 1]); return; }
      var u = up(ov || r); rows.push(u, u);
    });
    if (!(o.rows && o.rows[12])) rows[25] = rows[25].replace(/ss/g, 'nn'); // shade under the chin
    var cw = 32, c = document.createElement('canvas'); c.width = SW * HR; c.height = SH * HR;
    var g = c.getContext('2d');
    var filled = function (x, y) { return y >= 0 && y < rows.length && x >= 0 && x < cw && pal[rows[y][x]]; };
    for (var y = -1; y <= rows.length; y++) {
      for (var x = -1; x <= cw; x++) {
        var col = filled(x, y);
        if (!col && (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1))) col = OUTLINE;
        if (col) { g.fillStyle = col; g.fillRect(x + 2, y + 2, 1, 1); }
      }
    }
    return (spriteCache[i] = c);
  }
  function drawSprite(g, i, x, y) { g.imageSmoothingEnabled = false; g.drawImage(sprite(i), x | 0, y | 0, SW, SH); }
  // make a canvas show everything twice as sharp (world coordinates stay the same)
  function hiDPI(c, w, hh) { c.width = w * HR; c.height = hh * HR; var g = c.getContext('2d'); g.setTransform(HR, 0, 0, HR, 0, 0); g.imageSmoothingEnabled = false; return g; }

  // face overlays, in the fine (HEAD) grid: c = 0..31, r = 0..47
  function hp(x, y, c, r, col) { ctx.fillStyle = col; ctx.fillRect((x | 0) + (c + 2) / HR, (y | 0) + (r + 2) / HR, 1 / HR, 1 / HR); }
  function hl(x, y, c0, c1, r, col) { for (var c = c0; c <= c1; c++) hp(x, y, c, r, col); }
  function fpx(x, y, c, r, col) { hp(x, y, c * 2, r * 2, col); hp(x, y, c * 2 + 1, r * 2, col); hp(x, y, c * 2, r * 2 + 1, col); hp(x, y, c * 2 + 1, r * 2 + 1, col); }
  // dark brows, thin gunmetal square frames with clear lenses, narrow smiling eyes, a hint of a nose
  function glasses(x, y, glint, blink) {
    var F = '#5d616b', Fd = '#41444c', E = '#2a1d16', B = '#2b2420';
    hl(x, y, 9, 13, 10, B); hl(x, y, 18, 22, 10, B); hp(x, y, 8, 11, B); hp(x, y, 23, 11, B);
    [[8, 14], [17, 23]].forEach(function (l) {
      hl(x, y, l[0] + 1, l[1] - 1, 12, F); hl(x, y, l[0] + 1, l[1] - 1, 17, Fd);
      for (var r = 13; r <= 16; r++) { hp(x, y, l[0], r, F); hp(x, y, l[1], r, Fd); }
      hl(x, y, l[0] + 1, l[1] - 1, 13, 'rgba(255,255,255,.10)');
    });
    hl(x, y, 15, 16, 13, F);                     // bridge
    hl(x, y, 6, 7, 13, F); hl(x, y, 24, 25, 13, F); // arms to the ears
    if (blink) { hl(x, y, 10, 12, 15, E); hl(x, y, 19, 21, 15, E); }
    else {
      hl(x, y, 10, 12, 14, E); hl(x, y, 10, 12, 15, E); hp(x, y, 9, 15, E);
      hl(x, y, 19, 21, 14, E); hl(x, y, 19, 21, 15, E); hp(x, y, 22, 15, E);
      hp(x, y, 11, 14, '#f4efe6'); hp(x, y, 20, 14, '#f4efe6');
    }
    if (glint) { hp(x, y, 21, 13, '#ffffff'); hp(x, y, 22, 14, '#ffffff'); }
    hp(x, y, 16, 18, '#e0ae8b'); hl(x, y, 15, 16, 19, '#d39b78'); // nose
  }
  function mouth(x, y, kind) {
    var M = '#8a4436', I = '#b4473a';
    if (kind === 'happy') { hp(x, y, 11, 19, M); hp(x, y, 12, 20, M); hl(x, y, 13, 18, 21, M); hp(x, y, 19, 20, M); hp(x, y, 20, 19, M); }
    else if (kind === 'sad') { hl(x, y, 13, 18, 21, M); hp(x, y, 12, 22, M); hp(x, y, 19, 22, M); }
    else if (kind === 'open') { hl(x, y, 14, 17, 20, M); hp(x, y, 13, 21, M); hp(x, y, 18, 21, M); hl(x, y, 14, 17, 21, I); hl(x, y, 14, 17, 22, M); }
    else { hp(x, y, 12, 20, M); hl(x, y, 13, 18, 21, M); hp(x, y, 19, 20, M); } // his usual closed-mouth smile
  }
  function closedEyes(x, y) {
    var E = '#3a2a22';
    hp(x, y, 9, 14, E); hl(x, y, 10, 12, 15, E); hp(x, y, 13, 14, E);
    hp(x, y, 18, 14, E); hl(x, y, 19, 21, 15, E); hp(x, y, 22, 14, E);
    hl(x, y, 9, 13, 10, '#2b2420'); hl(x, y, 18, 22, 10, '#2b2420');
  }

  function drawJelly(x, y, o) {
    o = o || {};
    drawSprite(ctx, S.outfit, x, y);
    if (S.sick) { ctx.globalAlpha = 0.3; rect(x + 4, y + 5, 10, 8, '#6fae4f'); ctx.globalAlpha = 1; fpx(x, y, 14, 6, '#7ec3ff'); fpx(x, y, 14, 7, '#7ec3ff'); }
    if (o.eyesClosed) closedEyes(x, y); else glasses(x, y, o.glint, o.blink);
    if (o.blush) { hl(x, y, 7, 9, 19, '#ef9a9a'); hl(x, y, 22, 24, 19, '#ef9a9a'); }
    mouth(x, y, o.mouth || 'flat');
  }

  /* ------------------------------------------------------------------ props */
  var ICON = {
    heart: ['.r.r.', 'rrrrr', 'rrrrr', '.rrr.', '..r..'],
    z: ['zzzz', '..z.', '.z..', 'zzzz'],
    pork: ['.r.g.r.r.', 'wrrrrrrrw', 'wwwwwwwww', '.wwwwwww.', '..wwwww..'],
    coffee: ['.s.s..', '......', 'wwwww.', 'wbbbww', 'wbbbw.', '.www..'],
    apple: ['...g..', '.rrgr.', 'rrrrrr', 'rrrrrr', 'rrrrrr', '.rr.r.'],
    rice: ['..wwwww..', '.wwwwwww.', 'ccccccccc', '.ccccccc.', '..ccccc..'],
    tea: ['.s.s...', '.......', 'ggggg..', 'gwwggg.', 'ggggg..', '.ggg...'],
    cake: ['...r...', '..www..', '.wwwww.', '.ccccc.', '.rrrrr.', '.ccccc.'],
    pill: ['.rrww.', 'rrrwww', '.rrww.'],
    dish: ['wcwcccw', '.wwwww.', '..www..'],
    laptop: ['..dddddddd..', '..dbccbbbd..', '..dbbbcbbd..', '..dddddddd..', 'dddddddddddd', '.dddddddddd.'],
    drone: ['pp.....pp', '.dd...dd.', '..ddddd..', '...ded...'],
    drone2: ['.pp...pp.', '.dd...dd.', '..ddddd..', '...ded...'],
    pad: ['.ddddddd.', 'dwddddrdd', 'wwwdddrdr', 'dwdddddrd', '.dd...dd.'],
    camera: ['.dd...', 'dddddd', 'dd.ldd', 'dddddd'],
    cap: ['....kkk....', '..kkkkkkk..', 'kkkkkkkkkkk', '..kkkkkkky.', '...kkkkk.y.', '...kkkkk.y.'],
    spark: ['..y..', '..y..', 'yyyyy', '..y..', '..y..'],
    bang: ['wwwww', 'wwrww', 'wwrww', 'wwwww', 'wwrww', 'wwwww']
  };
  var IP = { r: '#e0453a', g: '#3f9b4b', w: '#f6f5ef', b: '#6b4423', s: '#c9ccd2', c: '#d9a36b', d: '#2b2d34',
             l: '#6ab0ff', p: '#9aa0aa', e: '#ff3b3b', k: '#1b1b20', y: '#ffd23f', z: '#e9ecff' };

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
    if (tod === 'day' && S.weather==='rain') { rect(9,9,22,16,'#8496a8');for(var r=0;r<5;r++){var ry=10+((Math.floor(t/180)+r*4)%14);rect(11+r*4,ry,1,3,'#c5e0ef');} }
    else if (tod === 'day' && S.weather==='cloud') {rect(9,9,22,16,'#a7b4c2');rect(12,13,15,5,'#e0e4e6');}
    else if (tod === 'day') { rect(25, 11, 4, 4, '#ffd23f'); rect(11, 17, 7, 2, '#ffffff'); rect(13, 16, 3, 1, '#ffffff'); }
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
    // Purchased furniture is drawn directly into the existing pixel room.
    if (S.furniture.includes('shelf')) { rect(60, 8, 26, 18, '#8a6240'); rect(62, 10, 22, 13, '#e5cfaa'); for (var b=0;b<5;b++) rect(63+b*4, 13+(b%2)*2, 3, 10-(b%2)*2, ['#5f86ba','#b85c5c','#688d65','#c9a342','#8a78ba'][b]); rect(60,24,26,2,'#785333'); }
    if (S.furniture.includes('hamster')) { rect(4,45,24,16,'#805d48'); rect(5,46,22,13,'#ead9b6'); rect(5,57,22,3,'#bda477'); var hx=8+Math.floor((Math.sin(t/850)+1)*5); rect(hx,52,7,5,'#c58b53'); rect(hx+1,51,2,2,'#c58b53'); rect(hx+5,51,2,2,'#c58b53'); px(hx+5,53,'#28242a'); }
    if (S.furniture.includes('rug')) { rect(32,64,30,6,'#7275a9'); rect(35,65,24,4,'#a7aad3'); }
    if(S.devices.includes('light')&&(S.lamp>0||(S.autoLight&&tod!=='day'))){rect(43,4,10,3,'#f7d77f');rect(46,7,4,2,'#fff2b3');}
    if(S.devices.includes('heater')){rect(34,13,17,9,S.heater?'#dfaa88':'#d6d6d6');for(var q=0;q<5;q++)rect(36+q*3,15,1,5,'#a7a9ad');}
    if(S.devices.includes('screen')){rect(44,27,12,8,'#353940');rect(45,28,10,6,'#63bbaa');px(47,30,'#fff');px(50,30,'#fff');}
    if(S.devices.includes('plug')){rect(57,51,5,6,'#e3e5e6');px(59,52,S.plugOn?'#74c991':'#888');}
    if(S.devices.includes('echo')){rect(35,31,6,5,'#353940');rect(35,31,6,1,'#55cce5');}
    if(S.devices.includes('air')){rect(57,29,7,5,'#d4d9dc');rect(58,30,5,2,'#79b689');}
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
    drawSprite(ctx, S.outfit, hx, hy);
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
    var scene=S.scene;
    if(scene==='lab'){rect(0,0,W,H,'#c2d0dc');rect(0,62,W,10,'#6e7782');rect(5,8,27,16,'#343c4a');rect(7,10,23,12,'#75aeca');for(var i=0;i<5;i++)rect(9+i*4,12+i%2*3,3,2,'#dbf3ef');rect(64,20,25,28,'#626a75');rect(67,23,19,20,'#dfe5e9');grid(ICON.drone,IP,68,28);rect(5,52,26,4,'#8a6240');grid(ICON.laptop,IP,9,45);}
    else if(scene==='garage'){rect(0,0,W,H,'#b5b7bd');rect(0,62,W,10,'#747780');rect(55,5,38,32,'#87909a');for(var i=7;i<35;i+=5)rect(56,i,36,1,'#646c76');rect(4,43,28,13,'#d5d9dd');rect(9,37,16,7,'#d5d9dd');rect(11,39,12,4,'#739ab8');rect(7,54,5,5,'#22242b');rect(23,54,5,5,'#22242b');}
    else if(scene==='travel'){rect(0,0,W,H,'#a5d2e6');rect(0,40,W,32,'#7ca770');rect(0,61,W,11,'#818690');rect(0,66,W,1,'#efdfaa');rect(72,9,6,6,'#f7da7c');if(S.lastTrip==='cornwall'){rect(0,41,96,16,'#65a6cf');rect(0,48,29,13,'#d0bd8f');}else{for(var i=0;i<4;i++){rect(5+i*24,27,14,17,'#b7846f');rect(7+i*24,25,10,2,'#6a5152');}}}
    else if(scene==='kitchen'){rect(0,0,W,H,'#e4ddcc');rect(0,62,W,10,'#ad967c');rect(5,34,25,27,'#a78460');rect(5,33,25,3,'#737982');rect(65,26,24,35,'#dedfe2');rect(65,39,24,2,'#999');rect(68,32,2,6,'#777');grid(ICON.rice,IP,12,27);}
    else room(t);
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
    if (a && /pat|game|drone|photo|grad|spin|pill/.test(a.type)) o.mouth = 'happy';
    if (a && a.type === 'pat') o.blush = true;
    if (a && a.type === 'no') o.mouth = 'sad';
    drawJelly(x, y, o);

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
      } else if (a.type === 'drone') {
        var dx = 8 + (W - 28) * (0.5 + 0.5 * Math.sin(at / 520)), dy = 6 + 4 * Math.sin(at / 230);
        grid(frame % 2 ? ICON.drone : ICON.drone2, IP, dx, dy);
      } else if (a.type === 'drive') {
        var cx = 5 + Math.round(p * 65); rect(cx,48,19,9,'#b8bcc6'); rect(cx+4,44,10,5,'#b8bcc6'); rect(cx+5,45,7,3,'#6a9dc5'); rect(cx+3,55,4,4,'#27282c'); rect(cx+13,55,4,4,'#27282c');
      } else if (a.type === 'music') {
        rect(x+2,y+4,2,8,'#5a5e72'); rect(x+14,y+4,2,8,'#5a5e72'); rect(x+3,y+2,11,2,'#5a5e72'); for(var n=0;n<3;n++){var ny=y-3-Math.round(((p+n/3)%1)*12);rect(x+7+n*6,ny,1,4,'#855db5');rect(x+5+n*6,ny+3,3,2,'#855db5');}
      } else if (a.type === 'print') {
        rect(65,34,23,24,'#36383e'); rect(68,37,17,16,'#dce5df'); rect(70,51,13,2,'#6d737a'); rect(72,51-Math.floor(p*10),9,Math.floor(p*10),'#e28443'); rect(71+Math.floor(frame%9),39,2,3,'#3a3d42');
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
    if (f !== lastFrame) { lastFrame = f; draw(now); if (bannerCv && !document.hidden) drawBanner(now); }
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
    daily(); checkBadges(); hud();
    if (typeof extraSummary !== 'undefined' && extraSummary) {
      var info = L('Coins: ' + S.coins, '金币：' + S.coins) + ' · ' + L('Papers: ' + S.papers, '论文：' + S.papers) + ' · ' + L('Research: ' + S.research + '/100', '研究成果：' + S.research + '/100') + ' · ' + L('Auto: '+(S.autoLife?'on':'off'),'自主：'+(S.autoLife?'开':'关'));
      if (extraSummary.innerHTML !== info) extraSummary.innerHTML = info;
    }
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
      say: [['Crunchy. Healthy-ish 🍎', '嘎嘣脆，算健康吧 🍎']] },
    {id:'rice',icon:'rice',emoji:'🍚',en:'Rice bowl',zh:'盖饭',d:{hunger:30,mood:6},dish:true,say:[['Proper lunch!', '好好吃顿饭！']]},
    {id:'tea',icon:'tea',emoji:'🍵',en:'Tea',zh:'喝茶',d:{hunger:5,mood:8,energy:8},say:[['A little break.', '休息一下。']]},
    {id:'kungpao',icon:'rice',emoji:'🥘',en:'Kung pao chicken',zh:'宫保鸡丁',d:{hunger:35,mood:10},dish:true,say:[['A little spicy!','香辣下饭！']]},
    {id:'guobaorou',icon:'pork',emoji:'🍖',en:'Crispy sweet & sour pork',zh:'锅包肉',d:{hunger:38,mood:18},dish:true,say:[['Crunchy!','外酥里嫩！']]},
    {id:'soy',icon:'tea',emoji:'🥛',en:'Soy milk',zh:'豆奶',d:{hunger:12,mood:3,energy:6},say:[['Daily soy milk.','今天也喝豆奶。']]},
    {id:'hotpot',icon:'pork',emoji:'🍲',en:'Hot pot',zh:'火锅',d:{hunger:55,mood:22},dish:true,say:[['More hot pot!','再涮一点！']]},
    {id:'cake',icon:'cake',emoji:'🍰',en:'Cake',zh:'蛋糕',d:{hunger:20,mood:15},say:[['Dessert time!', '甜品时间！']]}
  ];
  var DOCTOR = { id: 'pill', emoji: '💊', en: 'See the doctor', zh: '看医生' };
  var GAMES = [
    { id: 'photo', emoji: '📷', en: 'Photo walk', zh: '扫街拍照', d: { mood: 20, energy: -8, hunger: -4 },
      say: [['Say cheese 📷', '茄子～📷'], ['Friends > compositions', '朋友比构图重要']] },
    { id: 'game', emoji: '🎮', en: 'PS5', zh: '打 PS5', d: { mood: 25, energy: -10, hunger: -5 },
      say: [['One more round…', '再来一局……'], ['GG!', 'GG！']] },
    { id: 'drone', emoji: '🚁', en: 'Fly a drone', zh: '飞无人机', d: { mood: 22, energy: -8, hunger: -4 },
      say: [['Look, it flies! 🚁', '看，飞起来了！🚁'], ['Smooth landing 😎', '稳稳落地 😎']] },
    {id:'drive',animation:'drive',emoji:'🚗',en:'Drive the Jazz',zh:'开 Jazz 兜风',d:{mood:24,energy:-7,hunger:-4},say:[['Time for a drive!', '出门兜风！']]},
    {id:'music',animation:'music',emoji:'🎧',en:'Listen to music',zh:'听音乐',d:{mood:17,energy:-2,hunger:-2},say:[['Favourite track.', '最喜欢的歌。']]},
    {id:'print',animation:'print',emoji:'🛠️',en:'3D print',zh:'玩 3D 打印',d:{mood:16,energy:-6,hunger:-3},say:[['First layer looks good!', '首层打印成功！']]}
  ];
  var STUDY = [['Reading papers 📄', '在读论文 📄'], ['Simulation crashed. Again.', '仿真又崩了。'], ['Supervisor: good progress!', '导师：进展不错！'],
               ['Debugging at 2am', '凌晨两点在 debug'], ['Writing the literature review', '在写文献综述'], ['Soldering a new board 🔧', '在焊新板子 🔧']];
  var IDLE = [["Thinking about drones 🚁", '在想无人机 🚁'], ['Trying to be the laziest person alive 😴', '力争全世界最懒的人 😴'],
              ['Photo walk this weekend? 📷', '周末去扫街拍照？📷'], ['Fancy a drive later? 🚗', '待会儿去兜风？🚗'],
              ['Which Walkman today? 🎧', '今天用哪台随身听？🎧'], ['Did I water the plants? 🌱', '我浇花了吗？🌱'], ['Should I buy another ESP32?', '要不要再买个 ESP32？'], ['The heating bill again…', '暖气电费又来了……'], ['I should appeal that parking ticket.', '停车罚单？我要申诉！']];
  var ASLEEP = ['Zzz… (he\'s asleep)', 'Zzz……（睡着了）'];

  function doFeed(o) {
    if (o.id === 'pill') {
      S.sick = false; start('pill', 1800); apply({ mood: 5, hunger: Math.max(0, Math.ceil(25-S.hunger)), clean: Math.max(0, Math.ceil(25-S.clean)) }); if(S.dishes>=5) S.dishes=4; say('Feeling better already 💊', '感觉好多了 💊'); return;
    }
    if (o.id === 'coffee' && S.energy >= 95) return refuse('Already buzzing ⚡', '已经很精神了 ⚡');
    if (o.id !== 'coffee' && S.hunger >= 95) return refuse("I'm full, really", '真的吃不下了');
    S.scene='kitchen'; S.meals++; daily().feed++; start('eat', 2200, { icon: o.icon }); apply(o.d);
    var line = pick(o.say); say(line[0], line[1]);
    if (o.dish) S.dishes = Math.min(5, S.dishes + (o.id==='hotpot'?2:1)); checks();
  }
  function doPlay(o) {
    if (S.sick) return refuse('Not feeling well…', '不太舒服……');
    if (S.energy < 15) return refuse('Too tired to play', '累了，玩不动');
    if(o.id==='drive'&&!driveCar(12))return; S.scene=o.id==='drive'?'garage':'home'; S.plays++; daily().play++; earn(3); start(o.animation || o.id, o.id === 'drone' ? 3200 : 2600); apply(o.d);
    var line = pick(o.say); say(line[0], line[1]);
  }
  function doStudy() {
    // Study only in the evening and at night (local time, 18:00–07:00).
    if (hourKind() === 'day') { S.refusals++; return refuse("It's too nice outside! I don't want to study, I want to play!", '白天这么好，我不学，我要玩'); }
    if (S.sick) return refuse('Not feeling well…', '不太舒服……');
    if (S.hunger < 25) return refuse("Can't think on an empty stomach", '饿着肚子学不进去');
    if (S.energy < 20) return refuse('Brain.exe not responding', '大脑停止响应');
    var gain = 8 + Math.floor(Math.random() * 5);
    S.studies++; daily().study++; S.research = clamp(S.research + gain); earn(8);
    if(new Date().getHours()===2)S.nightStudy++;
    var failed=Math.random()<0.16; if(failed){S.failures++;S.failStreak++;}else{S.failStreak=0;S.projects[S.project]=clamp((S.projects[S.project]||0)+gain);}
    S.scene='lab';
    start('study', 2600); apply({ phd: gain, energy: -10, hunger: -6, mood: -3 });
    var project=PROJECTS.find(function(p){return p.id===S.project;})||PROJECTS[0]; var line = failed?project.fail:pick(project.lines.concat(STUDY)); say(line[0], line[1]);
    if (S.phd >= 100) graduate();
  }
  function graduate() {
    S.phd = 0; S.grads++; earn(60); S.mood = clamp(S.mood + 30);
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
    S.dishes = 0; S.cleans++; earn(4);
    apply({ clean: Math.round(100 - S.clean), mood: 3 }); S.clean=100; say('Sparkling ✨', '干干净净 ✨');
  }
  function doWear() {
    S.outfit = S.owned[(S.owned.indexOf(S.outfit) + 1) % S.owned.length]; start('spin', 800);
    var o = OUTFITS[S.outfit]; say(o.en, o.zh); save();
  }
  var lastPat = 0;
  function pat() {
    if (S.asleep) return say(ASLEEP[0], ASLEEP[1]);
    if (busy() || Date.now() - lastPat < 900) return;
    lastPat = Date.now(); S.pats++; S.mood = clamp(S.mood + 3); start('pat', 1200);
    var l = pick([['Hehe', '嘿嘿'], ['Thanks 😊', '谢谢 😊'], ['Again!', '再摸一下！'], ['My hair! 😆', '发型！😆']]);
    say(l[0], l[1], 1500); render(); save();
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
      var b = document.createElement('button'); b.type = 'button'; b.className = 'pj-tile';
      var chips = o.d ? Object.keys(o.d).map(function (k) { return '<em class="' + (o.d[k] > 0 ? 'up' : 'down') + '">' + { hunger: '🍜', mood: '💛', energy: '⚡', clean: '🫧', phd: '🎓' }[k] + (o.d[k] > 0 ? '+' : '') + o.d[k] + '</em>'; }).join('') : '';
      b.innerHTML = '<i aria-hidden="true">' + o.emoji + '</i><span>' + L(o.en, o.zh) + '</span><small>' + chips + '</small>';
      b.addEventListener('click', function () { closeMenu(); if (S.asleep || busy()) return; (kind === 'feed' ? doFeed : doPlay)(o); render(); save(); });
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
    if (!confirm(isZh() ? '确定要重新开始吗？口袋金桔会回到第一天。' : 'Start over? Pocket Jelly goes back to day one.')) return;
    S = fresh(); act = null; closeMenu(); game = null; memToken++; showTab('daily', true); lastPat = 0; save(); render(); say('Hi! I\'m Pocket Jelly 👋', '你好！我是口袋金桔 👋');
  });

  /* ------------------------------------------------------------------ pocket jelly plus */
  var PROJECTS=[
    {id:'morph',icon:'🚁',en:'Morphing quadrotor',zh:'可变形四旋翼',fail:['Simulation crashed again.','仿真又崩了。'],lines:[['Running simulations.','在跑仿真。'],['Testing on the real drone.','在真机上测试。']]},
    {id:'ear',icon:'👂',en:'Obstacle-avoidance ear',zh:'避障耳朵',fail:['The data did not record.','数据没录上。'],lines:[['Collecting data.','在采集数据。'],['Running experiments.','在做实验。']]},
    {id:'swarm',icon:'🤖',en:'Swarm robots',zh:'集群机器人',fail:['A robot wandered off.','有个机器人跑丢了。'],lines:[['Evolving new behaviours.','在进化新行为。']]},
    {id:'writing',icon:'✍️',en:'Paper writing',zh:'论文写作',fail:['LaTeX compilation failed.','LaTeX 又编译失败了。'],lines:[['Revising the introduction.','修改论文引言。']]}
  ];
  if (S.projects && S.projects.bird != null) { S.projects.swarm = Math.max(S.projects.swarm || 0, S.projects.bird); delete S.projects.bird; }
  if (S.project === 'bird') S.project = 'swarm';
  var JOURNALS=[{id:'basic',en:'Practice paper',zh:'练习投稿',prob:.75,minutes:2,reward:80},{id:'icra',en:'ICRA',zh:'ICRA',prob:.60,minutes:4,reward:110},{id:'iros',en:'IROS',zh:'IROS',prob:.65,minutes:3,reward:100},{id:'ral',en:'RA-L',zh:'RA-L',prob:.50,minutes:6,reward:150},{id:'tmech',en:'T-MECH',zh:'T-MECH',prob:.40,minutes:8,reward:220}];
  var TRIPS=[{id:'bristol',en:'Bristol',zh:'布里斯托',km:12},{id:'bath',en:'Bath',zh:'巴斯',km:45},{id:'cornwall',en:'Cornwall',zh:'康沃尔',km:320},{id:'london',en:'London',zh:'伦敦',km:360},{id:'stonehenge',en:'Stonehenge',zh:'巨石阵',km:130},{id:'costco',en:'Costco',zh:'Costco',km:18},{id:'ikea',en:'IKEA',zh:'宜家',km:15}];
  var COLLECT=[['walkman','Walkman','随身听',45],['thinkpad','ThinkPad','ThinkPad 笔记本',120],['garmin','Garmin','Garmin 手表',85],['esp32','ESP32','ESP32 开发板',12],['epaper','E-paper','墨水屏',30],['nokia','Retro Nokia','复古诺基亚',35],['camera','Camera','相机',100],['ps5','PS5','PS5',140],['printer','3D printer','3D 打印机',130],['radio','Pocket radio','迷你收音机',25],['ipod','iPod','iPod',65],['minidisc','MiniDisc','MD 随身听',90]];
  var DEVICES=[['light','Smart lamp','智能灯',25],['heater','Panel heater','电暖气',45],['echo','Echo Dot','Echo Dot',35],['screen','ESP32 display','ESP32 小屏幕',30],['air','Air monitor','空气质量传感器',40],['plug','Smart plug','智能插座',20]];
  function driveCar(km){var fuel=km*.12;if(S.fuel<fuel){refuse('Need to refuel!','油量不足，先加油吧！');return false;}if(S.serviceKm>=1000){refuse('Time for a service.','该保养汽车啦。');return false;}S.fuel=Math.max(0,S.fuel-fuel);S.mileage+=km;S.serviceKm+=km;S.carClean=clamp(S.carClean-km*.04);return true;}
  function weather(){if(S.weatherDay!==dayKey()){S.weatherDay=dayKey();S.weather=pick(['clear','rain','cloud']);}return S.weather;}
  function stock(){if(S.stockDay!==dayKey()){S.stockDay=dayKey();var a=COLLECT.filter(function(c){return !S.collections.includes(c[0]);});S.stock=[];while(a.length&&S.stock.length<5)S.stock.push(a.splice(Math.floor(Math.random()*a.length),1)[0][0]);}return S.stock;}
  function ready(){if(S.asleep){say(ASLEEP[0],ASLEEP[1]);return false;}if(busy())return false;if(S.sick){refuse('Not feeling well…','不太舒服……');return false;}return true;}
  function eventOfDay(){if(S.eventDay===dayKey())return;S.eventDay=dayKey();var month=new Date().getMonth(),date=new Date().getDate();var ev=month===11&&date>=24&&date<=26?['Christmas gift','圣诞礼物',25]:pick([['Supervisor meeting went well','组会顺利结束',8],['Found a forgotten coin','发现一枚忘记的金币',5],['Rainy Bristol day','布里斯托又下雨了',0],['A great print first layer','3D 打印首层成功',5]]);earn(ev[2]);S.events.unshift({en:ev[0],zh:ev[1],reward:ev[2]});S.events=S.events.slice(0,7);}
  var BADGES = [
    ['firstmeal','First meal','第一顿饭',function(){return S.meals>=1;}],
    ['scholar','Bookworm','论文读者',function(){return S.studies>=10;}],
    ['doctor','Dr. Jelly','刘博士',function(){return S.grads>=1;}],
    ['paper','Published author','论文发表',function(){return S.papers>=1;}],
    ['rich','Savings master','储蓄达人',function(){return S.coins>=200;}],
    ['friend','Best friends','最佳伙伴',function(){return S.pats>=20;}],
    ['home','Home decorator','家居达人',function(){return S.furniture.length>=3;}],
    ['week','One week together','相伴一周',function(){return Date.now()-S.born>=7*DAY;}],
    ['nightowl','Night researcher','深夜科研人',function(){return S.nightStudy>0;}],['refuse','No daytime study','拒绝内卷',function(){return S.refusals>=10;}],['crash','Simulation disaster','科研事故',function(){return S.failStreak>=3;}],['reviewer','Reviewer two','审稿人二号',function(){return S.rejectStreak>=3;}],['driver','Jazz driver','日本车车主',function(){return S.mileage>=1000;}],['traveller','Road tripper','自驾达人',function(){return S.visits.length>=5;}],['gadgets','Gadget collector','电子产品收藏家',function(){return S.collections.length>=10;}],['smart','Smart home','智能家居达人',function(){return S.devices.length>=6;}],['hamcare','Hamster servant','仓鼠的仆人',function(){return S.hamsterStreak>=30;}],['electric','Electricity bill','电费刺客',function(){return S.heaterHours>=24;}],['eternal','Eternal PhD','永远的博士生',function(){return S.grads>=10;}],['autonomous','Independent Jelly','独立生活',function(){return S.autoCount>=20;}]
  ];
  function checkBadges() { BADGES.forEach(function(b){if (!S.badges.includes(b[0]) && b[3]()) S.badges.push(b[0]);}); }
  function processReview() {
    if (!S.reviewAt || Date.now()<S.reviewAt) return;
    S.reviewAt=0; var j=JOURNALS.find(function(j){return j.id===S.reviewJournal;})||JOURNALS[0]; S.lastJournal=j.id;
    if (Math.random()<j.prob) { S.papers++; S.published[j.id]=(S.published[j.id]||0)+1; earn(j.reward); S.reviewNotice=1; S.rejectStreak=0; }
    else { S.rejected++; S.rejectStreak++; S.research=Math.max(S.research,60); S.reviewNotice=2; }
    save();
  }
  var SHOP = [
    {id:3,kind:'outfit',price:30,en:'Lab coat',zh:'白大褂'},
    {id:4,kind:'outfit',price:35,en:'Pyjamas',zh:'星星睡衣'},
    {id:5,kind:'outfit',price:60,en:'Formal suit',zh:'正式西装'},
    {id:6,kind:'outfit',price:45,en:'Maid outfit',zh:'女仆装'},
    {id:7,kind:'outfit',price:35,en:'Christmas jumper',zh:'圣诞毛衣'},
    {id:'shelf',kind:'furniture',price:45,en:'Bookshelf',zh:'书架'},
    {id:'rug',kind:'furniture',price:35,en:'Rug',zh:'地毯'},
    {id:'hamster',kind:'furniture',price:80,en:'Hamster home',zh:'仓鼠小窝'}
  ];
  /* ------------------------------------------------------------------ app panel: tabs, cards, animated pixel banners */
  var extraSummary = null;
  var tabsEl = root.querySelector('.pj-tabs');
  var extraPanel = root.querySelector('.pj-view-body');
  var BW = 160, BH = 48;
  var bannerCv = root.querySelector('.pj-banner'), bctx = hiDPI(bannerCv, BW, BH);
  var currentTab = 'daily', game = null, reviewStatus = null, memEls = null;

  function h(tag, cls, html, parent) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; if (parent) parent.appendChild(e); return e; }
  function btn(parent, en, zh, fn, disabled, cls) { var b = h('button', cls || 'pj-btn', L(en, zh), parent); b.type = 'button'; b.disabled = !!disabled; b.addEventListener('click', function () { fn(); }); return b; }
  function line(en, zh, cls) { return h('p', cls || 'pj-note', L(en, zh), extraPanel); }
  function section(en, zh) { return h('h3', 'pj-h', L(en, zh), extraPanel); }
  function cards(cls) { return h('div', 'pj-cards ' + (cls || ''), null, extraPanel); }
  function row() { return h('div', 'pj-row', null, extraPanel); }
  function card(parent, o) {
    var c = h(o.onClick ? 'button' : 'div', 'pj-card' + (o.on ? ' on' : '') + (o.dim ? ' dim' : '') + (o.cls ? ' ' + o.cls : ''), null, parent);
    if (o.onClick) { c.type = 'button'; c.disabled = !!o.disabled; c.addEventListener('click', o.onClick); }
    var art = h('span', 'pj-art', null, c);
    if (o.canvas) art.appendChild(o.canvas); else art.textContent = o.icon || '';
    if (o.tint) art.style.background = o.tint;
    h('span', 'pj-card-t', L(o.en, o.zh), c);
    if (o.subEn != null) h('span', 'pj-card-s', L(o.subEn, o.subZh), c);
    if (o.bar != null) h('span', 'pj-mini', '<i style="width:' + Math.round(o.bar) + '%"></i>', c);
    if (o.tag) h('span', 'pj-card-tag', L(o.tag[0], o.tag[1]), c);
    return c;
  }
  function meter(parent, icon, en, zh, v, color) {
    return h('div', 'pj-meter', '<span class="pj-meter-i">' + icon + '</span><span class="pj-meter-l">' + L(en, zh) + '</span>' +
      '<span class="pj-mini"><i style="width:' + Math.round(v) + '%;background:' + color + '"></i></span><b>' + Math.round(v) + '%</b>', parent);
  }
  function refresh() { render(); save(); showTab(currentTab, true); }
  function mk(w, hh) { var c = document.createElement('canvas'); c.width = w; c.height = hh; return c; }
  function R(g, x, y, w, hh, c) { g.fillStyle = c; g.fillRect(x | 0, y | 0, w, hh); }
  function gridOn(g, rows, pal, x, y) { for (var r = 0; r < rows.length; r++) for (var c = 0; c < rows[r].length; c++) { var col = pal[rows[r][c]]; if (col) R(g, x + c, y + r, 1, 1, col); } }
  function withCtx(g, fn) { var old = ctx; ctx = g; try { fn(); } finally { ctx = old; } }
  // a little portrait of him in any outfit (used for the shop and the header)
  function avatar(i, faceOnly) {
    var c = document.createElement('canvas'), g = hiDPI(c, 18, faceOnly ? 15 : 26);
    withCtx(g, function () { drawSprite(ctx, i, 0, 0); glasses(0, 0, false, false); mouth(0, 0, 'happy'); });
    return c;
  }

  /* ---- postcards: a tiny pixel picture of every road-trip destination */
  function postcard(t) {
    var c = mk(64, 40), g = c.getContext('2d');
    var sky = function (a, b) { R(g, 0, 0, 64, 40, a); R(g, 0, 14, 64, 26, b); };
    if (t.id === 'bristol') { sky('#8fd0f5', '#b9e3f7'); R(g, 0, 24, 18, 16, '#4f8a4f'); R(g, 46, 24, 18, 16, '#4f8a4f'); R(g, 18, 32, 28, 8, '#3d6f9e');
      R(g, 14, 10, 3, 16, '#d8cfc0'); R(g, 47, 10, 3, 16, '#d8cfc0'); R(g, 14, 21, 36, 2, '#6b5a4e');
      for (var x = 17; x < 47; x++) { var y = 11 + Math.round(Math.pow((x - 32) / 15, 2) * 9); R(g, x, y, 1, 1, '#6b5a4e'); if (x % 3 === 0) R(g, x, y, 1, 21 - y, '#9a8b7e'); } }
    else if (t.id === 'bath') { sky('#a8d8f0', '#cfe9f5'); for (var i = 0; i < 4; i++) { R(g, 2 + i * 16, 12 + (i % 2) * 3, 14, 28, '#e4c68b'); for (var w = 0; w < 3; w++) for (var r = 0; r < 3; r++) R(g, 4 + i * 16 + w * 4, 16 + (i % 2) * 3 + r * 7, 2, 4, '#7b6a52'); } R(g, 0, 36, 64, 4, '#8c7a5a'); }
    else if (t.id === 'cornwall') { sky('#7cc7ef', '#a9dcf3'); R(g, 0, 20, 64, 20, '#2f86c4'); R(g, 0, 31, 64, 9, '#e8d6a4'); R(g, 44, 12, 20, 22, '#6f8f53'); R(g, 50, 9, 14, 6, '#6f8f53');
      for (var k = 0; k < 6; k++) R(g, 3 + k * 7, 24 + (k % 2) * 3, 4, 1, '#d5eef9'); R(g, 10, 6, 6, 6, '#ffd46b'); }
    else if (t.id === 'london') { sky('#f3a96b', '#f9cf8f'); R(g, 0, 30, 64, 10, '#4b6f9a'); R(g, 0, 26, 64, 4, '#7a6a5e'); R(g, 26, 4, 8, 26, '#c7a46a'); R(g, 28, 0, 4, 5, '#8c6f44');
      R(g, 27, 8, 6, 6, '#f6efd9'); R(g, 29, 10, 1, 2, '#333'); R(g, 30, 10, 2, 1, '#333'); R(g, 6, 18, 14, 8, '#a98f66'); R(g, 42, 16, 16, 10, '#a98f66'); }
    else if (t.id === 'stonehenge') { sky('#b5cfe0', '#d9e6ee'); R(g, 0, 26, 64, 14, '#7da45a'); [[8, 14], [18, 12], [30, 14], [42, 12], [52, 14]].forEach(function (s, n) { R(g, s[0], s[1], 5, 26 - s[1] + 2, '#9a9a92'); R(g, s[0] + 1, s[1] + 2, 1, 8, '#7d7d76'); if (n < 4 && n % 2 === 0) R(g, s[0] - 1, s[1] - 2, 17, 3, '#8b8b84'); }); }
    else if (t.id === 'costco') { sky('#9fd3f2', '#cbe7f7'); R(g, 0, 30, 64, 10, '#5d6168'); for (var l = 2; l < 64; l += 8) R(g, l, 34, 4, 1, '#e8e8e8'); R(g, 6, 12, 52, 18, '#c9cdd2'); R(g, 6, 12, 52, 4, '#d23b3b'); R(g, 6, 16, 52, 2, '#2f5fb3'); R(g, 28, 22, 8, 8, '#3a3f47'); }
    else { sky('#9fd3f2', '#cbe7f7'); R(g, 0, 30, 64, 10, '#5d6168'); R(g, 8, 10, 48, 20, '#2c5fb2'); R(g, 8, 14, 48, 3, '#f4cf3a'); R(g, 28, 22, 8, 8, '#1d3f7a'); for (var q = 2; q < 64; q += 10) R(g, q, 35, 5, 1, '#f4cf3a'); }
    R(g, 0, 0, 64, 1, '#ffffff66'); R(g, 0, 39, 64, 1, '#00000033');
    return c;
  }

  /* ---- banners: one small animated pixel scene per tab */
  var JAZZ = ['..PPPPPPPPPP......', '.PGGGGGPGGGGP.....', '.PGGGGGPGGGGGP....', 'PPPPPPPPPPPPPPPPP.', 'PPPPPPPPPPPPPPPPPh', 'PPPPPPPPPPPPPPPPPP', '..kkk.......kkk...', '..kkk.......kkk...'];
  var JP = { P: '#c3c8d2', G: '#5b8fc2', h: '#fff3b0', k: '#1d1e24' };
  var GADGET_COL = { walkman: '#c0392b', thinkpad: '#222', garmin: '#3a3f47', esp32: '#2b6cb0', epaper: '#e7e5dc', nokia: '#3b6ea5', camera: '#444', ps5: '#f3f3f3', printer: '#e98a2b', radio: '#b38a52', ipod: '#dcdcdc', minidisc: '#7a5fb0' };
  function skyBands(g, tod) {
    var cols = tod === 'day' ? ['#7cc4f0', '#93cff3', '#acdbf6', '#c6e7f9'] : tod === 'dusk' ? ['#6b3f8f', '#c4568a', '#f08a6a', '#ffc27a'] : ['#0f1330', '#181c45', '#232657', '#2e2a63'];
    for (var i = 0; i < 4; i++) R(g, 0, i * 9, BW, 9, cols[i]);
    return cols;
  }
  function drawBanner(t) {
    var g = bctx, f = Math.floor(t / 125), tod = hourKind(), i;
    g.clearRect(0, 0, BW, BH);
    if (currentTab === 'daily' || currentTab === 'life') {
      skyBands(g, tod);
      var hr = new Date().getHours() + new Date().getMinutes() / 60, sx = Math.round(hr / 24 * (BW + 20)) - 10;
      if (tod === 'night') { R(g, sx, 6, 6, 6, '#f6efc6'); R(g, sx + 2, 6, 4, 4, '#181c45'); for (i = 0; i < 8; i++) if ((f + i * 3) % 9) R(g, (i * 37) % BW, 3 + (i * 7) % 14, 1, 1, '#fff'); }
      else R(g, sx, 7, 7, 7, '#ffd84a');
      for (i = 0; i < 3; i++) { var cx = ((t / 90 + i * 70) % (BW + 40)) - 30; R(g, cx, 8 + i * 5, 18, 4, '#ffffffcc'); R(g, cx + 4, 6 + i * 5, 9, 3, '#ffffffcc'); }
      if (S.weather === 'rain' && tod !== 'night') for (i = 0; i < 26; i++) R(g, (i * 23 + f * 2) % BW, (i * 11 + f * 5) % 34, 1, 3, '#d8ecff');
      R(g, 0, 34, BW, 14, '#5f9a52'); R(g, 0, 34, BW, 2, '#78b565');
      if (currentTab === 'life') { R(g, 96, 16, 34, 20, '#e9d9bf'); R(g, 92, 13, 42, 4, '#b5523b'); R(g, 98, 9, 30, 5, '#b5523b'); R(g, 108, 25, 8, 11, '#6b4a33');
        var lit = tod !== 'day'; R(g, 100, 20, 6, 5, lit ? '#ffd76a' : '#9fd3f2'); R(g, 120, 20, 6, 5, lit ? '#ffd76a' : '#9fd3f2');
        R(g, 24, 18, 3, 16, '#6b4a33'); R(g, 17 + Math.round(Math.sin(t / 700)), 10, 17, 10, '#3f8a46'); }
      var wx = ((t / 45) % (BW + 30)) - 20; drawSprite(g, S.outfit, Math.round(wx), 34 - SH + 6 + (f % 2));
    } else if (currentTab === 'research') {
      R(g, 0, 0, BW, BH, '#263152'); R(g, 0, 36, BW, 12, '#6b4a33'); R(g, 0, 36, BW, 2, '#8a6240');
      R(g, 14, 6, 46, 28, '#111520'); R(g, 16, 8, 42, 22, '#0d2b26');
      for (i = 0; i < 40; i++) { var yy = 19 + Math.round(Math.sin((i + f) / 4) * 6 * Math.cos((i - f) / 13)); R(g, 17 + i, yy, 1, 1, '#4ef0b0'); }
      R(g, 34, 30, 6, 6, '#111520'); R(g, 70, 10, 34, 24, '#111520'); R(g, 72, 12, 30, 20, '#1b2240');
      for (i = 0; i < 6; i++) R(g, 74 + (i % 2) * 4, 14 + i * 3, 8 + ((i * 7 + f) % 14), 1, ['#ff6fae', '#ffc46b', '#7fd8ff'][i % 3]);
      R(g, 118, 4, 22, 32, '#3a4566'); for (i = 0; i < 4; i++) { R(g, 120, 6 + i * 7, 18, 5, '#2b3350'); R(g, 134, 8 + i * 7, 2, 1, (f + i) % 3 ? '#4ef0b0' : '#204a3c'); }
      var stack = Math.min(S.papers, 8); for (i = 0; i < stack; i++) R(g, 146, 34 - i * 2, 11, 2, i % 2 ? '#f2efe6' : '#e2ded2');
      var dy = 5 + Math.round(Math.sin(t / 260) * 3), dx = 62 + Math.round(Math.sin(t / 900) * 30);
      gridOn(g, f % 2 ? ICON.drone : ICON.drone2, IP, dx, dy);
    } else if (currentTab === 'car') {
      skyBands(g, tod);
      for (i = 0; i < 4; i++) { var hx = ((i * 60 - t / 60) % 240 + 240) % 240 - 40; R(g, hx, 22, 50, 14, '#6fa35e'); R(g, hx + 10, 18, 30, 6, '#6fa35e'); }
      R(g, 0, 32, BW, 16, '#4b4e57'); R(g, 0, 32, BW, 2, '#8a8d96');
      for (i = 0; i < 6; i++) R(g, ((i * 32 - t / 8) % 192 + 192) % 192 - 16, 40, 12, 1, '#f1e3a0');
      for (i = 0; i < 4; i++) { var tx2 = ((i * 50 - t / 14) % 200 + 200) % 200 - 20; R(g, tx2 + 3, 20, 2, 12, '#6b4a33'); R(g, tx2, 14, 8, 8, '#2f7a3c'); }
      gridOn(g, JAZZ, JP, 70, 27 + (f % 2));
      R(g, 72, 33 + (f % 2), 3, 1, (f % 4 < 2) ? '#8a8d96' : '#1d1e24'); R(g, 82, 33 + (f % 2), 3, 1, (f % 4 < 2) ? '#1d1e24' : '#8a8d96');
    } else if (currentTab === 'shop') {
      R(g, 0, 0, BW, BH, '#3a2350'); R(g, 0, 40, BW, 8, '#2a1840');
      for (i = 0; i < 16; i++) R(g, i * 10, 4, 10, 7, i % 2 ? '#ff2e88' : '#fff2f8'); for (i = 0; i < 16; i++) R(g, i * 10 + 2, 11, 6, 2, i % 2 ? '#ff2e88' : '#fff2f8');
      R(g, 8, 16, 92, 24, '#1f1430'); R(g, 10, 18, 88, 20, '#ffe9c4');
      [3, 5, 7, 4].forEach(function (o, n) { if (OUTFITS[o]) drawSprite(g, o, 14 + n * 21, 17); });
      drawSprite(g, S.outfit, 124, 40 - SH + 1);
      for (i = 0; i < 3; i++) { var p = ((t / 900) + i / 3) % 1; g.globalAlpha = 1 - p; R(g, 112 + i * 14, 30 - p * 24, 3, 3, '#ffc46b'); g.globalAlpha = 1; }
    } else if (currentTab === 'collection') {
      R(g, 0, 0, BW, BH, '#2a1f3d'); for (i = 0; i < 2; i++) { R(g, 8, 20 + i * 20, 144, 3, '#8a6240'); }
      COLLECT.forEach(function (c, n) {
        var x = 12 + (n % 6) * 23, y = 8 + Math.floor(n / 6) * 20, have = S.collections.includes(c[0]);
        if (have) { R(g, x, y, 14, 12, GADGET_COL[c[0]] || '#888'); R(g, x + 2, y + 2, 6, 4, '#ffffff40'); if ((f + n) % 6 < 3) R(g, x + 11, y + 2, 1, 1, '#4ef0b0'); }
        else { R(g, x, y + 11, 14, 1, '#ffffff22'); R(g, x, y, 1, 12, '#ffffff22'); R(g, x + 13, y, 1, 12, '#ffffff22'); }
      });
    } else if (currentTab === 'smart') {
      var on = S.lamp > 0 || (S.autoLight && tod !== 'day');
      R(g, 0, 0, BW, BH, on ? '#4a3a5e' : '#1e1a2c'); R(g, 0, 38, BW, 10, on ? '#6b4f3a' : '#2a2230');
      if (S.devices.includes('light')) { R(g, 76, 0, 1, 8, '#888'); R(g, 70, 8, 13, 5, '#f2d48a'); if (on) { g.globalAlpha = .18 + .04 * Math.sin(t / 300); g.beginPath(); g.moveTo(70, 13); g.lineTo(83, 13); g.lineTo(110, 38); g.lineTo(43, 38); g.fill(); g.fillStyle = '#ffe9a8'; g.fill(); g.globalAlpha = 1; } }
      R(g, 12, 18, 30, 20, S.heater ? '#e3a17e' : '#cfd2d8'); for (i = 0; i < 6; i++) R(g, 15 + i * 4, 21, 2, 14, '#a7a9ad');
      if (S.heater) for (i = 0; i < 4; i++) R(g, 16 + i * 7 + Math.round(Math.sin(t / 200 + i) * 1.5), 8 + ((f + i * 3) % 8), 1, 3, '#ffb27a');
      R(g, 120, 14, 26, 16, '#14161c'); R(g, 122, 16, 22, 12, S.devices.includes('screen') ? '#1d6b5e' : '#26282f');
      if (S.devices.includes('screen')) { R(g, 125, 19, 3, 6, '#cff'); R(g, 130, 19, 3, 6, '#cff'); R(g, 135, 19, 3, 6, f % 8 < 4 ? '#cff' : '#1d6b5e'); }
      if (S.devices.includes('echo')) { R(g, 96, 30, 10, 8, '#2b2d34'); R(g, 96, 30, 10, 1, f % 4 < 2 ? '#3fd0ff' : '#1d7a9a'); }
      if (S.devices.includes('plug')) { R(g, 150, 30, 6, 7, '#e6e6e6'); R(g, 152, 32, 2, 1, S.plugOn ? '#4ef08a' : '#999'); }
    } else if (currentTab === 'hamster') {
      R(g, 0, 0, BW, BH, '#f3e4c4'); R(g, 0, 38, BW, 10, '#d9bf8a'); for (i = 0; i < BW; i += 8) R(g, i, 0, 1, 38, '#c9b07a66');
      var have = S.furniture.includes('hamster'), cxw = 58, cyw = 22, rr = 15, ang = have ? t / 160 : 0;
      g.strokeStyle = '#8a8f99'; g.lineWidth = 2; g.beginPath(); g.arc(cxw, cyw, rr, 0, Math.PI * 2); g.stroke();
      for (i = 0; i < 6; i++) { var a = ang + i * Math.PI / 3; R(g, cxw + Math.cos(a) * rr - 1, cyw + Math.sin(a) * rr - 1, 2, 2, '#6b707a'); }
      R(g, cxw - 1, cyw, 2, 18, '#8a8f99');
      if (have) { var hb = f % 2; R(g, cxw - 5, cyw + 8 - hb, 10, 6, '#d08a4a'); R(g, cxw - 4, cyw + 6 - hb, 3, 2, '#d08a4a'); R(g, cxw + 2, cyw + 6 - hb, 3, 2, '#d08a4a'); R(g, cxw + 3, cyw + 9 - hb, 1, 1, '#222'); R(g, cxw - 3, cyw + 11 - hb, 6, 2, '#f2d1a8'); }
      R(g, 100, 32, 18, 6, '#c0663f'); R(g, 102, 30, 14, 3, have ? (S.hamsterFood > 30 ? '#e0b44a' : '#8a6a3a') : '#8a6a3a');
      R(g, 130, 6, 8, 22, '#cfe8f5'); R(g, 130, 6 + 22 * (1 - (have ? S.hamsterWater : 0) / 100), 8, 22 * (have ? S.hamsterWater : 0) / 100, '#5fb6e6'); R(g, 133, 28, 2, 6, '#999');
    } else if (currentTab === 'memory') {
      R(g, 0, 0, BW, BH, '#1c1230');
      var C = ['#ff2e88', '#2de2e6', '#ffc46b', '#7b2ff7'], lit = Math.floor(t / 450) % 4;
      for (i = 0; i < 4; i++) { R(g, 34 + i * 24, 12, 20, 20, C[i]); if (i !== lit) { g.globalAlpha = .55; R(g, 34 + i * 24, 12, 20, 20, '#1c1230'); g.globalAlpha = 1; } }
    } else if (currentTab === 'badges') {
      R(g, 0, 0, BW, BH, '#24163a');
      for (i = 0; i < 12; i++) if ((f + i * 5) % 11 < 6) R(g, (i * 41) % BW, (i * 13) % 40 + 2, 1, 1, '#ffe7a8');
      R(g, 70, 8, 20, 14, '#f2c14e'); R(g, 66, 10, 4, 6, '#f2c14e'); R(g, 90, 10, 4, 6, '#f2c14e'); R(g, 77, 22, 6, 6, '#d9a53a'); R(g, 72, 28, 16, 4, '#8a6240');
      var sh = (f * 2) % 40; if (sh < 20) R(g, 70 + sh, 8, 2, 14, '#fff6d0');
      var got = S.badges.length; for (i = 0; i < Math.min(got, 20); i++) R(g, 8 + (i % 10) * 6 + (i >= 10 ? 96 : 0), 38, 4, 4, '#ffc46b');
    }
  }

  /* ---- tabs */
  var TABS = [['daily', '📅', 'Today', '今日'], ['research', '🔬', 'Research', '科研'], ['car', '🚗', 'Road trips', '自驾'], ['shop', '🛍️', 'Shop', '商店'],
              ['collection', '🎧', 'Gadgets', '收藏'], ['smart', '💡', 'Smart home', '智能家居'], ['hamster', '🐹', 'Hamster', '仓鼠'],
              ['memory', '🧠', 'Memory', '记忆'], ['badges', '🏆', 'Badges', '成就'], ['life', '🏠', 'Life', '生活']];
  var tabBtns = TABS.map(function (a) {
    var b = h('button', 'pj-tab', '<i aria-hidden="true">' + a[1] + '</i>' + L(a[2], a[3]), tabsEl);
    b.type = 'button'; b.dataset.tab = a[0]; b.setAttribute('role', 'tab');
    b.addEventListener('click', function () { showTab(a[0]); });
    return b;
  });
  function showTab(tab, force) {
    if (!tab) tab = 'daily';
    var changed = tab !== currentTab;
    currentTab = tab; reviewStatus = null; memEls = null; extraPanel.hidden = false;
    tabBtns.forEach(function (b) { var on = b.dataset.tab === tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
    extraPanel.innerHTML = '';
    if (changed || !force) { extraPanel.classList.remove('enter'); void extraPanel.offsetWidth; extraPanel.classList.add('enter'); }
    (VIEWS[tab] || VIEWS.daily)();
  }
  function journal() { return JOURNALS.find(function (j) { return j.id === S.journal; }) || JOURNALS[0]; }
  function updateResearchStatus() {
    if (!reviewStatus) return;
    var n = Math.max(0, Math.ceil((S.reviewAt - Date.now()) / 1000)), lj = JOURNALS.find(function (j) { return j.id === S.lastJournal; }) || JOURNALS[0];
    var t = S.reviewAt ? '⏳ ' + L('Under review · ' + Math.floor(n / 60) + ':' + ('0' + n % 60).slice(-2), '审稿中 · ' + Math.floor(n / 60) + ':' + ('0' + n % 60).slice(-2))
      : S.reviewNotice === 1 ? '🎉 ' + L('Accepted! +' + lj.reward + ' coins', '论文接收！+' + lj.reward + ' 金币')
      : S.reviewNotice === 2 ? '✍️ ' + L('Revisions requested. Research kept at 60+.', '需要返修，研究成果保留在 60 以上。')
      : '📭 ' + L('No paper under review.', '暂无审稿中的论文。');
    if (reviewStatus.innerHTML !== t) reviewStatus.innerHTML = t;
  }
  var DEV_ICON = { light: '💡', heater: '🔥', echo: '🔊', screen: '🖥️', air: '🌬️', plug: '🔌' };
  var GADGET_ICON = { walkman: '📼', thinkpad: '💻', garmin: '⌚', esp32: '🧩', epaper: '📟', nokia: '📱', camera: '📷', ps5: '🎮', printer: '🖨️', radio: '📻', ipod: '🎵', minidisc: '💿' };
  var BADGE_ICON = { firstmeal: '🍚', scholar: '📚', doctor: '🎓', paper: '📄', rich: '💰', friend: '🤝', home: '🛋️', week: '📆', nightowl: '🦉', refuse: '🏖️', crash: '💥', reviewer: '🧐', driver: '🚗', traveller: '🗺️', gadgets: '🎧', smart: '💡', hamcare: '🐹', electric: '⚡', eternal: '♾️', autonomous: '🤖' };

  var VIEWS = {
    daily: function () {
      var d = daily();
      section('Daily tasks', '每日任务');
      var g = cards('pj-cards-3');
      [['🍜', 'Eat twice', '吃两顿饭', d.feed, 2], ['💻', 'Study twice', '学习两次', d.study, 2], ['🎮', 'Play once', '玩一次', d.play, 1]].forEach(function (x) {
        var n = Math.min(x[3], x[4]);
        card(g, { icon: x[0], en: x[1], zh: x[2], subEn: n + ' / ' + x[4], subZh: n + ' / ' + x[4], bar: n / x[4] * 100, on: n >= x[4] });
      });
      var r = row(), ok = !d.claimed && d.feed >= 2 && d.study >= 2 && d.play >= 1;
      btn(r, d.claimed ? 'Reward claimed ✓' : 'Claim 25 🪙', d.claimed ? '已领取 ✓' : '领取 25 🪙', function () { var x = daily(); if (!x.claimed && x.feed >= 2 && x.study >= 2 && x.play >= 1) { x.claimed = true; earn(25); refresh(); } }, !ok, 'pj-btn primary');
      var got = S.giftDay === dayKey();
      btn(r, got ? 'Checked in ✓' : 'Check in +15 🪙', got ? '已签到 ✓' : '签到 +15 🪙', function () { if (S.giftDay !== dayKey()) { S.giftDay = dayKey(); earn(15); refresh(); } }, got);
      eventOfDay(); save();
      section('Today in Bristol', '今天的布里斯托');
      var list = h('ul', 'pj-feed', null, extraPanel);
      S.events.forEach(function (e) { h('li', '', '<span>' + L(e.en, e.zh) + '</span>' + (e.reward ? '<b>+' + e.reward + ' 🪙</b>' : ''), list); });
    },
    research: function () {
      section('Projects', '课题');
      var g = cards('pj-cards-2');
      PROJECTS.forEach(function (p) {
        var v = S.projects[p.id] || 0;
        card(g, { icon: p.icon, en: p.en, zh: p.zh, subEn: v + '%' + (S.project === p.id ? ' · working on it' : ''), subZh: v + '%' + (S.project === p.id ? ' · 进行中' : ''), bar: v, on: S.project === p.id,
          onClick: function () { S.project = p.id; S.scene = 'lab'; refresh(); } });
      });
      section('Paper', '论文');
      var box = h('div', 'pj-paper', null, extraPanel);
      h('div', 'pj-ring', '<b>' + S.research + '</b><small>/100</small>', box).style.setProperty('--v', S.research);
      var right = h('div', 'pj-paper-r', null, box);
      reviewStatus = h('p', 'pj-status', '', right); updateResearchStatus();
      h('p', 'pj-note', L('Accepted ' + S.papers + ' · revisions ' + S.rejected + ' · failed experiments ' + S.failures, '接收 ' + S.papers + ' · 返修 ' + S.rejected + ' · 实验失败 ' + S.failures), right);
      var j = journal();
      btn(right, 'Submit to ' + j.en, '投稿到 ' + j.zh, function () {
        if (S.research >= 100 && !S.reviewAt && !S.asleep && !S.sick) { S.research = 0; S.reviewAt = Date.now() + j.minutes * 60000; S.reviewJournal = j.id; S.reviewNotice = 0; say('Fingers crossed 🤞', '祈祷一下 🤞'); refresh(); }
      }, S.research < 100 || !!S.reviewAt || S.asleep || S.sick, 'pj-btn primary');
      section('Where to submit', '投到哪里');
      var jg = cards('pj-cards-5');
      JOURNALS.forEach(function (x) {
        card(jg, { icon: '📄', en: x.en, zh: x.zh, subEn: Math.round(x.prob * 100) + '% · ' + x.minutes + ' min', subZh: Math.round(x.prob * 100) + '% · ' + x.minutes + ' 分钟',
          tag: ['+' + x.reward + ' 🪙', '+' + x.reward + ' 🪙'], on: S.journal === x.id, disabled: !!S.reviewAt, onClick: function () { S.journal = x.id; refresh(); } });
      });
      line('He studies from 18:00 to 07:00. Acceptance odds and review times are just game settings.', '他只在 18:00 到早上 7:00 学习。接收率和审稿时间只是游戏设定。');
    },
    car: function () {
      var g = h('div', 'pj-gauges', null, extraPanel);
      meter(g, '⛽', 'Fuel', '油量', S.fuel, '#ff8a3d'); meter(g, '🧽', 'Clean', '整洁', S.carClean, '#2de2e6'); meter(g, '🔧', 'Service', '保养', Math.max(0, 100 - S.serviceKm / 10), '#b78bff');
      line('Honda Jazz e:HEV · ' + S.mileage.toLocaleString() + ' km', '本田 Jazz e:HEV · ' + S.mileage.toLocaleString() + ' 公里', 'pj-note strong');
      var r = row();
      btn(r, '⛽ Refuel · 20 🪙', '⛽ 加油 · 20 🪙', function () { if (S.coins >= 20 && S.fuel < 100) { S.coins -= 20; S.fuel = 100; refresh(); } }, S.coins < 20 || S.fuel >= 100);
      btn(r, '🧽 Wash · 5 🪙', '🧽 洗车 · 5 🪙', function () { if (S.coins >= 5 && S.carClean < 100) { S.coins -= 5; S.carClean = 100; refresh(); } }, S.coins < 5 || S.carClean >= 100);
      btn(r, '🔧 Service · 30 🪙', '🔧 保养 · 30 🪙', function () { if (S.coins >= 30 && S.serviceKm) { S.coins -= 30; S.serviceKm = 0; refresh(); } }, S.coins < 30 || !S.serviceKm);
      section('Postcards · ' + S.visits.length + '/' + TRIPS.length, '明信片 · ' + S.visits.length + '/' + TRIPS.length);
      var pg = cards('pj-cards-3 pj-postcards');
      TRIPS.forEach(function (t) {
        var seen = S.visits.includes(t.id), cant = S.fuel < t.km * .12 || S.serviceKm >= 1000 || S.asleep || S.sick;
        card(pg, { canvas: postcard(t), en: t.en, zh: t.zh, subEn: t.km + ' km' + (seen ? ' · visited' : ' · +10 🪙'), subZh: t.km + ' 公里' + (seen ? ' · 去过' : ' · +10 🪙'), on: seen, dim: !seen, cls: 'postcard', disabled: cant,
          onClick: function () {
            if (!ready() || S.energy < 20 || S.hunger < 20) return refuse('Too tired for a road trip', '太累了，不想开远途');
            if (!driveCar(t.km)) return;
            S.scene = 'travel'; S.lastTrip = t.id; if (!S.visits.includes(t.id)) { S.visits.push(t.id); earn(10); }
            apply({ mood: 20, energy: -15, hunger: -10 }); start('drive', 3200); say('Postcard from ' + t.en + '!', '来自' + t.zh + '的明信片！'); refresh();
          } });
      });
    },
    shop: function () {
      section('Wardrobe', '衣橱');
      var g = cards('pj-cards-4 pj-wardrobe');
      OUTFITS.forEach(function (o, i) {
        var item = SHOP.find(function (s) { return s.kind === 'outfit' && s.id === i; }), owned = S.owned.includes(i), price = item ? item.price : 0;
        card(g, { canvas: avatar(i), en: o.en, zh: o.zh, subEn: owned ? (S.outfit === i ? 'Wearing' : 'Tap to wear') : price + ' 🪙', subZh: owned ? (S.outfit === i ? '穿着中' : '点击换上') : price + ' 🪙',
          on: S.outfit === i, dim: !owned, disabled: !owned && S.coins < price,
          onClick: function () {
            if (!owned) { if (S.coins < price) return; S.coins -= price; S.owned.push(i); }
            S.outfit = i; start('spin', 800); say(o.en, o.zh); refresh();
          } });
      });
      section('Home', '家具');
      var fg = cards('pj-cards-3');
      SHOP.filter(function (s) { return s.kind === 'furniture'; }).forEach(function (s) {
        var owned = S.furniture.includes(s.id);
        card(fg, { icon: { shelf: '📚', rug: '🧶', hamster: '🐹' }[s.id] || '🛋️', en: s.en, zh: s.zh, subEn: owned ? 'In your room' : s.price + ' 🪙', subZh: owned ? '已摆进房间' : s.price + ' 🪙', on: owned,
          disabled: owned || S.coins < s.price, onClick: function () { if (!S.furniture.includes(s.id) && S.coins >= s.price) { S.coins -= s.price; S.furniture.push(s.id); S.scene = 'home'; refresh(); } } });
      });
    },
    collection: function () {
      section("Today's stock", '今日上新');
      var st = stock().filter(function (id) { return !S.collections.includes(id); });
      if (!st.length) line('Sold out for today. Come back tomorrow.', '今天卖完了，明天再来。');
      var g = cards('pj-cards-3');
      st.forEach(function (id) {
        var c = COLLECT.find(function (c) { return c[0] === id; }); if (!c) return;
        card(g, { icon: GADGET_ICON[id] || '📦', en: c[1], zh: c[2], subEn: c[3] + ' 🪙', subZh: c[3] + ' 🪙', disabled: S.coins < c[3],
          onClick: function () { if (S.coins >= c[3] && !S.collections.includes(id)) { S.coins -= c[3]; S.collections.push(id); S.mood = clamp(S.mood + 8); say('Another useless but fun gadget!', '又买了一个没什么用但很好玩的东西。'); refresh(); } } });
      });
      section('My shelf · ' + S.collections.length + '/' + COLLECT.length, '我的收藏 · ' + S.collections.length + '/' + COLLECT.length);
      var mine = cards('pj-cards-4');
      COLLECT.forEach(function (c) {
        var have = S.collections.includes(c[0]);
        card(mine, { icon: have ? GADGET_ICON[c[0]] : '❔', en: have ? c[1] : '???', zh: have ? c[2] : '？？？', subEn: have ? 'Play with it' : 'Not yet', subZh: have ? '拿来玩' : '还没有', dim: !have, disabled: !have,
          onClick: function () { if (!ready()) return; start(c[0] === 'printer' ? 'print' : c[0] === 'ps5' ? 'game' : c[0] === 'camera' ? 'photo' : 'music', 2200); apply({ mood: 8, energy: -2 }); refresh(); } });
      });
    },
    smart: function () {
      var top = h('div', 'pj-temp', null, extraPanel);
      top.innerHTML = '<b>' + S.temperature.toFixed(1) + '°C</b><span>' + L(S.heater ? 'Heater on · 2 🪙 an hour' : 'Heater off', S.heater ? '暖气开着 · 每小时 2 🪙' : '暖气关着') + '</span>';
      var g = cards('pj-cards-3');
      DEVICES.forEach(function (d) {
        var id = d[0], owned = S.devices.includes(id);
        if (!owned) return card(g, { icon: DEV_ICON[id], en: d[1], zh: d[2], subEn: d[3] + ' 🪙', subZh: d[3] + ' 🪙', dim: true, disabled: S.coins < d[3],
          onClick: function () { if (!S.devices.includes(id) && S.coins >= d[3]) { S.coins -= d[3]; S.devices.push(id); refresh(); } } });
        var lampOn = S.lamp > 0 || (S.autoLight && hourKind() !== 'day');
        var info = { light: [lampOn ? 'On' : 'Off', lampOn ? '开' : '关'], heater: [S.heater ? 'On' : 'Off', S.heater ? '开' : '关'], plug: [S.plugOn ? 'On' : 'Off', S.plugOn ? '开' : '关'],
          echo: ['Play music', '放音乐'], screen: [new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })],
          air: [S.clean >= 50 ? 'Air: good' : 'Open a window', S.clean >= 50 ? '空气良好' : '需要通风'] }[id];
        var tap = { light: function () { S.lamp = S.lamp ? 0 : 100; S.autoLight = false; }, heater: function () { if (S.heater || S.coins > 0) S.heater = !S.heater; }, plug: function () { S.plugOn = !S.plugOn; },
          echo: function () { if (ready()) { start('music', 2200); apply({ mood: 10 }); } } }[id];
        card(g, { icon: DEV_ICON[id], en: d[1], zh: d[2], subEn: info[0], subZh: info[1], on: (id === 'light' && lampOn) || (id === 'heater' && S.heater) || (id === 'plug' && S.plugOn), cls: 'device',
          onClick: tap ? function () { tap(); S.scene = 'home'; refresh(); } : null });
      });
      var r = row();
      if (S.devices.includes('light')) btn(r, 'Auto light: ' + (S.autoLight ? 'on' : 'off'), '自动灯光：' + (S.autoLight ? '开' : '关'), function () { S.autoLight = !S.autoLight; refresh(); });
      btn(r, '🌙 Sleep routine', '🌙 睡眠模式', function () { S.lamp = 0; S.autoLight = false; S.heater = false; S.plugOn = false; S.scene = 'home'; if (!S.asleep) doSleep(); refresh(); });
    },
    hamster: function () {
      if (!S.furniture.includes('hamster')) {
        line('No hamster yet. Get him a hamster home and a new friend moves in.', '还没有仓鼠。买个仓鼠小窝，就会有新朋友搬进来。');
        var g0 = cards('pj-cards-3');
        card(g0, { icon: '🐹', en: 'Hamster home', zh: '仓鼠小窝', subEn: '80 🪙', subZh: '80 🪙', disabled: S.coins < 80,
          onClick: function () { if (S.coins >= 80 && !S.furniture.includes('hamster')) { S.coins -= 80; S.furniture.push('hamster'); say('Welcome home, little one 🐹', '欢迎回家，小家伙 🐹'); refresh(); } } });
        return;
      }
      var g = h('div', 'pj-gauges', null, extraPanel);
      meter(g, '🌻', 'Food', '食物', S.hamsterFood, '#ffc46b'); meter(g, '💧', 'Water', '饮水', S.hamsterWater, '#5fb6e6'); meter(g, '🧹', 'Clean', '整洁', S.hamsterClean, '#4ef0b0');
      var r = row();
      [['hamsterFood', '🌻 Feed', '🌻 喂食'], ['hamsterWater', '💧 Water', '💧 换水'], ['hamsterClean', '🧹 Clean cage', '🧹 清理笼子']].forEach(function (a) {
        btn(r, a[1], a[2], function () {
          S[a[0]] = 100; S.scene = 'home';
          if (S.hamsterFood >= 90 && S.hamsterWater >= 90 && S.hamsterClean >= 90 && S.hamsterDay !== dayKey()) {
            var y = new Date(Date.now() - DAY), yesterday = y.getFullYear() + '-' + (y.getMonth() + 1) + '-' + y.getDate();
            S.hamsterStreak = S.hamsterDay === yesterday ? S.hamsterStreak + 1 : 1; S.hamsterDay = dayKey(); S.hamsterCareDays++;
          }
          refresh();
        }, S[a[0]] >= 99);
      });
      line('Care streak: ' + S.hamsterStreak + ' days. Hamsters here never die.', '连续照顾 ' + S.hamsterStreak + ' 天。这里的仓鼠不会死。');
    },
    memory: function () {
      line('Watch the pads light up, then tap them in the same order. First win each day: +20 🪙.', '看方块亮起的顺序，再照着点一遍。每天第一次通关 +20 🪙。');
      var pads = h('div', 'pj-simon', null, extraPanel);
      var els = ['●', '▲', '■', '◆'].map(function (s, i) {
        var b = h('button', 'pj-pad p' + i, s, pads); b.type = 'button'; b.disabled = !game || game.phase !== 'guess';
        b.addEventListener('click', function () { press(i); }); return b;
      });
      var st = h('p', 'pj-status', '', extraPanel), r = row();
      var go = btn(r, game && game.phase === 'done' ? 'Play again' : 'Start', game && game.phase === 'done' ? '再来一局' : '开始', startMemory, game && (game.phase === 'show' || game.phase === 'guess'), 'pj-btn primary');
      memEls = { pads: els, st: st, go: go };
      memStatus();
    },
    badges: function () {
      section('Achievements · ' + S.badges.length + '/' + BADGES.length, '成就 · ' + S.badges.length + '/' + BADGES.length);
      var g = cards('pj-cards-5 pj-badges');
      BADGES.forEach(function (b) {
        var got = S.badges.includes(b[0]);
        card(g, { icon: got ? BADGE_ICON[b[0]] || '🏅' : '🔒', en: b[1], zh: b[2], on: got, dim: !got, cls: got ? 'got' : '' });
      });
    },
    life: function () {
      var sw = h('label', 'pj-switch', '<input type="checkbox"' + (S.autoLife ? ' checked' : '') + '><span class="pj-sw" aria-hidden="true"></span><span>' +
        L('Autonomous life: he looks after himself every 20 minutes', '自主生活：每 20 分钟自己照顾一下自己') + '</span>', extraPanel);
      sw.querySelector('input').addEventListener('change', function (e) { S.autoLife = e.target.checked; S.nextAuto = Date.now() + 60000; refresh(); });
      line('Things he did on his own: ' + S.autoCount, '自己做过的事：' + S.autoCount + ' 次');
      section('Where is he?', '他在哪儿？');
      var g = cards('pj-cards-4');
      [['home', '🛋️', 'Living room', '客厅'], ['lab', '🔬', 'Lab', '实验室'], ['garage', '🚗', 'Garage', '车库'], ['kitchen', '🍳', 'Kitchen', '厨房']].forEach(function (p) {
        card(g, { icon: p[1], en: p[2], zh: p[3], on: S.scene === p[0], onClick: function () { S.scene = p[0]; refresh(); } });
      });
    }
  };

  /* ---- memory game (Simon-style) */
  var memToken = 0;
  function memStatus() {
    if (!memEls) return;
    var t = !game ? L('Press start when you are ready.', '准备好了就按开始。')
      : game.phase === 'show' ? '👀 ' + L('Watch…', '看好了……')
      : game.phase === 'guess' ? '👉 ' + L('Your turn · ' + game.step + '/' + game.seq.length, '轮到你了 · ' + game.step + '/' + game.seq.length)
      : (game.win ? '🎉 ' : '😅 ') + L(game.result[0], game.result[1]);
    memEls.st.innerHTML = t;
    memEls.pads.forEach(function (b) { b.disabled = !game || game.phase !== 'guess'; });
    memEls.go.disabled = !!game && (game.phase === 'show' || game.phase === 'guess');
  }
  function flash(i) { if (!memEls) return; var b = memEls.pads[i]; b.classList.remove('lit'); void b.offsetWidth; b.classList.add('lit'); setTimeout(function () { b.classList.remove('lit'); }, 380); }
  function startMemory() {
    var tok = ++memToken, len = 4 + Math.min(3, Math.floor(S.grads / 2));
    game = { phase: 'show', seq: Array.from({ length: len }, function () { return Math.floor(Math.random() * 4); }), step: 0 };
    memStatus();
    game.seq.forEach(function (n, k) { setTimeout(function () { if (tok === memToken) flash(n); }, 500 + k * 620); });
    setTimeout(function () { if (tok !== memToken || !game) return; game.phase = 'guess'; memStatus(); }, 500 + game.seq.length * 620);
  }
  function press(i) {
    if (!game || game.phase !== 'guess') return;
    flash(i);
    if (game.seq[game.step] !== i) { game.phase = 'done'; game.win = false; game.result = ['Not quite. Try again!', '顺序错了，再来一次！']; }
    else if (++game.step === game.seq.length) {
      game.phase = 'done'; game.win = true;
      if (S.gameDay !== dayKey()) { S.gameDay = dayKey(); earn(20); game.result = ['Perfect! +20 coins', '全对！+20 金币']; render(); save(); }
      else game.result = ['Perfect! Today\'s reward is already claimed.', '全对！今天的奖励已经领过了。'];
    }
    memStatus();
    if (game.phase === 'done' && memEls) memEls.go.innerHTML = L('Play again', '再来一局');
  }

  /* ---- header: avatar, coins, papers, weather */
  var hudCoins = root.querySelector('[data-hud="coins"]'), hudPapers = root.querySelector('[data-hud="papers"]'), hudWeather = root.querySelector('[data-hud="weather"]');
  var coinPill = root.querySelector('.pj-coins'), avCv = root.querySelector('.pj-avatar'), lastCoins = null, lastAv = -1;
  function hud() {
    if (!hudCoins) return;
    if (S.coins !== lastCoins) {
      hudCoins.textContent = S.coins;
      if (lastCoins != null) {
        coinPill.classList.remove('bump'); void coinPill.offsetWidth; coinPill.classList.add('bump');
        var dlt = S.coins - lastCoins, fx = h('span', 'pj-coin-fx' + (dlt < 0 ? ' neg' : ''), (dlt > 0 ? '+' : '') + dlt, coinPill);
        setTimeout(function () { fx.remove(); }, 1100);
      }
      lastCoins = S.coins;
    }
    hudPapers.textContent = S.papers;
    var w = { clear: ['☀️ Sunny', '☀️ 晴'], rain: ['🌧️ Rain', '🌧️ 雨'], cloud: ['☁️ Cloudy', '☁️ 阴'] }[S.weather] || ['☀️', '☀️'];
    var wh = L(w[0], w[1]) + ' · ' + S.temperature.toFixed(0) + '°';
    if (hudWeather.innerHTML !== wh) hudWeather.innerHTML = wh;
    if (lastAv !== S.outfit) { lastAv = S.outfit; var g = avCv.getContext('2d'); if (avCv.width !== 36) { avCv.width = 36; avCv.height = 30; } g.imageSmoothingEnabled = false; g.clearRect(0, 0, 36, 30); g.drawImage(avatar(S.outfit, true), 0, 0); }
  }
  showTab('daily', true);
  weather(); processReview();
  /* ------------------------------------------------------------------ clock */
  var ticks = 0;
  setInterval(function () {
    var now = Date.now();
    var gap=now-S.last; if (gap > 600e3) catchUp(gap); else advance(Math.max(0, now - S.last)); S.last = now; checks(); autoStep(now,false); weather(); processReview(); render(); if (!extraPanel.hidden) { var sig = JSON.stringify([S.coins,S.research,S.reviewAt,S.reviewNotice,S.papers,S.rejected,S.daily,S.giftDay,S.gameDay,S.owned,S.furniture,S.badges,S.asleep,S.sick,S.scene,S.autoLife,S.autoCount,S.refusals,S.projects,S.journal,S.mileage,Math.round(S.fuel),Math.round(S.carClean),S.visits,S.collections,S.devices,S.lamp,S.heater,S.plugOn,S.autoLight,Math.round(S.temperature),Math.round(S.hamsterFood),Math.round(S.hamsterWater),Math.round(S.hamsterClean),S.hamsterStreak,S.weatherDay,S.eventDay,dayKey()]); if (sig !== loop.panelSig && currentTab !== 'memory') { loop.panelSig=sig; showTab(currentTab,true); } else if(currentTab==='research') updateResearchStatus(); }
    if (++ticks % 5 === 0 || gap>600e3) save();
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
  if (firstVisit) say("Hi! I'm Pocket Jelly 👋", '你好！我是口袋金桔 👋', 3500);
  else if (S.asleep) say(ASLEEP[0], ASLEEP[1]);
  else if (away > HOUR) say("You're back! Missed you", '你回来啦！想你了', 3200);
  requestAnimationFrame(loop);
})();
