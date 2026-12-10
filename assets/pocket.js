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
             grads: 0, dishes: 0, sick: false, sickAt: 0, asleep: false, outfit: 0, meals: 0, pats: 0,
             coins: 50, studies: 0, plays: 0, cleans: 0, papers: 0, rejected: 0, research: 0,
             reviewAt: 0, reviewNotice: 0, owned: [0, 1, 2], furniture: [], badges: [],
             daily: { day: '', feed: 0, study: 0, play: 0, claimed: false }, giftDay: '', gameDay: '',
             autoLife: true, nextAuto: t + 20*60000, autoCount: 0, lastAuto: 0, refusals: 0,
             project: 'morph', projects: {morph:0, ear:0, swarm:0, writing:0}, journal: 'basic', reviewJournal: 'basic', lastJournal: 'basic', published: {}, failures: 0, failStreak: 0, rejectStreak: 0,
             fuel: 100, mileage: 0, carClean:100, serviceKm:0, visits: [], lastTrip:'', collections: [], stockDay:'', stock:[],
             devices:[], lamp:0, heater:false, plugOn:false, temperature:18, powerCost:0, heaterHours:0, autoLight:true,
             hamsterFood:100, hamsterWater:100, hamsterClean:100, hamsterCareDays:0, hamsterDay:'', hamsterStreak:0,
             dex:{fish:{}, bird:{}}, snakeBest:0, snakeDay:'', ms:[], rejections:0,
             regions:[], album:[], confs:[], confAt:0, confPoster:'', goal:null, goalsDone:[], house:false,
             visit:null, lastVisit:0, hosted:0, bdays:{}, wishes:0, forgot:0, moments:[], momentN:0, momentSeen:0, likesGiven:0, posts:0, labNewsDay:'', labCoffee:'', labHelp:'', labPizza:'',
             scene:'home', eventDay:'', events:[], weatherDay:'', weather:'clear', nightStudy:0, plantDay:'',
             log:[], diaries:{}, today:null, wasAsleep:false, nextLife:0, evDone:[], socialN:0, sale:null, ebayDay:'', ebay:[],
             parcels:[], priceDrops:[], pantry:{beef:0}, parts:4, filament:6, nozzle:false, oil:0, freshUntil:0, extras:[], wipers:0, builds:[], buildCount:0,
             gadgetUsed:[], gadgetBuys:0, costco:0, bargains:0, overpaid:0, rmDelays:0, friends:{}, chat:[], autoShopDay:'',
             audiMiss:0, popla:0, tickets:0, dayRefuseStreak:0, winAfter5:false, noHeat:0, meatStreak:0, vegRefused:0, whatever:0, cabin:0, cabinDay:'',
             lastOut:t, lastDrive:0, netDownUntil:0, sunnyUntil:0, deadlineUntil:0, insuranceAt:t, haDown:false, haRestarts:0, mail:0, webDay:'',
             car:'jazz', tyres:100, tyreKm:0, tyreBrand:'', holiday:'', autos:{heat:true, sleep:true, feeder:true, water:true}, cheat:false, cheatCoins:0, threads:{}, decor:{}, decorOwned:[], lastSong:'', job:null, jobs:0, defrostDay:'', cakeDay:'', cakes:0, colds:0, garden:[{}, {}], harvests:0 };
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
  if (!S.owned.includes(S.outfit) || S.outfit < 0 || S.outfit > 14) S.outfit = 0;
  // Recover a graduation saved by the original version before its animation finished.
  if (S.phd >= 100) { S.phd = 0; S.grads++; S.mood = clamp(S.mood + 30); }
  function dayKey(t) { var d = t ? new Date(t) : new Date(); return d.getFullYear() + '-' + (d.getMonth()+1) + '-' + d.getDate(); }
  function daily() { if (!S.daily || S.daily.day !== dayKey()) S.daily = {day: dayKey(), feed: 0, study: 0, play: 0, claimed: false}; return S.daily; }
  function earn(n) { if (!S.cheat) S.coins += n; }
  // cheat code OJBK, typed into the site terminal (~): unlimited coins and energy
  var RICH = 99999;
  function cheatTick() {
    if (!S.cheat) return;
    S.coins = RICH;
    if (!S.asleep) S.energy = 100;
    else if (!S.wasAsleep && S.energy >= 95) S.energy = 50; // still lets him sleep a while when he goes to bed
  }
  function toggleCheat() {
    S.cheat = !S.cheat;
    if (S.cheat) { S.cheatCoins = S.coins; cheatTick(); toast('Cheat on: unlimited coins and energy', '作弊码已开启：无限金币 + 无限精力'); say('OJBK!', 'OJBK！'); }
    else { S.coins = S.cheatCoins || 0; toast('Cheat off', '作弊码已关闭'); }
    render(); save();
    return S.cheat ? 'OJBK: unlimited coins and energy ON' : 'OJBK: OFF';
  }
  function catchUp(ms) { var end=Date.now(), gap=Math.min(Math.max(ms,0),2*DAY), time=end-gap; if(S.nextAuto>time+20*60000)S.nextAuto=time; if(S.nextLife>time+10*60000)S.nextLife=time; for(var left=gap;left>0;left-=600e3){var step=Math.min(left,600e3);time+=step;simNow=time;advance(step);checks(true);lifeTick(time,true);autoStep(time,true);}simNow=0; }


  // stat changes per real hour
  function advance(ms) {
    var h = ms / HOUR;
    if(S.furniture.includes('hamster')) { S.hamsterFood=clamp(S.hamsterFood-4*h); S.hamsterWater=clamp(S.hamsterWater-5*h); S.hamsterClean=clamp(S.hamsterClean-2*h); }
    var target=S.heater?22:16; S.temperature=target+(S.temperature-target)*Math.exp(-h/2);
    if(S.heater){S.heaterHours+=h;S.powerCost+=h*2;var charge=Math.floor(S.powerCost);if(charge){var paid=Math.min(S.coins,charge);spend(paid);S.powerCost-=charge;if(paid<charge||S.coins===0)S.heater=false;}}
    if(S.temperature<17&&!S.asleep)S.mood=clamp(S.mood-h);
    if (S.asleep) {
      S.energy = clamp(S.energy + 20 * h);
      S.hunger = clamp(S.hunger - 3 * h);
      S.clean = clamp(S.clean - 1 * h);
    } else {
      S.hunger = clamp(S.hunger - 8 * h);
      S.energy = clamp(S.energy - 5 * h);
      S.mood = clamp(S.mood - (S.sick ? 10 : 5) * h - (S.hunger < 20 ? 4 * h : 0));
      S.clean = clamp(S.clean - (3 + 3 * S.dishes) * h * (S.furniture.includes('box') ? 0.7 : 1));
    }
  }
  function checks(quiet) {
    if (!S.sick && (S.hunger <= 5 || S.clean <= 5 || S.dishes >= 5)) {
      S.sick = true; S.sickAt = simNow || Date.now();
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
    { en:'Christmas jumper',zh:'圣诞毛衣',pal:{j:'#a43e49',w:'#e8e4cf',p:'#354f43',b:'#312a26'}},
    { en:"Arc'teryx shell",zh:'始祖鸟冲锋衣',pal:{j:'#2f3b35',w:'#19201c',p:'#3a3c44',b:'#22232a'},rows:{12:'.....jjjjjj.....',13:'...jjjjwwjjjj...',14:'..jjjjjwwjjjjj..'}},
    { en:'Grey hoodie',zh:'灰色卫衣',pal:{j:'#8d929b',w:'#e9e9e9',p:'#2f3440',b:'#f0f0f0'},rows:{12:'....jjjjjjjj....',13:'...jjjjjjjjjj...',14:'..jjjjwjjwjjjj..',15:'..jjjjwjjwjjjj..'}},
    { en:'Red puffer jacket',zh:'红色羽绒服',pal:{j:'#c8373b',w:'#9e2a2e',p:'#2b2d34',b:'#1b1b20'},rows:{12:'....jjjjjjjj....',13:'...jjjjjjjjjj...',15:'..wwwwwwwwwwww..',17:'.wwwwwwwwwwwwww.',19:'.ssjjjjjjjjjjss.'}},
    { en:'Football shirt',zh:'足球衫',pal:{j:'#d7263d',w:'#ffffff',p:'#f4f4f4',b:'#1b1b20'},rows:{13:'...jjwwwwwwjj...',17:'.sjjjjjjjjjjjjs.',18:'.sjjjjjjjjjjjjs.'}},
    { en:'Tang suit',zh:'唐装',pal:{j:'#b3202a',w:'#e8b64c',p:'#1d1f24',b:'#1b1b20'},rows:{12:'.....jjjjjj.....',13:'...jjjjwwjjjj...',14:'..jjjjjjjjjjjj..',15:'..jjjjjwwjjjjj..',16:'.jjjjjjjjjjjjjj.',17:'.jjjjjjwwjjjjjj.'}},
    { en:'Yellow raincoat',zh:'黄色雨衣',pal:{j:'#f2c230',w:'#d9a81c',p:'#3d5d8f',b:'#2e62c2'},rows:{0:'................',1:'....jjjjjjjj....',2:'...jjjjjjjjjj...',3:'..jjjjjjjjjjjj..',4:'..jwwwwwwwwwwj..',13:'...jjjjjjjjjj...',19:'.wwjjjjjjjjjjww.'}}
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
    if (S.scene === 'travel' && S.extras.includes('backpack')) { // Arc'teryx pack: straps over the shoulders, the bag peeking out at the sides
      rect(x + 5, y + 14, 1, 6, '#9aa3ad'); rect(x + 12, y + 14, 1, 6, '#9aa3ad'); rect(x + 5, y + 17, 8, 1, '#9aa3ad');
      rect(x, y + 13, 1, 7, '#4f6a8a'); rect(x + 17, y + 13, 1, 7, '#4f6a8a'); px(x + 12, y + 15, '#f3f3f3'); }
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
    { id: 'workshop', icon: '🔧', en: 'Workshop', zh: '工作间' },
    { id: 'garage', icon: '🚗', en: 'Garage', zh: '车库' },
    { id: 'shop', icon: '🛍️', en: 'Shop', zh: '商店' }
  ];
  var TRAVEL_ROOM = { id: 'travel', icon: '📮', en: 'Road trip', zh: '自驾游' };
  if (S.job && S.scene !== 'job') S.scene = 'job';
  if (S.scene !== 'travel' && !(S.scene === 'job' && S.job) && !ROOMS.some(function (r) { return r.id === S.scene; })) S.scene = 'home';
  if (S.asleep) S.scene = 'bedroom';
  var WANDER = { home: [34, 46], bedroom: [8, 16], workshop: [44, 56], kitchen: [51, 55], lab: [4, 16], garage: [42, 46], shop: [30, 36], travel: [8, 30] };
  var ACTX = { home: 40, bedroom: 20, workshop: 46, kitchen: 53, lab: 44, garage: 44, shop: 33, travel: 22 };
  function actX() { return ACTX[S.scene] != null ? ACTX[S.scene] : 39; }

  // renovation: every room can have its own wall and floor finish
  var WALLS = [
    { id: 'cream', en: 'Cream paint', zh: '奶油白', c: '#f3ead8', base: '#ddd0b4', price: 30 },
    { id: 'stripe', en: 'Striped wallpaper', zh: '条纹墙纸', c: '#f6e6d8', base: '#d9bfa8', pat: 'stripe', pc: '#ecd0bc', price: 45 },
    { id: 'dots', en: 'Polka-dot wallpaper', zh: '波点墙纸', c: '#dfeaf5', base: '#b9cbe0', pat: 'dots', pc: '#c3d6ea', price: 45 },
    { id: 'sakura', en: 'Sakura wallpaper', zh: '樱花墙纸', c: '#f7dbe5', base: '#e7b9c9', pat: 'flower', pc: '#ef9fbb', price: 55 },
    { id: 'navy', en: 'Navy feature wall', zh: '深蓝墙', c: '#34466b', base: '#28375a', price: 50 },
    { id: 'brick', en: 'Exposed brick', zh: '红砖墙', c: '#b5684e', base: '#8f4f3a', pat: 'brick', pc: '#9c5640', price: 70 }];
  var FLOORS = [
    { id: 'oak', en: 'Oak boards', zh: '橡木地板', c: '#c9a27a', line: '#a98258', pat: 'boards', pc: '#b48d63', price: 40 },
    { id: 'tile', en: 'White tiles', zh: '白瓷砖', c: '#e8e8e4', line: '#c9c9c4', pat: 'tiles', pc: '#cfcfca', price: 40 },
    { id: 'check', en: 'Checkerboard', zh: '黑白格地砖', c: '#f0f0ec', line: '#9a9a96', pat: 'check', pc: '#2b2d34', price: 50 },
    { id: 'carpet', en: 'Grey carpet', zh: '灰色地毯', c: '#8d8f99', line: '#7a7c85', pat: 'speck', pc: '#9a9ca6', price: 45 },
    { id: 'herring', en: 'Herringbone parquet', zh: '人字拼地板', c: '#b88a5c', line: '#9c7148', pat: 'herring', pc: '#9c7148', price: 70 }];
  var RENO_ROOMS = ['home', 'bedroom', 'kitchen', 'lab', 'workshop'];
  function decorOf(room) { var d = S.decor[room] || {}; return { w: WALLS.find(function (x) { return x.id === d.w; }), f: FLOORS.find(function (x) { return x.id === d.f; }) }; }
  function wallPat(w, x0, y0, ww, hh, put) {
    var x, y;
    if (w.pat === 'stripe') for (x = x0; x < x0 + ww; x += 6) put(x, y0, 2, hh, w.pc);
    else if (w.pat === 'dots') for (y = y0 + 2; y < y0 + hh; y += 6) for (x = x0 + ((y / 6) % 2 ? 4 : 1); x < x0 + ww; x += 7) put(x, y, 1, 1, w.pc);
    else if (w.pat === 'flower') for (y = y0 + 3; y < y0 + hh; y += 9) for (x = x0 + ((y / 9) % 2 ? 6 : 1); x < x0 + ww; x += 11) { put(x, y, 1, 1, '#fff6c9'); put(x - 1, y, 1, 1, w.pc); put(x + 1, y, 1, 1, w.pc); put(x, y - 1, 1, 1, w.pc); put(x, y + 1, 1, 1, w.pc); }
    else if (w.pat === 'brick') for (y = y0; y < y0 + hh; y += 4) { put(x0, y, ww, 1, w.pc); for (x = x0 + ((y / 4) % 2 ? 0 : 4); x < x0 + ww; x += 8) put(x, y, 1, 4, w.pc); }
  }
  function floorPat(f, x0, y0, ww, hh, put) {
    var x, y;
    if (f.pat === 'boards') for (y = y0 + 3; y < y0 + hh; y += 3) { put(x0, y, ww, 1, f.pc); for (x = x0 + (y % 2 ? 5 : 13); x < x0 + ww; x += 18) put(x, y - 2, 1, 2, f.pc); }
    else if (f.pat === 'tiles') { for (x = x0; x < x0 + ww; x += 8) put(x, y0, 1, hh, f.pc); for (y = y0 + 4; y < y0 + hh; y += 5) put(x0, y, ww, 1, f.pc); }
    else if (f.pat === 'check') for (y = y0; y < y0 + hh; y += 3) for (x = x0 + ((y - y0) / 3 % 2 ? 3 : 0); x < x0 + ww; x += 6) put(x, y, 3, 3, f.pc);
    else if (f.pat === 'speck') for (y = y0 + 2; y < y0 + hh; y += 3) for (x = x0 + (y % 3); x < x0 + ww; x += 5) put(x, y, 1, 1, f.pc);
    else if (f.pat === 'herring') for (y = y0 + 1; y < y0 + hh; y += 2) for (x = x0 + (y % 4 ? 0 : 3); x < x0 + ww; x += 6) { put(x, y, 3, 1, f.pc); put(x + 3, y + 1, 1, 1, f.pc); }
  }
  function floorWall(wall, base, floor, line) {
    var dc = RENO_ROOMS.includes(S.scene) ? decorOf(S.scene) : {}, dim = (S.scene === 'bedroom' && (S.asleep || hourKind() === 'night')) || (S.scene === 'home' && hourKind() === 'night' && !lampLit());
    if (dc.w) { wall = dc.w.c; base = dc.w.base; } if (dc.f) { floor = dc.f.c; line = dc.f.line; }
    rect(0, 0, W, FLOOR, wall); if (dc.w) wallPat(dc.w, 0, 0, W, FLOOR - 2, rect);
    rect(0, FLOOR - 2, W, 2, base); rect(0, FLOOR, W, H - FLOOR, floor); if (dc.f) floorPat(dc.f, 0, FLOOR + 1, W, H - FLOOR - 1, rect); rect(0, FLOOR, W, 1, line);
    if (dim && (dc.w || dc.f)) { ctx.globalAlpha = 0.45; rect(0, 0, W, H, '#0b1030'); ctx.globalAlpha = 1; }
  }
  function windowAt(x, y, w, hh, t, darkFrame) {
    var tod = hourKind(), fr = darkFrame ? '#3b3a46' : '#8b7a60', ix = x + 2, iy = y + 2, iw = w - 4, ih = hh - 4;
    var sky = tod === 'day' ? '#9fd3f2' : tod === 'dusk' ? '#f2a65a' : '#1d2a4d';
    rect(x, y, w, hh, fr); rect(ix, iy, iw, ih, sky);
    if (S.weather === 'snow') { rect(ix, iy, iw, ih, tod === 'night' ? '#2b3656' : '#c9d3dd'); for (var sf = 0; sf < 7; sf++) px(ix + 1 + (sf * 5 + Math.floor(t / 400)) % (iw - 2), iy + ((Math.floor(t / 160) + sf * 3) % (ih - 1)), '#ffffff'); rect(ix, iy + ih - 1, iw, 1, '#ffffff'); }
    else if (tod === 'day' && S.weather === 'rain') { rect(ix, iy, iw, ih, '#8496a8'); for (var r = 0; r < 5; r++) rect(ix + 2 + r * 4, iy + 1 + ((Math.floor(t / 180) + r * 4) % (ih - 3)), 1, 3, '#c5e0ef'); }
    else if (tod === 'day' && S.weather === 'cloud') { rect(ix, iy, iw, ih, '#a7b4c2'); rect(ix + 3, iy + 4, iw - 6, 4, '#e0e4e6'); }
    else if (tod === 'day') { rect(ix + iw - 6, iy + 2, 4, 4, '#ffd23f'); rect(ix + 2, iy + ih - 5, 7, 2, '#ffffff'); }
    else if (tod === 'dusk') rect(ix + (iw >> 1), iy + ih - 5, 6, 4, '#ffd27a');
    else { rect(ix + iw - 6, iy + 2, 3, 3, '#f6efc6'); px(ix + iw - 6, iy + 2, sky); if (Math.floor(t / 700) % 2) px(ix + 3, iy + 3, '#fff'); px(ix + 8, iy + ih - 4, '#cfd6ff'); }
    if (holiday() === 'bonfire' && tod !== 'day') for (var fw = 0; fw < 2; fw++) { var fp = ((t / 1400) + fw * 0.5) % 1, fcx = ix + 4 + fw * (iw - 9), fcy = iy + 3 + fw * 2, fc = fw ? '#ff6fae' : '#ffd23f'; if (fp < 0.6) { var rr = Math.round(fp * 6); px(fcx + rr, fcy, fc); px(fcx - rr, fcy, fc); px(fcx, fcy + rr, fc); px(fcx, fcy - rr, fc); px(fcx + rr - 1, fcy + rr - 1, fc); px(fcx - rr + 1, fcy - rr + 1, fc); } }
    rect(x + (w >> 1) - 1, iy, 2, ih, fr); rect(ix, y + (hh >> 1) - 1, iw, 2, fr);
  }
  var JAZZ = ['..PPPPPPPPPP......', '.PGGGGGPGGGGP.....', '.PGGGGGPGGGGGP....', 'PPPPPPPPPPPPPPPPP.', 'PPPPPPPPPPPPPPPPPh', 'PPPPPPPPPPPPPPPPPP', '..kkk.......kkk...', '..kkk.......kkk...'];
  var JP = { P: '#a9d1ea', G: '#3f5f7a', h: '#fff3b0', k: '#1d1e24' };
  function carCharm(x, y) { rect(x + 22, y + 2, 1, 1, '#e7e9ec'); rect(x + 21, y + 3, 3, 1, '#ff6fae'); rect(x + 21.5, y + 4, 2, 1, '#ff6fae'); px(x + 22, y + 5, '#ff6fae'); }
  function jazz(x, y, dirty) { // his light-blue Honda Jazz, drawn at 2x
    for (var r = 0; r < JAZZ.length; r++) for (var c = 0; c < JAZZ[r].length; c++) { var col = JP[JAZZ[r][c]]; if (col) rect(x + c * 2, y + r * 2, 2, 2, col); }
    rect(x + 2, y + 8, 32, 1, '#86b4d2'); rect(x + 15, y + 9, 2, 1, '#5d7f99');
    if (S.freshUntil > Date.now()) carCharm(x, y);
    if (dirty) { rect(x + 5, y + 10, 3, 1, '#8a7a5a'); rect(x + 20, y + 9, 2, 2, '#8a7a5a'); rect(x + 28, y + 11, 3, 1, '#8a7a5a'); }
  }
  // tiny 4x4 portraits of each gadget for the study shelf (the PS5 lives by the TV, the printer has its own cabinet)
  var MP = { k: '#1b1b20', d: '#3a3d42', g: '#8a9099', s: '#c9ccd2', w: '#f3f3f3', r: '#c0392b', o: '#ff8a3d', b: '#2b6cb0', l: '#7fc8ff', G: '#3f9b4b', y: '#ffd23f', n: '#8a6240', c: '#dcd8cc', t: '#63bbaa', e: '#9bbc0f', p: '#ff6fae' };
  var MINI = {
    walkman: ['.oo.', 'o..o', 'rrrr', 'rssr'], thinkpad: ['kkkk', 'kllk', 'kkkk', 'ddrd'], garmin: ['.kk.', 'kllk', 'kllk', '.kk.'], esp32: ['bbbb', 'bssb', 'bbbb', 's.s.'],
    epaper: ['cccc', 'ckkc', 'ccrc', 'cccc'], nokia: ['bbbb', 'beeb', 'bbbb', 'bwwb'], camera: ['.k..', 'kkkk', 'ksgk', 'kkkk'], radio: ['...s', 'nnns', 'nkkn', 'nnnn'],
    ipod: ['wwww', 'wllw', 'wssw', 'wwww'], minidisc: ['ssss', 'sbbs', 'sbbs', 'ssss'], discman: ['.ss.', 'spls', 'slps', '.ss.'], gameboy: ['cccc', 'ceec', 'cccc', 'dcrc'],
    kindle: ['kkkk', 'kcck', 'kcck', 'kkkk'], rpi: ['GGGG', 'GssG', 'GGkG', 'sGGs'], keyboard: ['....', 'kkkk', 'wgwg', 'gwgw'], scope: ['bbbb', 'bkkb', 'byyb', 'bbbb'],
    cassette: ['nnnn', 'nwwn', 'nkkn', 'nnnn'], polaroid: ['wwww', 'wkkw', 'wwww', 'ryGb'], flipper: ['wwww', 'woow', 'wwkw', 'wwww'], espscreen: ['dddd', 'dttd', 'dttd', 'dddd']
  };
  var SHELF = Object.keys(MINI);
  var GADGET_COL = { discman: '#b9bec6', gameboy: '#c9c6bb', kindle: '#2b2d34', rpi: '#3f9b4b', keyboard: '#5d6570', scope: '#2f86c4', cassette: '#8a6240', polaroid: '#f3f3f3', flipper: '#ff8a3d', espscreen: '#63bbaa',  walkman: '#c0392b', thinkpad: '#222', garmin: '#3a3f47', esp32: '#2b6cb0', epaper: '#e7e5dc', nokia: '#3b6ea5', camera: '#444', ps5: '#f3f3f3', printer: '#e98a2b', radio: '#b38a52', ipod: '#dcdcdc', minidisc: '#7a5fb0' };
  var AUDI = ['....AAAAAAAA......', '...AGGGGAGGGGA....', '.AAAAAAAAAAAAAAAA.', 'AAAAAAAAAAAAAAAAAh', 'AArAAAAAAAAAAAArAA', 'AAAAAAAAAAAAAAAAAA', '..kkk.......kkk...', '..kkk.......kkk...'];
  var AP = { A: '#8d939b', G: '#2d3a48', h: '#fff3b0', k: '#1d1e24', r: '#c8ccd2' };
  function audi(x, y, dirty) { // a silver Audi A4, drawn at 2x like the Jazz
    for (var r = 0; r < AUDI.length; r++) for (var c = 0; c < AUDI[r].length; c++) { var col = AP[AUDI[r][c]]; if (col) rect(x + c * 2, y + r * 2, 2, 2, col); }
    [0, 3, 6, 9].forEach(function (k) { rect(x + 14 + k, y + 9, 2, 2, '#e7e9ec'); });
    if (S.freshUntil > Date.now()) carCharm(x, y);
    if (dirty) for (var i = 0; i < 6; i++) rect(x + 3 + i * 5, y + 9 + (i % 2) * 2, 2, 1, '#8b7a5e');
  }
  function workshop(t) {
    var frame = Math.floor(t / 125), i, BC = { clock: '#e7e5dc', weather: '#57c7ff', ledstrip: '#ff6fae', feeder: '#c58b53', waterer: '#6dbb5c', doorbell: '#ffd23f', carmon: '#e0453a', deskbot: '#b8bfc8' };
    floorWall('#c7c2b6', '#aea898', '#6f6a62', '#5e5952');
    // pegboard with tools
    rect(4, 6, 30, 18, '#c8a26b'); for (i = 0; i < 7; i++) for (var j = 0; j < 4; j++) px(6 + i * 4, 8 + j * 4, '#a8834f');
    rect(7, 9, 2, 9, '#7d838d'); rect(6, 8, 4, 2, '#7d838d'); rect(13, 10, 1, 10, '#e0453a'); rect(12, 9, 3, 2, '#2b2d34');
    rect(18, 9, 5, 5, '#ffd23f'); rect(20, 14, 1, 4, '#2b2d34'); rect(26, 9, 6, 3, '#3a3d42'); rect(28, 12, 2, 6, '#3a3d42');
    // shelf of finished projects
    rect(38, 14, 24, 2, '#8a6240'); rect(38, 22, 24, 2, '#8a6240');
    BUILDS.forEach(function (b, n) { if (S.builds.includes(b[0])) rect(40 + (n % 4) * 6, n < 4 ? 10 : 18, 4, 4, BC[b[0]]); });
    // parts drawers
    rect(4, 38, 22, 24, '#5f86ba'); for (i = 0; i < 3; i++) for (var k = 0; k < 4; k++) { rect(5 + i * 7, 39 + k * 6, 6, 5, k * 3 + i < Math.min(12, S.parts) ? '#8aa9d6' : '#4a6a96'); px(7 + i * 7, 41 + k * 6, '#dfe7f5'); }
    // workbench: soldering iron, an ESP32, a multimeter
    rect(28, 44, 40, 3, '#8a6240'); rect(30, 47, 2, 15, '#6b4a33'); rect(64, 47, 2, 15, '#6b4a33');
    rect(44, 39, 8, 5, '#2b6cb0'); rect(45, 40, 3, 2, '#c9ccd2'); px(50, 40, frame % 8 < 4 ? '#4ef08a' : '#204a3c');
    rect(34, 40, 6, 4, '#ffd23f'); rect(35, 41, 4, 1, '#2b2d34');
    rect(56, 42, 9, 2, '#3a3d42'); rect(60, 37, 1, 5, '#7d838d'); if (acting('study')) { px(60, 36, '#ff6a3d'); ctx.globalAlpha = 0.6; px(61 - frame % 2, 34 - frame % 3, '#ffffff'); ctx.globalAlpha = 1; }
    // server rack: Home Assistant lives here
    rect(70, 12, 16, 50, '#2b2d34'); rect(71, 13, 14, 48, '#1b1c21');
    if (S.devices.includes('ha')) for (i = 0; i < 6; i++) { rect(72, 15 + i * 7, 12, 5, '#3a3d42'); px(82, 17 + i * 7, S.haDown ? (frame % 4 < 2 ? '#e0453a' : '#5a1f1f') : ((frame + i) % 6 < 3 ? '#4ef08a' : '#1f5a3a')); }
    else { ctx.globalAlpha = 0.4; for (i = 0; i < 6; i++) rect(72, 15 + i * 7, 12, 1, '#5d6570'); ctx.globalAlpha = 1; }
    // a bin of failed attempts
    rect(88, 52, 6, 10, '#7d838d'); rect(87, 51, 8, 1, '#5d6570');
  }
  function acting(type) { return busy() && act.type === type; }

  function home(t) {
    var lampOn = lampLit(), frame = Math.floor(t / 125), i;
    floorWall(hourKind() === 'night' && !lampOn ? '#b7c0ad' : '#dde7d0', '#b4bfa5', '#c9b48e', '#a8916b');
    for (i = 6; i < W; i += 16) rect(i, FLOOR + 4 + (i % 3), 1, 4, '#b39e78');
    if (S.furniture.includes('rug')) { rect(30, 64, 36, 6, '#7275a9'); rect(33, 65, 30, 4, '#a7aad3'); }
    if (S.furniture.includes('box')) { // IKEA storage boxes stacked in the corner
      rect(56, 54, 10, 8, '#e8e2d2'); rect(56, 54, 10, 1, '#2f5fb3'); rect(59, 57, 4, 1, '#b9b2a0'); rect(57, 47, 8, 7, '#d9cfb8'); rect(57, 47, 8, 1, '#2f5fb3'); rect(59, 50, 4, 1, '#ada592'); rect(58, 45, 3, 2, '#f4cf3a'); }
    windowAt(4, 6, 24, 18, t);
    garden(t);
    var hol = holiday();
    if (hol === 'xmas') { // a little tree with blinking lights, and fairy lights along the ceiling
      for (i = 0; i < W; i += 4) px(i + 1, 1 + (i % 8 ? 1 : 0), ['#ff6fae', '#ffd23f', '#57c7ff', '#8ef08e'][((i >> 2) + Math.floor(t / 500)) % 4]);
      for (i = 0; i < 6; i++) rect(44 - i, 42 + i * 3, 3 + i * 2, 3, '#2f7a3f'); rect(43, 60, 3, 2, '#6b4423'); px(44, 41, '#ffd23f');
      for (i = 0; i < 5; i++) px(40 + (i * 3) % 9, 45 + i * 3, ['#e0453a', '#ffd23f', '#57c7ff'][(i + Math.floor(t / 400)) % 3]); rect(48, 58, 4, 4, '#e0453a'); rect(49, 58, 1, 4, '#ffd23f');
    } else if (hol === 'cny') { // red lanterns and a fu on the wall
      [10, 60].forEach(function (lx) { rect(lx + 2, 0, 1, 3, '#333'); rect(lx, 3, 6, 6, '#d6262b'); rect(lx, 5, 6, 1, '#ffd23f'); rect(lx + 2, 9, 2, 2, '#ffd23f'); });
      rect(86, 30, 6, 6, '#d6262b'); px(88, 32, '#ffd23f'); px(89, 33, '#ffd23f'); px(88, 33, '#ffd23f');
    }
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
      if (hamsterNap()) { // curled up asleep in the bedding all day
        rect(8, 54, 9, 3, '#f3e7c8'); rect(9, 52, 7, 4, '#c58b53'); rect(10, 51, 2, 1, '#c58b53'); rect(14, 51, 2, 1, '#c58b53'); rect(13, 53, 2, 1, '#28242a');
        var zp = (t / 1800) % 1; ctx.globalAlpha = 1 - zp; grid(['zzz', '.z.', 'zzz'], { z: '#e9ecff' }, 16 + Math.round(zp * 3), 48 - Math.round(zp * 6)); ctx.globalAlpha = 1;
      } else { var hx = 9 + Math.floor((Math.sin(t / 850) + 1) * 4); rect(hx, 52, 7, 5, '#c58b53'); rect(hx + 1, 51, 2, 2, '#c58b53'); rect(hx + 5, 51, 2, 2, '#c58b53'); px(hx + 5, 53, '#28242a'); }
    }
    // TV with the PS5 on a low cabinet
    rect(66, 48, 28, 14, '#8a6240'); rect(66, 48, 28, 2, '#6b4a33'); rect(68, 52, 10, 5, '#a8774d'); rect(80, 52, 9, 5, '#a8774d'); px(73, 54, '#6b4a33'); px(84, 54, '#6b4a33');
    rect(70, 33, 17, 13, '#1f2026');
    if (acting('game') || (visitOn() && S.visit.kind === 'ps5')) { rect(72, 35, 13, 9, '#0b0d14'); for (i = 0; i < 5; i++) rect(72 + ((frame * 3 + i * 7) % 11), 35 + ((i * 5 + frame) % 8), 2, 2, ['#ff6a3d', '#57c7ff', '#ffd23f', '#8ef08e'][i % 4]); }
    else if (S.plugOn && tvPic && tvPic.complete && tvPic.naturalWidth) { ctx.imageSmoothingEnabled = true; ctx.drawImage(tvPic, 72, 35, 13, 9); ctx.imageSmoothingEnabled = false; }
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
    rect(28, 50, 7, 12, '#8a6240'); rect(28, 50, 7, 1, '#a8774d'); px(31, 55, '#e2c28d');
    rect(29, 48, 5, 2, '#1d1f24'); if (phoneNews() && Math.floor(t / 400) % 2) rect(30, 48, 3, 1, '#57c7ff');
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
    if (S.furniture.includes('dishwasher')) { rect(28, 48, 10, 13, '#d4d9dc'); rect(28, 48, 10, 2, '#9aa0aa'); px(36, 49, '#3f9b4b'); }
    rect(39, 38, 7, 6, '#e0453a'); rect(40, 36, 5, 2, '#e0453a'); rect(46, 39, 2, 2, '#e0453a'); rect(41, 35, 3, 1, '#2b2d34');
    // fridge with a magnet for every road trip
    rect(74, 14, 20, 48, '#dfe2e6'); rect(74, 14, 20, 1, '#f4f5f7'); rect(74, 30, 20, 1, '#a9adb3'); rect(76, 19, 1, 7, '#8a8f96'); rect(76, 34, 1, 10, '#8a8f96');
    S.visits.slice(0, 8).forEach(function (v, k) { rect(80 + (k % 4) * 3, 18 + Math.floor(k / 4) * 4, 2, 2, ['#ff6fae', '#57c7ff', '#ffd23f', '#8ef08e'][k % 4]); });
    if (holiday() === 'cny' || S.pantry.dumpling > 0) { rect(20, 42, 12, 2, '#f6f5ef'); for (i = 0; i < 4; i++) rect(21 + i * 3, 40, 2, 2, '#f3ead8'); }
    // Costco haul on top of the fridge: a case of soy milk and a cake box
    if (S.pantry.soy > 0) { rect(75, 7, 9, 7, '#f3efe2'); rect(75, 9, 9, 2, '#3f9b4b'); rect(76, 7, 1, 7, '#d6d0bf'); for (i = 0; i < Math.min(3, Math.ceil(S.pantry.soy / 2)); i++) rect(77 + i * 2, 5, 1, 2, '#e9e4d3'); }
    if (S.pantry.cake > 0) { rect(85, 9, 8, 5, '#fbfbf8'); rect(88, 9, 2, 5, '#e0453a'); rect(85, 11, 8, 1, '#e0453a'); rect(87, 8, 4, 1, '#e0453a'); }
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
    for (i = 0; i < 4; i++) rect(37, 6 + i * 7, 26, 1, '#8a6240');
    SHELF.forEach(function (id, n) { var gx = 38 + (n % 5) * 5, gy = 2 + Math.floor(n / 5) * 7; if (S.collections.includes(id)) grid(MINI[id], MP, gx, gy); else rect(gx, gy + 3, 4, 1, '#00000014'); });
    if (S.furniture.includes('desklamp')) { rect(36, 42, 4, 2, '#3a3d42'); rect(37, 35, 1, 7, '#3a3d42'); rect(36, 34, 5, 2, '#e0453a'); if (hourKind() !== 'day') { ctx.globalAlpha = 0.25; rect(35, 36, 8, 8, '#ffe9a8'); ctx.globalAlpha = 1; } }
    if (S.mail && Math.floor(t / 400) % 2) rect(58, 29, 3, 2, '#e0453a');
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
    if (!acting('drive')) { (S.car === 'audi' ? audi : jazz)(4, 46, S.carClean < 50); if (weather() === 'snow' && S.defrostDay !== dayKey()) { rect(7, 45, 22, 2, '#ffffff'); ctx.globalAlpha = 0.6; rect(6, 48, 20, 4, '#e8f2f8'); ctx.globalAlpha = 1; } }
  }

  function shop(t) {
    var frame = Math.floor(t / 125), i;
    floorWall('#fbe3ee', '#f0c9da', '#f6e8ee', '#e9cfdb');
    for (i = 0; i < W; i += 8) rect(i + (i / 8 % 2 ? 4 : 0), FLOOR + 2, 4, 4, '#ecd4de');
    for (i = 0; i < 12; i++) { rect(i * 8, 0, 8, 5, i % 2 ? '#ff2e88' : '#fff2f8'); rect(i * 8 + 2, 5, 4, 1, i % 2 ? '#ff2e88' : '#fff2f8'); }
    // clothes rack: the outfits still for sale
    rect(4, 18, 24, 2, '#9aa0aa'); rect(5, 20, 1, 41, '#9aa0aa'); rect(26, 20, 1, 41, '#9aa0aa'); rect(3, 61, 26, 1, '#7d838d');
    rect(4, 36, 24, 2, '#9aa0aa');
    [3, 4, 5, 6, 7, 9, 10, 11, 12, 13].forEach(function (id, k) { var x = 7 + (k % 5) * 4, y0 = k < 5 ? 20 : 38; px(x + 1, y0, '#555'); rect(x, y0 + 1, 3, 12, OUTFITS[id].pal.j); if (S.owned.includes(id)) rect(x, y0 + 13, 3, 1, '#3f9b4b'); });
    // smart home shelf
    rect(32, 19, 24, 2, '#8a6240'); rect(32, 8, 24, 3, '#ffd23f');
    var DC = { ha: '#3a3f47', light: '#f7d77f', heater: '#dfaa88', echo: '#353940', screen: '#63bbaa', air: '#d4d9dc', plug: '#e3e5e6' };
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
    var cf = confOf(S.lastTrip); if (cf) { paintConf(ctx, W, H, cf, t); return; }
    rect(0, 0, W, H, '#a5d2e6'); rect(0, 40, W, 32, '#7ca770'); rect(0, 61, W, 11, '#818690'); rect(0, 66, W, 1, '#efdfaa'); rect(72, 9, 6, 6, '#f7da7c');
    if (paintTrip(ctx, W, 61, S.lastTrip)) { rect(0, 61, W, 11, '#818690'); rect(0, 66, W, 1, '#efdfaa'); }
    else if (S.lastTrip === 'cornwall') { rect(0, 41, 96, 16, '#65a6cf'); rect(0, 48, 29, 13, '#d0bd8f'); }
    else if (S.lastTrip === 'stonehenge') { [[10, 30], [22, 28], [34, 30], [46, 28]].forEach(function (s) { rect(s[0], s[1], 6, 44 - s[1], '#9a9a92'); }); rect(8, 27, 18, 3, '#8b8b84'); rect(32, 27, 18, 3, '#8b8b84'); }
    else if (S.lastTrip === 'reading') { rect(0, 50, 96, 9, '#5b8bb8'); for (var r = 0; r < 4; r++) { rect(3 + r * 24, 24, 18, 20, '#a9553f'); rect(3 + r * 24, 22, 18, 2, '#5d4037'); rect(6 + r * 24, 28, 3, 4, '#f6efc6'); rect(14 + r * 24, 28, 3, 4, '#f6efc6'); rect(10 + r * 24, 37, 3, 7, '#3b2b25'); } }
    else for (var i = 0; i < 4; i++) { rect(5 + i * 24, 27, 14, 17, '#b7846f'); rect(7 + i * 24, 25, 10, 2, '#6a5152'); rect(9 + i * 24, 31, 3, 3, '#f6efc6'); }
    if (!acting('drive')) jazz(56, 46, S.carClean < 50);
  }

  var DRAW = { workshop: workshop, home: home, bedroom: bedroom, kitchen: kitchen, lab: lab, garage: garage, shop: shop, travel: travel };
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
    if (simon || mini || ending || viva) return a;
    if (sc === 'job') { var jj = jobOf(); if (jj) add('work', [0, 0, W, H], jj.icon, jj.en, jj.zh, jobLeft() + ' min left · options', '还剩 ' + jobLeft() + ' 分钟 · 选项', function () { M.jobs(); }); return a; }
    if (!S.asleep && !acting('drive')) add('jelly', [Math.round(jx) + 3, FLOOR - SH + 1, 12, 14], '😊', 'Jelly', '金桔', 'Pat his head', '摸摸头', pat, S.mood < 25);
    if (sc === 'home') {
      var vv = visitOn(); if (vv) add('guests', vv.who.length > 1 ? [66, 40, 28, 22] : [72, 40, 16, 22], vv.icon, vv.en, vv.zh, 'Chat with them', '聊两句', function () { var l = pick(vv.lines); say(l[0], l[1], 2800); S.mood = clamp(S.mood + 2); });
      add('garden', [3, 19, 26, 11], '🪴', 'Windowsill garden', '窗台小菜园', 'Plant, water, harvest', '种菜、浇水、收获', function () { M.garden(); }, gardenAlert());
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
      add('photo', [69, 8, 14, 12], '🖼️', 'Photo album', '相册', S.album.length + ' photos', S.album.length + ' 张照片', function () { M.album(); });
      add('wardrobe', [3, 17, 24, 45], '👔', 'Wardrobe', '衣柜', 'Change clothes', '换衣服', function () { M.wardrobe(); });
      add('phone', [27, 46, 9, 16], '📱', 'Phone', '手机', 'Shopping, chats, parcels, diary', '购物、聊天、快递、日记', function () { M.phone(); }, phoneNews());
      add('bed', [36, 44, 58, 18], '🛏️', 'Bed', '床', S.asleep ? 'Wake him up' : 'Go to sleep', S.asleep ? '叫醒他' : '睡觉', doSleep, !S.asleep && S.energy < 20);
    } else if (sc === 'kitchen') {
      add('medicine', [39, 8, 14, 12], '💊', 'Medicine box', '药箱', S.sick ? 'See the doctor' : 'Have a look', S.sick ? '吃药看病' : '看看', need(medicine), S.sick);
      add('clock', [57, 7, 11, 11], '🕒', 'Clock', '挂钟', 'What time is it?', '几点了？', tellTime);
      add('cupboard', [4, 6, 30, 14], '🫙', 'Cupboard', '橱柜', 'Open', '打开', function () { say('White vinegar with Master Kong beef noodles. Unbeatable.', '白醋配康师傅红烧牛肉面，太必了'); });
      add('stove', [5, 32, 17, 13], '🍳', 'Stove', '灶台', 'Cook a meal', '做饭', function () { M.stove(); }, S.hunger < 25);
      add('sink', [22, 34, 15, 12], '🚰', 'Sink', '水槽', S.dishes ? (S.furniture.includes('dishwasher') ? 'Run the dishwasher: ' : 'Wash ') + S.dishes + (S.dishes > 1 ? ' dishes' : ' dish') : 'Tidy up', S.dishes ? (S.furniture.includes('dishwasher') ? '开洗碗机：' : '洗 ') + S.dishes + ' 个碗' : '收拾一下', need(doClean), S.dishes >= 3 || S.clean < 25);
      add('kettle', [37, 33, 12, 12], '☕', 'Kettle', '水壶', 'Coffee or tea', '咖啡还是茶', function () { M.kettle(); });
      add('fridge', [74, 14, 20, 48], '🧊', 'Fridge', '冰箱', 'Grab a snack', '拿点吃的', function () { M.fridge(); });
    } else if (sc === 'lab') {
      add('tray', [60, 33, 12, 11], '📮', 'Paper tray', '论文', 'Write & submit', '写论文投稿', function () { M.paper(); }, S.research >= 100 && !S.reviewAt);
      add('monitor', [41, 26, 22, 18], '💻', 'Computer', '电脑', 'Research, shopping, email', '科研、网购、邮件', function () { M.computer(); }, !!S.mail);
      add('board', [4, 6, 30, 19], '📋', 'Whiteboard', '白板', 'Pick a project', '选课题', function () { M.projects(); });
      add('gadgets', [37, 1, 26, 26], '🎧', 'Gadget shelf', '收藏架', 'Play with gadgets', '玩收藏', function () { M.gadgets(); });
      add('drone', [64, 9, 16, 13], '🚁', 'Drone', '无人机', 'Fly it', '飞一圈', need(function () { doPlay(GAMES_BY.drone); }));
      add('printer', [76, 29, 18, 20], '🖨️', '3D printer', '3D 打印机', 'Print something', '打印点东西', need(function () { doPlay(GAMES_BY.print); }));
    } else if (sc === 'workshop') {
      add('pegboard', [4, 6, 30, 18], '🧰', 'Pegboard', '洞洞板', 'Look', '看看', function () { say("I've got a brilliant idea.", '我有一个绝妙的想法'); });
      add('projects', [38, 8, 24, 14], '🗃️', 'Finished projects', '做好的项目', S.builds.length + ' built', '已做 ' + S.builds.length + ' 个', function () { M.shelf(); });
      add('esp', [44, 36, 8, 5], '🧩', 'ESP32', 'ESP32', 'Look', '看看', function () { say('Such a tiny thing can do so much.', '这么小个东西能干这么多事儿'); });
      add('bench', [30, 34, 36, 12], '🔧', 'Workbench', '工作台', 'Build something · ' + S.parts + ' parts', '做点东西 · ' + S.parts + ' 个元件', function () { M.workbench(); });
      add('drawers', [4, 38, 22, 24], '🗄️', 'Parts drawers', '元件抽屉', S.parts + ' parts · restock', '元件 ' + S.parts + ' 个 · 进货', function () { M.store('taobao'); }, S.parts < 2);
      add('rack', [70, 12, 16, 50], '🗄️', S.devices.includes('ha') ? 'Home Assistant server' : 'Empty server rack', S.devices.includes('ha') ? 'HA 服务器' : '空机柜',
        S.devices.includes('ha') ? 'Automations' : 'Buy an HA server in the shop', S.devices.includes('ha') ? '自动化' : '去商店买 HA 服务器',
        function () { if (S.devices.includes('ha')) { if (!S.haDown) say('My Home Assistant must stay alive.', '我的HA可不能死机'); M.ha(); } else say('This rack needs a Home Assistant server.', '这机柜得装个 HA 服务器。'); }, S.haDown);
    } else if (sc === 'garage') {
      add('camera', [82, 9, 12, 13], '📷', 'Camera', '相机', 'Photo walk', '扫街拍照', need(function () { doPlay(GAMES_BY.photo); }));
      add('toolbox', [67, 32, 14, 11], '🧰', 'Toolbox', '工具箱', 'Service the car · 30 🪙', '保养汽车 · 30 🪙', soft(serviceCar), S.serviceKm >= 1000);
      add('board', [48, 6, 16, 14], '📌', 'Postcards', '明信片墙', 'Look', '看看', function () { M.postcards(); });
      add('fuel', [69, 49, 9, 13], '⛽', 'Fuel can', '油桶', 'Refuel · 20 🪙', '加油 · 20 🪙', soft(refuel), S.fuel < 15);
      add('bucket', [79, 53, 10, 9], '🧽', 'Bucket', '水桶', 'Wash the car · 5 🪙', '洗车 · 5 🪙', soft(washCar), S.carClean < 50);
      add('car', [3, 44, 38, 18], '🚗', S.car === 'audi' ? 'Audi A4' : 'Honda Jazz', S.car === 'audi' ? '奥迪 A4' : '本田 Jazz', 'Drive somewhere', '开车出去', function () { M.car(); }, S.tickets > 0 || S.tyres < 60);
    } else if (sc === 'shop') {
      add('devices', [31, 8, 26, 14], '💡', 'Smart home shelf', '智能家居货架', 'Buy devices', '买设备', function () { M.devices(); });
      add('furniture', [59, 8, 20, 14], '🛋️', 'Furniture', '家具', 'Buy furniture', '买家具', function () { M.furniture(); });
      add('rack', [3, 16, 26, 46], '👕', 'Clothes rack', '衣架', 'Buy outfits', '买衣服', function () { M.rack(); });
      add('counter', [55, 40, 24, 22], '🎧', 'Gadget counter', '电子产品柜台', "Today's stock", '今日上新', function () { M.counter(); });
      add('arcade', [79, 16, 16, 46], '🕹️', 'Arcade', '街机', 'Memory game', '记忆游戏', simonOpen);
    } else if (sc === 'travel' && confOf(S.lastTrip)) {
      add('poster', [48, 30, 26, 30], '🧾', 'My poster', '我的海报', S.confPoster === S.lastTrip + S.confAt ? 'Done presenting' : 'Present it', S.confPoster === S.lastTrip + S.confAt ? '讲完了' : '去讲海报', function () { presentPoster(); }, S.confPoster !== S.lastTrip + S.confAt);
      add('plane', [60, 4, 34, 14], '✈️', 'Fly home', '飞回家', 'Back to Bristol', '回布里斯托', function () { goRoom('home'); say('Jet lag, my old friend.', '时差，老朋友了'); });
      add('view', [0, 14, 96, 14], '🏙️', confOf(S.lastTrip).en, confOf(S.lastTrip).zh, 'Take a photo', '拍张照', need(function () { doPlay(GAMES_BY.photo); }));
    } else if (sc === 'travel') {
      add('car', [55, 44, 38, 18], '🚗', 'Honda Jazz', '本田 Jazz', 'Drive home', '开车回家', function () { goRoom('garage'); say('Home sweet home.', '到家啦。'); });
      add('view', [0, 6, 96, 34], '🏞️', 'The view', '风景', waterOf(S.lastTrip) ? 'Photo, fishing, birds' : 'Photo, birdwatching', waterOf(S.lastTrip) ? '拍照、钓鱼、观鸟' : '拍照、观鸟', function () { M.outdoor(); });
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
    if (ending) { if (t - ending.t0 < 7000) { drawEnding(t); return; } ending = null; hintUI(); }
    if (viva) { if (t - viva.t0 < 7000) { drawViva(t); return; } viva = null; graduate(); hintUI(); }
    if (mini) { drawMini(t); return; }
    var sc = S.scene, list = spots();
    if (sc === 'job') { jobScene(t); marks(t, list); return; }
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
    if (sc === 'home' && visitOn()) visitDraw(t);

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
    cheatTick();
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
            (S.cheat ? ' · ' + L('OJBK ∞', 'OJBK ∞') : '') + (S.sick ? ' · ' + L('Sick 🤒', '生病了 🤒') : '') + (S.asleep ? ' · ' + L('Asleep 💤', '睡着了 💤') : '') +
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
    {id:'veg',icon:'apple',emoji:'🥦',en:'Vegetables',zh:'蔬菜',d:{},say:[["Keep it away. I'm a pure carnivore.", '别给我，我是纯食肉动物']]},
    {id:'csoy',icon:'tea',emoji:'🥛',en:'Costco soy milk',zh:'Costco 豆奶',pantry:'soy',d:{hunger:15,mood:8,energy:12},say:[['A whole box of soy milk. Living well.', '一整箱豆奶，日子过得挺好']]},
    {id:'ccake',icon:'cake',emoji:'🎂',en:'Costco cake',zh:'Costco 大蛋糕',pantry:'cake',d:{hunger:28,mood:28},say:[['Costco cake. Too big, too sweet, no regrets.', 'Costco 的蛋糕，又大又甜，不后悔']]},
    {id:'dumpling',icon:'rice',emoji:'🥟',en:'New Year dumplings',zh:'过年饺子',pantry:'dumpling',d:{hunger:40,mood:25},dish:true,say:[['Dumplings. Now it feels like New Year.', '吃上饺子才算过年']]},
    {id:'chilipork',icon:'pork',emoji:'🌶️',en:'Chilli pork (home-grown chillies)',zh:'辣椒炒肉（自己种的辣椒）',pantry:'chili',d:{hunger:40,mood:22},dish:true,say:[['Grew these chillies myself. Tastes better.', '自己种的辣椒，就是香']]},
    {id:'scallion',icon:'rice',emoji:'🍜',en:'Scallion oil noodles (home-grown)',zh:'葱油拌面（自己种的葱）',pantry:'scallion',d:{hunger:35,mood:18},dish:true,say:[['Home-grown spring onions. Fancy.', '自己种的葱，讲究']]},
    {id:'steak',icon:'pork',emoji:'🥩',en:'Costco beef',zh:'Costco 牛肉',pantry:'beef',d:{hunger:45,mood:20},dish:true,say:[['Costco beef. The membership pays for itself.', 'Costco 的牛肉，会员费没白交。']]}
  ];
  var FOODS_BY = {}; FOODS.forEach(function (f) { FOODS_BY[f.id] = f; });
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
              ['Let me check the new cars at the dealer.', '去 4S 店看看有啥新车'], ['Brazil Sis is out again.', '巴西姐又出门了'],
              ['Why did I open my phone again?', '我打开手机要干啥来着'], ['No more shopping. Seriously.', '不买了，真不买了'], ["Oh, it's on sale!", '诶，这个东西打折了'],
              ['What am I even going to do with this?', '这玩意儿买回来能干啥呢'], ['Buy it first, figure it out later.', '先买回来再研究'], ['Any tiny, interesting gadgets out there?', '有没有什么又小又好玩的电子产品'],
              ['Staying home. Saving fuel.', '今天不出门了，省点油'], ["Never mind, let's go for a drive.", '算了，开车出去转一圈'], ['Am I expecting another parcel?', '我是不是又有快递了'],
              ['I miss proper Northeastern Chinese food.', '想吃顿正经东北菜'], ['Why is it dark already in the UK?', '英国怎么天又黑了'], ['Should give Mum a call.', '给我妈打个电话吧'],
              ['Did nothing today. Still exhausted.', '今天啥也没干，怎么还这么累'], ["I've got a brilliant idea.", '我有一个绝妙的想法'], ['Never mind. Too much effort.', '算了，太麻烦了'],
              ['I should update my website.', '有空得把我网站更新一下'], ['Maybe I should go on a trip.', '要不出去旅游吧'], ['Where did all my money go?', '我钱都花哪去了'],
              ['I swear I barely bought anything.', '我寻思我也没买啥啊'], ['How much does this cost in China?', '这玩意儿国内卖多少钱']];
  var PATS = [['Dayong is a little bitch.', '大勇是个小bitch'], ['Dandruff incoming.', '头皮屑掉下来了'], ['My stamen tickles.', '雄蕊痒痒的'], ['Ahh, that hit the spot.', '摸爽了'], ['Wait, what was I doing?', '我要干什么来着'],
              ['Did MJ have a fight today?', 'MJ 有没有吵架'], ['Milan makes bank fixing lifts.', '米兰修电梯真挣钱啊'], ["What's Sloth up to these days?", '树懒最近在干嘛'],
              ["Haven't seen Wang Xiaofeng in ages.", '好久没找王晓风了'], ['Has Lao Gu lost weight yet?', '老谷瘦了没有'], ["How's Elephant's master's going?", '大象研究生咋样了'],
              ['Has Liam finished studying yet?', '李阿母学完没呢'], ['Is Happy Dog still happy?', '快乐狗还快乐吗'], ['Did John cook today?', 'John 今天做饭没呢'],
              ["Has Xiaobo's finger grown back yet?", '小博手指头长出来点没'], ['Gotta shower at the lab today.', '今天得去实验室洗个澡']];
  var ASLEEP = ["Don't f**king touch me. Sleeping.", '别他妈碰我，睡觉呢'];

  function doFeed(o) {
    if (o.id === 'pill') {
      S.sick = false; start('pill', 1800); apply({ mood: 5, hunger: Math.max(0, Math.ceil(25-S.hunger)), clean: Math.max(0, Math.ceil(25-S.clean)) }); if(S.dishes>=5) S.dishes=4; say('Feeling better already 💊', '感觉好多了 💊'); return;
    }
    if (o.id === 'veg') { S.vegRefused++; return refuse(o.say[0][0], o.say[0][1]); }
    if (o.pantry && !(S.pantry[o.pantry] > 0)) return refuse('All gone. Time for a Costco run.', '吃完了，得去趟 Costco');
    if (o.id === 'tea' && S.energy >= 95) return refuse('Already buzzing ⚡', '已经很精神了 ⚡');
    if (['coffee', 'beer', 'tea'].indexOf(o.id) < 0 && S.hunger >= 95) return refuse("I'm full, really", '真的吃不下了');
    S.scene='kitchen'; S.meals++; S.meatStreak++; daily().feed++; start('eat', 2200, { icon: o.icon }); apply(o.d); note('eat', o.en, o.zh);
    if (o.pantry) S.pantry[o.pantry]--;
    var line = pick(o.say); say(line[0], line[1]);
    if (o.id === 'cake' || o.id === 'ccake') { var cd = dayKey(); if (S.cakeDay !== cd) { S.cakeDay = cd; S.cakes = 0; } S.cakes++; if (S.cakes >= 3 && chance(0.5)) catchCold(Date.now(), ['ate far too much cake and felt rough', '蛋糕吃太多，整个人不舒服了']); }
    if (o.dish) S.dishes = Math.min(5, S.dishes + (o.id==='hotpot'?2:1)); checks();
  }
  function doPlay(o) {
    if (S.sick) return refuse("Feeling off. I'm dying.", '不得劲了，要死了');
    if (S.energy < 15) return refuse('Too tired to play', '累了，玩不动');
    if(o.id==='print'&&S.filament<=0)return refuse('Out of filament. Bambu Lab time.', '没耗材了，得上 Bambu Lab 买');
    if(o.id==='drive'&&!driveCar(12))return; if(o.id==='drive')defrost(); if(o.room)S.scene=o.room; S.plays++; daily().play++; earn(3); start(o.animation || o.id, o.id === 'drone' ? 3200 : 2600); apply(o.d);
    var line = o.id === 'drive' ? carLine(12) : pick(o.say);
    if (o.id === 'music') { var sg = song(); line = ['♪ ' + sg[2], '♪ ' + sg[2]]; S.lastSong = sg[0]; setTimeout(function () { nowPlaying(sg); }, 900); }
    if (o.id === 'drive' && chance(0.5)) { var rs = song(); setTimeout(function () { nowPlaying(rs, true); }, 1200); }
    if (o.id === 'print') { S.filament--; if (chance(0.25)) line = ['Six hours of printing. Wrong dimensions.', '打印了六个小时，发现尺寸错了']; }
    if (o.id === 'photo') { var tr = S.scene === 'travel' && TRIPS.find(function (x) { return x.id === S.lastTrip; }); if (tr) snap('trip', tr.en, tr.zh, tr.id); else if (S.scene === 'travel' && confOf(S.lastTrip)) snap('conf', confOf(S.lastTrip).en, confOf(S.lastTrip).zh, confOf(S.lastTrip).id); else snap('walk', pick(['Clifton', 'Harbourside', 'Stokes Croft', 'Gloucester Road']), pick(['克利夫顿', '港口', '斯托克斯克罗夫特', '格洛斯特路'])); }
    if (o.id === 'drive' || o.id === 'photo') { S.lastOut = Date.now(); if (o.id === 'drive') S.lastDrive = S.lastOut; note('out', o.id === 'drive' ? 'went for a drive' : 'went on a photo walk', o.id === 'drive' ? '开车出去转了一圈' : '出门扫街拍了照'); }
    say(line[0], line[1]);
  }
  function doStudy() {
    // He studies in the evening and at night (18:00–07:00). In daylight he almost always refuses.
    if (hourKind() === 'day') {
      var sunny = Date.now() < S.sunnyUntil;
      if (sunny || !chance(P.day)) {
        S.refusals++; S.dayRefuseStreak++; note('refuse', 'refused to study in daylight', '白天拒绝学习');
        return sunny ? refuse('Stop working. Go play.', '别干活了，出去玩') : refuse("It's too nice outside! I don't want to study, I want to play!", '白天这么好，我不学，我要玩');
      }
    }
    if (S.sick) return refuse('Not feeling well…', '不太舒服……');
    if (S.hunger < 25) return refuse("Can't think on an empty stomach", '饿着肚子学不进去');
    if (S.energy < 20) return refuse('Brain.exe not responding', '大脑停止响应');
    if (hourKind() === 'day') S.dayRefuseStreak = 0;
    var r = studyCore(Date.now(), false);
    daily().study++; earn(8); S.scene = 'lab';
    start('study', 2600); apply({ phd: r.gain, energy: -10, hunger: -6, mood: -3 });
    if (Date.now() < S.deadlineUntil && chance(0.3)) say('Oh no oh no oh no.', '坏了坏了坏了'); else say(r.line[0], r.line[1]);
    if (S.phd >= 100) vivaDay();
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
      closeMenu(); act = null; S.asleep = true; S.scene = 'bedroom'; note('sleep', 'went to bed', '睡觉'); say('Night night, babe.', '晚安宝贝儿');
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
    {id:'morph',icon:'🚁',en:'Morphing quadrotor',zh:'可变形四旋翼',fails:[['Simulation crashed again.','仿真又崩了。'],['Time to print more spare parts.','又得打印零件了']],lines:[['Running simulations.','在跑仿真。'],['Testing on the real drone.','在真机上测试。'],['Holy sh*t, it actually flies!','卧槽，真能飞啊']]},
    {id:'ear',icon:'👂',en:'Obstacle-avoidance ear',zh:'避障耳朵',fails:[['The data did not record.','数据没录上。'],['Why is the data different today?','这数据怎么跟昨天不一样']],lines:[['Collecting data.','在采集数据。'],['Running experiments.','在做实验。']]},
    {id:'swarm',icon:'🤖',en:'Swarm robots',zh:'集群机器人',fails:[['A robot wandered off.','有个机器人跑丢了。'],['Trained all night. Achieved nothing.','训了一晚上，训了个寂寞']],lines:[['Evolving new behaviours.','在进化新行为。'],["Let's see how training goes overnight.",'睡一觉起来看看训成啥样']]},
    {id:'writing',icon:'✍️',en:'Paper writing',zh:'论文写作',fails:[['LaTeX compilation failed.','LaTeX 又编译失败了。']],lines:[['Revising the introduction.','修改论文引言。'],['This figure needs to be redrawn.','这个图得重新画一下'],["This paragraph just doesn't look right.",'这段话怎么看都不顺眼']]}
  ];
  if (S.projects && S.projects.bird != null) { S.projects.swarm = Math.max(S.projects.swarm || 0, S.projects.bird); delete S.projects.bird; }
  if (S.project === 'bird') S.project = 'swarm';
  var JOURNALS=[{id:'basic',en:'Practice paper',zh:'练习投稿',prob:.75,minutes:2,reward:80},{id:'icra',en:'ICRA',zh:'ICRA',prob:.60,minutes:4,reward:110},{id:'iros',en:'IROS',zh:'IROS',prob:.65,minutes:3,reward:100},{id:'ral',en:'RA-L',zh:'RA-L',prob:.50,minutes:6,reward:150},{id:'tmech',en:'T-MECH',zh:'T-MECH',prob:.40,minutes:8,reward:220}];
  var TRIPS=[{id:'bristol',en:'Bristol',zh:'布里斯托',km:12,rg:'near'},{id:'costco',en:'Costco',zh:'Costco',km:18,rg:'near'},{id:'ikea',en:'IKEA',zh:'宜家',km:15,rg:'near'},{id:'bath',en:'Bath',zh:'巴斯',km:45,rg:'near'},{id:'weston',en:'Weston-super-Mare',zh:'滨海韦斯顿',km:35,rg:'near'},{id:'glastonbury',en:'Glastonbury Tor',zh:'格拉斯顿伯里',km:45,rg:'near'},{id:'cheltenham',en:'Cheltenham',zh:'切尔滕纳姆',km:70,rg:'near'},{id:'swindon',en:'Swindon',zh:'斯温顿',km:65,rg:'near'},{id:'cotswolds',en:'Cotswolds',zh:'科茨沃尔德',km:110,rg:'near'},{id:'forestdean',en:'Forest of Dean',zh:'迪恩森林',km:50,rg:'near'},{id:'bourton',en:'Bourton-on-the-Water',zh:'水上伯顿',km:85,rg:'near'},{id:'stonehenge',en:'Stonehenge',zh:'巨石阵',km:130,rg:'sw'},{id:'jurassic',en:'Jurassic Coast',zh:'侏罗纪海岸',km:160,rg:'sw'},{id:'dartmoor',en:'Dartmoor',zh:'达特穆尔',km:190,rg:'sw'},{id:'newquay',en:'Newquay',zh:'纽基',km:290,rg:'sw'},{id:'cornwall',en:'Cornwall',zh:'康沃尔',km:320,rg:'sw'},{id:'exeter',en:'Exeter',zh:'埃克塞特',km:130,rg:'sw'},{id:'bournemouth',en:'Bournemouth',zh:'伯恩茅斯',km:130,rg:'sw'},{id:'newforest',en:'New Forest',zh:'新森林',km:120,rg:'sw'},{id:'reading',en:'Reading · see Liam',zh:'雷丁 · 找李阿母',km:120,rg:'se'},{id:'windsor',en:'Windsor',zh:'温莎',km:170,rg:'se'},{id:'london',en:'London',zh:'伦敦',km:360,rg:'se'},{id:'southend',en:'Southend-on-Sea',zh:'滨海绍森德',km:290,rg:'se'},{id:'canterbury',en:'Canterbury',zh:'坎特伯雷',km:310,rg:'se'},{id:'oxford',en:'Oxford',zh:'牛津',km:120,rg:'se'},{id:'highclere',en:'Highclere Castle',zh:'海克利尔城堡',km:110,rg:'se'},{id:'cambridge',en:'Cambridge',zh:'剑桥',km:260,rg:'se'},{id:'birmingham',en:'Birmingham',zh:'伯明翰',km:140,rg:'mid'},{id:'leicester',en:'Leicester',zh:'莱斯特',km:190,rg:'mid'},{id:'shrewsbury',en:'Shrewsbury',zh:'什鲁斯伯里',km:190,rg:'mid'},{id:'chester',en:'Chester',zh:'切斯特',km:230,rg:'mid'},{id:'peak',en:'Peak District',zh:'峰区',km:250,rg:'mid'},{id:'manchester',en:'Manchester',zh:'曼彻斯特',km:270,rg:'mid'},{id:'yorkshire',en:'Yorkshire',zh:'约克郡',km:330,rg:'mid'},{id:'lakes',en:'Lake District',zh:'湖区',km:380,rg:'mid'},{id:'altontowers',en:'Alton Towers',zh:'奥尔顿塔',km:200,rg:'mid'},{id:'nottingham',en:'Nottingham',zh:'诺丁汉',km:210,rg:'mid'},{id:'liverpool',en:'Liverpool',zh:'利物浦',km:260,rg:'mid'},{id:'blackpool',en:'Blackpool',zh:'黑潭',km:280,rg:'mid'},{id:'leeds',en:'Leeds',zh:'利兹',km:330,rg:'mid'},{id:'durham',en:'Durham',zh:'达勒姆',km:450,rg:'mid'},{id:'newcastle',en:'Newcastle',zh:'纽卡斯尔',km:470,rg:'mid'},{id:'cardiff',en:'Cardiff',zh:'加的夫',km:70,rg:'wales'},{id:'brecon',en:'Brecon Beacons',zh:'布雷肯比肯斯',km:90,rg:'wales'},{id:'swansea',en:'Swansea',zh:'斯旺西',km:135,rg:'wales'},{id:'elan',en:'Elan Valley',zh:'伊兰谷',km:150,rg:'wales'},{id:'gower',en:'Gower',zh:'高尔半岛',km:160,rg:'wales'},{id:'aberystwyth',en:'Aberystwyth',zh:'阿伯里斯特威斯',km:200,rg:'wales'},{id:'pembrokeshire',en:'Pembrokeshire Coast',zh:'彭布罗克郡海岸',km:230,rg:'wales'},{id:'eryri',en:'Eryri (Snowdonia)',zh:'史诺多尼亚',km:320,rg:'wales'},{id:'llangollen',en:'Llangollen',zh:'兰格伦',km:200,rg:'wales'},{id:'portmeirion',en:'Portmeirion',zh:'波特梅里恩',km:280,rg:'wales'},{id:'llandudno',en:'Llandudno',zh:'兰迪德诺',km:300,rg:'wales'},{id:'anglesey',en:'Anglesey',zh:'安格尔西岛',km:330,rg:'wales'},{id:'causeway',en:"Giant's Causeway",zh:'巨人堤道',km:750,rg:'scot'},{id:'glencoe',en:'Glencoe',zh:'格伦科',km:770,rg:'scot'},{id:'fortwilliam',en:'Fort William · Ben Nevis',zh:'威廉堡 · 本尼维斯山',km:800,rg:'scot'},{id:'inverness',en:'Inverness · Loch Ness',zh:'因弗尼斯 · 尼斯湖',km:880,rg:'scot'},{id:'skye',en:'Isle of Skye · The Storr',zh:'斯凯岛 · 斯托尔老人峰',km:920,rg:'scot'},{id:'edinburgh',en:'Edinburgh',zh:'爱丁堡',km:600,rg:'scot'},{id:'glasgow',en:'Glasgow',zh:'格拉斯哥',km:590,rg:'scot'},{id:'lochlomond',en:'Loch Lomond',zh:'罗蒙湖',km:600,rg:'scot'}];
  var COLLECT=[['walkman','Walkman','随身听',45],['thinkpad','ThinkPad','ThinkPad 笔记本',120],['garmin','Garmin','Garmin 手表',85],['esp32','ESP32','ESP32 开发板',12],['epaper','E-paper','墨水屏',30],['nokia','Retro Nokia','复古诺基亚',35],['camera','Camera','相机',100],['ps5','PS5','PS5',140],['printer','3D printer','3D 打印机',130],['radio','Pocket radio','迷你收音机',25],['ipod','iPod','iPod',65],['minidisc','MiniDisc','MD 随身听',90],['discman','Discman','CD 随身听',55],['gameboy','Game Boy','Game Boy',60],['kindle','Kindle','Kindle',50],['rpi','Raspberry Pi','树莓派',35],['keyboard','Mechanical keyboard','机械键盘',70],['scope','Oscilloscope','示波器',110],['cassette','Cassette deck','磁带机',75],['polaroid','Instant camera','拍立得',60],['flipper','Flipper Zero','Flipper Zero',95],['espscreen','ESP32 screen','ESP32 屏幕',9]];
  var DEVICES=[['light','Smart lamp','智能灯',25],['heater','Panel heater','电暖气',45],['echo','Echo Dot','Echo Dot',35],['screen','ESP32 display','ESP32 小屏幕',30],['air','Air monitor','空气质量传感器',40],['plug','Smart plug','智能插座',20],['ha','Home Assistant server','HA 服务器',60]];
  function driveCar(km,quiet){var fuel=km*.12;if(S.fuel<fuel){if(!quiet)refuse('Need to refuel!','油量不足，先加油吧！');return false;}if(S.serviceKm>=1000){if(!quiet)refuse('Is my timing chain loose?','我正时链条是不是松了');return false;}S.fuel=Math.max(0,S.fuel-fuel);S.mileage+=km;S.serviceKm+=km;S.tyreKm+=km;S.tyres=Math.max(40,S.tyres-km*.02);S.carClean=clamp(S.carClean-km*.04);return true;}
  function weather(){if(S.weatherDay!==dayKey()){S.weatherDay=dayKey();var m=new Date().getMonth(),winter=m>=10||m<=2;S.weather=pick(winter?['clear','rain','rain','cloud','cloud','snow']:['clear','clear','rain','cloud']);}return S.weather;}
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
    ['angler','Angler','钓鱼佬',function(){return Object.keys(S.dex.fish).length>=5;}],
    ['birder','Birder','观鸟人',function(){return Object.keys(S.dex.bird).length>=8;}],
    ['snake','Snake charmer','贪吃蛇高手',function(){return (S.snakeBest||0)>=20;}],
    ['britain','Seen all of Britain','走遍英国',function(){return (S.regions||[]).length>=6;}],
    ['saver','Saved up','攒够了',function(){return (S.goalsDone||[]).length>=1;}],
    ['jetset','Conference regular','开会达人',function(){return (S.confs||[]).length>=3;}],
    ['host','Host with the most','好客之人',function(){return (S.hosted||0)>=3;}],
    ['bday','Never forgets a birthday','生日从不忘',function(){return (S.wishes||0)>=3;}],
    ['moments','Moments regular','朋友圈常客',function(){return (S.likesGiven||0)>=10;}],
    ['week','One week together','相伴一周',function(){return Date.now()-S.born>=7*DAY;}],
    ['nightowl','Night researcher','深夜科研人',function(){return S.nightStudy>0;}],['refuse','No daytime study','拒绝内卷',function(){return S.refusals>=10;}],['crash','Simulation disaster','科研事故',function(){return S.failStreak>=3;}],['reviewer','Reviewer two','审稿人二号',function(){return S.rejectStreak>=3;}],['driver','Jazz driver','日本车车主',function(){return S.mileage>=1000;}],['traveller','Road tripper','自驾达人',function(){return S.visits.length>=5;}],['gadgets','Gadget collector','电子产品收藏家',function(){return S.collections.length>=10;}],['smart','Smart home','智能家居达人',function(){return S.devices.length>=6;}],['hamcare','Hamster servant','仓鼠的仆人',function(){return S.hamsterStreak>=30;}],['electric','Electricity bill','电费刺客',function(){return S.heaterHours>=24;}],['eternal','Eternal PhD','永远的博士生',function(){return S.grads>=10;}],['autonomous','Independent Jelly','独立生活',function(){return S.autoCount>=20;}],
    ['ewaste','E-waste collector','电子垃圾收藏家',function(){return S.gadgetBuys>=20;},1],['esp32all','Everything can be an ESP32','万物皆可ESP32',function(){return S.buildCount>=10;},1],
    ['nightsci','Midnight scientist','深夜科学家',function(){return S.nightStudy>=50;},1],['nodaystudy','Never study in daylight','白天绝不学习',function(){return S.dayRefuseStreak>=10;},1],
    ['schrodinger',"Schrödinger's result",'薛定谔的实验结果',function(){return S.winAfter5;},1],['r2nightmare',"Reviewer 2's nightmare",'审稿人二号的噩梦',function(){return S.rejected>=10;},1],
    ['eardone','Ear project wrapped','耳朵课题结题',function(){return (S.projects.ear||0)>=100;},1],['audi','Audi old-timer','奥迪遗老',function(){return S.audiMiss>=20;},1],
    ['costco','Costco resident','Costco常驻人口',function(){return S.costco>=30;},1],['popla','POPLA pro','POPLA专业选手',function(){return S.popla>=5;},1],
    ['carnivore','Northeastern carnivore','东北纯食肉动物',function(){return S.meatStreak>=10;},1],['saver','UK power saver','英国省电大师',function(){return S.noHeat>=7;},1],
    ['dust','Bought it, never used it','买完就吃灰',function(){return unusedGadgets()>=10;},1],['fullauto','Fully automated life','全自动生活',function(){return DEVICES.every(function(d){return S.devices.includes(d[0]);});},1],
    ['whatever','Whatever, you decide','随便，都行，你定',function(){return S.whatever>=5;},1],
    ['grind','Side hustler','打工人',function(){return S.jobs>=10;},1]
  ];
  function unusedGadgets() { return S.collections.filter(function (id) { return !S.gadgetUsed.includes(id); }).length; }
  function checkBadges() { BADGES.forEach(function(b){if (!S.badges.includes(b[0]) && b[3]()) S.badges.push(b[0]);}); }
  function processReview() {
    if (!S.reviewAt || Date.now()<S.reviewAt) return;
    S.reviewAt=0; var j=JOURNALS.find(function(j){return j.id===S.reviewJournal;})||JOURNALS[0]; S.lastJournal=j.id;
    if (Math.random()<j.prob) { S.papers++; S.published[j.id]=(S.published[j.id]||0)+1; earn(j.reward); S.reviewNotice=1; S.rejectStreak=0; note('event','a paper was accepted at '+j.en,'论文被 '+j.zh+' 接收了'); say('Paper accepted at '+j.en+'! 🎉','论文被 '+j.zh+' 接收了！🎉',4000); }
    else if (Math.random()<.4) { S.rejectStreak++; S.rejections=(S.rejections||0)+1; S.research=Math.max(S.research,30); S.reviewNotice=3; note('event','a paper got rejected by '+j.en,'论文被 '+j.zh+' 拒了'); say('Fine. Another journal it is.','没事儿，换一家',4000); }
    else { S.rejected++; S.rejectStreak++; S.research=Math.max(S.research,60); S.reviewNotice=2; note('event','reviewer 2 asked for revisions','审稿人二号要求返修'); say('Reviewer 2 wants revisions…','审稿人二号要求返修……',4000); }
    save();
  }
  var SHOP = [
    {id:3,kind:'outfit',price:30,en:'Lab coat',zh:'白大褂'},
    {id:4,kind:'outfit',price:35,en:'Pyjamas',zh:'星星睡衣'},
    {id:5,kind:'outfit',price:60,en:'Formal suit',zh:'正式西装'},
    {id:6,kind:'outfit',price:45,en:'Maid outfit',zh:'女仆装'},
    {id:7,kind:'outfit',price:35,en:'Christmas jumper',zh:'圣诞毛衣'},
    {id:9,kind:'outfit',price:30,en:'Grey hoodie',zh:'灰色卫衣'},
    {id:10,kind:'outfit',price:55,en:'Red puffer jacket',zh:'红色羽绒服'},
    {id:11,kind:'outfit',price:40,en:'Football shirt',zh:'足球衫'},
    {id:12,kind:'outfit',price:50,en:'Tang suit',zh:'唐装'},
    {id:13,kind:'outfit',price:35,en:'Yellow raincoat',zh:'黄色雨衣'},
    {id:'shelf',kind:'furniture',price:45,en:'Bookshelf',zh:'书架'},
    {id:'rug',kind:'furniture',price:35,en:'Rug',zh:'地毯'},
    {id:'hamster',kind:'furniture',price:80,en:'Hamster home',zh:'仓鼠小窝'}
  ];

  /* ------------------------------------------------------------------ life: personality, diary, shopping, friends, events
     He keeps living while nobody is playing: these numbers steer what he picks on his own,
     everything he does goes into a log, and every night the log becomes a diary entry. */
  var PERSONA = [['curious', 'Curiosity', '好奇心', 98], ['gadget', 'Gadget lust', '电子产品购买欲', 96], ['hands', 'Hands-on skills', '动手能力', 93],
    ['value', 'Bargain hunting', '性价比追求', 92], ['nostalgia', 'Nostalgia', '念旧程度', 88], ['social', 'Social needs', '社交需求', 82],
    ['night', 'Late-night research drive', '深夜科研动力', 90], ['day', 'Daytime research drive', '白天科研动力', 15],
    ['dishes', 'Dish-washing enthusiasm', '洗碗积极性', 8], ['coffee', 'Love of coffee', '咖啡喜爱程度', 0]];
  var P = {}; PERSONA.forEach(function (p) { P[p[0]] = p[3] / 100; });
  function chance(p) { return Math.random() < p; }
  function hm(t) { var d = new Date(t); return d.getHours() + ':' + ('0' + d.getMinutes()).slice(-2); }
  function hourAt(t) { return new Date(t).getHours(); }
  function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
  function enList(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }
  function uniq(a) { return a.filter(function (v, i) { return a.indexOf(v) === i; }); }

  // the log feeds the side panel and the diary
  var simNow = 0; // the clock while catching up on time away
  function nowT() { return simNow || Date.now(); }
  function note(k, en, zh, t, x) { S.log.push({ t: t || nowT(), k: k, en: en, zh: zh, x: x }); if (S.log.length > 700) S.log.splice(0, S.log.length - 700); }
  // per-day numbers for the diary: mood (averaged), coins spent, PhD progress
  function dayStat(t) {
    t = t || nowT(); var k = dayKey(t);
    if (S.today && S.today.day && dayTime(k) < dayTime(S.today.day)) return S.today;
    if (!S.today || S.today.day !== k) { if (S.today && S.today.day) finishDay(S.today); S.today = { day: k, spent: 0, phd: 0, mood: 0, n: 0, heated: false }; newDay(t); }
    return S.today;
  }
  function spend(n, t) { n = Math.max(0, Math.round(n)); if (!S.cheat) S.coins -= n; dayStat(t).spent += n; }
  function finishDay(td) {
    var d = compose(td.day, td);
    S.diaries[td.day] = { en: d.en, zh: d.zh, mood: td.n ? Math.round(td.mood / td.n) : Math.round(S.mood), spent: td.spent, phd: td.phd };
    var keys = Object.keys(S.diaries).sort(function (a, b) { return dayTime(b) - dayTime(a); });
    keys.slice(30).forEach(function (k) { delete S.diaries[k]; });
    S.noHeat = td.heated ? 0 : S.noHeat + 1;
    FRIENDS.forEach(function (f) { var o = friend(f[0]); if (Date.now() - o.last > 3 * DAY) o.close = Math.max(5, o.close - 2); });
  }
  function dayTime(k) { var p = k.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]).getTime(); }
  function newDay(t) {
    S.socialN = 0; S.evDone = [];
    S.sale = chance(0.45) ? { day: dayKey(t), shop: pick(['ebay', 'costco', 'ikea', 'bambu', 'halfords', 'arcteryx', 'taobao']) } : null;
  }

  /* ---- the diary: written from what actually happened that day */
  function compose(day, td) {
    var es = S.log.filter(function (e) { return dayKey(e.t) === day; }), zh = [], en = [];
    function of(k) { return es.filter(function (e) { return e.k === k; }); }
    var w = of('wake')[0];
    if (w) { var late = hourAt(w.t) >= 11; zh.push(late ? '今天睡到 ' + hm(w.t) + ' 才起来' : '今天 ' + hm(w.t) + ' 起床'); en.push(late ? 'Slept in until ' + hm(w.t) : 'Got up at ' + hm(w.t)); }
    var eat = of('eat');
    if (eat.length) { zh.push('吃了' + uniq(eat.map(function (e) { return e.zh; })).join('、')); en.push('ate ' + enList(uniq(eat.map(function (e) { return lc(e.en); })))); }
    var p1 = [zh.splice(0), en.splice(0)];
    if (of('refuse').length) { zh.push('外面天气不错，本来想去实验室，后来觉得白天这么好，搞什么科研'); en.push('the weather was nice, so I decided daylight is not for research'); }
    of('out').forEach(function (e) { zh.push(e.zh); en.push(e.en); });
    of('work').forEach(function (e) { zh.push(e.zh); en.push(e.en); });
    var buy = of('buy');
    if (buy.length) { var bz = uniq(buy.map(function (e) { return e.zh; })), be = uniq(buy.map(function (e) { return e.en; }));
      zh.push(bz.slice(0, 5).join('，') + (bz.length > 5 ? '，还有另外 ' + (bz.length - 5) + ' 样' : '')); en.push(enList(be.slice(0, 5).concat(be.length > 5 ? [(be.length - 5) + ' more things'] : []))); }
    var got = of('parcel');
    if (got.length) { zh.push('签收了' + uniq(got.map(function (e) { return e.zh; })).join('、')); en.push('signed for ' + enList(uniq(got.map(function (e) { return lc(e.en); })))); }
    var p2 = [zh.splice(0), en.splice(0)];
    var st = of('study'), fl = of('fail');
    if (st.length || fl.length) {
      var all = st.concat(fl), names = uniq(all.map(function (e) { var p = PROJECTS.find(function (x) { return x.id === e.x; }); return p ? [p.en, p.zh] : null; }).filter(Boolean).map(JSON.stringify)).map(JSON.parse);
      var night = all.some(function (e) { var hh = hourAt(e.t); return hh >= 18 || hh < 7; });
      zh.push((night ? '晚上' : '白天破例') + '搞了 ' + all.length + ' 次科研（' + names.map(function (n) { return n[1]; }).join('、') + '）' + (fl.length ? '，' + fl[fl.length - 1].zh.replace(/[。.！!]+$/, '') : '，还算顺利'));
      en.push((night ? 'at night I did ' : 'for once I worked in daylight: ') + all.length + ' research session' + (all.length > 1 ? 's' : '') + ' (' + names.map(function (n) { return n[0]; }).join(', ') + ')' + (fl.length ? '. ' + fl[fl.length - 1].en.replace(/[.!]+$/, '') : ', and it went fine'));
    }
    of('build').forEach(function (e) { zh.push(e.zh); en.push(e.en); });
    var fr = of('friend');
    if (fr.length) { zh.push(uniq(fr.map(function (e) { return e.zh; })).join('，')); en.push(enList(uniq(fr.map(function (e) { return e.en; })))); }
    if (of('hamster').length) { zh.push('顺便照顾了一下谷雨靠'); en.push('looked after Guyukao too'); }
    var evs = of('event'), ez = uniq(evs.map(function (e) { return e.zh; })), ee = uniq(evs.map(function (e) { return e.en; }));
    if (ez.length) { zh.push(ez.slice(0, 5).join('，')); en.push(ee.slice(0, 5).join('; ')); }
    var p3 = [zh.splice(0), en.splice(0)];
    var mood = td && td.n ? td.mood / td.n : S.mood, did = st.length + fl.length + of('build').length;
    var end = !did ? ['Overall not bad. Just nothing useful got done.', '今天总体来说还行，就是没干啥正事儿。'] : mood >= 70 ? ['A pretty good day.', '今天过得还挺充实。'] :
      mood < 40 ? ['Rough day. Early night.', '今天有点丧，早点睡吧。'] : ["Not finished. Tomorrow's problem.", '今天又没干完，明天再说。'];
    var paras = [p1, p2, p3].filter(function (p) { return p[0].length; });
    if (!paras.length) return { en: ['A quiet day. Nothing much happened.'], zh: ['安安静静的一天，没发生什么事。'] };
    return {
      zh: paras.map(function (p) { return p[0].join('，') + '。'; }).concat(end[1]),
      en: paras.map(function (p) { return cap(p[1].join('; ')) + '.'; }).concat(end[0])
    };
  }
  function diaryFor(day) {
    if (day === dayKey()) { var td = dayStat(), d = compose(day, td); return { en: d.en, zh: d.zh, mood: td.n ? Math.round(td.mood / td.n) : Math.round(S.mood), spent: td.spent, phd: td.phd, live: true }; }
    return S.diaries[day];
  }

  /* ---- friends: names only. What they are like is up to the real people, so the game invents nothing about them */
  var FRIENDS = [['mum', 'Mum', '妈'], ['hengheng', 'Hengheng', '恒恒'], ['mj', 'MJ', 'MJ'], ['milan', 'Milan', '米兰'], ['sloth', 'Sloth', '树懒'],
    ['wxf', 'Wang Xiaofeng', '王晓风'], ['laogu', 'Lao Gu', '老谷'], ['elephant', 'Elephant', '大象'], ['gaoqi', 'Liam', '李阿母'],
    ['happydog', 'Happy Dog', '快乐狗'], ['john', 'John', 'John'], ['xiaobo', 'Xiaobo', '小博'], ['brazil', 'Brazil Sis', '巴西姐'],
    ['dayong', 'Korean Dayong', '韩国大勇'], ['jinyu', 'Goldfish', '金鱼']];
  function friend(id) { if (!S.friends[id]) S.friends[id] = { close: 50, last: 0 }; return S.friends[id]; }
  function fname(id) { return FRIENDS.find(function (f) { return f[0] === id; }) || FRIENDS[0]; }
  function contact(id, kind, t, quiet) {
    t = t || Date.now(); var f = fname(id), o = friend(id), n = f[1], z = f[2], mins = 5 + Math.floor(Math.random() * 40), line;
    if ((kind === 'msg' || kind === 'in') && CHATS[id]) {
      if (quiet) { if (!live(id)) startChat(id, kind === 'in'); finishChat(id, t); return; }
      startChat(id, kind === 'in'); pump(id); S.socialN++;
      if (kind === 'in') { say("Well, if it isn't Mr Busy.", '哟，这不是大忙人吗'); toast('💬 ' + n + ' sent a message', '💬 ' + z + ' 发来了消息'); }
      return;
    }
    if (kind === 'msg') { o.close = Math.min(100, o.close + 4); S.mood = clamp(S.mood + 5); line = ['messaged ' + n, '给' + z + '发了消息']; }
    else if (kind === 'in') { o.close = Math.min(100, o.close + 3); S.mood = clamp(S.mood + 15); line = [n + ' messaged me', z + '发来了消息']; }
    else if (kind === 'call') { o.close = Math.min(100, o.close + 8); S.mood = clamp(S.mood + (id === 'mum' ? 20 : 10)); S.energy = clamp(S.energy - 3); line = ['had ' + an(mins + '-minute') + ' call with ' + n, '和' + z + '打了 ' + mins + ' 分钟电话']; }
    else { o.close = Math.min(100, o.close + 12); S.mood = clamp(S.mood + 15); S.hunger = clamp(S.hunger + 35); spend(15, t); S.lastOut = t; line = ['went out for dinner with ' + n, '和' + z + '出去吃了顿饭']; }
    o.last = t; S.socialN++;
    S.chat.unshift({ t: t, f: id, en: cap(line[0]), zh: line[1] }); S.chat = S.chat.slice(0, 80);
    note('friend', line[0], line[1], t, id);
    if (!quiet && kind === 'in') say("Well, if it isn't Mr Busy.", '哟，这不是大忙人吗');
  }

  /* ---- real chats on his phone, one script per friend, taken from actual conversations.
     [who, en, zh]: 'me' is Jelly (you press send), 'them' the friend, 'voice'/'sticker' are shown as such */
  var CHATS = {
    mum: [['me', "Eat less. You'll get diabetes when you're older.", '少吃点，老了容易得糖尿病'],
          ['them', "OK. I haven't been eating much lately. Look after yourself.", '好的，妈妈最近吃的不多，你照顾好自己'],
          ['me', 'OK, old lady.', '好的老太']],
    hengheng: [['them', 'Gege, how are you doing lately~', 'giegie最近如何呀～'], ['them', "How far's the research got~", '研究推进到什么进度了～'],
          ['me', 'What are your orders?', '什么指示'], ['me', 'Speak.', '说'],
          ['voice', '7″', '7″'], ['them', 'No orders, just checking in on you.', '有啥指示，就是单纯问问你关心一下。'],
          ['me', '😪', '😪'], ['me', 'The first step is done.', '目前第一步已经做出来了'], ['me', 'Back to it.', '接着干']],
    milan: [['me', "I'll be Reading this weekend, see ya next week then", '我这周末在雷丁，那下周见'],
          ['them', 'I got emergency todaz', '我今天有急事'], ['them', 'Im probably going to the coast saturday', '周六我大概要去海边'],
          ['me', 'emergency lift or u emergency', '是电梯急事还是你急事'],
          ['them', 'Im on emergency call outs so if lift break I have to go', '我今天值紧急出勤，电梯一坏我就得去'],
          ['me', 'yeah, I see', '懂了'], ['me', 'storm', '暴风雨'], ['me', 'are u home standby or somewhere', '你在家待命还是在外面'],
          ['them', 'Home', '在家'],
          ['me', 'gooda', '好嘞'], ['me', "hopefully it's ok tonight", '希望今晚别出事'],
          ['them', 'Will see 🤷‍♀️', '看情况吧 🤷‍♀️'], ['them', 'You leaving tomorrow or saturday?', '你明天走还是周六走'],
          ['me', 'saturday', '周六'], ['me', 'but I have a friend promotion event tomorrow night', '不过明晚有个朋友的升职聚会']],
    mj: [['them', 'Are you still driving people around?', '你还给人开车吗'], ['them', 'A rich lady needs a car.', '有个富婆要用车'],
          ['me', 'When and where?', '时间 地点'],
          ['sticker', 'a dancing kitten', '一只跳舞的小猫'], ['them', "She says it's a rental, not a chauffeur.", '她说租车不是包车'], ['them', 'Bristol to Manchester.', '布里斯托到曼城'],
          ['me', 'No way am I lending it to her.', '那不可能借她']],
    sloth: [['me', "I'm getting ready to change cars.", '我要准备换车了'], ['me', 'My Audi is properly leaking oil now.', '我的奥迪彻底漏油了'],
          ['voice', '5″', '5″'], ['them', "Changing cars again? What's up? The A4 isn't enough for you any more.", '你又要换车，怎么了？A4已经满足不了你了。'],
          ['me', "I'm going even cheaper. A Toyota Yaris.", '我要换更破的，丰田雅力士了'],
          ['voice', '11″', '11″'], ['them', "Sounds fine to me. I reckon you shouldn't be too flashy when you change cars. Something low-key like an RSQ8 will do. I reckon.", '我觉得没毛病，我觉得吧，咱换车不能换得太高调，换个低调一点的那个RSQ8就可以。我觉得。'],
          ['me', 'Sloth.', '树懒'], ['me', 'Lend me 692. When will you be paid back? In the future.', '借我692， 未来什么时候会还'],
          ['me', '[Screenshot of a fortune-teller chat]', '[算命聊天截图]'], ['me', "I can't afford my luck-changing ritual 😡", '我的转运没钱付了😡'],
          ['them', '[WeChat transfer · ¥700]', '[微信转账 · ¥700]'], ['me', '[Received ¥700]', '[已收款 ¥700]'],
          ['me', '[WeChat transfer · ¥710]', '[微信转账 · ¥710]'], ['me', '[Sticker: two grinning Shiba Inus]', '[表情包：两只咧嘴笑的柴犬]'],
          ['them', 'Why did you send extra?', '咋还多转'], ['them', '[Returned ¥710]', '[已退还 ¥710]'], ['them', 'Send it again.', '重新转'],
          ['me', '[WeChat transfer · ¥701 · accepted]', '[微信转账 · ¥701 · 已收款]'], ['me', '[Sticker: "Pay back what you borrow, and borrowing again is easy"]', '[表情包：有借有还，再借不难]']],
    wxf: [['me', "What's up?", '咋啦'], ['them', 'Just bothering you a bit.', '骚扰你一下'], ['them', "Don't be too sad.", '别太难过'],
          ['me', 'I was just missing you, actually.', '正好我还想你了'], ['them', '😁', '😁'],
          ['me', "Nothing to be sad about.", '没啥难过的'], ['me', 'She was 100. It was always going to happen.', '都100了，早晚的事儿'], ['me', "How've you been?", '你最近咋样'],
          ['them', 'When my grandma passed I was in London too.', '我奶奶走的时候我也在伦敦'], ['them', "I'm doing well lately.", '我最近挺好的'], ['them', 'Saved up a bit of money.', '攒了点钱']],
    laogu: [['them', 'Gege, how long does it usually take for the school to post it back?', '那哥哥一般学校寄回来得多久呢'],
          ['me', 'A month.', '一个月'],
          ['them', "I'm thinking of not having the school post it.", '我想要不让学校寄的了'], ['sticker', 'a meme', '表情包'], ['them', 'I want you to post it for me.', '要你帮我寄呢'],
          ['me', "Why don't I just scan it and send you the PDF?", '那我直接给你扫描完发过去电子版不就OK了'], ['me', 'Dummy.', '呆逼'],
          ['them', 'Fair point!', '有道理嗷'], ['them', "Then I'll email the school again to chase it.", '那我再给学校发个邮件催催看'], ['them', "If that doesn't work, it'll have to be the 16th.", '要是不行就只能16号了'],
          ['me', 'Mm.', '嗯、']],
    elephant: [['me', 'When do you expect to finish IELTS?', '你预计什么时候考完雅思'],
          ['them', 'My best guess is about 20 days from now.', '其实我最好的估计是20天后左右'], ['them', 'But… there are always surprises 😳', '但……总有意外😳'],
          ['me', 'Done any mock tests?', '做mock test了吗'],
          ['them', 'Yes.', '做了'], ['them', 'But my reading is pretty inconsistent.', '但阅读挺不稳定的'], ['them', 'Listening needs a bit more practice.', '听力还得再练习一段时间'],
          ['me', 'Go for it, babe.', '加油宝贝'], ['me', 'You can do it.', '你可以的'],
          ['them', 'Guaranteed 👌', '包的👌'], ['them', 'Love you, mwah 😘', '爱你么么😘'],
          ['me', "Once IELTS is done you're free.", '考完雅思就解放了'], ['me', 'You survived the gaokao, after all.', '连高考都挺过来了'],
          ['sticker', 'a grinning cat', '一只咧嘴笑的猫'],
          ['me', 'Your orders?', '什么指示'], ['me', 'Boss.', '领导'],
          ['them', 'Babe.', '宝宝'],
          ['me', "I'm here~", '我在~'],
          ['them', 'The school sent me an offer!', '学校给我发offer了'],
          ['me', 'Yay!', '好耶！'],
          ['them', "Mm, I'm paying the deposit tomorrow.", '嗯呢 我准备明天就去交留位费'],
          ['me', 'My Elephant has made it!', '我的大象出息了！'],
          ['them', "I'll still wait and see on the other school.", '然后另一所我也先等等看'],
          ['me', 'yeahhh', 'yeahhh'],
          ['them', "Here it'd be Elevator Engineering.", '这边的话就读电梯工程'],
          ['me', "What're the prospects like?", '这个前景怎么样啊'],
          ['them', 'Lifts and escalators. Every building needs them.', '电梯和扶梯，哪栋楼都离不开'],
          ['them', 'And it fits my undergrad and what I want to do.', '对我未来和本科专业一致'],
          ['them', 'I think it is pretty good.', '我觉得不错吧'],
          ['me', 'Yay, gogogo', '好耶 gogogo'],
          ['them', 'Mm.', '嗯呢'], ['them', 'I was about to sleep.', '本来想睡了'],
          ['me', 'Really nice, Elephant.', '真不错大象'],
          ['them', "Now I can't sleep.", '有点睡不着'],
          ['me', 'Congratulations!', '祝贺你！'],
          ['me', 'How many years is it?', '读几年啊'],
          ['them', '1.5', '1.5'], ['them', 'Love you.', '爱你'],
          ['me', 'Good.', '好啊'],
          ['sticker', 'a white puppy winking with a heart', '一只比心眨眼的小白狗'],
          ['me', "It's a lot of pressure there, don't wear yourself out.", '那边压力大，你别太累'],
          ['them', 'Mm.', '嗯呢'],
          ['them', 'Yeah.', '是啊'], ['them', 'I feel so much lighter.', '感觉一下轻松了不少'],
          ['sticker', 'the grinning cat, three times', '咧嘴笑的猫 ×3'],
          ['me', 'Any official notice?', '有通知吗'],
          ['them', '[Photo of the offer letter]', '[offer 截图]'],
          ['me', "That's great.", '那还好'],
          ['them', 'They gave me a conditional offer two days ago.', '学校两天前给我下了一个有条件的'],
          ['them', 'I was going to prepare for an interview tonight.', '本来我今晚准备面试呢'],
          ['them', 'Then this offer just turned up.', '这个offer就来了'],
          ['them', "I didn't really like that other course anyway.", '正好那个专业我还不太喜欢'],
          ['them', 'It was a bit of a mixed bag.', '我觉得一般 太杂了'],
          ['me', 'Are you happy with this one now?', '现在这个你还满意吗'],
          ['them', 'Yep.', '是呢'],
          ['me', 'Amazing, babe.', '太棒了宝宝'],
          ['them', 'Hahahaha', '哈哈哈哈哈'],
          ['me', 'When do you start?', '何时报到'],
          ['them', 'Next autumn.', '明年秋天'],
          ['me', "That's still a year away.", '还有一年呢'],
          ['them', 'Mm.', '嗯呢'],
          ['them', "I've a few things on until the end of the year, then nothing at all in the first half of next year.", '我到年底还有点事 明年上半年应该一点事都没有了'],
          ['them', "I'll come and play with you then.", '到时候我找你玩去'],
          ['me', 'You are welcome any time!', '欢迎光临！'], ['me', "What's on at the end of the year?", '年底有啥事儿啊'], ['me', 'Anything else to prepare?', '还有其他要准备吗'],
          ['them', 'My agent set me up with a research project to make me more competitive.', '中介给我搞了一个增加竞争力的科研'],
          ['them', "I've only just started. About a month to go.", '我刚开始做 还得一个月吧']],
    gaoqi: [['me', 'How many figures should my paper have, roughly?', '我的文章大概几张图片比较好啊'],
          ['them', 'Look at other papers from your field in that journal and see how many figures and tables they use.', '参考你们这个领域在这个期刊上面其他的文章，看他们大概用了多少图和表'],
          ['them', "How many subfigures in each big figure? Don't just count the big ones, count the subfigures too.", '每个大图里面有多少个子图？不要只看大图，还要看大图里面有多少子图'],
          ['them', 'And how are you telling the whole story? Which results prove it?', '以及你们的整一个故事要怎么讲？用什么结果去证明你们的故事'],
          ['me', 'Oh yeah.', '噢耶'], ['me', 'My mum clogged the toilet this afternoon.', '我妈妈下午把厕所拉堵了'], ['me', 'I finally unblocked it.', '我终于通下去了']],
    jinyu: [['them', "Going over to John's today?", '今天去john那边吗'],
          ['me', 'Not going today.', '我今天不去诶'],
          ['them', 'oka', 'oka'], ['them', 'Righto.', '好嘞'],
          ['me', 'Goldfish.', '金鱼'], ['me', "I'll come pick you up today~", '偶今日去接你哦'],
          ['them', 'Yay.', '诶'],
          ['me', '[Sticker: a blown kiss 😘]', '[表情包：飞吻 😘]'],
          ['them', 'Okie.', '好滴'], ['them', '2 o\'clock?', '2 点?'],
          ['me', 'Roughly.', '大差不差'],
          ['them', 'Come and get me soon.', '快来找我吧'], ['them', "I'm going stir-crazy at home.", '家里快待无聊了'],
          ['me', 'Righto.', '好嘞'],
          ['me', 'Leaving now.', '我准备现在走'], ['me', 'Had lunch?', '你吃午饭没'], ['me', "We're going to John's for fried dumplings,", '去John家吃煎饺'], ['me', 'then grocery shopping.', '然后去采购'], ['me', 'Endorphins!', '内啡肽'], ['me', 'Endorphins!', '内啡肽'],
          ['them', 'ok', 'ok'], ['them', 'No lunch yet.', '没吃午饭'],
          ['me', 'Come downstairs.', '准备下楼'], ['me', "We're here.", '我们过来了'],
          ['them', 'ok', 'ok']],
    dayong: [['them', 'You can go with your mon', '你可以和你妈一起去'], ['them', 'Mom', '妈'],
          ['me', 'this is ai', '这是 AI'], ['me', 'if u go there, u know they are fucking lie', '你去了就知道，他们全是在扯淡'],
          ['them', 'What really', '真的假的'], ['them', 'Yurui me and his roommate was about to go there this Saturday', '我和雨瑞还有他室友这周六本来就要去'],
          ['me', 'ok', 'ok'], ['me', 'we can go', '我们可以去'], ['me', 'add me and mum', '加上我和我妈'],
          ['them', 'Good good we can celebrate', '好好好，可以一起庆祝'], ['them', 'I want to say hello to your mon', '我想跟你妈打个招呼']],
    happydog: [['them', "Hahaha, I was thinking a few days ago,", '哈哈哈我前几天还在想'], ['them', "how come you didn't remember my birthday? Isn't that calendar of yours", '我过生日你怎么不记得，你那个日历不是应该'],
          ['them', "supposed to have all your friends' birthdays?", '朋友生日都会记在上面'], ['them', 'I wanted to ask you,', '还想问你来着'], ['them', 'then it felt a bit embarrassing, so I never did.', '后来想想有点丢脸，没好意思开口问你'],
          ['me', 'Hehe.', '嘿嘿'], ['me', "I've been way too busy.", '最近太忙了'],
          ['them', "Didn't your phone remind you?", '你手机没有提示吗'],
          ['me', 'No.', '没有'],
          ['them', 'Busy bringing your hamster back to life, right?', '忙着复活仓鼠是吧'],
          ['me', 'Only my computer has it.', '只有电脑有']],
    john: [['me', "What's for dinner?", '晚上吃什么'],
          ['them', 'Just something simple tonight.', '晚上随便吃点'], ['sticker', '"Huh?"', '咋'], ['them', 'You coming?', '你要来?'],
          ['me', "If it's just something simple, I'll skip it.", '随便吃点就不去了'], ['me', "I'll park outside yours and go get Gurt Wings.", '我把车停你家楼下去买gurt wing'],
          ['them', '?', '?'], ['them', 'Just come.', '你来吧'], ['them', 'Three dishes.', '三个菜'], ['them', 'Or was it four.', '还是四个菜来着'],
          ['them', 'Are you coming tomorrow?', '你明天来吗'],
          ['me', 'Coming.', '来'], ['me', 'Not coming.', '不来'], ['me', 'Not going to yours.', '不去你家'], ['me', 'Any orders for me?', '你有什么指示'], ['me', "It's cold.", '天冷了'], ['me', "Don't feel like moving.", '不爱动了'],
          ['them', "Can't you show a lonely old man some love?", '你不能关爱一下空巢老人吗'], ['sticker', 'a yellow chick, "trampled by life"', '小黄鸡，“被生活随意践踏”'],
          ['me', "Where's your other half?", '你对象呢'],
          ['them', 'Also a lonely old man.', '也是空巢老人'],
          ['me', '?', '？'],
          ['me', 'Have you two finished dinner?', '你们吃完饭了？'], ['me', 'My supervisor is chasing my memo.', '我导催memo了']],
    xiaobo: [['them', "I won't be home until at least half nine.", '我应该至少九点半以后才会回家'],
          ['me', "I'll head over about then too.", '我也差不多那个时候去'],
          ['them', 'Are you coming by bus?', '你坐公交来吗'],
          ['me', 'Yep.', '嗯呢'], ['me', "I'll drive to UWE, then take the bus.", '我把车开到uwe，然后坐公交去'], ['me', 'Then go straight back to UWE for work tomorrow,', '然后明天直接回uwe上班'], ['me', 'and drive home.', '再开车回家'],
          ['them', 'OK.', '行'],
          ['me', 'Tell me when you finish work.', '你快下班了告诉我'], ['me', "I'm on standby at home.", '我在家待命呢'],
          ['them', 'Just finished.', '刚结束'], ['them', "Oh, by the way, I've had a bit of flu for over a week.", '对了我最近一周多都有点流感'],
          ['me', "Don't care.", '无所谓'],
          ['me', 'Xiaobo, did you get the email?', '小博， 你收到邮件了吗'],
          ['them', 'No.', '没'], ['them', 'What is it?', '啥东西'],
          ['me', 'Costco.', 'costco'], ['me', 'I want to book a tyre change.', '我要预约换轮胎'],
          ['them', 'No email here.', '没有邮件呢']]
  };
  // friends who live far away: no dinners
  var FAR = { mum: ['In China', '在国内'], laogu: ['In Shenzhen', '在深圳'], elephant: ['In China', '在中国'] };
  function thread(id) { if (!S.threads[id]) S.threads[id] = { p: -1, log: [], wait: 0 }; return S.threads[id]; }
  function live(id) { var th = thread(id); return CHATS[id] && th.p >= 0 && th.p < CHATS[id].length; }
  function myTurn(id) { return live(id) && CHATS[id][thread(id).p][0] === 'me'; }
  function pushLine(id, line, t) { var th = thread(id); th.log.push([line[0], line[1], line[2], t || nowT()]); if (th.log.length > 60) th.log.splice(0, th.log.length - 60); }
  // start a conversation; if Jelly starts it but the script opens with them, he says hi first
  function startChat(id, incoming) {
    var th = thread(id), sc = CHATS[id]; if (!sc) return false;
    if (live(id)) return true;
    th.p = 0; th.wait = 0;
    if (sc[0][0] !== 'me' && !incoming) pushLine(id, ['me', 'You there?', '在吗'], nowT());
    return true;
  }
  function endChat(id, t) {
    var th = thread(id); th.p = -1;
    var f = fname(id), o = friend(id); o.close = Math.min(100, o.close + 6); o.last = t || nowT(); S.mood = clamp(S.mood + 8);
    S.chat.unshift({ t: o.last, f: id, en: 'Chatted with ' + f[1], zh: '和' + f[2] + '聊了几句' }); S.chat = S.chat.slice(0, 80);
    note('friend', 'chatted with ' + f[1], '和' + f[2] + '聊了几句', o.last, id);
  }
  // play the rest of a conversation at once (he does it himself while you are away)
  function finishChat(id, t) {
    var th = thread(id), sc = CHATS[id], tt = t || nowT();
    while (th.p >= 0 && th.p < sc.length) { pushLine(id, sc[th.p], tt); th.p++; tt += 40e3; }
    endChat(id, t);
  }
  // their lines arrive one by one, like someone typing; Jelly's lines wait for you to press send
  var pumpT = {}, typingNow = {};
  function pump(id) {
    if (pumpT[id] || !live(id) || myTurn(id)) { refreshChat(id); return; }
    var line = CHATS[id][thread(id).p], ms = line[0] === 'voice' || line[0] === 'sticker' ? 900 : 700 + Math.min(2200, line[2].length * 90);
    typingNow[id] = true; refreshChat(id);
    pumpT[id] = setTimeout(function () {
      pumpT[id] = 0; typingNow[id] = false;
      var th = thread(id); if (!live(id)) return;
      pushLine(id, CHATS[id][th.p]); th.p++;
      if (th.p >= CHATS[id].length) endChat(id); else if (myTurn(id)) th.wait = Date.now();
      save(); render(); pump(id);
    }, ms);
  }
  function sendNext(id) {
    if (!myTurn(id)) return;
    var th = thread(id); pushLine(id, CHATS[id][th.p]); th.p++;
    if (th.p >= CHATS[id].length) endChat(id); else if (myTurn(id)) th.wait = Date.now();
    pump(id);
  }
  function refreshChat(id) { if (!menu.hidden && curMenu === chatFn(id)) chatFn(id)(); }
  var CHAT_FNS = {};
  function chatFn(id) { return CHAT_FNS[id] || (CHAT_FNS[id] = function () { chatMenu(id); }); }
  function msgHtml(l) {
    var c = l[0] === 'me' ? 'me' : 'them', body = l[0] === 'voice' ? '🔊 ' + l[1] : l[0] === 'sticker' ? '<i>[' + L('Sticker: ' + l[1], '表情包：' + l[2]) + ']</i>' : L(l[1], l[2]);
    return '<span class="pj-msg ' + c + '">' + body + '</span>';
  }
  function chatMenu(id) {
    var f = fname(id), th = thread(id), next = myTurn(id) ? CHATS[id][th.p] : null, back = CHAT_BACK[id] || null;
    var log = th.log.slice(-24).map(msgHtml).join('') + (typingNow[id] ? '<span class="pj-msg them typing">' + L('typing…', '对方正在输入…') + '</span>' : '');
    var items = next ? [{ icon: '📤', en: next[1], zh: next[2], sub: ['Send', '发送'], on: true, act: function () { sendNext(id); } }]
      : live(id) ? [{ icon: '⏳', en: 'Waiting for a reply…', zh: '等对方回复…', dim: true }]
      : [{ icon: '💬', en: 'Start a chat', zh: '发起聊天', act: function () { startChat(id); pump(id); } }];
    showMenu({ fn: chatFn(id), back: back, icon: '💬', en: f[1], zh: f[2], cls: 'chat', cols: 1, items: items,
      info: ['<span class="pj-chatbox">' + (log || '<span class="pj-chatempty">' + L('No messages yet.', '还没有聊天记录。') + '</span>') + '</span>'] });
    var box = menu.querySelector('.pj-chatbox'); if (box) box.scrollTop = box.scrollHeight;
  }
  var CHAT_BACK = {};
  function openChat(id, back) { CHAT_BACK[id] = back; if (!live(id)) startChat(id); pump(id); chatFn(id)(); }
  function chatWaiting() { return Object.keys(CHATS).some(function (id) { return myTurn(id); }); }

  function lonelyFriend() { return FRIENDS.slice().sort(function (a, b) { return friend(a[0]).last - friend(b[0]).last; })[0][0]; }

  /* ---- shopping: eight shops on his computer and phone, parcels arrive in real time */
  var SHOPS = [
    { id: 'ebay', icon: '🛒', en: 'eBay', zh: 'eBay', post: true, eta: [20, 60], about: ['Second-hand gadgets and odd things', '二手电子产品和稀奇古怪的东西'] },
    { id: 'costco', icon: '🏬', en: 'Costco', zh: 'Costco', eta: [10, 30], about: ['Soy milk, beef, cake, supplies', '豆奶、牛肉、蛋糕、生活用品'] },
    { id: 'ikea', icon: '🪑', en: 'IKEA', zh: '宜家', eta: [20, 50], about: ['Furniture, boxes, lamps', '家具、收纳盒、台灯'] },
    { id: 'bambu', icon: '🧵', en: 'Bambu Lab', zh: 'Bambu Lab', post: true, eta: [20, 60], about: ['Filament and printer parts', '耗材、打印机配件'] },
    { id: 'halfords', icon: '🔧', en: 'Halfords', zh: 'Halfords', eta: [10, 30], about: ['Oil, wipers, air fresheners', '机油、雨刷、汽车香薰'] },
    { id: 'arcteryx', icon: '🧥', en: "Arc'teryx", zh: '始祖鸟', post: true, eta: [20, 60], about: ['Shell jackets and backpacks', '冲锋衣、背包'] },
    { id: 'taobao', icon: '🧧', en: 'Taobao', zh: '淘宝', post: true, eta: [120, 240], about: ['Cheap components, slow shipping', '便宜的电子元件，发货慢'] },
    { id: 'dealer', icon: '🚘', en: 'Car dealer', zh: '汽车经销商', eta: [5, 15], about: ['New and used cars', '新车、二手车'] }
  ];
  function shopOf(id) { return SHOPS.find(function (s) { return s.id === id; }); }
  // [shop, id, kind, en, zh, price, icon]
  var ITEMS = [
    ['costco', 'beef', 'pantry', 'Beef (3 meals)', '牛肉（3 顿）', 18, '🥩'], ['costco', 'soybox', 'soy', 'A box of soy milk', '一箱豆奶', 8, '🥛'],
    ['costco', 'cake', 'cake', 'Costco cake', 'Costco 大蛋糕', 12, '🍰'], ['costco', 'supplies', 'supplies', 'Household supplies', '生活用品', 10, '🧻'],
    ['costco', 'dishwasher', 'furn', 'Dishwasher', '洗碗机', 150, '🫧'],
    ['ikea', 'shelf', 'furn', 'Bookshelf', '书架', 45, '📚'], ['ikea', 'rug', 'furn', 'Rug', '地毯', 35, '🧶'], ['ikea', 'box', 'furn', 'Storage boxes', '收纳盒', 15, '📦'], ['ikea', 'desklamp', 'furn', 'Desk lamp', '台灯', 20, '🪔'],
    ['bambu', 'filament', 'filament', 'PLA filament (6 prints)', 'PLA 耗材（6 次）', 12, '🧵'], ['bambu', 'nozzle', 'nozzle', 'Hardened nozzle', '硬化钢喷嘴', 15, '🔩'],
    ['halfords', 'oil', 'oil', 'Engine oil', '机油', 15, '🛢️'], ['halfords', 'wipers', 'wipers', 'Wiper blades', '雨刷', 12, '🌧️'], ['halfords', 'fresh', 'fresh', 'Car air freshener', '汽车香薰', 6, '🌸'],
    ['arcteryx', 8, 'outfit', "Arc'teryx shell", '始祖鸟冲锋衣', 90, '🧥'], ['arcteryx', 'backpack', 'extra', "Arc'teryx backpack", '始祖鸟背包', 55, '🎒'],
    ['taobao', 'parts', 'parts', 'Component pack (6)', '电子元件包（6 个）', 6, '🔌'], ['taobao', 'espscreen', 'gadget', 'ESP32 screen', 'ESP32 屏幕', 9, '🖥️'],
    ['dealer', 'audi', 'car', 'Used Audi A4', '二手奥迪 A4', 400, '🚘'], ['dealer', 'look', 'look', 'Just looking', '进去看看', 0, '👀']
  ].map(function (a) { return { shop: a[0], id: a[1], kind: a[2], en: a[3], zh: a[4], price: a[5], icon: a[6] }; });
  function lc(n) { return /^(Costco|Kindle|Discman|Walkman|Garmin|Flipper|Raspberry|Game|MiniDisc|Arc'teryx|ESP32|PLA|PS5|iPod|ThinkPad)\b/.test(n) || !/^[A-Z][a-z]/.test(n) ? n : n.charAt(0).toLowerCase() + n.slice(1); }
  function an(n) { return (/^[aeiouAEIOU8]|^1[18]\b|^11-|^18-/.test(n) ? 'an ' : 'a ') + n; }
  function zhName(n) { return /^[\x00-\x7f]/.test(n) ? ' ' + n + ' ' : n; }
  function onSale(shop) { return S.sale && S.sale.day === dayKey() && S.sale.shop === shop; }
  function priceOf(shop, base) { return onSale(shop) ? Math.round(base * 0.7) : base; }
  function pending(it) { return S.parcels.some(function (p) { return p.kind === it.kind && p.id === it.id; }); }
  function owns(it) {
    if (it.kind === 'furn') return S.furniture.includes(it.id);
    if (it.kind === 'outfit') return S.owned.includes(it.id);
    if (it.kind === 'extra') return S.extras.includes(it.id);
    if (it.kind === 'gadget') return S.collections.includes(it.id);
    if (it.kind === 'car') return S.car === 'audi';
    if (it.kind === 'nozzle') return S.nozzle;
    if (it.kind === 'wipers') return S.wipers > 0;
    if (it.kind === 'fresh') return S.freshUntil > Date.now();
    return false;
  }
  function unique(it) { return ['furn', 'outfit', 'extra', 'gadget', 'car', 'nozzle', 'wipers', 'fresh'].indexOf(it.kind) >= 0; }
  function gadgetItem(id, price) { var c = COLLECT.find(function (x) { return x[0] === id; }); return { shop: 'ebay', id: id, kind: 'gadget', en: c[1], zh: c[2], price: price, icon: GADGET_ICON[id] || '📦' }; }
  function ebay() {
    if (S.ebayDay !== dayKey()) {
      S.ebayDay = dayKey();
      var pool = COLLECT.filter(function (c) { return c[0] !== 'espscreen' && !S.collections.includes(c[0]); });
      S.ebay = [];
      while (pool.length && S.ebay.length < 4) { var c = pool.splice(Math.floor(Math.random() * pool.length), 1)[0]; S.ebay.push({ id: c[0], price: Math.round(c[3] * (0.6 + Math.random() * 0.25)), haggled: false }); }
    }
    return S.ebay.filter(function (l) { return !S.collections.includes(l.id) && !pending({ kind: 'gadget', id: l.id }); });
  }
  function buy(it, price, t, quiet, how) {
    t = t || Date.now(); var sh = shopOf(it.shop);
    if (t < S.netDownUntil) { if (!quiet) say("No internet. What's even the point?", '没网我还活啥'); return false; }
    if (unique(it) && (owns(it) || pending(it))) return false;
    if (S.coins < price) { if (!quiet) say("Looking is free.", '看看又不花钱'); note('event', 'window-shopped at ' + sh.en, '在' + zhName(sh.zh) + '上逛了逛，没钱', t); return false; }
    if (it.kind === 'look') { S.mood = clamp(S.mood + 5); S.lastOut = t; note('out', 'popped into the car dealer, just looking', '去 4S 店看了看，不买', t); if (!quiet) say('Just looking. Not buying.', '进去看看，不买'); return true; }
    spend(price, t);
    var due = t + (sh.eta[0] + Math.random() * (sh.eta[1] - sh.eta[0])) * 60000;
    S.parcels.push({ kind: it.kind, id: it.id, en: it.en, zh: it.zh, icon: it.icon, due: due, post: !!sh.post, shop: it.shop });
    if (it.shop === 'costco') S.costco++;
    if (it.kind === 'gadget') S.gadgetBuys++;
    note('buy', 'bought ' + lc(it.en) + ' from ' + sh.en, '在' + zhName(sh.zh) + '买了' + it.zh, t);
    if (quiet) return true;
    var sale = onSale(it.shop) || how === 'haggle';
    if (how === 'haggle') say('Heh, saved some money.', '嘿嘿，省钱了');
    else if (it.id === 'espscreen') say('Bought it. No idea what for yet.', '买是买了，还没想好干啥');
    else if (sale) say("At this price it'd be rude not to.", '这不买都对不起自己');
    else if (it.kind === 'gadget') say('This will definitely be useful someday.', '这个以后肯定能用上');
    else if (price >= 10 && chance(0.4)) {
      say('Oh no, paid full price.', '完了，买贵了');
      if (chance(0.5)) S.priceDrops.push({ at: t + (18 + Math.random() * 10) * HOUR, en: it.en, zh: it.zh });
    } else toast('Ordered: ' + it.en, '已下单：' + it.zh);
    return true;
  }
  function receive(p, t) {
    if (p.kind === 'gadget') { if (!S.collections.includes(p.id)) S.collections.push(p.id); }
    else if (p.kind === 'furn') { if (!S.furniture.includes(p.id)) S.furniture.push(p.id); }
    else if (p.kind === 'outfit') { if (!S.owned.includes(p.id)) S.owned.push(p.id); }
    else if (p.kind === 'extra') { if (!S.extras.includes(p.id)) S.extras.push(p.id); }
    else if (p.kind === 'pantry') S.pantry.beef = (S.pantry.beef || 0) + 3;
    else if (p.kind === 'soy') S.pantry.soy = (S.pantry.soy || 0) + 6;
    else if (p.kind === 'cake') S.pantry.cake = (S.pantry.cake || 0) + 4;
    else if (p.kind === 'supplies') { S.clean = 100; }
    else if (p.kind === 'filament') S.filament += 6;
    else if (p.kind === 'nozzle') S.nozzle = true;
    else if (p.kind === 'oil') S.oil++;
    else if (p.kind === 'fresh') S.freshUntil = t + 14 * DAY;
    else if (p.kind === 'wipers') S.wipers = 25;
    else if (p.kind === 'parts') S.parts += 6;
    else if (p.kind === 'car') S.car = 'audi';
  }
  function deliver(t, quiet) {
    S.parcels.slice().forEach(function (p) {
      if (t < p.due) return;
      if (p.post && !p.delayed && chance(0.18)) {
        p.delayed = true; p.due = t + (60 + Math.random() * 120) * 60000; S.rmDelays++;
        note('event', 'Royal Mail delayed my ' + p.en, 'Royal Mail 把我的' + p.zh + '延误了', t);
        if (!quiet && !S.asleep) say('Royal Mail, are you even trying?', 'Royal Mail你到底行不行');
        return;
      }
      S.parcels.splice(S.parcels.indexOf(p), 1); receive(p, t); S.mood = clamp(S.mood + 15);
      note('parcel', p.en, p.zh, t);
      if (!quiet && !S.asleep) { var l = pick([['My baby has arrived!', '我的宝贝儿到了'], ['Best moment of the day.', '今天最快乐的时候']]); say(l[0], l[1]); toast('📦 ' + p.en + ' · mood +15', '📦 ' + p.zh + ' · 心情 +15'); }
    });
    S.priceDrops = S.priceDrops.filter(function (d) {
      if (t < d.at) return true;
      S.mood = clamp(S.mood - 5); S.overpaid++;
      note('event', 'the ' + d.en + ' I just bought went on sale', '昨天买的' + d.zh + '今天降价了', t);
      if (!quiet && !S.asleep) say("F**k. It's cheaper today.", '我操了');
      return false;
    });
  }
  // what he buys on his own: a bit of value hunting, a lot of gadget lust
  function autoShop(t) {
    if (S.parts < 2 && S.coins >= 6) return buy(ITEMS.find(function (i) { return i.id === 'parts'; }), priceOf('taobao', 6), t, true);
    if (S.filament <= 0 && S.collections.includes('printer')) return buy(ITEMS.find(function (i) { return i.id === 'filament'; }), priceOf('bambu', 12), t, true);
    if (!(S.pantry.beef > 0) && chance(0.5)) return buy(ITEMS[0], priceOf('costco', 18), t, true);
    var list = ebay().filter(function (l) { return l.price <= S.coins - 40; });
    if (list.length && chance(P.gadget)) { var l = pick(list); return buy(gadgetItem(l.id, l.price), l.price, t, true); }
    return false;
  }

  /* ---- the workshop: electronics projects out of cheap parts */
  var BUILDS = [['clock', 'E-ink clock', '墨水屏时钟', 2, '🕰️'], ['weather', 'Weather station', '气象站', 3, '🌦️'], ['ledstrip', 'LED strip controller', '灯带控制器', 2, '🌈'],
    ['feeder', 'Hamster feeder', '仓鼠自动喂食器', 3, '🐹'], ['waterer', 'Plant waterer', '自动浇花器', 2, '🌱'], ['doorbell', 'Parcel doorbell', '快递门铃', 2, '🔔'],
    ['carmon', 'Car battery monitor', '汽车电瓶监测', 2, '🔋'], ['deskbot', 'Desk robot', '桌面小机器人', 4, '🤖']];
  function build(b, t, quiet) {
    t = t || Date.now();
    if (S.parts < b[3]) { if (!quiet) say('Out of parts. Taobao time.', '元件不够了，得上淘宝进货'); return false; }
    S.parts -= b[3]; S.energy = clamp(S.energy - 8); S.hunger = clamp(S.hunger - 3);
    var ok = chance(0.7 + 0.1 * P.hands), again = S.builds.includes(b[0]);
    if (ok) {
      if (!again) S.builds.push(b[0]); S.buildCount++; S.mood = clamp(S.mood + 10);
      note('build', 'built ' + an(lc(b[1])) + (again ? ' (v2)' : '') + ' at the workbench', '在工作台做了一个' + b[2] + (again ? '（v2）' : ''), t);
    } else { S.mood = clamp(S.mood - 4); note('build', 'tried to build ' + an(lc(b[1])) + ', it died', '想做个' + b[2] + '，结果没成', t); }
    if (!quiet) {
      S.scene = 'workshop'; start('study', 2600);
      var l = ok ? pick([['Such a tiny thing can do so much.', '这么小个东西能干这么多事儿'], ['Never do manually what can be automated.', '能自动的事情绝对不手动']]) : ['It was working a minute ago!', '不是，刚才还好使呢'];
      say(l[0], l[1]); toast(ok ? '🔧 ' + b[1] + ' done' : '💥 ' + b[1] + ' failed', ok ? '🔧 ' + b[2] + ' 做好了' : '💥 ' + b[2] + ' 失败了');
    }
    return ok;
  }
  function haOn() { return S.devices.includes('ha') && !S.haDown; }
  // Home Assistant automations, checked every ten minutes
  function automations(t, quiet) {
    var awake = !S.asleep;
    if (haOn()) {
      if (S.autos.heat && S.devices.includes('heater')) {
        if (awake && !S.heater && S.temperature < 17 && S.coins > 10) { S.heater = true; note('auto', 'HA switched the heater on', 'HA 自动开了暖气', t); if (!quiet) toast('🤖 HA: heater on', '🤖 HA：暖气开了'); }
        else if (S.heater && (S.asleep || S.temperature >= 21.5)) { S.heater = false; note('auto', 'HA switched the heater off', 'HA 自动关了暖气', t); }
      }
      if (S.autos.sleep && S.asleep) { S.lamp = 0; S.plugOn = false; }
    }
    if (S.builds.includes('feeder') && S.autos.feeder && S.furniture.includes('hamster') && S.hamsterFood < 40) { S.hamsterFood = 100; note('auto', 'the feeder fed Guyukao', '自动喂食器喂了谷雨靠', t); }
    if (S.builds.includes('waterer') && S.autos.water && S.plantDay !== dayKey(t) && hourAt(t) >= 8) { S.plantDay = dayKey(t); note('auto', 'the waterer watered the plant', '自动浇花器浇了花', t); }
  }

  /* ---- life events: one in a while, a few a day at most */
  var CNY = { 2026: '2-17', 2027: '2-6', 2028: '1-26', 2029: '2-13', 2030: '2-3', 2031: '1-23', 2032: '2-11' };
  function awakeOnly() { return !S.asleep; }
  // which festival is on right now: decorations go up by themselves
  function holiday(t) {
    var d = t ? new Date(t) : new Date(), m = d.getMonth(), dd = d.getDate(), y = d.getFullYear(), c = CNY[y];
    if (c) { var cp = c.split('-'), cd = new Date(y, +cp[0] - 1, +cp[1]), diff = (d - cd) / DAY; if (diff > -2 && diff < 6) return 'cny'; }
    if (m === 11 && dd <= 26) return 'xmas';
    if (m === 10 && dd >= 4 && dd <= 6) return 'bonfire';
    return '';
  }
  var EVENTS = [
    { id: 'idea', when: function (t) { var h = hourAt(t); return !S.asleep && h >= 1 && h < 4; }, say: ['Wait. I think I just figured it out.', '等会儿，我好像想明白了'],
      fx: function (t) { S.research = clamp(S.research + 5); S.phd = Math.min(99, S.phd + 5); dayStat(t).phd += 5; return ['had a sudden idea at 2am (+5 research)', '凌晨突然来了科研灵感（科研 +5）']; } },
    { id: 'msg', when: awakeOnly, fx: function (t, quiet) { var f = pick(FRIENDS.slice(1))[0]; contact(f, 'in', t, quiet || S.asleep); return null; }, say: ["Well, if it isn't Mr Busy.", '哟，这不是大忙人吗'] },
    { id: 'family', when: function (t) { var h = hourAt(t); return !S.asleep && h >= 8 && h < 23; }, say: ["As long as everyone at home is fine.", '家里都挺好的就行'],
      fx: function (t) { contact('mum', 'call', t, true); return null; } },
    { id: 'deal', when: function () { return true; }, say: ['Ooh, this price is interesting.', '这价格有点意思啊'],
      fx: function (t, quiet) { S.sale = { day: dayKey(t), shop: 'ebay' }; if (S.autoLife && S.coins >= 60 && chance(P.gadget * 0.6)) autoShop(t); return ['spotted a gadget sale on eBay', '发现 eBay 上电子产品打折']; } },
    { id: 'sunny', when: function (t) { var h = hourAt(t); return !S.asleep && h >= 9 && h < 16; }, say: ['Stop working. Go play.', '别干活了，出去玩'],
      fx: function (t) { S.weather = 'clear'; S.weatherDay = dayKey(t); S.sunnyUntil = t + 6 * HOUR; return ['the UK suddenly turned sunny', '英国突然放晴了']; } },
    { id: 'wheel', when: function (t) { var h = hourAt(t); return !S.asleep && S.furniture.includes('hamster') && (h >= 21 || h < 3); }, say: ["You've really got some energy, huh.", '你是真有精力啊'],
      fx: function () { S.mood = clamp(S.mood + 5); return ['Guyukao ran on his wheel all night', '谷雨靠晚上一直在跑轮']; } },
    { id: 'deadline', when: function (t) { return t > S.deadlineUntil + 3 * DAY; }, say: ['Oh no oh no oh no.', '坏了坏了坏了'],
      fx: function (t) { S.deadlineUntil = t + 2 * DAY; return ['a paper deadline is coming up', '论文截止日期快到了']; } },
    { id: 'net', when: function () { return true; }, say: ["No internet. What's even the point?", '没网我还活啥'],
      fx: function (t) { S.netDownUntil = t + HOUR; S.mood = clamp(S.mood - 15); return ['the internet went down for an hour', '断网了一个小时']; } },
    { id: 'bill', when: function (t) { var m = new Date(t).getMonth(); return m >= 9 || m <= 2 || S.heaterHours > 5; }, say: ['UK electricity is bloody expensive.', '英国电费真他妈贵'],
      fx: function () { S.mood = clamp(S.mood - 10); return ['the heating bill arrived', '暖气账单到了']; } },
    { id: 'mail', when: function () { return !S.mail; }, say: ['Oh no, an email from my supervisor.', '完了，我导找我了'],
      fx: function () { S.mail = 1; return ['got an email from my supervisor', '收到了导师的邮件']; } },
    { id: 'haCrash', when: function () { return haOn(); }, say: ['It was working a minute ago!', '不是，刚才还好使呢'],
      fx: function () { S.haDown = true; return ['Home Assistant crashed, the automations stopped', 'HA 死机了，自动化全停了']; } },
    { id: 'offline', when: function () { return S.devices.length >= 3; }, say: ['Which damn device went offline?', '妈的，哪个设备又掉线了'],
      fx: function () { S.mood = clamp(S.mood - 3); return ['a smart home device dropped offline', '有个智能家居设备掉线了']; } },
    { id: 'insurance', when: function (t) { return t > S.insuranceAt + 20 * DAY; }, say: ['Is this daylight robbery?', '抢钱呢？'],
      fx: function (t) { S.insuranceAt = t; S.mood = clamp(S.mood - 6); return ['the car insurance quote came in', '收到了车险报价']; } },
    { id: 'ticket', when: function (t) { return t - S.lastDrive < 12 * HOUR; }, say: ['POPLA, we meet again.', 'POPLA，咱们又见面了'],
      fx: function () { S.tickets++; S.mood = clamp(S.mood - 5); return ['got a parking ticket', '收到一张停车罚单']; } }
  ];
  function fireEvent(e, t, quiet) {
    S.evDone.push(e.id);
    var d = e.fx ? e.fx(t, quiet) : null;
    if (d) note('event', d[0], d[1], t);
    if (!quiet && !S.asleep) say(e.say[0], e.say[1], 3200);
  }
  function holidays(t, quiet) {
    var d = new Date(t), y = d.getFullYear(), md = (d.getMonth() + 1) + '-' + d.getDate(), ev = null;
    if (d.getMonth() === 11 && d.getDate() === 25 && S.holiday !== 'x' + y) { S.holiday = 'x' + y; ev = [["The UK's everything-is-closed season again.", '英国又到了啥都不开门的时候'], ['Christmas: everything was closed', '圣诞节，啥都不开门']]; if (S.owned.includes(7)) S.outfit = 7; }
    else if (CNY[y] === md && S.holiday !== 'c' + y) { S.holiday = 'c' + y; ev = [['Made dumplings and video-called Mum. Happy New Year!', '包了饺子，跟妈视频拜年，过年好！'], ['Chinese New Year: made dumplings and video-called Mum', '春节：包了饺子，跟妈视频拜年']]; contact('mum', 'call', t, true); S.pantry.dumpling = (S.pantry.dumpling || 0) + 6; if (S.owned.includes(12)) S.outfit = 12; }
    else if (d.getMonth() === 10 && d.getDate() === 5 && hourAt(t) >= 18 && S.holiday !== 'b' + y) { S.holiday = 'b' + y; ev = [['Remember, remember, the fifth of November. Fireworks!', '篝火之夜，外面在放烟花！'], ['Bonfire Night: watched the fireworks', '篝火之夜，看了烟花']]; }
    if (!ev) return;
    S.mood = clamp(S.mood + 10); earn(25); note('event', ev[1][0], ev[1][1], t);
    if (!quiet && !S.asleep) { say(ev[0][0], ev[0][1], 4000); toast('🎁 +25 🪙', '🎁 +25 🪙'); }
  }
  function lifeTick(t, quiet) {
    jobTick(t, quiet);
    if (S.visit && t >= S.visit.until) endVisit(t, quiet);
    var td = dayStat(t);
    deliver(t, quiet);
    if (S.wasAsleep && !S.asleep) note('wake', 'got up', '起床', t);
    S.wasAsleep = S.asleep;
    if (S.heater) td.heated = true;
    Object.keys(CHATS).forEach(function (id) { var th = thread(id); if (live(id) && myTurn(id) && th.wait && t - th.wait > 2 * HOUR) finishChat(id, t); });
    if (t < S.nextLife) return;
    S.nextLife = t + 10 * 60000;
    gardenTick(t); msTick(t, quiet); bdayTick(t, quiet); momentTick(t); labTick(t, quiet); visitTick(t, quiet);
    var hh = hourAt(t); if (!S.asleep && hh >= 2 && hh < 5 && chance(0.03)) catchCold(t, ['stayed up too late and caught a cold', '熬夜熬感冒了'], quiet);
    td.mood += S.mood; td.n++;
    holidays(t, quiet);
    automations(t, quiet);
    if (t - S.lastOut > 2 * DAY && !S.asleep) {
      S.mood = clamp(S.mood - 0.5);
      if (S.cabinDay !== td.day) { S.cabinDay = td.day; S.cabin++; note('event', "hadn't left the house in days", '好几天没出门了', t); if (!quiet) say("I'm about to grow mushrooms.", '我快长蘑菇了', 3200); }
    }
    if (S.evDone.length < 4 && chance(0.05)) {
      var pool = EVENTS.filter(function (e) { return S.evDone.indexOf(e.id) < 0 && (!e.when || e.when(t)); });
      if (pool.length) fireEvent(pick(pool), t, quiet);
    }
  }

  /* ---- research, shared by the computer and his own late-night sessions */
  function curProject() { return PROJECTS.find(function (p) { return p.id === S.project; }) || PROJECTS[0]; }
  function studyCore(t, auto) {
    var h = hourAt(t), gain = auto ? 4 + Math.floor(Math.random() * 3) : 8 + Math.floor(Math.random() * 5);
    if (t < S.deadlineUntil) gain = Math.round(gain * 1.5);
    if (S.furniture.includes('desklamp')) gain += 1;
    S.studies++; S.research = clamp(S.research + gain);
    if (h < 6) S.nightStudy++;
    var p = curProject(), failed = chance(0.16);
    if (failed) { S.failures++; S.failStreak++; }
    else { if (S.failStreak >= 5) S.winAfter5 = true; S.failStreak = 0; S.projects[p.id] = clamp((S.projects[p.id] || 0) + gain); }
    var line = failed ? pick(p.fails) : pick(p.lines.concat(STUDY));
    note(failed ? 'fail' : 'study', line[0], line[1], t, p.id);
    dayStat(t).phd += gain;
    return { gain: gain, failed: failed, line: line };
  }
  var LIKED = ['pork', 'kungpao', 'guobaorou', 'stew', 'hotpot', 'rice', 'soy', 'milktea']; // never coffee, beer or vegetables
  function eatCore(o, t) {
    if (o.pantry) S.pantry[o.pantry] = Math.max(0, (S.pantry[o.pantry] || 0) - 1);
    S.meals++; S.meatStreak++;
    for (var k in o.d) S[k] = clamp(S[k] + o.d[k]);
    if (o.dish) S.dishes = Math.min(5, S.dishes + (o.id === 'hotpot' ? 2 : 1));
    note('eat', o.en, o.zh, t);
  }
  function autoMeal() {
    var ids = LIKED.slice(); if (S.pantry.beef > 0) ids.push('steak', 'steak');
    return FOODS_BY[pick(ids)];
  }
  function goOut(t, quiet) {
    if (weather() === 'rain' && chance(0.7)) { S.mood = clamp(S.mood - 2); note('event', 'it was raining, so I stayed in', '下雨了，不想出门', t); return null; }
    var drive = (S.fuel > 20 && chance(weather() === 'clear' ? 0.3 : 0.5)), car = S.car === 'audi' ? 'the Audi' : 'the Jazz', carZh = S.car === 'audi' ? '奥迪' : 'Jazz';
    S.lastOut = t; S.mood = clamp(S.mood + 15); S.energy = clamp(S.energy - 8); S.hunger = clamp(S.hunger - 5);
    if (drive) { var trip = pick(TRIPS.filter(function (x) { return x.km < 60; })); driveCar(trip.km, true); S.lastDrive = t; if (trip.id === 'costco') S.costco++; note('out', 'drove ' + car + ' to ' + trip.en, '开' + carZh + '去了趟' + trip.zh, t); return drive; }
    note('out', 'went for a photo walk', '出门扫街拍了照', t); snap('walk', 'Photo walk in Bristol', '布里斯托扫街', '', t);
    return drive;
  }
  // the autonomous part: every twenty minutes he picks something to do, the way the personality says
  function autoStep(time, quiet) {
    if (!S.autoLife || time < S.nextAuto || S.job || visitOn()) return;
    S.nextAuto = time + 20 * 60000;
    if (S.asleep || (!quiet && (document.hidden || busy() || !menu.hidden || simon || mini || viva || ending))) return;
    var h = hourAt(time), night = h < 7 || h >= 18, td = dayStat(time), msg, anim, room;
    if (S.sick && time - (S.sickAt || 0) > 2 * HOUR) { S.sick = false; S.hunger = Math.max(25, S.hunger); S.clean = Math.max(25, S.clean); S.dishes = Math.min(3, S.dishes); msg = ['I took my medicine.', '我自己吃药啦。']; anim = 'pill'; }
    else if (S.energy < 25 || (h >= 3 && h < 7 && S.energy < 85)) {
      var worked = S.log.some(function (e) { return (e.k === 'study' || e.k === 'fail') && time - e.t < 8 * HOUR; });
      S.asleep = true; S.scene = 'bedroom'; note('sleep', 'went to bed', '睡觉', time);
      msg = worked ? ["Not finished. Tomorrow's problem.", '今天又没干完，明天再说'] : ['Time for bed.', '困了，睡觉去。'];
    }
    else if (S.hunger < 40) { var f = autoMeal(); eatCore(f, time); room = 'kitchen'; anim = 'eat'; msg = ['Made myself some ' + f.en + '.', '自己弄了点' + f.zh + '。']; }
    else if (S.clean < 25 || S.dishes >= (S.furniture.includes('dishwasher') ? 2 : 4) || (S.dishes >= 2 && chance(P.dishes))) {
      S.dishes = 0; S.clean = 100; room = 'kitchen'; anim = 'clean';
      msg = S.furniture.includes('dishwasher') ? ['Dishwasher on. Best thing I ever bought.', '洗碗机开起来，买过最值的东西。'] : ['Fine. FINE. Washing up.', '行行行，洗碗。'];
    }
    else if (S.furniture.includes('hamster') && (S.hamsterFood < 40 || S.hamsterWater < 40 || S.hamsterClean < 40)) { S.hamsterFood = 100; S.hamsterWater = 100; S.hamsterClean = 100; note('hamster', 'looked after Guyukao', '照顾谷雨靠', time); room = 'home'; msg = ['Time to look after Guyukao.', '该照顾谷雨靠啦。']; anim = 'pat'; }
    else if (night && S.hunger >= 45 && S.energy >= 40 && S.mood >= 35 && S.phd < 95 && chance(P.night)) {
      var r = studyCore(time, true); S.phd = Math.min(99, S.phd + r.gain); S.energy = clamp(S.energy - 6); S.hunger = clamp(S.hunger - 4); S.mood = clamp(S.mood - 2);
      room = 'lab'; anim = 'study'; msg = r.line;
    }
    else if (!night && time >= S.sunnyUntil && S.energy >= 50 && S.phd < 95 && chance(P.day * 0.4)) {
      var r2 = studyCore(time, true); S.phd = Math.min(99, S.phd + r2.gain); S.energy = clamp(S.energy - 6); room = 'lab'; anim = 'study'; msg = ['Fine, a little work in daylight. Just this once.', '行吧，白天破例学一会儿。'];
    }
    else if (S.coins >= 120 && S.autoShopDay !== td.day && time >= S.netDownUntil && chance(P.gadget * 0.5) && autoShop(time)) { S.autoShopDay = td.day; msg = ['Oh, this is on sale!', '诶，这个东西打折了']; }
    else if (S.socialN < 3 && chance(P.social * 0.3)) {
      var fid = chance(0.6) ? lonelyFriend() : pick(FRIENDS)[0], kind = night && h < 7 ? 'msg' : (h >= 11 && h < 21 && !FAR[fid] && S.coins >= 30 && S.hunger < 80 && chance(0.3)) ? 'dinner' : chance(0.4) ? 'call' : 'msg';
      contact(fid, kind, time, true); msg = fid === 'mum' && kind === 'call' ? ['Should give Mum a call.', '给我妈打个电话吧'] : [cap(S.chat[0].en) + '.', S.chat[0].zh + '。'];
    }
    else if (S.parts >= 2 && S.energy >= 35 && chance(P.hands * 0.2)) {
      var b = pick(BUILDS.filter(function (x) { return x[3] <= S.parts; })); if (!b) return;
      var ok = build(b, time, true); room = 'workshop'; anim = 'study'; msg = ok ? ['Such a tiny thing can do so much.', '这么小个东西能干这么多事儿'] : ['It was working a minute ago!', '不是，刚才还好使呢'];
    }
    else if (!night && h >= 10 && S.energy >= 45 && (S.weather === 'clear' || time < S.sunnyUntil || time - S.lastOut > DAY) && time - S.lastOut > 4 * HOUR && chance(0.4)) {
      var drove = goOut(time, quiet); room = drove ? 'garage' : 'home'; anim = drove ? null : drove === null ? 'no' : 'photo';
      msg = drove ? ["Never mind, let's go for a drive.", '算了，开车出去转一圈'] : drove === null ? ["It's raining. Not going anywhere.", '下雨了，哪也不去'] : S.weather === 'clear' ? ['Sunny! Out for some photos.', '大晴天！出去拍照'] : ['Nice day. Going out.', '天气不错，出去转转。'];
    }
    else if (S.mood < 75 && S.energy >= 30) { S.mood = clamp(S.mood + 10); S.energy = clamp(S.energy - 4); S.hunger = clamp(S.hunger - 2); msg = ['A little music break.', '听会儿音乐。']; anim = 'music'; }
    else return;
    S.autoCount++; S.lastAuto = time;
    if (!quiet) { if (room) S.scene = room; if (anim) start(anim, 2200, anim === 'eat' ? { icon: 'rice' } : {}); if (msg) say(msg[0], msg[1]); save(); }
  }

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
  /* ---- road-trip scenes for places from Jelly's saved map: drawn in a 64x40 grid, scaled to the postcard or the travel view */
  var TRIP_REGIONS = [['near', 'Around Bristol', '布里斯托周边', 'cotswolds'], ['sw', 'South West', '英格兰西南', 'jurassic'], ['se', 'London & South East', '伦敦和东南', 'windsor'],
    ['mid', 'Midlands & North', '中部和北部', 'lakes'], ['wales', 'Wales', '威尔士', 'eryri'], ['scot', 'Scotland & N. Ireland', '苏格兰和北爱', 'skye']];
  var PAINT = {
    forestdean: function (d, r) { d.sky('#a8d8b0', '#cfe8d0'); for (var i = 0; i < 9; i++) { var x = i * 7 + (i % 2) * 2; r(x + 2, 12, 2, 28, '#5d4037'); r(x - 1, 4 + (i % 3) * 3, 8, 10, i % 2 ? '#3f7a3f' : '#2f6a3a'); } d.ground(34, '#4f7a3a'); for (var y = 34; y < 40; y++) r(28 - (y - 34), y, 6 + (y - 34) * 2, 1, '#a88a5a'); },
    bourton: function (d, r) { d.sky('#a8d8f0', '#cfe9f5'); d.ground(26, '#7aa65a'); d.house(4, 14, 16, 12, '#e4c68b', '#8a7a5a'); d.house(44, 14, 16, 12, '#e4c68b', '#8a7a5a'); d.sea(30, '#6fa8c8'); r(20, 27, 22, 3, '#d9bf86'); r(24, 30, 14, 1, '#b89c63'); r(12, 34, 3, 2, '#f3f3f3'); r(14, 33, 2, 1, '#3f7a52'); r(46, 35, 3, 2, '#f3f3f3'); r(48, 34, 2, 1, '#3f7a52'); },
    exeter: function (d, r) { d.sky('#b0d4ee', '#d3e6f2'); d.ground(30, '#7aa65a'); r(14, 14, 36, 16, '#cdbf9e'); r(16, 4, 9, 10, '#cdbf9e'); r(39, 4, 9, 10, '#cdbf9e'); for (var x = 16; x < 48; x += 2) r(x, 3, 1, 1, '#cdbf9e'); r(28, 16, 8, 8, '#8fa8c8'); r(31, 18, 2, 4, '#e0453a'); for (var i = 0; i < 5; i++) r(17 + i * 6, 25, 2, 5, '#7d8597'); r(0, 36, 64, 4, '#4f7a8f'); },
    bournemouth: function (d, r) { d.sky('#8fd0f5', '#bfe5f8'); d.sun(52, 3); d.sea(18, '#3f9ad0'); r(40, 15, 24, 1.5, '#7a5c43'); for (var x = 42; x < 64; x += 5) r(x, 16.5, 1, 7, '#5d4632'); d.ground(26, '#ecd9a6'); var c = ['#e0453a', '#57c7ff', '#ffd23f', '#3f9b4b', '#ff8fb1', '#f3f3f3']; for (var i = 0; i < 6; i++) { r(2 + i * 10, 30, 8, 8, c[i]); r(1 + i * 10, 29, 10, 1, '#5d4037'); r(5 + i * 10, 33, 2, 5, '#5d4037'); } },
    newforest: function (d, r) { d.sky('#b6dcef', '#d6ebf4'); d.hill(22, 2, 11, 0, '#8aa85a'); d.ground(28, '#a3a85f'); for (var i = 0; i < 5; i++) d.tree(4 + i * 13, 16 + (i % 2) * 2); [[16, 31, '#6b4423'], [36, 33, '#3a2a1a'], [48, 30, '#a0703a']].forEach(function (q) { r(q[0], q[1], 6, 3, q[2]); r(q[0] + 5, q[1] - 2, 2, 3, q[2]); r(q[0], q[1] + 3, 1, 3, q[2]); r(q[0] + 4, q[1] + 3, 1, 3, q[2]); }); },
    oxford: function (d, r) { d.sky('#b6d6ee', '#d6e8f2'); d.ground(32, '#9a9a92'); r(18, 18, 28, 14, '#e2d2a8'); r(22, 12, 20, 6, '#e2d2a8'); for (var y = 4; y < 12; y++) { var w2 = Math.sqrt(64 - (y - 12) * (y - 12)) * 1.2; r(32 - w2, y, w2 * 2, 1, '#8fa8a0'); } r(31, 1, 2, 3, '#e2d2a8'); for (var i = 0; i < 6; i++) r(20 + i * 5, 21, 2, 7, '#7d8597'); r(4, 8, 4, 24, '#d8c8a0'); r(5, 2, 2, 6, '#d8c8a0'); r(56, 10, 4, 22, '#d8c8a0'); r(57, 4, 2, 6, '#d8c8a0'); },
    highclere: function (d, r) { d.sky('#a8c8e8', '#d0e2f0'); d.ground(28, '#7aa65a'); r(10, 12, 44, 16, '#d8c8a0'); r(26, 4, 12, 8, '#d8c8a0'); for (var x = 10; x < 54; x += 2) r(x, 11, 1, 1, '#d8c8a0'); for (var c2 = 0; c2 < 4; c2++) r(10 + c2 * 14, 8, 4, 4, '#d8c8a0'); for (var i = 0; i < 7; i++) { r(13 + i * 6, 15, 2, 3, '#6f7f8f'); r(13 + i * 6, 21, 2, 3, '#6f7f8f'); } d.tree(2, 22); d.tree(58, 22); r(28, 34, 8, 6, '#c9b48e'); },
    cambridge: function (d, r) { d.sky('#b0d4ee', '#d3e6f2'); d.ground(26, '#7aa65a'); r(10, 8, 44, 16, '#e2d6b8'); r(10, 4, 3, 4, '#e2d6b8'); r(51, 4, 3, 4, '#e2d6b8'); for (var i = 0; i < 8; i++) r(14 + i * 5, 11, 2, 10, '#7d8597'); d.sea(31, '#4f7a8f'); r(20, 31, 16, 2, '#6b4423'); r(32, 22, 1, 10, '#3a2a1a'); r(30, 24, 2, 2, '#f2c9a5'); r(29, 26, 4, 5, '#2f5fb3'); },
    altontowers: function (d, r) { d.sky('#9fd0f0', '#c8e4f4'); d.ground(32, '#6f9a52'); d.castle(4, 18, 16, 14, '#b8a98e'); for (var a = 0; a < 48; a++) { var t2 = a / 48 * Math.PI * 2; r(40 + Math.cos(t2) * 9, 15 + Math.sin(t2) * 9, 1, 1, '#e0453a'); } r(24, 25, 40, 1, '#e0453a'); for (var x = 26; x < 64; x += 6) r(x, 26, 1, 6, '#8a8f99'); r(46, 7, 4, 2, '#ffd23f'); d.tree(56, 27); },
    nottingham: function (d, r) { d.sky('#a8d0ea', '#cfe4f1'); d.peak(40, 14, 32, 26, '#8f7a5a'); r(26, 9, 28, 8, '#d8cdb5'); for (var i = 0; i < 6; i++) r(28 + i * 4, 11, 2, 3, '#6f7f8f'); d.ground(32, '#6f9a52'); r(10, 16, 3, 3, '#f2c9a5'); r(9, 15, 5, 1, '#3f7a3f'); r(9, 19, 5, 7, '#3f7a3f'); r(10, 26, 1, 4, '#3f5f2f'); r(12, 26, 1, 4, '#3f5f2f'); r(15, 15, 1, 12, '#6b4423'); r(7, 30, 10, 4, '#9a9a92'); },
    liverpool: function (d, r) { d.sky('#a9c8df', '#cfdfea'); d.sea(30, '#4f6f8a', '#a7c0d2'); r(6, 10, 18, 20, '#d8d2c2'); r(9, 4, 4, 6, '#d8d2c2'); r(17, 4, 4, 6, '#d8d2c2'); r(10, 2, 2, 2, '#3f7a52'); r(18, 2, 2, 2, '#3f7a52'); for (var i = 0; i < 3; i++) for (var k = 0; k < 4; k++) r(8 + i * 5, 13 + k * 4, 2, 2, '#7d8597'); r(28, 16, 14, 14, '#cfc8b5'); r(33, 12, 4, 4, '#7fa0a0'); r(46, 18, 14, 12, '#d8d2c2'); r(51, 14, 4, 4, '#7d8597'); },
    blackpool: function (d, r) { d.sky('#8fd0f5', '#bfe5f8'); d.sea(22, '#5c8fb0'); d.ground(30, '#e6d3a0'); for (var y = 3; y < 30; y++) { var w2 = 1 + (y - 3) / 27 * 6; r(20 - w2, y, w2 * 2, 1, y % 3 ? '#b0493b' : '#8a3329'); } r(19, 1, 2, 2, '#ffd23f'); r(36, 20, 28, 2, '#7a5c43'); for (var x = 38; x < 64; x += 5) r(x, 22, 1, 6, '#5d4632'); r(50, 15, 4, 5, '#e0453a'); },
    leeds: function (d, r) { d.sky('#b0c8dc', '#d3e0ea'); d.ground(32, '#9a9a92'); r(8, 14, 48, 18, '#cdbf9e'); for (var i = 0; i < 8; i++) r(10 + i * 6, 18, 2, 12, '#a89a7a'); r(26, 4, 12, 10, '#cdbf9e'); r(29, 0, 6, 4, '#a89a7a'); r(30, 6, 4, 4, '#f6efd9'); r(31, 7, 1, 2, '#333'); r(8, 12, 48, 2, '#a89a7a'); },
    durham: function (d, r) { d.sky('#b6cfe2', '#d6e3ec'); d.hill(26, 2, 8, 1, '#5f8a4f'); r(14, 8, 36, 14, '#b8a98e'); r(18, 2, 6, 6, '#b8a98e'); r(40, 2, 6, 6, '#b8a98e'); r(28, 0, 8, 8, '#a89a80'); for (var i = 0; i < 6; i++) r(16 + i * 6, 11, 2, 5, '#6f6a60'); d.sea(32, '#4f7a8f'); d.tree(4, 22); d.tree(56, 22); },
    newcastle: function (d, r) { d.sky('#a8c8e0', '#cfe0ec'); d.sea(28, '#4f6f8a', '#a7c0d2'); r(6, 14, 6, 14, '#b8a98e'); r(52, 14, 6, 14, '#b8a98e'); r(0, 20, 64, 2, '#3f6f4f'); for (var x = 12; x < 52; x++) { var y = 6 + Math.round(Math.pow((x - 32) / 20, 2) * 14); r(x, y, 1, 1, '#3f7a52'); if (x % 4 === 0 && y < 20) r(x, y, 1, 20 - y, '#5f9a6f'); } },
    llangollen: function (d, r) { d.sky('#a8d0ea', '#cfe4f1'); d.hill(22, 3, 10, 0.5, '#5f8a4f'); r(0, 12, 64, 3, '#8a7a6a'); r(0, 11, 64, 1, '#5d4632'); for (var i = 0; i < 8; i++) r(2 + i * 8, 15, 3, 25, '#8a7a6a'); r(20, 8, 14, 3, '#2f6f4f'); r(22, 7, 4, 1, '#e0453a'); d.sea(34, '#4f86a8'); },
    portmeirion: function (d, r) { d.sky('#8fd0f5', '#bfe5f8'); d.sea(30, '#4fa0bf'); d.hill(24, 2, 7, 0, '#4f8a4f'); var c = ['#f2c14e', '#e07a5f', '#7fb5a0', '#f3e3c8', '#8fb8e0']; for (var i = 0; i < 5; i++) { r(6 + i * 9, 18 - (i % 2) * 3, 8, 12 + (i % 2) * 3, c[i]); r(8 + i * 9, 21, 2, 2, '#6f7f8f'); } r(52, 6, 5, 24, '#e8c39e'); r(51, 4, 7, 2, '#b8573e'); r(53, 2, 3, 2, '#b8573e'); },
    llandudno: function (d, r) { d.sky('#9fd0f0', '#c8e4f4'); d.peak(52, 6, 26, 16, '#6f8f53'); d.sea(24, '#4f8fbf'); for (var i = 0; i < 6; i++) r(i * 6, 16, 6, 9, ['#f6f5ef', '#f3e3c8', '#e8f0f5'][i % 3]); r(30, 22, 18, 1.5, '#7a5c43'); for (var x = 32; x < 48; x += 4) r(x, 23.5, 1, 6, '#5d4632'); d.ground(33, '#e6d3a0'); },
    anglesey: function (d, r) { d.sky('#8fd0f5', '#bfe5f8'); d.sun(8, 4); d.sea(22, '#3f86b8'); r(36, 18, 28, 22, '#6f8f53'); r(40, 14, 16, 6, '#6f8f53'); r(44, 6, 4, 10, '#f3f3f3'); r(43, 4, 6, 2, '#e0453a'); r(45, 3, 2, 1, '#ffd23f'); r(42, 12, 8, 2, '#e8e2d2'); r(14, 27, 16, 1, '#c9ccd2'); },
    edinburgh: function (d, r) { d.sky('#a9c4dc', '#cddbe6'); d.peak(26, 16, 34, 26, '#5c5a52'); d.castle(14, 10, 26, 8, '#8f8a80'); r(30, 5, 4, 5, '#8f8a80'); r(32, 2, 1, 3, '#555'); r(33, 2, 3, 2, '#2f5fb3'); d.ground(34, '#6f9a52'); for (var i = 0; i < 4; i++) r(44 + i * 5, 26, 4, 8, '#6b6f7a'); },
    glasgow: function (d, r) { d.sky('#b0bfcc', '#cfd8df'); d.sea(30, '#4c6a80', '#9fb6c6'); r(4, 6, 2, 22, '#3a3f45'); r(4, 6, 16, 2, '#3a3f45'); r(17, 8, 1, 6, '#3a3f45'); r(2, 26, 6, 4, '#3a3f45'); for (var i = 0; i < 4; i++) r(26 + i * 4, 16 + i, 12 - i * 2, 14 - i, i % 2 ? '#c9ccd2' : '#e3e6ea'); for (var k = 0; k < 2; k++) { r(46 + k * 9, 12, 8, 18, '#a9553f'); r(48 + k * 9, 15, 2, 2, '#f6efc6'); r(48 + k * 9, 21, 2, 2, '#f6efc6'); } },
    lochlomond: function (d, r) { d.sky('#9fc8e6', '#c9e2f0'); d.peak(14, 8, 26, 18, '#5f7f5a'); d.peak(48, 6, 26, 20, '#4f6f4f'); d.peak(32, 12, 26, 12, '#6d8f62'); d.sea(24, '#4f86a8'); r(36, 28, 8, 2, '#3f6f3f'); r(14, 31, 6, 2, '#f3efe6'); r(16, 29, 1, 2, '#555'); d.ground(36, '#6f9a52'); d.tree(3, 31); d.tree(57, 31); },
    weston: function (d, r) { d.sky('#8fd0f5', '#bfe5f8'); d.sun(50, 3); d.sea(20, '#5c9cc4'); d.ground(31, '#e6d3a0'); r(18, 21, 46, 1.5, '#7a5c43'); for (var x = 20; x < 62; x += 5) r(x, 22.5, 1, 8, '#5d4632');
      r(50, 15, 12, 6, '#f3efe6'); r(49, 13, 14, 2, '#2f6f9e'); r(55, 10, 2, 3, '#2f6f9e'); r(6, 26, 7, 1, '#e0453a'); r(9, 27, 1, 4, '#555'); r(30, 34, 4, 2, '#d9b97a'); },
    glastonbury: function (d, r) { d.sky('#b6d7ec', '#dbeaf2'); d.hill(30, 2, 9, 0, '#7fae5f'); d.peak(32, 14, 34, 22, '#6d9a4f'); r(30, 7, 4, 8, '#9b917f'); r(29.5, 6, 5, 1, '#7d7466'); r(31, 11, 2, 4, '#4a4038');
      r(0, 34, 64, 1, '#4f7a3a'); d.tree(5, 26); d.tree(55, 27); },
    cheltenham: function (d, r) { d.sky('#a8d4ee', '#d0e7f3'); d.ground(32, '#7aa65a'); for (var i = 0; i < 4; i++) { var x = 2 + i * 16; r(x, 12, 14, 20, '#f2eee4'); r(x, 11, 14, 1, '#c9c2b2');
      for (var w = 0; w < 3; w++) for (var k = 0; k < 3; k++) r(x + 2 + w * 4, 15 + k * 5, 2, 3, '#6f7f8f'); r(x, 29, 14, 1, '#2d2d2d'); } },
    cotswolds: function (d, r) { d.sky('#a9d6ef', '#d3e9f4'); d.ground(27, '#86b062'); for (var i = 0; i < 3; i++) d.house(4 + i * 20, 17, 14, 10, '#e2c27a', '#7d7f86');
      r(0, 32, 64, 5, '#5f9bc4'); r(25, 30, 14, 2, '#d9bd7a'); r(26, 32, 2, 2, '#c9ad6a'); r(36, 32, 2, 2, '#c9ad6a'); r(10, 34, 2, 1, '#fff'); r(48, 35, 2, 1, '#fff'); },
    swindon: function (d, r) { d.sky('#b3d3e6', '#d6e6ef'); d.ground(22, '#7da45a'); r(4, 24, 56, 15, '#6b6f75'); r(24, 27, 16, 9, '#7da45a'); r(26, 26, 12, 11, '#7da45a');
      [[8, 26], [49, 26], [12, 34], [45, 34], [30, 23.5]].forEach(function (p) { r(p[0], p[1], 6, 3, '#f4f4f4'); r(p[0] + 1, p[1] + 1, 4, 1, '#7da45a'); }); r(56, 12, 7, 6, '#2f5fb3'); r(59, 18, 1, 5, '#555'); },
    jurassic: function (d, r) { d.sky('#86c9ef', '#b5def4'); d.sea(19, '#2f86c4'); r(12, 12, 34, 22, '#ece6d2'); r(12, 11, 34, 2, '#6f9a4f'); r(22, 21, 12, 13, '#2f86c4'); r(24, 19, 8, 2, '#2f86c4');
      r(48, 8, 16, 26, '#e3dcc6'); r(48, 7, 16, 2, '#6f9a4f'); d.ground(34, '#d8c38f'); },
    dartmoor: function (d, r) { d.sky('#a7c3d6', '#cddbe5'); d.hill(24, 3, 10, 1, '#8a9a5a'); r(20, 15, 5, 12, '#9a978f'); r(24, 11, 6, 16, '#8e8b84'); r(30, 14, 7, 13, '#7f7c75');
      r(24, 15, 6, 1, '#6e6b66'); r(30, 18, 7, 1, '#6e6b66'); d.hill(29, 2, 7, 2, '#7a8a4c'); r(3, 30, 6, 3, '#6b4a33'); r(8, 28, 2, 3, '#6b4a33'); r(4, 33, 1, 2, '#4a3322'); r(7, 33, 1, 2, '#4a3322'); },
    newquay: function (d, r) { d.sky('#7cc7ef', '#a9dcf3'); d.sun(6, 3); d.sea(16, '#2f86c4'); for (var k = 0; k < 5; k++) r(k * 13, 23 + (k % 2) * 3, 8, 1, '#ffffff'); d.ground(32, '#ecd9a6');
      r(48, 10, 16, 22, '#6f8f53'); r(46, 15, 4, 17, '#7d6a52'); r(26, 26, 8, 1, '#ff6fae'); r(29, 23, 2, 3, '#222'); },
    windsor: function (d, r) { d.sky('#9fcfee', '#cfe6f4'); d.ground(30, '#6f9f55'); d.castle(4, 19, 56, 11, '#cfc6b2'); r(23, 9, 16, 10, '#c4baa4'); for (var i = 0; i < 16; i += 2) r(23 + i, 8, 1, 1, '#c4baa4');
      r(31, 1, 1, 8, '#555'); r(32, 1, 5, 3, '#c8102e'); r(26, 12, 2, 3, '#5a5248'); r(34, 12, 2, 3, '#5a5248'); r(30, 30, 4, 10, '#d8c9a0'); },
    southend: function (d, r) { d.sky('#c5d6e2', '#dce6ee'); d.sea(18, '#7d8f8a', '#a9b9b4'); d.ground(34, '#d6c79a'); r(8, 26, 56, 1.5, '#6b5a4e'); for (var x = 10; x < 62; x += 6) r(x, 27.5, 1, 7, '#5d4632');
      r(55, 21, 9, 5, '#efe9dc'); r(28, 24.5, 6, 1.5, '#2f6f9e'); r(2, 20, 4, 14, '#c94b3c'); r(0, 22, 8, 1, '#c94b3c'); },
    canterbury: function (d, r) { d.sky('#b8d6ea', '#dce9f2'); d.ground(32, '#7aa65a'); r(8, 20, 48, 12, '#d8ccb0'); r(8, 18, 48, 2, '#7a7366'); r(26, 4, 12, 16, '#d2c4a4');
      r(26, 2, 2, 2, '#d2c4a4'); r(36, 2, 2, 2, '#d2c4a4'); r(28, 8, 2, 5, '#5a6a7a'); r(34, 8, 2, 5, '#5a6a7a'); r(8, 11, 6, 9, '#d2c4a4'); r(50, 11, 6, 9, '#d2c4a4'); for (var i = 0; i < 5; i++) r(16 + i * 8, 24, 2, 4, '#5a6a7a'); },
    birmingham: function (d, r) { d.sky('#b5c9d8', '#d3dee7'); for (var i = 0; i < 4; i++) { r(1 + i * 16, 10 + (i % 2) * 3, 15, 20 - (i % 2) * 3, '#a5543c'); for (var w = 0; w < 3; w++) for (var k = 0; k < 2; k++) r(3 + i * 16 + w * 4, 14 + (i % 2) * 3 + k * 6, 2, 3, '#e9d9a6'); }
      r(0, 30, 64, 6, '#3f6b6a'); r(0, 36, 64, 4, '#8a7d6b'); r(12, 28, 22, 3, '#1f5f3f'); r(14, 26, 10, 2, '#b33a2e'); r(12, 31, 22, 1, '#d9b23a'); },
    shrewsbury: function (d, r) { d.sky('#a9d4ee', '#d0e7f3'); for (var i = 0; i < 4; i++) { var x = 3 + i * 15; r(x + 3, 7, 7, 2, '#5b4a44'); r(x + 1, 9, 11, 2, '#5b4a44'); r(x, 11, 13, 21, '#f3eee2');
      [0, 6, 12].forEach(function (b) { r(x + b, 11, 1, 21, '#2b2523'); }); r(x, 18, 13, 1, '#2b2523'); r(x, 25, 13, 1, '#2b2523'); r(x + 2, 13, 2, 3, '#6f7f8f'); r(x + 8, 20, 2, 3, '#6f7f8f'); } d.sea(32, '#4f86b0'); },
    leicester: function (d, r) { d.sky('#b6d3e6', '#d8e7f0'); d.ground(32, '#8c8c88'); r(0, 16, 20, 16, '#b9a58a'); r(44, 14, 20, 18, '#a88f73'); r(27, 10, 10, 22, '#d9cdb6');
      r(29, 6, 6, 4, '#7a8a6e'); r(31, 3, 2, 3, '#7a8a6e'); r(29, 12, 6, 6, '#f8f4e8'); r(31.5, 13, 1, 3, '#222'); r(32, 15, 2, 1, '#222'); },
    chester: function (d, r) { d.sky('#a9d2ec', '#d2e7f3'); r(0, 9, 18, 14, '#f3eee2'); r(0, 15, 18, 1, '#2b2523'); r(8, 9, 1, 14, '#2b2523'); r(46, 9, 18, 14, '#f3eee2'); r(54, 9, 1, 14, '#2b2523');
      r(0, 22, 64, 18, '#b3624a'); for (var i = 0; i < 64; i += 3) r(i, 21, 2, 1, '#b3624a'); r(25, 27, 14, 13, '#5d4a40'); r(27, 25, 10, 2, '#5d4a40');
      r(31, 11, 2, 10, '#2c3e50'); r(27, 6, 10, 7, '#f2efe4'); r(27, 6, 10, 1, '#c9a227'); r(31.5, 7, 1, 3, '#222'); r(29, 3, 6, 3, '#3a6f6a'); },
    manchester: function (d, r) { d.sky('#9aa8b4', '#b9c4cc'); r(2, 14, 30, 18, '#9b4a35'); r(38, 4, 4, 28, '#8a4030'); r(44, 18, 20, 14, '#a8533b');
      for (var w = 0; w < 6; w++) for (var k = 0; k < 3; k++) r(4 + w * 5, 16 + k * 5, 2, 3, '#e9d9a6'); for (var q = 0; q < 12; q++) r((q * 11) % 64, (q * 7) % 12, 1, 2, '#dfe6eb'); d.sea(32, '#4a5f63', '#7a8f93'); },
    peak: function (d, r) { d.sky('#adc9db', '#d3e2eb'); d.hill(24, 3, 9, 0, '#8aa05f'); for (var x = 0; x < 64; x += 4) r(x, 17 + (x / 4) % 3, 4, 3, '#7e735f'); d.hill(29, 2, 6, 1.5, '#77924f');
      d.wall(33, '#9a907e'); d.sheep(20, 35); d.sheep(42, 36); },
    yorkshire: function (d, r) { d.sky('#b0d0e6', '#d4e5f0'); d.hill(20, 3, 11, 0, '#86ab5e'); d.wall(25, '#a39a88'); d.wall(31, '#a39a88'); d.wall(37, '#a39a88'); r(16, 22, 1, 18, '#a39a88'); r(46, 23, 1, 17, '#a39a88');
      r(28, 26, 9, 5, '#a39a88'); r(27, 24, 11, 2, '#5e5a52'); r(31, 28, 2, 3, '#4a4038'); d.sheep(8, 33); d.sheep(52, 28); d.sheep(22, 38); },
    lakes: function (d, r) { d.sky('#a5cde6', '#cfe3ef'); d.peak(14, 8, 26, 16, '#5f7f6a'); d.peak(40, 5, 26, 20, '#4f6f5d'); d.peak(62, 12, 26, 12, '#6a8a72'); d.sea(25, '#4b86b4', '#cfe8f6');
      r(29, 27, 12, 3, '#f2f2f2'); r(29, 30, 12, 1, '#2b2b2b'); r(32, 25, 6, 2, '#c94b3c'); r(35, 22, 1, 3, '#333'); d.ground(35, '#5f8f4f'); d.tree(3, 30); d.tree(55, 30); },
    cardiff: function (d, r) { d.sky('#a9d3ef', '#d3e8f4'); d.ground(30, '#6fa35a'); d.peak(20, 16, 30, 12, '#5f9450'); d.castle(15, 10, 10, 7, '#bdb6a6'); r(0, 24, 64, 6, '#b8b0a0');
      r(42, 4, 8, 26, '#c9bda6'); r(41, 2, 10, 2, '#5f6b6a'); r(43, 8, 6, 6, '#f2efe4'); r(45.5, 9, 1, 3, '#222'); r(4, 5, 1, 12, '#555'); r(5, 5, 7, 2, '#fff'); r(5, 7, 7, 2, '#2e8b3f'); r(7, 6, 2, 2, '#c8102e'); },
    swansea: function (d, r) { d.sky('#93cdef', '#c0e3f6'); d.sea(18, '#3d8bc2'); r(0, 13, 16, 13, '#c9c2b2'); for (var i = 0; i < 3; i++) r(2 + i * 5, 16, 2, 3, '#6f7f8f'); r(0, 26, 22, 4, '#e6d3a0'); d.ground(30, '#e6d3a0');
      r(56, 17, 8, 13, '#5f8a4c'); r(46, 22, 12, 6, '#6b6458'); r(51, 12, 4, 10, '#f4f4f4'); r(50, 10, 6, 2, '#2f2f2f'); r(51, 9, 4, 1, '#ffd46b'); },
    gower: function (d, r) { d.sky('#88c9ef', '#b7dff5'); d.sea(18, '#2d84c0'); r(0, 8, 16, 22, '#5f8a4c'); r(28, 18, 30, 3, '#6a6253'); r(30, 15, 8, 4, '#6f8f53'); r(38, 17, 10, 2, '#6f8f53'); r(48, 13, 7, 6, '#6f8f53');
      d.ground(28, '#e8d5a3'); r(24, 31, 1, 4, '#3b2b25'); r(27, 30, 1, 5, '#3b2b25'); r(30, 31, 1, 4, '#3b2b25'); },
    brecon: function (d, r) { d.sky('#b2d0e3', '#d6e5ee'); for (var y = 12; y < 30; y++) { var w = 3 + (y - 12) * 0.9; r(16 - w, y, w * 2, 1, '#8a7656'); } for (var z = 7; z < 30; z++) { var v = 4 + (z - 7) * 1.1; r(40 - v, z, v * 2, 1, '#7c6a4f'); }
      r(36, 7, 8, 1, '#5d4f3a'); d.hill(27, 2, 8, 0, '#7a9a52'); r(34, 8, 1, 22, '#a99a7a'); d.sheep(10, 34); d.sheep(50, 35); },
    elan: function (d, r) { d.sky('#a9d1ea', '#d1e6f2'); d.hill(14, 3, 8, 0, '#6f9452'); r(0, 14, 64, 5, '#4b86b4'); r(6, 18, 52, 2, '#8e8472'); r(8, 20, 48, 12, '#a59b88');
      for (var x = 8; x < 56; x += 2) r(x, 20, 1.2, 12, '#e6f3fa'); r(4, 14, 4, 6, '#8e8472'); r(56, 14, 4, 6, '#8e8472'); r(0, 32, 64, 8, '#5f8a4c'); r(20, 32, 24, 8, '#5f9bc4'); },
    pembrokeshire: function (d, r) { d.sky('#83c8ef', '#b3dff5'); d.sea(16, '#2a7fbe'); r(0, 14, 22, 26, '#6f8f53'); r(18, 18, 5, 22, '#7d6a52'); r(40, 22, 14, 6, '#6a6253'); r(46, 12, 3, 10, '#f4f4f4');
      r(45, 11, 5, 1, '#c8102e'); r(30, 30, 2, 3, '#222'); r(30, 32, 2, 1, '#f4f4f4'); r(32, 31, 1, 1, '#ff7a2f'); },
    aberystwyth: function (d, r) { d.sky('#9fd2f0', '#c9e6f6'); r(50, 6, 14, 24, '#5f8a4c'); ['#f3d6d6', '#d6e6f3', '#f3efc6', '#d6f3e0', '#e6d6f3'].forEach(function (c, i) { r(1 + i * 10, 14 + (i % 2), 9, 15 - (i % 2), c); r(1 + i * 10, 13 + (i % 2), 9, 1, '#5b5a63'); r(3 + i * 10, 17 + (i % 2), 2, 3, '#6f7f8f'); });
      r(0, 29, 64, 1, '#e8e8e8'); d.sea(30, '#3d8bc2'); r(30, 32, 34, 1.5, '#7a5c43'); },
    eryri: function (d, r) { d.sky('#a8cce6', '#d0e3ef'); d.peak(22, 5, 30, 18, '#5d6f63', '#f4f4f4'); d.peak(44, 9, 30, 16, '#6b7d6f', '#f4f4f4'); d.peak(62, 14, 30, 10, '#748676'); d.sea(30, '#3f7fae');
      r(0, 32, 24, 8, '#7a9a52'); d.castle(3, 25, 18, 7, '#b7ae9c'); r(2, 21, 5, 11, '#ada490'); r(16, 21, 5, 11, '#ada490'); r(4, 18, 1, 3, '#555'); r(5, 18, 3, 2, '#c8102e'); },
    causeway: function (d, r) { d.sky('#9fbcd2', '#c3d6e4'); d.sea(16, '#3a6f95', '#b5d1e3'); r(44, 6, 20, 26, '#4f6b48'); r(44, 12, 20, 20, '#5b5249');
      for (var i = 0; i < 11; i++) { var x = 2 + i * 4, top = 20 + (i * 7) % 5 + i * 0.7; r(x, top, 4, 40 - top, '#3c3a3d'); r(x, top, 4, 1, '#77747a'); r(x + 3, top + 1, 1, 40 - top, '#2a282b'); } },
    glencoe: function (d, r) { d.sky('#a9c4d8', '#cfdde8'); d.peak(16, 9, 30, 16, '#5e5f4f'); d.peak(42, 3, 30, 18, '#4a4f45'); d.ground(28, '#8a8f55'); r(36, 28, 5, 4, '#5f8fb0'); r(32, 32, 6, 4, '#5f8fb0'); r(27, 36, 7, 4, '#5f8fb0');
      r(9, 26, 9, 4, '#f4f4f4'); r(8, 24, 11, 2, '#3c3c3c'); r(12, 28, 2, 2, '#3c3c3c'); },
    fortwilliam: function (d, r) { d.sky('#a8c8de', '#d0e2ee'); d.peak(32, 3, 28, 30, '#5a6b5a', '#f6f6f6'); d.hill(26, 2, 8, 1, '#5f7f55'); d.sea(29, '#3f6f8f');
      for (var i = 0; i < 4; i++) { r(3 + i * 6, 25, 5, 4, '#efe9dc'); r(3 + i * 6, 24, 5, 1, '#4a4a4a'); } },
    skye: function (d, r) { d.sky('#9bbfd6', '#c8dbe7'); d.sea(22, '#3f7fa8'); d.peak(52, 6, 30, 16, '#6f8f53'); r(44, 10, 14, 6, '#5b5a52'); r(30, 6, 4, 22, '#4e4c46'); r(31, 3, 2, 3, '#4e4c46');
      r(23, 14, 3, 14, '#57554e'); d.hill(28, 2, 6, 0, '#6f9452'); },
    inverness: function (d, r) { d.sky('#a6c3d8', '#cbdce7'); d.hill(16, 3, 9, 0, '#4f6b48'); d.sea(22, '#2f4f6b', '#7f9fb5'); r(0, 27, 24, 13, '#6f8f53'); r(8, 12, 8, 16, '#8e8577');
      r(8, 11, 3, 1, '#8e8577'); r(13, 10, 3, 2, '#8e8577'); r(11, 16, 2, 3, '#3b342f'); r(15, 22, 9, 6, '#8e8577'); r(24, 26, 3, 2, '#2f5f3f'); r(29, 25, 4, 3, '#2f5f3f'); r(35, 22, 2, 6, '#2f5f3f'); r(35, 21, 4, 2, '#2f5f3f'); }
  };
  function paintTrip(g, w, hgt, id) {
    var P = PAINT[id]; if (!P) return false;
    var sx = w / 64, sy = hgt / 40;
    function r(x, y, ww, hh, c) { var X = Math.round(x * sx), Y = Math.round(y * sy); g.fillStyle = c; g.fillRect(X, Y, Math.max(1, Math.round((x + ww) * sx) - X), Math.max(1, Math.round((y + hh) * sy) - Y)); }
    var d = {
      sky: function (a, b) { r(0, 0, 64, 40, a); r(0, 14, 64, 26, b || a); },
      sun: function (x, y) { r(x, y, 5, 5, '#ffd46b'); },
      sea: function (y, c, hl) { r(0, y, 64, 40 - y, c); for (var k = 0; k < 7; k++) r(3 + k * 9, y + 2 + (k % 3) * 3, 4, 1, hl || '#d5eef9'); },
      ground: function (y, c) { r(0, y, 64, 40 - y, c); },
      peak: function (cx, top, base, half, c, snow) { for (var y = top; y < base; y++) { var ww = (y - top + 1) / (base - top) * half; r(cx - ww, y, ww * 2, 1, snow && y < top + (base - top) * 0.25 ? snow : c); } },
      hill: function (y, amp, per, ph, c) { for (var x = 0; x < 64; x += 2) { var t = y - Math.round(amp * Math.sin(x / per + ph)); r(x, t, 2, 40 - t, c); } },
      house: function (x, y, ww, hh, wall, roof) { r(x + 1, y - 4, ww - 2, 2, roof); r(x - 1, y - 2, ww + 2, 2, roof); r(x, y, ww, hh, wall); r(x + 2, y + 2, 2, 2, '#6f7f8f'); r(x + ww - 4, y + 2, 2, 2, '#6f7f8f'); r(x + ww / 2 - 1, y + hh - 4, 2, 4, '#5d4037'); },
      castle: function (x, y, ww, hh, c) { r(x, y, ww, hh, c); for (var i = 0; i < ww; i += 2) r(x + i, y - 1, 1, 1, c); r(x + ww / 2 - 1.5, y + hh - 4, 3, 4, '#3b342f'); },
      tree: function (x, y) { r(x, y, 4, 4, '#3f7a3f'); r(x + 1.5, y + 4, 1, 2, '#5d4037'); },
      sheep: function (x, y) { r(x, y, 3, 2, '#f4f1ea'); r(x + 3, y, 1, 1, '#333'); },
      wall: function (y, c) { for (var x = 0; x < 64; x += 3) r(x, y, 2, 1, c); }
    };
    P(d, r); return true;
  }
  function postcard(t) {
    var c = mk(64, 40), g = c.getContext('2d');
    var sky = function (a, b) { R(g, 0, 0, 64, 40, a); R(g, 0, 14, 64, 26, b); };
    if (paintTrip(g, 64, 40, t.id)) { /* drawn */ }
    else if (t.id === 'bristol') { sky('#8fd0f5', '#b9e3f7'); R(g, 0, 24, 18, 16, '#4f8a4f'); R(g, 46, 24, 18, 16, '#4f8a4f'); R(g, 18, 32, 28, 8, '#3d6f9e');
      R(g, 14, 10, 3, 16, '#d8cfc0'); R(g, 47, 10, 3, 16, '#d8cfc0'); R(g, 14, 21, 36, 2, '#6b5a4e');
      for (var x = 17; x < 47; x++) { var y = 11 + Math.round(Math.pow((x - 32) / 15, 2) * 9); R(g, x, y, 1, 1, '#6b5a4e'); if (x % 3 === 0) R(g, x, y, 1, 21 - y, '#9a8b7e'); } }
    else if (t.id === 'bath') { sky('#a8d8f0', '#cfe9f5'); for (var i = 0; i < 4; i++) { R(g, 2 + i * 16, 12 + (i % 2) * 3, 14, 28, '#e4c68b'); for (var w = 0; w < 3; w++) for (var r = 0; r < 3; r++) R(g, 4 + i * 16 + w * 4, 16 + (i % 2) * 3 + r * 7, 2, 4, '#7b6a52'); } R(g, 0, 36, 64, 4, '#8c7a5a'); }
    else if (t.id === 'cornwall') { sky('#7cc7ef', '#a9dcf3'); R(g, 0, 20, 64, 20, '#2f86c4'); R(g, 0, 31, 64, 9, '#e8d6a4'); R(g, 44, 12, 20, 22, '#6f8f53'); R(g, 50, 9, 14, 6, '#6f8f53');
      for (var k = 0; k < 6; k++) R(g, 3 + k * 7, 24 + (k % 2) * 3, 4, 1, '#d5eef9'); R(g, 10, 6, 6, 6, '#ffd46b'); }
    else if (t.id === 'london') { sky('#f3a96b', '#f9cf8f'); R(g, 0, 30, 64, 10, '#4b6f9a'); R(g, 0, 26, 64, 4, '#7a6a5e'); R(g, 26, 4, 8, 26, '#c7a46a'); R(g, 28, 0, 4, 5, '#8c6f44');
      R(g, 27, 8, 6, 6, '#f6efd9'); R(g, 29, 10, 1, 2, '#333'); R(g, 30, 10, 2, 1, '#333'); R(g, 6, 18, 14, 8, '#a98f66'); R(g, 42, 16, 16, 10, '#a98f66'); }
    else if (t.id === 'stonehenge') { sky('#b5cfe0', '#d9e6ee'); R(g, 0, 26, 64, 14, '#7da45a'); [[8, 14], [18, 12], [30, 14], [42, 12], [52, 14]].forEach(function (s, n) { R(g, s[0], s[1], 5, 26 - s[1] + 2, '#9a9a92'); R(g, s[0] + 1, s[1] + 2, 1, 8, '#7d7d76'); if (n < 4 && n % 2 === 0) R(g, s[0] - 1, s[1] - 2, 17, 3, '#8b8b84'); }); }
    else if (t.id === 'reading') { sky('#a9d4ee', '#cfe6f3'); R(g, 0, 31, 64, 9, '#4f7fae'); for (var w = 3; w < 64; w += 9) R(g, w, 34, 5, 1, '#cfe3f1');
      for (var bh = 0; bh < 5; bh++) { R(g, 2 + bh * 12, 15 + (bh % 2) * 2, 11, 16 - (bh % 2) * 2, '#b0563f'); R(g, 2 + bh * 12, 13 + (bh % 2) * 2, 11, 2, '#5d4037'); R(g, 4 + bh * 12, 19 + (bh % 2) * 2, 2, 3, '#f6efc6'); R(g, 8 + bh * 12, 19 + (bh % 2) * 2, 2, 3, '#f6efc6'); }
      R(g, 40, 25, 14, 5, '#6b6f75'); R(g, 42, 21, 9, 4, '#3a3d42'); R(g, 49, 19, 4, 4, '#3a3d42'); R(g, 43, 25, 2, 2, '#3a3d42'); R(g, 49, 25, 2, 2, '#3a3d42'); }
    else if (t.id === 'costco') { sky('#9fd3f2', '#cbe7f7'); R(g, 0, 30, 64, 10, '#5d6168'); for (var l = 2; l < 64; l += 8) R(g, l, 34, 4, 1, '#e8e8e8'); R(g, 6, 12, 52, 18, '#c9cdd2'); R(g, 6, 12, 52, 4, '#d23b3b'); R(g, 6, 16, 52, 2, '#2f5fb3'); R(g, 28, 22, 8, 8, '#3a3f47'); }
    else { sky('#9fd3f2', '#cbe7f7'); R(g, 0, 30, 64, 10, '#5d6168'); R(g, 8, 10, 48, 20, '#2c5fb2'); R(g, 8, 14, 48, 3, '#f4cf3a'); R(g, 28, 22, 8, 8, '#1d3f7a'); for (var q = 2; q < 64; q += 10) R(g, q, 35, 5, 1, '#f4cf3a'); }
    R(g, 0, 0, 64, 1, '#ffffff66'); R(g, 0, 39, 64, 1, '#00000033');
    return c;
  }

  /* ------------------------------------------------------------------ small actions on things in the rooms */
  // what he's been listening to lately (titles and artists only; the 'hook' is just the title sung back)
  var SONGS = [['oh yeah?', 'Steve Lacy', 'Oh yeah?'], ['Lies (feat. Lana Del Rey)', 'Zach Bryan / Lana Del Rey', 'Lies…'], ['Patient Zero', 'Taylor Swift', 'Patient zero~'],
    ['Babydoll', 'Jamie Miller', 'Babydoll~'], ['Stop The Wedding!', 'Ashe', 'Stop the wedding!'], ['Paloma Blanca', 'George Baker Selection', 'Paloma Blanca~'],
    ['一条日光大道 (Live)', '齐豫', '一条日光大道～'], ['Young Turks', 'Rod Stewart', 'Young Turks!'], ['橘子酸 sour orange', '那艺娜', '橘子酸～'], ['Peaches', '', 'Peaches~'], ['Zombieboy', 'Lady Gaga', 'Zombieboy~']];
  function song() { return pick(SONGS); }
  function nowPlaying(sg, radio) { var who = sg[1] ? ' · ' + sg[1] : ''; toast((radio ? '📻 On the radio: ' : '🎧 Now playing: ') + sg[0] + who, (radio ? '📻 车载电台：' : '🎧 正在听：') + sg[0] + who); }
  var GAMES_BY = {}; GAMES.forEach(function (g) { GAMES_BY[g.id] = g; });
  function need(fn) { return function () { if (S.job) return say('At work. Later.', '在上班呢，等会儿'); if (S.asleep) return say(ASLEEP[0], ASLEEP[1]); if (busy()) return; fn(); render(); save(); }; }
  function soft(fn) { return function () { fn(); render(); save(); }; }
  function canClaim() { var d = daily(); return !d.claimed && d.feed >= 2 && d.study >= 2 && d.play >= 1; }
  function hamsterLow() { return S.furniture.includes('hamster') && (S.hamsterFood < 30 || S.hamsterWater < 30 || S.hamsterClean < 30); }
  function lampLit() { return S.devices.includes('light') && (S.lamp > 0 || (S.autoLight && hourKind() !== 'day')); }
  function toggleLamp() { var on = !lampLit(); S.lamp = on ? 100 : 0; S.autoLight = false; toast(on ? 'Light on' : 'Light off', on ? '开灯' : '关灯'); }
  function toggleHeater() {
    if (!S.heater && S.coins <= 0) return say('No coins left for the electricity…', '没钱交电费了……');
    S.heater = !S.heater; toast(S.heater ? 'Heater on · 2 🪙 an hour' : 'Heater off', S.heater ? '暖气开了 · 每小时 2 🪙' : '暖气关了');
    if (S.heater) say("I'm warm, and my electricity meter is happy.", '暖和是暖和，电表也挺开心'); else say("I'll just put another layer on.", '穿个衣服得了');
  }
  // the smart plug powers the TV, which wakes up on this photo
  var tvPic = new Image(); tvPic.src = 'assets/img/pocket-tv.jpg';
  function togglePlug() { S.plugOn = !S.plugOn; toast(S.plugOn ? '📺 Plug on: the TV wakes up on… this' : 'Plug off', S.plugOn ? '📺 插座打开：电视一亮就是……这张' : '插座关闭'); }
  function defrost() { if (weather() === 'snow' && S.defrostDay !== dayKey()) { S.defrostDay = dayKey(); S.energy = clamp(S.energy - 3); setTimeout(function () { toast('❄️ Scraped the ice off the windscreen first', '❄️ 先给挡风玻璃除了霜'); }, 700); } }
  function lookOutside() {
    var w = weather(), tod = hourKind();
    if (w === 'snow') { var sn = pick([['Snow! The whole of Bristol will grind to a halt.', '下雪了！布里斯托又要全城瘫痪了'], ['Snow. Have to defrost the car before driving.', '下雪了，开车前得先除霜']]); return say(sn[0], sn[1]); }
    var l = tod === 'night' ? ['Stars are out. Research time?', '星星出来了，该搞科研了？'] : tod === 'dusk' ? ['Pretty sunset tonight.', '今天的晚霞真好看。'] :
            w === 'rain' ? ['Bristol rain, as usual.', '布里斯托又下雨了。'] : w === 'cloud' ? ['Grey sky. Classic UK.', '阴天，经典英国。'] : ['Sunny! Perfect for a photo walk.', '大晴天，适合扫街拍照！'];
    say(l[0], l[1]);
  }
  function tellTime() { var s = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); say("It's " + s, '现在 ' + s); }
  function airCheck() { var l = S.clean >= 50 ? ['Air quality: good.', '空气质量：良好。'] : ['Why is the TVOC so high again?', 'TVOC咋又这么高']; say(l[0], l[1]); }
  function waterPlant() {
    var age = Math.floor((Date.now() - S.born) / DAY) + 1;
    if (S.plantDay === dayKey()) return say('Already watered today.', '今天已经浇过水了。');
    S.plantDay = dayKey(); S.mood = clamp(S.mood + 3); say('Day ' + age + ' together. It keeps growing!', '在一起的第 ' + age + ' 天，它还在长！'); render(); save();
  }
  function readBook() {
    start('read', 2000); apply({ mood: 6, energy: -2 });
    var l = pick([['Fugui, you poor thing. — To Live', '福贵儿，你好惨 ——《活着》'], ['One tree becomes a forest. — The Secrets of Plants', '独木成林 ——《植物的奥秘》'], ["How's the Elephant's Foot doing now? — Chernobyl", '大象腿现在怎么样了 ——《切尔诺贝利》']]); say(l[0], l[1]);
  }
  function medicine() { if (!S.sick) return say("I'm not sick, why would I take medicine?", '我没病吃什么药'); gpMenu(); }
  function catchCold(t, why, quiet) { if (S.sick) return; S.sick = true; S.sickAt = t || Date.now(); S.colds = (S.colds || 0) + 1; note('event', why[0], why[1], t); if (!quiet) say("I think I'm coming down with something.", '感觉我要感冒了', 3200); }
  function gpMenu() {
    showMenu({ fn: gpMenu, icon: '🩺', en: 'Feeling ill', zh: '生病了', info: [L('The NHS: free, if you can get an appointment.', 'NHS：免费，前提是你约得上。')], items: [
      { icon: '📞', en: 'Ring the GP at 8am', zh: '早上八点打电话约 GP', sub: ['Free · if you get through', '免费 · 看运气'], close: true, act: function () {
        if (chance(0.45)) { note('event', 'got a GP appointment and felt better', '约上了 GP，看完好多了'); doFeed(DOCTOR); }
        else { S.mood = clamp(S.mood - 6); note('event', 'rang the GP: no appointments for three weeks', '给 GP 打电话：三周后才有号'); start('no', 700); say('Number 37 in the queue. Next appointment: three weeks. Brilliant.', '排第 37 位，下一个号三周后，绝了', 3600); } } },
      { icon: '☎️', en: 'Call NHS 111', zh: '打 NHS 111', sub: ['Advice only', '只能给建议'], close: true, act: function () { S.mood = clamp(S.mood + 2); say('NHS 111 says: rest, fluids and paracetamol. Basically hot water.', '111 说：休息、多喝水、吃扑热息痛。说白了就是多喝热水', 3600); } },
      { icon: '💊', en: 'Paracetamol from Boots', zh: '去 Boots 买扑热息痛', sub: ['8 🪙 · works', '8 🪙 · 管用'], disabled: !S.cheat && S.coins < 8, close: true, act: function () { spend(8); note('buy', 'bought paracetamol at Boots', '在 Boots 买了扑热息痛'); doFeed(DOCTOR); } }
    ] });
  }
  function refuel() {
    if (S.fuel >= 100) return say('The tank is full.', '油是满的。');
    if (S.coins < 20) return say('Need 20 coins to refuel.', '加油要 20 金币。');
    spend(20); S.fuel = 100; toast('⛽ Fuel 100%', '⛽ 油量 100%');
  }
  function washCar() {
    if (S.carClean >= 100) return say('Already shiny.', '已经很干净了。');
    if (S.coins < 5) return say('Need 5 coins.', '洗车要 5 金币。');
    spend(5); S.carClean = 100; toast('🧽 Shiny!', '🧽 洗干净了！'); say('Dirty outside is fine. Clean inside is a must.', '外面可以脏，里面必须干净');
  }
  function serviceCar() {
    if (!S.serviceKm) return say('Just had a service.', '刚保养过。');
    var cost = S.oil > 0 ? 10 : 30;
    if (S.coins < cost) return say('A service costs ' + cost + ' coins.', '保养要 ' + cost + ' 金币。');
    if (S.oil > 0) S.oil--; spend(cost); S.serviceKm = 0; toast('🔧 Serviced · ' + cost + ' 🪙', '🔧 保养完成 · ' + cost + ' 🪙');
  }
  function hamsterCare(k) {
    S[k] = 100;
    if (S.hamsterFood >= 90 && S.hamsterWater >= 90 && S.hamsterClean >= 90 && S.hamsterDay !== dayKey()) {
      var y = new Date(Date.now() - DAY), yesterday = y.getFullYear() + '-' + (y.getMonth() + 1) + '-' + y.getDate();
      S.hamsterStreak = S.hamsterDay === yesterday ? S.hamsterStreak + 1 : 1; S.hamsterDay = dayKey(); S.hamsterCareDays++; note('hamster', 'looked after Guyukao', '照顾谷雨靠');
    }
  }
  function wear(i) { S.outfit = i; if (!S.asleep) { start('spin', 800); say(OUTFITS[i].en, OUTFITS[i].zh); } }
  var INTRO = {
    forestdean: ['Forest of Dean. Trees all the way down.', '迪恩森林，全是树'], bourton: ['Bourton-on-the-Water. Tiny bridges, lots of ducks.', '水上伯顿，小桥好多，鸭子更多'], exeter: ['Exeter Cathedral. Quiet and very old.', '埃克塞特大教堂，安静又古老'], bournemouth: ['Bournemouth beach. Miles of sand.', '伯恩茅斯海滩，沙滩好长'], newforest: ['New Forest ponies just wander about. Do not feed them.', '新森林的小马到处溜达，不能喂'], oxford: ['Oxford. Dreaming spires everywhere.', '牛津，到处都是梦幻尖塔'], highclere: ['Highclere Castle. Feeling very Downton Abbey.', '海克利尔城堡，唐顿庄园的感觉'], cambridge: ['Punting past King\'s College. Trying not to fall in.', '在国王学院前撑篙，努力别掉下去'], altontowers: ['Alton Towers! Screaming is allowed.', '奥尔顿塔主题乐园！可以尖叫'], nottingham: ['Nottingham. Robin Hood says hi.', '诺丁汉，罗宾汉向你问好'], liverpool: ['Liverpool waterfront. The Liver Birds are watching.', '利物浦码头，利物鸟在盯着我'], blackpool: ['Blackpool Tower. Chips by the sea.', '黑潭塔，海边吃薯条'], leeds: ['Leeds. Big town hall, bigger shopping arcades.', '利兹，市政厅好大，商场拱廊更大'], durham: ['Durham Cathedral over the river. Hogwarts vibes.', '达勒姆大教堂在河上面，霍格沃茨既视感'], newcastle: ['The Tyne Bridge! Like a little Sydney Harbour.', '泰恩桥！像个小号悉尼海港大桥'], llangollen: ['Walking over the aqueduct. Do not look down.', '走过水道桥，千万别往下看'], portmeirion: ['Portmeirion. Did I accidentally drive to Italy?', '波特梅里恩，我是不是开到意大利了'], llandudno: ['Llandudno pier and the Great Orme. Proper Victorian seaside.', '兰迪德诺栈桥和大奥姆角，正宗维多利亚海滨'], anglesey: ['South Stack lighthouse on Anglesey. Windy.', '安格尔西岛的南栈灯塔，风好大'], edinburgh: ['Edinburgh Castle up on the rock. Very dramatic.', '爱丁堡城堡立在岩石上，好有气势'], glasgow: ['Glasgow. The Clyde is wide and the people are friendly.', '格拉斯哥，克莱德河好宽，人也热情'], lochlomond: ['Loch Lomond. The bonnie banks are real.', '罗蒙湖，湖光山色真的美'],
    bristol: ['The suspension bridge never gets old.', '克利夫顿吊桥怎么看都不腻'], costco: ['Trolley the size of my car.', '这购物车比我车还大'], ikea: ['In for one lamp, out with a trolley.', '进去买个灯，出来一车东西'],
    bath: ['All that honey-coloured stone. Very Bath.', '满城的蜜色石头，巴斯就是好看'], weston: ['Sea, sand and a very long pier.', '海边、沙滩，还有一条老长的栈桥'],
    glastonbury: ['Climbed the Tor. You can see for miles up here.', '爬上山顶塔了，能看出去老远'], cheltenham: ['Cheltenham is posh. Even the houses wear white.', '切尔滕纳姆真讲究，房子都穿白衣服'],
    swindon: ['Survived the Magic Roundabout. Five roundabouts in one.', '活着开过了魔幻环岛，一个环岛套五个'], cotswolds: ['Cotswolds villages look like a postcard.', '科茨沃尔德的小村子跟明信片一样'],
    stonehenge: ['How did they even move these stones?', '这些石头当年到底怎么搬过来的'], jurassic: ['Durdle Door. The sea punched a hole in the cliff.', '杜德尔门，海水把悬崖打穿了个洞'],
    dartmoor: ['Wild ponies and granite tors everywhere.', '到处都是野马和花岗岩石堆'], newquay: ['Proper surf at Newquay.', '纽基的浪真大，冲浪的人好多'], cornwall: ['Cornwall sea is so blue.', '康沃尔的海蓝得不像话'],
    reading: ['Reading! Off to find Liam.', '到雷丁了，找李阿母去！'], windsor: ['Windsor Castle is enormous.', '温莎城堡太大了'], london: ['London traffic. Never again. Until next time.', '伦敦堵车，再也不来了，下次还来'],
    southend: ['The longest pleasure pier in the world.', '世界上最长的游乐栈桥'], canterbury: ['Canterbury Cathedral is gorgeous.', '坎特伯雷大教堂真漂亮'],
    birmingham: ['More canals than Venice, apparently.', '听说伯明翰的运河比威尼斯还多'], leicester: ['Leicester clock tower, right in the middle of town.', '莱斯特的钟楼就在市中心'],
    shrewsbury: ['Black and white Tudor houses everywhere.', '满街都是黑白木筋老房子'], chester: ['Walked on the old city walls.', '在切斯特的古城墙上走了一圈'],
    peak: ['The Peak District edges are wild.', '峰区的岩壁真野'], manchester: ['Manchester. It is raining, of course.', '曼彻斯特，果然在下雨'],
    yorkshire: ['Stone walls and sheep as far as you can see.', '石头墙和羊，一眼望不到头'], lakes: ['The Lake District is unreal.', '湖区美得不真实'],
    cardiff: ['Cardiff Castle, right in the city.', '加的夫城堡就在市中心'], brecon: ['Pen y Fan. Windy up there.', '上了 Pen y Fan，山顶风好大'], swansea: ['Swansea Bay sweeps all the way to Mumbles.', '斯旺西海湾一路弯到 Mumbles 灯塔'],
    elan: ['The Elan Valley dam is huge!', '伊兰谷水坝真宏伟！'], gower: ["Rhossili Bay. Worm's Head is out there.", '罗斯西利海湾，远处就是蠕虫头'], aberystwyth: ['Colourful houses all along the seafront.', '海边一排彩色的房子'],
    pembrokeshire: ['Cliffs, lighthouses and puffins.', '悬崖、灯塔，还有海鹦'], eryri: ['Snow on the Eryri peaks. Beautiful.', '史诺多尼亚的山顶有雪，真好看'],
    causeway: ['Forty thousand stone columns. Nature is showing off.', '四万根石柱，大自然在炫技'], glencoe: ['Glencoe is moody and massive.', '格伦科的山又大又有气势'],
    fortwilliam: ['Ben Nevis, the highest mountain in Britain.', '本尼维斯山，英国最高峰'], inverness: ['Loch Ness. Looking for Nessie.', '尼斯湖，找找水怪在不在'], skye: ['The Scottish mountains are stunning.', '苏格兰的雪山真漂亮']
  };
  function roadTrip(t) {
    if (S.job) return say('At work. Later.', '在上班呢，等会儿');
    if (S.sick) return refuse('Not feeling well…', '不太舒服……');
    var far = t.km >= 600;
    if (S.energy < (far ? 40 : 20) || S.hunger < 20) return refuse(far ? 'That is a whole day of driving. Need more energy.' : 'Too tired for a road trip', far ? '要开一整天呢，精力不够' : '太累了，不想开远途');
    var need = t.km * .12, stops = need > S.fuel && t.km >= 300 ? Math.ceil((need - S.fuel) / 90) : 0, f0 = S.fuel;
    if (stops && !S.cheat && S.coins < stops * 20) return refuse('Need ' + stops * 20 + ' coins for fuel stops', '路上要加油，得 ' + stops * 20 + ' 金币');
    S.fuel += stops * 90; if (!driveCar(t.km)) { S.fuel = f0; return; } S.fuel = Math.min(100, S.fuel); if (stops) spend(stops * 20); defrost();
    S.scene = 'travel'; S.lastTrip = t.id; hov = sel = null; if (!S.visits.includes(t.id)) { S.visits.push(t.id); earn(10); setTimeout(function () { regionCheck(false); }, 5200); }
    snap('trip', t.en, t.zh, t.id);
    S.lastOut = S.lastDrive = Date.now(); if (t.id === 'costco') S.costco++;
    var intro = INTRO[t.id]; postMe('📍 ' + t.en + '. ' + (intro ? intro[0] : 'Worth the drive.'), '📍 ' + t.zh + '。' + (intro ? intro[1] : '值得开这一趟'), Date.now());
    if (intro && t.id !== 'reading') setTimeout(function () { if (S.scene === 'travel') say(intro[0], intro[1], 3400); }, 3300);
    if (chance(0.4)) { var rs = song(); setTimeout(function () { nowPlaying(rs, true); }, 1500); }
    if (t.id === 'reading') {
      var lo = friend('gaoqi'); lo.close = Math.min(100, lo.close + 15); lo.last = Date.now();
      S.chat.unshift({ t: lo.last, f: 'gaoqi', en: 'Drove to Reading to see Liam', zh: '开车去雷丁找李阿母' }); S.chat = S.chat.slice(0, 80);
      note('friend', 'drove to Reading to see Liam', '开车去雷丁找了李阿母', lo.last, 'gaoqi');
      apply({ mood: 30, energy: -20, hunger: -12 }); start('drive', 3200); say('Reading! Off to find Liam.', '到雷丁了，找李阿母去！', 3200); return;
    }
    var car = S.car === 'audi' ? ['the Audi', '奥迪'] : ['the Jazz', 'Jazz']; note('out', 'drove ' + car[0] + ' to ' + t.en, '开' + car[1] + '去了趟' + t.zh);
    apply(far ? { mood: 30, energy: -35, hunger: -20 } : { mood: 20, energy: -15, hunger: -10 }); start('drive', 3200); if (S.freshUntil > Date.now()) S.mood = clamp(S.mood + 5);
    if (t.id === 'causeway') say('Drove up to Cairnryan and took the ferry over.', '开到凯恩莱恩，坐渡轮过去的');
    else if (stops) say('Stopped for fuel ' + stops + (stops > 1 ? ' times' : ' time') + ' on the way.', '路上加了 ' + stops + ' 次油');
    else if (weather() === 'rain' && chance(0.7)) { if (S.wipers > 0) { S.wipers--; S.mood = clamp(S.mood + 5); say('New wiper blades. Crystal clear in the rain.', '新雨刷就是好使，下雨也看得清清楚楚'); } else { S.mood = clamp(S.mood - 4); say("These wipers just smear everything.", '这破雨刷刮不干净啊，得换了'); } }
    else if (S.freshUntil > Date.now() && chance(0.35)) { S.mood = clamp(S.mood + 5); say('The car smells nice.', '车里香香的，开着舒服'); }
    else if (t.km >= 100 && chance(0.5)) { var cl = carLine(t.km); say(cl[0], cl[1]); } else say('Postcard from ' + t.en + '!', '来自' + t.zh + '的明信片！');
  }
  function journal() { return JOURNALS.find(function (j) { return j.id === S.journal; }) || JOURNALS[0]; }
  function submitPaper() {
    var j = journal();
    if (S.research >= 100 && !S.reviewAt) { S.research = 0; S.reviewAt = Date.now() + j.minutes * 60000; S.reviewJournal = j.id; S.reviewNotice = 0; note('event', 'submitted a paper to ' + j.en, '投了一篇论文到 ' + j.zh); if (j.id === 'tmech') say('TMECH, please take my paper.', 'TMECH能不能收留一下我'); else say('Fingers crossed 🤞', '祈祷一下 🤞'); }
  }
  function reviewText() {
    var n = Math.max(0, Math.ceil((S.reviewAt - Date.now()) / 1000)), lj = JOURNALS.find(function (j) { return j.id === S.lastJournal; }) || JOURNALS[0], mm = Math.floor(n / 60) + ':' + ('0' + n % 60).slice(-2);
    return S.reviewAt ? '⏳ ' + L('Under review · ' + mm, '审稿中 · ' + mm)
      : S.reviewNotice === 1 ? '🎉 ' + L('Accepted at ' + lj.en + '! +' + lj.reward + ' coins', '被 ' + lj.zh + ' 接收！+' + lj.reward + ' 金币')
      : S.reviewNotice === 3 ? '📭 ' + L('Rejected. Fine, another journal it is.', '被拒稿了。没事儿，换一家。')
      : S.reviewNotice === 2 ? '✍️ ' + L('Revisions requested. Research kept at 60+.', '需要返修，研究成果保留在 60 以上。')
      : '📭 ' + L('No paper under review.', '暂无审稿中的论文。');
  }

  /* ------------------------------------------------------------------ on-screen menus */
  var DEV_ICON = { ha: '🗄️', light: '💡', heater: '🔥', echo: '🔊', screen: '🖥️', air: '🌬️', plug: '🔌' };
  var GADGET_ICON = { walkman: '📼', thinkpad: '💻', garmin: '⌚', esp32: '🧩', epaper: '📟', nokia: '📱', camera: '📷', ps5: '🎮', printer: '🖨️', radio: '📻', ipod: '🎵', minidisc: '💿', discman: '📀', gameboy: '👾', kindle: '📖', rpi: '🍓', keyboard: '⌨️', scope: '📈', cassette: '📼', polaroid: '📸', flipper: '🐬', espscreen: '🖥️' };
  var BADGE_ICON = { grind: '💼', firstmeal: '🍚', scholar: '📚', doctor: '🎓', paper: '📄', rich: '💰', friend: '🤝', home: '🛋️', week: '📆', nightowl: '🦉', refuse: '🏖️', crash: '💥', reviewer: '🧐', driver: '🚗', traveller: '🗺️', gadgets: '🎧', smart: '💡', hamcare: '🐹', electric: '⚡', eternal: '♾️', autonomous: '🤖', ewaste: '🗑️', esp32all: '🧩', nightsci: '🌌', nodaystudy: '😎', schrodinger: '🐈', r2nightmare: '👹', eardone: '👂', audi: '🚘', costco: '🛒', popla: '⚖️', carnivore: '🥩', saver: '🧣', dust: '🕸️', fullauto: '🏠', whatever: '🤷' };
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
  M.fridge = function () {
    var items = foodTiles(['apple', 'cake', 'soy', 'milktea', 'beer', 'veg']);
    foodTiles(['csoy', 'ccake']).forEach(function (f, k) { var key = ['soy', 'cake'][k], n = S.pantry[key] || 0; f.sub = [n + ' left · Costco', '还剩 ' + n + ' 份 · Costco']; f.disabled = !n; items.push(f); });
    showMenu({ fn: M.fridge, icon: '🧊', en: 'Fridge', zh: '冰箱', info: [L('Snacks and cold things. Costco stuff runs out.', '零食和冷饮。Costco 买的吃完就没了。')], items: items });
  };
  M.stove = function () {
    var items = foodTiles(['pork', 'stew', 'rice', 'kungpao', 'guobaorou', 'hotpot']);
    foodTiles(['dumpling', 'chilipork', 'scallion']).forEach(function (f, k) { var n = S.pantry[['dumpling', 'chili', 'scallion'][k]] || 0; if (!n) return; f.sub = [n + ' left', '还剩 ' + n + ' 份']; items.push(f); });
    var beef = S.pantry.beef || 0, st = foodTiles(['steak'])[0]; st.sub = [beef + ' left · Costco', '还剩 ' + beef + ' 顿 · Costco']; st.disabled = !beef; items.push(st);
    items.push({ icon: '🤔', en: 'What do you fancy?', zh: '问他想吃啥', act: askFood });
    showMenu({ fn: M.stove, icon: '🍳', en: 'Stove', zh: '灶台', info: [L('A proper meal. Every one leaves dirty dishes in the sink.', '做顿正经饭。每顿饭都会在水槽里留下脏碗。')], items: items });
  };
  function askFood() {
    if (chance(0.7)) { S.whatever++; return say("Whatever, anything's fine, you decide.", '随便，都行，你定'); }
    S.whatever = 0; var o = FOODS_BY[pick(['pork', 'stew', 'guobaorou', 'hotpot', 'kungpao'])]; say('Hmm… ' + o.en + '. I miss proper Northeastern food.', '嗯……' + o.zh + '。想吃顿正经东北菜');
  }
  M.kettle = function () { showMenu({ fn: M.kettle, icon: '☕', en: 'Kettle', zh: '水壶', items: foodTiles(['coffee', 'tea']) }); };
  M.tv = function () { showMenu({ fn: M.tv, icon: '📺', en: 'TV & PS5', zh: '电视和 PS5', cls: S.plugOn ? 'tv-on' : '',
    info: S.plugOn ? ['<img class="pj-tv-photo" src="assets/img/pocket-tv.jpg" alt="Photo on the TV / 电视上的照片">'] : null,
    items: ['game', 'music'].map(playTile) }); };
  M.daily = function (back) {
    eventOfDay(); var d = daily(), got = S.giftDay === dayKey(), self = function () { M.daily(back); };
    showMenu({ fn: self, back: back, icon: '📅', en: 'Today', zh: '今天',
      info: S.events.slice(0, 3).map(function (e) { return '• ' + L(e.en, e.zh) + (e.reward ? ' <b>+' + e.reward + ' 🪙</b>' : ''); }),
      items: [task('🍜', 'Eat twice', '吃两顿饭', d.feed, 2), task('💻', 'Study twice', '学习两次', d.study, 2), task('🎮', 'Play once', '玩一次', d.play, 1),
        { icon: '🎁', en: d.claimed ? 'Claimed' : 'Claim 25 🪙', zh: d.claimed ? '已领取' : '领取 25 🪙', on: d.claimed, disabled: !canClaim(), awake: false,
          act: function () { if (canClaim()) { daily().claimed = true; earn(25); toast('+25 🪙', '+25 🪙'); } } },
        { icon: '📔', en: "Jelly's diary", zh: '金桔日记', awake: false, act: function () { M.diary(self); } },
        { icon: '✅', en: got ? 'Checked in' : 'Check in +15 🪙', zh: got ? '已签到' : '签到 +15 🪙', on: got, disabled: got, awake: false,
          act: function () { if (S.giftDay !== dayKey()) { S.giftDay = dayKey(); earn(15); toast('+15 🪙', '+15 🪙'); } } }] });
  };
  M.badges = function (back) {
    showMenu({ fn: function () { M.badges(back); }, back: back, icon: '🏆', en: 'Achievements · ' + S.badges.length + '/' + BADGES.length, zh: '成就 · ' + S.badges.length + '/' + BADGES.length, cols: 5, cls: 'small',
      items: BADGES.map(function (b) { var got = S.badges.includes(b[0]); if (!got && b[4]) return { icon: '❔', en: '??? hidden', zh: '？？？隐藏成就', dim: true }; return { icon: got ? BADGE_ICON[b[0]] || '🏅' : '🔒', en: b[1], zh: b[2], on: got, dim: !got }; }) });
  };
  var SEEDS = { chili: ['Chillies', '辣椒', '🌶️'], scallion: ['Spring onions', '葱', '🧅'] };
  function gardenTick(t) {
    (S.garden || []).forEach(function (g) { if (!g.kind || g.stage >= 3) return; if (t - g.water > 36 * HOUR) { g.dry = true; return; } g.dry = false; if (t - g.grown >= 12 * HOUR) { g.stage++; g.grown = t; } });
  }
  function gardenAlert() { return (S.garden || []).some(function (g) { return g.kind && (g.stage >= 3 || Date.now() - g.water > 20 * HOUR); }); }
  function garden(t) { // two planters on the living-room windowsill
    rect(3, 24, 26, 2, '#8a6240');
    (S.garden || []).forEach(function (g, k) {
      var gx = 4 + k * 13; rect(gx, 26, 11, 4, '#c0663f'); rect(gx, 26, 11, 1, '#a85433'); if (!g.kind) return;
      var col = g.dry ? '#a8a060' : '#4f9a4f', hgt = 2 + g.stage * 3;
      if (g.kind === 'scallion') for (var b = 0; b < 4; b++) rect(gx + 2 + b * 2, 26 - hgt + (b % 2), 1, hgt - (b % 2), b % 2 ? '#6dbb5c' : col);
      else { rect(gx + 5, 26 - hgt, 1, hgt, col); rect(gx + 2, 26 - hgt + 2, 7, 1, col); if (g.stage >= 2) { rect(gx + 3, 26 - hgt, 5, 2, '#6dbb5c'); } if (g.stage >= 3) { rect(gx + 2, 26 - hgt + 3, 1, 3, '#e0453a'); rect(gx + 8, 26 - hgt + 3, 1, 3, '#e0453a'); rect(gx + 5, 26 - hgt + 4, 1, 2, '#e0453a'); } }
    });
  }
  M.garden = function () {
    if (!S.garden || !S.garden.length) S.garden = [{}, {}];
    var items = [];
    S.garden.forEach(function (g, k) {
      if (!g.kind) Object.keys(SEEDS).forEach(function (kind) { var sd = SEEDS[kind]; items.push({ icon: sd[2], en: 'Plant ' + sd[0].toLowerCase() + ' (pot ' + (k + 1) + ')', zh: '在 ' + (k + 1) + ' 号盆种' + sd[1], sub: ['Seeds 5 🪙', '种子 5 🪙'], disabled: !S.cheat && S.coins < 5, awake: false,
        act: function () { spend(5); var now = Date.now(); S.garden[k] = { kind: kind, planted: now, water: now, grown: now, stage: 0 }; note('event', 'planted ' + sd[0].toLowerCase() + ' on the windowsill', '在窗台种了' + sd[1]); say('Grow, little ones.', '快快长大'); render(); save(); M.garden(); } }); });
      else { var sd = SEEDS[g.kind], ready = g.stage >= 3;
        items.push({ icon: sd[2], en: sd[0] + (ready ? ' · ready!' : ' · stage ' + (g.stage + 1) + '/4'), zh: sd[1] + (ready ? ' · 可以收了！' : ' · 第 ' + (g.stage + 1) + '/4 阶段'), sub: ready ? ['Harvest', '收获'] : g.dry ? ['Thirsty! Water me', '渴了！快浇水'] : ['Water', '浇水'], on: ready, bar: ready ? 100 : (g.stage / 3) * 100, awake: false,
          act: function () {
            if (ready) { var key = g.kind === 'chili' ? 'chili' : 'scallion'; S.pantry[key] = (S.pantry[key] || 0) + 3; S.garden[k] = {}; S.harvests = (S.harvests || 0) + 1; postMe(g.kind === 'chili' ? '🌶️ Home-grown chillies. Farmer era.' : '🧅 Home-grown spring onions. Farmer era.', g.kind === 'chili' ? '🌶️ 自己种的辣椒，农场主上线' : '🧅 自己种的葱，农场主上线'); note('event', 'harvested home-grown ' + sd[0].toLowerCase(), '收获了自己种的' + sd[1]); say('Home-grown! Three meals worth, check the stove.', '自己种的！够做三顿，去灶台看看'); }
            else { g.water = Date.now(); g.dry = false; S.mood = clamp(S.mood + 2); say('Watered.', '浇好水了'); }
            render(); save(); M.garden(); } }); }
    });
    showMenu({ fn: M.garden, icon: '🪴', en: 'Windowsill garden', zh: '窗台小菜园', info: [L('Water once a day; they grow every 12 hours and are ready after four stages.', '每天浇一次水，每 12 小时长一截，长满四个阶段就能收。')], items: items });
  };
  function hamsterNap() { var hr = new Date().getHours(); return hr >= 7 && hr < 19; }
  M.hamster = function () {
    if (hamsterNap() && chance(0.4)) say('Shh. Guyukao sleeps all day and parties all night.', '嘘，谷雨靠白天睡觉，晚上才开始蹦迪');
    showMenu({ fn: M.hamster, icon: '🐹', en: 'Hamster', zh: '仓鼠', info: [L('Care streak: ' + S.hamsterStreak + ' days. Hamsters here never die.', '连续照顾 ' + S.hamsterStreak + ' 天。这里的仓鼠不会死。'), hamsterNap() ? L('Asleep until about 7pm.', '在睡觉，大概晚上七点才醒。') : L('Awake and running laps.', '醒着，在跑圈。')],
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
      else if (id === 'air') items.push({ icon: '🌬️', en: d[1], zh: d[2], sub: S.clean >= 50 ? ['Air: good', '空气良好'] : ['TVOC high', 'TVOC 偏高'] });
      else if (id === 'ha') items.push({ icon: '🗄️', en: 'Home Assistant', zh: 'Home Assistant', sub: S.haDown ? ['Crashed!', '死机了！'] : ['Automations', '自动化'], on: !S.haDown, awake: false, act: function () { M.ha(); } });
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
      items: [{ icon: '⏳', en: 'Viva countdown', zh: '答辩倒计时', sub: ['≈ ' + vivaDays() + ' days · ' + Math.floor(S.phd) + '%', '约 ' + vivaDays() + ' 天 · ' + Math.floor(S.phd) + '%'], bar: Math.floor(S.phd), awake: false, act: function () { M.viva(M.projects); } }].concat(PROJECTS.map(function (p) {
        var v = S.projects[p.id] || 0, cur = S.project === p.id;
        return { icon: p.icon, en: p.en, zh: p.zh, sub: [v + '%' + (cur ? ' · now' : ''), v + '%' + (cur ? ' · 进行中' : '')], bar: v, on: cur, awake: false, act: function () { S.project = p.id; } };
      })) });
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
        act: function () { if (!S.gadgetUsed.includes(c[0])) S.gadgetUsed.push(c[0]); start(c[0] === 'printer' ? 'print' : c[0] === 'ps5' ? 'game' : c[0] === 'camera' ? 'photo' : 'music', 2200); apply({ mood: 8, energy: -2 });
          if (c[0] === 'esp32' || c[0] === 'espscreen') say('Such a tiny thing can do so much.', '这么小个东西能干这么多事儿'); } };
    });
    items.unshift({ icon: '🐍', en: 'Snake on the Game Boy', zh: 'Game Boy 贪吃蛇', sub: [S.collections.includes('gameboy') ? 'Best ' + S.snakeBest : 'Borrowed from Ben · best ' + S.snakeBest, S.collections.includes('gameboy') ? '最高 ' + S.snakeBest : '找本借的 · 最高 ' + S.snakeBest], awake: true, act: function () { miniOpen('snake'); } });
    items.push(goShop());
    showMenu({ fn: M.gadgets, icon: '🎧', en: 'My shelf · ' + S.collections.length + '/' + COLLECT.length, zh: '我的收藏 · ' + S.collections.length + '/' + COLLECT.length, items: items,
      info: S.collections.length ? [] : [L('Nothing yet. The gadget counter in the shop gets new stock every day.', '还没有收藏。商店的电子产品柜台每天上新。')] });
  };
  M.car = function () {
    var items = [playTile('drive'),
      { icon: '📻', en: 'Car radio', zh: '车载电台', sub: ['Tune in · his favourite songs', '听听电台 · 都是他爱听的'], awake: false, act: function () { var sg = song(); nowPlaying(sg, true); S.mood = clamp(S.mood + 3); if (S.car === 'audi') say('Now that is some bass. ♪ ' + sg[2], '这低音还行 ♪ ' + sg[2]); else say("Where's the bass? ♪ " + sg[2], '这低音怎么一点劲儿都没有 ♪ ' + sg[2]); } },
      { icon: '🛞', en: 'Tyre pressure', zh: '检查胎压', sub: [Math.round(S.tyres) + '%', Math.round(S.tyres) + '%'], bar: S.tyres, act: function () { if (S.tyres < 85) { say('Is the tyre pressure a bit low?', '这胎压是不是有点低'); S.tyres = 100; toast('🛞 Pumped up', '🛞 打好气了'); } else say('Pressure looks fine.', '胎压正常。'); } },
      { icon: '🛞', en: 'New tyres', zh: '换轮胎', sub: [Math.round(S.tyreKm) + ' km on these', '这套跑了 ' + Math.round(S.tyreKm) + ' 公里'], awake: false, act: function () { M.tyres(); } },
      { icon: '⚖️', en: 'Appeal a ticket', zh: '申诉罚单', sub: [S.tickets + ' ticket' + (S.tickets === 1 ? '' : 's') + ' · POPLA', S.tickets + ' 张罚单 · POPLA'], disabled: !S.tickets, act: appeal }];
    items.push({ icon: '🗺️', en: 'Road trip', zh: '自驾游', sub: [S.visits.length + '/' + TRIPS.length + ' places', '去过 ' + S.visits.length + '/' + TRIPS.length], awake: false, act: function () { M.regions(M.car); } });
    showMenu({ fn: M.car, icon: '🚗', en: S.car === 'audi' ? 'Audi A4' : 'Honda Jazz e:HEV', zh: S.car === 'audi' ? '奥迪 A4' : '本田 Jazz e:HEV', cls: 'cards', items: items,
      info: ['⛽ ' + Math.round(S.fuel) + '% · 🧽 ' + Math.round(S.carClean) + '% · 🔧 ' + Math.max(0, Math.round(100 - S.serviceKm / 10)) + '% · ' + L(S.mileage.toLocaleString() + ' km', S.mileage.toLocaleString() + ' 公里')] });
  };
  M.regions = function (back) {
    var self = function () { M.regions(back); };
    showMenu({ fn: self, back: back, icon: '🗺️', en: 'Road trip', zh: '自驾游', cls: 'cards', info: ['⛽ ' + Math.round(S.fuel) + '%'], items: TRIP_REGIONS.map(function (rg) {
      var ts = TRIPS.filter(function (t) { return t.rg === rg[0]; }), n = ts.filter(function (t) { return S.visits.includes(t.id); }).length;
      return { canvas: postcard({ id: rg[3] }), en: rg[1], zh: rg[2], sub: [n + '/' + ts.length + ' visited', '去过 ' + n + '/' + ts.length], on: n === ts.length, awake: false, act: function () { M.region(rg, self); } };
    }) });
  };
  M.region = function (rg, back) {
    var self = function () { M.region(rg, back); };
    showMenu({ fn: self, back: back, icon: '📍', en: rg[1], zh: rg[2], cls: 'cards', info: ['⛽ ' + Math.round(S.fuel) + '%'], items: TRIPS.filter(function (t) { return t.rg === rg[0]; }).map(function (t) {
      var seen = S.visits.includes(t.id);
      return { canvas: postcard(t), en: t.en, zh: t.zh, sub: [t.km + ' km' + (seen ? ' · visited' : ' · +10 🪙'), t.km + ' 公里' + (seen ? ' · 去过' : ' · +10 🪙')], on: seen, close: true, act: function () { roadTrip(t); } };
    }) });
  };
  function swatch(room, w, f) {
    var c = mk(48, 30), g = c.getContext('2d'), put = function (x, y, ww, hh, col) { R(g, x, y, ww, hh, col); };
    var cur = decorOf(room); w = w === undefined ? cur.w : w; f = f === undefined ? cur.f : f;
    put(0, 0, 48, 22, w ? w.c : '#d8d4c8'); if (w) wallPat(w, 0, 0, 48, 20, put); put(0, 20, 48, 2, w ? w.base : '#bcb6a8');
    put(0, 22, 48, 8, f ? f.c : '#b39e78'); if (f) floorPat(f, 0, 23, 48, 7, put); put(0, 22, 48, 1, f ? f.line : '#9c8566');
    return c;
  }
  var RENO_LINES = [['Looks like a new flat.', '跟换了个新家一样'], ['Not bad. My taste is good.', '还行，我品味不错'], ['The landlord had better not see this.', '可别让房东看见']];
  M.renovate = function (back) {
    var self = function () { M.renovate(back); };
    showMenu({ fn: self, back: back, icon: '🏠', en: 'Renovate', zh: '装修', cls: 'cards', info: [L('Pick a room. Anything you have bought you can switch back to for free.', '选一个房间。买过的样式可以随时免费换回来。')],
      items: RENO_ROOMS.map(function (id) { var r = ROOMS.find(function (x) { return x.id === id; }); return { canvas: swatch(id), en: r.en, zh: r.zh, awake: false, act: function () { M.renoRoom(id, self); } }; }) });
  };
  M.renoRoom = function (room, back) {
    var self = function () { M.renoRoom(room, back); }, r = ROOMS.find(function (x) { return x.id === room; }), d = S.decor[room] || (S.decor[room] = {});
    function tile(kind, o) {
      var key = room + ':' + kind + ':' + (o ? o.id : ''), owned = !o || S.decorOwned.includes(key), on = (d[kind] || '') === (o ? o.id : '');
      return { canvas: kind === 'w' ? swatch(room, o || null, undefined) : swatch(room, undefined, o || null), en: o ? o.en : (kind === 'w' ? 'Original walls' : 'Original floor'), zh: o ? o.zh : (kind === 'w' ? '原来的墙' : '原来的地板'),
        sub: on ? ['In use', '使用中'] : owned ? ['Owned · use', '已拥有 · 换上'] : [o.price + ' 🪙', o.price + ' 🪙'], on: on, dim: !owned, disabled: !owned && !S.cheat && S.coins < o.price, awake: false,
        act: function () {
          if (!owned) { spend(o.price); S.decorOwned.push(key); note('buy', 'redecorated the ' + r.en.toLowerCase() + ': ' + o.en.toLowerCase(), '给' + r.zh + '装修：' + o.zh); toast('-' + o.price + ' 🪙', '-' + o.price + ' 🪙'); }
          d[kind] = o ? o.id : ''; if (!S.asleep) { goRoom(room); start('spin', 800); var ln = pick(RENO_LINES); say(ln[0], ln[1]); }
          render(); save(); self();
        } };
    }
    var items = [tile('w', null)].concat(WALLS.map(function (o) { return tile('w', o); }), [tile('f', null)], FLOORS.map(function (o) { return tile('f', o); }));
    showMenu({ fn: self, back: back, icon: '🏠', en: 'Renovate · ' + r.en, zh: '装修 · ' + r.zh, cls: 'cards', items: items });
  };

  /* ------------------------------------------------------------------ part-time jobs: each shift takes real minutes, pays coins and loops its own little scene */
  var JOBS = [
    { id: 'ice', icon: '🧊', en: 'Fix the ice machine at the bubble tea shop', zh: '奶茶店修制冰机', min: 30, pay: 45, d: { energy: -15, hunger: -8, mood: 4 },
      go: ['Let me see what is wrong with this ice machine.', '我来看看这制冰机咋回事'], done: ['Fixed. That earns me a free bubble tea, right?', '修好了，奶茶能白喝一杯吧'] },
    { id: 'port', icon: '🚢', en: 'Car software updates at the port', zh: '港口给车升级软件', min: 45, pay: 70, d: { energy: -18, hunger: -10, mood: 2 },
      go: ['Another ship full of cars to flash.', '又来一船车等着刷系统'], done: ['All updated. Not one bricked. Today.', '全升级完了，今天一台都没刷坏'] },
    { id: 'airport', icon: '✈️', en: 'Airport pick-up in the Jazz', zh: '开 Jazz 接送机', min: 40, pay: 55, km: 60, d: { energy: -14, hunger: -8, mood: 3 },
      go: ['Off to Bristol Airport to pick someone up.', '去布里斯托机场接人'], done: ['Dropped them off. Five stars, please.', '送到了，记得给五星好评'] },
    { id: 'milktea', icon: '🧋', en: 'Making bubble tea', zh: '奶茶店做奶茶', min: 60, pay: 50, d: { energy: -20, hunger: -6, mood: 6 },
      go: ['Interning at a bubble tea shop at last.', '终于去奶茶店实习了'], done: ['Made a hundred cups. Drank three.', '做了一百杯，自己喝了三杯'] },
    { id: 'cq', icon: '🌶️', en: 'Waiter at Chongqing Renjia', zh: '重庆人家当服务员', min: 60, pay: 55, d: { energy: -22, hunger: -12, mood: 0 },
      go: ['Table six wants it extra spicy.', '六号桌要特辣'], done: ['I smell like hot pot now. Worth it.', '浑身火锅味，值了'] },
    { id: 'clean', icon: '🧽', en: "Cleaning someone's flat", zh: '给别人做保洁', min: 45, pay: 45, d: { energy: -20, hunger: -10, mood: -4 },
      go: ["Cleaning someone else's flat before my own. Classic.", '自己家没收拾，先给别人收拾'], done: ['Spotless. Mine is still a mess.', '人家家里干干净净，我家还是乱的'] },
    { id: 'ta', icon: '👨‍🏫', en: 'Teaching assistant', zh: '当助教', min: 40, pay: 60, d: { energy: -15, hunger: -8, mood: 3 },
      go: ['Lab session. Who forgot to save their code this time?', '实验课开始，这回又是谁没保存代码'], done: ['Answered the same question twenty times.', '同一个问题回答了二十遍'] }
  ];
  function jobOf() { return S.job ? JOBS.find(function (j) { return j.id === S.job.id; }) : null; }
  function jobLeft() { return S.job ? Math.max(0, Math.ceil((S.job.until - Date.now()) / 60000)) : 0; }
  function startJob(j) {
    if (S.job) return say('Already at work.', '已经在上班了');
    if (S.asleep) return say(ASLEEP[0], ASLEEP[1]);
    if (S.sick) return refuse('Too ill to work.', '病了，干不了活');
    if (S.energy < 25 || S.hunger < 15) return refuse('Too tired for a shift.', '太累了，上不了班');
    if (j.km && !driveCar(j.km)) return;
    S.job = { id: j.id, t0: Date.now(), until: Date.now() + j.min * 60000 };
    closeMenu(); S.scene = 'job'; hov = sel = null; act = null; roomUI(); hintUI();
    say(j.go[0], j.go[1], 3200); render(); save();
  }
  function finishJob(t, quiet, early) {
    var j = jobOf(); if (!j) { S.job = null; return; }
    var frac = early ? Math.min(1, (t - S.job.t0) / (S.job.until - S.job.t0)) : 1, pay = Math.round(j.pay * frac * (early ? 0.5 : 1));
    earn(pay); S.jobs = (S.jobs || 0) + (early ? 0 : 1);
    Object.keys(j.d).forEach(function (k) { S[k] = clamp(S[k] + Math.round(j.d[k] * (early ? frac : 1))); });
    note('work', (early ? 'left a shift early: ' : 'worked a shift: ') + j.en.charAt(0).toLowerCase() + j.en.slice(1) + ' (+' + pay + ' coins)', (early ? '提前下班：' : '打了份工：') + j.zh + '（+' + pay + ' 金币）', t);
    if (!early && chance(0.35)) postMe(j.icon + ' Shift done. ' + j.done[0], j.icon + ' 下班。' + j.done[1], t);
    S.job = null; if (S.scene === 'job') S.scene = 'home';
    if (!quiet) { roomUI(); hintUI(); toast('+' + pay + ' 🪙', '+' + pay + ' 🪙'); if (early) say('Clocked out early. Half pay.', '提前溜了，只拿一半工钱'); else say(j.done[0], j.done[1], 3200); }
  }
  function jobTick(t, quiet) { if (S.job && t >= S.job.until) finishJob(S.job.until, quiet); }
  M.jobs = function (back) {
    var self = function () { M.jobs(back); }, cur = jobOf();
    var items = JOBS.map(function (j) {
      return { icon: j.icon, en: j.en, zh: j.zh, sub: [j.min + ' min · +' + j.pay + ' 🪙' + (j.km ? ' · ⛽' : ''), j.min + ' 分钟 · +' + j.pay + ' 🪙' + (j.km ? ' · ⛽' : '')],
        on: cur === j, disabled: !!cur, awake: false, act: function () { startJob(j); } };
    });
    if (cur) items.unshift({ icon: '🏃', en: 'Clock out early', zh: '提前下班', sub: ['Half pay for the time worked', '按上班时间拿一半工钱'], close: true, act: function () { finishJob(Date.now(), false, true); render(); save(); } });
    showMenu({ fn: self, back: back, icon: '💼', en: 'Part-time jobs', zh: '兼职', cols: 2, info: [cur ? L('At work: ' + cur.en + ' · ' + jobLeft() + ' min left', '上班中：' + cur.zh + ' · 还剩 ' + jobLeft() + ' 分钟') : L('Shifts run in real time, even with the page closed. Coins land when the shift ends.', '按真实时间上班，关掉页面也照样上。下班就到账。')], items: items });
  };
  // a passer-by: little person of the given colours
  function person(x, y, hair, shirt, pants) { rect(x + 1, y, 4, 2, hair); rect(x + 1, y + 2, 4, 3, '#f2c9a5'); rect(x, y + 5, 6, 6, shirt); rect(x + 1, y + 11, 4, 4, pants); }
  function carOf(rows, pal, x, y) { for (var r = 0; r < rows.length; r++) for (var c = 0; c < rows[r].length; c++) { var col = pal[rows[r][c]]; if (col) rect(x + c * 2, y + r * 2, 2, 2, col); } }
  function jobScene(t) {
    var j = jobOf(), frame = Math.floor(t / 125), p = (t % 6000) / 6000, x = 40, y = FLOOR - SH + 1, i, k;
    var o = { mouth: 'flat', glint: frame % 40 < 2, blink: frame % 32 === 0 };
    var id = j ? j.id : 'ice';
    if (id === 'ice') {
      floorWall('#fde8ef', '#f3c6d6', '#e9d6c4', '#cdb69f');
      rect(6, 6, 30, 15, '#3b2b25'); for (i = 0; i < 4; i++) { rect(9, 9 + i * 3, 10, 1, '#f6efe6'); rect(24, 9 + i * 3, 9, 1, ['#ff9fc0', '#ffd27a', '#c9f0c0', '#c7dcff'][i]); }
      rect(58, 22, 32, 40, '#c9ccd2'); rect(58, 22, 32, 3, '#9aa0aa'); rect(61, 29, 13, 15, '#2b2d34'); rect(63, 31, 2, 10, '#e0453a'); rect(66, 32, 2, 9, '#57c7ff'); rect(69, 30, 2, 11, '#ffd23f');
      rect(76, 28, 11, 18, '#e3e5e6'); rect(62, 48, 24, 11, '#cfe8f5');
      var fixed = p > 0.62; px(86, 25, fixed ? '#4ef08a' : (frame % 2 ? '#e0453a' : '#5a1f1f'));
      if (!fixed) { if (frame % 3) { px(66 + frame % 5, 34 + (frame * 3) % 8, '#ffd23f'); px(64 + (frame * 2) % 6, 37, '#fff6b0'); } }
      else { o.mouth = 'happy'; for (k = 0; k < 5; k++) rect(64 + k * 4, 49 + ((frame + k * 3) % 7), 3, 3, '#f4fbff'); }
      drawJelly(x, y, o); rect(x + 16, y + 15 + (fixed ? 0 : frame % 2), 6, 1, '#8a9099'); rect(x + 21, y + 14 + (fixed ? 0 : frame % 2), 1, 3, '#8a9099');
    } else if (id === 'port') {
      rect(0, 0, W, FLOOR, '#9fc9e6'); rect(0, 28, W, 12, '#3f6f95'); for (i = 0; i < 6; i++) rect(4 + i * 16, 32 + (i % 2) * 3, 6, 1, '#cfe3f1');
      rect(0, 40, W, 22, '#8a8d93'); rect(0, FLOOR, W, H - FLOOR, '#6f7279'); for (i = 0; i < W; i += 12) rect(i, 66, 6, 1, '#f4cf3a');
      rect(2, 22, 14, 8, '#c94b3c'); rect(16, 24, 14, 6, '#2f6f9e'); rect(2, 16, 14, 6, '#e0a33a'); rect(16, 18, 14, 6, '#3f9b4b');
      rect(34, 4, 2, 36, '#e0a33a'); rect(26, 4, 34, 2, '#e0a33a'); var cy = 8 + Math.round(6 + 6 * Math.sin(t / 900)); rect(52, 6, 1, cy - 6, '#333'); rect(49, cy, 7, 5, '#c94b3c');
      carOf(JAZZ, { P: '#f2f2f2', G: '#2d3a48', h: '#fff3b0', k: '#1d1e24' }, 58, 46); if (p > 0.9 && frame % 2) { rect(91, 53, 3, 2, '#fff6b0'); }
      rect(36, 39, 14, 8, '#2b2d34'); rect(37, 40, 12, 6, '#0d2b26'); rect(38, 44, Math.round(10 * p), 1, '#4ef0b0'); rect(38, 41, 6, 1, '#7fd8ff'); rect(42, 47, 2, 15, '#555'); rect(38, 61, 10, 1, '#555'); rect(50, 44, 8, 1, '#333');
      o.mouth = p > 0.9 ? 'happy' : 'flat'; drawJelly(16, y, o);
    } else if (id === 'airport') {
      rect(0, 0, W, FLOOR, '#a9d3ef'); rect(0, 22, 58, 40, '#cfd6dd'); for (i = 0; i < 7; i++) rect(2 + i * 8, 28, 6, 18, '#7fb2d6'); rect(4, 16, 42, 6, '#2f5fb3'); for (i = 0; i < 6; i++) rect(7 + i * 6, 18, 4, 2, '#ffd23f');
      var plx = Math.round(((t / 45) % (W + 40)) - 20), ply = 14 - Math.round(plx / 12); rect(plx, ply, 12, 2, '#f3f3f3'); rect(plx, ply - 3, 2, 3, '#c8102e'); rect(plx + 5, ply + 2, 4, 1, '#c9ccd2');
      rect(0, FLOOR, W, H - FLOOR, '#818690'); for (i = 0; i < W; i += 12) rect(i, 67, 6, 1, '#efdfaa');
      jazz(58, 46, S.carClean < 50);
      var walk = Math.min(1, p / 0.7), pxw = Math.round(walk * 24); if (p < 0.8) { person(pxw, 47, '#4a3322', '#c94b3c', '#2f3440'); rect(pxw - 4, 54, 3, 6, '#3a3d42'); rect(pxw - 4, 53, 3, 1, '#888'); }
      o.mouth = p >= 0.7 ? 'happy' : 'flat'; drawJelly(34, y, o); rect(35, y - 7, 16, 6, '#ffffff'); rect(37, y - 5, 12, 1, '#333'); rect(37, y - 3, 8, 1, '#333');
    } else if (id === 'milktea') {
      floorWall('#fff3dc', '#f3dcb0', '#d9c3a5', '#c2a986');
      rect(8, 6, 38, 15, '#2f4f3f'); for (i = 0; i < 4; i++) { rect(11 + i * 9, 9, 5, 7, '#f6f5ef'); rect(11 + i * 9, 12, 5, 4, ['#c99a6b', '#f2a3c0', '#9fd58a', '#7a5230'][i]); px(13 + i * 9, 15, '#222'); }
      rect(54, 12, 36, 2, '#8a6240'); for (i = 0; i < 6; i++) rect(56 + i * 6, 5, 3, 7, ['#e0453a', '#ffd23f', '#7fd8ff', '#8ef08e', '#ff9fc0', '#c99a6b'][i]);
      o.mouth = frame % 16 < 8 ? 'happy' : 'flat'; drawJelly(x, y, o);
      var sh = frame % 2 ? 0 : -3; rect(x + 16, y + 9 + sh, 4, 8, '#c9ccd2'); rect(x + 16, y + 8 + sh, 4, 1, '#9aa0aa');
      rect(0, 50, W, 12, '#f1b5c8'); rect(0, 48, W, 2, '#ffffff'); for (i = 0; i < W; i += 8) rect(i + 3, 53, 2, 6, '#f7cbd9');
      for (k = 0; k < 3; k++) { var fl = ((frame + k * 5) % 16) / 2; rect(62 + k * 10, 39, 7, 9, '#f6f5ef'); rect(62 + k * 10, 48 - Math.round(fl), 7, Math.round(fl), '#c99a6b'); if (fl > 2) { px(63 + k * 10, 46, '#222'); px(66 + k * 10, 47, '#222'); } rect(65 + k * 10, 35, 1, 4, '#ff6fae'); }
    } else if (id === 'cq') {
      floorWall('#7a1f22', '#5e1719', '#4a3a32', '#3a2c26');
      for (k = 0; k < 4; k++) { rect(12 + k * 22, 0, 1, 5, '#333'); rect(9 + k * 22, 5, 7, 7, '#e0453a'); rect(9 + k * 22, 7, 7, 1, '#ffd23f'); rect(11 + k * 22, 12, 3, 2, '#ffd23f'); }
      rect(28, 17, 40, 7, '#2b1a1a'); for (i = 0; i < 4; i++) rect(32 + i * 9, 19, 5, 3, '#e8b64c');
      [[4, 2], [66, 1]].forEach(function (tb) { var tx0 = tb[0]; rect(tx0, 48, 26, 3, '#6b4a33'); rect(tx0 + 3, 51, 2, 11, '#4a3322'); rect(tx0 + 21, 51, 2, 11, '#4a3322');
        rect(tx0 + 7, 44, 12, 4, '#c9ccd2'); rect(tx0 + 8, 44, 10, 2, '#d23b1f'); px(tx0 + 10, 44, '#ffd23f'); for (var s2 = 0; s2 < 3; s2++) { ctx.globalAlpha = 0.5; px(tx0 + 9 + s2 * 3 + (frame + s2) % 2, 41 - ((frame + s2 * 2) % 4), '#ffffff'); ctx.globalAlpha = 1; }
        person(tx0 - 1, 37, '#222', tb[1] === 2 ? '#5f86ba' : '#3f9b4b', '#2f3440'); person(tx0 + 21, 37, '#6b4423', '#c9a342', '#2f3440'); });
      var wx = 30 + Math.round(11 + 11 * Math.sin(t / 900)); o.mouth = 'happy'; drawJelly(wx, y, o);
      rect(wx + 12, y + 13, 9, 1, '#9aa0aa'); rect(wx + 13, y + 11, 3, 2, '#f6f5ef'); rect(wx + 17, y + 11, 3, 2, '#d23b1f');
    } else if (id === 'clean') {
      floorWall('#e9eef2', '#cfd8df', '#d8cbb5', '#bfae93'); windowAt(6, 6, 22, 16, t);
      rect(60, 42, 32, 14, '#7a8fb0'); rect(60, 38, 32, 5, '#8da2c2'); rect(62, 56, 2, 6, '#4a3a32'); rect(88, 56, 2, 6, '#4a3a32'); rect(36, 8, 14, 10, '#f6f5ef'); rect(38, 10, 10, 6, '#9fd58a');
      rect(6, 54, 8, 8, '#2f86c4'); rect(6, 53, 8, 1, '#1f5f8f'); rect(7, 52, 6, 1, '#cfe8f5');
      for (k = 0; k < 6; k++) if (p < (k + 1) / 7) rect(18 + k * 12, 63 + (k % 2) * 3, 4, 2, '#8a7a5a');
      var mx = 20 + Math.round(18 * (0.5 + 0.5 * Math.sin(t / 700))); o.mouth = p > 0.85 ? 'happy' : 'flat'; drawJelly(mx, y, o);
      rect(mx + 16, y + 10, 1, 16, '#a8774d'); rect(mx + 13, y + 25, 7, 2, '#e8e8e8'); if (frame % 3 === 0) grid(ICON.spark, IP, mx + 20, 58 - (frame % 4));
    } else {
      floorWall('#e8ecef', '#cfd5da', '#a9b1ba', '#8f98a2');
      rect(4, 5, 52, 26, '#9aa0aa'); rect(5, 6, 50, 24, '#f6f7f9'); rect(8, 9, 16, 1, '#2f5fb3'); rect(8, 12, 22, 1, '#2f5fb3'); rect(8, 15, 12, 1, '#e0453a');
      for (i = 0; i < 12; i++) px(32 + i * 2, 26 - Math.round(6 * Math.abs(Math.sin(i / 2))), '#3f9b4b'); rect(32, 27, 22, 1, '#7d838d'); rect(32, 18, 1, 9, '#7d838d');
      o.mouth = frame % 24 < 12 ? 'happy' : 'flat'; drawJelly(64, y, o); rect(61, y + 16, 4, 1, '#f2c9a5');
      var hairs = ['#222', '#6b4423', '#c9a342', '#222', '#8a4030', '#3a2b22'], shirts = ['#5f86ba', '#c94b3c', '#3f9b4b', '#8a78ba', '#e0a33a', '#2b2d34'];
      for (k = 0; k < 6; k++) { rect(3 + k * 10, 54, 6, 3, hairs[k]); rect(3 + k * 10, 57, 6, 3, '#f2c9a5'); rect(2 + k * 10, 60, 8, 2, shirts[k]); }
      var asker = Math.floor(t / 1500) % 6, bulb = Math.floor(t / 750) % 2;
      grid(bulb ? ['.yy.', 'yyyy', '.yy.', '.ss.'] : ['.yy.', 'y..y', '..y.', '....', '..y.'], { y: bulb ? '#ffd23f' : '#e0453a', s: '#9aa0aa' }, 4 + asker * 10, 47);
    }
  }
  M.postcards = function () {
    showMenu({ fn: M.postcards, icon: '📌', en: 'Postcards · ' + S.visits.length + '/' + TRIPS.length, zh: '明信片 · ' + S.visits.length + '/' + TRIPS.length, cls: 'cards',
      info: S.visits.length ? [] : [L('No trips yet. Take the Jazz somewhere!', '还没出去玩过。开着 Jazz 出去转转吧！')],
      items: [{ icon: '🗺️', en: 'UK map', zh: '英国地图', sub: [S.regions.length + '/6 regions', S.regions.length + '/6 个地区'], awake: false, act: function () { M.ukmap(M.postcards); } }, { icon: '📖', en: 'Field guide', zh: '图鉴', sub: [Object.keys(S.dex.fish).length + ' fish · ' + Object.keys(S.dex.bird).length + ' birds', Object.keys(S.dex.fish).length + ' 鱼 · ' + Object.keys(S.dex.bird).length + ' 鸟'], awake: false, act: function () { M.dex(M.postcards); } }]
        .concat(TRIPS.map(function (t) { var seen = S.visits.includes(t.id); return seen ? { canvas: postcard(t), en: t.en, zh: t.zh, on: true } : { icon: '❔', en: '???', zh: '？？？', dim: true }; }))
        .concat(CONFS.map(function (c) { var seen = S.confs.includes(c.id); return seen ? { canvas: confCard(c), en: c.en, zh: c.zh, sub: ['Conference', '学术会议'], on: true } : { icon: '✈️', en: '???', zh: '？？？', sub: ['Conference', '学术会议'], dim: true }; })) });
  };
  M.rack = function () {
    showMenu({ fn: M.rack, icon: '👕', en: 'Clothes', zh: '衣服', items: SHOP.filter(function (s) { return s.kind === 'outfit'; }).map(function (s) {
      var owned = S.owned.includes(s.id);
      return { canvas: avatar(s.id), en: s.en, zh: s.zh, sub: owned ? (S.outfit === s.id ? ['Wearing', '穿着中'] : ['Owned · wear', '已拥有 · 换上']) : [s.price + ' 🪙', s.price + ' 🪙'],
        on: S.outfit === s.id, dim: !owned, disabled: !owned && S.coins < s.price, awake: false,
        act: function () { if (!S.owned.includes(s.id)) { if (S.coins < s.price) return; spend(s.price); S.owned.push(s.id); toast('-' + s.price + ' 🪙', '-' + s.price + ' 🪙'); } wear(s.id); } };
    }) });
  };
  M.devices = function () {
    showMenu({ fn: M.devices, icon: '💡', en: 'Smart home', zh: '智能家居', info: [L('They get installed in the living room, the HA server in the workshop. The ESP32 display is the control panel.', '买了会装在客厅，HA 服务器装在工作间。ESP32 小屏幕是控制面板。')],
      items: DEVICES.map(function (d) {
        var owned = S.devices.includes(d[0]);
        return { icon: DEV_ICON[d[0]], en: d[1], zh: d[2], sub: owned ? ['Installed', '已安装'] : [d[3] + ' 🪙', d[3] + ' 🪙'], on: owned, disabled: owned || S.coins < d[3], awake: false,
          act: function () { if (!S.devices.includes(d[0]) && S.coins >= d[3]) { spend(d[3]); S.devices.push(d[0]); toast('Installed: ' + d[1], '装好了：' + d[2]); if (d[0] === 'screen') say('Bought it. No idea what for yet.', '买是买了，还没想好干啥'); if (d[0] === 'ha') say('My Home Assistant must stay alive.', '我的HA可不能死机'); } } };
      }) });
  };
  M.furniture = function () {
    showMenu({ fn: M.furniture, icon: '🛋️', en: 'Furniture', zh: '家具', items: SHOP.filter(function (s) { return s.kind === 'furniture'; }).map(function (s) {
      var owned = S.furniture.includes(s.id);
      return { icon: { shelf: '📚', rug: '🧶', hamster: '🐹' }[s.id] || '🛋️', en: s.en, zh: s.zh, sub: owned ? ['In the living room', '已摆进客厅'] : [s.price + ' 🪙', s.price + ' 🪙'], on: owned, disabled: owned || S.coins < s.price, awake: false,
        act: function () { if (!S.furniture.includes(s.id) && S.coins >= s.price) { spend(s.price); S.furniture.push(s.id); if (s.id === 'hamster') say('Guyukao moved into the living room 🐹', '有只谷雨靠搬进客厅啦 🐹'); else toast('Delivered: ' + s.en, '送到了：' + s.zh); } } };
    }) });
  };
  M.counter = function () {
    var st = stock().filter(function (id) { return !S.collections.includes(id); });
    showMenu({ fn: M.counter, icon: '🎧', en: "Today's stock", zh: '今日上新', info: st.length ? [L('Bought gadgets go on the shelf in the study.', '买了会放到书房的收藏架上。')] : [L('Sold out for today. Come back tomorrow.', '今天卖完了，明天再来。')],
      items: st.map(function (id) {
        var c = COLLECT.find(function (x) { return x[0] === id; });
        return { icon: GADGET_ICON[id] || '📦', en: c[1], zh: c[2], sub: [c[3] + ' 🪙', c[3] + ' 🪙'], disabled: S.coins < c[3], awake: false,
          act: function () { if (S.coins >= c[3] && !S.collections.includes(id)) { spend(c[3]); S.collections.push(id); S.gadgetBuys++; S.mood = clamp(S.mood + 8); note('buy', 'bought ' + c[1] + ' at the gadget counter', '在电子产品柜台买了' + c[2]); var gl = pick([['This will definitely be useful someday.', '这个以后肯定能用上'], ['What am I even going to do with this?', '这玩意儿买回来能干啥呢'], ['Buy it first, figure it out later.', '先买回来再研究']]); say(gl[0], gl[1]); } } };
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
      L('He has a life of his own: he shops, calls friends, builds things in the workshop and keeps a diary. Check his phone (bedroom, or MENU) to see what he got up to.', '他有自己的生活：会网购、联系朋友、在工作间捣鼓电子项目，每天写日记。看看他的手机（卧室床头或「菜单」）就知道他都干了啥。'),
      L('Keyboard: arrow keys, Z or Enter = A, X or Esc = B.', '键盘：方向键，Z 或回车 = A，X 或 Esc = B。')] });
  };
  
  /* ---- the computer in the study, and his phone */

  /* ---- friends over: hotpot night, PS5 night, Liam driving up from Reading */
  var LOOKS = { mj: ['#2a2a2a', '#3b6fb6', '#2d3240'], milan: ['#5a3b22', '#e07a5f', '#33415c'], sloth: ['#1b1b1b', '#7a9e7e', '#4a4a4a'], xiaobo: ['#222222', '#f2c14e', '#2f3e57'], gaoqi: ['#141414', '#c0392b', '#2c3e50'] };
  var VISITS = {
    hotpot: { icon: '🍲', en: 'Hotpot night', zh: '火锅局', who: ['mj', 'milan'], cost: 20, d: { hunger: 45, mood: 25 }, lines: [['This soup base is legit.', '这锅底正宗'], ['Who put coriander in?!', '谁放的香菜？！'], ['More tripe, please.', '再来点毛肚']] },
    ps5: { icon: '🎮', en: 'PS5 night', zh: 'PS5 之夜', who: ['sloth', 'xiaobo'], cost: 0, d: { mood: 30, energy: -10 }, lines: [['One more round.', '再来一把'], ['You are carrying the team. Downwards.', '你在带飞，往下飞'], ['Who unplugged my controller?', '谁拔了我手柄']] },
    liam: { icon: '🚗', en: 'Liam from Reading', zh: '李阿母从雷丁来了', who: ['gaoqi'], cost: 0, d: { mood: 30 }, lines: [['The M4 was a car park.', 'M4 堵成停车场了'], ['Brought you snacks from Reading.', '给你带了雷丁的零食'], ['Your place is cleaner than I expected.', '你家比我想的干净']] }
  };
  function visitOn() { return S.visit && Date.now() < S.visit.until ? VISITS[S.visit.kind] : null; }
  function startVisit(kind, t, quiet, go) {
    var v = VISITS[kind]; t = t || Date.now();
    if (S.job) return say('At work. Later.', '在上班呢，等会儿');
    if (S.visit) return say('People are already here.', '已经有人在了');
    if (v.cost && !S.cheat && S.coins < v.cost) return refuse('Need ' + v.cost + ' coins for the ingredients', '买食材要 ' + v.cost + ' 金币');
    if (v.cost) spend(v.cost, t);
    S.visit = { kind: kind, t0: t, until: t + 40 * 60000 }; S.lastVisit = t;
    var names = v.who.map(fname);
    note('friend', names.map(function (f) { return f[1]; }).join(' and ') + ' came over: ' + v.en.toLowerCase(), names.map(function (f) { return f[2]; }).join('和') + '来家里了：' + v.zh, t);
    if (quiet) return;
    if (go && S.scene !== 'home') { S.scene = 'home'; hov = sel = null; roomUI(); hintUI(); }
    toast(v.icon + ' ' + v.en, v.icon + ' ' + v.zh);
    if (kind === 'liam') say('Liam drove all the way up from Reading!', '李阿母从雷丁开过来了！', 3200); else say('Come in, shoes off!', '进来进来，换鞋！', 3000);
  }
  function endVisit(t, quiet) {
    var v = VISITS[S.visit.kind]; t = Math.min(t || Date.now(), S.visit.until);
    v.who.forEach(function (id) { var o = friend(id); o.close = Math.min(100, o.close + 10); o.last = t; });
    Object.keys(v.d).forEach(function (k) { S[k] = clamp(S[k] + v.d[k]); });
    S.hosted = (S.hosted || 0) + 1; S.lastOut = t;
    snap('visit', v.en, v.zh, S.visit.kind, t);
    postMe(v.icon + ' ' + v.en + ' at mine. Full and happy.', v.icon + ' 在我家' + v.zh + '，吃饱喝足', t);
    S.visit = null;
    if (!quiet) say(v.who.length > 1 ? 'Everyone has gone home. So quiet now.' : 'Liam drove back. Text me when you get there!', v.who.length > 1 ? '大家都走了，突然好安静' : '李阿母开回去了，到了说一声！', 3200);
  }
  function visitTick(t, quiet) {
    var d = new Date(t), hh = d.getHours(), wd = d.getDay();
    if (S.visit || S.job || S.asleep || S.scene === 'travel' || t - (S.lastVisit || 0) < 4 * DAY) return;
    if (!(wd === 0 || wd === 6 || (wd === 5 && hh >= 18)) || hh < 13 || hh >= 21 || !chance(0.05)) return;
    startVisit(pick(S.coins >= 20 ? ['hotpot', 'ps5', 'liam'] : ['ps5', 'liam']), t, quiet, false);
  }
  function guest(x, look, t, k, ctl) {
    var y = FLOOR - 20 + (Math.floor(t / 280 + k * 3) % 7 === 0 ? -1 : 0);
    rect(x + 2, y, 7, 3, look[0]); rect(x + 1, y + 1, 1, 4, look[0]); rect(x + 2, y + 3, 7, 5, '#f2c9a5'); px(x + 4, y + 5, '#28242a'); px(x + 7, y + 5, '#28242a');
    rect(x, y + 8, 11, 8, look[1]); rect(x - 1, y + 9, 2, 5, look[1]); rect(x + 10, y + 9, 2, 5, look[1]);
    rect(x + 2, y + 16, 3, 5, look[2]); rect(x + 6, y + 16, 3, 5, look[2]);
    if (ctl) { rect(x + 3, y + 12, 5, 2, '#1f2026'); px(x + 4 + Math.floor(t / 150 + k) % 3, y + 12, '#57c7ff'); }
  }
  function visitDraw(t) {
    var k = S.visit.kind, v = VISITS[k], i;
    if (k === 'hotpot') { // a low table with a split red and clear pot, steaming
      rect(44, 56, 20, 2, '#8a6240'); rect(46, 58, 2, 4, '#6b4a33'); rect(60, 58, 2, 4, '#6b4a33');
      rect(48, 51, 12, 5, '#9aa0aa'); rect(49, 51, 5, 2, '#d6262b'); rect(54, 51, 5, 2, '#efe3c0'); px(50, 51, '#ffd23f'); px(56, 51, '#6dbb5c');
      for (i = 0; i < 3; i++) { var sp = ((t / 900) + i / 3) % 1; ctx.globalAlpha = 0.6 * (1 - sp); rect(50 + i * 3, 49 - Math.round(sp * 8), 1, 2, '#ffffff'); } ctx.globalAlpha = 1;
    }
    if (v.who.length > 1) { guest(70, LOOKS[v.who[0]], t, 0, k === 'ps5'); guest(82, LOOKS[v.who[1]], t, 1, k === 'ps5'); }
    else { guest(76, LOOKS[v.who[0]], t, 0, false); rect(89, 57, 5, 5, '#f2c14e'); rect(89, 57, 5, 1, '#d9a53a'); }
  }
  M.invite = function (back) {
    var self = function () { M.invite(back); }, h = new Date().getHours(), late = h < 11 || h >= 23, on = visitOn();
    showMenu({ fn: self, back: back, icon: '🏠', en: 'Have friends over', zh: '请朋友来家里', cols: 1,
      info: [on ? L(on.en + ' is on right now.', '正在' + on.zh + '。') : late ? L('Too early or too late to have people over.', '这个点不适合请人来') : L('They stay about 40 minutes, in the living room. He also invites people on weekends by himself.', '在客厅待大概 40 分钟。周末他也会自己约人。')],
      items: Object.keys(VISITS).map(function (k) { var v = VISITS[k], nm = v.who.map(fname);
        return { icon: v.icon, en: v.en, zh: v.zh, sub: [nm.map(function (f) { return f[1]; }).join(' & ') + (v.cost ? ' · ' + v.cost + ' 🪙' : ' · free'), nm.map(function (f) { return f[2]; }).join('、') + (v.cost ? ' · ' + v.cost + ' 🪙' : ' · 免费')],
          disabled: !!S.visit || late || !!S.job || (v.cost && !S.cheat && S.coins < v.cost), close: true, act: function () { startVisit(k, null, false, true); } }; }) });
  };

  /* ---- birthdays (made-up dates). Miss one and they notice. */
  var BDAY = { mum: [3, 14], hengheng: [6, 2], mj: [9, 23], milan: [5, 17], sloth: [1, 29], wxf: [8, 11], laogu: [11, 3], elephant: [4, 26], gaoqi: [12, 12], happydog: [7, 7], john: [10, 19], xiaobo: [2, 20], brazil: [12, 27] };
  function bdayKey(id, t) { return id + '-' + new Date(t || Date.now()).getFullYear(); }
  function bdayToday(id, t) { var b = BDAY[id], d = new Date(t || Date.now()); return !!b && d.getMonth() + 1 === b[0] && d.getDate() === b[1]; }
  function bdayDue() { return FRIENDS.filter(function (f) { var v = S.bdays[bdayKey(f[0])]; return bdayToday(f[0]) && v !== 'wished'; }).map(function (f) { return f[0]; }); }
  function bdayNice(id) { var b = BDAY[id]; return [b[1] + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][b[0] - 1], b[0] + '月' + b[1] + '日']; }
  function bdaySoon() {
    var now = new Date(), y = now.getFullYear(), list = FRIENDS.map(function (f) { var b = BDAY[f[0]]; if (!b) return null; var w = new Date(y, b[0] - 1, b[1]); if (w < new Date(y, now.getMonth(), now.getDate())) w = new Date(y + 1, b[0] - 1, b[1]); return [w.getTime(), f]; })
      .filter(function (x) { return x && x[0] - Date.now() < 14 * DAY; }).sort(function (a, b) { return a[0] - b[0]; });
    return list.length ? ['🎂 ' + L('Coming up: ', '快到了：') + list.map(function (x) { return L(x[1][1] + ' (' + bdayNice(x[1][0])[0] + ')', x[1][2] + '（' + bdayNice(x[1][0])[1] + '）'); }).join(L(', ', '、'))] : [];
  }
  function wish(id, gift, t, quiet) {
    var f = fname(id), o = friend(id); t = t || Date.now();
    if (gift) { if (!S.cheat && S.coins < 15) return refuse('Need 15 coins for a present', '买礼物要 15 金币'); spend(15, t); }
    S.bdays[bdayKey(id, t)] = 'wished'; o.close = Math.min(100, o.close + (gift ? 15 : 8)); o.last = t; S.mood = clamp(S.mood + 6); S.wishes = (S.wishes || 0) + 1;
    note('friend', gift ? 'sent ' + f[1] + ' a birthday present' : 'wished ' + f[1] + ' happy birthday', gift ? '给' + f[2] + '寄了生日礼物' : '祝' + f[2] + '生日快乐', t, id);
    if (!quiet) say(gift ? 'Present sent. I am a good friend.' : 'Happy birthday, ' + f[1] + '! 🎂', gift ? '礼物寄出去了，我真是个好朋友' : f[2] + '，生日快乐！🎂', 3000);
  }
  function bdayTick(t, quiet) {
    var d = new Date(t), y = d.getFullYear(), h = d.getHours();
    FRIENDS.forEach(function (f) {
      var id = f[0], b = BDAY[id]; if (!b) return;
      var k = bdayKey(id, t), when = new Date(y, b[0] - 1, b[1]).getTime();
      if (bdayToday(id, t)) {
        if (!S.bdays[k]) { S.bdays[k] = 'due'; if (!quiet) toast('🎂 ' + f[1] + "'s birthday today!", '🎂 今天是' + f[2] + '的生日！'); }
        if (S.bdays[k] === 'due' && h >= 21 && S.autoLife && !S.asleep) { if (chance(0.5)) wish(id, false, t, true); else S.bdays[k] = 'late'; }
      } else if (t > when + DAY && t < when + 8 * DAY && when > S.born && S.bdays[k] !== 'wished' && S.bdays[k] !== 'missed') {
        S.bdays[k] = 'missed'; var o = friend(id); o.close = Math.max(0, o.close - 12); S.forgot = (S.forgot || 0) + 1;
        note('event', 'forgot ' + f[1] + "'s birthday", '忘了' + f[2] + '的生日', t, id);
        if (!quiet) say('Oh no. I forgot ' + f[1] + "'s birthday.", '完了，忘了' + f[2] + '的生日', 3400);
      }
    });
  }

  /* ---- Moments: friends post, he posts, people like and comment */
  var LAB = [['kai', 'Kai', '凯', '4th-year PhD, lives in the lab', '博四，住在实验室'], ['nora', 'Nora', '诺拉', "Postdoc, fixes everyone's bugs", '博后，专修大家的 bug'], ['ben', 'Ben', '本', 'MSc, hogs the 3D printer', '硕士，霸占 3D 打印机'], ['yuki', 'Yuki', '由纪', 'First-year PhD, many questions', '博一，问题很多']];
  var MOMENT_POOL = {
    mum: [['Made dumplings with the neighbours today.', '今天和邻居包了饺子'], ['It is getting cold, everyone wrap up.', '天冷了，大家多穿点']],
    hengheng: [['Coffee and a good book.', '咖啡配好书'], ['Sunset from the window today 🌇', '今天窗外的晚霞 🌇']],
    mj: [['Gym, day 3. Legs are gone.', '健身第三天，腿没了']], milan: [['Found the best ramen in London.', '找到伦敦最好吃的拉面了']],
    sloth: [['Slept 12 hours. No regrets.', '睡了 12 个小时，不后悔']], wxf: [['Deadline season. Send help.', '截稿季，救命']],
    laogu: [['Shenzhen at night never sleeps.', '深圳的夜晚不睡觉']], elephant: [['Hotpot with the family.', '和家人吃火锅']],
    gaoqi: [['Fixed my bike. Took all day.', '修自行车修了一整天'], ['Reading town centre on a Saturday. Chaos.', '周六的雷丁市中心，乱成一锅粥']],
    happydog: [['20k steps today.', '今天走了两万步']], john: [['Sunday roast done right.', '周日烤肉，完美']], xiaobo: [['New keyboard, who dis.', '新键盘到手']], brazil: [['Beach day! ☀️', '海边一日游！☀️']],
    dayong: [['Good good, we celebrate this weekend! 🎉', '好好好，这周末一起庆祝！🎉'], ['Saturday trip with Yurui and the roommate.', '周六和雨瑞还有室友出去玩']],
    jinyu: [["Fried dumplings at John's. Endorphins!", '在 John 家吃煎饺，内啡肽！'], ['Stuck at home and bored. Come and get me.', '在家待得快无聊死了，快来接我']],
    kai: [['Experiments finally working at 2am.', '凌晨两点实验终于跑通了']], nora: [['Reviewer 2 strikes again.', '二审又来了']], ben: [['Printed a whole fleet of test boats.', '打印了一整个测试小船舰队']], yuki: [['First month in the lab done!', '进实验室第一个月结束！']]
  };
  var CMTS_IN = [['Living the dream', '人生赢家'], ['Take me next time!', '下次带我！'], ['Where is this?', '这是哪？'], ['👍', '👍'], ['Jealous', '羡慕了']];
  var CMTS_OUT = [['Haha', '哈哈哈'], ['Jealous!', '羡慕！'], ['Take me next time', '下次带我']];
  function who(id) { if (id === 'me') return ['me', 'Jelly', '金桔']; return FRIENDS.find(function (f) { return f[0] === id; }) || LAB.find(function (f) { return f[0] === id; }) || FRIENDS[0]; }
  function postMoment(by, en, zh, t) { S.momentN = (S.momentN || 0) + 1; S.moments.unshift({ id: S.momentN, t: t || nowT(), by: by, en: en, zh: zh, likes: [], liked: false, cm: [] }); S.moments = S.moments.slice(0, 40); }
  function postMe(en, zh, t) { postMoment('me', en, zh, t); S.posts = (S.posts || 0) + 1; S.momentSeen = S.momentN; }
  function momentsNew() { return S.moments.filter(function (m) { return m.id > (S.momentSeen || 0) && m.by !== 'me'; }).length; }
  function momentTick(t) {
    if (chance(0.06)) { var id = pick(Object.keys(MOMENT_POOL)), p = pick(MOMENT_POOL[id]); if (!S.moments.some(function (m) { return m.by === id && m.en === p[0] && t - m.t < 5 * DAY; })) postMoment(id, p[0], p[1], t); }
    S.moments.forEach(function (m) {
      if (m.by !== 'me' || t - m.t > DAY || t < m.t) return;
      if (chance(0.25)) { var pool = FRIENDS.concat(LAB).map(function (f) { return f[0]; }).filter(function (x) { return m.likes.indexOf(x) < 0; }); if (pool.length) m.likes.push(pick(pool)); }
      if (chance(0.08) && m.cm.length < 4) { var c = pick(CMTS_IN); m.cm.push({ by: pick(FRIENDS)[0], en: c[0], zh: c[1] }); }
    });
  }
  function since(t) { var m = Math.max(1, Math.round((Date.now() - t) / 60000)); return m < 60 ? [m + ' min ago', m + ' 分钟前'] : m < 1440 ? [Math.round(m / 60) + ' h ago', Math.round(m / 60) + ' 小时前'] : [Math.round(m / 1440) + ' d ago', Math.round(m / 1440) + ' 天前']; }
  M.moments = function (back) {
    var self = function () { M.moments(back); }; S.momentSeen = S.momentN;
    showMenu({ fn: self, back: back, icon: '🌀', en: 'Moments', zh: '朋友圈', cols: 1,
      info: [S.moments.length ? L('He posts after trips, shifts, harvests and parties. Tap a post to like or comment.', '他出游、打工、收菜、请客后都会发。点开可以点赞评论。') : L('Nothing yet. Everyone is busy.', '还没有动态，大家都很忙')],
      items: S.moments.slice(0, 20).map(function (m) { var w = who(m.by), ago2 = since(m.t), lab = LAB.some(function (p) { return p[0] === m.by; });
        var tail = ' · ❤️ ' + (m.likes.length + (m.liked ? 1 : 0)) + (m.cm.length ? ' · 💬 ' + m.cm.length : '');
        return { icon: m.by === 'me' ? '🟠' : lab ? '🔬' : '🙂', en: w[1] + ': ' + m.en, zh: w[2] + '：' + m.zh, sub: [ago2[0] + tail, ago2[1] + tail], on: m.by === 'me', awake: false, act: function () { M.moment(m.id, self); } }; }) });
  };
  M.moment = function (id, back) {
    var m = S.moments.find(function (x) { return x.id === id; }); if (!m) return back();
    var w = who(m.by), self = function () { M.moment(id, back); }, mine = m.by === 'me', info = ['<b>' + L(w[1], w[2]) + '</b> · ' + L(since(m.t)[0], since(m.t)[1]) + '<br>' + L(m.en, m.zh)];
    var likers = (m.liked ? [L('You', '你')] : []).concat(m.likes.map(function (x) { return L(who(x)[1], who(x)[2]); }));
    if (likers.length) info.push('❤️ ' + likers.join(L(', ', '、')));
    m.cm.forEach(function (c) { var cw = c.by === 'me' ? [0, 'You', '你'] : who(c.by); info.push('💬 ' + L(cw[1], cw[2]) + L(': ', '：') + L(c.en, c.zh)); });
    var said = m.cm.some(function (x) { return x.by === 'me'; });
    var items = mine ? [{ icon: '❤️', en: m.likes.length + ' likes', zh: m.likes.length + ' 个赞', sub: ['Friends like it over the day', '一天里朋友会陆续点赞'], dim: true }] :
      [{ icon: '❤️', en: m.liked ? 'Liked' : 'Like', zh: m.liked ? '已赞' : '点赞', on: m.liked, disabled: m.liked, awake: false, act: function () { m.liked = true; var o = friend(m.by); o.close = Math.min(100, o.close + 2); S.likesGiven = (S.likesGiven || 0) + 1; self(); } }]
      .concat(CMTS_OUT.map(function (c) { return { icon: '💬', en: c[0], zh: c[1], sub: said ? ['Already commented', '已评论'] : ['Comment', '评论'], disabled: said, awake: false, act: function () { m.cm.push({ by: 'me', en: c[0], zh: c[1] }); var o = friend(m.by); o.close = Math.min(100, o.close + 3); o.last = Date.now(); self(); } }; }));
    showMenu({ fn: self, back: back, icon: '🌀', en: w[1], zh: w[2], cols: 2, info: info, items: items });
  };

  /* ---- lab mates (fictional) */
  var LAB_TALK = {
    kai: [['I have not seen daylight since Tuesday.', '我从周二就没见过太阳'], ['Gym? No? Badminton then.', '去健身吗？不去？那打羽毛球']],
    nora: [['Did you check the units?', '你检查单位了吗？'], ['Write the paper first, then the code. Kidding.', '先写论文再写代码。开玩笑的']],
    ben: [['The printer is mine until Thursday.', '打印机周四前归我'], ['Can I borrow your soldering iron? I will return it. Probably.', '借你烙铁用用？会还的，大概']],
    yuki: [['Sorry, one quick question…', '不好意思，问个小问题……'], ['How did you survive second year?', '博二是怎么活下来的？']]
  };
  var LAB_NEWS = [['Ben hogged the 3D printer again.', '本又霸占了 3D 打印机'], ["Kai's paper got accepted. Happy for him. Mostly.", '凯的论文中了。替他高兴，大概'], ['Yuki asked how to use ROS. One hour gone.', '由纪问我 ROS 怎么用，一小时没了'], ['Nora brought cake to group meeting.', '诺拉带了蛋糕来组会'], ['Someone microwaved fish in the lab kitchen.', '有人在实验室微波炉热鱼'], ['The group fridge is a crime scene.', '组里的冰箱惨不忍睹']];
  function labTick(t, quiet) {
    var d = new Date(t), h = d.getHours(), wd = d.getDay();
    if (wd === 0 || wd === 6 || h < 10 || h > 17 || S.asleep || S.job || S.labNewsDay === dayKey(t) || !chance(0.04)) return;
    S.labNewsDay = dayKey(t); var n = pick(LAB_NEWS); note('event', n[0], n[1], t);
    if (!quiet) toast('🔬 ' + n[0], '🔬 ' + n[1]);
  }
  M.labmates = function (back) {
    var self = function () { M.labmates(back); }, today = dayKey(), fri = new Date().getDay() === 5;
    showMenu({ fn: self, back: back, icon: '👥', en: 'Lab mates', zh: '实验室同学', cols: 2, info: [L('Everyone here is made up. The struggle is real.', '人物纯属虚构，痛苦是真的。')],
      items: LAB.map(function (p) { var o = friend(p[0]); return { icon: '🧑‍🔬', en: p[1], zh: p[2], sub: [p[3], p[4]], bar: o.close, awake: false, act: function () { var l = pick(LAB_TALK[p[0]]); say(p[1] + ': ' + l[0], p[2] + '：' + l[1], 3000); o.close = Math.min(100, o.close + 1); } }; }).concat([
        { icon: '☕', en: 'Coffee break', zh: '一起喝咖啡', sub: S.labCoffee === today ? ['Had one today', '今天喝过了'] : ['Mood +10 · everyone closer', '心情 +10 · 大家更熟'], disabled: S.labCoffee === today, close: true, act: function () { S.labCoffee = today; S.mood = clamp(S.mood + 10); S.energy = clamp(S.energy + 5); LAB.forEach(function (p) { var o = friend(p[0]); o.close = Math.min(100, o.close + 3); }); note('friend', 'had coffee with the lab', '和实验室的人喝了咖啡'); say('Coffee and gossip. Mostly gossip.', '咖啡加八卦，主要是八卦'); } },
        { icon: '🐛', en: 'Ask Nora about a bug', zh: '找诺拉看 bug', sub: S.labHelp === today ? ['Already asked today', '今天问过了'] : ['Research +4', '研究 +4'], disabled: S.labHelp === today, close: true, act: function () { S.labHelp = today; S.research = Math.min(100, S.research + 4); var o = friend('nora'); o.close = Math.min(100, o.close + 2); note('study', 'got help with a bug from Nora', '诺拉帮我看了 bug'); say('A missing minus sign. Two days of my life.', '少了个负号。浪费我两天。', 3200); } },
        { icon: '🍕', en: 'Pizza Friday', zh: '周五披萨', sub: !fri ? ['Fridays only', '只有周五'] : S.labPizza === today ? ['Eaten', '吃过了'] : ['Free pizza!', '免费披萨！'], disabled: !fri || S.labPizza === today, close: true, act: function () { S.labPizza = today; S.hunger = clamp(S.hunger + 35); S.mood = clamp(S.mood + 12); note('eat', 'had free pizza with the lab', '在组里蹭了免费披萨'); start('eat', 2200, { icon: 'pork' }); say('Free food tastes better.', '免费的最好吃'); } },
        { icon: '🏸', en: 'Badminton with Kai', zh: '和凯打羽毛球', sub: ['Energy −15 · mood +20', '精力 −15 · 心情 +20'], disabled: S.energy < 20, close: true, act: function () { S.energy = clamp(S.energy - 15); S.mood = clamp(S.mood + 20); var o = friend('kai'); o.close = Math.min(100, o.close + 4); note('play', 'played badminton with Kai', '和凯打了羽毛球'); var won = chance(0.4); say(won ? 'Won! Do not tell him it was luck.' : 'Lost 21–9. He has a PhD in badminton.', won ? '赢了！别告诉他是运气' : '21 比 9 输了。他是羽毛球博士吧', 3000); } }
      ]) });
  };


  /* ---- the UK map: every postcard lights up a dot; finish a region for a bonus */
  var GEO = { forestdean: [-2.55, 51.8], bourton: [-1.76, 51.88], exeter: [-3.53, 50.72], bournemouth: [-1.88, 50.72], newforest: [-1.57, 50.87], oxford: [-1.26, 51.75], highclere: [-1.36, 51.33], cambridge: [0.12, 52.2], altontowers: [-1.89, 52.99], nottingham: [-1.15, 52.95], liverpool: [-2.99, 53.4], blackpool: [-3.05, 53.82], leeds: [-1.55, 53.8], durham: [-1.57, 54.78], newcastle: [-1.61, 54.97], llangollen: [-3.17, 52.97], portmeirion: [-4.1, 52.91], llandudno: [-3.83, 53.33], anglesey: [-4.4, 53.27], edinburgh: [-3.19, 55.95], glasgow: [-4.25, 55.86], lochlomond: [-4.6, 56.1],
    bristol: [-2.59, 51.45], costco: [-2.5, 51.53], ikea: [-2.62, 51.52], bath: [-2.36, 51.38], weston: [-2.98, 51.35], glastonbury: [-2.7, 51.14], cheltenham: [-2.08, 51.9], swindon: [-1.78, 51.56], cotswolds: [-1.8, 51.85],
    stonehenge: [-1.83, 51.18], jurassic: [-2.3, 50.62], dartmoor: [-3.9, 50.57], newquay: [-5.08, 50.41], cornwall: [-5.6, 50.07], reading: [-0.97, 51.45], windsor: [-0.6, 51.48], london: [-0.12, 51.5], southend: [0.71, 51.54], canterbury: [1.08, 51.28],
    birmingham: [-1.9, 52.48], leicester: [-1.13, 52.63], shrewsbury: [-2.75, 52.71], chester: [-2.89, 53.19], peak: [-1.8, 53.3], manchester: [-2.24, 53.48], yorkshire: [-1.5, 54.2], lakes: [-3.1, 54.5],
    cardiff: [-3.18, 51.48], brecon: [-3.44, 51.88], swansea: [-3.94, 51.62], elan: [-3.65, 52.27], gower: [-4.2, 51.57], aberystwyth: [-4.08, 52.41], pembrokeshire: [-5.1, 51.8], eryri: [-4.08, 53.07],
    causeway: [-6.51, 55.24], glencoe: [-5.1, 56.68], fortwilliam: [-5.0, 56.82], inverness: [-4.22, 57.48], skye: [-6.18, 57.5] };
  var GB = [[-5.7, 50.05], [-5.2, 49.96], [-4.1, 50.33], [-3.4, 50.6], [-2.45, 50.55], [-1.3, 50.75], [-0.1, 50.8], [1.4, 51.12], [1.45, 51.38], [0.6, 51.52], [1.3, 51.85], [1.75, 52.48], [1.3, 52.95], [0.3, 52.85], [0.35, 53.15], [0.1, 53.6],
    [-0.08, 54.1], [-0.6, 54.5], [-1.15, 54.65], [-1.45, 55.0], [-2.0, 55.77], [-3.0, 56.0], [-2.6, 56.3], [-2.08, 57.15], [-2.0, 57.7], [-3.4, 57.7], [-4.1, 57.55], [-3.1, 58.45], [-3.4, 58.67], [-5.0, 58.62], [-5.2, 57.9], [-5.7, 57.3],
    [-5.85, 56.95], [-5.5, 56.4], [-5.7, 55.3], [-4.65, 55.45], [-5.1, 54.9], [-3.5, 54.95], [-3.6, 54.5], [-2.9, 54.1], [-3.05, 53.4], [-3.6, 53.32], [-4.6, 53.3], [-4.75, 52.8], [-4.1, 52.4], [-4.7, 52.1], [-5.3, 51.88], [-5.1, 51.65],
    [-4.3, 51.55], [-3.15, 51.45], [-2.7, 51.58], [-3.0, 51.3], [-3.5, 51.2], [-4.2, 51.2], [-4.55, 51.0], [-4.95, 50.55]];
  var NI = [[-5.45, 54.4], [-5.95, 54.05], [-6.3, 54.1], [-7.0, 54.2], [-7.5, 54.1], [-8.15, 54.45], [-7.6, 54.75], [-7.4, 55.05], [-6.95, 55.2], [-6.2, 55.25], [-5.75, 55.0], [-5.6, 54.6]];
  var REGIONS = { near: ['Around Bristol', '布里斯托周边'], sw: ['South West', '西南'], se: ['South East & London', '东南和伦敦'], mid: ['Midlands & North', '中部和北部'], wales: ['Wales', '威尔士'], scot: ['Scotland & N. Ireland', '苏格兰和北爱'] };
  function mapXY(ll) { return [Math.round((ll[0] + 8.4) * 10), Math.round((58.9 - ll[1]) * 16)]; }
  function ukMap(t) {
    var c = mk(106, 148), g = c.getContext('2d');
    R(g, 0, 0, 106, 148, '#bfe3f2');
    [GB, NI].forEach(function (poly) { g.beginPath(); poly.forEach(function (p, i) { var q = mapXY(p); if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.closePath(); g.fillStyle = '#a7d38f'; g.fill(); g.strokeStyle = '#6fa060'; g.lineWidth = 1; g.stroke(); });
    TRIPS.forEach(function (tr) { var ll = GEO[tr.id]; if (!ll) return; var q = mapXY(ll), seen = S.visits.includes(tr.id), done = S.regions.includes(tr.rg);
      if (seen) { g.globalAlpha = 0.35; R(g, q[0] - 2, q[1] - 2, 5, 5, done ? '#ff8a3d' : '#ffd23f'); g.globalAlpha = 1; R(g, q[0] - 1, q[1] - 1, 3, 3, done ? '#ff8a3d' : '#ffd23f'); R(g, q[0], q[1], 1, 1, '#fff6c8'); }
      else R(g, q[0], q[1], 2, 2, '#6d7b80'); });
    var h = mapXY(GEO.bristol); R(g, h[0] - 2, h[1] - 6, 5, 3, '#e0453a'); R(g, h[0] - 1, h[1] - 8, 3, 2, '#e0453a'); R(g, h[0], h[1] - 4, 1, 2, '#6b4423');
    return c;
  }
  function regionCheck(quiet) {
    Object.keys(REGIONS).forEach(function (rg) {
      if (S.regions.includes(rg)) return;
      var all = TRIPS.filter(function (x) { return x.rg === rg; });
      if (!all.every(function (x) { return S.visits.includes(x.id); })) return;
      S.regions.push(rg); earn(50); S.mood = clamp(S.mood + 15);
      note('event', 'visited everywhere in ' + REGIONS[rg][0] + ' (+50 coins)', '走遍了' + REGIONS[rg][1] + '（+50 金币）');
      postMe('🗺️ Done every place in ' + REGIONS[rg][0] + '!', '🗺️ ' + REGIONS[rg][1] + '全部打卡！');
      if (!quiet) { toast('🗺️ ' + REGIONS[rg][0] + ' complete! +50 🪙', '🗺️ ' + REGIONS[rg][1] + '全部点亮！+50 🪙'); say('Region complete. Achievement unlocked.', '这片全跑遍了，成就达成', 3200); }
    });
  }
  M.ukmap = function (back) {
    regionCheck(false);
    var self = function () { M.ukmap(back); };
    showMenu({ fn: self, back: back, icon: '🗺️', en: 'UK map · ' + S.visits.length + '/' + TRIPS.length, zh: '英国地图 · ' + S.visits.length + '/' + TRIPS.length, cols: 2,
      info: ['<img class="pj-map" alt="" src="' + ukMap().toDataURL() + '" style="display:block;width:100%;max-width:240px;margin:0 auto;image-rendering:pixelated">', L('Yellow: been there. Orange: whole region done (+50 🪙 each). The red roof is home.', '黄点：去过。橙点：整个地区跑遍（每个 +50 🪙）。红房子是家。')],
      items: Object.keys(REGIONS).map(function (rg) { var all = TRIPS.filter(function (x) { return x.rg === rg; }), n = all.filter(function (x) { return S.visits.includes(x.id); }).length, done = S.regions.includes(rg);
        return { icon: done ? '🏅' : '📍', en: REGIONS[rg][0], zh: REGIONS[rg][1], sub: [n + '/' + all.length + (done ? ' · complete' : ''), n + '/' + all.length + (done ? ' · 已完成' : '')], bar: Math.round(n / all.length * 100), on: done }; }) });
  };

  /* ---- photo album: trips, walks, parties, conferences, birds */
  function snap(k, en, zh, p, t) { S.album.unshift({ t: t || nowT(), k: k, en: en, zh: zh, p: p || '' }); S.album = S.album.slice(0, 60); }
  function niceDate(t) { var d = new Date(t); return [d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }), d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日']; }
  function photoCard(ph) {
    if (ph.k === 'trip') { var tr = TRIPS.find(function (x) { return x.id === ph.p; }); if (tr) return postcard(tr); }
    if (ph.k === 'conf' && confOf('conf-' + ph.p)) return confCard(confOf('conf-' + ph.p));
    var c = mk(64, 40), g = c.getContext('2d'), i;
    if (ph.k === 'visit') { R(g, 0, 0, 64, 40, '#dde7d0'); R(g, 0, 30, 64, 10, '#c9b48e'); R(g, 16, 26, 32, 3, '#8a6240'); R(g, 24, 20, 16, 6, '#9aa0aa'); R(g, 25, 20, 7, 2, '#d6262b'); R(g, 32, 20, 7, 2, '#efe3c0');
      [[6, '#3b6fb6'], [48, '#e07a5f']].forEach(function (q) { R(g, q[0] + 2, 8, 6, 6, '#f2c9a5'); R(g, q[0] + 2, 7, 6, 2, '#2a2a2a'); R(g, q[0], 14, 10, 12, q[1]); }); }
    else if (ph.k === 'bird') { R(g, 0, 0, 64, 40, '#a5d2e6'); R(g, 0, 28, 64, 12, '#7ca770'); R(g, 6, 18, 2, 12, '#6b4423'); R(g, 2, 12, 10, 8, '#4f8a4f'); var b = BIRDS.find(function (x) { return x.id === ph.p; }) || BIRDS[0]; R(g, 28, 16, 9, 6, b.c[0]); R(g, 35, 14, 4, 4, b.c[0]); R(g, 30, 19, 5, 3, b.c[1]); R(g, 39, 15, 2, 1, '#e0a33a'); R(g, 36, 15, 1, 1, '#111'); R(g, 31, 22, 1, 3, '#6b4423'); R(g, 34, 22, 1, 3, '#6b4423'); }
    else if (ph.k === 'fish') { R(g, 0, 0, 64, 40, '#8fd0f5'); R(g, 0, 18, 64, 22, '#2f86c4'); var f = FISH.find(function (x) { return x.id === ph.p; }) || FISH[0]; R(g, 20, 20, 20, 8, f.c); R(g, 16, 18, 4, 12, f.c); R(g, 36, 22, 1, 1, '#111'); for (i = 0; i < 4; i++) R(g, 22 + i * 4, 24, 2, 1, '#ffffff66'); }
    else { R(g, 0, 0, 64, 40, '#b9e3f7'); for (i = 0; i < 5; i++) { var hh = 14 + (i * 7) % 9; R(g, i * 13, 40 - hh - 6, 12, hh, ['#e8c39e', '#9fb7d0', '#e07a5f', '#f2c14e', '#a7d38f'][i]); R(g, i * 13 + 3, 40 - hh - 2, 3, 3, '#ffffffaa'); } R(g, 0, 34, 64, 6, '#818690'); }
    return c;
  }
  M.album = function (back) {
    var self = function () { M.album(back); };
    showMenu({ fn: self, back: back, icon: '🖼️', en: 'Photo album · ' + S.album.length, zh: '相册 · ' + S.album.length, cls: 'cards',
      info: S.album.length ? [L('Every trip, photo walk, party, conference and bird he snaps ends up here.', '自驾、扫街、聚会、开会、拍到的鸟都会存在这里。')] : [L('No photos yet. Go somewhere!', '还没有照片，出去走走吧！')],
      items: S.album.slice(0, 30).map(function (ph) { var d = niceDate(ph.t); return { canvas: photoCard(ph), en: ph.en, zh: ph.zh, sub: [d[0], d[1]] }; }) });
  };

  /* ---- conferences: one each month, generic cities, flights on the travel grant */
  var CONFS = [{ id: 'barcelona', en: 'Barcelona', zh: '巴塞罗那', sky: '#9fd4f0', b: '#e8c39e' }, { id: 'lisbon', en: 'Lisbon', zh: '里斯本', sky: '#8fd0f5', b: '#e8c39e' }, { id: 'vienna', en: 'Vienna', zh: '维也纳', sky: '#b9d7ef', b: '#d9cfb8' },
    { id: 'tokyo', en: 'Tokyo', zh: '东京', sky: '#f5c4d0', b: '#7d8597' }, { id: 'boston', en: 'Boston', zh: '波士顿', sky: '#a9cbe8', b: '#a9553f' }, { id: 'singapore', en: 'Singapore', zh: '新加坡', sky: '#9be0e8', b: '#cfd8dc' }];
  function confOf(id) { return id && id.indexOf('conf-') === 0 ? CONFS.find(function (c) { return 'conf-' + c.id === id; }) : null; }
  function confNow() { var d = new Date(); return CONFS[(d.getFullYear() * 12 + d.getMonth()) % CONFS.length]; }
  function paintConf(g, w, h, c, t) {
    var k = w / 96, i, f = function (x, y, ww, hh, col) { R(g, x * k, y * k, Math.max(1, ww * k), Math.max(1, hh * k), col); };
    f(0, 0, 96, 72, c.sky); for (i = 0; i < 8; i++) { var bh = 18 + (i * 37) % 16; f(i * 12, 46 - bh, 11, bh + 10, c.b); for (var y = 46 - bh + 3; y < 50; y += 5) { f(i * 12 + 2, y, 2, 2, '#ffffff88'); f(i * 12 + 7, y, 2, 2, '#ffffff88'); } }
    if (c.id === 'barcelona') { [60, 66, 74, 80].forEach(function (x, k) { f(x, 4 + (k % 2) * 3, 4, 44, '#c9a87a'); f(x + 1, 2 + (k % 2) * 3, 2, 3, '#e0453a'); }); f(58, 28, 28, 20, '#c9a87a'); }
    else if (c.id === 'tokyo') { f(70, 6, 2, 40, '#e0453a'); f(66, 18, 10, 2, '#e0453a'); f(64, 30, 14, 2, '#e0453a'); }
    else if (c.id === 'lisbon') { f(10, 44, 18, 8, '#f2c14e'); f(12, 46, 4, 3, '#cfe9f5'); f(20, 46, 4, 3, '#cfe9f5'); }
    else if (c.id === 'vienna') { f(62, 12, 20, 10, '#7fb5a0'); f(66, 8, 12, 4, '#7fb5a0'); f(71, 4, 2, 4, '#c9a342'); }
    else if (c.id === 'boston') { f(60, 8, 8, 40, '#a9553f'); f(63, 4, 2, 4, '#e8e2d2'); }
    else { [58, 70, 82].forEach(function (x) { f(x, 10, 8, 38, '#e3e8ec'); }); f(56, 8, 36, 3, '#5f6b73'); }
    f(0, 50, 96, 22, '#9aa0aa'); f(0, 50, 96, 1, '#7d8597');
    if (w < 90) { f(4, 4, 34, 7, '#2b3350'); f(7, 6, 28, 3, '#ffd23f'); return; }
    // the venue: a banner, a poster board and a few delegates
    f(4, 4, 44, 9, '#2b3350'); f(7, 7, 38, 3, '#ffd23f');
    f(48, 30, 26, 22, '#f6f5ef'); f(48, 30, 26, 2, '#2f5fb3'); f(51, 34, 9, 7, '#c9ccd2'); f(62, 34, 9, 3, '#c9ccd2'); f(62, 39, 7, 3, '#c9ccd2'); f(51, 44, 20, 2, '#c9ccd2'); f(52, 52, 2, 10, '#6b6f7a'); f(68, 52, 2, 10, '#6b6f7a');
    var hairs = ['#222', '#6b4423', '#c9a342'], shirts = ['#5f86ba', '#c94b3c', '#3f9b4b'];
    for (i = 0; i < 3; i++) { var bob = Math.floor((t || 0) / 400 + i) % 4 === 0 ? -1 : 0; person(76 + i * 7, 46 + bob, hairs[i], shirts[i], '#33415c'); }
  }
  function confCard(c) { var cv2 = mk(64, 40); paintConf(cv2.getContext('2d'), 64, 40, c, 0); return cv2; }
  function presentPoster() {
    var key = S.lastTrip + S.confAt; if (S.confPoster === key) return say('Already presented. Now for the free coffee.', '已经讲完了，该去蹭咖啡了');
    S.confPoster = key; S.research = Math.min(100, S.research + 6); S.mood = clamp(S.mood + 10); S.energy = clamp(S.energy - 8);
    note('study', 'presented a poster at the conference', '在会议上讲了海报');
    start('photo', 2400); var l = pick([['Someone asked a hard question. I said "future work".', '有人问了个难题，我说"未来工作"'], ['Three people stopped by. One was lost.', '来了三个人，有一个是迷路的'], ['Got a business card. Networking!', '收到一张名片，社交成功！']]); say(l[0], l[1], 3200);
  }
  function goConf(c) {
    if (S.job) return say('At work. Later.', '在上班呢，等会儿');
    if (!S.cheat && S.coins < 30) return refuse('Need 30 coins for registration', '注册费要 30 金币');
    if (S.energy < 40) return refuse('Too tired to fly anywhere', '太累了，飞不动');
    spend(30); S.confAt = Date.now(); if (!S.confs.includes(c.id)) { S.confs.push(c.id); toast('✈️ New postcard: ' + c.en, '✈️ 新明信片：' + c.zh); }
    S.scene = 'travel'; S.lastTrip = 'conf-' + c.id; hov = sel = null; S.lastOut = Date.now();
    S.energy = clamp(S.energy - 20); S.mood = clamp(S.mood + 15); S.research = Math.min(100, S.research + 4);
    note('out', 'flew to a conference in ' + c.en, '飞去' + c.zh + '开会');
    snap('conf', c.en, c.zh, c.id); postMe('✈️ Conference in ' + c.en + '. Poster ready, slides not.', '✈️ 在' + c.zh + '开会。海报好了，PPT 还没好', Date.now());
    closeMenu(); roomUI(); hintUI(); say('Conference in ' + c.en + '! Free coffee and imposter syndrome.', '在' + c.zh + '开会！免费咖啡和冒名顶替综合征', 3400);
  }
  M.conf = function (back) {
    var self = function () { M.conf(back); }, c = confNow(), wait = Date.now() - S.confAt < 5 * DAY, nopaper = !S.papers && !S.cheat;
    showMenu({ fn: self, back: back, icon: '✈️', en: 'Conferences', zh: '学术会议', cols: 1,
      info: [L('One conference a month. The travel grant covers flights; registration is 30 🪙. You need an accepted paper.', '每月一场会议。差旅基金报销机票，注册费 30 🪙。需要至少一篇接收的论文。'), L('Postcards collected: ', '已收集明信片：') + S.confs.length + '/' + CONFS.length],
      items: [{ canvas: confCard(c), en: c.en + ' · this month', zh: c.zh + ' · 本月', sub: nopaper ? ['Get a paper accepted first', '先中一篇论文'] : wait ? ['Just got back. Next one in a few days', '刚回来，过几天再去'] : ['30 🪙 · research +, mood +', '30 🪙 · 科研 +，心情 +'], disabled: nopaper || wait || (!S.cheat && S.coins < 30), act: function () { goConf(c); } }] });
  };

  /* ---- savings goal: a new car or a house deposit */
  var GOALS = { car: { icon: '🚙', en: 'A new car', zh: '换辆新车', target: 1500 }, house: { icon: '🏡', en: 'House deposit', zh: '买房首付', target: 5000 } };
  var ending = null;
  function deposit(n) { if (!S.goal) return; n = Math.min(n, S.coins); if (n <= 0) return; if (!S.cheat) S.coins -= n; S.goal.saved += n; note('buy', 'put ' + n + ' coins into savings', '存了 ' + n + ' 金币'); goalCheck(); }
  function goalCheck() {
    var g = S.goal && GOALS[S.goal.id]; if (!g || S.goal.saved < g.target) return;
    var id = S.goal.id; S.goalsDone.push(id); S.goal = null; S.mood = clamp(S.mood + 40);
    if (id === 'car') { S.car = 'audi'; note('event', 'bought a new car with his savings', '用攒的钱买了新车'); postMe('🚙 New car! Saved every coin for this.', '🚙 提新车了！每一分都是攒的'); }
    else { S.house = true; note('event', 'put down a deposit on a flat', '付了首付，有房了'); postMe('🏡 Got the keys. A home of my own.', '🏡 拿到钥匙了，有自己的家了'); }
    closeMenu(); ending = { k: id, t0: performance.now() }; hov = sel = null; hintUI();
    say(id === 'car' ? 'The new car is here!' : 'I own a home. Me!', id === 'car' ? '新车到了！' : '我有房了！我！', 5000);
    toast(GOALS[id].icon + ' ' + GOALS[id].en + ' · done!', GOALS[id].icon + ' ' + GOALS[id].zh + ' · 达成！');
  }
  function drawEnding(t) {
    var p = Math.min(1, (t - ending.t0) / 2500), i, frame = Math.floor(t / 125);
    rect(0, 0, W, H, '#ffcf8a'); rect(0, 0, W, 20, '#ffb36b'); rect(70, 10, 10, 10, '#fff2b3'); rect(0, 52, W, 20, '#7ca770');
    if (ending.k === 'car') { rect(0, 58, W, 14, '#818690'); rect(0, 64, W, 1, '#efdfaa'); audi(-40 + Math.round(p * 86), 44, false); }
    else {
      rect(50, 26, 36, 28, '#e8d9c0'); for (i = 0; i < 10; i++) rect(48 + i * 2, 26 - i, 40 - i * 4, 1, '#a9553f'); rect(64, 40, 8, 14, '#6b4a33'); rect(54, 32, 6, 6, '#9fd3f2'); rect(76, 32, 6, 6, '#9fd3f2');
      rect(88, 34, 2, 20, '#6b4423'); rect(84, 30, 10, 6, '#f6f5ef'); rect(85, 32, 8, 2, '#e0453a');
    }
    drawJelly(ending.k === 'car' ? 14 : 24, FLOOR - SH + 1 - (frame % 4 < 2 ? 1 : 0), { mouth: 'happy', glint: frame % 20 < 2, blink: false });
    if (ending.k === 'house') { rect(40, 46, 3, 2, '#ffd23f'); rect(42, 47, 3, 1, '#ffd23f'); }
    for (i = 0; i < 30; i++) { var cx = (i * 37 + Math.floor(t / 30) * (i % 3 + 1)) % W, cy = ((t / 12) * (0.6 + (i % 5) / 5) + i * 23) % H; px(cx, cy, ['#ff6a3d', '#ffd23f', '#57c7ff', '#8ef08e', '#ff8fb1'][i % 5]); }
    rect(18, 6, 60, 10, '#2b3350'); rect(20, 8, 56, 6, '#ffd23f');
  }
  M.savings = function (back) {
    var self = function () { M.savings(back); };
    if (!S.goal) return showMenu({ fn: self, back: back, icon: '🐷', en: 'Savings', zh: '存钱', cols: 1,
      info: [L('Pick something to save for. Coins you put in are locked away from impulse buys.', '选一个存钱目标。存进去的钱不会被冲动消费花掉。')].concat(S.goalsDone.length ? [L('Done so far: ', '已经达成：') + S.goalsDone.map(function (g) { return L(GOALS[g].en, GOALS[g].zh); }).join(L(', ', '、'))] : []),
      items: Object.keys(GOALS).map(function (id) { var g = GOALS[id], done = S.goalsDone.includes(id); return { icon: g.icon, en: g.en, zh: g.zh, sub: done ? ['Done!', '已达成！'] : [g.target + ' 🪙', g.target + ' 🪙'], on: done, disabled: done, act: function () { S.goal = { id: id, saved: 0 }; self(); } }; }) });
    var g = GOALS[S.goal.id], left = g.target - S.goal.saved;
    showMenu({ fn: self, back: back, icon: '🐷', en: g.en, zh: g.zh, cols: 2,
      info: [L('Saved ' + S.goal.saved + ' / ' + g.target + ' 🪙 · ' + left + ' to go', '已存 ' + S.goal.saved + ' / ' + g.target + ' 🪙 · 还差 ' + left)],
      items: [10, 50, 200].map(function (n) { return { icon: '🪙', en: 'Put in ' + n, zh: '存 ' + n, sub: ['Wallet ' + S.coins, '钱包 ' + S.coins], bar: Math.round(S.goal.saved / g.target * 100), disabled: S.coins < n, act: function () { deposit(n); if (S.goal) self(); } }; })
        .concat([{ icon: '💰', en: 'Put in everything', zh: '全部存进去', sub: [S.coins + ' 🪙', S.coins + ' 🪙'], disabled: S.coins <= 0, act: function () { deposit(S.coins); if (S.goal) self(); } },
          { icon: '😬', en: 'Take it all out', zh: '全部取出来', sub: ['Mood −10. Weak.', '心情 −10，没出息'], disabled: !S.goal.saved, act: function () { if (!S.cheat) S.coins += S.goal.saved; S.goal = null; S.mood = clamp(S.mood - 10); say('Raided the piggy bank. No regrets. Some regrets.', '把存钱罐砸了。不后悔。有点后悔。'); self(); } }]) });
  };


  /* ---- outdoors on a trip: fishing and birdwatching, with a field guide */
  var FISH = [{ id: 'mackerel', en: 'Mackerel', zh: '鲭鱼', c: '#4f7fa8', w: 'sea', p: 3 }, { id: 'bass', en: 'Sea bass', zh: '海鲈鱼', c: '#9aa7b0', w: 'sea', p: 2 }, { id: 'pollock', en: 'Pollock', zh: '青鳕', c: '#8a7a4a', w: 'sea', p: 2 },
    { id: 'crab', en: 'Crab', zh: '螃蟹', c: '#d0603a', w: 'sea', p: 2 }, { id: 'trout', en: 'Brown trout', zh: '褐鳟', c: '#a8874f', w: 'fresh', p: 3 }, { id: 'perch', en: 'Perch', zh: '河鲈', c: '#7a9e4f', w: 'fresh', p: 3 },
    { id: 'pike', en: 'Pike', zh: '白斑狗鱼', c: '#5d7a4a', w: 'fresh', p: 1 }, { id: 'salmon', en: 'Salmon', zh: '三文鱼', c: '#e08a6a', w: 'fresh', p: 1, rg: 'scot' }, { id: 'boot', en: 'Old boot', zh: '破靴子', c: '#5a4a3a', w: 'any', p: 1 }];
  var BIRDS = [{ id: 'robin', en: 'Robin', zh: '知更鸟', c: ['#8a6a4a', '#e0603a'], p: 3 }, { id: 'bluetit', en: 'Blue tit', zh: '蓝山雀', c: ['#4f86c4', '#f2d24e'], p: 3 }, { id: 'magpie', en: 'Magpie', zh: '喜鹊', c: ['#1f2026', '#f3f3f3'], p: 3 },
    { id: 'wren', en: 'Wren', zh: '鹪鹩', c: ['#8a6a4a', '#c9a37a'], p: 2 }, { id: 'gull', en: 'Herring gull', zh: '银鸥', c: ['#f3f3f3', '#9aa0aa'], p: 3, coast: true }, { id: 'puffin', en: 'Puffin', zh: '海鹦', c: ['#1f2026', '#ff8a3d'], p: 1, coast: true, months: [4, 5, 6, 7] },
    { id: 'heron', en: 'Grey heron', zh: '苍鹭', c: ['#9aa0aa', '#f3f3f3'], p: 2 }, { id: 'kingfisher', en: 'Kingfisher', zh: '翠鸟', c: ['#2fa0d0', '#ff8a3d'], p: 1 }, { id: 'kite', en: 'Red kite', zh: '赤鸢', c: ['#a9553f', '#e0c08a'], p: 2, rg: 'wales' },
    { id: 'eagle', en: 'Golden eagle', zh: '金雕', c: ['#6b4423', '#c9a342'], p: 1, rg: 'scot' }, { id: 'pheasant', en: 'Pheasant', zh: '雉鸡', c: ['#a9553f', '#3f9b4b'], p: 2 }, { id: 'owl', en: 'Barn owl', zh: '仓鸮', c: ['#e8d6b0', '#f6f5ef'], p: 1, night: true }];
  var SEA = ['bournemouth', 'blackpool', 'portmeirion', 'llandudno', 'anglesey', 'weston', 'jurassic', 'newquay', 'cornwall', 'gower', 'pembrokeshire', 'swansea', 'causeway', 'skye', 'southend', 'aberystwyth'], FRESH = ['llangollen', 'lochlomond', 'lakes', 'elan', 'brecon', 'glencoe', 'fortwilliam', 'inverness', 'peak', 'eryri', 'cotswolds'];
  function waterOf(id) { return SEA.includes(id) ? 'sea' : FRESH.includes(id) ? 'fresh' : null; }
  function weighted(list) { var tot = list.reduce(function (a, x) { return a + x.p; }, 0), q = Math.random() * tot; for (var i = 0; i < list.length; i++) { q -= list[i].p; if (q < 0) return list[i]; } return list[0]; }
  function tripRg() { var tr = TRIPS.find(function (x) { return x.id === S.lastTrip; }); return tr ? tr.rg : ''; }
  function fishPool() { var w = waterOf(S.lastTrip), rg = tripRg(); return FISH.filter(function (f) { return (f.w === w || f.w === 'any') && (!f.rg || f.rg === rg); }); }
  function birdPool() { var coast = SEA.includes(S.lastTrip), rg = tripRg(), m = new Date().getMonth() + 1, h = new Date().getHours(), night = h >= 19 || h < 6;
    return BIRDS.filter(function (b) { return (!b.coast || coast) && (!b.rg || b.rg === rg) && (!b.months || b.months.includes(m)) && (b.night ? night : true); }); }
  M.outdoor = function () {
    var w = waterOf(S.lastTrip), tr = TRIPS.find(function (x) { return x.id === S.lastTrip; }) || { en: 'Out', zh: '外面' };
    showMenu({ fn: M.outdoor, icon: '🏞️', en: tr.en, zh: tr.zh, cols: 2, items: [
      { icon: '📷', en: 'Take a photo', zh: '拍张照', sub: ['Goes in the album', '存进相册'], close: true, act: function () { doPlay(GAMES_BY.photo); } },
      { icon: '🎣', en: 'Go fishing', zh: '钓鱼', sub: w ? [w === 'sea' ? 'Sea fishing' : 'Lake / river', w === 'sea' ? '海钓' : '湖钓 / 河钓'] : ['No water here', '这里没水'], disabled: !w, close: true, act: function () { miniOpen('fish'); } },
      { icon: '🔭', en: 'Birdwatching', zh: '观鸟', sub: ['Snap what flies by', '拍下飞过的鸟'], close: true, act: function () { miniOpen('bird'); } },
      { icon: '📖', en: 'Field guide', zh: '图鉴', sub: [Object.keys(S.dex.fish).length + '/' + FISH.length + ' fish · ' + Object.keys(S.dex.bird).length + '/' + BIRDS.length + ' birds', Object.keys(S.dex.fish).length + '/' + FISH.length + ' 鱼 · ' + Object.keys(S.dex.bird).length + '/' + BIRDS.length + ' 鸟'], awake: false, act: function () { M.dex(M.outdoor); } }
    ] });
  };
  M.dex = function (back) {
    var self = function () { M.dex(back); }, cell = function (x, kind) { var n = S.dex[kind][x.id];
      return n ? { canvas: photoCard({ k: kind, p: x.id }), en: x.en, zh: x.zh, sub: ['× ' + n + (x.p === 1 ? ' · rare' : ''), '× ' + n + (x.p === 1 ? ' · 稀有' : '')], on: true } : { icon: '❔', en: '???', zh: '？？？', sub: [kind === 'fish' ? 'Fish' : 'Bird', kind === 'fish' ? '鱼' : '鸟'], dim: true }; };
    showMenu({ fn: self, back: back, icon: '📖', en: 'Field guide', zh: '图鉴', cls: 'cards',
      info: [L('Fish at the coast, lakes and rivers on road trips; birds anywhere. Some only show up in certain regions, seasons or at night.', '自驾到海边、湖边、河边可以钓鱼，哪里都能观鸟。有些只在特定地区、季节或夜里出现。')],
      items: FISH.map(function (f) { return cell(f, 'fish'); }).concat(BIRDS.map(function (b) { return cell(b, 'bird'); })) });
  };

  /* ---- mini-games on the screen: fishing, birdwatching, Game Boy snake */
  var mini = null;
  function miniOpen(type) {
    if (type !== 'snake' && S.energy < 10) return refuse('Too tired. The fish can wait.', '太累了，鱼可以等');
    closeMenu(); hov = sel = null; mini = { type: type, phase: 'ready', t0: performance.now(), until: 0 };
    if (type === 'snake') snakeReset();
    hintUI();
  }
  function miniStop() { mini = null; hintUI(); }
  function miniText() {
    var m = mini, ty = m.type;
    if (ty === 'snake') return m.phase === 'run' ? '🐍 ' + L('Score ' + m.score + ' · best ' + S.snakeBest, '得分 ' + m.score + ' · 最高 ' + S.snakeBest) : m.phase === 'ready' ? L('A to start · ▲▼◀▶ to steer · B to leave', 'A 开始 · ▲▼◀▶ 控制方向 · B 离开') : '💥 ' + L(m.result[0] + ' · A again · B leave', m.result[1] + ' · A 再来 · B 离开');
    if (m.phase === 'ready') return ty === 'fish' ? L('A to cast · press A the moment it bites · B to leave', 'A 甩竿 · 咬钩那一刻按 A · B 离开') : L('A to look through the binoculars · A again to snap when a bird lands · B to leave', 'A 拿起望远镜 · 鸟落下时再按 A 拍照 · B 离开');
    if (m.phase === 'wait') return ty === 'fish' ? '🎣 ' + L('Waiting… patience.', '等着……要有耐心') : '🔭 ' + L('Scanning the trees…', '在树上找……');
    if (m.phase === 'bite') return ty === 'fish' ? '❗ ' + L('BITE! Press A!', '咬钩了！按 A！') : '❗ ' + L('There! Press A!', '在那！按 A！');
    return (m.win ? '🎉 ' : '😅 ') + L(m.result[0] + ' · A again · B leave', m.result[1] + ' · A 再来 · B 离开');
  }
  function miniPad(k) {
    if (k === 'b' || k === 'select') return miniStop();
    var m = mini, now = performance.now();
    if (m.type === 'snake') {
      var d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[k];
      if (d && m.phase === 'run') { if (d[0] !== -m.dir[0] || d[1] !== -m.dir[1]) m.next = d; return; }
      if ((k === 'a' || k === 'start') && m.phase !== 'run') { snakeReset(); m.phase = 'run'; m.last = now; hintUI(); }
      return;
    }
    if (k !== 'a' && k !== 'start') return;
    if (m.phase === 'ready' || m.phase === 'done') {
      if (S.energy < 10) { miniStop(); return refuse('Too tired. Time to head home.', '太累了，该回家了'); }
      S.energy = clamp(S.energy - 2); m.phase = 'wait'; m.until = now + 1500 + Math.random() * 3000; m.catchOf = m.type === 'fish' ? weighted(fishPool()) : weighted(birdPool()); hintUI(); return;
    }
    if (m.phase === 'wait') { m.phase = 'done'; m.win = false; m.result = m.type === 'fish' ? ['Too early, scared it off', '太早了，鱼吓跑了'] : ['Nothing there yet', '那里还没有鸟']; hintUI(); return; }
    if (m.phase === 'bite') miniCatch();
  }
  function miniTap(p) {
    var m = mini;
    if (m.type === 'snake' && m.phase === 'run') { var hd = m.body[0], dx = p[0] - (hd[0] * 4 + 2), dy = p[1] - (8 + hd[1] * 4 + 2); miniPad(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up')); return; }
    miniPad('a');
  }
  function miniCatch() {
    var m = mini, x = m.catchOf, kind = m.type === 'fish' ? 'fish' : 'bird', first = !S.dex[kind][x.id];
    S.dex[kind][x.id] = (S.dex[kind][x.id] || 0) + 1; m.phase = 'done'; m.win = true; S.mood = clamp(S.mood + 4);
    m.result = kind === 'fish' ? (x.id === 'boot' ? ['An old boot. Classic.', '钓到一只破靴子，经典'] : ['Caught a ' + x.en.toLowerCase() + '!', '钓到一条' + x.zh + '！']) : ['Snapped a ' + x.en.toLowerCase() + '!', '拍到了' + x.zh + '！'];
    note('play', (kind === 'fish' ? 'caught ' : 'spotted ') + an(x.en.toLowerCase()), (kind === 'fish' ? '钓到了' : '拍到了') + x.zh);
    if (first) { earn(5); toast('📖 New ' + kind + ': ' + x.en + ' +5 🪙', '📖 新' + (kind === 'fish' ? '鱼' : '鸟') + '：' + x.zh + ' +5 🪙'); snap(kind, x.en, x.zh, x.id); if (x.p === 1) postMe((kind === 'fish' ? '🎣 ' : '🔭 ') + 'Rare one today: ' + x.en + '!', (kind === 'fish' ? '🎣 ' : '🔭 ') + '今天遇到稀有的：' + x.zh + '！'); }
    hintUI(); save();
  }
  function snakeReset() { var m = mini; m.body = [[8, 7], [7, 7], [6, 7]]; m.dir = [1, 0]; m.next = [1, 0]; m.score = 0; m.food = [16, 7]; m.phase = m.phase === 'run' ? 'run' : m.phase; }
  function snakeStep(now) {
    var m = mini; if (now - m.last < Math.max(80, 150 - m.score * 3)) return; m.last = now; m.dir = m.next;
    var hd = [m.body[0][0] + m.dir[0], m.body[0][1] + m.dir[1]];
    if (hd[0] < 0 || hd[0] >= 24 || hd[1] < 0 || hd[1] >= 14 || m.body.some(function (b) { return b[0] === hd[0] && b[1] === hd[1]; })) {
      m.phase = 'done'; var best = m.score > S.snakeBest; if (best) S.snakeBest = m.score;
      var paid = m.score >= 10 && S.snakeDay !== dayKey(); if (paid) { S.snakeDay = dayKey(); earn(15); }
      m.result = [(best ? 'New best! ' : 'Game over. ') + m.score + (paid ? ' · +15 coins' : ''), (best ? '新纪录！' : '游戏结束。') + m.score + ' 分' + (paid ? ' · +15 金币' : '')];
      S.mood = clamp(S.mood + 3); note('play', 'played Snake on the Game Boy (' + m.score + ')', '玩 Game Boy 贪吃蛇（' + m.score + ' 分）'); hintUI(); return;
    }
    m.body.unshift(hd);
    if (hd[0] === m.food[0] && hd[1] === m.food[1]) { m.score++; do { m.food = [Math.floor(Math.random() * 24), Math.floor(Math.random() * 14)]; } while (m.body.some(function (b) { return b[0] === m.food[0] && b[1] === m.food[1]; })); hintUI(); }
    else m.body.pop();
  }
  function drawMini(t) {
    var m = mini, now = performance.now(), frame = Math.floor(t / 125), i;
    if (m.type === 'snake') {
      if (m.phase === 'run') snakeStep(now);
      rect(0, 0, W, H, '#0f380f'); rect(0, 8, W, 56, '#9bbc0f'); rect(0, 0, W, 8, '#306230'); rect(2, 2, 3, 3, '#8bac0f');
      for (i = 0; i < Math.min(m.score, 20); i++) px(8 + i * 4, 3, '#9bbc0f');
      rect(m.food[0] * 4 + 1, 8 + m.food[1] * 4 + 1, 2, 2, '#0f380f'); px(m.food[0] * 4 + 2, 8 + m.food[1] * 4, '#306230');
      m.body.forEach(function (b, k) { rect(b[0] * 4, 8 + b[1] * 4, 4, 4, k ? '#306230' : '#0f380f'); if (k) rect(b[0] * 4 + 1, 8 + b[1] * 4 + 1, 2, 2, '#8bac0f'); });
      rect(0, 64, W, 8, '#306230'); if (m.phase !== 'run') { rect(28, 30, 40, 12, '#0f380f'); rect(30, 32, 36, 8, '#8bac0f'); for (i = 0; i < 5; i++) rect(33 + i * 6, 35, 4, 2, '#0f380f'); }
      return;
    }
    if (m.phase === 'wait' && now > m.until) { m.phase = 'bite'; m.until = now + (m.catchOf.p === 1 ? 700 : 950); hintUI(); }
    if (m.phase === 'bite' && now > m.until) { m.phase = 'done'; m.win = false; m.result = m.type === 'fish' ? ['It got away', '跑了'] : ['It flew off', '飞走了']; hintUI(); }
    if (m.type === 'fish') {
      var sea = waterOf(S.lastTrip) === 'sea';
      rect(0, 0, W, H, '#a5d2e6'); rect(0, 22, W, 50, sea ? '#2f86c4' : '#3d7f8f'); for (i = 0; i < 8; i++) rect((i * 23 + frame) % W, 28 + (i * 9) % 40, 6, 1, '#ffffff55');
      rect(0, 50, 30, 22, sea ? '#d0bd8f' : '#6f8f53');
      drawJelly(4, 50 - SH + 1, { mouth: m.win ? 'happy' : 'flat', glint: false, blink: frame % 32 === 0 });
      var bx = 58, by = 40 + (m.phase === 'bite' ? 3 + (frame % 2) : Math.round(Math.sin(t / 400))), tip = [24, 14];
      ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(16, 34); ctx.lineTo(tip[0], tip[1]); ctx.stroke();
      if (m.phase !== 'ready') { ctx.strokeStyle = '#ffffffaa'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(tip[0], tip[1]); ctx.quadraticCurveTo(44, 22, bx + 1, by); ctx.stroke(); rect(bx, by, 3, 2, '#e0453a'); rect(bx, by + 2, 3, 1, '#f3f3f3'); }
      if (m.phase === 'bite') { rect(bx + 1, by - 10, 2, 5, '#ffd23f'); rect(bx + 1, by - 4, 2, 2, '#ffd23f'); }
      if (m.phase === 'done' && m.win) { var x = m.catchOf; rect(36, 10, 30, 14, '#f6f5ef'); rect(42, 13, 16, 7, x.c); rect(39, 12, 3, 11, x.c); px(55, 15, '#111'); }
    } else {
      rect(0, 0, W, H, '#a5d2e6'); rect(0, 44, W, 28, '#7ca770'); for (i = 0; i < 3; i++) { rect(12 + i * 30, 26, 4, 20, '#6b4423'); rect(4 + i * 30, 12, 20, 16, '#4f8a4f'); rect(8 + i * 30, 8, 12, 6, '#5fa05a'); }
      var bird = m.catchOf;
      if ((m.phase === 'bite' || (m.phase === 'done' && m.win)) && bird) { var bxx = 50, byy = 20; rect(bxx, byy, 9, 6, bird.c[0]); rect(bxx + 7, byy - 2, 4, 4, bird.c[0]); rect(bxx + 2, byy + 3, 5, 3, bird.c[1]); rect(bxx + 11, byy - 1, 2, 1, '#e0a33a'); px(bxx + 8, byy - 1, '#111'); rect(bxx + 3, byy + 6, 1, 2, '#6b4423'); rect(bxx + 6, byy + 6, 1, 2, '#6b4423'); }
      if (m.phase !== 'ready' && !(m.phase === 'done' && m.win)) { // binocular view
        var cx = 52 + Math.round(Math.sin(t / 700) * (m.phase === 'bite' ? 2 : 18)), cy = 24;
        ctx.save(); ctx.fillStyle = '#0b0d14'; ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.ellipse(cx, cy, 22, 14, 0, 0, 7); ctx.fill('evenodd'); ctx.restore(); rect(cx - 1, cy - 14, 2, 4, '#0b0d14'); rect(cx - 1, cy + 11, 2, 4, '#0b0d14');
      } else drawJelly(6, FLOOR - SH + 1, { mouth: m.win ? 'happy' : 'flat', glint: false, blink: frame % 32 === 0 });
      if (m.phase === 'done' && m.win) { rect(0, 0, W, 2, '#fff'); }
    }
  }

  /* ---- the viva: countdown, milestones, and the big day */
  var MILESTONES = [
    ['review1', '📋', 'First annual review', '第一次年度评审', function () { return S.phd >= 30 || S.grads > 0; }],
    ['submit', '📮', 'Submit a paper', '投出第一篇稿', function () { return !!S.reviewAt || S.papers > 0 || S.rejected > 0 || (S.rejections || 0) > 0; }],
    ['reject', '💔', 'Survive a rejection', '挺过一次拒稿', function () { return (S.rejections || 0) > 0; }],
    ['revise', '✏️', 'Do the revisions', '完成返修', function () { return S.rejected > 0; }],
    ['review2', '📋', 'Second annual review', '第二次年度评审', function () { return S.phd >= 65 || S.grads > 0; }],
    ['thesis', '📚', 'Thesis drafted', '论文初稿完成', function () { return S.phd >= 90 || S.grads > 0; }],
    ['viva', '🎓', 'The viva', '答辩', function () { return S.grads > 0; }]
  ];
  var REVIEW_LINES = [['The panel said: keep going.', '评审组说：继续加油。'], ['Passed. Two pages of comments, all of them fair.', '过了。两页意见，都挺中肯。'], ['Passed. Somebody asked about the timeline. Gulp.', '过了。有人问时间线，咽了口水。']];
  function vivaDays() { return Math.max(0, Math.ceil((100 - S.phd) / 6)); }
  function msTick(t, quiet) {
    MILESTONES.forEach(function (m) {
      if (S.ms.includes(m[0]) || !m[4]()) return; S.ms.push(m[0]);
      if (m[0] === 'review1' || m[0] === 'review2') { var l = pick(REVIEW_LINES); S.mood = clamp(S.mood + 5); note('event', 'passed the ' + (m[0] === 'review1' ? 'first' : 'second') + ' annual review', '通过了' + (m[0] === 'review1' ? '第一次' : '第二次') + '年度评审', t); if (!quiet) { toast('📋 ' + m[2] + ': passed', '📋 ' + m[3] + '：通过'); say(l[0], l[1], 3400); } }
      else if (m[0] !== 'viva' && !quiet) toast(m[1] + ' ' + L('Milestone: ', '里程碑：') + L(m[2], m[3]), m[1] + ' ' + L('Milestone: ', '里程碑：') + L(m[2], m[3]));
    });
  }
  M.viva = function (back) {
    var self = function () { M.viva(back); }, d = vivaDays();
    showMenu({ fn: self, back: back, icon: '⏳', en: 'Viva countdown', zh: '答辩倒计时', cols: 1,
      info: ['<b style="font-size:1.4em">' + L(d ? '≈ ' + d + ' days to go' : 'Ready for the viva', d ? '还有约 ' + d + ' 天' : '可以答辩了') + '</b>', L('PhD ' + Math.floor(S.phd) + '% · at a normal pace. Research at night to get there. Reaching 100% starts the viva.', '博士进度 ' + Math.floor(S.phd) + '% · 按正常速度估算。晚上做科研推进度，到 100% 就答辩。')],
      items: MILESTONES.map(function (m) { var ok = S.ms.includes(m[0]) || m[4](); return { icon: ok ? '✅' : m[1], en: m[2], zh: m[3], sub: ok ? ['Done', '已完成'] : ['Not yet', '还没'], on: ok, dim: !ok }; }) });
  };
  var viva = null;
  function vivaDay() {
    closeMenu(); hov = sel = null; act = null; viva = { t0: performance.now() }; S.scene = 'lab'; hintUI();
    say('Viva day. Deep breaths.', '答辩日，深呼吸', 2200);
    setTimeout(function () { if (viva) say('Examiner: "Interesting. Why this approach?"', '考官："有意思。为什么用这个方法？"', 2400); }, 2300);
    setTimeout(function () { if (viva) say('"Congratulations, Dr. Jelly. Minor corrections."', '"恭喜你，刘博士。小修即可。"', 2600); }, 4700);
  }
  function drawViva(t) {
    var e = t - viva.t0, frame = Math.floor(t / 125), i;
    rect(0, 0, W, H, '#2b3350'); rect(0, FLOOR + 1, W, H - FLOOR, '#4b4f58');
    rect(6, 6, 40, 26, '#f6f5ef'); rect(6, 6, 40, 3, '#2f5fb3'); // the slide
    var sl = Math.floor(e / 900) % 3;
    if (sl === 0) { for (i = 0; i < 4; i++) rect(10 + i * 8, 28 - (6 + i * 4), 5, 6 + i * 4, ['#57c7ff', '#3f9b4b', '#ffd23f', '#e0453a'][i]); }
    else if (sl === 1) { for (i = 0; i < 4; i++) rect(10, 12 + i * 4, 30 - i * 5, 2, '#9aa0aa'); }
    else { ctx.strokeStyle = '#e0453a'; ctx.beginPath(); ctx.moveTo(10, 28); for (i = 0; i < 8; i++) ctx.lineTo(10 + i * 4, 28 - i * 2 - (i % 2) * 2); ctx.stroke(); }
    rect(56, 46, 38, 4, '#8a6240'); rect(58, 50, 2, 12, '#6b4a33'); rect(90, 50, 2, 12, '#6b4a33');
    guest(62, ['#6b6f7a', '#3b4a6b', '#2d3240'], t, 0, false); guest(78, ['#c9c6bb', '#6b3b3b', '#2d3240'], t, 1, false);
    rect(56, 46, 38, 4, '#8a6240');
    drawJelly(28, FLOOR - SH + 1, { mouth: e > 4600 ? 'happy' : 'flat', glint: frame % 30 < 2, blink: frame % 32 === 0 });
    if (e < 2300) { rect(44, 40, 4, 1, '#e0453a'); }
    else if (e < 4600) { if (frame % 4 < 2) { rect(68, 30, 2, 2, '#ffd23f'); rect(70, 28, 2, 2, '#ffd23f'); rect(69, 34, 2, 2, '#ffd23f'); } }
    else { rect(20, 2, 56, 8, '#ffd23f'); rect(22, 4, 52, 4, '#3f9b4b'); for (i = 0; i < 24; i++) px((i * 37 + Math.floor(t / 25)) % W, ((t / 10) * (0.5 + (i % 4) / 4) + i * 17) % H, ['#ff6a3d', '#ffd23f', '#57c7ff', '#8ef08e'][i % 4]); }
  }

  M.computer = function () {
    var n = S.parcels.length;
    showMenu({ fn: M.computer, icon: '💻', en: 'Computer', zh: '电脑', cols: 2, items: [
      { icon: '🔬', en: 'Do research', zh: '做科研', sub: [curProject().en, curProject().zh], close: true, act: function () { doStudy(); } },
      { icon: '🛒', en: 'Shop online', zh: '网购', sub: n ? [n + ' on the way', n + ' 个快递在路上'] : ['8 shops', '8 家店'], awake: false, act: function () { M.shops(M.computer); } },
      { icon: '✈️', en: 'Conferences', zh: '学术会议', sub: [confNow().en + ' this month', '本月：' + confNow().zh], awake: false, act: function () { M.conf(M.computer); } },
      { icon: '👥', en: 'Lab mates', zh: '实验室同学', sub: [LAB.length + ' people, all made up', LAB.length + ' 个人，纯属虚构'], awake: false, act: function () { M.labmates(M.computer); } },
      { icon: '✉️', en: 'Email', zh: '邮件', sub: S.mail ? ['1 unread', '1 封未读'] : ['Inbox zero', '没有新邮件'], on: !!S.mail, act: function () { M.mail(M.computer); } },
      { icon: '🌐', en: 'Update my website', zh: '更新网站', sub: S.webDay === dayKey() ? ['Updated today', '今天更新过了'] : ['jellyjinzheliu.com', 'jellyjinzheliu.com'], disabled: S.webDay === dayKey(), close: true, act: updateSite }
    ] });
  };
  function updateSite() {
    if (chance(0.5)) return say('Never mind. Too much effort.', '算了，太麻烦了');
    S.webDay = dayKey(); S.scene = 'lab'; start('study', 2200); S.mood = clamp(S.mood + 6); earn(5);
    note('study', 'updated my website', '更新了一下网站', Date.now(), 'web'); say('I should update my website more often.', '有空得把我网站更新一下');
  }
  M.mail = function (back) {
    var self = function () { M.mail(back); };
    if (!S.mail) return showMenu({ fn: self, back: back, icon: '✉️', en: 'Email', zh: '邮件', items: [], info: [L('Inbox zero. Suspiciously quiet.', '收件箱空空的，安静得有点可疑。')] });
    showMenu({ fn: self, back: back, icon: '✉️', en: 'Email', zh: '邮件', cols: 1, info: [L('From: Supervisor · "Can we catch up on progress this week?"', '发件人：导师 ·「这周聊一下进展？」')], items: [
      { icon: '📊', en: 'Make slides for the meeting', zh: '赶紧做个 PPT', sub: ['Research boost for 12 h', '12 小时内科研效率提升'], close: true, act: function () {
        S.mail = 0; S.deadlineUntil = Math.max(S.deadlineUntil, Date.now() + 12 * HOUR); S.mood = clamp(S.mood - 5); S.energy = clamp(S.energy - 5);
        note('event', 'made slides for a supervisor meeting', '给组会赶了个 PPT'); S.scene = 'lab'; start('study', 2200); say('Better make some slides. Quickly.', '我得赶紧弄个PPT'); } }] });
  };
  M.phone = function (back) {
    var self = function () { M.phone(back); }, n = S.parcels.length;
    if (chance(0.15)) say('Why did I open my phone again?', '我打开手机要干啥来着');
    showMenu({ fn: self, back: back, icon: '📱', en: 'Phone', zh: '手机', cols: 2, items: [
      { icon: '🛒', en: 'Shopping', zh: '购物', sub: onSaleAny() ? ['Sale on today!', '今天有打折！'] : ['8 shops', '8 家店'], awake: false, act: function () { M.shops(self); } },
      { icon: '💬', en: 'Chats', zh: '聊天', sub: chatWaiting() ? ['Someone is waiting for you', '有人等你回复'] : [FRIENDS.length + ' contacts', FRIENDS.length + ' 个联系人'], on: chatWaiting(), awake: false, act: function () { M.friends(self); } },
      { icon: '📦', en: 'Parcels', zh: '快递', sub: n ? [n + ' on the way', n + ' 个在路上'] : ['None', '没有快递'], awake: false, act: function () { M.parcels(self); } },
      { icon: '💼', en: 'Part-time jobs', zh: '兼职', sub: S.job ? ['At work · ' + jobLeft() + ' min', '上班中 · ' + jobLeft() + ' 分钟'] : [JOBS.length + ' gigs', JOBS.length + ' 份工'], on: !!S.job, awake: false, act: function () { M.jobs(self); } },
      { icon: '🏠', en: 'Renovate', zh: '装修', sub: ['Walls & floors', '墙面和地板'], awake: false, act: function () { M.renovate(self); } },
      { icon: '🌀', en: 'Moments', zh: '朋友圈', sub: momentsNew() ? [momentsNew() + ' new', momentsNew() + ' 条新动态'] : ['Friends\' posts', '朋友动态'], on: momentsNew() > 0, awake: false, act: function () { M.moments(self); } },
      { icon: '🍲', en: 'Friends over', zh: '请朋友来', sub: visitOn() ? [visitOn().en, visitOn().zh] : ['Hotpot, PS5, Liam', '火锅、PS5、李阿母'], on: !!visitOn(), awake: false, act: function () { M.invite(self); } },
      { icon: '🖼️', en: 'Album', zh: '相册', sub: [S.album.length + ' photos', S.album.length + ' 张照片'], awake: false, act: function () { M.album(self); } },
      { icon: '🐷', en: 'Savings', zh: '存钱', sub: S.goal ? [Math.floor(S.goal.saved / GOALS[S.goal.id].target * 100) + '% · ' + GOALS[S.goal.id].en, Math.floor(S.goal.saved / GOALS[S.goal.id].target * 100) + '% · ' + GOALS[S.goal.id].zh] : ['Pick a goal', '定个目标'], awake: false, act: function () { M.savings(self); } },
      { icon: '📔', en: "Jelly's diary", zh: '金桔日记', sub: [Object.keys(S.diaries).length + 1 + ' days', Object.keys(S.diaries).length + 1 + ' 天'], awake: false, act: function () { M.diary(self); } }
    ] });
  };
  function onSaleAny() { return S.sale && S.sale.day === dayKey(); }

  /* ---- shops */
  M.shops = function (back) {
    var self = function () { M.shops(back); }, net = Date.now() < S.netDownUntil;
    showMenu({ fn: self, back: back, icon: '🛒', en: 'Shopping', zh: '购物', cols: 2,
      info: [net ? L("No internet. What's even the point?", '没网我还活啥') : onSaleAny() ? '🔥 ' + L(shopOf(S.sale.shop).en + ' is 30% off today', shopOf(S.sale.shop).zh + ' 今天打七折') : L('Parcels arrive in real time. Royal Mail permitting.', '快递按真实时间送达。看 Royal Mail 心情。')],
      items: SHOPS.map(function (s) { return { icon: s.icon, en: s.en, zh: s.zh, sub: onSale(s.id) ? ['30% off today!', '今天七折！'] : s.about, on: onSale(s.id), disabled: net, awake: false, act: function () { M.store(s.id, self); } }; }) });
  };
  M.store = function (id, back) {
    var s = shopOf(id), self = function () { M.store(id, back); }, items;
    if (id === 'ebay') {
      items = ebay().map(function (l) {
        var it = gadgetItem(l.id, priceOf('ebay', l.price));
        return { icon: it.icon, en: it.en, zh: it.zh, sub: [it.price + ' 🪙 · used', it.price + ' 🪙 · 二手'], awake: false, act: function () { M.listing(l, self); } };
      });
      if (!items.length) items.push({ icon: '🔍', en: 'Nothing new today', zh: '今天没有新货', dim: true });
    } else {
      items = ITEMS.filter(function (i) { return i.shop === id; }).map(function (it) {
        var have = unique(it) && owns(it), wait = unique(it) && pending(it), price = priceOf(id, it.price);
        var extra = it.kind === 'pantry' ? ' · ' + (S.pantry.beef || 0) + ' left' : it.kind === 'parts' ? ' · have ' + S.parts : it.kind === 'filament' ? ' · ' + S.filament + ' left' : '';
        var extraZh = it.kind === 'pantry' ? ' · 剩 ' + (S.pantry.beef || 0) : it.kind === 'parts' ? ' · 现有 ' + S.parts : it.kind === 'filament' ? ' · 剩 ' + S.filament : '';
        return { icon: it.icon, en: it.en, zh: it.zh, on: have, dim: have,
          sub: have ? ['Owned', '已拥有'] : wait ? ['On the way', '在路上'] : it.kind === 'look' ? ['Free', '免费'] : [price + ' 🪙' + (price < it.price ? ' (was ' + it.price + ')' : '') + extra, price + ' 🪙' + (price < it.price ? '（原价 ' + it.price + '）' : '') + extraZh],
          disabled: have || wait, act: function () { buy(it, price); } };
      });
    }
    showMenu({ fn: self, back: back, icon: s.icon, en: s.en + (onSale(id) ? ' · SALE' : ''), zh: s.zh + (onSale(id) ? ' · 打折' : ''), cols: 2, items: items, info: [L(s.about[0], s.about[1])] });
  };
  M.listing = function (l, back) {
    var it = gadgetItem(l.id, priceOf('ebay', l.price)), self = function () { M.listing(l, back); };
    showMenu({ fn: self, back: back, icon: it.icon, en: it.en, zh: it.zh, cols: 2, info: [L('Used, good condition. Seller accepts offers.', '二手，成色不错。卖家接受议价。')], items: [
      { icon: '💷', en: 'Buy it now', zh: '直接买', sub: [it.price + ' 🪙', it.price + ' 🪙'], act: function () { if (buy(it, it.price)) back(); } },
      { icon: '🤝', en: 'Make an offer', zh: '砍价', sub: l.haggled ? ['Seller said no', '卖家拒绝了'] : [Math.round(it.price * 0.8) + ' 🪙?', Math.round(it.price * 0.8) + ' 🪙？'], disabled: l.haggled, act: function () {
        l.haggled = true;
        if (chance(0.4 + 0.2 * P.value)) { S.bargains++; if (buy(it, Math.round(it.price * 0.8), null, false, 'haggle')) back(); }
        else say('Offer declined. Hmph.', '卖家不同意，哼。');
      } }] });
  };
  M.parcels = function (back) {
    var self = function () { M.parcels(back); };
    showMenu({ fn: self, back: back, icon: '📦', en: 'Parcels', zh: '快递', cols: 1,
      info: S.parcels.length ? [] : [L('Nothing on the way. Am I expecting another parcel?', '没有快递。我是不是又有快递了？')],
      items: S.parcels.map(function (p) {
        var m = Math.max(1, Math.round((p.due - Date.now()) / 60000)), when = m >= 90 ? Math.round(m / 60) + ' h' : m + ' min';
        return { icon: p.icon || '📦', en: p.en, zh: p.zh, sub: [(p.delayed ? 'Delayed by Royal Mail · ' : '') + 'about ' + when, (p.delayed ? 'Royal Mail 延误 · ' : '') + '大约 ' + when.replace('h', '小时').replace('min', '分钟')] };
      }) });
  };

  /* ---- friends */
  function ago(t) { if (!t) return ['Never', '还没联系过']; var d = Math.floor((Date.now() - t) / DAY); return d < 1 ? ['Today', '今天'] : [d + (d > 1 ? ' days ago' : ' day ago'), d + ' 天前']; }
  M.friends = function (back) {
    var self = function () { M.friends(back); };
    showMenu({ fn: self, back: back, icon: '💬', en: 'Chats', zh: '聊天', cols: 3,
      info: [L('He keeps in touch on his own. Tap someone to message, call or meet up.', '他自己也会联系朋友。点一个人发消息、打电话或者约饭。')].concat(bdaySoon()).concat(S.chat.slice(0, 4).map(function (c) { return '<span class="pj-chatline">' + hm(c.t) + ' · ' + L(c.en, c.zh) + '</span>'; })),
      items: FRIENDS.map(function (f) { var o = friend(f[0]), a = ago(o.last), bd = bdayDue().indexOf(f[0]) >= 0; return { icon: bd ? '🎂' : f[0] === 'mum' ? '👩' : '🙂', en: f[1], zh: f[2], sub: bd ? ['Birthday today!', '今天生日！'] : myTurn(f[0]) ? ['Your turn to reply', '等你回复'] : a, on: bd || myTurn(f[0]), bar: o.close, awake: false, act: function () { M.friend(f[0], self); } }; }) });
  };
  M.friend = function (id, back) {
    var f = fname(id), o = friend(id), self = function () { M.friend(id, back); }, h = new Date().getHours();
    var log = S.chat.filter(function (c) { return c.f === id; }).slice(0, 5);
    showMenu({ fn: self, back: back, icon: '💬', en: f[1], zh: f[2], cols: 3,
      info: [L('Closeness ' + Math.round(o.close) + ' · last contact: ' + ago(o.last)[0] + (BDAY[id] ? ' · birthday ' + bdayNice(id)[0] : ''), '亲密度 ' + Math.round(o.close) + ' · 上次联系：' + ago(o.last)[1] + (BDAY[id] ? ' · 生日 ' + bdayNice(id)[1] : ''))].concat(log.map(function (c) { return '<span class="pj-chatline">' + new Date(c.t).toLocaleDateString() + ' ' + hm(c.t) + ' · ' + L(c.en, c.zh) + '</span>'; })),
      items: (bdayDue().indexOf(id) >= 0 ? [
        { icon: '🎂', en: 'Say happy birthday', zh: '说生日快乐', sub: ['Closeness +8', '亲密 +8'], on: true, close: true, act: function () { wish(id, false); } },
        { icon: '🎁', en: 'Send a present', zh: '寄个礼物', sub: ['15 🪙 · closeness +15', '15 🪙 · 亲密 +15'], on: true, disabled: !S.cheat && S.coins < 15, close: true, act: function () { wish(id, true); } }] : []).concat([
        { icon: '💬', en: CHATS[id] ? (myTurn(id) ? 'Reply' : 'Open chat') : 'Message', zh: CHATS[id] ? (myTurn(id) ? '回复' : '打开聊天') : '发消息', on: myTurn(id), d: CHATS[id] ? null : { mood: 5 }, act: function () { if (CHATS[id]) openChat(id, self); else { contact(id, 'msg'); say('Sent.', '发过去了。'); } } },
        { icon: '📞', en: 'Call', zh: '打电话', d: { mood: id === 'mum' ? 20 : 10 }, act: function () { contact(id, 'call'); if (id === 'mum') say('Mum: Look after yourself, son.', '妈：儿啊，照顾好自己哈', 3200); else say('Good chat.', '聊得挺开心。'); } },
        { icon: '🍲', en: 'Dinner · 15 🪙', zh: '约饭 · 15 🪙', sub: FAR[id] ? FAR[id] : h < 11 || h >= 22 ? ['Too early/late', '这个点不合适'] : null, d: { hunger: 35, mood: 15 },
          disabled: !!FAR[id] || h < 11 || h >= 22 || S.coins < 15, act: function () { contact(id, 'dinner'); start('eat', 2200, { icon: 'pork' }); say('Good food, good company.', '吃饱了，开心。'); } }
      ]) });
  };

  /* ---- the diary */
  M.diary = function (back) {
    var self = function () { M.diary(back); }, days = [dayKey()].concat(Object.keys(S.diaries).sort(function (a, b) { return dayTime(b) - dayTime(a); }));
    showMenu({ fn: self, back: back, icon: '📔', en: "Jelly's diary", zh: '金桔日记', cols: 2,
      info: [L('He writes one every day from what really happened, even when you are away.', '他每天根据真实发生的事写一篇，你不在的时候也写。')],
      items: days.slice(0, 15).map(function (k, i) {
        var d = diaryFor(k);
        return { icon: i ? '📔' : '✏️', en: i ? niceDay(k, 'en') : 'Today (so far)', zh: i ? niceDay(k, 'zh') : '今天（写到一半）', sub: ['Mood ' + d.mood + ' · spent ' + d.spent + ' 🪙', '心情 ' + d.mood + ' · 花了 ' + d.spent + ' 🪙'], awake: false, act: function () { M.diaryDay(k, self); } };
      }) });
  };
  function niceDay(k, lang) { var p = k.split('-'); return lang === 'zh' ? p[0] + '年' + p[1] + '月' + p[2] + '日' : new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); }
  M.diaryDay = function (k, back) {
    var d = diaryFor(k) || { en: [], zh: [], mood: 0, spent: 0, phd: 0 }, self = function () { M.diaryDay(k, back); };
    var body = d.zh.map(function (z, i) { return '<span class="pj-diary-p">' + L(d.en[i] || '', z) + '</span>'; }).join('');
    var stats = '<span class="pj-diary-stats"><span>' + L('Mood', '心情') + '<b>' + d.mood + '</b></span><span>' + L('Spent', '今日消费') + '<b>' + d.spent + ' 🪙</b></span><span>' + L('PhD', '科研进度') + '<b>+' + d.phd + '%</b></span></span>';
    showMenu({ fn: self, back: back, icon: '📔', en: niceDay(k, 'en'), zh: niceDay(k, 'zh'), cls: 'diary', items: [], info: ['<span class="pj-diary-h">' + L("Jelly's diary", '金桔的日记') + '</span>' + body, stats] });
  };

  /* ---- the workshop */
  M.workbench = function () {
    var items = BUILDS.map(function (b) {
      var done = S.builds.includes(b[0]);
      return { icon: b[4], en: b[1] + (done ? ' v2' : ''), zh: b[2] + (done ? ' v2' : ''), sub: [b[3] + ' parts' + (done ? ' · built' : ''), b[3] + ' 个元件' + (done ? ' · 做过' : '')], on: done, disabled: S.parts < b[3],
        close: true, act: function () { if (S.energy < 15) return refuse('Too tired to solder.', '累了，焊不动'); if (chance(0.3)) say('Can I just remove this capacitor?', '这电容能不能直接给它拆了'); build(b); } };
    });
    items.push({ icon: '🧧', en: 'Restock on Taobao', zh: '上淘宝进货', awake: false, act: function () { M.store('taobao', M.workbench); } });
    showMenu({ fn: M.workbench, icon: '🔧', en: 'Workbench · ' + S.parts + ' parts', zh: '工作台 · ' + S.parts + ' 个元件', cols: 3, items: items,
      info: [L('Projects use parts and work most of the time. Built: ' + S.buildCount, '做项目要用元件，大部分时候能成功。已完成：' + S.buildCount)] });
  };
  M.ha = function () {
    var items = [];
    if (S.haDown) items.push({ icon: '🔄', en: 'Restart HA', zh: '重启 HA', sub: ['It crashed', '死机了'], awake: false, act: function () { S.haDown = false; S.haRestarts++; say('My Home Assistant must stay alive.', '我的HA可不能死机'); } });
    [['heat', '🔥', 'Heater below 17°C', '低于 17°C 开暖气', S.devices.includes('heater')], ['sleep', '🌙', 'Everything off at bedtime', '睡觉时全部关掉', true],
      ['feeder', '🐹', 'Hamster feeder', '仓鼠自动喂食', S.builds.includes('feeder')], ['water', '🌱', 'Water the plant', '自动浇花', S.builds.includes('waterer')]].forEach(function (a) {
      items.push({ icon: a[1], en: a[2], zh: a[3], sub: !a[4] ? ['Needs the device', '需要先有设备'] : S.autos[a[0]] ? ['On', '开'] : ['Off', '关'], on: a[4] && S.autos[a[0]], disabled: !a[4], awake: false,
        act: function () { S.autos[a[0]] = !S.autos[a[0]]; if (S.autos[a[0]]) say('Never do manually what can be automated.', '能自动的事情绝对不手动'); } });
    });
    showMenu({ fn: M.ha, icon: '🗄️', en: 'Home Assistant', zh: 'Home Assistant', cols: 2, items: items,
      info: [S.haDown ? '🔴 ' + L('Crashed. Automations are paused.', '死机了，自动化全停了。') : '🟢 ' + L('Running · ' + S.devices.length + ' devices', '运行中 · ' + S.devices.length + ' 个设备')] });
  };
  M.shelf = function () {
    showMenu({ fn: M.shelf, icon: '🗃️', en: 'Finished projects', zh: '做好的项目', cols: 4, cls: 'small',
      items: BUILDS.map(function (b) { var got = S.builds.includes(b[0]); return { icon: got ? b[4] : '❔', en: got ? b[1] : '???', zh: got ? b[2] : '？？？', on: got, dim: !got }; }) });
  };
  M.tyres = function () {
    say('Michelin or Yokohama?', '米其林还是横滨呢');
    showMenu({ fn: M.tyres, back: M.car, icon: '🛞', en: 'New tyres', zh: '换轮胎', cols: 2, items: [['michelin', 'Michelin', '米其林', 80], ['yokohama', 'Yokohama', '横滨', 60]].map(function (t) {
      return { icon: '🛞', en: t[1], zh: t[2], sub: [t[3] + ' 🪙', t[3] + ' 🪙'], disabled: S.coins < t[3], close: true, act: function () { spend(t[3]); S.tyreKm = 0; S.tyres = 100; S.tyreBrand = t[0]; toast('🛞 ' + t[1], '🛞 ' + t[2]); } };
    }) });
  };
  function appeal() {
    if (!S.tickets) return say('No tickets right now.', '现在没有罚单。');
    S.tickets--;
    if (chance(0.6)) { S.popla++; earn(10); say('Appeal won. POPLA, we meet again.', '申诉成功。POPLA，咱们又见面了'); note('event', 'won a parking ticket appeal at POPLA', '在 POPLA 申诉停车罚单成功'); }
    else { spend(20); say('Lost the appeal. Paying up.', '申诉失败，交钱吧。'); note('event', 'lost a parking ticket appeal', '停车罚单申诉失败'); }
  }
  function carLine(km) {
    var audi = S.car === 'audi', h = new Date().getHours(), m = new Date().getMonth(), ls = [];
    if (audi) return pick([['The Audi felt more planted.', '还是奥迪开着稳'], ['My old friend.', '我的老伙计啊']]);
    if ((m >= 10 || m <= 2) && h < 11) ls.push(['Why is it shaking again?', '怎么又抖了呢']);
    ls.push(['Finally, the engine stopped.', '诶，发动机终于停了'], ['This thing really is fuel-efficient.', '这破车倒是真省油'], ['Crappy car. Damn, I miss the Audi.', '破车，妈的，想念奥迪']);
    if (km >= 60) ls.push(['The Audi felt more planted.', '还是奥迪开着稳']);
    if (chance(0.25)) ls = [['My old friend.', '我的老伙计啊']];
    if (chance(0.12)) ls = [['Just looking. Not buying.', '进去看看，不买']];
    if (chance(0.12)) ls = [["Should've stayed home.", '早知道在家待着了']];
    var l = pick(ls);
    if (/奥迪|老伙计/.test(l[1])) S.audiMiss++;
    if (l[1] === '早知道在家待着了') S.mood = clamp(S.mood - 5);
    return l;
  }
  M.start = function () {
    showMenu({ fn: M.start, icon: '⏸️', en: 'Menu', zh: '菜单', cols: 3, items: [
      { icon: '🗺️', en: 'Map', zh: '地图', awake: false, act: function () { M.map(M.start); } },
      { icon: '📅', en: 'Today', zh: '今天', sub: canClaim() ? ['Reward ready!', '可以领奖励！'] : null, awake: false, act: function () { M.daily(M.start); } },
      { icon: '📱', en: 'Phone', zh: '手机', sub: phoneNews() ? ['Something new', '有新消息'] : null, awake: false, act: function () { M.phone(M.start); } },
      { icon: '📔', en: "Jelly's diary", zh: '金桔日记', awake: false, act: function () { M.diary(M.start); } },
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
    if (id === 'lab') return (S.research >= 100 && !S.reviewAt) || !!S.mail;
    if (id === 'workshop') return S.haDown;
    if (id === 'bedroom' && phoneNews()) return true;
    if (id === 'garage') return S.fuel < 15 || S.serviceKm >= 1000;
    return false;
  }
  function goRoom(id) {
    if (S.job) { closeMenu(); return say('At work. Can leave in ' + jobLeft() + ' min.', '在上班呢，还有 ' + jobLeft() + ' 分钟才下班'); }
    closeMenu(); if (simon) simonStop(); if (mini) miniStop();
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
    var jr = S.scene === 'job' && jobOf(), cfr = S.scene === 'travel' && confOf(S.lastTrip), r = cfr ? { icon: '✈️', en: 'Conference · ' + cfr.en, zh: '学术会议 · ' + cfr.zh } : jr ? { icon: jr.icon, en: jr.en + ' · ' + jobLeft() + ' min', zh: jr.zh + ' · ' + jobLeft() + ' 分钟' } : ROOMS.find(function (x) { return x.id === S.scene; }) || TRAVEL_ROOM;
    var n = '<i aria-hidden="true">' + r.icon + '</i>' + L(r.en, r.zh), d = ROOMS.map(function (x) { return '<span class="' + (x.id === S.scene ? 'on' : '') + (roomAlert(x.id) ? ' alert' : '') + '"></span>'; }).join('');
    if (roomName._h !== n) { roomName.innerHTML = n; roomName._h = n; }
    if (roomDots._h !== d) { roomDots.innerHTML = d; roomDots._h = d; }
  }
  function hintUI() {
    var html;
    if (simon) html = simonText();
    else if (mini) html = miniText();
    else if (viva || ending) html = '🎉';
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
    if (mini) return miniPad(k);
    if (viva || ending) return;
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
  window.pocketJellyCheat = toggleCheat; // the site terminal's hidden "ojbk" command calls this
  function worldPt(e) { var r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; }
  cv.addEventListener('pointermove', function (e) {
    var p = worldPt(e);
    if (simon) { cv.style.cursor = padAt(p) >= 0 ? 'pointer' : 'default'; return; }
    if (mini) { cv.style.cursor = 'pointer'; return; }
    var s = spotAt(p), id = s ? s.id : null;
    if (id !== hov) { hov = id; cv.style.cursor = s ? 'pointer' : 'default'; hintUI(); }
  });
  cv.addEventListener('pointerleave', function () { if (hov) { hov = null; hintUI(); } });
  cv.addEventListener('click', function (e) {
    var p = worldPt(e);
    if (mini) return miniTap(p);
    if (viva || ending) return;
    if (simon) { var i = padAt(p); if (i >= 0) simonPress(i); else if (simon.phase === 'ready' || simon.phase === 'done') simonStart(); return; }
    var s = spotAt(p);
    if (s) { sel = s.id; use(s); }
  });
  root.querySelector('.pj-reset').addEventListener('click', function () {
    if (!confirm(isZh() ? '确定要重新开始吗？口袋金桔会回到第一天。' : 'Start over? Pocket Jelly goes back to day one.')) return;
    S = fresh(); act = null; closeMenu(); if (simon) simonStop(); if (mini) miniStop(); hov = sel = null; lastPat = 0; jx = tx = 40; save(); render(); say("Hi! I'm Pocket Jelly 👋", '你好！我是口袋金桔 👋');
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


  /* ---- side panel: his personality (fixed, a game setting) and what he has been up to */
  function phoneNews() { return chatWaiting() || momentsNew() > 0 || bdayDue().length > 0 || S.parcels.length > 0 || S.chat.some(function (c) { return Date.now() - c.t < 6 * HOUR; }); }
  function personaUI() {
    var el = root.querySelector('.pj-persona-list'); if (!el) return;
    el.innerHTML = PERSONA.map(function (p) { return '<li><span>' + L(p[1], p[2]) + '</span><span class="pj-bar"><i style="width:' + p[3] + '%"></i></span><b>' + p[3] + '</b></li>'; }).join('');
  }
  var LOG_ICON = { eat: '🍜', study: '💻', fail: '💥', buy: '🛒', parcel: '📦', out: '🚗', friend: '💬', build: '🔧', event: '✨', refuse: '😎', sleep: '💤', wake: '☀️', hamster: '🐹', auto: '🤖', work: '💼', play: '🏸' };
  function logUI() {
    var el = root.querySelector('.pj-log-list'); if (!el) return;
    var rows = S.log.slice(-7).reverse().map(function (e) { return '<li><time>' + hm(e.t) + '</time><span>' + (LOG_ICON[e.k] || '•') + ' ' + L(cap(e.en), e.zh) + '</span></li>'; }).join('') || '<li><span>' + L('Nothing yet.', '还没有动态。') + '</span></li>';
    if (el._h !== rows) { el.innerHTML = rows; el._h = rows; }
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
    cheatTick();
    S.last = now; checks(); lifeTick(now, false); autoStep(now, false); weather(); processReview(); render(); if (menu.hidden || !menu.contains(document.activeElement)) logUI();
    if (!menu.hidden && curMenu === M.paper) { var el = menu.querySelector('.pj-review'); if (el) { var t = reviewText(); if (el.innerHTML !== t) el.innerHTML = t; } }
    if (++ticks % 5 === 0 || gap > 600e3) save();
    if (ticks % 28 === 0 && !S.asleep && !busy() && bubble.hidden && menu.hidden && !simon && !mini && !viva && !ending) {
      var l = S.sick ? ['Feeling rough, but still alive. Damn.', '有点难受，但是还活着，擦'] :
              S.hunger < 30 ? ["Hungry… what's to eat? Time to mooch a meal.", '饿了……今天吃啥，该去蹭饭了'] :
              S.energy < 25 ? ["Can't. Need sleep.", '不行了，得睡了'] :
              (S.dishes >= 2 || S.clean < 30) ? ["Can't be bothered with the dishes. Anyone got a dishwasher?", '懒得洗碗，有没有洗碗机'] :
              S.mood < 30 ? ['So bored. Missing Hengheng.', '好无聊，想恒恒了'] :
              (S.parcels.length && chance(0.3)) ? ['Am I expecting another parcel?', '我是不是又有快递了'] :
              (dayStat().spent >= 40 && chance(0.4)) ? pick([['Where did all my money go?', '我钱都花哪去了'], ['I swear I barely bought anything.', '我寻思我也没买啥啊']]) :
              (Date.now() - friend('mum').last > 3 * DAY && chance(0.3)) ? ['Should give Mum a call.', '给我妈打个电话吧'] : pick(IDLE);
      say(l[0], l[1]);
    }
  }, 1000);
  document.addEventListener('visibilitychange', function () { if (document.hidden) save(); });
  window.addEventListener('pagehide', save);

  // catch up on time spent away (capped at two days, he never dies): he keeps living, shopping and writing his diary
  away = Date.now() - S.last;
  catchUp(away);
  S.last = Date.now();
  checks(true); lifeTick(S.last, true);
  if (S.asleep) S.scene = 'bedroom';
  personaUI(); logUI();
  Object.keys(CHATS).forEach(function (id) { if (live(id)) pump(id); });
  render(); save();
  if (firstVisit) say("Hi! I'm Pocket Jelly 👋 Tap things in my home!", '你好！我是口袋金桔 👋 点点我家里的东西吧！', 4000);
  else if (S.asleep) say(ASLEEP[0], ASLEEP[1]);
  else if (away > 2 * DAY) say('Hello? Did you forget about me?', '人呢？把我忘了？', 3600);
  else if (away > HOUR) say("Yo babe, you're back!", '哟宝贝儿，你回来啦！', 3200);
  if (!firstVisit && away > 6 * HOUR) setTimeout(function () { toast('📔 He wrote in his diary. Check his phone.', '📔 他写了日记，去手机里看看'); }, 3800);
  requestAnimationFrame(loop);
})();
