(function () {
  var root = document.documentElement;

  // ---- Language: saved choice > browser language > English ----
  function setLang(lang) {
    root.setAttribute('data-lang', lang);
    root.setAttribute('lang', lang === 'zh' ? 'zh-CN' : 'en');
    // Posts that have separate CN / EN versions on the blog
    document.querySelectorAll('[data-lang-href-zh]').forEach(function (a) {
      if (!a.dataset.hrefEn) a.dataset.hrefEn = a.getAttribute('href');
      a.setAttribute('href', lang === 'zh' ? a.dataset.langHrefZh : a.dataset.hrefEn);
    });
    try { localStorage.setItem('lang', lang); } catch (e) {}
  }
  var saved = null;
  try { saved = localStorage.getItem('lang'); } catch (e) {}
  var params = new URLSearchParams(location.search);
  var initial = params.get('lang') || saved ||
    ((navigator.language || '').toLowerCase().indexOf('zh') === 0 ? 'zh' : 'en');
  setLang(initial === 'zh' ? 'zh' : 'en');

  document.querySelector('.lang-toggle').addEventListener('click', function () {
    setLang(root.getAttribute('data-lang') === 'zh' ? 'en' : 'zh');
  });

  // ---- Nav border on scroll ----
  var nav = document.querySelector('.nav');
  var bar = document.createElement('span');
  bar.className = 'scroll-progress'; bar.setAttribute('aria-hidden', 'true');
  if (nav) nav.appendChild(bar);
  function onScroll() {
    if (!nav) return;
    nav.classList.toggle('scrolled', window.scrollY > 8);
    var max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.setProperty('--p', max > 0 ? Math.min(1, window.scrollY / max) : 0);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // ---- Reveal on scroll ----
  if ('IntersectionObserver' in window && !params.has('static')) {
    var targets = document.querySelectorAll('.section-head, .about-grid, .research-grid, .timeline li, .card, .post, .proj, .tile, .b-card, .stat, .press-item, .friend-q, .exhibit');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    targets.forEach(function (t) { t.classList.add('reveal'); io.observe(t); });
  } else {
    root.classList.add('no-io');
  }

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // ---- Home: typing rotator ----
  document.querySelectorAll('.rotator[data-words]').forEach(function (el) {
    var words = el.getAttribute('data-words').split('|');
    if (reduce || words.length < 2) return;
    var w = 0, i = words[0].length, deleting = true;
    var sl = document.body.getAttribute('data-site') === 'pro' ? 1.7 : 1; // the work site moves more calmly
    function tick() {
      var word = words[w];
      if (deleting) {
        i--; el.textContent = word.slice(0, i);
        if (i <= 0) { deleting = false; w = (w + 1) % words.length; }
        setTimeout(tick, 32 * sl);
      } else {
        word = words[w]; i++; el.textContent = word.slice(0, i);
        if (i >= word.length) { deleting = true; setTimeout(tick, 2400 * sl); }
        else setTimeout(tick, 60 * sl);
      }
    }
    setTimeout(tick, 2600);
  });

  // ---- Home: count-up numbers ----
  var counters = document.querySelectorAll('.count[data-to]');
  if (counters.length && 'IntersectionObserver' in window && !reduce) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        cio.unobserve(e.target);
        var el = e.target, to = parseFloat(el.dataset.to), dec = parseInt(el.dataset.dec || '0', 10), t0 = null;
        function step(ts) {
          if (!t0) t0 = ts;
          var k = Math.min(1, (ts - t0) / (document.body.getAttribute('data-site') === 'pro' ? 2400 : 1400)), v = to * (1 - Math.pow(1 - k, 3));
          el.textContent = v.toFixed(dec);
          if (k < 1) requestAnimationFrame(step);
        }
        el.textContent = (0).toFixed(dec);
        requestAnimationFrame(step);
      });
    }, { threshold: .6 });
    counters.forEach(function (c) { cio.observe(c); });
  }

  // ---- Home: hero spotlight follows the pointer ----
  var heroWrap = document.querySelector('.hero-wrap');
  if (heroWrap && finePointer && !reduce) {
    heroWrap.addEventListener('pointermove', function (e) {
      var r = heroWrap.getBoundingClientRect();
      heroWrap.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      heroWrap.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  }

  // ---- 3D tilt + glare on cards ----
  if (finePointer && !reduce) {
    document.querySelectorAll('.tile, .b-card').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        el.style.transform = 'perspective(900px) rotateX(' + ((.5 - y) * 6).toFixed(2) + 'deg) rotateY(' + ((x - .5) * 8).toFixed(2) + 'deg) translateY(-4px)';
        el.style.setProperty('--gx', (x * 100) + '%');
        el.style.setProperty('--gy', (y * 100) + '%');
      });
      el.addEventListener('pointerleave', function () { el.style.transform = ''; });
    });
  }

  // ---- In-page links to a collapsed project open it ----
  function openTarget(hash) {
    var t = hash && hash.length > 1 && document.getElementById(hash.slice(1));
    if (t && t.tagName === 'DETAILS') t.open = true;
  }
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function () { openTarget(a.getAttribute('href')); });
  });
  openTarget(location.hash);
  window.addEventListener('hashchange', function () { openTarget(location.hash); });

  // ---- Gallery: album tabs (All / Travel / Inventions / Friends / Showcase), also via #travel etc. ----
  var gTabs = document.querySelector('.g-tabs');
  if (gTabs) {
    var gGroups = Array.prototype.slice.call(document.querySelectorAll('.g-group[data-cat]'));
    var gButtons = Array.prototype.slice.call(gTabs.querySelectorAll('button[data-cat]'));
    var gCount = function (cat) {
      var gs = cat === 'all' ? gGroups : gGroups.filter(function (g) { return g.dataset.cat === cat; });
      return gs.reduce(function (n, g) { return n + g.querySelectorAll('.gallery > a, .exhibit, .museum').length; }, 0);
    };
    var gHub = document.querySelector('.g-hub');
    if (gHub) Array.prototype.forEach.call(gHub.querySelectorAll('.g-hall'), function (h) {
      var n = gCount(h.dataset.cat), out = h.querySelector('.gh-n'), pics = h.querySelector('.gh-pics');
      var grp = document.querySelector('.g-group[data-cat="' + h.dataset.cat + '"]');
      var srcs = grp ? Array.prototype.map.call(grp.querySelectorAll('img'), function (im) { return im.getAttribute('src'); }) : [];
      srcs = srcs.filter(function (v, i) { return srcs.indexOf(v) === i; });
      for (var i = srcs.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = srcs[i]; srcs[i] = srcs[j]; srcs[j] = t; }
      if (pics) {
        if (!srcs.length) pics.innerHTML = '<span class="gh-empty"><span lang="en">Shelf being set up</span><span lang="zh">展台布置中</span></span>';
        srcs.slice(0, 1).forEach(function (src) { var im = document.createElement('img'); im.src = src; im.alt = ''; im.loading = 'lazy'; im.decoding = 'async'; pics.appendChild(im); });
      }
      var ico = h.querySelector('.gh-ico');
      if (ico && srcs.length) { var pic = document.createElement('img'); pic.className = 'gh-pic'; pic.src = srcs[0]; pic.alt = ''; pic.decoding = 'async'; pic.draggable = false; ico.insertBefore(pic, ico.firstChild); ico.classList.add('has-pic'); }
      if (n) h.dataset.n = n > 99 ? '99+' : n; else h.classList.add('gh-soon');
      out.innerHTML = n ? '<span lang="en">' + n + ' on show</span><span lang="zh">' + n + ' 件展品</span>' : '<span lang="en">Coming soon</span><span lang="zh">即将上架</span>';
    });
    gButtons.forEach(function (b) {
      if (b.classList.contains('g-back')) { b.addEventListener('click', function () { gPick('all', true); }); return; }
      var n = document.createElement('small'); n.textContent = gCount(b.dataset.cat); b.appendChild(n);
      b.addEventListener('click', function () { gPick(b.dataset.cat, true); });
    });
    var gPick = function (cat, user) {
      if (!gButtons.some(function (b) { return b.dataset.cat === cat; })) cat = 'all';
      gButtons.forEach(function (b) { b.classList.toggle('on', b.dataset.cat === cat); b.setAttribute('aria-pressed', b.dataset.cat === cat); });
      if (gHub) {
        var hubMode = cat === 'all';
        if (hubMode && user && !reduce) { gHub.classList.remove('g-in'); void gHub.offsetWidth; gHub.classList.add('g-in'); }
        gHub.hidden = !hubMode; gTabs.hidden = hubMode;
      }
      gGroups.forEach(function (g) {
        var show = (cat === 'all' && !gHub) || g.dataset.cat === cat;
        if (show && user && !reduce) { g.classList.remove('g-in'); void g.offsetWidth; g.classList.add('g-in'); }
        g.hidden = !show;
      });
      var on = gTabs.querySelector('.on');
      if (on) { var tr = gTabs.getBoundingClientRect(), br = on.getBoundingClientRect(); gTabs.scrollLeft += (br.left + br.width / 2) - (tr.left + tr.width / 2); }
      if (user && history.replaceState) history.replaceState(null, '', cat === 'all' ? location.pathname + location.search : '#' + cat);
    };
    gPick((location.hash || '').slice(1), false);
    window.addEventListener('hashchange', function () { gPick(location.hash.slice(1), true); });
  }

  // ---- Showcase: sub-category chips inside a hall (e.g. electronics by type) ----
  Array.prototype.forEach.call(document.querySelectorAll('.sub-tabs'), function (bar) {
    var box = bar.nextElementSibling, figs = Array.prototype.slice.call(box.querySelectorAll('.exhibit[data-sub]'));
    var btns = Array.prototype.slice.call(bar.querySelectorAll('button'));
    btns.forEach(function (b) {
      var n = b.dataset.sub === 'all' ? figs.length : figs.filter(function (f) { return f.dataset.sub === b.dataset.sub; }).length;
      b.querySelector('small').textContent = n;
      b.addEventListener('click', function () {
        btns.forEach(function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
        figs.forEach(function (f) { f.hidden = b.dataset.sub !== 'all' && f.dataset.sub !== b.dataset.sub; if (!f.hidden) f.classList.add('in'); });
      });
    });
  });

  // ---- Fold long sections on portrait screens (life home): preview + "Show more"
  (function () {
    var secs = document.querySelectorAll('.fold-sec');
    if (!secs.length || !window.matchMedia) return;
    var mq = matchMedia('(orientation: portrait) and (max-width: 1024px)');
    var MORE = '<span lang="en">Show more</span><span lang="zh">展开</span>', LESS = '<span lang="en">Show less</span><span lang="zh">收起</span>';
    var all = [];
    Array.prototype.forEach.call(secs, function (sec) {
      var head = sec.querySelector('.section-head'); if (!head) return;
      var body = document.createElement('div'); body.className = 'fold-body'; body.id = (sec.id || 'sec') + '-fold';
      while (head.nextSibling) body.appendChild(head.nextSibling);
      sec.appendChild(body);
      var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'fold-btn'; btn.setAttribute('aria-controls', body.id);
      sec.appendChild(btn);
      var set = function (open, scroll) {
        sec.classList.toggle('fold-open', open); btn.setAttribute('aria-expanded', open); btn.innerHTML = open ? LESS : MORE;
        if (!open && scroll) { var y = sec.getBoundingClientRect().top + scrollY - 80; if (y < scrollY) scrollTo({ top: y, behavior: 'smooth' }); }
      };
      btn.addEventListener('click', function () { set(!sec.classList.contains('fold-open'), true); });
      sec.addEventListener('focusin', function (e) { if (e.target !== btn && !sec.classList.contains('fold-open') && sec.classList.contains('fold-on')) set(true); });
      set(false);
      all.push({ sec: sec, body: body, set: set });
    });
    var check = function () {
      all.forEach(function (o) {
        // only fold when it saves real space
        o.sec.classList.remove('fold-on');
        var on = mq.matches && o.body.scrollHeight > 520;
        o.sec.classList.toggle('fold-on', on);
      });
    };
    var openHash = function () {
      var t = location.hash && document.getElementById(location.hash.slice(1));
      all.forEach(function (o) { if (t && o.sec.contains(t) && o.sec.classList.contains('fold-on')) { o.set(true); setTimeout(function () { t.scrollIntoView(); }, 30); } });
    };
    check(); openHash();
    if (mq.addEventListener) mq.addEventListener('change', check); else if (mq.addListener) mq.addListener(check);
    addEventListener('load', check); addEventListener('hashchange', openHash);
    setTimeout(check, 2500);
  })();

  // ---- Lightbox: photo gallery + project screenshots (arrows stay within one group) ----
  var links = Array.prototype.slice.call(document.querySelectorAll('.gallery a, .proj-shots a, .article-body a.zoom'));
  var box = document.querySelector('.lightbox');
  if (!box) return;
  var img = box.querySelector('img');
  var group = [], idx = 0;
  function show(i) {
    idx = (i + group.length) % group.length;
    img.src = group[idx].getAttribute('href');
  }
  function open(a) {
    group = Array.prototype.slice.call(a.closest('.gallery, .proj-shots, .article-body > [lang], .article-body').querySelectorAll('.gallery > a, .proj-shots > a, a.zoom'));
    show(group.indexOf(a)); box.hidden = false; document.body.style.overflow = 'hidden';
  }
  function close() { box.hidden = true; img.src = ''; document.body.style.overflow = ''; }
  links.forEach(function (a) {
    a.addEventListener('click', function (e) { e.preventDefault(); open(a); });
  });
  box.querySelector('.lb-close').addEventListener('click', close);
  box.querySelector('.lb-prev').addEventListener('click', function () { show(idx - 1); });
  box.querySelector('.lb-next').addEventListener('click', function () { show(idx + 1); });
  box.addEventListener('click', function (e) { if (e.target === box) close(); });
  document.addEventListener('keydown', function (e) {
    if (box.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') show(idx - 1);
    if (e.key === 'ArrowRight') show(idx + 1);
  });
})();

// A note for anyone who opens the developer console
try {
  console.log('%c🪼 Hi, curious one.', 'font: 700 18px/1.6 Georgia, serif; color: #ff9f1c;');
  console.log('%cLooking at the source? We should talk: jinzheliu@outlook.com\n在看源代码？我们应该聊聊：jinzheliu@outlook.com\n(Or open the terminal with ~ and type: sudo hire jelly)', 'font: 13px/1.6 ui-monospace, Menlo, monospace; color: #3ddc97;');
} catch (e) {}

// ---- Portrait phones: iPhone-style bottom tab bar + swipe left/right between the top-level pages
(function () {
  var header = document.querySelector('.nav'), links = header && header.querySelectorAll('nav a');
  if (!links || !links.length || !window.matchMedia) return;
  var mq = matchMedia('(orientation: portrait) and (max-width: 760px)'), root = document.documentElement;
  var norm = function (p) { return p.replace(/index(\.html)?$/, '').replace(/\.html$/, '').replace(/\/+$/, '') || '/'; };
  var here = norm(location.pathname);
  var I = {
    life: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h4.5v-5.5h4v5.5h4.5V10"/>',
    gallery: '<rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="9" cy="10" r="1.8"/><path d="m4 17 5-4.5 4 3.5 3-2.5 4 3.5"/>',
    showcase: '<path d="M3 9 12 4l9 5"/><path d="M5 9.5v8M9.7 9.5v8M14.3 9.5v8M19 9.5v8M3 20h18"/>',
    writing: '<path d="M14.5 4.5 19.5 9.5 9 20H4v-5z"/><path d="m12.5 6.5 5 5"/>',
    games: '<rect x="2.5" y="7" width="19" height="11" rx="5.5"/><path d="M7.5 10.5v4M5.5 12.5h4"/><circle cx="15.5" cy="11.5" r="1"/><circle cx="18" cy="13.8" r="1"/>',
    celebrate: '<path d="M4 20.5 8.5 8l7.5 7.5z"/><path d="M8.5 8c2 2 5.5 5.5 7.5 7.5"/><path d="M14 4.5c.6 1.2.4 2.2-.5 3M19.5 10c-1.2-.6-2.2-.4-3 .5M17 3.5v2M20.5 7h-2M12 3l.5 1.2"/>',
    guestbook: '<path d="M4 5.5h16v10.5H10l-4.5 3.5V16H4z"/><path d="M8 9.5h8M8 12.5h5"/>',
    about: '<circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20c.8-4 3.8-6 7.5-6s6.7 2 7.5 6"/>',
    research: '<path d="M9.5 3.5h5M10.5 3.5v6L5 19a1.3 1.3 0 0 0 1.1 1.5h11.8A1.3 1.3 0 0 0 19 19l-5.5-9.5v-6"/><path d="M7.5 15h9"/>',
    experience: '<rect x="3" y="7.5" width="18" height="12" rx="2.5"/><path d="M8.5 7.5V5.5a1.5 1.5 0 0 1 1.5-1.5h4a1.5 1.5 0 0 1 1.5 1.5v2M3 12.5h18"/>',
    projects: '<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>',
    cv: '<path d="M6 3.5h8l4.5 4.5v12.5H6z"/><path d="M13.5 3.5V8.5h5M9 13h6M9 16.5h6"/>'
  };
  var key = function (a) {
    var h = a.getAttribute('href') || '';
    if (/#guestbook/.test(h)) return 'guestbook';
    if (/\.pdf/.test(h)) return 'cv';
    // name the page by its resolved path, so "../life" (pages in writing/) and "./" (= writing/) work too
    var k = a.pathname.replace(/\.html$/, '').replace(/\/index$/, '').replace(/\/+$/, '').split('/').pop();
    return I[k] ? k : 'projects';
  };
  // the pages a swipe moves between: same-site pages, not anchors on this page or files
  var seq = [];
  Array.prototype.forEach.call(links, function (a) {
    if (a.target === '_blank' || a.hash || /\.pdf/.test(a.href)) return;
    seq.push(a);
  });
  var cur = -1;
  seq.forEach(function (a, i) { if (norm(a.pathname) === here) cur = i; });
  var active = header.querySelector('nav a[aria-current="page"]');
  if (cur < 0 && active) cur = seq.indexOf(active); // a page that sits under one of the links

  // tab bar
  var bar = document.createElement('nav'); bar.className = 'tabbar'; bar.setAttribute('aria-label', 'Tabs');
  Array.prototype.forEach.call(links, function (a) {
    var t = document.createElement('a'); t.href = a.getAttribute('href'); t.className = 'tb-item';
    if (a.target) { t.target = a.target; t.rel = 'noopener'; }
    var zh = a.getAttribute('data-lang-href-zh'); if (zh) t.setAttribute('data-lang-href-zh', zh);
    if (a === active) t.setAttribute('aria-current', 'page');
    t.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + I[key(a)] + '</svg><span class="tb-label">' + a.innerHTML + '</span>';
    t.addEventListener('click', function (e) {
      if (a === active && norm(a.pathname) === here && !t.hash && !a.target) { e.preventDefault(); scrollTo({ top: 0, behavior: 'smooth' }); return; }
      var j = seq.indexOf(a); if (j >= 0 && cur >= 0) dir(j > cur ? 'fwd' : 'back');
    });
    bar.appendChild(t);
  });
  if (links.length > 6) bar.classList.add('tb-many');
  document.body.appendChild(bar);
  // keep the CV link in the right language
  var syncLang = function () { var zhOn = root.getAttribute('data-lang') === 'zh'; bar.querySelectorAll('[data-lang-href-zh]').forEach(function (t) { var a = Array.prototype.find.call(links, function (l) { return l.getAttribute('data-lang-href-zh') === t.getAttribute('data-lang-href-zh'); }); if (a) t.href = a.href; }); };
  new MutationObserver(syncLang).observe(root, { attributes: true, attributeFilter: ['data-lang'] });

  var dir = function (d) { try { sessionStorage.setItem('mtab-dir', d); } catch (e) {} };
  var apply = function () { root.classList.toggle('m-app', mq.matches); };
  apply(); if (mq.addEventListener) mq.addEventListener('change', apply); else if (mq.addListener) mq.addListener(apply);

  // slide direction for the page that is arriving (View Transitions where supported, a CSS slide otherwise)
  var inDir = null; try { inDir = sessionStorage.getItem('mtab-dir'); sessionStorage.removeItem('mtab-dir'); } catch (e) {}
  addEventListener('pageswap', function (e) { var vt = e.viewTransition; if (vt) [vt.ready, vt.finished, vt.updateCallbackDone].forEach(function (pr) { if (pr && pr.catch) pr.catch(function () {}); }); });
  addEventListener('pagereveal', function (e) { var vt = e.viewTransition; if (!vt) return; [vt.ready, vt.finished, vt.updateCallbackDone].forEach(function (pr) { if (pr && pr.catch) pr.catch(function () {}); }); if (inDir) { try { vt.types.add(inDir); } catch (x) {} } });
  if (inDir && mq.matches && !(window.CSS && CSS.supports && CSS.supports('view-transition-name: a') && 'onpagereveal' in window)) {
    root.classList.add('mtab-in-' + inDir); setTimeout(function () { root.classList.remove('mtab-in-' + inDir); }, 500);
  }

  if (cur < 0) return; // only the top-level pages swipe
  // warm up the neighbours so the swipe feels instant
  [seq[cur - 1], seq[cur + 1]].forEach(function (a) { if (!a) return; var l = document.createElement('link'); l.rel = 'prefetch'; l.href = a.href; document.head.appendChild(l); });

  var sx, sy, st, dx, lock, moving = [], W;
  var blocked = function (el) {
    for (var n = el; n && n !== document.body; n = n.parentElement) {
      if (n.matches('input, textarea, select, canvas, [contenteditable], .no-swipe, .tabbar, .nav')) return true;
      var cs = getComputedStyle(n);
      if (cs.position === 'fixed') return true; // sheets, lightboxes, pets
      if ((cs.overflowX === 'auto' || cs.overflowX === 'scroll') && n.scrollWidth > n.clientWidth + 2) return true;
    }
    return document.body.style.overflow === 'hidden' || root.classList.contains('kp-open');
  };
  var setX = function (x, anim) {
    moving.forEach(function (el) { el.style.transition = anim ? 'transform .22s cubic-bezier(.2,.8,.2,1), opacity .22s' : 'none'; el.style.transform = x ? 'translate3d(' + x + 'px,0,0)' : ''; el.style.opacity = anim && Math.abs(x) >= W ? '0' : ''; });
  };
  var reset = function () { moving.forEach(function (el) { el.style.transition = el.style.transform = el.style.opacity = el.style.willChange = ''; }); moving = []; };
  addEventListener('pageshow', function () { reset(); }); // coming back from the next page (bfcache)
  document.addEventListener('touchstart', function (e) {
    lock = null; dx = 0;
    if (!root.classList.contains('m-app') || e.touches.length !== 1) { lock = 'no'; return; }
    var t = e.touches[0]; W = innerWidth;
    if (t.clientX < 22 || t.clientX > W - 22 || blocked(e.target)) { lock = 'no'; return; } // leave the edges to the browser's own back swipe
    sx = t.clientX; sy = t.clientY; st = Date.now();
  }, { passive: true });
  document.addEventListener('touchmove', function (e) {
    if (lock === 'no' || e.touches.length !== 1) return;
    var t = e.touches[0], mx = t.clientX - sx, my = t.clientY - sy;
    if (!lock) {
      if (Math.abs(mx) < 10 && Math.abs(my) < 10) return;
      lock = Math.abs(mx) > Math.abs(my) * 1.4 ? 'x' : 'no';
      if (lock !== 'x') return;
      moving = Array.prototype.filter.call(document.body.children, function (el) { return el.tagName !== 'SCRIPT' && el !== bar && el !== header && getComputedStyle(el).position !== 'fixed'; });
      moving.forEach(function (el) { el.style.willChange = 'transform'; });
    }
    var target = seq[cur + (mx < 0 ? 1 : -1)];
    dx = target ? mx : mx * 0.25; // rubber band at the ends
    setX(dx);
  }, { passive: true });
  var end = function () {
    if (lock !== 'x') { lock = null; return; }
    lock = null;
    var v = Math.abs(dx) / Math.max(1, Date.now() - st), go = Math.abs(dx) > W * 0.28 || (v > 0.45 && Math.abs(dx) > 50);
    var next = seq[cur + (dx < 0 ? 1 : -1)];
    if (go && next) {
      dir(dx < 0 ? 'fwd' : 'back');
      setX(dx < 0 ? -W : W, true);
      setTimeout(function () { location.href = next.href; }, 170);
    } else { setX(0, true); setTimeout(reset, 260); }
  };
  document.addEventListener('touchend', end); document.addEventListener('touchcancel', end);
})();

// ---- Menus under the header: they drop down when the mouse rests on a link (phones have the same choices on the pages)
// jellyDrop(anchor, items): an item is { en, zh, href } or { en, zh, act }
window.jellyDrop = (function () {
  var header = document.querySelector('.nav'), openOne = null;
  var norm = function (p) { return p.replace(/index(\.html)?$/, '').replace(/\.html$/, ''); };
  return function (link, items) {
    if (!header || !link) return;
    var box = document.createElement('div'), t = 0, back = false; box.className = 'nav-drop';
    items.forEach(function (it) {
      var a = document.createElement(it.href ? 'a' : 'button');
      a.innerHTML = '<span lang="en">' + it.en + '</span><span lang="zh">' + it.zh + '</span>';
      if (it.href) a.href = it.href; else a.type = 'button';
      a.addEventListener('click', function () { shut(); if (it.act) it.act(); else if (a.hash && norm(a.pathname) === norm(location.pathname)) scrollTo(0, 0); });
      box.appendChild(a);
    });
    var list = Array.prototype.slice.call(box.children);
    header.appendChild(box);
    var shut = function () { clearTimeout(t); box.classList.remove('open'); if (openOne === shut) openOne = null; };
    var close = function (ms) { clearTimeout(t); t = setTimeout(shut, ms); };
    var open = function () {
      clearTimeout(t); if (openOne && openOne !== shut) openOne(); openOne = shut;
      list.forEach(function (a) { if (a.href && norm(a.pathname) === norm(location.pathname) && a.hash === location.hash) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
      var r = link.getBoundingClientRect(), h = header.getBoundingClientRect(), half = box.offsetWidth / 2 + 8;
      box.style.left = Math.max(half, Math.min(h.width - half, r.left - h.left + r.width / 2)) + 'px'; box.style.top = (r.bottom - h.top) + 'px'; box.classList.add('open');
    };
    [link, box].forEach(function (e) {
      e.addEventListener('pointerenter', function (ev) { if (ev.pointerType !== 'touch') open(); });
      e.addEventListener('pointerleave', function () { close(220); });
      e.addEventListener('focusout', function () { close(120); });
    });
    link.addEventListener('focus', function () { if (!back && link.matches(':focus-visible')) open(); });
    link.addEventListener('click', shut);
    link.addEventListener('keydown', function (e) { if (e.key === 'ArrowDown') { e.preventDefault(); open(); void box.offsetWidth; list[0].focus(); } });
    box.addEventListener('focusin', function () { clearTimeout(t); });
    box.addEventListener('keydown', function (e) {
      var n = list.indexOf(document.activeElement), d = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
      if (e.key === 'Escape' || (d && n + d < 0)) { e.preventDefault(); back = true; link.focus(); back = false; shut(); } else if (d) { e.preventDefault(); list[Math.min(list.length - 1, n + d)].focus(); }
    });
  };
})();
(function () {
  var MENUS = {
    celebrate: [['Comfort', '安慰', 'comfort']],
    gallery: [['Travel', '旅游', '#travel'], ['Inventions', '发明', '#inventions'], ['Friends', '朋友', '#friends'], ['Middle school', '初中', '#school'], ['High school', '高中', '#highschool']],
    showcase: [['Showroom', '展厅', '#cars'], ['Shoe cabinet', '鞋柜', '#shoes'], ['Electronics window', '电子产品', '#tech'], ['Toy shelf', '玩具书架', '#toys'], ['Transport museums', '交通博物馆', '#museums'], ['Postcard wall', '明信片墙', '#cards'], ['Game arcade', '游戏厅', '#games']],
    games: [['Pocket Jelly', '口袋金桔', 'pocket-jelly'], ['Road to Skye', '去斯凯岛的路', 'road-to-skye']]
  };
  Array.prototype.forEach.call(document.querySelectorAll('.nav nav a'), function (a) {
    var h = a.getAttribute('href') || '', k = h.replace(/^.*\//, ''), up = h.slice(0, h.length - k.length); if (!MENUS[k]) return;
    jellyDrop(a, MENUS[k].map(function (m) { return { en: m[0], zh: m[1], href: m[2].charAt(0) === '#' ? h + m[2] : up + m[2] }; }));
  });
})();
