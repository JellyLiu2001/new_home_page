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
  document.body.appendChild(pet);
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
    } else {
      sayEl.textContent = T(LINES[li][0], LINES[li][1]); li = (li + 1) % LINES.length;
    }
    pet.classList.add('talk'); clearTimeout(sayT);
    sayT = setTimeout(function () { pet.classList.remove('talk'); }, 3400);
  });
})();
