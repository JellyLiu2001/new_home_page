// "What friends say": each message is a sealed envelope; tap to open it and read the letter.
(function () {
  var cards = document.querySelectorAll('.friends .friend-q');
  if (!cards.length) return;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  Array.prototype.forEach.call(cards, function (f, i) {
    f.classList.add('env');
    f.style.setProperty('--tilt', [-1.2, .9, -.6, 1.3, -1, .7][i % 6] + 'deg');
    var key = f.querySelector('.fq-key'), cap = f.querySelector('figcaption'), q = f.querySelector('blockquote');
    var front = document.createElement('div'); front.className = 'env-front';
    var flap = document.createElement('span'); flap.className = 'env-flap'; flap.setAttribute('aria-hidden', 'true');
    var seal = document.createElement('span'); seal.className = 'env-seal';
    if (key) seal.appendChild(key);
    var from = document.createElement('span'); from.className = 'env-from';
    from.innerHTML = '<span lang="en">From</span><span lang="zh">来自</span>';
    if (cap) from.appendChild(cap);
    var hint = document.createElement('span'); hint.className = 'env-hint';
    hint.innerHTML = '<span lang="en">Tap to open</span><span lang="zh">点开信封</span>';
    front.appendChild(flap); front.appendChild(seal); front.appendChild(from); front.appendChild(hint);
    var paper = document.createElement('div'); paper.className = 'env-letter';
    if (q) paper.appendChild(q);
    f.innerHTML = ''; f.appendChild(paper); f.appendChild(front);
    f.tabIndex = 0; f.setAttribute('role', 'button'); f.setAttribute('aria-expanded', 'false');
    function toggle() {
      var open = !f.classList.contains('open');
      f.classList.toggle('open', open); f.setAttribute('aria-expanded', open);
    }
    f.addEventListener('click', function (e) { if (!e.target.closest('a')) toggle(); });
    f.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
  });
})();
