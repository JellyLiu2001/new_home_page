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
    { en: 'pull pints at a pub', zh: '在酒吧倒啤酒', pay: [40, 55] , a: 'pub' },
    { en: 'wash cars at a hand car wash', zh: '在洗车店帮忙洗车', pay: [35, 50] , a: 'wash' },
    { en: 'a café shift', zh: '咖啡馆帮工', pay: [38, 52] , a: 'cafe' },
    { en: 'deliver leaflets', zh: '发传单', pay: [30, 45] , a: 'leaflet' },
    { en: 'help at a farm shop', zh: '农场小店帮忙', pay: [35, 50] , a: 'farm' },
    { en: 'fix a stranger\'s laptop', zh: '帮陌生人修电脑', pay: [45, 70] , a: 'laptop' }
  ];

  // ------------------------------------------------------------------ state
  var S;
  function fresh() {
    return upgrade({ day: 1, hour: 9, node: 'bristol', fuel: 24, money: 160, energy: 100, mood: 70, car: 85, miles: 0,
      seen: { bristol: 1 }, cards: [], museums: [], pax: [], delivered: [], jobsDay: {}, ate: 0, log: [], weather: 'sun', over: null, momUsed: 0, events: {}, slept: 0 });
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function load() { try { var j = JSON.parse(localStorage.getItem(KEY)); if (j && j.node && N[j.node]) return upgrade(j); } catch (e) {} return null; }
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
  var scroll = 0, moving = false, lastT = 0, bob = 0, DIM = 1, NOW = 0;
  var GY = 108, RY = 117, CARX = 66;
  var PAL = {
    south: { far: '#8fb7a0', mid: '#5f9a5c', near: '#4a8546', ground: '#6aa85a' },
    wales: { far: '#7c95a8', mid: '#5b8a63', near: '#447a4c', ground: '#5d9a52' },
    city: { far: '#8e93a6', mid: '#6e7488', near: '#5a8a50', ground: '#6a9c5a' },
    moor: { far: '#9a8fa8', mid: '#8a7d5a', near: '#6f7d44', ground: '#7d8f4c' },
    coast: { far: '#8fb0c8', mid: '#d8c79a', near: '#6aa05a', ground: '#77ad62' },
    lakes: { far: '#7f93b0', mid: '#5a7f6a', near: '#3f7048', ground: '#5c9354' },
    high: { far: '#6f7f9e', mid: '#6a6a54', near: '#5a6a3c', ground: '#6b7c46' }
  };
  function shadeHex(hex, m) {
    if (m >= 1) return hex;
    var n = parseInt(hex.slice(1, 7), 16), r = (n >> 16) & 255, gg = (n >> 8) & 255, b = n & 255, a = hex.length > 7 ? parseInt(hex.slice(7, 9), 16) / 255 : 1;
    return 'rgba(' + Math.round(r * m * 0.8) + ',' + Math.round(gg * m * 0.85) + ',' + Math.round(Math.min(255, b * m + 30 * (1 - m) * 2)) + ',' + a.toFixed(2) + ')';
  }
  function cc(h) { return shadeHex(h, DIM); }
  function R(x, y, w, h, c) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  function C(x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  function P(pts, c) { g.fillStyle = c; g.beginPath(); g.moveTo(pts[0], pts[1]); for (var i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fill(); }
  function L(x1, y1, x2, y2, c, w) { g.strokeStyle = c; g.lineWidth = w || 1; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }
  function TX(s, x, y, c, size, align) { g.font = '700 ' + (size || 9) + 'px system-ui, sans-serif'; g.textAlign = align || 'center'; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(s, x, y); }
  function TXo(s, x, y, c, size) { g.font = '700 ' + (size || 9) + 'px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 3; g.strokeStyle = '#1b1c21'; g.strokeText(s, x, y); g.fillStyle = c; g.fillText(s, x, y); }
  function lerp(a, b, p) { return a + (b - a) * p; }
  function seg(p, a, b) { return clamp((p - a) / (b - a), 0, 1); }
  function easeO(p) { return 1 - (1 - p) * (1 - p) * (1 - p); }
  function wave(t, sp) { return Math.sin(t / (sp || 200)); }
  var IMG = {};
  function img(src) { if (!IMG[src]) { var i = new Image(); i.src = src; IMG[src] = i; } return IMG[src]; }

  // ---- sky, hills, road
  function skyCols(h) {
    if (h < 5.5 || h >= 21.5) return ['#141a33', '#2c3060'];
    if (h < 7.5) return ['#f5a96b', '#9bb8e0'];
    if (h >= 19.5) return ['#ef8a5a', '#5d5a9a'];
    return S.weather === 'rain' ? ['#8d99a8', '#b6bfc9'] : S.weather === 'cloud' ? ['#9fb6cf', '#d3dde8'] : ['#6fb2ea', '#cfe7f7'];
  }
  function isNight(h) { h = ((h % 24) + 24) % 24; return h < 5.5 || h >= 21.5; }
  function sky(h, t, sc) {
    h = ((h % 24) + 24) % 24;
    var sk = skyCols(h), grd = g.createLinearGradient(0, 0, 0, H * 0.7); grd.addColorStop(0, sk[1]); grd.addColorStop(1, sk[0]);
    g.fillStyle = grd; g.fillRect(0, 0, W, H);
    DIM = isNight(h) ? 0.5 : 1;
    if (DIM < 1) {
      for (var i = 0; i < 30; i++) R((i * 53 + 7) % W, (i * 29) % 64, 1, 1, (i + Math.floor(t / 500)) % 7 ? '#fff' : '#fff8');
      C(W - 46, 22, 7, '#f3efd2'); C(W - 43, 20, 6, sk[1]);
    } else if (S.weather !== 'rain') {
      var f = clamp((h - 5.5) / 16, 0, 1), sx = 24 + f * (W - 48), sy = 46 - Math.sin(f * Math.PI) * 32;
      C(sx, sy, 7, '#fff4c0'); g.globalAlpha = 0.25; C(sx, sy, 11, '#fff4c0'); g.globalAlpha = 1;
    }
    if (S.weather !== 'sun' && DIM === 1) {
      for (var c = 0; c < 5; c++) {
        var cx = ((c * 83 - (sc || 0) * 0.05 - t * 0.004) % (W + 60) + W + 60) % (W + 60) - 30;
        g.fillStyle = S.weather === 'rain' ? '#7e8a98' : '#eef3f8'; g.beginPath(); g.ellipse(cx, 18 + (c % 3) * 9, 22, 7, 0, 0, 7); g.fill();
      }
    }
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
  function hills(r, seed, sc, stopMode) {
    var Pl = PAL[r] || PAL.south;
    fillRidge(ridge(seed, H * 0.52, r === 'high' || r === 'wales' ? 30 : r === 'lakes' ? 24 : 12, 0.018, sc * 0.15), cc(Pl.far));
    if (r === 'lakes' || r === 'coast') R(0, H * 0.55, W, 8, cc('#8fb4d0'));
    if (r === 'city' && !stopMode) {
      for (var b = 0; b < 14; b++) {
        var bx = ((b * 37 - sc * 0.3) % (W + 40) + W + 40) % (W + 40) - 20, bh = 14 + (b * 13) % 22;
        R(bx, H * 0.6 - bh, 16, bh, cc('#7b8094'));
        if (DIM < 1) { R(bx + 4, H * 0.6 - bh + 4, 2, 2, '#ffd77a'); R(bx + 10, H * 0.6 - bh + 9, 2, 2, '#ffd77a'); }
      }
    }
    fillRidge(ridge(seed * 2.1, H * 0.66, 10, 0.03, sc * 0.4), cc(Pl.mid));
  }
  function verge(r, sc, stopMode) {
    var Pl = PAL[r] || PAL.south, woolly = r === 'high' || r === 'wales' || r === 'moor' || r === 'lakes';
    for (var k = 0; k < 9; k++) {
      var tx = ((k * 61 - sc * 0.7) % (W + 40) + W + 40) % (W + 40) - 20;
      if (stopMode && tx > 26 && tx < W - 18) continue;
      if (k % 3 === 0 && woolly) { R(tx, H * 0.7, 6, 4, cc('#f4f1ea')); R(tx + 5, H * 0.7, 2, 2, '#222'); }
      else { R(tx + 3, H * 0.66, 2, 8, cc('#4b3a2a')); C(tx + 4, H * 0.64, 6, cc(Pl.near)); }
    }
    R(0, GY, W, RY - GY, cc(Pl.ground));
  }
  function road(sc, posts) {
    R(0, RY, W, H - RY, cc('#4a4d55'));
    for (var d = 0; d < W + 30; d += 26) R(((d - sc * 1.6) % (W + 26) + W + 26) % (W + 26) - 13, 132, 12, 2, cc('#d9d3c4'));
    if (posts !== false) for (var p = 0; p < W + 40; p += 40) R(((p - sc * 1.6) % (W + 40) + W + 40) % (W + 40) - 20, 111, 2, 6, cc('#9a9da6'));
  }
  function rainFx(t, heavy) {
    if (S.weather !== 'rain' && !heavy) return;
    g.fillStyle = '#c8d6e6aa';
    for (var r = 0; r < (heavy ? 160 : 70); r++) { var rx = (r * 47 + t * 0.25) % W, ry = (r * 31 + t * (heavy ? 0.9 : 0.6)) % H; g.fillRect(rx, ry, 1, heavy ? 6 : 4); }
  }

  // ---- people, dog, car
  var JELLY = { col: '#ff9f1c', hair: '#1b1410' };
  function person(x, feet, o) {
    o = o || {}; var sc = o.s || 1.6;
    g.save(); g.translate(Math.round(x), Math.round(feet)); g.scale(sc, sc);
    if (o.dog) { dog(0, 0); g.restore(); return; }
    var sh = o.col || JELLY.col, hair = o.hair || JELLY.hair, w = o.walk != null ? Math.sin(o.walk) : 0, f = function (a, b, c, d, e) { g.fillStyle = e; g.fillRect(a, b, c, d); };
    f(-2, -5, 2, w > 0.3 ? 4 : 5, cc('#2b2f3a')); f(1, -5, 2, w < -0.3 ? 4 : 5, cc('#2b2f3a'));
    f(-3, -11, 7, 6, cc(sh));
    if (o.sit) f(-3, -6, 8, 2, cc('#2b2f3a'));
    f(-2, -16, 5, 5, cc('#f2c9a0')); f(o.dir < 0 ? -2 : 1, -14, 1, 1, '#222');
    f(-2, -17, 5, 2, cc(hair)); f(o.dir < 0 ? 2 : -2, -16, 1, 3, cc(hair));
    if (o.arm === 'up') f(4, -17, 2, 7, cc(sh));
    else if (o.arm === 'wave') f(4, Math.sin(NOW / 110) > 0 ? -18 : -15, 2, 6, cc(sh));
    else if (o.arm === 'fwd') f(4, -10, 4, 2, cc(sh));
    else f(3, -10, 2, 5, cc(sh));
    g.restore();
  }
  function dog(x, feet) {
    R(x - 5, feet - 7, 10, 4, cc('#2b2420')); R(x - 3, feet - 5, 6, 2, cc('#f4efe6'));
    R(x + 4, feet - 10, 5, 4, cc('#2b2420')); R(x + 6, feet - 8, 3, 2, cc('#f4efe6')); R(x + 4, feet - 11, 2, 2, cc('#2b2420'));
    R(x - 4, feet - 3, 2, 3, cc('#2b2420')); R(x + 2, feet - 3, 2, 3, cc('#2b2420'));
    R(x - 7, feet - (Math.sin(NOW / 70) > 0 ? 9 : 7), 3, 2, cc('#f4efe6'));
  }
  function drawJazz(x, y, o) {
    o = o || {};
    y += Math.round(o.bob != null ? o.bob : bob);
    g.save();
    if (o.tilt) { g.translate(x + 32, y + 26); g.rotate(o.tilt); g.translate(-x - 32, -y - 26); }
    R(x + 4, y + 25, 58, 3, '#0000003a');
    g.fillStyle = cc('#9fcbe8');
    g.beginPath(); g.moveTo(x + 2, y + 22); g.lineTo(x + 2, y + 14); g.quadraticCurveTo(x + 3, y + 11, x + 9, y + 10);
    g.lineTo(x + 16, y + 2); g.quadraticCurveTo(x + 18, y, x + 22, y); g.lineTo(x + 46, y); g.quadraticCurveTo(x + 50, y, x + 53, y + 4);
    g.lineTo(x + 60, y + 13); g.quadraticCurveTo(x + 64, y + 15, x + 64, y + 19); g.lineTo(x + 64, y + 22); g.closePath(); g.fill();
    R(x + 2, y + 18, 62, 4, cc('#7fb0d4')); R(x + 10, y + 11, 48, 1, cc('#c9e4f5'));
    g.fillStyle = o.fog ? '#c9d6e0' : '#2c3d4e';
    g.beginPath(); g.moveTo(x + 11, y + 10); g.lineTo(x + 18, y + 3); g.lineTo(x + 32, y + 3); g.lineTo(x + 32, y + 10); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(x + 34, y + 3); g.lineTo(x + 47, y + 3); g.quadraticCurveTo(x + 50, y + 3, x + 52, y + 6); g.lineTo(x + 56, y + 10); g.lineTo(x + 34, y + 10); g.closePath(); g.fill();
    if (!o.fog) {
      var heads = (o.noDriver ? [] : [JELLY]).concat((o.pax || S.pax).map(function (p) { return PAX[p]; }));
      var seats = o.noDriver ? [26, 19, 38] : [46, 26, 19, 38];
      heads.slice(0, seats.length).forEach(function (h, i) {
        var hx = x + seats[i], hy = y + 6 + (o.sing && Math.sin(NOW / 120 + i) > 0 ? -1 : 0);
        if (h.dog) { R(hx - 2, hy, 5, 4, h.col); R(hx - 1, hy + 2, 3, 2, h.hair); R(hx - 3, hy - 1, 2, 2, h.col); R(hx + 2, hy - 1, 2, 2, h.col); return; }
        R(hx - 2, hy, 4, 4, '#f2c9a0'); R(hx - 2, hy - 1, 4, 2, h.hair);
      });
      R(x + 20, y + 4, 2, 5, '#ffffff2a'); R(x + 42, y + 4, 2, 5, '#ffffff2a');
    }
    R(x + 33, y + 3, 1, 17, cc('#6a9cc0'));
    if (o.door) { R(x + 34, y + 2, 14, 19, cc('#8ab9dc')); R(x + 35, y + 4, 11, 6, '#2c3d4e'); }
    R(x + 61, y + 15, 3, 2, DIM < 1 || o.lights ? '#fff7d0' : '#fff3c4');
    R(x + 2, y + 14, 2, 3, '#e0453c');
    if (o.hazard && Math.floor(NOW / 350) % 2) { R(x + 1, y + 13, 3, 3, '#ffb020'); R(x + 61, y + 12, 3, 3, '#ffb020'); C(x + 2, y + 14, 5, '#ffb02033'); C(x + 62, y + 13, 5, '#ffb02033'); }
    var spin = o.spin != null ? o.spin : scroll / 4;
    [14, 52].forEach(function (wx, i) {
      var flat = o.flat && i === 0, ry = flat ? 3.5 : 5;
      g.fillStyle = '#1b1c21'; g.beginPath(); g.ellipse(x + wx, y + 22 + (flat ? 1.5 : 0), 5.2, ry, 0, 0, 7); g.fill();
      C(x + wx, y + 22 + (flat ? 1 : 0), flat ? 1.8 : 2.4, '#b8c2cc');
      R(x + wx + Math.round(Math.cos(spin) * 1.5) - 0.5, y + 22 + Math.round(Math.sin(spin) * 1.5) - 0.5, 1, 1, '#1b1c21');
    });
    if (DIM < 1 || o.lights) { g.fillStyle = '#fff3c41f'; g.beginPath(); g.moveTo(x + 64, y + 15); g.lineTo(x + 160, y + 6); g.lineTo(x + 160, y + 34); g.closePath(); g.fill(); }
    g.restore();
    if (o.smoke) for (var s = 0; s < 4; s++) { var ph = ((NOW / 900 + s / 4) % 1); g.globalAlpha = 0.6 * (1 - ph); C(x + 58 + ph * 6, y + 8 - ph * 26, 3 + ph * 6, '#d8d8d8'); g.globalAlpha = 1; }
    if (S.car < 30 && moving) R(x - 4 - (scroll % 6), y + 18, 3, 2, '#ffffff55');
  }
  function puff(x, y, t, n, col) { for (var s = 0; s < (n || 3); s++) { var ph = ((t / 700 + s / (n || 3)) % 1); g.globalAlpha = 0.55 * (1 - ph); C(x - ph * 14, y - ph * 6, 1.5 + ph * 3, col || '#e8e8e8'); g.globalAlpha = 1; } }
  function zzz(x, y, t) { for (var i = 0; i < 3; i++) { var ph = ((t / 1200 + i / 3) % 1); g.globalAlpha = 1 - ph; TXo('z', x + ph * 10 + Math.sin(ph * 6) * 2, y - ph * 18, '#fff', 7 + ph * 5); g.globalAlpha = 1; } }
  function notes(x, y, t, n) { for (var i = 0; i < (n || 4); i++) { var ph = ((t / 1400 + i / (n || 4)) % 1); g.globalAlpha = 1 - ph; TXo(i % 2 ? '♪' : '♫', x + Math.sin(ph * 7 + i) * 8 + i * 4, y - ph * 30, ['#ffd166', '#ff8fab', '#9be7ff', '#b8f2a0'][i % 4], 10); g.globalAlpha = 1; } }
  function coins(x, y, p, amount) {
    for (var i = 0; i < 6; i++) { var q = seg(p, 0.1 + i * 0.08, 0.4 + i * 0.08); if (q <= 0 || q >= 1) continue; C(x - 10 + i * 4, lerp(y - 40, y, q * q), 2.5, '#ffcf3f'); R(x - 11 + i * 4, lerp(y - 40, y, q * q) - 1, 1, 2, '#c98f00'); }
    if (amount && p > 0.55) { var q2 = seg(p, 0.55, 0.9); g.globalAlpha = Math.min(1, q2 * 3); TXo('+' + money(amount), x, y - 12 - q2 * 10, '#7dffb0', 13); g.globalAlpha = 1; }
  }
  function clockFx(x, y, p, hours) {
    C(x, y, 11, '#fffdf6'); g.strokeStyle = '#1b1c21'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, 11, 0, 7); g.stroke();
    var a = p * hours * Math.PI * 2 - Math.PI / 2, b = p * hours / 12 * Math.PI * 2 - Math.PI / 2 + (S.hour % 12) / 12 * Math.PI * 2;
    L(x, y, x + Math.cos(a) * 8, y + Math.sin(a) * 8, '#1b1c21', 1.2); L(x, y, x + Math.cos(b) * 5, y + Math.sin(b) * 5, '#e0453c', 1.8);
  }
  function banner(s, p, col) { if (p <= 0) return; var y = lerp(-14, 12, easeO(seg(p, 0, 0.3))); g.fillStyle = col || '#1f6b3a'; var w = Math.min(W - 20, s.length * 7 + 26); g.fillRect(W / 2 - w / 2, y - 9, w, 18); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.strokeRect(W / 2 - w / 2 + 1.5, y - 7.5, w - 3, 15); TX(s, W / 2, y + 0.5, '#fff', 10); }

  // ---- landmarks (one per town)
  function water(y, h) { R(0, y, W, h, cc('#5b8fc0')); for (var i = 0; i < 12; i++) R(((i * 31 + NOW * 0.01) % W), y + 2 + (i % 3) * 3, 6, 1, cc('#a9cbe8')); }
  function windows(x, y, cols, rows, dx, dy, c) { for (var i = 0; i < cols; i++) for (var j = 0; j < rows; j++) R(x + i * dx, y + j * dy, 2, 3, DIM < 1 && (i + j) % 3 ? '#ffd77a' : c); }
  function boat(x, y, col) { R(x, y, 34, 5, cc(col || '#2f6b3f')); R(x + 6, y - 4, 20, 4, cc('#c9473a')); R(x + 8, y - 3, 2, 2, '#ffd77a'); R(x + 14, y - 3, 2, 2, '#ffd77a'); R(x + 20, y - 3, 2, 2, '#ffd77a'); }
  var LM = {
    suspension: function (cx) {
      P([cx - 120, GY, cx - 120, 66, cx - 84, 70, cx - 70, GY], cc('#8a7a5e')); P([cx + 120, GY, cx + 120, 68, cx + 86, 72, cx + 72, GY], cc('#8a7a5e'));
      R(cx - 64, 60, 9, 24, cc('#cbb994')); R(cx + 55, 60, 9, 24, cc('#cbb994')); R(cx - 62, 66, 5, 8, cc('#6b604f')); R(cx + 57, 66, 5, 8, cc('#6b604f'));
      g.strokeStyle = cc('#3c3a40'); g.lineWidth = 1.2; g.beginPath(); g.moveTo(cx - 84, 72); g.lineTo(cx - 60, 61); g.quadraticCurveTo(cx, 104, cx + 60, 61); g.lineTo(cx + 86, 73); g.stroke();
      for (var i = -50; i <= 50; i += 8) { var yy = 61 + (1 - Math.pow(i / 60, 2)) * 0 + (43 * (1 - Math.pow(i / 60, 2))) / 2; L(cx + i, yy, cx + i, 83, cc('#3c3a4088'), 0.6); }
      R(cx - 84, 83, 170, 3, cc('#5a5148'));
    },
    classical: function (cx) {
      R(cx + 20, 44, 18, 40, cc('#d8bf8a')); P([cx + 18, 44, cx + 29, 32, cx + 40, 44], cc('#b49a66')); R(cx + 25, 50, 8, 10, cc('#7a6a4a'));
      R(cx - 46, 70, 92, 38, cc('#dcc48f')); P([cx - 50, 70, cx, 54, cx + 50, 70], cc('#c8ae78'));
      for (var i = 0; i < 7; i++) R(cx - 42 + i * 13, 74, 5, 30, cc('#f0dfb4'));
      R(cx - 50, 104, 100, 4, cc('#b49a66')); water(108, 3);
    },
    castle: function (cx, rock) {
      var b = GY;
      if (rock) { P([cx - 80, GY, cx - 60, 82, cx - 20, 74, cx + 40, 76, cx + 80, 88, cx + 90, GY], cc('#5c5a52')); b = 78; }
      R(cx - 45, b - 26, 90, 26, cc('#a49d8e'));
      for (var i = 0; i < 10; i++) R(cx - 45 + i * 9, b - 30, 5, 4, cc('#a49d8e'));
      R(cx - 52, b - 42, 16, 42, cc('#958e80')); R(cx + 36, b - 42, 16, 42, cc('#958e80'));
      [cx - 52, cx + 36].forEach(function (tx) { for (var j = 0; j < 4; j++) R(tx + j * 4, b - 46, 3, 4, cc('#958e80')); R(tx + 6, b - 34, 3, 5, '#2b2b30'); });
      R(cx - 7, b - 16, 14, 16, cc('#3a3230')); C(cx, b - 16, 7, cc('#3a3230'));
      R(cx + 43, b - 62, 1, 16, '#333'); P([cx + 44, b - 62, cx + 56 + Math.sin(NOW / 300) * 2, b - 58, cx + 44, b - 54], rock ? '#2756a8' : '#d8323a');
      if (!rock) { R(cx + 46, b - 61, 4, 3, '#fff'); }
    },
    peak: function (cx, kind) {
      if (kind === 'flat') { P([cx - 110, GY, cx - 30, 52, cx + 10, 48, cx + 40, 54, cx + 120, GY], cc('#6d7f5a')); P([cx - 30, 52, cx + 10, 48, cx + 40, 54, cx + 8, 58], cc('#8a7a5e')); }
      else if (kind === 'snow') { P([cx - 120, GY, cx - 10, 36, cx + 110, GY], cc('#5f6a72')); P([cx - 30, 52, cx - 10, 36, cx + 12, 54, cx + 2, 50, cx - 12, 56], cc('#f4f6fa')); P([cx + 40, GY, cx + 90, 70, cx + 140, GY], cc('#56664a')); }
      else if (kind === 'ridge') { g.fillStyle = cc('#7a8452'); g.beginPath(); g.moveTo(cx - 130, GY); g.quadraticCurveTo(cx - 40, 30, cx + 20, 62); g.quadraticCurveTo(cx + 70, 80, cx + 130, GY); g.fill(); }
      else { [[-60, 44], [0, 38], [60, 46]].forEach(function (q, i) { P([cx + q[0] - 46, GY, cx + q[0], q[1], cx + q[0] + 46, GY], cc(['#4e5a48', '#56604c', '#4a5444'][i])); P([cx + q[0] - 10, q[1] + 12, cx + q[0], q[1], cx + q[0] + 10, q[1] + 12], cc('#7f8678')); }); }
      for (var i = 0; i < 6; i++) R(cx - 20 + i * 7 + Math.sin(i) * 4, 96 - i * 6, 3, 1, cc('#d8c9a0'));
    },
    terrace: function (cx) {
      R(cx - 80, 66, 160, 42, cc('#f1ede2')); R(cx - 82, 62, 164, 5, cc('#d9d2c2'));
      windows(cx - 74, 72, 16, 3, 10, 11, cc('#4a5a6a'));
      for (var i = 0; i < 40; i++) R(cx - 80 + i * 4, 98, 1, 6, '#222'); R(cx - 80, 98, 160, 1, '#222');
      for (var j = 0; j < 4; j++) { R(cx - 70 + j * 44, 102, 3, 6, cc('#3a5a3a')); C(cx - 68 + j * 44, 98, 6, cc('#4a8546')); }
    },
    cottages: function (cx) {
      [-64, -18, 28].forEach(function (dx, i) {
        var x = cx + dx; R(x, 82, 40, 26, cc('#d9b773')); P([x - 3, 82, x + 20, 62, x + 43, 82], cc(i === 1 ? '#8a7a64' : '#9a8566'));
        R(x + 30, 64, 5, 12, cc('#b0905a')); R(x + 6, 88, 7, 7, cc('#4a5a6a')); R(x + 26, 88, 7, 7, cc('#4a5a6a')); R(x + 16, 94, 7, 14, cc('#5a3a2a'));
        if (DIM < 1) { R(x + 7, 89, 5, 5, '#ffd77a'); }
        puff(x + 33, 62, NOW + i * 300, 2, '#ddd');
      });
      water(104, 4); R(cx - 6, 101, 18, 3, cc('#b0905a')); C(cx + 3, 106, 6, cc('#b0905a'));
    },
    roundabout: function (cx) {
      R(cx - 4, 56, 3, 52, '#777'); R(cx + 50, 56, 3, 52, '#777');
      R(cx - 24, 34, 100, 50, '#fffdf6'); g.strokeStyle = '#1b1c21'; g.lineWidth = 1.5; g.strokeRect(cx - 22, 36, 96, 46);
      g.strokeStyle = '#1b1c21'; g.lineWidth = 2.5; g.beginPath(); g.arc(cx + 26, 59, 10, 0, 7); g.stroke();
      for (var i = 0; i < 5; i++) { var a = NOW / 900 + i / 5 * Math.PI * 2; g.lineWidth = 1.5; g.beginPath(); g.arc(cx + 26 + Math.cos(a) * 18, 59 + Math.sin(a) * 15, 4, 0, 7); g.stroke(); }
      [0, 1, 2, 3].forEach(function (i) { var a = i * Math.PI / 2 + 0.4; L(cx + 26 + Math.cos(a) * 22, 59 + Math.sin(a) * 19, cx + 26 + Math.cos(a) * 32, 59 + Math.sin(a) * 27, '#1b1c21', 2); });
    },
    dome: function (cx) {
      R(cx - 90, 72, 24, 36, cc('#d8c49a')); P([cx - 90, 72, cx - 78, 40, cx - 66, 72], cc('#c4ae82'));
      R(cx + 64, 70, 22, 38, cc('#d8c49a')); P([cx + 64, 70, cx + 75, 44, cx + 86, 70], cc('#c4ae82'));
      R(cx - 40, 74, 80, 34, cc('#e2cf9e')); for (var i = 0; i < 9; i++) R(cx - 37 + i * 9, 78, 3, 26, cc('#f4e6c2'));
      R(cx - 34, 66, 68, 8, cc('#d4bf8e'));
      g.fillStyle = cc('#8d9a8e'); g.beginPath(); g.arc(cx, 66, 30, Math.PI, 0); g.fill(); R(cx - 4, 30, 8, 8, cc('#d4bf8e')); P([cx - 5, 30, cx, 22, cx + 5, 30], cc('#8d9a8e'));
    },
    towerbridge: function (cx) {
      water(100, 8);
      [-44, 44].forEach(function (d) { var x = cx + d; R(x - 11, 42, 22, 58, cc('#cbbf9e')); P([x - 13, 42, x, 26, x + 13, 42], cc('#4a5a6e')); R(x - 4, 56, 8, 14, cc('#6e6a5a')); R(x - 12, 26, 2, 16, cc('#4a5a6e')); R(x + 10, 26, 2, 16, cc('#4a5a6e')); });
      R(cx - 33, 48, 66, 6, cc('#6a8db0')); R(cx - 33, 49, 66, 2, cc('#9fc0de'));
      var open = Math.max(0, Math.sin(NOW / 2500)) * 0.35;
      g.save(); g.translate(cx - 33, 88); g.rotate(-open); R(0, 0, 33, 5, cc('#6a8db0')); g.restore();
      g.save(); g.translate(cx + 33, 88); g.rotate(open); R(-33, 0, 33, 5, cc('#6a8db0')); g.restore();
      R(cx - 130, 88, 86, 5, cc('#6a8db0')); R(cx + 44, 88, 90, 5, cc('#6a8db0'));
      g.strokeStyle = cc('#4a6f94'); g.lineWidth = 1.5; g.beginPath(); g.moveTo(cx - 120, 88); g.quadraticCurveTo(cx - 80, 50, cx - 55, 46); g.stroke(); g.beginPath(); g.moveTo(cx + 120, 88); g.quadraticCurveTo(cx + 80, 50, cx + 55, 46); g.stroke();
    },
    canal: function (cx) {
      R(cx - 90, 56, 180, 46, cc('#9a4b34')); R(cx - 90, 54, 180, 3, cc('#7a3a28'));
      for (var i = 0; i < 9; i++) { g.fillStyle = DIM < 1 && i % 2 ? '#ffd77a' : cc('#3a2a2a'); g.beginPath(); g.arc(cx - 80 + i * 20, 72, 5, Math.PI, 0); g.fill(); R(cx - 85 + i * 20, 72, 10, 8, g.fillStyle); }
      water(100, 8); boat(((NOW * 0.012) % (W + 60)) - 40, 99, '#2f6b3f');
    },
    tudor: function (cx, walls) {
      [-70, -24, 22].forEach(function (dx, i) {
        var x = cx + dx; R(x, 66, 42, 42, cc('#f3ede0')); R(x - 3, 66, 48, 3, cc('#2a2220')); P([x - 4, 66, x + 21, 46, x + 46, 66], cc('#6a4a3a'));
        for (var k = 0; k < 6; k++) R(x + k * 8, 66, 2, 42, cc('#2a2220')); R(x, 86, 42, 2, cc('#2a2220'));
        L(x, 70, x + 16, 86, cc('#2a2220'), 1.5); L(x + 42, 70, x + 26, 86, cc('#2a2220'), 1.5);
        R(x + 10, 92, 8, 7, DIM < 1 ? '#ffd77a' : cc('#4a5a6a')); R(x + 26, 92, 8, 7, cc('#4a5a6a'));
      });
      if (walls) { R(cx + 70, 72, 44, 36, cc('#b0604a')); for (var j = 0; j < 6; j++) R(cx + 70 + j * 8, 68, 5, 4, cc('#b0604a')); C(cx + 92, 62, 7, '#fffdf6'); R(cx + 91, 57, 1, 5, '#222'); R(cx + 92, 62, 4, 1, '#222'); R(cx + 86, 66, 12, 6, cc('#1b3a6a')); }
    },
    aqueduct: function (cx) {
      water(100, 8);
      R(cx - 140, 50, 280, 6, cc('#8f8070')); R(cx - 140, 48, 280, 2, cc('#5a6a7a'));
      for (var i = -6; i <= 6; i++) { var x = cx + i * 22; R(x - 3, 56, 7, 44, cc('#9c8b78')); }
      for (var j = -6; j < 6; j++) { g.fillStyle = cc('#8f8070'); g.beginPath(); g.moveTo(cx + j * 22 + 4, 56); g.quadraticCurveTo(cx + j * 22 + 11, 64, cx + j * 22 + 19, 56); g.lineTo(cx + j * 22 + 19, 56); g.fill(); }
      boat(((NOW * 0.01) % (W + 60)) - 40, 43, '#7a2a3a');
    },
    dock: function (cx) {
      water(100, 8);
      R(cx - 40, 46, 80, 54, cc('#c7c2b4')); windows(cx - 34, 52, 12, 6, 6, 8, cc('#4a5a6a'));
      [-30, 30].forEach(function (d) { var x = cx + d; R(x - 8, 28, 16, 18, cc('#bdb7a8')); C(x, 34, 4, '#fffdf6'); R(x - 1, 31, 1, 3, '#222'); g.fillStyle = cc('#8d9a8e'); g.beginPath(); g.arc(x, 28, 8, Math.PI, 0); g.fill(); R(x - 2, 14, 4, 6, cc('#4f8a6a')); R(x + 1, 12, 3, 2, cc('#4f8a6a')); });
      R(cx + 60, 70, 46, 30, cc('#8f3f2f')); R(cx - 108, 74, 46, 26, cc('#8f3f2f'));
    },
    mill: function (cx) {
      R(cx - 70, 54, 110, 54, cc('#94422e')); windows(cx - 64, 60, 14, 5, 7.5, 9, cc('#38302a'));
      R(cx + 54, 22, 10, 86, cc('#7e3a28')); R(cx + 52, 20, 14, 4, cc('#5e2a1c')); puff(cx + 60, 18, NOW, 4, '#cfcfcf');
      R(cx - 110, 82, 36, 26, cc('#a65a40')); P([cx - 112, 82, cx - 92, 74, cx - 72, 82], cc('#5a4a4a'));
      g.fillStyle = '#e8d24a'; g.fillRect(cx - 30, 92, 4, 4); g.fillRect(cx - 24, 92, 4, 4);
    },
    glasshouse: function (cx) {
      g.fillStyle = cc('#bfe0e8cc'); g.beginPath(); g.moveTo(cx - 90, GY); g.quadraticCurveTo(cx - 90, 40, cx, 36); g.quadraticCurveTo(cx + 90, 40, cx + 90, GY); g.fill();
      for (var i = -4; i <= 4; i++) { g.strokeStyle = cc('#e8e2d0'); g.lineWidth = 1.5; g.beginPath(); g.moveTo(cx + i * 20, GY); g.quadraticCurveTo(cx + i * 20, 40 + Math.abs(i) * 4, cx + i * 20, 36 + Math.abs(i) * 6); g.stroke(); }
      for (var j = 0; j < 6; j++) { C(cx - 60 + j * 24, 92, 9, cc('#3f8a4a')); R(cx - 61 + j * 24, 96, 2, 12, cc('#5a4030')); }
    },
    arcade: function (cx) {
      R(cx - 80, 54, 160, 54, cc('#c2a27a')); R(cx - 80, 50, 160, 6, cc('#9a7a54'));
      g.fillStyle = cc('#d8ecf2'); g.beginPath(); g.arc(cx, 76, 24, Math.PI, 0); g.fill(); R(cx - 24, 76, 48, 32, cc('#3a2e28')); for (var i = 0; i < 5; i++) L(cx, 76, cx + Math.cos(Math.PI + i * Math.PI / 4) * 24, 76 + Math.sin(Math.PI + i * Math.PI / 4) * 24, cc('#2a4a3a'), 1);
      windows(cx - 74, 60, 4, 3, 10, 14, cc('#4a5a6a')); windows(cx + 36, 60, 4, 3, 10, 14, cc('#4a5a6a'));
      R(cx - 30, 44, 60, 8, cc('#2a4a3a')); TX('ARCADE', cx, 48, '#e8c86a', 7);
      for (var k = 0; k < 4; k++) C(cx - 16 + k * 10, 90 + Math.sin(NOW / 300 + k) * 1, 2, '#ffd77a');
    },
    cathedral: function (cx, hill) {
      var b = GY;
      if (hill) { g.fillStyle = cc('#4f7a44'); g.beginPath(); g.moveTo(cx - 140, GY); g.quadraticCurveTo(cx, 60, cx + 140, GY); g.fill(); b = 84; water(102, 6); }
      R(cx - 60, b - 34, 120, 34, cc('#cfc4a8'));
      [-62, -38].forEach(function (d) { R(cx + d, b - 66, 18, 66, cc('#c4b898')); for (var i = 0; i < 4; i++) R(cx + d + i * 5, b - 70, 3, 4, cc('#c4b898')); R(cx + d + 6, b - 56, 6, 12, cc('#3a3a48')); });
      R(cx + 4, b - 62, 26, 28, cc('#c4b898')); for (var j = 0; j < 5; j++) R(cx + 4 + j * 5.5, b - 66, 3, 4, cc('#c4b898'));
      C(cx - 29, b - 26, 6, cc('#5a4a8a')); C(cx - 29, b - 26, 3, cc('#d0a040'));
      for (var k = 0; k < 6; k++) { R(cx + 36 + k * 4, b - 26, 2, 10, cc('#3a3a48')); }
      g.fillStyle = cc('#3a3230'); g.beginPath(); g.arc(cx - 29, b - 8, 5, Math.PI, 0); g.fill(); R(cx - 34, b - 8, 10, 8, cc('#3a3230'));
    },
    btower: function (cx) {
      water(96, 12);
      R(cx - 20, 90, 150, 4, cc('#c9c0b0')); for (var i = 0; i < 12; i++) R(cx - 16 + i * 12, 94, 2, 12, cc('#8a8070'));
      R(cx + 90, 80, 30, 10, cc('#e8e0d0')); P([cx + 88, 80, cx + 105, 72, cx + 122, 80], cc('#c9473a'));
      g.fillStyle = cc('#b5372e'); g.beginPath(); g.moveTo(cx - 70, GY); g.lineTo(cx - 52, 34); g.lineTo(cx - 44, 34); g.lineTo(cx - 26, GY); g.closePath(); g.fill();
      for (var y = 40; y < GY; y += 8) L(cx - 70 + (GY - y) * 0.24, y, cx - 26 - (GY - y) * 0.24, y, cc('#7e231c'), 1);
      R(cx - 56, 26, 16, 8, cc('#c9b892')); P([cx - 52, 26, cx - 48, 14, cx - 44, 26], cc('#c9b892')); R(cx - 48.5, 8, 1, 6, '#333');
      R(cx - 90, 92, 80, 16, cc('#a48c74'));
      if (DIM < 1) for (var k = 0; k < 10; k++) C(cx - 66 + k * 4.5, 40 + k * 6.5, 1, ['#ff5d73', '#ffd166', '#9be7ff'][k % 3]);
    },
    lake: function (cx, kind) {
      water(84, 24); P([cx - 140, 84, cx - 60, 52, cx + 10, 84], cc('#566e62')); P([cx - 10, 84, cx + 60, 46, cx + 150, 84], cc('#4d6a58'));
      var bx = ((NOW * 0.008) % (W + 40)) - 20;
      if (kind === 'ness') {
        for (var i = 0; i < 3; i++) { var hx = cx - 30 + i * 14 + Math.sin(NOW / 900) * 8; g.fillStyle = cc('#2f5a3a'); g.beginPath(); g.arc(hx, 96, 5 - (i === 0 ? 0 : 1), Math.PI, 0); g.fill(); }
        R(cx - 40 + Math.sin(NOW / 900) * 8, 86, 3, 10, cc('#2f5a3a')); R(cx - 43 + Math.sin(NOW / 900) * 8, 85, 6, 3, cc('#2f5a3a'));
        R(cx + 70, 62, 22, 22, cc('#8a8070')); R(cx + 74, 54, 8, 8, cc('#8a8070'));
      } else {
        R(bx, 94, 18, 3, cc('#fffdf6')); P([bx + 8, 94, bx + 8, 78, bx + 18, 92], cc('#fffdf6')); R(bx + 7, 78, 1, 16, '#444');
        R(cx + 70, 80, 30, 4, cc('#8a6a4a')); for (var j = 0; j < 4; j++) R(cx + 72 + j * 8, 84, 2, 8, cc('#6a4a3a'));
      }
    },
    arch: function (cx) {
      water(98, 10);
      g.strokeStyle = cc('#2f6b4a'); g.lineWidth = 4; g.beginPath(); g.moveTo(cx - 80, 96); g.quadraticCurveTo(cx, 10, cx + 80, 96); g.stroke();
      R(cx - 110, 74, 220, 4, cc('#3a3a3a'));
      for (var i = -60; i <= 60; i += 10) { var yy = 96 - (1 - Math.pow(i / 80, 2)) * 43; if (yy < 74) L(cx + i, yy, cx + i, 74, cc('#2f6b4a'), 1); }
      R(cx - 96, 74, 12, 34, cc('#a49d8e')); R(cx + 84, 74, 12, 34, cc('#a49d8e')); R(cx - 98, 52, 16, 22, cc('#a49d8e')); R(cx + 82, 52, 16, 22, cc('#a49d8e'));
    },
    kelvingrove: function (cx) {
      R(cx - 80, 62, 160, 46, cc('#b4573f')); windows(cx - 72, 70, 14, 3, 11, 11, cc('#3a2e2e'));
      [-26, 26].forEach(function (d) { R(cx + d - 7, 32, 14, 30, cc('#a64e38')); P([cx + d - 9, 32, cx + d, 14, cx + d + 9, 32], cc('#6a6e68')); });
      [-80, 72].forEach(function (d) { R(cx + d, 48, 8, 14, cc('#a64e38')); P([cx + d - 1, 48, cx + d + 4, 40, cx + d + 9, 48], cc('#6a6e68')); });
      R(cx - 8, 88, 16, 20, cc('#3a2e2e'));
    },
    viaduct: function (cx) {
      g.fillStyle = cc('#56664a'); g.beginPath(); g.moveTo(-10, GY); g.quadraticCurveTo(W / 2, 40, W + 10, GY); g.fill();
      for (var i = 0; i < 12; i++) { var x = cx - 120 + i * 22; R(x, 58, 6, 50, cc('#b8b0a2')); }
      R(cx - 124, 54, 260, 5, cc('#b8b0a2'));
      for (var j = 0; j < 11; j++) { g.fillStyle = cc('#b8b0a2'); g.beginPath(); g.moveTo(cx - 114 + j * 22, 59); g.quadraticCurveTo(cx - 106 + j * 22, 68, cx - 98 + j * 22, 59); g.fill(); }
      var tx = ((NOW * 0.03) % (W + 160)) - 120;
      R(tx, 44, 22, 10, '#7a1e22'); R(tx + 22, 40, 10, 14, '#2a2a2a'); R(tx + 25, 34, 4, 6, '#2a2a2a'); R(tx - 30, 44, 28, 10, '#7a1e22'); R(tx - 60, 44, 28, 10, '#7a1e22');
      for (var k = 0; k < 6; k++) C(tx - 54 + k * 14, 54, 2, '#222');
      puff(tx + 27, 32, NOW, 5, '#eeeeee');
    },
    storr: function (cx) {
      g.fillStyle = cc('#5f7048'); g.beginPath(); g.moveTo(cx - 140, GY); g.quadraticCurveTo(cx - 40, 60, cx + 60, 58); g.lineTo(cx + 140, 70); g.lineTo(cx + 140, GY); g.fill();
      P([cx - 6, 64, cx - 2, 26, cx + 3, 22, cx + 8, 30, cx + 12, 64], cc('#4a4a46')); P([cx + 18, 64, cx + 22, 46, cx + 27, 48, cx + 30, 64], cc('#4a4a46'));
      P([cx + 40, 60, cx + 54, 30, cx + 90, 26, cx + 110, 60], cc('#3f403c'));
      for (var i = 0; i < 4; i++) R(cx - 60 + i * 10, 90 - i * 6, 3, 1, cc('#d8c9a0'));
    }
  };
  var LMK = { bristol: ['suspension'], bath: ['classical'], cardiff: ['castle'], brecon: ['peak', 'flat'], cheltenham: ['terrace'], cotswolds: ['cottages'], swindon: ['roundabout'],
    oxford: ['dome'], london: ['towerbridge'], birmingham: ['canal'], shrewsbury: ['tudor'], llangollen: ['aqueduct'], eryri: ['peak', 'snow'], chester: ['tudor', 1],
    liverpool: ['dock'], manchester: ['mill'], peak: ['peak', 'ridge'], sheffield: ['glasshouse'], leeds: ['arcade'], yorkshire: ['cathedral'], blackpool: ['btower'],
    lakes: ['lake'], durham: ['cathedral', 1], newcastle: ['arch'], edinburgh: ['castle', 1], glasgow: ['kelvingrove'], lochlomond: ['lake'], glencoe: ['peak', 'three'],
    fortwilliam: ['viaduct'], inverness: ['lake', 'ness'], skye: ['storr'] };

  // a town: sky, hills, its landmark, road
  function town(k, t, h, opt) {
    opt = opt || {};
    sky(h == null ? S.hour : h, t, 0);
    var n = N[k]; hills(n.r, k.length * 1.3, 0, true);
    var lm = LMK[k]; if (lm) LM[lm[0]](opt.cx || 222, lm[1]);
    verge(n.r, 0, true); road(0, false);
    R(0, RY, W, 3, cc('#8a8d95'));
  }
  function stopScene(t) { town(S.node, t); drawJazz(CARX, RY - 12, { bob: 0 }); rainFx(t); }
  function driveScene(t) {
    var r = N[curLeg ? curLeg.to : S.node].r, seed = (curLeg ? curLeg.to : S.node).length * 1.3;
    sky(S.hour, t, scroll); hills(r, seed, scroll); verge(r, scroll); road(scroll);
    drawJazz(Math.round(W * 0.36), RY - 12); rainFx(t);
  }

  // ---- vehicles for museums
  function vehicle(k, x, y, s) {
    g.save(); g.translate(x, y); g.scale(s, s);
    if (k === 'concorde') {
      P([-80, 0, 60, -4, 78, 0, 70, 4, -70, 5], '#f6f6f2'); P([60, -4, 84, 3, 78, 4, 70, 4], '#e8e8e2'); P([-40, 4, 20, 4, -66, 14, -72, 10], '#d9dcdf');
      P([-78, 0, -70, -26, -62, -26, -56, 0], '#e8e8e2'); R(-74, -24, 10, 2, '#2a4b8d'); R(-40, -1, 90, 1.5, '#2a4b8d'); R(-30, -3, 70, 1, '#c8323a');
      for (var i = 0; i < 14; i++) R(-50 + i * 7, -2, 3, 1.5, '#4a5a6a');
      R(-38, 6, 2, 10, '#555'); R(30, 4, 2, 12, '#555'); C(-37, 17, 2.5, '#222'); C(31, 17, 2.5, '#222');
    } else if (k === 'gaydon') {
      R(-40, -14, 80, 20, '#6b7c4a'); R(-38, -30, 34, 16, '#6b7c4a'); R(-34, -27, 12, 10, '#9fb8c8'); R(-20, -27, 12, 10, '#9fb8c8');
      R(10, -22, 24, 8, '#6b7c4a'); C(22, -24, 7, '#2a2a2a'); C(22, -24, 3, '#888'); R(36, -10, 6, 10, '#a0a0a0'); C(40, -7, 3, '#fff7d0');
      C(-24, 8, 10, '#222'); C(24, 8, 10, '#222'); C(-24, 8, 4, '#888'); C(24, 8, 4, '#888');
    } else if (k === 'mallard') {
      R(-80, -18, 40, 22, '#2b4f8f'); R(-80, -20, 40, 3, '#1f3a6a');
      g.fillStyle = '#2b4f8f'; g.beginPath(); g.moveTo(-36, 4); g.lineTo(-36, -28); g.lineTo(30, -28); g.quadraticCurveTo(70, -26, 78, 4); g.closePath(); g.fill();
      R(-36, -6, 112, 2, '#c8323a'); R(-34, -26, 14, 10, '#2c3d4e'); R(-10, -6, 80, 10, '#1b1c21');
      [-20, 4, 28].forEach(function (wx) { C(wx, 6, 10, '#7a1e22'); C(wx, 6, 3, '#ccc'); }); C(56, 10, 6, '#7a1e22');
      [-72, -48].forEach(function (wx) { C(wx, 8, 6, '#1b1c21'); });
      R(-30, -20, 36, 3, '#c9b04a'); TX('4468', 50, -14, '#c9b04a', 8);
    } else if (k === 'lakeland') {
      R(-80, 10, 160, 8, '#5b8fc0');
      g.fillStyle = '#1f5fbf'; g.beginPath(); g.moveTo(-70, 6); g.lineTo(50, 0); g.quadraticCurveTo(80, 0, 84, 8); g.lineTo(-70, 10); g.closePath(); g.fill();
      P([-64, 6, -56, -20, -48, 6], '#1f5fbf'); R(-30, -4, 34, 6, '#1f5fbf'); C(0, -2, 5, '#2c3d4e'); R(-74, 6, 22, 6, '#1f5fbf'); R(40, 6, 22, 6, '#1f5fbf');
      R(-40, 2, 70, 1, '#e8c84a'); TX('K7', -20, 3, '#fff', 7);
      for (var j = 0; j < 6; j++) R(-80 - j * 6, 10 + (j % 2), 4, 1, '#fff');
    } else if (k === 'routemaster') {
      g.fillStyle = '#c62828'; g.beginPath(); g.moveTo(-60, 12); g.lineTo(-60, -40); g.quadraticCurveTo(-60, -46, -52, -46); g.lineTo(54, -46); g.quadraticCurveTo(62, -46, 62, -38); g.lineTo(62, 12); g.closePath(); g.fill();
      for (var w = 0; w < 6; w++) { R(-52 + w * 18, -40, 14, 12, '#2c3d4e'); R(-52 + w * 18, -18, 14, 12, '#2c3d4e'); }
      R(-60, -24, 122, 3, '#f0e6c8'); R(-60, -4, 122, 2, '#f0e6c8'); R(48, -18, 14, 30, '#9e1f1f'); TX('LONDON TRANSPORT', 0, 4, '#f0e6c8', 6);
      C(-38, 12, 7, '#222'); C(40, 12, 7, '#222'); C(-38, 12, 3, '#888'); C(40, 12, 3, '#888'); R(-60, -48, 30, 4, '#1b1c21'); TX('159', -45, -46, '#fff', 5);
    }
    g.restore();
  }

  // ---- foods
  function food(k, x, y, left) {
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(x, y, 34, 9, 0, 0, 7); g.fill(); g.fillStyle = '#e4e4e4'; g.beginPath(); g.ellipse(x, y, 26, 6, 0, 0, 7); g.fill();
    var n = Math.ceil(left * 6);
    if (k === 'chips') { R(x - 22, y - 6, 18, 7, '#e8a33a'); R(x - 20, y - 5, 14, 2, '#f4c56a'); for (var i = 0; i < n * 2; i++) R(x + (i % 4) * 4, y - 6 + Math.floor(i / 4) * 2, 2, 6, '#f6d24a'); }
    else if (k === 'pie') { if (left > 0.3) { g.fillStyle = '#b87a3a'; g.beginPath(); g.arc(x - 8, y - 1, 12 * left, Math.PI, 0); g.fill(); } C(x + 14, y - 2, 6 * left + 2, '#f4ecd0'); R(x - 2, y + 1, 26, 2, '#6a3a1a'); }
    else if (k === 'curry') { g.fillStyle = '#f0f0f0'; g.beginPath(); g.ellipse(x + 10, y - 2, 12 * left + 2, 4, 0, 0, 7); g.fill(); g.fillStyle = '#d0702a'; g.beginPath(); g.ellipse(x - 10, y - 2, 13 * left + 2, 5, 0, 0, 7); g.fill(); R(x - 14, y - 4, 2, 2, '#4a8a3a'); }
    else if (k === 'haggis') { C(x - 10, y - 3, 7 * left + 2, '#5a3a2a'); C(x + 4, y - 2, 5 * left + 1, '#e88a2a'); C(x + 16, y - 2, 5 * left + 1, '#f4ecd0'); }
    else if (k === 'cakes') { for (var j = 0; j < n; j++) { g.fillStyle = '#d8a05a'; g.beginPath(); g.ellipse(x - 18 + (j % 3) * 14, y - 3 - Math.floor(j / 3) * 4, 6, 3, 0, 0, 7); g.fill(); R(x - 20 + (j % 3) * 14, y - 4 - Math.floor(j / 3) * 4, 1, 1, '#4a2a1a'); } }
    else if (k === 'breakfast') { if (n > 4) { C(x - 14, y - 2, 5, '#fff'); C(x - 14, y - 2, 2.5, '#f4b81a'); } if (n > 3) R(x - 6, y - 4, 12, 3, '#c0503a'); if (n > 2) R(x + 8, y - 4, 12, 3, '#8a4a2a'); if (n > 1) C(x + 4, y + 2, 4, '#d0602a'); if (n > 0) C(x + 18, y + 1, 4, '#c8323a'); }
    else { if (n > 3) P([x - 20, y - 2, x - 4, y - 2, x - 12, y - 12], '#e8d8b0'); if (n > 1) R(x + 2, y - 10, 10, 10, '#e84a6a'); if (n > 0) { R(x + 16, y - 16, 6, 16, '#6ac0e8'); R(x + 17, y - 18, 4, 2, '#fff'); } }
  }
  function foodKey() { return S.node === 'cardiff' || S.node === 'brecon' ? 'cakes' : N[S.node].r === 'high' ? 'haggis' : N[S.node].r === 'coast' ? 'chips' : pick(['meal', 'pie', 'curry', 'breakfast']); }

  // ---- interiors
  function room(wall, floor) { R(0, 0, W, H, cc(wall)); R(0, 112, W, 38, cc(floor)); R(0, 110, W, 2, cc('#00000033')); }
  function winView(x, y, w, h, hr) { var sk = skyCols(((hr % 24) + 24) % 24); var grd = g.createLinearGradient(0, y, 0, y + h); grd.addColorStop(0, sk[1]); grd.addColorStop(1, sk[0]); g.fillStyle = grd; g.fillRect(x, y, w, h); R(x + w / 2 - 1, y, 2, h, '#e8e0d0'); R(x, y + h / 2 - 1, w, 2, '#e8e0d0'); g.strokeStyle = '#e8e0d0'; g.lineWidth = 3; g.strokeRect(x, y, w, h); }

  // ---- event props
  function sheep(x, y, t, i) { var b = Math.sin(t / 150 + i) > 0 ? 1 : 0; g.fillStyle = cc('#f4f1ea'); g.beginPath(); g.ellipse(x, y - 6, 8, 5, 0, 0, 7); g.fill(); R(x + 6, y - 9 + b, 5, 5, '#222'); R(x - 5, y - 2, 2, 3, '#222'); R(x + 3, y - 2, 2, 3, '#222'); }
  function cone(x, y) { P([x - 4, y, x, y - 11, x + 4, y], '#ff7a1a'); R(x - 2, y - 6, 4, 2, '#fff'); R(x - 5, y - 1, 10, 2, '#ff7a1a'); }
  function tractor(x, y) { R(x, y - 18, 34, 12, '#3f8a3a'); R(x + 18, y - 32, 14, 16, '#3f8a3a'); R(x + 20, y - 30, 10, 8, '#9fc8d8'); C(x + 26, y - 4, 10, '#222'); C(x + 26, y - 4, 4, '#e8c84a'); C(x + 4, y - 2, 6, '#222'); C(x + 4, y - 2, 2.5, '#e8c84a'); R(x + 8, y - 26, 3, 8, '#555'); puff(x + 10, y - 28, NOW, 3, '#888'); }
  function board(x, y, w, h, bg, lines, fg) { R(x + w / 2 - 1, y + h, 2, RY - y - h, '#888'); R(x, y, w, h, bg); g.strokeStyle = '#fff'; g.lineWidth = 1; g.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3); lines.forEach(function (s, i) { TX(s, x + w / 2, y + 8 + i * 10, fg || '#fff', 8); }); }

  // ---- every animation: f(p 0..1, t ms, data)
  var DRAW = {
    start: function (p, t) { stopScene(t); puff(CARX - 2, RY + 6, t, 4, '#bbb'); if (Math.floor(p * 6) % 2) drawJazz(CARX, RY - 12, { bob: p < 0.4 ? Math.sin(t / 30) * 0.6 : 0, lights: true }); banner(T('Brrrm!', '轰——'), p, '#c8323a'); },
    arrive: function (p, t, d) {
      town(d.to, t);
      var q = easeO(seg(p, 0, 0.45)), x = lerp(-80, CARX, q), drops = d.drop || [];
      var inCar = S.pax.concat(drops.filter(function (k, i) { return p < 0.5 + i * 0.12; }));
      drawJazz(x, RY - 12, { pax: inCar, bob: q < 1 ? Math.sin(t / 90) * 0.6 : 0, spin: x / 4, door: drops.length && p > 0.48 && p < 0.5 + drops.length * 0.12 + 0.05 });
      drops.forEach(function (k, i) { var s = seg(p, 0.5 + i * 0.12, 1); if (s <= 0) return; person(CARX + 42 + s * 140 + i * 14, RY + 14, { col: PAX[k].col, hair: PAX[k].hair, dog: PAX[k].dog, walk: t / 90, arm: s > 0.3 ? 'wave' : null }); });
      if (q >= 1 && !drops.length) puff(CARX - 2, RY + 6, t, 2, '#ccc');
      banner(T('Welcome to ', '欢迎来到') + B(N[d.to]), seg(p, 0.25, 1));
      rainFx(t);
    },
    sight: function (p, t, d) {
      town(S.node, t); drawJazz(CARX, RY - 12, { bob: 0, noDriver: true });
      var walk = seg(p, 0, 0.3), jx = lerp(CARX + 40, CARX + 92, walk);
      person(jx, RY + 14, { walk: walk < 1 ? t / 90 : null, arm: walk >= 1 ? 'up' : null });
      if (walk >= 1) R(jx + 3, RY - 5, 6, 4, '#222');
      var fl = seg(p, 0.32, 0.42); if (fl > 0 && fl < 1) { g.globalAlpha = 1 - fl; R(0, 0, W, H, '#fff'); g.globalAlpha = 1; }
      var c = easeO(seg(p, 0.42, 0.75));
      if (c > 0) {
        var im = img('assets/img/showcase/postcards/' + S.node + '.webp'), w = 150 * c, h = 94 * c;
        g.save(); g.translate(W / 2, lerp(H + 60, 66, c)); g.rotate(lerp(0.5, -0.05, c));
        R(-w / 2 - 4, -h / 2 - 4, w + 8, h + 8, '#fffdf6'); R(-w / 2 - 4, h / 2 + 4, w + 8, 2, '#0003');
        if (im.complete && im.naturalWidth) g.drawImage(im, -w / 2, -h / 2, w, h); else R(-w / 2, -h / 2, w, h, '#9fb8cf');
        g.restore();
      }
      rainFx(t);
    },
    museum: function (p, t, d) {
      room('#2a2733', '#4a4452');
      var on = seg(p, 0.05, 0.3);
      for (var i = 0; i < 3; i++) { g.globalAlpha = 0.22 * on; P([60 + i * 100, 0, 30 + i * 100, 112, 100 + i * 100, 112], '#fff3c4'); g.globalAlpha = 1; R(58 + i * 100, 0, 6, 4, '#888'); }
      g.globalAlpha = 0.35 + on * 0.65; vehicle(d.m, W / 2, 92, d.m === 'routemaster' ? 0.95 : 1.05); g.globalAlpha = 1;
      R(W / 2 - 70, 112, 140, 4, '#6a6070');
      var walk = seg(p, 0.15, 0.55); person(lerp(-10, 52, walk), 142, { s: 2.6, walk: walk < 1 ? t / 90 : null, arm: walk >= 1 ? 'fwd' : null });
      if (d.ted) person(lerp(-30, 26, walk), 142, { s: 2.6, col: PAX.ted.col, hair: PAX.ted.hair, walk: walk < 1 ? t / 90 : null, arm: walk >= 1 ? 'wave' : null });
      var st = seg(p, 0.65, 0.8);
      if (st > 0) { g.save(); g.translate(W - 58, 34); g.rotate(-0.25); g.scale(lerp(2.4, 1, st), lerp(2.4, 1, st)); g.globalAlpha = st; g.strokeStyle = '#ff5d73'; g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, 20, 0, 7); g.stroke(); g.lineWidth = 1; g.beginPath(); g.arc(0, 0, 16, 0, 7); g.stroke(); TX('★', 0, -7, '#ff5d73', 9); TX(T('VISITED', '已参观'), 0, 5, '#ff5d73', 7); g.restore(); g.globalAlpha = 1; }
    },
    fuel: function (p, t, d) {
      sky(S.hour, t, 0); hills(N[S.node].r, 3, 0, true); verge(N[S.node].r, 0, true); road(0, false);
      R(20, 30, 220, 10, '#d8323a'); R(20, 40, 220, 3, '#fff'); R(36, 43, 6, 74, '#bbb'); R(220, 43, 6, 74, '#bbb'); TX('FUEL', 130, 35, '#fff', 8);
      R(150, 72, 28, 45, '#e8e8e8'); R(150, 72, 28, 6, '#d8323a'); R(154, 82, 20, 12, '#1b1c21');
      var l = d.l * easeO(seg(p, 0.15, 0.9)), c = d.cost * easeO(seg(p, 0.15, 0.9));
      TX(l.toFixed(1) + 'L', 164, 86, '#7dffb0', 6); TX('£' + c.toFixed(2), 164, 91, '#ffd166', 5);
      drawJazz(76, RY - 12, { bob: 0 });
      g.strokeStyle = '#222'; g.lineWidth = 2; g.beginPath(); g.moveTo(152, 98); g.quadraticCurveTo(120, 128, 82, 106); g.stroke(); R(78, 104, 6, 3, '#333');
      C(270, 60, 22, '#fffdf6'); g.strokeStyle = '#1b1c21'; g.lineWidth = 2; g.beginPath(); g.arc(270, 60, 22, Math.PI * 0.85, Math.PI * 2.15); g.stroke();
      var fr = (S.fuel - d.l + l) / 40, a = Math.PI * 0.85 + fr * Math.PI * 1.3; L(270, 60, 270 + Math.cos(a) * 18, 60 + Math.sin(a) * 18, '#d8323a', 2); TX('E', 255, 70, '#1b1c21', 7); TX('F', 285, 70, '#1b1c21', 7); TX('⛽', 270, 72, '#1b1c21', 8);
      if (p > 0.15 && p < 0.9) for (var i = 0; i < 3; i++) C(lerp(150, 84, ((t / 400 + i / 3) % 1)), 110 + Math.sin(i + t / 200) * 2, 1.5, '#ffd166');
    },
    eat: function (p, t, d) {
      room('#e8d8b8', '#8a5a3a'); winView(30, 18, 70, 50, S.hour); R(200, 20, 80, 40, '#c9473a'); TX(d.kind === 'chips' ? 'CHIPPY' : d.kind === 'curry' ? 'CURRY HOUSE' : d.kind === 'haggis' ? 'THE BOTHY' : 'CAFÉ', 240, 40, '#fffdf6', 9);
      person(236, 128, { s: 3, arm: 'fwd', dir: -1 }); if (d.priya) person(84, 128, { s: 3, col: PAX.priya.col, hair: PAX.priya.hair, arm: 'wave' });
      R(60, 100, 200, 8, '#6a3a1a'); R(70, 108, 6, 30, '#5a3010'); R(244, 108, 6, 30, '#5a3010');
      var left = 1 - seg(p, 0.2, 0.9);
      food(d.kind, 160, 96, left);
      if (left > 0.1) for (var i = 0; i < 3; i++) { var ph = (t / 900 + i / 3) % 1; g.globalAlpha = 0.6 * (1 - ph); R(148 + i * 10 + Math.sin(ph * 8) * 2, 84 - ph * 20, 1, 4, '#fff'); g.globalAlpha = 1; }
      var fork = Math.abs(Math.sin(t / 220)); if (left > 0) { L(196, 70 + fork * 20, 176, 96 - (1 - fork) * 10, '#9aa', 2); }
      if (p > 0.92) TXo(T('Mmm!', '好吃！'), 236, 62, '#ffd166', 12);
    },
    job: function (p, t, d) {
      var a = d.a;
      if (a === 'pub') {
        room('#3a2620', '#5a3a2a'); person(262, 100, { s: 3, arm: 'fwd', dir: -1 }); R(0, 80, W, 34, '#6a3a20'); R(0, 78, W, 4, '#8a5a30'); for (var i = 0; i < 4; i++) { R(100 + i * 30, 52, 6, 26, '#c9b04a'); R(98 + i * 30, 48, 10, 6, ['#c8323a', '#2a6a3a', '#1b1c21', '#c87a1a'][i]); }
        for (var j = 0; j < 3; j++) { var f = seg(p, j * 0.25, j * 0.25 + 0.3); R(70 + j * 70, 58, 16, 22, '#ffffff33'); R(70 + j * 70, 80 - 22 * f, 16, 22 * f, '#d88a1a'); if (f > 0.8) R(70 + j * 70, 56, 16, 4, '#fff'); }
      } else if (a === 'wash') {
        town(S.node, t); var sx = CARX + 10 + Math.abs(Math.sin(t / 300)) * 40;
        drawJazz(CARX, RY - 12, { bob: 0, noDriver: true }); for (var b2 = 0; b2 < 10; b2++) { var ph = (t / 1200 + b2 / 10) % 1; g.globalAlpha = 1 - ph; C(CARX + 6 + b2 * 6, RY - 4 - ph * 20, 2 + (b2 % 3), '#ffffff'); g.globalAlpha = 1; }
        R(sx, RY - 4, 8, 5, '#f4d03a'); person(sx + 4, RY + 18, { arm: 'up' }); for (var w = 0; w < 6; w++) R(CARX + 10 + w * 9, RY + 10 + ((t / 8 + w * 7) % 12), 1, 3, '#9fd4ff');
        R(260, 74, 50, 20, '#2a7ad0'); TX('CAR WASH', 285, 84, '#fff', 7);
      } else if (a === 'cafe') {
        room('#efe4d0', '#9a6a4a'); person(206, 104, { s: 3, arm: 'fwd', dir: -1 }); R(0, 84, W, 28, '#7a4a2a'); R(110, 40, 60, 44, '#c8ccd0'); R(116, 48, 48, 10, '#1b1c21'); TX('ESPRESSO', 140, 53, '#7dffb0', 6);
        R(134, 60, 12, 6, '#555'); var pour = seg(p, 0.1, 0.8); if (pour > 0 && pour < 1) R(139, 66, 2, 10, '#5a3010'); R(132, 76, 16, 8, '#fff'); R(146, 78, 4, 4, '#fff'); R(133, 76 + 8 * (1 - pour), 14, 8 * pour, '#7a4a20');
        for (var s = 0; s < 3; s++) { var q = (t / 900 + s / 3) % 1; g.globalAlpha = 0.6 * (1 - q); R(136 + s * 4 + Math.sin(q * 8) * 2, 70 - q * 16, 1, 4, '#fff'); g.globalAlpha = 1; }
        R(24, 20, 60, 40, '#2a2a2a'); TX(T('flat white £3.40', '馥芮白 £3.40'), 54, 32, '#fff', 6); TX(T('scone £2.80', '司康 £2.80'), 54, 44, '#fff', 6);
      } else if (a === 'leaflet') {
        town(S.node, t); drawJazz(CARX, RY - 12, { bob: 0, noDriver: true });
        for (var dd = 0; dd < 4; dd++) { R(150 + dd * 40, 86, 14, 22, '#5a3a2a'); R(154 + dd * 40, 96, 6, 2, '#c9b04a'); }
        var jx = lerp(140, 300, (p * 1.2) % 1); person(jx, RY + 14, { walk: t / 90, arm: 'fwd' });
        for (var k = 0; k < 4; k++) { var lp = seg(p, k * 0.2, k * 0.2 + 0.2); if (lp > 0 && lp < 1) { g.save(); g.translate(lerp(jx, 157 + k * 40, lp), RY - 4 - Math.sin(lp * Math.PI) * 14); g.rotate(lp * 8); R(-3, -2, 6, 4, '#fff'); g.restore(); } }
      } else if (a === 'farm') {
        room('#c9a670', '#8a6a3a'); R(0, 0, W, 40, '#9a7a4a'); for (var r = 0; r < 4; r++) for (var c2 = 0; c2 < 3; c2++) { var on = seg(p, (r * 3 + c2) / 12, (r * 3 + c2 + 1) / 12); if (!on) continue; var cx = 40 + r * 40, cy = 104 - c2 * 16; R(cx, cy, 34, 14, '#a8763a'); R(cx, cy + 6, 34, 1, '#6a4a20'); for (var f2 = 0; f2 < 5; f2++) C(cx + 5 + f2 * 6, cy + 2, 3, ['#d8323a', '#f4a01a', '#3f8a3a', '#d8323a'][r]); }
        person(250 + Math.sin(t / 400) * 20, 142, { s: 2.8, walk: t / 90, arm: 'fwd' }); R(220, 16, 80, 20, '#3f6a2a'); TX(T('FARM SHOP', '农场小店'), 260, 26, '#fff', 8);
      } else {
        room('#2a2f3a', '#3a3f4a'); R(90, 30, 140, 80, '#1b1c21'); R(96, 36, 128, 68, '#0f1a14');
        for (var ln = 0; ln < 8; ln++) { var lw = 20 + ((ln * 37 + Math.floor(t / 300)) % 80); R(102, 40 + ln * 8, lw * Math.min(1, p * 3), 3, ['#7dffb0', '#9be7ff', '#ffd166'][ln % 3]); }
        R(80, 110, 160, 6, '#8a8f9a'); R(110, 90, 100 * p, 6, '#7dffb0'); g.strokeStyle = '#7dffb0'; g.strokeRect(110, 90, 100, 6);
        if (p > 0.9) TXo('✓ ' + T('fixed!', '修好了！'), 160, 70, '#7dffb0', 14);
        person(50, 144, { s: 2.8, arm: 'fwd' }); person(274, 144, { s: 2.8, col: '#7a5ad0', hair: '#c99a4a', dir: -1, arm: p > 0.9 ? 'wave' : null });
      }
      clockFx(W - 18, 16, p, 3); coins(W / 2, 128, p, d.pay);
    },
    busk: function (p, t, d) {
      town(S.node, t); drawJazz(CARX - 40, RY - 12, { bob: 0, noDriver: true, pax: S.pax.filter(function (k) { return k !== 'callum'; }) });
      person(150, RY + 16, { arm: 'up' }); person(176, RY + 16, { col: PAX.callum.col, hair: PAX.callum.hair, arm: 'fwd' });
      R(180, RY - 2, 8, 3, '#6a3a1a'); L(178 + Math.sin(t / 80) * 4, RY - 6, 190 + Math.sin(t / 80) * 4, RY + 2, '#ddd', 1);
      notes(170, RY - 8, t, 5);
      g.fillStyle = '#3a2a2a'; g.beginPath(); g.ellipse(164, RY + 22, 7, 3, 0, 0, 7); g.fill();
      for (var c = 0; c < 4; c++) { var s = seg(p, c * 0.15, c * 0.15 + 0.3); if (s > 0) person(220 + c * 18, RY + 16 + (c % 2) * 6, { col: ['#5a8ad0', '#d05a8a', '#8ad05a', '#d0a05a'][c], hair: ['#222', '#c99a4a', '#6a3a1a', '#222'][c], arm: Math.sin(t / 200 + c) > 0.5 ? 'wave' : null }); }
      coins(164, RY + 20, p, d.pay); clockFx(W - 18, 16, p, 1);
    },
    fix: function (p, t) {
      room('#5a5f68', '#3a3d44'); for (var i = 0; i < 8; i++) R(20 + i * 12, 30, 4, 14 + (i % 3) * 4, '#9aa2ac'); R(14, 26, 104, 2, '#7a8088');
      R(220, 20, 80, 22, '#e8c84a'); TX('GARAGE', 260, 31, '#1b1c21', 9);
      var lift = Math.sin(seg(p, 0, 1) * Math.PI) * 22;
      R(120, 112 - lift, 80, 3, '#c8323a'); R(128, 112 - lift, 4, lift, '#888'); R(188, 112 - lift, 4, lift, '#888');
      drawJazz(128, 112 - lift - 28, { bob: 0, noDriver: true, spin: t / 40 });
      if (lift > 10) { person(160, 140, { col: '#2a4a8a', hair: '#333', arm: 'up' }); g.save(); g.translate(165, 112 - lift + 4); g.rotate(t / 150); R(-5, -1, 10, 2, '#ccc'); g.restore(); for (var s = 0; s < 5; s++) { var q = (t / 300 + s / 5) % 1; R(165 + Math.cos(s * 2) * q * 18, 112 - lift + 6 + q * 14, 1, 1, '#ffd166'); } }
      var bar2 = seg(p, 0.2, 0.9); R(20, 60, 60, 8, '#1b1c21'); R(21, 61, 58 * lerp(S.car === 100 ? 0.4 : S.car / 100, 1, bar2), 6, '#7dffb0'); TX('🔧', 12, 64, '#fff', 8);
      if (p > 0.92) TXo('✨', 160, 70, '#fff', 14);
      clockFx(W - 18, 60, p, 1.5);
    },
    pickup: function (p, t, d) {
      town(S.node, t);
      var k = d.k, w = seg(p, 0, 0.7), x = lerp(300, CARX + 42, w), inside = p > 0.78;
      drawJazz(CARX, RY - 12, { bob: 0, pax: inside ? S.pax : S.pax.filter(function (q) { return q !== k; }), door: p > 0.6 && p < 0.85 });
      if (!inside) person(x, RY + 14, { col: PAX[k].col, hair: PAX[k].hair, dog: PAX[k].dog, walk: w < 1 ? t / 90 : null, dir: -1, arm: w < 0.3 ? 'up' : null });
      if (!inside && !PAX[k].dog && w < 1) { R(x + 4, RY - 10, 8, 10, '#6a4a3a'); }
      if (p > 0.82) TXo('👋', CARX + 30, RY - 24 - seg(p, 0.82, 1) * 8, '#fff', 12);
      rainFx(t);
    },
    sleep: function (p, t, d) {
      var h0 = d.h0 < 8 ? d.h0 + 24 : d.h0, h = lerp(h0, 32.5, p);
      var q = d.kind;
      sky(h, t, 0); hills(N[S.node].r, S.node.length * 1.3, 0, true); verge(N[S.node].r, 0, true); road(0, false);
      if (q === 'car') { drawJazz(110, RY - 12, { bob: 0, fog: p > 0.15 && p < 0.9, noDriver: true }); if (p > 0.15 && p < 0.9) zzz(150, RY - 16, t); }
      else {
        var big = q === 'hostel', x = 130, w = big ? 110 : 76;
        R(x, 56, w, 52, cc(big ? '#c9c4b8' : '#f1e6d0')); P([x - 6, 56, x + w / 2, 30, x + w + 6, 56], cc('#6a4a3a'));
        var lit = p < 0.3 || p > 0.9;
        for (var i = 0; i < (big ? 4 : 3); i++) for (var j = 0; j < 2; j++) R(x + 8 + i * 25, 64 + j * 18, 12, 10, lit && (i + j) % 2 === 0 ? '#ffd77a' : cc('#3a4a5a'));
        R(x + w / 2 - 6, 92, 12, 16, cc('#5a3a2a')); R(x + 8, 44, 34, 8, '#fffdf6'); TX(big ? 'HOSTEL' : 'B&B', x + 25, 48, '#1b1c21', 7);
        drawJazz(30, RY - 12, { bob: 0, noDriver: true, pax: [] });
        if (p > 0.3 && p < 0.9) zzz(x + w - 20, 60, t);
      }
      if (p > 0.85) TXo(T('Day ', '第 ') + S.day + T('', ' 天'), W / 2, 20, '#fffdf6', 12);
    },
    rest: function (p, t) {
      town(S.node, t); drawJazz(CARX, RY - 12, { bob: 0, noDriver: true });
      R(150, RY + 4, 30, 3, '#7a4a2a'); R(152, RY + 7, 2, 6, '#5a3010'); R(176, RY + 7, 2, 6, '#5a3010'); R(150, RY - 6, 30, 2, '#7a4a2a');
      person(165, RY + 10, { sit: 1 }); zzz(170, RY - 10, t); clockFx(W - 18, 16, p, 1);
    },
    ev: function (p, t, d) {
      var r = N[curLeg ? curLeg.to : S.node].r, seed = (curLeg ? curLeg.to : S.node).length * 1.3, id = d.id;
      var dark = id === 'storm';
      sky(S.hour, t, scroll); if (dark) { g.globalAlpha = 0.45; R(0, 0, W, H, '#1b2030'); g.globalAlpha = 1; }
      if (id === 'rainbow') { var rb = ['#ff5d73', '#ff9f1c', '#ffd166', '#7dffb0', '#6fb2ea', '#9a7ad9']; for (var i = 0; i < rb.length; i++) { g.globalAlpha = 0.55 * seg(p, 0, 0.6); g.strokeStyle = rb[i]; g.lineWidth = 3; g.beginPath(); g.arc(220, 120, 90 - i * 3, Math.PI, 0); g.stroke(); } g.globalAlpha = 1; }
      hills(r, seed, scroll); verge(r, scroll); road(scroll);
      var ax = function (target) { return lerp(W + 50, target, easeO(seg(p, 0, 0.7))); };
      var carX = Math.round(W * 0.36), carO = { bob: 0 };
      if (id === 'castle') { var cx2 = ax(250); g.fillStyle = cc('#5a7a4a'); g.beginPath(); g.moveTo(cx2 - 60, GY); g.quadraticCurveTo(cx2, 60, cx2 + 60, GY); g.fill(); R(cx2 - 14, 60, 10, 22, cc('#8a847a')); R(cx2 + 2, 66, 14, 16, cc('#8a847a')); R(cx2 - 2, 58, 6, 8, cc('#8a847a')); board(cx2 - 70, 84, 40, 14, '#7a3a1a', [T('Castle ⇢', '城堡 ⇢')]); }
      if (id === 'flat') { carO.tilt = 0.05; carO.flat = 1; carO.hazard = 1; }
      if (id === 'noise') { carO.smoke = 1; carO.hazard = p > 0.5; }
      if (id === 'singalong') carO.sing = 1;
      drawJazz(carX, RY - 12, carO);
      if (id === 'sheep') for (var s = 0; s < 6; s++) sheep(ax(200) + s * 16 + Math.sin(t / 700 + s) * 3, RY + 18 + (s % 2) * 8, t, s);
      if (id === 'flat') { if (p > 0.3) TXo('pssst', carX + 10, RY - 18, '#fff', 8); person(carX + 80, RY + 26, { arm: 'up' }); }
      if (id === 'hitch') { var hx = ax(240); person(hx, RY - 2, { col: '#5aa0d0', hair: '#c99a4a', arm: 'up' }); R(hx + 12, RY - 34, 28, 14, '#d8b884'); TX(T('NORTH', '往北'), hx + 26, RY - 27, '#3a2a1a', 7); }
      if (id === 'roadworks') { var rx = ax(220); for (var c = 0; c < 6; c++) cone(rx + c * 16, RY + 20); board(rx + 10, 64, 46, 18, '#d8323a', [T('ROAD', '前方'), T('WORKS', '施工')]); R(rx + 70, 92, 30, 14, '#f4b81a'); L(rx + 90, 92, rx + 106, 76, '#f4b81a', 3); }
      if (id === 'chippy') { var vx = ax(220); R(vx, 82, 60, 30, '#fffdf6'); R(vx, 82, 60, 6, '#2a7ad0'); R(vx + 10, 92, 30, 12, '#e8c84a'); TX('CHIPS', vx + 25, 98, '#c8323a', 7); C(vx + 12, 112, 5, '#222'); C(vx + 48, 112, 5, '#222'); puff(vx + 40, 80, t, 3, '#fff'); }
      if (id === 'camera') { var kx = ax(230); R(kx, 70, 4, 47, '#888'); R(kx - 6, 62, 16, 14, '#f4c81a'); R(kx - 3, 66, 6, 6, '#222'); if (p > 0.6 && Math.floor(t / 150) % 6 === 0) { g.globalAlpha = 0.7; R(0, 0, W, H, '#fff'); g.globalAlpha = 1; } }
      if (id === 'pass') { tractor(ax(200), RY + 10); board(250, 78, 34, 22, '#fffdf6', [T('PASSING', '会车'), T('PLACE', '点')], '#1b1c21'); }
      if (id === 'caravan') { var vx2 = ax(200); R(vx2, RY - 24, 48, 28, '#fbf8ee'); R(vx2, RY - 8, 48, 4, '#c98a5a'); R(vx2 + 8, RY - 19, 14, 9, '#9fc8d8'); R(vx2 + 30, RY - 20, 9, 22, '#e6e0d0'); C(vx2 + 24, RY + 6, 5, '#222'); R(vx2 + 48, RY + 1, 8, 2, '#555'); R(vx2 + 56, RY - 6, 40, 11, '#a83a3a'); R(vx2 + 62, RY - 16, 24, 11, '#a83a3a'); R(vx2 + 65, RY - 14, 18, 7, '#2c3d4e'); C(vx2 + 65, RY + 6, 5, '#222'); C(vx2 + 87, RY + 6, 5, '#222'); R(vx2, RY - 4, 3, 3, '#e0453c'); puff(vx2 - 2, RY + 2, t, 2, '#aaa'); }
      if (id === 'stag') { var dx = ax(215), dy = RY + 16, nod = Math.sin(t / 900) > 0.6 ? 2 : 0; R(dx, dy - 24, 28, 12, '#8a4f2a'); R(dx + 1, dy - 13, 3, 13, '#6e3d20'); R(dx + 7, dy - 13, 3, 13, '#7a4526'); R(dx + 19, dy - 13, 3, 13, '#6e3d20'); R(dx + 25, dy - 13, 3, 13, '#7a4526'); R(dx + 26, dy - 22, 4, 5, '#e8d6b8'); R(dx - 5, dy - 34 + nod, 8, 15, '#7a4526'); R(dx - 12, dy - 37 + nod, 11, 7, '#8a4f2a'); R(dx - 13, dy - 34 + nod, 3, 3, '#222'); R(dx - 7, dy - 36 + nod, 1, 1, '#111'); [[-4, -10], [1, 10]].forEach(function (h) { var hx2 = dx + h[0], hy2 = dy - 38 + nod, w2 = h[1]; L(hx2, hy2, hx2 + w2, hy2 - 14, '#e8dcc0', 2); L(hx2 + w2 * 0.4, hy2 - 6, hx2 + w2 * 0.1, hy2 - 14, '#e8dcc0', 1.5); L(hx2 + w2 * 0.8, hy2 - 11, hx2 + w2 * 1.5, hy2 - 13, '#e8dcc0', 1.5); }); }
      if (id === 'fog') { for (var fo = 0; fo < 7; fo++) { g.globalAlpha = 0.2 * seg(p, 0, 0.8); R(0, 40 + fo * 14, W, 60, '#dfe5ea'); } for (var fb = 0; fb < 9; fb++) { g.globalAlpha = 0.22 * seg(p, 0, 0.8); var fw = 90 + fb * 37 % 80, fx2 = ((fb * 97 + t * (0.006 + fb % 3 * 0.005)) % (W + 200)) - 180, fy = 58 + fb * 9; R(fx2, fy, fw, 7, '#f4f7f8'); R(fx2 + 14, fy - 4, fw - 34, 4, '#f4f7f8'); R(fx2 + 22, fy + 7, fw - 40, 4, '#f4f7f8'); } g.globalAlpha = 1; }
      if (id === 'services') board(ax(220), 50, 70, 34, '#2a5ab0', [T('Services', '服务区'), '2 m', '⛽ ☕ 🍔']);
      if (id === 'storm') { rainFx(t, true); if (Math.floor(t / 90) % 23 === 0) { g.globalAlpha = 0.8; R(0, 0, W, H, '#fff'); g.globalAlpha = 1; } L(250, 0, 240, 30, '#fff8', 2); }
      if (id === 'singalong') notes(carX + 30, RY - 14, t, 6);
      if (id === 'toll') { var tx = ax(220); R(tx, 70, 26, 47, '#c9c4b8'); R(tx - 4, 64, 34, 8, '#2a5ab0'); TX('TOLL', tx + 13, 68, '#fff', 6); var up = p > 0.8 ? 1.2 : 0; g.save(); g.translate(tx, 96); g.rotate(-up); R(-60, 0, 60, 3, '#d8323a'); R(-50, 0, 8, 3, '#fff'); R(-30, 0, 8, 3, '#fff'); g.restore(); }
      if (id === 'kid') { R(carX + 2, RY - 50, 92, 24, '#fffdf6'); P([carX + 20, RY - 26, carX + 28, RY - 26, carX + 22, RY - 16], '#fffdf6'); TX(T('Are we there yet?', '快到了吗？'), carX + 48, RY - 38, '#1b1c21', 8); }
      if (id === 'noise') TXo('?!', carX + 58, RY - 24, '#ffd166', 12);
      if (id !== 'storm') rainFx(t);
    },
    tow: function (p, t, d) {
      var r = N[curLeg ? curLeg.to : S.node].r;
      sky(S.hour, t, 0); hills(r, 5, 0); verge(r, 0); road(t * 0.05 * seg(p, 0.4, 1));
      var x = lerp(W + 40, 170, easeO(seg(p, 0, 0.4))) + seg(p, 0.6, 1) * 220;
      R(x, RY - 6, 70, 18, '#f4b81a'); R(x + 46, RY - 24, 24, 20, '#f4b81a'); R(x + 50, RY - 20, 14, 9, '#2c3d4e'); C(x + 14, RY + 12, 6, '#222'); C(x + 58, RY + 12, 6, '#222');
      R(x + 54, RY - 28, 10, 4, Math.floor(t / 200) % 2 ? '#ff8a1a' : '#ffd166'); L(x + 2, RY - 2, x - 14, RY + 6, '#333', 2);
      drawJazz(x - 78 + (p < 0.4 ? 0 : 0), RY - 14, { bob: 0, tilt: p > 0.45 ? -0.12 : 0, hazard: 1, spin: x / 4 });
    },
    broke: function (p, t, d) {
      var r = N[curLeg ? curLeg.to : S.node].r;
      sky(S.hour, t, scroll); hills(r, 5, scroll); verge(r, scroll); road(scroll);
      drawJazz(Math.round(W * 0.36), RY - 12, { bob: 0, hazard: 1, smoke: d.why === 'car' });
      P([200, RY + 22, 206, RY + 10, 212, RY + 22], '#d8323a'); P([203, RY + 20, 206, RY + 14, 209, RY + 20], '#fff');
      if (d.why === 'fuel') { C(270, 40, 16, '#fffdf6'); L(270, 40, 258, 46, '#d8323a', 2); TX('E', 258, 50, '#d8323a', 8); }
      rainFx(t);
    },
    nap: function (p, t) {
      var r = N[curLeg ? curLeg.to : S.node].r;
      sky(lerp(S.hour, S.hour + 3, p), t, 0); hills(r, 5, 0); verge(r, 0); road(0);
      R(90, RY - 2, 140, 6, '#5a5d65'); board(240, 70, 34, 18, '#2a5ab0', ['P', 'lay-by']);
      drawJazz(120, RY - 12, { bob: 0, fog: p > 0.1 && p < 0.92, noDriver: true }); if (p > 0.1 && p < 0.92) zzz(160, RY - 16, t);
      clockFx(W - 18, 16, p, 3);
    },
    end: function (p, t, d) {
      if (d.kind === 'stranded') return DRAW.broke(p, t, { why: 'car' });
      sky(22.5, t, 0); hills('high', 8, 0, true); LM.storr(80); verge('high', 0, true); road(0, false);
      var lit = d.kind === 'made';
      R(150, 56, 120, 52, lit ? '#e8dcc0' : cc('#c9bfa8')); P([144, 56, 210, 28, 276, 56], cc('#4a3a3a'));
      for (var i = 0; i < 4; i++) { R(160 + i * 28, 66, 16, 18, lit ? '#ffcf6a' : '#2a3040'); if (lit) { var dx = Math.sin(t / 200 + i) * 3; person(168 + i * 28 + dx, 84, { col: ['#c8323a', '#2a6a3a', '#2756a8', '#e0a23f'][i], hair: '#222', arm: Math.sin(t / 150 + i) > 0 ? 'up' : null }); } }
      R(204, 88, 14, 20, lit ? '#ffcf6a' : '#3a2a2a'); R(170, 46, 80, 9, '#fffdf6'); TX(T('VILLAGE HALL', '村礼堂'), 210, 50, '#1b1c21', 6);
      if (lit) { for (var b = 0; b < 12; b++) C(150 + b * 10.5, 56 + Math.sin(b / 11 * Math.PI) * 6, 1.6, ['#ff5d73', '#ffd166', '#9be7ff', '#7dffb0'][(b + Math.floor(t / 400)) % 4]); notes(210, 40, t, 6); }
      drawJazz(40, RY - 12, { bob: 0, noDriver: true, pax: [] });
      if (!lit) { person(120, RY + 14, { arm: 'up' }); var sp = (t / 3000) % 1; if (sp < 0.3) { L(60 + sp * 400, 10 + sp * 60, 50 + sp * 400, 6 + sp * 60, '#fff', 1.5); } }
      else person(120, RY + 14, { arm: 'wave' });
      banner(lit ? T('Ceilidh!', '凯利舞会！') : T('Too late…', '来晚了……'), seg(p, 0, 1), lit ? '#c8323a' : '#3a3f5a');
    },
    intro: function (p, t) { stopScene(t); person(CARX + 80, RY + 14, { arm: 'wave' }); banner(T('Road to Skye', '去斯凯岛的路'), 1, '#1f6b3a'); }
  };

  // ---- animation player
  var A = null;
  function play(k, d, dur, cb, hold) {
    if (reduce) dur = Math.min(dur, 600);
    var a = A = { k: k, d: d || {}, t0: performance.now(), dur: dur, cb: cb, hold: hold == null ? 4000 : hold };
    if (cb) {
      show('<div class="rt-place rt-busy"><p class="rt-msg">' + (d && d.cap || '') + '</p></div><div class="rt-acts">' + btn('skip', T('Skip ⏭', '跳过 ⏭'), '') + '</div>');
      wire({ skip: function () { endAnim(a); } });
      setTimeout(function () { endAnim(a); }, dur + 1200);
    }
    return a;
  }
  function hold(k, d) { return play(k, d, 1, null, Infinity); }
  function endAnim(a) {
    if (!a || a.ended) return;
    a.ended = performance.now(); a.t0 = Math.min(a.t0, a.ended - a.dur);
    var cb = a.cb; a.cb = null; if (cb) cb();
  }
  function frame(t) {
    NOW = t;
    var dt = Math.min(50, t - (lastT || t)); lastT = t;
    if (moving) { scroll += dt * 0.09 * (reduce ? 0.3 : 1); bob = Math.sin(t / 90) * 0.6; } else bob = 0;
    var a = A, p = 1;
    if (a) {
      p = Math.min(1, (t - a.t0) / a.dur);
      if (p >= 1 && !a.ended) endAnim(a);
      if (A === a && a.ended && t - a.ended > a.hold) A = null;
    }
    if (A === a && a) DRAW[a.k](p, t, a.d);
    else if (A) DRAW[A.k](Math.min(1, (t - A.t0) / A.dur), t, A.d);
    else if (curLeg) driveScene(t);
    else stopScene(t);
    pops = pops.filter(function (o) { return t - o.t < 1300; });
    pops.forEach(function (o) { var q = (t - o.t) / 1300; if (q < 0) return; g.globalAlpha = Math.min(1, (1 - q) * 2); TXo(o.s, 100 + o.x * 0.6, RY - 24 - q * 26, o.c, 12); g.globalAlpha = 1; });
    requestAnimationFrame(frame);
  }
  cv.addEventListener('click', function () { if (A && !A.ended) endAnim(A); });

  // ------------------------------------------------------------------ UI
  var panel = $('.rt-panel'), hud = $('.rt-hud'), sign = $('.rt-sign'), mapBox = $('.rt-map'), logBox = $('.rt-log'), cardsBox = $('.rt-cards');
  var curLeg = null, wholeMap = false;
  function bar(k, v, max, icon, en, zh, warn) {
    var pct = Math.round(v / max * 100);
    return '<div class="rt-stat' + (pct <= warn ? ' low' : '') + '"><span>' + icon + ' ' + T(en, zh) + '</span><i><b style="width:' + pct + '%"></b></i><em>' + (k === 'fuel' ? Math.round(v) + 'L' : Math.round(v)) + '</em></div>';
  }
  function paintHud() {
    var w = { sun: '☀️', cloud: '⛅', rain: '🌧️' }[S.weather];
    hud.innerHTML = '<div class="rt-top"><b>' + T('Day ', '第 ') + S.day + T('', ' 天') + '</b><span>' + clock(S.hour % 24) + ' ' + w + '</span><span class="rt-money">' + money(S.money) + '</span><span title="' + T('Driving experience', '驾驶经验') + '">🎓 ' + (S.xp % XPL) + '/' + XPL + (S.perks.length ? ' ' + S.perks.map(function (k) { return '<i class="rt-perk" title="' + esc(B(PERK[k]) + T(': ', '：') + B(PERK[k].d)) + '">' + PERK[k].i + '</i>'; }).join('') : '') + '</span>' +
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
  function paint() { paintHud(); paintSide(); paintMap(); paintBoot(); }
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
    if (points() > 0) { acts.unshift(btn('learn', '🎓 ' + T('Learn something', '学一项本领'), T('from the road so far', '这一路没白开'))); map.learn = learn; }
    if (n.fuel && !late) { acts.push(btn('shop', T('Petrol station shop', '加油站小店'), T('things for the boot', '买点东西放后备厢'))); map.shop = function () { shop(); }; }
    if (!late) { acts.push(btn('eat', T('Eat', '吃饭'), money(mealCost) + (has('cook') ? T(' · Priya picks the place', ' · 普丽娅选的店') : ''), S.money < mealCost)); map.eat = function () { eat(mealCost); }; }
    if (!late && (S.jobsDay[here] || 0) < S.day) { acts.push(btn('job', T('Odd job', '打零工'), T('3 h · earn money', '3 小时 · 赚钱'), S.energy < 20)); map.job = job; }
    if (!late && has('fiddle')) { acts.push(btn('busk', T('Busk with Callum', '和卡勒姆街头卖艺'), T('1 h', '1 小时'))); map.busk = busk; }
    if (n.garage && S.car < 95) { var cost = Math.round((100 - S.car) * 1.6); acts.push(btn('fix', T('Garage', '修车厂'), money(cost) + ' · ' + T('car to 100', '车况修到 100'), S.money < cost)); map.fix = function () { fix(cost); }; }
    waiting.forEach(function (k) { var p = PAX[k]; acts.push(btn('pax_' + k, T('Pick up ', '载上') + esc(B(p)), esc(B(p.job)) + ' → ' + esc(B(N[p.to])) + ' · ' + LUG[k][0] + ' ' + (room4(LUG[k][1]) ? T('luggage: ' + LUG[k][1], '行李 ' + LUG[k][1] + ' 格') : T('no room in the boot', '后备厢放不下')), S.pax.length >= 3 || !room4(LUG[k][1]))); map['pax_' + k] = function () { pickUp(k); }; });
    var dests = (ADJ[here] || []).slice().sort(function (a, b) { return N[a[0]].y - N[b[0]].y; }).map(function (a) {
      map['to_' + a[0]] = function () { askDrive(a[0]); };
      return '<button type="button" class="rt-dest" data-a="to_' + a[0] + '">' + (N[a[0]].y < N[here].y ? '↑ ' : '↓ ') + esc(B(N[a[0]])) + ' <small>' + a[1] + 'mi</small></button>';
    }).join('');
    acts.push(btn('sleep', T('Stay the night', '在这里过夜'), T('B&amp;B, hostel or the back seat', '民宿、青旅或者睡车里'))); map.sleep = sleepMenu;
    if (!late) { acts.push(btn('wait', T('Rest an hour', '休息一小时'), T('energy +10', '精力 +10'))); map.wait = function () { S.hour += 1; bump('energy', 10); play('rest', { cap: T('Resting on a bench…', '在长椅上歇一会儿……') }, 1800, function () { after(T('You feel a bit better.', '感觉好一点了。')); }); }; }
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
    play('sight', { cap: T('Looking at ', '正在看') + esc(B(n.sight)) + '…' }, 2800, function () { after(T('You got the ', '得到了') + esc(B(n)) + T(' postcard. ', '的明信片。') + (add ? T('Mei sold a print for £15.', '小美卖掉一张照片，赚了 £15。') : '')); });
  }
  function museum() {
    var m = MUSEUMS[N[S.node].museum];
    S.money -= m.fee; spend(2); bump('mood', 22 + (has('rail') ? 12 : 0)); S.museums.push(N[S.node].museum);
    if (m.detour) bump('fuel', -m.detour);
    log('Visited ' + m.en + ' and saw ' + m.star.en + '.', '参观了' + m.zh + '，看到了' + m.star.zh + '。');
    play('museum', { m: N[S.node].museum, ted: has('rail'), cap: T('Wandering the galleries…', '在展厅里慢慢逛……') }, 3200, function () { after(T('You stood next to ', '你站在了') + esc(B(m.star)) + T('.', '旁边。') + (has('rail') ? T(' Ted has a story about it, of course.', '泰德当然有一段关于它的故事。') : '')); });
  }
  function refuel() {
    var n = N[S.node], need = 40 - S.fuel, can = Math.min(need, S.money / n.fuel), cost = can * n.fuel;
    S.fuel += can; S.money -= cost; S.hour += 0.25;
    log('Filled up in ' + n.en + ' for ' + money(cost) + '.', '在' + n.zh + '加油花了 ' + money(cost) + '。');
    play('fuel', { l: can, cost: cost, cap: T('Filling up…', '加油中……') }, 2600, function () { after(can < need - 0.5 ? T('That\'s all the money could buy.', '钱只够加这么多了。') : T('Tank full. The Jazz is happy.', '加满了，Jazz 很开心。')); });
  }
  function eat(cost) {
    S.money -= cost; S.hour += 1; bump('energy', has('cook') ? 25 : 18); bump('mood', 10); S.ate++;
    var k = foodKey(), names = { cakes: T('Welsh cakes', '威尔士小饼'), haggis: T('a haggis supper', '一份哈吉斯'), chips: T('fish and chips on the prom', '海边的炸鱼薯条'), meal: T('a meal deal', '超市套餐'), pie: T('a pie and mash', '馅饼土豆泥'), curry: T('a curry', '一份咖喱'), breakfast: T('a full English', '一份英式早餐') };
    play('eat', { kind: k, priya: has('cook'), cap: T('Eating ', '正在吃') + names[k] + '…' }, 2600, function () { after(T('You had ', '你吃了') + names[k] + T('.', '。')); });
  }
  function job() {
    var j = pick(JOBS), pay = Math.round(j.pay[0] + rnd() * (j.pay[1] - j.pay[0]));
    S.jobsDay[S.node] = S.day; spend(3); bump('energy', -12); S.money += pay;
    log('Earned ' + money(pay) + ': ' + j.en + '.', '打零工赚了 ' + money(pay) + '：' + j.zh + '。');
    play('job', { a: j.a, pay: pay, cap: T('Working: ', '打工中：') + B(j) + '…' }, 3000, function () { after(T('You ', '你去') + B(j) + T(' and earned ', '，赚了 ') + money(pay) + T('.', '。')); });
  }
  function busk() {
    var pay = Math.round(15 + rnd() * 35 + (N[S.node].r === 'city' ? 15 : 0));
    S.hour += 1; S.money += pay; bump('mood', 8); S.busked = (S.busked || 0) + 1;
    log('Busked with Callum for ' + money(pay) + '.', '和卡勒姆卖艺赚了 ' + money(pay) + '。');
    play('busk', { pay: pay, cap: T('Playing for the street…', '在街头演奏……') }, 2800, function () { after(T('A small crowd, a full hat: ', '围了一小圈人，帽子里有 ') + money(pay) + T('.', '。')); });
  }
  function fix(cost) {
    S.money -= cost; S.car = 100; S.hour += 1.5;
    log('Garage fixed the car for ' + money(cost) + '.', '修车厂修车花了 ' + money(cost) + '。');
    play('fix', { cap: T('The mechanic gets to work…', '修车师傅开工了……') }, 2600, function () { after(T('New oil, tight bolts, a clean bill of health.', '换了机油，拧紧了螺丝，车况满分。')); });
  }
  function pickUp(k) {
    var p = PAX[k]; S.pax.push(k); bump('mood', 8);
    log('Picked up ' + p.en + ', ' + p.job.en + '.', '载上了' + p.zh + '，' + p.job.zh + '。');
    play('pickup', { k: k, cap: esc(B(p)) + T(' is getting in…', '正在上车……') }, 2200, function () { after(esc(B(p)) + T(' jumps in. ', '上车了。') + esc(B(SKILL[p.skill])) + '.'); });
  }
  function sleepMenu() {
    var n = N[S.node], people = 1 + S.pax.filter(function (k) { return !PAX[k].dog; }).length;
    var bnb = (n.r === 'city' ? 75 : 60) + (people - 1) * 25, hostel = 26 * people;
    show('<div class="rt-place"><h3>' + T('Where to sleep?', '睡在哪里？') + '</h3></div><div class="rt-acts">' +
      btn('bnb', T('B&amp;B', '民宿'), money(bnb) + ' · ' + T('full energy, breakfast', '精力回满，含早餐'), S.money < bnb) +
      btn('hostel', T('Hostel', '青年旅舍'), money(hostel) + ' · ' + T('energy 85', '精力回到 85'), S.money < hostel) +
      btn('car', T('Sleep in the Jazz', '睡在 Jazz 里'), carry('blanket') ? T('free · under the tartan blanket', '免费 · 盖着格子毛毯') : T('free · stiff neck', '免费 · 落枕')) + btn('back', T('Not yet', '先不睡'), '') + '</div>');
    wire({ bnb: function () { sleep(bnb, 100, 12, 'B&B'); }, hostel: function () { sleep(hostel, 85, 4, 'hostel'); }, car: function () { carry('blanket') ? sleep(0, 78, 2, 'car') : sleep(0, 60, -10, 'car'); }, back: function () { stop(); } });
  }
  function sleep(cost, energy, mood, kind) {
    var h0 = S.hour; S.money -= cost; S.day++; S.hour = kind === 'B&B' ? 8.5 : 8; S.energy = Math.max(S.energy, energy); bump('mood', mood); S.slept++;
    S.jobsDay = {}; dayWeather();
    var en = kind === 'car' ? 'Slept in the Jazz in ' : 'Slept at a ' + kind + ' in ', zh = kind === 'car' ? '在' + N[S.node].zh + '睡在了车里' : '在' + N[S.node].zh + '住了' + (kind === 'B&B' ? '民宿' : '青旅');
    log(en + N[S.node].en + '.', zh + '。');
    if (deadline()) { S.over = 'late'; }
    play('sleep', { kind: kind === 'B&B' ? 'bnb' : kind, h0: h0, cap: T('Good night…', '晚安……') }, 3600, function () { after({ sun: T('Morning. The sky is clear.', '早上好，天很晴。'), cloud: T('Morning. Grey but dry.', '早上好，阴天，但没下雨。'), rain: T('Morning. It\'s raining, obviously.', '早上好。下雨了，当然。') }[S.weather]); });
  }

  // ------------------------------------------------------------------ the boot: 8 spaces, shared with everyone's luggage
  var KIND = {
    fuel: { i: '⛽', en: 'fuel', zh: '油', hit: 1.5, u: 'L' }, money: { i: '💷', en: 'money', zh: '钱', hit: 8, u: '£' },
    energy: { i: '⚡', en: 'energy', zh: '精力', hit: 8, u: '' }, car: { i: '🔧', en: 'the car', zh: '车况', hit: 7, u: '' }
  };
  // n: how many neighbouring icons it clears; k: which kinds (none = any); uses: before it runs out; at: use it at a stop
  var ITEM = {
    tape: { i: '🩹', size: 1, cost: 6, uses: 2, n: 2, k: ['car'], en: 'Gaffer tape', zh: '强力胶带' },
    wheel: { i: '🛞', size: 2, cost: 35, uses: 1, n: 9, k: ['car'], en: 'Spare wheel', zh: '备胎' },
    jerry: { i: '⛽', size: 2, cost: 12, uses: 1, n: 9, k: ['fuel'], en: 'Jerry can', zh: '备用油桶', tip: { en: 'or pour in 5 L', zh: '也可以直接加 5 升油' }, at: function () { bump('fuel', 5); return T('Five litres in, a little on your shoes.', '倒进去五升，鞋上也洒了一点。'); } },
    flask: { i: '🫖', size: 1, cost: 5, uses: 2, n: 2, k: ['energy'], en: 'Flask of tea', zh: '一壶热茶', tip: { en: 'or drink it: energy +12', zh: '也可以直接喝：精力 +12' }, at: function () { bump('energy', 12); return T('Still hot. Britain runs on this.', '还是烫的。英国就靠这个运转。'); } },
    sweets: { i: '🍬', size: 1, cost: 3, uses: 1, n: 1, en: 'Bag of sweets', zh: '一袋软糖', tip: { en: 'or share it: mood +8', zh: '也可以分着吃：心情 +8' }, at: function () { bump('mood', 8); return T('The green ones go last, as always.', '绿色的照例剩到最后。'); } },
    tin: { i: '🪙', size: 1, cost: 8, uses: 2, n: 2, k: ['money'], en: 'Tin of change', zh: '一罐零钱' },
    vest: { i: '🦺', size: 1, cost: 14, uses: 3, n: 1, en: 'Hi-vis vest', zh: '反光背心' },
    blanket: { i: '🧣', size: 1, cost: 15, en: 'Tartan blanket', zh: '格子毛毯', tip: { en: 'sleeping in the Jazz is much nicer', zh: '睡在车里会舒服很多' } }
  };
  var LUG = { nia: ['🧰', 2, 'Toolbox', '工具箱'], tom: ['🚲', 2, 'Bike in pieces', '拆开的自行车'], mei: ['📷', 1, 'Camera bag', '相机包'], priya: ['🧺', 2, 'Cool bag', '保温袋'], callum: ['🎻', 1, 'Fiddle case', '琴盒'], ted: ['🧳', 1, 'Old suitcase', '旧皮箱'], biscuit: ['🎾', 1, 'Tennis ball and blanket', '网球和小毯子'] };
  var PERK = {
    calm: { i: '🧘', en: 'Calm hands', zh: '沉着', d: { en: 'Steady hands clears 2 icons', zh: '「稳住方向盘」一次清 2 个' } },
    haggle: { i: '🤝', en: 'Sweet talker', zh: '会说话', d: { en: 'new move: clears up to 3 💷', zh: '新招：最多清 3 个 💷' } },
    ear: { i: '👂', en: 'Good ear', zh: '听声辨位', d: { en: 'new move: clears up to 3 🔧', zh: '新招：最多清 3 个 🔧' } },
    quick: { i: '⚡', en: 'Quick thinking', zh: '反应快', d: { en: '3 moves a turn instead of 2', zh: '每回合能出 3 招，不是 2 招' } },
    eco: { i: '🍃', en: 'Light foot', zh: '轻脚油门', d: { en: 'uses 12% less fuel', zh: '省油 12%' } },
    owl: { i: '🦉', en: 'Night owl', zh: '夜猫子', d: { en: 'driving at night is no more tiring than by day', zh: '夜里开车不会更累' } },
    pack: { i: '📦', en: 'Packing genius', zh: '收纳大师', d: { en: 'the boot holds 2 more', zh: '后备厢多 2 格' } }
  };
  var XPL = 4;
  function perk(k) { return S.perks.indexOf(k) >= 0; }
  function upgrade(s) { if (!s.boot) s.boot = [{ k: 'tape', u: 2 }, { k: 'flask', u: 2 }]; if (!s.perks) s.perks = []; s.xp = s.xp || 0; s.clean = s.clean || 0; s.trouble = s.trouble || {}; return s; }
  function cap() { return perk('pack') ? 10 : 8; }
  function used() { return S.boot.reduce(function (n, b) { return n + ITEM[b.k].size; }, 0) + S.pax.reduce(function (n, p) { return n + LUG[p][1]; }, 0); }
  function room4(n) { return used() + n <= cap(); }
  function carry(k) { return S.boot.some(function (b) { return b.k === k; }); }
  function useUp(b) { if (--b.u <= 0) S.boot.splice(S.boot.indexOf(b), 1); }
  function clears(o) { return T('clears ', '') + (o.n > 5 ? T('a whole run of ', '清一整串 ') : o.n > 1 ? T('up to ' + o.n + ' ', '最多清 ' + o.n + ' 个 ') : T('1 ', '清 1 个 ')) + (o.k ? o.k.map(function (k) { return KIND[k].i; }).join('') : T('of anything', '任意图标')); }
  function itemInfo(k) { var it = ITEM[k], a = []; if (it.n) a.push(clears(it)); if (it.tip) a.push(B(it.tip)); return a.join(T(', ', '，')); }
  var bootSel = null, bootBox = $('.rt-boot');
  function paintBoot() {
    var all = S.boot.map(function (b, i) { var it = ITEM[b.k]; return { s: it.size, h: '<button type="button" class="rt-item s' + it.size + (bootSel === b ? ' on' : '') + '" data-i="' + i + '" aria-pressed="' + (bootSel === b) + '" title="' + esc(B(it)) + '" aria-label="' + esc(B(it)) + '"><span>' + it.i + '</span>' + (it.uses > 1 ? '<small>×' + b.u + '</small>' : '') + '</button>' }; })
      .concat(S.pax.map(function (p) { var l = LUG[p], nm = B(PAX[p]) + T(': ', '：') + T(l[2], l[3]); return { s: l[1], h: '<span class="rt-item lug s' + l[1] + '" role="img" title="' + esc(nm) + '" aria-label="' + esc(nm) + '"><span>' + l[0] + '</span><small>' + esc(B(PAX[p])) + '</small></span>' }; }));
    all.sort(function (a, b) { return b.s - a.s; });
    var free = Math.max(0, cap() - used()), h = '<div class="rt-grid">' + all.map(function (x) { return x.h; }).join('') + new Array(free + 1).join('<i></i>') + '</div>';
    $('.rt-boot-n').textContent = used() + '/' + cap();
    if (bootSel && S.boot.indexOf(bootSel) < 0) bootSel = null;
    if (bootSel) {
      var it = ITEM[bootSel.k], idle = !curLeg && !S.over && !(A && A.cb) && !panel.querySelector('[data-a=start]');
      h += '<p><b>' + esc(B(it)) + '</b> ' + itemInfo(bootSel.k) + '</p>' + (idle ? '<div class="rt-boot-acts">' + (it.at ? '<button type="button" data-b="use">' + T('Use now', '现在用') + '</button>' : '') + '<button type="button" data-b="drop">' + T('Leave it here', '留在这里') + '</button></div>' : '');
    } else h += '<p class="muted">' + (S.boot.length ? T('Tap something to see what it does.', '点一下看看它有什么用。') : T('Petrol stations sell useful things.', '加油站的小店有不少有用的东西。')) + '</p>';
    bootBox.innerHTML = h;
    Array.prototype.forEach.call(bootBox.querySelectorAll('[data-i]'), function (b) { b.onclick = function () { var x = S.boot[+b.getAttribute('data-i')]; bootSel = bootSel === x ? null : x; paintBoot(); }; });
    Array.prototype.forEach.call(bootBox.querySelectorAll('[data-b]'), function (b) { b.onclick = function () {
      if (curLeg || (A && A.cb) || !bootSel) return;
      var x = bootSel, msg = T('You leave it by the bins. Someone will want it.', '你把它放在垃圾桶旁边，会有人需要的。');
      if (b.getAttribute('data-b') === 'use') { msg = ITEM[x.k].at(); useUp(x); } else S.boot.splice(S.boot.indexOf(x), 1);
      bootSel = null; after(msg);
    }; });
  }
  // four things on the shelf, different in each town and on each day
  function stock() {
    var ks = Object.keys(ITEM), seed = S.day * 7, out = [];
    for (var i = 0; i < S.node.length; i++) seed = (seed * 31 + S.node.charCodeAt(i)) % 9973;
    while (out.length < 4) { seed = (seed * 137 + 71) % 9973; out.push(ks.splice(seed % ks.length, 1)[0]); }
    return out;
  }
  function shop(msg) {
    var map = { back: function () { stop(); } };
    show('<div class="rt-place"><h3>' + T('Petrol station shop', '加油站小店') + '</h3><p class="rt-msg">' + (msg || T('Sausage rolls, screenwash, and a few things worth having.', '香肠卷、玻璃水，还有几样值得带上的东西。')) + ' ' + T('Boot: ', '后备厢：') + used() + '/' + cap() + '</p></div><div class="rt-acts">' + stock().map(function (k) {
      var it = ITEM[k];
      map['b_' + k] = function () { S.money -= it.cost; S.boot.push({ k: k, u: it.uses || 1 }); save(); paint(); shop(T('Into the boot: ', '放进后备厢：') + B(it) + T('.', '。')); };
      return btn('b_' + k, it.i + ' ' + esc(B(it)) + ' · ' + money(it.cost), itemInfo(k) + ' · ' + (it.size > 1 ? T(it.size + ' spaces', '占 ' + it.size + ' 格') : T('1 space', '占 1 格')), S.money < it.cost || !room4(it.size));
    }).join('') + btn('back', T('Back to the car', '回到车上'), '') + '</div>');
    wire(map);
  }
  function points() { return Math.min(Object.keys(PERK).length, Math.floor(S.xp / XPL)) - S.perks.length; }
  function learn() {
    var map = { back: function () { stop(); } };
    show('<div class="rt-place"><h3>' + T('What have you learned?', '这一路学会了什么？') + '</h3><p class="rt-msg">' + T('Pick one. It stays with you for the rest of the trip.', '选一项，这趟旅行里一直有效。') + '</p></div><div class="rt-acts">' +
      Object.keys(PERK).filter(function (k) { return !perk(k); }).map(function (k) {
        map['p_' + k] = function () { S.perks.push(k); log('Learned: ' + PERK[k].en + '.', '学会了：' + PERK[k].zh + '。'); after(PERK[k].i + ' ' + B(PERK[k]) + T(': ', '：') + B(PERK[k].d) + T('.', '。')); };
        return btn('p_' + k, PERK[k].i + ' ' + B(PERK[k]), B(PERK[k].d));
      }).join('') + btn('back', T('Decide later', '以后再说'), '') + '</div>');
    wire(map);
  }

  // ------------------------------------------------------------------ road trouble, turn by turn
  // A row of icons is what the road wants from you. Icons with a red edge bite at the end of the turn.
  // mix: which kinds turn up; ok / bad: how it ends, unscathed or not
  var TR = [
    { id: 'sheep', animal: 1, mix: ['energy', 'car', 'energy', 'fuel'], n: 5, when: function (l) { return /high|wales|lakes|moor/.test(N[l.to].r); }, nm: { en: 'Sheep', zh: '羊群' },
      en: 'A flock of sheep has decided the road is theirs.', zh: '一群羊认定这条路是它们的。',
      ok: { en: 'The last sheep wanders off. One stared at you the whole time.', zh: '最后一只羊走开了。有一只全程盯着你。' }, bad: { en: 'A ram headbutts the door on its way past.', zh: '一只公羊路过时用头撞了一下车门。' } },
    { id: 'flat', mix: ['car', 'car', 'energy', 'money'], n: 5, when: function () { return true; }, nm: { en: 'Flat tyre', zh: '爆胎' },
      en: 'A thump, then the steering pulls left. Flat tyre.', zh: '咚的一声，方向盘往左偏。爆胎了。',
      ok: { en: 'Wheel on, nuts tight, hands black. Not bad at all.', zh: '轮子装好，螺丝拧紧，两手乌黑。干得不错。' }, bad: { en: 'Two scraped knuckles and a wobble that was not there before.', zh: '擦破两个指关节，车还多了一点以前没有的抖动。' } },
    { id: 'roadworks', mix: ['fuel', 'energy', 'fuel', 'money'], n: 6, when: function (l) { return /city|south/.test(N[l.to].r) || /city|south/.test(N[l.from].r); }, nm: { en: 'Roadworks', zh: '修路' },
      en: 'Roadworks. Fifty-mile-an-hour average speed cameras for as far as you can see.', zh: '修路。一眼望不到头的 50 英里限速区间测速。',
      ok: { en: 'The cones end. Nobody was working on the roadworks.', zh: '路锥终于到头了。修路的地方一个工人都没有。' }, bad: { en: 'You crawl out the other end, older.', zh: '你慢慢爬了出来，感觉老了几岁。' } },
    { id: 'storm', mix: ['energy', 'car', 'energy', 'car'], n: 6, when: function () { return S.weather === 'rain'; }, nm: { en: 'Storm', zh: '暴雨' },
      en: 'The rain turns biblical. The wipers can\'t keep up.', zh: '雨下得像天漏了一样，雨刷完全刮不过来。',
      ok: { en: 'The rain gives up before you do.', zh: '雨先认输了，你没有。' }, bad: { en: 'White knuckles, and one pothole deeper than it looked.', zh: '手心全是汗，还有一个比看起来深得多的水坑。' } },
    { id: 'pass', mix: ['car', 'energy', 'car', 'fuel'], n: 5, when: function (l) { return N[l.to].r === 'high'; }, nm: { en: 'Tractor on a single track', zh: '单行道上的拖拉机' },
      en: 'A single-track road. A huge tractor is coming the other way.', zh: '一条单行道，对面开来一辆巨大的拖拉机。',
      ok: { en: 'The farmer lifts one finger off the wheel. The highest honour.', zh: '农夫从方向盘上抬了一根手指致意，这是最高礼遇。' }, bad: { en: 'A hidden ditch. The Jazz scrapes its belly.', zh: '路肩下有个暗沟，Jazz 的底盘刮了一下。' } },
    { id: 'caravan', mix: ['fuel', 'energy', 'fuel', 'energy'], n: 6, when: function (l) { return !/city/.test(N[l.to].r) && S.hour < 20; }, nm: { en: 'Caravan', zh: '房车' },
      en: 'A caravan doing 28 miles an hour. Eleven cars are behind it. You are number twelve.', zh: '一辆房车以 28 英里的时速慢慢开，后面跟着十一辆车。你是第十二辆。',
      ok: { en: 'A straight, a gap, a polite wave. Past it.', zh: '一段直路，一个空当，礼貌地挥挥手，超过去了。' }, bad: { en: 'It finally turns off, into the very place you wanted to stop.', zh: '它终于拐走了，拐进的正是你本来想停的地方。' } },
    { id: 'fog', mix: ['energy', 'energy', 'car', 'fuel'], n: 6, when: function (l) { return S.weather !== 'sun' && /high|wales|lakes|moor|coast/.test(N[l.to].r); }, nm: { en: 'Fog', zh: '大雾' },
      en: 'Fog comes down like a curtain. You can see the bonnet, and that is all.', zh: '大雾像幕布一样落下来，只看得见自己的引擎盖。',
      ok: { en: 'It lifts all at once, and there is a whole valley there.', zh: '雾一下子散开，眼前是一整片山谷。' }, bad: { en: 'You found the verge. With the bumper.', zh: '你找到路肩了，用保险杠找到的。' } },
    { id: 'stag', animal: 1, mix: ['car', 'energy', 'car', 'energy'], n: 5, when: function (l) { return N[l.to].r === 'high' && (S.hour > 16 || S.hour < 10); }, nm: { en: 'Stag', zh: '马鹿' },
      en: 'A red stag steps into the road, stops, and considers you.', zh: '一头马鹿走到路中间停下来，打量着你。',
      ok: { en: 'It walks off uphill as if you were never there. Nobody in the car speaks for a mile.', zh: '它往山上走去，好像你从没来过。接下来一英里，车里没人说话。' }, bad: { en: 'It leaves in its own time, by way of your wing mirror.', zh: '它慢悠悠地走了，顺便带歪了你的后视镜。' } }
  ];
  // everyone's moves; cd: turns before it can be used again
  var PMOVE = {
    nia: { i: '🔧', n: 9, k: ['car'], cd: 3, en: 'Nia: "Pop the bonnet"', zh: '妮雅：“开引擎盖”' },
    tom: { i: '🗺️', n: 3, k: ['fuel', 'energy'], cd: 2, en: 'Tom: "I know a way"', zh: '汤姆：“我认识路”' },
    mei: { i: '📷', calm: 1, cd: 3, en: 'Mei: "Hold that light"', zh: '小美：“这个光线别动”' },
    priya: { i: '🍛', n: 3, k: ['energy'], cd: 2, en: 'Priya: "Eat something"', zh: '普丽娅：“先吃点东西”' },
    callum: { i: '🎻', n: 2, cd: 2, en: 'Callum: a quick reel', zh: '卡勒姆：来一段快舞曲' },
    ted: { i: '🚂', n: 3, k: ['money', 'energy'], cd: 2, en: 'Ted: "Back in \'74…"', zh: '泰德：“七四年那会儿……”' },
    biscuit: { i: '🐕', n: 2, cd: 2, en: 'Biscuit: woof', zh: '饼干：汪' }
  };
  var F = null, pops = [];
  function moves() {
    var m = [{ id: 'steady', i: '🚗', n: perk('calm') ? 2 : 1, cd: 1, en: 'Steady hands', zh: '稳住方向盘' }, { id: 'ease', i: '🦶', n: 3, k: ['fuel'], cd: 2, en: 'Ease off', zh: '松一点油门' }, { id: 'breath', i: '🌬️', n: 2, k: ['energy'], cd: 2, en: 'Deep breath', zh: '深呼吸' }];
    if (perk('haggle')) m.push({ id: 'haggle', i: '🤝', n: 3, k: ['money'], cd: 2, en: 'Sweet talk', zh: '好好说话' });
    if (perk('ear')) m.push({ id: 'ear', i: '👂', n: 3, k: ['car'], cd: 2, en: 'Good ear', zh: '听声辨位' });
    S.pax.forEach(function (p) { var o = PMOVE[p], x = { id: p, i: o.i, n: o.n, k: o.k, cd: o.cd, calm: o.calm, en: o.en, zh: o.zh }; if (p === 'biscuit' && F.tr.animal) x.n = 9; m.push(x); });
    S.boot.forEach(function (b, i) { var it = ITEM[b.k]; if (it.n) m.push({ id: 'i' + i, item: b, i: it.i, n: it.n, k: it.k, en: it.en, zh: it.zh }); });
    return m;
  }
  function fits(m, t) { return !m.k || m.k.indexOf(t.k) >= 0; }
  // the tapped icon and its neighbours to the right, as long as the move works on them
  function reach(m, i) { var out = []; if (!fits(m, F.row[i])) return out; for (var j = i; j < F.row.length && out.length < m.n && fits(m, F.row[j]); j++) out.push(j); return out; }
  function mark() { F.row.forEach(function (t, i) { t.hot = i < F.hot; }); }
  function likely(l) { return TR.filter(function (t) { return t.when(l) && (S.trouble[t.id] || 0) < 2; }); }
  function trouble(tr, cont) {
    S.trouble[tr.id] = (S.trouble[tr.id] || 0) + 1;
    var n = tr.n + Math.min(3, Math.floor((S.day - 1) / 2) + (rnd() < 0.5 ? 1 : 0)), row = [];
    for (var i = 0; i < n; i++) row.push({ k: rnd() < 0.12 ? pick(Object.keys(KIND)) : pick(tr.mix) });
    F = { tr: tr, row: row, hot: 2, turn: 1, left: perk('quick') ? 3 : 2, cd: {}, sel: null, lost: {}, cont: cont, calm: false, note: '' };
    mark(); play('ev', { id: tr.id }, 1100, null, Infinity); paintFight();
  }
  function hurt(k) {
    var K = KIND[k]; F.lost[k] = (F.lost[k] || 0) + 1;
    if (k === 'money' && S.money < K.hit) bump('mood', -6); else if (k === 'car' || k === 'fuel') S[k] = Math.max(0, S[k] - K.hit); else bump(k, -K.hit);
    pops.push({ s: '−' + (k === 'money' ? '£' + K.hit : K.hit + (k === 'fuel' ? 'L' : '')), x: 60 + rnd() * 100, t: NOW + pops.length * 160, c: k === 'money' ? '#7dffb0' : k === 'fuel' ? '#ffd166' : k === 'car' ? '#ff8fab' : '#9be7ff' });
  }
  function lostText(o) { return Object.keys(o).map(function (k) { var v = o[k] * KIND[k].hit; return KIND[k].i + ' −' + (k === 'money' ? '£' + v : v + (k === 'fuel' ? 'L' : '')); }).join('  '); }
  function paintFight() {
    var ms = moves(), sel = ms.filter(function (m) { return m.id === F.sel; })[0], map = {};
    var row = F.row.map(function (t, i) {
      var ok = sel && !sel.calm && fits(sel, t);
      return '<button type="button" class="rt-tok k-' + t.k + (t.hot && !F.calm ? ' hot' : '') + (ok ? ' ok' : '') + '" data-t="' + i + '"' + (ok ? '' : ' disabled') + ' aria-label="' + B(KIND[t.k]) + (t.hot && !F.calm ? T(', about to bite', '，马上要发作') : '') + '">' + KIND[t.k].i + '</button>';
    }).join('');
    show('<div class="rt-place rt-event rt-fight"><h3>' + esc(B(F.tr.nm)) + ' <small>' + T('turn ', '第 ') + F.turn + T('', ' 回合') + '</small></h3><p class="rt-msg">' + (F.note || esc(B(F.tr))) + '</p>' +
      '<div class="rt-row">' + row + '</div><p class="rt-hint">' + (sel ? T('Now tap an icon that lights up. It clears to the right.', '再点一个亮起来的图标，会从它开始往右清。') : F.left ? T('Pick a move. ', '选一招。') + (F.calm ? T('Nothing will bite this turn.', '这回合什么都不会发作。') : T('Icons with a red edge bite at the end of the turn.', '红框的图标会在回合结束时发作。')) : T('No moves left this turn.', '这回合的招用完了。')) + ' <b>' + T('Moves left: ', '还能出招：') + F.left + '</b></p></div>' +
      '<div class="rt-acts rt-moves">' + ms.map(function (m) {
        var wait = F.cd[m.id] || 0, dis = !F.left || wait > 0 || (m.calm ? F.calm : !F.row.some(function (t) { return fits(m, t); }));
        map['m_' + m.id] = function () { if (m.calm) { F.calm = true; spent(m); F.note = T('Click. For a moment, everything waits.', '咔嚓。有那么一刻，一切都停下来等着。'); return paintFight(); } F.sel = F.sel === m.id ? null : m.id; paintFight(); };
        return btn('m_' + m.id, m.i + ' ' + esc(B(m)), wait ? T('ready in ' + wait + (wait > 1 ? ' turns' : ' turn'), wait + ' 回合后可用') : m.calm ? T('nothing bites this turn', '这回合什么都不发作') : clears(m) + (m.item ? T(' · uses left: ', ' · 剩余次数：') + m.item.u : ''), dis);
      }).join('') + '</div><div class="rt-acts rt-endturn">' + btn('end', T('End turn', '结束回合'), T('10 minutes pass', '过去 10 分钟')) + btn('plough', T('Just plough on', '硬着头皮开过去'), T('everything left bites at once', '剩下的全部立刻发作')) + '</div>');
    map.end = endTurn;
    map.plough = function () { F.row.forEach(function (t) { hurt(t.k); }); F.row = []; finish(); };
    wire(map);
    var on = panel.querySelector('[data-a="m_' + F.sel + '"]'); if (on) on.classList.add('on');
    Array.prototype.forEach.call(panel.querySelectorAll('[data-t]'), function (b) {
      var i = +b.getAttribute('data-t'), lit = function (v) { if (sel) reach(sel, i).forEach(function (j) { panel.querySelector('[data-t="' + j + '"]').classList.toggle('aim', v); }); };
      b.onmouseenter = b.onfocus = function () { lit(true); }; b.onmouseleave = b.onblur = function () { lit(false); };
      b.onclick = function () {
        if (!sel) return;
        var hit = reach(sel, i); if (!hit.length) return;
        F.row.splice(i, hit.length); spent(sel); F.note = '';
        if (!F.row.length) return finish();
        paintFight();
      };
    });
    paintHud(); paintBoot();
  }
  function spent(m) { F.left--; F.sel = null; if (m.item) useUp(m.item); else F.cd[m.id] = m.cd; }
  function endTurn() {
    var now = {}, before = F.lost; F.lost = {};
    if (!F.calm) F.row = F.row.filter(function (t) { if (t.hot) { hurt(t.k); return false; } return true; });
    now = F.lost; F.lost = before; Object.keys(now).forEach(function (k) { F.lost[k] = (F.lost[k] || 0) + now[k]; });
    S.hour += 1 / 6; F.turn++; F.left = perk('quick') ? 3 : 2; F.calm = false; F.sel = null;
    Object.keys(F.cd).forEach(function (k) { if (F.cd[k] > 0) F.cd[k]--; });
    F.note = Object.keys(now).length ? T('That cost you: ', '代价：') + lostText(now) : T('Nothing got through.', '一点都没让它得逞。');
    if (!F.row.length || S.fuel <= 0 || S.car <= 0 || S.energy <= 0) return finish();
    mark(); paintFight();
  }
  function finish() {
    var f = F, clean = !Object.keys(f.lost).length, had = points(); F = null;
    S.xp += clean ? 2 : 1; if (clean) { S.clean++; bump('mood', 10); } else bump('mood', -3);
    log(f.tr.nm.en + (clean ? ': handled without a scratch.' : ': got past it, at a price.'), f.tr.nm.zh + (clean ? '：毫发无伤地过去了。' : '：过去了，付出了点代价。'));
    paintHud(); paintBoot(); save();
    show('<div class="rt-place rt-event"><h3>' + (clean ? T('Not a scratch', '毫发无伤') : T('Through it', '总算过去了')) + '</h3><p class="rt-msg">' + esc(B(clean ? f.tr.ok : f.tr.bad)) + '</p><p class="rt-tip">' + (clean ? '💛 +10' : lostText(f.lost)) + ' · ' + T('experience ', '经验 ') + '+' + (clean ? 2 : 1) + (points() > had ? '<br>🎓 ' + T('You\'ve learned something. Choose what at the next stop.', '你学到了点东西，到下一站可以选一项本领。') : '') + '</p></div><div class="rt-acts">' + btn('on', T('Keep going', '继续开'), '') + '</div>');
    wire({ on: function () { resume(f.cont); } });
  }
  function resume(cont) { A = null; moving = true; show('<div class="rt-place"><h3>' + T('On the road', '在路上') + '</h3><p class="rt-msg rt-prog"><i><b></b></i><span></span></p></div>'); cont(); }

  // ------------------------------------------------------------------ driving
  function askDrive(to) {
    if (A && A.cb) return;
    var miles = (ADJ[S.node].find(function (a) { return a[0] === to; }) || [0, 0])[1];
    if (has('nav')) miles = Math.round(miles * 0.9);
    var speed = SLOW[to] || SLOW[S.node] ? 36 : 50, hours = miles / speed, fuel = miles / 11 * (perk('eco') ? 0.88 : 1), risk = likely({ from: S.node, to: to });
    var night = S.hour + hours > 22;
    show('<div class="rt-place"><h3>' + esc(B(N[S.node])) + ' → ' + esc(B(N[to])) + '</h3><p class="rt-msg">' + miles + ' ' + T('miles', '英里') + ' · ' + T('about ', '大约 ') + clock(hours).replace(/^0/, '') + T(' h', ' 小时') + ' · ' + T('about ', '大约 ') + Math.round(fuel) + T(' L of fuel', ' 升油') + (has('nav') ? T(' (Tom found a shortcut)', '（汤姆找到了近路）') : '') + '</p>' +
      (fuel > S.fuel ? '<p class="rt-warn">⚠️ ' + T('You don\'t have enough fuel for this.', '油不够开到那里。') + '</p>' : '') +
      (night ? '<p class="rt-warn">🌙 ' + T('You\'ll be driving after dark.', '会开到天黑以后。') + '</p>' : '') +
      (N[to].toll ? '<p class="rt-warn">💷 ' + T('London congestion charge: £15.', '伦敦拥堵费：£15。') + '</p>' : '') +
      (risk.length ? '<p class="rt-tip">👀 ' + T('Might meet: ', '路上可能遇到：') + risk.map(function (t) { return B(t.nm); }).join(T(', ', '、')) + '</p>' : '') +
      '</div><div class="rt-acts">' + btn('go', T('Drive', '出发'), '') + btn('back', T('Stay here', '留在这里'), '') + '</div>');
    wire({ go: function () { drive(to, miles, hours, fuel); }, back: function () { stop(); } });
  }
  var timer = null;
  function drive(to, miles, hours, fuel, again) {
    A = null;
    curLeg = { from: S.node, to: to, miles: miles, hours: hours, fuel: fuel, done: 0, evented: !!again };
    moving = true; paint();
    var steps = reduce ? 6 : 24, i = 0;
    show('<div class="rt-place"><h3>' + T('On the road', '在路上') + '</h3><p class="rt-msg rt-prog"><i><b></b></i><span></span></p></div>');
    var progress = function () {
      i++;
      var f = i / steps; curLeg.done = f; var b = panel.querySelector('.rt-prog b'), sp = panel.querySelector('.rt-prog span');
      if (b) b.style.width = Math.round(f * 100) + '%';
      if (sp) sp.textContent = Math.round(f * miles) + ' / ' + miles + ' ' + T('miles', '英里');
      var dh = hours / steps, df = fuel / steps;
      S.hour += dh; S.fuel -= df; S.miles += miles / steps; bump('energy', -Math.round(dh * (S.hour > 21 && !perk('owl') ? 14 : 9) * 10) / 10); S.car = clamp(S.car - miles / steps * 0.06, 0, 100);
      paintHud();
      if (S.fuel <= 0) { S.fuel = 0; return stranded('fuel'); }
      if (S.car <= 0) return stranded('car');
      if (S.energy <= 0) { S.energy = 0; return nap(); }
      if (!curLeg.evented && f >= 0.45 && rnd() < Math.min(0.85, 0.35 + miles / 160)) { curLeg.evented = true; return roadEvent(progress); }
      if (curLeg.evented && !curLeg.twice && miles >= 80 && f >= 0.8) { curLeg.twice = true; if (rnd() < 0.5) return roadEvent(progress); }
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
    var drops = [];
    S.pax.slice().forEach(function (k) {
      var p = PAX[k]; if (p.to !== to) return; drops.push(k);
      S.pax.splice(S.pax.indexOf(k), 1); S.delivered.push(k); S.money += p.pay; bump('mood', 12);
      if (k === 'nia') S.car = clamp(S.car + 15, 0, 100);
      log('Dropped ' + p.en + ' off in ' + N[to].en + '.', '把' + p.zh + '送到了' + N[to].zh + '。');
      msg += '<br>' + esc(B(p.bye)) + (p.pay ? ' ' + T('(+' + money(p.pay) + ' for fuel)', '（+' + money(p.pay) + ' 油钱）') : '');
    });
    log('Arrived in ' + N[to].en + '.', '到了' + N[to].zh + '。');
    if (deadline() && to !== 'skye') S.over = 'late';
    save(); paintHud(); play('arrive', { to: to, drop: drops, cap: T('Pulling into ', '开进了') + B(N[to]) + '…' }, 2400 + drops.length * 900, function () { stop(msg.trim()); });
  }
  function stranded(why) {
    moving = false; clearTimeout(timer); hold('broke', { why: why });
    var cost = 90, to = curLeg.to;
    var txt = why === 'fuel' ? T('The engine coughs and stops. Out of fuel on the hard shoulder.', '发动机咳了两声，停了。在应急车道上没油了。') : T('A bang, then smoke. The Jazz has had enough.', '砰的一声，然后冒烟了。Jazz 罢工了。');
    var can = S.money >= cost;
    show('<div class="rt-place"><h3>' + T('Stranded', '抛锚了') + '</h3><p class="rt-msg">' + txt + '</p></div><div class="rt-acts">' +
      btn('tow', T('Call recovery', '叫道路救援'), money(cost) + ' · ' + T('towed to ', '拖到') + esc(B(N[to])), !can) +
      (has('mech') && why === 'car' ? btn('nia', T('Let Nia have a look', '让妮雅看看'), T('free · 1 h', '免费 · 1 小时')) : '') +
      (why === 'fuel' && carry('jerry') ? btn('jerry', T('Use the jerry can', '用备用油桶'), T('free · 5 L', '免费 · 5 升')) : '') +
      (!S.momUsed ? btn('mum', T('Call Mum', '给妈妈打电话'), T('she sends £120, and a lecture', '她会转 £120，外加一顿唠叨')) : '') + '</div>' +
      (!can && S.momUsed && !(has('mech') && why === 'car') && !(why === 'fuel' && carry('jerry')) ? '<p class="rt-warn">' + T('No money, no Mum left to call…', '没钱了，妈妈也已经打过了……') + '</p>' + '<div class="rt-acts">' + btn('end', T('That\'s the end of the road', '旅程到此结束'), '') + '</div>' : ''));
    wire({
      tow: function () { S.money -= cost; S.hour += 3; if (why === 'fuel') S.fuel = 6; else S.car = 35; log('Towed to ' + N[to].en + '.', '被拖车拖到了' + N[to].zh + '。'); play('tow', { cap: T('The recovery truck arrives…', '救援车来了……') }, 2800, function () { arriveAt(to); }); },
      nia: function () { S.hour += 1; S.car = 45; log('Nia fixed the Jazz on the roadside.', '妮雅在路边修好了 Jazz。'); var lf = Math.max(0.05, 1 - (curLeg.done || 0)); moving = true; drive(to, Math.round(curLeg.miles * lf), curLeg.hours * lf, curLeg.fuel * lf, true); },
      jerry: function () { useUp(S.boot.filter(function (b) { return b.k === 'jerry'; })[0]); S.fuel = 5; S.hour += 0.2; log('Saved by the jerry can.', '靠备用油桶救了一命。'); var lf = Math.max(0.05, 1 - (curLeg.done || 0)); drive(to, Math.round(curLeg.miles * lf), curLeg.hours * lf, curLeg.fuel * lf, true); },
      mum: function () { S.momUsed = 1; S.money += 120; bump('mood', -5); log('Called Mum. She sent £120.', '给妈妈打了电话，她转来 £120。'); save(); stranded(why); },
      end: function () { S.over = 'stranded'; save(); ending(); }
    });
  }
  function nap() {
    clearTimeout(timer); moving = false; A = null;
    show('<div class="rt-place"><h3>' + T('Too tired to drive', '太累了，开不动了') + '</h3><p class="rt-msg">' + T('You pull into a lay-by and close your eyes for a bit.', '你把车停进路边的临时停车带，闭眼睡了一会儿。') + '</p></div><div class="rt-acts">' + btn('ok', T('Nap for 3 hours', '睡 3 小时'), '') + '</div>');
    wire({ ok: function () { S.hour += 3; S.energy = 45; bump('mood', -8); log('Napped in a lay-by.', '在路边停车带打了个盹。'); var leg = curLeg, left = Math.max(0.05, 1 - (leg.done || 0)); S.hour -= 3; play('nap', { cap: T('Zzz…', '呼……') }, 2600, function () { S.hour += 3; moving = true; drive(leg.to, Math.round(leg.miles * left), leg.hours * left, leg.fuel * left, true); }); } });
  }

  // ------------------------------------------------------------------ road events
  // each: when(leg) -> bool; text; options: [{label, sub, need(), run() -> message}]
  var EV = [
    { id: 'hitch', when: function () { return true; }, en: 'Someone on the verge holds a cardboard sign that just says "NORTH".', zh: '路边有人举着一块纸板，上面只写着“往北”。',
      o: [{ en: 'Give them a lift to the next stop', zh: '捎他一段', run: function () { var t = Math.round(10 + rnd() * 20); S.money += t; bump('mood', 8); return T('A chatty walker. She leaves £' + t + ' in the cup holder.', '一个话很多的徒步者，下车时在杯架里留了 £' + t + '。'); } },
        { en: 'Drive on', zh: '继续开', run: function () { bump('mood', -3); return T('You feel a little bad about it for the next ten miles.', '接下来十英里你都有点过意不去。'); } }] },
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
    { id: 'services', when: function () { return S.fuel < 14; }, en: 'The fuel light is on. A motorway services sign says 2 miles.', zh: '油灯亮了，路牌显示 2 英里外有服务区。',
      o: [{ en: 'Fill up 15 L (pricey)', zh: '加 15 升（很贵）', sub: '£27', need: function () { return S.money >= 27; }, run: function () { S.money -= 27; S.fuel += 15; S.hour += 0.3; return T('£1.79 a litre. Highway robbery, literally.', '每升 £1.79，名副其实的拦路抢劫。'); } },
        { en: 'Push on and hope', zh: '硬撑着开', run: function () { return T('You start driving very gently.', '你开始轻轻地踩油门。'); } }] },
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
    var bad = likely(curLeg); if (bad.length && (!pool.length || rnd() < 0.6)) return trouble(pick(bad), cont);
    if (!pool.length) { moving = true; return cont(); }
    var e = pick(pool); S.events[e.id] = (S.events[e.id] || 0) + 1; play('ev', { id: e.id }, 1100, null, Infinity);
    var opts = e.o.filter(function (o) { return !o.need || o.need() || !/Nia|Biscuit|妮雅|饼干/.test(o.en + o.zh); });
    show('<div class="rt-place rt-event"><h3>' + T('On the way', '路上') + '</h3><p class="rt-msg">' + esc(B(e)) + '</p></div><div class="rt-acts">' +
      opts.map(function (o, i) { return btn('o' + i, esc(B(o)), o.sub || '', o.need && !o.need()); }).join('') + '</div>');
    var map = {};
    opts.forEach(function (o, i) {
      map['o' + i] = function () {
        var r = o.run(); S.car = clamp(S.car, 0, 100); S.fuel = clamp(S.fuel, 0, 40); S.money = Math.max(-999, S.money);
        paintHud(); save();
        show('<div class="rt-place rt-event"><h3>' + T('On the way', '路上') + '</h3><p class="rt-msg">' + r + '</p></div><div class="rt-acts">' + btn('on', T('Keep going', '继续开'), '') + '</div>');
        wire({ on: function () { resume(cont); } });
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
  function score() { return S.cards.length * 10 + S.museums.length * 15 + S.delivered.length * 20 + S.clean * 8 + Math.round(S.mood / 5) + (S.over === 'made' ? 100 : 0) + Math.max(0, Math.round(S.money / 10)); }
  function ending() {
    moving = false; curLeg = null; paint(); if (!A || A.k !== 'end') hold('end', { kind: S.over });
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
      '<li>✨ ' + T('Troubles without a scratch', '毫发无伤') + ' <b>' + S.clean + '</b></li>' +
      '<li>📅 ' + T('Days', '天数') + ' <b>' + S.day + '</b></li><li>⭐ ' + T('Score', '得分') + ' <b>' + sc + '</b>' + (best ? ' <small>(' + T('best ', '最高 ') + Math.max(best, sc) + ')</small>' : '') + '</li></ul></div>' +
      '<div class="rt-acts">' + btn('again', T('Drive again', '再开一次'), T('new trip from Bristol', '从布里斯托重新出发')) + '</div>');
    wire({ again: restart });
  }
  function restart() { clearTimeout(timer); F = null; bootSel = null; A = null; curLeg = null; moving = false; S = fresh(); dayWeather(); S.weather = 'sun'; log('Left Bristol in the light-blue Jazz.', '开着浅蓝色的 Jazz 从布里斯托出发。'); save(); intro(); }
  function intro() {
    paint();
    show('<div class="rt-place"><h3>' + T('Road to Skye', '去斯凯岛的路') + '</h3><p class="rt-msg">' +
      T('There\'s a ceilidh on the Isle of Skye on the evening of day ' + LAST + '. You have a light-blue Honda Jazz, ', '第 ' + LAST + ' 天晚上，斯凯岛有一场凯利舞会。你有一辆浅蓝色的本田 Jazz、') + money(S.money) +
      T(' and a quarter of a tank. Pick each stop on the map, keep the car alive, make friends on the way, and collect as many postcards as you can.', '，还有四分之一箱油。在地图上一站一站选路，照顾好车，路上交些朋友，尽量多收集明信片。') + '</p></div>' +
      '<div class="rt-acts">' + btn('start', T('Start the engine', '发动引擎'), T('Bristol, 9:00', '布里斯托，早上 9:00')) + '</div>');
    hold('intro');
    wire({ start: function () { save(); play('start', { cap: T('Turning the key…', '拧钥匙……') }, 1400, function () { stop(T('The Jazz starts first time. A good sign.', 'Jazz 一次就打着了火，好兆头。')); }); } });
  }
  root.querySelector('.rt-reset').addEventListener('click', function () { if (confirm(T('Start a new trip? This one will be lost.', '重新开始？这一趟的进度会丢失。'))) restart(); });

  // re-render text when the site language changes
  new MutationObserver(function () { if (curLeg) { paint(); if (F) paintFight(); } else if (S.over) ending(); else if (panel.querySelector('[data-a=start]')) intro(); else stop(); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['data-lang'] });

  S = load();
  if (!S) { S = fresh(); log('Left Bristol in the light-blue Jazz.', '开着浅蓝色的 Jazz 从布里斯托出发。'); intro(); }
  else if (S.over) ending(); else stop(T('Welcome back. The Jazz is where you left it.', '欢迎回来，Jazz 还停在你离开的地方。'));
  if (/[?&]rtdebug/.test(location.search)) window.__rt = { fight: function () { return F; }, moves: moves, reach: reach, trouble: function (id) { curLeg = curLeg || { from: S.node, to: ADJ[S.node][0][0], miles: 30, hours: 1, fuel: 3, done: 0.9, evented: true }; trouble(TR.filter(function (t) { return t.id === id; })[0], function () { arriveAt(curLeg.to); }); }, play: play, hold: hold, S: function () { return S; }, set: function (o) { for (var k in o) S[k] = o[k]; } };
  requestAnimationFrame(frame);
})();
