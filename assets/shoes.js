// Shoe cabinet: pick a brand and/or a type (or search) and only those pairs stay on the shelves.
(function () {
  var group = document.querySelector('.g-group[data-cat="shoes"]');
  if (!group) return;
  var shelf = group.querySelector('.showcase');
  var shoes = Array.prototype.slice.call(shelf.querySelectorAll('.exhibit'));
  var root = document.documentElement;
  var zh = function () { return root.getAttribute('data-lang') === 'zh'; };
  var T = function (en, cn) { return zh() ? cn : en; };
  var txt = function (el, sel, l) { var n = el.querySelector(sel + ' [lang="' + l + '"]'); return n ? n.textContent.trim() : ''; };

  // Turn every cubby into a 3D walnut box (CSS in style.css, "SHOE CABINET, realistic")
  shoes.forEach(function (f, i) {
    var cut = f.querySelector('.ex-cut'), img = cut && cut.querySelector('img');
    if (!img || cut.classList.contains('cub3d')) return;
    var box = document.createElement('span'); box.className = 'cb-in';
    box.innerHTML = '<i class="cb-back"></i><i class="cb-ceil"></i><i class="cb-l"></i><i class="cb-r"></i><i class="cb-floor"></i><i class="cb-ao"></i><i class="cb-shadow"></i>';
    box.appendChild(img);
    box.insertAdjacentHTML('beforeend', '<i class="cb-light"></i><i class="cb-glass"></i>');
    cut.appendChild(box);
    var tag = document.createElement('span'); tag.className = 'cb-tag'; tag.setAttribute('aria-hidden', 'true'); tag.textContent = (i < 9 ? '0' : '') + (i + 1);
    cut.appendChild(tag);
    cut.classList.add('cub3d');
  });

  var BRANDS = [['Jordan', /^air jordan/i], ['Nike', /^nike/i], ['New Balance', /^new balance/i], ['adidas', /^adidas/i], ['Salomon', /^salomon/i]];
  var items = shoes.map(function (f) {
    var en = txt(f, 'h3', 'en'), b = 'Other';
    BRANDS.some(function (x) { if (x[1].test(en)) { b = x[0]; return true; } });
    return { f: f, brand: b, typeEn: txt(f, '.ex-meta', 'en'), typeZh: txt(f, '.ex-meta', 'zh'), hay: (f.textContent + ' ' + b).toLowerCase() };
  });

  var bar = document.createElement('div'); bar.className = 'pc-tools sh-tools';
  bar.innerHTML =
    '<label class="pc-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>' +
    '<input type="search" autocomplete="off" spellcheck="false"><button type="button" class="pc-clear" hidden>×</button></label>' +
    '<div class="sh-row sh-brands"></div><div class="sh-row sh-types"></div>' +
    '<p class="sh-count"></p>';
  shelf.parentNode.insertBefore(bar, shelf);
  var input = bar.querySelector('input'), clear = bar.querySelector('.pc-clear');
  var brandRow = bar.querySelector('.sh-brands'), typeRow = bar.querySelector('.sh-types'), countEl = bar.querySelector('.sh-count');
  var brand = '', type = '';

  var qOk = function (it) { var q = input.value.trim().toLowerCase(); return !q || q.split(/\s+/).every(function (w) { return it.hay.indexOf(w) >= 0; }); };
  var bOk = function (it) { return !brand || it.brand === brand; };
  var tOk = function (it) { return !type || it.typeEn === type; };

  // Chip counts follow the other filter, so a pick never leads to an empty shelf.
  function chips(row, key, label, get, set, others) {
    var m = {}, order = [];
    items.forEach(function (it) { if (!(it[key] in m)) { m[it[key]] = 0; order.push(it[key]); } if (others(it)) m[it[key]]++; });
    order.sort(function (a, b) { return m[b] - m[a]; });
    row.innerHTML = '';
    var l = document.createElement('span'); l.className = 'sh-label'; l.textContent = label; row.appendChild(l);
    var total = items.filter(others).length;
    [''].concat(order).forEach(function (k) {
      var n = k === '' ? total : m[k];
      if (k !== '' && !n && get() !== k) return;
      var b = document.createElement('button'); b.type = 'button'; b.className = 'pc-chip' + (get() === k ? ' on' : '');
      b.setAttribute('aria-pressed', get() === k);
      var name = k === '' ? T('All', '全部') : k;
      if (key === 'typeEn' && k) { var it = items.filter(function (i) { return i.typeEn === k; })[0]; name = T(it.typeEn, it.typeZh); }
      b.textContent = name + ' '; var s = document.createElement('small'); s.textContent = n; b.appendChild(s);
      b.addEventListener('click', function () { set(k); apply(); });
      row.appendChild(b);
    });
  }
  function apply() {
    var n = 0;
    clear.hidden = !input.value;
    items.forEach(function (it) { var ok = bOk(it) && tOk(it) && qOk(it); it.f.hidden = !ok; if (ok) n++; });
    countEl.textContent = n === items.length ? T(items.length + ' pairs on the shelves', '鞋柜里一共 ' + items.length + ' 双')
      : n ? T('Showing ' + n + ' of ' + items.length + ' pairs', '显示 ' + n + ' / ' + items.length + ' 双')
      : T('No pair matches that.', '没有找到这样的鞋。');
    input.placeholder = T('Search shoes… (e.g. 2002R, GORE-TEX)', '搜鞋子…（如 2002R、GORE-TEX）');
    input.setAttribute('aria-label', T('Search shoes', '搜索鞋子'));
    chips(brandRow, 'brand', T('Brand', '品牌'), function () { return brand; }, function (v) { brand = v; }, function (it) { return tOk(it) && qOk(it); });
    chips(typeRow, 'typeEn', T('Type', '类型'), function () { return type; }, function (v) { type = v; }, function (it) { return bOk(it) && qOk(it); });
  }
  input.addEventListener('input', apply);
  input.addEventListener('keydown', function (e) { if (e.key === 'Escape') { input.value = ''; apply(); } });
  clear.addEventListener('click', function () { input.value = ''; apply(); input.focus(); });
  new MutationObserver(apply).observe(root, { attributes: true, attributeFilter: ['data-lang'] });
  apply();

  // Easter egg: tap "Shoe cabinet" 8 times quickly and the shoes become stickers all over the background.
  var KEY = 'jelly-shoe-bg', layer = null, toast = null, tt;
  function say(msg) {
    if (!toast) { toast = document.createElement('div'); toast.className = 'egg-toast'; toast.setAttribute('role', 'status'); document.body.appendChild(toast); }
    toast.textContent = msg; toast.classList.add('on');
    clearTimeout(tt); tt = setTimeout(function () { toast.classList.remove('on'); }, 3200);
  }
  function stick(animate) {
    var srcs = items.map(function (it) { var i = it.f.querySelector('img'); return i && i.getAttribute('src'); }).filter(Boolean);
    layer = document.createElement('div'); layer.className = 'shoe-bg'; layer.setAttribute('aria-hidden', 'true');
    var cell = innerWidth < 700 ? 150 : 230, cols = Math.ceil(innerWidth / cell) + 1, rows = Math.ceil(innerHeight / cell) + 1, n = 0;
    for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) {
      var im = document.createElement('img'); im.alt = ''; im.decoding = 'async';
      im.src = srcs[(r * 7 + c * 3 + Math.floor(Math.random() * 3)) % srcs.length];
      var w = cell * (0.62 + Math.random() * 0.3);
      im.style.width = w + 'px';
      im.style.left = (c * cell + (r % 2 ? cell / 2 : 0) - cell / 2 + (Math.random() - .5) * cell * .35) + 'px';
      im.style.top = (r * cell - cell / 3 + (Math.random() - .5) * cell * .35) + 'px';
      im.style.setProperty('--rot', (Math.random() * 60 - 30).toFixed(1) + 'deg');
      im.style.animationDelay = animate ? (n * 28) + 'ms' : '0ms';
      if (!animate) im.style.animation = 'none';
      layer.appendChild(im); n++;
    }
    document.body.insertBefore(layer, document.body.firstChild);
  }
  function peel() { if (!layer) return; var l = layer; layer = null; l.classList.add('off'); setTimeout(function () { l.remove(); }, 500); }
  function toggle() {
    if (layer) { peel(); try { localStorage.removeItem(KEY); } catch (e) {} say(T('Stickers peeled off. Back to normal.', '贴纸撕掉啦，恢复原样。')); }
    else { stick(true); try { localStorage.setItem(KEY, '1'); } catch (e) {} say(T('👟 Shoe stickers everywhere! Tap “Shoe cabinet” 8 times again to peel them off.', '👟 鞋鞋贴纸贴满啦！再连点 8 下「鞋柜」就撕掉。')); }
  }
  var hits = 0, last = 0;
  function tap() { var now = Date.now(); hits = now - last < 700 ? hits + 1 : 1; last = now; if (hits >= 8) { hits = 0; toggle(); } }
  var tabBtn = document.querySelector('.g-tabs button[data-cat="shoes"]');
  if (tabBtn) tabBtn.addEventListener('click', tap);
  var title = group.querySelector('.g-title h2');
  if (title) { title.style.cursor = 'pointer'; title.addEventListener('click', tap); }
  var redo; addEventListener('resize', function () { if (!layer) return; clearTimeout(redo); redo = setTimeout(function () { layer.remove(); layer = null; stick(false); }, 300); });
  try { if (localStorage.getItem(KEY)) stick(false); } catch (e) {}
})();
