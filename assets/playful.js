// Life pages: small toys for the gallery and the articles.
(function () {
  var root = document.documentElement;
  var T = function (en, zh) { return root.getAttribute('data-lang') === 'zh' ? zh : en; };

  // Gallery: a dice button that opens a random photo from the visible albums
  var tabs = document.querySelector('.g-tabs');
  if (tabs) {
    var dice = document.createElement('button'); dice.type = 'button'; dice.className = 'g-dice';
    var label = function () { dice.textContent = '🎲 ' + T('Random photo', '随机翻一张'); };
    label(); new MutationObserver(label).observe(root, { attributes: true, attributeFilter: ['data-lang'] });
    dice.addEventListener('click', function () {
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

    var EMOJI = { 'chinese-birthday-cake': '🎂', 'spice-pork': '🌶️', 'my-car': '🚗', 'mbti': '🧠', 'devices': '🎧', 'life': '🌱', 'friends': '💌' };
    var page = (location.pathname.split('/').pop() || '').replace('.html', '');
    var head = art.querySelector('.article-head');
    if (head && EMOJI[page]) {
      var s = document.createElement('span'); s.className = 'art-sticker'; s.textContent = EMOJI[page]; s.setAttribute('aria-hidden', 'true');
      s.addEventListener('click', function () { s.classList.remove('spin'); void s.offsetWidth; s.classList.add('spin'); });
      head.appendChild(s);
    }
    var body = art.querySelector('.article-body');
    if (body) {
      var end = document.createElement('p'); end.className = 'the-end';
      end.innerHTML = '<span lang="en">THE END</span><span lang="zh">— 完 —</span>';
      body.appendChild(end);
    }
  }
})();
