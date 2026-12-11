// Showcase easter eggs: the Audi flashes its lights and honks, the Jazz slips away in EV mode,
// and opening every country of the postcard wall yourself earns a passport stamp.
(function () {
  function eggRec(id) { if (window.JellyEggs) return JellyEggs.hit(id); try { var f = JSON.parse(localStorage.getItem('jelly-eggs')) || {}; if (!f[id]) { f[id] = Date.now(); localStorage.setItem('jelly-eggs', JSON.stringify(f)); } } catch (e) {} }
  var root = document.documentElement;
  var T = function (en, zh) { return root.getAttribute('data-lang') === 'zh' ? zh : en; };
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var toastEl, toastT;
  function toast(msg, ms) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'egg-toast'; toastEl.setAttribute('role', 'status'); document.body.appendChild(toastEl); }
    toastEl.textContent = msg; toastEl.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('on'); }, ms || 3600);
  }
  function exhibitOf(src) { var img = document.querySelector('.exhibit img[src*="' + src + '"]'); return img && img.closest('.exhibit'); }
  function taps(el, n, fn) {
    var c = 0, last = 0;
    el.addEventListener('click', function (e) { var now = Date.now(); c = now - last < 650 ? c + 1 : 1; last = now; if (c >= n) { c = 0; fn(e); } });
  }

  // a short two-tone car horn, made with Web Audio (no sound files)
  var ac;
  function honk() {
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      [0, .32].forEach(function (at) {
        var t0 = ac.currentTime + at, g = ac.createGain();
        g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(.08, t0 + .02); g.gain.setValueAtTime(.08, t0 + .2); g.gain.linearRampToValueAtTime(0, t0 + .26);
        g.connect(ac.destination);
        [415, 523].forEach(function (f) { var o = ac.createOscillator(); o.type = 'square'; o.frequency.value = f; o.connect(g); o.start(t0); o.stop(t0 + .27); });
      });
    } catch (e) {}
  }

  // 1. Audi A4: tap the car three times
  var audi = exhibitOf('audi-a4');
  if (audi) {
    var aPhoto = audi.querySelector('.ex-photo');
    aPhoto.classList.add('egg-car');
    taps(aPhoto, 3, function () {
      honk(); eggRec('honk');
      if (!reduce) { aPhoto.classList.remove('flash'); void aPhoto.offsetWidth; aPhoto.classList.add('flash'); }
      toast(T('Beep beep! 200,000 km and still going. 🚗', '嘀嘀！20 万公里了，照样能跑。🚗'));
    });
  }

  // 2. Honda Jazz: tap it and it glides off silently in EV mode, then comes back
  var jazz = exhibitOf('honda-jazz');
  if (jazz) {
    var jPhoto = jazz.querySelector('.ex-photo'), busy = false;
    jPhoto.classList.add('egg-car');
    jPhoto.addEventListener('click', function () {
      if (busy) return; busy = true;
      if (!reduce) jPhoto.classList.add('ev-drive'); eggRec('ev');
      var badge = document.createElement('span'); badge.className = 'ev-badge'; badge.textContent = '⚡ EV'; jPhoto.appendChild(badge);
      toast(T('⚡ EV mode. Shhh… not a sound.', '⚡ 纯电模式，嘘……一点声音都没有。'));
      setTimeout(function () { jPhoto.classList.remove('ev-drive'); badge.remove(); busy = false; }, reduce ? 1500 : 3400);
    });
  }

  // 3. Postcards: open every country yourself (not with "show all") for a passport stamp
  var KEY = 'jelly-passport';
  var group = document.querySelector('.g-group[data-cat="cards"]');
  if (group) {
    var countries = Array.prototype.slice.call(group.querySelectorAll('.pc-country'));
    var seen = {};
    try { seen = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
    var name = function (c) { var f = c.querySelector('.pc-country-h [lang="en"]'); return f ? f.textContent.trim() : ''; };
    var check = function () {
      var all = countries.every(function (c) { return seen[name(c)]; });
      if (all && !seen._stamped) {
        seen._stamped = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(seen)); } catch (e) {}
        stamp(); eggRec('passport');
      }
    };
    var mark = function (c) {
      setTimeout(function () {
        if (c.classList.contains('pc-closed')) return;
        seen[name(c)] = 1; try { localStorage.setItem(KEY, JSON.stringify(seen)); } catch (e) {}
        check();
      }, 30);
    };
    countries.forEach(function (c, i) {
      var h = c.querySelector('.pc-country-h');
      if (h) h.addEventListener('click', function () { mark(c); });
      var chips = group.querySelectorAll('.pc-chip');
      if (chips[i]) chips[i].addEventListener('click', function () { mark(c); });
    });
  }
  function stamp() {
    var o = document.createElement('div'); o.className = 'passport'; o.setAttribute('role', 'dialog');
    o.innerHTML = '<div class="pp-book"><p class="pp-h"></p><div class="pp-stamp"><b>✈</b><span></span><small></small></div><p class="pp-p"></p><button type="button" class="egg-x">×</button></div>';
    o.querySelector('.pp-h').textContent = T('PASSPORT · VISAS', '护照 · 签证页');
    o.querySelector('.pp-stamp span').textContent = T('AROUND THE WORLD', '环游世界');
    o.querySelector('.pp-stamp small').textContent = new Date().toISOString().slice(0, 10) + ' · ' + countries.length + T(' countries', ' 个国家');
    o.querySelector('.pp-p').textContent = T('You opened every country on the postcard wall. Stamped and approved.', '你把明信片墙上的每个国家都翻了一遍。盖章，通关！');
    document.body.appendChild(o);
    var close = function () { o.remove(); };
    o.querySelector('.egg-x').addEventListener('click', close);
    o.addEventListener('click', function (e) { if (e.target === o) close(); });
  }
  window.lifePassport = { reset: function () { try { localStorage.removeItem(KEY); } catch (e) {} } };
})();
