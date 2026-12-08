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

  function lang() {
    input.placeholder = zh() ? '搜地点、国家、地区…（如 城堡、海边、Wales）' : 'Search places, countries, regions… (e.g. castle, beach, 威尔士)';
    input.setAttribute('aria-label', zh() ? '搜索明信片' : 'Search postcards');
    clear.setAttribute('aria-label', zh() ? '清空' : 'Clear');
    syncAll();
    if (!empty.hidden) empty.textContent = zh() ? '没有找到这个地方的明信片。' : 'No postcard matches that.';
  }
  new MutationObserver(lang).observe(root, { attributes: true, attributeFilter: ['data-lang'] });
  lang();
})();
