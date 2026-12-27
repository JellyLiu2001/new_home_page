// Jellyfish bits for the Life side. "Jelly" is short for jellyfish (海蜇), not jello.
// - window.Jellyfish.svg(): a little jellyfish drawing, reused by the moving background and the eggs
// - a pet jellyfish drifting in the bottom-left corner that talks when you poke it
// - poke it five times quickly for deep-sea mode (an easter egg on the Life home)
(function () {
  var root = document.documentElement;
  var T = function (en, zh) { return root.getAttribute('data-lang') === 'zh' ? zh : en; };
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var PAL = [['#ff9f1c', '#ffe2a8'], ['#4cc9f0', '#c9f4ff'], ['#3ddc97', '#c8ffe6'], ['#ff5964', '#ffc9cc'], ['#b388ff', '#eadcff']];
  var uid = 0;

  function svg(i, face) {
    var p = PAL[(i == null ? Math.floor(Math.random() * PAL.length) : i) % PAL.length], id = 'jfg' + (++uid);
    return '<svg class="jf" viewBox="0 0 60 92" aria-hidden="true"><defs><radialGradient id="' + id + '" cx="45%" cy="30%" r="70%">' +
      '<stop offset="0" stop-color="' + p[1] + '"/><stop offset="1" stop-color="' + p[0] + '"/></radialGradient></defs>' +
      '<g class="jf-tent" fill="none" stroke="' + p[0] + '" stroke-width="3" stroke-linecap="round">' +
      '<path d="M15 34q-5 10 0 20t0 22"/><path d="M25 35q5 11 0 22t0 24"/><path d="M35 35q-5 11 0 22t0 24"/><path d="M45 34q5 10 0 20t0 22"/></g>' +
      '<g class="jf-bell"><path d="M5 34C5 14 17 4 30 4s25 10 25 30c-4-3-7 2-11-1-4 3-7-2-11 1-3-3-7 2-11-1-4 3-7-2-11 1-3-3-6 2-6 0z" fill="url(#' + id + ')"/>' +
      '<ellipse cx="20" cy="15" rx="6" ry="3.2" fill="#fff" opacity=".6" transform="rotate(-28 20 15)"/>' +
      (face === false ? '' : '<circle cx="23" cy="23" r="2.2" fill="#15131c"/><circle cx="37" cy="23" r="2.2" fill="#15131c"/><path d="M27 27.5q3 3 6 0" fill="none" stroke="#15131c" stroke-width="1.6" stroke-linecap="round"/>') +
      '</g></svg>';
  }

  // jellyfish rising up the screen
  function bloom(n) {
    if (reduce) return;
    var box = document.createElement('div'); box.className = 'jf-bloom'; box.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < n; i++) {
      var s = document.createElement('span');
      s.innerHTML = svg(i);
      s.style.left = (Math.random() * 96) + 'vw';
      s.style.width = (28 + Math.random() * 56).toFixed(0) + 'px';
      s.style.animationDuration = (5 + Math.random() * 4).toFixed(1) + 's';
      s.style.animationDelay = (Math.random() * 1.6).toFixed(2) + 's';
      s.style.setProperty('--sway', ((Math.random() < .5 ? -1 : 1) * (20 + Math.random() * 60)).toFixed(0) + 'px');
      box.appendChild(s);
    }
    document.body.appendChild(box);
    setTimeout(function () { box.remove(); }, 11500);
  }

  // a few bubbles from a point on screen
  function bubbles(x, y, n) {
    if (reduce) return;
    for (var i = 0; i < (n || 6); i++) {
      var b = document.createElement('i'); b.className = 'jf-bubble'; b.setAttribute('aria-hidden', 'true');
      var r = 5 + Math.random() * 9;
      b.style.cssText = 'left:' + (x + (Math.random() - .5) * 40) + 'px;top:' + y + 'px;width:' + r + 'px;height:' + r + 'px;animation-delay:' + (Math.random() * .4).toFixed(2) + 's';
      document.body.appendChild(b);
      setTimeout(function (el) { el.remove(); }.bind(null, b), 2400);
    }
  }

  window.Jellyfish = { svg: svg, bloom: bloom, bubbles: bubbles };
  if (document.body.getAttribute('data-site') !== 'life') return;

  // ---- a jellyfish hanging off the hero polaroid (Life home) ----
  var photo = document.querySelector('.page-life .hero-photo');
  if (photo) {
    var hang = document.createElement('span'); hang.className = 'jf-hang'; hang.setAttribute('aria-hidden', 'true');
    hang.innerHTML = svg(1);
    photo.appendChild(hang);
    hang.addEventListener('click', function (e) { e.stopPropagation(); var r = hang.getBoundingClientRect(); bubbles(r.left + r.width / 2, r.top + 10, 7); });
  }

  // ---- deep-sea mode ----
  var sea = null;
  function deep(on) {
    root.classList.toggle('jf-deep', on);
    if (on && !sea) {
      sea = document.createElement('div'); sea.className = 'jf-sea'; sea.setAttribute('aria-hidden', 'true');
      for (var i = 0; i < (innerWidth < 700 ? 30 : 60); i++) {
        var d = document.createElement('i');
        d.style.cssText = 'left:' + (Math.random() * 100) + '%;top:' + (Math.random() * 100) + '%;animation-duration:' + (8 + Math.random() * 14).toFixed(1) + 's;animation-delay:-' + (Math.random() * 20).toFixed(1) + 's;opacity:' + (.25 + Math.random() * .6).toFixed(2);
        sea.appendChild(d);
      }
      for (var j = 0; j < (innerWidth < 700 ? 3 : 6); j++) {
        var g = document.createElement('span'); g.className = 'jf-glow';
        g.innerHTML = svg(j + 1, false);
        g.style.cssText = 'left:' + (5 + Math.random() * 85) + '%;width:' + (40 + Math.random() * 60).toFixed(0) + 'px;animation-duration:' + (18 + Math.random() * 16).toFixed(1) + 's;animation-delay:-' + (Math.random() * 30).toFixed(1) + 's';
        sea.appendChild(g);
      }
      document.body.insertBefore(sea, document.body.firstChild);
    }
    if (!on && sea) { sea.remove(); sea = null; }
  }

  // ---- the pet ----
  var LINES = [
    ['Hi! Jelly as in jellyfish — not jello.', '你好！Jelly 是海蜇的 Jelly，不是果冻。'],
    ['My friends call me 海蜇. That is “jellyfish”.', '朋友们都叫我海蜇，英文就是 jellyfish。'],
    ['95% water, 100% chill.', '95% 是水，100% 躺平。'],
    ['No brain, no heart, still having a great day.', '没有脑子也没有心，照样开开心心。'],
    ['Jellyfish have been drifting around for over 500 million years.', '水母在海里漂了五亿多年了。'],
    ['One kind of jellyfish can turn itself young again. Goals.', '有一种水母能返老还童，这就是我的目标。'],
    ['I do not swim. I just go with the flow.', '我不游泳，我只是随波逐流。'],
    ['Poke me a few more times, quickly…', '再快点多戳我几下……']
  ];
  var pet = document.createElement('button');
  pet.type = 'button'; pet.className = 'jf-pet';
  pet.setAttribute('aria-label', 'Jellyfish / 海蜇');
  pet.innerHTML = '<span class="jf-body">' + svg(0) + '</span><span class="jf-say" aria-live="polite"></span>';
  if (document.body.classList.contains('page-life')) document.body.appendChild(pet); // the floating jellyfish lives on the Life home only
  var sayEl = pet.querySelector('.jf-say'), li = Math.floor(Math.random() * (LINES.length - 1)), sayT, taps = 0, last = 0;
  // between midnight and 5 am the jellyfish is asleep; the first poke wakes it up
  var hr = new Date().getHours();
  if (hr < 5 || /[?&]night/.test(location.search)) {
    pet.classList.add('asleep');
    var z = document.createElement('span'); z.className = 'jf-z'; z.setAttribute('aria-hidden', 'true'); z.innerHTML = '<b>z</b><b>z</b><b>Z</b>';
    pet.appendChild(z);
  }
  pet.addEventListener('click', function () {
    if (pet.classList.contains('asleep')) {
      pet.classList.remove('asleep');
      sayEl.textContent = T('Huh? I was asleep… it is ' + (hr < 5 ? hr : 3) + ' am, you should be too.', '嗯？我睡着了……现在都凌晨 ' + (hr < 5 ? hr : 3) + ' 点了，你也该睡了。');
      pet.classList.add('talk'); clearTimeout(sayT);
      sayT = setTimeout(function () { pet.classList.remove('talk'); }, 3400);
      eggHit('sleepy');
      return;
    }
    var now = Date.now(); taps = now - last < 600 ? taps + 1 : 1; last = now;
    var r = pet.getBoundingClientRect(); bubbles(r.left + r.width / 2, r.top, 5);
    pet.classList.remove('boop'); void pet.offsetWidth; pet.classList.add('boop');
    if (taps >= 5) {
      taps = 0;
      var on = !root.classList.contains('jf-deep');
      deep(on);
      sayEl.textContent = on ? T('Down we go… 🌊', '我们潜下去吧…… 🌊') : T('Back to the surface!', '浮上水面啦！');
      document.dispatchEvent(new CustomEvent('jelly-egg', { detail: { id: 'glow', on: on } }));
      if (on) eggHit('glow');
    } else {
      sayEl.textContent = T(LINES[li][0], LINES[li][1]); li = (li + 1) % LINES.length;
    }
    pet.classList.add('talk'); clearTimeout(sayT);
    sayT = setTimeout(function () { pet.classList.remove('talk'); }, 3400);
  });

  // ---- easter-egg registry for the whole site, with a counter next to the pet ----
  // Every script records a find with JellyEggs.hit(id). Pages without this file (entry page, 404, work pages)
  // write the same localStorage key directly.
  var EGG_KEY = 'jelly-eggs';
  var HOME = ['Life home', '生活首页'], ANY = ['Any Life page', '生活区任意页面'];
  var EGGS = [
    { id: 'jelly',   en: 'Jellyfish bloom',       zh: '海蜇出没',       w: HOME, hint: ['Type my name, or tap it five times.', '打出我的名字，或者连点它五下。'] },
    { id: 'haizhe',  en: 'Why “Jelly”?',          zh: '为什么叫 Jelly', w: HOME, hint: ['Type my nickname in pinyin, or find the letter that uses it.', '用拼音打出我的外号，或者找到用这个外号叫我的那封信。'] },
    { id: 'lazy',    en: 'The laziest person',    zh: '全世界最懒的人', w: HOME, hint: ['Somebody up top looks sleepy.', '上面有个表情看起来很困。'] },
    { id: 'spicy',   en: 'Spice pork',            zh: '水煮肉片出锅',   w: HOME, hint: ['Something in the badge smells good.', '徽章里有个东西很香。'] },
    { id: 'audi',    en: '200k km and going',     zh: '20 万公里',      w: HOME, hint: ['Type the make of my old car.', '打出我那台老车的牌子。'] },
    { id: 'retro',   en: '8-bit mode',            zh: '8-bit 模式',     w: HOME, hint: ['↑ ↑ ↓ ↓ ← → ← → B A (keyboard)', '↑ ↑ ↓ ↓ ← → ← → B A（键盘）'] },
    { id: 'night',   en: 'Night owl',             zh: '夜猫子',         w: HOME, hint: ['Visit between midnight and 5 am.', '凌晨 0 点到 5 点之间来一次。'] },
    { id: 'letters', en: 'Read every letter',     zh: '信都拆完了',     w: HOME, hint: ['Open every envelope.', '把所有信封都拆开。'] },
    { id: 'kumquat', en: 'A peeking kumquat',     zh: '偷看的金桔',     w: HOME, hint: ['Sit still on the page for a while.', '在页面上安静待一会儿。'] },
    { id: 'credits', en: 'End credits',           zh: '片尾字幕',       w: HOME, hint: ['Tap the © line at the bottom five times.', '连点最底下的 © 那行五下。'] },
    { id: 'seamail', en: 'A message from the sea', zh: '来自大海的留言', w: HOME, hint: ['Mention my nickname in the guestbook.', '在留言板里提到我的外号。'] },
    { id: 'glow',    en: 'Deep-sea mode',         zh: '深海模式',       w: HOME, hint: ['The little jellyfish in the corner likes being poked. A lot.', '角落里的小海蜇喜欢被戳，多戳几下。'] },
    { id: 'sleepy',  en: 'Wake the jellyfish',    zh: '叫醒小海蜇',     w: HOME, hint: ['Between midnight and 5 am the little jellyfish sleeps. Poke it.', '凌晨 0–5 点小海蜇在睡觉，戳醒它。'] },
    { id: 'sudo',    en: 'sudo hire jelly',       zh: '超级权限',       w: ANY,  hint: ['Open the terminal with the ` key and use root to hire me.', '按 ` 键打开终端，用 root 权限雇我。'] },
    { id: 'season',  en: 'Festive',               zh: '过节啦',         w: ANY,  hint: ['Come back at Christmas, on 16 October or at Chinese New Year.', '圣诞、10 月 16 日或者春节再来看看。'] },
    { id: 'film',    en: 'Film mode',             zh: '胶片模式',       w: ['Gallery', '相册'], hint: ['Roll the dice six times in a row.', '连续摇六次骰子。'] },
    { id: 'honk',    en: 'Flash and honk',        zh: '闪灯鸣笛',       w: ['Showcase', '陈列馆'], hint: ['Tap the Audi three times.', '连点奥迪三下。'] },
    { id: 'ev',      en: 'EV mode',               zh: '纯电模式',       w: ['Showcase', '陈列馆'], hint: ['Tap the Jazz.', '点一下 Jazz。'] },
    { id: 'passport',en: 'Around the world',      zh: '环游世界',       w: ['Showcase', '陈列馆'], hint: ['Open every country on the postcard wall yourself.', '亲手打开明信片墙上的每一个国家。'] },
    { id: 'spicemax',en: 'Spice level: max',      zh: '辣度满格',       w: ['Writing', '文章'], hint: ['Read the spice pork recipe to the very end.', '把水煮肉片的做法读到最后。'] },
    { id: 'odometer',en: 'Full odometer',         zh: '里程表跑满',     w: ['Writing', '文章'], hint: ['Read the story of my car to the end.', '把我的车那篇读到最后。'] },
    { id: 'cmdr',    en: 'Commander mode',        zh: '指挥官模式',     w: ['Writing', '文章'], hint: ['On the MBTI article, type my four letters.', '在 MBTI 那篇文章里打出我的四个字母。'] },
    { id: 'spin',    en: 'Spinning jellyfish',    zh: '转圈的水母',     w: ['Entry page', '入口页'], hint: ['Wait for the glowing jellyfish to rise, then tap it.', '等发光水母升起来，点它。'] },
    { id: 'wish',    en: 'Make a wish',           zh: '流星许愿',       w: ['Entry page', '入口页'], hint: ['Tap a shooting star.', '点一颗流星。'] },
    { id: 'lost',    en: 'Lost at sea',           zh: '迷路了',         w: ['Anywhere', '任何地方'], hint: ['Visit a page that does not exist.', '访问一个不存在的页面。'] }
  ];
  function eggLoad() { try { return JSON.parse(localStorage.getItem(EGG_KEY)) || {}; } catch (e) { return {}; } }
  var found = eggLoad();
  var eggN = function () { return EGGS.filter(function (e) { return found[e.id]; }).length; };
  var chip = document.createElement('button'); chip.type = 'button'; chip.className = 'egg-chip';
  chip.setAttribute('aria-haspopup', 'dialog'); chip.setAttribute('aria-expanded', 'false');
  var sheet = document.createElement('div'); sheet.className = 'egg-sheet'; sheet.hidden = true; sheet.setAttribute('role', 'dialog');
  document.body.appendChild(chip); document.body.appendChild(sheet);
  function paintChip() {
    chip.innerHTML = '🥚 <b>' + eggN() + '</b>/' + EGGS.length;
    chip.setAttribute('aria-label', T('Easter eggs found: ' + eggN() + ' of ' + EGGS.length, '已找到彩蛋 ' + eggN() + ' / ' + EGGS.length));
  }
  function paintSheet() {
    sheet.innerHTML = '';
    var h = document.createElement('div'); h.className = 'es-head';
    h.innerHTML = '<strong></strong><button type="button" class="es-x" aria-label="Close">×</button>';
    h.querySelector('strong').textContent = T('Easter eggs · ' + eggN() + ' / ' + EGGS.length + ' found', '彩蛋 · 已找到 ' + eggN() + ' / ' + EGGS.length);
    sheet.appendChild(h);
    var groups = [];
    EGGS.forEach(function (e) { var g = groups.filter(function (x) { return x.w === e.w; })[0]; if (!g) groups.push(g = { w: e.w, list: [] }); g.list.push(e); });
    groups.forEach(function (g) {
      var t = document.createElement('p'); t.className = 'es-where'; t.textContent = T(g.w[0], g.w[1]); sheet.appendChild(t);
      var ul = document.createElement('ul');
      g.list.forEach(function (e) {
        var li = document.createElement('li'); li.className = found[e.id] ? 'got' : '';
        li.textContent = found[e.id] ? '✓ ' + T(e.en, e.zh) : '？ ' + T(e.hint[0], e.hint[1]);
        ul.appendChild(li);
      });
      sheet.appendChild(ul);
    });
    if (eggN()) {
      var r = document.createElement('button'); r.type = 'button'; r.className = 'es-reset'; r.textContent = T('Reset progress', '清空进度');
      r.addEventListener('click', function () { found = {}; try { localStorage.removeItem(EGG_KEY); } catch (e) {} document.dispatchEvent(new CustomEvent('jelly-eggs-reset')); paintChip(); paintSheet(); });
      sheet.appendChild(r);
    }
    sheet.querySelector('.es-x').addEventListener('click', closeSheet);
  }
  function closeSheet() { sheet.hidden = true; chip.setAttribute('aria-expanded', 'false'); }
  chip.addEventListener('click', function (e) {
    e.stopPropagation();
    if (sheet.hidden) { found = eggLoad(); paintChip(); paintSheet(); sheet.hidden = false; chip.setAttribute('aria-expanded', 'true'); }
    else closeSheet();
  });
  document.addEventListener('click', function (e) { if (!sheet.hidden && !sheet.contains(e.target)) closeSheet(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !sheet.hidden) closeSheet(); });
  new MutationObserver(function () { paintChip(); if (!sheet.hidden) paintSheet(); }).observe(root, { attributes: true, attributeFilter: ['data-lang'] });
  window.addEventListener('storage', function (e) { if (e.key === EGG_KEY) { found = eggLoad(); paintChip(); } });
  paintChip();

  var chipT;
  function eggHit(id) {
    var egg = EGGS.filter(function (x) { return x.id === id; })[0];
    if (!egg) return { first: false, n: eggN(), total: EGGS.length };
    found = eggLoad();
    var first = !found[id];
    if (first) {
      found[id] = Date.now();
      try { localStorage.setItem(EGG_KEY, JSON.stringify(found)); } catch (e) {}
      paintChip();
      chip.setAttribute('data-plus', '+1');
      chip.classList.remove('pop'); void chip.offsetWidth; chip.classList.add('pop');
      clearTimeout(chipT); chipT = setTimeout(function () { chip.classList.remove('pop'); }, 2600);
      if (!sheet.hidden) paintSheet();
      if (eggN() === EGGS.length) setTimeout(function () {
        bloom(innerWidth < 700 ? 12 : 22);
        sayEl.textContent = T('All ' + EGGS.length + ' eggs found. You know me too well. 🥚🪼', EGGS.length + ' 个彩蛋全找到了，你太懂我了。🥚🪼');
        pet.classList.add('talk'); clearTimeout(sayT); sayT = setTimeout(function () { pet.classList.remove('talk'); }, 6000);
      }, 4400);
    }
    return { first: first, n: eggN(), total: EGGS.length, egg: egg };
  }
  window.JellyEggs = { hit: eggHit, total: EGGS.length, count: eggN };
})();
