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
  function onScroll() { nav.classList.toggle('scrolled', window.scrollY > 8); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // ---- Reveal on scroll ----
  if ('IntersectionObserver' in window && !params.has('static')) {
    var targets = document.querySelectorAll('.section-head, .about-grid, .research-grid, .timeline li, .card, .post, .proj, .tile');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    targets.forEach(function (t) { t.classList.add('reveal'); io.observe(t); });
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
