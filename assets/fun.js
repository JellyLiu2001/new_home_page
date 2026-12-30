/* Fun extras: ⌘K search, ~ terminal, hero drone, guestbook.
   Loaded after main.js on every page. No dependencies. */
(function () {
  function eggRec(id) { if (window.JellyEggs) return JellyEggs.hit(id); try { var f = JSON.parse(localStorage.getItem('jelly-eggs')) || {}; if (!f[id]) { f[id] = Date.now(); localStorage.setItem('jelly-eggs', JSON.stringify(f)); } } catch (e) {} }
  var root = document.documentElement;
  var BASE = new URL('..', document.currentScript.src).href; // site root (works on file:// too)
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(pointer: fine)').matches;
  var isMac = /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent);
  var MOD = isMac ? '⌘' : 'Ctrl ';

  function lang() { return root.getAttribute('data-lang') === 'zh' ? 'zh' : 'en'; }
  function t(en, zh) { return lang() === 'zh' ? zh : en; }
  function u(path) { return BASE + path; }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function typing(e) {
    var n = e.target;
    return n && (n.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(n.tagName));
  }
  function go(path) {
    var target = new URL(u(path));
    var here = new URL(location.href);
    if (target.pathname === here.pathname && target.hash) {
      if (location.hash === target.hash) {
        var n = document.getElementById(target.hash.slice(1));
        if (n) { if (n.tagName === 'DETAILS') n.open = true; n.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); }
      } else location.hash = target.hash;
    } else location.href = target.href;
  }
  // Re-render language-dependent bits when the language toggles
  var langHooks = [];
  new MutationObserver(function () { langHooks.forEach(function (f) { f(); }); })
    .observe(root, { attributes: true, attributeFilter: ['data-lang'] });

  /* ------------------------------------------------------------------
     Site index (search + terminal)
     ------------------------------------------------------------------ */
  var ITEMS = [
    // pages
    { k: 'page', en: 'Home', zh: '首页', p: 'work', kw: 'home start' },
    { k: 'page', en: 'Home', zh: '首页', p: 'life', kw: 'home start life 生活', s: 'life' },
    { k: 'page', en: 'About', zh: '关于', p: 'about', kw: 'about me bio 关于我 education 教育' },
    { k: 'page', en: 'Research', zh: '研究', p: 'research', kw: 'phd 博士 aerial robotics 空中机器人' },
    { k: 'page', en: 'Experience', zh: '经历', p: 'experience', kw: 'cv resume 简历 teaching assistant 助教 education 教育' },
    { k: 'page', en: 'Projects', zh: '项目', p: 'projects', kw: 'work portfolio 作品' },
    { k: 'page', en: 'Gallery', zh: '相册', p: 'gallery', kw: 'photos photography 照片 摄影', s: 'life' },
    { k: 'page', en: 'Showcase', zh: '陈列馆', p: 'showcase', kw: 'things gadgets car collection toys electronics 展品 收藏 物品 玩具 电子产品 橱窗 书架', s: 'life' },
    { k: 'page', en: 'Transport museums', zh: '交通博物馆', p: 'showcase#museums', kw: 'museum car plane train concorde mallard porsche bmw audi mercedes louwman routemaster postcard 博物馆 汽车 火车 飞机 协和 明信片', id: 'museums', s: 'life' },
    { k: 'page', en: 'Game arcade', zh: '游戏厅', p: 'showcase#games', kw: 'steam games played library covers 8bit pixel 玩过的游戏 封面 像素 游戏库', id: 'arcade', s: 'life' },
    { k: 'page', en: 'Writing', zh: '文章', p: 'writing/', kw: 'blog posts 博客', id: 'writing', s: 'life' },
    { k: 'page', en: 'Games', zh: '游戏', p: 'games', kw: 'game games play 游戏 小游戏', id: 'games', s: 'life' },
    { k: 'page', en: 'Pocket Jelly (game)', zh: '口袋金桔（游戏）', p: 'pocket-jelly', kw: 'pocket jelly virtual pet tamagotchi game 口袋金桔 电子宠物 游戏', id: 'pocket-jelly', s: 'life' },
    { k: 'page', en: 'Celebrate', zh: '庆祝', p: 'celebrate', kw: 'celebrate celebration party fireworks confetti champagne button 庆祝 烟花 彩纸 香槟 派对 开心', id: 'celebrate', s: 'life' },
    { k: 'page', en: 'Comfort', zh: '安慰', p: 'comfort', kw: 'comfort hug sad tired lantern breathe rain 安慰 抱抱 难过 累 天灯 孔明灯 深呼吸 听雨', id: 'comfort', s: 'life' },
    { k: 'page', en: 'Road to Skye (game)', zh: '一路繁花（游戏）', p: 'road-to-skye', kw: 'road trip skye jazz car drive driving game scotland 公路 自驾 斯凯岛 游戏', id: 'road-to-skye', s: 'life' },
    // sections
    { k: 'section', en: 'In the press', zh: '媒体报道', p: 'about#press', kw: 'news media article 新闻 报道' },
    { k: 'section', en: 'What my supervisors say', zh: '导师评语', p: 'about#supervisors', kw: 'supervisor phd review feedback 导师 评语 评价' },
    { k: 'section', en: 'Certificates & volunteering', zh: '证书与志愿经历', p: 'experience#certificates', kw: 'certificate certification volunteer fire warden baidu leadership drums 证书 志愿 消防 百度 领导力 架子鼓', s: 'pro' },
    { k: 'section', en: 'A bit about me', zh: '关于我', p: 'life#me', kw: 'about me bio 关于我 生日 mbti', s: 'life' },
    { k: 'section', en: 'What friends say', zh: '朋友眼中的我', p: 'life#friends', kw: 'friends quotes 朋友 评价', s: 'life' },
    { k: 'section', en: 'Guestbook', zh: '留言板', p: 'life#guestbook', kw: 'message comment 留言 guest book', id: 'guestbook', s: 'life' },
    { k: 'section', en: 'Morphing quadrotor', zh: '可变形四旋翼', p: 'research#morphing', kw: 'drone quadrotor morph 无人机 变形' },
    { k: 'section', en: 'Obstacle-avoidance ear', zh: '避障耳朵', p: 'research#ear', kw: 'drone acoustic ear sound 无人机 声学 耳朵' },
    { k: 'section', en: 'Personal projects', zh: '个人项目', p: 'projects#life-projects', kw: 'personal side diy 个人 业余' },
    // projects
    { k: 'project', en: 'Online evolution for adaptive swarm-robot communication', zh: '在线进化自适应集群机器人通信', p: 'projects#dissertation', kw: 'msc dissertation thesis swarm 毕设 论文 集群', id: 'swarm' },
    { k: 'project', en: 'Robotic demo day', zh: '机器人展示日', p: 'projects#demo-day', kw: 'slides 幻灯片', id: 'demo-day' },
    { k: 'project', en: 'PID box-pushing with the Pololu 3pi+', zh: 'PID 控制：让 Pololu 3pi+ 推箱', p: 'projects#p-pid', kw: 'pid pololu control 控制', id: 'pid' },
    { k: 'project', en: 'Counting apples: image processing vs. YOLOv5', zh: '数苹果：图像处理 vs. YOLOv5', p: 'projects#p-apples', kw: 'yolo vision opencv 视觉 苹果', id: 'apples' },
    { k: 'project', en: 'Trust repair in verbal & non-verbal robots', zh: '言语与非言语机器人的信任修复', p: 'projects#p-trust', kw: 'hri nao trust 信任', id: 'trust' },
    { k: 'project', en: 'Robot arm modelling', zh: '机械臂建模', p: 'projects#p-arm', kw: 'matlab kinematics 运动学 机械臂', id: 'arm' },
    { k: 'project', en: 'AI Maze Dungeon', zh: 'AI 迷宫地牢', p: 'projects#p-ai-maze', kw: 'machine learning reinforcement 机器学习 强化学习', id: 'ai-maze' },
    { k: 'project', en: 'Automatic maze-solving platform', zh: '自动迷宫解谜系统', p: 'projects#p-maze', kw: 'arduino servo pcb 迷宫', id: 'maze' },
    { k: 'project', en: 'Embedded real-time system', zh: '嵌入式实时系统', p: 'projects#p-rtos', kw: 'freertos arm rslk 嵌入式', id: 'rtos' },
    { k: 'project', en: 'Peak detector on FPGA', zh: 'FPGA 峰值检测器', p: 'projects#p-fpga', kw: 'vhdl fpga', id: 'fpga' },
    { k: 'project', en: 'Switched-mode power supply', zh: '开关电源设计', p: 'projects#p-smps', kw: 'power electronics pwm 电源', id: 'smps' },
    { k: 'project', en: 'Short-stroke ferromagnetic actuator', zh: '短行程铁磁执行器', p: 'projects#p-actuator', kw: 'femm electromagnetic 电磁', id: 'actuator' },
    { k: 'project', en: 'Parameterised cells (VLSI)', zh: '参数化单元的设计与仿真', p: 'projects#p-pcell', kw: 'cadence vlsi', id: 'pcell' },
    { k: 'project', en: 'Vehicle counting system', zh: '车辆计数系统', p: 'projects#p-vehicle', kw: 'circuit comparator 电路', id: 'vehicle' },
    { k: 'project', en: 'COVID-19 & air travel dashboard', zh: '新冠疫情与航班数据可视化', p: 'projects#p-covid', kw: 'python matplotlib covid 疫情 航班', id: 'covid' },
    { k: 'project', en: 'My browser start page', zh: '我的浏览器主页', p: 'projects#front-page', kw: 'front page firebase 主页 书签', id: 'front-page' },
    { k: 'project', en: 'Smart-home panels', zh: '智能家居屏', p: 'projects#smart-home', kw: 'esphome home assistant esp32 智能家居', id: 'smart-home' },
    // writing
    { k: 'writing', en: 'A letter to my high school classmates', zh: '写给高中同学的一封信', p: 'writing/classmates', kw: 'high school classmates christmas letter maple leaf 高中 同学 圣诞 信 枫叶 大家庭', id: 'classmates' },
    { k: 'writing', en: 'Chinese birthday cake', zh: '葡萄牙版本的戚风蛋糕菜谱', p: 'writing/chinese-birthday-cake', kw: '菜谱', id: 'chinese-birthday-cake' },
    { k: 'writing', en: 'Spice Pork', zh: '水煮肉片', p: 'writing/spice-pork', kw: 'recipe cooking sichuan 菜谱 川菜 做饭', id: 'spice-pork' },
    { k: 'writing', en: 'My car', zh: '我的车', p: 'writing/my-car', kw: 'audi a4 car 奥迪 汽车', id: 'my-car' },
    { k: 'writing', en: 'Robotic demo day!', zh: '机器人展示日！', p: 'writing/demo-day', kw: 'demo slides', id: 'demo', s: 'pro' },
    { k: 'writing', en: 'MBTI: ENTJ', zh: 'MBTI 性格', p: 'writing/mbti', kw: 'entj personality 性格', id: 'mbti' },
    { k: 'writing', en: 'Career', zh: '职业', p: 'writing/career', kw: 'career job 工作', id: 'career', s: 'pro' },
    { k: 'writing', en: 'Devices', zh: '设备', p: 'writing/devices', kw: 'gadgets camera sony gear 数码 相机', id: 'devices' },
    { k: 'writing', en: 'What friends say', zh: '朋友们这么评价我', p: 'writing/friends', kw: 'friends letters messages birthday mum 朋友 评价 信 生日 妈妈 家书', id: 'friends-letters' },
    { k: 'writing', en: 'Life', zh: '生活', p: 'writing/life', kw: 'hobbies photography flowers 爱好 摄影 养花', id: 'life' },
    // actions
    { k: 'action', en: 'Open the terminal', zh: '打开终端', act: function () { openTerm(); }, kw: 'terminal shell console cli 命令行 ~', id: 'term' },
    { k: 'action', en: 'Launch a drone', zh: '放飞一架无人机', act: function () { flyDrone(); }, kw: 'drone fly 无人机 彩蛋', s: 'pro' },
    { k: 'action', en: 'Take the Jazz for a spin', zh: '开着 Jazz 兜一圈', act: function () { flyDrone(); }, kw: 'car jazz honda fit drive 车 飞度 本田 兜风 彩蛋', s: 'life' },
    { k: 'action', en: 'Switch language', zh: '切换语言', act: function () { toggleLang(); }, kw: 'language english chinese 中文 英文 语言' },
    { k: 'action', en: 'Download my CV (PDF)', zh: '下载简历（PDF）', act: function () { window.open(u(lang() === 'zh' ? 'assets/files/jinzhe-liu-cv-zh.pdf' : 'assets/files/jinzhe-liu-cv.pdf'), '_blank'); }, kw: 'cv resume pdf 简历' },
    { k: 'action', en: 'Email me', zh: '给我发邮件', act: function () { location.href = 'mailto:jinzheliu@outlook.com'; }, kw: 'email mail contact 邮件 联系' },
    { k: 'action', en: 'GitHub', zh: 'GitHub', act: function () { window.open('https://github.com/JellyLiu2001', '_blank'); }, kw: 'github code 代码' }
  ];
  // Two separate sites share these scripts: work & study (pro) and life. Each only indexes its own pages.
  var SITE = document.body.getAttribute('data-site') === 'life' ? 'life' : 'pro';
  ITEMS = ITEMS.filter(function (it) {
    return (it.s || (it.k === 'action' ? SITE : it.k === 'writing' ? 'life' : 'pro')) === SITE;
  });
  var KIND = {
    page: ['Page', '页面'], section: ['Section', '板块'], project: ['Project', '项目'],
    writing: ['Writing', '文章'], action: ['Action', '操作']
  };
  function toggleLang() { var b = document.querySelector('.lang-toggle'); if (b) b.click(); }
  function run(item) { closePalette(); if (item.act) item.act(); else go(item.p); }

  function norm(s) { return (s || '').toLowerCase(); }
  function score(item, q) {
    if (!q) return item.id === 'term' ? 3 : item.k === 'action' ? 2 : item.k === 'page' ? 1 : 0; // nothing typed yet: the terminal, the other actions, then every page
    var hay = [norm(item.en), norm(item.zh), norm(item.kw), norm(item.id)];
    var best = 0;
    hay.forEach(function (h, i) {
      var at = h.indexOf(q);
      if (at === 0) best = Math.max(best, i < 2 ? 100 : 60);
      else if (at > 0) best = Math.max(best, (i < 2 ? 80 : 45) - Math.min(at, 20));
      else if (i < 2) { // loose subsequence match on titles
        var j = 0;
        for (var c = 0; c < h.length && j < q.length; c++) if (h[c] === q[j]) j++;
        if (j === q.length && q.length > 1) best = Math.max(best, 20);
      }
    });
    return best;
  }
  function search(q) {
    q = norm(q).trim();
    return ITEMS.map(function (it, i) { return { it: it, s: score(it, q), i: i }; })
      .filter(function (r) { return r.s > 0; })
      .sort(function (a, b) { return b.s - a.s || a.i - b.i; })
      .slice(0, q ? 9 : 99).map(function (r) { return r.it; });
  }

  /* ------------------------------------------------------------------
     ⌘K command palette
     ------------------------------------------------------------------ */
  var kp = el('div', 'kp'); kp.hidden = true;
  kp.setAttribute('role', 'dialog'); kp.setAttribute('aria-modal', 'true');
  kp.innerHTML =
    '<div class="kp-box">' +
      '<div class="kp-in"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>' +
      '<input type="text" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="true" aria-controls="kp-list"><kbd>esc</kbd></div>' +
      '<ul class="kp-list" id="kp-list" role="listbox"></ul>' +
      '<div class="kp-foot"></div>' +
    '</div>';
  document.body.appendChild(kp);
  var kpIn = kp.querySelector('input'), kpList = kp.querySelector('.kp-list'), kpFoot = kp.querySelector('.kp-foot');
  var kpRes = [], kpSel = 0, kpLastFocus = null;

  function renderPalette() {
    kpIn.placeholder = t('Search pages, projects, posts…', '搜索页面、项目、文章…');
    kp.setAttribute('aria-label', t('Search', '搜索'));
    kpFoot.textContent = t('↑ ↓ to move · ↵ to open · ~ for the terminal', '↑ ↓ 选择 · ↵ 打开 · 按 ~ 打开终端');
    kpRes = search(kpIn.value);
    kpSel = Math.min(kpSel, Math.max(0, kpRes.length - 1));
    kpList.textContent = '';
    if (!kpRes.length) {
      kpList.appendChild(el('li', 'kp-empty', t('Nothing found. Try “drone”, “car” or “简历”.', '没找到。试试「无人机」「车」或「cv」。')));
      return;
    }
    kpRes.forEach(function (it, i) {
      var li = el('li', 'kp-item' + (i === kpSel ? ' on' : ''));
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', i === kpSel ? 'true' : 'false');
      li.appendChild(el('span', 'kp-kind kp-' + it.k, KIND[it.k][lang() === 'zh' ? 1 : 0]));
      li.appendChild(el('span', 'kp-title', it[lang()]));
      if (lang() === 'zh' && it.en !== it.zh) li.appendChild(el('span', 'kp-alt', it.en));
      li.appendChild(el('span', 'kp-go', '↵'));
      li.addEventListener('mousemove', function () { if (kpSel !== i) { kpSel = i; mark(); } });
      li.addEventListener('click', function () { run(it); });
      kpList.appendChild(li);
    });
  }
  function mark() {
    Array.prototype.forEach.call(kpList.children, function (li, i) {
      li.classList.toggle('on', i === kpSel);
      li.setAttribute('aria-selected', i === kpSel ? 'true' : 'false');
      if (i === kpSel) li.scrollIntoView({ block: 'nearest' });
    });
  }
  function openPalette(q) {
    closeTerm();
    kpLastFocus = document.activeElement;
    kp.hidden = false; root.classList.add('kp-open');
    kpIn.value = q || ''; kpSel = 0; renderPalette();
    kpIn.focus();
  }
  function closePalette() {
    if (kp.hidden) return;
    kp.hidden = true; root.classList.remove('kp-open');
    if (kpLastFocus && kpLastFocus.focus) kpLastFocus.focus();
  }
  kpIn.addEventListener('input', function () { kpSel = 0; renderPalette(); });
  kpIn.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); kpSel = (kpSel + 1) % Math.max(1, kpRes.length); mark(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); kpSel = (kpSel - 1 + kpRes.length) % Math.max(1, kpRes.length); mark(); }
    else if (e.key === 'Enter') { e.preventDefault(); if (kpRes[kpSel]) run(kpRes[kpSel]); }
    else if (e.key === 'Escape') { e.preventDefault(); closePalette(); }
  });
  kp.addEventListener('mousedown', function (e) { if (e.target === kp) closePalette(); });
  langHooks.push(function () { if (!kp.hidden) renderPalette(); });

  // Search button in the nav
  var langBtn = document.querySelector('.nav .lang-toggle');
  if (langBtn) {
    var sb = el('button', 'kp-btn'); sb.type = 'button';
    sb.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><kbd></kbd>';
    sb.querySelector('kbd').textContent = MOD + 'K';
    var setSbLabel = function () { sb.setAttribute('aria-label', t('Search (' + MOD + 'K)', '搜索（' + MOD + 'K）')); sb.title = sb.getAttribute('aria-label'); };
    setSbLabel(); langHooks.push(setSbLabel);
    sb.addEventListener('click', function () { openPalette(); });
    langBtn.parentNode.insertBefore(sb, langBtn);
    if (window.jellyDrop) jellyDrop(sb, [{ en: 'Terminal', zh: '终端', act: function () { closePalette(); openTerm(); } }]);
  }

  /* ------------------------------------------------------------------
     ~ terminal
     ------------------------------------------------------------------ */
  var term = el('div', 'term'); term.hidden = true;
  term.setAttribute('role', 'dialog'); term.setAttribute('aria-label', 'Terminal');
  term.innerHTML =
    '<div class="term-win">' +
      '<div class="term-bar"><i></i><i></i><i></i><span>jelly@bristol: ~</span><button type="button" class="term-x" aria-label="Close">×</button></div>' +
      '<div class="term-out" aria-live="polite"></div>' +
      '<form class="term-line"><label class="term-ps" for="term-in">jelly@bristol:~$</label>' +
      '<input id="term-in" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"></form>' +
    '</div>';
  document.body.appendChild(term);
  var tOut = term.querySelector('.term-out'), tIn = term.querySelector('input'), tForm = term.querySelector('form');
  var hist = [], hIdx = 0, greeted = false;
  try { hist = JSON.parse(sessionStorage.getItem('term-hist') || '[]'); } catch (e) {}
  hIdx = hist.length;

  function out(text, cls) { var d = el('div', 'tl' + (cls ? ' ' + cls : ''), text); tOut.appendChild(d); return d; }
  function outLink(label, href, prefix) {
    var d = el('div', 'tl');
    if (prefix) d.appendChild(document.createTextNode(prefix));
    var a = el('a', null, label); a.href = href;
    if (/^https?:/.test(href)) { a.target = '_blank'; a.rel = 'noopener'; }
    d.appendChild(a); tOut.appendChild(d);
  }
  function scrollOut() { tOut.scrollTop = tOut.scrollHeight; }
  function greet() {
    out(t('jelly.sh — v1.0 · Bristol, UK', 'jelly.sh — v1.0 · 英国布里斯托'), 'dim');
    out(t('Type “help” to see what I can do. Tab completes, ↑ ↓ for history.', '输入「help」查看命令。Tab 自动补全，↑ ↓ 翻历史。'), 'dim');
  }
  function openTerm() {
    closePalette();
    term.hidden = false; root.classList.add('term-open');
    if (!greeted) { greet(); greeted = true; }
    scrollOut();
    tIn.focus();
  }
  function closeTerm() { if (term.hidden) return; term.hidden = true; root.classList.remove('term-open'); }
  term.querySelector('.term-x').addEventListener('click', closeTerm);
  term.addEventListener('mousedown', function (e) { if (e.target === term) closeTerm(); });
  term.querySelector('.term-win').addEventListener('click', function (e) { if (!window.getSelection().toString() && e.target.tagName !== 'A') tIn.focus(); });

  function findTarget(name) {
    name = norm(name).replace(/\/$/, '').replace(/\.html$/, '');
    if (!name || name === '~' || name === '..' || name === '/' || name === 'home') return ITEMS[0];
    for (var i = 0; i < ITEMS.length; i++) {
      var it = ITEMS[i];
      if (!it.p) continue;
      if (norm(it.id) === name || norm(it.en) === name || it.zh === name || it.p.replace(/(\.html|[#?]).*$/, '').replace('writing/', '') === name) return it;
    }
    var r = search(name).filter(function (it) { return it.p; });
    return r[0] || null;
  }
  var FILES = {
    'about.txt': function () {
      out(t('Jelly Jinzhe Liu · 刘金哲', '刘金哲 · Jelly Jinzhe Liu'), 'hi');
      out(t('PhD student in aerial robotics at the University of Bristol (2026–2030).', '布里斯托大学空中机器人方向博士生（2026–2030）。'));
      out(t('Interested in drones that compute with their bodies: morphological computation.', '研究兴趣：用身体做计算的无人机，也就是形态学计算。'));
      if (SITE === 'life') out(t('Also: cooking, photography, music, cars and far too many gadgets.', '另外：做饭、摄影、音乐、汽车，还有太多的数码产品。'));
    },
    'mbti.txt': function () {
      out('ENTJ — ' + t('the Commander', '指挥官型'), 'hi');
      [['Extraverted', '外向', 88], ['Intuitive', '直觉', 54], ['Thinking', '理性', 70], ['Judging', '评判', 89]].forEach(function (r) {
        var n = Math.round(r[2] / 5);
        out((t(r[0], r[1]) + '            ').slice(0, lang() === 'zh' ? 6 : 13) + ' ' + '█'.repeat(n) + '░'.repeat(20 - n) + ' ' + r[2] + '%');
      });
    },
    'car.txt': function () {
      out(t('2013 Audi A4 · manual', '2013 款 Audi A4 · 手动挡'), 'hi');
      out(t('Mileage   200k+ km, fourth owner', '里程      20 万公里以上，第四任车主'));
      out(t('Economy   4.3 L/100km at 70 mph', '油耗      70 mph 巡航 4.3 L/100km'));
      outLink(t('my-car', '我的车'), u('writing/my-car'), t('More      ', '更多      '));
    },
    'devices.txt': function () {
      out(t('30+ gadgets. Highlights:', '30 多件设备，挑几件：'), 'hi');
      out('Sony A7R IV · Ricoh GR IIIx · Fuji X70 · DJI Osmo Pocket 2');
      out('Walkman WM1AM2 · TE EP-133 K.O. II · Playdate · Steam Deck OLED · PS5');
      out('Bambu Lab A2L · Marshall Stanmore II · Sony PCM-A10');
      outLink(t('devices', '设备'), u('writing/devices'), t('Full list ', '完整清单 '));
    },
    'contact.txt': function () { cmds.contact(); }
  };
  if (SITE === 'pro') ['mbti.txt', 'car.txt', 'devices.txt'].forEach(function (f) { delete FILES[f]; });
  var DIRS = { pages: 'page', projects: 'project', writing: 'writing', sections: 'section' };
  Object.keys(DIRS).forEach(function (d) { if (!ITEMS.some(function (it) { return it.k === DIRS[d]; })) delete DIRS[d]; });
  var cmds = {
    help: function () {
      var rows = [
        ['whoami', 'who am I', '我是谁'], ['neofetch', 'system info, sort of', '系统信息（大概）'],
        ['ls [dir]', 'list pages / projects / writing', '列出 pages / projects / writing'],
        ['cat <file>', Object.keys(FILES).join(', '), Object.keys(FILES).join('、')],
        ['open <name>', 'go to a page, project or post', '打开页面、项目或文章'],
        SITE === 'pro' ? ['projects', 'list everything I have built', '列出做过的项目'] : ['game', 'play Pocket Jelly', '玩口袋金桔'],
        ['research', 'what I am working on', '我在研究什么'],
        ['search <q>', 'open ⌘K search', '打开 ⌘K 搜索'], SITE === 'life' ? ['drive', 'take the Jazz for a spin', '开着 Jazz 兜一圈'] : ['drone', 'launch a drone', '放飞一架无人机'],
        ['date', 'time in Bristol', '布里斯托现在几点'], ['lang [en|zh]', 'switch language', '切换语言'],
        ['contact', 'email & socials', '邮箱和社交账号'], SITE === 'life' ? ['guestbook', 'leave me a message', '给我留言'] : null,
        ['cv', 'download my CV', '下载简历'], ['clear', 'clear the screen', '清屏'], ['exit', 'close the terminal', '关闭终端']
      ];
      rows.filter(Boolean).forEach(function (r) { out(('  ' + r[0] + '              ').slice(0, 16) + t(r[1], r[2])); });
    },
    whoami: function () { out(t('jelly — PhD student, aerial robotics, University of Bristol', 'jelly — 博士生 · 空中机器人 · 布里斯托大学')); },
    neofetch: function () {
      var logo = ['   ██████╗ ', '        ██║ ', '        ██║ ', '   ██   ██║ ', '   ╚█████╔╝ ', '    ╚════╝  ', '            ', '            '];
      var born = new Date(2001, 9, 16), days = Math.floor((Date.now() - born) / 864e5);
      var info = [
        ['', 'jelly@bristol'], ['', '-------------'],
        ['OS', t('PhD, Aerospace Eng. (2026–2030)', '航空航天工程博士（2026–2030）')],
        ['Host', t('University of Bristol', '布里斯托大学')],
        ['Uptime', t(days.toLocaleString('en') + ' days', days + ' 天')],
        ['Shell', SITE === 'life' ? 'ENTJ' : 'python3'],
        ['Packages', SITE === 'life' ? t('30+ gadgets, 1 Pocket Jelly', '30 多件设备，1 只口袋金桔') : t('16 projects, 3 TA modules', '16 个项目，3 门助教课')],
        ['Locale', '中文 / English']
      ];
      logo.forEach(function (l, i) {
        var d = el('div', 'tl');
        d.appendChild(el('span', 'acc', l));
        if (info[i]) {
          if (info[i][0]) { d.appendChild(el('span', 'hi', info[i][0] + ': ')); d.appendChild(document.createTextNode(info[i][1])); }
          else d.appendChild(el('span', i === 0 ? 'hi' : 'dim', info[i][1]));
        }
        tOut.appendChild(d);
      });
      var sw = el('div', 'tl'); sw.appendChild(el('span', null, '            '));
      ['#ff6a3d', '#ffb35c', '#3ddc84', '#6c8cff', '#b7a3ff', '#eeece6'].forEach(function (c) { var s = el('span', 'sw'); s.style.background = c; sw.appendChild(s); });
      tOut.appendChild(sw);
    },
    ls: function (a) {
      var d = norm(a[0]).replace(/\/$/, '');
      if (!d || d === '.' || d === '~') {
        out(Object.keys(DIRS).map(function (x) { return x + '/'; }).concat(Object.keys(FILES), ['cv.pdf']).join('  '));
        return;
      }
      var kinds = DIRS;
      if (!kinds[d]) return out('ls: ' + a[0] + t(': no such directory', '：没有这个目录'), 'err');
      ITEMS.filter(function (it) { return it.k === kinds[d]; }).forEach(function (it) {
        var key = it.id || it.p.replace(/(\.html|[#?]).*$/, '');
        out(('  ' + key + '                  ').slice(0, 18) + it[lang()]);
      });
      out(t('Tip: open <name>', '提示：open <名字> 打开'), 'dim');
    },
    cat: function (a) {
      var f = norm(a[0]);
      if (!f) return out(t('usage: cat <file> — try cat mbti.txt', '用法：cat <文件>，试试 cat mbti.txt'), 'dim');
      if (FILES[f]) return FILES[f]();
      if (f === 'cv.pdf') return out(t('cat: cv.pdf is a binary file. Try “cv”.', 'cat：cv.pdf 是二进制文件，试试「cv」。'), 'err');
      out('cat: ' + a[0] + t(': no such file', '：没有这个文件'), 'err');
    },
    open: function (a) {
      var name = a.join(' ');
      if (!name) return out(t('usage: open <name> — e.g. open smart-home', '用法：open <名字>，例如 open smart-home'), 'dim');
      var it = findTarget(name);
      if (!it) return out(t('open: nothing called “' + name + '”', 'open：没找到「' + name + '」'), 'err');
      out(t('→ opening ', '→ 正在打开 ') + it[lang()], 'dim');
      setTimeout(function () { closeTerm(); go(it.p); }, 250);
    },
    projects: function () {
      ITEMS.filter(function (it) { return it.k === 'project'; }).forEach(function (it, i) {
        out(('  ' + (i + 1) + '. ').slice(-5) + it[lang()] + '  ', null).appendChild(el('span', 'dim', '(' + it.id + ')'));
      });
      out(t('Tip: open <name>, e.g. open maze', '提示：open <名字>，例如 open maze'), 'dim');
    },
    research: function () {
      out(t('1. Morphing quadrotor: a drone that changes shape in flight', '1. 可变形四旋翼：飞行中可以改变形状的无人机'));
      out(t('2. Obstacle-avoidance ear: hearing obstacles instead of seeing them', '2. 避障耳朵：靠“听”而不是“看”来避开障碍'));
      out(t('Both are work in progress; details after publication.', '两项都在进行中，细节待发表后公开。'), 'dim');
      outLink('research', u('research'), '→ ');
    },
    search: function (a) { openPalette(a.join(' ')); },
    drone: function () { out(t('🚁 Up, up and away…', '🚁 起飞……'), 'acc'); flyDrone(); },
    drive: function () { out(t('🚗 Beep beep, the Jazz is off…', '🚗 嘀嘀，Jazz 出发了……'), 'acc'); flyDrone(); },
    date: function () {
      var now = new Date();
      var s;
      try { s = now.toLocaleString(lang() === 'zh' ? 'zh-CN' : 'en-GB', { timeZone: 'Europe/London', weekday: 'short', hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' }); }
      catch (e) { s = now.toUTCString(); }
      out(t('Bristol: ', '布里斯托：') + s);
      var h = +new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', hour: 'numeric', hour12: false }).format(now);
      out(h < 7 ? t('I am probably asleep.', '我大概在睡觉。') : h < 12 ? t('Morning: coffee and code.', '上午：咖啡和代码。') : h < 18 ? t('Probably in the lab.', '大概在实验室。') : h < 23 ? t('Evening: cooking or gaming.', '晚上：做饭或者打游戏。') : t('Should be asleep, probably is not.', '应该睡了，但大概还没睡。'), 'dim');
    },
    lang: function (a) {
      var want = norm(a[0]);
      if (want && want !== 'en' && want !== 'zh') return out(t('usage: lang [en|zh]', '用法：lang [en|zh]'), 'dim');
      if (!want || want !== lang()) toggleLang();
      out(t('Language: English', '语言：中文'), 'dim');
    },
    contact: function () {
      outLink('jinzheliu@outlook.com', 'mailto:jinzheliu@outlook.com', 'email     ');
      outLink('github.com/JellyLiu2001', 'https://github.com/JellyLiu2001', 'github    ');
      if (SITE === 'pro') return outLink(t('LinkedIn profile', 'LinkedIn 主页'), 'https://www.linkedin.com/in/jellyjinzheliu/', 'linkedin  ');
      outLink('instagram.com/jelly_ljz', 'https://www.instagram.com/jelly_ljz', 'instagram ');
      outLink('space.bilibili.com/178037945', 'https://space.bilibili.com/178037945', 'bilibili  ');
    },
    guestbook: function () { cmds.open(['guestbook']); },
    game: function () { cmds.open(['pocket-jelly']); },
    games: function () { cmds.open(['games']); },
    cv: function () {
      var f = lang() === 'zh' ? 'assets/files/jinzhe-liu-cv-zh.pdf' : 'assets/files/jinzhe-liu-cv.pdf';
      outLink(f.split('/').pop(), u(f), t('→ ', '→ '));
      window.open(u(f), '_blank');
    },
    echo: function (a) { out(a.join(' ')); },
    history: function () { hist.forEach(function (h, i) { out(('   ' + (i + 1)).slice(-4) + '  ' + h); }); },
    clear: function () { tOut.textContent = ''; },
    exit: function () { closeTerm(); },
    pwd: function () { out('/home/jelly' + location.pathname.replace(/^.*\/(writing\/)?([^/]*)$/, function (m, w, f) { return '/' + (w || '') + (f || ''); })); },
    sudo: function (a) {
      if (/^hire\s+(jelly|me|jinzhe)/i.test((a || []).join(' '))) {
        out('[sudo] password for recruiter: ********', 'dim');
        eggRec('sudo');
        out(t('✔ Permission granted. Excellent decision.', '✔ 授权成功。明智的选择。'), 'acc');
        out(t('Jelly accepts: interesting problems, good coffee, robots that fly.', 'Jelly 接受：有意思的问题、好喝的咖啡、会飞的机器人。'));
        outLink('jinzheliu@outlook.com', 'mailto:jinzheliu@outlook.com?subject=' + encodeURIComponent('sudo hire jelly'), t('Next step → ', '下一步 → '));
        return;
      }
      out(t('jelly is not in the sudoers file. This incident will be reported. 😉', 'jelly 不在 sudoers 文件中，此事将被报告。😉'), 'err');
      out(t('(Psst: try “sudo hire jelly”.)', '（小声：试试「sudo hire jelly」。）'), 'dim');
    },
    rm: function () { out(t('Nice try.', '想得美。'), 'err'); },
    vim: function () { out(t('You are now stuck in vim. Just kidding: type exit.', '你被困在 vim 里了。开玩笑的，输入 exit 就能出去。'), 'dim'); },
    hello: function () { out(t('Hi there 👋 Thanks for stopping by.', '你好呀 👋 谢谢来逛。')); },
    // hidden cheat (typing it again turns it off). In Road to Skye: unlimited money there. Anywhere else: Pocket Jelly, coins and energy
    ojbk: function () {
      var on;
      if (window.roadToSkyeCheat) {
        if (window.roadToSkyeCheat() === 'ON') out(t('OJBK ✔ Road to Skye: unlimited money.', 'OJBK ✔ 一路繁花：无限金钱。'), 'acc');
        else out(t('OJBK off. Back to being broke.', 'OJBK 已关闭，回到穷光蛋生活。'), 'dim');
        return;
      }
      if (window.pocketJellyCheat) on = /ON/.test(window.pocketJellyCheat());
      else {
        var st = {};
        try { st = JSON.parse(localStorage.getItem('pj-v1')) || {}; } catch (e) {}
        if (st.v !== 1) st = { v: 1, coins: 50 };
        st.cheat = on = !st.cheat;
        if (on) { st.cheatCoins = st.coins || 0; st.coins = 99999; st.energy = 100; } else st.coins = st.cheatCoins || 0;
        try { localStorage.setItem('pj-v1', JSON.stringify(st)); } catch (e) {}
      }
      if (on) { out(t('OJBK ✔ Pocket Jelly: unlimited coins and energy.', 'OJBK ✔ 口袋金桔：无限金币 + 无限精力。'), 'acc'); if (!window.pocketJellyCheat) out(t('Type “game” to go and spend it.', '输入「game」去花钱吧。'), 'dim'); }
      else out(t('OJBK off. Back to being broke.', 'OJBK 已关闭，回到穷光蛋生活。'), 'dim');
    },
    coffee: function () { out('☕ ' + t('Brewing… done. Back to work.', '正在冲……好了，继续干活。')); }
  };
  if (SITE === 'pro') { delete cmds.guestbook; delete cmds.game; delete cmds.drive; } else { delete cmds.projects; delete cmds.drone; }
  var ALIAS = { cd: 'open', go: 'open', hi: 'hello', '你好': 'hello', '?': 'help', man: 'help', email: 'contact', k: 'search', quit: 'exit', cls: 'clear', vi: 'vim', nano: 'vim', resume: 'cv', car: 'drive', jazz: 'drive', play: 'game', pocket: 'game', pet: 'game' };

  function exec(line) {
    var echo = el('div', 'tl cmd');
    echo.appendChild(el('span', 'term-ps', 'jelly@bristol:~$ '));
    echo.appendChild(document.createTextNode(line));
    tOut.appendChild(echo);
    var parts = line.trim().split(/\s+/), name = norm(parts.shift());
    if (!name) return;
    hist.push(line.trim()); if (hist.length > 50) hist.shift(); hIdx = hist.length;
    try { sessionStorage.setItem('term-hist', JSON.stringify(hist)); } catch (e) {}
    name = ALIAS[name] || name;
    if (cmds.hasOwnProperty(name)) cmds[name](parts);
    else out(name + t(': command not found. Try “help”.', '：找不到这个命令，试试「help」。'), 'err');
    scrollOut();
  }
  tForm.addEventListener('submit', function (e) { e.preventDefault(); var v = tIn.value; tIn.value = ''; exec(v); });
  tIn.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowUp') { e.preventDefault(); if (hIdx > 0) tIn.value = hist[--hIdx]; }
    else if (e.key === 'ArrowDown') { e.preventDefault(); hIdx = Math.min(hist.length, hIdx + 1); tIn.value = hist[hIdx] || ''; }
    else if (e.key === 'Escape') { e.preventDefault(); closeTerm(); }
    else if (e.key === 'l' && e.ctrlKey) { e.preventDefault(); cmds.clear(); }
    else if (e.key === 'Tab') {
      e.preventDefault();
      var v = tIn.value, sp = v.lastIndexOf(' ');
      var head = v.slice(0, sp + 1), word = norm(v.slice(sp + 1));
      var pool = sp < 0 ? Object.keys(cmds).filter(function (c) { return c !== 'ojbk'; })
        : /^(cat)\s/.test(v) ? Object.keys(FILES)
        : /^(ls)\s/.test(v) ? Object.keys(DIRS).map(function (x) { return x + '/'; })
        : ITEMS.filter(function (it) { return it.p; }).map(function (it) { return it.id || it.p.replace(/(\.html|[#?]).*$/, '').replace('writing/', ''); });
      var hits = pool.filter(function (p) { return p.indexOf(word) === 0; });
      if (hits.length === 1) tIn.value = head + hits[0] + (sp < 0 ? ' ' : '');
      else if (hits.length > 1) { out(hits.join('  '), 'dim'); scrollOut(); }
    }
  });

  /* ------------------------------------------------------------------
     Global keys: ⌘K / Ctrl+K or "/" → search, ~ or ` → terminal
     ------------------------------------------------------------------ */
  document.addEventListener('keydown', function (e) {
    if ((e.metaKey || e.ctrlKey) && !e.altKey && norm(e.key) === 'k') {
      e.preventDefault();
      if (kp.hidden) openPalette(); else closePalette();
      return;
    }
    if (typing(e) || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === '/' && kp.hidden && term.hidden) { e.preventDefault(); openPalette(); }
    else if ((e.key === '`' || e.key === '~' || e.code === 'Backquote') && kp.hidden) {
      e.preventDefault();
      if (term.hidden) openTerm(); else closeTerm();
    }
  });

  // Footer hint (keyboard users only)
  var copy = document.querySelector('.footer .copy');
  if (copy && finePointer) {
    var hint = el('span', 'kbd-hint');
    var setHint = function () {
      hint.textContent = '';
      hint.appendChild(document.createTextNode(t('Press ', '按 ')));
      hint.appendChild(el('kbd', null, MOD + 'K'));
      hint.appendChild(document.createTextNode(t(' to search · ', ' 搜索 · ')));
      hint.appendChild(el('kbd', null, '~'));
      hint.appendChild(document.createTextNode(t(' for a terminal', ' 打开终端')));
    };
    setHint(); langHooks.push(setHint);
    copy.appendChild(hint);
  }

  /* ------------------------------------------------------------------
     Drone: follows the pointer in the home hero; "drone" flies one across any page
     ------------------------------------------------------------------ */
  var DRONE_SVG =
    '<svg viewBox="-50 -50 100 100" aria-hidden="true">' +
      '<g class="d-arms"><line x1="-30" y1="-30" x2="30" y2="30"/><line x1="30" y1="-30" x2="-30" y2="30"/></g>' +
      '<g class="d-rotors">' +
        [[-30, -30], [30, -30], [30, 30], [-30, 30]].map(function (p, i) {
          return '<g transform="translate(' + p[0] + ' ' + p[1] + ')"><circle class="d-disc" r="17"/>' +
            '<g class="d-prop' + (i % 2 ? ' ccw' : '') + '"><line x1="-15" y1="0" x2="15" y2="0"/></g><circle class="d-hub" r="3"/></g>';
        }).join('') +
      '</g>' +
      '<rect class="d-body" x="-12" y="-12" width="24" height="24" rx="7"/>' +
      '<circle class="d-led" cx="0" cy="-6" r="2.6"/>' +
    '</svg>';

  // On the life pages the drone is swapped for my car, a little Honda Jazz (side view, facing right)
  var CAR = SITE === 'life';
  var CAR_SVG =
    '<svg viewBox="-60 -40 120 70" aria-hidden="true">' +
      '<ellipse class="c-shadow" cx="2" cy="27" rx="56" ry="4"/>' +
      // 4th-gen Jazz: tall roof, long sloping windscreen, stubby nose
      '<path class="c-body" d="M-52 12 L-51 -12 Q-50 -22 -45 -27 Q-42 -29 -36 -29 L0 -29 Q6 -29 10 -25 L30 -9 Q34 -7 42 -5.5 Q53 -3.5 56 1 Q58 5 57.5 10 L57 13 Q56 16 52 16 L-48 16 Q-52 16 -52 12 Z"/>' +
      '<path class="c-glass" d="M-46 -23 Q-45 -25.5 -41.5 -25.5 L-1 -25.5 Q3 -25.5 6.5 -22.5 L25.5 -9 L-47.5 -12 Z"/>' +
      '<path class="c-shine" d="M-20 -23 L-25 -11 M-14 -23 L-19 -11"/>' +
      '<line class="c-pillar" x1="-35" y1="-25.5" x2="-38" y2="-11.5"/><line class="c-pillar" x1="-13" y1="-25.5" x2="-13" y2="-10.5"/>' +
      '<line class="c-pillar thin" x1="5" y1="-23.5" x2="11" y2="-9"/>' +
      '<path class="c-line" d="M-13 -10.5 L-13 13 M13 -9 Q15 2 13 13"/><path class="c-line belt" d="M-50 -1 Q0 -3 52 -1"/>' +
      '<rect class="c-handle" x="-24" y="-5" width="5" height="1.6" rx=".8"/><rect class="c-handle" x="1" y="-5" width="5" height="1.6" rx=".8"/>' +
      '<path class="c-mirror" d="M10 -11 Q14 -14 17 -11 L15 -8 Q12 -8 10 -11 Z"/>' +
      '<path class="c-lower" d="M-52 10 L-52 12 Q-52 16 -48 16 L52 16 Q56 16 57 13 L57.5 10 Z"/>' +
      '<path class="c-head" d="M44 -4.5 Q52 -3.2 55.5 0.5 L49 1 Q46 -1 44 -4.5 Z"/>' +
      '<path class="c-drl" d="M45.5 -3.5 Q50 1.5 55 0.8"/>' +
      '<path class="c-tail" d="M-50.2 -21 L-47.6 -21 L-48 -9 L-50.8 -9 Z"/>' +
      [-31, 35].map(function (x) {
        return '<g transform="translate(' + x + ' 15)"><circle class="c-arch" r="12"/><circle class="c-tire" r="10"/><g class="c-wheel"><circle class="c-rim" r="6.5"/>' +
          [0, 72, 144, 216, 288].map(function (a) { return '<line x1="0" y1="0" x2="0" y2="-6" transform="rotate(' + a + ')"/>'; }).join('') +
          '<circle class="c-hub" r="1.6"/></g></g>';
      }).join('') +
    '</svg>';
  var VEHICLE_SVG = CAR ? CAR_SVG : DRONE_SVG;
  function spinWheels(node, deg) { node.querySelectorAll('.c-wheel').forEach(function (w) { w.setAttribute('transform', 'rotate(' + deg + ')'); }); }

  function flyDrone() {
    var d = el('div', CAR ? 'drone car drone-fly' : 'drone drone-fly');
    d.innerHTML = VEHICLE_SVG;
    if (CAR) return driveBy(d);
    document.body.appendChild(d);
    var W = window.innerWidth, H = window.innerHeight, t0 = null, dur = reduce ? 1800 : (document.body.getAttribute('data-site') === 'pro' ? 7000 : 4200);
    var y0 = H * (0.25 + Math.random() * 0.4), amp = 40 + Math.random() * 50;
    function step(ts) {
      if (t0 === null) t0 = ts;
      var k = Math.min(1, (ts - t0) / dur);
      var x = -80 + (W + 160) * k;
      var y = y0 + Math.sin(k * Math.PI * 3) * amp;
      var tilt = Math.cos(k * Math.PI * 3) * 14 + 10;
      var spin = k > 0.45 && k < 0.6 ? (k - 0.45) / 0.15 * 360 : 0; // a flip halfway across
      d.style.transform = 'translate(' + x + 'px,' + y + 'px) rotate(' + tilt + 'deg) rotateX(' + spin + 'deg)';
      if (k < 1) requestAnimationFrame(step); else d.remove();
    }
    requestAnimationFrame(step);
    if (homeDrone) homeDrone.flip();
  }
  function driveBy(d) {
    document.body.appendChild(d);
    var W = window.innerWidth, H = window.innerHeight, t0 = null, dur = reduce ? 1800 : 3600;
    function step(ts) {
      if (t0 === null) t0 = ts;
      var k = Math.min(1, (ts - t0) / dur), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      var x = -140 + (W + 200) * e, y = H - 96 - Math.abs(Math.sin(k * 40)) * 2;
      d.style.transform = 'translate(' + x + 'px,' + y + 'px)';
      spinWheels(d, x * 3);
      if (k < 1) requestAnimationFrame(step); else d.remove();
    }
    requestAnimationFrame(step);
    if (homeDrone) homeDrone.flip();
  }

  var homeDrone = null;
  var heroWrap = document.querySelector('.hero-wrap');
  // html.hero-on while the home hero still reaches the bottom strip of the screen, where the floating
  // pet and egg counter sit: on narrow screens the CSS hides them then, so they don't cover the hero text
  if (heroWrap) {
    var heroTick = 0, heroOn = function () {
      heroTick = 0;
      var b = heroWrap.getBoundingClientRect().bottom;
      document.documentElement.classList.toggle('hero-on', b > innerHeight - 160);
    };
    var heroQueue = function () { if (!heroTick) heroTick = requestAnimationFrame(heroOn); };
    addEventListener('scroll', heroQueue, { passive: true }); addEventListener('resize', heroQueue); heroOn();
  }
  if (heroWrap && !reduce) {
    var hd = el('div', CAR ? 'drone car drone-home' : 'drone drone-home');
    hd.innerHTML = VEHICLE_SVG;
    var face = 1, roll = 0;
    heroWrap.appendChild(hd);
    var pos = { x: 0, y: 0 }, tgt = { x: 0, y: 0 }, vx = 0, follow = false, running = false, visible = true, flipT = 0, lastTs = 0;
    function rest() {
      // park above-left of the portrait, or top-right on narrow screens
      var r = heroWrap.getBoundingClientRect(), ph = heroWrap.querySelector('.hero-photo');
      if (CAR) { // parked on the "road" along the bottom of the hero
        if (!ph) return { x: r.width - 90, y: r.height - 56 };
        var pr = ph.getBoundingClientRect(), tx = heroWrap.querySelector('.hero-text');
        if (document.documentElement.classList.contains('m-app')) return { x: pr.right - r.left - 96, y: pr.bottom - r.top - 58 }; // phone app layout: parked on the photo card
        // other narrow screens: the text sits under the photo, so park on the photo's bottom edge instead of on the name
        if (tx && tx.getBoundingClientRect().top >= pr.bottom - 20) {
          // wheels on the bottom edge of the picture itself, above the polaroid's caption strip (its bottom border)
          var im = ph.querySelector('img') || ph, ir = im.getBoundingClientRect(), bb = parseFloat(getComputedStyle(im).borderBottomWidth) || 0;
          return { x: ir.left - r.left + 72, y: ir.bottom - bb - r.top - 31 };
        }
        return { x: pr.right - r.left - 70, y: Math.min(pr.bottom - r.top + 36, r.height - 40) };
      }
      if (ph && window.innerWidth > 960) {
        var p = ph.getBoundingClientRect();
        return { x: p.left - r.left - 10, y: p.top - r.top + 40 };
      }
      return { x: r.width - 90, y: 120 };
    }
    var start = rest(); pos.x = tgt.x = start.x; pos.y = tgt.y = start.y;
    function loop(ts) {
      if (!visible) { running = false; lastTs = 0; return; }
      if (!follow) { var rp = rest(); tgt.x = rp.x; tgt.y = rp.y + (CAR ? 0 : Math.sin(ts / 1000) * 8); }
      if (CAR) tgt.y = rest().y; // the car stays on the road and only follows the pointer sideways
      // slow, frame-rate independent easing with a top speed, so it drifts after the pointer instead of darting
      var dt = Math.max(1, Math.min(50, lastTs ? ts - lastTs : 16.7)); lastTs = ts;
      var ease = 1 - Math.pow(1 - (CAR ? 0.03 : 0.014), dt / 16.7), cap = (CAR ? 6.5 : 4) * dt / 16.7; // the drone drifts after the pointer slowly
      var sx = (tgt.x - pos.x) * ease, sy = (tgt.y - pos.y) * ease, sl = Math.sqrt(sx * sx + sy * sy);
      if (sl > cap) { sx *= cap / sl; sy *= cap / sl; }
      var nx = pos.x + sx, ny = pos.y + sy;
      vx = vx * 0.8 + (nx - pos.x) * 16.7 / dt * 0.2 * 1.6;
      pos.x = nx; pos.y = ny;
      var tilt = Math.max(-28, Math.min(28, vx * (CAR ? 2.2 : 3.6)));
      var flip = 0;
      if (flipT) { var k = (ts - flipT) / 700; if (k >= 1) flipT = 0; else flip = (1 - Math.pow(1 - k, 3)) * 360; }
      if (CAR) {
        if (Math.abs(vx) > 0.4) face = vx < 0 ? -1 : 1;
        roll += vx * 6; spinWheels(hd, roll);
        var hop = flip ? Math.sin(flip / 360 * Math.PI) * 46 : 0; // a hop instead of a flip
        hd.style.transform = 'translate(' + (pos.x - 60) + 'px,' + (pos.y - 35 - hop) + 'px) scaleX(' + face + ') rotate(' + (-tilt * 0.12 - hop * 0.15) + 'deg)';
      } else
      hd.style.transform = 'translate(' + (pos.x - 32) + 'px,' + (pos.y - 32) + 'px) rotate(' + tilt + 'deg) rotateY(' + flip + 'deg)';
      requestAnimationFrame(loop);
    }
    function kick() { if (!running && visible) { running = true; requestAnimationFrame(loop); } }
    homeDrone = { flip: function () { flipT = performance.now(); kick(); } };
    heroWrap.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var r = heroWrap.getBoundingClientRect();
      tgt.x = e.clientX - r.left - (CAR ? 0 : 46); tgt.y = e.clientY - r.top - 46;
      follow = true; kick();
    });
    heroWrap.addEventListener('pointerleave', function () { follow = false; });
    heroWrap.addEventListener('click', function (e) {
      var r = hd.getBoundingClientRect();
      var hit = e.clientX > r.left - 10 && e.clientX < r.right + 10 && e.clientY > r.top - 10 && e.clientY < r.bottom + 10;
      if (hit) { homeDrone.flip(); return; }
      if (e.target.closest('a, button')) return;
      if (!finePointer) { // tap to send the drone somewhere
        var hr = heroWrap.getBoundingClientRect();
        tgt.x = e.clientX - hr.left; tgt.y = e.clientY - hr.top; follow = true; kick();
        setTimeout(function () { follow = false; }, 2500);
      }
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; kick(); }).observe(heroWrap);
    }
    window.addEventListener('resize', function () { if (!follow) kick(); });
    kick();
  }

  /* ------------------------------------------------------------------
     Lately (life home) — diary entries shared from Front_page.
     Front_page copies an entry to thoughts/<YYYY-MM-DD> only when
     "分享到主页" is ticked; everything else stays private.
     ------------------------------------------------------------------ */
  var lately = document.querySelector('#lately');
  if (lately) {
    var LDB = 'https://my-bookmark-539cc-default-rtdb.firebaseio.com/thoughts';
    var lList = lately.querySelector('.lately-list'), thoughts = [];
    var WEEK_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], WEEK_ZH = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    var fmtDay = function (key) {
      var p = String(key).split('-').map(Number), d = new Date(p[0], p[1] - 1, p[2]);
      if (isNaN(d)) return String(key);
      return t(d.getDate() + ' ' + d.toLocaleString('en-GB', { month: 'short' }) + ' ' + p[0] + ' · ' + WEEK_EN[d.getDay()],
               p[0] + '年' + p[1] + '月' + p[2] + '日 · ' + WEEK_ZH[d.getDay()]);
    };
    var renderLately = function () {
      lList.textContent = '';
      thoughts.forEach(function (th) {
        var card = el('article', 'thought');
        var head = el('header');
        if (th.mood) head.appendChild(el('span', 'mood', String(th.mood)));
        var tm = el('time', null, fmtDay(th.date)); tm.dateTime = th.date; head.appendChild(tm);
        card.appendChild(head);
        var body = el('p', null, String(th.text || ''));
        card.appendChild(body);
        lList.appendChild(card);
        requestAnimationFrame(function () {
          if (body.scrollHeight > body.clientHeight + 4) {
            var more = el('button', 'more-btn', t('Read more', '展开'));
            more.type = 'button';
            more.addEventListener('click', function () {
              var open = card.classList.toggle('open');
              more.textContent = open ? t('Show less', '收起') : t('Read more', '展开');
            });
            card.appendChild(more);
          }
        });
      });
    };
    fetch(LDB + '.json?orderBy=' + encodeURIComponent('"$key"') + '&limitToLast=6', { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data || typeof data !== 'object') return;
        thoughts = Object.keys(data).map(function (k) { var v = data[k] || {}; return { date: v.date || k, text: v.text, mood: v.mood }; })
          .filter(function (x) { return x.text && String(x.text).trim(); })
          .sort(function (a, b) { return a.date < b.date ? 1 : -1; });
        if (!thoughts.length) return;
        lately.hidden = false;
        renderLately();
        langHooks.push(renderLately);
      })
      .catch(function () {});
  }

  /* ------------------------------------------------------------------
     Showcase likes: a ♥ on every exhibit. Each browser gets a random id
     (localStorage 'sc-liker') and a like is stored in Firebase as
     likes/<image name>/<that id>: true, so the count is simply how many
     ids are there, and tapping again deletes your own entry.
     ------------------------------------------------------------------ */
  var exhibits = document.querySelectorAll('.showcase .exhibit');
  if (exhibits.length) {
    var KDB = 'https://my-bookmark-539cc-default-rtdb.firebaseio.com/likes';
    var me = localStorage.getItem('sc-liker');
    if (!/^[a-zA-Z0-9]{16}$/.test(me || '')) {
      me = ''; var abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789', rnd = new Uint32Array(16);
      (window.crypto || window.msCrypto).getRandomValues(rnd); for (var q = 0; q < 16; q++) me += abc[rnd[q] % abc.length];
      try { localStorage.setItem('sc-liker', me); } catch (e) {}
    }
    var counts = {}, mine = {}, online = false, btns = {};
    try { mine = JSON.parse(localStorage.getItem('sc-likes')) || {}; } catch (e) {}
    var exId = function (fig) {
      var img = fig.querySelector('img'); if (!img) return null;
      var n = (img.getAttribute('src') || '').split('?')[0].split('/').pop().replace(/\.[a-z0-9]+$/i, '').toLowerCase().replace(/[^a-z0-9_-]/g, '-');
      return n ? n.slice(0, 60) : null;
    };
    var paint = function (id) {
      var b = btns[id]; if (!b) return;
      var on = !!mine[id];
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.querySelector('b').textContent = online ? (counts[id] || 0) : '';
      b.title = on ? t('Liked. Tap again to undo', '已点赞，再点一下取消') : t('Like', '点赞');
    };
    exhibits.forEach(function (fig) {
      var id = exId(fig), cap = fig.querySelector('.plaque');
      if (!id || !cap || btns[id]) return;
      var b = el('button', 'like-btn');
      b.type = 'button';
      b.innerHTML = '<i aria-hidden="true">♥</i><b></b>';
      b.setAttribute('aria-label', t('Like', '点赞'));
      b.addEventListener('click', function () {
        var on = !mine[id], url = KDB + '/' + id + '/' + me + '.json';
        if (on) mine[id] = 1; else delete mine[id];
        try { localStorage.setItem('sc-likes', JSON.stringify(mine)); } catch (e) {}
        if (online) counts[id] = Math.max(0, (counts[id] || 0) + (on ? 1 : -1));
        b.classList.remove('pop'); void b.offsetWidth; if (on) b.classList.add('pop');
        paint(id);
        fetch(url, on ? { method: 'PUT', body: 'true' } : { method: 'DELETE' }).catch(function () {});
      });
      cap.appendChild(b);
      btns[id] = b; paint(id);
    });
    fetch(KDB + '.json', { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (data) {
        online = true; counts = {};
        Object.keys(data && typeof data === 'object' ? data : {}).forEach(function (id) {
          var who = data[id] && typeof data[id] === 'object' ? data[id] : {};
          counts[id] = Object.keys(who).length;
          if (who[me]) mine[id] = 1; else delete mine[id]; // the database is the truth
        });
        Object.keys(mine).forEach(function (id) { if (!data || !data[id]) delete mine[id]; });
        try { localStorage.setItem('sc-likes', JSON.stringify(mine)); } catch (e) {}
        Object.keys(btns).forEach(paint);
      })
      .catch(function () {});
    langHooks.push(function () { Object.keys(btns).forEach(paint); });
  }

  /* ------------------------------------------------------------------
     Guestbook (about page) — Firebase Realtime Database over REST
     ------------------------------------------------------------------ */
  var gb = document.querySelector('.gb');
  if (gb) {
    var DB = 'https://my-bookmark-539cc-default-rtdb.firebaseio.com/guestbook';
    var form = gb.querySelector('.gb-form'), list = gb.querySelector('.gb-list');
    var status = gb.querySelector('.gb-status'), count = gb.querySelector('.gb-count');
    var nameIn = form.elements.name, msgIn = form.elements.msg, hp = form.elements.website;
    var entries = [], state = 'loading', replies = {};
    // author replies are published from the admin page into a static JSON file in the repo
    var repliesP = fetch('/assets/data/gb-replies.json?t=' + Math.floor(Date.now() / 60000), { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : {}; }).then(function (j) { replies = j || {}; }).catch(function () {});
    try { nameIn.value = localStorage.getItem('gb-name') || ''; } catch (e) {}

    var setPh = function () {
      nameIn.placeholder = t('Your name or nickname', '你的名字或昵称');
      msgIn.placeholder = t('Say hi, leave a thought, or tell me what you liked…', '打个招呼、说点想法，或者告诉我你喜欢哪部分…');
    };
    setPh(); langHooks.push(setPh);
    var upd = function () { count.textContent = msgIn.value.length + ' / 500'; };
    msgIn.addEventListener('input', upd); upd();

    var COLORS = ['#ff6a3d', '#ffb35c', '#3ddc84', '#6c8cff', '#b7a3ff', '#ff8bd1', '#6fe3b9'];
    function ago(ts) {
      var s = (Date.now() - ts) / 1000;
      if (s < 60) return t('just now', '刚刚');
      if (s < 3600) return t(Math.floor(s / 60) + ' min ago', Math.floor(s / 60) + ' 分钟前');
      if (s < 86400) return t(Math.floor(s / 3600) + ' h ago', Math.floor(s / 3600) + ' 小时前');
      if (s < 86400 * 30) return t(Math.floor(s / 86400) + ' d ago', Math.floor(s / 86400) + ' 天前');
      return new Date(ts).toLocaleDateString(lang() === 'zh' ? 'zh-CN' : 'en-GB', { year: 'numeric', month: 'short', day: 'numeric' });
    }
    function render() {
      list.textContent = '';
      if (state === 'loading') { list.appendChild(el('li', 'gb-empty', t('Loading messages…', '正在加载留言…'))); return; }
      if (state === 'closed') { list.appendChild(el('li', 'gb-empty', t('The guestbook opens soon. Until then, email me!', '留言板马上开放，在那之前可以先发邮件给我！'))); return; }
      if (state === 'error') { list.appendChild(el('li', 'gb-empty', t('Messages could not load right now. (The guestbook runs on Google Firebase, which may not load in mainland China.)', '暂时加载不了留言。（留言板用的是谷歌的 Firebase，在中国大陆可能打不开。）'))); return; }
      if (!entries.length) { list.appendChild(el('li', 'gb-empty', t('No messages yet. Be the first!', '还没有留言，来当第一个吧！'))); return; }
      entries.forEach(function (m) {
        var li = el('li', 'gb-item' + (m.fresh ? ' fresh' : ''));
        var name = String(m.name || '?');
        var h = 0; for (var i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
        var av = el('span', 'gb-av', Array.from(name)[0].toUpperCase());
        av.style.background = COLORS[h % COLORS.length];
        li.appendChild(av);
        var body = el('div', 'gb-body');
        var head = el('div', 'gb-head');
        head.appendChild(el('b', null, name));
        var tm = el('time', null, ago(m.ts)); tm.dateTime = new Date(m.ts).toISOString();
        head.appendChild(tm);
        body.appendChild(head);
        body.appendChild(el('p', null, String(m.msg || '')));
        var rp = m.key && replies[m.key];
        if (rp && typeof rp.msg === 'string' && rp.msg) {
          var box = el('div', 'gb-reply');
          var rh = el('div', 'gb-reply-h');
          rh.appendChild(el('span', 'gb-reply-av', '🪼'));
          rh.appendChild(el('b', null, 'Jelly'));
          rh.appendChild(el('span', 'gb-reply-tag', t('author', '作者')));
          if (rp.ts) { var rt = el('time', null, ago(rp.ts)); rt.dateTime = new Date(rp.ts).toISOString(); rh.appendChild(rt); }
          box.appendChild(rh);
          box.appendChild(el('p', null, rp.msg));
          body.appendChild(box);
        }
        li.appendChild(body);
        list.appendChild(li);
      });
    }
    langHooks.push(render);
    function load() {
      state = 'loading'; render();
      fetch(DB + '.json?orderBy=' + encodeURIComponent('"$key"') + '&limitToLast=60', { cache: 'no-store' })
        .then(function (r) {
          if (r.status === 401 || r.status === 403) { state = 'closed'; return null; }
          if (!r.ok) throw new Error(r.status);
          return r.json();
        })
        .then(function (data) {
          if (state === 'closed') return render();
          entries = Object.keys(data || {}).map(function (k) { var m = data[k]; if (m && typeof m === 'object') m.key = k; return m; })
            .filter(function (m) { return m && typeof m.msg === 'string' && typeof m.ts === 'number'; })
            .sort(function (a, b) { return b.ts - a.ts; });
          state = 'ok';
          return repliesP.then(render);
        })
        .catch(function () { state = 'error'; render(); });
    }
    function say(msg, cls) { status.textContent = msg; status.className = 'gb-status' + (cls ? ' ' + cls : ''); }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = nameIn.value.trim().slice(0, 30), msg = msgIn.value.trim().slice(0, 500);
      if (!name || !msg) return say(t('Please fill in your name and a message.', '请填写名字和留言。'), 'err');
      if (hp.value) { msgIn.value = ''; upd(); return say(t('Thanks!', '谢谢！'), 'ok'); } // bot
      var last = 0; try { last = +localStorage.getItem('gb-last') || 0; } catch (x) {}
      if (Date.now() - last < 60000) return say(t('One message a minute, please.', '每分钟只能留言一次哦。'), 'err');
      var btn = form.querySelector('button[type=submit]'); btn.disabled = true;
      say(t('Sending…', '正在发送…'));
      fetch(DB + '.json', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name, msg: msg, ts: { '.sv': 'timestamp' } })
      }).then(function (r) {
        if (r.status === 401 || r.status === 403) throw new Error('closed');
        if (!r.ok) throw new Error(r.status);
        try { localStorage.setItem('gb-last', String(Date.now())); localStorage.setItem('gb-name', name); } catch (x) {}
        entries.unshift({ name: name, msg: msg, ts: Date.now(), fresh: true });
        state = 'ok'; render();
        msgIn.value = ''; upd();
        say(t('Thanks for the message! 🎉', '谢谢你的留言！🎉'), 'ok');
      }).catch(function (err) {
        say(err.message === 'closed'
          ? t('The guestbook is not open yet. Please email me instead.', '留言板还没开放，请先发邮件给我。')
          : t('Could not send. Check your connection, or email me instead.', '发送失败，请检查网络，或者直接发邮件给我。'), 'err');
      }).then(function () { btn.disabled = false; });
    });
    load();
  }
})();
