// Life pages: small toys for the gallery and the articles.
(function () {
  function eggRec(id) { if (window.JellyEggs) return JellyEggs.hit(id); try { var f = JSON.parse(localStorage.getItem('jelly-eggs')) || {}; if (!f[id]) { f[id] = Date.now(); localStorage.setItem('jelly-eggs', JSON.stringify(f)); } } catch (e) {} }
  var root = document.documentElement;
  var T = function (en, zh) { return root.getAttribute('data-lang') === 'zh' ? zh : en; };
  var toastEl, toastT;
  function toast(msg, ms) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'egg-toast'; toastEl.setAttribute('role', 'status'); document.body.appendChild(toastEl); }
    toastEl.textContent = msg; toastEl.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('on'); }, ms || 3400);
  }
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var page = (location.pathname.split('/').pop() || '').replace('.html', '');

  // Gallery: a dice button that opens a random photo from the visible albums
  var tabs = document.querySelector('.g-tabs');
  if (tabs) {
    var dice = document.createElement('button'); dice.type = 'button'; dice.className = 'g-dice';
    var label = function () { dice.textContent = '🎲 ' + T('Random photo', '随机翻一张'); };
    label(); new MutationObserver(label).observe(root, { attributes: true, attributeFilter: ['data-lang'] });
    var rolls = 0, lastRoll = 0;
    dice.addEventListener('click', function () {
      var now = Date.now(); rolls = now - lastRoll < 45000 ? rolls + 1 : 1; lastRoll = now;
      if (rolls >= 6) {
        rolls = 0;
        var on = root.classList.toggle('film-mode'); if (on) eggRec('film');
        toast(on ? T('🎞️ Film mode: grain, warm tones, Portra vibes. Roll six times again to go digital.', '🎞️ 胶片模式：颗粒感、暖色调。再连摇六次回到数码。')
                 : T('Back to digital.', '回到数码。'), 4200);
        return;
      }
      var shown = Array.prototype.filter.call(document.querySelectorAll('.g-group .gallery > a'), function (a) { return a.offsetParent !== null; });
      if (!shown.length) return;
      dice.classList.remove('roll'); void dice.offsetWidth; dice.classList.add('roll');
      setTimeout(function () { shown[Math.floor(Math.random() * shown.length)].click(); }, 450);
    });
    tabs.appendChild(dice);
  }

  // Articles: reading bar, an emoji sticker by the title and a stamp at the end
  var art = document.querySelector('.article');
  if (art) {
    var bar = document.createElement('div'); bar.className = 'read-bar'; document.body.appendChild(bar);
    var tick = function () {
      var r = art.getBoundingClientRect(), total = r.height - innerHeight * 0.6;
      var k = total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 1;
      bar.style.transform = 'scaleX(' + k + ')';
    };
    addEventListener('scroll', tick, { passive: true }); addEventListener('resize', tick); tick();

    var EMOJI = { 'chinese-birthday-cake': '🎂', 'spice-pork': '🌶️', 'my-car': '🚗', 'mbti': '🧠', 'devices': '🎧', 'life': '🌱', 'friends': '💌', 'classmates': '🎄' };
    var head = art.querySelector('.article-head');
    if (head && EMOJI[page]) {
      var s = document.createElement('span'); s.className = 'art-sticker'; s.textContent = EMOJI[page]; s.setAttribute('aria-hidden', 'true');
      s.addEventListener('click', function () { s.classList.remove('spin'); void s.offsetWidth; s.classList.add('spin'); });
      head.appendChild(s);
    }
    // Spice pork: a chilli meter that heats up as you read
    if (page === 'spice-pork') {
      var meter = document.createElement('div'); meter.className = 'spice-meter'; meter.setAttribute('aria-hidden', 'true');
      meter.innerHTML = '<small></small><span></span>';
      document.body.appendChild(meter);
      var done = false, lvl = -1;
      var heat = function () {
        var r = art.getBoundingClientRect(), total = r.height - innerHeight * 0.6;
        var k = total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 1, n = Math.min(5, Math.floor(k * 5.2));
        meter.style.setProperty('--k', k.toFixed(3));
        if (n !== lvl) { lvl = n; meter.querySelector('span').textContent = '🌶️'.repeat(n) + '·'.repeat(5 - n); meter.querySelector('small').textContent = T(['Mild', 'Mild', 'Medium', 'Hot', 'Very hot', 'SICHUAN'][n], ['微辣', '微辣', '中辣', '特辣', '变态辣', '川味满格'][n]); }
        if (k >= .98 && !done) { done = true; meter.classList.add('max'); eggRec('spicemax'); toast(T('🔥 Spice level: maximum. Grab some water.', '🔥 辣度满格！快去喝口水。')); }
      };
      addEventListener('scroll', heat, { passive: true }); heat();
    }
    // My car: an odometer that ticks up as you scroll
    if (page === 'my-car') {
      var odo = document.createElement('div'); odo.className = 'odometer'; odo.setAttribute('aria-hidden', 'true');
      odo.innerHTML = '<span class="odo-n"></span><small>km</small>';
      document.body.appendChild(odo);
      var odoN = odo.querySelector('.odo-n'), shownKm = -1, odoDone = false;
      var tickKm = function () {
        var r = art.getBoundingClientRect(), total = r.height - innerHeight * 0.6;
        var k = total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 1;
        var km = Math.round(Math.pow(k, 1.3) * 200000);
        if (km !== shownKm) { shownKm = km; odoN.textContent = ('000000' + km).slice(-6); }
        if (k >= .98 && !odoDone) { odoDone = true; odo.classList.add('done'); eggRec('odometer'); toast(T('200,000 km. Still going. 🚗', '20 万公里，照样能跑。🚗')); }
      };
      addEventListener('scroll', tickKm, { passive: true }); tickKm();
    }
    // MBTI: type "entj" for commander mode
    if (page === 'mbti') {
      var buf = '';
      document.addEventListener('keydown', function (e) {
        var tg = e.target; if (tg && (tg.isContentEditable || /^(input|textarea|select)$/i.test(tg.tagName))) return;
        if ((e.key || '').length !== 1 || e.metaKey || e.ctrlKey || e.altKey) return;
        buf = (buf + e.key.toLowerCase()).slice(-4);
        if (buf === 'entj') {
          buf = '';
          var on = root.classList.toggle('cmdr-mode'); if (on) eggRec('cmdr');
          if (on && !reduce) { var b = document.createElement('div'); b.className = 'cmdr-banner'; b.setAttribute('aria-hidden', 'true'); b.textContent = T('ATTENTION! THE COMMANDER IS READING.', '全体注意！指挥官正在阅读。'); document.body.appendChild(b); setTimeout(function () { b.remove(); }, 3200); }
          toast(on ? T('🎖️ Commander mode. Type ENTJ again to stand down.', '🎖️ 指挥官模式已开启。再打一次 ENTJ 解散。') : T('At ease.', '稍息。'));
        }
      });
      // phones have no keyboard: tap the 🧠 sticker four times
      var tapN = 0, tapLast = 0;
      document.addEventListener('click', function (e) {
        if (!e.target.closest('.art-sticker')) return;
        var now = Date.now(); tapN = now - tapLast < 700 ? tapN + 1 : 1; tapLast = now;
        if (tapN >= 4) { tapN = 0; buf = 'ent'; document.dispatchEvent(new KeyboardEvent('keydown', { key: 'j' })); }
      });
    }

    var body = art.querySelector('.article-body');
    if (body) {
      var end = document.createElement('p'); end.className = 'the-end';
      end.innerHTML = '<span lang="en">THE END</span><span lang="zh">— 完 —</span>';
      body.appendChild(end);
    }
  }
})();
