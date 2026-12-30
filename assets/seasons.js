/* Seasonal easter eggs: snow at Christmas, confetti on Jelly's birthday (16 Oct),
   lanterns at Chinese New Year and the Lantern Festival. Test with ?season=xmas|bday|cny|lantern */
(function () {
  function eggRec(id) { if (window.JellyEggs) return JellyEggs.hit(id); try { var f = JSON.parse(localStorage.getItem('jelly-eggs')) || {}; if (!f[id]) { f[id] = Date.now(); localStorage.setItem('jelly-eggs', JSON.stringify(f)); } } catch (e) {} }
  'use strict';
  var root = document.documentElement;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var now = new Date(), y = now.getFullYear();
  var CNY = { 2026: '02-17', 2027: '02-06', 2028: '01-26', 2029: '02-13', 2030: '02-03', 2031: '01-23', 2032: '02-11' };
  function day(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  var today = day(now);
  function diffDays(a, b) { return Math.round((a - b) / 864e5); }

  function detect() {
    var q = (location.search.match(/[?&]season=(\w+)/) || [])[1];
    if (q) return q;
    var m = now.getMonth() + 1, d = now.getDate();
    if ((m === 12 && d >= 15) || (m === 1 && d <= 2)) return 'xmas';
    if (m === 10 && d === 16) return 'bday';
    if (CNY[y]) {
      var c = new Date(y + '-' + CNY[y] + 'T00:00:00'), k = diffDays(today, day(c));
      if (k >= 13 && k <= 15) return 'lantern';
      if (k >= -1 && k <= 6) return 'cny';
    }
    return '';
  }
  var season = detect();
  if (!season) return;
  var T = function (en, zh) { return root.getAttribute('data-lang') === 'zh' ? zh : en; };

  function layer(cls) {
    var l = document.createElement('div');
    l.className = 'season-layer ' + cls;
    l.setAttribute('aria-hidden', 'true');
    document.body.appendChild(l);
    return l;
  }
  function note(en, zh, key) {
    if (document.querySelector('.pj, .rt')) return; // not over a game screen
    var k = 'season-note-' + key;
    try { if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, '1'); } catch (e) {}
    var n = document.createElement('div');
    n.className = 'season-note';
    n.setAttribute('role', 'status');
    n.innerHTML = '<span lang="en">' + en + '</span><span lang="zh">' + zh + '</span><button class="egg-x" aria-label="Close">×</button>';
    document.body.appendChild(n);
    requestAnimationFrame(function () { n.classList.add('on'); });
    var close = function () { n.classList.remove('on'); setTimeout(function () { n.remove(); }, 500); };
    n.querySelector('button').addEventListener('click', close);
    setTimeout(close, 7000);
  }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  function init() {
    root.classList.add('season-' + season); eggRec('season');
    if (season === 'xmas') {
      var s = layer('season-snow'), n = reduce ? 0 : (innerWidth < 700 ? 26 : 46);
      for (var i = 0; i < n; i++) {
        var f = document.createElement('i');
        f.textContent = Math.random() < .25 ? '❄' : '•';
        f.style.cssText = 'left:' + rnd(0, 100) + '%;font-size:' + rnd(8, 18) + 'px;animation-duration:' + rnd(9, 18) + 's,' + rnd(3, 6) + 's;animation-delay:-' + rnd(0, 18) + 's,-' + rnd(0, 6) + 's;opacity:' + rnd(.35, .85);
        s.appendChild(f);
      }
      note('❄ Merry Christmas from Bristol.', '❄ 圣诞快乐，来自布里斯托。', 'xmas' + y);
    } else if (season === 'bday') {
      var c = layer('season-confetti'), cols = ['#ff7aa8', '#ffd166', '#7bdff2', '#b39cff', '#8ee3a1'];
      for (var j = 0; j < (reduce ? 0 : 60); j++) {
        var p = document.createElement('i');
        p.style.cssText = 'left:' + rnd(0, 100) + '%;background:' + cols[j % 5] + ';width:' + rnd(6, 10) + 'px;height:' + rnd(10, 16) + 'px;animation-duration:' + rnd(3.5, 6.5) + 's;animation-delay:' + rnd(0, 2.5) + 's;--r:' + rnd(-540, 540) + 'deg';
        c.appendChild(p);
      }
      setTimeout(function () { c.remove(); }, 10000);
      note('🎂 Today (16 Oct) is Jelly\'s birthday!', '🎂 今天（10 月 16 日）是 Jelly 的生日！', 'bday' + y);
      if (window.Jellyfish) setTimeout(function () { window.Jellyfish.bloom(8); }, 600);
    } else if (season === 'cny' || season === 'lantern') {
      var L = layer('season-lanterns');
      var hang = season === 'cny' ? [8, 22, 78, 92] : [];
      hang.forEach(function (x, k) {
        var h = document.createElement('i');
        h.className = 'lt-hang';
        h.style.cssText = 'left:' + x + '%;--len:' + (k % 2 ? 30 : 56) + 'px;animation-delay:-' + k * .7 + 's';
        h.innerHTML = '<b>' + (k % 2 ? '春' : '福') + '</b>';
        L.appendChild(h);
      });
      if (season === 'lantern') {
        for (var m = 0; m < (reduce ? 4 : 14); m++) {
          var f2 = document.createElement('i');
          f2.className = 'lt-float';
          f2.style.cssText = 'left:' + rnd(2, 94) + '%;animation-duration:' + rnd(14, 26) + 's;animation-delay:-' + rnd(0, 26) + 's;transform:scale(' + rnd(.6, 1.1) + ')';
          L.appendChild(f2);
        }
        note('🏮 Happy Lantern Festival. May your life be bright, with light in your heart.', '🏮 元宵快乐。一生灯火通明，心中有光。', 'lantern' + y);
      } else {
        note('🧧 Happy Chinese New Year!', '🧧 新年快乐，万事如意！', 'cny' + y);
      }
    }
  }
  if (document.body) init(); else document.addEventListener('DOMContentLoaded', init);
})();
