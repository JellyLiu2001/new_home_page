// Easter eggs on the Life home page. Progress is kept in localStorage; the footer counter shows it.
(function () {
  var root = document.documentElement;
  var zh = function () { return root.getAttribute('data-lang') === 'zh'; };
  var T = function (en, cn) { return zh() ? cn : en; };
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  // ---- toast ----
  var toast = document.createElement('div'); toast.className = 'egg-toast'; toast.setAttribute('role', 'status');
  document.body.appendChild(toast);
  var tTimer;
  function say(text, ms) {
    toast.textContent = text; toast.classList.add('on');
    clearTimeout(tTimer); tTimer = setTimeout(function () { toast.classList.remove('on'); }, ms || 3200);
  }
  function hit(id, line) {
    var r = window.JellyEggs ? JellyEggs.hit(id) : { first: false };
    say((r.first ? '🥚 ' + r.n + '/' + r.total + ' · ' : '') + (line || (r.egg ? T(r.egg.en, r.egg.zh) : '')), r.first ? 4200 : 3000);
  }

  // ---- emoji rain ----
  function rain(chars, n) {
    if (reduce) return;
    var box = document.createElement('div'); box.className = 'egg-rain'; box.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < n; i++) {
      var s = document.createElement('span');
      s.textContent = chars[i % chars.length];
      s.style.left = Math.random() * 100 + 'vw';
      s.style.fontSize = 18 + Math.random() * 22 + 'px';
      s.style.animationDuration = 2.2 + Math.random() * 1.8 + 's';
      s.style.animationDelay = Math.random() * 1.2 + 's';
      box.appendChild(s);
    }
    document.body.appendChild(box);
    setTimeout(function () { box.remove(); }, 5600);
  }

  // ---- tap N times quickly ----
  function taps(el, n, fn) {
    if (!el) return;
    var c = 0, last = 0;
    el.addEventListener('click', function (e) {
      var now = Date.now(); c = now - last < 600 ? c + 1 : 1; last = now;
      if (c >= n) { c = 0; fn(e); }
    });
  }

  // 1. Jellyfish bloom: Jelly as in jellyfish, not jello
  function wobble() {
    if (window.Jellyfish) Jellyfish.bloom(innerWidth < 700 ? 10 : 18);
    hit('jelly', T('Jelly as in jellyfish — not jello.', 'Jelly 是海蜇（jellyfish）的 Jelly，不是果冻！'));
  }

  // 1b. Why "Jelly"? A card about the nickname 海蜇
  function why() {
    if (document.querySelector('.jf-card')) return;
    var o = document.createElement('div'); o.className = 'jf-card'; o.setAttribute('role', 'dialog');
    var d = document.createElement('div');
    d.innerHTML = (window.Jellyfish ? Jellyfish.svg(1) : '') + '<h3></h3><p></p><p></p><p class="eq">海蜇 = jellyfish → Jelly</p>';
    d.querySelector('h3').innerHTML = T('Why <em>“Jelly”</em>?', '为什么叫 <em>Jelly</em>？');
    var ps = d.querySelectorAll('p');
    ps[0].textContent = T('My friends call me 海蜇 (hǎizhé). It means jellyfish.', '朋友们都叫我“海蜇”，英文就是 jellyfish。');
    ps[1].textContent = T('So Jelly is short for jellyfish. Nothing to do with jello.', '所以 Jelly 是 jellyfish 的 Jelly，跟果冻一点关系都没有。');
    var x = document.createElement('button'); x.type = 'button'; x.className = 'egg-x'; x.textContent = '×'; x.setAttribute('aria-label', T('Close', '关闭'));
    d.appendChild(x); o.appendChild(d); document.body.appendChild(o);
    var close = function () { o.remove(); document.removeEventListener('keydown', esc); };
    var esc = function (e) { if (e.key === 'Escape') close(); };
    x.addEventListener('click', close); o.addEventListener('click', function (e) { if (e.target === o) close(); });
    document.addEventListener('keydown', esc); x.focus();
    hit('haizhe', T('海蜇 → jellyfish → Jelly.', '海蜇 → jellyfish → Jelly。'));
  }
  Array.prototype.forEach.call(document.querySelectorAll('.friend-q figcaption'), function (fc) {
    if (!/海蜇|Haizhe/.test(fc.textContent)) return;
    fc.classList.add('egg-haizhe'); fc.setAttribute('role', 'button'); fc.tabIndex = 0;
    fc.addEventListener('click', function (e) { e.stopPropagation(); why(); });
    fc.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); why(); } });
  });

  // 1c. Deep-sea mode: the pet jellyfish (jelly.js) tells us when it is poked five times
  document.addEventListener('jelly-egg', function (e) {
    if (e.detail && e.detail.id === 'glow') {
      if (e.detail.on) hit('glow', T('Deep-sea mode. Poke the jellyfish five times again to surface.', '深海模式已开启。再戳海蜇五下就浮上水面。'));
      else say(T('Back to the surface.', '浮上水面啦。'));
    }
  });
  taps(document.querySelector('.hero h1'), 5, wobble);

  // 2. The laziest person
  var zz = document.querySelectorAll('.egg-zz');
  Array.prototype.forEach.call(zz, function (z) {
    z.setAttribute('role', 'button'); z.tabIndex = 0;
    var go = function () {
      if (document.querySelector('.egg-sleep')) return;
      var o = document.createElement('div'); o.className = 'egg-sleep';
      o.innerHTML = '<div><b>Z</b><b>z</b><b>z</b></div><p></p>';
      o.querySelector('p').textContent = T('Lazy mode. Tap anywhere to wake me up.', '懒人模式已开启。点任意地方叫醒我。');
      document.body.appendChild(o);
      var wake = function () { o.remove(); hit('lazy', T('Fine, I am up… five more minutes?', '好吧好吧醒了……再睡五分钟行不行？')); };
      setTimeout(function () { o.addEventListener('click', wake); }, 400);
    };
    z.addEventListener('click', go);
    z.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
  });

  // 3. Spice pork
  function spicy() { rain(['🌶️', '🌶️', '🥩', '🔥'], 36); hit('spicy', T('Spice pork is served. Mind the chillies.', '水煮肉片出锅！小心辣椒。')); }
  var bowl = document.querySelector('.badge-ring span');
  if (bowl) { bowl.classList.add('egg-bowl'); bowl.addEventListener('click', function (e) { e.stopPropagation(); spicy(); }); }

  // 4. Audi rings
  function audi() {
    if (!reduce) {
      var r = document.createElement('div'); r.className = 'egg-rings'; r.setAttribute('aria-hidden', 'true');
      r.innerHTML = '<i></i><i></i><i></i><i></i>';
      document.body.appendChild(r); setTimeout(function () { r.remove(); }, 4200);
    }
    hit('audi', T('2013 Audi A4: 200k km, four owners, still going.', '2013 款 Audi A4：20 万公里，四任车主，照样能跑。'));
  }
  var km = document.querySelector('.count[data-to="200"]');
  if (km) taps(km.closest('b'), 3, audi);

  // 5. 8-bit mode (Konami code) + typed words
  var KONAMI = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a'];
  var seq = [], buf = '';
  document.addEventListener('keydown', function (e) {
    var t = e.target;
    if (t && (t.isContentEditable || /^(input|textarea|select)$/i.test(t.tagName))) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var k = (e.key || '').toLowerCase();
    seq.push(k); if (seq.length > KONAMI.length) seq.shift();
    if (seq.join() === KONAMI.join()) {
      seq = [];
      var on = root.classList.toggle('egg-8bit');
      if (on) hit('retro', T('8-bit mode on. Enter the code again to leave.', '8-bit 模式已开启，再输一次秘籍退出。'));
      else say(T('Back to 2026.', '回到 2026 年。'));
    }
    if (k.length === 1) {
      buf = (buf + k).slice(-8);
      if (/haizhe$/.test(buf)) { buf = ''; why(); }
      else if (/jelly$/.test(buf)) { buf = ''; wobble(); }
      else if (/audi$/.test(buf)) { buf = ''; audi(); }
      else if (/spicy$/.test(buf)) { buf = ''; spicy(); }
    }
  });

  // 6. Night owl
  var h = new Date().getHours();
  if (h < 5) setTimeout(function () {
    hit('night', T('It is ' + h + ' am. Still up? Pocket Jelly went to bed ages ago.', '凌晨 ' + h + ' 点了还不睡？口袋金桔早就睡了。'));
  }, 2500);

  // 7. Read every letter
  var env = document.querySelector('.friends');
  if (env) env.addEventListener('click', function () {
    setTimeout(function () {
      var all = env.querySelectorAll('.friend-q.env'), open = env.querySelectorAll('.friend-q.env.open');
      if (all.length && open.length === all.length && !env._eggDone) {
        env._eggDone = true; rain(['💌', '❤️', '💗'], 30);
        hit('letters', T('Every letter read. Thank you, all of you.', '所有的信都拆完了。谢谢你们每一个人。'));
      }
    }, 50);
  });

  // 8. A peeking kumquat after 40 s without moving
  var idle, peek = null;
  function arm() {
    clearTimeout(idle);
    if (peek) return;
    idle = setTimeout(function () {
      if (document.hidden) return arm();
      peek = document.createElement('button'); peek.type = 'button'; peek.className = 'egg-peek';
      peek.textContent = '🍊'; peek.setAttribute('aria-label', T('A kumquat is peeking', '一个金桔在偷看'));
      document.body.appendChild(peek);
      requestAnimationFrame(function () { peek.classList.add('on'); });
      peek.addEventListener('click', function () {
        peek.classList.add('caught');
        hit('kumquat', T('Caught me. I was just checking you were still here.', '被你发现了！我只是看看你还在不在。'));
        setTimeout(function () { peek.remove(); peek = null; arm(); }, 900);
      });
      setTimeout(function () { if (peek && !peek.classList.contains('caught')) { peek.remove(); peek = null; arm(); } }, 9000);
    }, 40000);
  }
  ['pointermove', 'keydown', 'scroll', 'touchstart'].forEach(function (ev) { window.addEventListener(ev, arm, { passive: true }); });
  arm();

  // 9. End credits
  var copy = document.querySelector('.footer .copy');
  var CREDITS = [
    ['A Jelly production', '金桔出品'],
    ['Directed by — Jelly', '导演 —— Jelly'],
    ['Starring — Jelly', '主演 —— Jelly'],
    ['Cooking — Jelly, and a lot of chillies', '掌勺 —— Jelly，以及很多辣椒'],
    ['Transport — a 2013 Audi A4 and a white Honda Jazz', '交通 —— 2013 款 Audi A4 和一台白色飞度'],
    ['Soundtrack — a stack of Walkmans', '配乐 —— 一摞随身听'],
    ['Marine consultant — one small jellyfish', '海洋顾问 —— 一只小海蜇'],
    ['Special thanks — Mum', '特别鸣谢 —— 妈妈'],
    ['— every friend who wrote me a letter', '—— 每一位给我写过信的朋友'],
    ['— the friend with the white BMW', '—— 开白色宝马的朋友'],
    ['— my first travel buddy from Xiaohongshu', '—— 小红书上认识的第一位旅行搭子'],
    ['— everyone who left a message', '—— 每一位留过言的你'],
    ['No kumquats were harmed in the making of this site.', '本网站制作过程中没有金桔受到伤害。'],
    ['Thanks for scrolling this far.', '谢谢你看到这里。']
  ];
  function credits() {
    if (document.querySelector('.egg-credits')) return;
    var o = document.createElement('div'); o.className = 'egg-credits';
    var roll = document.createElement('div'); roll.className = 'egg-roll';
    CREDITS.forEach(function (c, i) { var p = document.createElement('p'); if (i === 0 || i === CREDITS.length - 1) p.className = 'big'; p.textContent = T(c[0], c[1]); roll.appendChild(p); });
    o.appendChild(roll);
    var x = document.createElement('button'); x.type = 'button'; x.className = 'egg-x'; x.textContent = '×'; x.setAttribute('aria-label', T('Close', '关闭'));
    o.appendChild(x); document.body.appendChild(o);
    var close = function () { o.remove(); };
    x.addEventListener('click', close);
    roll.addEventListener('animationend', close);
    if (reduce) roll.style.animation = 'none';
    hit('credits');
  }
  if (copy) { copy.classList.add('egg-copy'); taps(copy, 5, credits); }

  // Guestbook: a message that mentions 海蜇 / jellyfish brings a bloom of jellyfish
  var gbForm = document.querySelector('#guestbook .gb-form');
  if (gbForm) gbForm.addEventListener('submit', function () {
    var v = Array.prototype.map.call(gbForm.querySelectorAll('textarea, input[type=text]'), function (x) { return x.value; }).join(' ');
    if (/海蜇|水母|jelly ?fish|haizhe/i.test(v) && window.Jellyfish) {
      setTimeout(function () { Jellyfish.bloom(innerWidth < 700 ? 10 : 18); hit('seamail', T('A message from the sea 🪼', '来自大海的留言 🪼')); }, 600);
    }
  }, true);

  document.addEventListener('jelly-eggs-reset', function () { if (env) env._eggDone = false; });
})();
