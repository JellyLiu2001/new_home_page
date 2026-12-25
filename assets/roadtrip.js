/* Road to Skye — a little road-trip game.
   Drive Jelly's light-blue Honda Jazz from Bristol to a ceilidh on the Isle of Skye.
   Pick each stop on the map, manage fuel, money, energy, mood and the car,
   pick up hitchhikers, visit transport museums and collect postcards. */
(function () {
  'use strict';
  var root = document.getElementById('road-trip');
  if (!root) return;

  // ------------------------------------------------------------------ helpers
  var $ = function (s, r) { return (r || root).querySelector(s); };
  var lang = function () { return document.documentElement.getAttribute('data-lang') === 'zh' ? 'zh' : 'en'; };
  var T = function (en, zh) { return lang() === 'zh' ? zh : en; };
  var B = function (o) { return o ? (lang() === 'zh' ? o.zh : o.en) : ''; };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var rnd = Math.random, pick = function (a) { return a[Math.floor(rnd() * a.length)]; };
  var money = function (v) { return '£' + Math.round(v); };
  var KEY = 'road-to-skye-v1', BEST = 'road-to-skye-best';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ------------------------------------------------------------------ world
  // x, y: position on the UK postcard map (percent); r: scenery region
  var N = {
    bristol: { en: 'Bristol', zh: '布里斯托', x: 55.23, y: 83.63, r: 'south', fuel: 1.41, garage: 1, sight: { en: 'Clifton Suspension Bridge', zh: '克利夫顿吊桥' }, museum: 'concorde' },
    bath: { en: 'Bath', zh: '巴斯', x: 57.38, y: 84.33, r: 'south', fuel: 1.45, sight: { en: 'the Roman Baths', zh: '罗马浴场' } },
    cardiff: { en: 'Cardiff', zh: '加的夫', x: 49.72, y: 83.32, r: 'wales', fuel: 1.42, garage: 1, sight: { en: 'Cardiff Castle', zh: '加的夫城堡' } },
    brecon: { en: 'Brecon Beacons', zh: '布雷肯比肯斯', x: 47.29, y: 79.26, r: 'wales', sight: { en: 'Pen y Fan', zh: '潘伊凡峰' } },
    cheltenham: { en: 'Cheltenham', zh: '切尔滕纳姆', x: 60.0, y: 79.06, r: 'south', fuel: 1.43, sight: { en: 'the Promenade', zh: '大道街景' } },
    cotswolds: { en: 'Cotswolds', zh: '科茨沃尔德', x: 62.62, y: 79.57, r: 'south', sight: { en: 'Bourton-on-the-Water', zh: '水上伯顿' } },
    swindon: { en: 'Swindon', zh: '斯温登', x: 62.8, y: 82.52, r: 'south', fuel: 1.38, garage: 1, sight: { en: 'the Magic Roundabout', zh: '魔法环岛' } },
    oxford: { en: 'Oxford', zh: '牛津', x: 67.66, y: 80.59, r: 'south', fuel: 1.44, garage: 1, sight: { en: 'the Radcliffe Camera', zh: '拉德克利夫图书馆' } },
    london: { en: 'London', zh: '伦敦', x: 78.32, y: 83.12, r: 'city', fuel: 1.52, garage: 1, sight: { en: 'Tower Bridge', zh: '塔桥' }, museum: 'routemaster', toll: 15 },
    birmingham: { en: 'Birmingham', zh: '伯明翰', x: 61.68, y: 73.11, r: 'city', fuel: 1.39, garage: 1, sight: { en: 'the canals', zh: '运河' }, museum: 'gaydon' },
    shrewsbury: { en: 'Shrewsbury', zh: '什鲁斯伯里', x: 53.74, y: 70.72, r: 'south', fuel: 1.43, sight: { en: 'the Tudor streets', zh: '都铎老街' } },
    llangollen: { en: 'Llangollen', zh: '兰戈伦', x: 49.81, y: 68.01, r: 'wales', fuel: 1.47, sight: { en: 'the Pontcysyllte Aqueduct', zh: '庞特基西斯特渡槽' } },
    eryri: { en: 'Eryri (Snowdonia)', zh: '斯诺登尼亚', x: 41.31, y: 66.97, r: 'wales', sight: { en: 'Yr Wyddfa', zh: '斯诺登峰' } },
    chester: { en: 'Chester', zh: '切斯特', x: 52.43, y: 65.71, r: 'south', fuel: 1.41, garage: 1, sight: { en: 'the city walls', zh: '古城墙' } },
    liverpool: { en: 'Liverpool', zh: '利物浦', x: 51.5, y: 63.5, r: 'city', fuel: 1.40, garage: 1, sight: { en: 'the Royal Albert Dock', zh: '皇家阿尔伯特码头' } },
    manchester: { en: 'Manchester', zh: '曼彻斯特', x: 58.5, y: 62.65, r: 'city', fuel: 1.39, garage: 1, sight: { en: 'the Northern Quarter', zh: '北区' } },
    peak: { en: 'Peak District', zh: '峰区', x: 62.62, y: 64.55, r: 'moor', sight: { en: 'Mam Tor', zh: '马姆托尔山' } },
    sheffield: { en: 'Sheffield', zh: '谢菲尔德', x: 65.7, y: 63.71, r: 'city', fuel: 1.40, garage: 1, sight: { en: 'the Winter Garden', zh: '冬季花园' } },
    leeds: { en: 'Leeds', zh: '利兹', x: 64.95, y: 59.25, r: 'city', fuel: 1.40, garage: 1, sight: { en: 'the Victorian arcades', zh: '维多利亚拱廊' } },
    yorkshire: { en: 'York', zh: '约克', x: 65.42, y: 54.97, r: 'moor', fuel: 1.42, garage: 1, sight: { en: 'York Minster', zh: '约克大教堂' }, museum: 'mallard' },
    blackpool: { en: 'Blackpool', zh: '布莱克浦', x: 50.93, y: 59.04, r: 'coast', fuel: 1.40, sight: { en: 'the Tower and the pier', zh: '黑池塔和码头' } },
    lakes: { en: 'Lake District', zh: '湖区', x: 50.47, y: 51.73, r: 'lakes', fuel: 1.51, sight: { en: 'Windermere', zh: '温德米尔湖' }, museum: 'lakeland' },
    durham: { en: 'Durham', zh: '达勒姆', x: 64.77, y: 48.69, r: 'moor', fuel: 1.43, sight: { en: 'the cathedral', zh: '达勒姆大教堂' } },
    newcastle: { en: 'Newcastle', zh: '纽卡斯尔', x: 64.39, y: 46.61, r: 'city', fuel: 1.41, garage: 1, sight: { en: 'the Tyne bridges', zh: '泰恩河上的桥' } },
    edinburgh: { en: 'Edinburgh', zh: '爱丁堡', x: 49.63, y: 35.73, r: 'city', fuel: 1.44, garage: 1, sight: { en: 'the castle and the Royal Mile', zh: '城堡和皇家一英里' } },
    glasgow: { en: 'Glasgow', zh: '格拉斯哥', x: 39.72, y: 36.74, r: 'city', fuel: 1.43, garage: 1, sight: { en: 'Kelvingrove', zh: '凯尔文格罗夫' } },
    lochlomond: { en: 'Loch Lomond', zh: '罗蒙湖', x: 36.45, y: 34.04, r: 'high', fuel: 1.53, sight: { en: 'the bonnie banks', zh: '湖岸' } },
    glencoe: { en: 'Glencoe', zh: '格伦科', x: 31.78, y: 27.44, r: 'high', sight: { en: 'the Three Sisters', zh: '三姐妹峰' } },
    fortwilliam: { en: 'Fort William', zh: '威廉堡', x: 32.71, y: 25.84, r: 'high', fuel: 1.56, garage: 1, sight: { en: 'the Glenfinnan Viaduct', zh: '格伦芬南高架桥' } },
    inverness: { en: 'Inverness', zh: '因弗内斯', x: 40.0, y: 18.18, r: 'high', fuel: 1.52, garage: 1, sight: { en: 'Loch Ness', zh: '尼斯湖' } },
    skye: { en: 'Isle of Skye', zh: '斯凯岛', x: 21.68, y: 17.94, r: 'high', sight: { en: 'the Old Man of Storr', zh: '斯托尔老人峰' } }
  };
  var E = [['bristol', 'bath', 13], ['bristol', 'cardiff', 44], ['bristol', 'cheltenham', 43], ['bristol', 'swindon', 40], ['bath', 'swindon', 33],
    ['cardiff', 'brecon', 40], ['brecon', 'shrewsbury', 70], ['cheltenham', 'cotswolds', 16], ['cotswolds', 'oxford', 25], ['swindon', 'oxford', 30],
    ['oxford', 'london', 57], ['london', 'birmingham', 118], ['cheltenham', 'birmingham', 50], ['oxford', 'birmingham', 65], ['cotswolds', 'birmingham', 45],
    ['birmingham', 'shrewsbury', 48], ['shrewsbury', 'llangollen', 30], ['llangollen', 'eryri', 45], ['llangollen', 'chester', 25], ['eryri', 'chester', 75],
    ['chester', 'liverpool', 20], ['chester', 'manchester', 40], ['birmingham', 'peak', 65], ['birmingham', 'manchester', 85], ['manchester', 'peak', 25],
    ['peak', 'sheffield', 20], ['sheffield', 'leeds', 35], ['manchester', 'leeds', 45], ['liverpool', 'blackpool', 55], ['manchester', 'blackpool', 50],
    ['leeds', 'yorkshire', 25], ['yorkshire', 'durham', 70], ['leeds', 'lakes', 85], ['blackpool', 'lakes', 50], ['yorkshire', 'lakes', 90],
    ['lakes', 'glasgow', 150], ['lakes', 'newcastle', 85], ['durham', 'newcastle', 18], ['newcastle', 'edinburgh', 120], ['lakes', 'edinburgh', 140],
    ['edinburgh', 'glasgow', 47], ['glasgow', 'lochlomond', 25], ['lochlomond', 'glencoe', 60], ['glencoe', 'fortwilliam', 16], ['fortwilliam', 'skye', 75],
    ['fortwilliam', 'inverness', 65], ['edinburgh', 'inverness', 155], ['inverness', 'skye', 80]];
  var ADJ = {}; E.forEach(function (e) { (ADJ[e[0]] = ADJ[e[0]] || []).push([e[1], e[2]]); (ADJ[e[1]] = ADJ[e[1]] || []).push([e[0], e[2]]); });
  var SLOW = { eryri: 1, lakes: 1, lochlomond: 1, glencoe: 1, fortwilliam: 1, skye: 1, brecon: 1, peak: 1 };

  var MUSEUMS = {
    concorde: { en: 'Aerospace Bristol', zh: '布里斯托航空航天博物馆', star: { en: 'Concorde 216, the last one ever to fly', zh: '最后一架飞上天的协和式 216' }, fee: 22, img: 'concorde' },
    gaydon: { en: 'British Motor Museum (a detour to Gaydon)', zh: '英国汽车博物馆（绕道盖顿）', star: { en: 'the first Land Rover, "Huey"', zh: '第一辆路虎“Huey”' }, fee: 19, img: 'gaydon', detour: 3 },
    mallard: { en: 'National Railway Museum', zh: '国家铁路博物馆', star: { en: 'Mallard, still the fastest steam engine', zh: '至今最快的蒸汽机车“野鸭号”' }, fee: 0, img: 'mallard' },
    lakeland: { en: 'Lakeland Motor Museum', zh: '湖区汽车博物馆', star: { en: 'the Bluebird K7 replica', zh: '蓝鸟 K7 复制品' }, fee: 14, img: 'lakeland' },
    routemaster: { en: 'London Transport Museum', zh: '伦敦交通博物馆', star: { en: 'the Routemaster bus', zh: '路霸双层巴士' }, fee: 24, img: 'routemaster' }
  };

  // hitchhikers (all made up for the game)
  var PAX = {
    nia: { at: 'cardiff', to: 'eryri', en: 'Nia', zh: '妮雅', col: '#e0563f', hair: '#3a2418', skill: 'mech',
      job: { en: 'a mechanic from Cardiff', zh: '加的夫的修车师傅' }, why: { en: 'wants to climb Yr Wyddfa before winter.', zh: '想在入冬前爬一次斯诺登峰。' },
      bye: { en: 'Nia tightens a loose bolt under the bonnet as a goodbye present.', zh: '妮雅临走前把引擎盖下一颗松掉的螺丝拧紧了，算是告别礼物。' }, pay: 25 },
    tom: { at: 'oxford', to: 'edinburgh', en: 'Tom', zh: '汤姆', col: '#3f7de0', hair: '#c99a4a', skill: 'nav',
      job: { en: 'a geography student with a paper map', zh: '带着纸质地图的地理系学生' }, why: { en: 'is starting a cycling trip from Edinburgh. His bike is in pieces in your boot.', zh: '要从爱丁堡开始骑行，他的自行车拆开塞在你后备厢里。' },
      bye: { en: 'Tom leaves his paper map on the back seat. "You need it more than me."', zh: '汤姆把纸质地图留在了后座：“你比我更需要它。”' }, pay: 30 },
    mei: { at: 'bath', to: 'lakes', en: 'Mei', zh: '小美', col: '#9a5fd0', hair: '#1c1416', skill: 'cam',
      job: { en: 'a film photographer', zh: '拍胶片的摄影师' }, why: { en: 'is shooting a zine about English lakes.', zh: '在拍一本关于英格兰湖泊的小志。' },
      bye: { en: 'Mei gives you a print of the Jazz parked by the water.', zh: '小美送你一张照片：Jazz 停在湖边。' }, pay: 20 },
    priya: { at: 'manchester', to: 'glasgow', en: 'Priya', zh: '普丽娅', col: '#e0a23f', hair: '#201410', skill: 'cook',
      job: { en: 'a chef going home for her gran\'s birthday', zh: '回家给奶奶过生日的厨师' }, why: { en: 'brought a cool bag full of food. A lot of food.', zh: '带了一整个保温袋的吃的，真的很多。' },
      bye: { en: 'Priya\'s gran makes you take a tub of curry for the road.', zh: '普丽娅的奶奶硬塞给你一盒咖喱路上吃。' }, pay: 25 },
    callum: { at: 'leeds', to: 'skye', en: 'Callum', zh: '卡勒姆', col: '#3fae6a', hair: '#b4471f', skill: 'fiddle',
      job: { en: 'a fiddler with a battered case', zh: '背着旧琴盒的小提琴手' }, why: { en: 'is playing at the same ceilidh on Skye. He just missed his coach.', zh: '也要去斯凯岛的同一场凯利舞会演出，刚刚错过了大巴。' },
      bye: { en: 'Callum gets you in free and dedicates a reel to "the blue Jazz".', zh: '卡勒姆让你免费入场，还把一支舞曲献给“那辆蓝色的 Jazz”。' }, pay: 0 },
    ted: { at: 'yorkshire', to: 'newcastle', en: 'Ted', zh: '泰德', col: '#7d8a99', hair: '#e8e4dc', skill: 'rail',
      job: { en: 'a retired train driver', zh: '退休的火车司机' }, why: { en: 'is visiting his grandson and knows every railway story there is.', zh: '去看孙子，肚子里装着所有你能想到的铁路故事。' },
      bye: { en: 'Ted presses an old railway badge into your hand.', zh: '泰德往你手里塞了一枚老铁路徽章。' }, pay: 20 },
    biscuit: { at: 'lakes', to: 'glencoe', en: 'Biscuit', zh: '饼干', col: '#2b2420', hair: '#f4efe6', skill: 'dog', dog: 1,
      job: { en: 'a border collie with a tag that says "Glencoe farm"', zh: '一只边境牧羊犬，项圈上写着“格伦科农场”' }, why: { en: 'got lost after a sheep show. The farm is on your way.', zh: '在牧羊比赛后走丢了，农场正好在你的路上。' },
      bye: { en: 'The farmer gives you a dozen eggs and Biscuit gives you a very wet goodbye.', zh: '农场主送了你一打鸡蛋，饼干给了你一个湿漉漉的告别。' }, pay: 40 }
  };
  var SKILL = {
    mech: { en: 'Mechanic: fixes the car on the road', zh: '修车：路上能修车' },
    nav: { en: 'Navigator: shorter drives, less fuel', zh: '导航：路程更短，更省油' },
    cam: { en: 'Photographer: sells prints at sights', zh: '摄影：在景点卖照片' },
    cook: { en: 'Cook: meals cost half', zh: '厨师：吃饭半价' },
    fiddle: { en: 'Fiddler: busk for money', zh: '小提琴：可以街头卖艺' },
    rail: { en: 'Train buff: museum stories, mood up', zh: '铁路迷：逛博物馆心情更好' },
    dog: { en: 'Good dog: everyone is happier', zh: '好狗狗：大家心情都更好' }
  };

  var JOBS = [
    { en: 'pull pints at a pub', zh: '在酒吧倒啤酒', pay: [40, 55] },
    { en: 'wash cars at a hand car wash', zh: '在洗车店帮忙洗车', pay: [35, 50] },
    { en: 'a café shift', zh: '咖啡馆帮工', pay: [38, 52] },
    { en: 'deliver leaflets', zh: '发传单', pay: [30, 45] },
    { en: 'help at a farm shop', zh: '农场小店帮忙', pay: [35, 50] },
    { en: 'fix a stranger\'s laptop', zh: '帮陌生人修电脑', pay: [45, 70] }
  ];

  // ------------------------------------------------------------------ state
  var S;
  function fresh() {
    return { day: 1, hour: 9, node: 'bristol', fuel: 24, money: 160, energy: 100, mood: 70, car: 85, miles: 0,
      seen: { bristol: 1 }, cards: [], museums: [], pax: [], delivered: [], jobsDay: {}, ate: 0, log: [], weather: 'sun', over: null, momUsed: 0, events: {}, slept: 0 };
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function load() { try { var j = JSON.parse(localStorage.getItem(KEY)); if (j && j.node && N[j.node]) return j; } catch (e) {} return null; }
  function log(en, zh) { S.log.unshift({ d: S.day, en: en, zh: zh }); S.log = S.log.slice(0, 40); }
  function has(skill) { return S.pax.some(function (p) { return PAX[p].skill === skill; }); }
  function dayWeather() {
    var r = N[S.node].r, wet = r === 'high' || r === 'lakes' || r === 'wales' ? 0.45 : 0.28;
    S.weather = rnd() < wet ? 'rain' : rnd() < 0.4 ? 'cloud' : 'sun';
  }
  function clock(h) { var hh = Math.floor(h), mm = Math.round((h - hh) * 60); if (mm === 60) { hh++; mm = 0; } return (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm; }
  function bump(k, v) {
    if (k === 'mood' && v < 0 && has('dog')) v = Math.round(v / 2);
    S[k] = clamp(S[k] + v, 0, k === 'fuel' ? 40 : k === 'money' ? 99999 : 100);
  }
  function spend(h) { S.hour += h; bump('energy', -Math.round(h * 4)); bump('mood', -Math.round(h * 1.5)); }
  var LAST = 5;
  function deadline() { return S.day > LAST || (S.day === LAST && S.hour > 20); }

  // ------------------------------------------------------------------ scene (pixel canvas)
  var cv = $('.rt-scene'), g = cv.getContext('2d'), W = cv.width, H = cv.height;
  var scroll = 0, moving = false, rain = [], lastT = 0, bob = 0;
  var PAL = {
    south: { far: '#8fb7a0', mid: '#5f9a5c', near: '#4a8546', ground: '#6aa85a' },
    wales: { far: '#7c95a8', mid: '#5b8a63', near: '#447a4c', ground: '#5d9a52' },
    city: { far: '#8e93a6', mid: '#6e7488', near: '#5a8a50', ground: '#6a9c5a' },
    moor: { far: '#9a8fa8', mid: '#8a7d5a', near: '#6f7d44', ground: '#7d8f4c' },
    coast: { far: '#8fb0c8', mid: '#d8c79a', near: '#6aa05a', ground: '#77ad62' },
    lakes: { far: '#7f93b0', mid: '#5a7f6a', near: '#3f7048', ground: '#5c9354' },
    high: { far: '#6f7f9e', mid: '#6a6a54', near: '#5a6a3c', ground: '#6b7c46' }
  };
  function skyCols(h) {
    if (h < 6 || h >= 21.5) return ['#141a33', '#2c3060'];
    if (h < 8) return ['#f5a96b', '#9bb8e0'];
    if (h >= 19) return ['#ef8a5a', '#5d5a9a'];
    return S.weather === 'rain' ? ['#8d99a8', '#b6bfc9'] : S.weather === 'cloud' ? ['#9fb6cf', '#d3dde8'] : ['#6fb2ea', '#cfe7f7'];
  }
  function ridge(seed, base, amp, freq, off) {
    var pts = [];
    for (var x = -2; x <= W + 2; x += 2) {
      var u = (x + off) * freq;
      pts.push([x, base - amp * (0.55 * Math.sin(u + seed) + 0.3 * Math.sin(u * 2.3 + seed * 1.7) + 0.15 * Math.sin(u * 5.1 + seed * 3.1))]);
    }
    return pts;
  }
  function fillRidge(pts, col) { g.fillStyle = col; g.beginPath(); g.moveTo(-2, H); pts.forEach(function (p) { g.lineTo(p[0], p[1]); }); g.lineTo(W + 2, H); g.closePath(); g.fill(); }
  function drawJazz(x, y) {
    var b = Math.round(bob);
    y += b;
    // shadow
    g.fillStyle = '#0000003a'; g.fillRect(x + 4, y + 25, 58, 3);
    // body: a tall little hatchback
    g.fillStyle = '#9fcbe8';
    g.beginPath(); g.moveTo(x + 2, y + 22); g.lineTo(x + 2, y + 14); g.quadraticCurveTo(x + 3, y + 11, x + 9, y + 10);
    g.lineTo(x + 16, y + 2); g.quadraticCurveTo(x + 18, y, x + 22, y); g.lineTo(x + 46, y); g.quadraticCurveTo(x + 50, y, x + 53, y + 4);
    g.lineTo(x + 60, y + 13); g.quadraticCurveTo(x + 64, y + 15, x + 64, y + 19); g.lineTo(x + 64, y + 22); g.closePath(); g.fill();
    g.fillStyle = '#7fb0d4'; g.fillRect(x + 2, y + 18, 62, 4);
    g.fillStyle = '#c9e4f5'; g.fillRect(x + 10, y + 11, 48, 1);
    // windows
    g.fillStyle = '#2c3d4e';
    g.beginPath(); g.moveTo(x + 11, y + 10); g.lineTo(x + 18, y + 3); g.lineTo(x + 32, y + 3); g.lineTo(x + 32, y + 10); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(x + 34, y + 3); g.lineTo(x + 47, y + 3); g.quadraticCurveTo(x + 50, y + 3, x + 52, y + 6); g.lineTo(x + 56, y + 10); g.lineTo(x + 34, y + 10); g.closePath(); g.fill();
    // people in the windows: Jelly driving (right = front), passengers behind
    var heads = [{ col: '#ffb86b', hair: '#1b1410' }].concat(S.pax.map(function (p) { return PAX[p]; }));
    var seats = [46, 26, 19, 38];
    heads.slice(0, 4).forEach(function (h, i) {
      var hx = x + seats[i], hy = y + 6;
      if (h.dog) { g.fillStyle = h.col; g.fillRect(hx - 2, hy, 5, 4); g.fillStyle = h.hair; g.fillRect(hx - 1, hy + 2, 3, 2); g.fillStyle = h.col; g.fillRect(hx - 3, hy - 1, 2, 2); g.fillRect(hx + 2, hy - 1, 2, 2); return; }
      g.fillStyle = '#f2c9a0'; g.fillRect(hx - 2, hy, 4, 4);
      g.fillStyle = h.hair; g.fillRect(hx - 2, hy - 1, 4, 2);
    });
    g.fillStyle = '#ffffff2a'; g.fillRect(x + 20, y + 4, 2, 5); g.fillRect(x + 42, y + 4, 2, 5);
    // door line, lights
    g.fillStyle = '#6a9cc0'; g.fillRect(x + 33, y + 3, 1, 17);
    g.fillStyle = '#fff3c4'; g.fillRect(x + 61, y + 15, 3, 2);
    g.fillStyle = '#e0453c'; g.fillRect(x + 2, y + 14, 2, 3);
    // wheels
    [14, 52].forEach(function (wx) {
      g.fillStyle = '#1b1c21'; g.beginPath(); g.arc(x + wx, y + 22, 5, 0, 7); g.fill();
      g.fillStyle = '#b8c2cc'; g.beginPath(); g.arc(x + wx, y + 22, 2.4, 0, 7); g.fill();
      g.fillStyle = '#1b1c21'; var a = scroll / 4; g.fillRect(x + wx + Math.round(Math.cos(a) * 1.5) - 0.5, y + 22 + Math.round(Math.sin(a) * 1.5) - 0.5, 1, 1);
    });
    if (S.car < 30 && moving) { g.fillStyle = '#ffffff55'; g.fillRect(x - 4 - (scroll % 6), y + 18, 3, 2); }
  }
  function drawScene(t) {
    var n = N[S.node], P = PAL[(curLeg ? N[curLeg.to] : n).r] || PAL.south, h = S.hour % 24;
    var sk = skyCols(h), grd = g.createLinearGradient(0, 0, 0, H * 0.7); grd.addColorStop(0, sk[1]); grd.addColorStop(1, sk[0]);
    g.fillStyle = grd; g.fillRect(0, 0, W, H);
    var night = h < 6 || h >= 21.5;
    if (night) { g.fillStyle = '#fff'; for (var i = 0; i < 26; i++) g.fillRect((i * 53 + 7) % W, (i * 29) % 60, 1, 1); g.fillStyle = '#f3efd2'; g.beginPath(); g.arc(W - 46, 22, 7, 0, 7); g.fill(); }
    else if (S.weather !== 'rain') { var sx = 30 + (h - 6) / 15 * (W - 60), sy = 40 - Math.sin((h - 6) / 15 * Math.PI) * 26; g.fillStyle = '#fff4c0'; g.beginPath(); g.arc(sx, sy, 7, 0, 7); g.fill(); }
    if (S.weather !== 'sun' && !night) { g.fillStyle = S.weather === 'rain' ? '#7e8a98' : '#eef3f8'; for (var c = 0; c < 5; c++) { var cx = ((c * 83 - scroll * 0.05) % (W + 60) + W + 60) % (W + 60) - 30; g.beginPath(); g.ellipse(cx, 20 + (c % 3) * 9, 22, 7, 0, 0, 7); g.fill(); } }
    var seed = (curLeg ? curLeg.to : S.node).length * 1.3;
    var dim = night ? 0.45 : 1;
    g.globalAlpha = 1;
    fillRidge(ridge(seed, H * 0.52, P === PAL.high || P === PAL.wales ? 30 : P === PAL.lakes ? 24 : 12, 0.018, scroll * 0.15), shadeHex(P.far, dim));
    if ((curLeg ? N[curLeg.to].r : n.r) === 'lakes' || (curLeg ? N[curLeg.to].r : n.r) === 'coast') { g.fillStyle = shadeHex('#8fb4d0', dim); g.fillRect(0, H * 0.55, W, 8); }
    if ((curLeg ? N[curLeg.to].r : n.r) === 'city') { g.fillStyle = shadeHex('#7b8094', dim); for (var b2 = 0; b2 < 14; b2++) { var bx = ((b2 * 37 - scroll * 0.3) % (W + 40) + W + 40) % (W + 40) - 20, bh = 14 + (b2 * 13) % 22; g.fillRect(bx, H * 0.6 - bh, 16, bh); if (night) { g.fillStyle = '#ffd77a'; g.fillRect(bx + 4, H * 0.6 - bh + 4, 2, 2); g.fillRect(bx + 10, H * 0.6 - bh + 9, 2, 2); g.fillStyle = shadeHex('#7b8094', dim); } } }
    fillRidge(ridge(seed * 2.1, H * 0.66, 10, 0.03, scroll * 0.4), shadeHex(P.mid, dim));
    // trees and sheep on the near verge
    for (var k = 0; k < 9; k++) {
      var tx = ((k * 61 - scroll * 0.7) % (W + 40) + W + 40) % (W + 40) - 20;
      if (k % 3 === 0 && (P === PAL.high || P === PAL.wales || P === PAL.moor || P === PAL.lakes)) { g.fillStyle = shadeHex('#f4f1ea', dim); g.fillRect(tx, H * 0.7, 6, 4); g.fillStyle = '#222'; g.fillRect(tx + 5, H * 0.7, 2, 2); }
      else { g.fillStyle = shadeHex('#4b3a2a', dim); g.fillRect(tx + 3, H * 0.66, 2, 8); g.fillStyle = shadeHex(P.near, dim); g.beginPath(); g.arc(tx + 4, H * 0.64, 6, 0, 7); g.fill(); }
    }
    g.fillStyle = shadeHex(P.ground, dim); g.fillRect(0, H * 0.72, W, H * 0.06);
    // road
    g.fillStyle = shadeHex('#4a4d55', dim); g.fillRect(0, H * 0.78, W, H * 0.22);
    g.fillStyle = shadeHex('#d9d3c4', dim);
    for (var d = 0; d < W + 30; d += 26) g.fillRect(((d - scroll * 1.6) % (W + 26) + W + 26) % (W + 26) - 13, H * 0.88, 12, 2);
    g.fillStyle = shadeHex('#9a9da6', dim); for (var p = 0; p < W + 40; p += 40) { var px = ((p - scroll * 1.6) % (W + 40) + W + 40) % (W + 40) - 20; g.fillRect(px, H * 0.74, 2, 6); }
    drawJazz(Math.round(W * 0.36), Math.round(H * 0.78) - 12);
    if (night) { g.fillStyle = '#fff3c422'; g.beginPath(); g.moveTo(W * 0.36 + 64, H * 0.78 + 4); g.lineTo(W, H * 0.7); g.lineTo(W, H); g.closePath(); g.fill(); }
    if (S.weather === 'rain') {
      g.fillStyle = '#c8d6e6aa';
      for (var r = 0; r < 70; r++) { var rx = (r * 47 + t * 0.25) % W, ry = (r * 31 + t * 0.6) % H; g.fillRect(rx, ry, 1, 4); }
    }
  }
  function shadeHex(hex, m) {
    if (m === 1) return hex;
    var n = parseInt(hex.slice(1, 7), 16), r = (n >> 16) & 255, gg = (n >> 8) & 255, b = n & 255;
    return 'rgb(' + Math.round(r * m * 0.8) + ',' + Math.round(gg * m * 0.85) + ',' + Math.round(b * m + 30) + ')';
  }
  function frame(t) {
    var dt = Math.min(50, t - (lastT || t)); lastT = t;
    if (moving) { scroll += dt * 0.09 * (reduce ? 0.3 : 1); bob = Math.sin(t / 90) * 0.6; } else bob = 0;
    drawScene(t);
    requestAnimationFrame(frame);
  }

  // ------------------------------------------------------------------ UI
  var panel = $('.rt-panel'), hud = $('.rt-hud'), sign = $('.rt-sign'), mapBox = $('.rt-map'), logBox = $('.rt-log'), cardsBox = $('.rt-cards');
  var curLeg = null, wholeMap = false;
  function bar(k, v, max, icon, en, zh, warn) {
    var pct = Math.round(v / max * 100);
    return '<div class="rt-stat' + (pct <= warn ? ' low' : '') + '"><span>' + icon + ' ' + T(en, zh) + '</span><i><b style="width:' + pct + '%"></b></i><em>' + (k === 'fuel' ? Math.round(v) + 'L' : Math.round(v)) + '</em></div>';
  }
  function paintHud() {
    var w = { sun: '☀️', cloud: '⛅', rain: '🌧️' }[S.weather];
    hud.innerHTML = '<div class="rt-top"><b>' + T('Day ', '第 ') + S.day + T('', ' 天') + '</b><span>' + clock(S.hour % 24) + ' ' + w + '</span><span class="rt-money">' + money(S.money) + '</span>' +
      '<span class="rt-dl">' + T('Ceilidh: day ' + LAST + ', 20:00', '舞会：第 ' + LAST + ' 天 20:00') + '</span></div>' +
      bar('fuel', S.fuel, 40, '⛽', 'Fuel', '油量', 20) + bar('energy', S.energy, 100, '⚡', 'Energy', '精力', 25) +
      bar('mood', S.mood, 100, '💛', 'Mood', '心情', 25) + bar('car', S.car, 100, '🔧', 'Car', '车况', 30) +
      '<div class="rt-pax">' + (S.pax.length ? S.pax.map(function (k) { var p = PAX[k]; return '<span title="' + esc(B(SKILL[p.skill])) + '"><i style="background:' + p.col + '"></i>' + esc(B(p)) + ' → ' + esc(B(N[p.to])) + '</span>'; }).join('') : '<span class="muted">' + T('Just you and the Jazz.', '只有你和 Jazz。') + '</span>') + '</div>';
    sign.textContent = curLeg ? '→ ' + B(N[curLeg.to]) : B(N[S.node]);
  }
  function paintSide() {
    logBox.innerHTML = S.log.slice(0, 14).map(function (l) { return '<li><b>' + T('D', '第') + l.d + T('', '天') + '</b> ' + esc(lang() === 'zh' ? l.zh : l.en) + '</li>'; }).join('') || '<li class="muted">' + T('The road is waiting.', '路在等你。') + '</li>';
    var all = S.cards.map(function (k) { return '<figure><img src="assets/img/showcase/postcards/' + k + '.webp" alt="" loading="lazy"><figcaption>' + esc(B(N[k])) + '</figcaption></figure>'; })
      .concat(S.museums.map(function (k) { return '<figure class="mu"><img src="assets/img/showcase/museums/' + MUSEUMS[k].img + '.webp" alt="" loading="lazy"><figcaption>' + esc(B(MUSEUMS[k])) + '</figcaption></figure>'; }));
    cardsBox.innerHTML = all.join('') || '<p class="muted">' + T('Visit sights and museums to collect postcards.', '逛景点和博物馆来收集明信片。') + '</p>';
    $('.rt-cards-n').textContent = S.cards.length + S.museums.length;
  }
  function paintMap() {
    var near = {}; if (!curLeg && !S.over) (ADJ[S.node] || []).forEach(function (a) { near[a[0]] = a[1]; });
    var X = function (k) { return N[k].x * 5.76; }, Y = function (k) { return N[k].y * 8.56; };
    var lines = E.map(function (e) {
      var on = (e[0] === S.node && near[e[1]]) || (e[1] === S.node && near[e[0]]);
      return '<line x1="' + X(e[0]) + '" y1="' + Y(e[0]) + '" x2="' + X(e[1]) + '" y2="' + Y(e[1]) + '" class="' + (on ? 'on' : '') + '"/>';
    }).join('');
    var pins = Object.keys(N).map(function (k) {
      var cls = k === S.node ? 'here' : near[k] ? 'go' : S.seen[k] ? 'seen' : '';
      if (k === 'skye') cls += ' goal';
      var below = k !== S.node && N[k].y > N[S.node].y;
      return '<g class="pin ' + cls + (below ? ' below' : '') + '" data-k="' + k + '" transform="translate(' + X(k) + ',' + Y(k) + ')"' + (near[k] ? ' tabindex="0" role="button" aria-label="' + esc(B(N[k])) + '"' : '') + '><circle r="' + (k === S.node ? 7 : near[k] ? 6 : 4) + '"/>' +
        (near[k] || k === S.node || k === 'skye' ? '<text y="' + (below ? 1.55 : -0.85) + 'em">' + esc(B(N[k])) + (near[k] ? ' · ' + near[k] + 'mi' : '') + '</text>' : '') + '</g>';
    }).join('');
    var vb = '70 110 430 640';
    if (!wholeMap) {
      var ks = [S.node].concat(Object.keys(near)), xs = ks.map(X), ys = ks.map(Y);
      var x0 = Math.min.apply(0, xs) - 46, x1 = Math.max.apply(0, xs) + 46, y0 = Math.min.apply(0, ys) - 40, y1 = Math.max.apply(0, ys) + 30;
      var w = Math.max(x1 - x0, 200), h = Math.max(y1 - y0, 250); if (w / h > 0.8) h = w / 0.8; else w = h * 0.8;
      var cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; vb = Math.round(cx - w / 2) + ' ' + Math.round(cy - h / 2) + ' ' + Math.round(w) + ' ' + Math.round(h);
    }
    var sc = parseFloat(vb.split(' ')[2]) / 430, fs = (13 * sc * (wholeMap ? 1 : 1.15)).toFixed(1);
    mapBox.innerHTML = '<button type="button" class="rt-zoom">' + (wholeMap ? T('Zoom to here', '放大到这里') : T('Whole map', '整张地图')) + '</button><svg viewBox="' + vb + '" style="--fs:' + fs + 'px" role="img" aria-label="' + T('Route map', '路线地图') + '"><image href="assets/img/showcase/map-uk.webp" width="576" height="856"/>' + lines + pins + '</svg>';
    Array.prototype.forEach.call(mapBox.querySelectorAll('.pin'), function (g) { g.setAttribute('transform', g.getAttribute('transform') + ' scale(' + (wholeMap ? 1 : Math.max(0.4, sc * 1.15)).toFixed(2) + ')'); });
    mapBox.querySelector('.rt-zoom').onclick = function () { wholeMap = !wholeMap; paintMap(); };
    Array.prototype.forEach.call(mapBox.querySelectorAll('.pin.go'), function (p) {
      var go = function () { askDrive(p.getAttribute('data-k')); };
      p.addEventListener('click', go); p.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    });
  }
  function paint() { paintHud(); paintSide(); paintMap(); }
  function show(html) { panel.innerHTML = html; }
  function btn(id, label, sub, dis) { return '<button type="button" class="rt-act" data-a="' + id + '"' + (dis ? ' disabled' : '') + '><b>' + label + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</button>'; }
  function wire(map) { Array.prototype.forEach.call(panel.querySelectorAll('[data-a]'), function (b) { var f = map[b.getAttribute('data-a')]; if (f) b.onclick = f; }); }

  // ------------------------------------------------------------------ at a stop
  function stop(msg) {
    curLeg = null; moving = false;
    if (S.over) return ending();
    var n = N[S.node], here = S.node, acts = [], map = {};
    var waiting = Object.keys(PAX).filter(function (k) { var p = PAX[k]; return p.at === here && S.pax.indexOf(k) < 0 && S.delivered.indexOf(k) < 0 && !S['no_' + k]; });
    var late = S.hour >= 22, mealCost = (has('cook') ? 6 : 12) * (1 + S.pax.filter(function (k) { return !PAX[k].dog; }).length);
    var h = '<div class="rt-place"><h3>' + esc(B(n)) + '</h3>' + (msg ? '<p class="rt-msg">' + msg + '</p>' : '') + '</div>';
    if (here === 'skye') return arrive();
    if (!late && !S['sight_' + here]) { acts.push(btn('sight', T('See ', '去看') + esc(B(n.sight)), T('1.5 h · postcard', '1.5 小时 · 得到明信片'))); map.sight = sight; }
    if (!late && n.museum && S.museums.indexOf(n.museum) < 0) { var m = MUSEUMS[n.museum]; acts.push(btn('museum', esc(B(m)), (m.fee ? money(m.fee) : T('free', '免费')) + ' · ' + T('2 h', '2 小时') + (m.detour ? ' · ' + T('extra fuel', '多耗油') : ''), S.money < m.fee)); map.museum = museum; }
    if (n.fuel) { var need = Math.ceil(40 - S.fuel); acts.push(btn('fuel', T('Fill up', '加满油'), need ? money(need * n.fuel) + ' · £' + n.fuel.toFixed(2) + '/L' : T('tank is full', '油箱是满的'), !need || S.money < 5)); map.fuel = refuel; }
    if (!late) { acts.push(btn('eat', T('Eat', '吃饭'), money(mealCost) + (has('cook') ? T(' · Priya picks the place', ' · 普丽娅选的店') : ''), S.money < mealCost)); map.eat = function () { eat(mealCost); }; }
    if (!late && (S.jobsDay[here] || 0) < S.day) { acts.push(btn('job', T('Odd job', '打零工'), T('3 h · earn money', '3 小时 · 赚钱'), S.energy < 20)); map.job = job; }
    if (!late && has('fiddle')) { acts.push(btn('busk', T('Busk with Callum', '和卡勒姆街头卖艺'), T('1 h', '1 小时'))); map.busk = busk; }
    if (n.garage && S.car < 95) { var cost = Math.round((100 - S.car) * 1.6); acts.push(btn('fix', T('Garage', '修车厂'), money(cost) + ' · ' + T('car to 100', '车况修到 100'), S.money < cost)); map.fix = function () { fix(cost); }; }
    waiting.forEach(function (k) { var p = PAX[k]; acts.push(btn('pax_' + k, T('Pick up ', '载上') + esc(B(p)), esc(B(p.job)) + ' → ' + esc(B(N[p.to])), S.pax.length >= 3)); map['pax_' + k] = function () { pickUp(k); }; });
    var dests = (ADJ[here] || []).slice().sort(function (a, b) { return N[a[0]].y - N[b[0]].y; }).map(function (a) {
      map['to_' + a[0]] = function () { askDrive(a[0]); };
      return '<button type="button" class="rt-dest" data-a="to_' + a[0] + '">' + (N[a[0]].y < N[here].y ? '↑ ' : '↓ ') + esc(B(N[a[0]])) + ' <small>' + a[1] + 'mi</small></button>';
    }).join('');
    acts.push(btn('sleep', T('Stay the night', '在这里过夜'), T('B&amp;B, hostel or the back seat', '民宿、青旅或者睡车里'))); map.sleep = sleepMenu;
    if (!late) { acts.push(btn('wait', T('Rest an hour', '休息一小时'), T('energy +10', '精力 +10'))); map.wait = function () { S.hour += 1; bump('energy', 10); save(); paint(); stop(); }; }
    var note = waiting.length ? '<p class="rt-tip">👋 ' + waiting.map(function (k) { var p = PAX[k]; return esc(B(p)) + T(', ', '，') + esc(B(p.job)) + T(', ', '，') + esc(B(p.why)); }).join('<br>') + '</p>' : '';
    show(h + note + '<div class="rt-acts">' + acts.join('') + '</div><div class="rt-dests"><span>' + T('Drive to', '开往') + '</span>' + dests + '</div><p class="rt-tip rt-go">' + T('Or tap a glowing town on the map. ↑ is north, towards Skye.', '也可以在地图上点亮起来的地方。↑ 是往北，朝斯凯岛的方向。') + (late ? ' ' + T('It\'s late. Driving at night is tiring.', '已经很晚了，夜里开车很累。') : '') + '</p>');
    wire(map); paint();
  }
  function after(msg) { save(); stop(msg); }
  function sight() {
    var n = N[S.node], add = has('cam') ? 15 : 0;
    spend(1.5); bump('mood', 16 + (has('dog') ? 4 : 0)); S['sight_' + S.node] = 1; if (S.cards.indexOf(S.node) < 0) S.cards.push(S.node);
    if (add) S.money += add;
    log('Saw ' + n.sight.en + ' in ' + n.en + '.', '在' + n.zh + '看了' + n.sight.zh + '。');
    after(T('You got the ', '得到了') + esc(B(n)) + T(' postcard. ', '的明信片。') + (add ? T('Mei sold a print for £15.', '小美卖掉一张照片，赚了 £15。') : ''));
  }
  function museum() {
    var m = MUSEUMS[N[S.node].museum];
    S.money -= m.fee; spend(2); bump('mood', 22 + (has('rail') ? 12 : 0)); S.museums.push(N[S.node].museum);
    if (m.detour) bump('fuel', -m.detour);
    log('Visited ' + m.en + ' and saw ' + m.star.en + '.', '参观了' + m.zh + '，看到了' + m.star.zh + '。');
    after(T('You stood next to ', '你站在了') + esc(B(m.star)) + T('.', '旁边。') + (has('rail') ? T(' Ted has a story about it, of course.', '泰德当然有一段关于它的故事。') : ''));
  }
  function refuel() {
    var n = N[S.node], need = 40 - S.fuel, can = Math.min(need, S.money / n.fuel), cost = can * n.fuel;
    S.fuel += can; S.money -= cost; S.hour += 0.25;
    log('Filled up in ' + n.en + ' for ' + money(cost) + '.', '在' + n.zh + '加油花了 ' + money(cost) + '。');
    after(can < need - 0.5 ? T('That\'s all the money could buy.', '钱只够加这么多了。') : T('Tank full. The Jazz is happy.', '加满了，Jazz 很开心。'));
  }
  function eat(cost) {
    S.money -= cost; S.hour += 1; bump('energy', has('cook') ? 25 : 18); bump('mood', 10); S.ate++;
    var food = S.node === 'cardiff' || S.node === 'brecon' ? T('Welsh cakes', '威尔士小饼') : N[S.node].r === 'high' ? T('a haggis supper', '一份哈吉斯') : N[S.node].r === 'coast' ? T('fish and chips on the prom', '海边的炸鱼薯条') : pick([T('a meal deal', '超市套餐'), T('a pie and mash', '馅饼土豆泥'), T('a curry', '一份咖喱'), T('a full English', '一份英式早餐')]);
    after(T('You had ', '你吃了') + food + T('.', '。'));
  }
  function job() {
    var j = pick(JOBS), pay = Math.round(j.pay[0] + rnd() * (j.pay[1] - j.pay[0]));
    S.jobsDay[S.node] = S.day; spend(3); bump('energy', -12); S.money += pay;
    log('Earned ' + money(pay) + ': ' + j.en + '.', '打零工赚了 ' + money(pay) + '：' + j.zh + '。');
    after(T('You ', '你去') + B(j) + T(' and earned ', '，赚了 ') + money(pay) + T('.', '。'));
  }
  function busk() {
    var pay = Math.round(15 + rnd() * 35 + (N[S.node].r === 'city' ? 15 : 0));
    S.hour += 1; S.money += pay; bump('mood', 8); S.busked = (S.busked || 0) + 1;
    log('Busked with Callum for ' + money(pay) + '.', '和卡勒姆卖艺赚了 ' + money(pay) + '。');
    after(T('A small crowd, a full hat: ', '围了一小圈人，帽子里有 ') + money(pay) + T('.', '。'));
  }
  function fix(cost) {
    S.money -= cost; S.car = 100; S.hour += 1.5;
    log('Garage fixed the car for ' + money(cost) + '.', '修车厂修车花了 ' + money(cost) + '。');
    after(T('New oil, tight bolts, a clean bill of health.', '换了机油，拧紧了螺丝，车况满分。'));
  }
  function pickUp(k) {
    var p = PAX[k]; S.pax.push(k); bump('mood', 8);
    log('Picked up ' + p.en + ', ' + p.job.en + '.', '载上了' + p.zh + '，' + p.job.zh + '。');
    after(esc(B(p)) + T(' jumps in. ', '上车了。') + esc(B(SKILL[p.skill])) + '.');
  }
  function sleepMenu() {
    var n = N[S.node], people = 1 + S.pax.filter(function (k) { return !PAX[k].dog; }).length;
    var bnb = (n.r === 'city' ? 75 : 60) + (people - 1) * 25, hostel = 26 * people;
    show('<div class="rt-place"><h3>' + T('Where to sleep?', '睡在哪里？') + '</h3></div><div class="rt-acts">' +
      btn('bnb', T('B&amp;B', '民宿'), money(bnb) + ' · ' + T('full energy, breakfast', '精力回满，含早餐'), S.money < bnb) +
      btn('hostel', T('Hostel', '青年旅舍'), money(hostel) + ' · ' + T('energy 85', '精力回到 85'), S.money < hostel) +
      btn('car', T('Sleep in the Jazz', '睡在 Jazz 里'), T('free · stiff neck', '免费 · 落枕')) + btn('back', T('Not yet', '先不睡'), '') + '</div>');
    wire({ bnb: function () { sleep(bnb, 100, 12, 'B&B'); }, hostel: function () { sleep(hostel, 85, 4, 'hostel'); }, car: function () { sleep(0, 60, -10, 'car'); }, back: function () { stop(); } });
  }
  function sleep(cost, energy, mood, kind) {
    S.money -= cost; S.day++; S.hour = kind === 'B&B' ? 8.5 : 8; S.energy = Math.max(S.energy, energy); bump('mood', mood); S.slept++;
    S.jobsDay = {}; dayWeather();
    var en = kind === 'car' ? 'Slept in the Jazz in ' : 'Slept at a ' + kind + ' in ', zh = kind === 'car' ? '在' + N[S.node].zh + '睡在了车里' : '在' + N[S.node].zh + '住了' + (kind === 'B&B' ? '民宿' : '青旅');
    log(en + N[S.node].en + '.', zh + '。');
    if (deadline()) { S.over = 'late'; }
    after({ sun: T('Morning. The sky is clear.', '早上好，天很晴。'), cloud: T('Morning. Grey but dry.', '早上好，阴天，但没下雨。'), rain: T('Morning. It\'s raining, obviously.', '早上好。下雨了，当然。') }[S.weather]);
  }

  // ------------------------------------------------------------------ driving
  function askDrive(to) {
    var miles = (ADJ[S.node].find(function (a) { return a[0] === to; }) || [0, 0])[1];
    if (has('nav')) miles = Math.round(miles * 0.9);
    var speed = SLOW[to] || SLOW[S.node] ? 36 : 50, hours = miles / speed, fuel = miles / 11;
    var night = S.hour + hours > 22;
    show('<div class="rt-place"><h3>' + esc(B(N[S.node])) + ' → ' + esc(B(N[to])) + '</h3><p class="rt-msg">' + miles + ' ' + T('miles', '英里') + ' · ' + T('about ', '大约 ') + clock(hours).replace(/^0/, '') + T(' h', ' 小时') + ' · ' + T('about ', '大约 ') + Math.round(fuel) + T(' L of fuel', ' 升油') + (has('nav') ? T(' (Tom found a shortcut)', '（汤姆找到了近路）') : '') + '</p>' +
      (fuel > S.fuel ? '<p class="rt-warn">⚠️ ' + T('You don\'t have enough fuel for this.', '油不够开到那里。') + '</p>' : '') +
      (night ? '<p class="rt-warn">🌙 ' + T('You\'ll be driving after dark.', '会开到天黑以后。') + '</p>' : '') +
      (N[to].toll ? '<p class="rt-warn">💷 ' + T('London congestion charge: £15.', '伦敦拥堵费：£15。') + '</p>' : '') +
      '</div><div class="rt-acts">' + btn('go', T('Drive', '出发'), '') + btn('back', T('Stay here', '留在这里'), '') + '</div>');
    wire({ go: function () { drive(to, miles, hours, fuel); }, back: function () { stop(); } });
  }
  var timer = null;
  function drive(to, miles, hours, fuel) {
    curLeg = { from: S.node, to: to, miles: miles, hours: hours, fuel: fuel, done: 0, evented: false };
    moving = true; paint();
    var steps = reduce ? 6 : 24, i = 0;
    show('<div class="rt-place"><h3>' + T('On the road', '在路上') + '</h3><p class="rt-msg rt-prog"><i><b></b></i><span></span></p></div>');
    var progress = function () {
      i++;
      var f = i / steps; curLeg.done = f; var b = panel.querySelector('.rt-prog b'), sp = panel.querySelector('.rt-prog span');
      if (b) b.style.width = Math.round(f * 100) + '%';
      if (sp) sp.textContent = Math.round(f * miles) + ' / ' + miles + ' ' + T('miles', '英里');
      var dh = hours / steps, df = fuel / steps;
      S.hour += dh; S.fuel -= df; S.miles += miles / steps; bump('energy', -Math.round(dh * (S.hour > 21 ? 14 : 9) * 10) / 10); S.car = clamp(S.car - miles / steps * 0.06, 0, 100);
      paintHud();
      if (S.fuel <= 0) { S.fuel = 0; return stranded('fuel'); }
      if (S.car <= 0) return stranded('car');
      if (S.energy <= 0) { S.energy = 0; return nap(); }
      if (!curLeg.evented && f >= 0.45 && rnd() < Math.min(0.85, 0.35 + miles / 160)) { curLeg.evented = true; return roadEvent(progress); }
      if (i >= steps) return arriveAt(to);
      timer = setTimeout(progress, 200);
    };
    timer = setTimeout(progress, 300);
  }
  function arriveAt(to) {
    moving = false; S.node = to; curLeg = null;
    var first = !S.seen[to]; S.seen[to] = 1;
    var msg = first ? T('First time here.', '第一次来这里。') : '';
    if (N[to].toll) { S.money -= N[to].toll; msg += ' ' + T('Paid the £15 congestion charge.', '交了 £15 拥堵费。'); }
    // drop off passengers
    S.pax.slice().forEach(function (k) {
      var p = PAX[k]; if (p.to !== to) return;
      S.pax.splice(S.pax.indexOf(k), 1); S.delivered.push(k); S.money += p.pay; bump('mood', 12);
      if (k === 'nia') S.car = clamp(S.car + 15, 0, 100);
      log('Dropped ' + p.en + ' off in ' + N[to].en + '.', '把' + p.zh + '送到了' + N[to].zh + '。');
      msg += '<br>' + esc(B(p.bye)) + (p.pay ? ' ' + T('(+' + money(p.pay) + ' for fuel)', '（+' + money(p.pay) + ' 油钱）') : '');
    });
    log('Arrived in ' + N[to].en + '.', '到了' + N[to].zh + '。');
    if (deadline() && to !== 'skye') S.over = 'late';
    save(); stop(msg.trim());
  }
  function stranded(why) {
    moving = false; clearTimeout(timer);
    var cost = 90, to = curLeg.to;
    var txt = why === 'fuel' ? T('The engine coughs and stops. Out of fuel on the hard shoulder.', '发动机咳了两声，停了。在应急车道上没油了。') : T('A bang, then smoke. The Jazz has had enough.', '砰的一声，然后冒烟了。Jazz 罢工了。');
    var can = S.money >= cost;
    show('<div class="rt-place"><h3>' + T('Stranded', '抛锚了') + '</h3><p class="rt-msg">' + txt + '</p></div><div class="rt-acts">' +
      btn('tow', T('Call recovery', '叫道路救援'), money(cost) + ' · ' + T('towed to ', '拖到') + esc(B(N[to])), !can) +
      (has('mech') && why === 'car' ? btn('nia', T('Let Nia have a look', '让妮雅看看'), T('free · 1 h', '免费 · 1 小时')) : '') +
      (!S.momUsed ? btn('mum', T('Call Mum', '给妈妈打电话'), T('she sends £120, and a lecture', '她会转 £120，外加一顿唠叨')) : '') + '</div>' +
      (!can && S.momUsed && !(has('mech') && why === 'car') ? '<p class="rt-warn">' + T('No money, no Mum left to call…', '没钱了，妈妈也已经打过了……') + '</p>' + '<div class="rt-acts">' + btn('end', T('That\'s the end of the road', '旅程到此结束'), '') + '</div>' : ''));
    wire({
      tow: function () { S.money -= cost; S.hour += 3; if (why === 'fuel') S.fuel = 6; else S.car = 35; log('Towed to ' + N[to].en + '.', '被拖车拖到了' + N[to].zh + '。'); arriveAt(to); },
      nia: function () { S.hour += 1; S.car = 45; log('Nia fixed the Jazz on the roadside.', '妮雅在路边修好了 Jazz。'); var lf = Math.max(0.05, 1 - (curLeg.done || 0)); moving = true; drive(to, Math.round(curLeg.miles * lf), curLeg.hours * lf, curLeg.fuel * lf); },
      mum: function () { S.momUsed = 1; S.money += 120; bump('mood', -5); log('Called Mum. She sent £120.', '给妈妈打了电话，她转来 £120。'); save(); stranded(why); },
      end: function () { S.over = 'stranded'; save(); ending(); }
    });
  }
  function nap() {
    clearTimeout(timer); moving = false;
    show('<div class="rt-place"><h3>' + T('Too tired to drive', '太累了，开不动了') + '</h3><p class="rt-msg">' + T('You pull into a lay-by and close your eyes for a bit.', '你把车停进路边的临时停车带，闭眼睡了一会儿。') + '</p></div><div class="rt-acts">' + btn('ok', T('Nap for 3 hours', '睡 3 小时'), '') + '</div>');
    wire({ ok: function () { S.hour += 3; S.energy = 45; bump('mood', -8); log('Napped in a lay-by.', '在路边停车带打了个盹。'); var leg = curLeg, left = Math.max(0.05, 1 - (leg.done || 0)); moving = true; drive(leg.to, Math.round(leg.miles * left), leg.hours * left, leg.fuel * left); } });
  }

  // ------------------------------------------------------------------ road events
  // each: when(leg) -> bool; text; options: [{label, sub, need(), run() -> message}]
  var EV = [
    { id: 'sheep', when: function (l) { return /high|wales|lakes|moor/.test(N[l.to].r); }, en: 'A flock of sheep has decided the road is theirs.', zh: '一群羊认定这条路是它们的。',
      o: [{ en: 'Wait patiently', zh: '耐心等', run: function () { S.hour += 0.5; bump('mood', 4); return T('Twenty minutes later, the last sheep wanders off. One stared at you the whole time.', '二十分钟后最后一只羊走开了。有一只全程盯着你。'); } },
        { en: 'Edge through slowly', zh: '慢慢挤过去', run: function () { if (rnd() < 0.4) { S.car -= 6; return T('A ram headbutts the door. There\'s a dent now.', '一只公羊用头撞了车门，现在有个凹痕了。'); } return T('You make it through. The sheep are unimpressed.', '挤过去了，羊们不为所动。'); } },
        { en: 'Let Biscuit sort it out', zh: '让饼干来', need: function () { return has('dog'); }, run: function () { bump('mood', 10); return T('Biscuit hops out and herds them into a field in thirty seconds. Show-off.', '饼干跳下车，三十秒就把羊赶进了田里。真会显摆。'); } }] },
    { id: 'flat', when: function () { return true; }, en: 'A thump, then the steering pulls left. Flat tyre.', zh: '咚的一声，方向盘往左偏。爆胎了。',
      o: [{ en: 'Change it yourself', zh: '自己换', run: function () { S.hour += 1; bump('energy', -12); bump('mood', -6); return T('Forty minutes, two scraped knuckles, one spare tyre on.', '四十分钟，擦破两个指关节，备胎装上了。'); } },
        { en: 'Nia does it', zh: '妮雅来换', need: function () { return has('mech'); }, run: function () { S.hour += 0.3; return T('Nia has it done before you find the jack.', '你还没找到千斤顶，妮雅已经换好了。'); } },
        { en: 'Call a mobile tyre fitter', zh: '叫上门换胎', sub: '£70', need: function () { return S.money >= 70; }, run: function () { S.money -= 70; S.hour += 1.2; return T('A man in a van arrives, says "nasty one", and fixes it.', '一个开面包车的大叔来了，说了句“这个挺惨”，然后修好了。'); } }] },
    { id: 'hitch', when: function () { return true; }, en: 'Someone on the verge holds a cardboard sign that just says "NORTH".', zh: '路边有人举着一块纸板，上面只写着“往北”。',
      o: [{ en: 'Give them a lift to the next stop', zh: '捎他一段', run: function () { var t = Math.round(10 + rnd() * 20); S.money += t; bump('mood', 8); return T('A chatty walker. She leaves £' + t + ' in the cup holder.', '一个话很多的徒步者，下车时在杯架里留了 £' + t + '。'); } },
        { en: 'Drive on', zh: '继续开', run: function () { bump('mood', -3); return T('You feel a little bad about it for the next ten miles.', '接下来十英里你都有点过意不去。'); } }] },
    { id: 'roadworks', when: function (l) { return /city|south/.test(N[l.to].r) || /city|south/.test(N[l.from].r); }, en: 'Roadworks. Fifty-mile-an-hour average speed cameras for as far as you can see.', zh: '修路。一眼望不到头的 50 英里限速区间测速。',
      o: [{ en: 'Sit in the queue', zh: '老老实实排队', run: function () { S.hour += 0.8; bump('mood', -6); return T('Nobody was working on the roadworks.', '修路的地方一个工人都没有。'); } },
        { en: 'Try the back roads', zh: '走小路', run: function () { if (has('nav') || rnd() < 0.5) { S.hour += 0.2; return T('A lovely detour past thatched cottages.', '绕了一段，路过一片茅草屋，挺美的。'); } S.hour += 1.2; S.fuel -= 2; return T('The back roads were worse. Much worse.', '小路更堵。堵得多。'); } }] },
    { id: 'chippy', when: function () { return S.hour > 11 && S.hour < 21; }, en: 'A chip van in a lay-by. The smell reaches the car before the sign does.', zh: '路边停车带有辆炸薯条车，招牌还没看到，香味先飘进车里了。',
      o: [{ en: 'Stop for chips', zh: '停下来吃薯条', sub: '£8', need: function () { return S.money >= 8; }, run: function () { S.money -= 8; S.hour += 0.4; bump('energy', 12); bump('mood', 10); return T('Salt, vinegar, a wooden fork. Perfect.', '盐、醋、木叉子。完美。'); } },
        { en: 'Be strong', zh: '忍住', run: function () { bump('mood', -4); return T('You think about those chips for an hour.', '你想那份薯条想了一个小时。'); } }] },
    { id: 'rainbow', when: function () { return S.weather !== 'sun' && S.hour < 19; }, en: 'The rain stops and a double rainbow lands right on the road ahead.', zh: '雨停了，一道双彩虹正好落在前面的路上。',
      o: [{ en: 'Pull over and look', zh: '停车看一会儿', run: function () { S.hour += 0.3; bump('mood', 15); return has('cam') ? (S.money += 10, T('Mei gets the shot of the year. (+£10 later)', '小美拍到了年度最佳。（之后卖了 £10）')) : T('You don\'t take a photo. You just look.', '你没有拍照，只是看着。'); } },
        { en: 'Keep driving', zh: '继续开', run: function () { bump('mood', 5); return T('It follows you for a few miles.', '它跟了你好几英里。'); } }] },
    { id: 'noise', when: function () { return S.car < 70; }, en: 'A new noise from under the bonnet: a sort of "tick-tick-clunk".', zh: '引擎盖下面传来一个新声音：“嘀嗒嘀嗒——咔哒”。',
      o: [{ en: 'Turn the music up', zh: '把音乐开大', run: function () { S.car -= 10; return T('The noise goes away. (It doesn\'t.)', '声音没了。（并没有。）'); } },
        { en: 'Stop and check', zh: '停车检查', run: function () { S.hour += 0.5; S.car += 6; return has('mech') ? (S.car += 10, T('Nia tightens something and the noise stops for real.', '妮雅拧紧了什么东西，这次是真的不响了。')) : T('You find a loose heat shield and wedge it with a sock.', '你发现隔热板松了，用一只袜子塞住了。'); } }] },
    { id: 'camera', when: function () { return true; }, en: 'Was that a flash? You might have been doing 37 in a 30.', zh: '刚才是不是闪了一下？你可能在限速 30 的路上开到了 37。',
      o: [{ en: 'Slow down for the rest of the trip', zh: '接下来开慢点', run: function () { S.hour += 0.3; if (rnd() < 0.35) { S.money -= 100; log('Speeding fine: £100.', '超速罚款 £100。'); return T('A letter will arrive. £100. Ouch.', '罚单会寄到家里。£100，肉疼。'); } return T('No letter ever arrives. Lucky.', '罚单一直没来，运气不错。'); } }] },
    { id: 'pass', when: function (l) { return N[l.to].r === 'high'; }, en: 'A single-track road. A huge tractor is coming the other way.', zh: '一条单行道，对面开来一辆巨大的拖拉机。',
      o: [{ en: 'Reverse to the passing place', zh: '倒车到会车点', run: function () { S.hour += 0.2; bump('mood', 3); return T('The farmer lifts one finger off the wheel. The highest honour.', '农夫从方向盘上抬了一根手指致意，这是最高礼遇。'); } },
        { en: 'Squeeze onto the verge', zh: '挤到路肩上', run: function () { if (rnd() < 0.5) { S.car -= 12; return T('A hidden ditch. The Jazz scrapes its belly.', '路肩下有个暗沟，Jazz 的底盘刮了一下。'); } return T('Just enough room. Your heart rate disagrees.', '刚好够宽。你的心跳不同意。'); } }] },
    { id: 'services', when: function () { return S.fuel < 14; }, en: 'The fuel light is on. A motorway services sign says 2 miles.', zh: '油灯亮了，路牌显示 2 英里外有服务区。',
      o: [{ en: 'Fill up 15 L (pricey)', zh: '加 15 升（很贵）', sub: '£27', need: function () { return S.money >= 27; }, run: function () { S.money -= 27; S.fuel += 15; S.hour += 0.3; return T('£1.79 a litre. Highway robbery, literally.', '每升 £1.79，名副其实的拦路抢劫。'); } },
        { en: 'Push on and hope', zh: '硬撑着开', run: function () { return T('You start driving very gently.', '你开始轻轻地踩油门。'); } }] },
    { id: 'storm', when: function () { return S.weather === 'rain'; }, en: 'The rain turns biblical. The wipers can\'t keep up.', zh: '雨下得像天漏了一样，雨刷完全刮不过来。',
      o: [{ en: 'Wait it out in a lay-by', zh: '停在路边等雨小', run: function () { S.hour += 1; bump('energy', 6); return T('You eat a whole packet of biscuits waiting.', '等雨的时候你吃完了一整包饼干。'); } },
        { en: 'Crawl on with hazards on', zh: '打着双闪慢慢开', run: function () { S.hour += 0.4; bump('energy', -10); if (rnd() < 0.3) { S.car -= 8; return T('A pothole full of water was deeper than it looked.', '一个积水的坑比看起来深多了。'); } return T('White knuckles, but you make it.', '手心全是汗，但开过去了。'); } }] },
    { id: 'singalong', when: function () { return S.pax.length > 0; }, en: 'A song everyone knows comes on the radio.', zh: '电台里放了一首大家都会唱的歌。',
      o: [{ en: 'Everyone sings', zh: '一起大声唱', run: function () { bump('mood', 14); bump('energy', 5); return has('fiddle') ? T('Callum gets his fiddle out in the back. Dangerous. Glorious.', '卡勒姆在后座拿出了小提琴。很危险，但很棒。') : T('Badly, loudly, happily.', '唱得很烂，很大声，很开心。'); } },
        { en: 'Change the station', zh: '换台', run: function () { bump('mood', -4); return T('Boos from the back seat.', '后座传来一片嘘声。'); } }] },
    { id: 'toll', when: function (l) { return (l.from === 'birmingham' || l.to === 'birmingham') && /manchester|peak/.test(l.from + l.to); }, en: 'The M6 is a car park. The M6 Toll is right there, empty.', zh: 'M6 高速堵成了停车场，旁边的 M6 收费路空空荡荡。',
      o: [{ en: 'Pay the toll', zh: '交钱走收费路', sub: '£9', need: function () { return S.money >= 9; }, run: function () { S.money -= 9; S.hour -= 0.4; return T('Smooth sailing, smug feelings.', '一路畅通，内心得意。'); } },
        { en: 'Join the jam', zh: '跟着堵', run: function () { S.hour += 1; bump('mood', -8); return T('An hour of brake lights.', '看了一小时刹车灯。'); } }] },
    { id: 'castle', when: function (l) { return /wales|high/.test(N[l.to].r) && S.hour < 18; }, en: 'A brown sign points to a ruined castle, 2 miles off the road.', zh: '一块棕色路牌指向 2 英里外的一座城堡废墟。',
      o: [{ en: 'Take a look', zh: '去看看', run: function () { S.hour += 0.8; S.fuel -= 0.5; bump('mood', 12); return T('Nobody else is there. Just you, crows and eight hundred years.', '一个人都没有。只有你、几只乌鸦和八百年。'); } },
        { en: 'Not today', zh: '今天算了', run: function () { return T('Next time.', '下次吧。'); } }] },
    { id: 'kid', when: function () { return S.pax.length >= 2; }, en: '"Are we nearly there yet?" asks someone in the back. Again.', zh: '后座又有人问：“快到了吗？”',
      o: [{ en: 'Play I Spy', zh: '玩“我猜我猜”', run: function () { bump('mood', 8); return T('It\'s always "sheep". It\'s always sheep.', '答案永远是“羊”。永远是羊。'); } },
        { en: 'Stop for ice cream', zh: '停车买冰淇淋', sub: '£10', need: function () { return S.money >= 10; }, run: function () { S.money -= 10; S.hour += 0.3; bump('mood', 15); return T('Mint choc chip all round.', '每人一个薄荷巧克力。'); } }] }
  ];
  function roadEvent(cont) {
    moving = false; clearTimeout(timer);
    var pool = EV.filter(function (e) { return e.when(curLeg) && (S.events[e.id] || 0) < 2; });
    if (!pool.length) { moving = true; return cont(); }
    var e = pick(pool); S.events[e.id] = (S.events[e.id] || 0) + 1;
    var opts = e.o.filter(function (o) { return !o.need || o.need() || !/Nia|Biscuit|妮雅|饼干/.test(o.en + o.zh); });
    show('<div class="rt-place rt-event"><h3>' + T('On the way', '路上') + '</h3><p class="rt-msg">' + esc(B(e)) + '</p></div><div class="rt-acts">' +
      opts.map(function (o, i) { return btn('o' + i, esc(B(o)), o.sub || '', o.need && !o.need()); }).join('') + '</div>');
    var map = {};
    opts.forEach(function (o, i) {
      map['o' + i] = function () {
        var r = o.run(); S.car = clamp(S.car, 0, 100); S.fuel = clamp(S.fuel, 0, 40); S.money = Math.max(-999, S.money);
        paintHud(); save();
        show('<div class="rt-place rt-event"><h3>' + T('On the way', '路上') + '</h3><p class="rt-msg">' + r + '</p></div><div class="rt-acts">' + btn('on', T('Keep going', '继续开'), '') + '</div>');
        wire({ on: function () { moving = true; show('<div class="rt-place"><h3>' + T('On the road', '在路上') + '</h3><p class="rt-msg rt-prog"><i><b></b></i><span></span></p></div>'); cont(); } });
      };
    });
    wire(map);
  }

  // ------------------------------------------------------------------ endings
  function arrive() {
    if (!S.over) S.over = deadline() ? 'late' : 'made';
    if (S.cards.indexOf('skye') < 0) S.cards.push('skye');
    save(); ending();
  }
  function score() { return S.cards.length * 10 + S.museums.length * 15 + S.delivered.length * 20 + Math.round(S.mood / 5) + (S.over === 'made' ? 100 : 0) + Math.max(0, Math.round(S.money / 10)); }
  function ending() {
    moving = false; curLeg = null; paint();
    var sc = score(), best = 0; try { best = +localStorage.getItem(BEST) || 0; if (sc > best && S.over !== 'stranded') localStorage.setItem(BEST, sc); } catch (e) {}
    var title = { made: T('You made it to the ceilidh!', '你赶上了凯利舞会！'), late: T('You missed the ceilidh…', '你错过了舞会……'), stranded: T('The end of the road', '旅程在这里结束了') }[S.over];
    var body = S.over === 'made'
      ? T('The village hall is warm and loud. ', '村礼堂里又暖又热闹。') + (S.delivered.indexOf('callum') >= 0 || S.pax.indexOf('callum') >= 0 ? B(PAX.callum.bye) : T('Someone teaches you the Strip the Willow and you get it wrong in the best way.', '有人教你跳“剥柳枝”舞，你跳错了，但跳得很开心。'))
      : S.over === 'late' ? T('The hall is dark when you arrive. But the sky over Skye is enormous, and the road was the point anyway.', '你到的时候礼堂已经熄灯了。但斯凯岛的天空大得不可思议，反正路上的一切才是意义。')
      : T('The Jazz rests on the hard shoulder. Somewhere north, the fiddles start without you.', 'Jazz 停在应急车道上。北方的某个地方，小提琴声已经响起。');
    if (S.pax.indexOf('callum') >= 0 && S.over !== 'stranded') { S.pax.splice(S.pax.indexOf('callum'), 1); if (S.delivered.indexOf('callum') < 0) S.delivered.push('callum'); }
    show('<div class="rt-place rt-end"><h3>' + title + '</h3><p class="rt-msg">' + esc(body) + '</p>' +
      '<ul class="rt-score"><li>📮 ' + T('Postcards', '明信片') + ' <b>' + S.cards.length + '</b></li><li>🏛️ ' + T('Museums', '博物馆') + ' <b>' + S.museums.length + '/5</b></li>' +
      '<li>🧳 ' + T('Friends dropped off', '送到的朋友') + ' <b>' + S.delivered.length + '</b></li><li>🛣️ ' + T('Miles', '里程') + ' <b>' + Math.round(S.miles) + '</b></li>' +
      '<li>📅 ' + T('Days', '天数') + ' <b>' + S.day + '</b></li><li>⭐ ' + T('Score', '得分') + ' <b>' + sc + '</b>' + (best ? ' <small>(' + T('best ', '最高 ') + Math.max(best, sc) + ')</small>' : '') + '</li></ul></div>' +
      '<div class="rt-acts">' + btn('again', T('Drive again', '再开一次'), T('new trip from Bristol', '从布里斯托重新出发')) + '</div>');
    wire({ again: restart });
  }
  function restart() { clearTimeout(timer); S = fresh(); dayWeather(); S.weather = 'sun'; log('Left Bristol in the light-blue Jazz.', '开着浅蓝色的 Jazz 从布里斯托出发。'); save(); intro(); }
  function intro() {
    paint();
    show('<div class="rt-place"><h3>' + T('Road to Skye', '去斯凯岛的路') + '</h3><p class="rt-msg">' +
      T('There\'s a ceilidh on the Isle of Skye on the evening of day ' + LAST + '. You have a light-blue Honda Jazz, ', '第 ' + LAST + ' 天晚上，斯凯岛有一场凯利舞会。你有一辆浅蓝色的本田 Jazz、') + money(S.money) +
      T(' and a quarter of a tank. Pick each stop on the map, keep the car alive, make friends on the way, and collect as many postcards as you can.', '，还有四分之一箱油。在地图上一站一站选路，照顾好车，路上交些朋友，尽量多收集明信片。') + '</p></div>' +
      '<div class="rt-acts">' + btn('start', T('Start the engine', '发动引擎'), T('Bristol, 9:00', '布里斯托，早上 9:00')) + '</div>');
    wire({ start: function () { save(); stop(T('The Jazz starts first time. A good sign.', 'Jazz 一次就打着了火，好兆头。')); } });
  }
  root.querySelector('.rt-reset').addEventListener('click', function () { if (confirm(T('Start a new trip? This one will be lost.', '重新开始？这一趟的进度会丢失。'))) restart(); });

  // re-render text when the site language changes
  new MutationObserver(function () { if (curLeg) { paintHud(); paintSide(); paintMap(); } else if (S.over) ending(); else if (panel.querySelector('[data-a=start]')) intro(); else stop(); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['data-lang'] });

  S = load();
  if (!S) { S = fresh(); log('Left Bristol in the light-blue Jazz.', '开着浅蓝色的 Jazz 从布里斯托出发。'); intro(); }
  else if (S.over) ending(); else stop(T('Welcome back. The Jazz is where you left it.', '欢迎回来，Jazz 还停在你离开的地方。'));
  requestAnimationFrame(frame);
})();
