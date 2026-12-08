/* Pocket Jelly: a tiny pixel virtual pet of me, played on a little handheld.
   Walk him through his rooms with the D-pad and tap the things in them.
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
             scene:'home', eventDay:'', events:[], weatherDay:'', weather:'clear', nightStudy:0, plantDay:'' };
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
    if(S.asleep||(!quiet&&(document.hidden||busy()||!menu.hidden||simon)))return;
    var h=new Date(time).getHours(), night=h<7||h>=18, msg, anim;
    if(S.sick){S.sick=false;S.hunger=Math.max(25,S.hunger);S.clean=Math.max(25,S.clean);S.dishes=Math.min(3,S.dishes);msg=['I took my medicine.','我自己吃药啦。'];anim='pill';}
    else if(S.energy<25||(night&&h>=3&&h<7&&S.energy<85)){S.asleep=true;S.scene='bedroom';msg=['Time for bed.','困了，睡觉去。'];}
    else if(S.hunger<40){S.hunger=clamp(S.hunger+25);S.mood=clamp(S.mood+4);S.meals++;msg=['I made myself lunch.','我自己弄了点吃的。'];anim='eat';}
    else if(S.dishes>=3||S.clean<35){S.dishes=0;S.clean=100;msg=['Time to tidy up.','收拾一下房间。'];anim='clean';}
    else if(S.furniture.includes('hamster')&&(S.hamsterFood<40||S.hamsterWater<40||S.hamsterClean<40)){S.hamsterFood=100;S.hamsterWater=100;S.hamsterClean=100;msg=['Time to look after Guyukao.','该照顾谷雨靠啦。'];anim='pat';}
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
      S.asleep = true; S.scene = 'bedroom';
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
    beer: ['.www..', 'yyyy..', 'yyyyww', 'yyyy.w', 'yyyyww', 'yyyy..'],
    milktea: ['...k..', '.wwkw.', '.cccc.', '.cccc.', '.kcck.', '..cc..'],
    stew: ['.g.c.g.', 'wgccgcw', 'wwwwwww', '.wwwww.', '..www..'],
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

  /* ------------------------------------------------------------------ rooms
     The game happens on the handheld: ◀ ▶ walks him from room to room, and every
     thing drawn in a room is a hotspot you can tap (or pick with ▲ ▼ and press A). */
  var ROOMS = [
    { id: 'home', icon: '🛋️', en: 'Living room', zh: '客厅' },
    { id: 'bedroom', icon: '🛏️', en: 'Bedroom', zh: '卧室' },
    { id: 'kitchen', icon: '🍳', en: 'Kitchen', zh: '厨房' },
    { id: 'lab', icon: '🔬', en: 'Study', zh: '书房' },
    { id: 'garage', icon: '🚗', en: 'Garage', zh: '车库' },
    { id: 'shop', icon: '🛍️', en: 'Shop', zh: '商店' }
  ];
  var TRAVEL_ROOM = { id: 'travel', icon: '📮', en: 'Road trip', zh: '自驾游' };
  if (S.scene !== 'travel' && !ROOMS.some(function (r) { return r.id === S.scene; })) S.scene = 'home';
  if (S.asleep) S.scene = 'bedroom';
  var WANDER = { home: [34, 46], bedroom: [24, 32], kitchen: [51, 55], lab: [4, 16], garage: [42, 46], shop: [30, 36], travel: [8, 30] };
  var ACTX = { home: 40, bedroom: 28, kitchen: 53, lab: 44, garage: 44, shop: 33, travel: 22 };
  function actX() { return ACTX[S.scene] != null ? ACTX[S.scene] : 39; }

  function floorWall(wall, base, floor, line) {
    rect(0, 0, W, FLOOR, wall); rect(0, FLOOR - 2, W, 2, base); rect(0, FLOOR, W, H - FLOOR, floor); rect(0, FLOOR, W, 1, line);
  }
  function windowAt(x, y, w, hh, t, darkFrame) {
    var tod = hourKind(), fr = darkFrame ? '#3b3a46' : '#8b7a60', ix = x + 2, iy = y + 2, iw = w - 4, ih = hh - 4;
    var sky = tod === 'day' ? '#9fd3f2' : tod === 'dusk' ? '#f2a65a' : '#1d2a4d';
    rect(x, y, w, hh, fr); rect(ix, iy, iw, ih, sky);
    if (tod === 'day' && S.weather === 'rain') { rect(ix, iy, iw, ih, '#8496a8'); for (var r = 0; r < 5; r++) rect(ix + 2 + r * 4, iy + 1 + ((Math.floor(t / 180) + r * 4) % (ih - 3)), 1, 3, '#c5e0ef'); }
    else if (tod === 'day' && S.weather === 'cloud') { rect(ix, iy, iw, ih, '#a7b4c2'); rect(ix + 3, iy + 4, iw - 6, 4, '#e0e4e6'); }
    else if (tod === 'day') { rect(ix + iw - 6, iy + 2, 4, 4, '#ffd23f'); rect(ix + 2, iy + ih - 5, 7, 2, '#ffffff'); }
    else if (tod === 'dusk') rect(ix + (iw >> 1), iy + ih - 5, 6, 4, '#ffd27a');
    else { rect(ix + iw - 6, iy + 2, 3, 3, '#f6efc6'); px(ix + iw - 6, iy + 2, sky); if (Math.floor(t / 700) % 2) px(ix + 3, iy + 3, '#fff'); px(ix + 8, iy + ih - 4, '#cfd6ff'); }
    rect(x + (w >> 1) - 1, iy, 2, ih, fr); rect(ix, y + (hh >> 1) - 1, iw, 2, fr);
  }
  var JAZZ = ['..PPPPPPPPPP......', '.PGGGGGPGGGGP.....', '.PGGGGGPGGGGGP....', 'PPPPPPPPPPPPPPPPP.', 'PPPPPPPPPPPPPPPPPh', 'PPPPPPPPPPPPPPPPPP', '..kkk.......kkk...', '..kkk.......kkk...'];
  var JP = { P: '#a9d1ea', G: '#3f5f7a', h: '#fff3b0', k: '#1d1e24' };
  function jazz(x, y, dirty) { // his light-blue Honda Jazz, drawn at 2x
    for (var r = 0; r < JAZZ.length; r++) for (var c = 0; c < JAZZ[r].length; c++) { var col = JP[JAZZ[r][c]]; if (col) rect(x + c * 2, y + r * 2, 2, 2, col); }
    rect(x + 2, y + 8, 32, 1, '#86b4d2'); rect(x + 15, y + 9, 2, 1, '#5d7f99');
    if (dirty) { rect(x + 5, y + 10, 3, 1, '#8a7a5a'); rect(x + 20, y + 9, 2, 2, '#8a7a5a'); rect(x + 28, y + 11, 3, 1, '#8a7a5a'); }
  }
  var GADGET_COL = { walkman: '#c0392b', thinkpad: '#222', garmin: '#3a3f47', esp32: '#2b6cb0', epaper: '#e7e5dc', nokia: '#3b6ea5', camera: '#444', ps5: '#f3f3f3', printer: '#e98a2b', radio: '#b38a52', ipod: '#dcdcdc', minidisc: '#7a5fb0' };
  function acting(type) { return busy() && act.type === type; }

  function home(t) {
    var lampOn = lampLit(), frame = Math.floor(t / 125), i;
    floorWall(hourKind() === 'night' && !lampOn ? '#b7c0ad' : '#dde7d0', '#b4bfa5', '#c9b48e', '#a8916b');
    for (i = 6; i < W; i += 16) rect(i, FLOOR + 4 + (i % 3), 1, 4, '#b39e78');
    if (S.furniture.includes('rug')) { rect(30, 64, 36, 6, '#7275a9'); rect(33, 65, 30, 4, '#a7aad3'); }
    windowAt(4, 6, 24, 18, t);
    // calendar: three ticks for today's tasks, a star when the reward is waiting
    var d = daily();
    rect(32, 6, 10, 12, '#f6f5ef'); rect(32, 6, 10, 3, '#e0453a'); px(34, 5, '#555'); px(39, 5, '#555');
    [d.feed >= 2, d.study >= 2, d.play >= 1].forEach(function (ok, k) { rect(33 + k * 3, 11, 2, 2, ok ? '#3f9b4b' : '#c9ccd2'); });
    rect(33, 15, 8, 1, '#c9ccd2');
    // trophy shelf: one cup per achievement (up to five)
    rect(46, 21, 20, 2, '#8a6240'); rect(47, 23, 1, 2, '#6b4a33'); rect(64, 23, 1, 2, '#6b4a33');
    var n = Math.min(S.badges.length, 5);
    for (i = 0; i < n; i++) { var bx = 47 + i * 4; rect(bx, 15, 3, 3, '#f2c14e'); px(bx + 1, 18, '#d9a53a'); rect(bx, 19, 3, 2, '#8a6240'); }
    if (!n) rect(52, 19, 8, 2, '#c9ccd2');
    if (S.furniture.includes('shelf')) {
      rect(70, 6, 22, 20, '#8a6240'); rect(72, 8, 18, 16, '#e5cfaa'); rect(72, 15, 18, 1, '#8a6240');
      for (var b = 0; b < 5; b++) { rect(73 + b * 3, 9 + (b % 2), 2, 6 - (b % 2), ['#5f86ba', '#b85c5c', '#688d65', '#c9a342', '#8a78ba'][b]); rect(73 + b * 3, 17 + ((b + 1) % 2), 2, 7 - ((b + 1) % 2), ['#c9a342', '#5f86ba', '#8a78ba', '#b85c5c', '#688d65'][b]); }
    } else { rect(72, 8, 16, 14, '#2b3350'); rect(73, 9, 14, 12, '#34406a'); grid(ICON.drone, IP, 76, 12); rect(74, 18, 12, 1, '#ff6fae'); }
    if (S.devices.includes('light')) {
      rect(55, 0, 1, 3, '#777'); rect(51, 3, 9, 3, lampOn ? '#f7d77f' : '#cfc6a6');
      if (lampOn) { rect(53, 6, 5, 1, '#fff2b3'); ctx.globalAlpha = 0.14; ctx.fillStyle = '#fff2b3'; ctx.beginPath(); ctx.moveTo(51, 6); ctx.lineTo(60, 6); ctx.lineTo(76, FLOOR); ctx.lineTo(35, FLOOR); ctx.fill(); ctx.globalAlpha = 1; }
    }
    if (S.devices.includes('heater')) {
      rect(4, 34, 16, 9, S.heater ? '#dfaa88' : '#d6d6d6'); for (i = 0; i < 4; i++) rect(6 + i * 4, 36, 1, 5, '#a7a9ad');
      if (S.heater) for (i = 0; i < 3; i++) px(7 + i * 5 + (frame + i) % 2, 31 - ((frame + i * 2) % 3), '#ffb27a');
    }
    if (S.devices.includes('screen')) { rect(32, 24, 10, 7, '#353940'); rect(33, 25, 8, 5, '#1d6b5e'); rect(34, 26, 2, 3, '#cff'); rect(37, 26, 2, 3, '#cff'); if (frame % 8 < 4) px(36, 27, '#cff'); }
    if (S.devices.includes('air')) { rect(46, 28, 7, 5, '#d4d9dc'); rect(47, 29, 5, 2, S.clean >= 50 ? '#79b689' : '#e0a34a'); }
    // plant grows with the pet's age
    var stage = Math.min(3, Math.floor((Date.now() - S.born) / DAY / 2)), leaf = ['#4f9a4f', '#6dbb5c'];
    rect(28, 56, 7, 6, '#c0663f'); rect(27, 55, 9, 2, '#a85433');
    rect(31, 50 - stage * 3, 2, 5 + stage * 3, leaf[0]);
    for (var s = 0; s <= stage; s++) rect(28 + (s % 2) * 5, 51 - s * 3, 3, 2, leaf[s % 2]);
    if (stage === 3) { rect(30, 39, 4, 3, '#ff8fb1'); px(31, 40, '#ffd23f'); }
    if (S.furniture.includes('hamster')) {
      rect(4, 46, 22, 15, '#805d48'); rect(5, 47, 20, 12, '#ead9b6'); rect(5, 57, 20, 2, '#bda477');
      if (S.hamsterClean < 40) { px(9, 56, '#8a6a3a'); px(15, 55, '#8a6a3a'); px(20, 56, '#8a6a3a'); }
      rect(19, 54, 5, 2, S.hamsterFood > 30 ? '#e0b44a' : '#8a6a3a'); rect(6, 48, 2, 6, S.hamsterWater > 30 ? '#5fb6e6' : '#cfe8f5');
      var hx = 9 + Math.floor((Math.sin(t / 850) + 1) * 4); rect(hx, 52, 7, 5, '#c58b53'); rect(hx + 1, 51, 2, 2, '#c58b53'); rect(hx + 5, 51, 2, 2, '#c58b53'); px(hx + 5, 53, '#28242a');
    }
    // TV with the PS5 on a low cabinet
    rect(66, 48, 28, 14, '#8a6240'); rect(66, 48, 28, 2, '#6b4a33'); rect(68, 52, 10, 5, '#a8774d'); rect(80, 52, 9, 5, '#a8774d'); px(73, 54, '#6b4a33'); px(84, 54, '#6b4a33');
    rect(70, 33, 17, 13, '#1f2026');
    if (acting('game')) { rect(72, 35, 13, 9, '#0b0d14'); for (i = 0; i < 5; i++) rect(72 + ((frame * 3 + i * 7) % 11), 35 + ((i * 5 + frame) % 8), 2, 2, ['#ff6a3d', '#57c7ff', '#ffd23f', '#8ef08e'][i % 4]); }
    else { rect(72, 35, 13, 9, '#2b3a4a'); rect(73, 36, 3, 1, '#3d5266'); }
    rect(77, 46, 3, 2, '#1f2026'); rect(90, 38, 3, 10, '#f3f3f3'); rect(90, 38, 3, 1, '#9aa0aa'); px(91, 46, '#57c7ff');
    if (S.devices.includes('echo')) { rect(66, 45, 5, 3, '#353940'); rect(66, 45, 5, 1, acting('music') && frame % 2 ? '#9ef0ff' : '#55cce5'); }
    if (S.devices.includes('plug')) { rect(90, 52, 3, 5, '#e3e5e6'); px(91, 53, S.plugOn ? '#74c991' : '#888'); }
  }

  function bedroom(t) {
    var dark = S.asleep || hourKind() === 'night';
    floorWall(dark ? '#1b2036' : '#ddd6ea', dark ? '#151a2c' : '#c7bfd8', dark ? '#2a2833' : '#b99f86', dark ? '#211f29' : '#9c826a');
    windowAt(40, 6, 22, 16, t, dark);
    rect(70, 9, 12, 10, '#6b4a33'); rect(71, 10, 10, 8, '#9fd3f2'); rect(71, 15, 10, 3, '#6dbb5c');
    rect(73, 12, 2, 3, '#f2c9a5'); px(73, 12, '#1b1b20'); rect(77, 12, 2, 3, '#f2c9a5'); px(78, 12, '#1b1b20');
    rect(3, 18, 24, 3, '#6b4a33'); rect(4, 21, 22, 41, '#8a6240'); rect(6, 23, 8, 37, '#a8774d'); rect(16, 23, 8, 37, '#a8774d');
    rect(13, 40, 1, 4, '#e2c28d'); rect(16, 40, 1, 4, '#e2c28d');
    rect(36, 46, 3, 16, '#6a4e36'); rect(91, 50, 3, 12, '#6a4e36'); rect(36, 54, 58, 6, '#6a4e36'); rect(39, 51, 52, 3, '#eef0f5');
    rect(40, 46, 12, 6, '#dfe3ee');
    if (!S.asleep) { rect(56, 47, 35, 7, '#5468a6'); rect(56, 47, 35, 2, '#6f84c4'); for (var i = 60; i < 90; i += 8) rect(i, 50, 3, 3, '#4a5c94'); }
  }
  function sleeper(t) {
    var hx = 38, hy = 33;
    ctx.save(); ctx.beginPath(); ctx.rect(hx, hy, SW, 14); ctx.clip(); drawSprite(ctx, S.outfit, hx, hy); ctx.restore();
    closedEyes(hx, hy); mouth(hx, hy, 'flat');
    rect(50, 45, 41, 10, '#5468a6'); rect(50, 45, 41, 2, '#6f84c4');
    for (var i = 54; i < 90; i += 8) rect(i, 49, 3, 3, '#4a5c94');
    for (var n = 0; n < 3; n++) {
      var p = ((t / 1600) + n / 3) % 1;
      ctx.globalAlpha = 1 - p; grid(ICON.z, IP, hx + 14 + n * 4 + Math.round(p * 6), hy - 2 - Math.round(p * 22)); ctx.globalAlpha = 1;
    }
  }

  function kitchen(t) {
    var frame = Math.floor(t / 125), i;
    floorWall('#efe6d2', '#d9ccb0', '#ad967c', '#937c63');
    for (i = 0; i < 72; i += 6) rect(i, 30, 1, 14, '#e2d6bc'); rect(0, 30, 72, 1, '#e2d6bc'); rect(0, 37, 72, 1, '#e2d6bc');
    rect(4, 6, 30, 14, '#c9a47a'); rect(5, 7, 14, 12, '#d8b58b'); rect(20, 7, 13, 12, '#d8b58b'); px(18, 13, '#6b4a33'); px(21, 13, '#6b4a33');
    rect(40, 9, 12, 10, '#f6f5ef'); rect(45, 11, 2, 6, '#e0453a'); rect(43, 13, 6, 2, '#e0453a');
    // clock with real hands
    rect(58, 8, 9, 9, '#f6f5ef'); rect(58, 8, 9, 1, '#9aa0aa'); var now = new Date(), mi = now.getMinutes() / 60 * Math.PI * 2, hr = (now.getHours() % 12 + now.getMinutes() / 60) / 12 * Math.PI * 2;
    for (i = 1; i <= 3; i++) px(62 + Math.round(Math.sin(mi) * i), 12 - Math.round(Math.cos(mi) * i), '#1b1b20');
    for (i = 1; i <= 2; i++) px(62 + Math.round(Math.sin(hr) * i), 12 - Math.round(Math.cos(hr) * i), '#e0453a'); px(62, 12, '#1b1b20');
    // counter: stove, sink, kettle
    rect(3, 44, 48, 3, '#737982'); rect(4, 47, 46, 15, '#a78460');
    for (i = 0; i < 4; i++) { rect(6 + i * 11, 49, 9, 11, '#b8946c'); px(13 + i * 11, 54, '#6b4a33'); }
    rect(6, 42, 15, 2, '#2b2d34');
    var cooking = acting('eat');
    if (cooking) { px(9, 43, frame % 2 ? '#ff6a3d' : '#ffd23f'); px(13, 43, frame % 2 ? '#ffd23f' : '#ff6a3d'); px(17, 43, '#ff6a3d'); }
    rect(7, 36, 13, 6, '#9aa0aa'); rect(6, 36, 15, 1, '#7d838d'); px(5, 38, '#7d838d'); px(21, 38, '#7d838d');
    if (cooking) for (i = 0; i < 3; i++) { ctx.globalAlpha = 0.6; px(9 + i * 4 + (frame + i) % 2, 33 - ((frame + i) % 4), '#ffffff'); ctx.globalAlpha = 1; }
    rect(23, 44, 13, 2, '#9aa0aa'); rect(28, 37, 2, 6, '#9aa0aa'); rect(28, 37, 5, 1, '#9aa0aa'); px(32, 38, '#9aa0aa');
    for (var d = 0; d < Math.min(S.dishes, 5); d++) grid(ICON.dish, IP, 26, 41 - d * 3);
    if (S.dishes >= 2) for (var f = 0; f < S.dishes - 1; f++) px(29 + Math.round(6 * Math.sin(t / 300 + f * 2)), 36 - S.dishes * 3 + Math.round(3 * Math.cos(t / 210 + f)), '#222');
    if (acting('clean')) for (i = 0; i < 4; i++) grid(ICON.spark, IP, 22 + ((i * 7 + frame) % 14), 30 + ((i * 5 + frame * 2) % 12));
    rect(39, 38, 7, 6, '#e0453a'); rect(40, 36, 5, 2, '#e0453a'); rect(46, 39, 2, 2, '#e0453a'); rect(41, 35, 3, 1, '#2b2d34');
    // fridge with a magnet for every road trip
    rect(74, 14, 20, 48, '#dfe2e6'); rect(74, 14, 20, 1, '#f4f5f7'); rect(74, 30, 20, 1, '#a9adb3'); rect(76, 19, 1, 7, '#8a8f96'); rect(76, 34, 1, 10, '#8a8f96');
    S.visits.slice(0, 8).forEach(function (v, k) { rect(80 + (k % 4) * 3, 18 + Math.floor(k / 4) * 4, 2, 2, ['#ff6fae', '#57c7ff', '#ffd23f', '#8ef08e'][k % 4]); });
  }

  function lab(t) {
    var frame = Math.floor(t / 125), i;
    floorWall('#c9d3dd', '#b3bfcb', '#6e7782', '#5d6570');
    // whiteboard: one bar per project, a red dot on the one he's working on
    rect(4, 6, 30, 19, '#9aa0aa'); rect(5, 7, 28, 16, '#f6f7f9'); rect(6, 23, 26, 1, '#7d838d');
    PROJECTS.forEach(function (p, k) {
      var v = S.projects[p.id] || 0, y = 9 + k * 3;
      rect(7, y, 14, 2, '#dfe3ea'); rect(7, y, Math.round(14 * v / 100), 2, ['#ff6fae', '#57c7ff', '#8ef08e', '#ffc46b'][k]);
      if (S.project === p.id) rect(22, y, 2, 2, '#e0453a');
    });
    rect(26, 9, 5, 1, '#5f86ba'); rect(26, 12, 4, 1, '#5f86ba'); rect(27, 15, 4, 1, '#e0453a'); rect(26, 18, 5, 1, '#5f86ba');
    // gadget shelf
    rect(38, 13, 24, 2, '#8a6240'); rect(38, 23, 24, 2, '#8a6240');
    COLLECT.forEach(function (c, n) { if (S.collections.includes(c[0])) rect(39 + (n % 6) * 4, n < 6 ? 9 : 19, 3, 4, GADGET_COL[c[0]] || '#888'); });
    // drone on its charging dock
    rect(66, 19, 12, 2, '#5d6570'); px(71, 18, frame % 8 < 4 ? '#4ef08a' : '#204a3c');
    if (!acting('drone')) grid(frame % 2 ? ICON.drone : ICON.drone2, IP, 67, 14);
    // desk and monitor
    rect(34, 44, 36, 3, '#8a6240'); rect(36, 47, 2, 15, '#6b4a33'); rect(66, 47, 2, 15, '#6b4a33');
    rect(42, 28, 20, 13, '#2b2d34'); rect(51, 41, 2, 3, '#2b2d34'); rect(48, 43, 8, 1, '#2b2d34');
    if (acting('study')) { rect(43, 29, 18, 10, '#0d2b26'); for (i = 0; i < 4; i++) rect(45, 30 + i * 2, 3 + ((frame + i * 3) % 12), 1, ['#4ef0b0', '#7fd8ff', '#ffc46b', '#ff6fae'][i]); }
    else { rect(43, 29, 18, 10, '#75aeca'); rect(45, 31, 6, 1, '#dbf3ef'); rect(45, 33, 9, 1, '#dbf3ef'); rect(45, 35, 4, 1, '#dbf3ef'); }
    // paper tray: the stack grows with research
    rect(62, 41, 8, 3, '#9aa0aa');
    for (i = 0; i < Math.ceil(S.research / 20); i++) rect(63, 40 - i, 6, 1, i % 2 ? '#f2efe6' : '#ffffff');
    if (S.reviewAt) rect(64, 34, 4, 3, '#ffc46b');
    // 3D printer on a cabinet
    rect(76, 48, 18, 14, '#626a75'); rect(77, 50, 16, 4, '#737b86'); px(85, 52, '#3a3d42');
    rect(77, 30, 16, 18, '#36383e'); rect(79, 32, 12, 13, '#dce5df'); rect(80, 43, 10, 1, '#6d737a');
    if (acting('print')) { var pp = (t - act.t0) / act.dur, ph = Math.floor(pp * 9); rect(82, 43 - ph, 6, ph, '#e28443'); rect(79 + frame % 10, 33, 2, 2, '#3a3d42'); }
  }

  function garage(t) {
    var frame = Math.floor(t / 125), i;
    floorWall('#b5b7bd', '#9fa2a9', '#747780', '#63666e');
    rect(14, 64, 12, 2, '#686b74');
    rect(3, 4, 42, 34, '#87909a'); for (i = 7; i < 38; i += 4) rect(4, i, 40, 1, '#646c76'); rect(3, 4, 42, 2, '#5d6570');
    rect(49, 7, 14, 12, '#c8a26b'); rect(49, 7, 14, 1, '#a8834f');
    S.visits.slice(0, 6).forEach(function (v, k) { rect(50 + (k % 3) * 4, 9 + Math.floor(k / 3) * 5, 3, 4, ['#9fd3f2', '#e4c68b', '#2f86c4', '#f3a96b', '#9a9a92', '#d23b3b'][k]); });
    rect(66, 8, 28, 26, '#d8c9a4'); for (i = 0; i < 6; i++) for (var j = 0; j < 5; j++) px(68 + i * 5, 10 + j * 5, '#bfae86');
    rect(69, 12, 2, 10, '#7d838d'); rect(68, 11, 4, 2, '#7d838d'); rect(75, 13, 2, 10, '#8a6240'); rect(73, 11, 6, 3, '#5d6570');
    rect(87, 10, 1, 5, '#1b1b20'); rect(84, 15, 8, 6, '#2b2d34'); rect(86, 16, 3, 3, '#6ab0ff'); px(91, 15, '#c9ccd2');
    rect(64, 42, 30, 3, '#8a6240'); rect(65, 45, 2, 17, '#6b4a33'); rect(91, 45, 2, 17, '#6b4a33');
    rect(68, 36, 12, 6, '#e0453a'); rect(72, 34, 4, 2, '#9b2f27'); rect(68, 38, 12, 1, '#9b2f27');
    if (S.serviceKm >= 800 && frame % 8 < 4) rect(81, 35, 2, 2, '#ffd23f');
    rect(70, 53, 6, 9, '#e0453a'); rect(71, 51, 3, 2, '#b8322a'); rect(72, 55, 2, 4, '#f6f5ef');
    rect(80, 56, 7, 6, '#5f86ba'); rect(79, 55, 9, 1, '#8aa9d6'); rect(81, 54, 4, 2, '#ffd23f');
    if (!acting('drive')) jazz(4, 46, S.carClean < 50);
  }

  function shop(t) {
    var frame = Math.floor(t / 125), i;
    floorWall('#fbe3ee', '#f0c9da', '#f6e8ee', '#e9cfdb');
    for (i = 0; i < W; i += 8) rect(i + (i / 8 % 2 ? 4 : 0), FLOOR + 2, 4, 4, '#ecd4de');
    for (i = 0; i < 12; i++) { rect(i * 8, 0, 8, 5, i % 2 ? '#ff2e88' : '#fff2f8'); rect(i * 8 + 2, 5, 4, 1, i % 2 ? '#ff2e88' : '#fff2f8'); }
    // clothes rack: the outfits still for sale
    rect(4, 18, 24, 2, '#9aa0aa'); rect(5, 20, 1, 41, '#9aa0aa'); rect(26, 20, 1, 41, '#9aa0aa'); rect(3, 61, 26, 1, '#7d838d');
    [3, 4, 5, 6, 7].forEach(function (id, k) { var x = 7 + k * 4; px(x + 1, 20, '#555'); rect(x, 21, 3, 12, OUTFITS[id].pal.j); if (S.owned.includes(id)) rect(x, 33, 3, 1, '#3f9b4b'); });
    // smart home shelf
    rect(32, 19, 24, 2, '#8a6240'); rect(32, 8, 24, 3, '#ffd23f');
    var DC = { light: '#f7d77f', heater: '#dfaa88', echo: '#353940', screen: '#63bbaa', air: '#d4d9dc', plug: '#e3e5e6' };
    DEVICES.forEach(function (d, k) { if (!S.devices.includes(d[0])) rect(33 + k * 4, 14, 3, 5, DC[d[0]]); else rect(33 + k * 4, 18, 3, 1, '#c9ccd2'); });
    // furniture shelf
    rect(60, 19, 18, 2, '#8a6240');
    if (!S.furniture.includes('shelf')) { rect(61, 11, 5, 8, '#8a6240'); rect(62, 12, 3, 6, '#e5cfaa'); }
    if (!S.furniture.includes('rug')) { rect(67, 15, 5, 4, '#7275a9'); px(69, 16, '#a7aad3'); }
    if (!S.furniture.includes('hamster')) { rect(73, 13, 4, 6, '#c58b53'); px(75, 15, '#28242a'); }
    // gadget counter with today's stock
    rect(56, 42, 22, 20, '#8a6240'); rect(57, 43, 20, 8, '#cfe8f5'); rect(56, 42, 22, 1, '#ffffff');
    stock().forEach(function (id, k) { if (!S.collections.includes(id)) rect(58 + k * 4, 46, 3, 4, GADGET_COL[id] || '#888'); });
    // arcade cabinet
    rect(80, 18, 14, 44, '#7b2ff7'); rect(80, 18, 14, 4, '#ff2e88'); rect(82, 24, 10, 9, '#1c1230');
    var lit = Math.floor(t / 450) % 4; ['#ff2e88', '#2de2e6', '#ffc46b', '#b78bff'].forEach(function (c, k) { rect(83 + (k % 2) * 4, 25 + Math.floor(k / 2) * 4, 3, 3, k === lit ? c : '#3a2a55'); });
    rect(82, 36, 10, 3, '#2b2d34'); px(84, 37, '#ff2e88'); px(89, 37, '#2de2e6'); rect(86, 44, 2, 3, '#ffd23f');
  }

  function travel(t) {
    rect(0, 0, W, H, '#a5d2e6'); rect(0, 40, W, 32, '#7ca770'); rect(0, 61, W, 11, '#818690'); rect(0, 66, W, 1, '#efdfaa'); rect(72, 9, 6, 6, '#f7da7c');
    if (S.lastTrip === 'cornwall') { rect(0, 41, 96, 16, '#65a6cf'); rect(0, 48, 29, 13, '#d0bd8f'); }
    else if (S.lastTrip === 'stonehenge') { [[10, 30], [22, 28], [34, 30], [46, 28]].forEach(function (s) { rect(s[0], s[1], 6, 44 - s[1], '#9a9a92'); }); rect(8, 27, 18, 3, '#8b8b84'); rect(32, 27, 18, 3, '#8b8b84'); }
    else for (var i = 0; i < 4; i++) { rect(5 + i * 24, 27, 14, 17, '#b7846f'); rect(7 + i * 24, 25, 10, 2, '#6a5152'); rect(9 + i * 24, 31, 3, 3, '#f6efc6'); }
    if (!acting('drive')) jazz(56, 46, S.carClean < 50);
  }

  var DRAW = { home: home, bedroom: bedroom, kitchen: kitchen, lab: lab, garage: garage, shop: shop, travel: travel };
  function tint(sc) {
    var tod = hourKind();
    if (tod === 'day' || sc === 'shop' || sc === 'travel' || (sc === 'bedroom' && S.asleep) || (sc === 'home' && lampLit())) return;
    ctx.globalAlpha = tod === 'night' ? 0.22 : 0.1; rect(0, 0, W, H, '#0b1030'); ctx.globalAlpha = 1;
  }

  /* ------------------------------------------------------------------ hotspots */
  var hov = null, sel = null;
  function spots() {
    var a = [], sc = S.scene, dev = function (d) { return S.devices.includes(d); };
    function add(id, r, icon, en, zh, ven, vzh, fn, al) { a.push({ id: id, r: r, icon: icon, en: en, zh: zh, ven: ven, vzh: vzh, fn: fn, alert: !!al }); }
    if (simon) return a;
    if (!S.asleep && !acting('drive')) add('jelly', [Math.round(jx) + 3, FLOOR - SH + 1, 12, 14], '😊', 'Jelly', '金桔', 'Pat his head', '摸摸头', pat, S.mood < 25);
    if (sc === 'home') {
      add('window', [4, 6, 24, 18], '🪟', 'Window', '窗户', 'Look outside', '看看外面', lookOutside);
      add('calendar', [31, 4, 12, 15], '📅', 'Calendar', '日历', 'Daily tasks & rewards', '每日任务和奖励', function () { M.daily(); }, canClaim() || S.giftDay !== dayKey());
      if (dev('screen')) add('screen', [31, 23, 12, 9], '🖥️', 'ESP32 display', 'ESP32 小屏幕', 'Smart home panel', '智能家居面板', function () { M.hub(); });
      if (dev('air')) add('air', [45, 27, 9, 7], '🌬️', 'Air monitor', '空气质量传感器', 'Check the air', '看看空气', airCheck, S.clean < 50);
      add('trophies', [45, 13, 22, 11], '🏆', 'Trophy shelf', '奖杯架', 'Achievements', '成就', function () { M.badges(); });
      if (dev('light')) add('lamp', [50, 0, 11, 7], '💡', 'Smart lamp', '智能灯', lampLit() ? 'Turn off' : 'Turn on', lampLit() ? '关灯' : '开灯', soft(toggleLamp));
      if (S.furniture.includes('shelf')) add('shelf', [70, 6, 22, 20], '📚', 'Bookshelf', '书架', 'Read a book', '看会儿书', need(readBook));
      else add('poster', [72, 8, 16, 14], '🚁', 'Drone poster', '无人机海报', 'Look', '看看', function () { say("One day I'll build one like that.", '总有一天我也要造一个。'); });
      if (dev('heater')) add('heater', [3, 31, 18, 12], '🔥', 'Heater', '电暖气', S.heater ? 'Turn off' : 'Turn on', S.heater ? '关暖气' : '开暖气', soft(toggleHeater));
      if (S.furniture.includes('hamster')) add('hamster', [3, 45, 24, 17], '🐹', 'Hamster', '仓鼠', 'Look after him', '照顾仓鼠', function () { M.hamster(); }, hamsterLow());
      add('plant', [26, 38, 11, 24], '🌱', 'Plant', '盆栽', 'Water it', '浇浇水', waterPlant);
      if (dev('echo')) add('echo', [65, 43, 7, 6], '🔊', 'Echo Dot', 'Echo Dot', 'Play music', '放音乐', need(function () { doPlay(GAMES_BY.music); }));
      if (dev('plug')) add('plug', [88, 50, 6, 8], '🔌', 'Smart plug', '智能插座', S.plugOn ? 'Turn off' : 'Turn on', S.plugOn ? '关掉' : '打开', soft(togglePlug));
      add('tv', [68, 32, 26, 16], '📺', 'TV & PS5', '电视和 PS5', 'Play', '玩一会儿', function () { M.tv(); });
    } else if (sc === 'bedroom') {
      add('window', [40, 6, 22, 16], '🪟', 'Window', '窗户', 'Look outside', '看看外面', lookOutside);
      add('photo', [69, 8, 14, 12], '🖼️', 'Photo with friends', '和朋友的合照', 'Look', '看看', function () { say('Friends > compositions', '朋友比构图重要'); });
      add('wardrobe', [3, 17, 24, 45], '👔', 'Wardrobe', '衣柜', 'Change clothes', '换衣服', function () { M.wardrobe(); });
      add('bed', [36, 44, 58, 18], '🛏️', 'Bed', '床', S.asleep ? 'Wake him up' : 'Go to sleep', S.asleep ? '叫醒他' : '睡觉', doSleep, !S.asleep && S.energy < 20);
    } else if (sc === 'kitchen') {
      add('medicine', [39, 8, 14, 12], '💊', 'Medicine box', '药箱', S.sick ? 'See the doctor' : 'Have a look', S.sick ? '吃药看病' : '看看', need(medicine), S.sick);
      add('clock', [57, 7, 11, 11], '🕒', 'Clock', '挂钟', 'What time is it?', '几点了？', tellTime);
      add('cupboard', [4, 6, 30, 14], '🫙', 'Cupboard', '橱柜', 'Open', '打开', function () { say('White vinegar with Master Kong beef noodles. Unbeatable.', '白醋配康师傅红烧牛肉面，太必了'); });
      add('stove', [5, 32, 17, 13], '🍳', 'Stove', '灶台', 'Cook a meal', '做饭', function () { M.stove(); }, S.hunger < 25);
      add('sink', [22, 34, 15, 12], '🚰', 'Sink', '水槽', S.dishes ? 'Wash ' + S.dishes + (S.dishes > 1 ? ' dishes' : ' dish') : 'Tidy up', S.dishes ? '洗 ' + S.dishes + ' 个碗' : '收拾一下', need(doClean), S.dishes >= 3 || S.clean < 25);
      add('kettle', [37, 33, 12, 12], '☕', 'Kettle', '水壶', 'Coffee or tea', '咖啡还是茶', function () { M.kettle(); });
      add('fridge', [74, 14, 20, 48], '🧊', 'Fridge', '冰箱', 'Grab a snack', '拿点吃的', function () { M.fridge(); });
    } else if (sc === 'lab') {
      add('tray', [60, 33, 12, 11], '📮', 'Paper tray', '论文', 'Write & submit', '写论文投稿', function () { M.paper(); }, S.research >= 100 && !S.reviewAt);
      add('monitor', [41, 26, 22, 18], '💻', 'Computer', '电脑', 'Do research', '做科研', need(doStudy));
      add('board', [4, 6, 30, 19], '📋', 'Whiteboard', '白板', 'Pick a project', '选课题', function () { M.projects(); });
      add('gadgets', [37, 6, 26, 19], '🎧', 'Gadget shelf', '收藏架', 'Play with gadgets', '玩收藏', function () { M.gadgets(); });
      add('drone', [64, 9, 16, 13], '🚁', 'Drone', '无人机', 'Fly it', '飞一圈', need(function () { doPlay(GAMES_BY.drone); }));
      add('printer', [76, 29, 18, 20], '🖨️', '3D printer', '3D 打印机', 'Print something', '打印点东西', need(function () { doPlay(GAMES_BY.print); }));
    } else if (sc === 'garage') {
      add('camera', [82, 9, 12, 13], '📷', 'Camera', '相机', 'Photo walk', '扫街拍照', need(function () { doPlay(GAMES_BY.photo); }));
      add('toolbox', [67, 32, 14, 11], '🧰', 'Toolbox', '工具箱', 'Service the car · 30 🪙', '保养汽车 · 30 🪙', soft(serviceCar), S.serviceKm >= 1000);
      add('board', [48, 6, 16, 14], '📌', 'Postcards', '明信片墙', 'Look', '看看', function () { M.postcards(); });
      add('fuel', [69, 49, 9, 13], '⛽', 'Fuel can', '油桶', 'Refuel · 20 🪙', '加油 · 20 🪙', soft(refuel), S.fuel < 15);
      add('bucket', [79, 53, 10, 9], '🧽', 'Bucket', '水桶', 'Wash the car · 5 🪙', '洗车 · 5 🪙', soft(washCar), S.carClean < 50);
      add('car', [3, 44, 38, 18], '🚗', 'Honda Jazz', '本田 Jazz', 'Drive somewhere', '开车出去', function () { M.car(); });
    } else if (sc === 'shop') {
      add('devices', [31, 8, 26, 14], '💡', 'Smart home shelf', '智能家居货架', 'Buy devices', '买设备', function () { M.devices(); });
      add('furniture', [59, 8, 20, 14], '🛋️', 'Furniture', '家具', 'Buy furniture', '买家具', function () { M.furniture(); });
      add('rack', [3, 16, 26, 46], '👕', 'Clothes rack', '衣架', 'Buy outfits', '买衣服', function () { M.rack(); });
      add('counter', [55, 40, 24, 22], '🎧', 'Gadget counter', '电子产品柜台', "Today's stock", '今日上新', function () { M.counter(); });
      add('arcade', [79, 16, 16, 46], '🕹️', 'Arcade', '街机', 'Memory game', '记忆游戏', simonOpen);
    } else if (sc === 'travel') {
      add('car', [55, 44, 38, 18], '🚗', 'Honda Jazz', '本田 Jazz', 'Drive home', '开车回家', function () { goRoom('garage'); say('Home sweet home.', '到家啦。'); });
      add('view', [0, 6, 96, 34], '🏞️', 'The view', '风景', 'Take a photo', '拍张照', need(function () { doPlay(GAMES_BY.photo); }));
    }
    return a;
  }
  function spotAt(p) { var a = spots(); for (var i = 0; i < a.length; i++) { var r = a[i].r; if (p[0] >= r[0] && p[0] < r[0] + r[2] && p[1] >= r[1] && p[1] < r[1] + r[3]) return a[i]; } return null; }
  function curSpot() { var id = hov || sel; if (!id) return null; return spots().find(function (s) { return s.id === id; }) || null; }
  function marks(t, list) {
    var blink = Math.floor(t / 300) % 2;
    list.forEach(function (s) { if (s.alert && blink) grid(ICON.bang, IP, Math.min(W - 6, s.r[0] + s.r[2] - 4), Math.max(8, s.r[1] - 3)); });
    var id = hov || sel, s = list.find(function (x) { return x.id === id; });
    if (!s) return;
    var x = s.r[0] - 1, y = s.r[1] - 1, w = s.r[2] + 2, hh = s.r[3] + 2, c = blink ? '#ffe14d' : '#ffffff';
    rect(x, y, 3, 1, c); rect(x, y, 1, 3, c); rect(x + w - 3, y, 3, 1, c); rect(x + w - 1, y, 1, 3, c);
    rect(x, y + hh - 1, 3, 1, c); rect(x, y + hh - 3, 1, 3, c); rect(x + w - 3, y + hh - 1, 3, 1, c); rect(x + w - 1, y + hh - 3, 1, 3, c);
  }

  /* ------------------------------------------------------------------ animation state */
  var act = null;
  var jx = 40, tx = 40, nextWander = 0, lastFrame = -1, confetti = [];
  function start(type, dur, data) { act = { type: type, t0: performance.now(), dur: dur, data: data || {} }; tx = actX(); }
  function busy() { return act && performance.now() - act.t0 < act.dur; }

  function draw(t) {
    if (simon) { drawSimon(t); return; }
    var sc = S.scene, list = spots();
    (DRAW[sc] || home)(t);
    if (S.asleep) { if (sc === 'bedroom') sleeper(t); tint(sc); marks(t, list); return; }
    var a = busy() ? act : null, at = a ? t - a.t0 : 0, frame = Math.floor(t / 125);
    var x = Math.round(jx), y = FLOOR - SH + 1;
    var o = { mouth: S.sick || S.mood < 30 ? 'sad' : S.mood >= 60 ? 'happy' : 'flat', glint: frame % 40 < 2, blink: frame % 32 === 0 };
    if (!a && Math.abs(tx - jx) > 0.5 && frame % 2) y -= 1; // walking bob
    if (a && a.type === 'no') x += frame % 2 ? 1 : -1;
    if (a && a.type === 'eat') o.mouth = frame % 3 ? 'open' : 'flat';
    if (a && /pat|game|drone|photo|grad|spin|pill|read/.test(a.type)) o.mouth = 'happy';
    if (a && a.type === 'pat') o.blush = true;
    if (a && a.type === 'no') o.mouth = 'sad';
    if (!(a && a.type === 'drive')) drawJelly(x, y, o);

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
      } else if (a.type === 'read') {
        rect(x + 3, y + 16, 12, 7, '#5f86ba'); rect(x + 8, y + 16, 2, 7, '#f6f5ef'); rect(x + 4, y + 17, 3, 1, '#dfe7f5');
      } else if (a.type === 'photo') {
        grid(ICON.camera, IP, x + 6, y + 17);
        if (at > 900 && at < 1060) rect(0, 0, W, H, '#ffffff');
        if (at >= 1060) { rect(60, 10, 18, 20, '#f6f5ef'); rect(62, 12, 14, 12, '#9fd3f2'); rect(62, 20, 14, 4, '#6dbb5c'); rect(70, 14, 3, 3, '#ffd23f'); }
      } else if (a.type === 'drone') {
        var dx = 8 + (W - 28) * (0.5 + 0.5 * Math.sin(at / 520)), dy = 10 + 4 * Math.sin(at / 230);
        grid(frame % 2 ? ICON.drone : ICON.drone2, IP, dx, dy);
      } else if (a.type === 'drive') {
        if (sc === 'travel') jazz(-38 + Math.round(Math.min(1, p * 1.2) * 94), 46, S.carClean < 50);
        else jazz(4 + Math.round(p * 100), 46, S.carClean < 50);
      } else if (a.type === 'music') {
        rect(x + 2, y + 4, 2, 8, '#5a5e72'); rect(x + 14, y + 4, 2, 8, '#5a5e72'); rect(x + 3, y + 2, 11, 2, '#5a5e72');
        for (var n = 0; n < 3; n++) { var ny = y - 3 - Math.round(((p + n / 3) % 1) * 12); rect(x + 7 + n * 6, ny, 1, 4, '#855db5'); rect(x + 5 + n * 6, ny + 3, 3, 2, '#855db5'); }
      } else if (a.type === 'grad') {
        grid(ICON.cap, IP, x + 3, y - 4);
        confetti.forEach(function (c) { var cy = (c.y + c.v * at / 1000) % H; rect(c.x + Math.round(2 * Math.sin(at / 200 + c.x)), cy, 2, 1, c.c); });
      } else if (a.type === 'clean') {
        grid(ICON.spark, IP, x - 6, y + ((frame * 3) % 20));
      } else if (a.type === 'spin') {
        for (var m = 0; m < 4; m++) grid(ICON.spark, IP, x - 6 + (m % 2) * 24, y + 2 + Math.floor(m / 2) * 12 + (frame % 2));
      } else if (a.type === 'pat') {
        for (var hh = 0; hh < 3; hh++) {
          var hp2 = (p + hh / 3) % 1;
          ctx.globalAlpha = 1 - hp2; grid(ICON.heart, IP, x + 2 + hh * 6, y - 2 - Math.round(hp2 * 14)); ctx.globalAlpha = 1;
        }
      }
    }
    tint(sc); marks(t, list);
  }

  function needsAttention() { return S.sick || S.dishes >= 3 || S.hunger < 25 || S.mood < 25 || S.energy < 20 || S.clean < 25; }

  function loop(now) {
    var dt = Math.min(now - (loop.prev || now), 100); loop.prev = now;
    var wr = WANDER[S.scene] || [30, 46];
    if (!busy() && !S.asleep) {
      if (now > nextWander || tx < wr[0] || tx > wr[1]) { tx = wr[0] + Math.random() * (wr[1] - wr[0]); nextWander = now + 3000 + Math.random() * 5000; }
      if (jx < wr[0] - 14 || jx > wr[1] + 14) jx = tx;
      var d = tx - jx; if (Math.abs(d) > 0.5) jx += Math.sign(d) * Math.min(Math.abs(d), dt * 0.008);
    } else if (busy()) { jx = actX(); }
    var f = Math.floor(now / 125);
    if (f !== lastFrame) { lastFrame = f; draw(now); }
    requestAnimationFrame(loop);
  }

  /* ------------------------------------------------------------------ speech + UI */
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
  function render() {
    daily(); checkBadges(); hud();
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
    led.classList.toggle('on', needsAttention());
    root.classList.toggle('is-asleep', S.asleep);
    todayUI(); roomUI(); hintUI();
  }

  /* ------------------------------------------------------------------ actions */
  /* ------------------------------------------------------------------ actions */
  var FOODS = [
    { id: 'pork', icon: 'pork', emoji: '🌶️', en: 'Spicy boiled pork', zh: '水煮肉片', d: { hunger: 40, mood: 12 }, dish: true,
      say: [['Spicy! Tastes like home 🌶️', '辣！就是家里的味道 🌶️'], ['Need rice. More rice.', '米饭，再来一碗米饭。']] },
    { id: 'coffee', icon: 'coffee', emoji: '☕', en: 'Coffee', zh: '咖啡', d: { energy: -8, mood: -8 },
      say: [["I'm f**king allergic to coffee.", '我特么咖啡过敏'], ['Ugh, disgusting.', '呕，真难喝']] },
    { id: 'apple', icon: 'apple', emoji: '🍎', en: 'Apple', zh: '苹果', d: { hunger: 15, mood: 2 },
      say: [['Crunchy. Healthy-ish 🍎', '嘎嘣脆，算健康吧 🍎']] },
    {id:'rice',icon:'rice',emoji:'🍚',en:'Rice bowl',zh:'盖饭',d:{hunger:30,mood:6},dish:true,say:[['Proper lunch!', '好好吃顿饭！']]},
    {id:'tea',icon:'tea',emoji:'🍵',en:'Tea',zh:'喝茶',d:{hunger:5,mood:8,energy:8},say:[['A little break.', '休息一下。']]},
    {id:'kungpao',icon:'rice',emoji:'🥘',en:'Kung pao chicken',zh:'宫保鸡丁',d:{hunger:35,mood:10},dish:true,say:[['A little spicy!','香辣下饭！']]},
    {id:'guobaorou',icon:'pork',emoji:'🍖',en:'Crispy sweet & sour pork',zh:'锅包肉',d:{hunger:38,mood:18},dish:true,say:[['Crunchy!','外酥里嫩！']]},
    {id:'soy',icon:'tea',emoji:'🥛',en:'Soy milk',zh:'豆奶',d:{hunger:12,mood:3,energy:6},say:[['Daily soy milk.','今天也喝豆奶。']]},
    {id:'hotpot',icon:'pork',emoji:'🍲',en:'Hot pot',zh:'火锅',d:{hunger:55,mood:22},dish:true,say:[['More hot pot!','再涮一点！']]},
    {id:'cake',icon:'cake',emoji:'🍰',en:'Cake',zh:'蛋糕',d:{hunger:20,mood:15},say:[['Dessert time! A bit too sweet!', '甜品时间，有点甜！']]},
    {id:'beer',icon:'beer',emoji:'🍺',en:'Beer',zh:'啤酒',d:{energy:-8,mood:-8},say:[["Really don't like it. Don't give me that. No.", '真不爱喝，别给我，不要']]},
    {id:'milktea',icon:'milktea',emoji:'🧋',en:'Bubble tea',zh:'奶茶',d:{hunger:10,mood:10},say:[["Interning at a bubble tea shop wouldn't be bad.", '去奶茶店实习还是不错的']]},
    {id:'stew',icon:'stew',emoji:'🥘',en:'Green beans & potato stew',zh:'豆角炖土豆',d:{hunger:40,mood:18},dish:true,say:[['Makes me miss home.', '想家里了']]},
    {id:'veg',icon:'apple',emoji:'🥦',en:'Vegetables',zh:'蔬菜',d:{},say:[["Keep it away. I'm a pure carnivore.", '别给我，我是纯食肉动物']]}
  ];
  var DOCTOR = { id: 'pill', emoji: '💊', en: 'See the doctor', zh: '看医生' };
  var GAMES = [
    { id: 'photo', emoji: '📷', en: 'Photo walk', zh: '扫街拍照', d: { mood: 20, energy: -8, hunger: -4 },
      say: [['Gimme a kiss, babe.', '亲一口宝贝儿'], ["Friends > compositions. Can't stand landscape photographers.", '朋友比构图重要，看不惯风景照人']] },
    { id: 'game', room: 'home', emoji: '🎮', en: 'PS5', zh: '打 PS5', d: { mood: 25, energy: -10, hunger: -5 },
      say: [["Jason's so hot. And Lucia…", '杰森好帅，露西亚……'], ['WTF, who drove off in my car?', '我擦我车被谁开走了']] },
    { id: 'drone', room: 'lab', emoji: '🚁', en: 'Fly a drone', zh: '飞无人机', d: { mood: 22, energy: -8, hunger: -4 },
      say: [['Look, it flies! 🚁', '看，飞起来了！🚁'], ["Smooth landing. Holy sh*t, I'm good.", '稳稳落地，卧槽牛逼']] },
    {id:'drive',room:'garage',animation:'drive',emoji:'🚗',en:'Drive the Jazz',zh:'开 Jazz 兜风',d:{mood:24,energy:-7,hunger:-4},say:[['Crappy car. Damn, I miss the Audi.', '破车，妈的，想念奥迪']]},
    {id:'music',animation:'music',emoji:'🎧',en:'Listen to music',zh:'听音乐',d:{mood:17,energy:-2,hunger:-2},say:[['♪ Spring goes, spring comes back~', '♪ 春去春回来~'], ['♪ Because the butterflies sent word…', '♪ 因为蝴蝶那边捎来了消息……']]},
    {id:'print',room:'lab',animation:'print',emoji:'🛠️',en:'3D print',zh:'玩 3D 打印',d:{mood:16,energy:-6,hunger:-3},say:[['First layer looks good!', '首层打印成功！'], ["F**k, it's warping again.", '我操了，又翘边了']]}
  ];
  var STUDY = [['Reading papers 📄', '在读论文 📄'], ['Simulation crashed. Again.', '仿真又崩了。'], ['Supervisor: good progress!', '导师：进展不错！'],
               ['Debugging at 2am', '凌晨两点在 debug'], ['Writing the literature review', '在写文献综述'], ['Soldering a new board 🔧', '在焊新板子 🔧']];
  var IDLE = [["Thinking about drones 🚁", '在想无人机 🚁'], ['Trying to be the laziest person alive 😴', '力争全世界最懒的人 😴'],
              ['Costco run this weekend?', '周末去 Costco 采购？'], ['Fancy a drive later? 🚗', '待会儿去兜风？🚗'],
              ['Which Walkman today? 🎧', '今天用哪台随身听？🎧'], ['Did I water the plants? 🌱', '我浇花了吗？🌱'], ['Should I buy another ESP32?', '要不要再买个 ESP32？'], ['The heating bill again…', '暖气电费又来了……'], ['I should appeal that parking ticket.', '停车罚单？我要申诉！'],
              ["What's my mum up to?", '我妈噶哈呢'], ["Is my supervisor over being ill yet? I need those parts.", '我导最近生病结束没，我着急要零件呢'],
              ['Anything worth buying on eBay?', 'eBay 最近有啥可以买的没'], ['Time to change the car air freshener?', '我车上的香薰是不是该换了'],
              ['Should I head to Reading?', '我是不是该去雷丁了'], ['Did I forget something?', '我是不是忘了啥'], ['Who was I going to see?', '我要去找谁来着'],
              ["Whatever, anything's fine, you decide.", '随便，都行，你定'], ["Ooh, Arc'teryx sale!", '诶，始祖鸟打折！'],
              ['Let me check the new cars at the dealer.', '去 4S 店看看有啥新车'], ['Brazil Sis is out again.', '巴西姐又出门了']];
  var PATS = [['Dandruff incoming.', '头皮屑掉下来了'], ['My stamen tickles.', '雄蕊痒痒的'], ['Ahh, that hit the spot.', '摸爽了'], ['Wait, what was I doing?', '我要干什么来着'],
              ['Did MJ have a fight today?', 'MJ 有没有吵架'], ['Milan makes bank fixing lifts.', '米兰修电梯真挣钱啊'], ["What's Sloth up to these days?", '树懒最近在干嘛'],
              ["Haven't seen Wang Xiaofeng in ages.", '好久没找王晓风了'], ['Has Lao Gu lost weight yet?', '老谷瘦了没有'], ["How's Elephant's master's going?", '大象研究生咋样了'],
              ['Has Gao Qi finished studying yet?', '高琪学完没呢'], ['Is Happy Dog still happy?', '快乐狗还快乐吗'], ['Did John cook today?', 'John 今天做饭没呢'],
              ["Has Xiaobo's finger grown back yet?", '小博手指头长出来点没'], ['Gotta shower at the lab today.', '今天得去实验室洗个澡']];
  var ASLEEP = ["Don't f**king touch me. Sleeping.", '别他妈碰我，睡觉呢'];

  function doFeed(o) {
    if (o.id === 'pill') {
      S.sick = false; start('pill', 1800); apply({ mood: 5, hunger: Math.max(0, Math.ceil(25-S.hunger)), clean: Math.max(0, Math.ceil(25-S.clean)) }); if(S.dishes>=5) S.dishes=4; say('Feeling better already 💊', '感觉好多了 💊'); return;
    }
    if (o.id === 'veg') return refuse(o.say[0][0], o.say[0][1]);
    if (o.id === 'tea' && S.energy >= 95) return refuse('Already buzzing ⚡', '已经很精神了 ⚡');
    if (['coffee', 'beer', 'tea'].indexOf(o.id) < 0 && S.hunger >= 95) return refuse("I'm full, really", '真的吃不下了');
    S.scene='kitchen'; S.meals++; daily().feed++; start('eat', 2200, { icon: o.icon }); apply(o.d);
    var line = pick(o.say); say(line[0], line[1]);
    if (o.dish) S.dishes = Math.min(5, S.dishes + (o.id==='hotpot'?2:1)); checks();
  }
  function doPlay(o) {
    if (S.sick) return refuse("Feeling off. I'm dying.", '不得劲了，要死了');
    if (S.energy < 15) return refuse('Too tired to play', '累了，玩不动');
    if(o.id==='drive'&&!driveCar(12))return; if(o.room)S.scene=o.room; S.plays++; daily().play++; earn(3); start(o.animation || o.id, o.id === 'drone' ? 3200 : 2600); apply(o.d);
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
      if (S.energy < 80) { S.mood = clamp(S.mood - 8); say("Damn, I'm dead tired. What's all this crap?", '妈的困死了，整着逼事儿'); }
      else say('F**k, survived another day.', '操，又活了一天');
    } else {
      closeMenu(); act = null; S.asleep = true; S.scene = 'bedroom'; say('Night night, babe.', '晚安宝贝儿');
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
    var l = pick(PATS);
    say(l[0], l[1], 1500); render(); save();
  }
  /* ------------------------------------------------------------------ research, trips, shop data */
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
  function driveCar(km){var fuel=km*.12;if(S.fuel<fuel){refuse('Need to refuel!','油量不足，先加油吧！');return false;}if(S.serviceKm>=1000){refuse('Is my timing chain loose?','我正时链条是不是松了');return false;}S.fuel=Math.max(0,S.fuel-fuel);S.mileage+=km;S.serviceKm+=km;S.carClean=clamp(S.carClean-km*.04);return true;}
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
    if (Math.random()<j.prob) { S.papers++; S.published[j.id]=(S.published[j.id]||0)+1; earn(j.reward); S.reviewNotice=1; S.rejectStreak=0; say('Paper accepted at '+j.en+'! 🎉','论文被 '+j.zh+' 接收了！🎉',4000); }
    else { S.rejected++; S.rejectStreak++; S.research=Math.max(S.research,60); S.reviewNotice=2; say('Reviewer 2 wants revisions…','审稿人二号要求返修……',4000); }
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
  /* ------------------------------------------------------------------ little canvases: avatars and postcards */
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

  /* ------------------------------------------------------------------ small actions on things in the rooms */
  var GAMES_BY = {}; GAMES.forEach(function (g) { GAMES_BY[g.id] = g; });
  function need(fn) { return function () { if (S.asleep) return say(ASLEEP[0], ASLEEP[1]); if (busy()) return; fn(); render(); save(); }; }
  function soft(fn) { return function () { fn(); render(); save(); }; }
  function canClaim() { var d = daily(); return !d.claimed && d.feed >= 2 && d.study >= 2 && d.play >= 1; }
  function hamsterLow() { return S.furniture.includes('hamster') && (S.hamsterFood < 30 || S.hamsterWater < 30 || S.hamsterClean < 30); }
  function lampLit() { return S.devices.includes('light') && (S.lamp > 0 || (S.autoLight && hourKind() !== 'day')); }
  function toggleLamp() { var on = !lampLit(); S.lamp = on ? 100 : 0; S.autoLight = false; toast(on ? 'Light on' : 'Light off', on ? '开灯' : '关灯'); }
  function toggleHeater() {
    if (!S.heater && S.coins <= 0) return say('No coins left for the electricity…', '没钱交电费了……');
    S.heater = !S.heater; toast(S.heater ? 'Heater on · 2 🪙 an hour' : 'Heater off', S.heater ? '暖气开了 · 每小时 2 🪙' : '暖气关了');
  }
  function togglePlug() { S.plugOn = !S.plugOn; toast(S.plugOn ? 'Plug on' : 'Plug off', S.plugOn ? '插座打开' : '插座关闭'); }
  function lookOutside() {
    var w = weather(), tod = hourKind();
    var l = tod === 'night' ? ['Stars are out. Research time?', '星星出来了，该搞科研了？'] : tod === 'dusk' ? ['Pretty sunset tonight.', '今天的晚霞真好看。'] :
            w === 'rain' ? ['Bristol rain, as usual.', '布里斯托又下雨了。'] : w === 'cloud' ? ['Grey sky. Classic UK.', '阴天，经典英国。'] : ['Sunny! Perfect for a photo walk.', '大晴天，适合扫街拍照！'];
    say(l[0], l[1]);
  }
  function tellTime() { var s = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); say("It's " + s, '现在 ' + s); }
  function airCheck() { var l = S.clean >= 50 ? ['Air quality: good.', '空气质量：良好。'] : ['Stuffy… time to tidy up.', '有点闷……该收拾了。']; say(l[0], l[1]); }
  function waterPlant() {
    var age = Math.floor((Date.now() - S.born) / DAY) + 1;
    if (S.plantDay === dayKey()) return say('Already watered today.', '今天已经浇过水了。');
    S.plantDay = dayKey(); S.mood = clamp(S.mood + 3); say('Day ' + age + ' together. It keeps growing!', '在一起的第 ' + age + ' 天，它还在长！'); render(); save();
  }
  function readBook() {
    start('read', 2000); apply({ mood: 6, energy: -2 });
    var l = pick([['Fugui, you poor thing. — To Live', '福贵儿，你好惨 ——《活着》'], ['One tree becomes a forest. — The Secrets of Plants', '独木成林 ——《植物的奥秘》'], ["How's the Elephant's Foot doing now? — Chernobyl", '大象腿现在怎么样了 ——《切尔诺贝利》']]); say(l[0], l[1]);
  }
  function medicine() { if (!S.sick) return say("I'm not sick, why would I take medicine?", '我没病吃什么药'); doFeed(DOCTOR); }
  function refuel() {
    if (S.fuel >= 100) return say('The tank is full.', '油是满的。');
    if (S.coins < 20) return say('Need 20 coins to refuel.', '加油要 20 金币。');
    S.coins -= 20; S.fuel = 100; toast('⛽ Fuel 100%', '⛽ 油量 100%');
  }
  function washCar() {
    if (S.carClean >= 100) return say('Already shiny.', '已经很干净了。');
    if (S.coins < 5) return say('Need 5 coins.', '洗车要 5 金币。');
    S.coins -= 5; S.carClean = 100; toast('🧽 Shiny!', '🧽 洗干净了！');
  }
  function serviceCar() {
    if (!S.serviceKm) return say('Just had a service.', '刚保养过。');
    if (S.coins < 30) return say('A service costs 30 coins.', '保养要 30 金币。');
    S.coins -= 30; S.serviceKm = 0; toast('🔧 Serviced', '🔧 保养完成');
  }
  function hamsterCare(k) {
    S[k] = 100;
    if (S.hamsterFood >= 90 && S.hamsterWater >= 90 && S.hamsterClean >= 90 && S.hamsterDay !== dayKey()) {
      var y = new Date(Date.now() - DAY), yesterday = y.getFullYear() + '-' + (y.getMonth() + 1) + '-' + y.getDate();
      S.hamsterStreak = S.hamsterDay === yesterday ? S.hamsterStreak + 1 : 1; S.hamsterDay = dayKey(); S.hamsterCareDays++;
    }
  }
  function wear(i) { S.outfit = i; if (!S.asleep) { start('spin', 800); say(OUTFITS[i].en, OUTFITS[i].zh); } }
  function roadTrip(t) {
    if (S.sick) return refuse('Not feeling well…', '不太舒服……');
    if (S.energy < 20 || S.hunger < 20) return refuse('Too tired for a road trip', '太累了，不想开远途');
    if (!driveCar(t.km)) return;
    S.scene = 'travel'; S.lastTrip = t.id; hov = sel = null; if (!S.visits.includes(t.id)) { S.visits.push(t.id); earn(10); }
    apply({ mood: 20, energy: -15, hunger: -10 }); start('drive', 3200); say('Postcard from ' + t.en + '!', '来自' + t.zh + '的明信片！');
  }
  function journal() { return JOURNALS.find(function (j) { return j.id === S.journal; }) || JOURNALS[0]; }
  function submitPaper() {
    var j = journal();
    if (S.research >= 100 && !S.reviewAt) { S.research = 0; S.reviewAt = Date.now() + j.minutes * 60000; S.reviewJournal = j.id; S.reviewNotice = 0; say('Fingers crossed 🤞', '祈祷一下 🤞'); }
  }
  function reviewText() {
    var n = Math.max(0, Math.ceil((S.reviewAt - Date.now()) / 1000)), lj = JOURNALS.find(function (j) { return j.id === S.lastJournal; }) || JOURNALS[0], mm = Math.floor(n / 60) + ':' + ('0' + n % 60).slice(-2);
    return S.reviewAt ? '⏳ ' + L('Under review · ' + mm, '审稿中 · ' + mm)
      : S.reviewNotice === 1 ? '🎉 ' + L('Accepted at ' + lj.en + '! +' + lj.reward + ' coins', '被 ' + lj.zh + ' 接收！+' + lj.reward + ' 金币')
      : S.reviewNotice === 2 ? '✍️ ' + L('Revisions requested. Research kept at 60+.', '需要返修，研究成果保留在 60 以上。')
      : '📭 ' + L('No paper under review.', '暂无审稿中的论文。');
  }

  /* ------------------------------------------------------------------ on-screen menus */
  var DEV_ICON = { light: '💡', heater: '🔥', echo: '🔊', screen: '🖥️', air: '🌬️', plug: '🔌' };
  var GADGET_ICON = { walkman: '📼', thinkpad: '💻', garmin: '⌚', esp32: '🧩', epaper: '📟', nokia: '📱', camera: '📷', ps5: '🎮', printer: '🖨️', radio: '📻', ipod: '🎵', minidisc: '💿' };
  var BADGE_ICON = { firstmeal: '🍚', scholar: '📚', doctor: '🎓', paper: '📄', rich: '💰', friend: '🤝', home: '🛋️', week: '📆', nightowl: '🦉', refuse: '🏖️', crash: '💥', reviewer: '🧐', driver: '🚗', traveller: '🗺️', gadgets: '🎧', smart: '💡', hamcare: '🐹', electric: '⚡', eternal: '♾️', autonomous: '🤖' };
  function h(tag, cls, html, parent) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; if (parent) parent.appendChild(e); return e; }
  function chips(d) { return Object.keys(d).map(function (k) { return '<em class="' + (d[k] > 0 ? 'up' : 'down') + '">' + { hunger: '🍜', mood: '💛', energy: '⚡', clean: '🫧', phd: '🎓' }[k] + (d[k] > 0 ? '+' : '') + d[k] + '</em>'; }).join(''); }
  var curMenu = null, menuBack = null, menuGen = 0;
  function focusables() { return Array.prototype.slice.call(menu.querySelectorAll('.pj-menu-grid button:not(:disabled)')); }
  function showMenu(o) {
    var again = !menu.hidden && curMenu === o.fn, keep = again ? focusables().indexOf(document.activeElement) : -1;
    menuGen++; curMenu = o.fn || null; menuBack = o.back || null;
    menu.innerHTML = ''; menu.className = 'pj-menu' + (o.cls ? ' ' + o.cls : ''); menu.hidden = false; root.classList.add('menu-open');
    var head = h('div', 'pj-menu-head', null, menu);
    h('p', 'pj-menu-h', '<i aria-hidden="true">' + (o.icon || '') + '</i>' + L(o.en, o.zh), head);
    h('span', 'pj-menu-coins', '🪙 ' + S.coins, head);
    var x = h('button', 'pj-menu-x', menuBack ? '‹' : '×', head); x.type = 'button'; x.setAttribute('aria-label', menuBack ? 'Back' : 'Close'); x.addEventListener('click', menuB);
    (o.info || []).forEach(function (t) { h('p', 'pj-menu-info', t, menu); });
    var g = h('div', 'pj-menu-grid' + (o.cols ? ' c' + o.cols : ''), null, menu);
    (o.items || []).forEach(function (it) {
      var b = h(it.act ? 'button' : 'div', 'pj-tile' + (it.on ? ' on' : '') + (it.dim ? ' dim' : ''), null, g);
      if (it.act) { b.type = 'button'; b.disabled = !!it.disabled; b.addEventListener('click', function () { tileClick(it); }); b.addEventListener('focus', function () { markSel(b); }); }
      var art = h('span', 'pj-tile-art', null, b); if (it.canvas) art.appendChild(it.canvas); else art.textContent = it.icon || '';
      h('span', 'pj-tile-t', L(it.en, it.zh), b);
      if (it.sub) h('small', 'pj-tile-s', L(it.sub[0], it.sub[1]), b);
      if (it.d) h('small', 'pj-chips', chips(it.d), b);
      if (it.bar != null) h('span', 'pj-mini', '<i style="width:' + Math.round(it.bar) + '%"></i>', b);
    });
    if (!again) menu.scrollTop = 0;
    var f = focusables();
    if (f.length) f[Math.max(0, Math.min(keep < 0 ? 0 : keep, f.length - 1))].focus({ preventScroll: true }); else x.focus({ preventScroll: true });
    hintUI();
  }
  function tileClick(it) {
    if (it.awake !== false) { if (S.asleep) { closeMenu(); return say(ASLEEP[0], ASLEEP[1]); } if (busy()) return; }
    var g = menuGen, again = curMenu;
    if (it.close) closeMenu();
    it.act();
    render(); save();
    if (!it.close && g === menuGen && !menu.hidden && again) again();
  }
  function closeMenu() {
    if (menu.hidden) return;
    var had = menu.contains(document.activeElement);
    menu.hidden = true; menuGen++; curMenu = menuBack = null; root.classList.remove('menu-open');
    if (had) cv.focus({ preventScroll: true });
    hintUI();
  }
  function menuB() { if (menuBack) menuBack(); else closeMenu(); }
  function menuMove(k) {
    var f = focusables(), i = f.indexOf(document.activeElement);
    if (!f.length) { menu.scrollTop += k === 'up' || k === 'left' ? -40 : 40; return; }
    var g = menu.querySelector('.pj-menu-grid'), cols = getComputedStyle(g).gridTemplateColumns.split(' ').length || 1;
    if (i < 0) return focusTile(f[0]);
    var tiles = Array.prototype.slice.call(g.children), pos = tiles.indexOf(f[i]);
    var step = k === 'left' ? -1 : k === 'right' ? 1 : k === 'up' ? -cols : cols;
    for (var p = pos + step; p >= 0 && p < tiles.length; p += step) if (f.indexOf(tiles[p]) >= 0) return focusTile(tiles[p]);
  }
  function markSel(el) { var o = menu.querySelector('.pj-tile.sel'); if (o && o !== el) o.classList.remove('sel'); if (el) el.classList.add('sel'); }
  function focusTile(el) {
    el.focus({ preventScroll: true });
    var top = el.offsetTop, bot = top + el.offsetHeight;
    if (top < menu.scrollTop + 8) menu.scrollTop = top - 48; else if (bot > menu.scrollTop + menu.clientHeight - 8) menu.scrollTop = bot - menu.clientHeight + 12;
  }
  function playTile(id) { var o = GAMES_BY[id]; return { icon: o.emoji, en: o.en, zh: o.zh, d: o.d, close: true, act: function () { doPlay(o); } }; }
  function foodTiles(ids) { return FOODS.filter(function (f) { return ids.indexOf(f.id) >= 0; }).map(function (o) { return { icon: o.emoji, en: o.en, zh: o.zh, d: o.d, close: true, act: function () { doFeed(o); } }; }); }
  function task(icon, en, zh, n, max) { n = Math.min(n, max); return { icon: icon, en: en, zh: zh, sub: [n + ' / ' + max, n + ' / ' + max], bar: n / max * 100, on: n >= max }; }
  function goShop() { return { icon: '🛍️', en: 'More at the shop', zh: '去商店买更多', awake: false, act: function () { goRoom('shop'); } }; }

  var M = {};
  M.fridge = function () { showMenu({ fn: M.fridge, icon: '🧊', en: 'Fridge', zh: '冰箱', info: [L('Snacks and cold things.', '零食和冷饮。')], items: foodTiles(['apple', 'cake', 'soy', 'milktea', 'beer', 'veg']) }); };
  M.stove = function () { showMenu({ fn: M.stove, icon: '🍳', en: 'Stove', zh: '灶台', info: [L('A proper meal. Every one leaves dirty dishes in the sink.', '做顿正经饭。每顿饭都会在水槽里留下脏碗。')], items: foodTiles(['pork', 'stew', 'rice', 'kungpao', 'guobaorou', 'hotpot']) }); };
  M.kettle = function () { showMenu({ fn: M.kettle, icon: '☕', en: 'Kettle', zh: '水壶', items: foodTiles(['coffee', 'tea']) }); };
  M.tv = function () { showMenu({ fn: M.tv, icon: '📺', en: 'TV & PS5', zh: '电视和 PS5', items: ['game', 'music'].map(playTile) }); };
  M.daily = function (back) {
    eventOfDay(); var d = daily(), got = S.giftDay === dayKey(), self = function () { M.daily(back); };
    showMenu({ fn: self, back: back, icon: '📅', en: 'Today', zh: '今天',
      info: S.events.slice(0, 3).map(function (e) { return '• ' + L(e.en, e.zh) + (e.reward ? ' <b>+' + e.reward + ' 🪙</b>' : ''); }),
      items: [task('🍜', 'Eat twice', '吃两顿饭', d.feed, 2), task('💻', 'Study twice', '学习两次', d.study, 2), task('🎮', 'Play once', '玩一次', d.play, 1),
        { icon: '🎁', en: d.claimed ? 'Claimed' : 'Claim 25 🪙', zh: d.claimed ? '已领取' : '领取 25 🪙', on: d.claimed, disabled: !canClaim(), awake: false,
          act: function () { if (canClaim()) { daily().claimed = true; earn(25); toast('+25 🪙', '+25 🪙'); } } },
        { icon: '✅', en: got ? 'Checked in' : 'Check in +15 🪙', zh: got ? '已签到' : '签到 +15 🪙', on: got, disabled: got, awake: false,
          act: function () { if (S.giftDay !== dayKey()) { S.giftDay = dayKey(); earn(15); toast('+15 🪙', '+15 🪙'); } } }] });
  };
  M.badges = function (back) {
    showMenu({ fn: function () { M.badges(back); }, back: back, icon: '🏆', en: 'Achievements · ' + S.badges.length + '/' + BADGES.length, zh: '成就 · ' + S.badges.length + '/' + BADGES.length, cols: 5, cls: 'small',
      items: BADGES.map(function (b) { var got = S.badges.includes(b[0]); return { icon: got ? BADGE_ICON[b[0]] || '🏅' : '🔒', en: b[1], zh: b[2], on: got, dim: !got }; }) });
  };
  M.hamster = function () {
    showMenu({ fn: M.hamster, icon: '🐹', en: 'Hamster', zh: '仓鼠', info: [L('Care streak: ' + S.hamsterStreak + ' days. Hamsters here never die.', '连续照顾 ' + S.hamsterStreak + ' 天。这里的仓鼠不会死。')],
      items: [['hamsterFood', '🌻', 'Feed', '喂食'], ['hamsterWater', '💧', 'Fresh water', '换水'], ['hamsterClean', '🧹', 'Clean the cage', '清理笼子']].map(function (a) {
        return { icon: a[1], en: a[2], zh: a[3], sub: [Math.round(S[a[0]]) + '%', Math.round(S[a[0]]) + '%'], bar: S[a[0]], disabled: S[a[0]] >= 99, awake: false, act: function () { hamsterCare(a[0]); } };
      }) });
  };
  M.hub = function () {
    var items = [], lit = lampLit();
    S.devices.forEach(function (id) {
      var d = DEVICES.find(function (x) { return x[0] === id; }); if (!d || id === 'screen') return;
      if (id === 'light') items.push({ icon: '💡', en: d[1], zh: d[2], sub: lit ? ['On', '开'] : ['Off', '关'], on: lit, awake: false, act: toggleLamp });
      else if (id === 'heater') items.push({ icon: '🔥', en: d[1], zh: d[2], sub: S.heater ? ['On', '开'] : ['Off', '关'], on: S.heater, awake: false, act: toggleHeater });
      else if (id === 'plug') items.push({ icon: '🔌', en: d[1], zh: d[2], sub: S.plugOn ? ['On', '开'] : ['Off', '关'], on: S.plugOn, awake: false, act: togglePlug });
      else if (id === 'echo') items.push({ icon: '🔊', en: 'Play music', zh: '放音乐', sub: ['Echo Dot', 'Echo Dot'], close: true, act: function () { doPlay(GAMES_BY.music); } });
      else if (id === 'air') items.push({ icon: '🌬️', en: d[1], zh: d[2], sub: S.clean >= 50 ? ['Air: good', '空气良好'] : ['Stuffy', '有点闷'] });
    });
    if (S.devices.includes('light')) items.push({ icon: '🌗', en: 'Auto light', zh: '自动灯光', sub: S.autoLight ? ['On after dark', '天黑自动开'] : ['Off', '关'], on: S.autoLight, awake: false, act: function () { S.autoLight = !S.autoLight; } });
    items.push({ icon: '🌙', en: 'Sleep routine', zh: '睡眠模式', sub: ['Everything off, bedtime', '全部关掉，睡觉'], close: true, awake: false, act: function () { S.lamp = 0; S.autoLight = false; S.heater = false; S.plugOn = false; if (!S.asleep) doSleep(); } });
    showMenu({ fn: M.hub, icon: '🖥️', en: 'Smart home', zh: '智能家居', items: items,
      info: ['🌡️ ' + S.temperature.toFixed(1) + '°C · ' + L(S.heater ? 'heater on, 2 🪙 an hour' : 'heater off', S.heater ? '暖气开着，每小时 2 🪙' : '暖气关着')] });
  };
  M.wardrobe = function () {
    var items = S.owned.slice().sort(function (a, b) { return a - b; }).map(function (i) {
      return { canvas: avatar(i), en: OUTFITS[i].en, zh: OUTFITS[i].zh, sub: S.outfit === i ? ['Wearing', '穿着中'] : ['Wear', '换上'], on: S.outfit === i, close: true, awake: false, act: function () { wear(i); } };
    });
    items.push(goShop());
    showMenu({ fn: M.wardrobe, icon: '👔', en: 'Wardrobe', zh: '衣柜', items: items });
  };
  M.projects = function () {
    showMenu({ fn: M.projects, icon: '📋', en: 'Projects', zh: '课题', info: [L('Research only happens from 18:00 to 07:00. Tap the computer to work.', '他只在 18:00 到早上 7:00 做科研。点电脑开始干活。')],
      items: PROJECTS.map(function (p) {
        var v = S.projects[p.id] || 0, cur = S.project === p.id;
        return { icon: p.icon, en: p.en, zh: p.zh, sub: [v + '%' + (cur ? ' · now' : ''), v + '%' + (cur ? ' · 进行中' : '')], bar: v, on: cur, awake: false, act: function () { S.project = p.id; } };
      }) });
  };
  M.paper = function () {
    var j = journal(), can = S.research >= 100 && !S.reviewAt;
    var items = [{ icon: '📮', en: 'Submit to ' + j.en, zh: '投稿到 ' + j.zh, sub: ['Research ' + S.research + '/100', '研究成果 ' + S.research + '/100'], bar: S.research, on: can, disabled: !can || S.sick, act: submitPaper }];
    JOURNALS.forEach(function (x) {
      var s = Math.round(x.prob * 100) + '% · ';
      items.push({ icon: '📄', en: x.en, zh: x.zh, sub: [s + x.minutes + ' min · +' + x.reward + ' 🪙', s + x.minutes + ' 分钟 · +' + x.reward + ' 🪙'], on: S.journal === x.id, disabled: !!S.reviewAt, awake: false, act: function () { S.journal = x.id; } });
    });
    showMenu({ fn: M.paper, icon: '📮', en: 'Papers', zh: '论文', cols: 3, items: items,
      info: ['<span class="pj-review">' + reviewText() + '</span>', L('Accepted ' + S.papers + ' · revisions ' + S.rejected + ' · failed experiments ' + S.failures, '接收 ' + S.papers + ' · 返修 ' + S.rejected + ' · 实验失败 ' + S.failures)] });
  };
  M.gadgets = function () {
    var items = COLLECT.filter(function (c) { return S.collections.includes(c[0]); }).map(function (c) {
      return { icon: GADGET_ICON[c[0]] || '📦', en: c[1], zh: c[2], d: { mood: 8, energy: -2 }, close: true,
        act: function () { start(c[0] === 'printer' ? 'print' : c[0] === 'ps5' ? 'game' : c[0] === 'camera' ? 'photo' : 'music', 2200); apply({ mood: 8, energy: -2 }); } };
    });
    items.push(goShop());
    showMenu({ fn: M.gadgets, icon: '🎧', en: 'My shelf · ' + S.collections.length + '/' + COLLECT.length, zh: '我的收藏 · ' + S.collections.length + '/' + COLLECT.length, items: items,
      info: S.collections.length ? [] : [L('Nothing yet. The gadget counter in the shop gets new stock every day.', '还没有收藏。商店的电子产品柜台每天上新。')] });
  };
  M.car = function () {
    var items = [playTile('drive')];
    TRIPS.forEach(function (t) {
      var seen = S.visits.includes(t.id);
      items.push({ canvas: postcard(t), en: t.en, zh: t.zh, sub: [t.km + ' km' + (seen ? ' · visited' : ' · +10 🪙'), t.km + ' 公里' + (seen ? ' · 去过' : ' · +10 🪙')], on: seen, close: true, act: function () { roadTrip(t); } });
    });
    showMenu({ fn: M.car, icon: '🚗', en: 'Honda Jazz e:HEV', zh: '本田 Jazz e:HEV', cls: 'cards', items: items,
      info: ['⛽ ' + Math.round(S.fuel) + '% · 🧽 ' + Math.round(S.carClean) + '% · 🔧 ' + Math.max(0, Math.round(100 - S.serviceKm / 10)) + '% · ' + L(S.mileage.toLocaleString() + ' km', S.mileage.toLocaleString() + ' 公里')] });
  };
  M.postcards = function () {
    showMenu({ fn: M.postcards, icon: '📌', en: 'Postcards · ' + S.visits.length + '/' + TRIPS.length, zh: '明信片 · ' + S.visits.length + '/' + TRIPS.length, cls: 'cards',
      info: S.visits.length ? [] : [L('No trips yet. Take the Jazz somewhere!', '还没出去玩过。开着 Jazz 出去转转吧！')],
      items: TRIPS.map(function (t) { var seen = S.visits.includes(t.id); return seen ? { canvas: postcard(t), en: t.en, zh: t.zh, on: true } : { icon: '❔', en: '???', zh: '？？？', dim: true }; }) });
  };
  M.rack = function () {
    showMenu({ fn: M.rack, icon: '👕', en: 'Clothes', zh: '衣服', items: SHOP.filter(function (s) { return s.kind === 'outfit'; }).map(function (s) {
      var owned = S.owned.includes(s.id);
      return { canvas: avatar(s.id), en: s.en, zh: s.zh, sub: owned ? (S.outfit === s.id ? ['Wearing', '穿着中'] : ['Owned · wear', '已拥有 · 换上']) : [s.price + ' 🪙', s.price + ' 🪙'],
        on: S.outfit === s.id, dim: !owned, disabled: !owned && S.coins < s.price, awake: false,
        act: function () { if (!S.owned.includes(s.id)) { if (S.coins < s.price) return; S.coins -= s.price; S.owned.push(s.id); toast('-' + s.price + ' 🪙', '-' + s.price + ' 🪙'); } wear(s.id); } };
    }) });
  };
  M.devices = function () {
    showMenu({ fn: M.devices, icon: '💡', en: 'Smart home', zh: '智能家居', info: [L('They get installed in the living room. The ESP32 display is the control panel.', '买了会装在客厅。ESP32 小屏幕是控制面板。')],
      items: DEVICES.map(function (d) {
        var owned = S.devices.includes(d[0]);
        return { icon: DEV_ICON[d[0]], en: d[1], zh: d[2], sub: owned ? ['Installed', '已安装'] : [d[3] + ' 🪙', d[3] + ' 🪙'], on: owned, disabled: owned || S.coins < d[3], awake: false,
          act: function () { if (!S.devices.includes(d[0]) && S.coins >= d[3]) { S.coins -= d[3]; S.devices.push(d[0]); toast('Installed: ' + d[1], '装好了：' + d[2]); } } };
      }) });
  };
  M.furniture = function () {
    showMenu({ fn: M.furniture, icon: '🛋️', en: 'Furniture', zh: '家具', items: SHOP.filter(function (s) { return s.kind === 'furniture'; }).map(function (s) {
      var owned = S.furniture.includes(s.id);
      return { icon: { shelf: '📚', rug: '🧶', hamster: '🐹' }[s.id] || '🛋️', en: s.en, zh: s.zh, sub: owned ? ['In the living room', '已摆进客厅'] : [s.price + ' 🪙', s.price + ' 🪙'], on: owned, disabled: owned || S.coins < s.price, awake: false,
        act: function () { if (!S.furniture.includes(s.id) && S.coins >= s.price) { S.coins -= s.price; S.furniture.push(s.id); if (s.id === 'hamster') say('Guyukao moved into the living room 🐹', '有只谷雨靠搬进客厅啦 🐹'); else toast('Delivered: ' + s.en, '送到了：' + s.zh); } } };
    }) });
  };
  M.counter = function () {
    var st = stock().filter(function (id) { return !S.collections.includes(id); });
    showMenu({ fn: M.counter, icon: '🎧', en: "Today's stock", zh: '今日上新', info: st.length ? [L('Bought gadgets go on the shelf in the study.', '买了会放到书房的收藏架上。')] : [L('Sold out for today. Come back tomorrow.', '今天卖完了，明天再来。')],
      items: st.map(function (id) {
        var c = COLLECT.find(function (x) { return x[0] === id; });
        return { icon: GADGET_ICON[id] || '📦', en: c[1], zh: c[2], sub: [c[3] + ' 🪙', c[3] + ' 🪙'], disabled: S.coins < c[3], awake: false,
          act: function () { if (S.coins >= c[3] && !S.collections.includes(id)) { S.coins -= c[3]; S.collections.push(id); S.mood = clamp(S.mood + 8); say('Another useless but fun gadget!', '又买了一个没什么用但很好玩的东西。'); } } };
      }) });
  };
  M.map = function (back) {
    showMenu({ fn: function () { M.map(back); }, back: back, icon: '🗺️', en: 'Map', zh: '地图', cols: 3,
      items: ROOMS.map(function (r) { var al = roomAlert(r.id); return { icon: r.icon, en: r.en, zh: r.zh, sub: al ? ['Needs you!', '需要你！'] : r.id === S.scene ? ['You are here', '你在这里'] : null, on: r.id === S.scene, awake: false, act: function () { goRoom(r.id); } }; }) });
  };
  M.help = function (back) {
    showMenu({ fn: function () { M.help(back); }, back: back, icon: '❓', en: 'How to play', zh: '怎么玩', items: [], info: [
      L('◀ ▶ walk to another room. ▲ ▼ pick a thing, A uses it. Or just tap things on the screen.', '◀ ▶ 去别的房间，▲ ▼ 选东西，A 使用。也可以直接点屏幕上的东西。'),
      L('B goes back, or pats his head. MAP jumps to any room, MENU has today\'s tasks and achievements.', 'B 返回，或者摸摸头。「地图」直接去任意房间，「菜单」里有每日任务和成就。'),
      L('A yellow ! means something needs you: dirty dishes, an empty stomach, a finished paper…', '黄色的 ! 表示有事要做：脏碗、肚子饿、论文写完了……'),
      L('Kitchen: food and the sink. Study: research (only at night) and papers. Garage: road trips. Shop: spend your coins.', '厨房吃饭洗碗；书房做科研（只在晚上）和投稿；车库自驾游；商店花金币。'),
      L('Keyboard: arrow keys, Z or Enter = A, X or Esc = B.', '键盘：方向键，Z 或回车 = A，X 或 Esc = B。')] });
  };
  M.start = function () {
    showMenu({ fn: M.start, icon: '⏸️', en: 'Menu', zh: '菜单', cols: 3, items: [
      { icon: '🗺️', en: 'Map', zh: '地图', awake: false, act: function () { M.map(M.start); } },
      { icon: '📅', en: 'Today', zh: '今天', sub: canClaim() ? ['Reward ready!', '可以领奖励！'] : null, awake: false, act: function () { M.daily(M.start); } },
      { icon: '🏆', en: 'Achievements', zh: '成就', sub: [S.badges.length + '/' + BADGES.length, S.badges.length + '/' + BADGES.length], awake: false, act: function () { M.badges(M.start); } },
      { icon: '🤖', en: 'Auto life', zh: '自主生活', sub: S.autoLife ? ['On: he looks after himself', '开：会自己照顾自己'] : ['Off', '关'], on: S.autoLife, awake: false, act: function () { S.autoLife = !S.autoLife; S.nextAuto = Date.now() + 60000; } },
      { icon: '❓', en: 'How to play', zh: '怎么玩', awake: false, act: function () { M.help(M.start); } }] });
  };

  /* ------------------------------------------------------------------ rooms: moving around, the bars on the screen */
  var roomName = root.querySelector('.pj-room'), roomDots = root.querySelector('.pj-dots'), hintEl = root.querySelector('.pj-hint');
  function roomAlert(id) {
    if (id === 'kitchen') return S.sick || S.hunger < 25 || S.dishes >= 3;
    if (id === 'bedroom') return !S.asleep && S.energy < 20;
    if (id === 'home') return hamsterLow() || canClaim();
    if (id === 'lab') return S.research >= 100 && !S.reviewAt;
    if (id === 'garage') return S.fuel < 15 || S.serviceKm >= 1000;
    return false;
  }
  function goRoom(id) {
    closeMenu(); if (simon) simonStop();
    if (S.scene === id) return;
    S.scene = id; hov = sel = null; act = null;
    var wr = WANDER[id] || [30, 46]; jx = tx = (wr[0] + wr[1]) / 2;
    roomUI(); hintUI(); save();
  }
  function stepRoom(dir) {
    var i = ROOMS.findIndex(function (r) { return r.id === S.scene; });
    if (i < 0) i = ROOMS.findIndex(function (r) { return r.id === 'garage'; }) - (dir > 0 ? 1 : 0) + (dir > 0 ? 0 : 1);
    goRoom(ROOMS[(i + dir + ROOMS.length) % ROOMS.length].id);
  }
  function roomUI() {
    var r = ROOMS.find(function (x) { return x.id === S.scene; }) || TRAVEL_ROOM;
    var n = '<i aria-hidden="true">' + r.icon + '</i>' + L(r.en, r.zh), d = ROOMS.map(function (x) { return '<span class="' + (x.id === S.scene ? 'on' : '') + (roomAlert(x.id) ? ' alert' : '') + '"></span>'; }).join('');
    if (roomName._h !== n) { roomName.innerHTML = n; roomName._h = n; }
    if (roomDots._h !== d) { roomDots.innerHTML = d; roomDots._h = d; }
  }
  function hintUI() {
    var html;
    if (simon) html = simonText();
    else if (!menu.hidden) html = L('◀ ▶ ▲ ▼ choose · A pick · B back', '◀ ▶ ▲ ▼ 选择 · A 确定 · B 返回');
    else { var s = curSpot(); html = s ? '<b>' + s.icon + ' ' + L(s.en, s.zh) + '</b> · ' + L(s.ven, s.vzh) + ' <kbd>A</kbd>' : L('Tap things in the room · ◀ ▶ change room', '点房间里的东西互动 · ◀ ▶ 换房间'); }
    if (hintEl._h !== html) { hintEl.innerHTML = html; hintEl._h = html; }
  }
  function cycleSel(dir) {
    var a = spots(); if (!a.length) return;
    var i = a.findIndex(function (s) { return s.id === (hov || sel); });
    sel = a[(i < 0 ? (dir > 0 ? 0 : a.length - 1) : (i + dir + a.length) % a.length)].id; hov = null; hintUI();
  }
  function use(s) { s.fn(); hintUI(); }

  /* ------------------------------------------------------------------ the arcade: a Simon-style memory game, played with the D-pad */
  var simon = null, simonTok = 0;
  var PADS = [[38, 9, 20, 15, '#ff2e88'], [62, 25, 20, 15, '#2de2e6'], [38, 41, 20, 15, '#ffc46b'], [14, 25, 20, 15, '#b78bff']];
  function simonOpen() { closeMenu(); hov = sel = null; simon = { phase: 'ready', seq: [], step: 0, lit: -1, until: 0 }; hintUI(); }
  function simonStop() { simon = null; simonTok++; hintUI(); }
  function simonStart() {
    var tok = ++simonTok, len = 4 + Math.min(3, Math.floor(S.grads / 2));
    simon.phase = 'show'; simon.step = 0; simon.seq = Array.from({ length: len }, function () { return Math.floor(Math.random() * 4); });
    simon.seq.forEach(function (n, k) { setTimeout(function () { if (tok === simonTok && simon) simonFlash(n); }, 700 + k * 620); });
    setTimeout(function () { if (tok !== simonTok || !simon) return; simon.phase = 'guess'; hintUI(); }, 700 + len * 620);
    hintUI();
  }
  function simonFlash(i) { simon.lit = i; simon.until = performance.now() + 380; }
  function simonPress(i) {
    if (!simon || simon.phase !== 'guess') return;
    simonFlash(i);
    if (simon.seq[simon.step] !== i) { simon.phase = 'done'; simon.win = false; simon.result = ['Not quite!', '顺序错了！']; }
    else if (++simon.step === simon.seq.length) {
      simon.phase = 'done'; simon.win = true;
      if (S.gameDay !== dayKey()) { S.gameDay = dayKey(); earn(20); simon.result = ['Perfect! +20 coins', '全对！+20 金币']; render(); save(); }
      else simon.result = ['Perfect! (today\'s reward already claimed)', '全对！（今天的奖励已经领过了）'];
    }
    hintUI();
  }
  function simonText() {
    if (simon.phase === 'ready') return L('A to start · repeat the lights with ▲ ▶ ▼ ◀ · B to leave', 'A 开始 · 用 ▲ ▶ ▼ ◀ 照着亮的顺序按 · B 离开');
    if (simon.phase === 'show') return '👀 ' + L('Watch…', '看好了……');
    if (simon.phase === 'guess') return '👉 ' + L('Your turn · ' + simon.step + '/' + simon.seq.length, '轮到你了 · ' + simon.step + '/' + simon.seq.length);
    return (simon.win ? '🎉 ' : '😅 ') + L(simon.result[0] + ' · A again · B leave', simon.result[1] + ' · A 再来 · B 离开');
  }
  function padAt(p) { for (var i = 0; i < 4; i++) { var r = PADS[i]; if (p[0] >= r[0] && p[0] < r[0] + r[2] && p[1] >= r[1] && p[1] < r[1] + r[3]) return i; } return -1; }
  function drawSimon(t) {
    rect(0, 0, W, H, '#1c1230');
    for (var i = 0; i < 14; i++) if ((Math.floor(t / 125) + i * 5) % 11 < 6) px((i * 41) % W, (i * 13) % 66 + 3, '#ffe7a8');
    PADS.forEach(function (p, k) {
      var on = simon.lit === k && t < simon.until;
      rect(p[0], p[1], p[2], p[3], p[4]);
      if (!on) { ctx.globalAlpha = 0.62; rect(p[0], p[1], p[2], p[3], '#1c1230'); ctx.globalAlpha = 1; }
      else { rect(p[0] - 1, p[1] - 1, p[2] + 2, 1, '#fff'); rect(p[0] - 1, p[1] + p[3], p[2] + 2, 1, '#fff'); rect(p[0] - 1, p[1], 1, p[3], '#fff'); rect(p[0] + p[2], p[1], 1, p[3], '#fff'); }
    });
    var cx = 48, cy = 32; // arrows on the pads, so you know which button is which
    px(cx, 14, '#fff'); rect(cx - 1, 15, 3, 1, '#fff'); px(cx, 51, '#fff'); rect(cx - 1, 50, 3, 1, '#fff');
    px(77, cy, '#fff'); rect(76, cy - 1, 1, 3, '#fff'); px(19, cy, '#fff'); rect(20, cy - 1, 1, 3, '#fff');
    for (var k = 0; k < simon.seq.length; k++) rect(cx - simon.seq.length * 2 + k * 4, 60, 2, 2, k < simon.step ? '#4ef08a' : '#ffffff44');
  }

  /* ------------------------------------------------------------------ controls: D-pad, A/B, MAP/MENU, keyboard, tapping the screen */
  function pad(k) {
    if (simon) {
      if (k === 'b' || k === 'select') return simonStop();
      if (k === 'a' || k === 'start') { if (simon.phase === 'ready' || simon.phase === 'done') simonStart(); return; }
      var m = { up: 0, right: 1, down: 2, left: 3 }[k]; if (m != null) simonPress(m);
      return;
    }
    if (!menu.hidden) {
      if (k === 'b') return menuB();
      if (k === 'start' || k === 'select') return closeMenu();
      if (k === 'a') { var el = document.activeElement; if (menu.contains(el) && el.tagName === 'BUTTON') el.click(); else { var f = focusables(); if (f[0]) f[0].focus(); } return; }
      return menuMove(k);
    }
    if (k === 'left' || k === 'right') return stepRoom(k === 'left' ? -1 : 1);
    if (k === 'up' || k === 'down') return cycleSel(k === 'up' ? -1 : 1);
    if (k === 'a') { var s = curSpot(); if (s) use(s); else cycleSel(1); return; }
    if (k === 'b') { if (sel || hov) { sel = hov = null; hintUI(); return; } return pat(); }
    if (k === 'start') return M.start();
    if (k === 'select') return M.map();
  }
  root.querySelectorAll('[data-pad]').forEach(function (b) {
    b.addEventListener('click', function () { pad(b.dataset.pad); });
  });
  var KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Escape: 'b', Backspace: 'b', x: 'b', X: 'b', z: 'a', Z: 'a', Enter: 'a', ' ': 'a', m: 'start', M: 'start' };
  root.addEventListener('keydown', function (e) {
    var k = KEYS[e.key];
    if (!k || e.altKey || e.ctrlKey || e.metaKey || !e.target.closest('.pj-device')) return;
    if ((e.key === 'Enter' || e.key === ' ') && e.target.tagName === 'BUTTON' && !e.target.dataset.pad) return; // let real buttons click themselves
    e.preventDefault(); pad(k);
  });
  function worldPt(e) { var r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; }
  cv.addEventListener('pointermove', function (e) {
    var p = worldPt(e);
    if (simon) { cv.style.cursor = padAt(p) >= 0 ? 'pointer' : 'default'; return; }
    var s = spotAt(p), id = s ? s.id : null;
    if (id !== hov) { hov = id; cv.style.cursor = s ? 'pointer' : 'default'; hintUI(); }
  });
  cv.addEventListener('pointerleave', function () { if (hov) { hov = null; hintUI(); } });
  cv.addEventListener('click', function (e) {
    var p = worldPt(e);
    if (simon) { var i = padAt(p); if (i >= 0) simonPress(i); else if (simon.phase === 'ready' || simon.phase === 'done') simonStart(); return; }
    var s = spotAt(p);
    if (s) { sel = s.id; use(s); }
  });
  root.querySelector('.pj-reset').addEventListener('click', function () {
    if (!confirm(isZh() ? '确定要重新开始吗？口袋金桔会回到第一天。' : 'Start over? Pocket Jelly goes back to day one.')) return;
    S = fresh(); act = null; closeMenu(); if (simon) simonStop(); hov = sel = null; lastPat = 0; jx = tx = 40; save(); render(); say("Hi! I'm Pocket Jelly 👋", '你好！我是口袋金桔 👋');
  });


  /* ------------------------------------------------------------------ side panel: today's tasks */
  var todayEl = root.querySelector('.pj-today-list');
  function todayUI() {
    if (!todayEl) return;
    var d = daily(), rows = [['🍜', 'Eat twice', '吃两顿饭', d.feed, 2], ['💻', 'Study twice', '学习两次', d.study, 2], ['🎮', 'Play once', '玩一次', d.play, 1]];
    var html = rows.map(function (x) { var n = Math.min(x[3], x[4]); return '<li class="' + (n >= x[4] ? 'done' : '') + '"><span>' + x[0] + ' ' + L(x[1], x[2]) + '</span><b>' + n + '/' + x[4] + '</b></li>'; }).join('') +
      '<li class="reward' + (d.claimed ? ' done' : canClaim() ? ' ready' : '') + '"><span>🎁 ' + L(d.claimed ? 'Reward claimed' : canClaim() ? 'Reward ready: tap the calendar' : 'Reward: 25 coins', d.claimed ? '奖励已领取' : canClaim() ? '奖励可以领了：去点日历' : '奖励：25 金币') + '</span></li>';
    if (todayEl._h !== html) { todayEl.innerHTML = html; todayEl._h = html; }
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

  /* ------------------------------------------------------------------ clock */
  weather(); processReview();
  var ticks = 0;
  setInterval(function () {
    var now = Date.now(), gap = now - S.last;
    if (gap > 600e3) catchUp(gap); else advance(Math.max(0, gap));
    S.last = now; checks(); autoStep(now, false); weather(); processReview(); render();
    if (!menu.hidden && curMenu === M.paper) { var el = menu.querySelector('.pj-review'); if (el) { var t = reviewText(); if (el.innerHTML !== t) el.innerHTML = t; } }
    if (++ticks % 5 === 0 || gap > 600e3) save();
    if (ticks % 28 === 0 && !S.asleep && !busy() && bubble.hidden && menu.hidden && !simon) {
      var l = S.sick ? ['Feeling rough, but still alive. Damn.', '有点难受，但是还活着，擦'] :
              S.hunger < 30 ? ["Hungry… what's to eat? Time to mooch a meal.", '饿了……今天吃啥，该去蹭饭了'] :
              S.energy < 25 ? ["Can't. Need sleep.", '不行了，得睡了'] :
              (S.dishes >= 2 || S.clean < 30) ? ["Can't be bothered with the dishes. Anyone got a dishwasher?", '懒得洗碗，有没有洗碗机'] :
              S.mood < 30 ? ['So bored. Missing Hengheng.', '好无聊，想恒恒了'] : pick(IDLE);
      say(l[0], l[1]);
    }
  }, 1000);
  document.addEventListener('visibilitychange', function () { if (document.hidden) save(); });
  window.addEventListener('pagehide', save);

  render(); save();
  if (firstVisit) say("Hi! I'm Pocket Jelly 👋 Tap things in my home!", '你好！我是口袋金桔 👋 点点我家里的东西吧！', 4000);
  else if (S.asleep) say(ASLEEP[0], ASLEEP[1]);
  else if (away > HOUR) say("Yo babe, you're back!", '哟宝贝儿，你回来啦！', 3200);
  requestAnimationFrame(loop);
})();
