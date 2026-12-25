// Postcard wall: search box, country chips, collapsible countries.
(function () {
  var group = document.querySelector('.g-group[data-cat="cards"]');
  if (!group) return;
  var countries = Array.prototype.slice.call(group.querySelectorAll('.pc-country'));
  var root = document.documentElement;
  var zh = function () { return root.getAttribute('data-lang') === 'zh'; };

  var bar = document.createElement('div');
  bar.className = 'pc-tools';
  bar.innerHTML =
    '<label class="pc-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>' +
    '<input type="search" autocomplete="off" spellcheck="false"><button type="button" class="pc-clear" hidden>×</button></label>' +
    '<div class="pc-chips"></div>' +
    '<button type="button" class="pc-all"></button>' +
    '<p class="pc-empty" hidden></p>';
  countries[0].parentNode.insertBefore(bar, countries[0]);
  var input = bar.querySelector('input'), clear = bar.querySelector('.pc-clear');
  var chips = bar.querySelector('.pc-chips'), allBtn = bar.querySelector('.pc-all'), empty = bar.querySelector('.pc-empty');

  function setOpen(c, open) {
    c.classList.toggle('pc-closed', !open);
    c.querySelector('.pc-country-h').setAttribute('aria-expanded', open);
    if (c._chip) c._chip.classList.toggle('on', open);
  }
  countries.forEach(function (c) {
    var h = c.querySelector('.pc-country-h');
    h.setAttribute('role', 'button'); h.tabIndex = 0;
    var arrow = document.createElement('span'); arrow.className = 'pc-arrow'; arrow.setAttribute('aria-hidden', 'true'); h.appendChild(arrow);
    var toggle = function () { setOpen(c, c.classList.contains('pc-closed')); syncAll(); };
    h.addEventListener('click', toggle);
    h.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
    var chip = document.createElement('button'); chip.type = 'button'; chip.className = 'pc-chip';
    chip.innerHTML = h.querySelector('.pc-flag').outerHTML + h.querySelector('[lang="en"]').outerHTML + h.querySelector('[lang="zh"]').outerHTML + '<small>' + h.querySelector('small').textContent + '</small>';
    chip.addEventListener('click', function () {
      if (input.value) { input.value = ''; filter(); }
      setOpen(c, true); syncAll();
      c.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    chips.appendChild(chip); c._chip = chip;
    // searchable text: names, regions and notes in both languages
    Array.prototype.forEach.call(c.querySelectorAll('.exhibit'), function (f) {
      var reg = f.closest('.sc-cards').previousElementSibling;
      f._txt = (f.textContent + ' ' + h.textContent + ' ' + (reg ? reg.textContent : '') + ' ' + (f.querySelector('img') || {}).getAttribute('src')).toLowerCase();
    });
    setOpen(c, false);
  });

  function syncAll() {
    var anyClosed = countries.some(function (c) { return c.classList.contains('pc-closed'); });
    allBtn.dataset.open = anyClosed ? '0' : '1';
    allBtn.textContent = anyClosed ? (zh() ? '全部展开' : 'Expand all') : (zh() ? '全部收起' : 'Collapse all');
  }
  allBtn.addEventListener('click', function () {
    var open = allBtn.dataset.open !== '1';
    countries.forEach(function (c) { setOpen(c, open); }); syncAll();
  });

  var saved = null;
  function filter() {
    var q = input.value.trim().toLowerCase();
    clear.hidden = !q;
    if (q && !saved) saved = countries.map(function (c) { return !c.classList.contains('pc-closed'); });
    var total = 0;
    countries.forEach(function (c, i) {
      var n = 0;
      Array.prototype.forEach.call(c.querySelectorAll('.sc-cards'), function (g) {
        var k = 0;
        Array.prototype.forEach.call(g.querySelectorAll('.exhibit'), function (f) {
          var hit = !q || q.split(/\s+/).every(function (w) { return f._txt.indexOf(w) > -1; });
          f.hidden = !hit; if (hit) k++;
        });
        g.hidden = !k; g.previousElementSibling.hidden = !k; n += k;
      });
      c.hidden = !n; total += n;
      if (q) setOpen(c, true);
      else if (saved) setOpen(c, saved[i]);
    });
    if (!q) saved = null;
    group.classList.toggle('pc-searching', !!q);
    empty.hidden = !!total;
    empty.textContent = zh() ? '没有找到这个地方的明信片。' : 'No postcard matches that.';
    syncAll();
  }
  input.addEventListener('input', filter);
  input.addEventListener('keydown', function (e) { if (e.key === 'Escape') { input.value = ''; filter(); } });
  clear.addEventListener('click', function () { input.value = ''; filter(); input.focus(); });

  /* ---- map: dots for every postcard, grouped when they sit on top of each other */
  var mapBox = document.createElement('div'); mapBox.className = 'pc-map';
  bar.parentNode.insertBefore(mapBox, bar.nextSibling);
  var mapBtn = document.createElement('button'); mapBtn.type = 'button'; mapBtn.className = 'pc-all pc-maptoggle'; mapBtn.setAttribute('aria-expanded', 'true');
  bar.insertBefore(mapBtn, allBtn);
  mapBtn.addEventListener('click', function () { mapBox.hidden = !mapBox.hidden; mapBtn.setAttribute('aria-expanded', !mapBox.hidden); lang(); });
  function cardOf(id) {
    var img = group.querySelector('img[src$="postcards/' + id + '.webp"]');
    return img && img.closest('.exhibit');
  }
  function nameOf(id) {
    var f = cardOf(id); if (!f) return id;
    var sp = f.querySelector('h3 [lang="' + (zh() ? 'zh' : 'en') + '"]');
    return sp ? sp.textContent : id;
  }
  function goTo(id) {
    var f = cardOf(id); if (!f) return;
    if (input.value) { input.value = ''; filter(); }
    var c = f.closest('.pc-country'); setOpen(c, true); syncAll();
    closePop();
    f.scrollIntoView({ behavior: 'smooth', block: 'center' });
    f.classList.remove('pc-hit'); void f.offsetWidth; f.classList.add('pc-hit');
    setTimeout(function () { f.classList.remove('pc-hit'); }, 2600);
  }
  var pop = null;
  function closePop() { if (pop) { pop.remove(); pop = null; } }
  document.addEventListener('click', function (e) { if (pop && !e.target.closest('.pc-pop, .pc-dot')) closePop(); });
  function showPop(dot, ids) {
    closePop();
    pop = document.createElement('div'); pop.className = 'pc-pop';
    ids.forEach(function (id) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = nameOf(id);
      b.addEventListener('click', function () { goTo(id); }); pop.appendChild(b);
    });
    dot.parentNode.appendChild(pop);
    pop.style.left = dot.style.left; pop.style.top = dot.style.top;
    if (parseFloat(dot.style.left) > 60) pop.classList.add('left');
    pop.querySelector('button').focus({ preventScroll: true });
  }
  var MAPS = null, cur = 'europe';
  function drawMap() {
    var m = MAPS[cur];
    mapBox.innerHTML = '';
    var tabs = document.createElement('div'); tabs.className = 'pc-map-tabs';
    [['europe', 'Europe & Morocco', '欧洲和摩洛哥'], ['uk', 'United Kingdom', '英国']].forEach(function (t) {
      var b = document.createElement('button'); b.type = 'button'; b.className = t[0] === cur ? 'on' : '';
      b.innerHTML = '<span lang="en">' + t[1] + '</span><span lang="zh">' + t[2] + '</span><small>' + MAPS[t[0]].pts.length + '</small>';
      b.addEventListener('click', function () { cur = t[0]; drawMap(); }); tabs.appendChild(b);
    });
    mapBox.appendChild(tabs);
    var stage = document.createElement('div'); stage.className = 'pc-map-stage';
    stage.style.aspectRatio = m.w + ' / ' + m.h;
    var im = document.createElement('img'); im.src = m.img; im.alt = ''; im.width = m.w; im.height = m.h; stage.appendChild(im);
    // group dots closer than ~3% of the map width
    var groups = [], pts = m.pts.filter(function (p) { return cardOf(p[0]); });
    if (cur === 'europe') { // the UK has its own map: one dot that opens it
      var uk = pts.filter(function (p) { return p[0].indexOf('-') < 0 || !/^(nl|fr|it|hr|me|pt|es|ma|de)-/.test(p[0]); });
      pts = pts.filter(function (p) { return uk.indexOf(p) < 0; });
      if (uk.length) {
        var u = document.createElement('button'); u.type = 'button'; u.className = 'pc-dot many uk';
        u.style.left = (uk.reduce(function (a, p) { return a + p[1]; }, 0) / uk.length) + '%'; u.style.top = (uk.reduce(function (a, p) { return a + p[2]; }, 0) / uk.length) + '%';
        u.textContent = uk.length; u.title = zh() ? '英国 · 打开英国地图' : 'United Kingdom · open the UK map';
        u.setAttribute('aria-label', u.title);
        u.addEventListener('click', function (e) { e.stopPropagation(); cur = 'uk'; drawMap(); });
        stage.appendChild(u);
      }
    }
    pts.forEach(function (p) {
      var g = groups.find(function (g) { return Math.hypot(g.x - p[1], (g.y - p[2]) * m.h / m.w) < 3.2; });
      if (g) { g.ids.push(p[0]); g.x = (g.x * (g.ids.length - 1) + p[1]) / g.ids.length; g.y = (g.y * (g.ids.length - 1) + p[2]) / g.ids.length; }
      else groups.push({ x: p[1], y: p[2], ids: [p[0]] });
    });
    groups.forEach(function (g) {
      var d = document.createElement('button'); d.type = 'button'; d.className = 'pc-dot' + (g.ids.length > 1 ? ' many' : '');
      d.style.left = g.x + '%'; d.style.top = g.y + '%';
      d.setAttribute('aria-label', g.ids.map(nameOf).join(', '));
      d.title = g.ids.length > 1 ? g.ids.length + ' · ' + g.ids.slice(0, 4).map(nameOf).join(', ') + (g.ids.length > 4 ? '…' : '') : nameOf(g.ids[0]);
      if (g.ids.length > 1) d.textContent = g.ids.length;
      d.addEventListener('click', function (e) { e.stopPropagation(); if (g.ids.length > 1) showPop(d, g.ids); else goTo(g.ids[0]); });
      stage.appendChild(d);
    });
    mapBox.appendChild(stage);
    var tip = document.createElement('p'); tip.className = 'pc-map-tip';
    tip.innerHTML = '<span lang="en">Tap a dot to jump to its postcard. Numbers are places close together.</span><span lang="zh">点一个点跳到那张明信片。带数字的点是挨得很近的几个地方。</span>';
    mapBox.appendChild(tip);
  }
  fetch('assets/data/postcard-map.json?v=2').then(function (r) { return r.json(); }).then(function (d) { MAPS = d; drawMap(); }).catch(function () { mapBox.hidden = true; mapBtn.hidden = true; });

  function lang() {
    mapBtn.textContent = mapBox.hidden ? (zh() ? '🗺 显示地图' : '🗺 Show map') : (zh() ? '🗺 收起地图' : '🗺 Hide map');
    if (MAPS && !mapBox.hidden) drawMap();
    input.placeholder = zh() ? '搜地点、国家、地区…（如 城堡、海边、Wales）' : 'Search places, countries, regions… (e.g. castle, beach, 威尔士)';
    input.setAttribute('aria-label', zh() ? '搜索明信片' : 'Search postcards');
    clear.setAttribute('aria-label', zh() ? '清空' : 'Clear');
    syncAll();
    if (!empty.hidden) empty.textContent = zh() ? '没有找到这个地方的明信片。' : 'No postcard matches that.';
  }
  // Deep link from the Life page's "New in": showcase.html?see=<image name>#cat
  var see = (location.search.match(/[?&]see=([\w-]+)/) || [])[1];
  if (see) setTimeout(function () {
    var img = document.querySelector('.showcase img[src*="/' + see + '."]');
    var f = img && img.closest('.exhibit'); if (!f) return;
    var c = f.closest('.pc-country'); if (c) { if (input.value) { input.value = ''; filter(); } setOpen(c, true); syncAll(); }
    f.scrollIntoView({ behavior: 'smooth', block: 'center' });
    f.classList.add('pc-hit'); setTimeout(function () { f.classList.remove('pc-hit'); }, 2600);
  }, 350);

  new MutationObserver(lang).observe(root, { attributes: true, attributeFilter: ['data-lang'] });
  lang();
})();
