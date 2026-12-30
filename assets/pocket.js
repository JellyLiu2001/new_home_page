/* Pocket Jelly: a tiny virtual pet of me, played on a little handheld.
   Walk him through his rooms with the D-pad and tap the things in them.
   State lives in localStorage ('pj-v1') and keeps ticking in real time while the page is closed. */
(function () {
  'use strict';
  var root = document.getElementById('pocket-jelly');
  if (!root) return;

  var cv = root.querySelector('.pj-screen');
  var W = 96, H = 72, FLOOR = 62;
  var HD = 10; // canvas pixels per world unit
  var ctx = cv.getContext('2d'); cv.width = W * HD; cv.height = H * HD; ctx.setTransform(HD, 0, 0, HD, 0, 0);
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
             supplies:0, gearDay:{}, beats:0, deskOn:true, filCol:0, laundryDay:'', tidyDay:'', sofaDay:'', espDay:'', hongbao:'', buffs:{}, packed:false, rides:0, steps:0, discs:0,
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
    if(S.temperature<17&&!S.asleep&&S.outfit!==7)S.mood=clamp(S.mood-h);
    if (S.asleep) {
      S.energy = clamp(S.energy + (S.outfit === 4 ? 26 : 20) * h);
      S.hunger = clamp(S.hunger - 3 * h);
      S.clean = clamp(S.clean - 1 * h);
    } else {
      S.hunger = clamp(S.hunger - 8 * h);
      S.energy = clamp(S.energy - (S.outfit === 10 ? 4 : 5) * h);
      S.mood = clamp(S.mood - (S.sick ? 10 : 5) * (S.outfit === 9 ? 0.8 : 1) * (1 - Math.min(0.2, cosy() * 0.02)) * h - (S.hunger < 20 ? 4 * h : 0));
      S.clean = clamp(S.clean - (3 + 3 * S.dishes) * h * (S.furniture.includes('box') ? 0.7 : 1) * (S.outfit === 6 ? 0.7 : 1));
    }
  }
  function checks(quiet) {
    if (!S.sick && (S.hunger <= 5 || S.clean <= 5 || S.dishes >= 5)) {
      S.sick = true; S.sickAt = simNow || Date.now();
      if (!quiet) say("I don't feel well. Doctor?", '我不太舒服……带我看医生？', 3500);
    }
    // a night's sleep lasts at least 6 hours, a daytime nap at least an hour and a half (you can still wake him at the bed)
    var nowS = simNow || Date.now(), bedH = S.sleptAt ? new Date(S.sleptAt).getHours() : 0, minS = (bedH >= 18 || bedH < 7 ? 6 : 1.5) * HOUR;
    if (S.asleep && S.energy >= 100 && (!S.sleptAt || nowS - S.sleptAt >= minS)) {
      S.asleep = false;
      if (!quiet) { var wh = new Date(nowS).getHours(); if (wh >= 4 && wh < 12) say('Good morning! ☀️', '早上好！☀️'); else if (wh >= 12 && wh < 18) say('Nap over. Where was I? ☕', '午觉睡醒了，我刚才干嘛来着？☕'); else say('Awake again. Night owl mode 🦉', '又醒了，夜猫子模式启动 🦉'); }
    }
    if (!S.asleep && S.energy <= 0) {
      S.asleep = true; S.scene = 'bedroom'; S.sleptAt = simNow || Date.now();
      if (!quiet) say('…passed out 💤', '……直接睡着了 💤');
    }
  }
  /* ------------------------------------------------------------------ drawing kit
     Everything is drawn as smooth vector shapes in the 96x72 world; HD is how many real pixels one world unit gets.
     A colour can be a string, or [top, bottom] for a gradient ([left, right, 1] for a sideways one). */
  function shade(c, k) { // k > 0 lightens, k < 0 darkens
    if (c.length === 4) c = '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3];
    var n = parseInt(c.slice(1, 7), 16), to = k > 0 ? 255 : 0, m = Math.abs(k);
    return '#' + [n >> 16 & 255, n >> 8 & 255, n & 255].map(function (v) { return ('0' + Math.round(v + (to - v) * m).toString(16)).slice(-2); }).join('') + c.slice(7);
  }
  function soft2(c, k) { k = k || 0.09; return [shade(c, k), shade(c, -k)]; }
  function paintOf(c, x, y, w, h) {
    if (typeof c === 'string') return c;
    var g = ctx.createLinearGradient(x, y, c[2] ? x + w : x, c[2] ? y : y + h); g.addColorStop(0, c[0]); g.addColorStop(1, c[1]); return g;
  }
  function rect(x, y, w, h, c) { ctx.fillStyle = paintOf(c, x, y, w, h); ctx.fillRect(x, y, w, h); }
  function done(c, st, lw, x, y, w, h, p) {
    if (c) { ctx.fillStyle = paintOf(c, x, y, w, h); if (p) ctx.fill(p); else ctx.fill(); }
    if (st) { ctx.strokeStyle = st; ctx.lineWidth = lw || 0.3; ctx.lineCap = ctx.lineJoin = 'round'; if (p) ctx.stroke(p); else ctx.stroke(); }
  }
  function rr(x, y, w, h, r, c, st, lw) { // rounded rectangle
    if (w <= 0 || h <= 0) return;
    r = Math.min(r, w / 2, h / 2); ctx.beginPath(); ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    done(c, st, lw, x, y, w, h);
  }
  function el(x, y, a, b, c, st, lw) { ctx.beginPath(); ctx.ellipse(x, y, a, b, 0, 0, Math.PI * 2); done(c, st, lw, x - a, y - b, a * 2, b * 2); }
  var pathCache = {};
  function pa(d, c, st, lw, y0, y1) { // an SVG path; y0..y1 is the range of its gradient
    var p = pathCache[d] || (pathCache[d] = new Path2D(d)); done(c, st, lw, 0, y0 || 0, 1, (y1 == null ? 26 : y1) - (y0 || 0), p);
  }
  function po(a, c, st, lw) { // polygon
    var y0 = 1e9, y1 = -1e9; ctx.beginPath(); a.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }); ctx.closePath();
    done(c, st, lw, 0, y0, 1, y1 - y0);
  }
  function ln(a, c, w) { ctx.beginPath(); for (var i = 0; i < a.length; i += 2) { if (i) ctx.lineTo(a[i], a[i + 1]); else ctx.moveTo(a[0], a[1]); } done(null, c, w); }
  function at(x, y, fn, s, rot) { ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); if (s) ctx.scale(s, s); fn(); ctx.restore(); }
  function al(a, fn) { var o = ctx.globalAlpha; ctx.globalAlpha = o * Math.max(0, a); fn(); ctx.globalAlpha = o; }
  function glow(x, y, r, c, a) { var g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, c); g.addColorStop(1, c.slice(0, 7) + '00'); al(a == null ? 1 : a, function () { ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); }); }
  function drop(x, y, w, a) { al(a || 0.22, function () { el(x, y, w, Math.min(1.1, w * 0.14), '#0d1020'); }); } // contact shadow on the floor
  function txt(s, x, y, size, c, align, wt) { ctx.fillStyle = c; ctx.font = (wt || 700) + ' ' + size + 'px ui-rounded, system-ui, "PingFang SC", "Microsoft YaHei", sans-serif'; ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y); }
  // a solid piece of furniture: soft gradient, a lit top edge and a darker foot
  function box(x, y, w, h, c, r) {
    r = r == null ? 0.6 : r; rr(x, y, w, h, r, soft2(c, 0.07));
    if (h > 1.6 && w > 1.6) { rr(x + r * 0.6, y + 0.15, w - r * 1.2, 0.3, 0.15, '#ffffff40'); rr(x + r * 0.6, y + h - 0.45, w - r * 1.2, 0.3, 0.15, '#00000022'); }
  }
  function plank(x, y, w, h, c) { rr(x + 0.3, y + h, w - 0.6, 0.9, 0.3, ['#0000002e', '#00000000']); box(x, y, w, h, c, 0.35); }
  function steam(x, y, t, n, s) { for (var i = 0; i < (n || 3); i++) { var p = ((t / 1700) + i / (n || 3)) % 1; al(0.5 * Math.sin(p * Math.PI), function () { el(x + i * 2 + Math.sin(p * 6 + i) * 0.7, y - p * (s || 7), 0.6 + p, 0.8 + p, '#ffffff'); }); } }

  /* outfits: j jacket, w detail, p trousers, b shoes */
  var OUTFITS = [
    { en: 'Black jacket', zh: '黑夹克', pal: { j: '#1d1f24', w: '#3a3e47', p: '#c6a979', b: '#3a2b22' } },
    { en: 'Windbreaker & beanie', zh: '冲锋衣 + 毛线帽', pal: { j: '#6a707a', w: '#25282e', p: '#c6a979', b: '#25262b' } },
    { en: 'Summer tee', zh: '夏天 T 恤', pal: { j: '#f4f1e8', w: '#f4f1e8', p: '#3d5d8f', b: '#f0f0f0' } },
    { en: 'Lab coat', zh: '实验室白大褂', pal: {j:'#e8edf3', w:'#326b9a', p:'#444852', b:'#28272a'} },
    { en: 'Cosy pyjamas', zh: '星星睡衣', pal: {j:'#8a78ba', w:'#f6dc80', p:'#8a78ba', b:'#eee2ce'} },
    { en: 'Formal suit', zh: '正式西装', pal: {j:'#2c384c', w:'#f4eee3', p:'#2c384c', b:'#17171b'} },
    { en:'Maid outfit',zh:'女仆装',pal:{j:'#24242b',w:'#f5f1ea',p:'#34313b',b:'#19191f'}},
    { en:'Christmas jumper',zh:'圣诞毛衣',pal:{j:'#a43e49',w:'#e8e4cf',p:'#354f43',b:'#312a26'}},
    { en:"Arc'teryx shell",zh:'始祖鸟冲锋衣',pal:{j:'#2f3b35',w:'#19201c',p:'#3a3c44',b:'#22232a'}},
    { en:'Grey hoodie',zh:'灰色卫衣',pal:{j:'#8d929b',w:'#e9e9e9',p:'#2f3440',b:'#f0f0f0'}},
    { en:'Red puffer jacket',zh:'红色羽绒服',pal:{j:'#c8373b',w:'#9e2a2e',p:'#2b2d34',b:'#1b1b20'}},
    { en:'Football shirt',zh:'足球衫',pal:{j:'#d7263d',w:'#ffffff',p:'#f4f4f4',b:'#1b1b20'}},
    { en:'Tang suit',zh:'唐装',pal:{j:'#b3202a',w:'#e8b64c',p:'#1d1f24',b:'#1b1b20'}},
    { en:'Yellow raincoat',zh:'黄色雨衣',pal:{j:'#f2c230',w:'#d9a81c',p:'#3d5d8f',b:'#2e62c2'}}
  ];
  /* ------------------------------------------------------------------ the character: 18 wide, 26 tall, feet at the bottom */
  var SW = 18, SH = 26;
  var SKIN = '#f3c9a6', SKIN2 = '#dfa883', HAIR = '#1d1c21';
  function star5(x, y, r, c) { var a = []; for (var i = 0; i < 10; i++) { var q = i % 2 ? r * 0.45 : r, w = -Math.PI / 2 + i * Math.PI / 5; a.push([x + Math.cos(w) * q, y + Math.sin(w) * q]); } po(a, c); }
  var TORSO = 'M5.4 13.7C7 13.1 11 13.1 12.6 13.7C14.3 14.2 14.8 15.2 14.7 16.8L14.5 21.2C14.4 21.8 3.6 21.8 3.5 21.2L3.3 16.8C3.2 15.2 3.7 14.2 5.4 13.7Z';
  var ARML = 'M4.6 14.1C2.4 14.6 1.5 16.2 1.1 19.3C1 20 1.3 20.4 1.9 20.4L3.1 20.4C3.6 20.4 3.8 20.1 3.9 19.6L4.7 16.6Z';
  var ARMR = 'M13.4 14.1C15.6 14.6 16.5 16.2 16.9 19.3C17 20 16.7 20.4 16.1 20.4L14.9 20.4C14.4 20.4 14.2 20.1 14.1 19.6L13.3 16.6Z';
  var SLEEVEL = 'M4.8 14C2.6 14.4 1.8 15.6 1.4 17.7L4 18.3L4.7 16.4Z', SLEEVER = 'M13.2 14C15.4 14.4 16.2 15.6 16.6 17.7L14 18.3L13.3 16.4Z';
  function body(i) {
    var p = OUTFITS[i].pal, j = p.j, w = p.w, G = [shade(j, 0.1), shade(j, -0.14)], edge = shade(j, j < '#5' ? 0.22 : -0.25), short = i === 2 || i === 11, k;
    // legs and shoes
    [4.35, 9.35].forEach(function (x, n) {
      var g = legAt(n); ctx.save(); ctx.translate(g[0], -g[1]);
      rr(x, 19.8, 4.3, 5, 0.8, [shade(p.p, 0.05), shade(p.p, -0.14)]); ln([x + (n ? 1.2 : 3.1), 21.6, x + (n ? 1.2 : 3.1), 23.8], shade(p.p, -0.2) + '88', 0.18);
      at(x, 0, function () { pa(n ? 'M0.1 24.1H4.1C5.2 24.3 5.7 24.9 5.7 25.6H0.1Z' : 'M4.2 24.1H0.2C-0.9 24.3 -1.4 24.9 -1.4 25.6H4.2Z', soft2(p.b, 0.1), null, 0, 24, 25.6); rr(n ? 0.1 : -1.4, 25.25, 5.6, 0.45, 0.2, p.b === '#f0f0f0' ? '#c4c7cc' : shade(p.b, 0.28)); });
      ctx.restore();
    });
    // neck
    rr(7.1, 11.8, 3.8, 3, 1, [SKIN2, SKIN]);
    // arms (not here when a pose draws them; they swing a little when he walks)
    if (!pose) [[-1, 4.6], [1, 13.4]].forEach(function (q, n) {
      var g = gait && /walk|run/.test(gait.k) ? Math.sin(gait.ph) * (gait.k === 'run' ? 0.5 : 0.24) * q[0] : 0;
      ctx.save(); ctx.translate(q[1], 14.4); ctx.rotate(g); ctx.translate(-q[1], -14.4);
      if (short) { pa(n ? ARMR : ARML, [SKIN, SKIN2], null, 0, 14, 21); pa(n ? SLEEVER : SLEEVEL, G, edge + '66', 0.15, 13, 19); } else pa(n ? ARMR : ARML, G, null, 0, 13, 21);
      el(n ? 15.65 : 2.35, 20.6, 1, 0.95, [SKIN, SKIN2]); if (!short) rr(n ? 14.15 : 1.05, 19.4, 2.8, 0.8, 0.3, shade(j, j < '#5' ? 0.12 : -0.12));
      ctx.restore();
    });
    pa(TORSO, G, null, 0, 13, 21.8);
    ln([4.55, 16.4, 4.2, 19.6], edge + '77', 0.16); ln([13.45, 16.4, 13.8, 19.6], edge + '77', 0.16);
    var zip = function (c) { ln([9, 14.4, 9, 21.4], c, 0.22); };
    var collar = function (c, c2) { pa('M6.1 13.9C6 12.6 6.6 12.1 7.2 12L9 13.8L10.8 12C11.4 12.1 12 12.6 11.9 13.9L9 15.2Z', [c, c2 || shade(c, -0.15)], null, 0, 12, 15.2); };
    if (i === 0) { collar('#3a3e47', '#26292f'); zip('#5a5f6a'); rr(4.6, 16.7, 3, 0.35, 0.1, '#3c4049'); rr(10.4, 16.7, 3, 0.35, 0.1, '#3c4049'); ln([4.7, 19.6, 6.9, 18.9], '#444853', 0.2); ln([13.3, 19.6, 11.1, 18.9], '#444853', 0.2); [15.9, 18.2, 20.4].forEach(function (y) { el(8.3, y, 0.17, 0.17, '#8d939f'); }); }
    else if (i === 1) { collar('#4a505a', '#2c3037'); pa('M3.4 16.2C5 15.6 7 16.2 9 15.6C11 16.2 13 15.6 14.6 16.2L14.7 15.4C14.3 14.2 13 13.8 12.6 13.7C11 13.1 7 13.1 5.4 13.7C4 14.2 3.4 14.8 3.3 15.6Z', '#25282ecc'); collar('#4a505a', '#2c3037'); zip('#d8dbe0'); rr(4.8, 18, 2.6, 0.3, 0.1, '#25282e'); rr(10.6, 18, 2.6, 0.3, 0.1, '#25282e'); }
    else if (i === 2) { pa('M6.7 13.3C7.4 14.7 10.6 14.7 11.3 13.3L10.8 12.9H7.2Z', [SKIN2, SKIN], shade(j, -0.16), 0.25, 12.8, 14.6); at(9, 17.6, function () { el(0, 0, 1.5, 1.5, '#ffb347'); el(-0.4, -0.4, 0.5, 0.4, '#ffd38a'); pa('M0 -1.4C0.3 -2.3 1.3 -2.5 1.8 -2.1C1.4 -1.4 0.7 -1.1 0 -1.4Z', '#4f9a4f'); }); }
    else if (i === 3) { pa('M7.1 13.1L9 18.4L10.9 13.1Z', ['#4a8ac4', '#2b5f8e'], null, 0, 13, 18.4); pa('M6 13.5L7.2 12.9L9 18.6L7.4 17.4L6.4 16.6L6.9 15.8Z', ['#ffffff', '#d5dde6'], '#aab6c2', 0.12, 13, 18.6); pa('M12 13.5L10.8 12.9L9 18.6L10.6 17.4L11.6 16.6L11.1 15.8Z', ['#ffffff', '#d5dde6'], '#aab6c2', 0.12, 13, 18.6); ln([9, 18.6, 9, 23.2], '#a5b1bd', 0.18);
      pa('M3.6 20.6L3.3 23.4C6 23.9 8 23.9 8.9 23.6V20.6ZM14.4 20.6L14.7 23.4C12 23.9 10 23.9 9.1 23.6V20.6Z', ['#dfe6ed', '#c5cfda'], null, 0, 20.6, 24); rr(11.2, 17.2, 2.3, 2, 0.2, '#ffffff', '#b8c3ce', 0.12); ln([11.8, 16.7, 11.8, 17.6], '#2f5fb3', 0.22); ln([12.4, 16.6, 12.4, 17.6], '#e0453a', 0.22); [19.4, 21.2].forEach(function (y) { el(8.4, y, 0.18, 0.18, '#93a1af'); }); }
    else if (i === 4) { collar('#a898d4', '#7d6cad'); [[5.4, 17], [12.2, 16.4], [6.6, 20], [11.8, 19.7], [2.5, 17.6], [15.6, 18]].forEach(function (s) { star5(s[0], s[1], 0.6, '#f9e08a'); }); star5(6.2, 22.6, 0.5, '#f9e08a'); star5(11.8, 23, 0.5, '#f9e08a'); [15.8, 17.6, 19.4].forEach(function (y) { el(9, y, 0.22, 0.22, '#fff3cf'); }); }
    else if (i === 5) { pa('M6.9 13L9 18.6L11.1 13Z', '#fbf8f0'); pa('M8.5 14.1H9.5L9.9 17.4L9 18.5L8.1 17.4Z', ['#c8393f', '#8e2027'], null, 0, 14, 18.5); po([[8.4, 13.3], [9.6, 13.3], [9.4, 14.2], [8.6, 14.2]], '#d8484e'); pa('M5.9 13.5L7 12.8L9 18.8L6.9 17.3L6.9 16.3L5.9 16Z', soft2('#3a4860'), '#1d2636', 0.12, 13, 18.8); pa('M12.1 13.5L11 12.8L9 18.8L11.1 17.3L11.1 16.3L12.1 16Z', soft2('#3a4860'), '#1d2636', 0.12, 13, 18.8); po([[11.7, 16.9], [13.1, 16.7], [12.9, 16.1], [12.3, 16.5], [11.9, 16.1]], '#fbf8f0'); el(9, 19.8, 0.22, 0.22, '#141b27'); }
    else if (i === 6) { pa('M3.5 20.4L2.6 23.2C6 24 12 24 15.4 23.2L14.5 20.4Z', ['#2d2d36', '#1b1b21'], null, 0, 20, 24); pa('M6.2 13.6L6.9 17.6L4.6 22.6C7 23.4 11 23.4 13.4 22.6L11.1 17.6L11.8 13.6L10.4 15.4H7.6Z', ['#ffffff', '#e6e1da'], '#cfc8c0', 0.12, 13, 23.4); for (k = 0; k < 7; k++) el(5.2 + k * 1.27, 22.8 + (k > 1 && k < 5 ? 0.25 : 0.1), 0.65, 0.4, '#ffffff'); collar('#ffffff', '#e9e4de'); po([[9, 14.7], [7.6, 14], [7.6, 15.5]], '#d8485e'); po([[9, 14.7], [10.4, 14], [10.4, 15.5]], '#d8485e'); el(9, 14.75, 0.35, 0.35, '#b83248'); }
    else if (i === 7) { rr(7, 12.6, 4, 1.4, 0.5, soft2('#b94e59')); [16, 19.8].forEach(function (y) { rr(3.5, y - 0.45, 11, 1.1, 0.1, '#f1ecd8'); for (k = 0; k < 7; k++) po([[4 + k * 1.55, y + 0.5], [4.7 + k * 1.55, y - 0.3], [5.4 + k * 1.55, y + 0.5]], k % 2 ? '#3f7a55' : '#a43e49'); }); at(9, 18, function () { for (k = 0; k < 3; k++) { ctx.rotate(Math.PI / 3); ln([0, -1, 0, 1], '#fff', 0.24); } }); rr(3.6, 21, 10.8, 0.6, 0.2, '#8c323d'); }
    else if (i === 8) { collar('#3f4e46', '#1e2722'); zip('#8fae9d'); pa('M3.4 16.6C5 15.8 6.5 15.6 7.4 15.8M14.6 16.6C13 15.8 11.5 15.6 10.6 15.8', null, '#1b231f', 0.2); rr(10.2, 16.7, 2.8, 2, 0.3, '#28332d', '#5f7a6b', 0.14); ln([10.4, 17.1, 12.8, 17.1], '#c8d6ce', 0.16); }
    else if (i === 9) { pa('M5.2 14.4C5 12.4 6.6 11.8 9 11.9C11.4 11.8 13 12.4 12.8 14.4C11.4 15.4 10.2 15.3 9 14.2C7.8 15.3 6.6 15.4 5.2 14.4Z', ['#a3a8b0', '#777d87'], null, 0, 11.8, 15.4); ln([8, 14.6, 7.9, 17.2], '#f3f3f3', 0.26); ln([10, 14.6, 10.1, 16.8], '#f3f3f3', 0.26); pa('M5.8 18.6H12.2L13.2 21H4.8Z', '#7f858f', '#6b717b', 0.16); rr(3.6, 21, 10.8, 0.7, 0.2, '#757b85'); }
    else if (i === 10) { rr(6, 12.3, 6, 1.9, 0.9, soft2('#d5484c')); [15.4, 17.3, 19.2].forEach(function (y) { pa('M3.4 ' + y + 'C6 ' + (y + 0.7) + ' 12 ' + (y + 0.7) + ' 14.6 ' + y, null, '#8e2226', 0.24); pa('M3.6 ' + (y + 0.5) + 'C6 ' + (y + 1.2) + ' 12 ' + (y + 1.2) + ' 14.4 ' + (y + 0.5), null, '#ff8a8055', 0.35); }); [16.3, 18.1].forEach(function (y) { ln([1.9, y, 4, y + 0.4], '#8e2226', 0.2); ln([16.1, y, 14, y + 0.4], '#8e2226', 0.2); }); zip('#f0d9d9'); rr(3.6, 20.9, 10.8, 0.8, 0.3, '#9e2a2e'); }
    else if (i === 11) { pa('M6.6 13.3L9 15.4L11.4 13.3L10.8 12.8H7.2Z', [SKIN2, SKIN], '#ffffff', 0.45, 12.8, 15.2); ln([1.7, 17.2, 4.1, 17.8], '#fff', 0.4); ln([16.3, 17.2, 13.9, 17.8], '#fff', 0.4); txt('9', 9, 18.3, 4, '#fff', 'center', 900); rr(4.4, 20.9, 9.2, 1.8, 0.5, '#f6f6f6'); }
    else if (i === 12) { rr(6.9, 12.2, 4.2, 1.6, 0.4, soft2('#c42a35'), '#e8b64c', 0.2); ln([9, 13.8, 9, 21.4], '#7d131b', 0.18); [15.2, 17.1, 19].forEach(function (y) { ln([7.6, y, 10.4, y], '#e8b64c', 0.3); el(9, y, 0.38, 0.38, '#f5cf72'); el(7.4, y, 0.3, 0.25, '#e8b64c'); el(10.6, y, 0.3, 0.25, '#e8b64c'); }); [[5.6, 18], [12.4, 18]].forEach(function (q) { el(q[0], q[1], 1, 1, null, '#e8b64c99', 0.18); el(q[0], q[1], 0.4, 0.4, '#e8b64c88'); }); }
    else if (i === 13) { pa('M3.6 20.4L3 22.8C6 23.5 12 23.5 15 22.8L14.4 20.4Z', ['#efbd2a', '#d9a51b'], null, 0, 20, 23.5); ln([9, 14.4, 9, 23.2], '#c08f14', 0.2); [16, 18.3, 20.6].forEach(function (y) { el(8.2, y, 0.32, 0.32, '#8f6a10'); el(8.2, y, 0.14, 0.14, '#f7dd86'); }); rr(4.6, 18.6, 2.4, 0.5, 0.2, '#d9a81c'); rr(11, 18.6, 2.4, 0.5, 0.2, '#d9a81c'); }
  }
  function headBack(i) { if (i === 13) pa('M2.2 8C1.8 2.6 4.6 -0.4 9 -0.5C13.4 -0.4 16.2 2.6 15.8 8C15.6 11.2 13.6 14 9 14.2C4.4 14 2.4 11.2 2.2 8Z', ['#f9d04a', '#c8940f'], null, 0, -0.5, 14); }
  var FACE = 'M3.7 6.4C3.6 3 6 1.7 9 1.7C12 1.7 14.4 3 14.3 6.4C14.4 8.8 13.9 10.5 12.7 11.7C11.5 12.9 10.2 13.4 9 13.4C7.8 13.4 6.5 12.9 5.3 11.7C4.1 10.5 3.6 8.8 3.7 6.4Z';
  function head(i) {
    [3.45, 14.55].forEach(function (x, n) { el(x, 7.9, 1.05, 1.5, [SKIN, SKIN2]); el(x + (n ? 0.15 : -0.15), 8, 0.5, 0.85, '#d9987699'); });
    pa(FACE, ['#f7d3b3', '#efbf9a'], null, 0, 2, 13.4);
    el(5, 10.1, 1.1, 0.7, '#f08f7a30'); el(13, 10.1, 1.1, 0.7, '#f08f7a30');
    if (i === 13) { pa('M3.4 7.6C3.2 3.6 5.6 1.9 9 1.9C12.4 1.9 14.8 3.6 14.6 7.6L15.3 7.6C15.7 3 13 0.4 9 0.4C5 0.4 2.3 3 2.7 7.6Z', ['#fbd95e', '#e0ad22'], '#c08f14', 0.12, 0, 8); pa('M4 5.4C5 3.6 7 3 9 3C11 3 13 3.6 14 5.4C13.6 3 11.8 1.9 9 1.9C6.2 1.9 4.4 3 4 5.4Z', HAIR); return; }
    // cropped black hair, faded sides, a slightly messy top
    pa('M3.15 7.3C2.2 3.4 4 0.7 7.4 0.3C8.2 -0.1 9.6 -0.1 10.4 0.2C13.9 0.5 15.8 3.3 14.85 7.3L14.25 7.4C14.3 6 14 5 13.3 4.2C12.3 4.4 11.6 3.6 10.7 3.9C9.8 4.2 9.2 3.4 8.2 3.8C7.3 4.1 6.6 3.7 5.9 4C5.2 4.2 4.9 4.1 4.6 4.4C4 5.1 3.7 6 3.75 7.4Z', ['#33323a', '#17161a'], null, 0, 0, 7.4);
    pa('M5.4 2.9C6 1.8 7 1.2 8.2 1.1M8.4 2.7C9.2 1.7 10.2 1.3 11.4 1.5M11.6 3C12.2 2.4 12.8 2.3 13.4 2.6', null, '#55545f', 0.28);
    if (i === 1) { pa('M2.9 5.2C2.5 1.4 5.2 -0.6 9 -0.7C12.8 -0.6 15.5 1.4 15.1 5.2Z', ['#4478dc', '#2653a8'], null, 0, -0.7, 5); for (var k = 0; k < 6; k++) pa('M' + (4.3 + k * 1.88) + ' 3.6C' + (4.5 + k * 1.8) + ' 2 ' + (5.2 + k * 1.5) + ' 0.6 ' + (6.2 + k * 1.1) + ' -0.2', null, '#1f4793', 0.2); rr(2.5, 3.5, 13, 2.2, 0.8, ['#3a6cd0', '#214a98']); for (k = 0; k < 11; k++) ln([3.6 + k * 1.1, 3.9, 3.6 + k * 1.1, 5.3], '#1c418a', 0.18); el(9, -1, 1.3, 1.1, ['#8fb2f3', '#4d7fe0']); }
    if (i === 6) { pa('M3.4 3.6C4.8 0.9 6.6 -0.1 9 -0.1C11.4 -0.1 13.2 0.9 14.6 3.6L13.8 4.2C12.6 2.2 11 1.4 9 1.4C7 1.4 5.4 2.2 4.2 4.2Z', ['#ffffff', '#e4dfd8'], null, 0, 0, 4); for (var m = 0; m < 9; m++) { var aa = Math.PI * (0.13 + m * 0.0925); el(9 - Math.cos(aa) * 5.6, 4.3 - Math.sin(aa) * 4.8, 0.85, 0.75, '#ffffff', '#ddd6cf', 0.1); } }
  }
  function drawSprite(i, x, y) { i = OUTFITS[i] ? i : 0; at(x, y, function () { headBack(i); if (puff !== 1) { ctx.save(); ctx.translate(9, 0); ctx.scale(puff, 1); ctx.translate(-9, 0); body(i); ctx.restore(); } else body(i); head(i); }); }
  // where each leg is while he walks, runs, dances, sits… [sideways, lifted]
  var puff = 1;
  function legAt(n) {
    if (!gait) return [0, 0]; var k = gait.k, a = gait.ph + n * Math.PI, u = Math.max(0, Math.sin(a));
    if (k === 'walk') return [Math.cos(a) * 0.9, u * 1.3]; if (k === 'run') return [Math.cos(a) * 1.3, u * 2.8]; if (k === 'dance') return [(n ? 1 : -1) * u * 1.6, u * 1.6]; if (k === 'kick') return n ? [u * 2.4, u * 3] : [0, 0];
    if (k === 'ride') return [Math.cos(a) * 1.6, 1.4 + Math.sin(a) * 1.4]; if (k === 'jump') return [0, 0]; if (k === 'sit') return [(n ? 1 : -1) * 0.7 * gait.p, 0];
    return [0, 0];
  }
  // make a canvas show the world smoothly (world coordinates stay the same)
  function hiDPI(c, w, hh, k) { k = k || HD; c.width = Math.round(w * k); c.height = Math.round(hh * k); var g = c.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); return g; }
  function glasses(x, y, glint, blink) { // brows, narrow smiling eyes, thin gunmetal frames
    at(x, y, function () {
      pa('M4.9 5.75C5.6 5.15 6.9 5.1 7.9 5.55M13.1 5.75C12.4 5.15 11.1 5.1 10.1 5.55', null, '#2a2425', 0.42);
      [6.45, 11.55].forEach(function (c) {
        if (blink) { ln([c - 0.8, 7.9, c + 0.8, 7.9], '#2a1d16', 0.3); return; }
        el(c, 7.75, 1.05, 0.68, '#fffaf4'); el(c, 7.75, 0.66, 0.7, ['#3b2920', '#1c120d']); el(c + 0.24, 7.45, 0.2, 0.2, '#fff');
        pa('M' + (c - 1.15) + ' 7.6C' + (c - 0.7) + ' 6.95 ' + (c + 0.7) + ' 6.95 ' + (c + 1.15) + ' 7.6', null, '#2a1d16', 0.3);
      });
      [[4.35, 0], [9.65, 1]].forEach(function (l) { rr(l[0], 6.05, 4, 3.5, 1.15, ['#ffffff30', '#dff0ff14'], '#50545e', 0.24); if (glint) po([[l[0] + 2.4, 6.3], [l[0] + 3.2, 6.3], [l[0] + 1.6, 9.2], [l[0] + 0.9, 9.2]], '#ffffff99'); });
      pa('M8.35 7.1C8.7 6.75 9.3 6.75 9.65 7.1M4.35 7.1L3.5 6.9M13.65 7.1L14.5 6.9', null, '#50545e', 0.24);
      pa('M8.75 8.7C8.4 9.5 8.6 9.9 9.1 9.9C9.5 9.9 9.7 9.7 9.7 9.5', null, '#c98d6b', 0.24);
    });
  }
  function mouth(x, y, kind) {
    at(x, y, function () {
      if (kind === 'happy') { pa('M6.9 10.5C7.8 10.8 10.2 10.8 11.1 10.5C10.9 12.1 10 12.6 9 12.6C8 12.6 7.1 12.1 6.9 10.5Z', '#8a3036'); pa('M7.2 10.65C8 10.85 10 10.85 10.8 10.65L10.6 11.2C9.8 11.4 8.2 11.4 7.4 11.2Z', '#fff'); el(9, 12.2, 0.85, 0.35, '#e8727a'); }
      else if (kind === 'sad') pa('M7.3 11.9C7.9 11 10.1 11 10.7 11.9', null, '#a04a40', 0.32);
      else if (kind === 'open') { el(9, 11.5, 1, 1.05, '#7d2a30'); el(9, 12, 0.7, 0.45, '#e8727a'); }
      else { pa('M7.2 11C8 11.75 10 11.75 10.8 11', null, '#b0564a', 0.34); pa('M8.3 12.2C8.7 12.35 9.3 12.35 9.7 12.2', null, '#d99b7a', 0.18); }
    });
  }
  function closedEyes(x, y) {
    at(x, y, function () { pa('M5.4 7.6C5.9 8.4 7 8.4 7.5 7.6M10.5 7.6C11 8.4 12.1 8.4 12.6 7.6', null, '#3a2a22', 0.34); pa('M4.9 5.95C5.6 5.4 6.9 5.35 7.9 5.75M13.1 5.95C12.4 5.4 11.1 5.35 10.1 5.75', null, '#2a2425', 0.4); pa('M8.75 8.7C8.4 9.5 8.6 9.9 9.1 9.9C9.5 9.9 9.7 9.7 9.7 9.5', null, '#c98d6b', 0.24); });
  }

  function drawJelly(x, y, o) {
    o = o || {}; var pack = S.scene === 'travel' && S.extras.includes('backpack'), sx = o.spin ? Math.cos(o.spin) : o.sx == null ? 1 : o.sx, lk = (o.look || 0) * 0.8;
    drop(x + 9, FLOOR + 0.6, 7, y > FLOOR - SH - 4 ? 0.22 : 0);
    ctx.save(); ctx.translate(x + 9, y + 25); if (o.rot) ctx.rotate(o.rot); if (sx !== 1 || o.sy) ctx.scale(Math.abs(sx) < 0.04 ? 0.04 : sx, o.sy || 1); ctx.translate(-9, -25);
    pose = o.pose || null; gait = o.gait || null; puff = o.puff || 1;
    try {
      if (pack) rr(1.8, 12.6, 14.4, 9, 2.4, ['#5d7b9e', '#3d5470']);
      drawSprite(S.outfit, 0, 0);
      if (S.sick) { al(0.28, function () { pa(FACE, '#6fae4f'); }); pa('M14 3.6C14.8 4.8 15.1 5.4 14.9 6C14.7 6.6 13.6 6.6 13.3 6C13.1 5.4 13.4 4.7 14 3.6Z', ['#bfe4ff', '#5db2f2'], null, 0, 3.6, 6.6); }
      if (sx < 0) pa('M3.4 7C3 2.4 5.6 0.4 9 0.4C12.4 0.4 15 2.4 14.6 7C14.4 10 12.6 12 9 12C5.4 12 3.6 10 3.4 7Z', S.outfit === 13 ? ['#fbd95e', '#e0ad22'] : S.outfit === 1 ? ['#4478dc', '#2653a8'] : ['#33323a', '#17161a']); // seen from behind
      else {
        if (o.eyesClosed) closedEyes(lk, 0); else glasses(lk, 0, o.glint, o.blink);
        if (o.blush) { el(5, 10.2, 1.3, 0.75, '#ff7d7d77'); el(13, 10.2, 1.3, 0.75, '#ff7d7d77'); }
        mouth(lk, 0, o.mouth || 'flat');
      }
      if (pack) { ln([5.4, 14, 5.1, 20], '#8ba5c2', 0.75); ln([12.6, 14, 12.9, 20], '#8ba5c2', 0.75); ln([5.2, 17.2, 12.8, 17.2], '#c4d2e0', 0.35); rr(8.5, 16.9, 1, 0.6, 0.15, '#2b3646'); }
      if (o.prop) o.prop(); if (pose) { limb(S.outfit, -1, pose[0]); limb(S.outfit, 1, pose[1]); } if (o.over) o.over();
    } finally { ctx.restore(); pose = gait = null; puff = 1; }
  }

  /* ------------------------------------------------------------------ props: little vector pictures, each about 5 to 12 units wide */
  function bowl(c, x, y, w) { at(x, y, function () { pa('M0 0H9C9 3 7 4.4 4.5 4.4C2 4.4 0 3 0 0Z', soft2(c, 0.12), null, 0, 0, 4.4); rr(3, 4.1, 3, 0.7, 0.2, shade(c, -0.18)); }, w / 9); }
  var ICON = {
    heart: function () { pa('M2.5 5C0.4 3.4 -0.1 2.4 0 1.5C0.2 0 2 -0.2 2.5 1.1C3 -0.2 4.8 0 5 1.5C5.1 2.4 4.6 3.4 2.5 5Z', ['#ff7f9d', '#e0344f'], null, 0, 0, 5); el(1.3, 1.3, 0.5, 0.35, '#ffffff99'); },
    z: function () { txt('Z', 2, 2, 5, '#e9ecff', 'center', 800); },
    pork: function () { el(4.5, 1.6, 4.4, 1.3, ['#e2432c', '#a92316']); [[2, 1.2], [4, 1.8], [6.4, 1.2]].forEach(function (p) { el(p[0], p[1], 1, 0.55, ['#e9b393', '#c4805f']); }); [[3, 1], [5.3, 1.1], [7.3, 1.8]].forEach(function (p) { el(p[0], p[1], 0.45, 0.28, '#5fae54'); }); el(5.2, 2.1, 0.4, 0.25, '#ff8a5a'); bowl('#f4f1ea', 0, 1.7, 9); },
    coffee: function () { rr(4, 2.6, 2, 2.2, 1, null, '#dcd8cc', 0.55); pa('M0 1.8H4.8V4.2C4.8 5.4 4 6 2.4 6C0.8 6 0 5.4 0 4.2Z', ['#ffffff', '#dcd8cc'], null, 0, 1.8, 6); el(2.4, 1.9, 2.3, 0.55, '#6b4423'); pa('M1.6 0.9C1.2 0.4 2 0 1.6 -0.6M3.2 0.9C2.8 0.4 3.6 0 3.2 -0.6', null, '#ffffffbb', 0.25); },
    apple: function () { pa('M3 1.7C1.6 0.8 0 1.6 0 3.4C0 5 1.2 6.2 2.2 6.1C2.7 6 3.3 6 3.8 6.1C4.8 6.2 6 5 6 3.4C6 1.6 4.4 0.8 3 1.7Z', ['#f2584a', '#b8231f'], null, 0, 1, 6.2); el(1.5, 2.8, 0.45, 0.8, '#ffffff77'); ln([3, 1.8, 3.2, 0.5], '#6b4423', 0.32); pa('M3.2 0.9C3.6 -0.1 4.7 -0.1 5.2 0.2C4.8 1.1 4 1.4 3.2 0.9Z', '#5fae54'); },
    rice: function () { pa('M0.6 2C0.8 0.4 2.8 -0.6 4.5 -0.6C6.2 -0.6 8.2 0.4 8.4 2Z', ['#ffffff', '#e6e3da'], null, 0, -0.6, 2); el(5.8, 0.6, 1.3, 0.7, ['#d98d4a', '#a75c26']); el(3.4, 0.5, 0.8, 0.45, '#5fae54'); bowl('#d8784a', 0, 1.8, 9); },
    tea: function () { rr(4.2, 2.6, 2.2, 2, 1, null, '#4f9e62', 0.55); pa('M0 2H5V4.4C5 5.6 4 6 2.5 6C1 6 0 5.6 0 4.4Z', ['#5fb473', '#357a48'], null, 0, 2, 6); el(2.5, 2.1, 2.4, 0.5, '#d9e6a0'); pa('M1.6 1.1C1.2 0.6 2 0.1 1.6 -0.5M3.2 1.1C2.8 0.6 3.6 0.1 3.2 -0.5', null, '#ffffffbb', 0.25); },
    cake: function () { po([[0, 3], [5.4, 1.6], [6.4, 3], [6.4, 6], [0, 6]], ['#f6dba6', '#dca962']); po([[0, 3], [5.4, 1.6], [6.4, 3]], '#fff8f0'); rr(0, 3, 6.4, 0.9, 0.2, '#fff8f0'); rr(0, 4.5, 6.4, 0.55, 0, '#e85b6c'); el(3.6, 1.6, 0.85, 0.85, ['#ff6474', '#c4243a']); pa('M3.6 0.9C3.8 0.2 4.4 0 4.8 0', null, '#5fae54', 0.25); },
    pill: function () { at(3, 1.5, function () { rr(-3, -1.3, 6, 2.6, 1.3, ['#ffffff', '#dfe3e8']); pa('M0 -1.3H-1.7A1.3 1.3 0 0 0 -1.7 1.3H0Z', ['#f2584a', '#b8231f'], null, 0, -1.3, 1.3); rr(-2, -0.9, 4, 0.5, 0.25, '#ffffff77'); }, null, -0.35); },
    beer: function () { rr(3.4, 1.9, 2.4, 3, 1.1, null, '#dce6ec', 0.55); rr(0, 0.8, 4.4, 5.2, 0.5, ['#ffd65a', '#e39a1d'], '#ffffff88', 0.2); [1, 2.2, 3.4].forEach(function (x) { rr(x - 0.15, 2.4, 0.35, 3, 0.15, '#ffffff44'); }); [[0.7, 0.8], [1.9, 0.4], [3.3, 0.7]].forEach(function (p) { el(p[0], p[1], 1, 0.75, '#fffdf6'); }); },
    milktea: function () { ln([3.2, 1.4, 4.4, -1.4], '#ff7fae', 0.6); pa('M0.4 1.2H5.6L4.9 6H1.1Z', ['#e7c49c', '#c6936a'], '#ffffff66', 0.18, 1, 6); for (var i = 0; i < 7; i++) el(1.6 + (i % 4) * 0.95, 5.4 - Math.floor(i / 4) * 0.8, 0.38, 0.38, '#2d1d18'); rr(0, 0.6, 6, 0.9, 0.4, '#ffffff'); },
    stew: function () { el(3.5, 1.4, 3.4, 1, ['#b87333', '#8a4f20']); [[1.8, 1.1], [4.6, 1.2]].forEach(function (p) { el(p[0], p[1], 0.9, 0.55, ['#f7d88a', '#dba94c']); }); [[2.8, 1.5], [3.6, 0.9], [5.4, 1.6]].forEach(function (p) { ln([p[0] - 0.6, p[1], p[0] + 0.6, p[1] - 0.2], '#4f9a4f', 0.4); }); bowl('#5b6d83', 0, 1.5, 7); },
    dish: function () { el(3.5, 1, 3.6, 0.8, ['#ffffff', '#d6d9de'], '#b9bec6', 0.14); el(3.5, 0.9, 2.3, 0.42, '#eceef1'); pa('M2 0.9C2.6 0.5 3.4 1.2 4.6 0.8', null, '#c97b3c99', 0.35); pa('M0.4 1.4C1.4 2.6 5.6 2.6 6.6 1.4', ['#e3e6ea', '#c0c5cc'], null, 0, 1.2, 2.5); },
    drone: function (t) { var s = Math.sin((t || 0) / 23); [1.2, 7.8].forEach(function (x) { al(0.4, function () { el(x, 0.45, 1.9, 0.35, '#b9c2cc'); }); ln([x - 1.7 * s, 0.45, x + 1.7 * s, 0.45], '#8d96a2', 0.25); rr(x - 0.35, 0.5, 0.7, 1.2, 0.2, '#3a3d46'); }); pa('M1.2 1.5L3.4 2M7.8 1.5L5.6 2', null, '#4a4e58', 0.6); rr(2.7, 1.4, 3.6, 1.7, 0.8, ['#565b67', '#2b2d34']); rr(3.2, 1.6, 2.6, 0.35, 0.17, '#ffffff33'); el(4.5, 3.2, 0.62, 0.62, '#17181c'); el(4.5, 3.2, 0.3, 0.3, '#ff5a4a'); pa('M2.8 3L2.2 4.2M6.2 3L6.8 4.2', null, '#2b2d34', 0.3); },
    pad: function () { pa('M2 0.3H8C9.6 0.4 10 2.6 9.9 4C9.8 5.2 8.6 5.2 8 4.2L7.4 3.4H2.6L2 4.2C1.4 5.2 0.2 5.2 0.1 4C0 2.6 0.4 0.4 2 0.3Z', ['#ffffff', '#cfd4dc'], '#9aa0aa', 0.12, 0, 5); rr(3.6, 0.6, 2.8, 1.3, 0.3, '#2b2d34'); rr(1.4, 1.3, 1.5, 0.5, 0.15, '#3a3d46'); rr(1.9, 0.8, 0.5, 1.5, 0.15, '#3a3d46'); el(7.6, 1, 0.27, 0.27, '#4fae7a'); el(8.2, 1.5, 0.27, 0.27, '#e0453a'); el(7.6, 2, 0.27, 0.27, '#4f86d8'); el(7, 1.5, 0.27, 0.27, '#e07ab0'); el(3.7, 2.7, 0.55, 0.5, '#3a3d46'); el(6.3, 2.7, 0.55, 0.5, '#3a3d46'); },
    camera: function () { rr(1.6, -0.2, 2.6, 1.4, 0.4, '#3a3d46'); rr(0, 0.7, 6.6, 4, 0.6, ['#4b4f59', '#23252b']); rr(0, 1.5, 6.6, 0.35, 0, '#b9bec6'); el(3.3, 2.9, 1.5, 1.5, '#17181c', '#8d939f', 0.25); el(3.3, 2.9, 0.95, 0.95, ['#7cc0ff', '#24508f']); el(2.95, 2.55, 0.3, 0.3, '#ffffffcc'); rr(5.2, 0.9, 0.9, 0.4, 0.1, '#ffe9a8'); },
    cap: function () { po([[6, -1], [12.4, 1.6], [6, 4.2], [-0.4, 1.6]], ['#3a3d4a', '#17181f']); pa('M2.6 3V5.2C4.4 6.4 7.6 6.4 9.4 5.2V3L6 4.4Z', '#1b1c24'); pa('M6 1.6L10.8 2.6V5.4', null, '#ffd23f', 0.35); rr(10.3, 5.2, 1, 1.6, 0.3, '#ffd23f'); },
    spark: function () { pa('M2.5 0C2.8 1.7 3.3 2.2 5 2.5C3.3 2.8 2.8 3.3 2.5 5C2.2 3.3 1.7 2.8 0 2.5C1.7 2.2 2.2 1.7 2.5 0Z', '#ffd94a'); el(2.5, 2.5, 0.5, 0.5, '#fffbe0'); },
    bang: function () { rr(0, 0, 5, 6, 1.5, ['#ffe06a', '#ffb42e'], '#ffffff', 0.35); rr(2.1, 1, 0.85, 2.7, 0.4, '#c22f22'); el(2.52, 4.7, 0.5, 0.5, '#c22f22'); }
  };
  function icon(name, x, y, keep, t) { // keep < 1: partly eaten, from the top down
    at(x, y, function () { if (keep != null && keep < 1) { ctx.beginPath(); ctx.rect(-2, -2 + 9 * (1 - keep), 16, 12); ctx.clip(); } ICON[name](t); });
  }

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
  // left and right edge of each room; the screen shows 96 units of it at a time
  var BOUNDS = { home: [-18, 196], bedroom: [-18, 164], kitchen: [-18, 176], lab: [-18, 250], workshop: [-18, 160], garage: [-18, 172], shop: [-18, 184] };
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
  function wallPat(w, x0, y0, ww, hh) {
    var x, y, n = 0; ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, ww, hh); ctx.clip();
    if (w.pat === 'stripe') for (x = x0; x < x0 + ww; x += 6) { rect(x, y0, 2.4, hh, w.pc); rect(x + 3.9, y0, 0.3, hh, w.pc); }
    else if (w.pat === 'dots') for (y = y0 + 2; y < y0 + hh + 2; y += 4, n++) for (x = x0 + (n % 2 ? 4 : 1); x < x0 + ww; x += 6) el(x, y, 0.75, 0.75, w.pc);
    else if (w.pat === 'flower') for (y = y0 + 4; y < y0 + hh + 3; y += 8, n++) for (x = x0 + (n % 2 ? 7 : 2); x < x0 + ww + 2; x += 10) at(x, y, function () { for (var k = 0; k < 5; k++) { ctx.rotate(Math.PI * 0.4); el(0, -0.95, 0.62, 0.85, w.pc); } el(0, 0, 0.45, 0.45, '#fff3b8'); }, 1, n);
    else if (w.pat === 'brick') for (y = y0; y < y0 + hh; y += 3.2, n++) for (x = x0 - (n % 2 ? 3.6 : 0); x < x0 + ww; x += 7.2) rr(x + 0.2, y + 0.2, 6.8, 2.8, 0.25, shade(w.c, ((x * 7 + n * 13) % 5 - 2) * 0.035));
    ctx.restore();
  }
  function floorPat(f, x0, y0, ww, hh) {
    var x, y, n = 0, k; ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, ww, hh); ctx.clip();
    if (f.pat === 'boards') for (y = y0; y < y0 + hh; y += 2.7, n++) for (x = x0 - (n * 7) % 17; x < x0 + ww; x += 17) { rect(x, y, 16.9, 2.6, shade(f.c, ((n * 3 + Math.floor((x + 40) / 17)) % 4 - 1.5) * 0.04)); ln([x + 2, y + 1.2, x + 9, y + 1.4], f.pc + '66', 0.12); }
    else if (f.pat === 'tiles' || f.pat === 'check') { var vy = y0 - 14; for (y = y0, k = 1.9; y < y0 + hh; y += k, k *= 1.22, n++) for (x = -Math.ceil(ww / 14) - 1; x < ww / 14 + 2; x++) { var s0 = (y - vy) / 14, s1 = (y + k - vy) / 14, c = x0 + ww / 2; po([[c + x * 7 * s0, y], [c + (x + 1) * 7 * s0, y], [c + (x + 1) * 7 * s1, y + k], [c + x * 7 * s1, y + k]], f.pat === 'check' ? ((x + n) & 1 ? '#f0f0ec' : '#34363f') : (x + n) & 1 ? '#efefeb' : '#e6e6e1', f.pat === 'tiles' ? '#c4c4be' : null, 0.14); } }
    else if (f.pat === 'speck') for (k = 0; k < ww * 5; k++) el(x0 + (k * 7.31) % ww, y0 + (k * 3.17) % hh, 0.16, 0.12, k % 2 ? '#a7a9b3' : '#73757e');
    else if (f.pat === 'herring') for (y = y0 - 3; y < y0 + hh + 3; y += 2.4) for (x = x0 - 4; x < x0 + ww + 4; x += 6) { po([[x, y], [x + 3, y + 2], [x + 3, y + 4.2], [x, y + 2.2]], shade(f.c, 0.07), f.pc, 0.1); po([[x + 3, y + 2], [x + 6, y], [x + 6, y + 2.2], [x + 3, y + 4.2]], shade(f.c, -0.05), f.pc, 0.1); }
    ctx.restore();
  }
  // walls and floors never move, so they are painted once and kept
  var baked = {}, bakedN = 0;
  function bake(key, x, y, w, hh, fn) {
    var c = baked[key]; if (!c) { if (++bakedN > 24) { baked = {}; bakedN = 1; } c = baked[key] = document.createElement('canvas'); var g = hiDPI(c, w, hh, HD); withCtx(g, function () { ctx.translate(-x, -y); fn(); }); }
    ctx.drawImage(c, x, y, w, hh);
  }
  function floorWall(wall, base, floor, line) {
    var b = bounds(), x0 = b[0], ww = b[1] - b[0], sc = S.scene, dc = RENO_ROOMS.includes(sc) ? decorOf(sc) : {}, dim = (sc === 'bedroom' && (S.asleep || hourKind() === 'night')) || (sc === 'home' && hourKind() === 'night' && !lampLit());
    var put = function (d) { bake([sc, wall, floor, d.w && d.w.id, d.f && d.f.id, dim].join(), x0, 0, ww, H, function () { paintRoom(d, x0, ww, wall, base, floor, line, dim); }); };
    if (acting2('reno') && act.data.from) { // the new finish follows him across the room
      put(act.data.from); var fx1 = act.x + 15; ctx.save(); ctx.beginPath(); ctx.rect(x0, 0, fx1 - x0, H); ctx.clip(); put(dc); ctx.restore(); rect(fx1 - 0.3, act.data.kind === 'w' ? 0 : FLOOR, 0.6, act.data.kind === 'w' ? FLOOR : H - FLOOR, '#ffffffaa');
    } else put(dc);
  }
  function paintRoom(dc, x0, ww, wall, base, floor, line, dim) {
    if (dc.w) { wall = dc.w.c; base = dc.w.base; } if (dc.f) { floor = dc.f.c; line = dc.f.line; }
    rect(x0, 0, ww, FLOOR, [shade(wall, 0.12), shade(wall, -0.05)]); if (dc.w && dc.w.pat) wallPat(dc.w, x0, 0, ww, FLOOR - 2);
    rect(x0, 0, ww, 5, ['#00000014', '#00000000']); rect(x0, 0, 10, FLOOR, ['#00000012', '#00000000', 1]); rect(x0 + ww - 10, 0, 10, FLOOR, ['#00000000', '#00000012', 1]);
    rect(x0, FLOOR, ww, H - FLOOR, [shade(floor, 0.06), shade(floor, -0.1)]); if (dc.f) floorPat(dc.f, x0, FLOOR, ww, H - FLOOR);
    rect(x0, FLOOR - 2.4, ww, 2.4, [shade(base, 0.3), shade(base, 0.02)]); rect(x0, FLOOR - 2.4, ww, 0.2, '#ffffff66'); rect(x0, FLOOR - 0.15, ww, 0.3, line); rect(x0, FLOOR + 0.1, ww, 2.2, ['#0000002b', '#00000000']);
    if (dim && (dc.w || dc.f)) al(0.45, function () { rect(x0, 0, ww, H, '#0b1030'); });
  }
  function plainFloor() { return !(RENO_ROOMS.includes(S.scene) && decorOf(S.scene).f); }
  function wideFloor(key, pat, tintC) { // a floor pattern over the whole width of the room
    var b = bounds(), ww = b[1] - b[0]; bake(S.scene + key, b[0], FLOOR, ww, H - FLOOR, function () { floorPat(pat, b[0], FLOOR, ww, H - FLOOR); if (tintC) al(0.35, function () { rect(b[0], FLOOR, ww, 10, tintC); }); rect(b[0], FLOOR - 0.1, ww, 2.4, ['#00000030', '#00000000']); });
  }
  function boards(c) { if (plainFloor()) wideFloor('boards' + c, { pat: 'boards', c: c, pc: shade(c, -0.25) }); } // plain wooden floor for rooms that have not been renovated
  function stone(c) { if (!plainFloor()) return; var b = bounds(), ww = b[1] - b[0]; for (var i = 0; i < 90; i++) el(b[0] + (i * 17.3) % ww, FLOOR + 1 + (i * 3.7) % 9, 0.3 + (i % 3) * 0.12, 0.12, i % 2 ? shade(c, 0.12) : shade(c, -0.1)); }
  function windowAt(x, y, w, hh, t, darkFrame) {
    var tod = hourKind(), fr = darkFrame ? '#4a4858' : '#f7f3ea', ix = x + 1.2, iy = y + 1.2, iw = w - 2.4, ih = hh - 2.4, wx = S.weather, i;
    var sky = tod === 'day' ? (wx === 'rain' ? ['#8597aa', '#b4c2ce'] : wx === 'cloud' ? ['#a3b4c6', '#d3dce4'] : wx === 'snow' ? ['#c2cedb', '#eef2f6'] : ['#6fbdf0', '#d6f0fc']) : tod === 'dusk' ? ['#5f6fb0', '#ffb272'] : wx === 'snow' ? ['#26304f', '#5a688c'] : ['#101a3c', '#33437a'];
    rr(x - 0.3, y - 0.3, w + 0.6, hh + 1, 0.6, '#0000001f'); rr(x, y, w, hh, 0.6, soft2(fr, 0.05));
    ctx.save(); ctx.beginPath(); ctx.rect(ix, iy, iw, ih); ctx.clip();
    rect(ix, iy, iw, ih, sky);
    if (tod === 'day' && wx === 'clear') { glow(ix + iw - 4, iy + 3.6, 7, '#fff3b0', 0.9); el(ix + iw - 4, iy + 3.6, 1.7, 1.7, '#ffd94a'); }
    if (tod === 'dusk' && holiday() !== 'midautumn') { glow(ix + iw * 0.6, iy + ih - 3, 9, '#ffe0a0', 0.9); el(ix + iw * 0.6, iy + ih - 3, 2, 2, '#fff0bd'); }
    if (tod !== 'day' && wx !== 'rain' && holiday() === 'midautumn') { glow(ix + iw * 0.7, iy + ih * 0.32, 9, '#fff3c4', 0.6); el(ix + iw * 0.7, iy + ih * 0.32, 3.2, 3.2, ['#fff8dc', '#f3d98a']); el(ix + iw * 0.7 - 1, iy + ih * 0.32 - 0.8, 0.7, 0.6, '#e6c46e88'); el(ix + iw * 0.7 + 1, iy + ih * 0.32 + 0.9, 0.9, 0.7, '#e6c46e88'); }
    else if (tod === 'night' && wx === 'clear') { for (i = 0; i < 9; i++) al(0.4 + 0.6 * Math.abs(Math.sin(t / 900 + i)), function () { el(ix + (i * 5.3) % iw, iy + 1 + (i * 3.1) % (ih * 0.6), 0.15, 0.15, '#fff'); }); glow(ix + iw - 4.5, iy + 3.5, 5, '#f6efc6', 0.35); el(ix + iw - 4.5, iy + 3.5, 1.6, 1.6, '#f8f1cf'); el(ix + iw - 3.8, iy + 3, 1.35, 1.35, '#1a2649'); }
    if (tod !== 'night' && wx !== 'clear' || tod === 'day') for (i = 0; i < 2; i++) { var cx = ix - 5 + ((t / 2600) + i * 13) % (iw + 10), cy = iy + 5 + i * 4; al(0.9, function () { el(cx, cy, 2.6, 0.9, '#fff'); el(cx - 0.6, cy - 0.7, 1.3, 1, '#fff'); el(cx + 1, cy - 0.4, 1, 0.8, '#fff'); }); }
    // the street outside
    al(tod === 'night' ? 0.55 : 0.8, function () { for (i = 0; i < 6; i++) { var bx = ix + i * iw / 5.4 - 1, bh = 2.6 + (i * 7) % 3; rect(bx, iy + ih - bh, iw / 5.8, bh, tod === 'night' ? '#141c38' : ['#c98f72', '#d8b48f', '#a9bccb', '#c7a18a', '#b8c4a8', '#d3a98c'][i]); po([[bx - 0.2, iy + ih - bh], [bx + iw / 11.6, iy + ih - bh - 1.3], [bx + iw / 5.8 + 0.2, iy + ih - bh]], tod === 'night' ? '#0e1530' : '#7a5a50'); rect(bx + 0.9, iy + ih - bh + 0.8, 0.7, 0.8, tod === 'day' ? '#eaf4fa' : '#ffd97a'); rect(bx + 2.2, iy + ih - bh + 0.8, 0.7, 0.8, tod === 'day' ? '#eaf4fa' : i % 2 ? '#ffd97a' : '#2a3560'); } });
    if (wx === 'snow') { rect(ix, iy + ih - 0.8, iw, 0.8, '#ffffffdd'); for (i = 0; i < 16; i++) el(ix + (i * 5.7 + Math.sin(t / 700 + i) * 1.2 + 40) % iw, iy + (t / 380 + i * 3.7) % ih, 0.28, 0.28, '#fff'); }
    if (wx === 'rain') for (i = 0; i < 14; i++) { var rx = ix + (i * 4.7) % iw, ry = iy + (t / 45 + i * 5.3) % (ih + 2) - 2; ln([rx, ry, rx - 0.35, ry + 1.6], '#e6f3fbaa', 0.14); }
    if ((holiday() === 'bonfire' || newYearsEve()) && tod !== 'day') for (var fw = 0; fw < 2; fw++) { var fp = ((t / 1400) + fw * 0.5) % 1, fx = ix + 5 + fw * (iw - 10), fy = iy + 4 + fw * 2, fc = fw ? '#ff6fae' : '#ffd23f'; if (fp < 0.75) al(1 - fp, function () { for (var q = 0; q < 12; q++) { var an = q * Math.PI / 6; ln([fx + Math.cos(an) * fp * 3, fy + Math.sin(an) * fp * 3, fx + Math.cos(an) * fp * 4.6, fy + Math.sin(an) * fp * 4.6], fc, 0.22); } }); }
    al(0.16, function () { po([[ix + iw * 0.1, iy], [ix + iw * 0.3, iy], [ix + iw * 0.05, iy + ih], [ix - iw * 0.15, iy + ih]], '#fff'); po([[ix + iw * 0.62, iy], [ix + iw * 0.76, iy], [ix + iw * 0.5, iy + ih], [ix + iw * 0.36, iy + ih]], '#fff'); });
    ctx.restore();
    rect(x + w / 2 - 0.5, iy, 1, ih, soft2(fr, 0.05)); rect(ix, y + hh / 2 - 0.4, iw, 0.8, soft2(fr, 0.05));
    ctx.strokeStyle = '#00000026'; ctx.lineWidth = 0.16; ctx.strokeRect(ix, iy, iw, ih); plank(x - 1, y + hh - 0.3, w + 2, 1.1, darkFrame ? '#4a4858' : '#efe8da');
  }
  function carCharm(x, y) { ln([x + 22.5, y + 1.9, x + 22.5, y + 3], '#e7e9ec', 0.16); el(x + 22.5, y + 3.6, 0.75, 0.75, '#ff6fae'); el(x + 22.3, y + 3.4, 0.22, 0.22, '#ffd0e2'); }
  function wheel(x, y, r, spin) {
    el(x, y, r, r, ['#33353c', '#121317']); el(x, y, r * 0.66, r * 0.66, ['#eef0f3', '#9ba2ac']); el(x, y, r * 0.52, r * 0.52, '#4a4e57');
    at(x, y, function () { for (var i = 0; i < 5; i++) { ctx.rotate(Math.PI * 0.4); rr(-r * 0.09, -r * 0.6, r * 0.18, r * 0.6, 0.05, '#d9dde2'); } }, 1, spin || 0); el(x, y, r * 0.16, r * 0.16, '#f4f5f7');
  }
  function mud(x, y) { [[5, 11.4, 1.6], [11, 12, 1.2], [18, 11.7, 1.8], [24, 11.4, 1], [31, 11.5, 1.6]].forEach(function (m) { el(x + m[0], y + m[1], m[2], m[2] * 0.4, '#7d6b48bb'); el(x + m[0] + m[2], y + m[1] - 0.7, 0.3, 0.25, '#7d6b48aa'); }); }
  function hatch(x, y, col) { // a small five-door hatchback, 36 x 16
    var spin = acting('drive') ? performance.now() / 70 : 0;
    drop(x + 18, y + 16, 17.5, 0.35);
    at(x, y, function () {
      pa('M1 12.6C0.5 11.5 0.6 9.4 1.1 8.3C1.4 7.5 2 7.2 2.6 6.9L4.9 2.4C5.5 1.2 6.5 0.6 8 0.5L18.4 0.3C20.8 0.3 22.2 0.8 23.8 1.9L29.4 6.1C32.4 6.5 34.4 7.2 35.2 8.6C35.8 9.8 35.9 11.6 35.4 12.8C35.2 13.4 34.6 13.6 34 13.6H2.4C1.7 13.6 1.2 13.2 1 12.6Z', [shade(col, 0.28), shade(col, -0.2)], null, 0, 0, 14);
      pa('M1 11.4H35.7C35.8 12.4 35.5 13.6 34 13.6H2.4C1.2 13.4 0.9 12.4 1 11.4Z', '#2a2d35');
      pa('M5 6.3L6.7 2.9C7 2.2 7.5 1.9 8.3 1.8L14.3 1.7V6.3Z', ['#6f8ba3', '#2c3d4e'], null, 0, 1.7, 6.3); pa('M15.4 1.7L18.6 1.6C20.2 1.6 21.2 2 22.4 2.8L27 6.3H15.4Z', ['#6f8ba3', '#2c3d4e'], null, 0, 1.7, 6.3);
      po([[17, 1.7], [18.6, 1.7], [16.6, 6.2], [15.5, 6.2]], '#ffffff2e'); po([[9.6, 1.8], [11.4, 1.8], [8.8, 6.2], [7, 6.2]], '#ffffff2e');
      pa('M2 8.3C10 7.3 24 7.3 33.6 8.6', null, shade(col, 0.45), 0.24); ln([14.9, 6.4, 14.7, 11.4], shade(col, -0.32), 0.16); ln([24.3, 6.7, 24.6, 9.4], shade(col, -0.32), 0.16);
      rr(11.8, 7.9, 1.9, 0.5, 0.25, shade(col, -0.3)); rr(20.8, 7.9, 1.9, 0.5, 0.25, shade(col, -0.3)); pa('M23.4 5.6C23.4 4.8 24.8 4.8 25 5.4V6.4H23.6Z', soft2(col, 0.12));
      pa('M31.4 7.6C33 7.7 34.4 8.1 34.9 9L32.6 9.2C31.8 8.9 31.4 8.3 31.4 7.6Z', ['#ffffff', '#ffe9a0'], '#8b96a3', 0.12, 7.6, 9.2); pa('M1.4 7.9C2.4 7.7 3 7.8 3.2 8.2V9.8H1.2C1 9 1.1 8.4 1.4 7.9Z', ['#ff5c50', '#b81f22'], null, 0, 7.8, 9.8);
      rr(33.2, 10, 2.4, 0.5, 0.2, '#1a1c22'); el(33.6, 11.8, 0.5, 0.35, '#ffe9a8');
      [7.7, 27.7].forEach(function (cx) { el(cx, 13, 3.6, 3.5, '#1b1c21'); }); wheel(7.7, 13.1, 2.9, spin); wheel(27.7, 13.1, 2.9, spin);
    });
  }
  function jazz(x, y, dirty) { hatch(x, y, '#9fcbe8'); if (S.freshUntil > Date.now()) carCharm(x, y); if (dirty) mud(x, y); } // his light-blue Honda Jazz
  function audi(x, y, dirty) { // a silver saloon
    var spin = acting('drive') || ending ? performance.now() / 70 : 0, col = '#a9afb8';
    drop(x + 18, y + 16, 18, 0.35);
    at(x, y, function () {
      pa('M0.5 12.4C0.2 11 0.3 9.4 0.7 8.3C1.2 7.2 2.6 6.8 5 6.5L9.6 2.7C10.8 1.7 12 1.3 14 1.2L19 1.2C21.2 1.2 22.6 1.7 24 2.7L28 6C31.6 6.4 34.4 7 35.4 8.4C36.1 9.6 36.1 11.6 35.7 12.6C35.4 13.4 34.8 13.5 34 13.5H2C1.2 13.5 0.7 13.1 0.5 12.4Z', ['#dde1e6', '#737a85'], null, 0, 1, 14);
      pa('M0.4 11.7H36C36 12.8 35.4 13.5 34 13.5H2C0.9 13.4 0.4 12.7 0.4 11.7Z', '#24262d');
      pa('M8 6.4L11 3.5C11.9 2.7 12.8 2.4 14 2.4H16.2V6.4Z', ['#586878', '#1f2a36'], null, 0, 2.4, 6.4); pa('M17.2 2.4H19C20.6 2.4 21.6 2.7 22.7 3.6L25.8 6.4H17.2Z', ['#586878', '#1f2a36'], null, 0, 2.4, 6.4); po([[18.6, 2.5], [20, 2.5], [18.4, 6.3], [17.4, 6.3]], '#ffffff2e');
      pa('M1.4 8.4C10 7.4 25 7.4 34.4 8.4', null, '#f3f5f7', 0.26); ln([16.7, 6.5, 16.5, 11.7], '#6a707a', 0.16); ln([25.2, 6.8, 25.4, 9.4], '#6a707a', 0.16); rr(13.4, 7.9, 2, 0.45, 0.2, '#6a707a'); rr(21.8, 7.9, 2, 0.45, 0.2, '#6a707a');
      pa('M31.6 7.5C33.4 7.6 34.9 8 35.3 8.8L32.4 9Z', ['#ffffff', '#cfe6ff'], '#6a707a', 0.12, 7.5, 9); ln([32, 9.1, 35.2, 8.9], '#fff', 0.24); pa('M0.8 8.1C2.4 7.7 3.6 7.8 4 8.1L3.6 9.2H0.6Z', ['#ff5c50', '#a81a1d'], null, 0, 7.8, 9.2); rr(34, 9.6, 1.9, 1.9, 0.3, '#1b1d23');
      [7.3, 28].forEach(function (cx) { el(cx, 13, 3.6, 3.5, '#17181d'); }); wheel(7.3, 13.1, 2.9, spin); wheel(28, 13.1, 2.9, spin);
    });
    if (S.freshUntil > Date.now()) carCharm(x, y + 0.6);
    if (dirty) mud(x, y);
  }
  /* ---- tiny portraits of each gadget for the study shelf, drawn in a 4 x 4 box (the PS5 lives by the TV, the printer has its own cabinet) */
  function scr(x, y, w, h, c) { rr(x, y, w, h, 0.15, c); po([[x + w * 0.55, y], [x + w * 0.85, y], [x + w * 0.45, y + h], [x + w * 0.15, y + h]], '#ffffff2a'); }
  var MINI = {
    walkman: function () { rr(0.4, 0.1, 3.2, 3.9, 0.35, soft2('#d2493c', 0.14)); rr(0.8, 0.7, 2.4, 1.5, 0.2, '#2b2d34'); el(1.4, 1.45, 0.4, 0.4, '#e8e6df'); el(2.6, 1.45, 0.4, 0.4, '#e8e6df'); rr(0.9, 2.8, 2.2, 0.5, 0.15, '#c9ccd2'); },
    thinkpad: function () { rr(0.2, 0.5, 3.6, 2.5, 0.2, '#1c1d21'); scr(0.45, 0.75, 3.1, 1.95, ['#6fb5ea', '#2f6ba8']); po([[0.1, 3.1], [3.9, 3.1], [4.2, 3.95], [-0.2, 3.95]], '#2c2e34'); el(2, 3.4, 0.16, 0.13, '#e0453a'); },
    garmin: function () { rr(1.1, 0, 1.8, 4, 0.4, '#2b2d34'); el(2, 2, 1.55, 1.55, ['#5d636e', '#2b2d34']); el(2, 2, 1.15, 1.15, '#10222e'); txt('10:9', 2, 2, 0.85, '#7fd8ff'); },
    esp32: function () { rr(0.5, 0.2, 3, 3.6, 0.15, soft2('#23272f')); rr(1, 0.5, 2, 1.7, 0.1, ['#dfe2e6', '#a9aeb6']); for (var i = 0; i < 6; i++) { el(0.72, 0.6 + i * 0.55, 0.12, 0.12, '#e8b64c'); el(3.28, 0.6 + i * 0.55, 0.12, 0.12, '#e8b64c'); } rr(1.5, 3.3, 1, 0.6, 0.1, '#c9ccd2'); el(2.7, 2.7, 0.16, 0.16, '#5aa8ff'); },
    epaper: function () { rr(0.1, 0.5, 3.8, 3.2, 0.25, '#f4f2ec', '#c9c5b9', 0.12); rr(0.5, 0.9, 3, 2.3, 0.05, '#e2dfd4'); txt('12°', 1.5, 1.6, 1, '#222'); ln([0.8, 2.5, 3.2, 2.5], '#222', 0.14); ln([0.8, 2.9, 2.4, 2.9], '#c0392b', 0.14); },
    nokia: function () { rr(1, -0.1, 2, 4.1, 0.6, soft2('#3b6ea5', 0.15)); rr(1.3, 0.6, 1.4, 1.1, 0.15, '#b9d38a'); for (var i = 0; i < 9; i++) rr(1.3 + (i % 3) * 0.5, 2.2 + Math.floor(i / 3) * 0.5, 0.36, 0.3, 0.1, '#e9eef4'); },
    camera: function () { rr(1.2, 0.4, 1.4, 0.8, 0.2, '#3a3d46'); rr(0, 1, 4, 2.9, 0.35, ['#4b4f59', '#23252b']); rr(0, 1.5, 4, 0.25, 0, '#b9bec6'); el(2, 2.6, 1, 1, '#17181c', '#8d939f', 0.16); el(2, 2.6, 0.6, 0.6, ['#7cc0ff', '#24508f']); },
    radio: function () { ln([3.3, 1, 3.9, -0.5], '#b9bec6', 0.14); rr(0, 1, 4, 3, 0.4, soft2('#a8744a', 0.12)); rr(0.35, 1.4, 1.7, 2.2, 0.2, '#4a3222'); for (var i = 0; i < 4; i++) ln([0.55, 1.75 + i * 0.5, 1.85, 1.75 + i * 0.5], '#c99a6b', 0.12); rr(2.3, 1.4, 1.4, 0.6, 0.1, '#f6e8c0'); el(3, 2.9, 0.5, 0.5, '#e8dcc3'); },
    ipod: function () { rr(0.8, 0, 2.4, 4, 0.35, ['#ffffff', '#d9dce1']); scr(1.1, 0.35, 1.8, 1.3, '#9fd3f2'); el(2, 2.7, 0.8, 0.8, '#e9ebee', '#c4c8ce', 0.1); el(2, 2.7, 0.27, 0.27, '#fff'); },
    minidisc: function () { rr(0.2, 0.3, 3.6, 3.6, 0.25, soft2('#7a5fb0', 0.18)); el(2, 2.1, 1.25, 1.25, ['#e8f0ff', '#a9b8dd']); el(2, 2.1, 0.35, 0.35, '#6a4fa0'); rr(2.7, 0.3, 0.9, 1.5, 0.1, '#d9dce1'); },
    discman: function () { el(2, 2.1, 1.95, 1.85, ['#e2e6eb', '#9aa1ab']); el(2, 2.1, 1.3, 1.22, '#c3cad3'); al(0.6, function () { po([[2, 2.1], [3.2, 1.5], [3.3, 2.2]], '#ff9fd0'); po([[2, 2.1], [0.8, 2.7], [0.7, 2]], '#8fd8ff'); }); el(2, 2.1, 0.3, 0.3, '#4a4e57'); },
    gameboy: function () { rr(0.7, -0.1, 2.6, 4.1, 0.3, soft2('#cfccc0', 0.08)); rr(0.95, 0.2, 2.1, 1.6, 0.15, '#5d6068'); rr(1.3, 0.4, 1.4, 1.15, 0.05, '#9bbc0f'); rr(1.05, 2.6, 0.9, 0.27, 0.05, '#2b2d34'); rr(1.37, 2.28, 0.27, 0.9, 0.05, '#2b2d34'); el(2.4, 2.8, 0.2, 0.2, '#a82f5f'); el(2.9, 2.5, 0.2, 0.2, '#a82f5f'); },
    kindle: function () { rr(0.6, 0, 2.8, 4, 0.25, '#2b2d34'); rr(0.9, 0.35, 2.2, 2.9, 0.05, '#ece8da'); for (var i = 0; i < 6; i++) ln([1.1, 0.75 + i * 0.4, i === 5 ? 2 : 2.9, 0.75 + i * 0.4], '#6b675c', 0.1); },
    rpi: function () { rr(0, 0.8, 4, 2.9, 0.25, soft2('#3f9b4b', 0.12)); rr(1.3, 1.6, 1.1, 1.1, 0.1, '#c9ccd2'); rr(3, 1.1, 1.1, 0.7, 0.08, '#dfe2e6'); rr(3, 2.1, 1.1, 0.7, 0.08, '#dfe2e6'); for (var i = 0; i < 8; i++) el(0.4 + i * 0.3, 1.05, 0.09, 0.09, '#f1d27a'); rr(0.4, 3.3, 0.9, 0.5, 0.05, '#b9bec6'); },
    keyboard: function () { rr(-0.2, 1.6, 4.4, 2.3, 0.3, soft2('#4a505c', 0.1)); for (var r = 0; r < 3; r++) for (var c = 0; c < 6; c++) rr(0.05 + c * 0.66, 1.85 + r * 0.62, 0.52, 0.46, 0.1, (r + c) % 5 === 0 ? '#ff8a5a' : '#eceef1'); },
    scope: function () { rr(0, 0.6, 4, 3.3, 0.3, soft2('#2f86c4', 0.12)); rr(0.3, 0.9, 2.3, 2, 0.12, '#0d2230'); pa('M0.45 1.9C0.7 1 1 1 1.25 1.9C1.5 2.8 1.8 2.8 2.05 1.9L2.45 1.3', null, '#ffe14d', 0.14); el(3.2, 1.3, 0.35, 0.35, '#dfe6ec'); el(3.2, 2.2, 0.35, 0.35, '#dfe6ec'); [0.6, 1.4, 2.2].forEach(function (x) { el(x, 3.4, 0.22, 0.22, '#e8b64c'); }); },
    cassette: function () { rr(0, 0.8, 4, 2.9, 0.25, soft2('#4a3a30', 0.12)); rr(0.35, 1.1, 3.3, 1.5, 0.12, '#f3e6c8'); rr(0.35, 1.1, 3.3, 0.4, 0.1, '#e0703a'); el(1.3, 2.1, 0.35, 0.35, '#2b2320', '#fff', 0.1); el(2.7, 2.1, 0.35, 0.35, '#2b2320', '#fff', 0.1); po([[0.9, 3.7], [1.2, 3], [2.8, 3], [3.1, 3.7]], '#2b2320'); },
    polaroid: function () { pa('M0.6 0.6H3.4L4 2.4V3.9H0V2.4Z', ['#ffffff', '#d9dbe0'], null, 0, 0.5, 4); el(2, 1.7, 0.85, 0.85, '#22242a', '#9aa0aa', 0.14); el(1.8, 1.5, 0.25, 0.25, '#8fc8ff'); rr(3, 0.8, 0.5, 0.45, 0.08, '#2b2d34'); ['#e0453a', '#ffb03a', '#ffe14d', '#3f9b4b', '#2f86c4'].forEach(function (c, i) { rect(1.75, 2.65 + i * 0.12, 0.5, 0.12, c); }); rr(0.5, 3.4, 3, 0.22, 0.1, '#3a3d46'); },
    flipper: function () { rr(0, 0.9, 4, 2.6, 0.8, ['#ffffff', '#d9dbe0']); rr(0.5, 1.3, 2, 1.3, 0.12, '#ff9a3c'); po([[1, 2.3], [1.5, 1.6], [2, 2.3]], '#5a2f0a'); el(3.2, 2, 0.55, 0.55, '#ff8a3d', '#fff', 0.1); el(3.2, 2, 0.2, 0.2, '#fff'); },
    espscreen: function () { rr(0, 0.7, 4, 3.1, 0.3, '#353940'); scr(0.3, 1, 3.4, 2.3, ['#6fd0bd', '#2f7d78']); el(1.2, 2, 0.4, 0.4, '#ffe9a0'); ln([2, 1.7, 3.3, 1.7], '#eafff9', 0.16); ln([2, 2.3, 2.9, 2.3], '#eafff9', 0.16); }
  };
  var SHELF = Object.keys(MINI);
  var GADGET_COL = { discman: '#b9bec6', gameboy: '#c9c6bb', kindle: '#2b2d34', rpi: '#3f9b4b', keyboard: '#5d6570', scope: '#2f86c4', cassette: '#8a6240', polaroid: '#f3f3f3', flipper: '#ff8a3d', espscreen: '#63bbaa',  walkman: '#c0392b', thinkpad: '#222', garmin: '#3a3f47', esp32: '#2b6cb0', epaper: '#e7e5dc', nokia: '#3b6ea5', camera: '#444', ps5: '#f3f3f3', printer: '#e98a2b', radio: '#b38a52', ipod: '#dcdcdc', minidisc: '#7a5fb0' };
  function hammer(x, y) { at(x, y, function () { rr(-0.6, 1.4, 1.2, 9, 0.5, soft2('#b07f50')); pa('M-2.6 -0.2H1.8C2.6 0 3 0.6 3 1.4H1.6C1.4 2 0.8 2.2 -0.6 2.2H-2.6Z', ['#a7afb9', '#666e79'], null, 0, -0.4, 2.2); }); }
  function wrench(x, y) { at(x, y, function () { rr(-0.6, 2, 1.2, 8, 0.5, ['#c3cad2', '#828b97', 1]); pa('M-1.8 -0.6L-0.8 0.8H0.8L1.8 -0.6C2.8 1 2 3 0.6 3.4H-0.6C-2 3 -2.8 1 -1.8 -0.6Z', ['#c3cad2', '#828b97'], null, 0, -0.6, 3.4); el(0, 9.6, 0.4, 0.4, '#5d6570'); }); }
  function pegs(x, y, w, h, c) { rr(x + 0.4, y + 0.6, w, h, 0.6, '#0000001f'); rr(x, y, w, h, 0.6, soft2(c, 0.06), shade(c, -0.3), 0.3); for (var i = 1.6; i < w - 0.6; i += 2.2) for (var j = 1.6; j < h - 0.6; j += 2.2) el(x + i, y + j, 0.22, 0.22, shade(c, -0.32)); }
  function buildPic(id, x, y) { at(x, y, function () { // finished projects, about 4 x 4
    if (id === 'clock') { rr(0, 0.6, 4, 3.4, 0.3, '#f4f2ec', '#b9b4a6', 0.14); txt('10:24', 2, 2.3, 1.3, '#222'); }
    else if (id === 'weather') { rr(0.2, 0.4, 3.6, 3.6, 0.5, ['#8fd8ff', '#3f94d0']); el(2.6, 1.4, 0.7, 0.7, '#ffe14d'); el(1.6, 2.4, 1, 0.6, '#fff'); el(2.3, 2.6, 0.8, 0.5, '#fff'); }
    else if (id === 'ledstrip') { el(2, 2.3, 1.7, 1.7, null, '#2b2d34', 0.7); for (var i = 0; i < 10; i++) { var a = i * 0.628; el(2 + Math.cos(a) * 1.7, 2.3 + Math.sin(a) * 1.7, 0.24, 0.24, 'hsl(' + (i * 36 + performance.now() / 20 | 0) + ',95%,65%)'); } }
    else if (id === 'feeder') { pa('M0.6 0H3.4L3 2.4H1Z', ['#e8c69a', '#c58b53'], null, 0, 0, 2.4); rr(0.2, 2.4, 3.6, 1.6, 0.4, soft2('#c58b53')); el(2, 3.4, 1, 0.35, '#6b4423'); }
    else if (id === 'waterer') { pa('M2 0C3.4 1.8 3.8 2.5 3.6 3C3.3 4.3 0.7 4.3 0.4 3C0.2 2.5 0.6 1.8 2 0Z', ['#8fe08a', '#3f9a50'], null, 0, 0, 4); el(1.4, 2.8, 0.35, 0.5, '#ffffff88'); }
    else if (id === 'doorbell') { rr(0.8, 0, 2.4, 4, 0.8, ['#ffe07a', '#e0a02a']); el(2, 1.1, 0.5, 0.5, '#23252b'); el(2, 2.8, 0.7, 0.7, '#fff', '#c98a1c', 0.14); }
    else if (id === 'carmon') { rr(0, 1, 4, 3, 0.4, soft2('#e0503f')); pa('M0.8 3.4A1.3 1.3 0 0 1 3.2 3.4', null, '#fff', 0.24); ln([2, 3.3, 2.7, 2.2], '#ffe14d', 0.2); }
    else { rr(1.1, 0, 1.8, 1.6, 0.4, ['#e6eaef', '#a9b2bd']); el(1.6, 0.75, 0.22, 0.22, '#3fb0ff'); el(2.4, 0.75, 0.22, 0.22, '#3fb0ff'); rr(0.8, 1.8, 2.4, 1.7, 0.4, ['#dfe4ea', '#98a1ad']); rr(1, 3.5, 0.7, 0.5, 0.2, '#5d6570'); rr(2.3, 3.5, 0.7, 0.5, 0.2, '#5d6570'); ln([0.8, 2.2, 0.1, 3], '#98a1ad', 0.3); ln([3.2, 2.2, 3.9, 1.5], '#98a1ad', 0.3); }
  }); }
  function workshop(t) {
    var frame = Math.floor(t / 125), i, k;
    floorWall('#d3cdc0', '#b7b0a0', '#7d776e', '#524d46'); stone('#7d776e');
    pegs(4, 6, 30, 18, '#d2ab74'); wrench(8.6, 9.4); at(14.4, 8.6, function () { rr(-0.9, 0, 1.8, 4.6, 0.7, ['#f2604f', '#b3281f']); rr(-0.3, 4.6, 0.6, 6, 0.1, '#a7afb9'); }); at(20.6, 8.6, function () { rr(-2.8, 0, 5.6, 5, 0.8, ['#ffe07a', '#e8ac28']); el(0, 2.5, 1.4, 1.4, '#fff', '#c98a1c', 0.24); rr(1.6, 4.6, 1.6, 0.8, 0.2, '#8a9099'); }); at(28.8, 9.4, function () { rr(-2.8, 0, 6, 3.2, 0.8, ['#58b0a8', '#2a7a74']); rr(-4.2, 1, 1.6, 1, 0.2, '#8a9099'); pa('M0.6 3L1.8 8.4H4L3 3Z', ['#3a8f88', '#1f5f5a'], null, 0, 3, 8.4); rr(0.4, 8.2, 4, 1.6, 0.4, '#2b2d34'); });
    ln([6.4, 21.6, 14, 21.6], '#8a5f3c', 0.5); for (i = 0; i < 4; i++) rr(17 + i * 3.4, 20 + (i % 2) * 0.3, 0.7, 3, 0.3, ['#e0453a', '#3f86d0', '#3f9b4b', '#ffb03a'][i]);
    plank(38, 14, 24, 1.2, '#a9794d'); plank(38, 22, 24, 1.2, '#a9794d'); BUILDS.forEach(function (b, n) { var bx = 39.4 + (n % 4) * 6, by = n < 4 ? 10 : 18; if (S.builds.includes(b[0])) buildPic(b[0], bx, by); else rr(bx, by + 3.3, 4, 0.7, 0.3, '#00000014'); });
    // parts drawers
    drop(15, 62, 11.6); rr(4, 38, 22, 23.6, 0.7, ['#6f98d0', '#456ba3']); for (i = 0; i < 3; i++) for (k = 0; k < 4; k++) { var full = k * 3 + i < Math.min(12, S.parts); rr(4.9 + i * 6.95, 39 + k * 5.6, 6.3, 4.9, 0.4, full ? ['#e9f3ffdd', '#a9c8ee'] : ['#5a80b8', '#3f639a'], '#365787', 0.12); if (full) for (var q = 0; q < 5; q++) el(6 + i * 6.95 + q, 42.6 + k * 5.6 - (q % 2) * 0.5, 0.42, 0.42, ['#ff8a5a', '#ffd23f', '#4fae7a', '#e0453a', '#7a5fb0'][(q + i + k) % 5]); rr(6.6 + i * 6.95, 39.8 + k * 5.6, 2.9, 0.7, 0.3, '#f4f8ff'); }
    // workbench: soldering iron, an ESP32, a multimeter
    drop(48, 62, 20); [30, 63.6].forEach(function (x) { rr(x, 46, 2.4, 15.8, 0.4, soft2('#7d5636')); }); rr(31, 55, 34, 1.4, 0.3, soft2('#8a6240')); box(28, 44, 40, 2.8, '#b98a5a', 0.5); rr(41, 43.5, 13, 0.6, 0.2, '#2f8a6a');
    at(45, 38.4, MINI.esp32, 1.35); if (frame % 8 < 4) glow(48.6, 42, 1.8, '#4ef08a', 0.7); rr(33.4, 38.6, 6, 5.4, 0.7, ['#ffdc5a', '#e8a81e']); rr(34.3, 39.4, 4.2, 1.7, 0.2, '#b9d3a0'); txt('3.30', 36.4, 40.3, 1.4, '#22301c'); el(36.4, 42.5, 0.75, 0.75, '#2b2d34'); ln([36.4, 42.5, 36.8, 42], '#fff', 0.16); pa('M39.4 43C41 43.8 41 41.6 42.6 42.4', null, '#e0453a', 0.24);
    rr(56, 42.4, 6, 1.6, 0.4, '#3a3d46'); ln([60.6, 42.4, 62.8, 37.4], '#3f86d0', 0.9); ln([62.8, 37.4, 63.6, 35.6], '#b9c0c9', 0.4); if (acting('study')) { glow(63.6, 35.6, 3, '#ff7a3a', 0.9); el(63.6, 35.6, 0.4, 0.4, '#fff0c0'); steam(63.4, 34.6, t, 3, 7); }
    // server rack: Home Assistant lives here
    drop(78, 62, 9); rr(70, 12, 16, 49.6, 0.8, ['#4b4f59', '#1f2127']); rr(71.2, 13.4, 13.6, 46.6, 0.4, '#111216');
    if (S.devices.includes('ha')) for (i = 0; i < 6; i++) { var sy = 14.6 + i * 7.4, col = S.haDown ? (frame % 4 < 2 ? '#ff5a4a' : '#5a1f1f') : ((frame + i) % 6 < 3 ? '#4ef08a' : '#1f5a3a'); rr(72, sy, 12, 6, 0.4, ['#4a4e59', '#2c2f36']); for (k = 0; k < 8; k++) rr(72.9 + k * 0.8, sy + 1.2, 0.4, 3.6, 0.2, '#17181d'); if (col !== '#1f5a3a' && col !== '#5a1f1f') glow(82, sy + 1.8, 1.8, col, 0.6); el(82, sy + 1.8, 0.45, 0.45, col); el(82, sy + 3.8, 0.35, 0.35, (frame + i * 3) % 5 < 2 ? '#57c7ff' : '#1f4a66'); pa('M80.4 ' + (sy + 5) + 'c-1 1.4 -2 1.6 -1.6 3', null, i % 2 ? '#3f86d0' : '#ffb03a', 0.22); }
    else for (i = 0; i < 7; i++) rr(72, 15.6 + i * 6.4, 12, 0.5, 0.2, '#363a43');
    // a bin of failed attempts
    drop(91, 62, 4); [[89.6, 51.4, '#ff8a3d'], [91.6, 50.8, '#57c7ff'], [92.8, 51.6, '#c9ccd2']].forEach(function (q) { rr(q[0] - 1, q[1] - 1.4, 2, 3, 0.4, soft2(q[2])); }); pa('M87.4 52H94.6L93.8 61.2C93.7 61.8 93.4 62 93 62H89C88.6 62 88.3 61.8 88.2 61.2Z', ['#a9b1bb', '#6d7683'], null, 0, 52, 62); rr(87, 51.4, 8, 1.1, 0.5, '#c3c9d1'); [89.3, 91, 92.7].forEach(function (x) { ln([x, 53.6, x - (x - 91) * 0.12, 60.4], '#5d6570', 0.24); });
  }
  function acting(type) { return busy() && act.type === type; }

  function home(t) {
    var lampOn = lampLit(), frame = Math.floor(t / 125), i, night = hourKind() === 'night' && !lampOn;
    floorWall(night ? '#aebaa8' : '#dce8d2', '#c3cdb6', '#c9a273', '#8f6d45'); boards('#cfa878');
    if (hourKind() === 'day' && S.weather === 'clear') al(0.2, function () { po([[24, FLOOR], [44, FLOOR], [36, H], [10, H]], '#fff6cf'); });
    if (S.furniture.includes('rug')) { el(48, 67.4, 20, 3.5, '#00000022'); el(48, 67, 20, 3.4, ['#8a8dc4', '#666aa6']); el(48, 67, 17.6, 2.8, null, '#d5d8f2', 0.3); el(48, 67, 14.5, 2.2, ['#b9bce2', '#989bd0']); for (i = 0; i < 24; i++) { var an = i / 24 * Math.PI * 2; el(48 + Math.cos(an) * 16, 67 + Math.sin(an) * 2.5, 0.4, 0.2, '#f4e3b4'); } }
    windowAt(4, 5, 24, 18, t); garden(t);
    var hol = holiday();
    if (hol === 'xmas') { // a tree with blinking lights, and fairy lights along the ceiling
      ctx.beginPath(); ctx.moveTo(-24, 0.6); for (i = -2; i < 17; i++) ctx.quadraticCurveTo(i * 12 + 6, 3.4, i * 12 + 12, 0.6); done(null, '#3f5a48', 0.2);
      for (i = 0; i < 53; i++) { var fy = 0.6 + 1.4 * Math.sin((i % 3 + 0.5) / 3 * Math.PI), fc = ['#ff6fae', '#ffd23f', '#57c7ff', '#8ef08e'][i % 4], lit = (i + Math.floor(t / 500)) % 3; if (lit) glow(i * 4 - 14, fy + 0.6, 2, fc, 0.6); el(i * 4 - 14, fy + 0.5, 0.45, 0.65, lit ? fc : shade(fc, -0.4)); }
      drop(44, 62, 7); rr(43, 58, 2.4, 4, 0.3, soft2('#7a5232')); [[60, 7.6, 7], [55, 6.2, 6.4], [50.4, 4.6, 6]].forEach(function (q) { pa('M' + (44.2 - q[1]) + ' ' + q[0] + 'Q44.2 ' + (q[0] + 1.6) + ' ' + (44.2 + q[1]) + ' ' + q[0] + 'L44.2 ' + (q[0] - q[2] - 1.6) + 'Z', ['#4a9a5a', '#22613a'], null, 0, q[0] - q[2] - 1, q[0] + 1); });
      star5(44.2, 41.6, 1.5, '#ffd94a'); for (i = 0; i < 9; i++) { var bc = ['#e0453a', '#ffd23f', '#57c7ff'][i % 3], by = 47 + i * 1.4, bw = (by - 43) * 0.36; var bx2 = 44.2 + Math.sin(i * 2.4) * bw; if ((i + Math.floor(t / 400)) % 3 === 0) glow(bx2, by, 1.8, bc, 0.7); el(bx2, by, 0.6, 0.6, [shade(bc, 0.3), shade(bc, -0.15)]); }
      rr(49.6, 58, 4.4, 4, 0.3, soft2('#d8484e')); rr(51.4, 58, 0.8, 4, 0, '#ffd23f'); pa('M51.8 58C50.4 56.6 49.8 57.6 51.8 58C53.8 57.6 53.2 56.6 51.8 58Z', null, '#ffd23f', 0.35);
    } else if (hol === 'midautumn') { // two round lanterns glowing on the wall
      [13, 60].forEach(function (lx, k) { at(lx, 0, function () { ln([0, 0, 0, 3], '#6b4a22', 0.25); glow(0, 6.4, 6, '#ffd27a', 0.5); el(0, 6.4, 3.4, 3.4, ['#ffd166', '#f08a24']); [1.2, 2.4].forEach(function (q) { el(0, 6.4, q, 3.4, null, '#fff3c477', 0.18); }); rr(-1.3, 2.7, 2.6, 0.7, 0.2, '#b5542a'); rr(-1.3, 9.5, 2.6, 0.7, 0.2, '#b5542a'); ln([0, 10.2, 0, 12.4], '#e0453a', 0.3); }, 1, Math.sin(t / 1200 + k) * 0.05); });
    } else if (hol === 'halloween') { // a carved pumpkin on the floor, lit after dark
      drop(24, 62, 4); el(24, 59.2, 4.2, 3, ['#ff9a2e', '#d9610f']); el(22, 59.2, 1.6, 2.9, null, '#b8500c88', 0.2); el(26, 59.2, 1.6, 2.9, null, '#b8500c88', 0.2); rr(23.6, 55.4, 0.9, 1.6, 0.3, '#5d7a33');
      var lit = hourKind() !== 'day', fc = lit ? '#ffe27a' : '#5a2a08'; if (lit) glow(24, 59.4, 6, '#ffb13b', 0.45);
      pa('M21.9 58.4L22.9 57.4L23.5 58.6Z', fc); pa('M26.1 58.4L25.1 57.4L24.5 58.6Z', fc); pa('M21.8 60L26.2 60L25.4 61.2L24.6 60.6L24 61.3L23.4 60.6L22.6 61.2Z', fc);
    } else if (hol === 'cny') { // red lanterns and a fu on the wall
      [13, 60].forEach(function (lx, k) { at(lx, 0, function () { ln([0, 0, 0, 3], '#6b2a22', 0.25); rr(-1.6, 2.8, 3.2, 0.7, 0.2, '#e8b64c'); el(0, 6.2, 4, 3, ['#f2473f', '#b0161d']); [1.3, 2.7].forEach(function (q) { el(0, 6.2, q, 3, null, '#ff8d6a77', 0.18); }); rr(-1.6, 8.9, 3.2, 0.7, 0.2, '#e8b64c'); for (i = -1; i < 2; i++) ln([i * 0.6, 9.6, i * 0.6, 12], '#e8b64c', 0.22); }, 1, Math.sin(t / 1100 + k) * 0.05); });
      at(89.5, 30, function () { ctx.rotate(Math.PI / 4); rr(-2.7, -2.7, 5.4, 5.4, 0.2, soft2('#d6262b'), '#e8b64c', 0.25); ctx.rotate(-Math.PI / 4); txt('福', 0, 0.1, 3.6, '#ffd97a'); });
    }
    // calendar: three ticks for today's tasks
    var d = daily(); rr(32.3, 6.4, 10, 12, 0.6, '#0000001f'); rr(32, 6, 10, 12, 0.6, ['#ffffff', '#efece2']); rr(32, 6, 10, 3.4, 0.6, soft2('#e0503f')); rect(32, 8.4, 10, 1, '#cf4334'); [34.4, 39.6].forEach(function (x) { rr(x - 0.25, 5.1, 0.5, 1.9, 0.25, '#7d838d'); });
    txt(String(new Date().getDate()), 37, 11.6, 3.4, '#33363f', 'center', 800); [d.feed >= 2, d.study >= 2, d.play >= 1].forEach(function (ok, k) { el(34.4 + k * 2.6, 15.6, 0.9, 0.9, ok ? '#46a758' : '#dcdfe4'); if (ok) ln([34 + k * 2.6, 15.6, 34.3 + k * 2.6, 15.95, 34.85 + k * 2.6, 15.25], '#fff', 0.24); });
    // trophy shelf: one cup per achievement (up to five)
    plank(46, 21, 20, 1.3, '#a9794d'); [48, 63.4].forEach(function (x) { pa('M' + x + ' 22.3H' + (x + 0.6) + 'V24.4Q' + x + ' 24.4 ' + x + ' 22.3Z', '#7d5636', null, 0, 22, 25); });
    var n = Math.min(S.badges.length, 5);
    for (i = 0; i < n; i++) at(48.8 + i * 3.7, 21, function () { rr(-1, -1.1, 2, 1.1, 0.2, soft2('#6b4a33')); rr(-0.25, -2.2, 0.5, 1.2, 0, '#d9a53a'); el(-1.35, -4.4, 0.6, 0.8, null, '#e2ab3c', 0.28); el(1.35, -4.4, 0.6, 0.8, null, '#e2ab3c', 0.28); pa('M-1.35 -5.7H1.35C1.35 -3.4 0.8 -2.1 0 -2.1C-0.8 -2.1 -1.35 -3.4 -1.35 -5.7Z', ['#ffe07a', '#d8982a'], null, 0, -5.7, -2.1); rr(-0.95, -5.2, 0.4, 1.7, 0.2, '#ffffffaa'); });
    if (!n) { rr(52, 19.7, 8, 1.3, 0.2, '#ccd0d6'); txt('✦', 56, 18.2, 2, '#c3c8cf'); }
    if (S.furniture.includes('shelf')) {
      rr(70.4, 6.6, 22, 20, 0.6, '#0000001f'); box(70, 6, 22, 20, '#9a6c43', 0.6); rect(71.4, 7.4, 19.2, 8, ['#5b3d25', '#7a5434']); rect(71.4, 16.6, 19.2, 8, ['#5b3d25', '#7a5434']);
      var cols = ['#5f86ba', '#c9605a', '#6d9a6a', '#d9ae4a', '#8a78ba', '#4aa3a0', '#e08a5a', '#eee6d4'], bx = 72, k2 = 0;
      [[15.4, 0], [24.6, 3]].forEach(function (row) { bx = 72; for (i = 0; i < 8; i++) { var bw2 = 1.4 + (i * 7 + row[1]) % 3 * 0.35, bh = 5.4 + (i * 5 + row[1]) % 4 * 0.45, c = cols[(i + row[1]) % 8]; rr(bx, row[0] - bh, bw2, bh, 0.2, [shade(c, 0.15), shade(c, -0.12)]); rect(bx + 0.15, row[0] - bh + 1, bw2 - 0.3, 0.3, '#ffffff77'); rect(bx + 0.15, row[0] - 1.3, bw2 - 0.3, 0.2, '#ffffff55'); bx += bw2 + 0.12; } if (!row[1]) { rr(bx + 0.8, 13.2, 2.2, 2.2, 0.3, soft2('#d98a63')); el(bx + 1.9, 12, 1.5, 1.5, ['#7cc46e', '#3f8a4a']); } else at(bx + 1.8, 24.6, function () { el(0, -1.8, 1.7, 1.7, ['#8fd0f5', '#3f86c0']); el(-0.3, -2, 0.7, 0.5, '#7cc46e'); rr(-0.9, -0.35, 1.8, 0.35, 0.1, '#6b4a33'); }); });
    } else { rr(72.4, 8.4, 16, 14, 0.4, '#0000001f'); rr(72, 8, 16, 14, 0.4, '#2b3350'); rect(72.8, 8.8, 14.4, 12.4, ['#33468a', '#7a5fae']); el(80, 14, 4.6, 4.6, '#ffffff1c'); icon('drone', 75.5, 11.8); txt('FLY', 80, 19, 2, '#ffd0e4', 'center', 800); }
    if (S.devices.includes('light')) {
      if (lampOn) { al(0.3, function () { po([[52, 6], [59, 6], [78, FLOOR], [33, FLOOR]], ['#fff2b3', '#fff2b300']); }); glow(55.5, 6, 13, '#ffe9a0', 0.55); }
      ln([55.5, 0, 55.5, 2.6], '#5d616b', 0.3); pa('M53.6 2.6H57.4C59 3.4 60 4.8 60.2 6.2H50.8C51 4.8 52 3.4 53.6 2.6Z', lampOn ? ['#fff0c0', '#f4c65e'] : ['#e9e3cc', '#b9b196'], null, 0, 2.6, 6.2); el(55.5, 6.2, 1.5, 0.6, lampOn ? '#fffbe2' : '#dcd8c8');
    }
    if (S.devices.includes('heater')) {
      if (S.heater) glow(12, 38, 13, '#ff8a4a', 0.4); rr(4, 34, 16, 9, 0.8, S.heater ? ['#fff0e4', '#eab894'] : ['#ffffff', '#cfd2d6']); for (i = 0; i < 7; i++) rr(5.2 + i * 2.05, 35.2, 1.3, 6.4, 0.5, S.heater ? ['#ffcfa8', '#ee9a68'] : ['#e9ebee', '#c5c9cf']); el(18.8, 42, 0.3, 0.3, S.heater ? '#ff5a2a' : '#8a9099');
      if (S.heater) for (i = 0; i < 4; i++) { var hp0 = ((t / 1500) + i / 4) % 1; al(0.6 * Math.sin(hp0 * Math.PI), function () { pa('M' + (6.4 + i * 3.6) + ' 33.4c-0.8 -0.9 0.8 -1.6 0 -2.6', null, '#ffb27a', 0.3); }); }
    }
    if (S.devices.includes('screen')) { rr(32, 24, 10, 7, 0.7, soft2('#353940')); rr(32.7, 24.7, 8.6, 5.6, 0.3, ['#1f8574', '#125047']); txt(('0' + new Date().getHours()).slice(-2) + (frame % 8 < 5 ? ':' : ' ') + ('0' + new Date().getMinutes()).slice(-2), 37, 27, 2.6, '#d8fff5', 'center', 700); ln([33.8, 29.3, 40.2, 29.3], '#5fd0b8', 0.16); }
    if (S.devices.includes('air')) { rr(46, 27.6, 7.4, 5.6, 1, ['#ffffff', '#d3d8dc']); rr(46.8, 28.4, 5.8, 2.8, 0.4, S.clean >= 50 ? ['#7cc692', '#4f9c6c'] : ['#f0b75e', '#d28a2c']); txt(S.clean >= 50 ? '☺' : '☹', 49.7, 29.85, 2.2, '#fff'); for (i = 0; i < 5; i++) el(47.6 + i, 32.2, 0.16, 0.16, '#9aa3aa'); }
    if (S.furniture.includes('box')) { // storage boxes stacked in the corner
      ctx.save(); ctx.translate(92, 0); drop(61, 61.9, 5.6); [[56, 54, 10, 8], [57, 47, 8, 7]].forEach(function (q) { rr(q[0], q[1], q[2], q[3], 0.5, ['#f6f1e4', '#d9d0ba']); rr(q[0] - 0.3, q[1], q[2] + 0.6, 1.4, 0.4, soft2('#3f72c4')); rr(q[0] + q[2] / 2 - 1.7, q[1] + 3.2, 3.4, 1.2, 0.6, '#b8ad92'); }); at(60, 47, function () { rr(-1.6, -2.4, 3.2, 2.4, 0.3, soft2('#f0c63e')); ln([0, -2.4, 0, 0], '#c79a1e', 0.2); }); ctx.restore();
    }
    // the plant grows with the pet's age
    var stage = Math.min(3, Math.floor((Date.now() - S.born) / DAY / 2)), top = 53 - 1.5 - stage * 3.4, sw = Math.sin(t / 1100) * 0.35; drop(31.5, 62, 5);
    ctx.beginPath(); ctx.moveTo(31.5, 55); ctx.quadraticCurveTo(31.2, (55 + top) / 2, 31.5 + sw, top); done(null, '#4f8f47', 0.6);
    for (i = 0; i < 3 + stage * 2; i++) at(31.5 + sw * i / 6, 54 - i * (54 - top) / (3 + stage * 2), function () { if (i % 2) ctx.scale(-1, 1); pa('M0 0C0.8 -2.6 3.4 -3.8 5.4 -2.8C4.8 -0.8 2.2 0.8 0 0Z', ['#8ad07a', '#3f8a4a'], null, 0, -3.4, 0.4); pa('M0.2 -0.1C1.6 -1.4 3 -2.2 4.6 -2.5', null, '#ffffff44', 0.14); }, 0.95 - i * 0.05);
    if (stage === 3) at(31.5 + sw, top, function () { for (i = 0; i < 6; i++) { ctx.rotate(Math.PI / 3); el(0, -1.5, 0.9, 1.35, ['#ffc0d4', '#ff86ac']); } el(0, 0, 0.85, 0.85, '#ffd94a'); }); 
    pa('M27.6 55.6H35.4L34.4 61.2C34.3 61.7 34 62 33.4 62H29.6C29 62 28.7 61.7 28.6 61.2Z', ['#dc8560', '#a4532f'], null, 0, 55, 62); rr(26.9, 54.4, 9.2, 2, 0.6, ['#e99c74', '#c06a44']); rr(28.6, 57.4, 0.9, 3.4, 0.45, '#ffffff33');
    if (S.furniture.includes('hamster')) hamsterTank(t);
    // TV on a low cabinet
    drop(80, 62, 14); box(66, 48, 28, 13, '#9a6c43', 0.7); rr(65.5, 47.4, 29, 1.7, 0.5, soft2('#7d5636')); [67.4, 91.4].forEach(function (x) { rr(x, 60.6, 1.2, 1.6, 0.3, '#4a3322'); });
    [[67.6, 11.4], [80, 9.4]].forEach(function (q) { rr(q[0], 50.6, q[1], 8.6, 0.5, ['#b98658', '#98693f'], '#7a5333', 0.18); rr(q[0] + q[1] / 2 - 1.2, 52, 2.4, 0.5, 0.25, '#e8cf9e'); });
    rr(68.6, 32, 20, 13.8, 0.8, ['#33363f', '#15161b']); var gaming = acting('game') || (visitOn() && S.visit.kind === 'ps5');
    ctx.save(); ctx.beginPath(); ctx.rect(69.4, 32.8, 18.4, 11.8); ctx.clip();
    if (gaming) { rect(69, 32, 20, 13, ['#231a55', '#7a3f8f']); for (i = 0; i < 12; i++) el(69.4 + (i * 5.1) % 18.4, 33.4 + (i * 2.3) % 6, 0.14, 0.14, '#fff'); po([[69, 45], [73, 40], [77, 43], [81, 39.6], [88, 45]], '#3b2566'); rect(69, 43, 20, 2, '#2de2a6'); for (i = 0; i < 5; i++) { var gx = 88 - ((t / 90 + i * 6) % 24); rr(gx, 41.4, 1.6, 1.6, 0.3, ['#ff6a3d', '#57c7ff', '#ffd23f', '#8ef08e', '#ff8fb1'][i]); } var jump = Math.abs(Math.sin(t / 260)) * 3; el(73.6, 41.8 - jump, 1, 1, '#ffe14d'); el(73.9, 41.6 - jump, 0.2, 0.25, '#222'); }
    else if (S.plugOn && tvPic && tvPic.complete && tvPic.naturalWidth) { ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(tvPic, 69.4, 32.4, 18.4, 12.74); }
    else rect(69, 32, 20, 13, ['#3b4c5f', '#1c2632']);
    al(0.12, function () { po([[80, 32], [85, 32], [78, 45], [73, 45]], '#fff'); }); ctx.restore();
    if (gaming || S.plugOn) glow(78.6, 39, 14, gaming ? '#b27aff' : '#bfe0ff', 0.16);
    po([[77.6, 45.8], [79.6, 45.8], [80.2, 47.3], [77, 47.3]], '#22242b'); rr(75.4, 46.9, 6.4, 0.6, 0.3, '#22242b'); el(87.6, 45.2, 0.2, 0.2, gaming || S.plugOn ? '#57c7ff' : '#e0453a');
    pa('M89.8 47.4C89.4 44 89.5 40 90.1 37.4H92.7C93.3 40 93.4 44 93 47.4Z', ['#ffffff', '#d3d8df'], null, 0, 37, 47.4); rr(90.9, 38, 1, 9.2, 0.4, '#1f2229'); ln([90.7, 39, 90.7, 46.4], '#57b8ff', 0.16);
    if (S.devices.includes('echo')) { var play = acting('music'); if (play) for (i = 0; i < 2; i++) { var ep = ((t / 900) + i / 2) % 1; al(1 - ep, function () { el(67.4, 45.6, 2 + ep * 4, 1 + ep * 2.4, null, '#6fe0f5', 0.24); }); } rr(64.9, 44.3, 5, 3.2, 1.3, ['#555b66', '#23262d']); el(67.4, 44.6, 2.1, 0.55, null, play ? '#9ef0ff' : '#55cce5', 0.26); }
    if (S.devices.includes('plug')) { rr(89.6, 51.8, 3.6, 5, 0.6, ['#ffffff', '#d5d9dc'], '#b5bbc1', 0.12); el(91.4, 53.6, 0.45, 0.45, S.plugOn ? '#46c06f' : '#9aa0a6'); if (S.plugOn) glow(91.4, 53.6, 1.6, '#46e07f', 0.6); rr(90.5, 55, 1.8, 0.4, 0.2, '#a9afb6'); }
  }

  function wardrobe(dark) {
    var c = dark ? '#6d4f36' : '#a67549'; drop(15, 62, 12); box(3.6, 18, 22.8, 43.4, c, 0.7); rr(2.8, 17, 24.4, 2.2, 0.6, soft2(shade(c, -0.2))); rr(4, 60.4, 22, 1.6, 0.4, shade(c, -0.35));
    [5, 15.4].forEach(function (x, n) { rr(x, 21, 9.6, 38.4, 0.5, [shade(c, 0.14), shade(c, -0.03)], shade(c, -0.3), 0.18); [23, 42].forEach(function (y) { rr(x + 1.4, y, 6.8, y < 30 ? 16.6 : 15, 0.4, [shade(c, 0.02), shade(c, 0.12)], shade(c, -0.2), 0.16); }); rr(n ? 16.2 : 13.1, 38.6, 0.7, 4.2, 0.35, soft2('#ecca8c', 0.15)); });
  }
  function bedroom(t) {
    var dark = S.asleep || hourKind() === 'night', i;
    floorWall(dark ? '#232a48' : '#e0d8ee', dark ? '#2b3252' : '#cdc3e0', dark ? '#3a3242' : '#c39f7e', dark ? '#211f29' : '#8f7257'); boards(dark ? '#453a48' : '#c9a483');
    windowAt(40, 6, 22, 16, t, dark);
    [[36.8, 1], [59.4, -1]].forEach(function (q) { at(q[0], 4.6, function () { pa(q[1] > 0 ? 'M0 0H6C5.6 6 4.6 11 2.2 15.4C2 17.4 2.6 19 3 21H0Z' : 'M6 0H0C0.4 6 1.4 11 3.8 15.4C4 17.4 3.4 19 3 21H6Z', dark ? ['#4a5488', '#333b66'] : ['#c3b2e6', '#a08bcf'], null, 0, 0, 21); [1.4, 3].forEach(function (x) { ln([q[1] > 0 ? x : 6 - x, 0.4, q[1] > 0 ? x * 0.7 : 6 - x * 0.7, 14], '#ffffff22', 0.24); }); }); });
    rr(35.8, 3.9, 30.6, 0.9, 0.45, soft2('#8a6a4c')); el(35.8, 4.35, 0.8, 0.8, '#a9835d'); el(66.4, 4.35, 0.8, 0.8, '#a9835d');
    // a photo of the two of them
    rr(70.4, 9.4, 12, 10, 0.4, '#00000026'); rr(70, 9, 12, 10, 0.4, soft2('#8a5f3f')); rect(71, 10, 10, 8, ['#8fd0f5', '#d9f1fb']); pa('M71 15.4C74 14.2 78 15.8 81 14.6V18H71Z', '#7cc06a'); [[74.4, '#4a78c4', 0], [77.6, '#f2a0b8', 1]].forEach(function (q) { rr(q[0] - 1.2, 15.2, 2.4, 2.8, 0.9, q[1]); if (q[2]) el(q[0], 13.9, 1.3, 1.5, HAIR); el(q[0], 13.9, 0.95, 1.05, SKIN); pa('M' + (q[0] - 1) + ' 13.7C' + (q[0] - 1) + ' 12.3 ' + (q[0] + 1) + ' 12.3 ' + (q[0] + 1) + ' 13.7C' + (q[0] + 0.4) + ' 13.1 ' + (q[0] - 0.4) + ' 13.1 ' + (q[0] - 1) + ' 13.7Z', HAIR); });
    wardrobe(dark);
    // bedside table and phone
    drop(31.5, 62, 4); box(28, 50, 7, 11.6, dark ? '#6d4f36' : '#a67549', 0.5); rr(28.7, 52, 5.6, 3.8, 0.3, soft2(dark ? '#7d5c40' : '#bb8a5c')); el(31.5, 53.9, 0.4, 0.4, '#ecca8c'); rr(28.7, 56.6, 5.6, 3.8, 0.3, soft2(dark ? '#7d5c40' : '#bb8a5c')); el(31.5, 58.5, 0.4, 0.4, '#ecca8c'); rr(27.5, 49.3, 8, 1.2, 0.4, soft2(dark ? '#5a412c' : '#8a5f3c'));
    var news = phoneNews() && Math.floor(t / 400) % 2; if (news) glow(31.4, 47.8, 4, '#7fd0ff', 0.7); at(31.4, 49.2, function () { po([[-2.5, 0], [2.1, 0], [2.7, -1.3], [-1.9, -1.3]], '#1d1f24'); po([[-2, -0.2], [1.9, -0.2], [2.3, -1.1], [-1.6, -1.1]], news ? '#8fd8ff' : '#38414e'); });
    // bed
    drop(65, 62, 30); var wood = dark ? '#5d4430' : '#96683f'; rr(35.4, 42.6, 3.4, 19, 1.1, soft2(wood)); rr(90.8, 48.6, 3.4, 13, 1.1, soft2(wood)); box(37, 54.4, 55, 5.2, wood, 0.5); rr(38.4, 50, 52.8, 5, 1.2, dark ? ['#c5cbe2', '#9aa2c2'] : ['#ffffff', '#dfe3ee']);
    rr(39.4, 45.6, 12.6, 6, 2.4, dark ? ['#dfe4f5', '#aab2d2'] : ['#ffffff', '#d9deec']); pa('M41 49.4C44 50.4 48 50.4 50.6 49.4', null, '#b9c1d8', 0.2);
    if (!S.asleep) { duvet(54, 47.2, 37.4, 8.6, dark); }
  }
  function duvet(x, y, w, h, dark) {
    var a = dark ? ['#5a6cab', '#3b4980'] : ['#7f96d8', '#5468a6']; pa('M' + (x + 1.6) + ' ' + y + 'C' + (x + w * 0.3) + ' ' + (y - 0.9) + ' ' + (x + w * 0.7) + ' ' + (y + 0.5) + ' ' + (x + w - 1.6) + ' ' + y + 'Q' + (x + w) + ' ' + y + ' ' + (x + w) + ' ' + (y + 1.8) + 'V' + (y + h - 0.8) + 'Q' + (x + w * 0.75) + ' ' + (y + h + 0.9) + ' ' + (x + w * 0.5) + ' ' + (y + h) + 'Q' + (x + w * 0.25) + ' ' + (y + h - 0.7) + ' ' + x + ' ' + (y + h) + 'V' + (y + 1.8) + 'Q' + x + ' ' + y + ' ' + (x + 1.6) + ' ' + y + 'Z', a, null, 0, y, y + h);
    for (var i = 0; i < 9; i++) star5(x + 4.4 + i * (w - 7) / 8, y + 3.4 + (i % 2) * 2.4, 0.75, '#ffffff55'); rr(x, y + 0.1, w, 1.7, 0.8, '#ffffff33'); pa('M' + (x + 8) + ' ' + (y + 2) + 'C' + (x + 9) + ' ' + (y + 4) + ' ' + (x + 8) + ' ' + (y + 6) + ' ' + (x + 9) + ' ' + (y + h - 1), null, '#00000018', 0.3); pa('M' + (x + 24) + ' ' + (y + 2) + 'C' + (x + 23) + ' ' + (y + 4) + ' ' + (x + 25) + ' ' + (y + 6) + ' ' + (x + 24) + ' ' + (y + h - 1), null, '#00000018', 0.3);
  }
  function sleeper(t) { // tucked in, head on the pillow
    var hx = 37.4, hy = 36.6 + Math.sin(t / 1100) * 0.15, br = Math.sin(t / 1100) * 0.25;
    at(hx, hy, function () { headBack(S.outfit); rr(5, 12, 10, 6, 2.4, soft2(OUTFITS[S.outfit].pal.j)); head(S.outfit); }); closedEyes(hx, hy); mouth(hx, hy, 'flat');
    duvet(48, 47 - br, 43.4, 9 + br, true); at(hx, hy, function () { el(13.4, 12.6, 1.4, 1, [SKIN, SKIN2]); });
    for (var n = 0; n < 3; n++) { var p = ((t / 2600) + n / 3) % 1; al(Math.sin(p * Math.PI), function () { at(hx + 15 + p * 9 + Math.sin(p * 7) * 1.2, hy + 1 - p * 24, function () { icon('z', 0, 0); }, 0.7 + p * 0.6); }); }
  }

  function kitchen(t) {
    var frame = Math.floor(t / 125), i, cooking = acting('eat');
    floorWall('#f4ecd9', '#ddd0b4', '#b59b7f', '#7f6a52'); if (plainFloor()) wideFloor('tiles', { pat: 'tiles', c: '#ddd' });
    for (i = 0; i < 48; i++) { var tx1 = (i % 12) * 6 + (Math.floor(i / 12) % 2 ? -3 : 0); if (tx1 < 72) rr(tx1 + 0.12, 30 + Math.floor(i / 12) * 3.6 + 0.12, 5.76, 3.36, 0.3, ['#ffffff', shade('#e6eef0', -(i * 7 % 3) * 0.02)], '#d3dcdd', 0.1); }
    // wall cupboard
    rr(4.4, 6.6, 30, 14.4, 0.6, '#0000001c'); box(4, 6, 30, 14, '#cfa673', 0.6); [5, 19.4].forEach(function (x, n) { rr(x, 7, 13.6, 12, 0.4, ['#e8c698', '#d3aa78'], '#b58a58', 0.16); rr(x + 1.5, 8.5, 10.6, 9, 0.3, ['#dcb685', '#e6c293'], '#c39a68', 0.14); rr(n ? 20.2 : 17.2, 12, 0.6, 2.8, 0.3, '#8d939c'); });
    // first-aid box
    rr(40.3, 9.4, 12, 10, 1, '#0000001c'); rr(40, 9, 12, 10, 1, ['#ffffff', '#e4e7ea'], '#c9ced4', 0.16); rr(44.6, 8, 2.8, 1.3, 0.5, null, '#aeb4bc', 0.35); rr(45, 11, 2, 6, 0.3, soft2('#e0453a')); rr(43, 13, 6, 2, 0.3, soft2('#e0453a'));
    // clock with real hands
    el(62.8, 13, 5, 5, '#0000001c'); el(62.5, 12.5, 5, 5, soft2('#5d6570')); el(62.5, 12.5, 4.3, 4.3, ['#ffffff', '#eceff2']); for (i = 0; i < 12; i++) { var an = i * Math.PI / 6; ln([62.5 + Math.sin(an) * 3.4, 12.5 - Math.cos(an) * 3.4, 62.5 + Math.sin(an) * (i % 3 ? 3.7 : 3), 12.5 - Math.cos(an) * (i % 3 ? 3.7 : 3)], '#4a4e57', i % 3 ? 0.14 : 0.26); }
    var now = new Date(), mi = now.getMinutes() / 60 * Math.PI * 2, hr = (now.getHours() % 12 + now.getMinutes() / 60) / 12 * Math.PI * 2, se = now.getSeconds() / 60 * Math.PI * 2;
    ln([62.5, 12.5, 62.5 + Math.sin(hr) * 2, 12.5 - Math.cos(hr) * 2], '#22242b', 0.42); ln([62.5, 12.5, 62.5 + Math.sin(mi) * 3, 12.5 - Math.cos(mi) * 3], '#22242b', 0.3); ln([62.5 - Math.sin(se) * 0.8, 12.5 + Math.cos(se) * 0.8, 62.5 + Math.sin(se) * 3.2, 12.5 - Math.cos(se) * 3.2], '#e0453a', 0.14); el(62.5, 12.5, 0.35, 0.35, '#e0453a');
    // counter
    drop(27, 62, 25); box(4, 46.4, 46, 14, '#b58c61', 0.5); rr(5, 60, 44, 2, 0.2, '#4a3a2c'); for (i = 0; i < 4; i++) { rr(5.2 + i * 11.1, 48, 10.4, 11.4, 0.4, ['#cfa678', '#b78b5e'], '#96704a', 0.16); rr(8.8 + i * 11.1, 49.2, 3.2, 0.5, 0.25, '#e4e7ea'); }
    if (S.furniture.includes('dishwasher')) { rr(27.4, 47.6, 10.4, 12, 0.4, ['#f1f3f5', '#c6cbd1'], '#a3a9b1', 0.16); rr(27.4, 47.6, 10.4, 2, 0.4, '#8a9099'); rr(29.4, 50.6, 6.4, 0.6, 0.3, '#8a9099'); el(36.4, 48.6, 0.35, 0.35, '#4ef08a'); }
    rr(3, 44, 48, 2.8, 0.5, ['#f3f1ec', '#c9c5bc']); rr(3, 44, 48, 0.35, 0.17, '#ffffff');
    // hob and pan
    rr(6, 43.3, 15, 0.9, 0.3, '#23252b'); if (cooking) for (i = 0; i < 5; i++) { var fh = 1 + Math.abs(Math.sin(t / 70 + i * 2)) * 0.9; pa('M' + (8.6 + i * 2.2) + ' 43.4q-0.7 -' + (fh * 0.6).toFixed(1) + ' 0 -' + fh.toFixed(1) + 'q0.7 ' + (fh * 0.4).toFixed(1) + ' 0 ' + fh.toFixed(1) + 'Z', '#4fa8ff'); }
    rr(7, 36.6, 13, 6, 1.2, ['#d9dee4', '#8a929d']); rr(8, 37.8, 1, 3.8, 0.5, '#ffffff88'); rr(5, 38, 2.2, 0.9, 0.4, '#3a3d46'); rr(19.8, 38, 2.2, 0.9, 0.4, '#3a3d46');
    at(13.5, 36.6 - (cooking ? Math.abs(Math.sin(t / 110)) * 0.6 : 0), function () { pa('M-6.8 0C-6.4 -1.8 6.4 -1.8 6.8 0Z', ['#eef1f4', '#a7afb9'], null, 0, -1.5, 0); el(0, -1.7, 0.9, 0.6, '#3a3d46'); }); if (cooking) steam(10.4, 34, t, 4, 9);
    // sink, tap, dishes
    rr(23, 43.8, 13.4, 1.2, 0.5, ['#8f98a3', '#c5ccd4']); pa('M27.6 44V38.6C27.6 36.4 32 36.2 32.2 38.8V39.8', null, '#7f8893', 1); pa('M27.4 43.8V38.6C27.4 36.7 31.4 36.4 32 38.2', null, '#ffffff99', 0.24); rr(25.4, 42.4, 1.2, 1.4, 0.4, '#a7afb9');
    for (i = 0; i < Math.min(S.dishes, 5); i++) icon('dish', 25.7 + (i % 2) * 0.7, 41.9 - i * 1.7);
    if (S.dishes >= 2) for (i = 0; i < S.dishes - 1; i++) { var fx = 29 + 6 * Math.sin(t / 300 + i * 2), fy = 36 - S.dishes * 1.8 + 3 * Math.cos(t / 210 + i); el(fx, fy, 0.38, 0.3, '#26262c'); al(0.5, function () { el(fx - 0.3, fy - 0.35, 0.35, 0.2, '#c3ccd6'); el(fx + 0.3, fy - 0.35, 0.35, 0.2, '#c3ccd6'); }); }
    if (acting('clean')) { for (i = 0; i < 10; i++) { var bp = ((t / 1300) + i / 10) % 1; al(1 - bp, function () { el(24 + (i * 3.7) % 12, 43 - bp * 11, 0.5 + (i % 3) * 0.35, 0.5 + (i % 3) * 0.35, '#e8f8ff88', '#ffffff', 0.12); }); } for (i = 0; i < 3; i++) icon('spark', 21 + ((i * 7 + frame / 2) % 14), 29 + ((i * 5 + frame) % 10)); }
    // kettle
    pa('M47.2 38.6C50 38 50 43 47 42.6', null, '#2b2d34', 0.75); pa('M40 38.4L38.2 37.4L39.6 41', '#c23a30'); pa('M39.4 43.9L40.4 38.2C40.8 36.4 46.6 36.4 47 38.2L48 43.9Z', ['#f2604f', '#b3281f'], null, 0, 36.4, 44); rr(41, 38.4, 0.8, 4.4, 0.4, '#ffffff66'); rr(40.6, 36.5, 6.2, 1, 0.5, '#2b2d34'); el(43.7, 36.1, 0.8, 0.6, '#2b2d34'); if (acting('eat') && act.data.icon === 'tea') steam(38, 36, t, 2, 6);
    if (holiday() === 'cny' || S.pantry.dumpling > 0) { el(26, 43.6, 6.4, 0.8, ['#ffffff', '#d9d5ca']); for (i = 0; i < 5; i++) pa('M' + (21.4 + i * 1.9) + ' 43.2C' + (21.2 + i * 1.9) + ' 41.4 ' + (23.8 + i * 1.9) + ' 41.4 ' + (23.6 + i * 1.9) + ' 43.2Z', ['#fffaf0', '#e5d9bf'], '#cbbd9e', 0.12, 41.4, 43.2); }
    // fridge, with a magnet for every road trip
    drop(84, 62, 11); rr(74, 14, 20, 47.4, 1.2, ['#f7f9fb', '#cbd1d8', 1]); rr(74, 14, 20, 16.4, 1.2, ['#ffffff', '#d5dae0', 1]); rect(74.2, 30.3, 19.6, 0.5, '#8f98a3'); rr(75.4, 60.8, 2, 1.2, 0.2, '#3a3d46'); rr(90.6, 60.8, 2, 1.2, 0.2, '#3a3d46'); rr(75.7, 19, 0.9, 8, 0.45, ['#aab2bc', '#79828e']); rr(75.7, 34, 0.9, 12, 0.45, ['#aab2bc', '#79828e']); rr(91.4, 15.4, 0.7, 44, 0.3, '#ffffff88');
    S.visits.slice(0, 8).forEach(function (v, k) { at(80.3 + (k % 4) * 3.2, 18.4 + Math.floor(k / 4) * 3.8, function () { rr(-1.2, -1.2, 2.4, 2.4, 0.4, '#ffffff'); rr(-0.95, -0.95, 1.9, 1.9, 0.25, soft2(['#ff6fae', '#57b7ff', '#ffc53f', '#6fce74'][k % 4], 0.15)); pa('M-0.9 0.6L-0.2 -0.3L0.3 0.3L0.6 0L0.9 0.6V0.95H-0.9Z', '#ffffffaa'); }, 1, ((k * 37) % 7 - 3) * 0.05); });
    // Costco haul on top of the fridge
    if (S.pantry.soy > 0) { for (i = 0; i < Math.min(3, Math.ceil(S.pantry.soy / 2)); i++) rr(76.4 + i * 2.4, 4.6, 1.8, 3.6, 0.3, ['#ffffff', '#dfe3d5'], '#b9c2a5', 0.1); rr(75, 7, 9, 7, 0.4, ['#f4e3c2', '#d8bd8d']); rr(75, 9, 9, 2.4, 0, soft2('#4fa35a')); txt('SOY', 79.5, 10.3, 1.8, '#fff', 'center', 800); }
    if (S.pantry.cake > 0) { rr(85, 9, 8, 5, 0.4, ['#ffffff', '#e4e5ea'], '#ccd0d8', 0.12); rr(88.4, 9, 1.2, 5, 0, '#e85b6c'); rr(85, 11, 8, 1, 0, '#e85b6c'); pa('M89 9C87 6.8 86.4 8.4 89 9C91.6 8.4 91 6.8 89 9Z', null, '#e0344f', 0.45); }
  }

  function lab(t) {
    var frame = Math.floor(t / 125), i;
    floorWall('#d3dde7', '#bccad6', '#8a7f78', '#4f5964'); boards('#9a8677');
    // whiteboard: one bar per project
    rr(4.4, 6.6, 30, 19, 0.7, '#0000001f'); rr(4, 6, 30, 19, 0.7, ['#c3c9d1', '#969eaa']); rr(4.9, 6.9, 28.2, 16.6, 0.3, ['#ffffff', '#eef1f5']); rr(6, 23.7, 26, 0.9, 0.3, '#7d8590'); rr(9, 23.2, 3, 0.6, 0.3, '#2f6fd0'); rr(13, 23.2, 3, 0.6, 0.3, '#e0453a'); rr(27, 22.9, 3, 1, 0.2, '#3a3d46');
    PROJECTS.forEach(function (p, k) { var v = S.projects[p.id] || 0, y = 9 + k * 3.4, c = ['#ff6fae', '#4fb4f2', '#5fcf78', '#ffb14a'][k]; rr(7, y, 14, 1.7, 0.85, '#dfe4eb'); if (v) rr(7, y, Math.max(1.7, 14 * v / 100), 1.7, 0.85, soft2(c)); if (S.project === p.id) { el(23, y + 0.85, 0.9, 0.9, '#e0453a'); el(23, y + 0.85, 0.35, 0.35, '#fff'); } });
    ln([25.4, 9, 25.4, 15.4, 32, 15.4], '#5d6570', 0.2); pa('M25.8 14.8C27 14 27.6 10.4 28.8 11.6C29.8 12.6 30.4 10 31.8 9.4', null, '#2f6fd0', 0.3); txt('E=½mv²', 28.8, 18, 1.9, '#4a6fa5', 'center', 600); pa('M25.6 20.6c1 -0.6 1.8 0.6 2.8 0s1.8 -0.6 3 0', null, '#e0453a', 0.24);
    // gadget shelf
    rr(36.2, 0.4, 27.6, 27.6, 0.4, '#ffffff33'); for (i = 0; i < 4; i++) plank(36.6, 6 + i * 7, 26.8, 0.9, '#a9794d');
    SHELF.forEach(function (id, n) { var gx = 38 + (n % 5) * 5.05, gy = 1.8 + Math.floor(n / 5) * 7; if (S.collections.includes(id)) at(gx, gy, MINI[id], 1.05); else rr(gx + 0.4, gy + 3.4, 3.2, 0.7, 0.3, '#00000012'); });
    // drone on its charging dock
    plank(65.4, 19.4, 13.4, 1.3, '#6a7380'); el(72, 20.05, 0.35, 0.35, frame % 8 < 4 ? '#4ef08a' : '#2a6a50'); if (!acting('drone')) at(0, 0, function () { icon('drone', 67.6, 15, 1, 0); });
    // desk
    drop(52, 62, 19); [35.4, 66.4].forEach(function (x) { rr(x, 46, 2.2, 15.8, 0.4, ['#5d646f', '#363b44']); }); box(33.4, 44, 37.2, 2.6, '#b07f50', 0.6); rr(57, 46.6, 9, 4.4, 0.4, soft2('#97693f')); rr(60, 48.4, 3, 0.5, 0.25, '#e8cf9e');
    if (S.furniture.includes('desklamp')) { if (hourKind() !== 'day') { glow(39.6, 38, 8, '#ffe39a', 0.75); al(0.25, function () { po([[38, 37], [41.6, 36.4], [46, 44], [35, 44]], '#ffefb8'); }); } rr(35.4, 43.2, 4.2, 0.9, 0.4, '#3a3d46'); ln([37, 43.2, 36, 38.6, 38.8, 35.2], '#4a4e58', 0.45); pa('M38 34L41.8 35.6L41.2 37.6L37.2 36.2Z', ['#f2604f', '#b3281f'], null, 0, 34, 37.6); }
    // monitor, keyboard, mug
    var study = acting('study'); if (study) glow(52, 35, 15, '#5fe0c0', 0.25); po([[50.8, 40.4], [53.2, 40.4], [53.8, 43.8], [50.2, 43.8]], '#3a3d46'); rr(48, 43.3, 8, 0.8, 0.4, '#3a3d46'); rr(41.4, 27.8, 21.2, 13.4, 0.8, ['#3a3d46', '#1d1f25']);
    if (study) { rect(42.2, 28.6, 19.6, 11.2, ['#0f332d', '#081c1a']); for (i = 0; i < 7; i++) { var ind = (i * 5) % 3; rr(43.4 + ind * 1.2, 29.6 + i * 1.4, 2.4 + ((Math.floor(t / 260) + i * 3) % 9) * 0.7, 0.55, 0.27, ['#4ef0b0', '#7fd8ff', '#ffc46b', '#ff6fae'][i % 4]); } rr(53.4, 29.6, 7.4, 5.4, 0.3, '#12443b'); ctx.beginPath(); for (i = 0; i < 24; i++) ctx.lineTo(53.8 + i * 0.28, 32.4 + Math.sin(i / 2.4 + t / 200) * 1.7); done(null, '#ffe14d', 0.2); }
    else { rect(42.2, 28.6, 19.6, 11.2, ['#6fb7e6', '#7d6fc4']); pa('M42.2 39.8V37C46 34.4 49 36.8 52 35.2C55.6 33.4 58.6 35.8 61.8 34V39.8Z', '#ffffff30'); rr(44, 30, 9.4, 6.6, 0.4, '#ffffffee'); rr(44, 30, 9.4, 1.2, 0.4, '#e3e8ee'); [0, 1, 2].forEach(function (k) { el(44.8 + k * 0.7, 30.6, 0.22, 0.22, ['#ff6a5a', '#ffc53f', '#5fcf78'][k]); }); [32.2, 33.4, 34.6].forEach(function (y, k) { rr(45, y, [7, 5.4, 6.2][k], 0.45, 0.2, '#b9c3cf'); }); if (S.mail) { rr(56, 30.4, 4.6, 3.2, 0.4, '#fff'); ln([56.3, 30.8, 58.3, 32.3, 60.3, 30.8], '#8a96a5', 0.2); el(60.6, 30.4, 0.9, 0.9, '#e0453a'); } }
    rr(47, 43.1, 9.6, 1, 0.3, ['#e9ecf0', '#b9c0c9']); rr(42.6, 41.4, 2.2, 2.6, 0.4, soft2('#ffb347')); el(45, 42.6, 0.6, 0.7, null, '#e08f1f', 0.35);
    // paper tray: the stack grows with research
    rr(62.4, 42.6, 8, 1.4, 0.4, ['#a9b1bb', '#767f8b']); for (i = 0; i < Math.ceil(S.research / 20); i++) rr(63 + (i % 2) * 0.3, 41.9 - i * 0.75, 6.6, 0.7, 0.1, i % 2 ? '#f1ece0' : '#ffffff', '#cfd3da', 0.08); if (S.reviewAt) { rr(64, 34, 5, 3.4, 0.3, soft2('#ffc46b')); ln([64.2, 34.3, 66.5, 36, 68.8, 34.3], '#b87a1c', 0.2); }
    // 3D printer on a cabinet
    drop(85, 62, 10.5); box(76, 48, 18, 13.6, '#6d7683', 0.6); [49.6, 55.4].forEach(function (y) { rr(77.2, y, 15.6, 5, 0.4, soft2('#808a98')); rr(83.4, y + 1, 3.2, 0.6, 0.3, '#d3d9e0'); });
    rr(77, 30, 16, 18, 0.9, ['#4b4f59', '#26282e']); rr(78.6, 31.8, 12.8, 13.2, 0.4, ['#dbe8ee', '#aebdc7']); rr(78.6, 33.2, 12.8, 0.5, 0.2, '#8a929d'); rr(79.6, 43.4, 10.8, 0.9, 0.3, '#4a4e58'); rr(79, 45.8, 5, 1.2, 0.3, '#7fd8ff'); el(90.6, 46.4, 0.6, 0.6, '#ff9a3c');
    var hx = 85, ph = 0; if (acting('print')) { ph = Math.min(1, (t - act.t0) / act.dur) * 8; hx = 85 + Math.sin(t / 130) * 3.4; ctx.save(); ctx.beginPath(); ctx.rect(78, 43.4 - ph, 14, ph); ctx.clip(); pa('M81.6 43.4H88.4L87.6 41.6C89 40 89 38.6 87.6 37.6L85 35.4L82.4 37.6C81 38.6 81 40 82.4 41.6Z', soft2(FILS[S.filCol][0], 0.16), null, 0, 35, 43.4); for (i = 0; i < 16; i++) ln([80, 43.2 - i * 0.5, 90, 43.2 - i * 0.5], '#00000014', 0.12); ctx.restore(); }
    rr(hx - 1.2, 32.6 + 0.4, 2.4, 2, 0.3, '#3a3d46'); po([[hx - 0.5, 35], [hx + 0.5, 35], [hx, 35.9]], '#e8b64c'); al(0.25, function () { po([[86, 31.8], [89, 31.8], [83, 45], [80, 45]], '#fff'); });
    el(89.4, 28, 2.4, 2.4, null, '#ff8a3d', 1); el(89.4, 28, 1.1, 1.1, null, '#5d6570', 0.4);
  }

  function garage(t) {
    var frame = Math.floor(t / 125), i;
    floorWall('#c3c6cd', '#a9adb5', '#7f838c', '#565a62'); stone('#7f838c');
    // roller door
    rr(2, 3, 44, 35.6, 0.6, ['#767e8a', '#5a626e']); for (i = 0; i < 8; i++) rr(3.4, 4.6 + i * 4.2, 41.2, 3.9, 0.3, ['#c3cad3', '#8f98a4']); rr(21, 34.8, 6, 1, 0.5, '#4a5059'); for (i = 0; i < 4; i++) rr(6 + i * 10, 9.6, 7, 2.6, 0.3, hourKind() === 'day' ? ['#d5ecf8', '#a9cfe6'] : ['#33406a', '#1f2a4d']);
    // postcards on a corkboard
    rr(49.3, 7.5, 14, 12, 0.4, '#0000001f'); rr(49, 7, 14, 12, 0.4, ['#d9b27a', '#c0935a'], '#7d5636', 0.5); S.visits.slice(0, 6).forEach(function (v, k) { at(52 + (k % 3) * 4, 10.6 + Math.floor(k / 3) * 4.8, function () { rr(-1.7, -1.6, 3.4, 3.2, 0.1, '#fff'); rect(-1.4, -1.3, 2.8, 2.2, ['#8fd0f5', '#d9f0fb']); pa('M-1.4 0.9V0.1L-0.5 -0.6L0.3 0.2L0.8 -0.2L1.4 0.3V0.9Z', ['#4f8f5a', '#c98a4a', '#2f86c4', '#e0803a', '#7d7d76', '#c9433b'][k]); el(0, -1.6, 0.32, 0.32, '#e0453a'); }, 1, ((k * 31) % 5 - 2) * 0.06); });
    pegs(66, 8, 28, 25, '#e2d3ac'); wrench(70, 12); hammer(76.4, 12); at(81, 11, function () { rr(-0.8, 0, 1.6, 4.4, 0.6, ['#ffb14a', '#d97a1c']); rr(-0.25, 4.4, 0.5, 5.6, 0.1, '#a7afb9'); });
    // the camera on its strap
    pa('M85 15.6C85 10 91.6 10 91.6 15.6', null, '#2b2d34', 0.45); el(88.3, 11, 0.35, 0.35, '#8a9099'); at(83.9, 15, function () { icon('camera', 0, 0); }, 1.32);
    // bench with toolbox
    drop(79, 62, 15.5); [65, 90.6].forEach(function (x) { rr(x, 44, 2.4, 17.8, 0.4, soft2('#7d5636')); }); box(63.6, 42, 30.8, 2.8, '#b07f50', 0.5); rr(72, 33.6, 4, 2.6, 0.9, null, '#8f2a22', 0.7); rr(68, 36, 12, 6, 0.7, ['#f2604f', '#b3281f']); rr(68, 38, 12, 0.5, 0, '#8f2a22'); rr(73, 37.4, 2, 1.7, 0.3, '#ffd98a'); rr(82.6, 38.4, 3, 3.6, 0.4, ['#5f9fd8', '#2f6aa8']); rr(83, 37.4, 2.2, 1.2, 0.3, '#2b2d34'); rr(87.4, 39.4, 4, 2.6, 0.5, soft2('#c9ccd2'));
    if (S.serviceKm >= 800 && frame % 8 < 4) { glow(82.4, 35.8, 3, '#ffd23f', 0.8); at(80.6, 34.2, function () { po([[1.6, 0], [3.4, 3], [-0.2, 3]], '#ffd23f', '#b8860b', 0.2); ln([1.6, 1, 1.6, 2], '#5a3d00', 0.3); el(1.6, 2.5, 0.16, 0.16, '#5a3d00'); }); }
    // fuel can and bucket
    drop(73, 62, 3.8); rr(71.4, 51, 3.4, 1.7, 0.6, null, '#b3281f', 0.7); pa('M69.8 54L71.4 52.6H75.4C76 52.6 76.2 53 76.2 53.6V61C76.2 61.7 75.9 62 75.2 62H70.8C70.1 62 69.8 61.7 69.8 61Z', ['#f2604f', '#b3281f'], null, 0, 52, 62); ln([71.2, 55.4, 74.8, 60], '#8f2a22', 0.35); ln([74.8, 55.4, 71.2, 60], '#8f2a22', 0.35); rr(69.4, 51.8, 1.8, 1.4, 0.3, '#2b2d34');
    drop(83.5, 62, 4.4); pa('M80 55.6H87L86.2 61.2C86.1 61.8 85.8 62 85.3 62H81.7C81.2 62 80.9 61.8 80.8 61.2Z', ['#6fa8e2', '#3a6cae'], null, 0, 55, 62); el(83.5, 55.6, 3.7, 0.8, '#8fc4f0'); [[81.6, 55], [83, 54.5], [84.6, 54.9], [85.6, 55.2]].forEach(function (q) { el(q[0], q[1], 0.9, 0.7, '#ffffffdd'); }); at(83.6, 53.8, function () { rr(-1.6, -0.8, 3.4, 1.7, 0.5, ['#ffe07a', '#e8b02a']); el(-0.6, 0, 0.2, 0.15, '#c98a1c'); el(0.7, 0.3, 0.2, 0.15, '#c98a1c'); }, 1, -0.2); pa('M80.2 55.6C80.6 51.4 86.4 51.4 86.8 55.6', null, '#a9b1bb', 0.22);
    if (!acting('drive')) { (S.car === 'audi' ? audi : jazz)(4, 46, S.carClean < 50); if (weather() === 'snow' && S.defrostDay !== dayKey()) { pa('M10 47.2C10.6 45.6 12 45 14 45H23C26 45 27.4 46 28.6 47.4C24 46.6 14 46.6 10 47.2Z', '#ffffff'); pa('M27 51.6C30 51 34 51.4 38 52.8C34 52.6 30 52.6 27 52.6Z', '#ffffff'); al(0.6, function () { pa('M8.6 52.4L11 48H20V52.4Z', '#eaf5fb'); pa('M20.4 48H24.6L31 52.4H20.4Z', '#eaf5fb'); }); } }
  }

  function shopGown(id, x, y, plain) { var p = OUTFITS[id].pal, c = p.j; at(x, y, function () { pa('M0 0C0 -0.9 0.9 -0.9 0.7 -0.1', null, '#6d7683', 0.16); ln([-1.5, 1, 0, 0.1, 1.5, 1], '#8a6a4c', 0.24); pa('M-0.7 0.7L-1.9 1.4L-2 7.4L-1.3 7.5V12H1.3V7.5L2 7.4L1.9 1.4L0.7 0.7C0.4 1.2 -0.4 1.2 -0.7 0.7Z', [shade(c, 0.16), shade(c, -0.14)], shade(c, -0.35), 0.1, 0.6, 12); ln([0, 1.4, 0, 11.6], p.w, 0.3); if (id === 6) pa('M-1 5H1L1.3 11.6H-1.3Z', '#f5f1ea'); if (id === 7) { rect(-1.3, 4, 2.6, 0.8, '#f1ecd8'); rect(-1.3, 8, 2.6, 0.8, '#3f7a55'); } if (id === 10) [4, 6.4, 8.8].forEach(function (yy) { ln([-1.3, yy, 1.3, yy], '#8e2226', 0.18); }); if (id === 4) { star5(-0.6, 4, 0.45, '#f9e08a'); star5(0.7, 7, 0.45, '#f9e08a'); star5(-0.5, 9.8, 0.45, '#f9e08a'); } if (S.owned.includes(id)) { el(0, 13.1, 0.85, 0.85, '#46a758'); ln([-0.4, 13.1, -0.1, 13.45, 0.45, 12.75], '#fff', 0.22); } }); }
  function shop(t) {
    var frame = Math.floor(t / 125), i;
    floorWall('#fce4ee', '#f3cbdc', '#f3dfe7', '#d9b3c3'); wideFloor('tiles', { pat: 'tiles', c: '#fff' }, '#ffb8d4');
    // awning
    for (i = -3; i < 23; i++) { var ac = i % 2 ? ['#ff5fa3', '#e02a7c'] : ['#ffffff', '#f7dfea']; rect(i * 8, 0, 8.05, 5, ac); ctx.beginPath(); ctx.arc(i * 8 + 4, 5, 4, 0, Math.PI); done(i % 2 ? '#e02a7c' : '#f7dfea', null, 0, i * 8, 5, 8, 4); } rect(-18, 0, 202, 1.2, '#ffffff33'); al(0.12, function () { rect(-18, 9, 202, 3, ['#6b1b40', '#6b1b4000']); });
    // clothes rack
    drop(16, 62, 13); [5.2, 26.2].forEach(function (x) { rr(x, 18, 0.8, 43.6, 0.4, ['#dfe3e8', '#8a929d', 1]); rr(x - 1.6, 61, 4, 0.9, 0.4, '#6d7683'); }); [18, 37].forEach(function (y) { rr(3.8, y, 24.6, 0.9, 0.45, ['#e9ecf0', '#8a929d']); });
    [3, 4, 5, 6, 7, 9, 10, 11, 12, 13].forEach(function (id, k) { shopGown(id, 8 + (k % 5) * 4, k < 5 ? 19.3 : 38.3); });
    // smart home shelf
    rr(32, 9.6, 24, 3, 0.8, soft2('#ffc93a', 0.12)); txt('SMART HOME', 44, 11.2, 2, '#7a4a06', 'center', 800); plank(32, 19, 24, 1.3, '#c48f5e');
    DEVICES.forEach(function (d, k) { var x = 32.7 + k * 3.35; if (S.devices.includes(d[0])) { rr(x, 18.1, 2.6, 0.8, 0.3, '#ffffffaa'); return; } at(x, 14.4, function () { rr(0, 0, 2.7, 4.6, 0.3, ['#ffffff', '#e4e7ec'], '#c3c8d0', 0.1); rr(0, 3.2, 2.7, 1.4, 0.2, { ha: '#3fa9f5', light: '#f7c64f', heater: '#ee9a68', echo: '#4a505c', screen: '#4fae9c', air: '#7cc692', plug: '#8a78ba' }[d[0]]); el(1.35, 1.7, 0.85, 0.85, { ha: '#3fa9f5', light: '#ffd94a', heater: '#ff8a4a', echo: '#33363f', screen: '#2f7d78', air: '#cfd6da', plug: '#b9b0dc' }[d[0]]); el(1.1, 1.45, 0.25, 0.25, '#ffffffaa'); }); });
    // furniture shelf
    plank(59.4, 19, 19, 1.3, '#c48f5e');
    if (!S.furniture.includes('shelf')) at(60.6, 11, function () { box(0, 0, 5, 8, '#a9794d', 0.3); [0.6, 3.1, 5.6].forEach(function (y, k) { rect(0.6, y, 3.8, 1.9, '#5b3d25'); for (i = 0; i < 4; i++) rr(0.8 + i * 0.85, y + 0.35, 0.65, 1.55, 0.1, ['#5f86ba', '#c9605a', '#d9ae4a', '#6d9a6a'][(i + k) % 4]); }); });
    if (!S.furniture.includes('rug')) { el(69.4, 16.6, 2.4, 2.4, ['#8a8dc4', '#666aa6']); el(69.4, 16.6, 1.6, 1.6, null, '#d5d8f2', 0.3); el(69.4, 16.6, 0.7, 0.7, null, '#d5d8f2', 0.3); }
    if (!S.furniture.includes('hamster')) at(75.2, 16.6, function () { rr(-2.4, -3.4, 4.8, 5.8, 0.6, '#ffffffbb', '#c58b53', 0.24); el(0, 0.6, 1.7, 1.5, ['#e9ba84', '#c98a50']); el(-1, -0.7, 0.5, 0.5, '#c98a50'); el(1, -0.7, 0.5, 0.5, '#c98a50'); el(0, 1.1, 1, 0.7, '#fff3e0'); el(-0.55, 0.3, 0.2, 0.24, '#201818'); el(0.55, 0.3, 0.2, 0.24, '#201818'); el(0, 0.75, 0.18, 0.13, '#e58a86'); });
    // gadget counter with today's stock
    drop(67, 62, 12); box(56, 42, 22, 19.6, '#c48f5e', 0.6); [57.6, 67.4].forEach(function (x) { rr(x, 53, 9, 6.6, 0.4, ['#d9a876', '#bd8856'], '#9a6c43', 0.14); }); rr(56.8, 42.6, 20.4, 9.2, 0.5, ['#eaf7ff', '#b9dcee'], '#ffffff', 0.3); rr(55.4, 41.4, 23.2, 1.3, 0.5, ['#ffffff', '#dde3e9']);
    stock().forEach(function (id, k) { if (S.collections.includes(id)) return; el(60 + k * 5, 50.6, 2, 0.4, '#5f8fb033'); if (MINI[id]) at(58.1 + k * 5, 46.2, MINI[id], 1); else if (id === 'ps5') { rr(59, 45.6, 2, 5, 0.6, '#fff', '#c3c8d0', 0.12); rr(59.7, 45.8, 0.6, 4.6, 0.2, '#22242b'); } else rr(58.3 + k * 5, 46.4, 3.6, 4, 0.4, soft2(GADGET_COL[id] || '#888888')); }); al(0.4, function () { po([[61, 42.8], [64, 42.8], [59, 51.6], [57, 51.6], [57, 50]], '#fff'); });
    // arcade cabinet
    drop(87, 62, 8); pa('M80.4 17.6H93.6V34L94.6 38.6V61C94.6 61.6 94.2 62 93.6 62H80.4C79.8 62 79.4 61.6 79.4 61V38.6L80.4 34Z', ['#9a5bff', '#5a1fc0'], null, 0, 17, 62); glow(87, 19.6, 9, '#ff5fa3', 0.35); rr(80.4, 17.4, 13.2, 4.8, 0.6, ['#ff6fb0', '#e02a7c']); txt('ARCADE', 87, 19.9, 2.5, '#fff6c9', 'center', 900); rr(81.6, 23.4, 10.8, 10, 0.6, '#0f0820'); rect(82.4, 24.2, 9.2, 8.4, ['#2a1a4d', '#150b2c']);
    var lit = Math.floor(t / 450) % 4; ['#ff2e88', '#2de2e6', '#ffc46b', '#b78bff'].forEach(function (c, k) { var ax = 83.2 + (k % 2) * 4, ay = 24.9 + Math.floor(k / 2) * 3.8; if (k === lit) glow(ax + 1.7, ay + 1.5, 3.6, c, 0.7); rr(ax, ay, 3.5, 3.1, 0.5, k === lit ? c : shade(c, -0.6)); });
    pa('M79.6 38.4L80.6 34.4H93.4L94.4 38.4Z', ['#3a3d4a', '#1d1f28'], null, 0, 34, 38.4); ln([83.4, 37, 83.4, 35.2], '#c3c9d1', 0.35); el(83.4, 34.9, 0.75, 0.75, ['#ff7a8a', '#c4243a']); [['#ff2e88', 87.2], ['#2de2e6', 89.2], ['#ffe14d', 91.2]].forEach(function (b) { el(b[1], 36.5, 0.75, 0.55, b[0]); }); rr(84, 43, 6, 5.4, 0.5, '#2b1055'); rr(85.2, 44.2, 0.7, 2.6, 0.2, '#ffd23f'); rr(88, 44.2, 0.7, 2.6, 0.2, '#ffd23f'); pa('M80.6 52L87 57L93.4 52', null, '#ff5fa3', 0.7); pa('M80.6 54.6L87 59.6L93.4 54.6', null, '#2de2e6', 0.7);
  }

  function road() { rect(0, 60.4, W, 12, ['#8d929c', '#62666f']); rect(0, 60.2, W, 0.6, '#d9dce1'); for (var i = 0; i < 9; i++) rr(i * 11.4 + 1, 66.2, 6.4, 0.7, 0.2, '#f7e9b4'); for (i = 0; i < 40; i++) el((i * 13.7) % W, 61.6 + (i * 2.9) % 10, 0.22, 0.12, '#ffffff22'); }
  function travel(t) {
    var cf = confOf(S.lastTrip); if (cf) { paintConf(ctx, W, H, cf, t); return; }
    paintTrip(ctx, W, 61, S.lastTrip, t); road();
    if (!acting('drive')) jazz(56, 46, S.carClean < 50);
  }

  var DRAW = { workshop: workshop, home: home, bedroom: bedroom, kitchen: kitchen, lab: lab, garage: garage, shop: shop, travel: travel };
  function tint(sc) {
    var tod = hourKind();
    if (tod === 'day' || sc === 'shop' || sc === 'travel' || (sc === 'bedroom' && S.asleep) || (sc === 'home' && lampLit())) return;
    ctx.globalAlpha = tod === 'night' ? 0.22 : 0.1; rect(camX - 1, 0, W + 2, H, '#0b1030'); ctx.globalAlpha = 1;
  }

  /* ------------------------------------------------------------------ hotspots */
  var hov = null, sel = null;
  function spots() {
    var a = [], sc = S.scene, dev = function (d) { return S.devices.includes(d); };
    function add(id, r, icon, en, zh, ven, vzh, fn, al, x) { a.push({ id: id, r: r, icon: icon, en: en, zh: zh, ven: ven, vzh: vzh, fn: fn, alert: !!al, x: x }); }
    function dev2(d) { return S.furniture.includes(d); }
    if (simon || mini || ending || viva) return a;
    if (sc === 'job') { var jj = jobOf(); if (jj) add('work', [0, 0, W, H], jj.icon, jj.en, jj.zh, jobLeft() + ' min left · options', '还剩 ' + jobLeft() + ' 分钟 · 选项', function () { M.jobs(); }); return a; }
    if (!S.asleep && !acting('drive')) add('jelly', [Math.round(jx) + 3, FLOOR - SH + 1, 12, 14], '😊', 'Jelly', '金桔', 'Pat his head', '摸摸头', pat, S.mood < 25);
    if (sc === 'home') {
      var vv = visitOn(); if (vv) add('guests', vv.who.length > 1 ? [66, 40, 28, 22] : [72, 40, 16, 22], vv.icon, vv.en, vv.zh, 'Chat with them', '聊两句', function () { var l = pick(vv.lines); say(l[0], l[1], 2800); S.mood = clamp(S.mood + 2); });
      add('garden', [3, 19, 26, 11], '🪴', 'Windowsill garden', '窗台小菜园', 'Plant, water, harvest', '种菜、浇水、收获', function () { M.garden(); }, gardenAlert());
      add('window', [4, 6, 24, 18], '🪟', 'Window', '窗户', 'Look outside', '看看外面', lookOutside);
      add('calendar', [31, 4, 12, 15], '📅', 'Calendar', '日历', 'Daily tasks & rewards', '每日任务和奖励', need2(function () { fx('calendar'); }, function () { M.daily(); }), canClaim() || S.giftDay !== dayKey(), 40);
      if (dev('screen')) add('screen', [31, 23, 12, 9], '🖥️', 'ESP32 display', 'ESP32 小屏幕', 'Smart home panel', '智能家居面板', need2(function () { fx('screen'); }, function () { M.hub(); }), false, 44);
      if (dev('air')) add('air', [45, 27, 9, 7], '🌬️', 'Air monitor', '空气质量传感器', 'Check the air', '看看空气', airCheck, S.clean < 50, 52);
      add('trophies', [45, 13, 22, 11], '🏆', 'Trophy shelf', '奖杯架', 'Achievements', '成就', function () { M.badges(); });
      if (dev('light')) add('lamp', [50, 0, 11, 7], '💡', 'Smart lamp', '智能灯', lampLit() ? 'Turn off' : 'Turn on', lampLit() ? '关灯' : '开灯', soft(toggleLamp));
      if (S.furniture.includes('shelf')) add('shelf', [70, 6, 22, 20], '📚', 'Bookshelf', '书架', 'Read a book', '看会儿书', need(readBook), false, 64);
      else add('poster', [72, 8, 16, 14], '🚁', 'Drone poster', '无人机海报', 'Look', '看看', function () { say("One day I'll build one like that.", '总有一天我也要造一个。'); });
      if (dev('heater')) add('heater', [3, 31, 18, 12], '🔥', 'Heater', '电暖气', S.heater ? 'Turn off' : 'Turn on', S.heater ? '关暖气' : '开暖气', soft(toggleHeater), false, 21);
      if (S.furniture.includes('hamster')) add('hamster', [3, 45, 24, 17], '🐹', 'Hamster', '仓鼠', 'Look after him', '照顾仓鼠', function () { M.hamster(); }, hamsterLow());
      add('plant', [26, 38, 11, 24], '🌱', 'Plant', '盆栽', 'Water it', '浇浇水', waterPlant);
      if (dev('echo')) add('echo', [65, 43, 7, 6], '🔊', 'Echo Dot', 'Echo Dot', 'Play music and dance', '放音乐跳舞', need(echoPlay), false, 47);
      if (dev('plug')) add('plug', [88, 50, 6, 8], '🔌', 'Smart plug', '智能插座', S.plugOn ? 'Turn off' : 'Turn on', S.plugOn ? '关掉' : '打开', soft(togglePlug), false, 76);
      add('tv', [68, 32, 26, 16], '📺', 'TV & PS5', '电视和 PS5', 'Play', '玩一会儿', function () { M.tv(); }, false, 50);
      add('frames', [102, 8, 47, 16], '🖼️', 'Travel photos', '旅行照片', S.visits.length + ' places so far', '去过 ' + S.visits.length + ' 个地方', function () { M.postcards(); }, false, 116);
      add('sofa', [100, 38, 42, 22], '🛋️', 'Sofa', '沙发', 'Put his feet up', '瘫一会儿', need(function () { fx('sofa'); }), false, 113);
      if (S.furniture.includes('box')) add('box', [147, 46, 13, 16], '📦', 'Storage boxes', '收纳盒', S.tidyDay === dayKey() ? 'Tidied today' : 'Tidy up · once a day', S.tidyDay === dayKey() ? '今天收拾过了' : '收纳整理 · 每天一次', need(function () { fx('box'); }), false, 134);
      add('coats', [163, 23, 17, 39], '🎒', S.extras.includes('backpack') ? "Arc'teryx backpack" : 'Coat stand', S.extras.includes('backpack') ? '始祖鸟背包' : '衣帽架', S.extras.includes('backpack') ? (S.packed ? 'Packed for the next trip' : 'Pack for a trip') : 'Look', S.extras.includes('backpack') ? (S.packed ? '下次出门的东西装好了' : '收拾出门的东西') : '看看', need(function () { if (!S.extras.includes('backpack')) say("One hook is saved for an Arc'teryx backpack.", '有个钩子是留给始祖鸟背包的'); else if (S.packed) say('Already packed. Where are we going?', '早就收拾好了，去哪儿？'); else fx('backpack'); }), false, 150);
      if (S.furniture.includes('rug')) add('rug', [30, 63.4, 36, 8], '🧶', 'Rug', '地毯', 'Roll about', '打个滚', need(function () { fx('rug'); }), false, 40);
    } else if (sc === 'bedroom') {
      add('window', [40, 6, 22, 16], '🪟', 'Window', '窗户', 'Look outside', '看看外面', lookOutside);
      add('photo', [69, 8, 14, 12], '🖼️', 'Photo album', '相册', S.album.length + ' photos', S.album.length + ' 张照片', function () { M.album(); });
      add('wardrobe', [3, 17, 24, 45], '👔', 'Wardrobe', '衣柜', 'Change clothes', '换衣服', function () { M.wardrobe(); });
      add('phone', [27, 46, 9, 16], '📱', 'Phone', '手机', 'Shopping, chats, parcels, moments', '购物、聊天、快递、朋友圈', function () { M.phone(); }, phoneNews());
      add('bed', [36, 44, 58, 18], '🛏️', 'Bed', '床', S.asleep ? 'Wake him up' : 'Go to sleep', S.asleep ? '叫醒他' : '睡觉', doSleep, !S.asleep && S.energy < 20, 26);
      add('mirror', [99, 19, 16, 43], '🪞', 'Mirror', '镜子', 'Strike a pose', '摆个造型', need(function () { fx('o' + S.outfit); }), false, 114);
      add('poster', [121, 14, 20, 15], '🚁', 'Drone poster', '无人机海报', 'Look', '看看', flat("One day I'll build one like that.", '总有一天我也要造一个。'), false, 116);
      add('beanbag', [120, 43, 26, 19], '🛋️', 'Beanbag', '懒人沙发', 'Sink in and scroll', '陷进去刷手机', need(function () { fx('beanbag'); }), false, 124);
    } else if (sc === 'kitchen') {
      add('medicine', [39, 8, 14, 12], '💊', 'Medicine box', '药箱', S.sick ? 'See the doctor' : 'Have a look', S.sick ? '吃药看病' : '看看', need(medicine), S.sick);
      add('clock', [57, 7, 11, 11], '🕒', 'Clock', '挂钟', 'What time is it?', '几点了？', tellTime, false, 54);
      add('cupboard', [4, 6, 30, 14], '🫙', 'Cupboard', '橱柜', 'Open', '打开', function () { say('White vinegar with Master Kong beef noodles. Unbeatable.', '白醋配康师傅红烧牛肉面，太必了'); });
      add('stove', [5, 32, 17, 13], '🍳', 'Stove', '灶台', 'Cook a meal', '做饭', function () { M.stove(); }, S.hunger < 25, 22);
      add('sink', [22, 34, 15, 12], '🚰', 'Sink', '水槽', S.dishes ? (S.furniture.includes('dishwasher') ? 'Run the dishwasher: ' : 'Wash ') + S.dishes + (S.dishes > 1 ? ' dishes' : ' dish') : 'Tidy up', S.dishes ? (S.furniture.includes('dishwasher') ? '开洗碗机：' : '洗 ') + S.dishes + ' 个碗' : '收拾一下', need(doClean), S.dishes >= 3 || S.clean < 25, 35);
      add('kettle', [37, 33, 12, 12], '☕', 'Kettle', '水壶', 'Coffee or tea', '咖啡还是茶', function () { M.kettle(); }, false, 50);
      add('fridge', [74, 14, 20, 48], '🧊', 'Fridge', '冰箱', 'Grab a snack', '拿点吃的', function () { M.fridge(); }, false, 55);
      add('microwave', [98, 30, 18, 11], '🍿', 'Microwave', '微波炉', 'Popcorn', '来点爆米花', need(function () { if (S.hunger >= 95) return refuse("I'm full, really", '真的吃不下了'); fx('microwave'); }), false, 116);
      add('washer', [98, 41, 18, 21], '🧺', 'Washing machine', '洗衣机', S.laundryDay === dayKey() ? 'Laundry done today' : 'Do the laundry', S.laundryDay === dayKey() ? '今天洗过衣服了' : '洗衣服', need(function () { fx('washer'); }), false, 113);
      add('pantry', [117, 10, 28, 19], '🥫', 'Pantry shelf', '储物架', 'Costco stock', 'Costco 存货', function () { M.pantry(); }, false, 122);
      add('table', [116, 41, 30, 21], '🍊', 'Dining table', '餐桌', 'Have a proper meal', '好好吃顿饭', function () { M.stove(); }, false, 122);
      add('cleaning', [146, 27, 12, 35], '🧹', 'Cleaning cupboard', '清洁柜', S.supplies > 0 ? 'Mop the floor · ' + S.supplies + ' left' : 'Empty · Costco sells supplies', S.supplies > 0 ? '拖地 · 还能用 ' + S.supplies + ' 次' : '空的 · Costco 有生活用品', need(mopFloor), false, 132);
    } else if (sc === 'lab') {
      add('tray', [60, 33, 12, 11], '📮', 'Paper tray', '论文', 'Write & submit', '写论文投稿', function () { M.paper(); }, S.research >= 100 && !S.reviewAt);
      add('monitor', [42, 26, 21, 18], '💻', 'Computer', '电脑', 'Research, shopping, email', '科研、网购、邮件', function () { M.computer(); }, !!S.mail);
      add('board', [4, 6, 30, 19], '📋', 'Whiteboard', '白板', 'Pick a project', '选课题', function () { M.projects(); });
      add('gadgets', [37, 1, 26, 26], '🎧', 'Gadget shelf', '收藏架', 'Play with gadgets', '玩收藏', function () { M.gadgets(); });
      add('drone', [64, 9, 16, 13], '🚁', 'Drone', '无人机', 'Fly it', '飞一圈', need(function () { doPlay(GAMES_BY.drone); }));
      add('printer', [76, 29, 18, 20], '🖨️', '3D printer', '3D 打印机', 'Print, change colour, nozzle', '打印、换颜色、换喷嘴', function () { M.printer(); }, false, 65);
      if (dev2('desklamp')) add('desklamp', [36, 33, 6, 12], '🪔', 'Desk lamp', '台灯', S.deskOn ? 'Turn off' : 'Turn on · research +1', S.deskOn ? '关灯' : '开灯 · 科研 +1', need(function () { fx('desklamp'); }), false, 24);
      add('window', [104, 6, 26, 17], '🪟', 'Window', '窗户', 'Look outside', '看看外面', lookOutside);
      add('gbench', [101, 36, 40, 26], '🎧', 'Gadget bench', '玩具台', S.collections.length ? 'Play with your collection' : 'Nothing to play with yet', S.collections.length ? '玩一玩收藏' : '还没有收藏', function () { M.gadgets(); }, false, 112);
      add('spools', [143, 8, 20, 26], '🧵', 'Filament rack', '耗材架', FILS[S.filCol][1] + ' · change colour', FILS[S.filCol][2] + ' · 换颜色', need(function () { if (!S.filament) return refuse('Out of filament. Bambu Lab time.', '没耗材了，得上 Bambu Lab 买'); fx('filament'); }), false, 140);
      add('globe', [164, 32, 16, 30], '🌍', 'Globe', '地球仪', 'Spin it', '转一圈', need(function () { fx('globe'); }), false, 152);
      add('cabinet', [184, 8, 50, 54], '📷', 'Display cabinet', '陈列柜', 'Cameras, speakers… ' + gearCount() + '/' + GEAR.length, '相机、音响…… ' + gearCount() + '/' + GEAR.length, function () { M.cabinet(); }, false, 192);
    } else if (sc === 'workshop') {
      add('pegboard', [4, 6, 30, 18], '🧰', 'Pegboard', '洞洞板', 'Look', '看看', function () { say("I've got a brilliant idea.", '我有一个绝妙的想法'); });
      add('projects', [38, 8, 24, 14], '🗃️', 'Finished projects', '做好的项目', S.builds.length + ' built', '已做 ' + S.builds.length + ' 个', function () { M.shelf(); });
      add('esp', [44, 36, 8, 5], '🧩', 'ESP32', 'ESP32', 'Look', '看看', function () { say('Such a tiny thing can do so much.', '这么小个东西能干这么多事儿'); });
      add('bench', [30, 34, 36, 12], '🔧', 'Workbench', '工作台', 'Build something · ' + S.parts + ' parts', '做点东西 · ' + S.parts + ' 个元件', function () { M.workbench(); });
      add('drawers', [4, 38, 22, 24], '🗄️', 'Parts drawers', '元件抽屉', S.parts + ' parts · sort, restock', '元件 ' + S.parts + ' 个 · 整理、进货', function () { M.drawers(); }, S.parts < 2, 22);
      add('rack', [70, 12, 16, 50], '🗄️', S.devices.includes('ha') ? 'Home Assistant server' : 'Empty server rack', S.devices.includes('ha') ? 'HA 服务器' : '空机柜',
        S.devices.includes('ha') ? 'Automations' : 'Buy an HA server in the shop', S.devices.includes('ha') ? '自动化' : '去商店买 HA 服务器',
        function () { if (S.devices.includes('ha')) { if (!S.haDown) say('My Home Assistant must stay alive.', '我的HA可不能死机'); if (S.asleep || busy()) M.ha(); else fx('ha'); } else say('This rack needs a Home Assistant server.', '这机柜得装个 HA 服务器。'); }, S.haDown, 52);
      add('cage', [102, 18, 42, 44], '🚁', 'Test-flight cage', '试飞笼', 'Fly the drone', '放飞无人机', need(function () { doPlay(GAMES_BY.drone); }), false, 94);
    } else if (sc === 'garage') {
      add('camera', [82, 9, 12, 13], '📷', 'Camera', '相机', 'Photo walk', '扫街拍照', need(function () { doPlay(GAMES_BY.photo); }));
      add('toolbox', [67, 32, 14, 11], '🧰', 'Toolbox', '工具箱', 'Service the car · 30 🪙', '保养汽车 · 30 🪙', soft(serviceCar), S.serviceKm >= 1000, 50);
      add('board', [48, 6, 16, 14], '📌', 'Postcards', '明信片墙', 'Look', '看看', function () { M.postcards(); });
      add('fuel', [69, 49, 9, 13], '⛽', 'Fuel can', '油桶', 'Refuel · 20 🪙', '加油 · 20 🪙', soft(refuel), S.fuel < 15, 50);
      add('bucket', [79, 53, 10, 9], '🧽', 'Bucket', '水桶', 'Wash the car · 5 🪙', '洗车 · 5 🪙', soft(washCar), S.carClean < 50, 62);
      add('car', [3, 44, 38, 18], '🚗', S.car === 'audi' ? 'Audi A4' : 'Honda Jazz', S.car === 'audi' ? '奥迪 A4' : '本田 Jazz', 'Drive somewhere', '开车出去', function () { M.car(); }, S.tickets > 0 || S.tyres < 60, 41);
      add('carkit', [97, 3, 28, 25], '🧴', 'Car kit shelf', '汽车用品架', 'Oil, wipers, air freshener', '机油、雨刷、香薰', function () { M.carkit(); }, false, 100);
      add('tyres', [97, 40, 23, 22], '🛞', 'Tyres', '轮胎', 'Swap to a new set', '换一套新的', function () { M.tyres(); }, false, 88);
      add('bike', [122, 40, 31, 22], '🚴', 'Exercise bike', '自行车骑行台', 'Go for a spin', '骑一会儿', need(function () { if (S.energy < 15) return refuse('Too tired to ride', '累了，骑不动'); fx('bike'); }), false, 129);
    } else if (sc === 'shop') {
      add('devices', [31, 8, 26, 14], '💡', 'Smart home shelf', '智能家居货架', 'Buy devices', '买设备', function () { M.devices(); });
      add('furniture', [59, 8, 20, 14], '🛋️', 'Furniture', '家具', 'Buy furniture', '买家具', function () { M.furniture(); });
      add('rack', [3, 16, 26, 46], '👕', 'Clothes rack', '衣架', 'Buy outfits', '买衣服', function () { M.rack(); });
      add('counter', [55, 40, 24, 22], '🎧', 'Gadget counter', '电子产品柜台', "Today's stock", '今日上新', function () { M.counter(); });
      add('arcade', [79, 16, 16, 46], '🕹️', 'Arcade', '街机', 'Memory game', '记忆游戏', simonOpen);
      add('decor', [99, 9, 30, 53], '🎨', 'Decorating counter', '装修柜台', 'New walls and floors', '换墙面和地板', function () { M.renovate(); });
      add('online', [132, 11, 32, 51], '📦', 'Online orders', '网购取件柜', S.parcels.length ? S.parcels.length + ' on the way · 9 shops' : '9 online shops', S.parcels.length ? S.parcels.length + ' 件在路上 · 9 家店' : '9 家网店', function () { M.shops(); });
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
  function curSpot() { var id = hov || sel || near; if (!id) return null; return spots().find(function (s) { return s.id === id; }) || null; }
  function marks(t, list) {
    var blink = Math.floor(t / 300) % 2, bob = Math.abs(Math.sin(t / 320));
    list.forEach(function (s) { if (s.alert) { var bx = Math.max(camX + 1, Math.min(camX + W - 6, s.r[0] + s.r[2] - 4)), by = Math.max(8, s.r[1] - 3) - bob; glow(bx + 2.5, by + 3, 6, '#ffd23f', 0.5); icon('bang', bx, by); } });
    if (reach || (act && busy())) return; var id = hov || sel || near, s = list.find(function (x) { return x.id === id; });
    if (!s) return;
    var g = 1 + bob * 0.5, b = bounds(), x = Math.max(b[0] + 0.5, s.r[0] - g), y = Math.max(0.5, s.r[1] - g), x2 = Math.min(b[1] - 0.5, s.r[0] + s.r[2] + g), y2 = Math.min(H - 0.5, s.r[1] + s.r[3] + g), n = Math.min(3, (x2 - x) / 3, (y2 - y) / 3);
    var d = 'M' + x + ' ' + (y + n) + 'V' + (y + 1) + 'Q' + x + ' ' + y + ' ' + (x + 1) + ' ' + y + 'H' + (x + n) + 'M' + (x2 - n) + ' ' + y + 'H' + (x2 - 1) + 'Q' + x2 + ' ' + y + ' ' + x2 + ' ' + (y + 1) + 'V' + (y + n) + 'M' + x2 + ' ' + (y2 - n) + 'V' + (y2 - 1) + 'Q' + x2 + ' ' + y2 + ' ' + (x2 - 1) + ' ' + y2 + 'H' + (x2 - n) + 'M' + (x + n) + ' ' + y2 + 'H' + (x + 1) + 'Q' + x + ' ' + y2 + ' ' + x + ' ' + (y2 - 1) + 'V' + (y2 - n), p = new Path2D(d);
    done(null, '#1b203599', 1.1, 0, 0, 1, 1, p); done(null, blink ? '#ffe14d' : '#ffffff', 0.65, 0, 0, 1, 1, p);
  }

  /* ------------------------------------------------------------------ animation state */
  var act = null;
  var jx = 40, tx = 40, nextWander = 0, lastFrame = -1, confetti = [];
  function start(type, dur, data) { // the action happens at one spot: he hurries there first
    syncScene(); data = data || {}; var pl = PLACE[type], x = data.x != null ? data.x : pl && pl[S.scene] != null ? pl[S.scene] : roomy() ? jx : actX();
    act = { type: type, t0: performance.now(), dur: dur, data: data, x: x }; if (Math.abs(x - jx) > 70) { jx = x; camSnap = true; } tx = x; goal = reach = null;
  }
  function busy() { return act && performance.now() - act.t0 < act.dur; }

  function party(t, n, sp) { for (var i = 0; i < n; i++) at((i * 37 + (t / 30) * (i % 3 + 1) * 0.4 + Math.sin(t / 300 + i) * 2) % W, ((t / 1000) * (sp || 18) * (0.6 + (i % 5) / 5) + i * 23) % H, function () { ctx.scale(1, Math.cos(t / 160 + i)); rr(-0.6, -0.4, 1.2, 0.8, 0.15, ['#ff6a3d', '#ffd23f', '#57c7ff', '#7fe08a', '#ff8fb1'][i % 5]); }, 1, i + t / 500); }
  /* ------------------------------------------------------------------ big rooms: he walks, the camera follows
     Every room is wider than the screen. BOUNDS is [left edge, right edge] in world units, with a door at each end.
     camX is the left edge of what the screen shows. */
  var camX = 0, camSnap = true, walk = 0, goal = null, reach = null, near = null, idleX = 40, lastInput = -1e9, sceneWas = '', roomT = -1e9, stride = 0, facing = 0, stepping = false, stay = false; // stay: the player has moved him, so he no longer strolls about by himself
  var openId = '', openUntil = 0, ajarV = {}, REACH = { fridge: 560, cupboard: 520, medicine: 480, wardrobe: 620, stove: 420, drawers: 460, toolbox: 420, box: 420, washer: 420, microwave: 380, arcade: 420, cleaning: 460 };
  // where he stands for actions that belong to one place
  var PLACE = { study: { lab: 44, workshop: 46 }, eat: { kitchen: 53 }, game: { home: 48 }, print: { lab: 65 }, clean: { kitchen: 35 }, drive: { garage: 13 }, drone: { workshop: 94 } };
  function roomy() { return !!BOUNDS[S.scene]; }
  function bounds() { return BOUNDS[S.scene] || [0, W]; }
  function ez(a, b, p) { p = Math.max(0, Math.min(1, (p - a) / (b - a))); return p * p * (3 - 2 * p); }
  function hump(a, b, p) { return p <= a || p >= b ? 0 : Math.sin((p - a) / (b - a) * Math.PI); }
  function homeX() { return S.asleep ? 52 : (WANDER[S.scene] || [30, 46])[0] + 5; }
  function syncScene() {
    if (sceneWas === S.scene) return;
    sceneWas = S.scene; jx = idleX = homeX(); goal = reach = near = null; camSnap = true; ajarV = {}; openId = ''; roomT = performance.now();
  }
  function frozen() { return !menu.hidden || simon || mini || viva || ending || S.scene === 'job'; }
  function clampX(x) { var b = bounds(); return Math.max(b[0] + 3, Math.min(b[1] - 21, x)); }
  function standAt(s) { // where to stand to use a thing: a big thing is fine to stand in front of, a small one from the side
    if (s.x != null) return clampX(s.x);
    var c = s.r[0] + s.r[2] / 2 - 9; return clampX(s.r[1] + s.r[3] > 40 && s.r[2] < 20 ? (jx + 9 < s.r[0] + s.r[2] / 2 ? s.r[0] - 16 : s.r[0] + s.r[2] - 2) : c);
  }
  function walkTo(x, fn) { stay = true; goal = { x: clampX(x), fn: fn }; reach = null; }
  function open(id, ms) { openId = id; openUntil = performance.now() + (ms || 900); }
  function ajar(id) { return ajarV[id] || 0; }
  function use(s) {
    lastInput = performance.now(); stay = true;
    if (S.asleep || !roomy() || s.id === 'jelly' || busy()) { s.fn(); hintUI(); return; }
    var far = standAt(s), go = function () {
      facing = Math.sign(s.r[0] + s.r[2] / 2 - jx - 9); idleX = jx; open(s.id, (REACH[s.id] || 260) + 700);
      reach = { t0: performance.now(), dur: REACH[s.id] || 260, s: s, scene: S.scene };
    };
    if (Math.abs(far - jx) < 9) go(); else walkTo(far, go);
  }
  function stepMotion(now, dt) {
    syncScene();
    var b = bounds(), sp = 0, d; stepping = false;
    if (frozen()) { walk = 0; goal = null; }
    if (act && !act.ended && now - act.t0 >= act.dur) { act.ended = true; if (act.data.end && !S.asleep) act.data.end(); }
    if (busy()) {
      walk = 0; goal = reach = null;
      if (act.data.step) act.data.step(act, (now - act.t0) / act.dur);
      d = act.x - jx; if (Math.abs(d) > 0.4) { sp = Math.sign(d) * Math.min(Math.abs(d), dt * 0.09); stepping = !act.data.step; }
      idleX = tx = act.x; nextWander = now + 5000;
    } else if (reach) {
      walk = 0;
      if (reach.scene !== S.scene) reach = null; else if (now - reach.t0 >= reach.dur) { var rs = reach.s; reach = null; rs.fn(); hintUI(); }
      nextWander = now + 5000;
    } else if (walk) { goal = null; sp = walk * dt * 0.036; stepping = !S.asleep; idleX = tx = jx; stay = true; nextWander = now + 7000; lastInput = now; }
    else if (goal) {
      d = goal.x - jx; if (Math.abs(d) <= 0.5) { var g = goal; goal = null; idleX = tx = jx; facing = 0; if (g.fn) g.fn(); } else { sp = Math.sign(d) * Math.min(Math.abs(d), dt * 0.058); stepping = !S.asleep; }
      nextWander = now + 6000; lastInput = now;
    } else if (!S.asleep && !sel && !stay) {
      if (now > nextWander) { tx = clampX(idleX + (Math.random() - 0.5) * (roomy() ? 26 : 16)); nextWander = now + 3000 + Math.random() * 5000; }
      if (Math.abs(tx - idleX) > 14) tx = idleX;
      d = tx - jx; if (Math.abs(d) > 0.5) { sp = Math.sign(d) * Math.min(Math.abs(d), dt * 0.008); stepping = true; }
    }
    if (sp) { jx += sp; if (stepping) { facing = Math.sign(sp); stride += Math.min(Math.abs(sp), dt * 0.05) * 0.62; } } else if (!reach && now - lastInput > 1500) facing = 0;
    if (!busy()) {
      if (roomy() && !frozen() && (walk || goal)) {
        if (jx <= b[0] + 1.5 && sp < 0) { goRoom(besideRoom(-1), 'r'); b = bounds(); } else if (jx >= b[1] - 19.5 && sp > 0) { goRoom(besideRoom(1), 'l'); b = bounds(); }
      }
      jx = Math.max(b[0] + 1, Math.min(b[1] - 19, jx));
    }
    if (tx < b[0] || tx > b[1] - 18) tx = jx;
    // doors of cupboards and appliances swing open and shut by themselves
    var on = openId && (now < openUntil || (reach && reach.s.id === openId) || !menu.hidden) ? openId : ''; if (on && ajarV[on] == null) ajarV[on] = 0;
    for (var k in ajarV) { ajarV[k] += ((k === on ? 1 : 0) - ajarV[k]) * (1 - Math.exp(-dt / 130)); if (k !== on && ajarV[k] < 0.004) delete ajarV[k]; }
    // the camera
    var ss = sel && !walk && !goal && !busy() && !reach ? spots().find(function (s) { return s.id === sel; }) : null;
    var f = busy() && act.data.cam != null ? act.data.cam : busy() && act.type === 'drive' ? 24 : ss ? ss.r[0] + ss.r[2] / 2 : jx + 9 + walk * 9, to = f - W / 2;
    if (!ss && !walk && !goal && !busy() && !camSnap && Math.abs(to - camX) < 20) to = camX;
    to = Math.max(b[0], Math.min(b[1] - W, to)); if (!roomy()) to = 0;
    camX = camSnap ? to : camX + (to - camX) * (1 - Math.exp(-dt / 150)); if (Math.abs(to - camX) < 0.04) camX = to; camSnap = false;
    // the thing beside him is picked automatically, so A works right after walking
    var nn = null;
    if (roomy() && !sel && !hov && !busy() && !reach && !goal && now - lastInput < 9000 && !frozen()) nn = nearest();
    if (nn !== near) { near = nn; hintUI(); }
  }
  function nearest() {
    var best = null, bd = 17, c = jx + 9 + facing * 4;
    spots().forEach(function (s) { if (s.id === 'jelly') return; var d = Math.abs(s.r[0] + s.r[2] / 2 - c) - Math.min(s.r[2] / 4, 5) - (s.alert ? 4 : 0) + (s.r[1] + s.r[3] < 36 ? 5 : 0); if (d < bd) { bd = d; best = s.id; } });
    return best;
  }
  function besideRoom(dir) { var i = ROOMS.findIndex(function (r) { return r.id === S.scene; }); return ROOMS[(i + dir + ROOMS.length) % ROOMS.length].id; }

  /* ---- a door at each end of the room, with the next room's picture above it */
  function doors(t) {
    if (!roomy()) return;
    var b = bounds();
    [[b[0] + 2, -1], [b[1] - 16, 1]].forEach(function (q) {
      var x = q[0]; if (x > camX + W + 2 || x + 16 < camX - 2) return;
      var r = ROOMS.find(function (z) { return z.id === besideRoom(q[1]); }), v = Math.max(0, Math.min(1, 1.5 - Math.abs(jx + 9 - (x + 7)) / 13)), hinge = q[1] > 0 ? x + 13 : x + 1;
      rr(x - 0.8, 25.4, 15.6, 37, 0.5, ['#fbf6ec', '#d8ccb6'], '#00000022', 0.16);
      rect(x + 0.8, 27, 12.4, 35, ['#fff1cf', '#e9c993']); po([[x + 0.8, 62], [x + 13.2, 62], [x + 11, 56], [x + 3, 56]], '#c99d6b'); rect(x + 3, 38, 8, 18, ['#ffffff66', '#ffffff00']);
      leaf(hinge, 12.2, 27, 35, v * 0.86, '#a9764a', q[1] > 0 ? -1 : 1, function (f) { rr(f(0.14), 30, f(0.86) - f(0.14), 12, 0.3, '#00000018'); rr(f(0.14), 45, f(0.86) - f(0.14), 13, 0.3, '#00000018'); el(f(q[1] > 0 ? 0.14 : 0.86), 45, 0.6, 0.7, '#ffd97a'); });
      rr(x + 2.6, 18, 8.8, 6.4, 1.4, '#00000022'); rr(x + 2.6, 17.6, 8.8, 6.4, 1.4, ['#ffffff', '#ffeccd'], '#ff9f1c', 0.3); txt(r.icon, x + 7, 21, 3.6, '#222');
      var bob = Math.sin(t / 260) * 0.4; po(q[1] > 0 ? [[x + 12.4 + bob, 19.4], [x + 14.4 + bob, 20.9], [x + 12.4 + bob, 22.4]] : [[x + 1.6 - bob, 19.4], [x - 0.4 - bob, 20.9], [x + 1.6 - bob, 22.4]], '#ff9f1c');
    });
  }
  // a door leaf: hinge x, width, top, height, how open (0..1), colour, side it opens from (1: grows right of the hinge, -1: left)
  function leaf(hx, w, y, hh, v, c, dir, deco) {
    var a = v * 1.95, x2 = hx + dir * w * Math.cos(a), s = Math.sin(a) * hh * 0.055, f = function (k) { return hx + (x2 - hx) * k; };
    po([[hx, y], [x2, y - s], [x2, y + hh + s * 0.8], [hx, y + hh]], [shade(c, 0.12 - v * 0.16), shade(c, -0.08 - v * 0.16)], shade(c, -0.3), 0.16);
    if (deco && Math.cos(a) > 0.12) deco(dir > 0 ? f : function (k) { return x2 + (hx - x2) * k; }); // deco gets x positions from the left edge (0) to the right edge (1)
  }

  /* ---- arms: he has exactly two. A pose gives the place of each hand (in his own 18 x 26 box); without one they hang down */
  var pose = null, gait = null;
  function limb(i, side, h) {
    var o = OUTFITS[i].pal, j = o.j, short = i === 2 || i === 11, sx = side < 0 ? 4.7 : 13.3, sy = 15.3, L1 = 4, L2 = 4, dx = h[0] - sx, dy = h[1] - sy, d = Math.sqrt(dx * dx + dy * dy) || 0.01, m = Math.min(d, 7.85);
    var hx = sx + dx / d * m, hy = sy + dy / d * m, q = Math.sqrt(Math.max(0, L1 * L1 - m * m / 4)), mx = (sx + hx) / 2, my = (sy + hy) / 2, px = -dy / d * q, py = dx / d * q;
    var ex = mx + px, ey = my + py; if (side * (mx - px) + (my - py) * 0.7 > side * ex + ey * 0.7) { ex = mx - px; ey = my - py; }
    var edge = shade(j, j < '#5' ? 0.2 : -0.28), sl = short ? 0.55 : 1;
    function seg(c, w) { ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.lineTo(hx, hy); done(null, c, w); }
    if (short) { seg(SKIN2, 2.3); seg(SKIN, 1.9); ln([sx, sy, sx + (ex - sx) * 0.8, sy + (ey - sy) * 0.8], edge, 3); ln([sx, sy, sx + (ex - sx) * 0.8, sy + (ey - sy) * 0.8], j, 2.7); }
    else { ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.lineTo(ex + (hx - ex) * 0.86, ey + (hy - ey) * 0.86); done(null, edge, 2.95 * sl); ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.lineTo(ex + (hx - ex) * 0.84, ey + (hy - ey) * 0.84); done(null, j, 2.6 * sl); }
    el(hx, hy, 1.08, 1.02, [SKIN, SKIN2], '#c98d6b66', 0.1);
  }

  /* ---- doors, lids and drawers that open when he uses a thing. Drawn over the room. */
  function openings(t) {
    var sc = S.scene, v, i;
    if (sc === 'kitchen') {
      if ((v = ajar('fridge')) > 0.01) {
        rr(74.6, 31, 18.8, 29.4, 0.5, ['#fdfeff', '#d5e4ee']); glow(84, 42, 16, '#fff7cf', 0.55 * v);
        [40, 49].forEach(function (y) { rr(75.2, y, 17.6, 0.6, 0.2, '#a9c4d3'); }); rr(75.6, 52, 16.8, 7.6, 0.5, '#bfe0ee99', '#8fb8cc', 0.16);
        icon('apple', 76.4, 33.8); icon('milktea', 83.4, 33.8); if (S.pantry.soy > 0) for (i = 0; i < Math.min(2, S.pantry.soy); i++) carton(89.2 - i * 2.8, 34); else rr(89, 35, 2.4, 5, 0.4, soft2('#6fc3a0'));
        if (S.pantry.cake > 0) icon('cake', 76.6, 43); else icon('beer', 77, 43); if (S.pantry.beef > 0) steakPic(86.6, 46.6, 1); for (i = 0; i < 3; i++) el(78 + i * 4.4, 56.4, 2, 1.6, ['#5fae54', '#e8703a', '#7cc46e'][i]);
        leaf(94, 19.6, 30.8, 29.8, v, '#dfe5ea', -1, function (f) { rr(f(0.07), 34, Math.max(0.3, (f(0.12) - f(0.07))), 12, 0.3, '#79828e'); });
        for (i = 0; i < 4; i++) { var fp = (t / 1500 + i / 4) % 1; al(0.5 * v * (1 - fp), function () { el(76 + i * 4 - fp * 3, 60 + fp * 2, 2 + fp * 2, 0.7 + fp, '#ffffff'); }); }
      }
      if ((v = ajar('cupboard')) > 0.01) {
        rect(4.8, 6.8, 28.4, 12.4, ['#7a5332', '#a87a4c']); rr(4.8, 12.6, 28.4, 0.5, 0.1, '#5d3f28'); [['#e0453a', 6], ['#ffd23f', 9.4], ['#e0453a', 12.8], ['#f4f1ea', 17], ['#6d4a2e', 20.6], ['#3f86d0', 24.4], ['#e0453a', 28.4]].forEach(function (q, k) { if (k % 3 === 2) { rr(q[1], 7.6, 3, 5, 0.6, soft2(q[0])); rr(q[1] + 0.5, 9, 2, 1.6, 0.2, '#fff6dd'); } else { rr(q[1], 14, 3, 5, 0.4, soft2(q[0])); rr(q[1] + 0.4, 15.6, 2.2, 1.6, 0.2, '#fff6dd'); } }); txt('醋', 18.5, 16.5, 1.5, '#8a2a20');
        leaf(4.6, 14.2, 7, 12, v, '#deba86', 1); leaf(33.4, 14.2, 7, 12, v, '#deba86', -1);
      }
      if ((v = ajar('medicine')) > 0.01) { rr(40.6, 9.6, 10.8, 8.8, 0.6, ['#dfe7ea', '#ffffff']); rr(41.6, 12, 1.8, 5.4, 0.4, soft2('#ff9f5a')); rr(44, 13, 2, 4.4, 0.4, soft2('#5fa8e0')); at(48.6, 15.2, function () { icon('pill', -2.6, -1.4); }, 0.8); leaf(51.8, 11.6, 9.2, 9.6, v, '#eceff1', -1, function (f) { rect(f(0.42), 11, f(0.58) - f(0.42), 6, '#e0453a'); rect(f(0.25), 13.2, f(0.75) - f(0.25), 1.8, '#e0453a'); }); }
      if ((v = ajar('stove')) > 0.01 && !acting('eat')) { for (i = 0; i < 5; i++) { var fh = v * (0.9 + Math.abs(Math.sin(t / 70 + i * 2)) * 0.9); pa('M' + (8.6 + i * 2.2) + ' 43.4q-0.7 -' + (fh * 0.6).toFixed(1) + ' 0 -' + fh.toFixed(1) + 'q0.7 ' + (fh * 0.4).toFixed(1) + ' 0 ' + fh.toFixed(1) + 'Z', '#4fa8ff'); } }
      if ((v = ajar('kettle')) > 0.01) steam(39, 37, t, 3, 8 * v);
      if ((v = ajar('sink')) > 0.01 && !acting('use')) { rr(31.7, 39.8, 0.8, 4.2 * v, 0.3, '#8fd4f5cc'); el(32, 44, 1.6 * v, 0.4, '#d9f3ff'); }
      if ((v = ajar('cleaning')) > 0.01) { rect(147, 28.8, 9.4, 32, ['#5d4a38', '#8a6c4e']); ln([149.4, 60, 150, 33], '#d9a35a', 0.7); pa('M147.6 60C148 55 151 55 151.6 60Z', '#7fb8e0'); for (i = 0; i < Math.min(3, S.supplies); i++) { rr(152.4, 56 - i * 6, 3.4, 4.6, 0.4, soft2(['#ff8a5a', '#57c7ff', '#6fce74'][i])); rr(153.4, 54.8 - i * 6, 1.4, 1.4, 0.3, '#fff'); } leaf(156.8, 9.8, 28.6, 32.4, v, '#c99d6b', -1); }
    } else if (sc === 'bedroom') {
      if ((v = ajar('wardrobe')) > 0.01) {
        rect(5, 21, 20, 38.4, S.asleep ? '#3f2c1e' : ['#5d3f28', '#7a5436']); rr(5.4, 24, 19.2, 0.6, 0.3, '#d9dde2'); S.owned.slice(0, 8).forEach(function (id, k) { shopGown(id, 7 + k * 2.4, 25, true); }); [54, 57].forEach(function (y, k) { rr(6 + k * 7, y - 1, 6, 2.4, 0.6, soft2(['#c8373b', '#3f6fc0'][k])); });
        leaf(4.6, 10.2, 20.6, 39, v, '#a67549', 1, function (f) { rr(f(0.14), 23, f(0.86) - f(0.14), 16, 0.3, '#00000014'); }); leaf(25.4, 10.2, 20.6, 39, v, '#a67549', -1, function (f) { rr(f(0.14), 23, f(0.86) - f(0.14), 16, 0.3, '#00000014'); });
      }
    } else if (sc === 'workshop') {
      if ((v = ajar('drawers')) > 0.01) { rr(4.9, 50.2 + v, 20.2, 5.2, 0.4, '#1f3558'); at(0, v * 3, function () { rr(4.6, 50.4, 20.8, 5.4, 0.5, ['#eaf3ff', '#a9c8ee'], '#365787', 0.16); rr(12, 51.4, 6, 0.8, 0.4, '#5a80b8'); for (var q = 0; q < Math.min(12, S.parts); q++) el(6.6 + q * 1.5, 50.2 - (q % 3) * 0.5, 0.7, 0.6, ['#ff8a5a', '#ffd23f', '#4fae7a', '#e0453a', '#7a5fb0'][q % 5]); }); }
    } else if (sc === 'garage') {
      if ((v = ajar('toolbox')) > 0.01) { rr(68.6, 34.4, 10.8, 3.6, 0.3, '#5a1a14'); wrench(71, 30 - v * 2); at(74.6, 30.6 - v, function () { rr(-0.6, 0, 1.2, 3, 0.5, soft2('#ffb14a')); rr(-0.2, 3, 0.4, 3, 0.1, '#a7afb9'); }); ln([77, 36, 77.6, 32 - v], '#3f86d0', 0.8); at(80, 36.4, function () { rr(-12, -2, 12, 2, 0.6, ['#ff7a68', '#c93a2c']); rr(-7.4, -3.4, 3, 1.6, 0.6, null, '#8f2a22', 0.5); }, 1, v * 1.5); rr(68, 37.4, 12, 4.6, 0.6, ['#f2604f', '#b3281f']); rr(73, 38.4, 2, 1.7, 0.3, '#ffd98a'); }
    } else if (sc === 'home') {
      if (S.furniture.includes('box') && (v = Math.max(ajar('box'), 0)) > 0.01) { rr(149.6, 46.4, 7, 1.4, 0.2, '#6d5f45'); [['#5f86ba', 150.6], ['#e0453a', 152.6], ['#ffd23f', 154.8]].forEach(function (q, k) { rr(q[1], 46.6 - v * (1.6 + k % 2), 1.6, 3, 0.4, soft2(q[0])); }); at(157.6, 47.6, function () { rr(-8.8, -1.2, 8.8, 1.3, 0.4, soft2('#3f72c4')); }, 1, v * 1.7); rr(149, 47.8, 8, 6.2, 0.4, ['#f6f1e4', '#d9d0ba']); }
    } else if (sc === 'lab') {
      if ((v = ajar('desklamp')) > 0.01) glow(39.6, 38, 6 + v * 5, '#ffe39a', 0.5 * v);
    } else if (sc === 'shop') {
      if ((v = ajar('arcade')) > 0.01) { var cy = 38 + v * 8; el(85.6, cy, 1.2 * Math.abs(Math.cos(t / 60)) + 0.2, 1.2, ['#ffe27a', '#d99a1c']); glow(87, 28, 12, '#ff2e88', 0.5 * v); }
    }
  }
  function carton(x, y) { rr(x, y + 1.4, 2.6, 4.6, 0.2, ['#ffffff', '#dfe6d8'], '#a9b793', 0.1); po([[x, y + 1.4], [x + 2.6, y + 1.4], [x + 2, y], [x + 0.6, y]], '#eef3e6', '#a9b793', 0.1); rect(x, y + 3, 2.6, 1.5, '#4fa35a'); }
  function steakPic(x, y, s) { at(x, y, function () { pa('M0.4 1.6C0.2 0.2 2 -0.6 3.6 -0.2C5.6 0.2 6.6 1.2 5.8 2.2C5 3.2 0.8 3.2 0.4 1.6Z', ['#c9574a', '#8e2f27'], '#f4dccb', 0.35, -0.4, 3); pa('M1.6 1.2C2.6 0.6 3.8 1.8 5 1.2', null, '#f7e4d6', 0.28); }, s); }

  /* ------------------------------------------------------------------ FX: every thing you can buy has its own animation and its own use
     p runs 0..1, t is the clock, a the running action. All coordinates are in his own 18 x 26 box (floor at y = 25) except in abs().
     back: behind him · prop: in front of his body · over: in front of his hands · abs: in room coordinates
     pose: his two hands [[x, y], [x, y]] · o: change his face or tilt · go: what it does, at the start · end: at the end
     f: one line for the menus · d: stats · x: where he stands, per room */
  var KNEE = [[6, 19.6], [12, 19.6]], COL4 = ['#ff6fae', '#57c7ff', '#ffd23f', '#6fce74'];
  function wob(t, ms, k) { return Math.sin(t / ms) * (k == null ? 1 : k); }
  function tune(t, x, y, n, h) { for (var i = 0; i < n; i++) { var q = (t / 1700 + i / n) % 1; al(Math.sin(q * Math.PI), function () { at(x + i * 5 + Math.sin(q * 8 + i) * 1.4, y - q * (h || 14), function () { var c = ['#a06be0', '#ff6fae', '#3fa9e0', '#ff9f1c'][i % 4]; if (i % 2) { ln([0, 0, 0, -3.6, 2.2, -4.2, 2.2, -0.6], c, 0.42); el(1.6, -0.6, 0.8, 0.6, c); } else ln([0, 0, 0, -3.8, 1.3, -2.8], c, 0.42); el(-0.6, 0, 0.8, 0.6, c); }); }); } }
  function arcs(x, y, t, c, n, r, a0, a1) { for (var i = 0; i < n; i++) { var q = (t / 1100 + i / n) % 1; al(1 - q, function () { ctx.beginPath(); ctx.arc(x, y, 0.6 + q * r, a0 == null ? 0 : a0, a1 == null ? Math.PI * 2 : a1); done(null, c, 0.4); }); } }
  function phones(c) { pa('M3 7C2.4 -2.4 15.6 -2.4 15 7', null, '#454957', 1); rr(1.7, 5.4, 2.6, 5, 1.1, soft2(c || '#4b505e', 0.16)); rr(13.7, 5.4, 2.6, 5, 1.1, soft2(c || '#4b505e', 0.16)); }
  function sparks(t, x, y, n, r, c) { for (var i = 0; i < n; i++) { var q = (t / 900 + i / n) % 1, w = i * 2.4; al(1 - q, function () { at(x + Math.cos(w) * r * q, y + Math.sin(w) * r * q, function () { pa('M0 -2.5C0.3 -0.8 0.8 -0.3 2.5 0C0.8 0.3 0.3 0.8 0 2.5C-0.3 0.8 -0.8 0.3 -2.5 0C-0.8 -0.3 -0.3 -0.8 0 -2.5Z', c || '#ffd94a'); }, 0.6); }); } }
  function hold(id, s, x, y) { at(x == null ? 9 - 2 * s : x, y == null ? 13.8 : y, MINI[id], s); }
  function screenUp(p, x, y, w, h, c, fn) { var k = ez(0, 0.14, p) * (1 - ez(0.92, 1, p)); if (k > 0.02) at(x + w / 2, y + h / 2, function () { rr(-w / 2 - 0.8, -h / 2 - 0.2, w + 1.6, h + 1.8, 1.2, '#00000033'); rr(-w / 2 - 0.8, -h / 2 - 0.8, w + 1.6, h + 1.6, 1.2, '#2b2f3a', '#ffffff', 0.3); ctx.save(); ctx.beginPath(); ctx.rect(-w / 2, -h / 2, w, h); ctx.clip(); ctx.translate(-w / 2, -h / 2); rect(0, 0, w, h, c); fn(); ctx.restore(); }, k); }
  function face(o, m, closed) { o.mouth = m; if (closed) o.eyesClosed = true; }
  function flakes(t, n, w, h, c, dx) { for (var i = 0; i < n; i++) { var q = (t / 2600 + i * 0.37) % 1; el(-10 + (i * 7.3 + (dx || 0) * q * 20) % w + Math.sin(t / 500 + i) * 0.8, -8 + q * h, 0.45 + (i % 3) * 0.15, 0.45 + (i % 3) * 0.15, c || '#ffffff'); } }
  function wear2(id) { return S.outfit === id && !S.sick; }
  function buff(k, h) { S.buffs[k] = Date.now() + h * HOUR; }
  function buffed(k) { return (S.buffs[k] || 0) > Date.now(); }

  var tmp = {}; // what an animation needs to remember while it plays
  var FX = {
    /* ---- gadgets */
    walkman: { ms: 3600, f: ['Tape on, world off', '戴上耳机放磁带'], d: { mood: 10, energy: -1 }, say: ['Side A. The good side.', 'A 面，好听的那面'],
      go: function () { nowPlaying(song()); }, pose: function (p, t) { return [[6.4, 19.4], [12.6, 18.6 + wob(t, 160, 0.4)]]; }, o: function (o, p, t) { face(o, 'happy', p > 0.2); o.rot = wob(t, 220, 0.05); },
      prop: function () { phones('#ff8a3d'); ln([3.4, 10, 5, 14.6, 8, 15.4], '#33363f', 0.3); hold('walkman', 1.7, 5.6, 14.6); }, over: function (p, t) { [7.98, 10.02].forEach(function (x) { at(x, 17.07, function () { for (var i = 0; i < 3; i++) { ctx.rotate(Math.PI / 3); ln([0, -0.62, 0, 0.62], '#2b2d34', 0.18); } }, 1, t / 260); }); },
      front: function (p, t) { tune(t, 18, 6, 3); } },
    thinkpad: { ms: 3800, f: ['Portable work: research +3', '移动办公：研究成果 +3'], d: { mood: 4, energy: -3 }, say: ['Works anywhere. Unfortunately.', '在哪儿都能干活，可惜了'], go: function () { S.research = clamp(S.research + 3); },
      pose: function (p, t) { return [[6.2, 18.6 + Math.abs(wob(t, 60, 0.5))], [11.8, 18.6 + Math.abs(wob(t, 74, 0.5))]]; }, o: function (o) { face(o, 'flat'); o.glint = true; },
      over: function (p) { var k = ez(0, 0.15, p) * (1 - ez(0.93, 1, p)), hh = 6.6 * k; po([[2.6, 20.6], [15.4, 20.6], [16.2, 21.8], [1.8, 21.8]], '#2c2e34'); rr(2.8, 21 - hh, 12.4, hh, 0.5, ['#34363d', '#17181c']); if (k > 0.6) { txt('ThinkPad', 12.4, 21.4 - hh + 0.7, 1, '#9aa0aa'); el(14.4, 20.1, 0.24, 0.24, '#ff4a3a'); } },
      front: function (p, t) { screenUp(p, 20, -4, 22, 16, ['#0f332d', '#081c1a'], function () { for (var i = 0; i < 8; i++) { var n = Math.floor(p * 26) - i * 3; if (n > 0) rr(1.6 + (i * 5 % 3) * 1.6, 1.4 + i * 1.8, Math.min(6 + (i * 7) % 11, n * 1.2), 0.9, 0.4, COL4[i % 4]); } if (Math.floor(t / 300) % 2) rect(1.6, 14.6, 1, 1.2, '#eafff6'); }); } },
    garmin: { ms: 3800, f: ['Five minutes of jogging', '原地跑五分钟'], d: { mood: 9, energy: -6, hunger: -4 }, say: ['Closed my rings. Wait, wrong watch.', '圆环合上了，等等，不是这个表'], go: function () { S.steps += 620; toast('⌚ +620 steps · ' + S.steps + ' in total', '⌚ +620 步 · 一共 ' + S.steps + ' 步'); },
      run: true, pose: function (p, t) { var q = wob(t, 95, 2); return [[4.4 + q * 0.6, 16.8 - Math.abs(q) * 0.5], [13.6 + q * 0.6, 16.8 - Math.abs(q) * 0.5]]; }, o: function (o) { face(o, 'open'); },
      over: function (p, t) { var q = wob(t, 95, 2); rr(12.9 + q * 0.6, 16.6 - Math.abs(q) * 0.5, 1.5, 1.1, 0.3, '#22242b'); }, front: function (p, t) { for (var i = 0; i < 4; i++) { var q = (t / 600 + i / 4) % 1; al(1 - q, function () { el(3 - q * 5, 3 + i * 1.6 + q * 3, 0.4, 0.6, '#6fc4f5'); }); }
        var k = ez(0, 0.14, p) * (1 - ez(0.92, 1, p)); at(30, 5, function () { rr(-4, -11, 8, 22, 1.6, '#2b2d34'); el(0, 0, 8.4, 8.4, ['#5d636e', '#22242a']); el(0, 0, 7, 7, '#0d1820'); ctx.beginPath(); ctx.arc(0, 0, 6.2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p); done(null, '#4ef08a', 0.9); txt(String(Math.round(88 + p * 74)), 0, -1, 4.6, '#fff', 'center', 800); at(-0.1, 3.4, function () { icon('heart', -2.5, -2.5); }, 0.5 + 0.12 * Math.abs(wob(t, 130))); }, k); } },
    esp32: { ms: 3400, f: ['Flash it: finds a spare part, once a day', '刷个固件：每天翻出一个备用元件'], d: { mood: 8, energy: -2 }, say: ['Blink works. Ship it.', '灯亮了，能用，收工'], go: function () { if (S.espDay !== dayKey()) { S.espDay = dayKey(); S.parts++; toast('🧩 +1 part', '🧩 元件 +1'); } },
      pose: function () { return [[5.4, 18], [12.6, 18]]; }, o: function (o) { face(o, 'happy'); }, prop: function () { ln([9, 21, 9, 25, 2, 25], '#23252b', 0.5); hold('esp32', 1.8, 5.4, 13.6); },
      back: function (p, t) { ctx.save(); ctx.translate(9, 8); for (var i = 0; i < 20; i++) { var w = i / 20 * Math.PI * 2, c = 'hsl(' + ((i * 18 + t / 6) % 360 | 0) + ',95%,62%)', k = ez(0.1, 0.35, p); al(k, function () { el(Math.cos(w) * 15, Math.sin(w) * 15, 1, 1, c); }); } ctx.restore(); }, over: function (p, t) { arcs(9, 13, t, '#4f9dff', 3, 9, -2.4, -0.75); if (Math.floor(t / 180) % 2) glow(12, 18.4, 2.4, '#57c7ff', 0.9); } },
    epaper: { ms: 3600, f: ["Shows tomorrow's weather and what he needs", '显示天气和待办'], d: { mood: 6 }, say: function () { return S.dishes ? ['It says: do the dishes.', '上面写着：去洗碗'] : S.hunger < 40 ? ['It says: eat something.', '上面写着：该吃饭了'] : S.research >= 100 ? ['It says: submit the paper.', '上面写着：该投稿了'] : ['Nothing to do. My favourite forecast.', '今日无事，最爱的预报']; },
      pose: function () { return [[2, 17.6], [16, 17.6]]; }, over: function (p, t) { rr(2.4, 12.4, 13.2, 9.2, 0.6, '#f4f2ec', '#a9a596', 0.24); var n = Math.floor(p * 12), inv = p < 0.45 && n % 2 === 0; rect(3.4, 13.3, 11.2, 7.4, inv ? '#1d1d1b' : '#e9e6da'); if (p >= 0.45 || !inv) al(p < 0.45 ? 0.25 : ez(0.45, 0.6, p), function () { var ic = { rain: '☂', snow: '❄', cloud: '☁', clear: '☀' }[S.weather] || '☀'; txt(ic, 5.8, 16, 3.6, '#1d1d1b'); txt(Math.round(S.temperature) + '°', 11, 15.8, 3.2, '#1d1d1b', 'center', 800); ln([4, 18.2, 14, 18.2], '#1d1d1b', 0.14); txt(S.dishes ? '✗ dishes' : S.hunger < 40 ? '✗ lunch' : '✓ all good', 9, 19.5, 1.7, S.dishes || S.hunger < 40 ? '#c0392b' : '#1d1d1b'); }); } },
    nokia: { ms: 3800, f: ['Ring Mum · survives being dropped', '给老妈打电话 · 摔不坏'], d: { mood: 9 }, say: ['Dropped it. The floor broke.', '掉地上了，地板碎了'], go: function () { var m = friend('mum'); m.close = Math.min(100, m.close + 3); m.last = Date.now(); note('friend', 'rang Mum on the old Nokia', '用诺基亚给老妈打了个电话', Date.now(), 'mum'); },
      pose: function (p) { return p < 0.55 ? [[2.4, 20.4], [14.6, 9.6]] : [[4, 8.6], [14, 8.6]]; }, o: function (o, p) { face(o, p < 0.55 ? (p * 20 | 0) % 2 ? 'open' : 'happy' : 'open'); },
      over: function (p, t) { if (p < 0.55) { at(15, 7.4, function () { at(-2, -2, MINI.nokia, 1); }, 1.5, 0.15 + wob(t, 30, 0.03)); arcs(15.6, 6, t, '#4f9e62', 3, 7, -1, 1); } }, front: function (p, t) { if (p < 0.55) return; var q = Math.min(1, (p - 0.55) / 0.15), y = 9 + q * q * 13; at(20, y, function () { at(-2, -2, MINI.nokia, 1); }, 1.5, q * 9); if (q >= 1) { for (var i = 0; i < 8; i++) { var w = i * 0.8; ln([20, 26, 20 + Math.cos(w) * (3 + i % 3), 26 + Math.sin(w) * 1.6, 20 + Math.cos(w + 0.2) * (6 + i % 3), 26 + Math.sin(w + 0.2) * 3], '#3a2f28', 0.3); } if (p < 0.8) sparks(t, 20, 22, 6, 7, '#d9cbb0'); txt('3310', 20, 13, 2.4, '#3b6ea5', 'center', 900); } } },
    radio: { ms: 3400, f: ['Weather report and one good song', '听天气预报和一首歌'], d: { mood: 7 }, say: function () { return { rain: ['Radio says rain. Shocking.', '广播说有雨，真意外'], snow: ['Radio says snow. Trains cancelled.', '广播说下雪，火车停运'], cloud: ['Radio says grey. All week.', '广播说阴天，阴一周'], clear: ['Radio says sun! In England!', '广播说出太阳！在英国！'] }[S.weather] || ['Shipping forecast. Soothing.', '航海天气预报，助眠']; }, go: function () { var sg = song(); setTimeout(function () { nowPlaying(sg, true); }, 1500); },
      pose: function (p, t) { return [[4.8, 18.4], [12.6 + wob(t, 240, 0.3), 17.4]]; }, prop: function (p) { var k = ez(0.05, 0.3, p); ln([13, 14.4, 13 + 7 * k, 14.4 - 13 * k], '#c9ced6', 0.35); el(13 + 7 * k, 14.4 - 13 * k, 0.45, 0.45, '#eef1f4'); hold('radio', 2.1, 4.8, 13); }, front: function (p, t) { if (p > 0.25) arcs(20, 1.4, t, '#ff9f5a', 3, 8); } },
    ipod: { ms: 3800, f: ['Shuffle and dance', '随机播放，跳舞'], d: { mood: 11, energy: -3 }, say: ['1,000 songs. I skip 990 of them.', '一千首歌，九百九十首都切掉'], go: function () { nowPlaying(song()); }, run: 'dance',
      back: function (p, t) { var c = ['#8ee000', '#ff3f9a', '#00b8f0', '#ffb400', '#a04df0'][Math.floor(t / 420) % 5]; al(ez(0, 0.08, p) * (1 - ez(0.94, 1, p)) * 0.92, function () { rr(-9, -8, 36, 34, 1, c); for (var i = 0; i < 2; i++) at(i ? 24 : -6, 9 + Math.abs(wob(t, 140, 1.4)), function () { el(0, -6, 1.8, 2.1, '#111'); rr(-1.6, -4, 3.2, 7, 1.2, '#111'); ln([-1, -3, -3.4, -6 - wob(t, 140, 2)], '#111', 1); ln([1, -3, 3.4, -6 + wob(t, 140, 2)], '#111', 1); ln([-0.8, 3, -1.6, 9], '#111', 1.2); ln([0.8, 3, 1.8, 9], '#111', 1.2); ln([-1.4, -6, -1, 0, 0.4, 1], '#fff', 0.24); }); }); },
      pose: function (p, t) { var q = wob(t, 140, 4); return [[1 - 0.6, 11 + q], [15.6, 11.6 - q]]; }, o: function (o, p, t) { face(o, 'happy'); o.rot = wob(t, 140, 0.09); o.dy = -Math.abs(wob(t, 140, 1.4)); }, over: function (p, t) { var q = wob(t, 140, 4); at(14.4, 8.6 - q, MINI.ipod, 0.95); pa('M3.4 9.4C4 14 6.6 15.6 9 16.4M14.6 9.4C14 14 11.4 15.6 9 16.4', null, '#ffffff', 0.32); ln([9, 16.4, 12, 18, 15.6, 12.4 - q], '#ffffff', 0.32); } },
    minidisc: { ms: 3800, f: ['Record the last song he loved', '把最近爱听的歌录下来'], d: { mood: 10 }, say: function () { return S.lastSong ? ['Recorded: ' + S.lastSong + '.', '录好了：' + S.lastSong] : ['A format nobody else uses. Perfect.', '全世界没人用的格式，完美']; }, go: function () { if (!S.lastSong) S.lastSong = song()[0]; S.discs++; },
      pose: function (p) { return [[5.4, 18.6], p < 0.35 ? [13, 14 - (0.35 - p) * 10] : [12.6, 18.6]]; }, prop: function (p, t) { hold('minidisc', 1.9, 5.2, 14); }, over: function (p, t) { if (p < 0.4) { var y = 5 + ez(0, 0.36, p) * 9; at(9, y, function () { rr(-2.4, -2.2, 4.8, 4.4, 0.4, '#8fc8ffcc', '#fff', 0.2); el(0, 0, 1.7, 1.7, ['#ff9ad0', '#8fe6ff', 1]); el(0, 0, 0.5, 0.5, '#fff'); rr(1.4, -1.2, 0.8, 2.6, 0.2, '#c9ced6'); }); } },
      front: function (p, t) { if (p < 0.4) return; var k = ez(0.4, 0.52, p); at(9, -9, function () { rr(-6, -5, 12, 10, 1, '#dff2ffcc', '#fff', 0.3); for (var i = 0; i < 12; i++) { ctx.save(); ctx.rotate(i * Math.PI / 6 + t / 300); po([[0, 0], [4, -1.1], [4, 1.1]], 'hsla(' + i * 30 + ',90%,70%,.85)'); ctx.restore(); } el(0, 0, 1, 1, '#fff'); if (Math.floor(t / 400) % 2) { el(-4.4, -3.6, 0.5, 0.5, '#ff3a2a'); txt('REC', -2.4, -3.6, 1.4, '#c0392b'); } }, k); } },
    discman: { ms: 3800, f: ['Anti-skip: do not move', '防震：千万别动'], d: { mood: 9 }, say: ['Do not breathe near it. It skips.', '别喘气，会跳针'], go: function () { nowPlaying(song()); },
      pose: function (p, t) { return [[3.6, 18.6], [14.4, 18.6]]; }, o: function (o, p) { var sk = p > 0.5 && p < 0.62; face(o, sk ? 'sad' : 'happy', !sk && p > 0.15); if (sk) o.dx = Math.sin(p * 400) * 0.5; }, prop: function (p, t) { phones('#c9ced6'); ln([14.8, 10, 15.6, 14, 13, 18], '#33363f', 0.3); },
      over: function (p, t) { var sk = p > 0.5 && p < 0.62; el(9, 19.2, 6.2, 2.5, ['#e4e8ec', '#a7afb9'], '#7f8893', 0.2); el(9, 18.8, 5.2, 2, '#33363f'); ctx.save(); ctx.translate(9, 18.8); ctx.scale(1, 0.38); for (var i = 0; i < 16; i++) { ctx.save(); ctx.rotate(i * Math.PI / 8 + (sk ? Math.floor(t / 90) % 2 * 0.2 : t / 120)); po([[0, 0], [4.8, -0.95], [4.8, 0.95]], 'hsla(' + i * 22.5 + ',80%,78%,.9)'); ctx.restore(); } el(0, 0, 1, 1, '#33363f'); ctx.restore(); if (sk) txt('skip!', 20, 12, 2.6, '#e0453a', 'center', 900); }, front: function (p, t) { if (p < 0.5 || p > 0.62) tune(t, 17, 6, 3); } },
    gameboy: { ms: 2400, f: ['Play Snake', '玩贪吃蛇'], d: { mood: 5, energy: -1 }, say: ['One quick game.', '就玩一把'], end: function () { miniOpen('snake'); },
      pose: function (p, t) { return [[5.2, 18 + Math.abs(wob(t, 80, 0.3))], [12.8, 18 + Math.abs(wob(t, 95, 0.3))]]; }, o: function (o) { face(o, 'happy'); }, prop: function () { hold('gameboy', 2.1, 4.8, 12.8); },
      front: function (p) { screenUp(p, 20, -6, 22, 18, ['#c6d38a', '#a5b866'], function () { var y = 2 + ez(0.1, 0.6, p) * 7; txt('JELLY', 11, y, 4.4, '#33451c', 'center', 900); if (p > 0.62) { txt('PRESS A', 11, 14.4, 2.2, '#33451c'); } }); } },
    kindle: { ms: 3800, f: ['A chapter before bed: energy +4', '睡前看一章：精力 +4'], d: { mood: 6, energy: 4 }, say: ['One more chapter. It is 3 am.', '再看一章，已经凌晨三点了'],
      back: function () { glow(9, 14, 18, '#ffe9b0', 0.7); }, pose: function (p) { return [[4.6, 18.4], [(p * 4 % 1) > 0.8 ? 10.6 : 13.2, 18]]; }, o: function (o, p) { face(o, 'flat'); o.look = (p * 4 % 1) * 1.4 - 0.7; },
      over: function (p) { rr(4.6, 11.8, 8.8, 10.4, 0.7, ['#3a3d46', '#1d1f25']); ctx.save(); ctx.beginPath(); ctx.rect(5.4, 12.6, 7.2, 8.2); ctx.clip(); rect(5.4, 12.6, 7.2, 8.2, '#f1ecdc'); var n = Math.floor(p * 4), q = p * 4 % 1, dx = q > 0.8 ? -(q - 0.8) * 5 * 7.2 : 0; for (var pg = 0; pg < 2; pg++) for (var i = 0; i < 7; i++) rr(6 + pg * 7.2 + dx, 13.3 + i * 1.05, 4 + ((n + pg) * 5 + i * 3) % 3 * 0.9, 0.42, 0.2, '#6b6557'); ctx.restore(); rr(5.4, 21.2, 7.2 * p, 0.4, 0.2, '#8fd0f5'); } },
    rpi: { ms: 3800, f: ['Fixes Home Assistant when it is down', 'HA 死机时用它救回来'], d: { mood: 7, energy: -2 }, say: function () { return tmp.fixed ? ['And it is back online.', '救回来了，又在线了'] : ['It boots. That is already a win.', '能开机就算赢']; }, go: function () { tmp.fixed = S.haDown; if (S.haDown) { S.haDown = false; S.haRestarts++; } },
      pose: function (p, t) { return [[4.8, 18.4], [12.4 + wob(t, 90, 0.4), 17]]; }, prop: function (p, t) { hold('rpi', 2, 5, 14); if (Math.floor(t / 110) % 3) el(6, 15.4, 0.35, 0.35, '#4ef08a'); }, front: function (p, t) { screenUp(p, 20, -5, 24, 17, '#14161c', function () { var ls = ['$ ssh pi@home', '[ OK ] network', '[ OK ] mqtt', tmp.fixed ? 'HA restarted' : 'temp 48.2°C', '100% ▇▇▇▇▇▇▇▇']; ls.forEach(function (s, i) { var n = Math.floor(p * 70 - i * 11); if (n > 0) txt(s.slice(0, n), 1.4, 2.2 + i * 2.9, 1.9, i === 0 ? '#fff' : i === 3 && tmp.fixed ? '#ffd23f' : '#4ef08a', 'left', 600); }); el(20.6, 13.6, 1.8, 1.9, '#d6264e'); po([[20.6, 12], [18.8, 10.6], [20.4, 10.8]], '#5fae54'); po([[20.6, 12], [22.4, 10.6], [20.8, 10.8]], '#5fae54'); }); } },
    keyboard: { ms: 3600, f: ['Typing speed up: research +2 for 3 hours', '打字飞快：3 小时内每次科研 +2'], d: { mood: 8, energy: -1 }, say: ['Clack clack clack. The neighbours know.', '哒哒哒，邻居都知道我在打字'], go: function () { buff('keys', 3); },
      pose: function (p, t) { return [[4.6 + wob(t, 130, 1), 18 - Math.abs(wob(t, 55, 0.9))], [13.4 + wob(t, 170, 1), 18 - Math.abs(wob(t, 68, 0.9))]]; }, o: function (o) { face(o, 'happy'); o.glint = true; },
      back: function (p, t) { for (var i = 0; i < 9; i++) { var q = (t / 800 + i / 9) % 1; al(1 - q, function () { at(-3 + i * 3, 15 - Math.sin(q * 2.6) * 17, function () { rr(-1.3, -1.3, 2.6, 2.6, 0.5, ['#ffffff', '#d5d9e0'], '#a9b0ba', 0.12); txt('QWERTYJLZ'[i], 0, 0.1, 1.5, COL4[i % 4]); }, 1, q * 5 + i); }); } }, over: function (p, t) { rr(0.2, 18.8, 17.6, 4.4, 0.7, soft2('#3a3f4b')); for (var r = 0; r < 3; r++) for (var c = 0; c < 12; c++) { var up = (c * 5 + r * 3 + Math.floor(t / 70)) % 11 === 0; rr(0.9 + c * 1.37, 19.3 + r * 1.2 + (up ? 0.3 : 0), 1.15, 0.95, 0.2, 'hsl(' + ((c * 26 + r * 20 + t / 7) % 360 | 0) + ',85%,' + (up ? 82 : 62) + '%)'); } } },
    scope: { ms: 3800, f: ['Builds fail less while you own it', '有它在，做项目更容易成功'], d: { mood: 8, energy: -2 }, say: ['A clean square wave. Beautiful.', '多干净的方波，太美了'],
      pose: function (p, t) { return [[4.4, 18], [15.8, 14 + wob(t, 200, 0.4)]]; }, prop: function () { hold('scope', 1.5, 2.4, 15); }, over: function (p, t) { ln([15.8, 14, 17.6, 11.4], '#23252b', 0.7); ln([17.6, 11.4, 18.2, 10.4], '#c9ced6', 0.3); },
      front: function (p, t) { screenUp(p, 21, -5, 24, 16, ['#0d2a3a', '#071722'], function () { var i; for (i = 1; i < 6; i++) { ln([i * 4, 0, i * 4, 16], '#ffffff1f', 0.12); if (i < 4) ln([0, i * 4, 24, i * 4], '#ffffff1f', 0.12); } var m = Math.floor(p * 3.99); ctx.beginPath(); for (i = 0; i <= 96; i++) { var x = i / 4, w = x * 1.1 - t / 160, y = m === 0 ? (Math.sin(i * 12.9) * 43758.5 % 1) * 3 : m === 1 ? Math.sin(w) * 4.5 : m === 2 ? Math.sin(w) * 3.6 + Math.sin(w * 3) * 1.4 : Math.sin(w) > 0 ? 4 : -4; ctx.lineTo(x, 8 - y); } done(null, m === 3 ? '#4ef08a' : '#ffe14d', 0.45); txt(['noise', 'sine', '+3f', 'square'][m], 3.4, 1.8, 1.8, '#9fd4ff'); }); } },
    cassette: { ms: 3800, f: ['Make a mixtape for a friend', '给朋友录盘磁带'], d: { mood: 10 }, say: function () { var f = FRIENDS_BY_ID(tmp.mix); return ['A mixtape for ' + f[1] + '.', '给' + f[2] + '录一盘']; }, go: function () { tmp.mix = lonelyFriend(); var o = friend(tmp.mix); o.close = Math.min(100, o.close + 4); },
      pose: function (p, t) { return [[0.8, 11 - Math.abs(wob(t, 180, 2))], [15, 16]]; }, o: function (o, p, t) { face(o, 'happy'); o.rot = wob(t, 180, 0.07); }, front: function (p, t) { at(26, 25.6, function () { rr(-9, -11, 18, 11, 0.8, soft2('#4a3a30', 0.14)); rr(-8, -10, 16, 5.6, 0.4, ['#f3e6c8', '#d9c89c']); [-4, 4].forEach(function (x, k) { el(x, -7.2, 2.4 - k * 0.5 + p * (k ? 0.8 : -0.8), 2.4 - k * 0.5 + p * (k ? 0.8 : -0.8), '#3a2a22'); at(x, -7.2, function () { for (var i = 0; i < 3; i++) { ctx.rotate(Math.PI * 2 / 3); ln([0, 0, 0, 1.1], '#fff', 0.4); } }, 1, t / 300); }); [-6, 1].forEach(function (x, k) { rr(x, -3.8, 5.4, 3, 0.3, '#fff3cf'); var a = -0.9 + Math.abs(wob(t, 90 + k * 37)) * 1.8; ln([x + 2.7, -1, x + 2.7 + Math.sin(a) * 2.2, -1 - Math.cos(a) * 2.2], '#c0392b', 0.24); }); if (Math.floor(t / 400) % 2) el(8, -9.2, 0.5, 0.5, '#ff3a2a'); }); tune(t, 20, 11, 3, 12); } },
    polaroid: { ms: 4000, f: ['An instant photo for the album', '拍一张放进相册'], d: { mood: 9 }, say: ['Shake it. You are not supposed to, but still.', '甩一甩，其实不该甩，但就是想甩'], go: function () { snap('walk', 'Instant photo at home', '在家拍的拍立得'); },
      pose: function (p, t) { return p < 0.3 ? [[4.8, 9.6], [13.2, 9.6]] : [[3, 19.6], [15.6, 11 + wob(t, 60, p < 0.75 ? 1.6 : 0)]]; }, o: function (o, p) { face(o, 'happy'); if (p < 0.3) o.look = 0; },
      over: function (p, t) { if (p < 0.3) hold('polaroid', 2.2, 4.6, 5); else { hold('polaroid', 1.4, -0.4, 16); var k = ez(0.3, 0.42, p), dv = ez(0.5, 0.9, p); at(17.4, 8.6 + wob(t, 60, p < 0.75 ? 1.6 : 0), function () { rr(-4, -4.4, 8, 9.4, 0.4, '#fff', '#cfcac0', 0.14); rect(-3.2, -3.6, 6.4, 6, '#4a5560'); al(dv, function () { ctx.save(); ctx.beginPath(); ctx.rect(-3.2, -3.6, 6.4, 6); ctx.clip(); rect(-3.2, -3.6, 6.4, 6, ['#8fd0f5', '#ffe6b8']); at(-2.3, -3, function () { drawSpriteHead(); }, 0.26); ctx.restore(); }); }, k, 0.12); } }, front: function (p) { if (p > 0.24 && p < 0.32) al(1 - (p - 0.24) / 0.08, function () { rect(-60, -50, 140, 90, '#fff'); }); } },
    flipper: { ms: 3800, f: ['Flips a random device at home', '随机控制家里一个电器'], d: { mood: 9, energy: -1 }, say: function () { return tmp.flip ? ['Hehe. That was me. ' + tmp.flip[0], '嘿嘿，是我干的。' + tmp.flip[1]] : ['Nothing to hack yet. Buy a smart plug.', '家里没东西可控制，先买个智能插座']; },
      go: function () { var a = []; if (S.devices.includes('light')) a.push(function () { var on = !lampLit(); S.lamp = on ? 100 : 0; S.autoLight = false; tmp.flip = on ? ['Lamp on.', '灯开了。'] : ['Lamp off.', '灯关了。']; }); if (S.devices.includes('plug')) a.push(function () { S.plugOn = !S.plugOn; tmp.flip = S.plugOn ? ['TV on.', '电视开了。'] : ['TV off.', '电视关了。']; }); tmp.flip = null; if (a.length) pick(a)(); },
      pose: function (p) { return [[5, 18.4], [12.8, 17.6]]; }, prop: function () { hold('flipper', 2.1, 4.8, 13); }, over: function (p, t) { arcs(14.6, 15.6, t, '#ff8a3d', 3, 10, -0.8, 0.8); }, front: function (p, t) { var q = p * 2.2 % 1, x = 18 + q * 22, y = 14 - Math.sin(q * Math.PI) * 17; pa('M14 24.6C20 22.8 26 26 32 24.4S42 24 46 25V28H14Z', '#5fc0f0aa'); at(x, y, function () { pa('M-5 0.6C-3.4 -2.6 1.6 -3.2 4.4 -0.8L6.4 -0.2L4.4 0.8C1.6 2.4 -2 2 -5 0.6Z', ['#ff9a4a', '#e06a1a'], null, 0, -3, 2.2); po([[-0.6, -2.2], [0.4, -4.6], [1.6, -2]], '#e06a1a'); po([[-4.8, 0.5], [-7.4, -1.4], [-6.4, 0.7], [-7.4, 2.4]], '#e06a1a'); el(3.2, -0.7, 0.4, 0.4, '#fff'); el(3.3, -0.7, 0.2, 0.2, '#222'); }, 1, (q - 0.5) * 2); } },
    espscreen: { ms: 3600, f: ['A tiny desk buddy: tells you his needs', '桌面小伙伴：告诉你他缺什么'], d: { mood: 9 }, say: function () { var k = ['hunger', 'mood', 'energy', 'clean'].sort(function (a, b) { return S[a] - S[b]; })[0]; return ['It says ' + NAMES[k][0] + ' is lowest: ' + Math.round(S[k]) + '%.', '它说' + NAMES[k][1] + '最低：' + Math.round(S[k]) + '%']; },
      pose: function () { return [[4.6, 18.6], [13.4, 18.6]]; }, o: function (o) { face(o, 'happy'); }, over: function (p, t) { rr(3.6, 11.8, 10.8, 8.4, 0.9, soft2('#353940')); ctx.save(); ctx.beginPath(); ctx.rect(4.4, 12.6, 9.2, 6.6); ctx.clip(); rect(4.4, 12.6, 9.2, 6.6, ['#123c46', '#0a232a']); var b = Math.floor(t / 130) % 14 === 0 ? 0.15 : 1; if (p < 0.6) { var lx = wob(t, 380, 0.8); [7, 11].forEach(function (x) { rr(x - 1.1 + lx, 15.4 - 1.4 * b, 2.2, 2.8 * b, 0.8, '#5fe6d0'); }); pa('M8.2 17.6C8.6 18.3 9.4 18.3 9.8 17.6', null, '#5fe6d0', 0.3); } else ['hunger', 'mood', 'energy', 'clean'].forEach(function (k, i) { var hh = 5 * S[k] / 100 * ez(0.6, 0.75, p); rr(5.3 + i * 2.1, 18.8 - hh, 1.5, hh, 0.3, COL4[i]); }); ctx.restore(); }, front: function (p, t) { if (p < 0.6) at(17, 8 - (t / 900 % 1) * 5, function () { icon('heart', -2.5, -2.5); }, 0.6); } },
    /* ---- smart home */
    light: { ms: 1500, pose: function (p) { var k = hump(0, 1, p); return [[2.6, 20], [14.6, 19 - k * 12]]; }, o: function (o, p) { o.mouth = 'happy'; o.look = 0.6; }, abs: function (p, t) { var on = lampLit(); if (on) { arcs(55.5, 6, t, '#ffe9a0', 3, 18); for (var i = 0; i < 6; i++) { var w = i * 1.05 + t / 700; al(1 - p, function () { ln([55.5 + Math.cos(w) * 4, 7 + Math.sin(w) * 4, 55.5 + Math.cos(w) * (6 + p * 8), 7 + Math.sin(w) * (6 + p * 8)], '#ffd94a', 0.5); }); } } else steam(55, 8, t, 2, 5); } },
    heater: { ms: 3000, x: { home: 21 }, pose: function (p, t) { return S.heater ? [[0.4, 15.4 + wob(t, 90, 0.35)], [4.4, 16.6 - wob(t, 90, 0.35)]] : [[4.6, 13.4], [13.4, 13.4]]; }, o: function (o, p, t) { o.look = -0.7; if (S.heater) face(o, 'happy', p > 0.4); else { o.mouth = 'open'; o.dx = Math.sin(t / 25) * 0.35; } },
      back: function () { if (S.heater) glow(2, 14, 20, '#ff8a4a', 0.6); }, front: function (p, t) { if (S.heater) for (var i = 0; i < 4; i++) { var q = (t / 1300 + i / 4) % 1; al(Math.sin(q * Math.PI), function () { pa('M0 0c-1.4 -1.4 1.4 -2.4 0 -4', null, '#ff7a3a', 0.6); }); ctx.save(); ctx.translate(-14 + q * 14, 8 + i * 3); al(Math.sin(q * Math.PI) * 0.8, function () { pa('M0 0c1.4 -1 2.4 1 3.8 0', null, '#ff9a5a', 0.5); }); ctx.restore(); } else { rr(4.6, 12.4, 8.8, 2.4, 1.1, soft2('#d2493c')); rr(10.8, 13.6, 2, 5, 0.8, soft2('#d2493c')); for (var k = 0; k < 2; k++) { var q2 = (t / 1000 + k / 2) % 1; al(0.7 * (1 - q2), function () { el(9 + q2 * 5, 11.6 - q2 * 2, 1 + q2 * 1.6, 0.7 + q2, '#ffffff'); }); } } } },
    echo: { ms: 3800, x: { home: 47 }, d: { mood: 12, energy: -2 }, run: 'dance', say: function () { return ['♪ ' + (tmp.sg || song())[2], '♪ ' + (tmp.sg || song())[2]]; }, go: function () { tmp.sg = song(); S.lastSong = tmp.sg[0]; S.plays++; daily().play++; earn(3); var g = tmp.sg; setTimeout(function () { nowPlaying(g); }, 900); },
      pose: function (p, t) { var q = Math.floor(t / 260) % 2; return q ? [[0, 8], [16, 19]] : [[2, 19], [18, 8]]; }, o: function (o, p, t) { face(o, 'happy'); o.dy = -Math.abs(wob(t, 130, 1.2)); o.rot = wob(t, 260, 0.06); }, abs: function (p, t) { arcs(67.4, 45, t, '#55cce5', 4, 12); for (var i = 0; i < 10; i++) { var w = i / 10 * Math.PI * 2 + t / 300; glow(67.4 + Math.cos(w) * 3, 44.8 + Math.sin(w) * 1, 1.4, i % 3 ? '#3fd0ff' : '#ffffff', 0.9); } at(66, 42, function () { tune(t, 0, 0, 4, 26); }); al(0.35, function () { for (var k = 0; k < 4; k++) { var a = t / 900 + k * 1.57; el(48 + Math.cos(a) * 22, 66 + Math.sin(a) * 3, 4, 1.4, COL4[k]); } }); } },
    screen: { ms: 2000, x: { home: 44 }, end: function () { M.hub(); }, pose: function (p, t) { return [[2.6, 20], [-3 + 2 + (p * 3 % 1 < 0.3 ? 1 : 0), 10]]; }, o: function (o) { o.look = -0.7; },
      abs: function (p, t) { var k = ez(0, 0.2, p); at(37, 27.5, function () { rr(-13, -10, 26, 20, 1.6, soft2('#353940'), '#ffffff', 0.3); ctx.save(); ctx.beginPath(); ctx.rect(-11.6, -8.6, 23.2, 17.2); ctx.clip(); rect(-12, -9, 24, 18, ['#1f8574', '#0d3b34']); var pg = p * 3, n = Math.min(2, Math.floor(pg)), sl = n < 2 ? ez(0.7, 1, pg - n) : 0; ctx.translate(-(n + sl) * 23.2, 0); txt(S.temperature.toFixed(1) + '°', 0, -1.4, 7, '#d8fff5', 'center', 800); txt(L2('Living room', '客厅温度'), 0, 4.4, 2.2, '#9fe6d6'); at(23.2, 0, function () { el(0, -1.6, 4, 4, lampLit() ? '#ffe27a' : '#3f6a62'); if (lampLit()) glow(0, -1.6, 9, '#ffe27a', 0.6); rr(-1.6, 1.8, 3.2, 2.4, 0.5, '#c9ced6'); txt(L2('Lights', '灯光'), 0, 6, 2.2, '#9fe6d6'); }); at(46.4, 0, function () { for (var i = 0; i < 8; i++) { var hh = 3 + Math.abs(Math.sin(i * 1.7 + t / 600)) * 7; rr(-9 + i * 2.3, 4 - hh, 1.5, hh, 0.5, i % 2 ? '#5fe6d0' : '#ffd23f'); } txt(L2('Energy', '用电'), 0, 6, 2.2, '#9fe6d6'); }); ctx.restore(); }, 0.38 + 0.62 * k); } },
    air: { ms: 3200, x: { home: 52 }, d: { mood: 2 }, go: function () { if (S.clean < 50) S.clean = clamp(S.clean + 8); }, pose: function (p, t) { return S.clean >= 50 ? [[3.6, 14], [14.4, 14]] : [[2.6, 20], [10.6, 10.8]]; }, o: function (o, p) { if (S.clean >= 50) { face(o, 'happy', true); o.sy = 1 + hump(0.1, 0.7, p) * 0.03; } else o.mouth = 'sad'; },
      abs: function (p, t) { var good = S.clean >= 50, i; for (i = 0; i < 18; i++) { var q = (t / 1800 + i / 18) % 1, a = i * 2.1 + q * 5, r = (1 - q) * 24; al(q, function () { el(49.7 + Math.cos(a) * r, 30.4 + Math.sin(a) * r * 0.6, 0.5, 0.5, good ? '#6fce9a' : '#c98f3a'); }); } var k = ez(0, 0.15, p) * (1 - ez(0.92, 1, p)); at(49.7, 16, function () { el(0, 0, 9, 9, '#ffffff', '#c9ced6', 0.4); ['#46c06f', '#ffd23f', '#e0453a'].forEach(function (c, n) { ctx.beginPath(); ctx.arc(0, 1.6, 6.4, Math.PI * (1 + n / 3), Math.PI * (1 + (n + 1) / 3)); done(null, c, 1.6); }); var w = -Math.PI / 2 + (good ? -0.95 : 0.85) * ez(0.15, 0.5, p) + wob(t, 90, 0.05); ln([0, 1.6, Math.cos(w) * 5, 1.6 + Math.sin(w) * 5], '#23252b', 0.5); txt(good ? 'CO₂ 480' : 'TVOC 912', 0, 5.4, 1.9, '#33363f'); }, k); } },
    plug: { ms: 2200, x: { home: 76 }, pose: function (p) { return [[2.8, 20], [p < 0.3 ? 15.6 : 14.4, p < 0.3 ? 17.8 : 12]]; }, o: function (o, p) { o.mouth = p < 0.3 ? 'flat' : 'open'; }, abs: function (p, t) { var q; if (p < 0.35) { sparks(t, 91.4, 53, 5, 6, '#ffe14d'); pa('M89 48L91.6 44.6L91 47.4H93.4L90.6 51.6L91.4 48.6Z', '#ffd23f', '#b8860b', 0.16); } q = ez(0.1, 0.45, p); if (q < 1) { glow(91.4 - q * 12, 51 - Math.sin(q * 2) * 6, 3.4, '#57c7ff', 0.9); } ctx.save(); ctx.beginPath(); ctx.rect(69.4, 32.8, 18.4, 11.8); ctx.clip(); if (S.plugOn && p > 0.4 && p < 0.8) { for (var i = 0; i < 90; i++) rect(69.4 + (i * 7.7 + t) % 18.4, 32.8 + (i * 3.3 + t / 3) % 11.8, 1.2, 0.4, i % 2 ? '#ffffff' : '#1b1b22'); } if (!S.plugOn && p < 0.7) { var k = 1 - ez(0.3, 0.7, p); rect(69.4, 32.8, 18.4, 11.8, '#0d1016'); el(78.6, 38.7, 9 * k + 0.2, Math.max(0.12, 0.3 * k), '#ffffff'); } ctx.restore(); } },
    ha: { ms: 2000, x: { workshop: 52 }, end: function () { M.ha(); }, pose: function (p, t) { return [[2.6, 20], [16.6, 12 + wob(t, 120, 0.5)]]; }, o: function (o) { o.look = 0.7; o.mouth = S.haDown ? 'sad' : 'happy'; },
      abs: function (p, t) { var k = ez(0, 0.2, p) * (1 - ez(0.93, 1, p)), bad = S.haDown; at(58, 14, function () { po([[0, -8], [9, -1], [6.6, -1], [6.6, 7], [-6.6, 7], [-6.6, -1], [-9, -1]], bad ? ['#e0503f', '#8f2a22'] : ['#4fc3f7', '#1f8fd0']); [[0, -3], [-3.4, 2.4], [3.4, 1.4]].forEach(function (q) { ln([0, 5.4, q[0] * 0.5, 2.6, q[0], q[1]], '#fff', 0.6); el(q[0], q[1], 1.2, 1.2, null, '#fff', 0.5); }); }, k); for (var i = 0; i < 6; i++) { var q = (t / 700 + i / 6) % 1; el(72 - q * 12, 24 + i * 5 - q * (12 + i * 4), 0.6, 0.6, bad ? '#ff5a4a' : COL4[i % 4]); } } },
    /* ---- furniture */
    shelf: { ms: 3400, x: { home: 64 }, d: { mood: 6, energy: -2 }, say: function () { return pick([['Fugui, you poor thing. — To Live', '福贵儿，你好惨 ——《活着》'], ['One tree becomes a forest. — The Secrets of Plants', '独木成林 ——《植物的奥秘》'], ["How's the Elephant's Foot doing now? — Chernobyl", '大象腿现在怎么样了 ——《切尔诺贝利》']]); },
      pose: function (p) { return p < 0.28 ? [[2.6, 20], [15, 8]] : [[3.4, 19.4], [14.6, 19.4]]; }, o: function (o, p) { o.mouth = p < 0.3 ? 'flat' : 'happy'; o.look = p < 0.28 ? 0.7 : wob(p, 0.03, 0.5); }, over: function (p, t) { if (p < 0.3) return; var k = ez(0.3, 0.38, p); at(9, 15.4, function () { pa('M0 0.8C-2 -0.2 -5 -0.2 -6.8 0.4V7C-5 6.4 -2 6.4 0 7.4C2 6.4 5 6.4 6.8 7V0.4C5 -0.2 2 -0.2 0 0.8Z', ['#c9605a', '#8e3530'], null, 0, 0, 7.4); pa('M0 1.1C-1.8 0.3 -4.6 0.3 -6.2 0.8V0.2C-4.6 -0.5 -1.8 -0.5 0 0.5C1.8 -0.5 4.6 -0.5 6.2 0.2V0.8C4.6 0.3 1.8 0.3 0 1.1Z', '#fbf8ef'); ln([0, 0.9, 0, 7.2], '#5a1f1b', 0.25); var q = (t / 900) % 1; if (q < 0.5) { var w = Math.cos(q * 2 * Math.PI) * 6; po([[0, 0.4], [w, -0.2 - Math.sin(q * 2 * Math.PI) * 2.4], [w, 5.6 - Math.sin(q * 2 * Math.PI) * 2.4], [0, 6.6]], '#fffdf4', '#d9d2bd', 0.1); } }, k); }, abs: function (p, t) { if (p < 0.3) { var q = ez(0.08, 0.3, p); at(79 - q * 7, 12 + q * 34, function () { rr(-1, -3, 2, 6, 0.3, soft2('#c9605a')); }, 1 + q * 0.5, -q * 1.4); } }, front: function (p, t) { if (p > 0.4) for (var i = 0; i < 3; i++) { var q = (t / 1900 + i / 3) % 1; al(Math.sin(q * Math.PI), function () { txt(['字', 'A', '…'][i], 4 + i * 5 + wob(t + i * 500, 400), 14 - q * 18, 3, '#a9794d'); }); } } },
    rug: { ms: 3400, x: { home: 40 }, d: { mood: 7, energy: 3 }, f: ['Roll about on it', '在上面打滚'], say: ['Do not judge me. It is a good rug.', '别笑，这地毯真的舒服'], pose: function () { return [[-1.4, 11], [19.4, 11]]; }, o: function (o, p) { var k = ez(0, 0.12, p) * (1 - ez(0.88, 1, p)), r = p < 0.5 ? ez(0.12, 0.5, p) : 1 - ez(0.5, 0.88, p); face(o, 'happy', p > 0.12 && p < 0.88); o.rot = -Math.PI / 2 * k; o.dy = -0.8 * k; o.dx = -1 * k + r * 12; o.spin = r * Math.PI * 2; o.flat = k; }, front: function (p, t) { sparks(t, 9, 20, 3, 9, '#ff9ac0'); } },
    box: { ms: 3000, x: { home: 134 }, f: ['Tidy up: Tidy +15, once a day', '收纳整理：整洁 +15，每天一次'], d: { mood: 3 }, say: function () { return tmp.tid ? ['Everything in its box.', '全都收进盒子里了'] : ['Already tidied today. Just admiring it.', '今天收拾过了，欣赏一下']; }, go: function () { tmp.tid = S.tidyDay !== dayKey(); if (tmp.tid) { S.tidyDay = dayKey(); S.clean = clamp(S.clean + 15); } open('box', 2700); }, pose: function (p, t) { var q = p * 4 % 1; return [[4 + q * 6, 19 - Math.sin(q * 3) * 8], [10 + q * 6, 19 - Math.sin(q * 3) * 8]]; }, o: function (o) { o.look = 0.7; o.mouth = 'happy'; },
      abs: function (p, t) { for (var i = 0; i < 5; i++) { var q = (p * 5 - i) / 1.2; if (q <= 0 || q >= 1) continue; at(140 + q * 13, 56 - Math.sin(q * Math.PI) * 26 - q * 9, function () { if (i === 0) el(0, 0, 2, 2, soft2('#e0453a')); else if (i === 1) rr(-2.4, -1.4, 4.8, 2.8, 0.4, soft2('#5f86ba')); else if (i === 2) at(-2, -2, MINI.nokia, 1); else if (i === 3) pa('M-2 -2L2 -2L1.4 2.4H-1.4Z', soft2('#6fce74')); else star5(0, 0, 2.2, '#ffd23f'); }, 1, q * 6); } } },
    desklamp: { ms: 2400, x: { lab: 24 }, d: { mood: 2 }, go: function () { S.deskOn = !S.deskOn; toast(S.deskOn ? 'Desk lamp on · research +1' : 'Desk lamp off', S.deskOn ? '台灯开了 · 科研 +1' : '台灯关了'); }, pose: function (p) { return [[2.6, 20], [p < 0.4 ? 16.6 : 14, p < 0.4 ? 14 : 18]]; }, o: function (o) { o.look = 0.7; }, abs: function (p, t) { if (S.deskOn) { var s = ez(0.2, 0.5, p); al(0.55, function () { po([[38, 37], [41.6, 36.4], [42 + 20 * s, 62], [38 - 16 * s, 62]], ['#ffefb8', '#ffefb800']); }); for (var i = 0; i < 2; i++) { var a = t / (170 + i * 40) + i * 2; at(40 + Math.cos(a) * 5, 33 + Math.sin(a * 1.3) * 3, function () { var f = Math.abs(wob(t, 30)); el(-0.6, 0, 0.7 * f + 0.1, 0.6, '#d9c9a5'); el(0.6, 0, 0.7 * f + 0.1, 0.6, '#d9c9a5'); el(0, 0, 0.2, 0.5, '#5a4a3a'); }); } } else if (p < 0.5) glow(39.6, 38, 8 * (1 - p * 2) + 0.1, '#ffe39a', 0.8); } },
    dishwasher: { ms: 4200, x: { kitchen: 38 }, say: ['Best 150 coins I ever spent.', '花得最值的 150 金币'], pose: function (p) { var q = p * 6 % 1; return p < 0.4 ? [[2 - q * 3, 19 - Math.sin(q * 3) * 6], [6 - q * 3, 20 - Math.sin(q * 3) * 6]] : [[4, 13.6], [14, 13.6]]; }, o: function (o, p) { o.look = p < 0.4 ? -0.8 : 0; o.mouth = 'happy'; },
      abs: function (p, t) { var i, dr = ez(0, 0.1, p) * (1 - ez(0.4, 0.5, p)) + ez(0.9, 0.96, p) * 0.4; rr(28, 49.8, 9.2, 9.4, 0.3, '#2b333c'); if (p > 0.45) { ctx.save(); ctx.beginPath(); ctx.rect(28, 49.8, 9.2, 9.4); ctx.clip(); rect(28, 49.8, 9.2, 9.4, ['#9fdcf7', '#4f9ed0']); at(32.6, 54.6, function () { for (i = 0; i < 10; i++) { ctx.rotate(Math.PI / 5); ln([0, 0, 1.6, 2.6, 1, 6], '#ffffffaa', 0.3); } }, 1, t / 160); for (i = 0; i < 8; i++) { var q = (t / 700 + i / 8) % 1; el(28.6 + i * 1.1, 59 - q * 9, 0.5, 0.5, '#ffffffcc'); } ctx.restore(); } [51.6, 55.4].forEach(function (y) { for (i = 0; i < 4; i++) if (p * 10 > i + (y > 53 ? 1 : 0)) el(29.6 + i * 2, y, 0.5, 1.5, '#ffffff', '#c3cad2', 0.12); });
        if (dr > 0.02) po([[27.4, 59.6], [37.8, 59.6], [37.8 + dr * 2, 59.6 + dr * 5], [27.4 - dr * 2, 59.6 + dr * 5]], ['#f1f3f5', '#aab1ba'], '#8a9099', 0.16); if (dr < 0.98) al(1 - dr, function () { rr(27.4, 49.6, 10.4, 10, 0.4, p > 0.45 ? '#f1f3f544' : ['#f1f3f5', '#c6cbd1'], '#a3a9b1', 0.16); });
        for (i = 0; i < 3; i++) { var k = p * 7.5 - i; if (k > 0 && k < 1) at(33 - k * 1, 41 - Math.sin(k * Math.PI) * 7 + k * 12, function () { icon('dish', -3.5, -1); }, 1, k * 5); } if (p > 0.88) steam(29, 50, t, 5, 16); } },
    hFood: { ms: 2600, x: { home: 22 }, pose: function (p, t) { return [[3, 18], [-1 + wob(t, 60, 0.4), 9]]; }, o: function (o) { o.look = -0.8; o.mouth = 'happy'; }, over: function (p, t) { at(-2.2, 7.4 + wob(t, 60, 0.4), function () { rr(-2, -2.6, 4, 5.2, 0.5, ['#ffd98a', '#e8a93a']); el(0, 0, 1.1, 1.1, '#7a4a1c'); for (var i = 0; i < 6; i++) { ctx.rotate(Math.PI / 3); el(0, -1.5, 0.35, 0.6, '#ffef9a'); } }, 1, -1.9); }, abs: function (p, t) { for (var i = 0; i < 10; i++) { var q = (t / 700 + i / 10) % 1; el(20 - q * 1 + (i % 3) * 0.7, 45 + q * q * 11, 0.35, 0.6, i % 2 ? '#3a2a22' : '#d9a34a'); } } },
    hWater: { ms: 2600, x: { home: -11 }, pose: function (p) { return [[12.6, 9.6], [17.8, 8.6]]; }, o: function (o) { o.look = 0.8; }, abs: function (p, t) { at(6, 40, function () { pa('M-3 -3H4L3.4 3.4H-2.4Z', ['#e8f6ffcc', '#9fd4f0cc'], '#7fb4d0', 0.2, -3, 3.4); }, 1, 0.9 + hump(0, 1, p) * 0.3); rr(5.8, 42, 1.1, 5, 0.4, '#7cc8f0'); var h = 5 * ez(0.1, 0.9, p); rr(5.55, 52.4 - h, 1.6, h, 0.4, '#5fb6e6'); for (var i = 0; i < 3; i++) { var q = (t / 600 + i / 3) % 1; el(6.1 + i * 0.3, 52 - q * h, 0.25, 0.25, '#e4f7ff'); } } },
    hClean: { ms: 2800, x: { home: 22 }, pose: function (p, t) { return [[0 + wob(t, 80, 2.2), 17], [13, 19]]; }, o: function (o) { o.look = -0.8; }, abs: function (p, t) { var x = 15 + wob(t, 80, 5); at(x, 56, function () { rr(-0.5, -9, 1, 7, 0.4, soft2('#c98a50')); rr(-2.4, -2.4, 4.8, 1.8, 0.4, soft2('#3f86d0')); for (var i = 0; i < 6; i++) ln([-2 + i * 0.8, -0.6, -2.2 + i * 0.85, 1.6], '#ffd98a', 0.3); }, 1, wob(t, 80, 0.25)); for (var i = 0; i < 8; i++) { var q = (t / 700 + i / 8) % 1; al(0.7 * (1 - q), function () { el(9 + i * 1.8, 57 - q * 8, 0.6 + q, 0.5 + q * 0.8, '#e4cf9e'); }); } if (p > 0.7) sparks(t, 15, 53, 6, 9); } },
    /* ---- outfits: each one has a move of its own */
    o0: { ms: 2600, say: ['Black jacket. Never fails.', '黑夹克，永不出错'], pose: function (p) { return p < 0.5 ? [[6.4, 13.6], [11.6, 13.6]] : [[2.6, 20], [12.4, 12]]; }, o: function (o, p) { face(o, 'happy'); if (p < 0.4) o.sx = Math.cos(p / 0.4 * Math.PI * 2); }, over: function (p) { var y = -12 + ez(0.4, 0.62, p) * 18.4; if (p > 0.4) { rr(4.2, y, 4.3, 3, 0.9, ['#2b2d34', '#0b0c10']); rr(9.5, y, 4.3, 3, 0.9, ['#2b2d34', '#0b0c10']); ln([8.4, y + 0.9, 9.6, y + 0.9], '#0b0c10', 0.5); if (p > 0.62) { var g = ez(0.62, 0.8, p); po([[4.6 + g * 7, y + 0.2], [5.6 + g * 7, y + 0.2], [4.8 + g * 7, y + 2.8], [3.9 + g * 7, y + 2.8]], '#ffffffaa'); } } }, front: function (p, t) { if (p > 0.62) sparks(t, 9, 7, 4, 12); } },
    o1: { ms: 2800, say: ['Bring it on, British wind.', '来吧，英国的妖风'], pose: function (p, t) { return [[2.2, 19.6], [14.2, 4.8 - wob(t, 60, 0.3)]]; }, o: function (o, p, t) { o.rot = -0.12 + wob(t, 110, 0.03); o.mouth = 'open'; }, front: function (p, t) { for (var i = 0; i < 9; i++) { var q = (t / 520 + i * 0.31) % 1, y = -4 + i * 3.4; al(Math.sin(q * Math.PI), function () { ctx.beginPath(); ctx.moveTo(32 - q * 50, y); ctx.quadraticCurveTo(37 - q * 50, y - 2, 42 - q * 50, y); done(null, '#ffffff', 0.5); if (i % 3 === 0) at(30 - q * 50, y + 2, function () { pa('M0 0C0.8 -1.6 2.6 -1.6 3.4 0C2.6 1 0.8 1 0 0Z', '#d98a3a'); }, 1, t / 90); }); } } },
    o2: { ms: 3000, say: ['Summer: two weeks, blink and you miss it.', '英国的夏天就两周，眨眼就没'], pose: function (p, t) { return [[2.4, 20], [12.6, 12 + Math.abs(wob(t, 200, 0.8))]]; }, o: function (o, p) { o.mouth = (p * 8 | 0) % 2 ? 'open' : 'happy'; }, over: function (p, t) { at(12.6, 9.4 + Math.abs(wob(t, 200, 0.8)), function () { rr(-0.3, 0, 0.6, 3.4, 0.2, '#e8cf9e'); rr(-1.5, -4.4 + p * 3, 3, 4.6 - p * 3, 1.2, ['#ff8a5a', '#ff4f7a']); }); }, back: function (p, t) { at(26, -3, function () { glow(0, 0, 14, '#fff3b0', 0.9); el(0, 0, 4, 4, ['#ffe27a', '#ffb52e']); for (var i = 0; i < 10; i++) { ctx.rotate(Math.PI / 5); po([[-0.6, -5], [0.6, -5], [0, -8]], '#ffc53f'); } }, 1, t / 900); } },
    o3: { ms: 3400, perk: ['Research +2 while worn', '穿着做科研 +2'], say: ['For science. Mostly for the photo.', '为了科学，主要为了拍照'], pose: function (p) { return [[4, 17], [14 - ez(0.15, 0.3, p) * 3.6, 14 - ez(0.15, 0.3, p) * 3]]; }, o: function (o, p) { o.mouth = p > 0.7 ? 'open' : 'flat'; o.glint = true; }, over: function (p, t) { function flask(x, y, c, lv, r) { at(x, y, function () { pa('M-0.8 -5H0.8V-2.4L3.2 2.4C3.5 3.2 3.1 3.6 2.6 3.6H-2.6C-3.1 3.6 -3.5 3.2 -3.2 2.4L-0.8 -2.4Z', '#ffffff66', '#9fb4c4', 0.24); pa('M-' + (0.8 + lv * 1.4) + ' ' + (2.4 - lv * 3.4) + 'H' + (0.8 + lv * 1.4) + 'L3 2.6C3.2 3.2 3 3.4 2.6 3.4H-2.6C-3 3.4 -3.2 3.2 -3 2.6Z', c); }, 1, r); } var k = ez(0.2, 0.6, p); flask(4, 17.4, k > 0.5 ? '#a06be0' : '#57c7ff', 0.4 + k * 0.5, 0); flask(14.4 - ez(0.15, 0.3, p) * 3.6, 11.6 - ez(0.15, 0.3, p) * 3, '#ff6fae', 0.9 - k * 0.8, -1.9 * ez(0.15, 0.3, p) * (1 - ez(0.62, 0.75, p))); if (p > 0.3 && p < 0.62) rr(5.4, 9.6, 0.7, 5, 0.3, '#ff6fae'); for (var i = 0; i < 6; i++) { var q = (t / 800 + i / 6) % 1; if (p > 0.35) al(1 - q, function () { el(3 + i * 0.5 + wob(t + i * 300, 200, 0.6), 12 - q * 12, 0.6 + q, 0.6 + q, '#d8b4ff'); }); } if (p > 0.7) al(1 - ez(0.75, 1, p), function () { for (var j = 0; j < 6; j++) el(4 + Math.cos(j) * 5 * p, 8 + Math.sin(j) * 4 * p, 3, 2.6, '#b78bffaa'); }); } },
    o4: { ms: 3200, perk: ['Sleep restores more', '穿着睡觉恢复更多'], say: ['Work from bed. The dream.', '床上办公，人生理想'], pose: function (p) { var k = hump(0.05, 0.55, p); return [[2.4 - k * 2, 19 - k * 14], [15.6 + k * 2, 19 - k * 14]]; }, o: function (o, p) { face(o, p < 0.55 ? 'open' : 'flat', true); o.dy = -hump(0.05, 0.55, p) * 0.6; o.rot = ez(0.6, 0.9, p) * 0.14; }, back: function (p, t) { for (var i = 0; i < 8; i++) al(0.4 + 0.6 * Math.abs(wob(t + i * 400, 400)), function () { star5(-8 + i * 5, -6 + (i * 7) % 11, 1.1, '#ffe27a'); }); at(26, -4, function () { el(0, 0, 3.6, 3.6, '#fff0bd'); el(1.6, -0.8, 3, 3, '#8a78ba'); }); }, front: function (p, t) { if (p > 0.5) for (var i = 0; i < 3; i++) { var q = (t / 1500 + i / 3) % 1; al(Math.sin(q * Math.PI), function () { icon('z', 14 + q * 8, 4 - q * 13); }); } } },
    o5: { ms: 3000, perk: ['Jobs pay 20% more', '穿着上班工资 +20%'], say: ['Liu. Doctor Liu. Almost.', '刘，刘博士，差一点'], back: function () { al(0.5, function () { po([[4, -30], [14, -30], [26, 25], [-8, 25]], ['#fff6cf', '#fff6cf66']); }); el(9, 25.4, 17, 2.4, '#fff6cf88'); }, pose: function (p) { return p < 0.45 ? [[7.6, 14.4], [10.6, 14.6]] : [[7.6, 18], [15.8, 12.6]]; }, o: function (o, p) { face(o, 'happy'); var b = hump(0.72, 1, p); o.rot = b * 0.28; o.dy = b * 1.2; }, over: function (p) { if (p > 0.45 && p < 0.99) at(17.4, 10.6, function () { rr(-3, -2, 6, 4, 0.3, '#fffdf4', '#cbbf9e', 0.16); txt('DR LIU?', 0, -0.4, 1.3, '#2c384c', 'center', 900); ln([-1.8, 0.9, 1.8, 0.9], '#e8b64c', 0.2); }, ez(0.45, 0.55, p), 0.1); }, front: function (p, t) { if (p > 0.4) sparks(t, 17, 10, 3, 6, '#fff'); } },
    o6: { ms: 3200, perk: ['Home stays tidy longer', '穿着时家里脏得更慢'], say: ['Not a word. To anyone.', '一个字都不许往外说'], go: function () { S.clean = clamp(S.clean + 2); }, pose: function (p, t) { return [[2, 19.4], [14 + wob(t, 100, 2.4), 9 + wob(t, 170, 2)]]; }, o: function (o, p, t) { face(o, p < 0.7 ? 'flat' : 'happy'); o.blush = true; }, over: function (p, t) { at(14 + wob(t, 100, 2.4), 8.4 + wob(t, 170, 2), function () { rr(-0.3, -3, 0.6, 5, 0.2, '#6b4a33'); for (var i = 0; i < 9; i++) { var a = -Math.PI * i / 8; el(Math.cos(a) * 2, -5 + Math.sin(a) * 2.6, 1.3, 1.1, i % 2 ? '#fff' : '#f1ddea'); } el(0, -5, 1.8, 2.2, '#fff'); }, 1, 0.5 + wob(t, 100, 0.4)); }, front: function (p, t) { for (var i = 0; i < 7; i++) { var q = (t / 900 + i / 7) % 1; al(0.7 * (1 - q), function () { el(16 + Math.cos(i * 2) * q * 9, 3 + Math.sin(i * 2) * q * 7, 0.7 + q * 1.4, 0.6 + q, '#cfc6bd'); }); } if (p > 0.6) sparks(t, 20, 4, 5, 9); } },
    o7: { ms: 3400, perk: ['Never cold', '穿着不怕冷'], say: ['Merry Christmas, whatever month it is.', '管它几月，圣诞快乐'], pose: function (p, t) { return [[2.6, 18.6], [15.4, 10 + wob(t, 90, 1.2)]]; }, o: function (o, p, t) { face(o, 'happy'); o.dy = -Math.abs(wob(t, 180, 0.8)); }, back: function (p, t) { flakes(t, 18, 40, 34, '#ffffff'); }, over: function (p, t) { at(15.6, 7.6 + wob(t, 90, 1.2), function () { pa('M-2.4 1.6C-2 -2.6 2 -2.6 2.4 1.6Z', ['#ffe07a', '#d99a1c'], null, 0, -2, 1.6); rr(-2.8, 1.4, 5.6, 0.7, 0.3, '#f5c84a'); el(0, 2.5, 0.6, 0.6, '#a86a10'); po([[0, -2], [-2, -3.2], [-2, -1]], '#d8232f'); po([[0, -2], [2, -3.2], [2, -1]], '#d8232f'); }, 1, wob(t, 90, 0.35)); }, front: function (p, t) { var k = ez(0.25, 0.4, p), o = ez(0.6, 0.7, p); at(25, 25.6, function () { rr(-4, -6.4, 8, 6.4, 0.4, soft2('#3f8a55')); rr(-0.7, -6.4, 1.4, 6.4, 0, '#e8b64c'); if (o > 0) { sparks(t, 0, -9, 6, 9 * o); at(0, -9 - o * 3, function () { icon('heart', -2.5, -2.5); }, 1 + wob(t, 150, 0.1)); } at(-4.2, -6.2 - o * 4, function () { rr(0, -1.6, 8.4, 1.8, 0.3, soft2('#c8323c')); }, 1, -o * 0.7); }, k); } },
    o8: { ms: 3200, perk: ['Road trips cost 5 less energy', '穿着自驾，精力少花 5'], say: ['Water beads. Look at the beading!', '看这水珠！看这荷叶效应！'], pose: function (p) { return [[-0.6, 12], [18.6, 12]]; }, o: function (o, p, t) { face(o, 'happy'); o.look = wob(t, 500, 0.8); }, front: function (p, t) { for (var i = 0; i < 16; i++) { var q = (t / 480 + i * 0.29) % 1, x = -8 + (i * 5.3) % 36, on = x > 1 && x < 17, top = on ? 3 + Math.abs(x - 9) * 0.6 : 25; if (q < 0.7) { var y = -14 + (top + 14) * q / 0.7; ln([x, y, x - 0.3, y - 2.4], '#8fd0f5', 0.35); } else { var s = (q - 0.7) / 0.3; al(1 - s, function () { [-1, 1].forEach(function (d) { el(x + d * s * 3.4, top - Math.sin(s * 2.4) * 2.6, 0.45, 0.45, '#bfe6fb'); }); }); } } at(26, 4, function () { ctx.scale(ez(0.4, 0.5, p), ez(0.4, 0.5, p)); rr(-7.4, -2.6, 14.8, 5.2, 1, '#1b231f'); txt('GORE-TEX-ish', 0, 0.1, 2, '#e8e8e4', 'center', 800); }); } },
    o9: { ms: 3600, perk: ['Mood drops more slowly', '穿着心情掉得更慢'], say: ['Lo-fi beats to do nothing to.', '适合什么都不干的 lo-fi'], back: function (p, t) { at(24, 4, function () { el(0, 0, 7.4, 7.4, ['#2b2d34', '#0f1014']); [6, 5, 4].forEach(function (r) { el(0, 0, r, r, null, '#ffffff1c', 0.16); }); el(0, 0, 2.6, 2.6, '#b78bff'); po([[-0.6, -7], [0.8, -7], [0.4, -3], [-0.4, -3]], '#ffffff22'); el(0, 0, 0.5, 0.5, '#fff'); }, ez(0, 0.15, p) * (1 - ez(0.92, 1, p)), t / 500); }, pose: function () { return [[6.6, 19.2], [11.4, 19.2]]; }, o: function (o, p, t) { face(o, 'flat', true); o.rot = wob(t, 420, 0.08); }, over: function (p) { var k = ez(0.05, 0.25, p); at(9, 12, function () { ctx.scale(1, k); pa('M-6.6 0C-8.4 -8 -5 -12.8 0 -12.8C5 -12.8 8.4 -8 6.6 0L4.9 -0.6C6.4 -6 4.6 -9.6 0 -9.8C-4.6 -9.6 -6.4 -6 -4.9 -0.6Z', ['#a3a8b0', '#777d87'], '#6b717b', 0.16, -12.8, 0); }); }, front: function (p, t) { tune(t, 0, -4, 2, 8); } },
    o10: { ms: 3000, perk: ['Energy drains more slowly', '穿着精力掉得更慢'], say: ['I am the Michelin man now.', '我现在是米其林轮胎人'], pose: function () { return [[-0.4, 14.4], [18.4, 14.4]]; }, o: function (o, p) { o.puff = 1 + ez(0.1, 0.45, p) * 0.32 - ez(0.8, 0.95, p) * 0.32; o.mouth = p < 0.45 ? 'open' : 'happy'; o.dy = p > 0.45 && p < 0.8 ? -Math.abs(Math.sin((p - 0.45) * 26)) * 3 : 0; }, front: function (p, t) { for (var i = 0; i < 3; i++) { var q = (t / 900 + i / 3) % 1; al(0.8 * (1 - q), function () { el(12 + q * 9, 11 - q * 2, 1 + q * 2, 0.8 + q * 1.3, '#ffffff'); }); } if (p > 0.8) for (i = 0; i < 6; i++) { var k = (p - 0.8) * 5; at(9 + Math.cos(i) * k * 16, 14 + Math.sin(i * 2) * k * 8, function () { pa('M0 0C1 -1.4 3 -1.6 4 -0.6C3 0.4 1 0.6 0 0Z', '#ffffff', '#d5d9e0', 0.1); }, 1, i + k); } } },
    o11: { ms: 3600, perk: ['Games lift his mood +5 more', '穿着玩耍心情多 +5'], d: { energy: -2 }, say: ["It's coming home. Any decade now.", '足球要回家了，再等几十年'], run: 'kick', pose: function (p, t) { var q = wob(t, 210, 2); return [[-0.4, 14 + q], [18.4, 14 - q]]; }, o: function (o, p, t) { face(o, 'happy'); o.look = 0.4; }, front: function (p, t) { var n = Math.floor(t / 660), q = t / 660 % 1, y = 22 - Math.sin(q * Math.PI) * (n % 3 === 2 ? 28 : 17), x = 15 + wob(t, 900, 1.2); at(x, y, function () { el(0, 0, 2.1, 2.1, ['#ffffff', '#d5d9de'], '#8a9099', 0.14); for (var i = 0; i < 5; i++) { ctx.rotate(Math.PI * 0.4); po([[-0.5, -2], [0.5, -2], [0, -1.2]], '#23252b'); } po([[0, -0.8], [0.76, -0.25], [0.47, 0.65], [-0.47, 0.65], [-0.76, -0.25]], '#23252b'); }, 1, t / 170); al(0.3, function () { el(x, 25.5, 2 - Math.sin(q * Math.PI), 0.4, '#000'); }); txt(String(Math.floor(p * 5.4) + 1), 25, 6, 5, '#d7263d', 'center', 900); } },
    o12: { ms: 3600, perk: ['Put it on each day for a red packet: +8 coins', '每天穿一次领红包：+8 金币'], say: ['Wishing you wealth. Now, my red packet?', '恭喜发财，红包拿来'], go: function () { if (S.hongbao !== dayKey()) { S.hongbao = dayKey(); earn(8); toast('🧧 +8 🪙', '🧧 +8 🪙'); } }, pose: function (p, t) { return [[7.8, 16 + wob(t, 120, 0.5)], [10.2, 16.4 + wob(t, 120, 0.5)]]; }, o: function (o, p, t) { face(o, 'happy', true); o.dy = Math.abs(wob(t, 240, 0.7)); }, front: function (p, t) { for (var i = 0; i < 9; i++) { var q = (t / 1500 + i * 0.27) % 1; at(-10 + i * 4.8, -14 + q * 40, function () { if (i % 3 === 0) { rr(-1.8, -2.4, 3.6, 4.8, 0.4, soft2('#d6262b')); el(0, -0.6, 0.9, 0.9, '#ffd97a'); } else { ctx.scale(Math.cos(t / 110 + i), 1); el(0, 0, 1.2, 1.2, ['#ffe27a', '#d99a1c']); } }, 1, wob(t + i * 300, 300, 0.3)); } var n = 8, k = Math.floor(p * 11); ln([27, -8, 27, 14], '#c0392b', 0.24); for (i = 0; i < n; i++) if (i < n - k) { at(27 + (i % 2 ? 1.2 : -1.2), -6 + i * 2.6, function () { rr(-1, -1.1, 2, 2.2, 0.3, soft2('#d6262b')); rect(-1, -1.1, 2, 0.4, '#ffd23f'); }, 1, i % 2 ? 0.5 : -0.5); } if (k < n) { glow(27, 15 - k * 2.6, 6, '#ffb03a', 0.8); sparks(t * 2, 27, 15 - k * 2.6, 6, 7); } } },
    o13: { ms: 3400, perk: ['Rainy trips feel good', '雨天自驾也开心'], say: ['Puddles are free entertainment.', '水坑是免费的娱乐设施'], run: 'jump', pose: function (p, t) { var j = Math.abs(Math.sin(p * Math.PI * 4)); return [[0.4, 18 - j * 9], [17.6, 18 - j * 9]]; }, o: function (o, p) { o.dy = -Math.abs(Math.sin(p * Math.PI * 4)) * 8; face(o, 'happy'); }, back: function (p, t) { el(9, 25.6, 15, 2.4, ['#7cc4ea', '#4f94c4']); el(6, 25.2, 6, 0.8, '#ffffff55'); for (var i = 0; i < 14; i++) { var q = (t / 520 + i * 0.31) % 1; ln([-10 + i * 2.9, -14 + q * 38, -10.4 + i * 2.9, -11.6 + q * 38], '#bfe2f5', 0.28); } }, front: function (p) { var q = p * 4 % 1; if (p > 0.1) for (var i = 0; i < 8; i++) { var a = Math.PI * (0.1 + i * 0.115), r = q * 15; al(1 - q, function () { el(9 - Math.cos(a) * r, 25 - Math.sin(a) * r * 0.8 + q * q * 8, 0.8, 1, '#8fd0f0'); }); } } },
    backpack: { ms: 3800, x: { home: 158 }, f: ['Packed bag: next road trip +8 mood', '收拾背包：下次自驾心情 +8'], d: { mood: 4 }, say: ['Snacks first. Then everything else.', '先装零食，再装别的'], go: function () { S.packed = true; }, pose: function (p, t) { var q = p * 5 % 1; return p < 0.75 ? [[4.6, 19 - Math.sin(q * 3.1) * 4], [13.4, 19 - Math.sin(q * 3.1) * 4]] : [[6.4, 15], [11.6, 15]]; }, o: function (o, p) { face(o, 'happy'); if (p > 0.78) o.dy = -hump(0.78, 0.95, p) * 3; }, back: function (p) { if (p > 0.75) rr(0.6, 11.6, 16.8, 11, 3, ['#5d7b9e', '#3d5470']); }, over: function (p) { if (p > 0.75) { ln([5.4, 14, 5.1, 20], '#8ba5c2', 0.9); ln([12.6, 14, 12.9, 20], '#8ba5c2', 0.9); } },
      front: function (p, t) { if (p > 0.75) return; at(24, 25.4, function () { rr(-5.4, -11, 10.8, 11, 3, ['#6b8bb0', '#3d5470'], '#2b3f57', 0.2); rr(-3.6, -5.4, 7.2, 4.4, 1, ['#5d7b9e', '#46607e'], '#2b3f57', 0.16); pa('M-1.6 -11C-1.6 -13 1.6 -13 1.6 -11', null, '#2b3f57', 0.6); el(0, -11, 4, 1, '#23303f'); }); for (var i = 0; i < 5; i++) { var q = p * 7 - i; if (q > 0 && q < 1.1) at(10 + q * 13, 12 - Math.sin(Math.min(1, q) * Math.PI) * 15 + q * 2, function () { if (i === 0) carton(-1.3, -3); else if (i === 1) icon('camera', -3.3, -2.4); else if (i === 2) icon('apple', -3, -3); else if (i === 3) rr(-2.6, -1.6, 5.2, 3.2, 1.2, soft2('#e0503f')); else { rr(-2.4, -3, 4.8, 6, 0.3, '#f7f0dc', '#c9b98e', 0.16); ln([-1.4, -1.6, 1, 0, -0.6, 2], '#e0453a', 0.3); } }, 1, q * 5); } } },
    /* ---- supplies, printer, car */
    supplies: { ms: 3600, x: { kitchen: 128 }, say: ['Smells like lemon and regret.', '柠檬味的，和后悔的味道'], pose: function (p, t) { var q = wob(t, 230, 2); return [[7 + q, 14], [11 + q, 17.6]]; }, o: function (o, p, t) { o.mouth = 'happy'; o.rot = wob(t, 230, 0.04); }, over: function (p, t) { var q = wob(t, 230, 6); ln([8 + q * 0.3, 11, 10 + q, 24], '#d9a35a', 0.8); pa('M' + (6 + q) + ' 25.6C' + (7 + q) + ' 22.6 ' + (13 + q) + ' 22.6 ' + (14 + q) + ' 25.6Z', ['#9fd0f0', '#5f9fd0']); }, front: function (p, t) { for (var i = 0; i < 12; i++) { var q = (t / 1200 + i / 12) % 1; al(1 - q, function () { el(-6 + i * 2.8, 25 - q * 12, 0.7 + (i % 3) * 0.4, 0.7 + (i % 3) * 0.4, '#e8f8ff99', '#fff', 0.14); }); } al(0.5 * p, function () { rr(-10, 25, 40, 4, 2, '#ffffff66'); }); if (p > 0.5) sparks(t, 9, 26, 6, 18); } },
    filament: { ms: 3400, x: { lab: 64 }, f: ['Change the colour he prints in', '换一种打印颜色'], d: { mood: 4 }, go: function () { S.filCol = (S.filCol + 1) % FILS.length; }, say: function () { return ['Now printing in ' + FILS[S.filCol][1] + '.', '换成' + FILS[S.filCol][2] + '打印']; }, pose: function (p, t) { return [[4.6, 17], [14.4, 14 - ez(0.2, 0.6, p) * 5]]; }, o: function (o) { o.look = 0.7; }, over: function (p, t) { at(4.6, 16.6, function () { spool(0, 0, 4, FILS[S.filCol][0], t / 200); }); }, abs: function (p, t) { var c = FILS[S.filCol][0], k = ez(0.15, 0.7, p); ctx.beginPath(); for (var i = 0; i <= 30 * k; i++) { var q = i / 30; ctx.lineTo(70 + q * 15, 52 - Math.sin(q * Math.PI * 0.9) * 30 - q * 14 + Math.sin(i / 3 + t / 200) * 0.5); } done(null, c, 0.6); if (p > 0.7) { glow(85, 36, 4, '#ff8a3d', 0.9); ln([85, 36, 85 + wob(t, 200, 0.3), 36 + (p - 0.7) * 24], c, 0.5); } } },
    nozzle: { ms: 3400, x: { lab: 64 }, f: ['Prints fail far less', '打印几乎不翻车'], d: { mood: 4 }, say: ['Hardened steel. Harder than my deadlines.', '硬化钢，比我的截止日期还硬'], pose: function (p, t) { return [[2.6, 19], [15.8, 11 + wob(t, 120, 0.7)]]; }, o: function (o) { o.glint = true; o.look = 0.7; }, over: function (p, t) { at(16.4, 10 + wob(t, 120, 0.7), function () { wrench(0, -5); }, 0.8, 0.8 + wob(t, 240, 0.7)); }, abs: function (p, t) { var k = ez(0, 0.18, p) * (1 - ez(0.92, 1, p)); at(85, 18, function () { el(0, 0, 8, 8, '#ffffffee', '#8a9099', 0.6); pa('M-2.4 -4H2.4V-1H3.4V1.2L0.8 4.6H-0.8L-3.4 1.2V-1H-2.4Z', p > 0.45 ? ['#8d96a4', '#3f4652'] : ['#f0c25a', '#b07f1c'], '#5d4a1c', 0.14, -4, 4.6); [-3, -2].forEach(function (y) { ln([-2.4, y, 2.4, y + 0.4], '#00000033', 0.2); }); if (p > 0.45) sparks(t, 0, 0, 5, 8); ln([-5.6, 5.8, -9, 10], '#8a9099', 1.4); }, k); } },
    service: { ms: 3800, x: { garage: 40 }, pose: function (p) { return [[-3.4 + 3, 12], [3.6, 12.6]]; }, o: function (o) { o.look = -0.8; }, abs: function (p, t) { var k = ez(0, 0.15, p) * (1 - ez(0.9, 1, p)); at(27, 52, function () { po([[0, 0], [11, 1.8], [11.4, 3], [0.6, 1.4]], S.car === 'audi' ? ['#dde1e6', '#8a919b'] : ['#bfe2f5', '#7fb0cc'], '#5d6570', 0.14); }, 1, -0.85 * k); if (k > 0.4) { rr(28.6, 50.4, 9.4, 3, 0.4, '#23252b'); rr(30, 49.8, 3, 2, 0.3, '#5d6570'); rr(34, 49.9, 2.4, 1.8, 0.3, '#e0a21e'); } var o = tmp.oil; at(38, 44, function () { if (o) { rr(-2.4, -3, 4.8, 6, 0.8, ['#3f86d0', '#1f4f8a']); rr(1.2, -4.2, 1.4, 1.4, 0.3, '#ffd23f'); txt('OIL', 0, 0.2, 1.8, '#fff', 'center', 900); } else wrench(0, -5); }, 1, o ? -1.9 * ez(0.2, 0.35, p) : 1.6 + wob(t, 130, 0.6)); if (o && p > 0.32 && p < 0.88) { ln([35.4, 43.8, 34.8, 46, 34.8, 50.4], '#d99a1c', 0.8); } if (p > 0.6) sparks(t, 33, 48, 4, 7); } },
    fuel: { ms: 3200, x: { garage: 40 }, pose: function (p) { return [[1.6, 14], [8, 15.4]]; }, o: function (o) { o.look = -0.8; }, abs: function (p, t) { at(8, 50, function () { var k = ez(0.05, 0.25, p); pa('M' + (32 - k * 6) + ' 3C24 -8 8 -9 3 0', null, '#23252b', 0.9); rr(1.4, -0.6, 3.4, 1.8, 0.5, soft2('#3f9b4b')); for (var i = 0; i < 4; i++) { var q = (t / 500 + i / 4) % 1; el(26 - q * 22, -5 - Math.sin(q * Math.PI) * 2.6, 0.7, 0.5, '#ffd98a'); } }); var k = ez(0, 0.15, p) * (1 - ez(0.93, 1, p)); at(22, 30, function () { rr(-10, -6, 20, 12, 1, ['#23252b', '#0f1014'], '#ffffff', 0.3); ctx.beginPath(); ctx.arc(0, 4, 7.4, Math.PI * 1.1, Math.PI * 1.9); done(null, '#5d6570', 0.8); var a = Math.PI * (1.1 + 0.8 * ez(0.2, 0.85, p)); ln([0, 4, Math.cos(a) * 6.6, 4 + Math.sin(a) * 6.6], '#ff5a3a', 0.6); txt('E', -7.6, 3, 2, '#fff'); txt('F', 7.6, 3, 2, '#4ef08a'); }, k); } },
    wash: { ms: 3800, x: { garage: 38 }, step: function (a, p) { a.x = 38 - Math.abs(Math.sin(p * Math.PI * 1.5)) * 30; }, run: 'walk', pose: function (p, t) { return [[1 + wob(t, 70, 2.4), 14 + wob(t, 110, 1.6)], [8 + wob(t, 90, 2.4), 16 - wob(t, 110, 1.6)]]; }, o: function (o) { face(o, 'happy'); }, over: function (p, t) { at(1 + wob(t, 70, 2.4), 14 + wob(t, 110, 1.6), function () { rr(-1.8, -1.2, 3.6, 2.2, 0.6, ['#ffe07a', '#e8b02a']); }); }, abs: function (p, t) { var i; for (i = 0; i < 26; i++) { var up = Math.min(1, p * 2.6 - (i % 13) / 13); if (up > 0 && p < 0.72) { el(5 + (i * 6.1) % 35, 50 + (i * 3.7) % 9, 1.7 * up, 1.4 * up, '#ffffffdd', '#cfeaf7', 0.12); } } if (p >= 0.66) { for (i = 0; i < 12; i++) { var q = (t / 420 + i / 12) % 1; ln([4 + i * 3.2, 42 + q * 18, 3.6 + i * 3.2, 44.6 + q * 18], '#7cc8f0', 0.4); } sparks(t, 22, 50, 7, 18); } } },
    wipers: { ms: 3000, x: { garage: 40 }, f: ['Clear view on rainy trips', '雨天开车看得清'], d: { mood: 4 }, say: ['Swish. Not a single streak.', '刷一下，一点水痕都没有'], pose: function () { return [[1, 11], [15.4, 19.6]]; }, o: function (o) { o.look = -0.8; }, abs: function (p, t) { var k = ez(0, 0.14, p) * (1 - ez(0.93, 1, p)); at(24, 28, function () { pa('M-17 10L-12 -9H12L17 10Z', ['#8fb4cc', '#3f5a70'], '#23252b', 0.9, -9, 10); ctx.save(); ctx.beginPath(); ctx.moveTo(-16, 9.4); ctx.lineTo(-11.6, -8.4); ctx.lineTo(11.6, -8.4); ctx.lineTo(16, 9.4); ctx.clip(); var a = -1.2 + (0.5 - 0.5 * Math.cos(t / 330)) * 2.2; for (var i = 0; i < 40; i++) { var x = -15 + (i * 7.9) % 30, y = -8 + (i * 4.3 + t / 300) % 17; el(x, y, 0.5, 0.7, '#e4f4fbcc'); } [-7, 5].forEach(function (x) { al(0.35, function () { ctx.beginPath(); ctx.moveTo(x, 10); ctx.arc(x, 10, 14, -Math.PI / 2 - 1.2, -Math.PI / 2 + a); ctx.closePath(); done('#dff3fc'); }); ln([x, 10, x + Math.sin(a) * 14, 10 - Math.cos(a) * 14], '#14161b', 0.9); }); ctx.restore(); }, k); } },
    fresh: { ms: 3200, x: { garage: 40 }, f: ['Smells nice: trips lift his mood more', '车里香香的，出门心情更好'], d: { mood: 5 }, say: ['Peach. My car is basically a perfume shop.', '桃子味的，车里跟香水店似的'], pose: function (p, t) { return [[3, 12.6], [15, 19]]; }, o: function (o, p) { face(o, 'happy', true); o.dy = -hump(0.1, 0.9, p) * 1; }, over: function (p, t) { at(3, 11.6, function () { ln([0, 0, 0, 3], '#fff', 0.24); at(0, 5.4, function () { el(0, 0, 2.6, 2.6, ['#ffb0c4', '#ff6f8f']); pa('M0 -2.4C-0.6 -1 -0.6 0.8 0 2.4', null, '#e0506f', 0.24); pa('M0 -2.4C0.8 -4 2.6 -4 3 -3.2C2.4 -2.2 1 -2 0 -2.4Z', '#6fbf6a'); }); }, 1, wob(t, 260, 0.5)); }, front: function (p, t) { for (var i = 0; i < 6; i++) { var q = (t / 1600 + i / 6) % 1; al(Math.sin(q * Math.PI) * 0.9, function () { at(-4 + i * 4 + wob(t + i * 700, 300, 2), 14 - q * 22, function () { if (i % 2) icon('heart', -2.5, -2.5); else { for (var k = 0; k < 5; k++) { ctx.rotate(Math.PI * 0.4); el(0, -1.4, 0.9, 1.2, '#ffb0c8'); } el(0, 0, 0.7, 0.7, '#ffe27a'); } }, 0.6, q * 2); }); } } },
    tyres: { ms: 4200, x: { garage: 38 }, pose: function (p, t) { return p < 0.35 || p > 0.65 ? [[1, 17 + wob(t, 100, 1.2)], [6, 19 + wob(t, 100, 1.2)]] : [[-0.6, 17], [7, 20]]; }, o: function (o) { o.look = -0.8; }, abs: function (p, t) { var up = ez(0, 0.18, p) * (1 - ez(0.85, 1, p)); at(4, 46 - up * 3, function () { }, 1); po([[18, 62], [28, 62], [26, 58 - up * 2], [20, 58 - up * 2]], '#e0453a'); ln([20, 61, 26, 58 - up * 2], '#8f2a22', 0.5); var out = ez(0.25, 0.42, p), inn = ez(0.5, 0.68, p); if (p < 0.5) wheel(31.7 + out * 20, 59.1, 3, out * 8); if (p > 0.45) { wheel(31.7 + (1 - inn) * 20, 59.1, 3, -(1 - inn) * 8); if (inn > 0.9) sparks(t, 31.7, 58, 5, 7); } txt({ michelin: 'MICHELIN', yokohama: 'YOKOHAMA' }[S.tyreBrand] || '', 32, 40, 3, '#1f4f9a', 'center', 900); } },
    rev: { ms: 2800, x: { garage: 41 }, d: { mood: 6 }, go: function () { S.fuel = Math.max(0, S.fuel - 1); }, say: function () { return S.car === 'audi' ? ['Listen to that. Sorry, neighbours.', '听听这声浪，邻居对不起了'] : ['It is a hybrid. It goes: …', '混动车，声音是：……']; }, pose: function (p) { return S.car === 'audi' ? [[-0.6, 7], [18.6, 7]] : [[2.8, 13], [15.4, 19]]; }, o: function (o) { face(o, S.car === 'audi' ? 'open' : 'flat'); }, abs: function (p, t) { var a = S.car === 'audi', i; for (i = 0; i < 6; i++) { var q = (t / (a ? 380 : 1300) + i / 6) % 1; al((a ? 0.75 : 0.3) * (1 - q), function () { el(3 - q * 12, 59 - q * 4 + wob(t + i * 90, 70, 0.6), 1 + q * 3.4, 0.9 + q * 2.4, a ? '#8d929b' : '#ffffff'); }); } if (a) { txt('VROOM', 22, 34 + wob(t, 40, 0.6), 5 + hump(0, 1, p) * 3, '#e0453a', 'center', 900); if (p > 0.4 && p < 0.7) { po([[3, 59], [-6, 57.4 + wob(t, 30)], [-3, 59.4], [-7, 61]], ['#ffd23f', '#ff6a3d']); } } else { txt('…', 22, 36, 5, '#5fae54'); at(22, 41, function () { pa('M0 0C2 -3 5 -3 6 -2.4C5 0.4 2 1.4 0 0Z', '#5fae54'); }); } } },
    parts: { ms: 3400, x: { workshop: 22 }, d: { mood: 4 }, say: ['Resistors with resistors. Order in the universe.', '电阻归电阻，宇宙恢复了秩序'], go: function () { open('drawers', 3200); }, pose: function (p, t) { return [[-0.4, 14 + wob(t, 130, 1.6)], [5, 14 - wob(t, 130, 1.6)]]; }, o: function (o) { o.look = -0.8; o.mouth = 'happy'; }, abs: function (p, t) { for (var i = 0; i < 12; i++) { var q = (p * 14 - i) / 2; if (q <= 0 || q >= 1) continue; at(24 - q * (6 + i), 44 - Math.sin(q * Math.PI) * 14 + q * 8, function () { if (i % 3 === 0) { ln([-2, 0, 2, 0], '#c9ced6', 0.24); rr(-1.1, -0.5, 2.2, 1, 0.4, '#e8cf9e'); rect(-0.6, -0.5, 0.3, 1, '#c0392b'); rect(0.2, -0.5, 0.3, 1, '#3f6fc0'); } else if (i % 3 === 1) { el(0, -0.4, 0.9, 1.1, COL4[i % 4]); ln([-0.4, 0.6, -0.4, 2.4], '#c9ced6', 0.2); ln([0.4, 0.6, 0.4, 2], '#c9ced6', 0.2); } else { rr(-1.6, -0.8, 3.2, 1.6, 0.2, '#23252b'); for (var k = 0; k < 4; k++) { rect(-1.3 + k * 0.8, 0.8, 0.3, 0.6, '#c9ced6'); rect(-1.3 + k * 0.8, -1.4, 0.3, 0.6, '#c9ced6'); } } }, 1, q * 7); } } },
    /* ---- garden */
    sow: { ms: 2800, x: { home: 24 }, ladder: true, pose: function (p, t) { return [[-0.6 + wob(t, 150, 1.2), 8.6], [13.6, 18]]; }, o: function (o) { o.look = -0.6; o.mouth = 'happy'; }, abs: function (p, t) { for (var i = 0; i < 7; i++) { var q = (t / 600 + i / 7) % 1; el(21.4 + (i % 4) * 0.8, 24 + q * q * 3, 0.4, 0.55, '#d9b06a'); } var k = ez(0.6, 0.95, p); [9.5, 22.5].forEach(function (x) { if (k > 0) { ln([x, 26.4, x, 26.4 - k * 2.4], '#5fae54', 0.4); el(x - 0.8, 26 - k * 2.4, 0.9 * k, 0.45 * k, '#7cc46e'); el(x + 0.8, 26 - k * 2.4, 0.9 * k, 0.45 * k, '#7cc46e'); } }); } },
    water: { ms: 2800, pose: function (p) { return tmp.pot ? [[-0.4, 9], [6, 11]] : [[0, 15], [6, 16]]; }, o: function (o) { o.look = -0.8; o.mouth = 'happy'; }, front: function (p, t) { var y = tmp.pot ? 7 : 13; at(0, y, function () { pa('M-3 -2H3L2.6 3H-2.6Z', ['#6fc3a0', '#3f8f70'], null, 0, -2, 3); ln([-2.8, 1, -6.4, -2], '#3f8f70', 0.8); po([[-7.4, -1.6], [-6, -3], [-5.6, -1.6]], '#6fc3a0'); pa('M3 -1.4C5.4 -1.4 5.4 2 2.8 2', null, '#3f8f70', 0.6); }, 1, -0.5 * ez(0, 0.2, p) * (1 - ez(0.85, 1, p))); if (p > 0.15 && p < 0.88) for (var i = 0; i < 9; i++) { var q = (t / 480 + i / 9) % 1; el(-6 - (i % 3) * 1.2 - q * 2, y + 1 + q * q * 12, 0.32, 0.6, '#6fc4f0'); } if (p > 0.6) at(-8, y + 6, function () { icon('heart', -2.5, -2.5 - (p - 0.6) * 10); }, 0.6); } },
    harvest: { ms: 3000, x: { home: 26 }, ladder: true, pose: function (p, t) { var q = p * 4 % 1; return [[1, 4 + q * 9], [13, 18.6]]; }, o: function (o) { face(o, 'happy'); o.look = -0.4; }, over: function () { pa('M8 18H18L17 23.6H9Z', ['#d9a35a', '#a9763a'], '#7d5636', 0.16, 18, 23.6); [19.6, 21.4].forEach(function (y) { ln([8.4, y, 17.6, y], '#7d563688', 0.2); }); pa('M8.4 18C8.8 12.4 17.2 12.4 17.6 18', null, '#7d5636', 0.5); }, front: function (p, t) { for (var i = 0; i < 6; i++) { var q = p * 7 - i; if (q > 0 && q < 1) at(-2 + q * 15, 2 - Math.sin(q * Math.PI) * 9 + q * 15, function () { txt(tmp.crop || '🌶️', 0, 0, 4.4, '#222'); }, 1, q * 6); else if (q >= 1) txt(tmp.crop || '🌶️', 10 + (i % 4) * 2, 17.4 - (i > 3 ? 1.4 : 0), 3, '#222'); } } },
    /* ---- things that were always at home */
    window: { ms: 2600, pose: function (p) { return [[2.6, 20], [14.3, 6.6]]; }, o: function (o, p) { face(o, 'happy', p > 0.3 && p < 0.8); }, front: function (p, t) { for (var i = 0; i < 8; i++) { var q = (t / 900 + i / 8) % 1, w = S.weather; al(Math.sin(q * Math.PI), function () { var x = -9 + i * 5 + q * 6, y = -10 + q * 22; if (w === 'snow') el(x, y, 0.8, 0.8, '#fff'); else if (w === 'rain') el(x, y, 0.4, 0.8, '#7cc4ea'); else if (w === 'clear') star5(x, y, 0.9, '#ffe27a'); else pa('M' + x.toFixed(1) + ' ' + y.toFixed(1) + 'c1.6 -1.2 3 1.2 4.6 0', null, '#ffffff', 0.4); }); } } },
    clock: { ms: 2200, x: { kitchen: 54 }, pose: function (p) { return [[4, 19.4], [12.6, 12]]; }, o: function (o) { o.mouth = 'flat'; }, abs: function (p, t) { var k = 1 + hump(0, 1, p) * 0.7; at(62.5, 13 + hump(0, 1, p) * 3, function () { el(0, 0, 5, 5, soft2('#5d6570')); el(0, 0, 4.3, 4.3, '#fff'); var d = new Date(), f = (1 - ez(0, 0.7, p)) * -12, m = d.getMinutes() / 60 * Math.PI * 2 + f, h = (d.getHours() % 12 + d.getMinutes() / 60) / 12 * Math.PI * 2 + f / 12; for (var i = 0; i < 12; i++) { var a = i * Math.PI / 6; el(Math.sin(a) * 3.6, Math.cos(a) * 3.6, 0.2, 0.2, '#4a4e57'); } ln([0, 0, Math.sin(h) * 2, -Math.cos(h) * 2], '#22242b', 0.5); ln([0, 0, Math.sin(m) * 3.1, -Math.cos(m) * 3.1], '#22242b', 0.35); el(0, 0, 0.4, 0.4, '#e0453a'); [-3, 3].forEach(function (x) { el(x, -4.6, 1.6, 1.4, soft2('#e0453a')); }); }, k, p < 0.8 ? wob(t, 28, 0.06) : 0); arcs(62.5, 14, t, '#ff9f1c', 2, 13); } },
    washer: { ms: 4400, x: { kitchen: 113 }, f: ['Laundry: Tidy +12, once a day', '洗衣服：整洁 +12，每天一次'], d: { mood: 3 }, say: function () { return tmp.wsh ? ['One sock down. As always.', '又少了一只袜子，老样子'] : ['Already did a load today. Watching it anyway.', '今天洗过了，就想看它转']; }, go: function () { tmp.wsh = S.laundryDay !== dayKey(); if (tmp.wsh) { S.laundryDay = dayKey(); S.clean = clamp(S.clean + 12); } }, pose: function (p) { return p < 0.3 ? [[-1 + 1, 16], [5, 16]] : [[4, 14], [14, 14]]; }, o: function (o, p, t) { o.look = -0.8; if (p > 0.3) { face(o, 'flat'); o.rot = wob(t, 160, 0.05); } }, abs: function (p, t) { var i; if (p < 0.3) for (i = 0; i < 3; i++) { var q = p * 11 - i; if (q > 0 && q < 1) at(117 - q * 11, 48 - Math.sin(q * 3.1) * 9 + q * 6, function () { pa('M-3 -2L-1 -3H1L3 -2L2 0L1.6 -0.4V3H-1.6V-0.4L-2 0Z', soft2(['#3f6fc0', '#e0453a', '#ffd23f'][i])); }, 1, q * 5); } } },
    microwave: { ms: 3600, x: { kitchen: 116 }, f: ['Popcorn: hunger +8, mood +6', '爆米花：饱腹 +8，心情 +6'], d: { hunger: 8, mood: 6 }, say: ['Ding! Popcorn.', '叮！爆米花好了'], pose: function (p) { return p < 0.65 ? [[1, 12], [15.4, 19.4]] : [[5, 18], [p * 30 % 2 > 1 ? 9.4 : 12.6, p * 30 % 2 > 1 ? 13 : 17]]; }, o: function (o, p) { o.look = p < 0.65 ? -0.8 : 0; o.mouth = p < 0.65 ? 'flat' : (p * 30 | 0) % 2 ? 'open' : 'happy'; }, over: function (p) { if (p > 0.65) { pa('M4.6 16.4H13.4L12.6 23H5.4Z', '#ffffff'); [5.6, 8.2, 10.8].forEach(function (x) { rect(x, 16.6, 1.3, 6.2, '#e0453a'); }); for (var i = 0; i < 9; i++) el(5 + i, 16 - (i % 3) * 0.7, 1, 0.9, i % 2 ? '#fff6d6' : '#ffe9a8'); } }, abs: function (p, t) { if (p < 0.65) { glow(106, 36, 7, '#ffd98a', 0.9); at(105, 38, function () { ctx.scale(Math.cos(t / 260) * 0.5 + 0.6, 1); rr(-2, -3 - p * 3, 4, 4 + p * 3, 0.4, '#fff'); rect(-1, -3 - p * 3, 0.8, 4 + p * 3, '#e0453a'); }); txt('0:0' + Math.max(0, 7 - Math.floor(p * 11)), 112.7, 32.7, 1.7, '#4ef08a'); } else if (p < 0.8) { txt('DING!', 107, 25, 4, '#ff9f1c', 'center', 900); for (var i = 0; i < 8; i++) { var q = (p - 0.65) * 6.6; el(106 + Math.cos(i) * q * 12, 34 - Math.abs(Math.sin(i * 2)) * q * 14 + q * q * 12, 1, 0.9, '#fff3c4'); } } } },
    sofa: { ms: 4200, x: { home: 113 }, f: ['Put his feet up: energy +5', '瘫一会儿：精力 +5'], d: { mood: 3 }, go: function () { if (S.sofaDay !== dayKey() + S.scene + new Date().getHours()) { S.sofaDay = dayKey() + S.scene + new Date().getHours(); S.energy = clamp(S.energy + 5); } }, say: ['Five minutes. Fine, fifty.', '就躺五分钟，好吧，五十分钟'], sit: true, pose: function (p) { return [[-2.6, 12.4], [20.6, 12.4]]; }, o: function (o, p) { face(o, 'happy', p > 0.3); var k = ez(0, 0.12, p) * (1 - ez(0.92, 1, p)); o.dy = -5 * k - hump(0, 0.14, p) * 3; o.rot = -0.1 * k; }, front: function (p, t) { if (p > 0.35) for (var i = 0; i < 2; i++) { var q = (t / 1700 + i / 2) % 1; al(Math.sin(q * Math.PI), function () { icon('z', 15 + q * 6, -4 - q * 9); }); } } },
    beanbag: { ms: 3800, x: { bedroom: 124 }, d: { mood: 6 }, f: ['Sink in and scroll', '陷进去刷手机'], say: ['Three hours of cat videos. Research.', '刷了三小时猫片，算科研'], sit: true, pose: function (p, t) { return [[6.4, 15], [11.6, 14.6 + Math.abs(wob(t, 110, 0.6))]]; }, o: function (o, p) { var k = ez(0, 0.14, p) * (1 - ez(0.92, 1, p)); o.dy = 2.4 * k - hump(0, 0.14, p) * 6; face(o, (p * 6 | 0) % 2 ? 'happy' : 'flat'); }, over: function (p, t) { rr(7, 10.6, 4, 6.4, 0.6, '#1d1f24'); el(9, 12, 0.7, 0.7, '#4b4f59'); }, front: function (p, t) { for (var i = 0; i < 3; i++) { var q = (t / 1300 + i / 3) % 1; al(1 - q, function () { txt(['🐱', '❤️', '😂'][i], 14 + i * 3 + wob(t + i * 400, 260), 8 - q * 18, 3.4, '#222'); }); } } },
    bike: { ms: 4200, x: { garage: 129 }, f: ['Spin class: energy down, mood up', '骑车：精力 -8，心情 +12'], d: { mood: 12, energy: -8, hunger: -5 }, say: ['Ten kilometres. Zero metres.', '骑了十公里，前进零米'], go: function () { S.rides++; }, run: 'ride', pose: function () { return [[13.6, 15.6], [16.6, 15.6]]; }, o: function (o, p, t) { o.dy = -7 * ez(0, 0.1, p) * (1 - ez(0.93, 1, p)) - Math.abs(wob(t, 90, 0.3)); o.rot = 0.1; face(o, 'open'); o.look = 0.7; }, front: function (p, t) { for (var i = 0; i < 6; i++) { var q = (t / 300 + i * 0.29) % 1; al(1 - q, function () { ln([-2 - q * 14, 2 + i * 4, -8 - q * 14, 2 + i * 4], '#ffffff', 0.5); }); } }, abs: function (p, t) { [128.4, 147.6].forEach(function (x) { wheel(x, 56.6, 5.2, t / 60); }); } },
    globe: { ms: 3000, x: { lab: 152 }, d: { mood: 4 }, f: ['Spin it, point, dream', '转一圈，指一个地方'], say: function () { var c = pick(TRIPS); return ['Next trip: ' + c.en + '?', '下一站：' + c.zh + '？']; }, pose: function (p, t) { return p < 0.6 ? [[2.6, 20], [17 + wob(t, 90, 1), 12]] : [[2.6, 20], [18, 11]]; }, o: function (o) { o.look = 0.8; }, abs: function (p, t) { if (p > 0.6) at(172, 41, function () { pa('M0 0C-2 -3 -2.4 -5 0 -5.6C2.4 -5 2 -3 0 0Z', ['#ff5a4a', '#c0242a'], null, 0, -5.6, 0); el(0, -3.6, 0.8, 0.8, '#fff'); }, 1 + hump(0.6, 0.8, p)); } },
    calendar: { ms: 900, x: { home: 40 }, pose: function () { return [[-0.6, 7], [14.4, 19]]; }, o: function (o) { o.look = -0.7; }, end: function () { M.daily(); }, abs: function (p) { var q = ez(0.1, 0.9, p); at(37 + q * 16, 13 + Math.sin(q * 5) * 6 + q * 20, function () { rr(-4.4, -4, 8.8, 8, 0.4, '#fffdf6', '#d9d2bd', 0.12); txt(String(new Date(Date.now() - DAY).getDate()), 0, 0, 4, '#a9aeb8', 'center', 800); }, 1 - q * 0.3, q * 5); } },
    /* ---- something just arrived */
    unbox: { ms: 3000, pose: function (p, t) { return p < 0.4 ? [[4 + wob(t, 60, 0.5), 18.6], [14 + wob(t, 60, 0.5), 18.6]] : [[0, 6], [18, 6]]; }, o: function (o, p) { face(o, p < 0.4 ? 'flat' : 'happy'); if (p > 0.4) o.dy = -Math.abs(Math.sin((p - 0.4) * 16)) * 2; }, front: function (p, t, a) { var o = ez(0.32, 0.5, p), jig = p < 0.32 ? wob(t, 35, 0.5) : 0; if (o > 0) { glow(9, 14, 22, '#ffe9a0', o * 0.8); for (var i = 0; i < 10; i++) { var w = -Math.PI * i / 9; ln([9 + Math.cos(w) * 9, 9 + Math.sin(w) * 8, 9 + Math.cos(w) * (13 + wob(t + i * 90, 100, 1.4)), 9 + Math.sin(w) * 12], COL4[i % 4], 0.6); } } at(9 + jig, 25.6, function () { rr(-6.4, -8, 12.8, 8, 0.4, ['#e4bd84', '#bd8c50'], '#8a6334', 0.16); rect(-0.9, -8, 1.8, 8, '#f4e3c2'); po([[-6.4, -8], [0, -8], [-3 - o * 6, -8 - o * 4]], '#d9ab6e'); po([[6.4, -8], [0, -8], [3 + o * 6, -8 - o * 4]], '#d9ab6e'); }); if (o > 0) txt(a.data.icon || '🎁', 9, 16 - o * 12 + wob(t, 260, 0.6), 4 + o * 6, '#222'); } },
    look: { ms: 2600, pose: function (p, t) { return [[2.6, 20], [13, 9 + wob(t, 200, 0.3)]]; }, o: function (o, p) { face(o, 'open'); o.look = p * 2 - 1; }, front: function (p, t) { var x = -46 + p * 92; at(x, 3, function () { rr(-1, 21.4, 34, 1.2, 0.5, '#e4e7ec'); audi(-3, 6, false); sparks(t, 16, 12, 5, 12, '#fff'); rr(9, 0, 14, 5, 0.6, '#d7263d'); txt('£££', 16, 2.6, 3, '#fff', 'center', 900); }, 0.8); }, say: ['Just looking. Not buying.', '进去看看，不买'] },
    reno: { ms: 3400, run: 'walk', step: function (a, p) { a.x = a.data.cam - 46 + p * 78; }, pose: function (p, t, a) { return a.data.kind === 'w' ? [[2.6, 19], [15.6, 9 + wob(t, 120, 5)]] : [[8, 19.4], [13, 20.6 + wob(t, 90, 1)]]; }, o: function (o) { face(o, 'happy'); o.look = 0.7; }, over: function (p, t, a) { if (a.data.kind === 'w') renoTool(a.data.id, 16, 8 + wob(t, 120, 5), t); else renoTool(a.data.id, 14, 22, t); }, front: function (p, t, a) { for (var i = 0; i < 6; i++) { var q = (t / 700 + i / 6) % 1; al(1 - q, function () { el(17 + q * 6, 4 + i * 4 + q * 6, 0.7, 0.7, a.data.c || '#fff'); }); } } }
  };
  FX.waterPot = Object.assign({}, FX.water, { x: { home: 24 }, ladder: true });
  var FILS = [['#ff8a3d', 'orange', '橙色'], ['#57c7ff', 'sky blue', '天蓝色'], ['#ff6fae', 'pink', '粉色'], ['#6fce74', 'green', '绿色'], ['#b78bff', 'purple', '紫色'], ['#ffd23f', 'gold', '金色']];
  function L2(en, zh) { return isZh() ? zh : en; }
  function spool(x, y, r, c, rot) { el(x, y, r, r, '#e9ebee', '#9aa0aa', 0.16); el(x, y, r * 0.84, r * 0.84, soft2(c)); el(x, y, r * 0.42, r * 0.42, '#f4f5f7'); at(x, y, function () { for (var i = 0; i < 3; i++) { ctx.rotate(Math.PI * 2 / 3); ln([0, r * 0.45, 0, r * 0.95], '#ffffffaa', 0.24); } }, 1, rot || 0); el(x, y, r * 0.16, r * 0.16, '#5d6570'); }
  function drawSpriteHead() { drawSprite(S.outfit, 0, 0); glasses(0, 0, false, false); mouth(0, 0, 'happy'); }
  function FRIENDS_BY_ID(id) { return FRIENDS.find(function (f) { return f[0] === id; }) || FRIENDS[0]; }
  function renoTool(id, x, y, t) { at(x, y, function () {
    if (id === 'cream' || id === 'navy') { ln([0, 1, 0, -3, 2.6, -3, 2.6, -5], '#5d6570', 0.5); rr(-1.4, -7.6, 8, 3, 1.4, id === 'navy' ? soft2('#34466b') : ['#fffdf4', '#e4d8bd']); }
    else if (id === 'stripe' || id === 'dots') { rr(-1, -9, 5, 13, 1.6, id === 'dots' ? soft2('#dfeaf5') : soft2('#f6e6d8'), '#b9a58e', 0.16); for (var i = 0; i < 4; i++) { if (id === 'dots') el(1.4, -7 + i * 3, 0.7, 0.7, '#8fb0d0'); else rect(0.2 + i, -8.6, 0.4, 12, '#ecd0bc'); } }
    else if (id === 'sakura') { ln([-2, 2, 3, -6, 8, -8], '#7a5a48', 0.8); for (var j = 0; j < 6; j++) at(j * 1.6 - 1, -j * 1.7 + wob(t + j * 200, 200, 0.4), function () { for (var k = 0; k < 5; k++) { ctx.rotate(Math.PI * 0.4); el(0, -1, 0.7, 0.9, '#ff9fc0'); } el(0, 0, 0.4, 0.4, '#fff3b8'); }, 1, j); }
    else if (id === 'brick') { po([[-1, 0], [4, -3], [5, 1]], '#c9ced6', '#8a9099', 0.16); ln([-1, 0, -3, 1], '#a9794d', 0.9); rr(3, -8 + wob(t, 90, 0.5), 7, 3, 0.3, soft2('#b5684e')); }
    else if (id === 'oak') { at(0, 0, function () { hammer(0, -9); }, 0.9, 0.6 + wob(t, 80, 0.7)); rr(2, 2, 14, 2, 0.2, soft2('#c9a27a')); }
    else if (id === 'tile') { rr(0, 0, 7, 1.4, 0.2, '#ffffff', '#c4c4be', 0.2); rr(5, -2, 5, 5, 0.4, '#9fdcf7aa'); }
    else if (id === 'check') { for (var q = 0; q < 3; q++) { ctx.save(); ctx.translate(2 + q * 5, 1 - q); ctx.scale(1, Math.cos(t / 160 + q)); rr(-2.2, -2.2, 4.4, 4.4, 0.2, q % 2 ? '#f0f0ec' : '#2b2d34', '#888', 0.12); ctx.restore(); } }
    else if (id === 'carpet') { el(5, 0, 4, 4, ['#a7a9b3', '#73757e'], '#5d5f68', 0.2); at(5, 0, function () { ctx.beginPath(); for (var i = 0; i < 30; i++) ctx.lineTo(Math.cos(i / 3) * i * 0.12, Math.sin(i / 3) * i * 0.12); done(null, '#5d5f68', 0.3); }, 1, t / 120); }
    else if (id === 'herring') { for (var h = 0; h < 3; h++) at(4 + h * 4, -h * 2 + wob(t + h * 300, 160, 1), function () { rr(-0.9, -3.4, 1.8, 6.8, 0.2, soft2('#b88a5c'), '#9c7148', 0.14); }, 1, h % 2 ? 0.8 : -0.8); }
    else { ln([0, 1, 0, -3, 2.6, -3, 2.6, -5], '#5d6570', 0.5); rr(-1.4, -7.6, 8, 3, 1.4, '#e4e7ec'); }
  }); }
  function lineOf(f) { return typeof f.say === 'function' ? f.say() : f.say; }
  // play one of the animations above. Inside an open menu only the effect happens.
  function fx(k, data) {
    var f = FX[k]; if (!f) return; data = data || {}; data.k = k; syncScene();
    if (f.x && f.x[S.scene] != null) data.x = clampX(f.x[S.scene]); if (f.step) data.step = f.step; if (f.end) data.end = f.end;
    if (menu.hidden && !S.asleep) start('use', f.ms, data);
    if (f.d) apply(f.d); if (f.go) f.go(); var s = lineOf(f); if (s) say(s[0], s[1], 3000);
  }
  function useGadget(id) {
    if (!S.gadgetUsed.includes(id)) S.gadgetUsed.push(id);
    if (id === 'camera') return doPlay(GAMES_BY.photo); if (id === 'ps5') return doPlay(GAMES_BY.game); if (id === 'printer') return doPlay(GAMES_BY.print);
    if (S.sick) return refuse("Feeling off. I'm dying.", '不得劲了，要死了');
    if (S.energy < 8) return refuse('Too tired to play', '累了，玩不动');
    fx(id, S.scene === 'lab' ? { x: GEAR_BY[id] ? 192 : 112 } : {});
  }
  function gadgetLine(id) { return id === 'camera' ? ['A photo walk for the album', '扫街拍照存进相册'] : id === 'ps5' ? ['Mood +25 on the big screen', '大屏开玩，心情 +25'] : id === 'printer' ? ['Uses one roll of colour', '打印一个小玩意'] : (FX[id] || {}).f; }

  /* ---- the real things on his devices page (writing/devices): cameras, lenses, recorders, players, consoles, speakers, desk gear.
     GEAR row: [id, group, en, zh, price, icon]. Each one has a 4 x 4 portrait in MINI and its own animation and use in FX. */
  var GEAR_GROUPS = { cam: ['📷', 'Cameras', '相机'], lens: ['🔭', 'Lenses & gimbal', '镜头和稳定器'], audio: ['🎧', 'Recording & players', '录音和播放器'], play: ['🎮', 'Games & music making', '游戏机和做音乐'], spk: ['🔊', 'Speakers', '音响'], desk: ['🖱️', 'Desk gear', '电脑外设'] };
  var GEAR = [
    ['a7rm4', 'cam', 'Sony A7R IV', '索尼 A7RM4', 180, '📷'], ['zv1', 'cam', 'Sony ZV-1', '索尼 ZV-1', 75, '🤳'], ['x70', 'cam', 'Fujifilm X70', '富士 X70', 80, '🎞️'], ['tz90', 'cam', 'Panasonic TZ90', '松下 TZ90', 55, '🔭'],
    ['m7ii', 'cam', 'Canon M7 II', '佳能 M7 II', 65, '📸'], ['osmo', 'cam', 'DJI Osmo Pocket 2', '大疆 Osmo Pocket 2', 70, '🎥'], ['gr3x', 'cam', 'Ricoh GR IIIx', '理光 GR IIIx', 110, '📷'],
    ['l18', 'lens', 'Sony 18mm f/2.8', '索尼 18mm f2.8', 45, '🌄'], ['l2470', 'lens', 'Sony 24-70mm f/4', '索尼 24-70mm f4', 70, '🔭'], ['l90300', 'lens', 'Sony 90-300mm', '索尼 90-300mm', 60, '🔭'], ['l35', 'lens', 'Sony 35mm f/2.8', '索尼 35mm f2.8', 50, '🍜'], ['l55', 'lens', 'Sony 55mm f/2', '索尼 55mm f2', 60, '✨'], ['rs3', 'lens', 'DJI RS 3 Mini', '大疆 RS3 mini', 65, '🎬'],
    ['rode', 'audio', 'Rode microphone', 'Rode 麦克风', 50, '🎙️'], ['a10', 'audio', 'Sony PCM-A10', '索尼 PCM-A10 录音笔', 45, '⏺️'], ['wm1a', 'audio', 'Sony WM1AM2 Walkman', '索尼 WM1AM2 随身听', 150, '🎶'], ['a35', 'audio', 'Sony NW-A35 Walkman', '索尼 NW-A35 随身听', 40, '🎵'],
    ['ep133', 'play', 'EP-133 K.O. II', 'EP-133 K.O. II 采样器', 70, '🥁'], ['deck', 'play', 'Steam Deck OLED', 'Steam Deck OLED', 120, '🎮'], ['playdate', 'play', 'Playdate', 'Playdate 摇把游戏机', 55, '🟨'],
    ['xb41', 'spk', 'Sony XB41', '索尼 XB41 音箱', 45, '🌈'], ['go3', 'spk', 'JBL Go 3', 'JBL Go 3 小音箱', 20, '🚿'], ['bosemini', 'spk', 'Bose SoundLink Mini', 'Bose SoundLink Mini', 45, '😴'], ['bose', 'spk', 'Bose SoundLink', 'Bose SoundLink', 50, '🗣️'],
    ['emberton', 'spk', 'Marshall Emberton', '马歇尔 Emberton', 60, '🎸'], ['stockwell', 'spk', 'Marshall Stockwell II', '马歇尔 Stockwell II', 75, '🧺'], ['stanmore', 'spk', 'Marshall Stanmore II', '马歇尔 Stanmore II', 110, '🔊'],
    ['sdeck', 'desk', 'Stream Deck', 'Stream Deck 控制器', 50, '🎛️'], ['dock3', 'desk', 'Lenovo Dock 3', '联想 Dock 3 扩展坞', 40, '🔌'], ['tpad2', 'desk', 'Apple Trackpad 2', '苹果触控板 2', 45, '👆'], ['dvd', 'desk', 'Apple DVD drive', '苹果 DVD 光驱', 25, '📀']
  ];
  var GEAR_BY = {}; GEAR.forEach(function (g) { GEAR_BY[g[0]] = g; });
  function gearCount() { return GEAR.filter(function (g) { return S.collections.includes(g[0]); }).length; }
  // small shared parts for the portraits
  function camBody(c, y, h) { rr(0, y, 4, h, 0.35, soft2(c, 0.12)); }
  function camLens(x, y, r) { el(x, y, r, r, '#17181c', '#8d939f', 0.14); el(x, y, r * 0.62, r * 0.62, ['#7cc0ff', '#24508f']); el(x - r * 0.22, y - r * 0.22, r * 0.18, r * 0.18, '#ffffffcc'); }
  function lensTube(h, w, c, rings) { var x = 2 - w / 2; rr(x, 3.9 - h, w, h, 0.25, [shade(c, -0.1), shade(c, 0.28), 1]); rings.forEach(function (y) { rr(x - 0.08, 3.9 - h + y, w + 0.16, 0.42, 0.1, '#17181c'); }); rr(x + 0.1, 3.55, w - 0.2, 0.35, 0.05, '#c9ccd2'); el(2, 3.9 - h, w / 2 - 0.08, 0.3, ['#8fc8ff', '#2b4f8a'], '#101114', 0.14); }
  function amp(x, y, w, h, gold) { rr(x, y, w, h, 0.3, ['#2f3036', '#141519']); rr(x + 0.2, y + 0.45, w - 0.4, h - 0.65, 0.15, gold ? '#3a3224' : '#26272c'); for (var i = 0.6; i < w - 0.5; i += 0.42) ln([x + i, y + 0.6, x + i, y + h - 0.35], '#ffffff12', 0.12); rr(x + 0.2, y + 0.12, w - 0.4, 0.26, 0.05, '#d9b565'); }
  Object.assign(MINI, {
    a7rm4: function () { pa('M1.2 1L1.5 0.2H2.5L2.8 1Z', '#2b2d34'); camBody('#33353c', 0.9, 2.9); rr(3.3, 1, 0.7, 2.8, 0.25, '#1d1e23'); rr(0.4, 0.65, 0.6, 0.3, 0.1, '#e8863a'); camLens(1.9, 2.45, 1.3); rr(0.3, 1.1, 0.8, 0.22, 0.05, '#f0f1f3'); },
    zv1: function () { rr(0.8, 0.35, 1.5, 0.8, 0.35, '#4a4d55'); camBody('#3a3d46', 1.1, 2.6); camLens(1.7, 2.4, 1); rr(3.6, 1.2, 2, 2.3, 0.2, '#22242a'); scr(3.75, 1.4, 1.7, 1.9, ['#ffd7bd', '#e39d7c']); el(3.1, 1.6, 0.18, 0.18, '#ff4a3a'); },
    x70: function () { camBody('#22242a', 1, 2.8); rr(0, 0.9, 4, 0.85, 0.3, ['#e6e8eb', '#aab0b8']); el(3.2, 0.85, 0.42, 0.24, '#c9ccd2'); camLens(2, 2.7, 1); rr(0.3, 1.1, 0.6, 0.4, 0.08, '#3a4a5a'); },
    tz90: function () { camBody('#b9bfc8', 1, 2.7); rr(0.9, 1.4, 2.4, 2, 0.9, '#5b616c'); camLens(2.1, 2.4, 0.92); rr(3.5, 1.7, 0.3, 1.6, 0.1, '#6a707a'); rr(0.3, 0.8, 1, 0.3, 0.1, '#8a919c'); },
    m7ii: function () { camBody('#1f2026', 1, 2.8); camLens(2, 2.45, 1.15); el(2, 2.45, 1.28, 1.28, null, '#e0453a', 0.12); rr(0.9, 0.2, 2.2, 0.8, 0.2, '#33363f'); rr(1.2, 0.35, 1.6, 0.45, 0.1, '#fff3c0'); },
    osmo: function () { rr(1.3, 1.8, 1.4, 2.6, 0.35, ['#4b4f59', '#1d1f25', 1]); scr(1.55, 2.1, 0.9, 0.9, ['#8fd0ff', '#3f86d0']); el(2, 3.5, 0.26, 0.26, '#e0453a'); rr(1.7, 1.1, 0.6, 0.8, 0.15, '#5d636e'); rr(1.1, -0.1, 1.8, 1.3, 0.4, '#2b2d34'); camLens(2, 0.55, 0.5); },
    gr3x: function () { rr(0, 1.2, 4, 2.4, 0.5, ['#3a3b40', '#1a1b1f']); camLens(2.1, 2.45, 0.95); el(2.1, 2.45, 1.08, 1.08, null, '#3f7fd0', 0.12); txt('GR', 0.6, 1.75, 0.7, '#f0f0f0', 'center', 800); rr(3.1, 1, 0.5, 0.25, 0.08, '#8a919c'); },
    l18: function () { lensTube(1.5, 2.9, '#3a3d46', [0.5]); }, l2470: function () { lensTube(3.3, 2.4, '#33363f', [0.7, 1.9]); el(3, 2.7, 0.15, 0.15, '#3f7fd0'); },
    l90300: function () { lensTube(4.2, 1.9, '#3a3d46', [0.6, 2.2]); rr(0.95, 3, 2.1, 0.2, 0, '#c9ccd2'); }, l35: function () { lensTube(2, 2.2, '#2b2d34', [0.7]); rr(1.2, 2.3, 0.7, 0.3, 0.05, '#e8863a'); }, l55: function () { lensTube(2.7, 2.2, '#2b2d34', [1]); rr(1.1, 3, 1, 0.3, 0.05, '#3f7fd0'); },
    rs3: function () { rr(1.6, 2.2, 0.9, 2.3, 0.3, ['#4b4f59', '#1d1f25', 1]); ln([2, 2.3, 0.5, 1.6, 0.5, -0.2, 1.4, -0.3], '#33363f', 0.5); el(0.5, 1.6, 0.4, 0.4, '#5d636e'); el(2, 2.3, 0.45, 0.35, '#5d636e'); rr(1.2, -0.2, 2.6, 1.7, 0.25, '#4b4f59'); camLens(2.5, 0.7, 0.6); },
    rode: function () { rr(1.1, -0.3, 1.8, 2.7, 0.8, ['#5a5e68', '#22242a']); for (var i = 0; i < 4; i++) ln([1.3, 0.3 + i * 0.4, 2.7, 0.3 + i * 0.4], '#ffffff22', 0.12); el(2, 2, 0.2, 0.2, '#e8c04a'); ln([2, 2.4, 2, 3.7], '#5d636e', 0.35); rr(0.8, 3.5, 2.4, 0.45, 0.2, '#33363f'); },
    a10: function () { rr(1.2, 0.8, 1.6, 3.2, 0.3, ['#4b4f59', '#22242a']); el(1.2, 0.5, 0.5, 0.5, '#c9ccd2'); el(2.8, 0.5, 0.5, 0.5, '#c9ccd2'); scr(1.4, 1.2, 1.2, 0.9, '#f6e8c0'); el(2, 2.9, 0.4, 0.4, '#e0453a'); },
    wm1a: function () { rr(0.7, -0.1, 2.6, 4.1, 0.2, ['#3a3b42', '#15161a', 1]); scr(0.9, 0.15, 2.2, 3.1, ['#1b1d2a', '#4a3a6a']); rr(1.1, 0.5, 1.8, 1.8, 0.1, ['#ffb14a', '#c0392b']); rr(3.25, 0.7, 0.2, 1.4, 0.05, '#d9b565'); txt('HI-RES', 2, 2.8, 0.55, '#ffd76a', 'center', 800); },
    a35: function () { rr(0.95, 0, 2.1, 4, 0.35, soft2('#e0564a', 0.14)); scr(1.15, 0.3, 1.7, 2, ['#2b3350', '#141a2c']); el(2, 3.1, 0.42, 0.42, '#ffffffcc'); },
    ep133: function () { rr(0, 0, 4, 4, 0.2, soft2('#d6d3cb', 0.08)); rr(0.25, 0.25, 2.3, 0.9, 0.05, '#23252b'); txt('808', 1.4, 0.72, 0.7, '#ff5a3a', 'center', 900); el(3.2, 0.7, 0.35, 0.35, '#ff7a2a'); for (var i = 0; i < 12; i++) rr(0.3 + (i % 4) * 0.88, 1.5 + Math.floor(i / 4) * 0.8, 0.7, 0.62, 0.08, i % 4 === 3 ? '#ff7a2a' : '#5d6068'); },
    deck: function () { rr(-0.4, 0.9, 4.8, 2.5, 0.7, ['#3a3d46', '#17181c']); scr(0.7, 1.15, 2.6, 1.9, ['#3a5fd0', '#c0438a']); el(0.15, 1.5, 0.24, 0.24, '#8a919c'); el(3.85, 1.5, 0.24, 0.24, '#8a919c'); rr(-0.1, 2.2, 0.5, 0.5, 0.08, '#5d636e'); rr(3.6, 2.2, 0.5, 0.5, 0.08, '#5d636e'); },
    playdate: function () { rr(0.1, 0.3, 3.6, 3.6, 0.25, soft2('#ffc62a', 0.08)); rr(0.5, 0.65, 2.8, 1.75, 0.1, '#c3c0ae'); rr(1.2, 1.1, 0.5, 0.9, 0.2, '#33322a'); rr(0.6, 2.8, 0.8, 0.26, 0.05, '#7a5a0a'); rr(0.87, 2.53, 0.26, 0.8, 0.05, '#7a5a0a'); el(2.5, 3.1, 0.24, 0.24, '#7a5a0a'); el(3.1, 2.8, 0.24, 0.24, '#7a5a0a'); ln([3.7, 1.8, 4.3, 1.8, 4.3, 2.8], '#b9bec6', 0.28); },
    xb41: function () { rr(-0.2, 1.1, 4.4, 2.5, 0.7, ['#33363f', '#15161a']); el(1, 2.35, 0.75, 0.75, '#22242a', '#7a5cff', 0.2); el(3, 2.35, 0.75, 0.75, '#22242a', '#2de2e6', 0.2); rr(1.7, 2.1, 0.6, 0.5, 0.1, '#8a919c'); },
    go3: function () { rr(0.4, 0.9, 3.2, 2.9, 0.5, soft2('#2f86c4', 0.12)); txt('JBL', 2, 2.4, 1.2, '#ffffff', 'center', 900); ln([3.4, 1, 4.1, 0.3], '#ff8a3d', 0.35); },
    bosemini: function () { rr(0, 1.5, 4, 2.2, 0.35, ['#dfe2e6', '#9aa1ab']); rr(0.3, 1.8, 3.4, 1.6, 0.15, '#5d636e'); for (var i = 0; i < 8; i++) ln([0.6 + i * 0.4, 1.9, 0.6 + i * 0.4, 3.3], '#ffffff1f', 0.12); txt('BOSE', 2, 2.65, 0.7, '#f3f4f6', 'center', 900); },
    bose: function () { rr(0.6, 0.3, 2.8, 3.6, 0.9, ['#4b6a8a', '#2b4058']); rr(0.6, 0.3, 2.8, 0.7, 0.35, '#1f2f40'); txt('BOSE', 2, 2.5, 0.75, '#e6edf4', 'center', 900); pa('M1.2 0.4C1.2 -0.7 2.8 -0.7 2.8 0.4', null, '#1f2f40', 0.3); },
    emberton: function () { amp(0, 1.2, 4, 2.4); txt('Marshall', 2, 2.5, 0.85, '#f3f0e6', 'center', 800); },
    stockwell: function () { pa('M0.8 0.7C1.2 -0.8 2.8 -0.8 3.2 0.7', null, '#7a2f2a', 0.3); amp(0.3, 0.6, 3.4, 3.3); txt('Marshall', 2, 2.4, 0.75, '#f3f0e6', 'center', 800); },
    stanmore: function () { amp(-0.3, 0.7, 4.6, 3.1, true); txt('Marshall', 2, 2.4, 1, '#f3f0e6', 'center', 800); el(3.4, 0.85, 0.15, 0.15, '#fff'); },
    sdeck: function () { rr(0, 0.8, 4, 2.9, 0.35, ['#33363f', '#17181c']); for (var i = 0; i < 15; i++) rr(0.3 + (i % 5) * 0.7, 1.15 + Math.floor(i / 5) * 0.78, 0.58, 0.6, 0.1, ['#e0453a', '#3f86d0', '#ffd23f', '#3f9b4b', '#a06be0'][(i * 3 + 1) % 5]); },
    dock3: function () { rr(-0.1, 1.9, 4.2, 1.6, 0.25, ['#3a3d46', '#1a1b20']); [0.4, 1.2, 2].forEach(function (x) { rr(x, 2.5, 0.55, 0.35, 0.05, '#0d0e11', '#8a919c', 0.08); }); el(3.5, 2.7, 0.16, 0.16, '#4ef08a'); rr(0.2, 2.05, 1.2, 0.18, 0, '#e0453a'); },
    tpad2: function () { po([[0.4, 1.3], [3.6, 1.3], [4.1, 3.6], [-0.1, 3.6]], ['#ffffff', '#d5d9df'], '#b5bbc4', 0.12); el(2, 2.4, 0.3, 0.2, '#c3c9d1'); },
    dvd: function () { rr(0, 1.6, 4, 2, 0.5, ['#f1f3f5', '#b9bfc8']); ln([0.3, 2.9, 3.7, 2.9], '#7d8691', 0.18); pa('M0.8 1.6A1.3 1.1 0 0 1 3.2 1.6Z', ['#c9b6ff', '#8fe0ff']); el(2, 1.5, 0.22, 0.14, '#5d636e'); }
  });
  Object.assign(GADGET_COL, { a7rm4: '#333', go3: '#2f86c4' });
  // the picture on the back of the camera
  function finder(p, t, fn, tag) { screenUp(p, 23.5, -7, 27, 19, '#10131a', function () { fn(); ln([1.5, 4, 1.5, 1.5, 4, 1.5], '#fff', 0.3); ln([23, 1.5, 25.5, 1.5, 25.5, 4], '#fff', 0.3); ln([1.5, 15, 1.5, 17.5, 4, 17.5], '#fff', 0.3); ln([23, 17.5, 25.5, 17.5, 25.5, 15], '#fff', 0.3); if (tag) { rr(2.4, 15, 1.4 + tag.length * 1.12, 2.1, 0.5, '#000000aa'); txt(tag, 3, 16.1, 1.5, '#fff', 'left', 700); } }); }
  function flashAt(p, q) { var k = hump(q, q + 0.07, p); if (k > 0) al(k * 0.85, function () { rect(-60, -40, 140, 80, '#ffffff'); }); }
  function eyeCam(id) { return function () { hold(id, 1.75, 5.5, 5.4); }; }
  function hills(x, w) { rect(0, 0, 27, 19, ['#7cc4f0', '#e4f4fb']); el(21, 4, 1.7, 1.7, '#fff3b0'); pa('M' + x + ' 14L' + (x + w * 0.25) + ' 6L' + (x + w * 0.42) + ' 10L' + (x + w * 0.65) + ' 4L' + (x + w) + ' 14Z', ['#8fa9b8', '#5f7f8f']); rect(0, 13, 27, 6, ['#8fc476', '#4f8f4f']); }
  function noted(id) { S.gearDay = S.gearDay || {}; if (S.gearDay[id] === dayKey()) return false; S.gearDay[id] = dayKey(); return true; } // rewards that come once a day
  function closer(id, n) { var f = friend(id); f.close = Math.min(100, f.close + n); f.last = Date.now(); }
  function floorAmp(id, x, s, t, k) { drop(x + 2 * s, 25.4, 2.4 * s); at(x, 25.4 - 3.8 * s + wob(t, 60, k || 0), MINI[id], s); }
  function waves(x, y, t, c) { for (var i = 0; i < 4; i++) { var q = (t / 700 + i / 4) % 1; al(1 - q, function () { el(x, y, 4 + q * 13, 4 + q * 11, null, c, 0.5); }); } }
  Object.assign(FX, {
    /* cameras */
    a7rm4: { ms: 4200, f: ['61-megapixel photo for the album', '拍张 6100 万像素的照片进相册'], d: { mood: 12, energy: -2 }, say: ['Zoom in. No, more. You can see the hamster blink.', '放大，再放大，连仓鼠眨眼都看得见'], go: function () { snap('walk', '61 megapixels of home', '6100 万像素的家'); },
      pose: function () { return [[5.2, 10], [12.8, 10]]; }, o: function (o) { o.mouth = 'happy'; }, over: eyeCam('a7rm4'), front: function (p, t) { flashAt(p, 0.2); var z = 1 + ez(0.3, 0.8, p) * 5; finder(ez(0.2, 1, p), t, function () { hills(0, 27); at(13.5, 11 + (6 - z) * 0.7, function () { at(-0.4, 0.4, function () { el(0, 0, 1.5, 1, ['#e2ae74', '#bb7c43']); el(1.2, -0.5, 0.8, 0.75, '#e9ba84'); el(1, -1.2, 0.25, 0.25, '#c98a50'); el(1.5, -1.2, 0.25, 0.25, '#c98a50'); if (Math.floor(t / 300) % 4) el(1.5, -0.6, 0.13, 0.16, '#201818'); else ln([1.3, -0.6, 1.7, -0.6], '#201818', 0.08); }); }, z); }, z.toFixed(1) + 'x · 61 MP'); } },
    zv1: { ms: 4200, f: ['Film a vlog: +6 coins, once a day', '拍 vlog：每天一次 +6 金币'], d: { mood: 9, energy: -3 }, say: ['Hello everyone, Jelly here. Do not forget to like.', '大家好我是金桔，记得一键三连'], go: function () { if (noted('zv1')) { earn(6); toast('📹 Vlog up · +6 🪙', '📹 vlog 发了 · +6 🪙'); postMe('📹 New vlog: a very normal day.', '📹 新 vlog：平平无奇的一天'); } },
      pose: function (p, t) { return [[1 + wob(t, 170, 1.2), 9], [18.6, 10.6]]; }, o: function (o, p, t) { face(o, Math.floor(t / 140) % 2 ? 'open' : 'happy'); o.look = 0.7; }, front: function (p, t) { at(17.6, 6.6, MINI.zv1, 1.3); finder(p, t, function () { rect(0, 0, 27, 19, ['#ffe0c2', '#f2b48f']); el(13.5, 20, 9, 6, '#24262c'); el(13.5, 10, 5.4, 6.4, ['#f7d3b3', '#efbf9a']); pa('M8 9C7 2 20 2 19 9C17 6 10 6 8 9Z', '#23222a'); [11.2, 15.8].forEach(function (x) { el(x, 10, 1.9, 1.7, '#ffffff33', '#33343c', 0.3); el(x, 10, 0.45, 0.5, '#2a1d16'); }); el(13.5, 13.6, 1.4, Math.floor(t / 140) % 2 ? 1.1 : 0.4, '#a8443a'); if (Math.floor(t / 400) % 2) el(3.6, 3.6, 0.7, 0.7, '#ff3b30'); txt('REC', 5, 3.7, 1.6, '#fff', 'left', 800); for (var i = 0; i < 3; i++) { var q = (t / 1300 + i / 3) % 1; al(1 - q, function () { at(21 + wob(t + i * 700, 200, 1), 15 - q * 12, function () { icon('heart', -2, -2); }, 0.7); }); } }); } },
    x70: { ms: 4600, f: ['Film simulations: the whole room changes colour', '胶片模拟：整个房间都变色'], d: { mood: 11, energy: -1 }, say: ['Classic Chrome. Everything looks like a memory.', '经典正片，看什么都像回忆'], go: function () { snap('walk', 'Home on Classic Chrome', '胶片味的家'); },
      pose: function () { return [[5.4, 10], [12.6, 10]]; }, o: function (o) { o.mouth = 'happy'; }, over: eyeCam('x70'), front: function (p) { var F = [['Provia', '#4aa0e055'], ['Velvia', '#ff3f7a55'], ['Classic Chrome', '#c9a15a77'], ['Acros', '#555c6699']], i = Math.min(3, Math.floor(p * 4)), q = p * 4 % 1; al(Math.min(1, q * 5) * (p > 0.96 ? (1 - p) * 25 : 1), function () { rect(-70, -40, 160, 80, F[i][1]); }); at(34, 5 - q * 0.6, function () { rr(-11, -5, 22, 10, 0.8, '#1a1b1f'); for (var k = 0; k < 7; k++) { rr(-10 + k * 3, -4.4, 1.6, 1.2, 0.2, '#fff'); rr(-10 + k * 3, 3.2, 1.6, 1.2, 0.2, '#fff'); } rr(-9, -2.6, 18, 5.2, 0.3, F[i][1].slice(0, 7)); txt(F[i][0], 0, 0.1, 2.2, '#fff', 'center', 800); }); } },
    tz90: { ms: 4400, f: ['30x zoom: spots a bird for the field guide', '30 倍变焦：发现一只鸟，记进图鉴'], d: { mood: 9, energy: -2 }, say: function () { return tmp.bird ? ['Got it: a ' + tmp.bird.en.toLowerCase() + '!', '拍到了：' + tmp.bird.zh + '！'] : ['Flew off.', '飞走了']; }, go: function () { var a = BIRDS.filter(function (b) { return !b.coast && !b.rg && !b.night; }); tmp.bird = pick(a); S.dex.bird[tmp.bird.id] = (S.dex.bird[tmp.bird.id] || 0) + 1; },
      pose: function () { return [[5.4, 10], [12.6, 10]]; }, over: function (p) { eyeCam('tz90')(); var z = ez(0.1, 0.5, p) * 4; if (z > 0.1) { rr(7.6, 8.6, 3, 2 + z * 0.2, 0.6, '#5b616c'); el(9.1, 9.6, 1.5, 1.5, '#17181c', '#8d939f', 0.2); el(9.1, 9.6, 0.9, 0.9, ['#7cc0ff', '#24508f']); } }, front: function (p, t) { var z = 1 + ez(0.15, 0.6, p) * 29, b = tmp.bird; finder(p, t, function () { rect(0, 0, 27, 19, ['#8fcbee', '#dff0f8']); if (z < 14) for (var i = 0; i < 4; i++) { rr(2 + i * 6.4, 11 - (i % 2) * 2, 5.4, 9, 0.2, ['#c98a6a', '#d9b98f', '#a9b9c9', '#e0a07a'][i]); } var s = 0.12 + z / 30 * 0.75; ln([-1, 13.6, 28, 12.4], '#6b4a30', 0.5 + s); if (b) birdAt(13.5, 12.6 - 5 * s, s, b, t); }, Math.round(z) + 'x'); } },
    m7ii: { ms: 3800, f: ['A selfie for Mum: she is happier, and so is he', '自拍发给老妈：她开心，他也开心'], d: { mood: 9 }, say: ['One for Mum. Chin up, eyes open.', '给我妈发一张，抬头，别闭眼'], go: function () { closer('mum', 4); note('friend', 'sent Mum a selfie', '给老妈发了张自拍', Date.now(), 'mum'); },
      pose: function (p, t) { return p < 0.55 ? [[1.6, 9.4], [19.6, 8.6]] : [[2.4, 20], [18, 12]]; }, o: function (o, p) { face(o, 'happy', p > 0.3 && p < 0.42); o.rot = -0.08; o.look = 0.6; }, over: function (p) { if (p < 0.55) { rr(0.9, 5.8, 0.55, 2.8, 0.27, SKIN); rr(2, 5.8, 0.55, 2.8, 0.27, SKIN); } }, front: function (p, t) { at(18.4, 4.4, MINI.m7ii, 1.35); [0.12, 0.2, 0.3].forEach(function (q) { flashAt(p, q); }); if (p > 0.45) { var q = ez(0.45, 0.95, p); at(24 + q * 16, 6 - q * 14, function () { rr(-4, -3, 8, 6, 0.4, '#fff', '#c9ccd2', 0.2); po([[-4, -3], [4, -3], [0, 0.8]], '#f1f3f6', '#c9ccd2', 0.2); icon('heart', -2, -1.6); }, 1 - q * 0.3, 0.15); } } },
    osmo: { ms: 4200, f: ['Walk about and film it: mood +12, energy -4', '边走边拍：心情 +12，精力 -4'], d: { mood: 12, energy: -4 }, say: ['I shake. The picture does not. Magic.', '我在抖，画面不抖，神了'], go: function () { snap('walk', 'A very smooth walk', '超级稳的散步视频'); }, run: true,
      pose: function (p, t) { return [[3.4 + wob(t, 95, 1.6), 17], [17, 13.4]]; }, o: function (o, p, t) { face(o, 'happy'); o.dy = -Math.abs(wob(t, 95, 2.4)); o.rot = wob(t, 95, 0.1); }, front: function (p, t) { at(15.4, 5.6, MINI.osmo, 1.7); ln([13, 5, 23.6, 5], '#4ef08a', 0.2); el(18.8, 5, 0.5, 0.5, '#4ef08a'); finder(p, t, function () { hills(-6 - (t / 90) % 12, 39); for (var i = 0; i < 5; i++) { var x = (i * 8 - t / 60) % 40; if (x < -4) x += 40; ln([x, 15.6, x, 13], '#6b4a30', 0.6); el(x, 11.6, 1.9, 2.1, '#4f9a55'); } rr(9, 4, 9, 10, 0.4, null, '#4ef08a', 0.3); }, 'STABLE'); } },
    gr3x: { ms: 3800, f: ['Snap focus: three street shots in a second', '抓拍：一秒三张街拍进相册'], d: { mood: 10, energy: -1 }, say: ['Hip shot. Nobody noticed.', '盲拍，没人发现'], go: function () { snap('walk', pick(['Stokes Croft, on the hip', 'Park Street, on the hip']), pick(['斯托克斯克罗夫特盲拍', '公园街盲拍'])); },
      pose: function () { return [[2.4, 20], [11.4, 17.4]]; }, o: function (o) { o.mouth = 'flat'; o.look = -0.8; o.glint = true; }, over: function () { at(7.4, 14.6, MINI.gr3x, 1.3); }, front: function (p, t) { [0.12, 0.24, 0.36].forEach(function (q, i) { flashAt(p, q); if (p > q) { var k = ez(q, q + 0.12, p); at(12 + k * (10 + i * 9), 16 - k * (9 + (i % 2) * 4), function () { rr(-4, -3.2, 8, 6.4, 0.3, '#fff', '#c9ccd2', 0.2); rect(-3.4, -2.6, 6.8, 5.2, ['#cfcfcf', '#7a7a7a']); if (i === 0) { po([[-3.4, 2.6], [-0.6, -1], [0.6, -1], [3.4, 2.6]], '#4a4a4a'); el(0.6, 0.4, 0.4, 0.4, '#111'); ln([0.6, 0.6, 0.6, 2], '#111', 0.5); } else if (i === 1) { rr(-2.8, -1, 5.6, 2.8, 0.4, '#333'); el(-1.6, 1.9, 0.6, 0.6, '#111'); el(1.6, 1.9, 0.6, 0.6, '#111'); rect(-2.2, -0.5, 4.4, 1, '#ddd'); } else { el(0, 0, 1.4, 1.2, '#222'); po([[-1.2, -0.8], [-0.9, -2], [-0.2, -1.1]], '#222'); po([[1.2, -0.8], [0.9, -2], [0.2, -1.1]], '#222'); el(-0.5, -0.1, 0.22, 0.3, '#eee'); el(0.5, -0.1, 0.22, 0.3, '#eee'); } }, k, (i - 1) * 0.14); } }); } },
    /* lenses: each looks at the world its own way */
    l18: { ms: 3800, f: ['Ultra wide: fits the whole valley in', '超广角：整个山谷都装得下'], d: { mood: 9, energy: -1 }, say: ['Everything fits. Even my own feet.', '啥都装得下，连我自己的脚都拍进去了'], go: function () { snap('walk', 'The whole valley at 18mm', '18mm 装下整个山谷'); },
      pose: function (p) { var k = ez(0.05, 0.5, p) * 6; return [[4 - k, 13], [14 + k, 13]]; }, o: function (o) { face(o, 'open'); }, front: function (p, t) { var k = ez(0.1, 0.55, p); screenUp(p, 20 - k * 2, -8 + 3 * (1 - k), 20 + k * 18, 15, '#10131a', function () { var w = 20 + k * 18; rect(0, 0, w, 15, ['#7cc4f0', '#e4f4fb']); for (var i = 0; i < 6; i++) po([[i * 8 - 4, 11], [i * 8 + 2, 4 + (i * 3) % 4], [i * 8 + 9, 11]], i % 2 ? '#7f9fae' : '#9ab6c2'); pa('M0 11Q' + w / 2 + ' 8 ' + w + ' 11V15H0Z', ['#8fc476', '#4f8f4f'], null, 0, 9, 15); el(w - 5, 3, 1.3, 1.3, '#fff3b0'); txt('18mm', 1.4, 13.4, 1.6, '#fff', 'left', 800); }); } },
    l2470: { ms: 4000, f: ['Zoom in, zoom out: photo walks +5 mood for 3 hours', '一镜走天下：3 小时内扫街心情多 +5'], d: { mood: 7 }, say: ['One lens for everything. Bag still full.', '一镜走天下，包还是满的'], go: function () { buff('zoom', 3); },
      pose: function (p, t) { return [[5.6 + wob(t, 260, 0.8), 15], [12.4, 12.4]]; }, o: function (o) { o.mouth = 'happy'; }, over: function (p, t) { at(9, 11.6, function () { at(-3.6, -2, MINI.l2470, 1.8 + wob(t, 300, 0.12)); }); }, front: function (p, t) { var z = 1.5 + Math.sin(p * 18) * 0.9; finder(p, t, function () { rect(0, 0, 27, 19, '#cfe6f4'); at(13.5, 11, function () { rect(-20, 4, 40, 9, '#8f949c'); rr(-3, -7, 6, 11, 0.2, ['#e8dcc3', '#c9b48f']); po([[-3.4, -7], [0, -11], [3.4, -7]], '#5a7a6a'); el(0, -4.4, 1.6, 1.6, '#fff', '#333', 0.2); ln([0, -4.4, 0, -5.5], '#333', 0.2); ln([0, -4.4, 0.8, -4.4], '#333', 0.2); rr(-1, 0, 2, 4, 0.8, '#5a4030'); }, z); }, Math.round(24 + (z - 0.6) / 1.8 * 46) + 'mm'); } },
    l90300: { ms: 4000, f: ['Reads price tags from here: tells him today\'s sale', '隔着老远看价签：告诉你今天哪家打折'], d: { mood: 6 }, say: function () { return onSaleAny() ? ['I can read it from here: ' + shopOf(S.sale.shop).en + ', 30% off!', '我看见了：' + shopOf(S.sale.shop).zh + '打七折！'] : ['No sales today. I can see the seagull judging me though.', '今天没打折，倒是看见海鸥在瞪我']; },
      pose: function () { return [[6, 11.4], [13.4, 9.6]]; }, o: function (o, p) { o.look = 0.8; o.rot = 0.06; }, over: function () { at(13.6, 6.4, function () { at(-2, -4.4, MINI.l90300, 1.9); }, 1, Math.PI / 2); at(5.4, 5.6, MINI.a7rm4, 1.4); }, front: function (p, t) { finder(p, t, function () { rect(0, 0, 27, 19, ['#a9d5ee', '#e6f3f8']); at(13.5 + wob(t, 240, 0.8), 9 + wob(t, 330, 0.5), function () { if (onSaleAny()) { rr(-9, -5.4, 18, 10.8, 1, '#d7263d', '#fff', 0.5); txt('-30%', 0, -1, 5.4, '#fff', 'center', 900); txt(shopOf(S.sale.shop).en, 0, 3.4, 2, '#ffe0e4', 'center', 800); } else { el(0, 4, 7, 4.4, '#f6f7f8'); el(0, -2, 4.6, 4.4, '#ffffff'); po([[-1.2, -1], [1.2, -1], [0, 3]], '#f2a93a'); el(-2, -3, 0.9, 0.7, '#ffd23f', '#333', 0.2); el(2, -3, 0.9, 0.7, '#ffd23f', '#333', 0.2); ln([-3.4, -4.6, -0.8, -3.6], '#555', 0.4); ln([3.4, -4.6, 0.8, -3.6], '#555', 0.4); } }); }, '300mm'); } },
    l35: { ms: 4000, f: ['Food photos: mood +13, but now he is hungry', '拍美食：心情 +13，越拍越饿'], d: { mood: 13, hunger: -4 }, say: ['Camera eats first.', '相机先吃'], pose: function (p, t) { return [[5, 12.4], [13, 12.4]]; }, o: function (o) { face(o, 'open'); o.rot = 0.05; }, over: function () { hold('a7rm4', 1.7, 5.6, 8); at(6.9, 9.4, MINI.l35, 1.1); },
      front: function (p, t) { flashAt(p, 0.3); flashAt(p, 0.55); finder(p, t, function () { rect(0, 0, 27, 19, ['#8a5a3c', '#5d3a26']); el(13.5, 11.4, 9, 5, '#f4f5f7', '#c9ccd2', 0.3); el(13.5, 11, 7, 3.6, ['#e8a24a', '#c9702a']); for (var i = 0; i < 7; i++) pa('M' + (8 + i * 1.5) + ' 10q1 -1.4 2 0t2 0', null, '#ffe2a0', 0.5); el(16.5, 10, 2, 1.3, '#fff'); el(16.5, 10, 1, 0.7, '#ffb02e'); [[10, 10.4], [12, 12.6], [15, 13]].forEach(function (q) { el(q[0], q[1], 0.6, 0.35, '#5fae54'); }); steam(10, 7, t, 4, 6); }, 'f/2.8'); } },
    l55: { ms: 4200, f: ['Portrait of a friend: closeness +5', '给朋友拍人像：亲密度 +5'], d: { mood: 9 }, say: function () { var f = FRIENDS_BY_ID(tmp.por); return ['A portrait of ' + f[1] + '. Look at that bokeh.', '给' + f[2] + '拍了张人像，看这虚化']; }, go: function () { var a = FRIENDS.filter(function (f) { return !FAR[f[0]]; }); tmp.por = (pick(a.length ? a : FRIENDS))[0]; closer(tmp.por, 5); },
      pose: function () { return [[5.2, 10], [12.8, 10]]; }, over: function () { hold('a7rm4', 1.75, 5.5, 5.4); at(6.8, 7, MINI.l55, 1.1); }, front: function (p, t) { finder(p, t, function () { rect(0, 0, 27, 19, ['#2b2350', '#7a4a6a']); for (var i = 0; i < 13; i++) al(0.35 + 0.3 * Math.sin(t / 500 + i), function () { var r = (1 + (i % 3) * 0.7) * ez(0.1, 0.5, p); el((i * 7.3) % 27, (i * 5.1) % 15, r, r, ['#ffd76a', '#ff8fb0', '#8fd0ff', '#ffb27a'][i % 4]); }); var L3 = LOOKS[tmp.por] || ['#33241c', '#5f86ba', '#333']; el(13.5, 20, 7, 6, L3[1]); el(13.5, 10.6, 4, 4.8, ['#f7d3b3', '#efbf9a']); pa('M9 10C8.4 4 18.6 4 18 10C16.6 7.4 11 7 9 10Z', L3[0]); el(12, 10.6, 0.4, 0.5, '#2a1d16'); el(15, 10.6, 0.4, 0.5, '#2a1d16'); pa('M12 13Q13.5 14.4 15 13', null, '#a85a4c', 0.4); if (p > 0.45) rr(9.6, 6, 7.8, 9.2, 0.4, null, '#ffd23f', 0.3); }, 'f/2'); } },
    rs3: { ms: 4000, f: ['A film-like one-take, posted to Moments', '一镜到底大片，发朋友圈'], d: { mood: 11, energy: -3 }, say: ['And… action. Nobody move. Except me.', '开拍！都别动，除了我'], go: function () { if (noted('rs3')) postMe('🎬 One take. No cuts. Mostly my hallway.', '🎬 一镜到底，拍的主要是我家走廊'); }, run: 'walk',
      pose: function (p, t) { var q = Math.sin(p * 12) * 3; return [[6, 17 + q * 0.3], [13 + q * 0.6, 15 + q * 0.4]]; }, o: function (o, p) { o.rot = Math.sin(p * 12) * 0.16; o.dx = Math.sin(p * 6.3) * 9; face(o, 'flat'); }, over: function (p) { at(13, 13, function () { ctx.rotate(-Math.sin(p * 12) * 0.16); at(-4, -7.6, MINI.rs3, 2); }); }, front: function (p, t) { at(33, 2, function () { var c = hump(0.02, 0.16, p); rr(-7, -4, 14, 10, 0.6, '#1f2026'); txt('SCENE 1', 0, 0, 2.2, '#fff', 'center', 800); txt('TAKE ' + (1 + Math.floor(p * 9)), 0, 3.4, 2, '#ffd23f', 'center', 800); at(-7, -4, function () { rr(0, -2.4, 14, 2.4, 0.3, '#fff'); for (var i = 0; i < 4; i++) po([[1 + i * 3.6, -2.4], [2.8 + i * 3.6, -2.4], [1.8 + i * 3.6, 0], [0 + i * 3.6, 0]], '#1f2026'); }, 1, -c * 0.5); }); } },
    /* sound */
    rode: { ms: 4200, f: ['Record a podcast: +8 coins, once a day', '录一期播客：每天一次 +8 金币'], d: { mood: 8, energy: -3 }, say: ['Welcome to The Jelly Show. Today: why I bought this.', '欢迎收听金桔电台，今天聊聊我为啥又买了这个'], go: function () { if (noted('rode')) { earn(8); toast('🎙️ Podcast · +8 🪙', '🎙️ 播客上线 · +8 🪙'); } },
      pose: function (p, t) { return [[1 + wob(t, 190, 1.6), 13], [16.6, 18.4]]; }, o: function (o, p, t) { face(o, Math.floor(t / 120) % 3 ? 'open' : 'flat'); }, prop: function () { phones('#33363f'); }, front: function (p, t) { drop(14, 25.4, 3); ln([18, 25, 18, 14, 13.4, 12.6], '#4b4f59', 0.7); at(10.4, 9.4, MINI.rode, 1.3); at(31, -5, function () { var on = Math.floor(t / 500) % 2; if (on) glow(0, 0, 12, '#ff3b30', 0.5); rr(-8, -3, 16, 6, 1, on ? '#ff3b30' : '#8a2420', '#fff', 0.4); txt('ON AIR', 0, 0.1, 3.2, '#fff', 'center', 900); }); rr(21, 3, 20, 9, 0.8, '#17181cdd'); for (var i = 0; i < 16; i++) { var h = 0.6 + Math.abs(Math.sin(t / 90 + i * 1.7) * Math.sin(t / 260 + i)) * 3.4; rr(22.4 + i * 1.12, 7.5 - h, 0.7, h * 2, 0.3, i % 4 ? '#4ef0b0' : '#ffd23f'); } } },
    a10: { ms: 4000, f: ['Voice memo of an idea: research +3', '把灵感录下来：研究成果 +3'], d: { mood: 6 }, say: ['Note to self: buy milk. And maybe one more idea.', '备忘：记得买牛奶。哦对，还有个想法'], go: function () { S.research = clamp(S.research + 3); },
      pose: function () { return [[2.4, 20], [12.8, 13.4]]; }, o: function (o, p, t) { face(o, Math.floor(t / 130) % 2 ? 'open' : 'happy'); }, over: function (p, t) { at(10.6, 11, MINI.a10, 1.3); if (Math.floor(t / 350) % 2) glow(13.3, 14.8, 2.4, '#ff3b30', 0.9); }, front: function (p, t) { for (var i = 0; i < 5; i++) { var q = (t / 1500 + i / 5) % 1; al(Math.sin(q * Math.PI), function () { txt(['?', '!', 'f(x)', 'Δ', '🐝'][i], 17 + q * 16, 12 - q * 16 + wob(t + i * 300, 200, 1), 2.6, COL4[i % 4], 'center', 900); }); } at(28, -4, function () { glow(0, 0, 7, '#ffe27a', ez(0.5, 0.7, p)); el(0, 0, 2.8, 2.8, p > 0.5 ? '#ffe27a' : '#d5d9df', '#8a919c', 0.2); rr(-1.2, 2.4, 2.4, 1.8, 0.4, '#8a919c'); }); } },
    wm1a: { ms: 4400, f: ['Hi-res listening: research +1 for 3 hours', '高解析度听歌：3 小时内科研 +1'], d: { mood: 12 }, say: ['I can hear the violinist breathing.', '我能听见小提琴手在喘气'], go: function () { buff('hires', 3); nowPlaying(song()); },
      pose: function (p, t) { return [[5.6, 18.6], [12.4, 18.6]]; }, o: function (o, p, t) { face(o, 'happy', true); o.rot = wob(t, 600, 0.05); o.dy = -2 * ez(0.1, 0.4, p) * (1 - ez(0.9, 1, p)) + wob(t, 500, 0.5); }, prop: function () { phones('#c9a24a'); hold('wm1a', 1.7, 5.6, 14); }, back: function (p, t) { al(0.9 * ez(0, 0.15, p) * (1 - ez(0.9, 1, p)), function () { [['#5d3a26', -8, 0], ['#7a4a30', 22, 1]].forEach(function (q, k) { at(q[1], 8, function () { ln([2, -9, 2, 6], '#3a2418', 0.8); el(2, 2, 3, 3.6, soft2('#a9602f')); el(2, 7, 3.8, 4.6, soft2('#a9602f')); el(2, 4.6, 0.8, 1, '#2b1a10'); for (var i = -1; i < 2; i++) ln([2 + i * 0.5, -8, 2 + i * 0.5, 9], '#f3e6c8', 0.12); ln([-5 + wob(t + k * 300, 220, 3), 3, 9 + wob(t + k * 300, 220, 3), 5.4], '#e8d6a8', 0.4); }, 1, k ? 0.1 : -0.1); }); }); }, front: function (p, t) { tune(t, 0, -4, 4, 9); } },
    a35: { ms: 3800, f: ['Light and loud: a jog that gives energy +4', '轻便动感：听着跑两步，精力 +4'], d: { mood: 8, energy: 4 }, say: ['Small one for running. Yes, I need both.', '小的跑步用，对，我两个都需要'], go: function () { nowPlaying(song()); }, run: 'jump',
      pose: function (p, t) { var q = wob(t, 95, 3); return [[1, 14 + q], [17, 14 - q]]; }, o: function (o, p, t) { face(o, 'happy'); o.dy = -Math.abs(wob(t, 150, 5)); }, over: function (p, t) { at(12.4, 12.4 - wob(t, 95, 0.6), MINI.a35, 0.95, 0.2); pa('M3.4 9.6C5 14 8 15.6 13 14.6M14.6 9.6C14.4 12 14 13.4 13.8 14', null, '#e0564a', 0.3); }, back: function (p, t) { for (var i = 0; i < 10; i++) { var h = 4 + Math.abs(Math.sin(t / 130 + i * 1.3)) * 20; rr(-10 + i * 3.9, 25 - h, 3, h, 0.5, ['hsl(' + (i * 32 + t / 20 | 0) % 360 + ',85%,65%)', 'hsl(' + (i * 32 + 40 + t / 20 | 0) % 360 + ',85%,50%)']); } } },
    ep133: { ms: 4200, f: ['Finger drumming: makes a beat, mood +13', '敲个 beat：心情 +13'], d: { mood: 13, energy: -2 }, say: function () { return ['Beat number ' + S.beats + '. They all sound the same. I love it.', '第 ' + S.beats + ' 个 beat，听着都一样，但我爱']; }, go: function () { S.beats = (S.beats || 0) + 1; },
      pose: function (p, t) { return [[5.4 + wob(t, 210, 1.4), 17.6 - Math.max(0, wob(t, 65, 2))], [12.6 + wob(t, 170, 1.4), 17.6 - Math.max(0, -wob(t, 65, 2))]]; }, o: function (o, p, t) { face(o, 'happy', Math.floor(t / 900) % 2 === 0); o.rot = wob(t, 130, 0.05); }, prop: function () { at(4, 17, MINI.ep133, 2.5); }, front: function (p, t) { var W2 = ['BOOM', 'TSS', 'CLAP', 'KICK', 'HEY!']; for (var i = 0; i < 4; i++) { var q = (t / 800 + i / 4) % 1, n = Math.floor(t / 800 + i / 4) + i; al(1 - q, function () { at(9 + [-14, 14, -10, 18][i], 6 - q * 9, function () { txt(W2[n % 5], 0, 0, 3.4 + q * 2, COL4[n % 4], 'center', 900); }, 1, (i % 2 ? 1 : -1) * 0.18); }); } for (i = 0; i < 16; i++) rr(-3 + i * 1.55, 27.4, 1.2, 1.2, 0.2, Math.floor(t / 130) % 16 === i ? '#ff7a2a' : i % 4 ? '#8a919c' : '#5d636e'); } },
    deck: { ms: 4400, f: ['Clear the backlog: mood +16, energy -4', '清游戏库存：心情 +16，精力 -4'], d: { mood: 16, energy: -4 }, say: ['412 games in the library. Playing the same one again.', '库里 412 个游戏，还是玩这一个'], go: function () { S.plays++; daily().play++; }, 
      pose: function (p, t) { return [[2.6, 17 + wob(t, 110, 0.4)], [15.4, 17 - wob(t, 90, 0.4)]]; }, o: function (o, p, t) { face(o, p > 0.78 ? 'open' : 'happy'); o.rot = wob(t, 380, 0.1); o.glint = true; }, over: function () { at(2.6, 11.8, MINI.deck, 3.2); }, front: function (p, t) { screenUp(p, 21, -7, 30, 19, ['#1b1840', '#5a2f7a'], function () { for (var i = 0; i < 10; i++) el((i * 7.7 - t / 90 + 400) % 30, (i * 4.1) % 10, 0.25, 0.25, '#fff'); for (i = 0; i < 9; i++) { var x = i * 4.4 - (t / 45) % 4.4; rr(x, 15, 4.2, 4, 0.2, ['#5fd08a', '#2f8a5a']); } for (i = 0; i < 2; i++) { var cx = 34 - (t / 45 + i * 22) % 44; po([[cx, 15], [cx + 1.4, 11.6], [cx + 2.8, 15]], '#ff5a6a'); } var jx2 = 7, near2 = [0, 1].reduce(function (m, i) { var cx = 34 - (t / 45 + i * 22) % 44; return Math.abs(cx - 6.6) < 6 ? Math.max(m, Math.cos((cx - 6.6) / 6 * Math.PI / 2)) : m; }, 0); at(jx2, 12.6 - near2 * 6, function () { rr(-1.5, -1.6, 3, 4, 0.8, '#24262c'); el(0, -2.8, 1.8, 1.8, '#efbf9a'); rr(-1.8, -4.8, 3.6, 1.6, 0.7, '#17161a'); }); txt('LV ' + (1 + Math.floor(p * 9)), 27, 2.4, 2.2, '#ffd23f', 'center', 900); }); } },
    playdate: { ms: 4000, f: ['Turn the crank: energy +3, mood +9', '摇一摇把手：精力 +3，心情 +9'], d: { mood: 9, energy: 3 }, say: ['It has a crank. I needed no other reason.', '它有个摇把，这理由就够了'], pose: function (p, t) { return [[4.4, 18], [16.2 + Math.cos(t / 90) * 1.5, 15 + Math.sin(t / 90) * 1.7]]; }, o: function (o, p, t) { face(o, 'happy'); o.dy = wob(t, 90, 0.3); },
      over: function (p, t) { at(4.2, 12.6, function () { rr(0, 0.4, 9.4, 9.4, 0.7, soft2('#ffc62a', 0.08)); rr(1, 1.3, 7.4, 4.8, 0.2, '#c3c0ae'); at(4.7, 3.8, function () { rr(-0.8, -1.6, 1.6, 2, 0.6, '#33322a'); ln([-0.6, 0.4, -0.6 + wob(t, 60, 0.7), 1.8], '#33322a', 0.4); ln([0.6, 0.4, 0.6 - wob(t, 60, 0.7), 1.8], '#33322a', 0.4); }); rr(1.4, 7.4, 2, 0.6, 0.1, '#7a5a0a'); rr(2.1, 6.7, 0.6, 2, 0.1, '#7a5a0a'); el(6, 8.2, 0.6, 0.6, '#7a5a0a'); el(7.6, 7.4, 0.6, 0.6, '#7a5a0a'); ln([9.4, 3, 11.8, 2.6, 12 + Math.cos(t / 90) * 1.5, 2.6 + Math.sin(t / 90) * 1.7], '#9aa1ab', 0.7); }); }, front: function (p, t) { at(32, 3, function () { for (var i = 0; i < 2; i++) at(i * 9, i * 5.4, function () { el(0, 0, 4.4, 4.4, i ? '#8a919c' : '#ffc62a'); for (var k = 0; k < 8; k++) { ctx.rotate(Math.PI / 4); rr(-0.9, -5.6, 1.8, 2, 0.3, i ? '#8a919c' : '#ffc62a'); } el(0, 0, 1.6, 1.6, '#ffffff'); }, 1, (i ? -1 : 1) * t / 260); }); txt(Math.round((t / 4) % 360) + '°', 22, -5, 3, '#c98a00', 'center', 900); } },
    /* speakers */
    xb41: { ms: 4400, f: ['Party lights: the room becomes a club', '灯光派对：房间秒变夜店'], d: { mood: 14, energy: -4 }, say: ['Extra bass. Extra everything.', '低音加倍，啥都加倍'], run: 'dance', go: function () { nowPlaying(song()); }, pose: function (p, t) { return Math.floor(t / 300) % 2 ? [[-1, 7], [16, 18]] : [[2, 18], [19, 7]]; }, o: function (o, p, t) { face(o, 'happy'); o.dy = -Math.abs(wob(t, 150, 2)); },
      back: function (p, t) { var k = ez(0, 0.1, p) * (1 - ez(0.92, 1, p)); al(k * 0.6, function () { rect(-70, -40, 160, 64, '#120a2a'); }); for (var i = 0; i < 6; i++) { var a = Math.sin(t / 420 + i) * 14; al(k * 0.42, function () { po([[29, 20], [-30 + i * 17 + a, -36], [-20 + i * 17 + a, -36]], ['#ff2e88', '#2de2e6', '#ffd23f', '#7a5cff', '#4ef08a', '#ff8a3d'][i]); }); } }, front: function (p, t) { floorAmp('xb41', 24, 2.6, t, 0.2); el(26.6, 21.7, 2, 2, null, 'hsl(' + (t / 5 | 0) % 360 + ',90%,60%)', 0.6); el(31.8, 21.7, 2, 2, null, 'hsl(' + ((t / 5 | 0) + 140) % 360 + ',90%,60%)', 0.6); } },
    go3: { ms: 4200, f: ['Waterproof: sing in the shower, Tidy +8', '防水：边洗澡边唱歌，整洁 +8'], d: { mood: 8, clean: 8 }, say: function () { return ['♪ ' + song()[2] + ' (bathroom echo)', '♪ ' + song()[2] + '（浴室混响版）']; }, pose: function (p, t) { return [[4 + wob(t, 90, 1.6), 5.4], [16.6, 11]]; }, o: function (o, p, t) { face(o, Math.floor(t / 260) % 2 ? 'open' : 'happy', true); },
      over: function (p, t) { [[6, 1.6], [9, 0.4], [12, 1.6], [7.6, 3], [10.6, 2.8]].forEach(function (q, i) { el(q[0], q[1], 1.9, 1.6, '#ffffffee', '#cfe6f2', 0.12); }); }, front: function (p, t) { rr(5, -12, 8, 1.6, 0.7, ['#e6e9ed', '#9aa1ab']); ln([9, -12, 9, -20], '#b9bfc8', 0.8); for (var i = 0; i < 14; i++) { var q = (t / 480 + i * 0.37) % 1; ln([5.4 + i * 0.55, -10 + q * 34, 5.2 + i * 0.55, -8 + q * 34], '#8fd4f5bb', 0.35); } for (i = 0; i < 6; i++) { var r = (t / 1900 + i / 6) % 1; al(1 - r, function () { el(i * 4 - 2, 20 - r * 26, 1 + i % 3 * 0.5, 1 + i % 3 * 0.5, '#ffffff33', '#ffffff', 0.18); }); } el(9, 25.4, 11, 1.3, '#8fd4f566'); at(17, 6.4, MINI.go3, 1.5, wob(t, 70, 0.08)); tune(t, 21, 4, 3); } },
    bosemini: { ms: 4200, f: ['White noise nap: energy +8, once a day', '白噪音小睡：每天一次，精力 +8'], d: { mood: 4 }, say: ['Rain sounds. While it rains.', '外面下雨，我在屋里放雨声'], go: function () { if (noted('bosemini')) S.energy = clamp(S.energy + 8); }, pose: function () { return [[6, 18.4], [12, 18.4]]; }, o: function (o, p, t) { face(o, 'flat', true); o.rot = -0.1 + wob(t, 900, 0.05); o.dy = wob(t, 700, 0.4); },
      back: function (p, t) { rr(-4, 1, 26, 13, 4, ['#ffffff', '#d9e2ec']); ln([0, 4, 3, 6], '#c3cedb', 0.4); ln([18, 4, 15, 6], '#c3cedb', 0.4); }, front: function (p, t) { floorAmp('bosemini', 23, 2.4, t); at(30, -3, function () { el(0, 0, 4.4, 2.6, '#cfdbe6'); el(-3, 0.8, 2.6, 1.8, '#cfdbe6'); el(3, 0.8, 2.8, 1.9, '#cfdbe6'); for (var i = 0; i < 6; i++) { var q = (t / 700 + i / 6) % 1; al(1 - q, function () { ln([-4 + i * 1.6, 3 + q * 10, -4.3 + i * 1.6, 4.6 + q * 10], '#6fb5ea', 0.4); }); } }); for (var i = 0; i < 3; i++) { var q = (t / 1700 + i / 3) % 1; al(Math.sin(q * Math.PI), function () { icon('z', 14 + q * 5, -2 - q * 10); }); } } },
    bose: { ms: 4200, f: ['Hands-free call with the friend he misses most', '免提打给最久没联系的朋友'], d: { mood: 9 }, say: function () { var f = FRIENDS_BY_ID(tmp.call); return ['Can you hear me? ' + f[1] + ', you are on speaker.', '喂，听得见吗？' + f[2] + '，你在外放']; }, go: function () { tmp.call = lonelyFriend(); closer(tmp.call, 4); var f = FRIENDS_BY_ID(tmp.call); note('friend', 'talked to ' + f[1] + ' on the speaker', '用音箱免提和' + f[2] + '聊了会儿', Date.now(), tmp.call); },
      pose: function (p, t) { return [[1 + wob(t, 170, 1.8), 12], [17 - wob(t, 210, 1.8), 12]]; }, o: function (o, p, t) { face(o, p * 5 % 2 < 1 ? 'open' : 'happy'); o.look = 0.8; }, front: function (p, t) { floorAmp('bose', 25, 2.8, t, 0.1); var me = p * 5 % 2 < 1; at(me ? -7 : 33, me ? 0 : 6, function () { rr(-7, -4, 14, 7.4, 2.4, me ? '#7ee08a' : '#ffffff', '#00000022', 0.2); po(me ? [[3, 3], [6, 3], [7.4, 5.6]] : [[-3, 3], [0, 3], [-2.6, 5.8]], me ? '#7ee08a' : '#ffffff'); for (var i = 0; i < 3; i++) el(-3 + i * 3, -0.4 - Math.max(0, wob(t - i * 120, 130, 1)), 0.9, 0.9, me ? '#1f6a2a' : '#5d636e'); }); arcs(31, 17, t, '#4b6a8a', 3, 7); } },
    emberton: { ms: 4200, f: ['Air guitar solo: mood +15, energy -5', '空气吉他独奏：心情 +15，精力 -5'], d: { mood: 15, energy: -5 }, say: ['This solo goes out to my supervisor.', '这段独奏献给我导师'], run: 'kick', pose: function (p, t) { return [[4 + wob(t, 60, 0.6), 17.6 + wob(t, 60, 1.8)], [18, 9 + wob(t, 240, 1.4)]]; }, o: function (o, p, t) { face(o, 'open', p > 0.5); o.rot = -0.14 + wob(t, 170, 0.07); },
      prop: function (p, t) { at(6, 18, function () { al(0.85, function () { pa('M-4 0C-5 -3.4 -1.4 -4.4 0 -2.4C1 -4 3.4 -3 3 -0.6C2.6 1.6 3.6 3 1.4 4C-0.6 5 -3.4 3.6 -4 0Z', ['#ff5a3a', '#a81c2a'], '#ffd23f', 0.3); }); rr(2, -0.9, 13, 1.4, 0.3, '#5d3a26'); rr(14.6, -1.4, 2.8, 2.3, 0.4, '#23252b'); for (var i = 0; i < 3; i++) ln([-2, -0.6 + i * 0.35, 15, -0.6 + i * 0.35 + wob(t + i * 40, 24, 0.12)], '#f3f0e6', 0.1); }, 1, -0.5); }, front: function (p, t) { floorAmp('emberton', 25, 2.7, t, 0.3); for (var i = 0; i < 4; i++) { var q = (t / 500 + i / 4) % 1; al(1 - q, function () { at(25 + i * 4, 10 - q * 14, function () { po([[0, 0], [2, -3], [1.2, -3], [2.6, -6], [-0.4, -2.4], [0.6, -2.4]], '#ffd23f'); }); }); } } },
    stockwell: { ms: 4200, f: ['Carry it out for a picnic: hunger +6, mood +9', '拎出去野餐：饱腹 +6，心情 +9'], d: { mood: 9, hunger: 6 }, say: ['Portable. If you have strong arms.', '便携的，前提是你胳膊有劲'], pose: function (p, t) { return p < 0.45 ? [[1.6, 19], [16.4, 20.4]] : [[4, 19], [12.4, 12 + Math.abs(wob(t, 140, 1.6))]]; }, run: 'walk', o: function (o, p, t) { face(o, p > 0.45 && Math.floor(t / 220) % 2 ? 'open' : 'happy'); if (p < 0.45) o.dx = -10 * (1 - p / 0.45); },
      back: function (p, t) { if (p > 0.42) { var k = ez(0.42, 0.55, p) * (1 - ez(0.94, 1, p)); el(12, 26.4, 22 * k, 3.2 * k, '#e0564a'); for (var i = -3; i < 4; i++) ln([12 + i * 5.4 * k, 26.4 - 2.6 * k, 12 + i * 6 * k, 26.4 + 2.8 * k], '#ffffff88', 0.7); } }, front: function (p, t) { if (p < 0.45) { at(6.4 + p / 0.45 * 7, 19.6 + wob(t, 130, 0.4), MINI.stockwell, 1.9); return; } floorAmp('stockwell', 21, 2.5, t, 0.2); drop(-8, 26, 4); pa('M-12.6 20H-3.4L-4.4 26H-11.6Z', soft2('#c9904a')); pa('M-11.6 20C-11 15.6 -5 15.6 -4.4 20', null, '#a9702f', 0.7); el(-9.4, 19.6, 1.3, 1.2, '#e0453a'); el(-7, 19.4, 1.3, 1.2, '#7cc46e'); po([[11, 13.4], [14.6, 11.6], [15, 14.6]], '#f7e3b0', '#c9904a', 0.4); tune(t, 24, 12, 3); } },
    stanmore: { ms: 4400, f: ['Full volume: mood +18, and dust everywhere', '音量拉满：心情 +18，灰全震下来了'], d: { mood: 18, clean: -4 }, say: ['The neighbours have excellent taste now too.', '现在邻居的音乐品味也变好了'], go: function () { nowPlaying(song()); }, pose: function (p, t) { return p < 0.2 ? [[2.6, 20], [17, 13]] : [[-1 + wob(t, 40, 0.5), 9], [14 + wob(t, 46, 0.5), 8]]; }, o: function (o, p, t) { if (p < 0.2) { face(o, 'happy'); o.look = 0.8; return; } face(o, 'open', Math.floor(t / 500) % 3 === 0); o.dx = -9 * ez(0.2, 0.3, p) * (1 - ez(0.9, 1, p)) + wob(t, 35, 0.4); o.rot = -0.24 * ez(0.2, 0.3, p) * (1 - ez(0.9, 1, p)); },
      front: function (p, t) { var on = p > 0.2 && p < 0.94; if (on) waves(32, 17, t, '#d9b565'); floorAmp('stanmore', 24, 3.8, t, on ? 0.5 : 0); at(39.4, 0, function () { el(0, 4, 3, 3, ['#e8cf8a', '#a9803a'], '#23252b', 0.3); var a = -2.2 + ez(0, 0.2, p) * 4.4; ln([0, 4, Math.sin(a) * 2.4, 4 - Math.cos(a) * 2.4], '#23252b', 0.5); txt(p > 0.18 ? '11' : Math.round(p * 55), 0, -1.6, 3, '#d7263d', 'center', 900); }); if (on) for (var i = 0; i < 12; i++) { var q = (t / 900 + i * 0.29) % 1; al(1 - q, function () { el(-14 + i * 5, -30 + q * 40, 0.6, 0.5, '#b5a68c'); }); } } },
    /* desk gear */
    sdeck: { ms: 3800, f: ['One button: lights and heating set for the weather', '一键搞定：按天气调好灯和暖气'], d: { mood: 8 }, say: function () { return S.temperature < 18 && S.devices.includes('heater') ? ['Scene: cosy. Lights and heater, one button.', '「暖和」模式，灯和暖气一键搞定'] : ['Fifteen buttons. I use two.', '十五个按键，我就用俩']; }, go: function () { if (S.devices.includes('light')) { S.autoLight = true; S.lamp = hourKind() === 'day' ? 0 : 100; } if (S.devices.includes('heater')) S.heater = S.temperature < 18 && S.coins > 10; },
      pose: function (p, t) { return [[4, 19], [9 + Math.sin(p * 22) * 4, 16.4 - Math.max(0, Math.sin(p * 44)) * 2]]; }, o: function (o) { face(o, 'happy'); o.glint = true; }, prop: function (p, t) { at(1, 13.6, function () { rr(0, 0.6, 16, 10.4, 1.2, ['#33363f', '#17181c']); for (var i = 0; i < 15; i++) { var on = Math.floor(t / 230) % 15 === (i * 7) % 15; rr(0.9 + (i % 5) * 2.9, 1.5 + Math.floor(i / 5) * 3, 2.5, 2.5, 0.4, on ? '#ffffff' : ['#e0453a', '#3f86d0', '#ffb02e', '#3f9b4b', '#a06be0'][(i * 3 + 1) % 5]); } }); }, front: function (p, t) { ['💡', '🔥', '🎵', '🎬', '📷', '🌙'].forEach(function (e, i) { var q = Math.max(0, Math.min(1, p * 1.5 - i * 0.12)); if (q > 0 && q < 1) al(Math.sin(q * Math.PI), function () { txt(e, 9 + (i - 2.5) * 6 * q * 1.6, 12 - q * 18, 4.4, '#000'); }); }); } },
    dock3: { ms: 3800, f: ['Everything plugged in: research +2 for 3 hours', '设备全接上：3 小时内科研 +2'], d: { mood: 6, energy: -1 }, say: ['One cable. Well, one cable and nine others.', '一根线搞定，外加另外九根'], go: function () { buff('dock', 3); }, pose: function (p, t) { return [[2 + wob(t, 150, 1.4), 17], [14.6, 17.4]]; }, o: function (o, p) { face(o, p > 0.8 ? 'happy' : 'flat'); },
      front: function (p, t) { at(5, 14, MINI.dock3, 2.1); [['💻', -14, -4], ['🖥️', 26, -6], ['⌨️', -14, 10], ['💾', 27, 8], ['🎧', 29, -18]].forEach(function (q, i) { var k = ez(0.08 + i * 0.13, 0.2 + i * 0.13, p) * (1 - ez(0.94, 1, p)); if (k <= 0) return; var x = q[1] + 3, y = q[2] + 3, c = COL4[i % 4]; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo((x + 9) / 2, Math.max(y, 20) + 3, x + (9 - x) * k, y + (20 - y) * k); done(null, c, 0.6); if (k >= 1) { var d = (t / 600 + i / 5) % 1; el(x + (9 - x) * d, y + (20 - y) * d + Math.sin(d * Math.PI) * 2, 0.7, 0.7, '#ffffff', c, 0.3); } al(k, function () { rr(x - 4, y - 4, 8, 8, 1.4, '#ffffff', c, 0.4); txt(q[0], x, y + 0.2, 5, '#000'); }); }); } },
    tpad2: { ms: 3800, f: ['Swipe through papers: research +4', '三指划论文：研究成果 +4'], d: { mood: 4, energy: -2 }, say: ['Swipe, swipe, pinch. Forty tabs of papers.', '划，划，捏。四十个论文标签页'], go: function () { S.research = clamp(S.research + 4); }, pose: function (p, t) { return [[4, 19], [12 + wob(t, 260, 3), 18]]; }, o: function (o, p, t) { face(o, 'flat'); o.look = wob(t, 260, 0.9); o.glint = true; },
      prop: function (p, t) { at(4, 14.6, MINI.tpad2, 2.5); }, over: function (p, t) { [0, 1, 2].forEach(function (i) { el(11 + wob(t, 260, 3) + i * 1.1, 17.4, 0.5, 0.8, SKIN); }); }, front: function (p, t) { var s = t / 700, i, f = s % 1; for (i = -1; i < 3; i++) { var x = 32 + (i - ez(0.2, 0.8, f) + 0.5) * 12; al(Math.max(0, 1 - Math.abs(x - 32) / 17) * ez(0, 0.1, p) * (1 - ez(0.93, 1, p)), function () { at(x, 1, function () { rr(-4.6, -6, 9.2, 12.4, 0.5, '#ffffff', '#c3c9d1', 0.2); rr(-3.6, -5, 5.4, 0.9, 0.2, '#33363f'); for (var k = 0; k < 5; k++) rr(-3.6, -3 + k * 1.1, k % 2 ? 6 : 7.2, 0.45, 0.1, '#b9bfc8'); rr(-3.6, 2.8, 7.2, 2.8, 0.2, COL4[(Math.floor(s) + i + 8) % 4]); }); }); } } },
    dvd: { ms: 5200, f: ['The DVD logo hits the corner: +5 coins, once a day', 'DVD 标志撞到角落：每天一次 +5 金币'], d: { mood: 10 }, say: ['Wait for it… wait for it… CORNER!', '等一下……等一下……撞角了！'], go: function () { if (noted('dvd')) setTimeout(function () { earn(5); toast('📀 Corner! +5 🪙', '📀 撞角了！+5 🪙'); render(); save(); }, 4100); }, pose: function (p) { return p < 0.78 ? [[4.4, 17.6], [13.6, 17.6]] : [[0, 6], [18, 6]]; }, o: function (o, p, t) { face(o, p < 0.78 ? 'flat' : 'open'); o.look = 0.8; if (p > 0.78) o.dy = -Math.abs(wob(t, 90, 3)); },
      over: function (p) { if (p < 0.78) at(4, 13.4, MINI.dvd, 2.5); }, front: function (p, t) { if (p >= 0.78) floorAmp('dvd', 21, 2.2, t); var q = Math.min(1, p / 0.78), n = 5.001, f = function (v) { v = v % 2; return v > 1 ? 2 - v : v; }; screenUp(p, 21, -8, 30, 20, '#07080c', function () { var x = f(q * 3) * 21, y = f(q * n) * 15.4, c = COL4[(Math.floor(q * 3) + Math.floor(q * n)) % 4]; at(x, y, function () { txt('DVD', 4.4, 1.6, 4, c, 'center', 900); el(4.4, 3.9, 4, 0.7, c); el(4.4, 3.9, 0.9, 0.2, '#07080c'); }); if (p > 0.78) sparks(t, 28, 18, 8, 12, '#ffd23f'); }); } }
  });
  // the glass cabinet in the study where they live
  function gearCabinet(t) {
    drop(209, 62, 26); rr(185, 9, 48, 52.6, 1, soft2('#7a5a42', 0.1)); rr(186.4, 10.6, 45.2, 40, 0.4, ['#fff4dc', '#ecd9b4']); [0, 1, 2, 3].forEach(function (r) { rect(186.4, 10.6 + r * 10, 45.2, 1.6, '#ffe9a888'); rect(186.4, 19.6 + r * 10, 45.2, 1, '#8a6a4e'); rect(186.4, 20.6 + r * 10, 45.2, 0.8, '#00000018'); });
    GEAR.forEach(function (g, n) { var x = 188 + (n % 8) * 5.5, y = 15.2 + Math.floor(n / 8) * 10; if (!S.collections.includes(g[0])) return rr(x + 0.4, y + 3.7, 3.4, 0.7, 0.3, '#00000014'); if (!acting2(g[0])) at(x, y, MINI[g[0]], 1.1); });
    rr(186.4, 52, 22, 8, 0.4, soft2('#8f6b50')); rr(209.6, 52, 22, 8, 0.4, soft2('#8f6b50')); [197.4, 220.6].forEach(function (x) { rr(x - 2, 55.4, 4, 0.8, 0.4, '#e0c088'); }); var k = Math.max(0, ajar('cabinet'));
    al(0.5 * (1 - k), function () { po([[190, 10.6], [196, 10.6], [188, 50.6], [186.4, 50.6], [186.4, 30]], '#ffffff66'); po([[213, 10.6], [217, 10.6], [209, 50.6], [205, 50.6]], '#ffffff55'); }); rr(208.4 - k * 3, 10.6, 1.2, 40, 0.2, '#5d4331'); if (k > 0.02) glow(209, 30, 26, '#fff3c0', 0.35 * k);
  }
  function acting2(k) { return busy() && act.type === 'use' && act.data.k === k; }
  function perk(i) { var f = FX['o' + i]; return f && f.perk; }
  function cosy() { var n = 0; RENO_ROOMS.forEach(function (r) { var d = decorOf(r); if (d.w) n++; if (d.f) n++; }); return n; }

  /* ---- the new half of every room (x > 96) */
  var wallPics = {};
  function wallPic(id) { if (!wallPics[id]) { var t = TRIPS.find(function (x) { return x.id === id; }); wallPics[id] = t ? postcard(t) : null; } return wallPics[id]; }
  function pictureFrame(x, y, w, hh, id, c) { rr(x + 0.5, y + 0.7, w, hh, 0.3, '#00000022'); rr(x, y, w, hh, 0.3, soft2(c || '#8a5f3f')); rect(x + 0.8, y + 0.8, w - 1.6, hh - 1.6, '#fffdf6'); var p = id && wallPic(id); if (p) ctx.drawImage(p, x + 1.3, y + 1.3, w - 2.6, hh - 2.6); else { rect(x + 1.3, y + 1.3, w - 2.6, hh - 2.6, ['#cfe6f5', '#f3e6cf']); pa('M' + (x + 1.3) + ' ' + (y + hh - 1.3) + 'v-3l3 -3 2.4 2 2 -1.4 2.4 3v2.4z', '#8fb88a'); } }
  var EXT = {
    home: function (t) {
      var vs = S.visits.slice(-3); [[103, 13], [119, 9], [135, 13]].forEach(function (q, i) { pictureFrame(q[0], q[1], i === 1 ? 14 : 13, i === 1 ? 11 : 9.6, vs[i], ['#8a5f3f', '#3a3d46', '#c99d6b'][i]); });
      // sofa
      drop(121, 62, 21); [103.6, 136.6].forEach(function (x) { rr(x, 59, 1.8, 3, 0.3, '#5d3f28'); }); rr(102, 38, 38, 18, 3, ['#7fb3a8', '#4f8a80']); [103.4, 121.2].forEach(function (x) { rr(x, 39.4, 17.4, 13, 2.2, ['#8fc4b8', '#5f9a90'], '#3f7a70', 0.12); }); rr(102.6, 50.4, 36.8, 5.4, 1.6, ['#9fd0c4', '#5f9a90']); ln([121, 50.8, 121, 55.4], '#3f7a70', 0.16); rr(101.4, 54.8, 39.2, 4.8, 1, ['#5f9a90', '#41786e']); [99.6, 137.4].forEach(function (x) { rr(x, 43.6, 5, 16, 2.2, ['#8fc4b8', '#4f8a80']); });
      at(107.4, 46, function () { rr(-3, -3, 6, 6, 1.2, soft2('#ffb347')); star5(0, 0, 1.6, '#fff3cf'); }, 1, 0.2); at(134.4, 46, function () { rr(-3, -3, 6, 6, 1.2, soft2('#e85b6c')); }, 1, -0.2);
      // coat stand by the front door
      drop(172, 62, 5); rr(171.4, 24, 1.2, 37, 0.5, soft2('#7d5636')); pa('M167.4 61.6L172 58L176.6 61.6', null, '#7d5636', 1.1); [[-4, 27], [4, 27], [-3.4, 32], [3.4, 32]].forEach(function (q) { pa('M172 ' + (q[1] + 2) + 'Q' + (172 + q[0] * 0.8) + ' ' + (q[1] + 2.4) + ' ' + (172 + q[0]) + ' ' + q[1], null, '#7d5636', 0.7); }); el(172, 24, 1.1, 1.1, '#a9794d');
      rr(174.6, 27.4, 2, 12, 0.9, soft2('#d2493c')); rr(176, 28.4, 1.6, 9, 0.7, soft2('#b83b30')); ln([169.4, 33, 169, 46], '#2f4f86', 1.6); pa('M169 46v2.4q0 1.4 -1.2 1.2', null, '#a9794d', 0.5);
      if (S.extras.includes('backpack') && !acting2('backpack')) at(168, 34, function () { pa('M-1.6 0C-1.6 -4 1.6 -4 1.6 0', null, '#2b3f57', 0.6); rr(-4.4, -0.4, 8.8, 10.4, 2.6, ['#6b8bb0', '#3d5470'], '#2b3f57', 0.2); rr(-3, 4.6, 6, 4, 0.9, ['#5d7b9e', '#46607e'], '#2b3f57', 0.16); if (S.packed) { rr(1.4, -2.4, 1.8, 3.4, 0.4, '#8fe0c0'); el(-1.4, -0.8, 1.3, 1.3, '#e0503f'); } }, 1, Math.sin(t / 1300) * 0.03);
      drop(160, 62, 5); [156.6, 161.2].forEach(function (x, i) { pa('M' + x + ' 61.6h3.8v-1.4q-1 -0.4 -1.6 -1.6h-2.2z', soft2(i ? '#e9e6da' : '#2b2d34')); });
    },
    bedroom: function (t) {
      var dark = S.asleep || hourKind() === 'night', i;
      ctx.beginPath(); ctx.moveTo(96, 6); for (i = 0; i < 4; i++) ctx.quadraticCurveTo(103 + i * 13, 11, 109 + i * 13, 6); done(null, '#5d5470', 0.24); for (i = 0; i < 12; i++) { var lx = 98.6 + i * 4.3, ly = 7.4 + Math.abs(Math.sin((lx - 96) / 13 * Math.PI)) * 1.6, on = (i + Math.floor(t / 700)) % 3; if (dark && on) glow(lx, ly + 0.6, 3, '#ffd98a', 0.8); el(lx, ly + 0.6, 0.55, 0.75, on ? '#ffe7a8' : '#d9b98a'); }
      // a full-length mirror that really shows him
      drop(107, 62, 7.4); rr(100, 20, 14, 41.4, 2.4, soft2('#c99d6b')); ctx.save(); ctx.beginPath(); ctx.rect(101.4, 21.6, 11.2, 38); ctx.clip(); rect(101.4, 21.6, 11.2, 38, dark ? ['#3f4870', '#2b3252'] : ['#eaf4f8', '#c3d6e0']); if (!S.asleep && Math.abs(jx - 100) < 32) at(98 + (jx - 106) * 0.25, 34.4, function () { al(0.8, function () { drawSprite(S.outfit, 0, 0); glasses(0, 0, false, false); mouth(0, 0, 'happy'); }); }, 0.92); al(0.35, function () { po([[104, 21.6], [107, 21.6], [102.6, 60], [100, 60]], '#fff'); }); ctx.restore();
      pictureFrame(122, 15, 18, 13, null, '#3a3d46'); rect(123.3, 16.3, 15.4, 10.4, ['#33468a', '#7a5fae']); icon('drone', 126.5, 19.4); 
      drop(133, 62, 12); pa('M121 60C119 52 124 44 132 43.6C140 43.6 147 51 145 60C143 62.6 123 62.6 121 60Z', dark ? ['#7a5a86', '#4f3a5c'] : ['#e59ab4', '#b86a8a'], null, 0, 43, 62); pa('M124 57C126 51 130 48 134 47.6M137 48C140 50 142 54 142 58', null, '#ffffff33', 0.4);
      drop(117, 62, 2.4); rr(115.4, 55, 4, 6.6, 0.6, soft2('#8a7ac0')); at(117.4, 55, function () { ln([0, 0, 0, -5], '#4f8f47', 0.4); [-1, 1].forEach(function (d) { pa(d > 0 ? 'M0 -2C2 -5 4 -5 4.4 -4.4C3.4 -2.4 1.6 -1.4 0 -2Z' : 'M0 -3C-2 -6 -4 -6 -4.4 -5.4C-3.4 -3.4 -1.6 -2.4 0 -3Z', '#6fbf6a'); }); });
    },
    kitchen: function (t) {
      var i, wash = acting2('washer') && (t - act.t0) / act.dur > 0.3, mw = acting2('microwave');
      // pantry shelf: this is where Costco things wait
      plank(118, 17, 26, 1.2, '#b98a5a'); plank(118, 27, 26, 1.2, '#b98a5a'); var n = Math.min(6, S.pantry.soy || 0); for (i = 0; i < n; i++) carton(119 + i * 3, 11); if (S.pantry.cake > 0) { rr(138, 12.4, 5.4, 4.6, 0.3, '#ffffff', '#ccd0d8', 0.12); rr(140.2, 12.4, 1, 4.6, 0, '#e85b6c'); }
      for (i = 0; i < Math.min(3, S.pantry.beef || 0); i++) { rr(119 + i * 6.4, 24, 5.8, 3, 0.4, '#f4f4f2', '#c9ced6', 0.12); steakPic(119.4 + i * 6.4, 24.4, 0.76); } [['#e0453a', 138.6], ['#ffd23f', 141]].forEach(function (q) { rr(q[1], 22.6, 2, 4.4, 0.4, soft2(q[0])); });
      if (!n && !S.pantry.cake) txt('COSTCO', 131, 14, 2.4, '#c9b28a', 'center', 800);
      // washing machine with a microwave on top
      drop(107, 62, 9); var jig = wash ? Math.sin(t / 26) * 0.25 : 0; at(jig, 0, function () {
        rr(99.4, 41, 15, 20.6, 0.8, ['#ffffff', '#cfd4da'], '#a9b0b8', 0.14); rr(99.4, 41, 15, 3.8, 0.8, '#e2e6ea'); el(111.6, 42.9, 1, 1, soft2('#8a929d')); rr(101, 42, 5, 1.8, 0.3, '#2b2d34'); txt(wash ? '1400' : 'ECO', 103.5, 42.95, 1.2, '#4ef08a');
        el(106.9, 53, 5.6, 5.6, ['#c9ced6', '#8a929d']); el(106.9, 53, 4.5, 4.5, ['#3f5a70', '#1f2f3f']); if (wash) { ctx.save(); ctx.beginPath(); ctx.arc(106.9, 53, 4.4, 0, 7); ctx.clip(); rect(102, 53.6 + Math.sin(t / 90) * 0.4, 10, 6, '#7cc4eacc'); for (i = 0; i < 4; i++) { var a = t / 170 + i * 1.57; rr(105.4 + Math.cos(a) * 2.4, 51.8 + Math.sin(a) * 2.4, 3, 2.4, 1, ['#3f6fc0', '#e0453a', '#ffd23f', '#ffffff'][i]); } for (i = 0; i < 8; i++) el(103 + i, 51 + Math.sin(t / 130 + i) * 0.8, 0.7, 0.7, '#ffffffcc'); ctx.restore(); } po([[103.8, 50.4], [105.4, 49.4], [104, 55]], '#ffffff44');
      });
      var v = ajar('washer'); if (v > 0.02 && !wash) { el(106.9, 53, 4.4, 4.4, '#1f2f3f'); el(106.9 - 5.4 * v - 0.2, 53, 5.4 * Math.abs(Math.cos(v * 1.5)) + 0.5, 5.4, '#dfe8eecc', '#a9b0b8', 0.6); }
      rr(99, 30.4, 16, 10.2, 0.6, ['#4b4f59', '#25272e']); rr(100, 31.4, 10.4, 8, 0.4, mw ? ['#ffe9a8', '#e8a93a'] : ['#2b3038', '#14161b']); rr(111.2, 31.6, 3.2, 2.2, 0.2, '#0f2a1c'); if (!mw) txt(('0' + new Date().getHours()).slice(-2) + ':' + ('0' + new Date().getMinutes()).slice(-2), 112.8, 32.75, 1.15, '#4ef08a'); for (i = 0; i < 6; i++) el(111.9 + (i % 3) * 0.95, 35.2 + Math.floor(i / 3) * 1.1, 0.35, 0.35, '#8a929d'); rr(111.3, 38, 3, 1.2, 0.3, '#8a929d');
      v = ajar('microwave'); if (v > 0.02 && !mw) { rr(100, 31.4, 10.4, 8, 0.4, ['#fff0c0', '#c99d5a']); el(105.2, 38.4, 4, 0.6, '#ffffffaa'); leaf(99.8, 10.8, 31, 9, v, '#33363f', 1); }
      // dining table
      drop(131, 62, 14); [121.4, 138.8].forEach(function (x) { rr(x, 50, 1.8, 12, 0.4, soft2('#8a6240')); }); box(118, 47.6, 26, 2.6, '#c99d6b', 0.7); [116, 140.4].forEach(function (x) { rr(x, 54, 6, 1.6, 0.6, soft2('#d8784a')); rr(x + 0.6, 55.6, 0.9, 6.4, 0.3, '#6b4a33'); rr(x + 4.4, 55.6, 0.9, 6.4, 0.3, '#6b4a33'); }); bowl('#5f9fd0', 126.4, 43.4, 9); el(128.6, 42.8, 1.8, 1.7, ['#ff9a4a', '#e0701a']); el(131.6, 42.4, 1.9, 1.8, ['#ffb347', '#e88a1a']); el(133.6, 43, 1.6, 1.5, ['#6fce74', '#3f8a4a']);
      // cleaning cupboard
      drop(152, 62, 6); rr(146.6, 28, 10.8, 33.6, 0.5, soft2('#b98a5a')); rr(147.4, 29, 9.2, 31.4, 0.3, ['#d9b080', '#c1935f'], '#8a6240', 0.14); rr(148.4, 43, 0.7, 4, 0.3, '#e4e7ea'); el(152, 36, 2.4, 2.4, '#ffffff55'); pa('M152 33.6c1.6 2 2 3 1.2 4.2s-2 1 -2.6 0s0 -2.2 1.4 -4.2z', '#5fb6e6');
    },
    lab: function (t) {
      var i, frame = Math.floor(t / 125);
      windowAt(104, 6, 26, 16, t);
      // gadget bench: this is where he plays with his collection
      drop(121, 62, 19); [104, 136].forEach(function (x) { rr(x, 46, 2, 15.8, 0.4, ['#5d646f', '#363b44']); }); box(101, 44, 39, 2.4, '#c99d6b', 0.6); rr(104, 47, 12, 5, 0.4, soft2('#b98a5a')); rr(108.6, 49, 3, 0.6, 0.3, '#e8cf9e');
      S.collections.slice(-6).forEach(function (id, n) { if (MINI[id] && !acting2(id)) at(103 + n * 6.2, 39.4 + (n % 2) * 0.2, MINI[id], 1.15); }); if (!S.collections.length) { rr(114, 41, 12, 3, 0.4, '#ffffff66'); txt('?', 120, 42.6, 2, '#8a6a4c'); }
      // filament on the wall
      pegs(144, 9, 18, 24, '#d9c6a4'); FILS.forEach(function (f, n) { var x = 148.6 + (n % 2) * 8.8, y = 13.6 + Math.floor(n / 2) * 7.4, have = n < Math.min(6, S.filament); al(have ? 1 : 0.25, function () { spool(x, y, 3.2, f[0], n === S.filCol ? t / 1500 : n); }); if (n === S.filCol) el(x, y, 3.6, 3.6, null, '#ffffff', 0.4); });
      drop(153, 62, 9.6); box(144.6, 46, 17, 15.6, '#6d7683', 0.6); [47.6, 54.6].forEach(function (y) { rr(145.8, y, 14.6, 6, 0.4, soft2('#808a98')); rr(151.6, y + 1.2, 3.2, 0.6, 0.3, '#d3d9e0'); }); if (S.nozzle) at(148, 42, function () { rr(-1.6, 2.6, 3.4, 1.2, 0.3, '#23252b'); pa('M-1.2 -1H1.2V0.6H1.7V1.4L0.4 2.8H-0.4L-1.7 1.4V0.6H-1.2Z', ['#a9b1bb', '#4b515d'], null, 0, -1, 2.8); }); printedToy(154.6, 45.8, FILS[S.filCol][0]);
      gearCabinet(t);
      // globe
      drop(172, 62, 6.4); rr(171.4, 48, 1.2, 12, 0.4, soft2('#8a6240')); pa('M167.6 61.6Q172 57.6 176.4 61.6Z', soft2('#8a6240')); pa('M172 48.6A8.4 8.4 0 0 0 176.4 33.4', null, '#c99d3a', 0.8); el(172, 40.6, 6.6, 6.6, ['#7cc4ea', '#2f78b0']); ctx.save(); ctx.beginPath(); ctx.arc(172, 40.6, 6.5, 0, 7); ctx.clip(); var gs = t / (acting2('globe') ? Math.max(40, 40 + 900 * ez(0.3, 0.6, (t - act.t0) / act.dur)) : 2600); [[0, -2.6, 2.6, 1.8], [2.2, 1.6, 1.4, 2.4], [7, -1.6, 3.4, 2], [9, 2.6, 1.6, 1], [13, 0, 2, 2.6]].forEach(function (q) { var gx = (q[0] + gs) % 18 - 9; el(172 + gx, 40.6 + q[1], q[2], q[3], '#6fbf6a'); }); ctx.restore(); el(169.6, 37.8, 1.8, 1.4, '#ffffff44');
      if (frame % 40 < 2) el(120, 14, 0.2, 0.2, '#fff');
    },
    workshop: function (t) {
      var i, x; // netted cage for test flights
      drop(123, 62, 21); rr(103, 20, 40, 41.6, 0.8, '#e6eef444', '#5d6570', 0.7); ctx.save(); ctx.beginPath(); ctx.rect(103, 20, 40, 41.6); ctx.clip(); for (i = -8; i < 26; i++) { ln([103 + i * 3.4, 20, 113 + i * 3.4 + 10, 62], '#7d879344', 0.16); ln([123 + i * 3.4, 20, 103 + i * 3.4, 62], '#7d879344', 0.16); } ctx.restore();
      rr(108, 58.6, 10, 3, 0.4, ['#3a3d46', '#1d1f25']); txt('H', 113, 60, 2, '#ffd23f', 'center', 900); if (!acting('drone')) { var dy = Math.sin(t / 600) * 2; at(123 + Math.sin(t / 1300) * 9, 40 + dy, function () { icon('drone', -4.5, -2, 1, t); }, 1.1, Math.cos(t / 1300) * 0.1); } [103, 122.4, 142].forEach(function (q) { rr(q - 0.5, 19.6, 1, 42, 0.3, ['#8a929d', '#5d6570', 1]); });
      rr(108, 8, 30, 7.6, 0.8, ['#23252b', '#14161b']); txt('TEST FLIGHTS', 123, 10.6, 2.6, '#ffd23f', 'center', 900); txt((S.crashFree || S.plays) + ' ok', 123, 13.6, 2, '#4ef08a', 'center', 700); for (i = 0; i < 3; i++) { x = 98 + i * 0.4; rr(x, 57 - i * 5, 4.4, 4.6, 0.4, soft2(['#c99d6b', '#6f98d0', '#b98a5a'][i])); }
    },
    garage: function (t) {
      var i; // parts he bought for the car
      plank(98, 15, 26, 1.2, '#8a929d'); plank(98, 27, 26, 1.2, '#8a929d'); for (i = 0; i < Math.min(4, S.oil); i++) at(101.4 + i * 4.4, 11.4, function () { rr(-1.9, -2.6, 3.8, 6.2, 0.6, ['#3f86d0', '#1f4f8a']); rr(0.4, -3.6, 1.2, 1.2, 0.3, '#ffd23f'); rr(-1.3, -0.6, 2.6, 2, 0.2, '#fff'); }); if (!S.oil) txt('OIL', 104, 13.4, 2, '#8f949d'); if (S.wipers > 0) [0, 1].forEach(function (k) { ln([119 + k * 2, 14.6, 121 + k * 2, 5], '#17181c', 0.7); }); if (S.freshUntil > Date.now()) at(103, 21, function () { ln([0, -4.6, 0, -2], '#fff', 0.2); el(0, 0, 2.2, 2.2, ['#ffb0c4', '#ff6f8f']); pa('M0 -2C0.8 -3.4 2 -3.4 2.4 -2.8C2 -2 1 -1.8 0 -2Z', '#6fbf6a'); }, 1, Math.sin(t / 700) * 0.2); [['#ffb14a', 109], ['#6fce74', 113], ['#b78bff', 117]].forEach(function (q) { rr(q[1], 22, 2.8, 5, 0.5, soft2(q[0])); rr(q[1] + 0.8, 20.8, 1.2, 1.4, 0.2, '#e9ebee'); });
      drop(109, 62, 11); [[104, 57], [114, 57], [109, 48.6]].forEach(function (q) { el(q[0], q[1], 5, 5, ['#3a3d46', '#17181c']); el(q[0], q[1], 2.7, 2.7, ['#dfe3e8', '#8a929d']); el(q[0], q[1], 0.7, 0.7, '#3a3d46'); }); if (S.tyreBrand) txt(S.tyreBrand.toUpperCase(), 109, 41.4, 2, '#1f4f9a', 'center', 900);
      // bike on a trainer
      drop(138, 62, 14); if (!acting2('bike')) { wheel(128.4, 56.6, 5.2); wheel(147.6, 56.6, 5.2); } var fr = '#e0503f'; ln([128.4, 56.6, 135.6, 56.6, 144, 46.6, 133.6, 46.6, 128.4, 56.6], fr, 1); ln([135.6, 56.6, 133, 43.6], fr, 1); ln([147.6, 56.6, 143.6, 43.6], fr, 1); rr(130, 42.4, 6, 1.6, 0.8, '#17181c'); pa('M143.4 43.6L145.4 42.6C147.6 42.4 147.4 45.4 145.8 45.4', null, '#23252b', 0.8); el(135.6, 56.6, 1.5, 1.5, '#8a929d'); var pd = acting2('bike') ? t / 110 : 0.6; ln([135.6 - Math.cos(pd) * 2.6, 56.6 - Math.sin(pd) * 2.6, 135.6 + Math.cos(pd) * 2.6, 56.6 + Math.sin(pd) * 2.6], '#23252b', 0.6);
      rr(130, 12, 20, 15, 0.4, '#14161b'); rect(130.8, 12.8, 18.4, 13.4, ['#ff8a5a', '#7a3f8f']); po([[130.8, 26.2], [137, 18], [141, 22.4], [144.4, 19], [149.2, 26.2]], '#3b2566'); ln([134, 26.2, 140, 23.6, 146, 26.2], '#ffe14d', 0.3); txt('RIDE', 140, 15.6, 2.6, '#fff', 'center', 900);
    },
    shop: function (t) {
      var i; // decorating counter
      rr(100, 10, 28, 4, 0.8, soft2('#57b7ff', 0.12)); txt('DECORATING', 114, 12.1, 2.4, '#fff', 'center', 900); WALLS.forEach(function (w, k) { var x = 101 + (k % 6) * 4.5; rr(x, 17, 4, 10, 0.3, soft2(w.c), '#00000022', 0.12); if (w.pc) for (i = 0; i < 4; i++) el(x + 1 + (i % 2) * 2, 19 + i * 2, 0.5, 0.5, w.pc); el(x + 2, 16.6, 0.4, 0.4, '#8a6a4c'); }); FLOORS.forEach(function (f, k) { rr(102 + k * 5, 30, 4.4, 5, 0.3, soft2(f.c), f.line, 0.14); ln([102.4 + k * 5, 32.4, 106 + k * 5, 32.4], f.pc, 0.3); });
      drop(114, 62, 14); box(101, 45, 26, 16.6, '#8fb8dc', 0.6); [['#ff6fae', 105], ['#ffd23f', 112], ['#6fce74', 119]].forEach(function (q) { rr(q[1], 39.6, 5.4, 5.4, 0.6, ['#f1f3f5', '#aab1ba']); rr(q[1], 41.4, 5.4, 2, 0, q[0]); el(q[1] + 2.7, 39.7, 2.7, 0.6, q[0]); });
      // parcel lockers for everything ordered online
      drop(148, 62, 16); rr(133, 12, 30, 49.6, 0.8, ['#ffcf4a', '#e8a01e']); rr(134.4, 14, 27.2, 6, 0.6, '#2b2d34'); txt('ONLINE · 📦 ' + S.parcels.length, 148, 17.2, 2.8, '#ffe14d', 'center', 800); for (i = 0; i < 12; i++) { var lx = 134.6 + (i % 3) * 9.2, ly = 22 + Math.floor(i / 3) * 9.6, p = S.parcels[i]; rr(lx, ly, 8.4, 8.8, 0.4, p ? ['#fff3cf', '#f0d68e'] : ['#f7b93a', '#dd9a1c'], '#a86a10', 0.14); if (p) txt(p.icon || '📦', lx + 4.2, ly + 4.6 + Math.sin(t / 300 + i) * 0.3, 4.4, '#222'); else rr(lx + 6.6, ly + 3.4, 0.7, 2, 0.3, '#8a5a10'); }
    }
  };
  function printedToy(x, y, c) { at(x, y, function () { pa('M-2.4 0H2.4L1.8 -1.4C2.8 -2.4 2.8 -3.4 1.8 -4L0 -5.6L-1.8 -4C-2.8 -3.4 -2.8 -2.4 -1.8 -1.4Z', soft2(c, 0.12), null, 0, -5.6, 0); el(-0.8, -3, 0.35, 0.4, '#23252b'); el(0.8, -3, 0.35, 0.4, '#23252b'); }); }

  /* ---- cooking and eating: first he gets it (fridge, stove or kettle), then he eats it, each kind of food in its own way */
  var FROM = { apple: 'fridge', cake: 'fridge', soy: 'fridge', milktea: 'fridge', beer: 'fridge', veg: 'fridge', csoy: 'fridge', ccake: 'fridge', coffee: 'kettle', tea: 'kettle' };
  var EATX = { fridge: 55, kettle: 50, stove: 22 };
  function drawEat(a, p, t, x, y, o) {
    var id = a.data.id || a.data.icon, src = a.data.src, prep = src ? 0.36 : 0, q = Math.max(0, (p - prep) / (1 - prep)), keep = 1 - Math.min(1, q * 1.1), chew = Math.floor(t / 180) % 2;
    var liquid = /coffee|tea|soy|beer/.test(id), k = Math.abs(Math.sin(q * Math.PI * 4));
    if (p < prep) {
      var r = p / prep; o.look = src === 'fridge' ? 0.8 : -0.8; o.pose = src === 'fridge' ? [[2.6, 19.6], [16.6, 14]] : src === 'kettle' ? [[-0.6, 11.4], [5, 16.4]] : [[-0.4, 11 + Math.sin(t / 110)], [4.4, 16]];
      o.front = function () { if (src === 'kettle') { at(0, 11, function () { pa('M-4 4L-3 -1.6C-2.6 -3.4 2.6 -3.4 3 -1.6L4 4Z', ['#f2604f', '#b3281f'], null, 0, -3, 4); pa('M-3.4 -0.6L-5.6 -1.8', null, '#c23a30', 1); rr(-3, -3.6, 6, 0.9, 0.4, '#2b2d34'); }, 1, -0.7 * hump(0.1, 0.98, r)); if (r > 0.2 && r < 0.9) ln([-5.6, 12, -5.8, 19], id === 'coffee' ? '#6b4423' : '#cfe0a0', 0.6); at(-9, 18, function () { icon(a.data.icon, 0, 0); }); steam(-8, 17, t, 3, 9); } if (src === 'stove') { ln([-0.4, 11 + Math.sin(t / 110), -2, 4], '#8a929d', 0.6); el(-2.2, 3.4 + Math.sin(t / 110) * 0.6, 1.4, 0.8, '#c9ced6'); } };
      return;
    }
    o.mouth = chew ? 'open' : 'happy';
    if (id === 'veg') { o.mouth = 'sad'; }
    if (liquid) { var up = ez(0, 0.2, k), hx = 12.6 - up * 1.4, hy = 17 - up * 4.2; o.pose = [[2.6, 20], [hx, hy]]; if (up > 0.7) { o.mouth = 'flat'; o.eyesClosed = true; } o.rot = -0.05 * up; o.over = function () { at(hx, hy - 1, function () { if (id === 'csoy') { carton(-1.3, -4.6); ln([0.6, -4, -0.8, -7], '#ff7fae', 0.4); } else icon(a.data.icon, -2.6, -3); }, 1.25, -0.5 * up); }; }
    else if (id === 'apple') { o.pose = [[2.6, 20], [11.6, 13.4 - k * 1]]; o.over = function () { icon('apple', 8.8, 8.6 - k * 1, Math.max(0.2, keep)); if (chew) for (var i = 0; i < 4; i++) el(7 + i * 1.5, 13 + i % 2 + (t / 90 % 3), 0.35, 0.3, '#fff3d6'); }; }
    else if (id === 'cake' || id === 'ccake') { var big = id === 'ccake', lit = big && q < 0.35; if (lit) o.mouth = q > 0.2 ? 'open' : 'happy'; o.pose = [[5.4, 19.4], [lit ? 13 : 11.6, lit ? 19 : 18 - k * 5.6]]; o.over = function () { at(3.6, 14.4, function () { if (big) { rr(-1.6, 0.4, 13, 5.4, 0.8, ['#fff8f0', '#f1d9d9']); rr(-1.6, 2.4, 13, 0.9, 0, '#e85b6c'); [0.4, 3.6, 6.8, 10].forEach(function (cx, i) { if (!lit && keep < 0.75 - i * 0.2) { rr(cx - 2, 0.3, 3.2, 5.6, 0.3, '#f6dba6'); } else el(cx, 0.2, 0.9, 0.9, '#e0344f'); }); rr(4.6, -3, 0.7, 3.2, 0.2, '#57c7ff'); if (lit && q < 0.24) { glow(5, -4, 4, '#ffd23f', 0.8); pa('M5 -5.6c1 1.4 0.8 2.4 0 2.4s-1 -1 0 -2.4z', '#ff9f1c'); } else if (q < 0.5) steam(5, -4, t, 2, 5); } else { el(4, 6, 5.4, 1, '#fff', '#c9ced6', 0.14); icon('cake', 1, 0, Math.max(0.15, keep)); } }); if (!lit) { ln([11.6, 18 - k * 5.6, 9.8, 15 - k * 4], '#c9ced6', 0.45); } }; }
    else if (id === 'steak') { o.pose = [[5, 17.4 + Math.sin(t / 90) * 0.8], [12.6, 17.2 - k * 4]]; o.over = function () { el(9, 21.4, 7, 1.8, ['#4b4f59', '#23252b']); at(5.4, 19.4, function () { ctx.beginPath(); ctx.rect(0, -2, 7.4 * Math.max(0.15, keep), 8); ctx.clip(); steakPic(0, 0, 1.15); }); ln([5, 17.4, 7, 20.4], '#dfe3e8', 0.5); ln([12.6, 17.2 - k * 4, 11, 20 - k * 6], '#dfe3e8', 0.4); steam(6, 18, t, 4, 10); for (var i = 0; i < 5; i++) { var s = (t / 300 + i / 5) % 1; el(5 + i * 2, 20 - Math.sin(s * 3) * 2.4, 0.22, 0.22, '#ffb03a'); } }; }
    else if (id === 'hotpot') { o.pose = [[4, 19.4], [12.4, 18 - k * 5]]; o.over = function () { rr(1.4, 19, 15.2, 5, 1.6, ['#c9ced6', '#7f8893']); el(9, 19.2, 7.4, 1.7, '#8a929d'); ctx.beginPath(); ctx.ellipse(9, 19.2, 6.8, 1.4, 0, Math.PI / 2, Math.PI * 1.5); done('#d8372a'); ctx.beginPath(); ctx.ellipse(9, 19.2, 6.8, 1.4, 0, -Math.PI / 2, Math.PI / 2); done('#f4e6c4'); for (var i = 0; i < 7; i++) { var b = Math.abs(Math.sin(t / 130 + i * 2)); el(4 + i * 1.7, 19.2, 0.6 * b, 0.4 * b, i < 3 ? '#ff8a6a' : '#fff'); } [0, 0.7].forEach(function (d) { ln([12.4 + d, 18 - k * 5, 10 + d, 20.6 - k * 7], '#a9794d', 0.3); }); el(10.2, 20 - k * 7, 1.2, 0.7, '#e9b393'); steam(3, 17, t, 6, 13); }; }
    else { o.pose = [[5.6, 18.4], [12.4, 17 - k * 3.6]]; o.over = function () { icon(a.data.icon, 3, 14.2, Math.max(0.3, keep)); [0, 0.7].forEach(function (d) { ln([12.4 + d, 17 - k * 3.6, 8.6 + d * 0.6, 15.4 - k * 3.4], '#a9794d', 0.3); }); if (k > 0.3) el(8.6, 15 - k * 3.2, 0.9, 0.6, '#e9b393'); steam(5, 13, t, 3, 8); }; }
  }

  function draw(t) {
    if (simon) { drawSimon(t); return; }
    if (ending) { if (t - ending.t0 < 7000) { drawEnding(t); return; } ending = null; hintUI(); }
    if (viva) { if (t - viva.t0 < 7000) { drawViva(t); return; } viva = null; graduate(); hintUI(); }
    if (mini) { drawMini(t); return; }
    syncScene(); var cam = camX, list = spots(); camX = Math.round(cam * HD) / HD;
    ctx.save(); ctx.translate(-camX, 0); try { drawRoom(t, S.scene, list); } finally { ctx.restore(); camX = cam; }
    var fade = 1 - (t - roomT) / 260; if (fade > 0) al(fade * 0.75, function () { rect(0, 0, W, H, '#14101c'); });
  }
  function drawRoom(t, sc, list) {
    if (sc === 'job') { jobScene(t); marks(t, list); return; }
    (DRAW[sc] || home)(t); if (EXT[sc]) EXT[sc](t); doors(t); openings(t);
    if (S.asleep) { if (sc === 'bedroom') sleeper(t); tint(sc); marks(t, list); return; }
    var a = busy() ? act : null, e = a ? t - a.t0 : 0, p = a ? Math.max(0, Math.min(1, e / a.dur)) : 0, frame = Math.floor(t / 125), i, f = a && a.type === 'use' ? FX[a.data.k] : null;
    var x = jx, y = FLOOR - SH + 1;
    var o = { mouth: S.sick || S.mood < 30 ? 'sad' : S.mood >= 60 ? 'happy' : 'flat', glint: frame % 40 < 2, blink: frame % 32 === 0, look: facing * 0.9 };
    if (stepping) { o.gait = { k: 'walk', ph: stride }; o.dy = -Math.abs(Math.sin(stride)) * 0.7; } else o.dy = Math.sin(t / 700) * 0.12;
    if (reach) { var rk = Math.min(1, (t - reach.t0) / 200), rs = reach.s.r, side = facing || 1, ry = Math.max(8, Math.min(18, rs[1] + rs[3] / 2 - y)); o.pose = side > 0 ? [[2.6, 20], [15.6 + rk * 3, 20 - rk * (20 - ry)]] : [[2.4 - rk * 3, 20 - rk * (20 - ry)], [15.4, 20]]; }
    if (a) {
      if (!stepping) o.look = 0;
      if (a.type === 'no') { o.dx = Math.sin(t / 40) * 0.8; o.mouth = 'sad'; o.pose = [[2.6 + Math.sin(t / 50) * 1.4, 12], [15.4 + Math.sin(t / 50) * 1.4, 12]]; }
      if (/pat|game|drone|photo|grad|spin|pill/.test(a.type)) o.mouth = 'happy';
      if (a.type === 'pat') o.blush = true;
      if (a.type === 'eat') drawEat(a, p, t, x, y, o);
      if (f) { if (f.run) o.gait = { k: f.run === true ? 'run' : f.run, ph: t / (f.run === 'ride' ? 110 : f.run === 'walk' ? 130 : 95), p: p }; if (f.sit) o.gait = { k: 'sit', p: ez(0, 0.14, p) * (1 - ez(0.92, 1, p)) }; if (f.pose && !stepping) o.pose = f.pose(p, t, a); if (f.o) f.o(o, p, t, a); if (f.ladder) o.dy = -22 * ez(0, 0.12, p) * (1 - ez(0.92, 1, p)); }
      if (!stepping) poses(a, p, t, o, x, y);
    }
    if (f && !stepping) {
      if (f.ladder) at(x + 9, FLOOR, function () { var up = ez(0, 0.12, p) * (1 - ez(0.92, 1, p)); ctx.scale(1, Math.max(0.05, up)); ln([-6, 0, -3.6, -21.6], '#d9a35a', 1.1); ln([6, 0, 3.6, -21.6], '#d9a35a', 1.1); for (var n = 0; n < 4; n++) ln([-5.4 + n * 0.55, -3 - n * 5, 5.4 - n * 0.55, -3 - n * 5], '#b9803a', 0.9); rr(-5.4, -22.2, 10.8, 1.4, 0.4, soft2('#e8b46a')); });
      if (f.back) at(x, y, function () { f.back(p, t, a); });
      o.prop = f.prop ? function () { f.prop(p, t, a); } : null; o.over = f.over ? function () { f.over(p, t, a); } : null;
    }
    if (a && a.type === 'drive') driveScene(t, a, p, sc); else drawJelly(x + (o.dx || 0), y + (o.dy || 0), o);
    if (o.front) at(x, y, o.front);
    if (sc === 'home' && visitOn()) visitDraw(t);
    if (f && !stepping) { if (f.abs) f.abs(p, t, a); if (f.front) at(x, y, function () { f.front(p, t, a); }); }
    if (a && !stepping) flourish(a, p, e, t, x, y, frame, sc);
    tint(sc); marks(t, list);
  }
  // hands for the older actions, so every prop is really held
  function poses(a, p, t, o, x, y) {
    var ty = a.type;
    if (ty === 'game') { o.pose = [[5, 19 + Math.sin(t / 60) * 0.3], [13, 19 + Math.sin(t / 74) * 0.3]]; o.rot = Math.sin(t / 340) * 0.07; o.dy = Math.sin(t / 170) > 0.8 ? -1.6 : 0; o.look = 0.8; o.over = function () { icon('pad', 4, 17.4); }; }
    else if (ty === 'photo') { var up = ez(0, 0.15, p) * (1 - ez(0.5, 0.65, p)); o.pose = [[5, 19 - up * 8.4], [13, 19 - up * 8.4]]; o.over = function () { icon('camera', 5.7, 15.6 - up * 8.6); }; }
    else if (ty === 'drone') { o.pose = [[5, 18.8], [13, 18.8]]; o.look = Math.sin((t - a.t0) / 520); o.over = function () { rr(5, 17.4, 8, 2.8, 0.7, ['#4b4f59', '#23252b']); el(7 + Math.sin(t / 200) * 0.2, 18.5, 0.6, 0.5, '#8d939f'); el(11, 18.5 + Math.sin(t / 160) * 0.2, 0.6, 0.5, '#8d939f'); ln([9, 17.4, 9, 14.8], '#8d939f', 0.24); }; }
    else if (ty === 'music') { o.pose = [[1.4, 18 + wob(t, 220, 1)], [17, 13.4 - wob(t, 220, 1.6)]]; o.rot = Math.sin(t / 220) * 0.06; o.eyesClosed = true; o.mouth = 'happy'; o.prop = function () { phones('#4b505e'); }; }
    else if (ty === 'study') { o.pose = [[5.4, 17.6 + Math.abs(Math.sin(t / 60)) * 0.7], [12.6, 17.6 + Math.abs(Math.sin(t / 74)) * 0.7]]; o.glint = true; }
    else if (ty === 'print') { o.pose = [[2.6, 20], [16.4, 13 + Math.sin(t / 200) * 0.6]]; o.look = 0.8; }
    else if (ty === 'clean') { o.look = -0.8; o.pose = [[-0.4 + Math.sin(t / 80) * 1.2, 13 + Math.cos(t / 80)], [6, 14.6]]; o.over = function () { rr(-2.4 + Math.sin(t / 80) * 1.2, 11.6 + Math.cos(t / 80), 3.6, 2.2, 0.6, ['#ffe07a', '#6fce74']); at(3.4, 11, function () { icon('dish', 0, 0); }, 1, 0.8); }; }
    else if (ty === 'pill') { var g = p < 0.5; o.pose = [[2.6, 20], g ? [13, 14 - p * 5] : [15.6, 7]]; o.over = function () { if (g) icon('pill', 9.4, 10.4 - p * 5); }; if (!g) o.dy = -Math.abs(Math.sin(p * 18)) * 2; else o.mouth = 'open'; }
    else if (ty === 'spin') o.sx = Math.cos(p * Math.PI * 4);
    else if (ty === 'grad') { o.pose = [[0, 8 + Math.sin(t / 130)], [18, 8 - Math.sin(t / 130)]]; o.dy = -Math.abs(Math.sin(t / 170)) * 2.4; }
  }
  // the car: the roller door goes up, the car turns into the street and drives off; coming home from a trip it rolls in
  function driveScene(t, a, p, sc) {
    var car = S.car === 'audi' && sc !== 'travel' ? audi : jazz, i, cx;
    if (sc !== 'garage') { cx = -38 + Math.min(1, p * 1.2) * 94; for (i = 0; i < 3; i++) { var sp = ((t / 500) + i / 3) % 1; al(0.4 * (1 - sp), function () { el(cx - 2 - sp * 6, 58.6 - sp * 2, 0.8 + sp * 1.4, 0.7 + sp, '#ffffff'); }); } car(cx, 46 - Math.abs(Math.sin(t / 90)) * 0.25, S.carClean < 50); return; }
    var up = ez(0, 0.22, p) * (1 - ez(0.84, 1, p)), away = ez(0.2, 0.5, p), go = p < 0.5 ? 0 : (p - 0.5) / 0.3, tod = hourKind(), hh = 35 * up;
    ctx.save(); ctx.beginPath(); ctx.rect(3.4, 38.6 - hh, 41.2, hh); ctx.clip(); rect(3, 3, 42, 36, tod === 'night' ? ['#101a3c', '#33437a'] : tod === 'dusk' ? ['#5f6fb0', '#ffb272'] : ['#6fbdf0', '#d6f0fc']); for (i = 0; i < 6; i++) { rect(3 + i * 7.4, 16 + (i * 5) % 4, 7, 16, ['#c98f72', '#d8b48f', '#a9bccb', '#c7a18a', '#b8c4a8', '#d3a98c'][i]); rr(5 + i * 7.4, 20, 2.6, 3, 0.2, '#ffe9a8'); } rect(3, 29, 42, 10, ['#7d828b', '#5d626b']); for (i = 0; i < 5; i++) rect(4 + i * 9, 34, 5, 0.6, '#f7e9b4');
    ctx.restore();
    ctx.save(); if (away > 0.5) { ctx.beginPath(); ctx.rect(3.4, 3, 41.2, 36); ctx.clip(); }
    if (go < 1) at(4 + away * 6 + go * 44, 46 - away * 16.6 - Math.abs(Math.sin(t / 90)) * 0.2, function () { car(0, 0, S.carClean < 50); for (i = 0; i < 3; i++) { var s = ((t / 400) + i / 3) % 1; al(0.5 * (1 - s), function () { el(-2 - s * 7, 12.6 - s * 2, 0.9 + s * 1.8, 0.8 + s, '#ffffff'); }); } }, 1 - away * 0.42);
    ctx.restore();
  }
  function flourish(a, p, e, t, x, y, frame, sc) {
    var i, ty = a.type;
    if (ty === 'pill') { if (p >= 0.5) for (i = 0; i < 3; i++) at(x - 2 + i * 11, y + ((i * 7) % 5), function () { icon('spark', -2.5, -2.5); }, 0.6 + 0.5 * Math.abs(Math.sin(t / 200 + i))); }
    else if (ty === 'photo') {
      if (e > 900 && e < 1160) al(1 - (e - 900) / 260, function () { rect(camX, 0, W, H, '#ffffff'); });
      if (e >= 1060) { var k = Math.min(1, (e - 1060) / 250), px = Math.min(camX + 84, x + 34); at(px, 20 - (1 - k) * 6, function () { rr(-9.4, -9.4, 19, 21, 0.4, '#00000033'); rr(-9.6, -10, 19, 21, 0.4, ['#ffffff', '#ece9df']); ctx.save(); ctx.beginPath(); ctx.rect(-8, -8.4, 15.8, 13.4); ctx.clip(); rect(-8, -8.4, 16, 14, ['#7cc3ef', '#e4f5fc']); el(4.4, -5, 1.5, 1.5, '#ffd94a'); pa('M-8 1C-5 -2 -2 -1 0 0.6C3 -1.6 6 -1 8 0.4V6H-8Z', ['#7cc46e', '#3f8a4a'], null, 0, -2, 6); ctx.restore(); }, 1, 0.05); }
    } else if (ty === 'drone') { var dx = camX + 8 + (W - 28) * (0.5 + 0.5 * Math.sin(e / 520)), dy = 10 + 4 * Math.sin(e / 230); if (e > 1500 && e < 2100) dy += Math.sin((e - 1500) / 600 * Math.PI) * 8; at(dx + 4.5, dy + 2, function () { icon('drone', -4.5, -2, 1, t); }, 1.2, Math.cos(e / 520) * 0.14 + (e > 1500 && e < 2100 ? (e - 1500) / 600 * Math.PI * 2 : 0)); }
    else if (ty === 'music') at(x, y, function () { tune(t, 4, -2, 3); });
    else if (ty === 'grad') { icon('cap', x + 3, y - 2.6 - Math.abs(Math.sin(t / 170)) * 2.4); confetti.forEach(function (c, n) { var cy = (c.y + c.v * e / 1000) % H; at(camX + c.x + 2 * Math.sin(e / 200 + c.x), cy, function () { ctx.scale(1, Math.cos(t / 150 + n)); rr(-0.8, -0.5, 1.6, 1, 0.15, c.c); }, 1, n); }); }
    else if (ty === 'clean') { rr(31.7, 39.8, 0.8, 4.2, 0.3, '#8fd4f5cc'); }
    else if (ty === 'spin') { for (i = 0; i < 6; i++) { var sa = t / 260 + i * Math.PI / 3; at(x + 9 + Math.cos(sa) * 13, y + 12 + Math.sin(sa) * 9, function () { icon('spark', -2.5, -2.5); }, 0.8); } }
    else if (ty === 'pat') { for (i = 0; i < 3; i++) { var hp2 = (p + i / 3) % 1; al(1 - hp2, function () { at(x + 4 + i * 5 + Math.sin(hp2 * 7 + i) * 1.4, y - 1 - hp2 * 13, function () { icon('heart', -2.5, -2.5); }, 0.8 + hp2 * 0.4); }); } }
    else if (ty === 'print') { for (i = 0; i < 3; i++) { var q = (t / 900 + i / 3) % 1; al(1 - q, function () { el(85 + Math.sin(t / 130) * 3.4, 34 - q * 6, 0.5 + q, 0.4 + q, '#ffffff'); }); } if (p > 0.8) at(85, 41, function () { printedToy(0, 0, FILS[S.filCol][0]); }, 1 + (p - 0.8) * 3); }
    else if (ty === 'study') { for (i = 0; i < 4; i++) { var s2 = (t / 1300 + i / 4) % 1; al(Math.sin(s2 * Math.PI), function () { txt(['{ }', 'Σ', '∂x', '✓'][i], x + 2 + i * 5, y - 1 - s2 * 11, 2.6, COL4[i], 'center', 800); }); } }
    else if (ty === 'eat' && a.data.src && p < 0.36) { var r = p / 0.36; if (a.data.src === 'fridge') { var g = ez(0.35, 1, r); if (r > 0.3) at(84 - g * (84 - x - 14), 42 + g * (y + 13 - 42) - Math.sin(g * Math.PI) * 6, function () { if (a.data.id === 'csoy') carton(-1.3, -3); else icon(a.data.icon, -3, -3); }, 1 + g * 0.2); } else if (a.data.src === 'stove') { for (i = 0; i < 4; i++) { var w = i * 1.3 + t / 220; el(13.5 + Math.cos(w) * 5, 33 - Math.abs(Math.sin(w)) * 5, 0.9, 0.7, ['#5fae54', '#e0453a', '#e9b393', '#ffd23f'][i]); } if (r > 0.8) at(13.5 + (r - 0.8) * 5 * (x - 4), 32, function () { icon(a.data.icon, -4, -2); }); } }
  }

  function needsAttention() { return S.sick || S.dishes >= 3 || S.hunger < 25 || S.mood < 25 || S.energy < 20 || S.clean < 25; }

  var onScreen = true;
  if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { onScreen = en[0].isIntersecting; }).observe(cv);
  // a real game controller (Xbox, PlayStation, Switch Pro...): D-pad or left stick walks, A/B, Start = Menu, Select = Map
  var gpWas = {}, gpWalk = 0, gpOn = false;
  addEventListener('gamepadconnected', function () { if (!gpOn) { gpOn = true; toast('🎮 Controller connected', '🎮 手柄已连接'); } });
  function gamepad(now) {
    var pads = navigator.getGamepads ? navigator.getGamepads() : [], g = null, i;
    for (i = 0; i < pads.length; i++) if (pads[i] && pads[i].connected) { g = pads[i]; break; }
    if (!g) return;
    var btn = function (n) { return !!(g.buttons[n] && g.buttons[n].pressed); }, ax = g.axes[0] || 0, ay = g.axes[1] || 0;
    var st = { left: btn(14) || ax < -0.5, right: btn(15) || ax > 0.5, up: btn(12) || ay < -0.5, down: btn(13) || ay > 0.5, a: btn(0), b: btn(1), start: btn(9), select: btn(8), prev: btn(4), next: btn(5) };
    // left and right: held means walking in a room; anywhere else they act like presses
    var dir = st.left ? -1 : st.right ? 1 : 0;
    if (dir && !gpWalk && !simon && !mini && menu.hidden && roomy()) { if (walkOn(dir)) gpWalk = dir; }
    if (gpWalk && gpWalk !== dir) { if (walk === gpWalk) walk = 0; gpWalk = 0; }
    Object.keys(st).forEach(function (k) {
      if (gpWalk && (k === 'left' || k === 'right')) { gpWas[k] = st[k] ? now : 0; return; }
      var t0 = gpWas[k] || 0;
      if (st[k] && !t0) { gpWas[k] = now; sfx(k === 'a' ? 'ok' : k === 'b' ? 'back' : 'tap'); pad(k); }
      else if (st[k] && /up|down|left|right/.test(k) && now - t0 > 320) { gpWas[k] = now - 180; pad(k); } // hold to repeat in menus
      else if (!st[k]) gpWas[k] = 0;
    });
  }
  function loop(now) {
    var dt = Math.min(now - (loop.prev || now), 100); loop.prev = now;
    if (gpOn) gamepad(now);
    stepMotion(now, dt);
    if (onScreen && (now - lastFrame >= 32 || now < lastFrame)) { lastFrame = now; draw(now); } // about 30 pictures a second, none while the screen is scrolled out of sight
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
  // little chiptune blips, off until the player turns them on (Menu → Sound); square waves, like a real handheld
  var actx = null;
  function sfx(kind) {
    if (!S.sound) return;
    try {
      if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
      var notes = { tap: [[660, 0.035]], ok: [[784, 0.05], [1175, 0.07]], back: [[523, 0.05], [392, 0.06]], coin: [[988, 0.06], [1319, 0.12]], spend: [[440, 0.05], [330, 0.08]], pop: [[880, 0.04], [1047, 0.05], [1319, 0.08]] }[kind] || [[660, 0.04]];
      var t = actx.currentTime + 0.01;
      notes.forEach(function (n) {
        var o = actx.createOscillator(), g = actx.createGain(); o.type = 'square'; o.frequency.value = n[0];
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + n[1]);
        o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + n[1] + 0.02); t += n[1] * 0.9;
      });
    } catch (e) {}
  }
  function toast(en, zh) {
    toastEl.innerHTML = L(en, zh); toastEl.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { toastEl.hidden = true; }, 2200);
  }
  function refuse(en, zh) { start('no', 700); say(en, zh); }

  // phones: the stat panel is far below the handheld, so a small row of bars sits on the handheld itself (CSS shows it only there)
  var miniRow = h('div', 'pj-glance'), miniBars = {};
  miniRow.setAttribute('aria-hidden', 'true');
  [['hunger', '🍜'], ['mood', '💛'], ['energy', '⚡'], ['clean', '🫧']].forEach(function (q) { var d = h('span', 'pj-glance-s', '<b>' + q[1] + '</b><i><u></u></i>', miniRow); miniBars[q[0]] = { el: d, bar: d.querySelector('u') }; });
  var miniCoins = h('span', 'pj-glance-c', '', miniRow);
  root.querySelector('.pj-screen-wrap').after(miniRow);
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
      if (miniBars[k]) { miniBars[k].bar.style.width = v + '%'; miniBars[k].el.classList.toggle('low', v < 25); }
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
    var mc = '🪙 ' + (S.cheat ? '∞' : S.coins); if (miniCoins.textContent !== mc) miniCoins.textContent = mc;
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
      S.sick = false; start('pill', 2400); apply({ mood: 5, hunger: Math.max(0, Math.ceil(25-S.hunger)), clean: Math.max(0, Math.ceil(25-S.clean)) }); if(S.dishes>=5) S.dishes=4; say('Feeling better already 💊', '感觉好多了 💊'); return;
    }
    if (o.id === 'veg') { S.vegRefused++; return refuse(o.say[0][0], o.say[0][1]); }
    if (o.pantry && !(S.pantry[o.pantry] > 0)) return refuse('All gone. Time for a Costco run.', '吃完了，得去趟 Costco');
    if (o.id === 'tea' && S.energy >= 95) return refuse('Already buzzing ⚡', '已经很精神了 ⚡');
    if (['coffee', 'beer', 'tea'].indexOf(o.id) < 0 && S.hunger >= 95) return refuse("I'm full, really", '真的吃不下了');
    S.scene='kitchen'; S.meals++; S.meatStreak++; daily().feed++; var src = FROM[o.id] || (o.dish ? 'stove' : ''); start('eat', src ? 4200 : 2600, { id: o.id, icon: o.icon, src: src, x: src ? EATX[src] : null }); if (src) open(src, 1500); apply(o.d); note('eat', o.en, o.zh);
    if (o.pantry) S.pantry[o.pantry]--;
    var line = pick(o.say); say(line[0], line[1]);
    if (o.id === 'cake' || o.id === 'ccake') { var cd = dayKey(); if (S.cakeDay !== cd) { S.cakeDay = cd; S.cakes = 0; } S.cakes++; if (S.cakes >= 3 && chance(0.5)) catchCold(Date.now(), ['ate far too much cake and felt rough', '蛋糕吃太多，整个人不舒服了']); }
    if (o.dish) S.dishes = Math.min(5, S.dishes + (o.id==='hotpot'?2:1)); checks();
  }
  function doPlay(o) {
    if (S.sick) return refuse("Feeling off. I'm dying.", '不得劲了，要死了');
    if (S.energy < 15) return refuse('Too tired to play', '累了，玩不动');
    if(o.id==='print'&&S.filament<=0)return refuse('Out of filament. Bambu Lab time.', '没耗材了，得上 Bambu Lab 买');
    if(o.id==='drive'&&!driveCar(12))return; if(o.id==='drive')defrost(); if(o.room&&!(o.id==='drone'&&S.scene==='workshop'))S.scene=o.room; S.plays++; daily().play++; earn(3); start(o.animation || o.id, o.id === 'drone' ? 4200 : o.id === 'drive' ? 5200 : o.id === 'print' ? 4200 : 3200); apply(o.d); if (S.outfit === 11) S.mood = clamp(S.mood + 5);
    var line = o.id === 'drive' ? carLine(12) : pick(o.say);
    if (o.id === 'music') { var sg = song(); line = ['♪ ' + sg[2], '♪ ' + sg[2]]; S.lastSong = sg[0]; setTimeout(function () { nowPlaying(sg); }, 900); }
    if (o.id === 'drive' && chance(0.5)) { var rs = song(); setTimeout(function () { nowPlaying(rs, true); }, 1200); }
    if (o.id === 'print') { S.filament--; if (chance(S.nozzle ? 0.05 : 0.25)) line = ['Six hours of printing. Wrong dimensions.', '打印了六个小时，发现尺寸错了']; }
    if (o.id === 'photo' && buffed('zoom')) S.mood = clamp(S.mood + 5);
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
    start('study', 3200); apply({ phd: r.gain, energy: -10, hunger: -6, mood: -3 });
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
      closeMenu(); act = null; S.asleep = true; S.scene = 'bedroom'; S.sleptAt = Date.now(); note('sleep', 'went to bed', '睡觉'); say('Night night, babe.', '晚安宝贝儿');
    }
    render(); save();
  }
  function doClean() {
    if (S.dishes === 0 && S.clean >= 95) return say('Already tidy', '已经很干净了');
    if (S.furniture.includes('dishwasher') && S.dishes) fx('dishwasher'); else start('clean', 2600);
    S.dishes = 0; S.cleans++; earn(4);
    apply({ clean: Math.round(100 - S.clean), mood: 3 }); S.clean=100; say('Sparkling ✨', '干干净净 ✨');
  }
  function doWear() {
    S.outfit = S.owned[(S.owned.indexOf(S.outfit) + 1) % S.owned.length]; fx('o' + S.outfit);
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
  var COLLECT=[['walkman','Walkman','随身听',45],['thinkpad','ThinkPad','ThinkPad 笔记本',120],['garmin','Garmin','Garmin 手表',85],['esp32','ESP32','ESP32 开发板',12],['epaper','E-paper','墨水屏',30],['nokia','Retro Nokia','复古诺基亚',35],['camera','Camera','相机',100],['ps5','PS5','PS5',140],['printer','Bambu Lab A2L','拓竹 A2L 打印机',130],['radio','Pocket radio','迷你收音机',25],['ipod','iPod','iPod',65],['minidisc','MiniDisc','MD 随身听',90],['discman','Discman','CD 随身听',55],['gameboy','Game Boy','Game Boy',60],['kindle','Kindle','Kindle',50],['rpi','Raspberry Pi','树莓派',35],['keyboard','Mechanical keyboard','机械键盘',70],['scope','Oscilloscope','示波器',110],['cassette','Cassette deck','磁带机',75],['polaroid','Instant camera','拍立得',60],['flipper','Flipper Zero','Flipper Zero',95],['espscreen','ESP32 screen','ESP32 屏幕',9]];
  GEAR.forEach(function (g) { COLLECT.push([g[0], g[2], g[3], g[4]]); });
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
    S.sale = chance(0.45) ? { day: dayKey(t), shop: pick(['ebay', 'costco', 'ikea', 'bambu', 'halfords', 'arcteryx', 'taobao', 'gear']) } : null;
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
    if (fr.length) { var fz = uniq(fr.map(function (e) { return e.zh; })), fe = uniq(fr.map(function (e) { return e.en; }));
      zh.push(fz.slice(0, 4).join('，') + (fz.length > 4 ? '，还和另外 ' + (fz.length - 4) + ' 个人聊过' : ''));
      en.push(enList(fe.slice(0, 4).concat(fe.length > 4 ? ['caught up with ' + (fe.length - 4) + ' more people'] : []))); }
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
    { id: 'gear', icon: '📷', en: 'Second-hand camera & audio', zh: '二手影音店', post: true, eta: [15, 45], about: ['Cameras, lenses, speakers, players', '相机、镜头、音响、播放器'] },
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
  ].map(function (a) { return { shop: a[0], id: a[1], kind: a[2], en: a[3], zh: a[4], price: a[5], icon: a[6] }; }).concat(GEAR.map(function (g) { return { shop: 'gear', id: g[0], kind: 'gadget', en: g[2], zh: g[3], price: Math.round(g[4] * 0.9), icon: g[5] }; }));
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
    if (it.kind === 'look') { S.mood = clamp(S.mood + 5); S.lastOut = t; note('out', 'popped into the car dealer, just looking', '去 4S 店看了看，不买', t); if (!quiet) { closeMenu(); fx('look'); } return true; }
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
    else if (p.kind === 'supplies') { S.clean = 100; S.supplies = (S.supplies || 0) + 3; }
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
      if (!quiet && !S.asleep) { var l = pick([['My baby has arrived!', '我的宝贝儿到了'], ['Best moment of the day.', '今天最快乐的时候']]); say(l[0], l[1]); toast('📦 ' + p.en + ' · mood +15', '📦 ' + p.zh + ' · 心情 +15'); if (menu.hidden && !busy() && !S.job && !simon && !mini && !viva && !ending && S.scene !== 'travel') fx('unbox', { icon: p.icon, end: p.kind === 'gadget' && FX[p.id] && p.id !== 'gameboy' ? function () { if (!S.job && !S.asleep) fx(p.id); } : null }); }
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
    var ok = chance(0.7 + 0.1 * P.hands + (S.collections.includes('scope') ? 0.12 : 0)), again = S.builds.includes(b[0]);
    if (ok) {
      if (!again) S.builds.push(b[0]); S.buildCount++; S.mood = clamp(S.mood + 10);
      note('build', 'built ' + an(lc(b[1])) + (again ? ' (v2)' : '') + ' at the workbench', '在工作台做了一个' + b[2] + (again ? '（v2）' : ''), t);
    } else { S.mood = clamp(S.mood - 4); note('build', 'tried to build ' + an(lc(b[1])) + ', it died', '想做个' + b[2] + '，结果没成', t); }
    if (!quiet) {
      S.scene = 'workshop'; start('study', 3200);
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
  var MIDAUTUMN = { 2026: '9-25', 2027: '9-15', 2028: '10-3', 2029: '9-22', 2030: '9-12', 2031: '10-1', 2032: '9-19' }; // the 15th of the 8th lunar month
  var CNY = { 2026: '2-17', 2027: '2-6', 2028: '1-26', 2029: '2-13', 2030: '2-3', 2031: '1-23', 2032: '2-11' };
  function awakeOnly() { return !S.asleep; }
  // which festival is on right now: decorations go up by themselves
  // New Year's Eve evening until the small hours of New Year's Day: fireworks out of the window
  function newYearsEve(t) { var d = t ? new Date(t) : new Date(), m = d.getMonth(), dd = d.getDate(), h = d.getHours(); return (m === 11 && dd === 31 && h >= 17) || (m === 0 && dd === 1 && h < 3); }
  function holiday(t) {
    var d = t ? new Date(t) : new Date(), m = d.getMonth(), dd = d.getDate(), y = d.getFullYear(), c = CNY[y];
    if (c) { var cp = c.split('-'), cd = new Date(y, +cp[0] - 1, +cp[1]), diff = (d - cd) / DAY; if (diff > -2 && diff < 6) return 'cny'; }
    if (m === 11 || (m === 0 && dd <= 5)) return 'xmas'; // up from December until Twelfth Night
    if (m === 10 && dd >= 4 && dd <= 6) return 'bonfire';
    var ma = MIDAUTUMN[y]; if (ma) { var mp = ma.split('-'), md2 = (d - new Date(y, +mp[0] - 1, +mp[1])) / DAY; if (md2 > -2 && md2 < 2) return 'midautumn'; }
    if (m === 9 && dd >= 25) return 'halloween';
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
    else if (MIDAUTUMN[y] === md && hourAt(t) >= 18 && S.holiday !== 'm' + y) { S.holiday = 'm' + y; ev = [['Mooncakes, and a video call with Mum under the same moon. 🥮', '吃了月饼，和妈视频，看的是同一个月亮 🥮'], ['Mid-Autumn Festival: mooncakes and a video call with Mum', '中秋节：吃月饼，和妈视频']]; contact('mum', 'call', t, true); }
    else if (d.getMonth() === 9 && d.getDate() === 31 && hourAt(t) >= 18 && S.holiday !== 'h' + y) { S.holiday = 'h' + y; ev = [['Bought sweets for trick-or-treaters. Nobody came. Ate them all. 🎃', '买了糖等小孩来要，一个都没来，自己全吃了 🎃'], ['Halloween: bought sweets, nobody knocked, ate them himself', '万圣节：买了糖没人来，自己吃了']]; S.hunger = clamp(S.hunger + 10); }
    else if (newYearsEve(t) && d.getMonth() === 0 && S.holiday !== 'n' + y) { // the first hours of New Year's Day: the midnight countdown
      S.holiday = 'n' + y;
      ev = [['3, 2, 1… Happy New Year! 🎆 This is the year I finish the PhD.', '3、2、1……新年快乐！🎆 今年一定毕业'], ["New Year's Eve: counted down to midnight with the fireworks on TV", '跨年夜：跟着电视里的烟花倒数到零点']];
      contact('mum', 'call', t, true);
    }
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
    holidays(t, quiet); // checked every tick, so the New Year countdown lands on midnight
    if (t < S.nextLife) return;
    S.nextLife = t + 10 * 60000;
    gardenTick(t); msTick(t, quiet); bdayTick(t, quiet); momentTick(t); labTick(t, quiet); visitTick(t, quiet);
    var hh = hourAt(t); if (!S.asleep && hh >= 2 && hh < 5 && chance(0.03)) catchCold(t, ['stayed up too late and caught a cold', '熬夜熬感冒了'], quiet);
    td.mood += S.mood; td.n++;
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
    if (S.furniture.includes('desklamp') && S.deskOn) gain += 1; if (S.outfit === 3) gain += 2; if (buffed('keys')) gain += 2; if (buffed('dock')) gain += 2; if (buffed('hires')) gain += 1;
    S.studies++; S.research = clamp(S.research + gain);
    if (h < 6) S.nightStudy++;
    var p = curProject(), failed = chance(0.16);
    if (failed) { S.failures++; S.failStreak++; }
    else { if (S.failStreak >= 5) S.winAfter5 = true; S.failStreak = 0; S.projects[p.id] = clamp((S.projects[p.id] || 0) + gain); }
    var line = failed ? pick(p.fails) : pick(p.lines.concat(STUDY).filter(function (l) { return !/2am/.test(l[0]) || (h >= 1 && h < 4); })); // a '2am' line only at 2am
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
      S.asleep = true; S.scene = 'bedroom'; S.sleptAt = time; note('sleep', 'went to bed', '睡觉', time);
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
    if (!quiet) { if (room) S.scene = room; if (anim) start(anim, 2600, anim === 'eat' ? { icon: 'rice', id: 'rice' } : {}); if (msg) say(msg[0], msg[1]); save(); }
  }

  /* ------------------------------------------------------------------ little canvases: avatars and postcards */
  function withCtx(g, fn) { var old = ctx; ctx = g; try { fn(); } finally { ctx = old; } }
  // a little portrait of him in any outfit (used for the shop and the header)
  function avatar(i, faceOnly) {
    var c = document.createElement('canvas'), g = hiDPI(c, 18, faceOnly ? 15 : 28, faceOnly ? 14 : 7);
    withCtx(g, function () { ctx.translate(0, faceOnly ? 1.2 : 2.1); drawSprite(i, 0, 0); glasses(0, 0, false, false); mouth(0, 0, 'happy'); });
    return c;
  }

  /* ---- postcards: a little picture of every road-trip destination */
  /* ---- road-trip scenes for places from Jelly's saved map: drawn in a 64x40 grid, scaled to the postcard or the travel view */
  var TRIP_REGIONS = [['near', 'Around Bristol', '布里斯托周边', 'cotswolds'], ['sw', 'South West', '英格兰西南', 'jurassic'], ['se', 'London & South East', '伦敦和东南', 'windsor'],
    ['mid', 'Midlands & North', '中部和北部', 'lakes'], ['wales', 'Wales', '威尔士', 'eryri'], ['scot', 'Scotland & N. Ireland', '苏格兰和北爱', 'skye']];
  /* scenes are drawn in a 64 x 40 box; D holds the shared pieces (sky, sea, hills, houses, trees, boats...) */
  var D = {
    sky: function (a, b, cl) { rect(0, 0, 64, 41, [a, b || shade(a, 0.6)]); if (cl === 0) return; [[12, 6, 4.4], [34, 4, 3.4], [54, 8, 4]].slice(0, cl || 3).forEach(function (q) { al(0.85, function () { el(q[0], q[1], q[2], q[2] * 0.26, '#fff'); el(q[0] - q[2] * 0.3, q[1] - q[2] * 0.2, q[2] * 0.45, q[2] * 0.32, '#fff'); el(q[0] + q[2] * 0.3, q[1] - q[2] * 0.12, q[2] * 0.36, q[2] * 0.24, '#fff'); }); }); },
    sun: function (x, y, c) { glow(x, y, 9, c || '#fff0b0', 0.9); el(x, y, 2.3, 2.3, c || '#ffdf6b'); },
    sea: function (y, c, y2) { y2 = y2 || 41; rect(0, y, 64, y2 - y, [shade(c, 0.22), shade(c, -0.22)]); rect(0, y, 64, 0.3, '#ffffff77'); for (var k = 0; k < 14; k++) { var wy = y + 1 + (k * 2.3) % Math.max(1, y2 - y - 1.4), wx = (k * 11.7) % 62; pa('M' + wx.toFixed(1) + ' ' + wy.toFixed(1) + 'q0.9 -0.6 1.8 0t1.8 0', null, '#ffffff88', 0.2); } },
    ground: function (y, c) { pa('M0 ' + (y + 0.6) + 'C16 ' + (y - 0.7) + ' 40 ' + (y + 0.9) + ' 64 ' + (y - 0.1) + 'V41H0Z', [shade(c, 0.14), shade(c, -0.18)], null, 0, y, 41); for (var k = 0; k < 26; k++) { var gx = (k * 17.3) % 64, gy = y + 1.6 + (k * 1.9) % Math.max(1, 39 - y); ln([gx, gy, gx + 0.2, gy - 0.7], shade(c, k % 2 ? 0.2 : -0.24) + '99', 0.16); } },
    sand: function (y, c) { c = c || '#ecd6a0'; pa('M0 ' + (y + 0.8) + 'C20 ' + (y - 1.2) + ' 40 ' + (y + 1.4) + ' 64 ' + y + 'V41H0Z', [shade(c, 0.12), shade(c, -0.12)], null, 0, y, 41); pa('M0 ' + (y + 0.8) + 'C20 ' + (y - 1.2) + ' 40 ' + (y + 1.4) + ' 64 ' + y, null, '#ffffffcc', 0.5); for (var k = 0; k < 22; k++) el((k * 19.1) % 64, y + 1.6 + (k * 2.1) % Math.max(1, 38 - y), 0.22, 0.12, shade(c, -0.25)); },
    peak: function (cx, top, base, half, c, snow) { var h = base - top, L0 = [[cx - half, base], [cx - half * 0.62, base - h * 0.4], [cx - half * 0.4, base - h * 0.52], [cx - half * 0.16, base - h * 0.84], [cx, top]], R0 = [[cx + half * 0.2, base - h * 0.76], [cx + half * 0.38, base - h * 0.6], [cx + half * 0.66, base - h * 0.3], [cx + half, base]];
      po(L0.concat(R0), [shade(c, 0.18), shade(c, -0.05)]); po([[cx, top]].concat(R0).concat([[cx + half * 0.24, base], [cx + half * 0.1, base - h * 0.4], [cx + half * 0.02, base - h * 0.62]]), [shade(c, -0.12), shade(c, -0.26)]); ln([cx - half * 0.3, base - h * 0.4, cx - half * 0.36, base - h * 0.1], shade(c, -0.14) + '88', 0.3);
      if (snow) po([[cx - half * 0.2, base - h * 0.8], [cx, top], [cx + half * 0.24, base - h * 0.73], [cx + half * 0.12, base - h * 0.7], [cx + half * 0.06, base - h * 0.8], [cx - half * 0.03, base - h * 0.68], [cx - half * 0.1, base - h * 0.76]], ['#ffffff', '#dfe8f0']); },
    hill: function (y, amp, per, ph, c) { ctx.beginPath(); ctx.moveTo(-1, 41); for (var x = -1; x <= 65; x += 1) ctx.lineTo(x, y - amp * Math.sin(x / per + ph)); ctx.lineTo(65, 41); ctx.closePath(); done([shade(c, 0.16), shade(c, -0.12)], null, 0, 0, y - amp, 1, 16); },
    win: function (x, y, w, h, a, c) { if (a) pa('M' + x + ' ' + (y + h) + 'V' + (y + w * 0.7) + 'Q' + x + ' ' + (y + w * 0.2) + ' ' + (x + w / 2) + ' ' + (y - w * 0.2) + 'Q' + (x + w) + ' ' + (y + w * 0.2) + ' ' + (x + w) + ' ' + (y + w * 0.7) + 'V' + (y + h) + 'Z', c || ['#7f97ab', '#46596b'], null, 0, y, y + h); else rr(x, y, w, h, 0.12, c || ['#8aa4ba', '#52687c'], '#ffffffaa', 0.14); },
    // a block with a window grid; o: n columns, r rows, a arched, roof [colour, height, 'gable'|'hip'|'flat'], door colour, win colour, wh window height
    bld: function (x, y, w, h, c, o) { o = o || {}; if (o.roof) { var rc = o.roof[0], rh = o.roof[1], k = o.roof[2]; if (k === 'gable') po([[x - 0.6, y + 0.2], [x + w / 2, y - rh], [x + w + 0.6, y + 0.2]], [shade(rc, 0.14), shade(rc, -0.16)]); else if (k === 'flat') rr(x - 0.4, y - rh, w + 0.8, rh + 0.2, 0.2, soft2(rc)); else po([[x - 0.6, y + 0.2], [x + 1.4, y - rh], [x + w - 1.4, y - rh], [x + w + 0.6, y + 0.2]], [shade(rc, 0.14), shade(rc, -0.16)]); if (o.ch) rr(x + w * 0.72, y - rh - 1, 1.3, rh, 0.1, soft2(shade(c, -0.12))); }
      rect(x, y, w, h, [shade(c, 0.1), shade(c, -0.1)]); rect(x + w * 0.93, y, w * 0.07, h, '#00000014'); rect(x, y, w, 0.35, '#00000022');
      var n = o.n || 0, r = o.r || 1, ww = o.ww || Math.min(1.5, w / (n || 1) * 0.46), wh = o.wh || Math.min(2.4, h / r * 0.5); for (var i = 0; i < n; i++) for (var q = 0; q < r; q++) D.win(x + (i + 0.5) * w / n - ww / 2, y + h * 0.09 + (q + 0.18) * (h * (o.door ? 0.8 : 0.92)) / r, ww, wh, o.a, o.lit && (i * 3 + q * 5) % 4 === 0 ? '#ffe6a0' : o.win); if (o.door) rr(x + w / 2 - 0.8, y + h - 2.8, 1.6, 2.8, 0.3, soft2(o.door)); },
    house: function (x, y, w, h, wall, roof) { D.bld(x, y, w, h, wall, { roof: [roof, 4.4, 'gable'], n: 2, r: 2, ww: 1.8, wh: 2, door: '#5d4037', ch: 1 }); },
    tower: function (x, y, w, h, c, top, tc) { tc = tc || '#6b7482'; if (top === 'spire') po([[x - 0.2, y + 0.2], [x + w / 2, y - h * 0.5], [x + w + 0.2, y + 0.2]], [shade(tc, 0.15), shade(tc, -0.15)]); else if (top === 'pin') [x + 0.4, x + w - 0.4].forEach(function (q) { po([[q - 0.6, y + 0.3], [q, y - 3], [q + 0.6, y + 0.3]], soft2(c)); }); else if (top === 'dome') { pa('M' + x + ' ' + (y + 0.2) + 'C' + x + ' ' + (y - w * 0.9) + ' ' + (x + w) + ' ' + (y - w * 0.9) + ' ' + (x + w) + ' ' + (y + 0.2) + 'Z', soft2(tc, 0.16), null, 0, y - w * 0.8, y); ln([x + w / 2, y - w * 0.66, x + w / 2, y - w * 0.66 - 1.4], '#d9b23a', 0.3); } else for (var i = 0; i < 4; i++) rect(x - 0.3 + i * (w + 0.6) / 3.6, y - 1, (w + 0.6) / 7, 1.3, shade(c, 0.06)); rect(x, y, w, h, [shade(c, 0.1), shade(c, -0.12)]); rect(x + w * 0.82, y, w * 0.18, h, '#00000018'); if (top === 'cren' || !top) rect(x - 0.3, y, w + 0.6, 0.7, shade(c, 0.08)); },
    clock: function (x, y, r) { el(x, y, r, r, '#fffdf2', '#7a6a4a', 0.3); ln([x, y, x, y - r * 0.68], '#222', 0.24); ln([x, y, x + r * 0.5, y + r * 0.1], '#222', 0.24); },
    castle: function (x, y, w, h, c) { for (var i = 0; i < w - 0.6; i += 1.8) rect(x + i, y - 0.9, 1, 1.1, shade(c, 0.08)); rect(x, y, w, h, [shade(c, 0.1), shade(c, -0.14)]); for (i = 0; i < w * h / 7; i++) rr(x + 0.5 + (i * 3.7) % (w - 1.6), y + 0.8 + (i * 1.9) % (h - 1.4), 1, 0.45, 0.1, shade(c, i % 2 ? -0.12 : 0.13) + '99'); pa('M' + (x + w / 2 - 1.4) + ' ' + (y + h) + 'V' + (y + h - 2.6) + 'A1.4 1.6 0 0 1 ' + (x + w / 2 + 1.4) + ' ' + (y + h - 2.6) + 'V' + (y + h) + 'Z', '#3b2f28'); for (i = 0; i < w / 6; i++) rr(x + 2 + i * 5.4, y + h * 0.34, 0.6, 1.6, 0.3, '#3b2f28'); },
    tree: function (x, y, s) { at(x, y, function () { el(0.2, 0.2, 2.6, 0.4, '#00000022'); pa('M-0.5 0.2L-0.3 -3H0.3L0.5 0.2Z', '#6b4a30'); el(-1.1, -3.6, 1.8, 1.7, ['#7cbf66', '#3f8346']); el(1.1, -3.5, 1.8, 1.7, ['#6db05c', '#38793f']); el(0, -5, 2, 2, ['#90cf76', '#4a924d']); el(-0.6, -5.6, 0.7, 0.5, '#ffffff33'); }, s || 1); },
    pine: function (x, y, s) { at(x, y, function () { rect(-0.25, -1, 0.5, 1.2, '#5d4030'); po([[-1.8, -0.7], [0, -4], [1.8, -0.7]], ['#4f8f5a', '#2f6440']); po([[-1.4, -2.6], [0, -5.6], [1.4, -2.6]], ['#5a9c64', '#356c46']); po([[-1, -4.4], [0, -7], [1, -4.4]], ['#6aac70', '#3c764c']); }, s || 1); },
    sheep: function (x, y) { at(x, y, function () { ln([-0.8, 0.6, -0.8, 1.8], '#33302e', 0.3); ln([0.8, 0.6, 0.8, 1.8], '#33302e', 0.3); el(0, 0, 1.8, 1.2, ['#ffffff', '#dcd8cc']); [-1, 0, 1].forEach(function (q) { el(q, -0.8, 0.7, 0.5, '#ffffff'); }); el(1.9, -0.4, 0.6, 0.7, '#33302e'); }); },
    pony: function (x, y, c) { at(x, y, function () { [-2, -1.2, 1.2, 2].forEach(function (q) { ln([q, 0.4, q, 3.4], shade(c, -0.14), 0.55); }); el(0, 0, 2.9, 1.45, soft2(c, 0.14)); pa('M1.8 -0.6L3 -3.4L4 -3.6L5.2 -2L4.8 -1.4L3.8 -1.8L2.9 0.6Z', soft2(c, 0.14), null, 0, -3.6, 0.6); pa('M1.6 -0.8L2.8 -3.5L3.4 -3.6', null, shade(c, -0.45), 0.55); pa('M-2.7 -0.4C-3.8 0.2 -3.7 1.6 -3.4 2.6', null, shade(c, -0.45), 0.5); el(4.1, -2.7, 0.14, 0.14, '#111'); }); },
    boat: function (x, y, s, c) { at(x, y, function () { ln([0, 0, 0, -6.4], '#6b4a30', 0.26); po([[0.3, -6.2], [0.3, -0.8], [3.4, -0.8]], ['#ffffff', '#dfe6ec']); po([[-0.3, -5.4], [-0.3, -0.8], [-2.4, -0.8]], c || '#f2604f'); pa('M-3.4 -0.3H3.8C3.4 1 2.6 1.5 1.6 1.5H-1.6C-2.6 1.5 -3.2 0.8 -3.4 -0.3Z', ['#ffffff', '#c3cad2'], null, 0, -0.3, 1.5); el(0, 1.9, 4, 0.3, '#ffffff55'); }, s || 1); },
    narrow: function (x, y, c, w) { w = w || 18; rr(x + 2, y - 2.6, w - 6, 2.6, 0.4, soft2(shade(c, 0.1))); for (var i = 0; i < (w - 8) / 3; i++) el(x + 4 + i * 3, y - 1.3, 0.7, 0.7, '#e9f4fa', '#d9b23a', 0.24); pa('M' + x + ' ' + (y - 0.6) + 'H' + (x + w) + 'C' + (x + w - 0.4) + ' ' + (y + 1.6) + ' ' + (x + w - 1.4) + ' ' + (y + 1.8) + ' ' + (x + w - 2) + ' ' + (y + 1.8) + 'H' + (x + 1.6) + 'Z', ['#3b4452', '#1f252f'], null, 0, y - 0.6, y + 1.8); rect(x + 0.6, y - 0.3, w - 1.2, 0.35, '#e0453a'); el(x + w / 2, y + 2.2, w / 2, 0.35, '#ffffff33'); },
    pier: function (x0, x1, y, leg) { for (var x = x0 + 1.4; x < x1; x += 3.4) { ln([x, y, x, y + leg], '#5d4632', 0.45); ln([x, y + leg * 0.75, x + 3.4, y + 0.8], '#5d463299', 0.2); } rr(x0, y - 0.5, x1 - x0, 1.2, 0.2, ['#a98560', '#6f5138']); for (x = x0; x <= x1; x += 1.7) ln([x, y - 0.5, x, y - 1.7], '#ffffffcc', 0.16); ln([x0, y - 1.7, x1, y - 1.7], '#ffffffcc', 0.2); },
    arches: function (x, y, w, h, n, c, bk) { rect(x, y, w, h, [shade(c, 0.1), shade(c, -0.12)]); var k = w / n; for (var i = 0; i < n; i++) pa('M' + (x + i * k + k * 0.16) + ' ' + (y + h + 0.1) + 'V' + (y + k * 0.62) + 'A' + (k * 0.34) + ' ' + (k * 0.38) + ' 0 0 1 ' + (x + i * k + k * 0.84) + ' ' + (y + k * 0.62) + 'V' + (y + h + 0.1) + 'Z', bk || '#8fc0dc'); rect(x, y, w, 0.6, shade(c, 0.2)); },
    flag: function (x, y, h, f) { ln([x, y, x, y - h], '#4a4e57', 0.3); at(x, y - h, function () { if (f === 'wales') { rect(0, 0, 4.6, 1.4, '#ffffff'); rect(0, 1.4, 4.6, 1.4, '#2e8b3f'); el(2.3, 1.4, 1, 0.7, '#d02a3c'); } else if (f === 'scot') { rect(0, 0, 4.6, 2.8, '#2f62b8'); ln([0.2, 0.2, 4.4, 2.6], '#fff', 0.45); ln([0.2, 2.6, 4.4, 0.2], '#fff', 0.45); } else if (f === 'uk') { rect(0, 0, 4.6, 2.8, '#24428f'); ln([0.2, 0.2, 4.4, 2.6], '#fff', 0.5); ln([0.2, 2.6, 4.4, 0.2], '#fff', 0.5); rect(1.8, 0, 1, 2.8, '#fff'); rect(0, 0.95, 4.6, 0.9, '#fff'); rect(2, 0, 0.6, 2.8, '#d02a3c'); rect(0, 1.15, 4.6, 0.5, '#d02a3c'); } else rect(0, 0, 4, 2.4, f || '#d02a3c'); }); },
    light: function (x, y, h, c) { pa('M' + (x - 1.7) + ' ' + y + 'L' + (x - 1.1) + ' ' + (y - h) + 'H' + (x + 1.1) + 'L' + (x + 1.7) + ' ' + y + 'Z', ['#ffffff', '#d5dbe2', 1]); po([[x - 1.7, y], [x - 1.1, y - h], [x + 1.1, y - h], [x + 1.7, y]], '#ffffff'); if (c) { po([[x - 1.35, y - h * 0.58], [x - 1.24, y - h * 0.76], [x + 1.24, y - h * 0.76], [x + 1.35, y - h * 0.58]], c); po([[x - 1.62, y - h * 0.14], [x - 1.5, y - h * 0.34], [x + 1.5, y - h * 0.34], [x + 1.62, y - h * 0.14]], c); } po([[x + 0.6, y], [x + 0.4, y - h], [x + 1.1, y - h], [x + 1.7, y]], '#00000018'); rr(x - 1.6, y - h - 0.4, 3.2, 0.6, 0.2, '#33363f'); glow(x, y - h - 1.3, 3.6, '#fff0a0', 0.8); rr(x - 0.8, y - h - 2, 1.6, 1.7, 0.2, '#ffe27a'); po([[x - 1.2, y - h - 2], [x, y - h - 3.4], [x + 1.2, y - h - 2]], c || '#33363f'); },
    wall: function (y, c, x0, x1) { x0 = x0 || 0; x1 = x1 || 64; rect(x0, y - 0.6, x1 - x0, 1.6, shade(c, -0.24)); for (var x = x0, i = 0; x < x1; x += 1.5, i++) { rr(x, y - 0.7, 1.4, 0.8, 0.25, shade(c, (i % 3) * 0.07)); rr(x - 0.6, y + 0.1, 1.4, 0.8, 0.25, shade(c, ((i + 1) % 3) * 0.06 - 0.05)); } },
    man: function (x, y, c, s) { at(x, y, function () { person(-3, -15, '#33261f', c || '#d2513f', '#33415c'); }, s || 0.36); },
    cliff: function (a, c, g) { po(a, [shade(c, 0.12), shade(c, -0.16)]); if (g) { ctx.beginPath(); a.slice(0, -1).forEach(function (p, i) { var n = a[i + 1]; if (p[1] < 40 && Math.abs(n[1] - p[1]) <= Math.abs(n[0] - p[0]) * 1.3) { ctx.moveTo(p[0], p[1]); ctx.lineTo(n[0], n[1]); } }); done(null, g[0], 1.3); } },
    timber: function (x, y, w, h, roof, over) { po([[x - 0.8, y + 0.2], [x + w / 2, y - 5], [x + w + 0.8, y + 0.2]], soft2(roof || '#6b4a40', 0.14)); po([[x + 1, y], [x + w / 2, y - 3.8], [x + w - 1, y]], '#fbf6ea'); ln([x + w / 2, y - 3.6, x + w / 2, y], '#33261f', 0.5); ln([x + 2, y - 0.4, x + w / 2, y - 2.6, x + w - 2, y - 0.4], '#33261f', 0.4); rect(x, y, w, h, ['#fdf9ef', '#e9e0cc']); var n = 4; for (var i = 0; i <= n; i++) rect(x + i * (w - 0.5) / n, y, 0.5, h, '#33261f'); for (i = 0; i <= 3; i++) rect(x, y + i * (h - 0.5) / 3, w, 0.5, '#33261f'); for (i = 0; i < n; i++) for (var k = 0; k < 2; k++) { var qx = x + 0.6 + i * (w - 0.5) / n, qy = y + 0.6 + k * (h - 0.5) / 3, qw = (w - 0.5) / n - 0.6, qh = (h - 0.5) / 3 - 0.6; if ((i + k) % 2) rr(qx + 0.3, qy + 0.6, qw - 0.6, qh - 1.4, 0.1, ['#a9c0cf', '#5f788a']); else { ln([qx, qy, qx + qw, qy + qh], '#33261f', 0.32); ln([qx, qy + qh, qx + qw, qy], '#33261f', 0.32); } } if (over) rect(x, y + h - (h / 3), w, h / 3, '#5d4037'); rr(x + w / 2 - 1, y + h - 3.4, 2, 3.4, 0.2, '#4a3026'); },
    lamp: function (x, y) { ln([x, y, x, y - 6], '#2b2d34', 0.36); el(x, y - 6.6, 0.7, 0.8, '#ffe9a0', '#2b2d34', 0.2); }
  };
  var GR = '#7fb35f', SK = ['#7cc3ef', '#d9f0fb'];
  var PAINT = {
    forestdean: function (d) { d.sky('#bfe3b8', '#f0f8dc', 0); [0, 1, 2].forEach(function (k) { for (var i = 0; i < 9; i++) { var x = i * 7.6 - 1 + k * 3, y = 25 + k * 4, c = ['#a5cf9a', '#74ad70', '#4f8f52'][k]; ln([x, y, x, y - 20], ['#a99a84', '#86684c', '#5d4230'][k], 0.8 + k * 0.55); el(x, y - 16, 4.8, 7, [shade(c, 0.16), shade(c, -0.12)]); el(x - 2, y - 19, 2.6, 3, shade(c, 0.12)); } }); d.ground(32, '#5f9a4a'); pa('M26 41C27 37 31 35 30.6 32.4L33 32.4C34 35 37 37 42 41Z', ['#e0c492', '#b8935c'], null, 0, 32, 41); al(0.22, function () { [[14, 24], [30, 40], [46, 54]].forEach(function (q) { po([[q[0], 0], [q[0] + 5, 0], [q[1] - 6, 36], [q[1] - 15, 36]], '#fffbd0'); }); }); [[10, 36], [50, 37], [55, 35]].forEach(function (q) { el(q[0], q[1], 1.2, 0.8, '#e0503f'); rect(q[0] - 0.3, q[1], 0.6, 1.2, '#fff3dc'); }); },
    bourton: function (d) { d.sky(SK[0], SK[1]); d.hill(22, 1.6, 10, 1, '#8fc276'); d.ground(25, GR); d.house(3, 15, 15, 12, '#e6c98e', '#96835e'); d.house(45, 15, 15, 12, '#e2c385', '#8f7c58'); d.tree(23, 27, 1.3); d.tree(41, 27, 1.2); rect(0, 29, 64, 9, ['#8fd0dc', '#4f9ab0']); d.sea(29, '#6fb3c8', 38); rect(0, 37.6, 64, 4, GR); pa('M18 31C24 25.6 38 25.6 44 31V33.6H40.6C39 30 34 29.6 32.6 33.6H29.4C28 29.6 23 30 21.4 33.6H18Z', ['#ecd6a4', '#c4a468'], null, 0, 26, 34); pa('M18 30.6C24 25.2 38 25.2 44 30.6', null, '#fff3d0', 0.5); [[10, 34], [50, 35.4], [54, 33.8]].forEach(function (q) { at(q[0], q[1], function () { pa('M-1.6 0C-1.4 1 1.4 1.2 2 -0.4L1 0Z', '#fff'); el(0, 0, 1.5, 0.8, ['#ffffff', '#d5d9de']); el(1.4, -0.9, 0.55, 0.55, '#3f8a5a'); po([[1.9, -1], [2.6, -0.8], [1.9, -0.6]], '#f0a02a'); }); }); },
    exeter: function (d) { d.sky('#8cc6ee', '#dff0fa'); d.ground(30, GR); d.tower(14, 6, 8, 25, '#d2c3a0', 'pin'); d.tower(42, 6, 8, 25, '#d2c3a0', 'pin'); d.bld(14, 17, 36, 14, '#d8caa8'); po([[22, 17], [32, 9.6], [42, 17]], ['#e2d6b6', '#cbbb94']); for (var i = 0; i < 9; i++) po([[22.6 + i * 2.2, 17], [23.2 + i * 2.2, 15.6], [23.8 + i * 2.2, 17]], '#b8a67e'); d.win(27, 15, 10, 9, 1, ['#6f8fc0', '#3f5a86']); [29, 31, 33, 35].forEach(function (x) { ln([x, 15.6, x, 24], '#e8dcc0', 0.3); }); el(32, 17.6, 2, 2, null, '#e8dcc0', 0.4); el(32, 17.6, 0.7, 0.7, '#e0604a'); [16.6, 44.6].forEach(function (x) { d.win(x, 10, 2.8, 5, 1); d.win(x, 19, 2.8, 5, 1); }); [24, 30.4, 37].forEach(function (x) { d.win(x, 26, 3, 5, 1, '#5d4532'); }); d.tree(6, 32, 1.5); d.tree(58, 32, 1.5); pa('M26 41L30 31H34L38 41Z', '#dccfae'); },
    bournemouth: function (d) { d.sky(SK[0], SK[1]); d.sun(10, 6); d.sea(18, '#3fa3d8'); d.pier(36, 65, 17.4, 8); d.bld(50, 11.6, 11, 5.4, '#ffffff', { roof: ['#57a8c8', 2.6, 'hip'], n: 4 }); d.sand(26); for (var i = 0; i < 6; i++) { var c = ['#f2604f', '#57b7ff', '#ffc93a', '#4fae6a', '#ff8fb1', '#ffffff'][i], x = 2 + i * 10.4; po([[x - 0.6, 31], [x + 4, 27.6], [x + 8.6, 31]], soft2('#6b5a54')); rect(x, 31, 8, 8, [shade(c, 0.1), shade(c, -0.12)]); for (var k = 1; k < 5; k++) ln([x + k * 1.6, 31, x + k * 1.6, 39], '#00000018', 0.2); rr(x + 2.4, 33, 3.2, 6, 0.2, '#fffaf0', '#00000022', 0.2); } el(20, 25.4, 0.6, 0.6, '#d2513f'); },
    newforest: function (d) { d.sky('#93cdea', '#eef6ea'); d.hill(20, 2, 11, 0, '#9cc27a'); for (var i = 0; i < 12; i++) d.tree(2 + i * 5.6, 24 + (i % 3), 0.9 + (i % 2) * 0.3); d.ground(26, '#a9b866'); for (i = 0; i < 16; i++) el((i * 13) % 64, 29 + (i * 3) % 10, 1.4, 0.6, i % 2 ? '#b67fb0' : '#c896c0'); d.pony(18, 30, '#8a5a34'); d.pony(38, 33, '#4a3626'); d.pony(52, 29.4, '#c08a50'); },
    oxford: function (d) { d.sky('#8cc3ee', '#e4f2fa'); d.ground(33, '#a9b98a'); d.tower(3, 12, 5, 21, '#dccda2', 'spire', '#cbb98a'); d.tower(56, 13, 5, 20, '#dccda2', 'pin'); d.bld(8, 24, 10, 9, '#dccda2', { n: 3, a: 1 }); d.bld(46, 24, 10, 9, '#dccda2', { n: 3, a: 1 }); d.bld(18, 20.6, 28, 12.6, '#e6d8b0'); d.bld(21.4, 12.8, 21.2, 8, '#e9dcb8'); for (var i = 0; i < 9; i++) { ln([22.6 + i * 2.35, 13.4, 22.6 + i * 2.35, 20.6], '#fbf3dc', 0.6); if (i < 8) d.win(23.2 + i * 2.35, 15, 1.2, 4, 1); } pa('M22 13C22 2 42 2 42 13Z', ['#a9bcb4', '#6d837c'], null, 0, 4, 13); [25, 28.4, 32, 35.6, 39].forEach(function (x) { pa('M' + x + ' 13Q' + ((x + 32) / 2 + (x - 32) * 0.3) + ' 6 32 4.8', null, '#ffffff44', 0.24); }); rr(30.6, 1.8, 2.8, 3.4, 0.4, '#e9dcb8'); el(32, 1.6, 1.3, 0.9, '#8fa59c'); for (i = 0; i < 7; i++) pa('M' + (19.4 + i * 3.8) + ' 33V27A1.2 1.3 0 0 1 ' + (21.8 + i * 3.8) + ' 27V33Z', '#6b6252'); el(32, 37.6, 26, 2.4, '#8fc06a'); },
    highclere: function (d) { d.sky('#8cbfe8', '#e4f0f8'); d.hill(24, 1.6, 9, 0, '#8fbf74'); d.ground(28, GR); d.bld(10, 14, 44, 15, '#dfd0aa', { n: 11, r: 3, a: 0, ww: 1.4, wh: 2.2 }); d.tower(26.6, 5, 10.8, 24, '#e4d6b2', 'pin'); [28.4, 31.3, 34.2].forEach(function (x) { d.win(x, 8, 1.6, 3, 1); d.win(x, 14, 1.6, 3, 1); d.win(x, 20, 1.6, 3, 1); }); [9, 51].forEach(function (x) { d.tower(x, 10, 4.4, 19, '#e4d6b2', 'pin'); d.win(x + 1.4, 14, 1.6, 2.6, 1); d.win(x + 1.4, 20, 1.6, 2.6, 1); }); d.flag(32, 5, 5, 'uk'); pa('M30 29H34L42 41H22Z', ['#e8d9b4', '#cdb888'], null, 0, 29, 41); d.tree(4, 30, 1.9); d.tree(60, 30, 1.9); d.tree(16, 36, 1.1); d.tree(49, 36, 1.1); },
    cambridge: function (d) { d.sky('#8cc6ee', '#e0f1fa'); d.ground(25, GR); d.bld(11, 12, 42, 14, '#e9dcb8'); [10, 51].forEach(function (x) { d.tower(x, 7, 3.4, 19, '#eee2c2', 'dome', '#cbb98a'); }); for (var i = 0; i < 9; i++) { d.win(15 + i * 4, 14, 2, 8.6, 1); po([[13.2 + i * 4, 12.2], [13.7 + i * 4, 9.6], [14.2 + i * 4, 12.2]], '#d9c99c'); } d.tree(5, 28, 1.6); d.tree(60, 28, 1.6); d.sea(31, '#5fa08c'); rect(0, 30.4, 64, 0.8, '#d9cba4'); rr(17, 34, 22, 2.2, 1, ['#a9743f', '#6b4423']); el(28, 36.8, 12, 0.5, '#00000022'); d.man(35, 34.4, '#ffffff', 0.48); ln([37, 26, 33.8, 38], '#d9b26a', 0.36); d.man(24, 34.6, '#5f86ba', 0.32); d.man(28, 34.6, '#e07a9a', 0.32); },
    altontowers: function (d) { d.sky('#7cc0ef', '#dcf0fa'); d.hill(27, 2, 9, 1, '#8fc276'); d.castle(3, 19, 18, 12, '#c4b496'); d.tower(3, 13, 4.4, 18, '#cbbb9c'); d.tower(16, 15, 4.4, 16, '#cbbb9c'); d.ground(31, GR); for (var x = 24; x < 64; x += 4) ln([x, 24.6, x, 33], '#c3cad3', 0.5); ln([24, 33, 28, 24.6, 32, 33, 36, 24.6], '#c3cad399', 0.24); var tr = 'M20 25H38C48 25 52 20 52 14.6A9 9 0 1 0 34 14.6C34 20 38 25 48 25H64'; pa(tr, null, '#8e2420', 1.5); pa(tr, null, '#f2503f', 0.9); [[35.6, 8.6, -0.95], [38.4, 6, -0.62], [42, 5, -0.1]].forEach(function (q, i) { at(q[0], q[1], function () { rr(-1.6, 0, 3.2, 1.7, 0.5, soft2('#ffd23f')); el(-0.7, 2.2, 0.5, 0.5, SKIN); el(0.7, 2.2, 0.5, 0.5, SKIN); }, 1, q[2]); }); d.tree(9, 35, 1.2); d.tree(59, 36, 1.3); },
    nottingham: function (d) { d.sky('#8cc3ea', '#e2f0f8'); d.cliff([[22, 32], [25, 20], [30, 17], [52, 17], [58, 23], [62, 33]], '#b09a74'); [[30, 24], [40, 22], [48, 26]].forEach(function (q) { pa('M' + q[0] + ' ' + q[1] + 'c2 1 1 3 3 5', null, '#8a744e', 0.4); }); d.bld(28, 8.6, 25, 9, '#e6dabd', { n: 7, r: 2, ww: 1.4, roof: ['#8d8f86', 1.2, 'flat'] }); for (var i = 0; i < 6; i++) ln([30 + i * 4.2, 9, 30 + i * 4.2, 17.4], '#cdbf9c', 0.4); d.ground(32, GR); rr(6, 34, 12, 3.4, 0.4, soft2('#b0aea4')); at(12, 34, function () { ln([-1, 0, -1.2, -4], '#3f6b38', 1.3); ln([1, 0, 1.3, -4], '#3f6b38', 1.3); pa('M-2.2 -4L-1.8 -9.6H1.8L2.2 -4Z', ['#5fa04f', '#3f7a3a'], null, 0, -10, -4); el(0, -11.2, 1.5, 1.6, SKIN); pa('M-2 -11.6C-1.4 -13.6 1.4 -13.6 3 -11.8Z', '#3f7a3a'); ln([-0.6, -12.6, -2.4, -14], '#e0453a', 0.36); ln([1.6, -8.6, 5, -8.6], '#5fa04f', 1); pa('M5 -14C8 -11 8 -6 5 -3', null, '#7a4f2a', 0.5); ln([5, -14, 3, -8.6, 5, -3], '#fff', 0.14); ln([2, -8.6, 8.4, -8.6], '#d9b26a', 0.24); }); d.tree(3, 33, 1); },
    liverpool: function (d) { d.sky('#93bede', '#e6f0f6'); d.bld(6, 12, 18, 20, '#e2dac6', { n: 5, r: 5, ww: 1.4, wh: 2 }); [8, 17.6].forEach(function (x) { d.tower(x, 6.4, 4.4, 7, '#e8e0cc', 'dome', '#8fae9c'); d.clock(x + 2.2, 9.6, 1.4); at(x + 2.2, 2.4, function () { pa('M-1.8 -1.6C-0.8 -0.4 0.8 -0.4 1.8 -1.6C1.2 0.4 0.6 1 0 1.4C-0.6 1 -1.2 0.4 -1.8 -1.6Z', '#4f9a7a'); }); }); d.bld(28, 18, 14, 14, '#ddd3bb', { n: 4, r: 3 }); pa('M31.4 18C31.4 12.6 38.6 12.6 38.6 18Z', ['#a9c4bc', '#6d8f88'], null, 0, 13, 18); d.bld(46, 20, 14, 12, '#e2dac6', { n: 4, r: 3, roof: ['#7d8ba0', 1.4, 'flat'] }); d.tower(50.6, 15, 4.6, 6, '#e8e0cc', 'dome', '#7d8ba0'); rect(0, 31.4, 64, 1, '#a9a291'); d.sea(32, '#4f7f9c'); at(42, 35.6, function () { rr(-9, -2.6, 18, 2.4, 0.4, '#ffffff'); for (var i = 0; i < 7; i++) rr(-8 + i * 2.4, -2, 1.5, 1, 0.2, '#5f86a5'); rr(-2, -5, 3, 2.6, 0.3, soft2('#e0453a')); pa('M-11 -0.4H11L9 2.2H-9.6Z', ['#ffd23f', '#e0453a'], null, 0, -0.4, 2.2); }); },
    blackpool: function (d) { d.sky(SK[0], SK[1]); d.sea(24, '#5fa3c8'); for (var i = 0; i < 5; i++) d.bld(28 + i * 7.4, 20 + (i % 2), 7, 9, ['#f6d6cf', '#fff3dc', '#d6e6f3', '#f3efc6', '#e6d6f3'][i], { n: 3, r: 2, roof: ['#8a6a62', 1.8, 'hip'] }); d.sand(30); pa('M10 31C15.4 25 18 16 18.8 4H21.2C22 16 24.6 25 30 31H25.4C23 27 17 27 14.6 31Z', ['#d9604c', '#9a3428'], null, 0, 4, 31); for (i = 0; i < 9; i++) { var y = 7 + i * 2.5, w = 1.2 + i * i * 0.075 + i * 0.26; ln([20 - w, y, 20 + w, y + 2.4], '#ffd9c899', 0.22); ln([20 + w, y, 20 - w, y + 2.4], '#ffd9c899', 0.22); } rr(16.4, 20.4, 7.2, 1.6, 0.3, '#ffe9d0'); rr(18, 5.6, 4, 1.6, 0.4, '#ffe9d0'); ln([20, 4, 20, 1], '#9a3428', 0.4); el(20, 0.9, 0.6, 0.6, '#ffd23f'); rr(11, 29, 18, 3, 0.3, soft2('#e8c9a0')); d.pier(38, 65, 32.4, 5); at(54, 28.6, function () { for (var i = 0; i < 8; i++) { ctx.rotate(Math.PI / 4); ln([0, 0, 0, 3.6], '#fff', 0.2); el(0, 3.7, 0.6, 0.6, ['#f2604f', '#ffd23f', '#57b7ff', '#5fcf78'][i % 4]); } el(0, 0, 3.6, 3.6, null, '#ffffff', 0.3); }); [44, 48].forEach(function (x, i) { d.pony(x - 10, 36.4, i ? '#a9835c' : '#8a6644'); }); },
    leeds: function (d) { d.sky('#9cc0dc', '#e6eef4'); d.ground(33, '#a5a59c'); d.bld(7, 18, 50, 15, '#d8caa4', { roof: ['#a89878', 1.4, 'flat'] }); for (var i = 0; i < 13; i++) { rr(8.4 + i * 3.8, 19, 1.3, 13.4, 0.2, ['#f3e9cc', '#c9b98e', 1]); if (i < 12) d.win(10.2 + i * 3.8, 21.4, 1.4, 6, 1); } rect(6.6, 31.6, 50.8, 1.8, '#c4b48c'); d.bld(26, 8, 12, 10, '#e0d3ae'); for (i = 0; i < 5; i++) rr(26.6 + i * 2.5, 9, 0.8, 9, 0.2, '#f3e9cc'); d.clock(32, 12.6, 2.4); pa('M26.6 8C26.6 1.6 37.4 1.6 37.4 8Z', ['#8d9aa0', '#5f6b70'], null, 0, 3, 8); rr(31, 0.6, 2, 3, 0.4, '#e0d3ae'); [14, 24, 40, 50].forEach(function (x, i) { d.man(x, 38, ['#d2513f', '#5f86ba', '#3f9b4b', '#e0a33a'][i], 0.34); }); },
    durham: function (d) { d.sky('#9cc6e4', '#eef4f0'); d.hill(20, 1.4, 9, 1, '#8fb87c'); d.bld(12, 11, 38, 13, '#cbbb98', { n: 9, r: 2, a: 1, ww: 1.4, wh: 3 }); po([[12, 11], [14, 8.4], [48, 8.4], [50, 11]], soft2('#8d8674')); [12, 18.6].forEach(function (x) { d.tower(x, 5, 5, 19, '#d2c3a2', 'pin'); d.win(x + 1.6, 8, 1.8, 3.6, 1); d.win(x + 1.6, 14, 1.8, 3.6, 1); }); d.tower(34, 2.8, 7.4, 21, '#d2c3a2', 'pin'); [35.6, 38.2].forEach(function (x) { d.win(x, 5, 1.6, 5, 1); }); pa('M0 23C14 20.6 40 21 64 25V34H0Z', ['#6fa85a', '#3f7a42'], null, 0, 21, 34); for (var i = 0; i < 16; i++) d.tree(2 + i * 4.1, 29.4 + (i * 5 % 4), 1 + (i % 3) * 0.2); d.sea(33, '#5f9aa8'); rr(0, 32.2, 14, 3, 0.4, ['#d9cba8', '#a5967a']); d.arches(0, 32.6, 20, 5, 2, '#c9ba98', '#4f8a98'); },
    newcastle: function (d) { d.sky('#93c0e2', '#e8f1f6'); for (var i = 0; i < 6; i++) d.bld(i * 11, 21 + (i * 5) % 4, 10, 9, ['#c9a184', '#d9cbb0', '#b58a74'][i % 3], { n: 3, r: 2, lit: 1 }); d.sea(29, '#4f86a5'); [[3, 1], [53, 1]].forEach(function (q) { d.tower(q[0], 12, 8, 20, '#d8caaa'); d.win(q[0] + 2.6, 15, 2.8, 5, 1); }); var N = 24, a = []; for (i = 0; i <= N; i++) { var x = 11 + 42 * i / N, u = (x - 32) / 21; a.push([x, 4 + u * u * 24]); } a.forEach(function (p) { if (p[1] < 21) ln([p[0], p[1], p[0], 21], '#5fa587', 0.24); }); ctx.beginPath(); a.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); done(null, '#2f7a5c', 1.5); ctx.beginPath(); a.forEach(function (p, i) { ctx.lineTo(p[0], p[1] + 1.8 + Math.abs(i - 12) * 0.1); }); done(null, '#3f9470', 0.8); for (i = 0; i < N; i++) ln([a[i][0], a[i][1], a[i + 1][0], a[i + 1][1] + 2], '#3f9470', 0.24); rect(-1, 20.4, 66, 1.8, ['#4fa582', '#2f7a5c']); d.boat(24, 35, 0.8); d.boat(42, 37, 1, '#57b7ff'); },
    llangollen: function (d) { d.sky('#8cc6ea', '#e6f3ee'); d.hill(20, 3, 10, 0.5, '#8fbf7a'); d.hill(27, 2.4, 8, 2, '#6fa85c'); d.sea(35, '#6fa8b4'); d.arches(0, 14.6, 64, 24, 8, '#c4ab88', '#00000000'); for (var i = 0; i < 8; i++) { var x = i * 8 + 1.28; pa('M' + x + ' 38.7V19.6A2.72 3 0 0 1 ' + (x + 5.44) + ' 19.6V38.7Z', ['#a9d4a0', '#5f9a5a'], null, 0, 17, 38); } d.sea(36, '#6fa8b4'); rect(0, 12.6, 64, 2.6, ['#5f6f7a', '#3f4d57']); for (i = 0; i < 32; i++) ln([i * 2, 12.6, i * 2, 10.8], '#3f4d57', 0.18); ln([0, 10.8, 64, 10.8], '#3f4d57', 0.24); d.narrow(18, 12, '#2f8a5a', 22); },
    portmeirion: function (d) { d.sky(SK[0], '#fdf3e0'); d.hill(20, 2.6, 7, 0, '#6fae6a'); for (var i = 0; i < 12; i++) d.tree(i * 5.6 + 1, 24 + (i % 2), 1.2); [['#f7c95a', 5, 20, 9, 11], ['#f08a6a', 13.6, 16, 8.4, 15], ['#8fc9b4', 21.6, 20.6, 8.4, 10.4], ['#fbeed2', 29.6, 15, 9, 16], ['#9fc4ec', 38.2, 19, 8.4, 12]].forEach(function (q) { d.bld(q[1], q[2], q[3], q[4], q[0], { n: 3, r: q[4] > 13 ? 3 : 2, a: 1, ww: 1.4, wh: 2.4, roof: ['#d9673f', 2.4, 'hip'], door: '#7a4a34' }); }); d.tower(50, 9, 5.4, 22, '#f6d3ac', 'dome', '#4f9a8a'); [12, 18].forEach(function (y) { d.win(51.6, y, 2.2, 3.4, 1); }); d.clock(52.7, 24.4, 1.2); d.sand(30, '#f0dcae'); d.sea(34, '#4fb0c8'); d.boat(16, 36.4, 0.7, '#ffc93a'); d.boat(46, 37, 0.8); },
    llandudno: function (d) { d.sky(SK[0], SK[1]); d.peak(54, 7, 27, 26, '#86ab70'); d.hill(23, 1.6, 9, 2, '#8fbf74'); for (var i = 0; i < 7; i++) d.bld(i * 6.2 - 1, 15 + (i % 2) * 0.6, 6, 12, ['#ffffff', '#fbe9c8', '#e6f0f8', '#f9dcd4'][i % 4], { n: 2, r: 3, ww: 1.4, wh: 2, roof: ['#74808f', 1.8, 'hip'] }); d.sea(26, '#4fa3d0', 35); d.sand(34); d.pier(30, 54, 24, 7); d.bld(46, 18.4, 8, 5.4, '#ffffff', { roof: ['#4f8fc0', 2.4, 'gable'], n: 3 }); d.bld(37, 20.6, 4, 3, '#ffffff', { roof: ['#4f8fc0', 1.6, 'gable'] }); [[10, '#f2604f'], [22, '#57b7ff']].forEach(function (q) { po([[q[0] - 3, 36.4], [q[0], 34], [q[0] + 3, 36.4]], q[1]); ln([q[0], 34.4, q[0], 39], '#8a6240', 0.3); }); },
    anglesey: function (d) { d.sky(SK[0], SK[1]); d.sun(9, 6); d.sea(22, '#3f98cc'); d.cliff([[34, 41], [35, 30], [38, 22], [44, 17.6], [56, 16.6], [64, 18], [64, 41]], '#a59478'); pa('M36 26L38 22L44 17.6L56 16.6L64 18V25C54 22 44 23 36 26Z', ['#a0cf80', '#5f9a55'], null, 0, 16, 26); d.light(47, 18, 12, '#e0453a'); d.bld(50, 14.6, 7, 4, '#ffffff', { roof: ['#8d97a5', 1.6, 'hip'], n: 3 }); ln([30, 30, 38, 23], '#e9edf0', 0.7); d.boat(17, 30, 1.3); d.boat(8, 25, 0.6, '#57b7ff'); [[24, 12], [28, 14.4], [20, 15]].forEach(function (q) { pa('M' + (q[0] - 1.4) + ' ' + q[1] + 'q0.7 -0.9 1.4 0q0.7 -0.9 1.4 0', null, '#ffffff', 0.32); }); },
    edinburgh: function (d) { d.sky('#9cb9d8', '#f0e6e0'); d.cliff([[-1, 35], [4, 24], [10, 19], [16, 17.4], [38, 17], [44, 24], [48, 35]], '#77736a'); [[8, 26], [18, 24], [28, 27], [36, 23]].forEach(function (q) { pa('M' + q[0] + ' ' + q[1] + 'l1.4 2.6l-1 2.4l1.6 3', null, '#4f4c46', 0.4); }); d.castle(11, 11, 27, 7, '#a59d8e'); d.tower(28, 5.6, 6, 12, '#aea697'); d.tower(12, 8, 5, 10, '#aea697'); d.bld(18.6, 9, 8, 4, '#b5ad9d', { roof: ['#6f6a62', 2, 'gable'], n: 3 }); d.flag(31, 5, 5, 'scot'); d.ground(33, GR); for (var i = 0; i < 4; i++) d.bld(44 + i * 5, 25 - (i % 2) * 2, 5, 11 + (i % 2) * 2, ['#b0a596', '#998f84'][i % 2], { n: 2, r: 3, lit: 1, roof: ['#5a5f6a', 2.6, 'gable'] }); d.tree(6, 37, 1.2); d.tree(18, 38, 1.1); d.tree(34, 37.4, 1.2); },
    glasgow: function (d) { d.sky('#a5b9c9', '#e6ebee'); d.sea(30, '#5f8298'); rect(0, 28.6, 64, 1.8, '#9aa3ab'); ln([5, 29, 5, 6], '#4a5560', 1.6); for (var i = 0; i < 7; i++) ln([4.2, 9 + i * 2.8, 5.8, 11.4 + i * 2.8], '#7f8d99', 0.2); rr(1.4, 4.6, 23, 1.8, 0.3, soft2('#4a5560')); for (i = 0; i < 9; i++) ln([2 + i * 2.4, 6.2, 3.2 + i * 2.4, 4.8], '#8795a1', 0.2); ln([5, 2.4, 22, 5], '#4a5560', 0.36); ln([5, 2.4, 1.6, 5], '#4a5560', 0.36); ln([20, 6.4, 20, 13], '#4a5560', 0.24); rr(18.4, 13, 3.2, 2, 0.2, '#e8a92e'); [0, 1, 2, 3].forEach(function (k) { pa('M' + (25 + k * 3.4) + ' 29C' + (25 + k * 3.4) + ' ' + (18 - k) + ' ' + (29 + k * 3) + ' ' + (15 + k) + ' ' + (36 + k * 1.6) + ' ' + (15 + k * 1.6) + 'V29Z', k % 2 ? ['#c9d1d9', '#8a96a2'] : ['#f6f8fa', '#b9c3cc'], '#7f8d9955', 0.14, 14, 29); }); d.bld(46, 13, 8.4, 16, '#c0705a', { n: 3, r: 4, lit: 1, roof: ['#5a5f6a', 2, 'hip'] }); d.bld(54.6, 11, 8.6, 18, '#b0604c', { n: 3, r: 4, lit: 1, roof: ['#5a5f6a', 2, 'hip'] }); d.boat(34, 36, 0.9, '#57b7ff'); },
    lochlomond: function (d) { d.sky('#8cc0ea', '#eaf4f4'); d.peak(48, 6, 27, 26, '#7f9f94'); d.peak(14, 9, 27, 20, '#86a886'); d.peak(32, 14, 27, 20, '#94b884'); d.sea(25, '#4f94b8'); al(0.25, function () { po([[24, 25], [50, 25], [46, 34], [30, 34]], '#3f6f7a'); }); pa('M31 29.6C34 27.4 42 27.4 46 29.6C42 30.6 34 30.6 31 29.6Z', ['#7cb46a', '#4a8049'], null, 0, 27, 31); [34, 37, 40, 43].forEach(function (x, i) { d.pine(x, 29, 0.6 + (i % 2) * 0.15); }); d.boat(17, 32.4, 1); d.ground(36, GR); d.pine(3, 38, 1.8); d.pine(8, 39.4, 1.4); d.pine(60, 38.6, 1.8); d.pine(55, 40, 1.3); rr(26, 35.4, 9, 1, 0.2, soft2('#a98560')); [27, 34].forEach(function (x) { ln([x, 36, x, 39], '#6f5138', 0.5); }); },
    weston: function (d) { d.sky(SK[0], SK[1]); d.sun(54, 6); d.sea(20, '#6fb0d0'); d.pier(18, 65, 20.6, 9); d.bld(47, 14, 14, 6.4, '#fbf6ea', { n: 5, a: 1 }); pa('M47 14.2C47 8.6 61 8.6 61 14.2Z', ['#5fa3d0', '#2f6f9e'], null, 0, 10, 14.2); [46.4, 58.6].forEach(function (x) { d.tower(x, 12, 3, 8.4, '#fbf6ea', 'dome', '#3f7fb0'); }); d.bld(28, 17.4, 5, 3, '#fbf6ea', { roof: ['#3f7fb0', 1.8, 'gable'] }); d.sand(30, '#ead2a0'); po([[4, 32], [9, 28.4], [14, 32]], ['#ff7a6a', '#d2402f']); po([[7.4, 32], [9, 28.4], [10.6, 32]], '#fff'); ln([9, 29, 9, 38], '#8a6240', 0.4); el(9, 38, 3.4, 0.5, '#00000022'); at(33, 37, function () { rr(-4, -2, 2.6, 3, 0.2, soft2('#e0bd7c')); rr(1.4, -2, 2.6, 3, 0.2, soft2('#e0bd7c')); rr(-2, -1, 4, 2, 0.1, soft2('#e0bd7c')); po([[-4, -2], [-2.7, -3.6], [-1.4, -2]], '#cfa868'); po([[1.4, -2], [2.7, -3.6], [4, -2]], '#cfa868'); d.flag(0, -1, 3, '#e0453a'); }); [46, 53].forEach(function (x, i) { d.pony(x, 35, i ? '#a9917a' : '#8a7462'); }); },
    glastonbury: function (d) { d.sky('#9cd0ee', '#fdeed6'); d.hill(29, 2, 9, 0, '#a5cf8a'); al(0.5, function () { el(14, 29, 16, 2, '#fff'); el(50, 28, 18, 1.8, '#fff'); }); pa('M-2 36C10 33 18 23 27 16.4C30 14.4 34 14.4 37 16.4C46 23 54 33 66 36V41H-2Z', ['#8fc872', '#5a9a4c'], null, 0, 15, 38); [[20, 25, 44], [15.6, 29, 48.6], [10, 33, 54]].forEach(function (q) { pa('M' + q[0] + ' ' + q[1] + 'C28 ' + (q[1] + 2) + ' 36 ' + (q[1] + 2) + ' ' + q[2] + ' ' + q[1], null, '#4f8a4477', 0.4); }); d.tower(29.4, 6, 5.2, 10, '#b8aa90'); d.win(31, 8, 2, 3, 1, '#6b5f4e'); pa('M30.6 16V13.4A1.4 1.6 0 0 1 33.4 13.4V16Z', '#5a4d3e'); pa('M32 16C34 20 28 24 31 28C34 32 28 36 30 41', null, '#e6d6aa', 0.7); d.man(31, 24, '#d2513f', 0.2); d.sheep(14, 35); d.sheep(49, 36.4); d.tree(4, 36, 1.3); d.tree(60, 37, 1.4); },
    cheltenham: function (d) { d.sky('#8cc6ee', '#e4f2fa'); d.ground(33, GR); for (var i = 0; i < 4; i++) { var x = 1 + i * 15.6; d.bld(x, 12, 15.4, 21, '#fbf6ea', { roof: ['#d9d0ba', 1.4, 'flat'] }); for (var k = 0; k < 3; k++) for (var r = 0; r < 3; r++) d.win(x + 2 + k * 4.4, 15 + r * 5.6, 2.2, 3.4, r === 1); rect(x + 0.8, 25.4, 13.8, 0.4, '#23252b'); for (k = 0; k < 14; k++) ln([x + 1 + k, 25.6, x + 1 + k, 23.8], '#23252b', 0.18); rect(x + 0.8, 23.7, 13.8, 0.24, '#23252b'); pa('M' + (x + 0.6) + ' 21.4Q' + (x + 7.6) + ' 19.4 ' + (x + 14.8) + ' 21.4L' + (x + 14.2) + ' 22.4H' + (x + 1.2) + 'Z', '#4f8a7a'); [0.9, 14.2].forEach(function (q) { ln([x + q, 22, x + q, 33], '#23252b', 0.24); }); } for (i = 0; i < 9; i++) { el(3 + i * 7.4, 35.4, 1.6, 0.9, '#4f9a4f'); [0, 1, 2].forEach(function (k) { el(2 + i * 7.4 + k, 34.8 - (k % 2) * 0.4, 0.45, 0.45, ['#ff6f91', '#ffd23f', '#ffffff'][(i + k) % 3]); }); } },
    cotswolds: function (d) { d.sky(SK[0], '#eef7ee'); d.hill(22, 2, 10, 1, '#a5cf8a'); d.ground(27, '#8fbf6a'); [[3, 0], [23, 1], [43, 0]].forEach(function (q) { d.house(q[0], 17, 16, 11, q[1] ? '#e9cd8e' : '#e2c27e', '#8d8878'); for (var i = 0; i < 6; i++) el(q[0] + 1 + i * 2.8, 27.8, 1.1, 0.8, i % 2 ? '#6fae5a' : '#e58ab0'); }); d.sea(32, '#6fb3cc', 38); rect(0, 37.4, 64, 4, '#8fbf6a'); pa('M22 33.6C27 28.4 37 28.4 42 33.6V35H38.6C37 32 27 32 25.4 35H22Z', ['#ecd6a0', '#c4a468'], null, 0, 29, 35); [[10, 34.6], [50, 35.6]].forEach(function (q) { at(q[0], q[1], function () { el(0, 0, 1.8, 0.9, ['#ffffff', '#d5d9de']); pa('M1.2 -0.2C2.6 -0.6 1.2 -2 2.2 -2.6', null, '#fff', 0.5); el(2.4, -2.6, 0.5, 0.4, '#fff'); po([[2.8, -2.7], [3.5, -2.4], [2.8, -2.3]], '#f08a2a'); }); }); },
    swindon: function (d) { d.sky('#9ccbe8', '#eaf4f8'); d.hill(20, 1.2, 9, 0, '#94c07a'); d.ground(22, GR); el(32, 31, 31, 9, ['#8d929b', '#666b74']); el(32, 31, 30, 8.4, null, '#ffffff', 0.24); el(32, 31, 9, 2.8, ['#a5d884', '#5f9f52']); [[12, 27], [52, 27], [16, 36], [48, 36], [32, 24.8]].forEach(function (p) { el(p[0], p[1], 4, 1.4, '#ffffff'); el(p[0], p[1], 2.9, 0.9, ['#a5d884', '#5f9f52']); pa('M' + (p[0] - 2) + ' ' + (p[1] - 2) + 'q2 -1.2 4 0', null, '#ffffffaa', 0.3); }); [[24, 28, '#f2604f'], [42, 33, '#57b7ff'], [27, 36, '#ffd23f'], [44, 27, '#ffffff'], [7, 31.6, '#5fcf78']].forEach(function (c) { rr(c[0] - 1.8, c[1] - 0.7, 3.6, 1.4, 0.5, soft2(c[2], 0.14)); rr(c[0] - 0.9, c[1] - 1.3, 1.9, 0.9, 0.35, '#33414f'); }); ln([58, 24, 58, 12], '#5d6570', 0.6); rr(51, 6, 13, 8, 0.6, soft2('#2f62b8'), '#ffffff', 0.4); [0, 1, 2, 3, 4].forEach(function (i) { var a = i * 1.257; el(57.5 + Math.cos(a) * 2.4, 10 + Math.sin(a) * 2, 0.8, 0.7, null, '#fff', 0.36); }); el(57.5, 10, 0.8, 0.7, null, '#fff', 0.36); },
    jurassic: function (d) { d.sky('#74c0f0', '#d6f0fb'); d.sun(8, 6); d.sea(20, '#2f9ad0'); d.cliff([[48, 41], [49, 24], [52, 11], [58, 8.4], [65, 8], [65, 41]], '#efe6cc', ['#86b866', 5]); ctx.beginPath(); ctx.moveTo(8, 32); ctx.bezierCurveTo(9, 22, 11, 14, 16, 12.4); ctx.bezierCurveTo(28, 11, 42, 10, 50, 11.4); ctx.lineTo(50, 24); ctx.bezierCurveTo(44, 21, 42, 19, 36, 18.6); ctx.bezierCurveTo(26, 18, 22, 22, 22, 32); ctx.closePath(); done(['#f6eed8', '#cfc09a'], null, 0, 0, 11, 1, 21); pa('M16 12.4C28 11 42 10 50 11.4L49.6 13.6C40 12.6 28 13.2 14.6 14.4Z', ['#a5cf7a', '#6fa550'], null, 0, 10, 14.4); [[12, 18, 11, 28], [16, 16, 15.6, 30], [26, 14.6, 34, 17], [40, 13.8, 47, 20]].forEach(function (q) { ln(q, '#b8a77e88', 0.36); }); pa('M7 32C10 30.8 20 30.8 23 32C20 33.4 10 33.4 7 32Z', '#ffffff99'); d.sand(34.4, '#ecd9a4'); d.boat(33, 27, 0.8, '#ffc93a'); d.man(44, 38.6, '#f2604f', 0.3); d.man(47, 39, '#57b7ff', 0.3); },
    dartmoor: function (d) { d.sky('#9cbad2', '#eee9da'); d.hill(23, 3, 10, 1, '#a9b87c'); d.hill(28, 1.6, 8, 0, '#94a866'); [[20, 16, 5.4, 11, '#aaa79c'], [25, 12, 6.4, 15, '#9d9a8f'], [31, 14.4, 7, 13, '#918e84']].forEach(function (q) { for (var k = 0; k < 4; k++) rr(q[0] + (k % 2) * 0.5, q[1] + k * q[3] / 4, q[2] - (k % 2) * 0.8, q[3] / 4 + 0.2, 0.9, soft2(q[4], 0.13)); }); [[17, 27, 2.4], [40, 27.4, 2.8], [43, 28.4, 1.6]].forEach(function (q) { el(q[0], q[1], q[2], q[2] * 0.6, soft2('#a29f94', 0.14)); }); d.ground(29, '#8f9c58'); for (var i = 0; i < 18; i++) el((i * 11) % 64, 31 + (i * 3) % 9, 1.3, 0.5, ['#b67fb0', '#d9b84a', '#a5759f'][i % 3]); d.pony(9, 32, '#7a5236'); d.pony(52, 34, '#4a3626'); },
    newquay: function (d) { d.sky('#6fc0f0', '#d9f1fb'); d.sun(9, 6); d.sea(17, '#2f9ad4'); d.cliff([[46, 41], [47, 26], [50, 14], [54, 11], [65, 10.4], [65, 41]], '#a08a68', ['#8fc06a', 5]); d.bld(56, 5.6, 7, 5.4, '#fbf6ea', { n: 3, r: 2, roof: ['#74808f', 1.6, 'hip'] }); [22, 26.4].forEach(function (y, i) { pa('M' + (i * 6 - 2) + ' ' + (y + 2) + 'C8 ' + (y - 2) + ' 20 ' + (y - 2.4) + ' 30 ' + y + 'C36 ' + (y + 1) + ' 42 ' + (y + 0.6) + ' 48 ' + (y + 1.4) + 'V' + (y + 3) + 'H-2Z', ['#7fd4ee', '#3fa3d4'], null, 0, y - 2, y + 3); pa('M' + (i * 6 - 2) + ' ' + (y + 2) + 'C8 ' + (y - 2) + ' 20 ' + (y - 2.4) + ' 30 ' + y + 'C36 ' + (y + 1) + ' 42 ' + (y + 0.6) + ' 48 ' + (y + 1.4), null, '#ffffff', 0.9); }); at(21, 25, function () { rr(-4, 0, 8.4, 0.9, 0.45, '#ff6fae'); ln([-1.2, 0, 0, -1.6, 1.4, 0], '#23252b', 0.8); ln([0, -1.6, 0.4, -3.6], '#23252b', 1.1); ln([-1.8, -2.6, 0.4, -3.2, 2.6, -3.8], '#23252b', 0.55); el(0.6, -4.7, 0.8, 0.9, SKIN); el(0.4, -5.1, 0.85, 0.6, '#e8c45a'); }, 1, -0.16); d.sand(32); [[8, '#57b7ff'], [11, '#ffd23f'], [14, '#5fcf78']].forEach(function (q) { el(q[0], 35, 0.9, 3.6, q[1], '#ffffff', 0.24); }); },
    windsor: function (d) { d.sky('#86c2ec', '#e4f2fa'); d.hill(26, 1.6, 9, 1, '#94c07a'); d.castle(3, 20, 58, 11, '#d8cdb6'); [3, 14, 46, 57].forEach(function (x) { d.tower(x, 16, 5, 15, '#ded4be'); d.win(x + 1.8, 20, 1.4, 2.8, 1); }); pa('M20 31L23 20H39L42 31Z', ['#94c07a', '#5f9a52'], null, 0, 20, 31); d.tower(23, 9.4, 16, 12, '#d2c6ac'); for (var i = 0; i < 4; i++) d.win(25 + i * 3.6, 12, 1.4, 3, 1); d.flag(31, 9, 7, 'uk'); d.ground(30, GR); pa('M30 30H34L46 41H18Z', ['#eadcb4', '#ccb888'], null, 0, 30, 41); [10, 20, 44, 54].forEach(function (x, i) { d.tree(x, 36 + (i % 2), 1.4); }); d.man(31, 37, '#d02a3c', 0.36); rr(30.05, 30.2, 1.9, 2.1, 0.85, ['#33343c', '#121317']); },
    southend: function (d) { d.sky('#a9cfe2', '#f4efe2'); d.sea(18, '#7fa8ac'); d.pier(6, 65, 25, 8); rr(26, 21.2, 9, 3, 0.6, soft2('#3f86c0')); for (var i = 0; i < 4; i++) rr(27 + i * 2, 21.8, 1.3, 1.1, 0.2, '#dff0f8'); d.bld(52, 19, 12, 5.4, '#fbf6ea', { n: 4, roof: ['#d2604c', 2, 'hip'] }); d.sand(34, '#dccb9a'); at(6, 22, function () { ln([0, 14, 0, 0], '#c9483c', 1); for (var i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); ln([0, 0, 0, 7], '#ffffffcc', 0.2); el(0, 7.2, 0.9, 0.9, ['#f2604f', '#ffd23f', '#57b7ff', '#5fcf78'][i % 4]); } el(0, 0, 7.2, 7.2, null, '#e0503f', 0.5); el(0, 0, 1, 1, '#ffd23f'); }); ln([2, 37, 6, 22, 10, 37], '#c9483c', 0.7); d.boat(44, 31.4, 0.8); },
    canterbury: function (d) { d.sky('#93c8ea', '#eaf3f8'); d.ground(33, GR); d.bld(8, 20, 48, 13, '#e2d6ba', { roof: ['#8f8876', 2.6, 'hip'] }); for (var i = 0; i < 9; i++) { d.win(12.4 + i * 4.8, 22.6, 2, 6, 1); rr(10.6 + i * 4.8, 20, 0.8, 13, 0.1, '#cfc09c'); po([[10.4 + i * 4.8, 20], [11 + i * 4.8, 17.6], [11.6 + i * 4.8, 20]], '#cfc09c'); } [7, 49].forEach(function (x) { d.tower(x, 11.6, 7.6, 21.4, '#e6dabe', 'pin'); d.win(x + 2, 14, 1.5, 5, 1); d.win(x + 4.2, 14, 1.5, 5, 1); d.win(x + 2.4, 24, 2.8, 5, 1); }); d.tower(26, 5, 12, 16, '#e6dabe', 'pin'); [28, 31, 34].forEach(function (x) { d.win(x, 7.6, 1.9, 6, 1); d.win(x, 15, 1.9, 4, 1); }); d.tree(3, 35, 1.4); d.tree(61, 35, 1.4); pa('M28 41L30.6 33H33.4L36 41Z', '#e4d8b8'); },
    birmingham: function (d) { d.sky('#a5bfd6', '#f0ebe2'); for (var i = 0; i < 4; i++) { d.bld(0.4 + i * 16, 11 + (i % 2) * 3, 15.4, 20 - (i % 2) * 3, ['#c0684e', '#a9553f', '#b8604a', '#9c4d3a'][i], { n: 4, r: 3, a: 1, ww: 1.8, wh: 3, lit: 1, roof: ['#5a5f6a', 2, i % 2 ? 'gable' : 'hip'] }); } rr(27, 4, 2.4, 9, 0.2, soft2('#8a4030')); rect(0, 30, 64, 1.2, '#c4b8a2'); d.sea(31, '#4f8a88', 38); rect(0, 37.4, 64, 4, soft2('#a99c86')); d.narrow(10, 33.4, '#2f7a4f', 24); d.narrow(40, 35.2, '#b83a30', 20); for (i = 0; i < 5; i++) { ln([12 + i * 2, 30.6, 12 + i * 2, 29.4], '#5fae54', 0.5); el(12 + i * 2, 29.2, 0.6, 0.5, ['#ff6f91', '#ffd23f'][i % 2]); } d.lamp(38, 40); d.lamp(6, 40); },
    shrewsbury: function (d) { d.sky('#8cc6ea', '#eaf4f8'); for (var i = 0; i < 4; i++) d.timber(1.4 + i * 15.8, 12 + (i % 2) * 1.6, 13.4, 20.4 - (i % 2) * 1.6, ['#8a4f3e', '#6b4a40', '#9a5a44', '#5f4a44'][i]); rect(0, 32, 64, 1.6, soft2('#b8a98e')); d.sea(33.4, '#5f9ab8'); [[14, 37], [44, 36.4]].forEach(function (q) { at(q[0], q[1], function () { el(0, 0, 1.8, 0.9, ['#ffffff', '#d5d9de']); pa('M1.2 -0.2C2.6 -0.6 1.2 -2 2.2 -2.6', null, '#fff', 0.5); po([[2.6, -2.7], [3.3, -2.4], [2.6, -2.3]], '#f08a2a'); }); }); },
    leicester: function (d) { d.sky('#9cc6e2', '#eef3f4'); d.bld(0, 16, 20, 17, '#d2b894', { n: 5, r: 3, ww: 1.8, wh: 3, roof: ['#7a7468', 1.6, 'flat'] }); d.bld(44, 14, 20, 19, '#c4a283', { n: 5, r: 3, ww: 1.8, wh: 3, a: 1, roof: ['#7a7468', 1.6, 'flat'] }); d.ground(33, '#b5b2a8'); d.bld(26, 21, 12, 13, '#e9dfc8'); pa('M29.6 34V27.6A2.4 2.6 0 0 1 34.4 27.6V34Z', '#8a7a62'); d.bld(27.4, 9.6, 9.2, 12, '#f0e6d0'); d.clock(32, 14.6, 3); [27, 36].forEach(function (x) { po([[x - 0.6, 10], [x + 0.4, 6.4], [x + 1.4, 10]], '#e2d5b8'); }); pa('M28 9.8C28 4.8 36 4.8 36 9.8Z', ['#9ab59a', '#5f7f68'], null, 0, 5.6, 9.8); rr(31.2, 2.6, 1.6, 3.8, 0.3, '#e9dfc8'); po([[30.8, 2.8], [32, 0], [33.2, 2.8]], '#5f7f68'); [[10, '#d2513f'], [16, '#5f86ba'], [47, '#3f9b4b'], [54, '#e0a33a']].forEach(function (q) { d.man(q[0], 38.6, q[1], 0.36); }); },
    chester: function (d) { d.sky('#8cc6ea', '#eaf4f8'); d.timber(1, 11, 14, 14, '#8a4f3e'); d.timber(49, 11, 14, 14, '#6b4a40'); d.wall(24, '#c98068'); rect(0, 24, 64, 17, ['#cc7f64', '#9f523c']); for (var i = 0; i < 7; i++) for (var k = 0; k < 11; k++) rr(k * 6.2 - (i % 2) * 3, 24.4 + i * 2.4, 5.9, 2.1, 0.2, shade('#bf6e54', ((i * 3 + k * 7) % 5 - 2) * 0.04)); for (i = 0; i < 22; i++) rr(i * 3, 22.4, 1.9, 1.9, 0.2, '#cc7f64'); pa('M21 41V32C21 23.4 43 23.4 43 32V41Z', ['#e6f0f4', '#a9b8b0'], '#8f4a36', 1, 26, 41); pa('M27 41L31 34H33.6L38 41Z', '#8d929b'); pa('M27 24C28 17 30 15 30.4 12H33.6C34 15 36 17 37 24', null, '#3b4a5a', 0.6); ln([29, 19, 35, 19], '#3b4a5a', 0.4); ln([29.6, 15.6, 34.4, 22], '#3b4a5a', 0.24); ln([34.4, 15.6, 29.6, 22], '#3b4a5a', 0.24); rr(27, 5.6, 10, 7, 0.6, soft2('#e8b64c')); d.clock(32, 9, 2.8); po([[27, 5.8], [32, 1.2], [37, 5.8]], soft2('#4f8f88')); ln([32, 1.4, 32, 0], '#d9b23a', 0.36); },
    manchester: function (d) { d.sky('#8d9dab', '#cdd6dc', 2); [[0, 18, 10, '#94a5b2'], [18, 9, 7, '#8697a5'], [52, 14, 9, '#94a5b2']].forEach(function (q) { rect(q[0], q[1], q[2], 20, soft2(q[3])); }); d.bld(2, 15, 30, 17, '#b8604a', { n: 7, r: 3, a: 1, ww: 2, wh: 3.4, lit: 1, roof: ['#5a5f6a', 1.2, 'flat'] }); pa('M37 32L37.8 4H42.2L43 32Z', soft2('#a55440'), null, 0, 4, 32); rr(37.2, 3, 5.6, 1.6, 0.3, '#7a3c2e'); al(0.5, function () { el(43, 1.4, 3, 1.2, '#fff'); el(48, 0.8, 4, 1.4, '#fff'); }); d.bld(44, 19, 20, 13, '#c0705a', { n: 5, r: 2, a: 1, ww: 2, wh: 3.4, lit: 1 }); for (var i = 0; i < 4; i++) po([[44 + i * 5, 19.2], [44 + i * 5, 16], [49 + i * 5, 19.2]], soft2('#6d7480')); rect(0, 32, 64, 1, '#9a8f80'); d.sea(33, '#5a7780'); d.narrow(20, 36, '#3f6fb0', 20); for (i = 0; i < 40; i++) ln([(i * 11.3) % 64, (i * 7.7) % 36, (i * 11.3) % 64 - 0.5, (i * 7.7) % 36 + 2], '#ffffff66', 0.16); rect(0, 38, 64, 3, ['#a39c90', '#7f786d']); rect(0, 38, 64, 0.35, '#c9c2b4'); [[8, '#e0453a'], [52, '#ffd23f']].forEach(function (q) { ln([q[0] + 0.9, 34.4, q[0] + 0.9, 38.2], '#2b2d34', 0.2); pa('M' + (q[0] - 2.4) + ' 34.6C' + (q[0] - 2) + ' 31.4 ' + (q[0] + 2) + ' 31.4 ' + (q[0] + 2.4) + ' 34.6Z', q[1]); d.man(q[0], 40, '#4a5a70', 0.34); }); },
    peak: function (d) { d.sky('#93c3e2', '#f3f0e0'); d.hill(25, 3, 9, 0, '#a5bf7a'); for (var i = 0; i < 17; i++) { var x = i * 3.9 - 1, h = 4 + (i * 5 % 4) * 0.7, y = 16.6 + (i * 3 % 4) * 0.5; rr(x, y, 3.9, h + 3, 0.7, ['#b0a288', '#776a54']); ln([x + 0.6, y + 2, x + 3.2, y + 2.2], '#5f5442', 0.24); ln([x + 0.5, y + 4, x + 3, y + 4.2], '#5f544277', 0.24); } pa('M0 22C16 25 40 22 64 25V41H0Z', ['#a5c47a', '#6f9a50'], null, 0, 22, 41); d.man(24, 16.6, '#e0453a', 0.24); d.man(26.4, 16.6, '#57b7ff', 0.24); for (i = 0; i < 12; i++) el((i * 17) % 64, 26 + (i * 2) % 6, 1.6, 0.5, '#b983b6'); d.wall(32.4, '#b8ad98'); d.sheep(20, 35.4); d.sheep(42, 36.6); d.sheep(48, 34.6); el(56, 21.6, 2.6, 1.6, soft2('#9a8d76')); el(58.4, 20, 2.2, 1.2, soft2('#a89b84')); },
    yorkshire: function (d) { d.sky('#93c6e8', '#f3f3e2'); d.hill(17, 2.4, 11, 0, '#a9cf8a'); d.hill(24, 2, 9, 2, '#97c476'); d.hill(31, 1.6, 10, 1, '#86b866'); d.wall(22, '#c4baa6'); d.wall(29.6, '#c4baa6'); d.wall(37.6, '#c4baa6'); [[14, 22, 18, 38], [47, 22, 44, 38]].forEach(function (q) { ln(q, '#a99e88', 1.2); ln(q, '#d2c8b4', 0.4); }); d.bld(26.6, 26, 11, 7, '#c4b8a0', { roof: ['#6f6a60', 3, 'gable'], n: 2, door: '#5d4a3a', ww: 1.6, wh: 1.8 }); d.tree(41, 33, 1.2); d.sheep(7, 33.6); d.sheep(53, 27); d.sheep(57, 34); d.sheep(23, 40); pa('M0 41C8 38.6 14 39.6 20 41Z', '#6fa552'); },
    lakes: function (d) { d.sky('#8cc3ec', '#eef6f6'); d.peak(40, 5, 26, 24, '#7f9f8f'); d.peak(13, 9, 26, 18, '#8fb094'); d.peak(61, 12, 26, 16, '#97b896'); for (var i = 0; i < 18; i++) d.pine(1 + i * 3.7, 26 + (i % 2) * 0.4, 0.42 + (i % 3) * 0.08); d.sea(26, '#4f9ac8'); al(0.24, function () { po([[22, 26], [58, 26], [52, 35], [30, 35]], '#2f5f6a'); }); at(34, 31, function () { rr(-6, -3, 12, 2.4, 0.4, '#ffffff'); for (var i = 0; i < 6; i++) rr(-5.2 + i * 1.8, -2.4, 1.2, 1, 0.2, '#5f86a5'); rr(-3, -5, 7, 2, 0.4, '#fdf6e4'); rr(-0.6, -7.6, 1.8, 2.8, 0.2, soft2('#e0453a')); rect(-0.6, -7.6, 1.8, 0.6, '#23252b'); pa('M-8 -0.8H8.4L6.6 1.4H-7Z', ['#33415c', '#1d2638'], null, 0, -1, 1.4); el(0, 1.8, 9, 0.4, '#ffffff66'); }); d.ground(35.6, GR); d.tree(4, 38, 1.7); d.tree(60, 38, 1.8); d.wall(38.8, '#b5ad9c', 10, 40); },
    cardiff: function (d) { d.sky('#8cc6ee', '#e6f3fa'); d.ground(28, GR); pa('M4 28C8 20 12 16.6 16 16.4H26C30 16.6 34 20 38 28Z', ['#94c97a', '#5f9f52'], null, 0, 16, 28); d.castle(14, 9.6, 14, 7.4, '#cdc4b0'); d.tower(12.6, 7.6, 4, 9.6, '#d5ccb8'); d.flag(21, 9, 6.4, 'wales'); d.castle(0, 25, 42, 7, '#d8ccb2'); d.tower(43, 10, 9.4, 23, '#dccfae', 'spire', '#6d8088'); po([[43, 10.2], [47.7, 2], [52.4, 10.2]], ['#7f959e', '#51636b']); d.clock(47.7, 14.6, 2.8); [44.6, 48.8].forEach(function (x) { d.win(x, 20, 1.9, 5, 1); }); rect(42.6, 18.4, 10.2, 0.7, '#e8b64c'); d.bld(53, 20, 11, 13, '#e2d6ba', { n: 3, r: 2, a: 1, roof: ['#8a5a4c', 2.6, 'hip'] }); rect(0, 32.4, 64, 9, ['#a9adb5', '#8a8f98']); d.tree(6, 36, 1.3); d.tree(30, 36.6, 1.2); d.man(38, 39, '#d02a3c', 0.36); },
    swansea: function (d) { d.sky(SK[0], SK[1]); d.sea(18, '#4fa8d8'); for (var i = 0; i < 4; i++) d.bld(-1 + i * 5.4, 14 + (i % 2), 5.2, 13, ['#fbf3dc', '#cfe3ef', '#f6d9cd', '#e6efd2'][i], { n: 2, r: 3, roof: ['#74808f', 1.8, 'hip'] }); d.cliff([[42, 41], [44, 25], [49, 20.6], [56, 18], [65, 17], [65, 41]], '#8f8470', ['#8fc06a', 5]); d.pier(24, 46, 24, 6); d.light(52, 19.6, 9.4); d.sand(29); [[10, '#f2604f'], [22, '#ffd23f'], [34, '#57b7ff']].forEach(function (q) { po([[q[0] - 3.2, 34], [q[0], 31.2], [q[0] + 3.2, 34]], soft2(q[1])); ln([q[0], 31.6, q[0], 37.6], '#8a6240', 0.36); rr(q[0] + 1, 37, 4, 0.8, 0.3, '#ffffffcc'); }); d.boat(32, 22.6, 0.6); },
    gower: function (d) { d.sky('#74c4f0', '#fde9cf'); d.sun(44, 9); d.sea(18, '#3f9fd0'); d.cliff([[26, 23], [28, 19.4], [32, 16], [36, 15.4], [39, 19], [47, 18.6], [50, 14.6], [54, 13.6], [58, 17], [60, 23]], '#8a7f6a'); pa('M29 18.6L32 16L36 15.4L39 19L47 18.6L50 14.6L54 13.6L57.6 16.8C50 18 38 19.6 29 18.6Z', ['#a5cf80', '#6fa352'], null, 0, 13, 19.6); d.cliff([[-1, 41], [-1, 8], [6, 8.4], [12, 12], [17, 20], [21, 30], [22, 41]], '#9a8f72', ['#94c470', 6]); d.sand(28, '#f0dcac'); pa('M10 33C26 29 44 31 64 29.4V31C44 32.6 30 33 14 35Z', '#9fd4e6aa'); [[25, 0], [28.4, -0.6], [31.6, 0.3], [34.4, 0.8]].forEach(function (q) { pa('M' + (q[0] - 0.6) + ' 36.6L' + (q[0] - 0.2 + q[1]) + ' 31.4L' + (q[0] + 0.7) + ' 36.6Z', '#4a382c'); }); ln([24, 34.4, 30, 33.4], '#4a382c', 0.4); d.sheep(8, 14.6); },
    brecon: function (d) { d.sky('#8cbfe2', '#f0f2e6'); d.hill(25, 2, 9, 0, '#a5c488'); po([[2, 32], [12, 17], [16, 14], [21, 14.6], [30, 32]], ['#a5b070', '#7a8f4f']); po([[17, 32], [30, 14], [36, 8], [45, 8], [50, 15], [64, 32]], ['#b0b474', '#7f944f']); po([[36, 8], [45, 8], [50, 15], [64, 32], [48, 32], [42, 18]], ['#8d8a58', '#6a7c44']); [[33, 14, 28, 26], [39, 13, 37, 28], [14, 18, 11, 28]].forEach(function (q) { ln(q, '#7a7a4a66', 0.5); }); pa('M36 8H45L44.4 9.6H36.8Z', '#6f6444'); d.hill(31, 1.6, 8, 1, '#8fbf66'); pa('M30 41C34 36 26 33 30 29C34 25 34 18 39 9.4', null, '#e4d3a4', 0.7); d.man(40, 8.2, '#e0453a', 0.24); d.man(31, 30, '#57b7ff', 0.28); d.sheep(9, 35.4); d.sheep(50, 36.6); d.sheep(55, 34.4); },
    elan: function (d) { d.sky('#8cc6ea', '#eaf5ee'); d.hill(12, 3, 8, 0, '#8fbb74'); d.sea(14.6, '#5fa8cc', 22); d.hill(40, 0, 9, 0, '#5f9a4c'); pa('M4 21C20 18.4 44 18.4 60 21L55 34H9Z', ['#c4b79c', '#8f836c'], null, 0, 19, 34); for (var i = 0; i < 26; i++) { var x = 9.6 + i * 1.8, yy = 20.4 - Math.sin(i / 25 * Math.PI) * 1.1; ln([x, yy, x + (32 - x) * 0.1, 33.4], '#ffffff', 0.8 + (i % 3) * 0.2); } pa('M4 21C20 18.4 44 18.4 60 21', null, '#dfd4ba', 1); al(0.8, function () { for (var i = 0; i < 12; i++) el(9 + i * 4.2, 34 + (i % 2) * 0.6, 3.2, 1.3, '#ffffff'); }); [2, 57].forEach(function (x) { d.tower(x, 14, 5, 12, '#c9bca0', 'dome', '#5f8a7a'); d.win(x + 1.7, 17, 1.6, 3.4, 1); }); pa('M20 36C24 34.6 40 34.6 44 36L50 41H14Z', ['#8fc8e0', '#4f9abf'], null, 0, 35, 41); for (i = 0; i < 6; i++) { d.pine(3 + i * 2.6, 38 + (i % 2), 0.9); d.pine(48 + i * 2.8, 38 + (i % 2), 0.9); } },
    pembrokeshire: function (d) { d.sky('#6fc0f0', '#dcf2fb'); d.sun(56, 6); d.sea(17, '#2f96cc'); d.cliff([[36, 28], [38, 23.6], [43, 21.6], [52, 22], [57, 28]], '#8f836c', ['#8fc06a', 5]); d.light(47, 22, 9, '#e0453a'); d.cliff([[-1, 41], [-1, 12], [10, 12.6], [18, 16], [22, 22], [23.4, 32], [27, 41]], '#a08c70', ['#94c870', 5]); [[4, 14.6], [9, 15.6], [14, 17.6]].forEach(function (q, i) { el(q[0], q[1], 1.4, 0.8, ['#ff9fc0', '#ffd23f', '#ff9fc0'][i]); }); [[30, 34, 1.2], [36.6, 36, 0.9]].forEach(function (q) { at(q[0], q[1], function () { el(0, 2.6, 3.4, 1, soft2('#7d725e')); pa('M-1.5 1.8C-2 -0.6 -1.2 -2.2 0 -2.2C1.2 -2.2 2 -0.6 1.5 1.8Z', '#1d1f26'); el(0.3, 0.4, 1, 1.5, '#ffffff'); el(0.2, -2.6, 1.2, 1.2, '#1d1f26'); el(0.6, -2.6, 0.85, 0.85, '#fff'); el(0.7, -2.8, 0.2, 0.2, '#111'); pa('M1.2 -3.2C2.6 -3 2.8 -2 2.8 -1.8L1.2 -2Z', ['#ffb03a', '#f2502f'], null, 0, -3.2, -1.8); ln([-0.4, 1.8, -0.4, 2.4], '#ff8a3d', 0.36); ln([0.6, 1.8, 0.6, 2.4], '#ff8a3d', 0.36); }, q[2]); }); d.boat(54, 34, 0.9); },
    aberystwyth: function (d) { d.sky('#8cc9f0', '#eaf6fb'); d.cliff([[48, 30], [51, 14], [55, 8], [65, 6.6], [65, 30]], '#8a9a70', ['#8fc06a', 4]); pa('M50 30L58 8.4', null, '#5d6570', 0.5); rr(53.4, 17.6, 2.4, 1.8, 0.4, soft2('#e0453a')); ['#f9c9c9', '#c4def3', '#f9efb0', '#c4ecd2', '#dcc6f0'].forEach(function (c, i) { d.bld(0.6 + i * 9.8, 13.6 + (i % 2), 9.4, 15.6 - (i % 2), c, { n: 3, r: 3, ww: 1.6, wh: 2.6, roof: ['#66707f', 2.4, 'hip'], ch: 1 }); }); rr(-1, 28.6, 66, 1.6, 0.2, soft2('#d9d3c6')); for (var i = 0; i < 33; i++) ln([i * 2, 28.6, i * 2, 27.2], '#ffffff', 0.18); ln([0, 27.2, 64, 27.2], '#ffffff', 0.24); d.sand(30, '#d2c29a'); d.sea(32.4, '#4f9fd0'); d.pier(26, 65, 32.6, 5); d.bld(36, 28.4, 9, 3.6, '#fbf6ea', { roof: ['#4f8fc0', 1.8, 'hip'], n: 3 }); },
    eryri: function (d) { d.sky('#8cbfea', '#eef5f8'); d.peak(44, 9, 29, 20, '#8296a0', 1); d.peak(21, 5, 29, 24, '#74888f', 1); d.peak(60, 14, 29, 16, '#8fa394'); d.hill(28, 1, 8, 2, '#8fb878'); d.sea(29.6, '#4f98c0'); pa('M-1 32C8 30.6 20 31 27 41H-1Z', ['#94c470', '#5f9a4c'], null, 0, 31, 41); d.castle(3, 25, 18, 8.6, '#cbc0aa'); [1.4, 16.6].forEach(function (x) { d.tower(x, 20.6, 5.6, 13.6, '#c4b9a2'); d.win(x + 2, 24, 1.5, 3, 1, '#4a4038'); }); d.tower(9.4, 22, 4.6, 6, '#c4b9a2'); d.flag(4, 20, 5, 'wales'); d.boat(46, 35, 1.1); d.pine(58, 40, 1.5); d.pine(62, 39, 1.8); },
    causeway: function (d) { d.sky('#93b9d4', '#e8eef0'); d.sea(17, '#4f86ac'); d.cliff([[40, 34], [44, 19], [48, 10], [54, 6.6], [65, 5.6], [65, 41], [38, 41]], '#6f6556', ['#7fae66', 5]); [[52, 12, 50, 30], [57, 10, 56, 32], [62, 9, 62, 30]].forEach(function (q) { ln(q, '#4f4639', 0.4); }); for (var r = 0; r < 4; r++) for (var i = 0; i < 13; i++) { var x = -1 + i * 3.8 + (r % 2) * 1.9, y = 21 + r * 4 + ((i * 7 + r * 3) % 5) * 0.8 + i * 0.3 - (12 - i) * 0.1; if (x > 52) continue; var hx = [[x, y], [x + 1, y - 0.9], [x + 2.9, y - 0.9], [x + 3.9, y], [x + 2.9, y + 0.9], [x + 1, y + 0.9]]; po([[x, y], [x + 1, y + 0.9], [x + 1, 41], [x, 41]], '#4a474c'); po([[x + 1, y + 0.9], [x + 2.9, y + 0.9], [x + 2.9, 41], [x + 1, 41]], ['#67646b', '#3f3c42']); po([[x + 2.9, y + 0.9], [x + 3.9, y], [x + 3.9, 41], [x + 2.9, 41]], '#353338'); po(hx, ['#a29fa8', '#85828b']); } al(0.85, function () { [[2, 20.6], [9, 21], [16, 21.4]].forEach(function (q) { el(q[0], q[1], 2.8, 0.7, '#fff'); }); }); d.man(28, 25.4, '#e0453a', 0.3); d.man(31, 26, '#ffd23f', 0.3); },
    glencoe: function (d) { d.sky('#94b4d0', '#ecebdf'); d.peak(42, 3, 30, 24, '#6f7666'); d.peak(15, 9, 30, 20, '#858a72'); d.peak(63, 11, 30, 14, '#7d846e'); al(0.5, function () { el(30, 17, 14, 1.4, '#fff'); el(54, 14, 9, 1.1, '#fff'); }); d.ground(28, '#a3a862'); pa('M42 28C36 30.6 46 32.6 36 34.6C30 36 32 38 24 41H38C40 38 38 37 43 35C50 32 40 30.6 45 28Z', ['#a9d4ea', '#5f9ec0'], null, 0, 28, 41); d.bld(8, 26, 11, 5, '#ffffff', { roof: ['#4a4f5a', 2.6, 'gable'], n: 2, door: '#3f4450', ww: 1.4, wh: 1.4 }); rr(9, 22.6, 1.3, 2.6, 0.1, '#e6e8ea'); rr(16.6, 22.6, 1.3, 2.6, 0.1, '#e6e8ea'); at(54, 32, function () { [-1.4, -0.7, 0.8, 1.5].forEach(function (q) { ln([q, 0.6, q, 3.4], '#7a4a2a', 0.36); }); el(0, 0, 2.3, 1.2, soft2('#a5683c', 0.14)); pa('M1.4 -0.4L2.4 -2.8L3.6 -2.6L3 -1.8L2.4 0.4Z', '#a5683c'); pa('M2.5 -2.8L1.6 -4.8M1.9 -4L1 -4.4M2.9 -2.8L3.8 -4.8M3.5 -4L4.4 -4.4', null, '#6b4a30', 0.24); }); for (var i = 0; i < 10; i++) el((i * 19) % 64, 33 + (i * 2) % 7, 1.5, 0.5, '#b583ae'); },
    fortwilliam: function (d) { d.sky('#8cb9e0', '#eef4f6'); d.peak(12, 14, 28, 16, '#8fa894'); d.peak(54, 13, 28, 18, '#869f8a'); d.peak(32, 3, 29, 28, '#748776', 1); d.hill(28, 1.4, 8, 1, '#7fa870'); d.arches(30, 23, 34, 6, 8, '#cfc8b8', '#7fa870'); at(40, 23, function () { rr(0, -2.6, 5, 2.4, 0.4, '#23252b'); rr(4, -3.6, 1.2, 1.4, 0.2, '#23252b'); rr(-6.6, -2.4, 6, 2.2, 0.3, soft2('#8e2a30')); rr(-13.2, -2.4, 6, 2.2, 0.3, soft2('#8e2a30')); for (var i = 0; i < 3; i++) { rr(-6 + i * 1.8, -2, 1.1, 0.8, 0.1, '#ffe9b0'); rr(-12.6 + i * 1.8, -2, 1.1, 0.8, 0.1, '#ffe9b0'); el(4 - i * 2.6, -5 - i * 0.5, 1 + i * 0.6, 0.8 + i * 0.3, '#ffffffcc'); } }); d.sea(30, '#4f86a5'); for (var i = 0; i < 4; i++) d.bld(1 + i * 6.4, 25.6, 6, 5, ['#ffffff', '#fbeed2', '#e2ecf2', '#fff'][i], { roof: ['#4f5560', 2, 'gable'], n: 2, ww: 1.2, wh: 1.4 }); d.boat(50, 36, 1.1); d.boat(34, 35, 0.8, '#57b7ff'); },
    skye: function (d) { d.sky('#86b9d8', '#f2ece2'); d.sea(23, '#4f93b8'); d.peak(12, 12, 24, 16, '#9ab09a'); al(0.5, function () { el(12, 18, 12, 1.4, '#fff'); }); d.cliff([[45, 20], [46.6, 11.6], [50, 9], [57, 8.6], [60, 13], [62, 21], [62.6, 27], [44, 27]], '#79756a', ['#9ac86f', 4]); [[48.4, 12, 48, 19], [52, 10.6, 52, 20], [56, 11, 56.6, 20]].forEach(function (q) { ln(q, '#55524a', 0.4); }); pa('M30 41C36 32 42 22 48 18H58C62 22 64 26 65 28V41Z', ['#94bf6c', '#56904a'], null, 0, 18, 41); pa('M29 32C29.4 22 30 12 32.2 2.6C34.4 8 35.4 20 36.4 32Z', ['#8a867a', '#55524a'], null, 0, 2, 32); pa('M32.2 2.6C33.6 10 34 22 34.4 32L36.4 32C35.4 20 34.4 8 32.2 2.6Z', '#45423c'); pa('M22.4 32C22.6 25 23.4 18 24.8 13C26.4 18 27 25 27.4 32Z', ['#8a867a', '#5a574e'], null, 0, 13, 32); d.hill(30, 2, 6, 0, '#86b85f'); d.sheep(10, 34.4); d.sheep(16, 36.4); d.man(42, 34, '#e0453a', 0.3); },
    inverness: function (d) { d.sky('#93b8d6', '#e9efee'); d.hill(17, 3, 9, 0, '#7f9f78'); d.hill(20, 1.6, 7, 2, '#6a9068'); d.sea(22, '#3f6f92'); pa('M-1 28C8 25.4 20 26 27 32L30 41H-1Z', ['#94c06c', '#568a4a'], null, 0, 26, 41); d.tower(6, 13, 8, 16, '#a99f8e'); po([[5.7, 13], [5.7, 10], [8, 11.6], [9.6, 10.4], [11, 13]], '#a99f8e'); d.win(8, 15.4, 1.8, 3, 1, '#4a4038'); d.win(10.8, 20, 1.6, 2.6, 1, '#4a4038'); d.castle(14, 22, 10, 7, '#a0968a'); at(42, 30, function () { pa('M7 0C6 -3 6 -6.4 8 -7.6C10 -8.6 12.6 -7.6 12.8 -6.2C11 -5.6 10.2 -5.4 10 -4C9.8 -2.6 10 -1 10.4 0Z', ['#5fae7a', '#2f6f50'], null, 0, -8, 0); el(10.6, -6.9, 0.3, 0.3, '#111'); pa('M-1 0C-1 -4.4 4.6 -4.4 5 0Z', ['#5fae7a', '#2f6f50'], null, 0, -4, 0); pa('M-8 0C-8 -3 -3.6 -3 -3 0Z', ['#5fae7a', '#2f6f50'], null, 0, -3, 0); pa('M-13 0C-13 -1.6 -11.6 -3 -10.4 -3C-10.8 -2 -10.4 -1 -10 0Z', '#3f8a60'); [[8.8, 0.3, 3], [2, 0.3, 4], [-5.4, 0.3, 3.4], [-11.4, 0.3, 2.4]].forEach(function (q) { el(q[0], q[1], q[2], 0.45, '#ffffff77'); }); }); d.pine(3, 40, 1.2); d.pine(24, 39, 1); },
    /* the first ones he visited */
    bristol: function (d) { d.sky('#74bdf0', '#e4f4fb'); d.sea(31, '#5f94b0'); d.cliff([[-1, 41], [-1, 21], [12, 21.4], [18, 25], [20.6, 32], [23, 41]], '#a5937a', ['#8fc06a', 4]); d.cliff([[65, 41], [65, 21], [52, 21.4], [46, 25], [43.4, 32], [41, 41]], '#a5937a', ['#8fc06a', 4]); for (var i = 0; i < 6; i++) { d.tree(1 + i * 2.6, 25 + i * 1.4, 0.8); d.tree(63 - i * 2.6, 25 + i * 1.4, 0.8); } [12.6, 46.8].forEach(function (x) { d.tower(x, 7, 4.6, 16, '#cdb594', 'cren'); pa('M' + (x + 1.1) + ' 20V15.4A1.2 1.4 0 0 1 ' + (x + 3.5) + ' 15.4V20Z', '#8fc4e4'); }); [[15, 7.6, 32, 18.4, 49, 7.6], [15, 8.6, 32, 19.4, 49, 8.6]].forEach(function (q) { ctx.beginPath(); ctx.moveTo(q[0], q[1]); ctx.quadraticCurveTo(q[2], q[3] + 11, q[4], q[5]); done(null, '#5f5148', 0.4); }); for (i = 1; i < 24; i++) { var u = i / 24, x = 15 + 34 * u, y = 7.6 * (1 - u) * (1 - u) + 2 * 29.4 * u * (1 - u) + 7.6 * u * u; if (y < 20) ln([x, y, x, 20.4], '#5f514899', 0.2); } ln([15, 7.6, 0, 20], '#5f5148', 0.4); ln([49, 7.6, 64, 20], '#5f5148', 0.4); rect(0, 19.8, 64, 1.5, ['#8a7866', '#5f5148']); [[24, 9, '#f2604f'], [40, 5, '#ffc93a']].forEach(function (q) { at(q[0], q[1], function () { el(0, 0, 2.7, 3, soft2(q[2], 0.15)); el(0, 0, 1.2, 3, '#ffffff88'); po([[-1.6, 2.4], [1.6, 2.4], [0.6, 4.2], [-0.6, 4.2]], shade(q[2], -0.2)); rr(-0.7, 4.8, 1.4, 1.1, 0.2, '#8a5f3c'); }); }); d.narrow(26, 36, '#2f8a9a', 14); },
    bath: function (d) { d.sky('#8cc9ee', '#f6f1e2'); d.hill(12, 2, 9, 0, '#a5c98a'); for (var i = 0; i < 6; i++) { var x = 0.2 + i * 10.7, y = 11 + Math.abs(i - 2.5) * 0.5; d.bld(x, y, 10.5, 24, i % 2 ? '#ecd09a' : '#e6c88e', { roof: ['#8d8f94', 2.2, 'hip'], ch: 1 }); rect(x, y + 1, 10.5, 0.7, '#f7e6bf'); for (var k = 0; k < 3; k++) { for (var r = 0; r < 3; r++) d.win(x + 1.2 + k * 3.2, y + 3 + r * 6.4, 1.8, 3.8, 0); if (k < 2) rr(x + 3.4 + k * 3.2, y + 2, 0.6, 19, 0.1, '#f9eccb'); } rr(x + 4.2, y + 18.6, 2.2, 5.4, 0.2, ['#3f72a5', '#d2513f', '#3f8a5a'][i % 3]); } rect(0, 34.6, 64, 7, ['#c9bda2', '#a5987c']); el(32, 41, 26, 4.4, ['#94c870', '#5f9f52']); d.lamp(8, 38); d.lamp(56, 38); },
    cornwall: function (d) { d.sky('#6cbdf0', '#dcf3fb'); d.sun(12, 7); d.sea(19, '#2f9fd6'); d.cliff([[40, 41], [43, 28], [46, 18], [50, 12.6], [56, 10], [65, 9], [65, 41]], '#a38d6c', ['#94c870', 6]); [[50, 17, 48, 30], [56, 14, 55, 30], [61, 13, 61, 28]].forEach(function (q) { ln(q, '#7d6a4e', 0.4); }); d.bld(57, 4, 5, 6, '#c4b49a', { roof: ['#5a5f6a', 1.4, 'gable'], n: 1, ww: 1.4 }); rr(62, 1.6, 1.6, 8, 0.2, soft2('#a98f74')); d.sand(31, '#f3e0ae'); [[23, 0.9], [33, 0.6]].forEach(function (q, i) { d.boat(q[0], 26 - i * 3, q[1], i ? '#ffc93a' : '#f2604f'); }); po([[6, 35], [10, 32], [14, 35]], soft2('#57b7ff')); ln([10, 32.4, 10, 39], '#8a6240', 0.36); rr(12, 38, 5, 1, 0.3, '#ff8fb1'); [[28, 13], [32, 11.4]].forEach(function (q) { pa('M' + (q[0] - 1.6) + ' ' + q[1] + 'q0.8 -1 1.6 0q0.8 -1 1.6 0', null, '#ffffff', 0.36); }); },
    london: function (d) { d.sky('#f08f6a', '#ffe3ae'); d.sun(50, 14, '#fff2c0'); d.sea(30, '#7f8fc0'); al(0.5, function () { el(50, 34, 7, 0.4, '#ffe9b0'); el(50, 36, 5, 0.3, '#ffe9b0'); }); [[0, 21, 7], [34, 20, 10], [44, 22, 20]].forEach(function (q) { rect(q[0], q[1], q[2], 10, ['#a57f86', '#8a6a7a']); }); d.bld(2, 20, 24, 10, '#c9a068', { n: 9, r: 2, a: 1, ww: 1.1, wh: 2.6, lit: 1, win: '#6b4f4a' }); for (var i = 0; i < 9; i++) po([[2 + i * 2.8, 20], [2.6 + i * 2.8, 17.8], [3.2 + i * 2.8, 20]], '#b88f58'); d.bld(26, 8, 7.6, 22, '#d2aa70'); [27.4, 29.8, 32.2].forEach(function (x) { ln([x, 16.6, x, 29], '#a98250', 0.36); }); rect(25.6, 7.4, 8.4, 1, '#e8c88e'); d.clock(29.8, 11.8, 2.8); po([[26, 7.6], [27.6, 4.6], [32, 4.6], [33.6, 7.6]], '#6f5a60'); rr(27.8, 2.8, 4, 2, 0.2, '#e8c88e'); po([[27.6, 2.9], [29.8, -1.6], [32, 2.9]], '#6f5a60'); rect(34, 27, 30, 3, ['#8a7a80', '#6a5c66']); d.arches(34, 27.4, 30, 4, 5, '#9a8a8e', '#7f8fc0'); at(45, 24, function () { rr(0, -3.6, 8, 6.6, 0.6, ['#f2473f', '#b81f22']); rr(0.6, -3, 6.8, 1.6, 0.2, '#ffe6b0'); rr(0.6, 0, 5.2, 1.6, 0.2, '#ffe6b0'); el(2, 3.2, 0.9, 0.9, '#23252b'); el(6, 3.2, 0.9, 0.9, '#23252b'); }); },
    stonehenge: function (d) { d.sky('#93c3e8', '#fdeccf'); d.sun(47, 12); d.hill(26, 1, 10, 1, '#a5c884'); d.ground(28, '#86b862'); var st = function (x, y, w, h, c) { el(x + w / 2 + 2, y + h, w * 0.9, 0.6, '#00000022'); pa('M' + x + ' ' + (y + h) + 'L' + (x + 0.4) + ' ' + (y + 0.6) + 'Q' + (x + w / 2) + ' ' + (y - 0.6) + ' ' + (x + w - 0.4) + ' ' + (y + 0.5) + 'L' + (x + w) + ' ' + (y + h) + 'Z', soft2(c, 0.16), null, 0, y, y + h); ln([x + w * 0.3, y + h * 0.25, x + w * 0.36, y + h * 0.7], '#6f6d6444', 0.4); el(x + w * 0.66, y + h * 0.4, 0.5, 0.36, '#d9b84a55'); }; [[20, 18], [26, 17], [38, 17], [44, 18]].forEach(function (q) { st(q[0], q[1], 3.4, 11, '#a9a698'); }); rr(19.4, 15.8, 11, 2.4, 0.8, soft2('#a29f91', 0.14)); rr(37.4, 15.8, 11, 2.4, 0.8, soft2('#a29f91', 0.14)); [[6, 14], [14, 13.6], [30, 13], [51, 14.6]].forEach(function (q) { st(q[0], q[1], 4.8, 18, '#b8b5a6'); }); rr(5, 11.2, 15, 3, 1, soft2('#b0ad9e', 0.14)); el(42, 32.4, 4.6, 1.4, soft2('#aeab9d', 0.14)); d.sheep(26, 36); d.sheep(56, 37); },
    reading: function (d) { d.sky('#8cc6ee', '#eaf5fa'); for (var i = 0; i < 5; i++) d.bld(1 + i * 12.6, 15 + (i % 2) * 1.6, 12.2, 17 - (i % 2) * 1.6, ['#c9694f', '#b85a42'][i % 2], { n: 3, r: 2, ww: 1.9, wh: 3.4, lit: 1, door: ['#3f72a5', '#3f8a5a', '#d2ab4a'][i % 3], roof: ['#66605f', 3.4, 'gable'], ch: 1 }); rect(0, 31.6, 64, 1.4, soft2('#cbbfa4')); d.sea(33, '#5f9ac0'); d.narrow(6, 35.6, '#8e2f3a', 22); d.narrow(38, 37, '#2f6a9a', 20); [[33, 35], [35.6, 35.6]].forEach(function (q) { at(q[0], q[1], function () { el(0, 0, 1.2, 0.6, '#8a6a4a'); el(1, -0.7, 0.5, 0.5, '#2f7a4f'); }); }); d.tree(1, 33, 1.1); d.tree(63, 33, 1.1); },
    costco: function (d) { d.sky(SK[0], SK[1]); d.ground(29, '#9aa0a8'); rect(0, 30, 64, 11, ['#868b94', '#666b74']); for (var i = 0; i < 9; i++) ln([4 + i * 7, 33, 2 + i * 7.4, 41], '#ffffffcc', 0.36); d.bld(4, 11, 56, 19.4, '#d9dde2'); rect(4, 11, 56, 6.4, soft2('#d8343a')); rect(4, 17.4, 56, 1.4, '#2f5fb3'); txt('WAREHOUSE', 32, 14.4, 4.6, '#ffffff', 'center', 900); for (i = 0; i < 11; i++) ln([8 + i * 5, 19, 8 + i * 5, 30], '#00000014', 0.24); rr(24, 20.6, 16, 9.8, 0.3, ['#5f6b7a', '#33404e']); [28, 32, 36].forEach(function (x) { ln([x, 21, x, 30], '#9fb0c0', 0.24); }); at(48, 34, function () { ln([-4, -4.4, -2.6, -4, -1.8, 0.6, 3.4, 0.6], '#dfe3e8', 0.5); pa('M-2.6 -3.4H4.4L3.6 -0.4H-2Z', '#dfe3e899', '#ffffff', 0.3); rr(-1.6, -6, 2.4, 3, 0.2, soft2('#d9a86a')); rr(1.2, -5.2, 2.4, 2.2, 0.2, soft2('#5fae54')); el(-1, 1.8, 0.7, 0.7, '#23252b'); el(2.8, 1.8, 0.7, 0.7, '#23252b'); }); d.man(41, 36.4, '#1f2026', 0.5); at(6, 30.6, function () { hatch(0, 0, '#e8b02a'); }, 0.36); },
    ikea: function (d) { d.sky(SK[0], SK[1]); d.ground(29, '#9aa0a8'); rect(0, 30, 64, 11, ['#868b94', '#666b74']); for (var i = 0; i < 9; i++) ln([4 + i * 7, 33, 2 + i * 7.4, 41], '#f4cf3a', 0.36); d.bld(5, 9, 54, 21.4, '#2f66bd'); for (i = 0; i < 18; i++) ln([8 + i * 3, 9.4, 8 + i * 3, 30], '#00000014', 0.24); rr(14, 12, 36, 7.4, 3.7, soft2('#ffd23f', 0.1)); txt('FLAT-PACK', 32, 15.9, 5, '#234f9c', 'center', 900); rr(24, 21.6, 16, 8.8, 0.3, ['#8fc0e4', '#4f82b4'], '#ffd23f', 0.6); ln([32, 21.6, 32, 30], '#ffd23f', 0.4); d.man(45, 36, '#1f2026', 0.5); at(50, 35.6, function () { rr(-1.4, -6, 3, 6.4, 0.2, soft2('#d9a86a')); ln([-1.4, -3, 1.6, -3], '#a9763c', 0.3); }, 1, 0.2); at(7, 30.6, function () { hatch(0, 0, '#9fcbe8'); }, 0.36); d.flag(3, 30, 22, '#ffd23f'); }
  };
  function paintTrip(g, w, hgt, id) {
    var P = PAINT[id] || PAINT.cotswolds;
    withCtx(g, function () { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, w, hgt); ctx.clip(); ctx.scale(w / 64, hgt / 40); P(D); ctx.restore(); }); return true;
  }
  function postcard(t) {
    var c = document.createElement('canvas'), g = hiDPI(c, 64, 40, 6);
    paintTrip(g, 64, 40, t.id); withCtx(g, cardEdge); return c;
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
  function need2(fn, now) { return function () { if (S.asleep || S.job || busy()) return now(); fn(); render(); save(); }; } // an animation first, then the panel
  function soft(fn) { return function () { fn(); render(); save(); }; }
  // claiming the daily reward on days in a row: 25 coins, then 5 more each day up to 50
  function streakNow() { return S.dstreakDay === dayKey() || S.dstreakDay === dayKey(Date.now() - DAY) ? (S.dstreak || 0) : 0; }
  function nextReward() { var n = S.dstreakDay === dayKey(Date.now() - DAY) ? (S.dstreak || 0) + 1 : 1; return 25 + 5 * Math.min(n - 1, 5); }
  function claimDaily() {
    if (!canClaim()) return;
    var r = nextReward(); S.dstreak = S.dstreakDay === dayKey(Date.now() - DAY) ? (S.dstreak || 0) + 1 : 1; S.dstreakDay = dayKey();
    daily().claimed = true; earn(r); toast('+' + r + ' 🪙' + (S.dstreak > 1 ? ' · 🔥 ' + S.dstreak + '-day streak' : ''), '+' + r + ' 🪙' + (S.dstreak > 1 ? ' · 🔥 连续 ' + S.dstreak + ' 天' : ''));
  }
  function canClaim() { var d = daily(); return !d.claimed && d.feed >= 2 && d.study >= 2 && d.play >= 1; }
  function hamsterLow() { return S.furniture.includes('hamster') && (S.hamsterFood < 30 || S.hamsterWater < 30 || S.hamsterClean < 30); }
  function lampLit() { return S.devices.includes('light') && (S.lamp > 0 || (S.autoLight && hourKind() !== 'day')); }
  function toggleLamp() { var on = !lampLit(); S.lamp = on ? 100 : 0; S.autoLight = false; toast(on ? 'Light on' : 'Light off', on ? '开灯' : '关灯'); if (S.scene === 'home') fx('light'); }
  function toggleHeater() {
    if (!S.heater && S.coins <= 0) return say('No coins left for the electricity…', '没钱交电费了……');
    S.heater = !S.heater; toast(S.heater ? 'Heater on · 2 🪙 an hour' : 'Heater off', S.heater ? '暖气开了 · 每小时 2 🪙' : '暖气关了');
    if (S.scene === 'home') fx('heater');
    if (S.heater) say("I'm warm, and my electricity meter is happy.", '暖和是暖和，电表也挺开心'); else say("I'll just put another layer on.", '穿个衣服得了');
  }
  // the smart plug powers the TV, which wakes up on this photo
  var tvPic = new Image(); tvPic.src = 'assets/img/pocket-tv.jpg';
  function togglePlug() { S.plugOn = !S.plugOn; toast(S.plugOn ? '📺 Plug on: the TV wakes up on… this' : 'Plug off', S.plugOn ? '📺 插座打开：电视一亮就是……这张' : '插座关闭'); if (S.scene === 'home') fx('plug'); }
  function defrost() { if (weather() === 'snow' && S.defrostDay !== dayKey()) { S.defrostDay = dayKey(); S.energy = clamp(S.energy - 3); setTimeout(function () { toast('❄️ Scraped the ice off the windscreen first', '❄️ 先给挡风玻璃除了霜'); }, 700); } }
  function lookOutside() {
    if (!busy()) fx('window');
    var w = weather(), tod = hourKind();
    if (w === 'snow') { var sn = pick([['Snow! The whole of Bristol will grind to a halt.', '下雪了！布里斯托又要全城瘫痪了'], ['Snow. Have to defrost the car before driving.', '下雪了，开车前得先除霜']]); return say(sn[0], sn[1]); }
    var l = tod === 'night' ? ['Stars are out. Research time?', '星星出来了，该搞科研了？'] : tod === 'dusk' ? ['Pretty sunset tonight.', '今天的晚霞真好看。'] :
            w === 'rain' ? ['Bristol rain, as usual.', '布里斯托又下雨了。'] : w === 'cloud' ? ['Grey sky. Classic UK.', '阴天，经典英国。'] : ['Sunny! Perfect for a photo walk.', '大晴天，适合扫街拍照！'];
    say(l[0], l[1]);
  }
  function tellTime() { if (!busy()) fx('clock'); var d = new Date(), s = d.toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true }), h = d.getHours(), m = ('0' + d.getMinutes()).slice(-2);
    var part = h < 5 ? '凌晨' : h < 9 ? '早上' : h < 12 ? '上午' : h < 13 ? '中午' : h < 18 ? '下午' : '晚上'; say("It's " + s, '现在是' + part + ' ' + (h % 12 || 12) + ':' + m); }
  function airCheck() { if (!busy()) fx('air'); var l = S.clean >= 50 ? ['Air quality: good.', '空气质量：良好。'] : ['Why is the TVOC so high again?', 'TVOC咋又这么高']; say(l[0], l[1]); }
  function waterPlant() {
    var age = Math.floor((Date.now() - S.born) / DAY) + 1;
    if (S.plantDay === dayKey()) return say('Already watered today.', '今天已经浇过水了。');
    S.plantDay = dayKey(); S.mood = clamp(S.mood + 3); tmp.pot = false; fx('water', { x: 37 }); say('Day ' + age + ' together. It keeps growing!', '在一起的第 ' + age + ' 天，它还在长！'); render(); save();
  }
  function readBook() { fx('shelf'); }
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
    spend(20); S.fuel = 100; fx('fuel'); toast('⛽ Fuel 100%', '⛽ 油量 100%');
  }
  function washCar() {
    if (S.carClean >= 100) return say('Already shiny.', '已经很干净了。');
    if (S.coins < 5) return say('Need 5 coins.', '洗车要 5 金币。');
    spend(5); S.carClean = 100; fx('wash'); toast('🧽 Shiny!', '🧽 洗干净了！'); say('Dirty outside is fine. Clean inside is a must.', '外面可以脏，里面必须干净');
  }
  function serviceCar() {
    if (!S.serviceKm) return say('Just had a service.', '刚保养过。');
    var cost = S.oil > 0 ? 10 : 30;
    if (S.coins < cost) return say('A service costs ' + cost + ' coins.', '保养要 ' + cost + ' 金币。');
    tmp.oil = S.oil > 0; if (S.oil > 0) S.oil--; spend(cost); if (S.scene === 'garage') { closeMenu(); fx('service'); } S.serviceKm = 0; toast('🔧 Serviced · ' + cost + ' 🪙', '🔧 保养完成 · ' + cost + ' 🪙');
  }
  function hamsterCare(k) {
    S[k] = 100;
    if (S.hamsterFood >= 90 && S.hamsterWater >= 90 && S.hamsterClean >= 90 && S.hamsterDay !== dayKey()) {
      var y = new Date(Date.now() - DAY), yesterday = y.getFullYear() + '-' + (y.getMonth() + 1) + '-' + y.getDate();
      S.hamsterStreak = S.hamsterDay === yesterday ? S.hamsterStreak + 1 : 1; S.hamsterDay = dayKey(); S.hamsterCareDays++; note('hamster', 'looked after Guyukao', '照顾谷雨靠');
    }
  }
  function wear(i, back) { S.outfit = i; if (!S.asleep) { var pk = perk(i); closeMenu(); fx('o' + i, back ? { end: again(back) } : {}); if (pk) toast('👔 ' + pk[0], '👔 ' + pk[1]); } }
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
    var pk = S.packed, coat = S.outfit === 8 ? 5 : 0; S.packed = false;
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
      apply({ mood: 30, energy: -20, hunger: -12 }); S.energy = clamp(S.energy + coat); if (pk) S.mood = clamp(S.mood + 8); start('drive', 3200); say('Reading! Off to find Liam.', '到雷丁了，找李阿母去！', 3200); return;
    }
    var car = S.car === 'audi' ? ['the Audi', '奥迪'] : ['the Jazz', 'Jazz']; note('out', 'drove ' + car[0] + ' to ' + t.en, '开' + car[1] + '去了趟' + t.zh);
    apply(far ? { mood: 30, energy: -35, hunger: -20 } : { mood: 20, energy: -15, hunger: -10 }); S.energy = clamp(S.energy + coat); if (pk) S.mood = clamp(S.mood + 8); if (S.outfit === 13 && weather() === 'rain') S.mood = clamp(S.mood + 5); start('drive', 3200); if (S.freshUntil > Date.now()) S.mood = clamp(S.mood + 5);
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
  GEAR.forEach(function (g) { GADGET_ICON[g[0]] = g[5]; });
  var BADGE_ICON = { grind: '💼', firstmeal: '🍚', scholar: '📚', doctor: '🎓', paper: '📄', rich: '💰', friend: '🤝', home: '🛋️', week: '📆', nightowl: '🦉', refuse: '🏖️', crash: '💥', reviewer: '🧐', driver: '🚗', traveller: '🗺️', gadgets: '🎧', smart: '💡', hamcare: '🐹', electric: '⚡', eternal: '♾️', autonomous: '🤖', ewaste: '🗑️', esp32all: '🧩', nightsci: '🌌', nodaystudy: '😎', schrodinger: '🐈', r2nightmare: '👹', eardone: '👂', audi: '🚘', costco: '🛒', popla: '⚖️', carnivore: '🥩', saver: '🧣', dust: '🕸️', fullauto: '🏠', whatever: '🤷' };
  function h(tag, cls, html, parent) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; if (parent) parent.appendChild(e); return e; }
  function chips(d) { return Object.keys(d).map(function (k) { return '<em class="' + (d[k] > 0 ? 'up' : 'down') + '">' + { hunger: '🍜', mood: '💛', energy: '⚡', clean: '🫧', phd: '🎓' }[k] + (d[k] > 0 ? '+' : '') + d[k] + '</em>'; }).join(''); }
  var curMenu = null, menuBack = null, menuGen = 0;
  function focusables() { return Array.prototype.slice.call(menu.querySelectorAll('.pj-menu-grid button:not(:disabled)')); }
  function showMenu(o) {
    var again = !menu.hidden && curMenu === o.fn, keep = again ? focusables().indexOf(document.activeElement) : -1;
    menuGen++; curMenu = o.fn || null; menuBack = o.back || null;
    if (!again) { clearTimeout(bubbleTimer); bubble.hidden = true; } // a fresh menu clears an old speech bubble that would sit on top of it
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
        { icon: '🎁', en: d.claimed ? 'Claimed' : 'Claim ' + nextReward() + ' 🪙', zh: d.claimed ? '已领取' : '领取 ' + nextReward() + ' 🪙', sub: streakNow() > 1 ? ['🔥 ' + streakNow() + '-day streak', '🔥 连续 ' + streakNow() + ' 天'] : ['Days in a row pay more', '连续几天，奖励越多'], on: d.claimed, disabled: !canClaim(), awake: false,
          act: claimDaily },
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
    plank(2.6, 24.2, 27, 1.3, '#a9794d');
    (S.garden && S.garden.length ? S.garden : [{}, {}]).forEach(function (g, k) {
      var gx = 4 + k * 13, sw = Math.sin(t / 900 + k) * 0.25;
      if (g.kind) {
        var c1 = g.dry ? '#b5a65c' : '#5fae54', c2 = g.dry ? '#8f8446' : '#357f3c', hgt = 2.4 + g.stage * 2.6, b;
        if (g.kind === 'scallion') for (b = 0; b < 7; b++) { var bx = gx + 1.8 + b * 1.25, tall = hgt * (0.75 + (b * 3 % 4) * 0.09); ctx.beginPath(); ctx.moveTo(bx, 26.4); ctx.quadraticCurveTo(bx + (b - 3) * 0.12, 26.4 - tall * 0.6, bx + (b - 3) * 0.4 + sw, 26.4 - tall); done(null, b % 2 ? c1 : c2, 0.5); ln([bx, 26.4, bx, 25.6], '#f1f5e4', 0.5); }
        else {
          ln([gx + 5.5, 26.4, gx + 5.5 + sw, 26.4 - hgt], c2, 0.4);
          for (b = 0; b < 2 + g.stage * 2; b++) { var ly = 25.6 - b * hgt / (2 + g.stage * 2) * 0.95, dir = b % 2 ? 1 : -1; at(gx + 5.5, ly, function () { pa('M0 0C0.8 -1.5 2.6 -1.6 3.6 -0.6C2.8 0.5 1 0.6 0 0Z', [c1, c2], null, 0, -1.4, 0.6); if (dir) ln([0.2, 0, 2.8, -0.5], '#ffffff33', 0.1); }, 1, 0); if (dir < 0) at(gx + 5.5, ly, function () { ctx.scale(-1, 1); pa('M0 0C0.8 -1.5 2.6 -1.6 3.6 -0.6C2.8 0.5 1 0.6 0 0Z', [c1, c2], null, 0, -1.4, 0.6); }); }
          if (g.stage >= 3) [[2.6, -5.6], [8.2, -6], [4.2, -3.6], [7.2, -3.4]].forEach(function (q) { at(gx + q[0], 26.4 + q[1], function () { pa('M-0.35 0C-0.5 1.2 -0.2 2.2 0.35 2.9C0.6 2 0.6 0.9 0.35 0Z', ['#ff5a48', '#b81c1c'], null, 0, 0, 3); rr(-0.4, -0.3, 0.8, 0.45, 0.2, c2); }); });
        }
      }
      el(gx + 5.5, 26.5, 4.9, 0.6, '#4a3222'); pa('M' + gx + ' 26.4H' + (gx + 11) + 'L' + (gx + 10.1) + ' 30.2H' + (gx + 0.9) + 'Z', ['#d9825a', '#a4532f'], null, 0, 26, 30.4); rr(gx - 0.3, 25.9, 11.6, 1.2, 0.35, ['#e79a72', '#bd6640']);
    });
  }
  function hamsterTank(t) {
    var frame = Math.floor(t / 125), i;
    drop(15, 61.8, 11.5); rr(4, 46, 22, 15.4, 1, '#eaf4f8cc', '#ffffff', 0.4);
    ctx.save(); ctx.beginPath(); ctx.rect(4.4, 46.4, 21.2, 14.6); ctx.clip();
    pa('M4 57.4C8 56 12 57.6 16 56.8C20 56 23 57 26 56.6V62H4Z', ['#f1dfb3', '#cda866'], null, 0, 56, 61.4); for (i = 0; i < 22; i++) ln([5 + i * 0.95, 58.4 + (i * 3 % 5) * 0.5, 5.7 + i * 0.95, 58.2 + (i * 3 % 5) * 0.5], '#b88f4e77', 0.14);
    if (S.hamsterClean < 40) [[9, 57.6], [15, 57.4], [20, 57.8], [12, 59]].forEach(function (q) { el(q[0], q[1], 0.6, 0.35, '#7d5c30'); });
    at(20.4, 51.4, function () { el(0, 0, 3.6, 3.6, null, '#ff9f5a', 0.55); for (i = 0; i < 6; i++) { ctx.rotate(Math.PI / 3 + (hamsterNap() ? 0 : t / 9000)); ln([0, 0, 0, 3.4], '#ff9f5a88', 0.2); } el(0, 0, 0.5, 0.5, '#d9702a'); });
    ctx.restore();
    rr(19, 56.3, 5.4, 1.6, 0.7, soft2('#5f9fd0')); if (S.hamsterFood > 30) pa('M19.6 56.5C20.4 55.3 23 55.3 23.8 56.5Z', '#d9a34a');
    rr(5.4, 46.8, 1.9, 5.8, 0.6, '#ffffffaa', '#a9bcc8', 0.16); var wl = Math.max(0.3, S.hamsterWater / 100 * 5); rr(5.55, 52.4 - wl, 1.6, wl, 0.4, '#5fb6e6'); ln([6.4, 52.6, 7.2, 54], '#8a9099', 0.4);
    function ham(x, y, nap) { at(x, y, function () {
      el(0, 0, nap ? 4.2 : 3.6, nap ? 2.3 : 2.5, ['#e2ae74', '#bb7c43']); el(0.6, 1.1, 2.4, 1.2, '#fff3e0');
      el(1.3, -2.1, 0.8, 0.8, '#c98a50'); el(3.1, -1.8, 0.75, 0.75, '#c98a50'); el(1.3, -2, 0.45, 0.45, '#f4b9a6'); el(3.1, -1.7, 0.4, 0.4, '#f4b9a6'); el(2.4, -0.3, 1.9, 1.75, ['#e9ba84', '#cf9356']); el(3, 0.4, 1.2, 0.85, '#fff3e0');
      if (nap) pa('M2 -0.4C2.2 -0.1 2.6 -0.1 2.8 -0.4', null, '#3a2a22', 0.2); else { el(2.5, -0.5, 0.33, 0.38, '#201818'); el(2.6, -0.62, 0.11, 0.11, '#fff'); }
      el(3.9, 0.1, 0.25, 0.2, '#e58a86'); el(2, 0.6, 0.45, 0.3, '#ff9d8e77'); if (!nap) { el(0.6, 2.3, 0.6, 0.3, '#f4b9a6'); el(-1.6, 2.3, 0.6, 0.3, '#f4b9a6'); }
    }); }
    if (hamsterNap()) { ham(12, 55.4 + Math.sin(t / 900) * 0.12, true); pa('M7.5 56.4C10 55.4 14 57.6 16.5 56.6L16.8 58.4H7.2Z', '#ecd6a2'); var zp = (t / 1800) % 1; al(1 - zp, function () { icon('z', 17 + zp * 3, 49 - zp * 6); }); }
    else ham(9 + (Math.sin(t / 850) + 1) * 3.4, 54.6 - Math.abs(Math.sin(t / 160)) * 0.25, false);
    al(0.35, function () { po([[8, 46.6], [11, 46.6], [6.5, 61], [4.6, 61], [4.6, 57]], '#fff'); }); rr(3.6, 45.1, 22.8, 1.4, 0.5, soft2('#8a6a52')); rr(3.6, 60.6, 22.8, 1.2, 0.5, soft2('#8a6a52'));
  }
  M.garden = function () {
    if (!S.garden || !S.garden.length) S.garden = [{}, {}];
    var items = [];
    S.garden.forEach(function (g, k) {
      if (!g.kind) Object.keys(SEEDS).forEach(function (kind) { var sd = SEEDS[kind]; items.push({ icon: sd[2], en: 'Plant ' + sd[0].toLowerCase() + ' (pot ' + (k + 1) + ')', zh: '在 ' + (k + 1) + ' 号盆种' + sd[1], sub: ['Seeds 5 🪙', '种子 5 🪙'], disabled: !S.cheat && S.coins < 5, awake: false,
        act: function () { spend(5); var now = Date.now(); S.garden[k] = { kind: kind, planted: now, water: now, grown: now, stage: 0 }; note('event', 'planted ' + sd[0].toLowerCase() + ' on the windowsill', '在窗台种了' + sd[1]); closeMenu(); fx('sow', { end: again(M.garden) }); say('Grow, little ones.', '快快长大'); render(); save(); } }); });
      else { var sd = SEEDS[g.kind], ready = g.stage >= 3;
        items.push({ icon: sd[2], en: sd[0] + (ready ? ' · ready!' : ' · stage ' + (g.stage + 1) + '/4'), zh: sd[1] + (ready ? ' · 可以收了！' : ' · 第 ' + (g.stage + 1) + '/4 阶段'), sub: ready ? ['Harvest', '收获'] : g.dry ? ['Thirsty! Water me', '渴了！快浇水'] : ['Water', '浇水'], on: ready, bar: ready ? 100 : (g.stage / 3) * 100, awake: false,
          act: function () {
            if (ready) { tmp.crop = sd[2]; var key = g.kind === 'chili' ? 'chili' : 'scallion'; S.pantry[key] = (S.pantry[key] || 0) + 3; S.garden[k] = {}; S.harvests = (S.harvests || 0) + 1; postMe(g.kind === 'chili' ? '🌶️ Home-grown chillies. Farmer era.' : '🧅 Home-grown spring onions. Farmer era.', g.kind === 'chili' ? '🌶️ 自己种的辣椒，农场主上线' : '🧅 自己种的葱，农场主上线'); note('event', 'harvested home-grown ' + sd[0].toLowerCase(), '收获了自己种的' + sd[1]); say('Home-grown! Three meals worth, check the stove.', '自己种的！够做三顿，去灶台看看'); }
            else { g.water = Date.now(); g.dry = false; S.mood = clamp(S.mood + 2); say('Watered.', '浇好水了'); }
            tmp.pot = true; closeMenu(); fx(ready ? 'harvest' : 'waterPot', { end: again(M.garden) }); render(); save(); } }); }
    });
    showMenu({ fn: M.garden, icon: '🪴', en: 'Windowsill garden', zh: '窗台小菜园', info: [L('Water once a day; they grow every 12 hours and are ready after four stages.', '每天浇一次水，每 12 小时长一截，长满四个阶段就能收。')], items: items });
  };
  function hamsterNap() { var hr = new Date().getHours(); return hr >= 7 && hr < 19; }
  M.hamster = function () {
    if (hamsterNap() && chance(0.4)) say('Shh. Guyukao sleeps all day and parties all night.', '嘘，谷雨靠白天睡觉，晚上才开始蹦迪');
    showMenu({ fn: M.hamster, icon: '🐹', en: 'Hamster', zh: '仓鼠', info: [L('Care streak: ' + S.hamsterStreak + ' days. Hamsters here never die.', '连续照顾 ' + S.hamsterStreak + ' 天。这里的仓鼠不会死。'), hamsterNap() ? L('Asleep until about 7pm.', '在睡觉，大概晚上七点才醒。') : L('Awake and running laps.', '醒着，在跑圈。')],
      items: [['hamsterFood', '🌻', 'Feed', '喂食'], ['hamsterWater', '💧', 'Fresh water', '换水'], ['hamsterClean', '🧹', 'Clean the cage', '清理笼子']].map(function (a) {
        return { icon: a[1], en: a[2], zh: a[3], sub: [Math.round(S[a[0]]) + '%', Math.round(S[a[0]]) + '%'], bar: S[a[0]], disabled: S[a[0]] >= 99, awake: false, act: function () { hamsterCare(a[0]); closeMenu(); fx({ hamsterFood: 'hFood', hamsterWater: 'hWater', hamsterClean: 'hClean' }[a[0]], { end: again(M.hamster) }); } };
      }) });
  };
  M.hub = function () {
    var items = [], lit = lampLit();
    S.devices.forEach(function (id) {
      var d = DEVICES.find(function (x) { return x[0] === id; }); if (!d || id === 'screen') return;
      if (id === 'light') items.push({ icon: '💡', en: d[1], zh: d[2], sub: lit ? ['On', '开'] : ['Off', '关'], on: lit, awake: false, act: toggleLamp });
      else if (id === 'heater') items.push({ icon: '🔥', en: d[1], zh: d[2], sub: S.heater ? ['On', '开'] : ['Off', '关'], on: S.heater, awake: false, act: toggleHeater });
      else if (id === 'plug') items.push({ icon: '🔌', en: d[1], zh: d[2], sub: S.plugOn ? ['On', '开'] : ['Off', '关'], on: S.plugOn, awake: false, act: togglePlug });
      else if (id === 'echo') items.push({ icon: '🔊', en: 'Play music', zh: '放音乐', sub: ['Echo Dot', 'Echo Dot'], close: true, act: echoPlay });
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
      return { canvas: avatar(i), en: OUTFITS[i].en, zh: OUTFITS[i].zh, sub: perk(i) || (S.outfit === i ? ['Wearing', '穿着中'] : ['Wear', '换上']), on: S.outfit === i, close: true, awake: false, act: function () { wear(i); } };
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
    var items = COLLECT.filter(function (c) { return S.collections.includes(c[0]) && !GEAR_BY[c[0]]; }).map(function (c) {
      return { icon: GADGET_ICON[c[0]] || '📦', en: c[1], zh: c[2], sub: gadgetLine(c[0]), close: true, act: function () { useGadget(c[0]); } };
    });
    items.unshift({ icon: '📷', en: 'Display cabinet', zh: '陈列柜', sub: [gearCount() + '/' + GEAR.length + ' · cameras, speakers', gearCount() + '/' + GEAR.length + ' · 相机、音响'], awake: false, act: function () { M.cabinet(M.gadgets); } });
    items.unshift({ icon: '🐍', en: 'Snake on the Game Boy', zh: 'Game Boy 贪吃蛇', sub: [S.collections.includes('gameboy') ? 'Best ' + S.snakeBest : 'Borrowed from Ben · best ' + S.snakeBest, S.collections.includes('gameboy') ? '最高 ' + S.snakeBest : '找本借的 · 最高 ' + S.snakeBest], awake: true, act: function () { miniOpen('snake'); } });
    items.push(goShop());
    showMenu({ fn: M.gadgets, icon: '🎧', en: 'My shelf · ' + S.collections.length + '/' + COLLECT.length, zh: '我的收藏 · ' + S.collections.length + '/' + COLLECT.length, items: items,
      info: S.collections.length ? [] : [L('Nothing yet. The gadget counter in the shop gets new stock every day.', '还没有收藏。商店的电子产品柜台每天上新。')] });
  };
  M.cabinet = function (back) {
    var self = function () { M.cabinet(back); };
    showMenu({ fn: self, back: back, icon: '🗄️', en: 'Display cabinet · ' + gearCount() + '/' + GEAR.length, zh: '陈列柜 · ' + gearCount() + '/' + GEAR.length, cols: 3, info: [L('His real devices, from the Devices page. Buy them at the second-hand camera & audio shop, eBay or the gadget counter.', '都是「设备」那篇文章里的真家伙。二手影音店、eBay 和电子产品柜台都能买到。')],
      items: Object.keys(GEAR_GROUPS).map(function (k) { var g = GEAR_GROUPS[k], a = GEAR.filter(function (x) { return x[1] === k; }), n = a.filter(function (x) { return S.collections.includes(x[0]); }).length; return { icon: g[0], en: g[1], zh: g[2], sub: [n + '/' + a.length, n + '/' + a.length], bar: n / a.length * 100, on: n === a.length, awake: false, act: function () { M.gear(k, self); } }; }).concat([{ icon: '🛒', en: 'Camera & audio shop', zh: '二手影音店', awake: false, act: function () { M.store('gear', self); } }]) });
  };
  function gearPic(id) { var c = document.createElement('canvas'); c.width = c.height = 120; var g = c.getContext('2d'); g.setTransform(18, 0, 0, 18, 18, 22); withCtx(g, function () { rr(-1, -1.2, 6.65, 6.65, 1.3, '#fff1d6'); if (id === 'zv1') ctx.translate(-0.6, 0); MINI[id](); }); return c; }
  M.gear = function (k, back) { // one shelf of the cabinet: use what he owns, buy what he does not
    var g = GEAR_GROUPS[k], self = function () { M.gear(k, back); };
    showMenu({ fn: self, back: back, icon: g[0], en: g[1], zh: g[2], cls: 'list', items: GEAR.filter(function (x) { return x[1] === k; }).map(function (x) {
      var it = ITEMS.find(function (i) { return i.shop === 'gear' && i.id === x[0]; }), have = owns(it), wait = pending(it), price = priceOf('gear', it.price), f = gadgetLine(x[0]);
      return { canvas: gearPic(x[0]), en: x[2], zh: x[3], on: have, dim: !have, disabled: wait, sub: have ? f : wait ? ['On the way', '在路上'] : [price + ' 🪙 · ' + f[0], price + ' 🪙 · ' + f[1]], close: have, act: function () { if (have) useGadget(x[0]); else buy(it, price); } };
    }) });
  };
  M.car = function () {
    var items = [playTile('drive'),
      { icon: '📻', en: 'Car radio', zh: '车载电台', sub: ['Tune in · his favourite songs', '听听电台 · 都是他爱听的'], awake: false, act: function () { var sg = song(); nowPlaying(sg, true); S.mood = clamp(S.mood + 3); if (S.car === 'audi') say('Now that is some bass. ♪ ' + sg[2], '这低音还行 ♪ ' + sg[2]); else say("Where's the bass? ♪ " + sg[2], '这低音怎么一点劲儿都没有 ♪ ' + sg[2]); } },
      { icon: '🛞', en: 'Tyre pressure', zh: '检查胎压', sub: [Math.round(S.tyres) + '%', Math.round(S.tyres) + '%'], bar: S.tyres, act: function () { if (S.tyres < 85) { say('Is the tyre pressure a bit low?', '这胎压是不是有点低'); S.tyres = 100; toast('🛞 Pumped up', '🛞 打好气了'); } else say('Pressure looks fine.', '胎压正常。'); } },
      { icon: '🛞', en: 'New tyres', zh: '换轮胎', sub: [Math.round(S.tyreKm) + ' km on these', '这套跑了 ' + Math.round(S.tyreKm) + ' 公里'], awake: false, act: function () { M.tyres(); } },
      { icon: '⚖️', en: 'Appeal a ticket', zh: '申诉罚单', sub: [S.tickets + ' ticket' + (S.tickets === 1 ? '' : 's') + ' · POPLA', S.tickets + ' 张罚单 · POPLA'], disabled: !S.tickets, act: appeal }];
    items.push({ icon: '🔑', en: 'Rev the engine', zh: '轰一脚油门', sub: S.car === 'audi' ? ['Vroom', '听声浪'] : ['It is a hybrid', '混动，没声'], disabled: S.scene !== 'garage', close: true, act: function () { fx('rev'); } });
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
    var c = document.createElement('canvas'), g = hiDPI(c, 48, 30, 6), cur = decorOf(room); w = w === undefined ? cur.w : w; f = f === undefined ? cur.f : f;
    withCtx(g, function () {
      rect(0, 0, 48, 22, soft2(w ? w.c : '#d8d4c8', 0.05)); if (w) wallPat(w, 0, 0, 48, 20.4); rect(0, 20.2, 48, 1.8, soft2(w ? w.base : '#bcb6a8', 0.1)); rect(0, 20.2, 48, 0.2, '#ffffff77');
      rect(0, 22, 48, 8, soft2(f ? f.c : '#b39e78', 0.06)); if (f) floorPat(f, 0, 22, 48, 8); rect(0, 22, 48, 1.2, ['#00000033', '#00000000']); al(0.16, function () { po([[8, 0], [18, 0], [8, 22], [-2, 22]], '#fff'); });
    });
    return c;
  }
  var RENO_LINES = [['Looks like a new flat.', '跟换了个新家一样'], ['Not bad. My taste is good.', '还行，我品味不错'], ['The landlord had better not see this.', '可别让房东看见']];
  M.renovate = function (back) {
    var self = function () { M.renovate(back); };
    showMenu({ fn: self, back: back, icon: '🏠', en: 'Renovate', zh: '装修', cls: 'list', info: [L('Pick a room. Anything you have bought you can switch back to for free.', '选一个房间。买过的样式可以随时免费换回来。')],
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
          var was = decorOf(room); d[kind] = o ? o.id : ''; if (on) return self(); if (!S.asleep && !S.job) { goRoom(room); jx = 20; camSnap = true; fx('reno', { cam: 48, x: 2, kind: kind, id: o ? o.id : 'plain', c: o ? o.c : '#fff', from: was }); var ln = pick(RENO_LINES); say(ln[0], ln[1]); }
          render(); save();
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
    var frac = early ? Math.min(1, (t - S.job.t0) / (S.job.until - S.job.t0)) : 1, pay = Math.round(j.pay * frac * (early ? 0.5 : 1) * (S.outfit === 5 ? 1.2 : 1));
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
    showMenu({ fn: self, back: back, icon: '💼', en: 'Part-time jobs', zh: '兼职', cls: 'list', info: [cur ? L('At work: ' + cur.en + ' · ' + jobLeft() + ' min left', '上班中：' + cur.zh + ' · 还剩 ' + jobLeft() + ' 分钟') : L('Shifts run in real time, even with the page closed. Coins land when the shift ends.', '按真实时间上班，关掉页面也照样上。下班就到账。')], items: items });
  };
  // a passer-by: little person of the given colours
  function person(x, y, hair, shirt, pants, back) { // a passer-by, 6 wide and 15 tall
    drop(x + 3, y + 15, 3.2);
    at(x, y, function () {
      rr(1.2, 10, 1.7, 4.7, 0.5, soft2(pants)); rr(3.1, 10, 1.7, 4.7, 0.5, soft2(pants)); rr(0.8, 14.2, 2.2, 0.9, 0.4, '#23252b'); rr(3.1, 14.2, 2.2, 0.9, 0.4, '#23252b');
      rr(-0.2, 5.4, 1.5, 5.2, 0.7, soft2(shirt)); rr(4.7, 5.4, 1.5, 5.2, 0.7, soft2(shirt)); el(0.55, 10.6, 0.6, 0.6, SKIN); el(5.45, 10.6, 0.6, 0.6, SKIN); pa('M1.4 5.1H4.6C5.4 5.2 5.6 6 5.5 7L5.2 11H0.8L0.5 7C0.4 6 0.6 5.2 1.4 5.1Z', soft2(shirt, 0.12), null, 0, 5, 11);
      rr(2.4, 4.2, 1.2, 1.4, 0.4, SKIN2); el(3, 2.7, 1.95, 2.2, back ? hair : ['#f7d3b3', '#efbf9a']); pa('M0.9 2.8C0.5 -0.6 5.5 -0.6 5.1 2.8C4.6 1.5 3.9 1.4 3 1.4C2.1 1.4 1.4 1.5 0.9 2.8Z', hair); if (back) return;
      el(2.2, 3, 0.2, 0.26, '#2a1d16'); el(3.8, 3, 0.2, 0.26, '#2a1d16'); pa('M2.4 3.9C2.8 4.2 3.2 4.2 3.6 3.9', null, '#a85a4c', 0.18);
    });
  }
  function jobScene(t) {
    var j = jobOf(), frame = Math.floor(t / 125), p = (t % 6000) / 6000, x = 40, y = FLOOR - SH + 1, i, k;
    var o = { mouth: 'flat', glint: frame % 40 < 2, blink: frame % 32 === 0 };
    var id = j ? j.id : 'ice';
    if (id === 'ice') {
      floorWall('#fdeaf0', '#f3c6d6', '#ead7c5', '#cdb69f'); floorPat({ pat: 'check' }, 0, FLOOR, W, H - FLOOR); al(0.55, function () { rect(0, FLOOR, W, 10, '#ffd9e6'); });
      rr(6, 6, 30, 15, 0.8, ['#4a372f', '#2c1f1a'], '#a9794d', 0.6); txt('GELATO', 21, 8.4, 2, '#ffd9a8', 'center', 800); for (i = 0; i < 4; i++) { var ic = ['#ff9fc0', '#ffd27a', '#c9f0c0', '#c7dcff'][i]; po([[9.2 + i * 6.8, 14], [13 + i * 6.8, 14], [11.1 + i * 6.8, 19.4]], ['#e8b878', '#c48f4e']); el(11.1 + i * 6.8, 13, 2.1, 1.9, [shade(ic, 0.25), shade(ic, -0.08)]); el(10.5 + i * 6.8, 12.3, 0.5, 0.35, '#ffffff99'); }
      drop(74, 62, 17); rr(58, 22, 32, 39.6, 1.2, ['#eef1f4', '#b3bac3']); rr(58, 22, 32, 3.2, 1.2, ['#c3cad2', '#8d95a0']); rr(61, 29, 13, 15, 0.6, '#1f2127'); el(63.6, 43, 0.8, 0.8, '#8d95a0');
      [['#e0453a', 63.4], ['#57c7ff', 66.6], ['#ffd23f', 69.8]].forEach(function (w, n) { pa('M' + w[1] + ' 30C' + (w[1] + 1.4) + ' 34 ' + (w[1] - 1) + ' 37 ' + (w[1] + 0.4) + ' ' + (40 + n), null, w[0], 0.8); }); rr(76, 28, 11, 17, 0.6, ['#ffffff', '#d5dae0'], '#a9b1bb', 0.2); for (i = 0; i < 5; i++) rr(78, 38 + i * 1.2, 7, 0.5, 0.2, '#9aa3ad'); txt('ICE', 81.5, 32.6, 3.4, '#4fa8e0', 'center', 900);
      rr(62, 48, 24, 11, 0.8, ['#e6f6ff', '#a9d3ea'], '#ffffff', 0.4);
      var fixed = p > 0.62, lc = fixed ? '#4ef08a' : (frame % 4 < 2 ? '#ff5a4a' : '#5a1f1f'); glow(86.4, 25.6, 2, lc, 0.6); el(86.4, 25.4, 0.6, 0.6, lc);
      ctx.save(); ctx.beginPath(); ctx.rect(62.4, 48.4, 23.2, 10.2); ctx.clip(); for (i = 0; i < 8; i++) at(64.6 + i * 2.8, 57.4 - (i % 2) * 1.2, function () { rr(-1.4, -1.4, 2.8, 2.8, 0.5, ['#ffffff', '#cfeafa'], '#a9d3ea', 0.12); }, 1, i * 0.7); if (fixed) for (k = 0; k < 6; k++) at(64.6 + k * 4, 47 + (t / 110 + k * 3.1) % 12, function () { rr(-1.3, -1.3, 2.6, 2.6, 0.5, ['#ffffff', '#d5eefb'], '#a9d3ea', 0.12); }, 1, t / 300 + k); ctx.restore();
      if (!fixed) { for (i = 0; i < 6; i++) { var q = (t / 420 + i / 6) % 1, an = i * 1.05 + 0.4; al(1 - q, function () { ln([67 + Math.cos(an) * q * 4, 37 + Math.sin(an) * q * 4, 67 + Math.cos(an) * (q * 4 + 1.2), 37 + Math.sin(an) * (q * 4 + 1.2)], '#ffd94a', 0.35); }); } glow(67, 37, 4, '#fff3b0', 0.5); } else o.mouth = 'happy';
      o.pose = [[2.6, 20], [15.6, 18.6]]; drawJelly(x, y, o); at(x + 16, y + 19.4, function () { rr(-0.4, -0.6, 7, 1.2, 0.5, ['#c3cad2', '#7d8691']); pa('M6 -1.9L7.4 -0.7V0.7L6 1.9H8.4C9.6 1 9.6 -1 8.4 -1.9Z', ['#c3cad2', '#7d8691'], null, 0, -2, 2); }, 1, fixed ? -0.3 : -0.5 + Math.sin(t / 110) * 0.18);
    } else if (id === 'port') {
      rect(0, 0, W, FLOOR, ['#7fbbe6', '#dcebf5']); for (i = 0; i < 3; i++) el(18 + i * 30, 10 + (i % 2) * 6, 6, 1.4, '#ffffffaa'); rect(0, 28, W, 13, ['#4b84ad', '#2f5d82']); for (i = 0; i < 12; i++) rr((i * 9.3 + t / 500) % W, 30 + (i * 3.1) % 9, 4, 0.3, 0.15, '#ffffff77');
      pa('M60 28L62.6 33H90L94 27H84V24H76V27Z', ['#c9483c', '#7d231c'], null, 0, 24, 33); rr(77, 20, 7, 5, 0.3, '#f4f6f8'); for (i = 0; i < 3; i++) rr(64 + i * 4, 23.6, 3.6, 3.6, 0.2, soft2(['#3f86d0', '#e8b02a', '#3f9b4b'][i]));
      rect(0, 40, W, 23, ['#b3b7bf', '#8b8f98']); rect(0, 40, W, 0.6, '#d5d8dd'); rect(0, FLOOR, W, H - FLOOR, ['#767a83', '#5b5f67']); for (i = 0; i < 9; i++) rr(i * 11.4 + 1, 66, 6.4, 0.8, 0.2, '#f4cf3a');
      [[2, 16, '#e8a83a'], [16.2, 18, '#4aa659'], [2, 23, '#d2513f'], [16.2, 24, '#3a7fb5']].forEach(function (c) { rr(c[0], c[1], 14, 7, 0.3, soft2(c[2], 0.12)); for (k = 0; k < 9; k++) ln([c[0] + 1.4 + k * 1.4, c[1] + 0.8, c[0] + 1.4 + k * 1.4, c[1] + 6.2], shade(c[2], -0.24), 0.24); }); rect(2, 30, 28.4, 10, ['#8b8f98', '#7a7e87']);
      rr(33.6, 4, 2.6, 36.4, 0.3, ['#ffc24a', '#d98f1f', 1]); for (i = 0; i < 8; i++) ln([33.8, 8 + i * 4, 36, 12 + i * 4], '#a96a12', 0.24); rr(26, 3.6, 36, 2.2, 0.3, ['#ffc24a', '#d98f1f']); for (i = 0; i < 11; i++) ln([27 + i * 3, 5.6, 28.5 + i * 3, 3.8, 30 + i * 3, 5.6], '#a96a12', 0.18); rr(32, 6, 5.6, 4, 0.4, '#f4f6f8'); rr(33, 6.8, 3.6, 2, 0.2, '#5f86a5'); var cy = 14 + 6 * Math.sin(t / 900); ln([50.4, 5.6, 50.4, cy], '#33363f', 0.24); ln([54.6, 5.6, 54.6, cy], '#33363f', 0.24); rr(48, cy, 9, 5, 0.3, soft2('#d2513f', 0.12)); for (k = 0; k < 6; k++) ln([49.2 + k * 1.35, cy + 0.6, 49.2 + k * 1.35, cy + 4.4], '#a5382a', 0.22);
      hatch(58, 46, '#e9ebee'); if (p > 0.9) glow(92.5, 54.4, 7, '#fff3b0', 0.5 + 0.5 * Math.sin(t / 70));
      rr(41.8, 46, 2.2, 15.4, 0.4, ['#8a9099', '#4a4e57']); rr(38, 60.6, 10, 1.4, 0.5, '#4a4e57'); rr(36, 38, 14.4, 9, 0.8, ['#4b4f59', '#23252b']); rr(37, 39, 12.4, 7, 0.4, ['#0f3a32', '#081e1a']); txt('EV TEST', 43.2, 40.6, 1.6, '#7fd8ff', 'center', 700); rr(38, 43.6, 10.4, 1.2, 0.6, '#1f5a4d'); rr(38, 43.6, Math.max(1.2, 10.4 * p), 1.2, 0.6, '#4ef0b0'); txt(Math.round(p * 100) + '%', 43.2, 42.3, 1.5, '#4ef0b0'); pa('M50.4 44C55 44 53 53 60 53', null, '#23252b', 0.6);
      o.mouth = p > 0.9 ? 'happy' : 'flat'; drawJelly(16, y, o);
    } else if (id === 'airport') {
      rect(0, 0, W, FLOOR, ['#7fc0ee', '#dff0fa']); for (i = 0; i < 3; i++) { var clx = (20 + i * 34 + t / 1500) % (W + 16) - 8; el(clx, 7 + i * 3, 6, 1.5, '#ffffffcc'); el(clx - 1.6, 6 + i * 3, 2.6, 1.7, '#ffffffcc'); }
      rr(0, 22, 58, 40, 0.4, ['#eef1f4', '#bcc4cd']); pa('M-1 22C16 18.6 44 18.6 59.4 22V23.6H-1Z', ['#aab3bf', '#828c99'], null, 0, 19, 24); for (i = 0; i < 7; i++) { rr(2 + i * 8, 28, 6.6, 18, 0.3, ['#a9d7f2', '#5f9bc8']); po([[4 + i * 8, 28], [6 + i * 8, 28], [3.4 + i * 8, 46], [2 + i * 8, 46], [2 + i * 8, 42]], '#ffffff3a'); } rr(22, 49, 12, 13, 0.3, ['#8fc4e4', '#5f94b8']); ln([28, 49, 28, 62], '#e4ebf0', 0.4);
      rr(4, 15, 42, 7, 0.7, ['#3f72cc', '#234a94']); txt('ARRIVALS', 27, 18.7, 3.4, '#ffd94a', 'center', 800); txt('✈', 9.6, 18.7, 4, '#ffd94a');
      var plx = ((t / 45) % (W + 40)) - 20, ply = 14 - plx / 12; at(plx, ply, function () { pa('M-1 -4L1.4 0H11C13.4 0 14.8 1 14.8 1.6C14.8 2.4 13 2.8 11 2.8H0.6C-0.8 2.8 -1.6 1.8 -1.8 0.4L-2.6 -4Z', ['#ffffff', '#cdd4dc'], null, 0, -4, 3); pa('M-2.6 -4H-1L1.4 0H-1.8Z', '#d02a3c'); pa('M6 1.8L2.4 5.6H4.2L9 1.8Z', '#aab3bf'); for (i = 0; i < 6; i++) el(4 + i * 1.3, 1, 0.28, 0.28, '#4f7fa5'); }, 1, -0.08);
      rect(0, FLOOR, W, H - FLOOR, ['#8d929c', '#62666f']); rect(0, FLOOR, W, 0.6, '#d5d8dd'); for (i = 0; i < 9; i++) rr(i * 11.4 + 1, 67, 6.4, 0.7, 0.2, '#f7e9b4');
      jazz(58, 46, S.carClean < 50);
      var walk = Math.min(1, p / 0.7), pxw = walk * 24; if (p < 0.8) { person(pxw, 47 - (walk < 1 ? Math.abs(Math.sin(t / 130)) * 0.5 : 0), '#4a3322', '#d2513f', '#33415c'); at(pxw - 4.4, 53, function () { rr(1, -3, 1.6, 3, 0.3, null, '#8a9099', 0.3); rr(0, 0, 3.8, 6.6, 0.6, ['#5f6b80', '#363f50']); ln([1.2, 0.8, 1.2, 5.8], '#2a3140', 0.2); ln([2.6, 0.8, 2.6, 5.8], '#2a3140', 0.2); el(0.8, 7.2, 0.5, 0.5, '#17181d'); el(3, 7.2, 0.5, 0.5, '#17181d'); }); }
      o.mouth = p >= 0.7 ? 'happy' : 'flat'; o.pose = [[2.6, 20], [15.6, 19]]; drawJelly(34, y, o); rr(49.4, y - 2, 0.9, 23, 0.4, soft2('#b58a5c')); rr(41.8, y - 9.6, 16, 8.4, 0.6, ['#ffffff', '#e6e8ec'], '#aeb5bf', 0.2); txt('WELCOME', 49.8, y - 6.8, 2.4, '#2f4a7a', 'center', 800); txt('to Bristol', 49.8, y - 3.7, 2, '#d2513f', 'center', 600);
    } else if (id === 'milktea') {
      floorWall('#fff4df', '#f3dcb0', '#d9c3a5', '#c2a986'); boards('#d9b98f');
      rr(8, 6, 38, 15, 0.8, ['#3f6b55', '#274536'], '#a9794d', 0.7); txt('BUBBLE TEA', 27, 8.3, 2, '#fff3d0', 'center', 800); for (i = 0; i < 4; i++) { var mc = ['#d9ab7c', '#f2a3c0', '#9fd58a', '#7a5230'][i]; at(11.2 + i * 9, 10.6, function () { ln([3.6, 0.6, 4.4, -1.2], '#ff7fae', 0.4); pa('M0.2 0.4H5L4.4 7.4H0.8Z', '#ffffffcc'); pa('M0.45 2.8H4.8L4.4 7.2H0.8Z', soft2(mc, 0.12), null, 0, 2.6, 7.2); for (k = 0; k < 4; k++) el(1.3 + k * 0.85, 6.7 - (k % 2) * 0.5, 0.36, 0.36, '#2d1d18'); rr(0, 0, 5.2, 0.8, 0.4, '#fff'); }); }
      plank(54, 12, 36, 1.5, '#a9794d'); for (i = 0; i < 6; i++) { var sc = ['#e0453a', '#ffd23f', '#7fd8ff', '#8ef08e', '#ff9fc0', '#c99a6b'][i]; rr(56 + i * 5.6, 5, 3.4, 7, 0.8, soft2(sc, 0.14)); rr(56.8 + i * 5.6, 3.6, 1.8, 1.6, 0.3, '#fff'); rr(56.4 + i * 5.6, 7.4, 2.6, 2.4, 0.3, '#ffffffaa'); }
      y -= 8; o.mouth = frame % 16 < 8 ? 'happy' : 'flat'; o.pose = [[2.6, 20], [16, 18 + Math.sin(t / 70) * 0.8]]; drawJelly(x, y, o);
      at(x + 17.4, y + 17, function () { rr(-2, -4, 4, 8.4, 0.7, ['#eef1f4', '#8d96a2', 1]); rr(-1.7, -5.8, 3.4, 2.2, 0.8, ['#c3cad2', '#7d8691']); rr(-0.6, -6.6, 1.2, 1, 0.4, '#8d96a2'); rr(-1.4, -3.2, 0.6, 6.6, 0.3, '#ffffffbb'); }, 1, Math.sin(t / 70) * 0.28);
      rect(0, 50, W, 12, ['#fbc6d6', '#e79db6']); for (i = 0; i < 12; i++) rr(i * 8 + 1.2, 52, 5.8, 8, 0.6, ['#fdd7e2', '#f3b3c7']); rr(-1, 47.6, W + 2, 2.8, 0.5, ['#ffffff', '#e6e2e4']); rect(0, 50.3, W, 0.9, '#00000018');
      for (k = 0; k < 3; k++) { var fl = ((t / 125 + k * 5) % 16) / 2; at(62 + k * 10, 39, function () { ln([4.6, 1, 6, -4], '#ff6fae', 0.8); pa('M0 0H7.4L6.5 8.8H0.9Z', '#ffffff99', '#ffffff', 0.2); if (fl > 0.3) { ctx.save(); ctx.beginPath(); ctx.rect(-1, 8.7 - fl, 10, fl); ctx.clip(); pa('M0.2 0H7.2L6.4 8.7H1Z', ['#e7c49c', '#bd8a5c'], null, 0, 0, 8.8); ctx.restore(); } for (i = 0; i < 7; i++) el(1.7 + (i % 4) * 1.3, 8 - Math.floor(i / 4) * 0.9, 0.55, 0.55, ['#4a322a', '#1d120e']); rr(-0.3, -0.6, 8, 1, 0.5, '#ffffffee'); }); }
    } else if (id === 'cq') {
      floorWall('#8f2529', '#5e1719', '#4a3a32', '#3a2c26'); boards('#5e4638'); for (i = 0; i < 6; i++) for (k = 0; k < 3; k++) el(8 + i * 16 + (k % 2) * 8, 28 + k * 9, 2, 2, null, '#e8b64c1c', 0.4);
      for (k = 0; k < 4; k++) at(12.5 + k * 22, 0, function () { glow(0, 8.4, 9, '#ff8a4a', 0.5); ln([0, 0, 0, 5], '#2b1512', 0.3); rr(-1.8, 4.6, 3.6, 0.9, 0.3, '#e8b64c'); el(0, 8.4, 4.3, 3.3, ['#ff5a44', '#b8161a']); el(0, 8.4, 2.2, 3.3, null, '#ffb06a66', 0.2); rr(-1.8, 11.3, 3.6, 0.9, 0.3, '#e8b64c'); for (i = -1; i < 2; i++) ln([i * 0.7, 12, i * 0.7, 14.6], '#ffd23f', 0.24); }, 1, Math.sin(t / 1200 + k) * 0.05);
      rr(28, 17, 40, 7.4, 0.6, ['#3a2020', '#1f0f0f'], '#e8b64c', 0.4); txt('重庆火锅', 48, 20.9, 4.6, '#ffce6a', 'center', 800);
      [[4, 2], [66, 1]].forEach(function (tb) { var tx0 = tb[0]; [tx0 + 2, tx0 + 24].forEach(function (q) { rr(q - 2.4, 50.6, 4.8, 1.2, 0.4, soft2('#a85a3c')); rr(q - 1.8, 51.6, 0.8, 10.4, 0.2, '#5a3526'); rr(q + 1, 51.6, 0.8, 10.4, 0.2, '#5a3526'); }); person(tx0 - 1, 37, '#222226', tb[1] === 2 ? '#5f86ba' : '#3f9b4b', '#2f3440'); person(tx0 + 21, 37, '#6b4423', '#d2a93f', '#2f3440'); drop(tx0 + 13, 62, 13); [3, 21].forEach(function (q) { rr(tx0 + q, 50, 2, 12, 0.3, '#4a3322'); }); box(tx0, 48, 26, 2.8, '#8a5f3c', 0.5);
        pa('M' + (tx0 + 6.6) + ' 44H' + (tx0 + 19.4) + 'L' + (tx0 + 18.4) + ' 48H' + (tx0 + 7.6) + 'Z', ['#e2e6ea', '#8d95a0'], null, 0, 44, 48); el(tx0 + 13, 44, 6.4, 1, ['#e8402a', '#a81c12']); for (i = 0; i < 6; i++) el(tx0 + 8.6 + i * 1.7, 43.9 + (i % 2) * 0.4, 0.45, 0.25, i % 3 ? '#7a0f0a' : '#ffc53f'); steam(tx0 + 10, 42.6, t, 4, 9); });
      var wx = 30 + 11 + 11 * Math.sin(t / 900); wx = Math.round(wx * 10) / 10; o.mouth = 'happy'; o.gait = { k: 'walk', ph: t / 130 }; o.pose = [[2.6, 20], [16.2, 15.4]]; drawJelly(wx, y - Math.abs(Math.sin(t / 130)) * 0.6, o);
      at(wx + 12, y + 14, function () { el(5, 0.6, 5.6, 0.9, ['#c9d0d8', '#7d8691']); el(3, -0.2, 1.9, 0.7, '#fff'); el(3, -0.5, 1.4, 0.5, '#e8b28f'); el(7.4, -0.2, 1.9, 0.7, '#fff'); el(7.4, -0.5, 1.4, 0.5, '#d23b1f'); });
    } else if (id === 'clean') {
      floorWall('#ecf1f5', '#cfd8df', '#dccfb8', '#bfae93'); boards('#d9c39f'); windowAt(6, 6, 22, 16, t);
      rr(36.4, 8.6, 14, 10, 0.4, '#0000001c'); rr(36, 8, 14, 10, 0.4, ['#ffffff', '#e4e7ea']); rect(37.6, 9.6, 10.8, 6.8, ['#bfe6f5', '#eaf6e0']); pa('M37.6 16.4V14C40 11.6 42 13.6 44 12.6C46 11.6 47.4 13 48.4 13.4V16.4Z', '#7cc06a');
      drop(76, 62, 17); [61.4, 88.6].forEach(function (q) { rr(q, 57, 1.8, 5, 0.4, '#4a3a32'); }); rr(60, 38, 32, 14, 2.2, ['#9fb4d6', '#7189b0']); ln([76, 39.4, 76, 48], '#617aa3', 0.24); rr(61.6, 46.6, 14.2, 6, 1.4, ['#aabfdf', '#8198bd']); rr(76.2, 46.6, 14.2, 6, 1.4, ['#aabfdf', '#8198bd']); rr(58.6, 44, 4.4, 14, 1.8, ['#93aace', '#647da6']); rr(89, 44, 4.4, 14, 1.8, ['#93aace', '#647da6']); rr(61, 52, 30, 6, 0.8, ['#8199c0', '#647da6']); at(66, 45, function () { rr(-3, -3, 6, 6, 1.2, ['#ffd9a0', '#eba95c']); }, 1, 0.3);
      drop(10, 62, 4.8); pa('M6.4 51C6.4 46.6 13.6 46.6 13.6 51', null, '#a9b1bb', 0.3); pa('M6 52H14L13.2 61.2C13.1 61.8 12.8 62 12.3 62H7.7C7.2 62 6.9 61.8 6.8 61.2Z', ['#4fa3dc', '#23689e'], null, 0, 52, 62); el(10, 52, 4.1, 0.9, '#dff3fc'); [[8, 51.4], [10, 50.9], [12, 51.4]].forEach(function (q) { el(q[0], q[1], 1.1, 0.9, '#ffffffee'); });
      for (k = 0; k < 6; k++) if (p < (k + 1) / 7) { el(20 + k * 12, 65 + (k % 2) * 3, 2.4, 0.7, '#8a7a5a99'); el(21.4 + k * 12, 64.6 + (k % 2) * 3, 0.8, 0.3, '#6f6146aa'); }
      var mx = 20 + 18 * (0.5 + 0.5 * Math.sin(t / 700)); o.mouth = p > 0.85 ? 'happy' : 'flat'; o.pose = [[11.4, 17.4], [15.8, 19.2]]; drawJelly(mx, y, o);
      var mr = Math.cos(t / 700) * 0.12; at(mx + 16.4, y + 26, function () { rr(-0.4, -20, 0.8, 19, 0.4, ['#cf9a66', '#a8774d', 1]); rr(-2.2, -1.6, 4.4, 1, 0.4, '#4fa3dc'); for (i = 0; i < 7; i++) pa('M' + (-1.8 + i * 0.6) + ' -0.8Q' + (-2.6 + i * 0.86) + ' 0.6 ' + (-3 + i) + ' 1.6', null, i % 2 ? '#ffffff' : '#dfe4ea', 0.75); }, 1, mr);
      for (i = 0; i < 2; i++) at(mx + 23 + i * 5, 57 - i * 5, function () { icon('spark', -2.5, -2.5); }, 0.7 * Math.abs(Math.sin(t / 260 + i * 1.5)) + 0.05);
    } else {
      floorWall('#e9edf0', '#cfd5da', '#b3bbc4', '#8f98a2'); boards('#b7aa9a');
      rr(4.5, 5.6, 52, 26, 0.6, '#0000001f'); rr(4, 5, 52, 26, 0.6, ['#c3c9d1', '#969eaa']); rr(5, 6, 50, 24, 0.3, ['#ffffff', '#eef1f5']); txt('Reinforcement learning', 8, 9.4, 2.5, '#2f5fb3', 'left', 700); txt('Q(s,a) ← r + γ max Q(s′,a′)', 8, 13.2, 2.1, '#33363f', 'left', 600); txt('deadline: Friday!', 8, 16.6, 2, '#e0453a', 'left', 700); rr(8, 20, 7, 4, 0.6, null, '#2f5fb3', 0.3); txt('agent', 11.5, 22.1, 1.7, '#2f5fb3'); rr(20, 20, 7, 4, 0.6, null, '#3f9b4b', 0.3); txt('env', 23.5, 22.1, 1.7, '#3f9b4b'); ln([15.4, 21.2, 19.6, 21.2], '#33363f', 0.24); ln([18.8, 20.7, 19.6, 21.2, 18.8, 21.7], '#33363f', 0.24); ln([19.6, 23, 15.4, 23], '#33363f', 0.24); ln([16.2, 22.5, 15.4, 23, 16.2, 23.5], '#33363f', 0.24);
      ln([32, 18, 32, 27, 53, 27], '#6a717c', 0.28); ctx.beginPath(); for (i = 0; i <= 40; i++) ctx.lineTo(32.6 + i * 0.5, 26 - 7 * (1 - Math.exp(-i / 11)) - Math.sin(i * 1.7) * 0.5); done(null, '#3f9b4b', 0.38); txt('reward', 49, 16.8, 1.7, '#3f9b4b');
      o.mouth = frame % 24 < 12 ? 'happy' : 'flat'; ln([60.4, y + 12.6 + Math.sin(t / 400), 55.4, y + 8 + Math.sin(t / 400) * 2], '#4a4e57', 0.35); o.pose = [[-3, 12.8 + Math.sin(t / 400)], [15.4, 20]]; drawJelly(64, y, o);
      var hairs = ['#222226', '#6b4423', '#c9a342', '#222226', '#8a4030', '#3a2b22'], shirts = ['#5f86ba', '#d2513f', '#3f9b4b', '#8a78ba', '#e0a33a', '#3a4152'];
      var asker = Math.floor(t / 1500) % 6, bulb = Math.floor(t / 750) % 2;
      for (k = 0; k < 6; k++) at(6 + k * 10, 62, function () { if (k === asker) { ln([3, -1, 4.2, -7], shirts[k], 1.5); el(4.3, -7.6, 0.8, 0.8, SKIN); } pa('M-4.2 2.6C-4.2 -0.6 -2.6 -1.9 0 -1.9C2.6 -1.9 4.2 -0.6 4.2 2.6Z', soft2(shirts[k], 0.12), null, 0, -2, 2.6); el(-2.6, -4.8, 0.5, 0.8, SKIN2); el(2.6, -4.8, 0.5, 0.8, SKIN2); el(0, -5, 2.7, 3, [shade(hairs[k], 0.18), hairs[k]]); });
      rr(1, 64.2, 62, 1.9, 0.5, soft2('#c49a6c')); for (k = 0; k < 6; k++) { rr(3.4 + k * 10, 62.4, 5, 2.4, 0.3, ['#dfe3e8', '#a9b1bb']); }
      at(6 + asker * 10 + 0.5, 49.6, function () { if (bulb) { glow(0, -0.6, 5, '#ffe27a', 0.8); el(0, -0.9, 1.9, 1.9, ['#fff3b0', '#ffc93a']); rr(-0.8, 0.8, 1.6, 1.4, 0.4, '#9aa3ad'); } else { el(0, 0, 2.5, 2.3, '#ffffff', '#d5dae0', 0.16); po([[-0.8, 2], [0.8, 2], [0, 3.4]], '#ffffff'); txt('?', 0, 0.1, 3.6, '#e0453a', 'center', 900); } });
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
      return { canvas: avatar(s.id), en: s.en, zh: s.zh, sub: owned ? (S.outfit === s.id ? ['Wearing', '穿着中'] : ['Owned · wear', '已拥有 · 换上']) : [s.price + ' 🪙 · ' + (perk(s.id) || ['', ''])[0], s.price + ' 🪙 · ' + (perk(s.id) || ['', ''])[1]],
        on: S.outfit === s.id, dim: !owned, disabled: !owned && S.coins < s.price, awake: false,
        act: function () { if (!S.owned.includes(s.id)) { if (S.coins < s.price) return; spend(s.price); S.owned.push(s.id); toast('-' + s.price + ' 🪙', '-' + s.price + ' 🪙'); } wear(s.id, M.rack); } };
    }) });
  };
  M.devices = function () {
    showMenu({ fn: M.devices, icon: '💡', en: 'Smart home', zh: '智能家居', info: [L('They get installed in the living room, the HA server in the workshop. The ESP32 display is the control panel.', '买了会装在客厅，HA 服务器装在工作间。ESP32 小屏幕是控制面板。')],
      items: DEVICES.map(function (d) {
        var owned = S.devices.includes(d[0]);
        return { icon: DEV_ICON[d[0]], en: d[1], zh: d[2], sub: owned ? ['Installed', '已安装'] : [d[3] + ' 🪙', d[3] + ' 🪙'], on: owned, disabled: owned || S.coins < d[3], awake: false,
          act: function () { if (!S.devices.includes(d[0]) && S.coins >= d[3]) { spend(d[3]); S.devices.push(d[0]); toast('Installed: ' + d[1], '装好了：' + d[2]); if (d[0] === 'screen') say('Bought it. No idea what for yet.', '买是买了，还没想好干啥'); if (d[0] === 'ha') say('My Home Assistant must stay alive.', '我的HA可不能死机'); showBuy('', { icon: DEV_ICON[d[0]] }, M.devices); } } };
      }) });
  };
  M.furniture = function () {
    showMenu({ fn: M.furniture, icon: '🛋️', en: 'Furniture', zh: '家具', items: SHOP.filter(function (s) { return s.kind === 'furniture'; }).map(function (s) {
      var owned = S.furniture.includes(s.id);
      return { icon: { shelf: '📚', rug: '🧶', hamster: '🐹' }[s.id] || '🛋️', en: s.en, zh: s.zh, sub: owned ? ['In the living room', '已摆进客厅'] : [s.price + ' 🪙', s.price + ' 🪙'], on: owned, disabled: owned || S.coins < s.price, awake: false,
        act: function () { if (!S.furniture.includes(s.id) && S.coins >= s.price) { spend(s.price); S.furniture.push(s.id); if (s.id === 'hamster') say('Guyukao moved into the living room 🐹', '有只谷雨靠搬进客厅啦 🐹'); else toast('Delivered: ' + s.en, '送到了：' + s.zh); showBuy('', { icon: { shelf: '📚', rug: '🧶', hamster: '🐹' }[s.id] }, M.furniture); } } };
    }) });
  };
  M.counter = function () {
    var st = stock().filter(function (id) { return !S.collections.includes(id); });
    showMenu({ fn: M.counter, icon: '🎧', en: "Today's stock", zh: '今日上新', info: st.length ? [L('Bought gadgets go on the shelf in the study.', '买了会放到书房的收藏架上。')] : [L('Sold out for today. Come back tomorrow.', '今天卖完了，明天再来。')],
      items: st.map(function (id) {
        var c = COLLECT.find(function (x) { return x[0] === id; });
        return { icon: GADGET_ICON[id] || '📦', en: c[1], zh: c[2], sub: [c[3] + ' 🪙 · ' + gadgetLine(id)[0], c[3] + ' 🪙 · ' + gadgetLine(id)[1]], disabled: S.coins < c[3], awake: false,
          act: function () { if (S.coins >= c[3] && !S.collections.includes(id)) { spend(c[3]); S.collections.push(id); S.gadgetBuys++; S.mood = clamp(S.mood + 8); note('buy', 'bought ' + c[1] + ' at the gadget counter', '在电子产品柜台买了' + c[2]); var gl = pick([['This will definitely be useful someday.', '这个以后肯定能用上'], ['What am I even going to do with this?', '这玩意儿买回来能干啥呢'], ['Buy it first, figure it out later.', '先买回来再研究']]); say(gl[0], gl[1]); showBuy(id, { icon: GADGET_ICON[id] }, M.counter); } } };
      }) });
  };
  /* ---- menus for the new corners of the rooms */
  function again(menuFn) { var sc = S.scene; return function () { if (menu.hidden && S.scene === sc && !walk && !goal && !reach && !S.asleep && !S.job) menuFn(); }; } // after the animation, back to the shop counter
  function showBuy(k, o, menuFn) { if (S.asleep || S.job) return; closeMenu(); var d = { icon: o && o.icon, end: menuFn ? again(menuFn) : null }; if (FX[k]) fx(k, d); else fx('unbox', d); }
  function flat(en, zh) { return function () { say(en, zh); }; }
  M.pantry = function () {
    var items = foodTiles(['csoy', 'ccake', 'steak']); items.forEach(function (f, k) { var n = S.pantry[['soy', 'cake', 'beef'][k]] || 0; f.sub = [n + ' left', '还剩 ' + n + ' 份']; f.disabled = !n; });
    items.push({ icon: '🏬', en: 'Costco run', zh: '去 Costco 进货', awake: false, act: function () { M.store('costco', M.pantry); } });
    showMenu({ fn: M.pantry, icon: '🥫', en: 'Pantry', zh: '储物架', cols: 2, items: items });
  };
  M.printer = function () {
    var c = FILS[S.filCol];
    showMenu({ fn: M.printer, icon: '🖨️', en: '3D printer', zh: '3D 打印机', cols: 2, info: [L('Filament for ' + S.filament + ' prints · colour: ' + c[1] + ' · ' + (S.nozzle ? 'hardened nozzle: 1 in 20 fails' : 'stock nozzle: 1 in 4 fails'), '耗材还能打 ' + S.filament + ' 次 · 颜色：' + c[2] + ' · ' + (S.nozzle ? '硬化钢喷嘴：20 次坏 1 次' : '原装喷嘴：4 次坏 1 次'))], items: [
      { icon: '🛠️', en: 'Print something', zh: '打印点东西', d: GAMES_BY.print.d, close: true, act: function () { doPlay(GAMES_BY.print); } },
      { icon: '🧵', en: 'Change the spool', zh: '换一卷颜色', sub: ['Next: ' + FILS[(S.filCol + 1) % FILS.length][1], '下一个：' + FILS[(S.filCol + 1) % FILS.length][2]], disabled: !S.filament, close: true, act: function () { fx('filament'); } },
      { icon: '🔩', en: S.nozzle ? 'Polish the nozzle' : 'Hardened nozzle', zh: S.nozzle ? '保养喷嘴' : '硬化钢喷嘴', sub: S.nozzle ? ['Prints fail far less', '几乎不翻车'] : ['Buy at Bambu Lab', '去 Bambu Lab 买'], close: S.nozzle, act: function () { if (S.nozzle) fx('nozzle'); else M.store('bambu', M.printer); } },
      { icon: '🛒', en: 'Bambu Lab', zh: 'Bambu Lab', awake: false, act: function () { M.store('bambu', M.printer); } }] });
  };
  M.carkit = function () {
    var fresh2 = S.freshUntil > Date.now();
    showMenu({ fn: M.carkit, icon: '🧴', en: 'Car kit', zh: '汽车用品架', cols: 2, info: [L('Things from Halfords for the car.', '从 Halfords 买的汽车用品。')], items: [
      { icon: '🛢️', en: 'Oil change', zh: '换机油', sub: [S.oil + ' bottles · service costs 10 🪙', S.oil + ' 瓶 · 保养只要 10 🪙'], disabled: !S.oil, close: true, act: serviceCar },
      { icon: '🌧️', en: 'Test the wipers', zh: '试试雨刷', sub: S.wipers > 0 ? ['Good for ' + S.wipers + ' rainy trips', '还能用 ' + S.wipers + ' 次雨天'] : ['Buy at Halfords', '去 Halfords 买'], disabled: !(S.wipers > 0), close: true, act: function () { fx('wipers'); } },
      { icon: '🍑', en: 'Air freshener', zh: '汽车香薰', sub: fresh2 ? [Math.ceil((S.freshUntil - Date.now()) / DAY) + ' days left', '还能香 ' + Math.ceil((S.freshUntil - Date.now()) / DAY) + ' 天'] : ['Buy at Halfords', '去 Halfords 买'], disabled: !fresh2, close: true, act: function () { fx('fresh'); } },
      { icon: '🛒', en: 'Halfords', zh: 'Halfords', awake: false, act: function () { M.store('halfords', M.carkit); } }] });
  };
  M.drawers = function () {
    showMenu({ fn: M.drawers, icon: '🗄️', en: 'Parts drawers · ' + S.parts, zh: '元件抽屉 · ' + S.parts, cols: 2, items: [
      { icon: '🔌', en: 'Sort the parts', zh: '整理元件', sub: ['Mood +4', '心情 +4'], disabled: !S.parts, close: true, act: function () { fx('parts'); } },
      { icon: '🧧', en: 'Restock on Taobao', zh: '上淘宝进货', awake: false, act: function () { M.store('taobao', M.drawers); } }] });
  };
  function mopFloor() {
    if (!(S.supplies > 0)) return say('Out of cleaning stuff. Costco time.', '清洁用品用完了，得去 Costco');
    if (S.clean >= 98) return say('The floor is shining already.', '地板已经能照镜子了');
    S.supplies--; fx('supplies'); apply({ clean: Math.min(35, Math.ceil(100 - S.clean)), mood: 2 });
  }
  function echoPlay() {
    if (S.scene !== 'home') return doPlay(GAMES_BY.music);
    if (S.sick) return refuse("Feeling off. I'm dying.", '不得劲了，要死了'); if (S.energy < 15) return refuse('Too tired to play', '累了，玩不动'); fx('echo');
  }
  M.map = function (back) {
    showMenu({ fn: function () { M.map(back); }, back: back, icon: '🗺️', en: 'Map', zh: '地图', cols: 3,
      items: ROOMS.map(function (r) { var al = roomAlert(r.id); return { icon: r.icon, en: r.en, zh: r.zh, sub: al ? ['Needs you!', '需要你！'] : r.id === S.scene ? ['You are here', '你在这里'] : null, on: r.id === S.scene, awake: false, act: function () { goRoom(r.id); } }; }) });
  };
  // a photo of the screen: the share sheet on phones that have one, otherwise a PNG download
  function snapPhoto() {
    try {
      draw(performance.now());
      cv.toBlob(function (blob) {
        if (!blob) return;
        var d = new Date(), name = 'pocket-jelly-' + d.getFullYear() + ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2) + '.png';
        var file = window.File ? new File([blob], name, { type: 'image/png' }) : null;
        if (file && navigator.canShare && navigator.canShare({ files: [file] }) && matchMedia('(pointer: coarse)').matches) {
          navigator.share({ files: [file], title: 'Pocket Jelly' }).catch(function () {});
        } else {
          var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
          setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
        }
        sfx('pop'); toast('📸 Snap!', '📸 咔嚓！');
      }, 'image/png');
    } catch (e) { toast("Couldn't take the photo", '拍照失败'); }
  }
  // save codes: the game lives in this browser's storage, so a code is the way to back him up or move him to another phone
  function saveCodeOf() { save(); return 'PJ1:' + btoa(unescape(encodeURIComponent(JSON.stringify(S)))); }
  function readSaveCode(code) {
    try { code = String(code || '').replace(/\s+/g, ''); if (code.indexOf('PJ1:') !== 0) return null; var s = JSON.parse(decodeURIComponent(escape(atob(code.slice(4))))); return s && s.v === 1 && s.born ? s : null; } catch (e) { return null; }
  }
  M.saveCode = function (back) {
    showMenu({ fn: M.saveCode, back: back, icon: '💾', en: 'Save code', zh: '存档码', cols: 2,
      info: [L('He only lives in this browser. Copy the code to back him up, or load it on another phone or computer.', '他只住在这个浏览器里。复制存档码备份一下，或者在别的手机、电脑上读取，就能接着养。')],
      items: [
        { icon: '📋', en: 'Copy save code', zh: '复制存档码', sub: ['Keep it somewhere safe', '找个地方存好'], awake: false, act: function () {
          var code = saveCodeOf(), shown = function () { window.prompt(isZh() ? '复制这段存档码：' : 'Copy this save code:', code); };
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(function () { toast('📋 Save code copied', '📋 存档码已复制'); }, shown); else shown();
        } },
        { icon: '📥', en: 'Load save code', zh: '读取存档码', sub: ['Replaces this one', '会覆盖现在的存档'], awake: false, act: function () {
          var code = window.prompt(isZh() ? '粘贴存档码：' : 'Paste a save code:'); if (code == null) return;
          var s = readSaveCode(code); if (!s) return toast("That code doesn't work", '这个存档码读不出来');
          if (!window.confirm(isZh() ? '读取后现在的存档会被覆盖，确定吗？' : 'This replaces the Jelly you have now. Load it?')) return;
          S = s; save(); location.reload();
        } }] });
  };
  M.help = function (back) {
    showMenu({ fn: function () { M.help(back); }, back: back, icon: '❓', en: 'How to play', zh: '怎么玩', items: [], info: [
      L('Hold ◀ ▶ to walk. Rooms are wider than the screen, and the doors at both ends lead to the next room. A uses the thing beside him, ▲ ▼ picks another. Or just tap things: he walks over by himself.', '按住 ◀ ▶ 走路。房间比屏幕宽，走到两头的门就进下一个房间。A 使用身边的东西，▲ ▼ 换一个。也可以直接点屏幕上的东西，他会自己走过去。'),
      L('B goes back, or pats his head. MAP jumps to any room, MENU has today\'s tasks and achievements.', 'B 返回，或者摸摸头。「地图」直接去任意房间，「菜单」里有每日任务和成就。'),
      L('A yellow ! means something needs you: dirty dishes, an empty stomach, a finished paper…', '黄色的 ! 表示有事要做：脏碗、肚子饿、论文写完了……'),
      L('Kitchen: food and the sink. Study: research (only at night) and papers. Garage: road trips. Shop: spend your coins.', '厨房吃饭洗碗；书房做科研（只在晚上）和投稿；车库自驾游；商店花金币。'),
      L('He has a life of his own: he shops, calls friends, builds things in the workshop and keeps a diary. Check his phone (bedroom, or MENU) to see what he got up to.', '他有自己的生活：会网购、联系朋友、在工作间捣鼓电子项目，每天写日记。看看他的手机（卧室床头或「菜单」）就知道他都干了啥。'),
      L('Everything he buys has its own animation and its own use: gadgets go on the gadget shelf in the study, clothes have perks, car things are on the shelf in the garage.', '买到的每样东西都有自己的动画和用处：电子产品放在书房的收藏架，衣服各有加成，汽车用品在车库的架子上。'),
      L('Keyboard: arrow keys, Z or Enter = A, X or Esc = B. A game controller works too (Start = MENU, Select = MAP).', '键盘：方向键，Z 或回车 = A，X 或 Esc = B。也可以接手柄（Start = 菜单，Select = 地图）。'),
      L('MENU also has Photo (save the screen), Sound (handheld blips, off by default) and Save code: he lives only in this browser, so copy the code to back him up or move him to another device.', '菜单里还有：拍照（保存当前画面）、音效（默认关）和存档码：他只住在这个浏览器里，复制存档码就能备份，或者换设备接着养。')] });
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
    var y = FLOOR - 20 - Math.abs(Math.sin(t / 700 + k * 2)) * 0.5; drop(x + 5.5, FLOOR + 1, 6);
    at(x, y, function () {
      rr(2, 15, 3.1, 5.4, 0.7, soft2(look[2])); rr(5.9, 15, 3.1, 5.4, 0.7, soft2(look[2])); rr(1.4, 19.6, 3.9, 1.4, 0.6, '#f1f2f4'); rr(5.7, 19.6, 3.9, 1.4, 0.6, '#f1f2f4');
      rr(4.4, 7, 2.2, 2, 0.6, SKIN2); pa('M2.4 8.6C0 8.8 -0.8 10 -1 13.6C-1 14.6 1 14.6 1.2 13.8L2 11Z', soft2(look[1]), null, 0, 8, 15); pa('M8.6 8.6C11 8.8 11.8 10 12 13.6C12 14.6 10 14.6 9.8 13.8L9 11Z', soft2(look[1]), null, 0, 8, 15);
      pa('M3 8.4C4.4 8.1 6.6 8.1 8 8.4C9.4 8.7 9.8 9.6 9.7 11L9.4 16H1.6L1.3 11C1.2 9.6 1.6 8.7 3 8.4Z', soft2(look[1], 0.13), null, 0, 8, 16); pa('M4.2 8.3C4.8 9.2 6.2 9.2 6.8 8.3', null, shade(look[1], -0.25), 0.3); if (!ctl) { el(0.1, 14.4, 0.85, 0.8, SKIN); el(10.9, 14.4, 0.85, 0.8, SKIN); }
      el(2, 4.6, 0.6, 0.85, SKIN2); el(9, 4.6, 0.6, 0.85, SKIN2); el(5.5, 4.3, 3.4, 3.8, ['#f7d3b3', '#efbf9a']); pa('M1.7 4.6C1 0.6 3.2 -0.7 5.5 -0.7C7.8 -0.7 10 0.6 9.3 4.6C8.9 3 8.3 2.3 7.4 2.1C5.8 2.5 4.2 2.4 3.4 2C2.6 2.4 2 3.2 1.7 4.6Z', [shade(look[0], 0.16), look[0]], null, 0, -0.7, 4.6);
      var bl = Math.floor(t / 125 + k * 9) % 30 === 0; [4, 7].forEach(function (e) { if (bl) ln([e - 0.4, 4.7, e + 0.4, 4.7], '#2a1d16', 0.24); else { el(e, 4.7, 0.42, 0.52, '#2a1d16'); el(e + 0.13, 4.5, 0.14, 0.14, '#fff'); } ln([e - 0.6, 3.5, e + 0.6, 3.45], shade(look[0], -0.2), 0.24); }); pa('M4.4 6.2C5 6.9 6 6.9 6.6 6.2', null, '#a85a4c', 0.28); el(3.1, 5.7, 0.6, 0.35, '#ff8d7d55'); el(7.9, 5.7, 0.6, 0.35, '#ff8d7d55');
      if (ctl) { at(2.6, 11.6, function () { icon('pad', 0, 0); }, 0.58); el(2.6, 13.4, 0.8, 0.7, SKIN); el(8.4, 13.4, 0.8, 0.7, SKIN); if (Math.floor(t / 150 + k) % 3 === 0) glow(5.5, 12.4, 1.4, '#57c7ff', 0.8); }
    });
  }
  function hotpotOn(x, y, t) { // a split red and clear pot, 14 wide
    pa('M' + x + ' ' + y + 'H' + (x + 13) + 'L' + (x + 12) + ' ' + (y + 4.8) + 'H' + (x + 1) + 'Z', ['#e2e6ea', '#8d95a0'], null, 0, y, y + 5); el(x + 6.5, y, 6.5, 1.2, '#c9d0d8'); pa('M' + (x + 0.6) + ' ' + y + 'A5.9 0.9 0 0 1 ' + (x + 6.5) + ' ' + (y - 0.9) + 'V' + (y + 0.9) + 'A5.9 0.9 0 0 1 ' + (x + 0.6) + ' ' + y + 'Z', '#d8321f'); pa('M' + (x + 12.4) + ' ' + y + 'A5.9 0.9 0 0 0 ' + (x + 6.5) + ' ' + (y - 0.9) + 'V' + (y + 0.9) + 'A5.9 0.9 0 0 0 ' + (x + 12.4) + ' ' + y + 'Z', '#f3e6bd');
    [[2.4, '#ffc53f'], [3.8, '#7a0f0a'], [5, '#e8b28f'], [8, '#5fae54'], [9.6, '#ffffff'], [11, '#e08a3a']].forEach(function (q, i) { el(x + q[0], y + (i % 2 ? 0.25 : -0.2), 0.55, 0.3, q[1]); }); steam(x + 4, y - 1.4, t, 4, 9);
  }
  function visitDraw(t) {
    var k = S.visit.kind, v = VISITS[k];
    if (v.who.length > 1) { guest(70, LOOKS[v.who[0]], t, 0, k === 'ps5'); guest(82, LOOKS[v.who[1]], t, 1, k === 'ps5'); }
    else { guest(76, LOOKS[v.who[0]], t, 0, false); drop(91.4, 62, 3.4); rr(88.6, 56.4, 5.8, 5.6, 0.5, ['#ffd97a', '#e8a93a']); rr(88.6, 56.4, 5.8, 1.6, 0.5, '#f0bb50'); rr(91, 56.4, 1, 5.6, 0, '#e0453a'); pa('M91.5 56.4C89.6 54.2 88.8 56 91.5 56.4C94.2 56 93.4 54.2 91.5 56.4Z', null, '#e0453a', 0.5); }
    if (k === 'hotpot') { drop(54, 62, 11); [46, 60.4].forEach(function (q) { rr(q, 57.6, 1.8, 4.6, 0.3, '#5d3f28'); }); box(43.4, 55.8, 21.4, 2.2, '#a9794d', 0.5); hotpotOn(47.4, 51.2, t); el(45.6, 55.4, 1.6, 0.6, '#fff'); el(62.6, 55.4, 1.6, 0.6, '#fff'); el(45.6, 55.1, 1, 0.35, '#e8b28f'); el(62.6, 55.1, 1, 0.35, '#5fae54'); }
  }
  M.invite = function (back) {
    var self = function () { M.invite(back); }, h = new Date().getHours(), late = h < 11 || h >= 23, on = visitOn();
    showMenu({ fn: self, back: back, icon: '🏠', en: 'Have friends over', zh: '请朋友来家里', cls: 'list',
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
    var c = document.createElement('canvas'), g = hiDPI(c, 106, 148, 6);
    withCtx(g, function () {
      rect(0, 0, 106, 148, ['#cbe9f6', '#8fcbe6']); for (var i = 0; i < 26; i++) { var wx = (i * 41) % 100, wy = (i * 29) % 144; pa('M' + wx + ' ' + wy + 'q1.2 -1.2 2.4 0t2.4 0', null, '#ffffff88', 0.35); }
      [GB, NI].forEach(function (poly) { var q = poly.map(mapXY), path = function (dx, dy) { ctx.beginPath(); q.forEach(function (p, i) { var n = q[(i + 1) % q.length], mx = (p[0] + n[0]) / 2 + dx, my = (p[1] + n[1]) / 2 + dy; if (i) ctx.quadraticCurveTo(p[0] + dx, p[1] + dy, mx, my); else ctx.moveTo(mx, my); }); ctx.quadraticCurveTo(q[0][0] + dx, q[0][1] + dy, (q[0][0] + q[1][0]) / 2 + dx, (q[0][1] + q[1][1]) / 2 + dy); ctx.closePath(); };
        path(0, 0); done(null, '#ffffff66', 5); path(0.6, 1); done('#2f6f8f44'); path(0, 0); done(['#a5d98a', '#6fb066'], '#f3ead0', 1, 0, 0, 1, 148); });
      [[42, 34], [38, 22], [57, 72], [60, 80], [44, 110], [45, 97]].forEach(function (m) { po([[m[0] - 2.2, m[1] + 1.4], [m[0], m[1] - 1.8], [m[0] + 2.2, m[1] + 1.4]], ['#8fa58a', '#6a8a66']); po([[m[0] - 0.6, m[1] - 0.8], [m[0], m[1] - 1.8], [m[0] + 0.6, m[1] - 0.8]], '#ffffff'); });
      TRIPS.forEach(function (tr) { var ll = GEO[tr.id]; if (!ll) return; var q = mapXY(ll), seen = S.visits.includes(tr.id), col = S.regions.includes(tr.rg) ? '#ff7a2e' : '#ffc61f'; if (seen) { glow(q[0], q[1], 4, col, 0.8); el(q[0], q[1], 1.55, 1.55, col, '#ffffff', 0.45); } else el(q[0], q[1], 0.95, 0.95, '#5f6f76', '#ffffffaa', 0.25); });
      var h = mapXY(GEO.bristol); at(h[0], h[1] - 2, function () { el(0, 2, 2, 0.6, '#00000033'); rr(-2, -3, 4, 4.6, 0.3, '#fffaf0'); po([[-2.9, -2.6], [0, -5.6], [2.9, -2.6]], ['#f2604f', '#b3281f']); rr(-0.6, -0.6, 1.2, 2.2, 0.2, '#6b4423'); });
      at(94, 14, function () { el(0, 0, 6, 6, '#ffffffcc', '#8fb8c8', 0.3); po([[0, -4.8], [1.3, 0], [-1.3, 0]], '#e0453a'); po([[0, 4.8], [1.3, 0], [-1.3, 0]], '#7d8b93'); txt('N', 0, -7.6, 3.4, '#4a6470', 'center', 800); });
    });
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
      info: ['<img class="pj-map" alt="" src="' + ukMap().toDataURL() + '" style="display:block;width:100%;max-width:240px;margin:0 auto">', L('Yellow: been there. Orange: whole region done (+50 🪙 each). The red roof is home.', '黄点：去过。橙点：整个地区跑遍（每个 +50 🪙）。红房子是家。')],
      items: Object.keys(REGIONS).map(function (rg) { var all = TRIPS.filter(function (x) { return x.rg === rg; }), n = all.filter(function (x) { return S.visits.includes(x.id); }).length, done = S.regions.includes(rg);
        return { icon: done ? '🏅' : '📍', en: REGIONS[rg][0], zh: REGIONS[rg][1], sub: [n + '/' + all.length + (done ? ' · complete' : ''), n + '/' + all.length + (done ? ' · 已完成' : '')], bar: Math.round(n / all.length * 100), on: done }; }) });
  };

  /* ---- photo album: trips, walks, parties, conferences, birds */
  function snap(k, en, zh, p, t) { S.album.unshift({ t: t || nowT(), k: k, en: en, zh: zh, p: p || '' }); S.album = S.album.slice(0, 60); }
  function niceDate(t) { var d = new Date(t); return [d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }), d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日']; }
  function birdAt(x, y, s, b, t) { // a perched bird, about 14 wide; b.c = [body, breast]
    at(x, y, function () {
      var c = b.c[0], c2 = b.c[1], tall = b.id === 'heron', owl = b.id === 'owl';
      ln([-1, 3, -1.2, tall ? 9 : 5.4], '#8a6a3a', 0.35); ln([1.2, 3, 1.2, tall ? 9 : 5.4], '#8a6a3a', 0.35);
      if (owl) { el(0, 0, 3.6, 4.6, [shade(c, 0.1), shade(c, -0.14)]); el(0, 1, 2.4, 3.2, c2); el(0, -3.6, 3.2, 2.8, soft2(c)); pa('M0 -5C-3 -6.4 -3.4 -2 0 -1.4C3.4 -2 3 -6.4 0 -5Z', '#fffdf6'); el(-1.1, -3.7, 0.5, 0.6, '#1c1712'); el(1.1, -3.7, 0.5, 0.6, '#1c1712'); po([[-0.35, -3], [0.35, -3], [0, -2.2]], '#d9a35a'); return; }
      pa('M-3 0.4L-9 3.4L-8 4.2L-2.4 2.6Z', soft2(c, 0.16), null, 0, 0, 4); pa('M-4.4 1.6C-4 -2 0 -3.4 3 -2.8C5 -2.4 5 1 3.2 2.8C1.4 4.4 -3 4.2 -4.4 1.6Z', [shade(c, 0.16), shade(c, -0.12)], null, 0, -3, 4); pa('M4 -1C5 1 3.6 3.6 0.8 3.7C2 1.6 2.4 0 4 -1Z', c2); 
      pa('M-5.8 2.6C-4 -0.4 -1 -1.4 1.6 -0.4C0.4 2 -2.6 3.2 -5.8 2.6Z', [shade(c, -0.12), shade(c, -0.3)], null, 0, -1, 3);
      var hx = tall ? 5.4 : 4, hy = tall ? -8 : -3.6; if (tall) pa('M3 -1.4C5.6 -3 2.6 -5.6 5 -7.6', null, c2, 1.4); el(hx, hy, tall ? 1.6 : 2.2, tall ? 1.4 : 2.05, [shade(c, 0.18), shade(c, -0.08)]); if (!tall) el(hx + 0.4, hy + 0.9, 1.4, 1, c2); el(hx + 0.8, hy - 0.4, 0.42, 0.42, '#151318'); el(hx + 0.93, hy - 0.53, 0.14, 0.14, '#fff');
      po([[hx + (tall ? 1.4 : 2), hy - 0.5], [hx + (tall ? 5.4 : b.id === 'kingfisher' ? 5.4 : 3.8), hy + 0.1], [hx + (tall ? 1.4 : 1.9), hy + 0.6]], ['#ffc04a', '#d9862a']);
    }, s || 1);
  }
  function fishAt(x, y, s, f, t) { // a fish facing right, about 26 wide
    at(x, y, function () {
      if (f.id === 'boot') { pa('M-4 -6H3V2C6 2.4 9 3 9 5.6V6.6H-4Z', ['#8a6240', '#4a3322'], null, 0, -6, 6.6); rr(-4.4, 6, 13.8, 1.4, 0.4, '#2b1d14'); [-3.6, -1.6, 0.4].forEach(function (q) { ln([0.6, q, 3.2, q + 0.4], '#e8d6b0', 0.4); }); rr(-4.4, -6.6, 7.8, 1.4, 0.5, '#a07a52'); return; }
      if (f.id === 'crab') {
        [-1, 1].forEach(function (m) {
          for (var q = 0; q < 3; q++) pa('M' + m * (5.4 - q * 0.7) + ' ' + (1.4 + q * 1.2) + 'L' + m * (9.8 - q * 1.2) + ' ' + (1.6 + q * 1.6) + 'L' + m * (10.6 - q * 1.6) + ' ' + (4.6 + q * 1.1), null, shade(f.c, -0.22), 0.8);
          pa('M' + m * 5.4 + ' -0.6L' + m * 9 + ' -2.4L' + m * 9 + ' -4.4', null, shade(f.c, -0.14), 1.2); pa('M' + m * 8.2 + ' -4C' + m * 6 + ' -7 ' + m * 7.4 + ' -9.4 ' + m * 9 + ' -9.6L' + m * 9.2 + ' -6.8L' + m * 11 + ' -9.2C' + m * 12.4 + ' -7 ' + m * 11.4 + ' -4.4 ' + m * 9.8 + ' -3.8Z', soft2(f.c));
          ln([m * 1.8, -3, m * 2, -5.4], shade(f.c, -0.2), 0.5); el(m * 2, -5.9, 0.95, 0.95, '#fff'); el(m * 2, -5.9, 0.5, 0.55, '#151318');
        });
        pa('M-7 0C-6.4 -4.6 6.4 -4.6 7 0C6.4 5 -6.4 5 -7 0Z', [shade(f.c, 0.14), shade(f.c, -0.14)], null, 0, -4, 4); el(-2.8, -1.8, 1.8, 0.7, '#ffffff44'); pa('M-1.8 1.2C-0.8 2.2 0.8 2.2 1.8 1.2', null, shade(f.c, -0.45), 0.36); return;
      }
      pa('M-7 0L-13 -5C-12 -1.6 -12 1.6 -13 5Z', [shade(f.c, 0.05), shade(f.c, -0.25)], null, 0, -5, 5); pa('M-3 -4C-1 -7.4 3 -7 4 -4.4Z', shade(f.c, -0.18)); pa('M-1 4C0 6.4 2 6.4 3 4Z', shade(f.c, -0.18)); pa('M-8.4 0C-4 -5.6 6 -6 11.6 0C6 6 -4 5.6 -8.4 0Z', [shade(f.c, 0.1), shade(f.c, -0.12)], null, 0, -5, 5); pa('M-6 1C-2 4.6 6 4.6 10.6 0.8C6 2.4 -2 2.6 -6 1Z', '#ffffff66');
      for (var i = 0; i < 4; i++) for (var k = 0; k < 2; k++) pa('M' + (-4 + i * 2.4) + ' ' + (-2.2 + k * 2.2) + 'q1.2 1.1 0 2.2', null, '#ffffff55', 0.28); pa('M6.2 -3C5.2 -1 5.2 1 6.2 3', null, shade(f.c, -0.3), 0.32); el(8.4, -1, 0.95, 0.95, '#fff'); el(8.6, -1, 0.5, 0.55, '#151318'); pa('M10.6 1C10 1.5 9.4 1.5 9 1.3', null, shade(f.c, -0.4), 0.28);
    }, s || 1, Math.sin((t || 0) / 200) * 0.05);
  }
  function photoCard(ph) {
    if (ph.k === 'trip') { var tr = TRIPS.find(function (x) { return x.id === ph.p; }); if (tr) return postcard(tr); }
    if (ph.k === 'conf' && confOf('conf-' + ph.p)) return confCard(confOf('conf-' + ph.p));
    var c = document.createElement('canvas'), g = hiDPI(c, 64, 40, 6), i;
    withCtx(g, function () {
      if (ph.k === 'visit') { rect(0, 0, 64, 30, ['#e6eedb', '#cfdcc0']); rect(0, 30, 64, 10, ['#d6b184', '#b48d63']); ln([0, 3, 16, 5.6, 32, 3, 48, 5.6, 64, 3], '#6b7a5f', 0.2); for (i = 0; i < 12; i++) { var lc = ['#ff6fae', '#ffd23f', '#57c7ff', '#7fe08a'][i % 4]; glow(3 + i * 5.3, 5.2, 2.6, lc, 0.6); el(3 + i * 5.3, 5.2, 0.7, 0.9, lc); } guest2(9, 9, ['#26242a', '#3f74c2', '#33415c']); guest2(43, 9, ['#4a3020', '#e8775c', '#33415c']); box(14, 29, 36, 3, '#a9794d', 0.6); hotpotOn(25.5, 24.4, 700); el(19, 28.6, 2.4, 0.8, '#fff'); el(45, 28.6, 2.4, 0.8, '#fff'); el(19, 28.2, 1.6, 0.5, '#e8b28f'); el(45, 28.2, 1.6, 0.5, '#5fae54'); }
      else if (ph.k === 'bird') { var b = BIRDS.find(function (x) { return x.id === ph.p; }) || BIRDS[0], nt = b.night; rect(0, 0, 64, 40, nt ? ['#141d42', '#46558c'] : ['#8fcdf0', '#eaf6ee']); if (nt) { el(54, 8, 3.4, 3.4, '#f8f1cf'); for (i = 0; i < 18; i++) el((i * 17) % 64, (i * 7) % 24, 0.25, 0.25, '#fff'); } al(0.55, function () { for (i = 0; i < 7; i++) el(4 + i * 10, 38 - (i % 3) * 2, 8, 9, nt ? '#22345a' : '#a9d4a0'); }); pa('M0 30.4C16 27.4 34 30 64 25.4V28.4C40 32 20 31 0 33.4Z', ['#8a6240', '#553a24'], null, 0, 25, 33); [[8, 27], [14, 34], [52, 24], [58, 30], [46, 32]].forEach(function (q, n) { at(q[0], q[1], function () { pa('M0 0C2 -2.6 5 -2.6 7 -0.6C5 1.4 2 1.6 0 0Z', nt ? ['#3f6a55', '#264a3a'] : ['#7cc46e', '#3f8a4a'], null, 0, -2.4, 1.4); }, 1, n * 1.3); }); birdAt(29, b.id === 'heron' ? 19.4 : 21.4, 1.35, b, 0); }
      else if (ph.k === 'fish') { var f = FISH.find(function (x) { return x.id === ph.p; }) || FISH[0]; rect(0, 0, 64, 40, ['#58b4e4', '#123f73']); al(0.16, function () { [8, 24, 42].forEach(function (x) { po([[x, 0], [x + 7, 0], [x - 2, 40], [x - 14, 40]], '#fff'); }); }); pa('M0 36C12 33.6 24 37 40 35C50 33.8 58 36 64 34.6V40H0Z', ['#d9c18a', '#a98f58'], null, 0, 34, 40); [[6, 36, 9], [10, 37, 6], [56, 36, 10], [60, 37, 7]].forEach(function (q) { ctx.beginPath(); ctx.moveTo(q[0], q[1]); ctx.quadraticCurveTo(q[0] - 2.4, q[1] - q[2] / 2, q[0] + 0.8, q[1] - q[2]); done(null, '#3f9b6a', 0.9); }); [[50, 12, 1.2], [52, 8, 0.8], [49, 5, 1.4], [14, 14, 0.7], [16, 9, 1]].forEach(function (q) { el(q[0], q[1], q[2], q[2], '#ffffff33', '#ffffffaa', 0.2); }); fishAt(33, 20, 1.45, f, 0); }
      else { rect(0, 0, 64, 40, ['#8fcdf0', '#fdf0dc']); el(52, 7, 2.6, 2.6, '#ffe07a'); for (i = 0; i < 5; i++) { var hh = 15 + (i * 7) % 9, cc = ['#e8c39e', '#9fb7d0', '#e07a5f', '#f2c14e', '#a7d38f'][i], bx = i * 13 - 0.5; rr(bx, 34 - hh, 12.4, hh, 0.3, soft2(cc, 0.1)); po([[bx - 0.5, 34 - hh], [bx + 6.2, 34 - hh - 4], [bx + 12.9, 34 - hh]], soft2('#8a5a48', 0.1)); for (var w = 0; w < 6; w++) rr(bx + 1.8 + (w % 3) * 3.4, 34 - hh + 2.4 + Math.floor(w / 3) * 5, 2, 3, 0.2, ['#eaf5fb', '#8fb8d0'], '#ffffff', 0.2); rr(bx + 4.8, 29, 2.8, 5, 0.3, soft2('#5d4037')); } rect(0, 34, 64, 6, ['#9a9fa8', '#6d717a']); for (i = 0; i < 7; i++) rr(i * 10 + 1, 37, 5, 0.6, 0.2, '#fff'); }
      cardEdge();
    });
    return c;
  }
  function guest2(x, y, look) { at(x, y - (FLOOR - 20), function () { guest(0, look, 400, 0, false); }); }
  function cardEdge() { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6; ctx.strokeRect(0, 0, 64, 40); }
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
    withCtx(g, function () {
      ctx.save(); var k = w / 96; ctx.scale(k, k); var i, y, gy = 50, small = w < 90; if (small) ctx.translate(0, -2);
      rect(0, -2, 96, 76, [shade(c.sky, -0.12), shade(c.sky, 0.55)]); [[14, 18, 5], [44, 12, 6], [88, 22, 4]].forEach(function (q) { el(q[0], q[1], q[2], q[2] * 0.26, '#ffffffbb'); el(q[0] - 1, q[1] - 1, q[2] * 0.5, q[2] * 0.3, '#ffffffbb'); });
      al(0.4, function () { for (i = 0; i < 14; i++) rect(i * 7, gy - 14 - (i * 29) % 13, 6.4, 30, shade(c.sky, -0.25)); });
      for (i = 0; i < 8; i++) { var bh = 18 + (i * 37) % 16, bx = i * 12, bt = 46 - bh, eu = /barcelona|lisbon|vienna|boston/.test(c.id); rr(bx, bt, 11.4, bh + 5, 0.3, [shade(c.b, 0.14 - (i % 3) * 0.06), shade(c.b, -0.1 - (i % 3) * 0.04)]);
        if (eu && c.id !== 'boston') po([[bx - 0.4, bt], [bx + 1.6, bt - 2.6], [bx + 9.8, bt - 2.6], [bx + 11.8, bt]], c.id === 'vienna' ? ['#8fb0a5', '#5f8578'] : ['#d9744f', '#a84a2f']); else rr(bx + 2, bt - 1.4, 4, 1.5, 0.2, shade(c.b, -0.25)); for (y = bt + 2.4; y < 47; y += 4.6) for (var n = 0; n < 3; n++) rr(bx + 1.6 + n * 3.2, y, 1.8, 2.6, eu ? 0.5 : 0.1, (i * 5 + n * 3 + y | 0) % 4 ? ['#f4fbff', '#9fc4dc'] : '#ffe9a8'); }
      if (c.id === 'barcelona') { [[60, 0], [66.4, -3], [75, -3], [81.4, 0]].forEach(function (q) { pa('M' + q[0] + ' 46V' + (22 + q[1]) + 'C' + (q[0] + 0.4) + ' ' + (12 + q[1]) + ' ' + (q[0] + 1.6) + ' ' + (7 + q[1]) + ' ' + (q[0] + 2.4) + ' ' + (5 + q[1]) + 'C' + (q[0] + 3.2) + ' ' + (7 + q[1]) + ' ' + (q[0] + 4.4) + ' ' + (12 + q[1]) + ' ' + (q[0] + 4.8) + ' ' + (22 + q[1]) + 'V46Z', ['#e8caa0', '#a98058'], null, 0, 4, 46); for (y = 0; y < 5; y++) rr(q[0] + 1.9, 15 + q[1] + y * 4, 1, 2.4, 0.5, '#7a5a3c'); el(q[0] + 2.4, 5 + q[1], 0.9, 0.9, '#ffce5a'); }); po([[58, 50], [58, 34], [73, 24], [88, 34], [88, 50]], ['#dcb98a', '#b08a60']); el(73, 35.6, 3.2, 3.2, '#5f86b8', '#f3dfba', 0.5); [62, 73, 84].forEach(function (x) { pa('M' + (x - 2) + ' 50V45C' + (x - 2) + ' 42.6 ' + (x + 2) + ' 42.6 ' + (x + 2) + ' 45V50Z', '#6b4a33'); }); }
      else if (c.id === 'tokyo') { var tw = function (a, col, wd) { ln(a, col, wd); }; pa('M63 50C67.6 40 69.6 26 70.4 8H71.6C72.4 26 74.4 40 79 50H75.6C74 46 68 46 66.4 50Z', ['#ff6a4a', '#c22a22'], null, 0, 8, 50); for (i = 0; i < 8; i++) { var hw = 0.7 + i * 0.62; tw([71 - hw, 16 + i * 4, 71 + hw, 20 + i * 4], '#fff3ee99', 0.24); tw([71 + hw, 16 + i * 4, 71 - hw, 20 + i * 4], '#fff3ee99', 0.24); } rr(66.4, 32, 9.2, 2.6, 0.4, '#ffffff'); rr(68.6, 18, 4.8, 1.8, 0.4, '#ffffff'); ln([71, 1, 71, 9], '#ff6a4a', 0.5); [[6, 44, 4.4], [92, 42, 5]].forEach(function (q) { for (i = 0; i < 6; i++) el(q[0] + Math.cos(i) * q[2] * 0.7, q[1] + Math.sin(i * 1.7) * q[2] * 0.5, q[2] * 0.6, q[2] * 0.5, ['#ffd0de', '#ffb3c9', '#ffe0ea'][i % 3]); }); }
      else if (c.id === 'lisbon') { at(8, 36.6, function () { rr(0, 1.6, 21, 8.6, 1, ['#ffd45a', '#e0a21e']); rr(-0.4, 0.4, 21.8, 1.8, 0.8, '#fff8e6'); for (i = 0; i < 4; i++) rr(1.6 + i * 4.7, 3, 3.7, 3.2, 0.4, ['#dff2fb', '#8fbcd4'], '#8a5a1e', 0.16); rr(0, 7, 21, 0.6, 0, '#fff8e6'); txt('28', 10.5, 8.8, 1.9, '#8a3a1e', 'center', 900); [5, 16].forEach(function (x) { el(x, 10.4, 1.5, 1.5, '#23252b'); el(x, 10.4, 0.7, 0.7, '#a9b1bb'); }); ln([10.5, 0.4, 8, -4], '#33363f', 0.24); }); ln([0, 32.6, 96, 32.6], '#33363f88', 0.16); }
      else if (c.id === 'vienna') { rr(56, 30, 34, 20, 0.3, ['#f6efdc', '#d3c6a4']); pa('M62 24C62 14 82 14 82 24Z', ['#8fc4ae', '#4f8a74'], null, 0, 14, 24); rr(61, 23.4, 22, 7, 0.3, ['#f6efdc', '#d9cdae']); rr(70, 9.6, 4, 6, 0.8, ['#8fc4ae', '#5a957e']); ln([72, 9.6, 72, 5], '#d9a93a', 0.5); el(72, 5, 0.8, 0.8, '#ffd45a'); for (i = 0; i < 8; i++) { rr(58 + i * 4, 33.6, 1.8, 5, 0.9, '#7d8fa0'); rr(58 + i * 4, 42, 1.8, 7, 0.9, '#7d8fa0'); } for (i = 0; i < 5; i++) rr(63 + i * 4, 25.4, 1.6, 3.8, 0.8, '#7d8fa0'); po([[66, 33], [72, 29.4], [78, 33]], '#fff8e6'); }
      else if (c.id === 'boston') { rr(59, 16, 9, 34, 0.3, ['#c06a50', '#8a3f2c']); rr(58.4, 15, 10.2, 1.6, 0.3, '#f4efe2'); rr(60.6, 9, 5.8, 6.4, 0.3, '#f9f5ea'); el(63.5, 12, 2, 2, '#fff', '#5a4a3a', 0.24); ln([63.5, 12, 63.5, 10.7], '#33363f', 0.24); ln([63.5, 12, 64.4, 12.4], '#33363f', 0.24); po([[60.6, 9], [63.5, -1], [66.4, 9]], ['#ffffff', '#cfc9ba']); for (y = 0; y < 5; y++) [60.8, 64.6].forEach(function (x) { rr(x, 19 + y * 5.4, 1.7, 3, 0.4, '#fdf3cf'); }); }
      else { [58, 70, 82].forEach(function (x, n) { pa('M' + (x + 1) + ' 50L' + x + ' 11H' + (x + 8) + 'L' + (x + 7) + ' 50Z', ['#eaf2f6', '#8fb0c2'], null, 0, 11, 50); for (y = 0; y < 12; y++) ln([x + 0.6, 14 + y * 3, x + 7.4, 14 + y * 3], '#5f8aa055', 0.3); }); pa('M54 11C56 7.4 90 6.6 95 9.4C94 11.6 60 12.6 54 11Z', ['#f4f7f9', '#9fb0ba'], null, 0, 7, 12); for (i = 0; i < 7; i++) el(60 + i * 4.6, 7.9 - Math.sin(i / 6 * Math.PI) * 0.6, 1.4, 1, ['#6fbf74', '#3f8f56']); [[8, 6], [50, 5]].forEach(function (q) { pa('M' + (q[0] - 0.6) + ' 50C' + (q[0] - 0.2) + ' 40 ' + (q[0] - 2) + ' 32 ' + (q[0] - 4) + ' 30H' + (q[0] + 4) + 'C' + (q[0] + 2) + ' 32 ' + (q[0] + 0.4) + ' 40 ' + (q[0] + 0.8) + ' 50Z', ['#b56fc0', '#5f9a5f'], null, 0, 30, 50); el(q[0], 29.6, q[1], 1.6, ['#c98fd8', '#7a4f9a']); }); }
      rect(0, gy, 96, 26, ['#b9bec7', '#8b919c']); rect(0, gy, 96, 0.5, '#dfe2e7'); for (i = -6; i < 7; i++) ln([48 + i * 9, gy, 48 + i * 22, 74], '#ffffff2a', 0.24); [54, 59.4, 66].forEach(function (yy) { ln([0, yy, 96, yy], '#ffffff2a', 0.24); });
      if (small) { rr(5, 6, 37, 9, 1, ['#33406a', '#1f2849']); txt(c.en.toUpperCase(), 23.5, 10.7, c.en.length > 8 ? 4.4 : 5.4, '#ffd94a', 'center', 900); ctx.restore(); if (c) cardEdge(); return; }
      rr(4.6, 4.8, 44, 10, 0.8, '#00000026'); rr(4, 4, 44, 10, 0.8, ['#33406a', '#1f2849']); txt(c.en.toUpperCase() + ' 📍', 26, 7.6, 3.6, '#ffd94a', 'center', 900); txt('International Conference', 26, 11.4, 2.1, '#dfe6ff', 'center', 600);
      drop(61, 62, 13); [52, 68].forEach(function (x) { rr(x, 51, 1.6, 11, 0.3, ['#9aa3ad', '#5d6570']); }); rr(47.4, 29.4, 27.2, 23.2, 0.5, soft2('#8a9099')); rr(48, 30, 26, 22, 0.2, ['#ffffff', '#f0f2f5']); rect(48, 30, 26, 3.4, ['#3f72cc', '#2a529c']); txt('Drones that learn', 61, 31.8, 2, '#fff', 'center', 800); rr(49.6, 34.8, 11, 8, 0.3, '#e6eef8'); icon('drone', 50.7, 36.8); for (i = 0; i < 4; i++) rr(62, 35 + i * 1.7, [10, 8.6, 10, 6][i], 0.7, 0.3, '#b9c2cd'); ln([50.4, 44.4, 50.4, 50.6, 60, 50.6], '#6a717c', 0.24); pa('M50.8 50C53 49.4 53.4 46 55.4 45.8C57 45.6 58.4 45 59.6 44.8', null, '#e0453a', 0.4); for (i = 0; i < 4; i++) rr(63 + i * 2.4, 50.6 - 1.6 - i * 1.2, 1.6, 1.6 + i * 1.2, 0.2, ['#57b7ff', '#5fcf78', '#ffc53f', '#ff6fae'][i]);
      var hairs = ['#222226', '#6b4423', '#d2ab4a'], shirts = ['#5f86ba', '#d2513f', '#3f9b4b']; for (i = 0; i < 3; i++) { person(76 + i * 6.6, 47 - Math.abs(Math.sin((t || 0) / 500 + i)) * 0.6, hairs[i], shirts[i], '#33415c'); at(76 + i * 6.6, 47, function () { ln([1.9, 5.4, 3, 8, 4.1, 5.4], '#ffd23f', 0.2); rr(2.2, 7.8, 1.6, 1.8, 0.2, '#fff'); }); }
      ctx.restore();
    });
  }
  function confCard(c) { var cv2 = document.createElement('canvas'); paintConf(hiDPI(cv2, 64, 40, 6), 64, 40, c, 0); return cv2; }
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
    var p = Math.min(1, (t - ending.t0) / 2500), i;
    rect(0, 0, W, 56, ['#ff9a6b', '#ffe6b0']); glow(75, 17, 24, '#fff3c0', 0.9); el(75, 17, 5.4, 5.4, '#fff8dc'); [[12, 24, 7], [40, 30, 5], [62, 22, 5]].forEach(function (q) { el(q[0], q[1], q[2], 1.3, '#fff4e088'); }); pa('M0 46C16 38 30 44 46 41C62 38 80 44 96 39V60H0Z', '#c9a06a88'); pa('M0 53C20 48 40 53 60 50C74 48 86 51 96 49V72H0Z', ['#8fc476', '#4f8f4f'], null, 0, 48, 72);
    if (ending.k === 'car') { road(); audi(-40 + (1 - Math.pow(1 - p, 3)) * 86, 44, false); if (p >= 1) for (i = 0; i < 3; i++) at(52 + i * 13, 43 + (i % 2) * 4, function () { icon('spark', -2.5, -2.5); }, Math.abs(Math.sin(t / 250 + i))); }
    else {
      drop(68, 58, 21, 0.3); box(50, 30, 36, 28, '#f1e3cb', 0.3); po([[46.6, 31], [68, 13], [89.4, 31]], ['#d9674a', '#9a3a26']); for (i = 1; i < 5; i++) ln([46.6 + i * 4.3, 31 - i * 3.6 + 0.3, 89.4 - i * 4.3, 31 - i * 3.6 + 0.3], '#7d2c1c66', 0.24); rr(78, 14, 4.4, 9, 0.3, soft2('#b8604a')); el(68, 25.4, 2.3, 2.3, ['#d9f1fb', '#8fc4e0'], '#fff', 0.5);
      [54, 75].forEach(function (x) { rr(x, 36, 8, 8, 0.4, ['#d9f1fb', '#8fc4e0'], '#ffffff', 0.8); ln([x + 4, 36, x + 4, 44], '#fff', 0.5); ln([x, 40, x + 8, 40], '#fff', 0.5); rr(x - 0.8, 44.6, 9.6, 1.6, 0.4, soft2('#8a5f3c')); for (i = 0; i < 5; i++) { el(x + 0.8 + i * 1.7, 44.2, 1, 0.8, '#5fae54'); el(x + 0.8 + i * 1.7, 43.6, 0.6, 0.6, ['#ff6f91', '#ffd23f', '#ffffff'][i % 3]); } }); rr(64.6, 44, 7.6, 14, 0.6, soft2('#3f72a5'), '#fff', 0.6); rr(66.2, 46, 4.4, 4, 0.4, '#cfe8f5'); el(70.8, 52, 0.45, 0.45, '#ffd23f'); po([[64, 58], [73, 58], [77, 66], [62, 66]], '#d9c9a5');
      rr(90.6, 44, 1.2, 15, 0.3, soft2('#8a5f3c')); rr(85.6, 38.6, 11, 6.4, 0.5, ['#f2604f', '#b3281f'], '#fff', 0.4); txt('SOLD', 91, 42, 3.2, '#fff', 'center', 900);
    }
    drawJelly(ending.k === 'car' ? 14 : 24, FLOOR - SH + 1 - Math.abs(Math.sin(t / 240)) * 1.8, { mouth: 'happy', glint: Math.floor(t / 125) % 20 < 2, blink: false, pose: ending.k === 'house' ? [[2.6, 20], [16.6, 15]] : null });
    if (ending.k === 'house') at(41.4, 52, function () { glow(2, 0, 5, '#ffe27a', 0.7); el(0, 0, 1.7, 1.7, null, '#ffc61f', 0.8); ln([1.7, 0, 6, 0, 6, 1.6], '#ffc61f', 0.75); ln([4.4, 0, 4.4, 1.2], '#ffc61f', 0.7); }, 1, -0.4);
    party(t, 40); rr(18, 5.6, 60, 10.4, 5, '#00000026'); rr(18, 5, 60, 10.4, 5, ['#ffe27a', '#ffb42e'], '#ffffff', 0.6); txt(ending.k === 'car' ? (isZh() ? '新车到啦！' : 'NEW CAR DAY!') : (isZh() ? '我有家啦！' : 'HOME SWEET HOME'), 48, 10.4, 5, '#7a3a06', 'center', 900);
  }
  M.savings = function (back) {
    var self = function () { M.savings(back); };
    if (!S.goal) return showMenu({ fn: self, back: back, icon: '🐷', en: 'Savings', zh: '存钱', cls: 'list',
      info: [L('Pick something to save for. Coins you put in are locked away from impulse buys.', '选一个存钱目标。存进去的钱不会被冲动消费花掉。')].concat(S.goalsDone.length ? [L('Done so far: ', '已经达成：') + S.goalsDone.map(function (g) { return L(GOALS[g].en, GOALS[g].zh); }).join(L(', ', '、'))] : []),
      items: Object.keys(GOALS).map(function (id) { var g = GOALS[id], done = S.goalsDone.includes(id); return { icon: g.icon, en: g.en, zh: g.zh, sub: done ? ['Done!', '已达成！'] : [g.target + ' 🪙', g.target + ' 🪙'], on: done, disabled: done, act: function () { S.goal = { id: id, saved: 0 }; self(); } }; }) });
    var g = GOALS[S.goal.id], left = g.target - S.goal.saved;
    showMenu({ fn: self, back: back, icon: '🐷', en: g.en, zh: g.zh, cls: 'list',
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
      rect(0, 0, W, H, ['#cfe38a', '#a9c653']); for (var gy = 0; gy < 14; gy++) for (i = 0; i < 24; i++) if ((i + gy) % 2) rect(i * 4, 8 + gy * 4, 4, 4, '#ffffff1c');
      rect(0, 0, W, 8, ['#3f7a4a', '#2c5a36']); txt('SNAKE', 4, 4.2, 4, '#e6f7b8', 'left', 900); txt(m.score + '  /  ' + S.snakeBest, 92, 4.2, 4, '#ffe27a', 'right', 800);
      at(m.food[0] * 4 + 2, 10 + m.food[1] * 4, function () { el(0.3, 1.9, 1.8, 0.4, '#00000022'); icon('apple', -2.1, -2.3); }, 0.72 + 0.06 * Math.sin(t / 200));
      var pts = m.body.map(function (b) { return [b[0] * 4 + 2, 10 + b[1] * 4]; }), trace = function (dy) { ctx.beginPath(); pts.forEach(function (q, n) { if (n) ctx.lineTo(q[0], q[1] + dy); else ctx.moveTo(q[0], q[1] + dy); }); };
      trace(0.7); done(null, '#00000026', 3.6); trace(0); done(null, '#2f7a45', 3.5); trace(-0.25); done(null, '#57b866', 2.5); pts.forEach(function (q, n) { if (n % 2) el(q[0], q[1] - 0.2, 0.65, 0.65, '#a5e08f'); });
      at(pts[0][0], pts[0][1], function () { if (frame % 10 < 3) ln([2, 0, 3.6, 0], '#e0453a', 0.35); el(0.1, 0, 2.3, 2, ['#6fd07a', '#2f8a4a']); [-0.95, 0.95].forEach(function (yy) { el(0.7, yy, 0.72, 0.72, '#fff'); el(0.95, yy, 0.38, 0.38, '#16221a'); }); }, 1, Math.atan2(m.dir[1], m.dir[0]));
      rect(0, 64, W, 8, ['#3f7a4a', '#2c5a36']); txt(isZh() ? '▲ ▼ ◀ ▶ 控制方向' : '▲ ▼ ◀ ▶ to steer', 48, 68.2, 3, '#cfe8b0', 'center', 600);
      if (m.phase !== 'run') { rr(22, 27, 52, 17, 3, '#1f3f28ee', '#e6f7b8', 0.6); txt(m.phase === 'ready' ? 'SNAKE' : 'GAME OVER', 48, 32.6, 6, '#ffe27a', 'center', 900); txt(isZh() ? '按 A 开始' : 'Press A to start', 48, 39.4, 3.6, '#e6f7b8', 'center', 700); }
      return;
    }
    if (m.phase === 'wait' && now > m.until) { m.phase = 'bite'; m.until = now + (m.catchOf.p === 1 ? 700 : 950); hintUI(); }
    if (m.phase === 'bite' && now > m.until) { m.phase = 'done'; m.win = false; m.result = m.type === 'fish' ? ['It got away', '跑了'] : ['It flew off', '飞走了']; hintUI(); }
    rect(0, 0, W, H, ['#6fbdec', '#e9f6fb']); [[22, 7, 7], [76, 11, 6]].forEach(function (q) { var qx = (q[0] + t / 1600) % (W + 20) - 8; el(qx, q[1], q[2], 1.6, '#ffffffdd'); el(qx - 1.8, q[1] - 1.4, q[2] * 0.45, 1.8, '#ffffffdd'); });
    if (m.type === 'fish') {
      var sea = waterOf(S.lastTrip) === 'sea';
      if (sea) { pa('M58 22L64 16H78L84 13H96V22Z', ['#9fbf8a', '#7d9a76'], null, 0, 13, 22); } else { pa('M20 22L36 9L46 16L58 6L74 17L84 11L96 18V22Z', ['#8fa9b8', '#6d9a80'], null, 0, 6, 22); for (i = 0; i < 9; i++) at(34 + i * 7, 22.4, function () { po([[-1.8, 0], [0, -4.6], [1.8, 0]], '#3f7a5a'); }); }
      rect(0, 22, W, 50, sea ? ['#4fa9dc', '#1b568e'] : ['#5fa5a8', '#23565f']); rect(0, 22, W, 0.5, '#ffffff88'); for (i = 0; i < 16; i++) { var wx = (i * 23 + t / 160) % (W + 10) - 5, wy = 26 + (i * 9) % 44; at(wx, wy, function () { pa('M-3 0q1.5 -0.9 3 0t3 0', null, '#ffffff66', 0.3); }); }
      pa(sea ? 'M0 49C10 48 22 49 28 51.6C32 53.6 33 60 35 72H0Z' : 'M0 49C10 47.6 24 49 28 51.6C33 54 32 62 36 72H0Z', sea ? ['#f3dfae', '#cfae72'] : ['#8fc06a', '#4f8a4a'], null, 0, 48, 72); if (!sea) for (i = 0; i < 6; i++) { ln([29 + (i % 3) * 1.6, 66 - i, 28.6 + (i % 3) * 1.8, 58 - i], '#4f8a4a', 0.4); if (i % 2) rr(28.2 + (i % 3) * 1.8, 56 - i, 0.9, 2.8, 0.45, '#7a4f2a'); } else [[8, 60], [18, 64], [24, 58]].forEach(function (q) { el(q[0], q[1], 0.9, 0.6, '#fff3dc', '#c99a6b', 0.14); });
      at(0, 50 - FLOOR, function () { drawJelly(4, FLOOR - SH + 1, { mouth: m.win ? 'happy' : 'flat', glint: false, blink: frame % 32 === 0 }); }); el(12, 50.8, 7, 0.9, '#00000022');
      var bite = m.phase === 'bite', bx = 58, by = 40 + (bite ? 2 + Math.sin(t / 50) : Math.sin(t / 400)), tip = [31 - (bite ? 1.5 : 0), 13 + (bite ? 3 : 0)];
      ctx.beginPath(); ctx.moveTo(18.6, 46); ctx.quadraticCurveTo(24, 24, tip[0], tip[1]); done(null, '#6b4423', 0.75); el(19.6, 42.6, 1.1, 1.1, '#3a3d46'); el(19.4, 45.2, 1.1, 1, [SKIN, SKIN2]);
      if (m.phase !== 'ready' && !(m.phase === 'done' && m.win)) { ctx.beginPath(); ctx.moveTo(tip[0], tip[1]); ctx.quadraticCurveTo(46, bite ? 26 : 30, bx, by); done(null, '#ffffffcc', 0.16); for (i = 0; i < 2; i++) { var rp = ((t / (bite ? 500 : 1600)) + i / 2) % 1; al(1 - rp, function () { el(bx, 42.2, 1.5 + rp * 6, 0.5 + rp * 1.6, null, '#ffffff', 0.28); }); } el(bx, by, 1.4, 1.8, ['#ff6a5a', '#fff']); ln([bx, by - 1.6, bx, by - 3.4], '#33363f', 0.3); }
      if (bite) at(bx, by - 9, function () { glow(0, 0, 7, '#ffd94a', 0.8); icon('bang', -2.5, -3); }, 1.3 + 0.1 * Math.sin(t / 60));
      if (m.phase === 'done' && m.win) at(56, 27, function () { glow(0, 0, 26, '#fff6c9', 0.8); rr(-19, -11, 38, 22, 2, '#00000022'); rr(-19, -12, 38, 22, 2, ['#ffffff', '#e2f3fb'], '#ffffff', 0.6); fishAt(0.6, -1, 1.15, m.catchOf, t); });
    } else {
      pa('M0 40C18 33 34 39 52 35C70 31 84 37 96 33V60H0Z', '#a9cf9a'); rect(0, 46, W, 26, ['#8fc476', '#4f8f4f']); pa('M0 47C20 44 50 48 96 44V50H0Z', '#8fc476');
      for (i = 0; i < 3; i++) at(14 + i * 30, 46, function () { el(0, 0.6, 8, 1.2, '#00000022'); pa('M-1.8 1C-1 -6 -1.4 -12 -2 -18H2C1.4 -12 1 -6 2 1Z', ['#8a6240', '#5a3d26'], null, 0, -18, 1); [[-6, -24, 6.6, 6], [6, -24, 6.6, 6], [0, -30, 8, 7.4], [0, -22, 8.6, 6]].forEach(function (q) { el(q[0], q[1], q[2], q[3], ['#7cc46e', '#3f8a4a']); }); [[-4, -28], [3, -32], [6, -26], [-7, -24]].forEach(function (q) { el(q[0], q[1], 2, 1.4, '#ffffff22'); }); });
      pa('M44 27.4C52 26 60 27.6 68 25.6', null, '#6b4a30', 1.1); for (i = 0; i < 30; i++) ln([(i * 13) % W, 52 + (i * 7) % 18, (i * 13) % W + 0.4, 50.6 + (i * 7) % 18], '#3f7a3f77', 0.24);
      var bird = m.catchOf, seen = (m.phase === 'bite' || (m.phase === 'done' && m.win)) && bird;
      if (seen) birdAt(54, bird.id === 'heron' ? 17.4 : 21, 1.05, bird, t);
      if (m.phase !== 'ready' && !(m.phase === 'done' && m.win)) { // binocular view
        var cx = 52 + Math.sin(t / 700) * (m.phase === 'bite' ? 2 : 18), cy = 24;
        ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.moveTo(cx - 6 + 15, cy); ctx.arc(cx - 6, cy, 15, 0, 7); ctx.fillStyle = '#0b0d14'; ctx.save(); var pth = new Path2D(); pth.rect(0, 0, W, H); var hole = new Path2D(); hole.arc(cx - 8, cy, 15, Math.asin(-Math.sqrt(225 - 64) / 15) , -Math.asin(-Math.sqrt(225 - 64) / 15), true); hole.arc(cx + 8, cy, 15, Math.PI - Math.asin(Math.sqrt(225 - 64) / 15), Math.PI + Math.asin(Math.sqrt(225 - 64) / 15), true); hole.closePath(); pth.addPath(hole); ctx.fill(pth, 'evenodd'); ctx.restore(); done(null, '#3a3f4c', 0.9, 0, 0, 1, 1, hole);
        ln([cx - 2, cy, cx + 2, cy], '#ffffff88', 0.2); ln([cx, cy - 2, cx, cy + 2], '#ffffff88', 0.2); if (m.phase === 'bite') at(cx, 55, function () { icon('bang', -2.5, -3); }, 1.4 + 0.1 * Math.sin(t / 60));
      } else { drawJelly(6, FLOOR - SH + 1, { mouth: m.win ? 'happy' : 'flat', glint: false, blink: frame % 32 === 0 }); at(11, FLOOR - 7.6, function () { rr(0, 0, 3.6, 3.4, 0.8, ['#4b4f59', '#23252b']); rr(4.4, 0, 3.6, 3.4, 0.8, ['#4b4f59', '#23252b']); rr(3, 0.8, 2, 1.4, 0.3, '#3a3d46'); }); }
      if (m.phase === 'done' && m.win) { ctx.strokeStyle = '#ffffffee'; ctx.lineWidth = 0.7; [[37, 8, 1, 1], [71, 8, -1, 1], [37, 34, 1, -1], [71, 34, -1, -1]].forEach(function (q) { ln([q[0] + q[2] * 5, q[1], q[0], q[1], q[0], q[1] + q[3] * 5], '#ffffff', 0.7); }); at(76, 11, function () { icon('spark', -2.5, -2.5); }, 1 + 0.3 * Math.sin(t / 200)); }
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
  // days left at the pace of the last few days he actually worked (6% a day until there is a record)
  function vivaDays() {
    var ks = Object.keys(S.diaries).sort(function (a, b) { return dayTime(b) - dayTime(a); }).slice(0, 4), sum = 0, n = 0;
    ks.forEach(function (k) { var v = S.diaries[k]; if (v && v.phd > 0) { sum += v.phd; n++; } });
    var pace = n ? Math.max(3, sum / n) : 6;
    return Math.max(0, Math.ceil((100 - S.phd) / pace));
  }
  function msTick(t, quiet) {
    MILESTONES.forEach(function (m) {
      if (S.ms.includes(m[0]) || !m[4]()) return; S.ms.push(m[0]);
      if (m[0] === 'review1' || m[0] === 'review2') { var l = pick(REVIEW_LINES); S.mood = clamp(S.mood + 5); note('event', 'passed the ' + (m[0] === 'review1' ? 'first' : 'second') + ' annual review', '通过了' + (m[0] === 'review1' ? '第一次' : '第二次') + '年度评审', t); if (!quiet) { toast('📋 ' + m[2] + ': passed', '📋 ' + m[3] + '：通过'); say(l[0], l[1], 3400); } }
      else if (m[0] !== 'viva' && !quiet) toast(m[1] + ' ' + L('Milestone: ', '里程碑：') + L(m[2], m[3]), m[1] + ' ' + L('Milestone: ', '里程碑：') + L(m[2], m[3]));
    });
  }
  M.viva = function (back) {
    var self = function () { M.viva(back); }, d = vivaDays();
    // from 95% he stops studying on his own: the last stretch is the player's, so say so instead of a countdown that never moves
    var last = S.phd >= 95 ? '<b>' + L('The last stretch is up to you: he will not finish alone. Study at the computer in the evening; 100% starts the viva.', '最后一段得靠你了：他自己不会冲线。晚上去电脑前学习，到 100% 就开始答辩。') + '</b>' : null;
    showMenu({ fn: self, back: back, icon: '⏳', en: 'Viva countdown', zh: '答辩倒计时', cols: 1,
      info: ['<b style="font-size:1.4em">' + L(d ? '≈ ' + d + ' days to go' : 'Ready for the viva', d ? '还有约 ' + d + ' 天' : '可以答辩了') + '</b>', L('PhD ' + Math.floor(S.phd) + '% · at a normal pace. Research at night to get there. Reaching 100% starts the viva.', '博士进度 ' + Math.floor(S.phd) + '% · 按正常速度估算。晚上做科研推进度，到 100% 就答辩。')].concat(last ? [last] : []),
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
    rect(0, 0, W, FLOOR + 1, ['#3f4b78', '#29325a']); for (i = 0; i < 9; i++) rect(i * 11, 0, 0.3, FLOOR, '#ffffff0c'); rect(0, FLOOR - 2, W, 3, '#1f2748'); rect(0, FLOOR + 1, W, H - FLOOR, ['#6d5f58', '#4a403c']); floorPat({ pat: 'boards', c: '#6d5f58', pc: '#4a403c' }, 0, FLOOR + 1, W, H - FLOOR);
    glow(26, 19, 34, '#cfe0ff', 0.28); rr(5.2, 5.2, 41.6, 27.6, 0.6, '#1b1f33'); rr(6, 6, 40, 26, 0.3, ['#ffffff', '#eef1f6']); rect(6, 6, 40, 3.6, ['#3f72cc', '#2a529c']);
    var sl = Math.floor(e / 900) % 3; txt(['Results', 'Contributions', 'Learning curve'][sl], 8, 7.9, 2.3, '#fff', 'left', 800);
    if (sl === 0) { ln([9, 12, 9, 29, 43, 29], '#6a717c', 0.3); for (i = 0; i < 4; i++) rr(12 + i * 7.6, 29 - (5 + i * 3.6), 5, 5 + i * 3.6, 0.4, soft2(['#57b7ff', '#5fcf78', '#ffc53f', '#f2604f'][i], 0.12)); }
    else if (sl === 1) { for (i = 0; i < 4; i++) { el(10.4, 14 + i * 4.2, 0.9, 0.9, '#3f72cc'); ln([10, 14 + i * 4.2, 10.3, 14.4 + i * 4.2, 10.9, 13.6 + i * 4.2], '#fff', 0.24); rr(13, 13.3 + i * 4.2, 28 - i * 4.5, 1.4, 0.7, '#b9c2cd'); } }
    else { ln([9, 12, 9, 29, 43, 29], '#6a717c', 0.3); ctx.beginPath(); for (i = 0; i <= 40; i++) ctx.lineTo(9.6 + i * 0.8, 28 - 13 * (1 - Math.exp(-i / 10)) - Math.sin(i * 1.9) * 0.6); done(null, '#e0453a', 0.5); }
    at(0, -7, function () { guest(62, ['#6b6f7a', '#4a5d8a', '#2d3240'], t, 0, false); guest(78, ['#d5d2c8', '#8a4a4a', '#2d3240'], t, 1, false); });
    [58, 90].forEach(function (x) { rr(x, 49, 2, 13, 0.3, '#5d3f28'); }); rr(57.4, 48.6, 35.2, 10.4, 0.3, soft2('#8a6040')); box(55.6, 46, 39, 3.4, '#b07f50', 0.6); [66, 82].forEach(function (x) { at(x, 45.6, function () { po([[-3, 0], [3, 0], [3.4, -0.9], [-2.6, -0.9]], '#fff'); }); }); rr(74.6, 43, 1.6, 3, 0.4, '#cfe8f5cc');
    drawJelly(28, FLOOR - SH + 1, { mouth: e > 4600 ? 'happy' : 'flat', glint: frame % 30 < 2, blink: frame % 32 === 0 });
    if (e < 2300) { ln([44.4, 55.6, 47, 50], '#3a3d46', 0.5); el(47.2, 49.6, 0.35, 0.35, '#ff5a4a'); el(24 + 12 * Math.sin(t / 500), 21, 0.6, 0.6, '#ff3a2a'); glow(24 + 12 * Math.sin(t / 500), 21, 2, '#ff3a2a', 0.6); }
    else if (e < 4600) at(67, 29, function () { rr(-6, -6, 12, 8.6, 2.6, '#ffffff'); po([[-2, 2.4], [1.6, 2.4], [-1, 5]], '#ffffff'); txt('?', 0, -1.4, 7, '#e0a01e', 'center', 900); }, 1 + 0.06 * Math.sin(t / 150));
    else { party(t, 36); rr(14, 2.6, 68, 10.4, 5, '#00000033'); rr(14, 2, 68, 10.4, 5, ['#ffe27a', '#ffb42e'], '#fff', 0.6); txt(isZh() ? '恭喜，刘博士！' : 'Congratulations, Dr. Jelly!', 48, 7.4, 4.6, '#7a3a06', 'center', 900); icon('cap', 31, FLOOR - SH - 1.6); }
  }

  M.computer = function () {
    var n = S.parcels.length;
    showMenu({ fn: M.computer, icon: '💻', en: 'Computer', zh: '电脑', cols: 2, items: [
      { icon: '🔬', en: 'Do research', zh: '做科研', sub: [curProject().en, curProject().zh], close: true, act: function () { doStudy(); } },
      { icon: '🛒', en: 'Shop online', zh: '网购', sub: n ? [n + ' on the way', n + ' 个快递在路上'] : ['9 shops', '9 家店'], awake: false, act: function () { M.shops(M.computer); } },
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
      { icon: '🛒', en: 'Shopping', zh: '购物', sub: onSaleAny() ? ['Sale on today!', '今天有打折！'] : ['9 shops', '9 家店'], awake: false, act: function () { M.shops(self); } },
      { icon: '💬', en: 'Chats', zh: '聊天', sub: chatWaiting() ? ['Someone is waiting for you', '有人等你回复'] : [FRIENDS.length + ' contacts', FRIENDS.length + ' 个联系人'], on: chatWaiting(), awake: false, act: function () { M.friends(self); } },
      { icon: '📦', en: 'Parcels', zh: '快递', sub: n ? [n + ' on the way', n + ' 个在路上'] : ['None', '没有快递'], awake: false, act: function () { M.parcels(self); } },
      { icon: '🌀', en: 'Moments', zh: '朋友圈', sub: momentsNew() ? [momentsNew() + ' new', momentsNew() + ' 条新动态'] : ['Friends\' posts', '朋友动态'], on: momentsNew() > 0, awake: false, act: function () { M.moments(self); } },
      { icon: '🖼️', en: 'Album', zh: '相册', sub: [S.album.length + ' photos', S.album.length + ' 张照片'], awake: false, act: function () { M.album(self); } }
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
        return { icon: it.icon, canvas: id === 'gear' ? gearPic(it.id) : null, en: it.en, zh: it.zh, on: have, dim: have,
          sub: have ? ['Owned', '已拥有'] : wait ? ['On the way', '在路上'] : id === 'gear' ? [price + ' 🪙 · ' + gadgetLine(it.id)[0], price + ' 🪙 · ' + gadgetLine(it.id)[1]] : it.kind === 'look' ? ['Free', '免费'] : [price + ' 🪙' + (price < it.price ? ' (was ' + it.price + ')' : '') + extra, price + ' 🪙' + (price < it.price ? '（原价 ' + it.price + '）' : '') + extraZh],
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
    showMenu({ fn: self, back: back, icon: '📔', en: "Jelly's diary", zh: '金桔日记', cls: 'list',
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
      return { icon: '🛞', en: t[1], zh: t[2], sub: [t[3] + ' 🪙', t[3] + ' 🪙'], disabled: S.coins < t[3], close: true, act: function () { spend(t[3]); S.tyreKm = 0; S.tyres = 100; S.tyreBrand = t[0]; if (S.scene === 'garage') fx('tyres'); toast('🛞 ' + t[1], '🛞 ' + t[2]); } };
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
  // what he can arrange: a plain list, shown beside the handheld (plansUI) and in MENU
  function plans() {
    var g = S.goal && GOALS[S.goal.id], v = visitOn(), n = Object.keys(S.diaries).length + 1, pc = g ? Math.floor(S.goal.saved / g.target * 100) : 0;
    return [
      { id: 'jobs', icon: '💼', en: 'Part-time jobs', zh: '兼职', sub: S.job ? ['At work · ' + jobLeft() + ' min left', '上班中 · 还剩 ' + jobLeft() + ' 分钟'] : [JOBS.length + ' gigs, paid by the shift', JOBS.length + ' 份工，做完就发钱'], on: !!S.job },
      { id: 'renovate', icon: '🎨', en: 'Decorate', zh: '装修', sub: ['Walls and floors, room by room', '一间一间换墙面和地板'] },
      { id: 'invite', icon: '🍲', en: 'Friends over', zh: '请朋友来', sub: v ? ['Now: ' + v.en, '正在' + v.zh] : ['Hotpot, PS5, Liam', '火锅、PS5、李阿母'], on: !!v },
      { id: 'savings', icon: '🐷', en: 'Savings', zh: '存钱', sub: g ? [g.en + ' · ' + pc + '%', g.zh + ' · ' + pc + '%'] : ['Pick a goal', '定个目标'], bar: g ? pc : null },
      { id: 'cabinet', icon: '📷', en: 'Display cabinet', zh: '陈列柜', sub: ['Cameras, speakers · ' + gearCount() + '/' + GEAR.length, '相机、音响 · ' + gearCount() + '/' + GEAR.length] },
      { id: 'diary', icon: '📔', en: "Jelly's diary", zh: '金桔日记', sub: [n + (n > 1 ? ' days' : ' day'), n + ' 天'] }
    ];
  }
  M.plans = function (back) {
    var self = function () { M.plans(back); };
    showMenu({ fn: self, back: back, icon: '📋', en: 'Things to do', zh: '安排', cls: 'list', items: plans().map(function (x) { x.awake = false; x.act = function () { M[x.id](self); }; return x; }) });
  };
  M.start = function () {
    showMenu({ fn: M.start, icon: '⏸️', en: 'Menu', zh: '菜单', cols: 3, items: [
      { icon: '🗺️', en: 'Map', zh: '地图', awake: false, act: function () { M.map(M.start); } },
      { icon: '📅', en: 'Today', zh: '今天', sub: canClaim() ? ['Reward ready!', '可以领奖励！'] : null, awake: false, act: function () { M.daily(M.start); } },
      { icon: '📱', en: 'Phone', zh: '手机', sub: phoneNews() ? ['Something new', '有新消息'] : null, awake: false, act: function () { M.phone(M.start); } },
      { icon: '📋', en: 'Things to do', zh: '安排', sub: ['Jobs, decorating, friends', '兼职、装修、请朋友'], on: !!S.job || !!visitOn(), awake: false, act: function () { M.plans(M.start); } },
      { icon: '🏆', en: 'Achievements', zh: '成就', sub: [S.badges.length + '/' + BADGES.length, S.badges.length + '/' + BADGES.length], awake: false, act: function () { M.badges(M.start); } },
      { icon: '🤖', en: 'Auto life', zh: '自主生活', sub: S.autoLife ? ['On: he looks after himself', '开：会自己照顾自己'] : ['Off', '关'], on: S.autoLife, awake: false, act: function () { S.autoLife = !S.autoLife; S.nextAuto = Date.now() + 60000; } },
      { icon: '❓', en: 'How to play', zh: '怎么玩', awake: false, act: function () { M.help(M.start); } },
      { icon: '📸', en: 'Photo', zh: '拍照', sub: ['Save this screen', '保存当前画面'], awake: false, close: true, act: function () { requestAnimationFrame(snapPhoto); } },
      { icon: S.sound ? '🔊' : '🔇', en: 'Sound', zh: '音效', sub: S.sound ? ['On: handheld blips', '开：游戏机音效'] : ['Off', '关'], on: !!S.sound, awake: false, act: function () { S.sound = !S.sound; sfx('pop'); } },
      { icon: '💾', en: 'Save code', zh: '存档码', sub: ['Move him to another device', '换设备也能接着养'], awake: false, act: function () { M.saveCode(M.start); } }] });
  };

  /* ------------------------------------------------------------------ rooms: moving around, the bars on the screen */
  var roomName = root.querySelector('.pj-room'), roomDots = root.querySelector('.pj-dots'), hintEl = root.querySelector('.pj-hint');
  function roomAlert(id) {
    if (id === 'kitchen') return S.sick || S.hunger < 25 || S.dishes >= 3;
    if (id === 'bedroom') return (!S.asleep && S.energy < 20) || phoneNews();
    if (id === 'home') return hamsterLow() || canClaim();
    if (id === 'lab') return (S.research >= 100 && !S.reviewAt) || !!S.mail;
    if (id === 'workshop') return S.haDown;
    if (id === 'garage') return S.fuel < 15 || S.serviceKm >= 1000;
    return false;
  }
  function goRoom(id, side) { // side: which door he comes in by ('l' or 'r')
    if (S.job) { closeMenu(); return say('At work. Can leave in ' + jobLeft() + ' min.', '在上班呢，还有 ' + jobLeft() + ' 分钟才下班'); }
    closeMenu(); if (simon) simonStop(); if (mini) miniStop();
    if (S.scene === id) return;
    S.scene = id; hov = sel = null; act = null;
    syncScene(); var b = bounds(); if (side) jx = side === 'l' ? b[0] + 4 : b[1] - 22; idleX = tx = jx; lastInput = performance.now();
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
    else { var s = curSpot(); html = s ? '<b>' + s.icon + ' ' + L(s.en, s.zh) + '</b> · ' + L(s.ven, s.vzh) + ' <kbd>A</kbd>' : roomy() ? L('Hold ◀ ▶ to walk · tap things to use them', '按住 ◀ ▶ 走路 · 点东西互动') : L('Tap things to use them · ◀ ▶ leave', '点东西互动 · ◀ ▶ 离开'); }
    if (hintEl._h !== html) { hintEl.innerHTML = html; hintEl._h = html; }
  }
  function cycleSel(dir) { // from the thing beside him to the next one along the room
    var a = spots().filter(function (s) { return s.id !== 'jelly' || !roomy(); }).sort(function (p, q) { return p.r[0] + p.r[2] / 2 - q.r[0] - q.r[2] / 2; }); if (!a.length) return;
    var id = hov || sel || near || nearest(), i = a.findIndex(function (s) { return s.id === id; }), fresh2 = !hov && !sel && i >= 0 && !near;
    sel = a[i < 0 ? 0 : fresh2 ? i : (i + dir + a.length) % a.length].id; hov = near = null; goal = null; walk = 0; hintUI();
  }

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
    rect(0, 0, W, H, ['#2c1a55', '#0f0a24']); for (var i = 0; i < 30; i++) al(0.35 + 0.65 * Math.abs(Math.sin(t / 700 + i * 1.7)), function () { el((i * 41) % W, (i * 13) % 68 + 2, 0.24, 0.24, '#ffe7a8'); });
    glow(48, 32, 46, '#7a3fe0', 0.35); el(48, 32.5, 9, 7.4, ['#3f2a75', '#1f1442'], '#ffffff22', 0.3); txt(simon.phase === 'show' ? '👀' : simon.phase === 'guess' ? simon.step + '/' + simon.seq.length : simon.phase === 'done' ? (simon.win ? '🎉' : '😅') : 'A', 48, 32.8, 6, '#ffffff', 'center', 900);
    PADS.forEach(function (p, k) {
      var on = simon.lit === k && t < simon.until, cx = p[0] + p[2] / 2, cy = p[1] + p[3] / 2, c = p[4]; if (on) glow(cx, cy, 20, c, 0.9);
      rr(p[0], p[1] + 1, p[2], p[3], 3, shade(c, -0.65)); rr(p[0], p[1] - (on ? 0 : 0.4), p[2], p[3] - 0.4, 3, on ? [shade(c, 0.45), c] : [shade(c, -0.3), shade(c, -0.52)], on ? '#ffffff' : shade(c, -0.1), on ? 0.8 : 0.3); rr(p[0] + 1.6, p[1] + 0.7, p[2] - 3.2, 3.4, 1.7, on ? '#ffffff66' : '#ffffff1c');
      at(cx, cy, function () { po([[-2.4, 1.6], [0, -2], [2.4, 1.6]], on ? '#ffffff' : '#ffffffcc', on ? '#ffffff' : '#ffffffcc', 0.8); }, 1, k * Math.PI / 2);
    });
    var n = simon.seq.length; for (var k = 0; k < n; k++) { var dx = 48 - (n - 1) * 2.2 + k * 4.4, ok = k < simon.step; if (ok) glow(dx, 62, 3, '#4ef08a', 0.8); el(dx, 62, 1.2, 1.2, ok ? '#4ef08a' : '#ffffff33'); }
  }

  /* ------------------------------------------------------------------ controls: D-pad, A/B, MAP/MENU, keyboard, tapping the screen */
  function pad(k) {
    if ((k === 'prev' || k === 'next') && !viva && !ending) { if (simon) simonStop(); if (mini) miniStop(); closeMenu(); return stepRoom(k === 'prev' ? -1 : 1); }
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
    if (k === 'prev' || k === 'next') return stepRoom(k === 'prev' ? -1 : 1);
    if (k === 'left' || k === 'right') { if (!roomy()) return stepRoom(k === 'left' ? -1 : 1); return nudge(k === 'left' ? -1 : 1); }
    if (k === 'up' || k === 'down') return cycleSel(k === 'up' ? -1 : 1);
    if (k === 'a') { var s = curSpot(); if (s) use(s); else { var n = roomy() && nearest(); if (n) use(spots().find(function (z) { return z.id === n; })); else cycleSel(1); } return; }
    if (k === 'b') { if (goal) { goal = null; return; } if (sel || hov) { sel = hov = null; hintUI(); return; } return pat(); }
    if (k === 'start') return M.start();
    if (k === 'select') return M.map();
  }
  function canWalk() { return roomy() && !frozen() && !busy(); }
  function nudge(dir) { if (!canWalk()) return; sel = hov = null; walkTo(jx + dir * 9); goal.nudge = true; }
  function walkOn(dir) { if (!canWalk()) return false; sel = hov = null; goal = reach = null; walk = dir; hintUI(); return true; }
  root.querySelectorAll('[data-pad]').forEach(function (b) {
    var k = b.dataset.pad, dir = k === 'left' ? -1 : k === 'right' ? 1 : 0, t0 = 0, held = false;
    // a tiny buzz under the thumb, like real buttons (phones that support it; touch only)
    b.addEventListener('pointerdown', function (e) { if (e.pointerType === 'touch' && navigator.vibrate) try { navigator.vibrate(8); } catch (x) {} sfx(k === 'a' ? 'ok' : k === 'b' ? 'back' : 'tap'); });
    if (dir) { // hold to keep walking, tap for a few steps
      b.addEventListener('pointerdown', function (e) { if (e.button) return; t0 = performance.now(); held = walkOn(dir); if (held) try { b.setPointerCapture(e.pointerId); } catch (x) {} });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { b.addEventListener(n, function () { if (walk === dir) walk = 0; }); });
      b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    }
    b.addEventListener('click', function () { if (dir && held) { held = false; if (performance.now() - t0 < 180) nudge(dir); return; } pad(k); });
  });
  var walkKey = '';
  function keyStop() { if (walkKey) { walkKey = ''; walk = 0; } }
  root.addEventListener('keyup', function (e) { if (KEYS[e.key] === walkKey) keyStop(); });
  window.addEventListener('blur', function () { keyStop(); walk = 0; });
  var KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Escape: 'b', Backspace: 'b', x: 'b', X: 'b', z: 'a', Z: 'a', Enter: 'a', ' ': 'a', m: 'start', M: 'start' };
  root.addEventListener('keydown', function (e) {
    var k = KEYS[e.key];
    if (!k || e.altKey || e.ctrlKey || e.metaKey || !e.target.closest('.pj-device')) return;
    if ((e.key === 'Enter' || e.key === ' ') && e.target.tagName === 'BUTTON' && !e.target.dataset.pad) return; // let real buttons click themselves
    e.preventDefault(); if (!e.repeat) sfx(k === 'a' ? 'ok' : k === 'b' ? 'back' : 'tap'); if ((k === 'left' || k === 'right') && !simon && !mini && menu.hidden && roomy()) { if (!e.repeat || !walk) if (walkOn(k === 'left' ? -1 : 1)) walkKey = k; return; }
    pad(k);
  });
  window.pocketJellyCheat = toggleCheat; // the site terminal's hidden "ojbk" command calls this
  function worldPt(e) { var r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W + (simon || mini || !roomy() ? 0 : camX), (e.clientY - r.top) / r.height * H]; }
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
    if (s) { if (s.id !== 'jelly') sel = s.id; use(s); } else if (canWalk() && p[1] > 40) { sel = null; walkTo(p[0] - 9); }
  });
  root.querySelector('.pj-reset').addEventListener('click', function () {
    if (!confirm(isZh() ? '确定要重新开始吗？口袋金桔会回到第一天。' : 'Start over? Pocket Jelly goes back to day one.')) return;
    S = fresh(); act = null; closeMenu(); if (simon) simonStop(); if (mini) miniStop(); hov = sel = null; lastPat = 0; sceneWas = ''; walk = 0; syncScene(); save(); render(); say("Hi! I'm Pocket Jelly 👋", '你好！我是口袋金桔 👋');
  });


  /* ------------------------------------------------------------------ side panel: today's tasks */
  var todayEl = root.querySelector('.pj-today-list');
  var plansEl = root.querySelector('.pj-plans-list');
  function plansUI() {
    if (!plansEl) return;
    var html = plans().map(function (x) { return '<li><button type="button" data-plan="' + x.id + '"' + (x.on ? ' class="on"' : '') + '><i aria-hidden="true">' + x.icon + '</i><span><b>' + L(x.en, x.zh) + '</b><small>' + L(x.sub[0], x.sub[1]) + '</small></span></button></li>'; }).join('');
    if (plansEl._h === html) return; var f = plansEl.contains(document.activeElement) && document.activeElement.dataset.plan;
    plansEl.innerHTML = html; plansEl._h = html; if (f) plansEl.querySelector('[data-plan="' + f + '"]').focus({ preventScroll: true });
  }
  if (plansEl) plansEl.addEventListener('click', function (e) {
    var b = e.target.closest('[data-plan]'); if (!b || ending || viva) return;
    if (simon) simonStop(); if (mini) miniStop();
    bubble.hidden = true; M[b.dataset.plan](); var box = root.querySelector('.pj-screen-wrap'), y = box.getBoundingClientRect();
    if (y.top < 60 || y.bottom > innerHeight) box.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });
  function todayUI() {
    plansUI();
    if (!todayEl) return;
    var d = daily(), rows = [['🍜', 'Eat twice', '吃两顿饭', d.feed, 2], ['💻', 'Study twice', '学习两次', d.study, 2], ['🎮', 'Play once', '玩一次', d.play, 1]];
    var html = rows.map(function (x) { var n = Math.min(x[3], x[4]); return '<li class="' + (n >= x[4] ? 'done' : '') + '"><span>' + x[0] + ' ' + L(x[1], x[2]) + '</span><b>' + n + '/' + x[4] + '</b></li>'; }).join('') +
      '<li class="reward' + (d.claimed ? ' done' : canClaim() ? ' ready' : '') + '"><span>🎁 ' + L(d.claimed ? 'Reward claimed' : canClaim() ? 'Reward ready: tap the calendar' : 'Reward: ' + nextReward() + ' coins', d.claimed ? '奖励已领取' : canClaim() ? '奖励可以领了：去点日历' : '奖励：' + nextReward() + ' 金币') + (streakNow() > 1 ? ' · 🔥 ' + streakNow() : '') + '</span></li>';
    if (todayEl._h !== html) { todayEl.innerHTML = html; todayEl._h = html; }
  }


  /* ---- side panel: his personality (fixed, a game setting) and what he has been up to */
  // only what is waiting for you, so that the mark goes once you have looked: a reply, friends' new posts, a birthday
  function phoneNews() { return chatWaiting() || momentsNew() > 0 || bdayDue().length > 0; }
  function personaUI() {
    var el = root.querySelector('.pj-persona-list'); if (!el) return;
    el.innerHTML = PERSONA.map(function (p) { return '<li><span>' + L(p[1], p[2]) + '</span><span class="pj-bar"><i style="width:' + p[3] + '%"></i></span><b>' + p[3] + '</b></li>'; }).join('');
  }
  // back after a few hours: a card of what he got up to on his own
  function awaySummary(was) {
    var evs = S.log.filter(function (e) { return e.t > was.t; }), hrs = Math.round((Date.now() - was.t) / HOUR);
    if (!evs.length) return;
    var count = function (k) { return evs.filter(function (e) { return e.k === k; }).length; };
    var bits = [[count('eat'), '🍜', 'meal', 'meals', '顿饭'], [count('study'), '💻', 'study session', 'study sessions', '次科研'], [count('buy') + count('parcel'), '🛒', 'shopping trip', 'shopping trips', '次购物'], [count('friend'), '💬', 'chat', 'chats', '次聊天'], [count('out'), '🚗', 'outing', 'outings', '次出门']]
      .filter(function (b) { return b[0]; }).map(function (b) { return b[1] + ' ' + L(b[0] + ' ' + (b[0] === 1 ? b[2] : b[3]), b[0] + ' ' + b[4]); }).join(' · ');
    var dc = S.coins - was.coins, nums = '🪙 ' + (dc ? was.coins + ' → ' + S.coins + ' (' + (dc > 0 ? '+' : '') + dc + ')' : S.coins) + (S.grads > was.grads ? ' · 🎓 ' + L('graduated!', '毕业了！') : ' · 🎓 ' + L('PhD ', '博士 ') + Math.floor(was.phd) + '% → ' + Math.floor(S.phd) + '%');
    var lines = evs.filter(function (e) { return e.k !== 'wake' && e.k !== 'sleep'; }).slice(-5).reverse().map(function (e) { return '<small>' + hm(e.t) + '</small> ' + (LOG_ICON[e.k] || '•') + ' ' + L(cap(e.en), e.zh); });
    showMenu({ fn: null, icon: '👋', en: 'While you were away · ' + hrs + ' h', zh: '你不在的这 ' + hrs + ' 小时', cols: 1,
      info: [bits || L('A quiet one.', '过得挺安静。'), nums].concat(lines.length ? ['<span class="pj-away">' + lines.join('<br>') + '</span>'] : []),
      items: [{ icon: '👍', en: 'Got it', zh: '知道了', awake: false, close: true, act: function () {} }] });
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
        var dlt = S.coins - lastCoins, fx = h('span', 'pj-coin-fx' + (dlt < 0 ? ' neg' : ''), (dlt > 0 ? '+' : '') + dlt, coinPill); sfx(dlt > 0 ? 'coin' : 'spend');
        setTimeout(function () { fx.remove(); }, 1100);
      }
      lastCoins = S.coins;
    }
    hudPapers.textContent = S.papers;
    var w = { clear: hourKind() === 'night' ? ['🌙 Clear', '🌙 晴'] : ['☀️ Sunny', '☀️ 晴'], rain: ['🌧️ Rain', '🌧️ 雨'], cloud: ['☁️ Cloudy', '☁️ 阴'], snow: ['❄️ Snow', '❄️ 雪'] }[S.weather] || ['☀️ Sunny', '☀️ 晴'];
    var wh = L(w[0], w[1]) + ' · ' + L('🏠 ' + S.temperature.toFixed(0) + '° inside', '🏠 室内 ' + S.temperature.toFixed(0) + '°'); // the degrees are his room, not outside
    if (hudWeather.innerHTML !== wh) hudWeather.innerHTML = wh;
    if (lastAv !== S.outfit) { lastAv = S.outfit; var g, face = avatar(S.outfit, true); avCv.width = face.width; avCv.height = face.height; g = avCv.getContext('2d'); g.drawImage(face, 0, 0); }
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
  var was = { t: S.last, coins: S.coins, phd: S.phd, grads: S.grads };
  catchUp(away);
  S.last = Date.now();
  checks(true); lifeTick(S.last, true);
  if (S.asleep) S.scene = 'bedroom';
  personaUI(); logUI();
  Object.keys(CHATS).forEach(function (id) { if (live(id)) pump(id); });
  render(); save();
  if (firstVisit) say("Hi! I'm Pocket Jelly 👋 Hold ◀ ▶ to walk me around!", '你好！我是口袋金桔 👋 按住 ◀ ▶ 带我走走吧！', 4000);
  else if (S.asleep) say(ASLEEP[0], ASLEEP[1]);
  else if (away > 2 * DAY) say('Hello? Did you forget about me?', '人呢？把我忘了？', 3600);
  else if (away > HOUR) say("Yo babe, you're back!", '哟宝贝儿，你回来啦！', 3200);
  if (!firstVisit && away > 3 * HOUR) setTimeout(function () { if (menu.hidden && !viva && !ending) awaySummary(was); }, 2600);
  if (!firstVisit && away > 6 * HOUR) setTimeout(function () { toast('📔 He wrote in his diary. Check his phone.', '📔 他写了日记，去手机里看看'); }, 3800);
  requestAnimationFrame(loop);
})();
