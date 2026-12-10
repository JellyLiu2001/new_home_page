// Shoe cabinet index: numbered shelves, search, brand/type filters and a clickable list of every pair.
(function () {
  var group = document.querySelector('.g-group[data-cat="shoes"]');
  if (!group) return;
  var shelf = group.querySelector('.showcase');
  var shoes = Array.prototype.slice.call(shelf.querySelectorAll('.exhibit'));
  var root = document.documentElement;
  var zh = function () { return root.getAttribute('data-lang') === 'zh'; };
  var T = function (en, cn) { return zh() ? cn : en; };
  var txt = function (el, sel, l) { var n = el.querySelector(sel + ' [lang="' + l + '"]'); return n ? n.textContent.trim() : ''; };

  var BRANDS = [['Jordan', /^air jordan/i], ['Nike', /^nike/i], ['New Balance', /^new balance/i], ['adidas', /^adidas/i], ['Salomon', /^salomon/i]];
  var items = shoes.map(function (f, i) {
    var en = txt(f, 'h3', 'en'), b = 'Other';
    BRANDS.some(function (x) { if (x[1].test(en)) { b = x[0]; return true; } });
    var no = ('0' + (i + 1)).slice(-2);
    var tag = document.createElement('span'); tag.className = 'sh-no'; tag.textContent = 'No.' + no;
    f.querySelector('.plaque').insertBefore(tag, f.querySelector('.plaque').firstChild);
    return {
      f: f, no: no, brand: b, en: en, zh: txt(f, 'h3', 'zh'),
      typeEn: txt(f, '.ex-meta', 'en'), typeZh: txt(f, '.ex-meta', 'zh'),
      hay: (f.textContent + ' ' + b).toLowerCase(),
      img: (f.querySelector('img') || {}).getAttribute ? f.querySelector('img').getAttribute('src') : ''
    };
  });

  var bar = document.createElement('div'); bar.className = 'pc-tools sh-tools';
  bar.innerHTML =
    '<label class="pc-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>' +
    '<input type="search" autocomplete="off" spellcheck="false"><button type="button" class="pc-clear" hidden>×</button></label>' +
    '<button type="button" class="pc-all sh-idx-btn" aria-expanded="false"></button>' +
    '<div class="sh-row sh-brands"></div><div class="sh-row sh-types"></div>' +
    '<p class="sh-count"></p>' +
    '<ol class="sh-index" hidden></ol>';
  shelf.parentNode.insertBefore(bar, shelf);
  var input = bar.querySelector('input'), clear = bar.querySelector('.pc-clear');
  var brandRow = bar.querySelector('.sh-brands'), typeRow = bar.querySelector('.sh-types');
  var idxBtn = bar.querySelector('.sh-idx-btn'), idx = bar.querySelector('.sh-index'), countEl = bar.querySelector('.sh-count');
  var brand = '', type = '';

  function uniq(key) {
    var m = {}; items.forEach(function (it) { m[it[key]] = (m[it[key]] || 0) + 1; });
    return Object.keys(m).sort(function (a, b) { return m[b] - m[a]; }).map(function (k) { return [k, m[k]]; });
  }
  function chips(row, list, label, get, set) {
    row.innerHTML = '';
    var l = document.createElement('span'); l.className = 'sh-label'; l.textContent = label; row.appendChild(l);
    [['', items.length]].concat(list).forEach(function (x) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'pc-chip' + (get() === x[0] ? ' on' : '');
      b.setAttribute('aria-pressed', get() === x[0]);
      var name = x[0] === '' ? T('All', '全部') : x[0];
      if (row === typeRow && x[0]) { var it = items.filter(function (i) { return i.typeEn === x[0]; })[0]; name = T(it.typeEn, it.typeZh); }
      b.textContent = name + ' '; var s = document.createElement('small'); s.textContent = x[1]; b.appendChild(s);
      b.addEventListener('click', function () { set(get() === x[0] ? '' : x[0]); apply(); });
      row.appendChild(b);
    });
  }
  function flash(f) {
    f.scrollIntoView({ behavior: 'smooth', block: 'center' });
    f.classList.remove('pc-hit'); void f.offsetWidth; f.classList.add('pc-hit');
    setTimeout(function () { f.classList.remove('pc-hit'); }, 2600);
  }
  function apply() {
    var q = input.value.trim().toLowerCase(), n = 0;
    clear.hidden = !q;
    items.forEach(function (it) {
      var ok = (!brand || it.brand === brand) && (!type || it.typeEn === type) && (!q || q.split(/\s+/).every(function (w) { return it.hay.indexOf(w) >= 0; }));
      it.f.hidden = !ok; if (ok) n++;
      if (it.li) it.li.classList.toggle('off', !ok);
    });
    countEl.textContent = n === items.length ? T(items.length + ' pairs on the shelves', '鞋柜里一共 ' + items.length + ' 双')
      : n ? T('Showing ' + n + ' of ' + items.length + ' pairs', '显示 ' + n + ' / ' + items.length + ' 双')
      : T('No pair matches that.', '没有找到这样的鞋。');
    paint();
  }
  function paint() {
    input.placeholder = T('Search shoes… (e.g. 2002R, GORE-TEX, running)', '搜鞋子…（如 2002R、GORE-TEX、跑鞋）');
    input.setAttribute('aria-label', T('Search shoes', '搜索鞋子'));
    idxBtn.textContent = idx.hidden ? T('📇 Show index', '📇 展开索引') : T('📇 Hide index', '📇 收起索引');
    idxBtn.setAttribute('aria-expanded', !idx.hidden);
    chips(brandRow, uniq('brand'), T('Brand', '品牌'), function () { return brand; }, function (v) { brand = v; });
    chips(typeRow, uniq('typeEn'), T('Type', '类型'), function () { return type; }, function (v) { type = v; });
    idx.innerHTML = '';
    items.forEach(function (it) {
      var li = document.createElement('li'); it.li = li; li.className = it.f.hidden ? 'off' : '';
      var b = document.createElement('button'); b.type = 'button';
      b.innerHTML = '<img alt="" loading="lazy"><b></b><span></span><small></small>';
      b.querySelector('img').src = it.img;
      b.querySelector('b').textContent = it.no;
      b.querySelector('span').textContent = T(it.en, it.zh);
      b.querySelector('small').textContent = T(it.typeEn, it.typeZh);
      b.addEventListener('click', function () {
        if (it.f.hidden) { brand = ''; type = ''; input.value = ''; apply(); }
        flash(it.f);
      });
      li.appendChild(b); idx.appendChild(li);
    });
  }
  input.addEventListener('input', apply);
  input.addEventListener('keydown', function (e) { if (e.key === 'Escape') { input.value = ''; apply(); } });
  clear.addEventListener('click', function () { input.value = ''; apply(); input.focus(); });
  idxBtn.addEventListener('click', function () { idx.hidden = !idx.hidden; paint(); });
  new MutationObserver(apply).observe(root, { attributes: true, attributeFilter: ['data-lang'] });
  apply();
})();
