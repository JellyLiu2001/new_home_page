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
  // every line was written for the Jazz; in another car its name and colour take the Jazz's place
  var RIDE = null;
  var T = function (en, zh) {
    var z = lang() === 'zh', s = z ? zh : en; if (!RIDE || typeof s !== 'string') return s;
    return z ? s.replace(/浅?蓝色的 ?Jazz/g, RIDE.hue.zh + '的' + RIDE.name.zh).replace(/蓝车/g, RIDE.hue.zh + '的车').replace(/^[A-Z]/.test(RIDE.name.zh) ? /Jazz/g : / ?Jazz ?/g, RIDE.name.zh)
      : s.replace(/(light-)?blue Jazz/g, RIDE.hue.en + ' ' + RIDE.name.en).replace(/Blue car/g, RIDE.hue.en.charAt(0).toUpperCase() + RIDE.hue.en.slice(1) + ' car').replace(/Jazz/g, RIDE.name.en);
  };
  var B = function (o) { return o ? T(o.en, o.zh) : ''; };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var rnd = Math.random, pick = function (a) { return a[Math.floor(rnd() * a.length)]; };
  var money = function (v) { v = Math.round(v); return (v < 0 ? '−£' : '£') + Math.abs(v); };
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
  var S, SET = { car: 'jazz', who: 'student', kit: 'mum', mum: 'some' }, META = { parts: [], ends: [] }, talking = null, sayT = null;
  // what outlives a trip: parts fitted to the car, endings found, the last choices made at the start
  try { var m0 = JSON.parse(localStorage.getItem('road-to-skye-meta')); if (m0 && m0.parts && m0.ends) { META = m0; if (m0.set) for (var sk in SET) if (window.RTStory[sk][m0.set[sk]]) SET[sk] = m0.set[sk]; } } catch (e) {}
  // cheat code ojbk, typed into the site terminal (~): the money never runs out. The real sum waits in s.cash
  function purse(s) {
    if (META.cheat) { if (s.cash == null) s.cash = s.money; Object.defineProperty(s, 'money', { get: function () { return 99999; }, set: function () {}, enumerable: true, configurable: true }); }
    else if (s.cash != null) { Object.defineProperty(s, 'money', { value: s.cash, writable: true, enumerable: true, configurable: true }); delete s.cash; }
    return s;
  }
  function saveMeta() { try { localStorage.setItem('road-to-skye-meta', JSON.stringify(META)); } catch (e) {} }
  // what is on the car: a list of parts. It was once {place: part}, one each, so then whatever else was bought and fits goes on too
  if (!Array.isArray(META.fit)) {
    var PT = window.RTStory.parts, was = META.fit || {}; META.fit = Object.keys(was).map(function (c) { return was[c]; });
    META.parts.forEach(function (k) { if (PT[k] && META.fit.indexOf(k) < 0 && !(PT[k].g && META.fit.some(function (q) { return PT[q] && PT[q].g === PT[k].g; }))) META.fit.push(k); });
  }
  function part(k) { return META.parts.indexOf(k) >= 0; }
  function fitted(k) { return META.fit.indexOf(k) >= 0; }
  function clash(k) { var g = TALE.parts[k].g; return g ? META.fit.filter(function (q) { return q !== k && TALE.parts[q] && TALE.parts[q].g === g; })[0] : null; }
  function withPart(k) { var o = clash(k); return META.fit.filter(function (q) { return q !== o && q !== k; }).concat(k); }
  // the car of this trip (S.car is its condition)
  function ride() { return TALE.car[S.ride] || TALE.car.jazz; }
  function setRide() { RIDE = S.ride === 'jazz' ? null : ride(); }
  function seatW() { return ride().seats > 3 ? 28 : 42; } // how far apart the faces on the dashboard are
  function lug(p) { return Math.max(0, LUG[p][1] - (ride().stow || 0)); }
  function mod(e) { var n = S && ride().e[e] || 0; META.fit.forEach(function (k) { var p = TALE.parts[k]; if (p && p.e[e]) n += p.e[e]; }); return n; }
  function pct(e) { return 1 + mod(e) / 100; }
  function tank() { return 40 + mod('tank'); }
  function trait(k) { return !!S && S.traits.indexOf(k) >= 0; }
  function fresh() {
    var w = TALE.who[SET.who], kt = TALE.kit[SET.kit], u = { often: 2, some: 1, rare: 1 }[SET.mum];
    return upgrade({ ride: SET.car, day: 1, hour: 9, node: 'bristol', fuel: 24, money: w.money + kt.money + (SET.mum === 'rare' ? 30 : 0), energy: w.energy || 100, mood: 70, car: 85, miles: 0, xp: w.xp || 0, traits: w.trait ? [w.trait] : [], who: SET.who, mum: SET.mum, mumLeft: u,
      boot: kt.boot.map(function (k) { return { k: k, u: ITEM[k].uses || 1 }; }),
      seen: { bristol: 1 }, cards: [], museums: [], pax: [], delivered: [], jobsDay: {}, ate: 0, log: [], weather: 'sun', over: null, events: {}, slept: 0 });
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function load() { try { var j = JSON.parse(localStorage.getItem(KEY)); if (j && j.node && N[j.node]) return mend(j); } catch (e) {} return null; }
  // a save with holes in it, or from another version: what is missing comes from a fresh trip, what nobody knows is dropped
  function mend(j) {
    var base = fresh(), known = function (o) { return function (k) { return !!o[k]; }; }, k;
    for (k in base) if (k !== 'over' && (j[k] == null || typeof j[k] !== typeof base[k] || Array.isArray(j[k]) !== Array.isArray(base[k]))) j[k] = base[k];
    j.pax = j.pax.filter(known(PAX)); j.delivered = j.delivered.filter(known(PAX)); j.close = j.close.filter(known(PAX)); j.stems = j.stems.filter(known(BLM.all)); j.boot = j.boot.filter(function (b) { return b && ITEM[b.k]; }); j.cards = j.cards.filter(known(N)); j.museums = j.museums.filter(known(MUSEUMS)); j.perks = j.perks.filter(known(PERK)); j.traits = j.traits.filter(known(TALE.trait));
    for (k in j.fl) if (!BLM.all[k]) delete j.fl[k];
    j.path = j.path.filter(function (e) { return e && N[e[0]] && N[e[1]]; }); if (j.over && !TALE.ends[j.over]) j.over = null;
    return upgrade(j);
  }
  function log(en, zh) { S.log.unshift({ d: S.day, en: en, zh: zh }); S.log = S.log.slice(0, 40); }
  function has(skill) { return S.pax.some(function (p) { return PAX[p].skill === skill; }); }
  function dayWeather() {
    var r = N[S.node].r, wet = r === 'high' || r === 'lakes' || r === 'wales' ? 0.45 : 0.28;
    S.weather = rnd() < wet ? 'rain' : rnd() < 0.4 ? 'cloud' : 'sun';
  }
  function clock(h) { var hh = Math.floor(h), mm = Math.round((h - hh) * 60); if (mm === 60) { hh++; mm = 0; } return (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm; }
  function bump(k, v) {
    if (k === 'mood' && v < 0 && has('dog')) v = Math.round(v / 2);
    if (k === 'mood' && v < 0 && trait('loose')) v = Math.round(v * 0.67);
    if (k === 'mood' && v < 0 && mod('calm')) v = Math.round(v * (1 - mod('calm') / 100));
    if (k === 'mood' && v > 0 && S.mood + v > 80) { var low = Math.max(0, 80 - S.mood); v = Math.ceil(low + (v - low) / 2); } // already happy: the rest counts half
    var was = S[k]; S[k] = clamp(was + v, 0, k === 'fuel' ? tank() : k === 'money' ? 99999 : 100); return S[k] - was; // what really changed
  }
  function spend(h) { S.hour += h; bump('energy', -Math.round(h * 4)); bump('mood', -Math.round(h * 1.5)); }
  // six in the morning is another day, whether you slept or not
  function dawn() { while (S.hour >= 30) { S.hour -= 24; S.day++; S.jobsDay = {}; if (!curLeg) dayWeather(); } }
  // what has to be paid whether you have it or not: takes what is there, and the rest out of your mood
  function charge(v) { var got = Math.min(v, Math.max(0, S.money)); S.money -= got; if (got < v) bump('mood', -8); return got; }
  var LAST = 5, LATE = 7;
  function deadline() { return S.day > LAST || (S.day === LAST && S.hour > 20); }

  // ------------------------------------------------------------------ scene (drawn by rt-art.js, one hard pixel at a time)
  var cv = $('.rt-scene'), ART = window.RTArt(cv), TOWN = window.RTTown(ART), WAY = window.RTWay(ART, TOWN), SND = window.RTSound, BLM = window.RTBloom(ART), TALE = window.RTStory, ENV = ART.E, g = ART.g, W = ART.W, H = ART.H;
  var scroll = 0, moving = false, lastT = 0, NOW = 0, visH = 9, shakeT = -999, speed = 0;
  var GY = ART.GY, RY = ART.RY, CARX = 66, cc = ART.cc, R = ART.R, C = ART.C, P = ART.P, L = ART.L, TX = ART.TX, TXo = ART.TXo, lerp = ART.lerp;
  function seg(p, a, b) { return clamp((p - a) / (b - a), 0, 1); }
  function easeO(p) { return 1 - (1 - p) * (1 - p) * (1 - p); }
  var IMG = {};
  function img(src) { if (!IMG[src]) { var i = new Image(); i.src = src; IMG[src] = i; } return IMG[src]; }
  function sky(h, t, sc) { ENV.weather = S.weather; ENV.wet = S.weather === 'rain'; ENV.place = placeNo(curLeg ? curLeg.from : S.node || 'bristol'); ART.sky(h, t, sc); }
  var hills = ART.hills, verge = ART.verge, road = ART.road;
  function rainFx(t, heavy) { if (S.weather === 'rain' || heavy) ART.rain(t, heavy); }
  // the road outside, wherever the car is right now
  function placeNo(id) { var n = 0; for (var i = 0; i < id.length; i++) n += id.charCodeAt(i) * (i + 1); return n % 17; }
  function land(t, still) {
    var r = N[curLeg ? curLeg.from : S.node].r, seed = (curLeg ? curLeg.from : S.node).length;
    ENV.road = curLeg ? curLeg.kind : 'a'; sky(visH, t, scroll); 
    var leg = curLeg, reg = function () { return ENV.next && scroll - ENV.nextAt > 120 ? ENV.next : r; };
    if (leg) { ENV.beside = ENV.clear ? null : function () { WAY.side(leg, scroll, reg); }; TOWN.region = reg; }
    hills(r, seed, scroll); if (leg) WAY.far(leg, scroll, reg); verge(r, scroll); ENV.beside = null; road(scroll); if (leg) WAY.over(leg, scroll, reg);
    if (leg) BLM.line(Math.round(bloom() * 44), scroll * 1.3, GY + 4, RY - 1, reg(), S.stems);
    if (!still) ART.front(r, scroll);
  }
  // how much is in flower beside the road, 0 to 1: more with every flower picked and every kindness done
  function bloom() { return Math.min(1, 0.12 + (kinds() * 2 + S.picked + S.delivered.length * 3 + S.close.length * 3 + S.given * 2) / 48); }
  function kinds() { return Object.keys(S.fl).length; }

  // ---- people and the car
  function lookOf(c) { for (var k in PAX) if (PAX[k].col === c) return ART.LOOK[k]; return null; }
  function person(x, feet, o) { o = o || {}; var l = !o.col ? ART.LOOK.jelly : lookOf(o.col); if (l) { o.skin = l.skin; o.style = l.style; o.beard = l.extra === 'beard'; o.extra = l.extra; } ART.person(x, feet, o); }
  function driver() { var l = ART.LOOK.jelly; return { x: ART.CARS[S.ride].driver, skin: l.skin, hair: l.hair, col: l.col, style: l.style }; }
  function onCar(x, y, u, v) { return ART.carAt(x, y, u, v, ART.CARK * (ART.CARS[S.ride].size || 1)); } // where a point of the car (66 long, roof at 0, ground at 28.5) is in the picture
  function drawJazz(x, y, o) {
    o = o || {}; var going = moving && o.bob == null, ks = (o.pax || S.pax), V = ART.CARS[S.ride], seats = V.seats, hd = o.noDriver ? [] : [driver()];
    ks.slice(0, seats.length).forEach(function (k, i) { var l = ART.LOOK[k] || {}; hd.push({ x: seats[i], dog: PAX[k].dog, skin: l.skin, hair: l.hair, style: l.style, beard: l.extra === 'beard', col: l.col, sleep: dozing(k) }); });
    hd.forEach(function (h, i) { h.up = o.sing && Math.sin(NOW / 120 + i * 2) > 0 ? -1 : 0; });
    var bump2 = going ? (Math.sin(NOW / 90) > 0.6 ? 1 : 0) + ((Math.floor(scroll) % 173) < 5 ? -1 : 0) : Math.round(o.bob || 0);
    var tail = onCar(x, y, -1, 22), nose = onCar(x, y, 60, 6);
    if (going) puff(tail[0], tail[1], NOW, 3, '#cfd3da');
    ART.jazz(x, y + bump2, { ride: S.ride, tilt: o.tilt, door: o.door, bonnet: o.bonnet, brake: o.brake, fog: o.fog, flat: o.flat, hazard: o.hazard, lights: o.lights, lift: o.lift, off: o.off || o.lift || o.fog, spin: o.spin != null ? o.spin : scroll / 5, fit: META.fit }, hd);
    if (o.smoke) for (var s = 0; s < 5; s++) { var ph = ((NOW / 1100 + s / 5) % 1); g.globalAlpha = 0.7 * (1 - ph); C(nose[0] + ph * 8 + Math.sin(ph * 9 + s) * 2, nose[1] - ph * 34, 2 + ph * 7, s % 2 ? '#d8d8dc' : '#b4b6be'); g.globalAlpha = 1; }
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
  function banner(s, p, col) { if (p <= 0) return; var y = lerp(-14, 29, easeO(seg(p, 0, 0.3))); g.fillStyle = col || '#1f6b3a'; var w = Math.min(W - 20, s.length * 7 + 26); g.fillRect(W / 2 - w / 2, y - 9, w, 18); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.strokeRect(W / 2 - w / 2 + 1.5, y - 7.5, w - 3, 15); TX(s, W / 2, y + 0.5, '#fff', 10); }

  // ---- landmarks (one per town)
  function water(y, h) { var a = cc('#5b8fc0'), b = cc('#4a7cae'), c = cc('#b4d4ec'); for (var j = 0; j < h; j++) { R(0, y + j, W, 1, a); ART.dots(0, y + j, W, 1, b, 0.15 + j / h * 0.6); } for (var i = 0; i < 26; i++) R((i * 47 + Math.sin(NOW / 900 + i) * 5) % W, y + 1 + (i * 7) % Math.max(1, h - 1), 4 + i % 5, 1, i % 3 ? c : a); }
  function windows(x, y, cols, rows, dx, dy, c) { for (var i = 0; i < cols; i++) for (var j = 0; j < rows; j++) R(x + i * dx, y + j * dy, 2, 3, ENV.night && (i + j) % 3 ? '#ffd77a' : c); }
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
      if (kind === 'flat') { mount(cx + 46, 56, GY, 86, ['#8fb060', '#6d8e50', '#4e6e44']); mount(cx - 26, 44, GY, 96, ['#a0bc68', '#7a9a54', '#567648']); R(cx - 40, 44, 28, 2, cc('#b8cc80')); }
      else if (kind === 'snow') { mount(cx + 74, 58, GY, 70, ['#8a96a0', '#6a7682', '#4c5866'], 12); mount(cx - 74, 64, GY, 60, ['#8a96a0', '#6a7682', '#4c5866'], 6); mount(cx, 26, GY, 104, ['#96a2aa', '#727e8a', '#515d6c'], 26); }
      else if (kind === 'ridge') { mount(cx + 60, 62, GY, 90, ['#a8b464', '#869250', '#666f42']); mount(cx - 20, 50, GY, 110, ['#b4c06c', '#909c56', '#6c7646']); R(cx - 34, 53, 3, 3, cc('#d8c9a0')); }
      else { mount(cx - 66, 34, GY, 62, ['#9aa060', '#6e744c', '#4a5240']); mount(cx + 66, 36, GY, 62, ['#9aa060', '#6e744c', '#4a5240']); mount(cx, 24, GY, 60, ['#aab068', '#7a8052', '#525a44'], 7); for (var w = 0; w < 30; w++) R(cx - 32 + Math.sin(w / 3) * 1.4, 72 + w, 1, 1, cc((w + Math.floor(NOW / 120)) % 4 ? '#e6eef6' : '#b8c8d8')); }
      for (var i = 0; i < 7; i++) { R(cx - 20 + i * 7 + Math.sin(i) * 4, 98 - i * 6, 4, 1, cc('#d8c9a0')); }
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
        if (ENV.night) { R(x + 7, 89, 5, 5, '#ffd77a'); }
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
      for (var i = 0; i < 9; i++) { g.fillStyle = ENV.night && i % 2 ? '#ffd77a' : cc('#3a2a2a'); g.beginPath(); g.arc(cx - 80 + i * 20, 72, 5, Math.PI, 0); g.fill(); R(cx - 85 + i * 20, 72, 10, 8, g.fillStyle); }
      water(100, 8); boat(((NOW * 0.012) % (W + 60)) - 40, 99, '#2f6b3f');
    },
    tudor: function (cx, walls) {
      [-70, -24, 22].forEach(function (dx, i) {
        var x = cx + dx; R(x, 66, 42, 42, cc('#f3ede0')); R(x - 3, 66, 48, 3, cc('#2a2220')); P([x - 4, 66, x + 21, 46, x + 46, 66], cc('#6a4a3a'));
        for (var k = 0; k < 6; k++) R(x + k * 8, 66, 2, 42, cc('#2a2220')); R(x, 86, 42, 2, cc('#2a2220'));
        L(x, 70, x + 16, 86, cc('#2a2220'), 1.5); L(x + 42, 70, x + 26, 86, cc('#2a2220'), 1.5);
        R(x + 10, 92, 8, 7, ENV.night ? '#ffd77a' : cc('#4a5a6a')); R(x + 26, 92, 8, 7, cc('#4a5a6a'));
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
      if (ENV.night) for (var k = 0; k < 10; k++) C(cx - 66 + k * 4.5, 40 + k * 6.5, 1, ['#ff5d73', '#ffd166', '#9be7ff'][k % 3]);
    },
    lake: function (cx, kind) {
      mount(cx + 64, 40, 86, 92, ['#8aa872', '#64865e', '#46664e']); mount(cx - 60, 50, 86, 84, ['#94b078', '#6c8e62', '#4c6c50']); water(84, 24);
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
      for (var i = 0; i < 16; i++) { var x = cx - 230 + i * 22; R(x, 58, 6, 50, cc('#b8b0a2')); }
      R(0, 54, W, 5, cc('#b8b0a2'));
      for (var j = 0; j < 15; j++) { g.fillStyle = cc('#b8b0a2'); g.beginPath(); g.moveTo(cx - 224 + j * 22, 59); g.quadraticCurveTo(cx - 216 + j * 22, 68, cx - 208 + j * 22, 59); g.fill(); }
      var tx = ((NOW * 0.03) % (W + 160)) - 120;
      R(tx, 44, 22, 10, '#7a1e22'); R(tx + 22, 40, 10, 14, '#2a2a2a'); R(tx + 25, 34, 4, 6, '#2a2a2a'); R(tx - 30, 44, 28, 10, '#7a1e22'); R(tx - 60, 44, 28, 10, '#7a1e22');
      for (var k = 0; k < 6; k++) C(tx - 54 + k * 14, 54, 2, '#222');
      puff(tx + 27, 32, NOW, 5, '#eeeeee');
    },
    storr: function (cx) {
      mount(cx + 78, 24, GY, 74, ['#6c6c62', '#50524c', '#383a3a']); mount(cx - 30, 60, GY, 130, ['#8a9c58', '#6c7e4a', '#50623e']);
      P([cx - 6, 64, cx - 2, 26, cx + 3, 22, cx + 8, 30, cx + 12, 64], cc('#5a5a54')); P([cx + 18, 64, cx + 22, 46, cx + 27, 48, cx + 30, 64], cc('#4a4a46'));
      R(cx - 3, 30, 3, 32, cc('#7a7a70'));
      for (var i = 0; i < 4; i++) R(cx - 60 + i * 10, 90 - i * 6, 3, 1, cc('#d8c9a0'));
    }
  };
  var LMK = { bristol: ['suspension'], bath: ['classical'], cardiff: ['castle'], brecon: ['peak', 'flat'], cheltenham: ['terrace'], cotswolds: ['cottages'], swindon: ['roundabout'],
    oxford: ['dome'], london: ['towerbridge'], birmingham: ['canal'], shrewsbury: ['tudor'], llangollen: ['aqueduct'], eryri: ['peak', 'snow'], chester: ['tudor', 1],
    liverpool: ['dock'], manchester: ['mill'], peak: ['peak', 'ridge'], sheffield: ['glasshouse'], leeds: ['arcade'], yorkshire: ['cathedral'], blackpool: ['btower'],
    lakes: ['lake'], durham: ['cathedral', 1], newcastle: ['arch'], edinburgh: ['castle', 1], glasgow: ['kelvingrove'], lochlomond: ['lake'], glencoe: ['peak', 'three'],
    fortwilliam: ['viaduct'], inverness: ['lake', 'ness'], skye: ['storr'] };

  function landmark(k, over) { var lm = LMK[k]; if (TOWN.mark(k, mount, over)) return; ENV.shade = true; if (lm) LM[lm[0]](222, lm[1]); ENV.shade = false; }
  // a town: sky, hills, its landmark, road
  function town(k, t, h, opt) {
    opt = opt || {}; ENV.next = null; ENV.road = 'a';
    sky(h == null ? visH : h, t, 0);
    var n = N[k]; hills(n.r, k.length * 1.3, 0, true);
    landmark(k);
    verge(n.r, 0, true); road(0, false); R(0, RY, W, 3, cc('#a4a6ae')); R(0, RY + 3, W, 1, cc('#6a6d78'));
    TOWN.near(k); TOWN.kerb(k);
  }
  // people out for a walk, so a town is never quite still
  function passers(t) { TOWN.folk(S.node, t, RY + 1, S.weather === 'rain', visH > 22 || visH < 7 ? 1 : 9); }
  function stopScene(t) { town(S.node, t); passers(t); TOWN.passing(S.node, t, RY + 8); drawJazz(CARX, RY - 12, { bob: 0 }); if (S.picked) BLM.line(Math.round(bloom() * 26), 0, H - 4, H - 1, N[S.node].r, S.stems); rainFx(t); }
  function driveScene(t) { land(t, true); if (moving) WAY.traffic(curLeg, t, moving); drawJazz(92, RY - 12); ART.front(N[curLeg.from].r, scroll); wild.paint(t); rainFx(t); }

  // ---- vehicles for museums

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
  function room(wall, floor) { ENV.tint = [1, 1, 1]; ENV.night = false; R(0, 0, W, 112, wall); for (var i = 0; i < W; i += 20) R(i, 0, 1, 110, '#0000000c'); ART.dots(0, 0, W, 16, '#000000', 0.12); ART.dots(0, 92, W, 18, '#000000', 0.12); R(0, 104, W, 6, '#00000030'); R(0, 110, W, 2, '#00000060'); R(0, 112, W, 38, floor); for (var y = 118; y < H; y += 9) R(0, y, W, 1, '#00000022'); for (i = 0; i < 24; i++) R((i * 53) % W, 112 + (i % 4) * 9, 1, 7, '#00000022'); }
  function winView(x, y, w, h, hr) { var sk = ART.lightAt(hr, S.weather).s, grd = g.createLinearGradient(0, y, 0, y + h); grd.addColorStop(0, sk[0]); grd.addColorStop(1, sk[2]); g.fillStyle = grd; g.fillRect(x, y, w, h); P([x, y + h, x, y + h * 0.7, x + w * 0.4, y + h * 0.55, x + w, y + h * 0.75, x + w, y + h], cc('#5f8a58')); R(x + w / 2 - 1, y, 2, h, '#e8e0d0'); R(x, y + h / 2 - 1, w, 2, '#e8e0d0'); g.strokeStyle = '#e8e0d0'; g.lineWidth = 3; g.strokeRect(x, y, w, h); R(x - 3, y + h + 1, w + 6, 3, '#b8a890'); }

  // ---- event props
  function cone(x, y) { R(x - 5, y - 1, 11, 2, cc('#d8601a')); P([x - 4, y - 1, x, y - 12, x + 1, y - 12, x + 5, y - 1], cc('#ff7a1a')); R(x - 2, y - 8, 5, 3, cc('#ffffff')); }
  function tractor(x, y, go) { var a = NOW / (go > 0 ? 80 : 400); R(x + 6, y - 19, 30, 12, cc('#3f8a3a')); R(x + 6, y - 19, 30, 2, cc('#6ab45a')); R(x + 22, y - 36, 17, 18, cc('#2f6e2c')); R(x + 24, y - 34, 13, 11, cc('#9fc8d8')); R(x + 28, y - 31, 5, 5, '#f2c9a0'); R(x + 27, y - 33, 7, 2, cc('#6a5a3a')); R(x + 5, y - 15, 2, 5, '#fff3c4'); [[33, -5, 11], [9, -2, 7]].forEach(function (w) { C(x + w[0], y + w[1], w[2], '#1b1c21'); C(x + w[0], y + w[1], w[2] * 0.5, cc('#e8c84a')); for (var i = 0; i < 4; i++) R(x + w[0] + Math.cos(a + i * 1.57) * w[2] * 0.8, y + w[1] + Math.sin(a + i * 1.57) * w[2] * 0.8, 2, 2, cc('#4a4c54')); }); R(x + 13, y - 30, 2, 11, cc('#4a4c54')); puff(x + 14, y - 31, NOW, 4, '#7a7c84'); }
  function stag(x, y, t, out, cross) {
    x = Math.round(x); y = Math.round(y); var a = cc('#9a5a30'), b = cc('#7a4424'), c = cc('#5e321a'), h = cc('#ecdfc2'), nod = cross ? 6 : Math.sin(t / 900) > 0.6 ? 2 : 0, w = out ? Math.sin(t / 110) * 3 : cross && Math.sin(t / 100) > 0 ? 2 : 0, q = function (u, v, m, n, k) { R(x + u, y + v, m, n, k); };
    q(3 + w, -15, 3, 15, c); q(25 - w, -15, 3, 15, c); q(0 - w, -15, 3, 15, b); q(21 + w, -15, 3, 15, b);
    q(-2, -29, 32, 13, a); q(0, -31, 27, 3, a); q(-1, -18, 30, 3, b); q(28, -27, 4, 6, cc('#f2e4c8')); q(-4, -33, 9, 13, b); q(-7, -38 + nod, 8, 12, a); q(-16, -42 + nod, 13, 8, a); q(-18, -39 + nod, 4, 5, b); q(-19, -38 + nod, 2, 2, '#1d1c22'); q(-10, -41 + nod, 2, 2, '#111'); q(-4, -44 + nod, 4, 3, b);
    [[-9, -1], [-5, 1]].forEach(function (k) { var X = x + k[0], Y = y - 42 + nod, d = k[1]; [[0, 0, 5, -12], [5, -12, 3, -24], [2, -5, -5, -10], [5, -12, 12, -17], [4, -18, 9, -25]].forEach(function (l) { L(X + d * l[0], Y + l[1], X + d * l[2], Y + l[3], h, l[1] > -6 ? 2 : 1); }); });
    if (cross) { TXo('!', x - 12, y - 74, '#ff5d73', 12); }
  }
  // what each move looks like
  var moveFx = null;
  function moveScene(m, p, t, x, id) {
    var y = RY - 12, u = Math.sin(p * Math.PI), i, eng = onCar(x, y, 62, 8);
    if (m.id === 'breath') { for (i = 0; i < 4; i++) { g.globalAlpha = (1 - p) * 0.7; C(x + 66 + p * 30 + i * 6, y + 2 - i * 2, 2 + p * 4, '#eaf4fa'); } g.globalAlpha = 1; }
    else if (m.id === 'nia' || m.id === 'ear' || m.k === 'tape' || m.k === 'wheel') { person(x + 98, RY + 23, { col: m.id === 'nia' ? PAX.nia.col : null, hair: m.id === 'nia' ? PAX.nia.hair : null, arm: 'fwd', dir: -1 }); for (i = 0; i < 6; i++) { var q = (t / 260 + i / 6) % 1; R(eng[0] + Math.cos(i * 2.2) * q * 14, eng[1] + Math.sin(i * 1.7) * q * 10 + q * 6, 1, 1, '#ffd166'); } }
    else if (m.id === 'tom') { var w = Math.round(u * 26); R(x + 32 - w, y - 34, w * 2, 26, '#f2e8c8'); if (w > 18) { L(x + 14, y - 16, x + 26, y - 26, '#d8483a', 1); L(x + 26, y - 26, x + 38, y - 20, '#d8483a', 1); L(x + 38, y - 20, x + 50, y - 30, '#d8483a', 1); R(x + 12, y - 28, 8, 5, '#8fc0e0'); R(x + 40, y - 14, 9, 3, '#8fbe58'); C(x + 50, y - 30, 2, '#d8483a'); } }
    else if (m.id === 'mei') { if (p < 0.18) { g.globalAlpha = reduce ? 0.2 : 0.75 * (1 - p / 0.18); R(0, 0, W, H, '#fff'); g.globalAlpha = 1; } g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.globalAlpha = 1 - p; g.strokeRect(160, 58, 130, 84); g.globalAlpha = 1; }
    else if (m.id === 'priya') { for (i = 0; i < 3; i++) { var a = clamp(p * 1.6 - i * 0.2, 0, 1); if (a > 0 && a < 1) { var fx = x + 24 + a * 22, fy = y - Math.sin(a * Math.PI) * 26; C(fx, fy, 4, '#e8a33a'); R(fx - 2, fy - 2, 3, 1, '#ffd38a'); R(fx, fy - 9 - a * 3, 1, 3, '#ffffff'); } } }
    else if (m.id === 'callum') { notes(x + 26, y - 4, t, 7); if (id === 'sheep') notes(230, RY - 6, t, 4); }
    else if (m.id === 'ted') { R(x - 6 + p * 40, y - 40, 34, 10, '#2b4f8f'); R(x + 20 + p * 40, y - 46, 8, 6, '#2b4f8f'); R(x - 6 + p * 40, y - 32, 34, 2, '#c8323a'); for (i = 0; i < 4; i++) C(x + i * 9 + p * 40, y - 29, 3, '#7a1e22'); puff(x + 24 + p * 40, y - 48, t, 5, '#fff'); }
    else if (m.id === 'biscuit') { var bx = p < 0.5 ? lerp(x + 40, id === 'sheep' || id === 'stag' ? 196 : x + 96, p * 2) : lerp(id === 'sheep' || id === 'stag' ? 196 : x + 96, x + 40, p * 2 - 1); ART.dog(bx, RY + 24 - Math.abs(Math.sin(t / 70)) * 3, { walk: t / 50, dir: p < 0.5 ? 1 : -1, bark: p > 0.35 && p < 0.6 }); }
    else if (m.id === 'haggle') { R(x + 60, y - 30, 26, 16, '#fffdf6'); P([x + 62, y - 15, x + 70, y - 15, x + 60, y - 6], '#fffdf6'); C(x + 68, y - 22, 2, '#d8483a'); C(x + 72, y - 22, 2, '#d8483a'); P([x + 66, y - 21, x + 74, y - 21, x + 70, y - 16], '#d8483a'); }
    else if (m.i && m.id !== 'steady' && m.id !== 'ease') TXo(m.i, x + 32 + p * 60, y - 6 - u * 28, '#fff', 14);
    if (m.id === 'ease') puff(x - 4, y + 22, t, 5, '#e8e8ec');
  }
  function board(x, y, w, h, bg, lines, fg) { R(x + w / 2 - 1, y + h, 2, Math.max(0, RY - 7 - y - h), cc('#8a8f98')); R(x, y, w, h, cc(bg)); g.strokeStyle = cc(fg || '#fff'); g.lineWidth = 1; g.strokeRect(x + 1, y + 1, w - 2, h - 2); lines.forEach(function (s, i) { TX(s, x + w / 2, y + h / 2 + (i - (lines.length - 1) / 2) * 9 + (lines.length > 1 ? 0 : 1), cc(fg || '#fff'), 8); }); }
  // a mountain with a lit side, a dark side and gullies
  function mount(x, top, base, hw, cs, snow) { cs = cs.map(cc); var sn = [cc('#f2f5fb'), cc('#b8c6dc')]; for (var y = Math.round(top); y < base; y++) { var d = y - top, w = d / (base - top), l = Math.round(hw * Math.pow(w, 0.86) + Math.sin(y * 0.9) * 1.2 + Math.sin(y * 0.23 + x) * 3), r = Math.round(hw * 1.08 * Math.pow(w, 0.92) + Math.sin(y * 0.7 + 2) * 1.4), ridge = Math.sin(y * 0.31) * 3 + Math.sin(y * 0.11 + x) * 7 * w; for (var i = -l; i <= r; i++) { var gully = Math.sin((i + (i < ridge ? d : -d) * 0.55) * 0.42 + Math.sin(d * 0.2)) , b = ((i * 7 + y * 13) & 3) / 4, lit = i < ridge, k = lit ? (gully + b * 0.7 > 0.75 ? 1 : 0) : (gully + b * 0.7 > 0.55 ? 1 : 2), sw = snow && d < snow * (0.6 + (gully + 1) * 0.35); R(x + i, y, 1, 1, sw ? sn[lit ? 0 : 1] : cs[k]); } } }
  function hills0(r) { var a = ENV.weather; hills(r, 8, 0, true); ENV.weather = a; }
  // ---- every animation: f(p 0..1, t ms, data)
  var DRAW = {
    start: function (p, t) { stopScene(t); puff(CARX - 18, RY + 16, t, 4, '#bbb'); if (Math.floor(p * 6) % 2) drawJazz(CARX, RY - 12, { bob: p < 0.4 ? Math.sin(t / 30) * 0.6 : 0, lights: true }); banner(T('Brrrm!', '轰——'), p, '#c8323a'); },
    arrive: function (p, t, d) {
      town(d.to, t);
      var q = easeO(seg(p, 0, 0.45)), x = lerp(-120, CARX, q), drops = d.drop || [];
      var inCar = S.pax.concat(drops.filter(function (k, i) { return p < 0.5 + i * 0.12; }));
      drawJazz(x, RY - 12, { pax: inCar, bob: q < 1 ? Math.sin(t / 90) * 0.6 : 0, spin: x / 4, door: drops.length && p > 0.48 && p < 0.5 + drops.length * 0.12 + 0.05 });
      drops.forEach(function (k, i) { var s = seg(p, 0.5 + i * 0.12, 1); if (s <= 0) return; person(CARX + 52 + s * 140 + i * 14, RY + 21, { col: PAX[k].col, hair: PAX[k].hair, dog: PAX[k].dog, walk: t / 90, arm: s > 0.3 ? 'wave' : null }); });
      if (q >= 1 && !drops.length) puff(CARX - 18, RY + 16, t, 2, '#ccc');
      banner(T('Welcome to ', '欢迎来到') + B(N[d.to]), seg(p, 0.25, 1));
      rainFx(t);
    },
    sight: function (p, t, d) {
      town(S.node, t); drawJazz(CARX, RY - 12, { bob: 0, noDriver: true });
      var walk = seg(p, 0, 0.3), jx = lerp(CARX + 46, CARX + 104, walk);
      person(jx, RY + 21, { walk: walk < 1 ? t / 90 : null, arm: walk >= 1 ? 'up' : null });
      if (walk >= 1) R(jx + 4, RY - 13, 8, 6, '#222');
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
      WAY.inside('hall');
      var on = seg(p, 0.05, 0.3);
      for (var i = 0; i < 3; i++) { g.globalAlpha = 0.22 * on; P([60 + i * 100, 0, 30 + i * 100, 112, 100 + i * 100, 112], '#fff3c4'); g.globalAlpha = 1; R(58 + i * 100, 0, 6, 4, '#888'); }
      g.globalAlpha = 0.35 + on * 0.65; R(44, 108, 244, 5, '#c8c2d0'); R(44, 113, 244, 3, '#8a8494'); WAY.show(d.m, W / 2 + 6, 108); g.globalAlpha = 1;
      var walk = seg(p, 0.15, 0.55); person(lerp(-10, 52, walk), 142, { s: 2.6, walk: walk < 1 ? t / 90 : null, arm: walk >= 1 ? 'fwd' : null });
      if (d.ted) person(lerp(-30, 26, walk), 142, { s: 2.6, col: PAX.ted.col, hair: PAX.ted.hair, walk: walk < 1 ? t / 90 : null, arm: walk >= 1 ? 'wave' : null });
      var st = seg(p, 0.65, 0.8);
      if (st > 0) { g.save(); g.translate(W - 58, 34); g.rotate(-0.25); g.scale(lerp(2.4, 1, st), lerp(2.4, 1, st)); g.globalAlpha = st; g.strokeStyle = '#ff5d73'; g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, 20, 0, 7); g.stroke(); g.lineWidth = 1; g.beginPath(); g.arc(0, 0, 16, 0, 7); g.stroke(); TX('★', 0, -7, '#ff5d73', 9); TX(T('VISITED', '已参观'), 0, 5, '#ff5d73', 7); g.restore(); g.globalAlpha = 1; }
    },
    fuel: function (p, t, d) {
      sky(visH, t, 0); hills(N[S.node].r, 3, 0, true); verge(N[S.node].r, 0, true); road(0, false); WAY.forecourt(S.node, t);
      R(22, 114, 42, 4, '#6a707c'); R(24, 62, 38, 53, '#eceef0'); R(58, 62, 4, 53, '#b8bec6'); R(24, 62, 38, 7, '#d8323a'); R(24, 62, 38, 1, '#ff7a70'); R(28, 99, 7, 8, '#2f8a5a'); R(38, 99, 7, 8, '#1b1c21'); R(48, 99, 7, 8, '#e8a02c'); R(27, 73, 32, 23, '#1b1c21');
      var l = d.l * easeO(seg(p, 0.15, 0.9)), c = d.cost * easeO(seg(p, 0.15, 0.9));
      TX(l.toFixed(1) + 'L', 43, 79, '#7dffb0', 8); TX('£' + c.toFixed(c < 10 ? 2 : 1), 43, 90, '#ffd166', 8);
      drawJazz(102, RY - 12, { bob: 0 }); var cap = onCar(102, RY - 12, 5.8, 13);
      g.strokeStyle = '#222'; g.lineWidth = 2; g.beginPath(); g.moveTo(62, 92); g.quadraticCurveTo(70, 132, cap[0] - 6, cap[1]); g.stroke(); R(cap[0] - 6, cap[1] - 2, 8, 4, '#333');
      C(270, 60, 22, '#fffdf6'); g.strokeStyle = '#1b1c21'; g.lineWidth = 2; g.beginPath(); g.arc(270, 60, 22, Math.PI * 0.85, Math.PI * 2.15); g.stroke();
      var fr = (S.fuel - d.l + l) / 40, a = Math.PI * 0.85 + fr * Math.PI * 1.3; L(270, 60, 270 + Math.cos(a) * 18, 60 + Math.sin(a) * 18, '#d8323a', 2); TX('E', 255, 70, '#1b1c21', 7); TX('F', 285, 70, '#1b1c21', 7); 
      if (p > 0.15 && p < 0.9) for (var i = 0; i < 3; i++) C(lerp(64, cap[0] - 4, ((t / 400 + i / 3) % 1)), lerp(104, cap[1], ((t / 400 + i / 3) % 1)) + 6, 1.5, '#ffd166');
    },
    eat: function (p, t, d) {
      WAY.inside({ chips: 'chips', curry: 'curry', haggis: 'haggis' }[d.kind] || 'cafe'); if (d.kind === 'haggis') WAY.fire(140, 98, t); winView(26, 14, 66, 48, S.hour); if (d.kind !== 'chips') { R(196, 21, 88, 16, '#23262e'); R(197, 22, 86, 14, '#c9473a'); TX(d.kind === 'chips' ? 'CHIPPY' : d.kind === 'curry' ? 'CURRY HOUSE' : d.kind === 'haggis' ? 'THE BOTHY' : 'CAFÉ', 240, 29, '#fffdf6', 9); }
      person(236, 128, { s: 3, arm: 'fwd', dir: -1 }); if (d.priya) person(84, 128, { s: 3, col: PAX.priya.col, hair: PAX.priya.hair, arm: 'wave' });
      R(56, 100, 208, 9, '#9a5f34'); R(56, 100, 208, 2, '#c8884e'); R(56, 107, 208, 2, '#6a3e20'); R(70, 109, 6, 33, '#7a4a28'); R(74, 109, 2, 33, '#5a3418'); R(244, 109, 6, 33, '#7a4a28'); R(248, 109, 2, 33, '#5a3418'); R(92, 92, 7, 8, '#fff6da'); R(94, 88, 3, 4, '#c8323a'); R(222, 90, 8, 10, '#ffffff'); R(230, 93, 3, 4, '#e0dccc');
      var left = 1 - seg(p, 0.2, 0.9);
      food(d.kind, 160, 96, left);
      if (left > 0.1) for (var i = 0; i < 3; i++) { var ph = (t / 900 + i / 3) % 1; g.globalAlpha = 0.6 * (1 - ph); R(148 + i * 10 + Math.sin(ph * 8) * 2, 84 - ph * 20, 1, 4, '#fff'); g.globalAlpha = 1; }
      var fork = Math.abs(Math.sin(t / 220)); if (left > 0) { L(196, 70 + fork * 20, 176, 96 - (1 - fork) * 10, '#9aa', 2); }
      if (p > 0.92) TXo(T('Mmm!', '好吃！'), 236, 62, '#ffd166', 12);
    },
    job: function (p, t, d) {
      var a = d.a;
      if (a === 'pub') {
        WAY.inside('pub'); person(262, 102, { s: 3, arm: 'fwd', dir: -1 }); WAY.bar('pub'); for (var i = 0; i < 4; i++) { R(100 + i * 30, 52, 6, 26, '#c9b04a'); R(98 + i * 30, 48, 10, 6, ['#c8323a', '#2a6a3a', '#1b1c21', '#c87a1a'][i]); }
        for (var j = 0; j < 3; j++) { var f = seg(p, j * 0.25, j * 0.25 + 0.3); R(70 + j * 70, 58, 16, 22, '#ffffff33'); R(70 + j * 70, 80 - 22 * f, 16, 22 * f, '#d88a1a'); if (f > 0.8) R(70 + j * 70, 56, 16, 4, '#fff'); }
      } else if (a === 'wash') {
        town(S.node, t); var sx = CARX + Math.abs(Math.sin(t / 300)) * 60;
        drawJazz(CARX, RY - 12, { bob: 0, noDriver: true }); for (var b2 = 0; b2 < 10; b2++) { var ph = (t / 1200 + b2 / 10) % 1; g.globalAlpha = 1 - ph; C(CARX - 10 + b2 * 9, RY - 2 - ph * 24, 2 + (b2 % 3), '#ffffff'); g.globalAlpha = 1; }
        R(sx, RY - 4, 8, 5, '#f4d03a'); person(sx + 4, RY + 25, { arm: 'up' }); for (var w = 0; w < 6; w++) R(CARX + w * 14, RY + 12 + ((t / 8 + w * 7) % 12), 1, 3, '#9fd4ff');
        R(260, 74, 50, 20, '#2a7ad0'); TX('CAR WASH', 285, 84, '#fff', 7);
      } else if (a === 'cafe') {
        WAY.inside('coffee'); person(206, 104, { s: 3, arm: 'fwd', dir: -1 }); WAY.bar('coffee'); R(110, 40, 60, 44, '#c8ccd0'); R(116, 48, 48, 10, '#1b1c21'); TX('ESPRESSO', 140, 53, '#7dffb0', 6);
        R(134, 60, 12, 6, '#555'); var pour = seg(p, 0.1, 0.8); if (pour > 0 && pour < 1) R(139, 66, 2, 10, '#5a3010'); R(132, 76, 16, 8, '#fff'); R(146, 78, 4, 4, '#fff'); R(133, 76 + 8 * (1 - pour), 14, 8 * pour, '#7a4a20');
        for (var s = 0; s < 3; s++) { var q = (t / 900 + s / 3) % 1; g.globalAlpha = 0.6 * (1 - q); R(136 + s * 4 + Math.sin(q * 8) * 2, 70 - q * 16, 1, 4, '#fff'); g.globalAlpha = 1; }
        TX(T('flat white £3.40', '馥芮白 £3.40'), 54, 32, '#fff', 6); TX(T('scone £2.80', '司康 £2.80'), 54, 44, '#fff', 6);
      } else if (a === 'leaflet') {
        sky(visH, t, 0); hills(N[S.node].r, 3, 0, true); WAY.terrace(S.node); road(0, false); TOWN.near(S.node); drawJazz(CARX, RY - 12, { bob: 0, noDriver: true });
        
        var jx = lerp(156, 306, (p * 1.2) % 1); person(jx, RY + 21, { walk: t / 90, arm: 'fwd' });
        for (var k = 0; k < 4; k++) { var lp = seg(p, k * 0.2, k * 0.2 + 0.2); if (lp > 0 && lp < 1) { g.save(); g.translate(lerp(jx, 170 + k * 40, lp), RY - 4 - Math.sin(lp * Math.PI) * 14); g.rotate(lp * 8); R(-3, -2, 6, 4, '#fff'); g.restore(); } }
      } else if (a === 'farm') {
        WAY.inside('farm'); for (var r = 0; r < 4; r++) for (var c2 = 0; c2 < 3; c2++) { var on = seg(p, (r * 3 + c2) / 12, (r * 3 + c2 + 1) / 12); if (!on) continue; var cx = 40 + r * 40, cy = 104 - c2 * 16; R(cx, cy, 34, 14, '#a8763a'); R(cx, cy + 6, 34, 1, '#6a4a20'); for (var f2 = 0; f2 < 5; f2++) C(cx + 5 + f2 * 6, cy + 2, 3, ['#d8323a', '#f4a01a', '#3f8a3a', '#d8323a'][r]); }
        person(250 + Math.sin(t / 400) * 20, 142, { s: 2.8, walk: t / 90, arm: 'fwd' }); R(220, 16, 80, 20, '#3f6a2a'); TX(T('FARM SHOP', '农场小店'), 260, 26, '#fff', 8);
      } else {
        WAY.inside('lab'); R(90, 30, 140, 80, '#1b1c21'); R(96, 36, 128, 68, '#0f1a14');
        for (var ln = 0; ln < 8; ln++) { var lw = 20 + ((ln * 37 + Math.floor(t / 300)) % 80); R(102, 40 + ln * 8, lw * Math.min(1, p * 3), 3, ['#7dffb0', '#9be7ff', '#ffd166'][ln % 3]); }
        R(110, 90, 100 * p, 6, '#7dffb0'); g.strokeStyle = '#7dffb0'; g.strokeRect(110, 90, 100, 6);
        if (p > 0.9) TXo('✓ ' + T('fixed!', '修好了！'), 160, 70, '#7dffb0', 14);
        person(50, 144, { s: 2.8, arm: 'fwd' }); person(274, 144, { s: 2.8, col: '#7a5ad0', hair: '#c99a4a', dir: -1, arm: p > 0.9 ? 'wave' : null });
      }
      clockFx(W - 18, 34, p, 3); coins(W / 2, 128, p, d.pay);
    },
    busk: function (p, t, d) {
      town(S.node, t); drawJazz(CARX - 46, RY - 12, { bob: 0, noDriver: true, pax: S.pax.filter(function (k) { return k !== 'callum'; }) });
      person(128, RY + 23, { arm: 'up' }); person(170, RY + 23, { col: PAX.callum.col, hair: PAX.callum.hair, arm: 'fiddle' });
      notes(166, RY - 18, t, 5);
      g.fillStyle = '#3a2a2a'; g.beginPath(); g.ellipse(150, RY + 27, 9, 3, 0, 0, 7); g.fill();
      for (var c = 0; c < 4; c++) { var s = seg(p, c * 0.15, c * 0.15 + 0.3); if (s > 0) person(220 + c * 18, RY + 23 + (c % 2) * 6, { col: ['#5a8ad0', '#d05a8a', '#8ad05a', '#d0a05a'][c], hair: ['#222', '#c99a4a', '#6a3a1a', '#222'][c], arm: Math.sin(t / 200 + c) > 0.5 ? 'wave' : null }); }
      coins(150, RY + 24, p, d.pay); clockFx(W - 18, 34, p, 1);
    },
    fix: function (p, t) {
      WAY.inside('garage'); TX('GARAGE', 261, 24, '#1b1c21', 10);
      var lift = Math.sin(seg(p, 0, 1) * Math.PI) * 22;
      R(110, 112 - lift, 102, 3, '#c8323a'); R(118, 112 - lift, 5, lift, '#888'); R(199, 112 - lift, 5, lift, '#888');
      drawJazz(128, 112 - lift - 28.5, { bob: 0, lift: 1, noDriver: true, spin: t / 40 });
      if (lift > 10) { person(160, 140, { col: '#2a4a8a', hair: '#333', arm: 'up' }); g.save(); g.translate(165, 112 - lift + 4); g.rotate(t / 150); R(-5, -1, 10, 2, '#ccc'); g.restore(); for (var s = 0; s < 5; s++) { var q = (t / 300 + s / 5) % 1; R(165 + Math.cos(s * 2) * q * 18, 112 - lift + 6 + q * 14, 1, 1, '#ffd166'); } }
      var bar2 = seg(p, 0.2, 0.9); R(18, 68, 64, 9, '#1b1c21'); R(20, 68, 60, 8, '#1b1c21'); R(21, 70, 58 * lerp(S.car === 100 ? 0.4 : S.car / 100, 1, bar2), 5, '#7dffb0'); TX('🔧', 12, 73, '#fff', 8);
      if (p > 0.92) TXo('✨', 160, 70, '#fff', 14);
      clockFx(W - 18, 60, p, 1.5);
    },
    pickup: function (p, t, d) {
      town(S.node, t);
      var k = d.k, w = seg(p, 0, 0.7), x = lerp(300, CARX + 48, w), inside = p > 0.78;
      drawJazz(CARX, RY - 12, { bob: 0, pax: inside ? S.pax : S.pax.filter(function (q) { return q !== k; }), door: p > 0.6 && p < 0.85 });
      if (!inside) person(x, RY + 21, { col: PAX[k].col, hair: PAX[k].hair, dog: PAX[k].dog, walk: w < 1 ? t / 90 : null, dir: -1, arm: w < 0.3 ? 'up' : null });
      if (!inside && !PAX[k].dog && w < 1) { R(x + 6, RY + 6, 11, 14, '#6a4a3a'); R(x + 9, RY + 4, 5, 2, '#4a3228'); }
      if (p > 0.82) TXo('👋', CARX + 30, RY - 34 - seg(p, 0.82, 1) * 8, '#fff', 12);
      rainFx(t);
    },
    sleep: function (p, t, d) {
      var h0 = d.h0 < 8 ? d.h0 + 24 : d.h0, h = lerp(h0, 32.5, p); visH = h % 24; ENV.next = null; ENV.road = 'a';
      var q = d.kind;
      sky(h, t, 0); hills(N[S.node].r, S.node.length * 1.3, 0, true); verge(N[S.node].r, 0, true); road(0, false);
      if (q === 'car') { landmark(S.node); verge(N[S.node].r, 0, true); road(0, false); TOWN.near(S.node); drawJazz(110, RY - 12, { bob: 0, fog: p > 0.15 && p < 0.9, noDriver: true }); if (p > 0.15 && p < 0.9) zzz(150, RY - 24, t); }
      else {
        var big = q === 'hostel', x = 130, w = big ? 112 : 78; WAY.lodge(S.node, x, big); TOWN.near(S.node);
        drawJazz(26, RY - 12, { bob: 0, noDriver: true, pax: [] });
        if (p > 0.3 && p < 0.9) zzz(x + w - 20, 60, t);
      }
      if (p > 0.85) TXo(T('Day ', '第 ') + S.day + T('', ' 天'), W / 2, 20, '#fffdf6', 12);
    },
    rest: function (p, t) {
      town(S.node, t); drawJazz(CARX, RY - 12, { bob: 0, noDriver: true });
      R(164, RY + 5, 44, 4, '#7a4a2a'); R(167, RY + 9, 3, 8, '#5a3010'); R(202, RY + 9, 3, 8, '#5a3010'); R(164, RY - 9, 44, 3, '#7a4a2a'); R(164, RY - 4, 44, 2, '#7a4a2a');
      person(184, RY + 15, { sit: 1 }); zzz(190, RY - 28, t); clockFx(W - 18, 34, p, 1);
    },
    ev: function (p, t, d) {
      var id = d.id, out = d.done ? seg(t - d.done, 0, 1600) : 0, left = F ? F.row.length : 0, all = F ? F.n0 : 1, inn = easeO(seg(p, 0, 0.7));
      var ax = function (target) { return lerp(W + 50, target, inn); }, carX = 92, carO = { bob: 0 }, mv = moveFx && t - moveFx.t < 1100 ? moveFx : null, mp = mv ? (t - mv.t) / 1100 : 0, i;
      ENV.clear = id === 'castle' || id === 'toll' || id === 'chippy'; land(t, true); ENV.clear = false;
      if (id === 'storm') { g.globalAlpha = 0.42 * (1 - out); R(0, 0, W, H, '#141a2c'); g.globalAlpha = 1; }
      if (id === 'rainbow') { var rb = ['#ff5d73', '#ff9f1c', '#ffd166', '#7dffb0', '#6fb2ea', '#9a7ad9']; for (i = 0; i < rb.length; i++) { g.globalAlpha = 0.5 * seg(p, 0, 0.6); g.strokeStyle = rb[i]; g.lineWidth = 3; g.beginPath(); g.arc(220, 116, 92 - i * 3, Math.PI, 0, false); g.stroke(); } g.globalAlpha = 1; }
      if (id === 'castle') { var cx2 = Math.round(ax(246)); WAY.ev.castle(cx2); for (i = 0; i < 4; i++) { var bx = cx2 - 4 + Math.sin(t / 900 + i * 2) * 26, by = 30 + Math.cos(t / 700 + i) * 7; R(bx, by, 2, 1, '#22242c'); R(bx + (Math.sin(t / 120 + i) > 0 ? -1 : 2), by - 1, 1, 1, '#22242c'); } board(cx2 - 92, 80, 40, 14, '#7a3a1a', [T('Castle ⇢', '城堡 ⇢')]); }
      if (id === 'services') board(ax(220), 50, 70, 34, '#2a5ab0', [T('Services', '服务区'), '2 m', 'P  WC']);
      if (id === 'camera') { var kx = ax(230); R(kx, 70, 4, 40, cc('#888e98')); R(kx - 6, 60, 16, 14, cc('#f4c81a')); R(kx - 6, 70, 16, 4, cc('#c89a10')); R(kx - 3, 63, 7, 6, '#222'); R(kx - 2, 64, 2, 2, '#9be7ff'); }
      if (id === 'chippy') { WAY.ev.chips(Math.round(ax(202)), RY + 1, t); }
      if (id === 'toll') { WAY.ev.toll(Math.round(ax(222)), RY); }
      if (id === 'hitch') { var hx = ax(232); person(hx, RY - 1, { col: '#5aa0d0', hair: '#c99a4a', arm: 'up' }); R(hx - 1, RY - 46, 32, 14, cc('#d8b884')); TX(T('NORTH', '往北'), hx + 15, RY - 39, '#3a2a1a', 8); R(hx - 14, RY - 13, 8, 12, cc('#7a4a3a')); }
      if (id === 'roadworks') { var rx = ax(150) - out * 260; board(rx + 6, 60, 46, 22, '#d8323a', [T('ROAD', '前方'), T('WORKS', '施工')]); board(rx + 66, 66, 22, 17, '#fffdf6', ['50'], '#1b1c21'); WAY.ev.digger(Math.round(rx + 90), RY + 4, t); }
      // the trouble itself, reacting to how the turn is going
      if (id === 'caravan') { var vx2 = ax(206) - (F ? (1 - left / all) * 26 : 0); if (d.done) { carX += out * 250; vx2 -= out * 60; } WAY.ev.caravan(Math.round(vx2), RY + 15, t, 0); if (!d.done) puff(vx2 + 82, RY + 8, t, 4, '#8a8c94'); carO.spin = t / 90; if (d.done) carO.bob = Math.sin(t / 60); }
      if (id === 'pass') { var tx2 = ax(228) - (F ? (F.turn - 1) * 9 : 0) - out * 330; if (d.done) carO.brake = 0; else carO.brake = 1; g.save(); g.translate(tx2, RY + 13 + (out ? 10 : 0)); g.scale(1.4, 1.4); tractor(0, 0, out); g.restore(); board(284, 74, 34, 24, '#fffdf6', [T('PASSING', '会车'), T('PLACE', '点')], '#1b1c21'); }
      if (id === 'flat') { if (!d.done) { carO.tilt = -0.045; carO.flat = 1; } carO.hazard = 1; }
      if (id === 'noise') { carO.smoke = 1; carO.hazard = p > 0.5; }
      if (id === 'singalong') carO.sing = 1;
      if (mv) { if (mv.id === 'steady') carO.tilt = Math.sin(mp * 18) * 0.03 * (1 - mp); if (mv.id === 'nia' || mv.id === 'ear' || mv.k === 'tape') carO.bonnet = 1; if (mv.id === 'ease') carO.brake = 1; if (mv.id === 'callum') carO.sing = 1; }
      drawJazz(carX, RY - 12, carO);
      if (id === 'sheep') {
        var gone = d.gone || []; for (i = 0; i < Math.min(9, d.done ? 0 : Math.max(left, 1)); i++) ART.sheep(ax(196) + i * 19 + Math.sin(t / 900 + i) * 2, RY + 14 + (i % 3) * 7, t, i, { dir: i % 2 ? 1 : -1, graze: Math.sin(t / 1300 + i * 2) > 0.7 });
        gone.forEach(function (q, j) { var a = (t - q.t) / 1500; if (a > 1 || a < 0) return; ART.sheep(lerp(q.x, q.x + 90 + j % 3 * 22, a), lerp(RY + 18, RY - 4, a), t, j, { walk: 1, jump: 1 }); });
      }
      if (id === 'stag') stag(ax(218) + out * 90, RY + 16 - out * 24, t, out, F && F.used > 1);
      if (id === 'roadworks') for (i = 0; i < 9; i++) cone(ax(186) + i * 17 - out * 300, RY + 26);
      if (id === 'flat' && !d.done) { person(carX - 22, RY + 25, { arm: 'fwd' }); if (Math.sin(t / 160) > 0.5) { R(carX - 2, RY + 12, 1, 1, '#ffd166'); R(carX - 5, RY + 8, 1, 1, '#ffd166'); } if (p < 0.9 && p > 0.2) TXo('pssst', carX + 10, RY - 32, '#fff', 8); }
      if (id === 'fog') { var fk = (1 - out) * seg(p, 0, 0.8) * (F ? 0.55 + 0.45 * left / all : 1), fcol = ENV.sky[1]; for (var fy = 0; fy < 9; fy++) { g.globalAlpha = 0.15 * fk; R(0, 24 + fy * 12, W, H - 24 - fy * 12, fcol); } g.globalAlpha = 1; for (fy = 0; fy < 7; fy++) ART.mist(48 + fy * 13, 0.42 * fk); }
      if (id === 'storm') { rainFx(t, out < 0.6); if (!reduce && !d.done && Math.floor(t / 90) % 31 === 0) { g.globalAlpha = 0.5; R(0, 0, W, H, '#dfe8ff'); g.globalAlpha = 1; } if (!d.done && Math.floor(t / 90) % 31 < 3) { L(250, 0, 238, 22, '#fff', 2); L(238, 22, 246, 30, '#fff', 2); L(246, 30, 232, 58, '#fff', 1); } }
      if (id === 'singalong') notes(carX + 30, RY - 24, t, 6);
      if (id === 'toll') { var tb = ax(220), up = p > 0.8 ? 1.2 : 0; g.save(); g.translate(tb, 98); g.rotate(up); R(-60, 0, 60, 3, '#fffdf6'); for (i = 0; i < 4; i++) R(-56 + i * 15, 0, 7, 3, '#d8323a'); g.restore(); }
      if (id === 'kid') { R(carX - 2, RY - 59, 96, 22, '#fffdf6'); P([carX + 20, RY - 38, carX + 30, RY - 38, carX + 22, RY - 26], '#fffdf6'); TX(T('Are we there yet?', '快到了吗？'), carX + 46, RY - 48, '#1b1c21', 8); }
      if (id === 'noise') TXo('?!', carX + 72, RY - 30, '#ffd166', 12);
      if (id === 'camera' && !reduce && p > 0.6 && p < 0.72) { g.globalAlpha = 0.7; R(0, 0, W, H, '#fff'); g.globalAlpha = 1; }
      if (mv) moveScene(mv, mp, t, carX, id);
      if (id !== 'storm') rainFx(t);
      if (id !== 'fog') ART.front(N[curLeg ? curLeg.from : S.node].r, scroll);
    },
    tow: function (p, t, d) {
      land(t, true);
      var x = lerp(W + 60, 190, easeO(seg(p, 0, 0.4))) + seg(p, 0.6, 1) * 220;
      WAY.ev.tow(Math.round(x), RY + 14, t);
      drawJazz(x - 92, RY - 14, { bob: 0, tilt: p > 0.45 ? -0.12 : 0, hazard: 1, spin: x / 4 });
    },
    broke: function (p, t, d) {
      land(t, true);
      drawJazz(Math.round(W * 0.36), RY - 12, { bob: 0, hazard: 1, smoke: d.why === 'car' });
      P([218, RY + 26, 226, RY + 10, 234, RY + 26], '#d8323a'); P([222, RY + 24, 226, RY + 15, 230, RY + 24], '#fff');
      if (d.why === 'fuel') { C(270, 66, 16, '#fffdf6'); L(270, 66, 258, 72, '#d8323a', 2); TX('E', 258, 76, '#d8323a', 8); }
      rainFx(t);
    },
    nap: function (p, t) {
      visH = lerp(S.hour, S.hour + 3, p); land(t, true);
      R(90, RY - 2, 140, 6, '#5a5d65'); board(240, 70, 34, 18, '#2a5ab0', ['P', 'lay-by']);
      drawJazz(120, RY - 12, { bob: 0, fog: p > 0.1 && p < 0.92, noDriver: true }); if (p > 0.1 && p < 0.92) zzz(160, RY - 24, t);
      clockFx(W - 18, 34, p, 3);
    },
    dusk: function (p, t) {
      var h0 = S.hour - 1; visH = lerp(Math.max(18.6, h0), Math.max(20.9, h0 + 1), p); ENV.next = null; ENV.road = 'single'; sky(visH, t, 0); hills(N[S.node].r, S.node.length * 1.3, 0, true); if (N[S.node].r === 'high') ART.mist(84, 0.5); verge(N[S.node].r, 0, true); for (var gy = RY; gy < H; gy++) R(0, gy, W, 1, cc((gy - RY) % 8 < 4 ? '#8a9a54' : '#80904c')); for (gy = 0; gy < 90; gy++) R((gy * 47) % W, RY + (gy * 13) % 32, 1, 3, cc(gy % 3 ? '#a2b266' : '#6a7c40')); 
      drawJazz(120, RY - 12, { bob: 0, noDriver: true, pax: [], off: true });
      person(214, RY + 25, { arm: null }); R(224, RY + 7, 4, 5, cc('#fffdf6')); if (Math.floor(t / 700) % 3) { g.globalAlpha = 0.6; R(225, RY + 3 - (t / 200 % 4), 1, 2, '#fff'); g.globalAlpha = 1; }
      S.pax.forEach(function (k, i) { var P0 = PAX[k], x = [252, 90, 64, 274, 38][i]; if (P0.dog) ART.dog(x, RY + 20, {}); else person(x, RY + 25, { col: P0.col, hair: P0.hair, dir: i ? 1 : -1, arm: k === 'callum' ? 'fiddle' : null }); if (k === 'callum') notes(x, RY - 18, t, 3); });
      R(222, RY + 27, 24, 3, '#4a3226'); R(226, RY + 25, 16, 2, '#6a4630'); WAY.fire(221, RY + 27, t);
      for (var i = 0; i < 5; i++) { var bx = ((t * 0.014 + i * 11 + (i % 2) * 5) % (W + 60)) - 30; R(bx, 34 + i % 3 * 4, 2, 1, cc('#2a2c38')); R(bx - 1, 33 + i % 3 * 4 + (Math.sin(t / 130 + i) > 0 ? 1 : 0), 1, 1, cc('#2a2c38')); R(bx + 2, 33 + i % 3 * 4 + (Math.sin(t / 130 + i) > 0 ? 1 : 0), 1, 1, cc('#2a2c38')); }
    },
    end: function (p, t, d) {
      var k = d.kind, i; ENV.next = null; ENV.road = 'single';
      if (k === 'stranded') return DRAW.broke(p, t, { why: 'car' });
      if (k === 'late' && S.node !== 'skye') { stopScene(t); person(CARX + 98, RY + 23, {}); return; }
      if (k === 'museum') {
        WAY.inside('hall'); R(0, 0, W, H, '#10122466'); R(100, 112, 214, 5, '#5a5266'); WAY.show('mallard', 206, 112); R(0, 0, W, H, '#10122455');
        var wx = 70 + Math.sin(t / 2600) * 40, dr = Math.cos(t / 2600) > 0 ? 1 : -1; person(wx, 142, { s: 2.6, walk: t / 160, arm: 'fwd', dir: dr }); g.globalAlpha = 0.2; P([wx + dr * 20, 108, wx + dr * 130, 84, wx + dr * 130, 140], '#fff3c4'); g.globalAlpha = 1;
        winView(20, 16, 44, 40, 23); banner(T('Good night, Mallard', '晚安，野鸭号'), seg(p, 0, 1), '#3a3f5a'); return;
      }
      if (k === 'home') {
        WAY.inside('home'); winView(28, 16, 66, 48, 18.5); R(120, 78, 170, 6, '#7a4a2a'); R(128, 84, 5, 40, '#5e3820'); R(278, 84, 5, 40, '#5e3820'); person(112, 140, { s: 2.6 }); person(300, 140, { s: 2.6, col: '#c86a8a', hair: '#8a8078', dir: -1, arm: 'fwd' }); C(206, 68, 10, '#c8483a'); R(200, 56, 12, 4, '#8e2e24'); R(215, 63, 8, 4, '#c8483a'); R(172, 70, 10, 8, '#fffdf6'); R(236, 70, 10, 8, '#fffdf6'); puff(206, 54, t, 4, '#fff'); banner(T('Kettle\'s on', '水烧好了'), seg(p, 0, 1), '#c86a4a'); return;
      }
      if (k === 'farm') {
        sky(6.8 + Math.min(1, p), t, 0); hills('high', 5, 0, true); ART.mist(80, 0.8); verge('high', 0, true); for (i = RY - 6; i < H; i++) R(0, i, W, 1, cc(i % 9 < 5 ? '#7f9a50' : '#76904a')); for (i = 0; i < 60; i++) R((i * 47) % W, RY + (i * 13) % 32, 1, 3, cc(i % 3 ? '#96ae60' : '#64803e')); WAY.ev.farmhouse(190); puff(264, 54, t, 5, '#e8e8ec');
        drawJazz(40, RY - 14, { bob: 0, noDriver: true, pax: [], off: true }); var top = onCar(40, RY - 14, 22, ART.tall(S.ride, META.fit.filter(function (q) { return /^(box|tent|surf|solar)$/.test(q); })) - 0.6); ART.dog(top[0], top[1], {}); person(150, RY + 23, { arm: 'wave' }); for (i = 0; i < 5; i++) ART.sheep(180 + i * 27, RY + 16 + (i % 2) * 8, t, i, { graze: i % 2, dir: i % 3 ? 1 : -1 }); banner(T('Morning', '早安'), seg(p, 0, 1), '#5a7a3a'); return;
      }
      if (k === 'stars') {
        sky(23.5, t, 0); for (var x = 0; x < W; x += 2) for (i = 0; i < 2; i++) { var a = 34 + i * 12 + Math.sin(x / 41 + t / 2300 + i * 2) * 11 + Math.sin(x / 17 - t / 3100) * 5, h = 26 + Math.sin(x / 23 + t / 1500 + i) * 12; g.globalAlpha = 0.34; ART.dots(x, a - h, 2, h, i ? '#7a5ad8' : '#3fe0a0', 0.62); g.globalAlpha = 0.6; R(x, a, 2, 2, i ? '#a88af0' : '#9dffd0'); } g.globalAlpha = 1;
        hills0('high');  verge('high', 0, true); road(0, false); drawJazz(70, RY - 12, { bob: 0, noDriver: true, pax: [], off: true }); var hood = onCar(70, RY - 12, 58, 9); person(hood[0], hood[1] + 9, { sit: 1 }); S.pax.forEach(function (q, j) { var P0 = PAX[q]; if (P0.dog) ART.dog(178 + j * 24, RY + 25, {}); else person(176 + j * 24, RY + 25, { col: P0.col, hair: P0.hair }); }); return;
      }
      sky(k === 'late' ? 23 : 21.7, t, 0); hills('high', 8, 0, true);  verge('high', 0, true); road(0, false);
      var lit = k !== 'late', X = 146; WAY.ev.hall(X, lit);
      if (lit) { R(X + 8, 64, 134, 40, '#ffcf6a'); R(X + 8, 64, 134, 6, '#ffe2a0'); R(X + 8, 96, 134, 8, '#c8843a');
        var cols = k === 'friends' ? Object.keys(PAX).filter(function (q) { return S.close.indexOf(q) >= 0 || S.delivered.indexOf(q) >= 0; }) : ['callum'], n = k === 'band' ? 5 : 7;
        for (i = 0; i < n; i++) { var q = k === 'friends' && cols[i], o = q ? { col: PAX[q].col, hair: PAX[q].hair, dog: PAX[q].dog } : { col: ['#c8323a', '#2a6a3a', '#2756a8', '#e0a23f', '#8a4a9a', '#3a8a9a', '#d8709a'][i], hair: ['#222222', '#a85a2a', '#d8b070', '#4a3020'][i % 4] }, sp = Math.sin(t / 420 + i * 1.3); o.dir = sp > 0 ? 1 : -1; if (o.dog) ART.dog(X + 20 + i * 18, 103, {}); else { o.arm = Math.sin(t / 260 + i) > 0 ? 'up' : 'fwd'; o.walk = t / 100 + i; person(X + 18 + i * 18 + sp * 4, 103 - Math.abs(Math.sin(t / 160 + i)) * 3, o); } }
        if (k === 'band') { R(X + 100, 92, 40, 12, '#7a4a2a'); person(X + 112, 92, { col: PAX.callum.col, hair: PAX.callum.hair, arm: 'fiddle' }); person(X + 130, 92, { arm: Math.sin(t / 140) > 0 ? 'up' : 'fwd' }); }
        [0, 1, 2].forEach(function (j) { R(X + 8 + j * 45, 64, 2, 40, '#a87a4a'); }); R(X + 140, 64, 2, 40, '#a87a4a');
        for (i = 0; i < 17; i++) C(X + i * 9.4, 59 + Math.sin(i / 16 * Math.PI * 4) * 2.4, 1.5, ['#ff5d73', '#ffd166', '#9be7ff', '#7dffb0'][(i + Math.floor(t / 400)) % 4]);
        g.globalAlpha = 0.12; P([X + 8, 112, X + 142, 112, X + 170, H, X - 20, H], '#ffd98a'); g.globalAlpha = 1; notes(X + 70, 40, t, 6);
      } else for (i = 0; i < 4; i++) R(X + 14 + i * 34, 72, 18, 18, '#232838');
      R(X + 44, 42, 62, 11, '#fffdf6'); TX(T('VILLAGE HALL', '村礼堂'), X + 75, 48, '#1b1c21', 8);
      if (k === 'bloom') { var fk = Object.keys(S.fl), tn = ENV.tint; if (!fk.length) fk = BLM.keys;
        for (i = 0; i < 26; i++) { var fy = 58 + Math.sin(i / 25 * Math.PI * 5) * 3, fc = BLM.top(fk[i % fk.length]); R(X + 2 + i * 5.7, fy, 3, 3, fc); R(X + 3 + i * 5.7, fy + 3, 1, 2, '#4f9a4a'); }
        BLM.line(70, 0, GY + 2, RY - 1, 'high', fk); }
      drawJazz(28, RY - 12, { bob: 0, noDriver: true, pax: [], off: !lit }); if (k === 'bloom') { ENV.tint = [0.95, 0.88, 0.8]; BLM.line(64, 5, H - 14, H - 1, 'high', fk); fk.slice(0, 9).forEach(function (q, j) { BLM.draw(q, 158 + j * 18, H - 2 - j % 2 * 4, 1, true, Math.round(Math.sin(t / 500 + j))); }); ENV.tint = tn; } person(128, RY + 23, { arm: lit ? 'wave' : null });
      banner(lit ? k === 'friends' ? T('Everyone came!', '大家都来了！') : k === 'band' ? T('One, two, three…', '一、二、三……') : k === 'bloom' ? T('Flowers all the way', '一路繁花') : T('Ceilidh!', '凯利舞会！') : T('Too late…', '来晚了……'), seg(p, 0, 1), lit ? '#c8323a' : '#3a3f5a');
    },
    cars: function () { visH = 12; showroom(); },
    intro: function (p, t) { visH = 9; stopScene(t); person(CARX + 98, RY + 23, { arm: 'wave' }); banner(T('Road to Skye', '一路繁花'), 1, '#1f6b3a'); }
  };

  // ---- animation player
  var A = null;
  function play(k, d, dur, cb, hold) {
    if (reduce) dur = Math.min(dur, 600);
    var a = A = { k: k, d: d || {}, t0: performance.now(), dur: dur, cb: cb, hold: hold == null ? 4000 : hold };
    if (cb) {
      show('<p class="rt-msg">' + (d && d.cap || '') + '</p>' + btn('skip', 'x', ''));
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
  function dozing(k) { return k !== 'biscuit' ? (visH >= 22.4 || visH < 5.8) || (k === 'callum' && visH < 9.4) : !!A && A.k === 'sleep'; }
  var seenCv = true; if (window.IntersectionObserver) new IntersectionObserver(function (e) { seenCv = e[0].isIntersecting; }).observe(cv);
  function frame(t) {
    requestAnimationFrame(frame); if (t - lastT < 28) return; // about 30 pictures a second suits pixels
    NOW = t; ENV.now = t;
    var dt = Math.min(60, t - (lastT || t)); lastT = t; speed += ((moving ? (curLeg && curLeg.kind === 'mway' ? 0.86 : curLeg && curLeg.kind === 'single' ? 0.42 : 0.6) * (hurry ? 1.12 : 1) : 0) - speed) * Math.min(1, dt / 350);
    scroll += dt * 0.13 * speed * (reduce ? 0.3 : 1) * (hurry ? 1.8 : 1); ENV.scroll = scroll; wild.move(dt);
    var a = A, p = 1, dh = S.hour - visH;
    if (a) {
      p = Math.min(1, (t - a.t0) / a.dur);
      if (p >= 1 && !a.ended) endAnim(a);
      if (A === a && a.ended && t - a.ended > a.hold) A = null;
    }
    if (!A || !/sleep|nap|dusk|end|intro/.test(A.k)) visH = Math.abs(dh) > 4 ? S.hour : visH + dh * Math.min(1, dt / (curLeg ? 500 : 900));
    if (!seenCv || document.hidden) return;
    if (A) { if (A !== a) p = Math.min(1, (t - A.t0) / A.dur); DRAW[A.k](p, t, A.d); } else if (curLeg) driveScene(t); else if (bay) garageScene(t); else if (view) streetScene(t); else { stopScene(t); roadsideFx(t); }
    pops = pops.filter(function (o) { return t - o.t < 1300; });
    pops.forEach(function (o) { var q = (t - o.t) / 1300; if (q < 0) return; g.globalAlpha = Math.min(1, (1 - q) * 2); TXo(o.s, 100 + o.x * 0.6, RY - 8 - q * 16, o.c, 12); g.globalAlpha = 1; });
    if (t - shakeT < 320 && !reduce) ART.shake(Math.round(Math.sin(t / 18) * 3 * (1 - (t - shakeT) / 320)));
    var zz = {}, lv = {}; S.pax.forEach(function (k) { zz[k] = dozing(k); lv[k] = lvl(k); }); if (A && A.k === 'sleep' && p > 0.12 && p < 0.9) zz.jelly = 1; if (talking && t > talking.until) talking = null;
    ART.dash({ seats: ride().seats + 1, who: ['jelly'].concat(S.pax), sleep: zz, lv: lv, talk: talking && talking.id, mood: S.mood, sing: A && A.k === 'ev' && A.d.id === 'singalong', fuel: S.fuel / tank(), speed: speed, on: SND.isOn(), tape: '' }); if (S.stems.length) BLM.jar(262, H + 1, S.stems, t, speed); gauges(); hudFx();
    ART.flush(); SND.drive(speed, S.weather === 'rain' ? 1 : 0);
  }
  // a line of small talk, as a bubble over the face that says it
  var bubble = $('.rt-say');
  var hint = false; // a hint about an ending is in the bubble: gone with the next tap
  function hush() { if (hint) { hint = false; talking = null; bubble.classList.remove('on'); } }
  function say(id, txt, ms) { hint = !!ms; ms = ms || 3600; var i = ['jelly'].concat(S.pax).indexOf(id); clearTimeout(sayT); talking = { id: id, until: performance.now() + ms }; bubble.textContent = txt; bubble.style.setProperty('--at', (3 + Math.max(0, i) * seatW() / 3.2) + '%'); bubble.classList.add('on'); sayT = setTimeout(function () { bubble.classList.remove('on'); }, ms); }
  function findTape() { var l = SND.tapes.map(function (_, i) { return i; }).filter(function (i) { return S.tapes.indexOf(i) < 0; }); if (!l.length) return ''; var i = pick(l); S.tapes.push(i); S.tape = i; SND.tape(i); log('Found a tape: ' + SND.tapes[i].en + '.', '捡到一盘磁带：' + SND.tapes[i].zh + '。'); return '<br>📼 ' + T('You found a tape: "', '你捡到一盘磁带：《') + B(SND.tapes[i]) + T('".', '》。'); }

  // ------------------------------------------------------------------ UI: everything you can do is a thing in the picture
  // The layer over the canvas holds invisible buttons in picture units (320 x 240); icons are emoji cut down to hard pixels.
  var panel = $('.rt-ui'), capBox = $('.rt-cap'), sheet = $('.rt-sheet'), mapBox = $('.rt-map'), logBox = $('.rt-log'), cardsBox = $('.rt-cards');
  var curLeg = null, wholeMap = false, view = 0, street = [], TY = 203;
  var PXI = {};
  function px(e) {
    if (!PXI[e]) {
      var n = 20, c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); c.width = c.height = n;
      if (e === '◎') { x.strokeStyle = '#f2ecdc'; x.lineWidth = 2.4; x.beginPath(); x.arc(10, 10, 6.6, 0, 7); x.stroke(); x.fillStyle = '#f2ecdc'; x.fillRect(3, 9, 14, 2); x.fillRect(9, 10, 2, 7); x.fillStyle = '#ff9f1c'; x.fillRect(8, 8, 4, 4); }
      else { x.font = '15px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText(e, 10, 11); }
      var im = x.getImageData(0, 0, n, n), d = im.data, on = [], i;
      for (i = 0; i < n * n; i++) on[i] = d[i * 4 + 3] > 105;
      for (i = 0; i < n * n; i++) {
        var X = i % n, near = (X && on[i - 1]) || (X < n - 1 && on[i + 1]) || on[i - n] || on[i + n];
        if (on[i]) { for (var k = 0; k < 3; k++) d[i * 4 + k] = Math.min(255, Math.round(d[i * 4 + k] / 28) * 28); d[i * 4 + 3] = 255; }
        else if (near) { d[i * 4] = 20; d[i * 4 + 1] = 21; d[i * 4 + 2] = 30; d[i * 4 + 3] = 255; } else d[i * 4 + 3] = 0;
      }
      x.putImageData(im, 0, 0); PXI[e] = c.toDataURL();
    }
    return '<img class="px" src="' + PXI[e] + '" alt="" draggable="false">';
  }
  // o: i icon, tag small print, name, label (read aloud, shown on hover), cls, dis, at ('data-t' for road trouble)
  function hot(id, x, y, w, h, o) {
    o = o || {}; var lab = String(o.label || '').replace(/<[^>]*>/g, '');
    return '<button type="button" ' + (o.at || 'data-a') + '="' + id + '" class="rt-h ' + (o.cls || '') + '"' + (o.dis ? ' aria-disabled="true"' : '') + ' aria-label="' + esc(lab).replace(/&amp;/g, '&') + '" data-tip="' + esc(o.tip || lab).replace(/&amp;/g, '&') + '" style="left:' + x / 3.2 + '%;top:' + y / 2.4 + '%;width:' + w / 3.2 + '%;height:' + h / 2.4 + '%">' + (o.i ? px(o.i) : '') + (o.name ? '<b>' + o.name + '</b>' : '') + (o.tag ? '<small>' + o.tag + '</small>' : '') + '</button>';
  }
  function slot(i, id, o) { o.cls = 'tray ' + (o.cls || ''); return hot(id, 4 + i * 35, TY, 33, 33, o); }
  function caption(title, text) { capBox.innerHTML = (title ? '<b>' + title + '</b> ' : '') + (text || ''); capBox.classList.remove('min'); capBox.hidden = !(title || text); capBox.classList.toggle('low', !!bay || !!panel.querySelector('[data-a=next]')); capBox.scrollTop = 0; capBox.classList.toggle('more', capBox.scrollHeight > capBox.clientHeight + 4); }
  capBox.addEventListener('click', function () { capBox.classList.toggle('min'); });
  var ICON = { give: '💐', back: '↩️', fix: '🔧', bnb: '🏡', hostel: '🏨', car: '🚗', on: '▶️', ok: '😴', quit: '🏠', tow: '🚚', nia: '🔧', jerry: '⛽', mum: '📞', home: '🫖', end: '🛑', again: '🔁', bye: '👋', go: '🛣️', scenic: '🌳',
    fuel: '⛽', shop: '🏪', garage: '🔧', eat: '🍴', museum: '🚂', job: '💷', sleep: '🛏️', wait: '☕', learn: '🎓', dusk: '🌇', busk: '🎻', stayM: '🚂', stayF: '🐑', home: '📞' };
  var EVI = { hitch: ['👍', '🚗'], chippy: ['🍟', '🚗'], rainbow: ['🌈', '🚗'], noise: ['🎵', '🔧'], camera: ['🐢'], services: ['⛽', '🚗'], singalong: ['🎤', '📻'], toll: ['💷', '🐌'], castle: ['🏰', '🚗'], kid: ['🐑', '🍦'] };
  var CARD = /^(give|x_|b_|p_|e_|fix|bnb|hostel|car$|tow|nia|jerry|mum|home|bye|quit|go$|scenic|end$)/; // shown as cards: first tap explains, second tap does it
  var TWICE = /^(give|x_|b_|p_|e_|fix|bnb|hostel|car$|tow|nia|jerry|mum|home|bye|quit|stay|end$)/;
  var armed = null, cards = false;
  function lead(s) { var m = /^\s*((?:\p{Extended_Pictographic}|\p{Regional_Indicator})(?:\uFE0F|\u200D\p{Extended_Pictographic})*)/u.exec(s || ''); return m && m[1]; }
  function bare(s) { return s.replace(/^\s*(?:\p{Extended_Pictographic}|\uFE0F|\u200D)+\s*/u, '').replace(/\s*(·\s*£\d+|✓)\s*$/, ''); }
  function parse(html) {
    var d = document.createElement('div'); d.innerHTML = html;
    return { h: (d.querySelector('h3') || {}).innerHTML || '', msg: Array.prototype.map.call(d.querySelectorAll('.rt-msg, .rt-warn, .rt-traits li'), function (e) { return e.innerHTML; }).join('<br>'),
      acts: Array.prototype.map.call(d.querySelectorAll('[data-a]'), function (b) { return { id: b.getAttribute('data-a'), label: (b.querySelector('b') || b).textContent, sub: (b.querySelector('small') || {}).textContent || '', dis: b.disabled }; }) };
  }
  // takes a scene written as text and buttons, and puts it in the picture: words in the sky, choices as icons
  function show(html) {
    hush(); var p = parse(html), think = /data-think/.test(html), row = [], tray = [], h = '', skip = p.acts.length === 1 && p.acts[0].id === 'skip';
    shut(); armed = null; cards = false; caption(skip ? '' : p.h, p.msg);
    p.acts.forEach(function (a) {
      a.i = (!think && !/^o\d/.test(a.id) && ICON[a.id]) || lead(a.label) || lead(a.sub) || { a0: '❤️', a1: '👀' }[a.id] || (A && A.d.id && EVI[A.d.id] || [])[+a.id.slice(1)] || '▶️';
      a.tag = (/£\d+/.exec(a.label + ' ' + a.sub) || [''])[0]; a.full = a.label + (a.sub ? ' · ' + a.sub : '');
      if (/ ✓$/.test(a.label)) a.tag = '✓';
      (think || CARD.test(a.id) ? row : tray).push(a);
    });
    if (skip) h = hot('skip', 0, 0, 320, 150, { label: T('Skip', '跳过'), cls: 'bare' });
    else {
      var per = row.length > 5 ? Math.ceil(row.length / 2) : row.length, lines = Math.ceil(row.length / (per || 1)), w = Math.min(74, Math.floor(312 / (per || 1)));
      row.forEach(function (a, i) { var r = Math.floor(i / per), n = r === lines - 1 ? row.length - per * r : per; h += hot(a.id, 160 - n * w / 2 + (i - r * per) * w + 1, 148 - (lines - r) * 46, w - 2, 44, { i: a.i, name: esc(think ? bare(a.sub).split(/[:：]/)[0] : a.id === 'go' || a.id === 'scenic' ? a.sub.split(' · ')[1] : a.id === 'home' ? T('Come and get me', '来接我') : bare(a.label)), tag: a.id === 'go' || a.id === 'scenic' ? '⛽' + a.sub.split(' · ')[2] : a.tag, label: a.full, dis: a.dis, cls: 'pickc' }); });
      cards = row.length > 0;
      if (tray.length === 1 && /^(on|ok|again)$/.test(tray[0].id)) { if (tray[0].id !== 'again' && !row.length) h += hot(tray[0].id, 0, 0, 320, 150, { label: tray[0].full, cls: 'bare' }); h += hot(tray[0].id, 128, TY, 64, 33, { i: tray[0].i, label: tray[0].full, cls: 'tray glow' }); }
      else tray.forEach(function (a, i) { h += a.id === 'back' ? hot('back', 283, TY, 33, 33, { i: a.i, label: a.full, cls: 'tray' }) : hot(a.id, 160 - (tray.length - (tray.some(function (q) { return q.id === 'back'; }) ? 1 : 0)) * 28 + i * 56 + 2, TY, 52, 33, { i: a.i, tag: a.tag, label: a.full, dis: a.dis, cls: 'tray glow' }); });
      if (/hitch|chippy|rainbow|castle|toll|services/.test(A && A.d.id) && tray.length && tray[0].id === 'o0' && !tray[0].dis) h += hot('o0', 170, 50, 150, 98, { label: tray[0].full, cls: 'bare' });
    }
    panel.innerHTML = h; below('.pickc', 151);
  }
  // a long text pushes the choices below it down instead of lying over them (heights in the 240 lines of the picture)
  function below(sel, max) {
    var pb = panel.getBoundingClientRect(), els = Array.prototype.slice.call(panel.querySelectorAll(sel)); if (!pb.height || !els.length || capBox.hidden) return;
    var top = function (b) { return parseFloat(b.style.top) * 2.4; }, end = els.reduce(function (n, b) { return Math.max(n, top(b) + parseFloat(b.style.height) * 2.4); }, 0);
    var d = Math.min((capBox.getBoundingClientRect().bottom - pb.top) / pb.height * 240 + 2 - Math.min.apply(0, els.map(top)), max - end);
    if (d > 0) els.forEach(function (b) { b.style.top = (top(b) + d) / 2.4 + '%'; });
  }
  function btn(id, label, sub, dis) { return '<button data-a="' + id + '"' + (dis ? ' disabled' : '') + '><b>' + label + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</button>'; }
  function wire(map) {
    Array.prototype.forEach.call(panel.querySelectorAll('[data-a]'), function (b) {
      var id = b.getAttribute('data-a'), f = map[id], twice = TWICE.test(id) || (cards && /^a\d/.test(id)); if (!f) return;
      b.onclick = function () {
        if (twice && armed !== id) { armed = id; Array.prototype.forEach.call(panel.querySelectorAll('.armed'), function (q) { q.classList.remove('armed'); }); b.classList.add('armed'); look = /^x_/.test(id) ? id.slice(2) : null; caption('', esc(b.getAttribute('aria-label'))); SND.sfx('click'); return; }
        if (b.getAttribute('aria-disabled')) { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); caption('', esc(b.getAttribute('aria-label'))); return; }
        f();
      };
    });
    var n = keys && document.activeElement === document.body && panel.querySelector('.rt-h:not([aria-disabled]):not(.bare)'); if (n) n.focus({ preventScroll: true }); // the keyboard keeps its place
  }

  // a hint next to the pointer, for a mouse or a keyboard
  var tipb = $('.rt-tipb');
  function tipOn(e) {
    var b = e.target.closest && e.target.closest('.rt-h'); if (!b || (e.pointerType && e.pointerType !== 'mouse') || (e.type === 'focusin' && !b.matches(':focus-visible')) || b.classList.contains('bare')) return tipb.classList.remove('on');
    var W1 = panel.clientWidth, half = Math.min(W1 * 0.3, 190); tipb.textContent = b.getAttribute('data-tip'); tipb.style.left = clamp(b.offsetLeft + b.offsetWidth / 2, half, W1 - half) + 'px'; tipb.style.top = Math.max(b.offsetTop - 3, 60) + 'px'; tipb.classList.toggle('on', !!tipb.textContent);
  }
  panel.addEventListener('pointerover', tipOn); panel.addEventListener('focusin', tipOn); panel.addEventListener('pointerleave', function () { tipb.classList.remove('on'); }); panel.addEventListener('focusout', function () { tipb.classList.remove('on'); }); panel.addEventListener('click', function () { tipb.classList.remove('on'); });

  // ---- the fold-out things: map, boot and the travel book
  function open(k) {
    if (curLeg || S.over && k !== 'book' || (A && A.cb)) return;
     if (k === 'boot') { bootSel = null; paintBoot(); } if (k === 'book') { paintSide(); tab(sheet.getAttribute('data-tab') || 'cards'); }
    sheet.setAttribute('data-k', k); sheet.hidden = false; if (k === 'map') { wholeMap = false; paintMap(); } var c = sheet.querySelector('.rt-x'); c.focus({ preventScroll: true });
  }
  function shut() { var b = !sheet.hidden && keys && panel.querySelector('[data-a="' + sheet.getAttribute('data-k') + '"]'); sheet.hidden = true; if (b) b.focus({ preventScroll: true }); }
  function tab(t) { sheet.setAttribute('data-tab', t); Array.prototype.forEach.call(sheet.querySelectorAll('[data-t]'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-t') === t); }); }
  sheet.querySelector('.rt-x').addEventListener('click', shut);
  var keys = false; root.addEventListener('pointerdown', function () { keys = false; }, true); root.addEventListener('keydown', function () { keys = true; }, true);
  root.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !sheet.hidden) shut(); });
  Array.prototype.forEach.call(sheet.querySelectorAll('.rt-tabs [data-t]'), function (b) { b.innerHTML = px(b.getAttribute('data-i')) + b.innerHTML; b.addEventListener('click', function () { tab(b.getAttribute('data-t')); }); });
  sheet.querySelector('.rt-x').innerHTML = px('❌');

  // ---- what the canvas shows about you: place, time and money in the sky, the rest on the dashboard
  var GLY = { bolt: ['..##.', '.##..', '#####', '..##.', '.##..'], heart: ['.#.#.', '#####', '#####', '.###.', '..#..'], inf: ['.##.##.', '#..#..#', '#..#..#', '#..#..#', '.##.##.'], tool: ['#..#.', '####.', '.###.', '..##.', '...##'] };
  function gly(k, x, y, c) { GLY[k].forEach(function (r, j) { for (var i = 0; i < r.length; i++) if (r[i] === '#') R(x + i, y + j, 1, 1, c); }); }
  function gauges() {
    // the trip computer, where the radio used to be
    R(178, 159, 76, 33, '#10151f'); R(179, 160, 74, 31, '#141c28');
    [['bolt', S.energy, 25, '#9be7ff'], ['heart', S.mood, 25, '#ffd166'], ['tool', S.car, 30, '#7dffb0']].forEach(function (b, i) {
      var y = 163 + i * 10, low = b[1] <= b[2], c = low ? '#ff5a68' : b[3]; gly(b[0], 182, y - 1, low && Math.floor(NOW / 350) % 2 ? '#5a2a34' : c); R(191, y, 58, 4, '#2a3344'); R(191, y, Math.round(58 * b[1] / 100), 4, c); R(191, y, Math.round(58 * b[1] / 100), 1, '#ffffff66');
    });
    R(0, 200, W, 40, '#1d212e'); R(0, 200, W, 1, '#0c0e15'); R(0, 201, W, 1, '#3c4358'); ART.dots(0, 202, W, 38, '#262b3a', 0.35);
  }
  function hudFx() {
    var nm = B(N[S.node]), to = curLeg && B(N[curLeg.to]), w = Math.max(30, ART.wide(to ? '→ ' + to : nm, 10) + 14);
    R(4, 2, w, 17, '#0d2a18'); R(5, 3, w - 2, 15, '#1f6b3a'); g.strokeStyle = '#fff'; g.lineWidth = 1; g.strokeRect(5.5, 3.5, w - 3, 14); TX(to ? '→ ' + to : nm, 4 + w / 2, 10.5, '#fff', 10);
    if (S.over) return;
    var s = (T('Day ', '第') + (S.day + (S.hour >= 24 ? 1 : 0)) + T(' ', '天 ') + clock(S.hour % 24)), inf = !!META.cheat, m = inf ? '£' : money(S.money), mw = ART.wide(m, 10) + (inf ? 9 : 0); if (inf) { R(W - 13, 6, 9, 7, '#1b1c21'); gly('inf', W - 12, 7, '#7dffb0'); } TXo(m, W - 5 - mw / 2 - (inf ? 4 : 0), 10, S.money < 15 ? '#ff8fab' : '#7dffb0', 10); TXo(s, W - 12 - mw - ART.wide(s, 10) / 2, 10, S.day >= LAST ? '#ffd166' : '#ffffff', 10);
    if (curLeg) { var a = 100, b = 180; R(a, 145, b - a + 60, 2, '#0008'); R(a, 145, Math.round((b - a + 60) * curLeg.done), 2, '#ffd166'); R(a - 1 + Math.round((b - a + 60) * curLeg.done), 143, 3, 6, '#fff'); }
  }
  function paintParts() {
    var ks = Object.keys(TALE.parts); $('.rt-parts-n').textContent = META.parts.length + '/' + ks.length;
    $('.rt-parts').innerHTML = Object.keys(TALE.places).map(function (c) { return '<h4>' + esc(B(TALE.places[c])) + '</h4><div>' + ks.filter(function (k) { return TALE.parts[k].c === c; }).map(function (k) { var p = TALE.parts[k]; return '<p class="' + (part(k) ? 'got' : '') + (fitted(k) ? ' now' : '') + '">' + px(p.i) + '<span><b>' + esc(B(p)) + (part(k) ? '' : ' <small>' + money(p.cost) + '</small>') + '</b>' + esc(B(p.d)) + '</span></p>'; }).join('') + '</div>'; }).join('');
  }
  function paintHud() { root.classList.toggle('in-fight', !!F); }
  var WHERE = { south: { en: 'By the roads of southern England.', zh: '长在英格兰南部的路边。' }, wales: { en: 'In Wales.', zh: '长在威尔士。' }, city: { en: 'On the way into big cities.', zh: '长在大城市附近。' }, moor: { en: 'Up on the moors: Peak District, York, Durham.', zh: '长在荒原上：峰区、约克、达勒姆一带。' }, coast: { en: 'By the sea at Blackpool.', zh: '长在布莱克浦的海边。' }, lakes: { en: 'In the Lake District.', zh: '长在湖区。' }, high: { en: 'In the Highlands.', zh: '长在苏格兰高地。' } };
  function paintSide() {
    logBox.innerHTML = S.log.slice(0, 20).map(function (l) { return '<li><b>' + T('D', '第') + l.d + T('', '天') + '</b> ' + esc(T(l.en, l.zh)) + '</li>'; }).join('') || '<li class="muted">' + T('The road is waiting.', '路在等你。') + '</li>';
    var all = S.cards.map(function (k) { return '<figure><img src="assets/img/showcase/postcards/' + k + '.webp" alt="" loading="lazy"><figcaption>' + esc(B(N[k])) + '</figcaption></figure>'; })
      .concat(S.museums.map(function (k) { return '<figure class="mu"><img src="assets/img/showcase/museums/' + MUSEUMS[k].img + '.webp" alt="" loading="lazy"><figcaption>' + esc(B(MUSEUMS[k])) + '</figcaption></figure>'; }));
    cardsBox.innerHTML = all.join('') || '<p class="muted">' + T('Visit sights and museums to collect postcards.', '逛景点和博物馆来收集明信片。') + '</p>';
    $('.rt-cards-n').textContent = S.cards.length + S.museums.length;
    var got = META.fl || {}; $('.rt-fl-n').textContent = BLM.keys.filter(function (k) { return got[k]; }).length + '/' + BLM.keys.length;
    $('.rt-fl').innerHTML = '<p class="rt-fl-now">' + T('Tap the flowers that go by while you drive. This trip: ', '开车时点一下路边经过的花就能摘。这一趟：') + kinds() + T(' kinds. Bring eight to Skye and see.', ' 种。带八种到斯凯岛，看看会怎样。') + '</p>' + BLM.keys.map(function (k) { var f = BLM.all[k], h = got[k]; return '<p class="' + (h ? 'got' : '') + (S.fl[k] ? ' now' : '') + '">' + BLM.icon(k) + '<span><b>' + (h ? esc(B(f)) + ' <small>×' + h + '</small>' : '???') + '</b>' + (h ? esc(B(f.d)) : esc(B(WHERE[f.r]))) + '</span></p>'; }).join('');
  }
  // town names side-step each other: every name tries a few places round its pin and keeps the emptiest
  function spread() {
    var box = mapBox.getBoundingClientRect(), taken = [], hit = function (a, b) { return Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)); };
    if (!box.width) return;
    var pins = Array.prototype.slice.call(mapBox.querySelectorAll('.pin')).filter(function (g) { return g.querySelector('text'); });
    pins.forEach(function (g) { var q = g.querySelector('circle').getBoundingClientRect(); taken.push(q, q, q); });
    Array.prototype.forEach.call(mapBox.querySelectorAll('.rt-zoom'), function (z) { taken.push(z.getBoundingClientRect()); }); taken.push(sheet.querySelector('.rt-x').getBoundingClientRect());
    pins.sort(function (a, b) { return b.classList.contains('here') - a.classList.contains('here'); }).forEach(function (g) {
      var t = g.querySelector('text'), m = t.querySelector('tspan'), up = g.classList.contains('below') ? 1 : 0, best = null, two = m ? 1 : 0;
      var spots = [['middle', 0, two ? -1.9 : -0.85], ['middle', 0, 1.55], ['start', 11, two ? -0.2 : 0.35], ['end', -11, two ? -0.2 : 0.35], ['start', 7, -1.4], ['end', -7, -1.4], ['start', 7, 1.3], ['end', -7, 1.3]]; if (up) spots.unshift(spots.splice(1, 1)[0]);
      var put = function (c) { t.style.textAnchor = c[0]; t.setAttribute('x', c[1]); t.setAttribute('y', c[2] + 'em'); if (m) m.setAttribute('x', c[1]); return t.getBoundingClientRect(); };
      spots.forEach(function (c, i) { var b = put(c), out = b.width * b.height - hit(b, box), v = out * 4 + i * 3 + taken.reduce(function (n, q) { return n + hit(b, q); }, 0); if (!best || v < best.v) best = { v: v, c: c }; });
      taken.push(put(best.c));
    });
  }
  function paintMap() {
    var near = {}; if (!curLeg && !S.over) (ADJ[S.node] || []).forEach(function (a) { near[a[0]] = a[1]; });
    var X = function (k) { return N[k].x * 5.76; }, Y = function (k) { return N[k].y * 8.56; };
    var lines = E.map(function (e) {
      var on = (e[0] === S.node && near[e[1]]) || (e[1] === S.node && near[e[0]]);
      return '<line x1="' + X(e[0]) + '" y1="' + Y(e[0]) + '" x2="' + X(e[1]) + '" y2="' + Y(e[1]) + '" class="' + (on ? 'on' : '') + '"/>';
    }).join('');
    // the roads you have driven are in flower
    var fsz = wholeMap ? 2.4 : 1.5, col = kinds() ? Object.keys(S.fl) : ['dandelion'], petals = S.path.map(function (e, j) {
      var x0 = X(e[0]), y0 = Y(e[0]), dx = X(e[1]) - x0, dy = Y(e[1]) - y0, n = Math.max(2, Math.round(Math.sqrt(dx * dx + dy * dy) / (wholeMap ? 17 : 11))), h = '';
      for (var i = 1; i < n; i++) { var q = i / n, a = (i % 2 ? 1 : -1) * (2 + (i * 5 + j) % 3), d = Math.sqrt(dx * dx + dy * dy); h += '<g transform="translate(' + (x0 + dx * q - dy / d * a).toFixed(1) + ',' + (y0 + dy * q + dx / d * a).toFixed(1) + ') scale(' + fsz + ')"><path d="M-3-1h2v-2h2v2h2v2h-2v2h-2v-2h-2z" fill="' + BLM.top(col[(i + j) % col.length]) + '" stroke="#1b1c21" stroke-width=".7"/><path d="M-1-1h2v2h-2z" fill="#fff7d0"/></g>'; }
      return h;
    }).join('');
    var pins = Object.keys(N).sort(function (a, b) { return (near[a] || a === S.node ? 1 : 0) - (near[b] || b === S.node ? 1 : 0); }).map(function (k) {
      var cls = k === S.node ? 'here' : near[k] ? 'go' : S.seen[k] ? 'seen' : '';
      if (k === 'skye') cls += ' goal';
      var below = k !== S.node && N[k].y > N[S.node].y;
      return '<g class="pin ' + cls + (below ? ' below' : '') + '" data-k="' + k + '" transform="translate(' + X(k) + ',' + Y(k) + ')"' + (near[k] ? ' tabindex="0" role="button" aria-label="' + esc(B(N[k])) + '"' : '') + '><circle r="' + (k === S.node ? 7 : near[k] ? 6 : 4) + '"/>' + (near[k] ? '<circle class="hit" r="17"/>' : '') +
        (near[k] || k === S.node || k === 'skye' ? (k === S.node ? '<text x="-12" y=".35em" style="text-anchor:end">' : '<text y="' + (below ? 1.55 : near[k] ? -1.9 : -0.85) + 'em">') + esc(B(N[k])) + (near[k] ? '<tspan class="mi" x="0" dy="1.1em">' + near[k] + 'mi ' + ROAD[roadKind(S.node, k)].i + '</tspan>' : '') + '</text>' : '') + '</g>';
    }).join('');
    var vb = '70 110 430 640';
    if (!wholeMap) {
      var ks = [S.node].concat(Object.keys(near)), xs = ks.map(X), ys = ks.map(Y);
      var x0 = Math.min.apply(0, xs) - 46, x1 = Math.max.apply(0, xs) + 46, y0 = Math.min.apply(0, ys) - 40, y1 = Math.max.apply(0, ys) + 30;
      var w = Math.max(x1 - x0, 200), h = Math.max(y1 - y0, 250); if (w / h > 1.334) h = w / 1.334; else w = h * 1.334;
      var cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; vb = Math.round(cx - w / 2) + ' ' + Math.round(cy - h / 2) + ' ' + Math.round(w) + ' ' + Math.round(h);
    }
    var sc = wholeMap ? 1.5 : parseFloat(vb.split(' ')[2]) / 430 * (sheet.clientWidth < 500 ? 1.25 : 1), fs = 13;
    mapBox.innerHTML = '<button type="button" class="rt-zoom" aria-label="' + T('Zoom', '缩放') + '">' + px(wholeMap ? '🔎' : '🌍') + '</button><svg viewBox="' + vb + '" style="--fs:' + fs + 'px" role="img" aria-label="' + T('Route map', '路线地图') + '"><image href="assets/img/showcase/map-uk.webp" width="576" height="856"/>' + lines + petals + pins + '</svg>';
    Array.prototype.forEach.call(mapBox.querySelectorAll('.pin'), function (g) { g.setAttribute('transform', g.getAttribute('transform') + ' scale(' + Math.max(0.3, sc).toFixed(2) + ')'); });
    spread();
    mapBox.querySelector('.rt-zoom').onclick = function () { wholeMap = !wholeMap; paintMap(); };
    Array.prototype.forEach.call(mapBox.querySelectorAll('.pin.go'), function (p) {
      var go = function () { askDrive(p.getAttribute('data-k')); };
      p.addEventListener('click', go); p.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    });
  }
  function paint() { paintHud(); paintSide(); paintBoot(); $('.rt-ends-n').textContent = META.ends.length + '/' + Object.keys(TALE.ends).length; $('.rt-ends').innerHTML = album(); paintParts(); }

  // ------------------------------------------------------------------ at a stop: the roadside (view 0) and the high street (view 1)
  function waitingAt() { return Object.keys(PAX).filter(function (k) { return PAX[k].at === S.node && S.pax.indexOf(k) < 0 && S.delivered.indexOf(k) < 0 && !S['no_' + k]; }); }
  function streetX(i) { var w = Math.min(46, 312 / street.length); return 160 - street.length * w / 2 + i * w; }
  function streetScene(t) {
    var n = N[S.node]; ENV.next = null; ENV.road = 'a'; sky(visH, t, 0); hills(n.r, S.node.length * 1.3, 0, true);
    landmark(S.node, true); ART.haze(20, 110, visH > 19 || visH < 6.5 ? 0.12 : 0.3); // the town's landmark, over the roofs
    road(0, false); TOWN.street(S.node, street, streetX, { open: S.hour < 22, fuel: n.fuel ? n.fuel.toFixed(2) : '' });
    TOWN.near(S.node); passers(t); TOWN.passing(S.node, t, RY + 14); person(150, RY + 20, {}); S.pax.forEach(function (k, i) { var p = PAX[k], x = 172 + i * 20; if (p.dog) ART.dog(x, RY + 21, {}); else person(x, RY + 20, { col: p.col, hair: p.hair, dir: i % 2 ? 1 : -1 }); }); rainFx(t);
  }
  function roadsideFx(t) {
    waitingAt().forEach(function (k, i) { var p = PAX[k], x = 168 + i * 34; if (p.dog) ART.dog(x, RY + 17, {}); else { person(x, RY + 23, { col: p.col, hair: p.hair, dir: -1, arm: Math.floor(t / 600) % 4 ? 'fwd' : 'wave' }); R(x + 7, RY + 8, 7, 9, cc('#7a4a34')); } });
    // the finger post
    R(301, 62, 3, 76, cc('#e8e4d8')); R(301, 62, 1, 76, cc('#ffffff')); C(302, 60, 3, cc('#2a2c34')); [['#1f6b3a', 0, 1], ['#2756a8', 13, -1], ['#7a4a24', 26, 1]].forEach(function (b) { var y = 68 + b[1]; if (b[2] > 0) P([284, y, 312, y, 318, y + 5, 312, y + 10, 284, y + 10], cc(b[0])); else P([318, y, 290, y, 284, y + 5, 290, y + 10, 318, y + 10], cc(b[0])); R(291, y + 4, 18, 2, cc('#ffffff')); });
  }
  function gear(i0) {
    var on = SND.isOn(), h = slot(0, 'map', { i: '🗺️', label: T('Map: where next?', '地图：下一站去哪儿？'), cls: 'glow' }) + slot(1, 'boot', { i: '🧳', tag: used() + '/' + cap(), label: T('The boot', '后备厢') }) + slot(2, 'book', { i: '📖', label: T('Travel book: postcards, endings, log, help', '旅行手册：明信片、结局、日志、玩法') });
    return h + radio(3);
  }
  function radio(i) { var on = SND.isOn(); return slot(i, 'radio', { i: on ? '📻' : '🔇', label: on ? T('Radio: ', '收音机：') + B(SND.tapes[S.tape]) : T('Radio and sounds are off', '收音机和音效关着') }) + (on && S.tapes.length > 1 ? slot(i + 1, 'tape', { i: '⏭️', tag: (S.tapes.indexOf(S.tape) + 1) + '/' + S.tapes.length, label: T('Next tape', '换一盘磁带') }) : ''); }
  function radioMap(map, again) { SND.tape(S.tape); map.radio = function () { SND.toggle(); again(); }; map.tape = function () { S.tape = S.tapes[(S.tapes.indexOf(S.tape) + 1) % S.tapes.length]; SND.tape(S.tape); save(); again(); caption('', '📼 ' + esc(B(SND.tapes[S.tape]))); }; return map; }
  function place(acts, map, msg) {
    hush();
    var by = {}, h = '', tray = 4 + (SND.isOn() && S.tapes.length > 1 ? 1 : 0), order = ['fuel', 'shop', 'garage', 'eat', 'museum', 'job', 'sleep', 'wait'];
    acts.forEach(function (a) { by[a.id] = a; }); street = order.filter(function (k) { return by[k]; });
    shut(); armed = null; cards = false; A = null; caption('', msg);
    var full = function (a) { return a.label + (a.sub ? ' · ' + a.sub : ''); }, cost = function (a) { return (/£\d+/.exec(a.sub) || [''])[0]; };
    if (view) {
      street.forEach(function (k, i) { var a = by[k], w = Math.min(46, 312 / street.length); h += hot(k, streetX(i), 50, w, 78, { i: ICON[k], tag: k === 'garage' ? '' : k === 'sleep' ? '🌙' : cost(a) || (k === 'wait' ? '⚡+' + (10 + mod('rest')) : k === 'job' ? '3h' : ''), label: full(a), dis: a.dis, cls: 'spot' }); });
      h += hot('view', 2, 122, 36, 26, { i: '🚗', label: T('Back to the car', '回到车边'), cls: 'edge r' });
    } else {
      if (by.sight) h += hot('sight', 146, 22, 132, 80, { i: '📷', label: full(by.sight), cls: 'spot look' });
      acts.filter(function (a) { return /^pax_/.test(a.id); }).forEach(function (a, i) { var k = a.id.slice(4); h += hot(a.id, 152 + i * 34, 84, 33, 52, { i: '👋', label: full(a), dis: a.dis, cls: 'spot who' }); });
      h += hot('boot', 58, 98, 74, 36, { label: T('The boot of the Jazz', 'Jazz 的后备厢'), cls: 'spot' }) + hot('map', 280, 48, 40, 90, { label: T('The road sign: where next?', '路牌：下一站去哪儿？'), cls: 'spot' }) + hot('view', 2, 60, 36, 44, { i: '🏠', label: T('Into town: food, fuel, beds, garage', '进城：吃饭、加油、住宿、修车'), cls: 'edge l' });
    }
    h += gear(); ['stayM', 'stayF', 'learn', 'dusk', 'busk', 'home'].forEach(function (k) { if (by[k] && tray < 9) h += slot(tray++, k, { i: ICON[k], label: full(by[k]), cls: k === 'home' ? '' : 'glow' }); });
    ['jelly'].concat(S.pax).forEach(function (k, i) { h += hot('face_' + k, 6 + i * seatW(), 157, seatW() - 4, 40, { label: k === 'jelly' ? T('You', '你自己') : B(PAX[k]), cls: 'face' }); map['face_' + k] = function () { k === 'jelly' ? meCard() : paxCard(k); }; });
    if (S.stems.length) { h += hot('jar', 250, 128, 25, 24, { label: T('Your flowers: ', '你的花：') + kinds() + '/12', cls: 'spot' }); map.jar = function () { sheet.setAttribute('data-tab', 'fl'); open('book'); }; }
    panel.innerHTML = h;
    map.view = function () { view = view ? 0 : 1; SND.sfx('click'); place(acts, map, ''); };
    map.map = function () { open('map'); }; map.boot = function () { open('boot'); }; map.book = function () { open('book'); };
    wire(radioMap(map, function () { place(acts, map, ''); }));
  }
  // ---- what the endings ask for, in one place: the buttons, the hints and the travel book all look here
  function shifts() { return trait('keeper') ? 2 : 3; }
  function farmer() { return S.delivered.indexOf('biscuit') >= 0 && (trait('roots') || lvl('biscuit') > 1); }
  function canHome() { return trait('home') || S.mum !== 'rare'; }
  function homely() { return trait('home') || (S.mum !== 'rare' && (S.mood < 30 || S.money < 10)); }
  function sets() { return trait('maker') ? 1 : 2; }
  function callum() { return S.pax.indexOf('callum') >= 0 || S.delivered.indexOf('callum') >= 0; }
  function goHome() { S.over = 'home'; save(); ending(); }
  function progress(k) {
    if (S.over || !S.legs) return '';
    if (k === 'friends') return '💬 ' + Math.min(S.close.length, 3) + '/3';
    if (k === 'band') return '🎻 ' + (callum() ? 1 : 0) + '/1 · 🎩 ' + Math.min(S.busked, sets()) + '/' + sets();
    if (k === 'bloom') return '🌼 ' + Math.min(kinds(), 8) + '/8';
    if (k === 'museum') return '🚂 ' + Math.min(S.museums.length, shifts()) + '/' + shifts();
    if (k === 'farm') return '🐕 ' + (S.delivered.indexOf('biscuit') >= 0 ? '✓' : S.pax.indexOf('biscuit') >= 0 ? T('in the car', '在车上') : T('not met yet', '还没遇到'));
    return '';
  }
  // when an ending is close, somebody in the car says so, once
  function nudge() {
    var on = function (k) { return S.pax.indexOf(k) >= 0; }, any = S.pax.filter(function (k) { return !PAX[k].dog; })[0] || 'jelly', here = S.node, m = N[here].museum, left = shifts() - S.museums.length, shy = S.pax.filter(function (k) { return S.close.indexOf(k) < 0; })[0], q = [];
    if (left <= 0 && m && S.museums.indexOf(m) >= 0) q.push(['shift', on('ted') ? 'ted' : any, T('There\'s a card in the museum window: "Night watch wanted."', '博物馆窗上贴着一张纸：“招夜班看守。”')]);
    if (here === 'glencoe' && farmer()) q.push(['lambs', any, T('The farmer looks tired. There\'s a spare room over the barn, too.', '农场主看起来很累。谷仓楼上好像还有间空房。')]);
    if (left === 1) q.push(['mus', on('ted') ? 'ted' : any, T('One more museum and they\'ll have to give you a job.', '再逛一家博物馆，他们就得给你发工作证了。')]);
    if (on('callum') && S.busked < sets()) q.push(sets() - S.busked === 1 ? ['set1', 'callum', T('Busk with me once more and I\'ll not freeze on the night. You could be up there too.', '再陪我卖艺一次，到时候我就不会卡住了。你也可以一起上台。')] : ['set2', 'callum', T('Fancy busking? Two goes and we\'re practically a band.', '去街头卖艺吗？来两次，咱们就算个乐队了。')]);
    if (on('biscuit') && /lochlomond|fortwilliam|glasgow/.test(here)) q.push(['dog', 'biscuit', T('(nose out of the window: Glencoe! Glencoe!)', '（鼻子伸出窗外：格伦科！格伦科！）')]);
    if (S.close.length === 2) q.push(['close', shy === 'biscuit' ? 'jelly' : shy || 'jelly', shy && shy !== 'biscuit' ? T('I\'ve got a story for you. Watch a sunset, or take a long drive.', '我有话想跟你说。去看场日落，或者开段长路吧。') : T('Two real friends already. One more, and it\'s a party.', '已经有两个真朋友了，再多一个就能开派对了。')]);
    if (S.missed) q.push(['sky', any, T('We\'re late anyway. Arrive in a good mood: there\'s always the sky.', '反正也迟到了，开开心心地到吧，至少还有天空。')]);
    if (homely()) q.push(['home', 'jelly', T('Mum would come and get me, if I rang.', '要是打个电话，妈妈会来接我的。')]);
    q = q.filter(function (x) { return !S.nudged[x[0]]; })[0]; if (!q || bubble.classList.contains('on')) return;
    S.nudged[q[0]] = 1; save(); say(q[1], q[2], 9000);
  }
  function meCard() {
    var li = S.traits.map(function (k) { var q = TALE.trait[k]; return q.i + ' ' + esc(B(q)) + T(': ', '：') + esc(B(q.d)); }).concat(S.perks.map(function (k) { return PERK[k].i + ' ' + B(PERK[k]) + T(': ', '：') + B(PERK[k].d); }));
    show('<h3>' + T('You', '你') + '</h3><p class="rt-msg">🎓 ' + (S.xp % XPL) + '/' + XPL + (li.length ? '<br>' + li.join('<br>') : '<br>' + T('Still working out who you are.', '还在弄清楚自己是谁。')) + '</p>' + (homely() ? btn('home', T('"Mum, can you come and get me?"', '“妈，你能来接我吗？”'), T('ends the trip', '旅程就此结束')) : '') + btn('back', T('Back', '返回'), '')); wire({ home: goHome, back: function () { stop(); } });
  }

  function stop(msg) {
    curLeg = null; moving = false;
    if (S.over) return ending();
    ENV.next = null; talking = null; dawn();
    if (deadline() && S.node !== 'skye') { if (S.day > LATE) { S.over = 'late'; save(); return ending(); } if (!S.missed) return missed(); }
    var up = news(); if (up) msg = (msg ? msg + '<br>' : '') + up;
    bay = null;
    var n = N[S.node], here = S.node, acts = [], map = {};
    var waiting = waitingAt();
    var late = S.hour >= 22, mealCost = (has('cook') ? 6 : 12) * (1 + S.pax.filter(function (k) { return !PAX[k].dog; }).length);
    if (here === 'skye') return arrive();
    if (!late && !S['sight_' + here]) { acts.push(btn('sight', T('See ', '去看') + esc(B(n.sight)), T((1.5 - mod('sight')) + ' h · postcard', (1.5 - mod('sight')) + ' 小时 · 得到明信片'))); map.sight = sight; }
    if (!late && n.museum && S.museums.indexOf(n.museum) < 0) { var m = MUSEUMS[n.museum], fee = freeIn() ? 0 : m.fee; acts.push(btn('museum', esc(B(m)), (fee ? money(fee) : T('free', '免费')) + ' · ' + T('2 h', '2 小时') + (m.detour ? ' · ' + T('extra fuel', '多耗油') : ''), S.money < fee)); map.museum = museum; }
    if (n.fuel) { var need = Math.ceil(tank() - S.fuel); acts.push(btn('fuel', T('Fill up', '加满油'), need ? money(need * n.fuel) + ' · £' + n.fuel.toFixed(2) + '/L' : T('tank is full', '油箱是满的'), !need || S.money < 5)); map.fuel = refuel; }
    if (points() > 0) { acts.unshift(btn('learn', '🎓 ' + T('Learn something', '学一项本领'), T('from the road so far', '这一路没白开'))); map.learn = learn; }
    if (n.fuel && !late) { acts.push(btn('shop', T('Petrol station shop', '加油站小店'), T('things for the boot', '买点东西放后备厢'))); map.shop = function () { shop(); }; }
    if (!late) { acts.push(btn('eat', T('Eat', '吃饭'), money(mealCost) + (has('cook') ? T(' · Priya picks the place', ' · 普丽娅选的店') : ''), S.money < mealCost)); map.eat = function () { eat(mealCost); }; }
    if (!late && (S.jobsDay[here] || 0) < S.day) { acts.push(btn('job', T('Odd job', '打零工'), T('3 h · earn money', '3 小时 · 赚钱'), S.energy < 20)); map.job = job; }
    if (!late && has('fiddle')) { acts.push(btn('busk', T('Busk with Callum', '和卡勒姆街头卖艺'), T('1 h', '1 小时'))); map.busk = busk; }
    if (!late && n.garage) { acts.push(btn('garage', T('Garage', '修车厂'), (S.car < 95 ? T('repairs: ', '修车：') + money(fixCost()) + ' · ' : '') + T('parts that stay for good', '还能改装'))); map.garage = function () { garage(); }; }
    if (S.hour >= 18 && S.hour < 21.3 && S.weather !== 'rain' && S.duskDay !== S.day) { acts.unshift(btn('dusk', '🌇 ' + T('Watch the light go', '看太阳下山'), T('1 h · mood +', '1 小时 · 心情 +') + (15 * (trait('stars') ? 2 : 1) + mod('dusk')) + (S.pax.length ? T(' · closer to everyone', ' · 和大家更熟') : ''))); map.dusk = dusk; }
    if (n.museum && S.museums.length >= shifts() && S.museums.indexOf(n.museum) >= 0) { acts.unshift(btn('stayM', '🚂 ' + T('"Are you hiring?"', '“你们招人吗？”'), T('the trip ends here, on purpose', '旅程到此为止，是你自己选的'))); map.stayM = function () { S.over = 'museum'; save(); ending(); }; }
    if (homely()) { acts.push(btn('home', '📞 ' + T('"Mum, can you come and get me?"', '“妈，你能来接我吗？”'), T('ends the trip', '旅程就此结束'))); map.home = goHome; }
    if (here === 'glencoe' && farmer()) { acts.unshift(btn('stayF', '🐑 ' + T('Stay and help with the lambs', '留下来帮忙照顾羊羔'), T('the trip ends here, on purpose', '旅程到此为止，是你自己选的'))); map.stayF = function () { S.over = 'farm'; save(); ending(); }; }
    waiting.forEach(function (k) { var p = PAX[k]; acts.push(btn('pax_' + k, T('Pick up ', '载上') + esc(B(p)), esc(B(p.job)) + ' → ' + esc(B(N[p.to])) + ' · ' + LUG[k][0] + ' ' + (S.pax.length >= ride().seats ? T('no seat left', '没有空座了') : !room4(lug(k)) ? T('no room in the boot', '后备厢放不下') : lug(k) ? T('luggage: ' + lug(k), '行李 ' + lug(k) + ' 格') : T('luggage goes under the seat', '行李塞座位底下')), S.pax.length >= ride().seats || !room4(lug(k)))); map['pax_' + k] = function () { pickUp(k); }; });
    acts.push(btn('sleep', T('Stay the night', '在这里过夜'), T('B&amp;B, hostel or the back seat', '民宿、青旅或者睡车里'))); map.sleep = sleepMenu;
    if (!late) { acts.push(btn('wait', T('Rest an hour', '休息一小时'), T('energy +', '精力 +') + (10 + mod('rest')))); map.wait = function () { S.hour += 1; bump('energy', 10 + mod('rest')); play('rest', { cap: T('Resting on a bench…', '在长椅上歇一会儿……') }, 1800, function () { after(T('You feel a bit better.', '感觉好一点了。')); }); }; }
    if (late && !msg) msg = T('It\'s late. Driving at night is tiring.', '已经很晚了，夜里开车很累。');
    paint(); place(parse(acts.join('')).acts, map, msg || ''); nudge();
  }
  function after(msg) { save(); stop(msg); }
  function sight() {
    var n = N[S.node], add = has('cam') ? (lvl('mei') > 2 ? 30 : 15) : 0;
    spend(1.5 - mod('sight')); bump('mood', 16 + (has('dog') ? 4 : 0)); S['sight_' + S.node] = 1; if (S.cards.indexOf(S.node) < 0) S.cards.push(S.node);
    if (add) S.money += add; var tp = rnd() < 0.4 ? findTape() : '';
    log('Saw ' + n.sight.en + ' in ' + n.en + '.', '在' + n.zh + '看了' + n.sight.zh + '。');
    play('sight', { cap: T('Looking at ', '正在看') + esc(B(n.sight)) + '…' }, 2800, function () { after(T('You got the ', '得到了') + esc(B(n)) + T(' postcard. ', '的明信片。') + (add ? T('Mei sold a print for £' + add + '.', '小美卖掉一张照片，赚了 £' + add + '。') : '') + tp); });
  }
  function freeIn() { return S.pax.indexOf('ted') >= 0 && lvl('ted') > 2; }
  function museum() {
    var m = MUSEUMS[N[S.node].museum];
    S.money -= freeIn() ? 0 : m.fee; spend(2); if (trait('keeper')) bump('energy', 14); bump('mood', 22 + (has('rail') ? 12 : 0)); S.museums.push(N[S.node].museum); var gift = rnd() < 0.35 ? giftPart() : '';
    if (m.detour) bump('fuel', -m.detour);
    log('Visited ' + m.en + ' and saw ' + m.star.en + '.', '参观了' + m.zh + '，看到了' + m.star.zh + '。');
    play('museum', { m: N[S.node].museum, ted: has('rail'), cap: T('Wandering the galleries…', '在展厅里慢慢逛……') }, 3200, function () { after(T('You stood next to ', '你站在了') + esc(B(m.star)) + T('.', '旁边。') + (has('rail') ? T(' Ted has a story about it, of course.', '泰德当然有一段关于它的故事。') : '') + gift); });
  }
  function refuel() {
    var n = N[S.node], need = tank() - S.fuel, can = Math.min(need, S.money / n.fuel), cost = can * n.fuel;
    S.fuel += can; S.money = Math.max(0, Math.round((S.money - cost) * 100) / 100); S.hour += 0.25;
    log('Filled up in ' + n.en + ' for ' + money(cost) + '.', '在' + n.zh + '加油花了 ' + money(cost) + '。');
    play('fuel', { l: can, cost: cost, cap: T('Filling up…', '加油中……') }, 2600, function () { after(can < need - 0.5 ? T('That\'s all the money could buy.', '钱只够加这么多了。') : T('Tank full. The Jazz is happy.', '加满了，Jazz 很开心。')); });
  }
  function eat(cost) {
    S.money -= cost; S.hour += 1; bump('energy', (has('cook') ? 25 : 18) + mod('eat')); bump('mood', 10); S.ate++;
    var k = foodKey(), names = { cakes: T('Welsh cakes', '威尔士小饼'), haggis: T('a haggis supper', '一份哈吉斯'), chips: T('fish and chips on the prom', '海边的炸鱼薯条'), meal: T('a meal deal', '超市套餐'), pie: T('a pie and mash', '馅饼土豆泥'), curry: T('a curry', '一份咖喱'), breakfast: T('a full English', '一份英式早餐') };
    play('eat', { kind: k, priya: has('cook'), cap: T('Eating ', '正在吃') + names[k] + '…' }, 2600, function () { after(T('You had ', '你吃了') + names[k] + T('.', '。')); });
  }
  function job() {
    var j = pick(JOBS), pay = Math.round(j.pay[0] + rnd() * (j.pay[1] - j.pay[0]));
    S.jobsDay[S.node] = S.day; spend(3); bump('energy', trait('roots') ? -4 : -12); S.money += pay;
    log('Earned ' + money(pay) + ': ' + j.en + '.', '打零工赚了 ' + money(pay) + '：' + j.zh + '。');
    play('job', { a: j.a, pay: pay, cap: T('Working: ', '打工中：') + B(j) + '…' }, 3000, function () { after(T('You ', '你去') + B(j) + T(' and earned ', '，赚了 ') + money(pay) + T('.', '。')); });
  }
  function busk() {
    var pay = Math.round(15 + rnd() * 35 + (N[S.node].r === 'city' ? 15 : 0)); if (lvl('callum') > 2) pay = Math.round(pay * 1.5); pay = Math.round(pay * pct('busk'));
    S.hour += 1; S.money += pay; bump('mood', trait('maker') ? 14 : 8); bond('callum', 1); S.busked = (S.busked || 0) + 1;
    log('Busked with Callum for ' + money(pay) + '.', '和卡勒姆卖艺赚了 ' + money(pay) + '。');
    play('busk', { pay: pay, cap: T('Playing for the street…', '在街头演奏……') }, 2800, function () { after(T('A small crowd, a full hat: ', '围了一小圈人，帽子里有 ') + money(pay) + T('.', '。') + br(news())); });
  }
  function fix(cost) {
    S.money -= cost; S.car = 100; S.hour += 1.5;
    log('Garage fixed the car for ' + money(cost) + '.', '修车厂修车花了 ' + money(cost) + '。');
    play('fix', { cap: T('The mechanic gets to work…', '修车师傅开工了……') }, 2600, function () { after(T('New oil, tight bolts, a clean bill of health.', '换了机油，拧紧了螺丝，车况满分。')); });
  }
  function pickUp(k) {
    var p = PAX[k]; S.pax.push(k); S.px[k] = S.px[k] || { xp: 0, told: 0 }; bump('mood', 8);
    log('Picked up ' + p.en + ', ' + p.job.en + '.', '载上了' + p.zh + '，' + p.job.zh + '。');
    play('pickup', { k: k, cap: esc(B(p)) + T(' is getting in…', '正在上车……') }, 2200, function () { after(esc(B(p)) + T(' jumps in. ', '上车了。') + esc(B(SKILL[p.skill])) + T('.', '。') + '<br>😅 ' + esc(B(TALE.pax[k].quirk)) + T('.', '。')); });
  }
  function sleepMenu() {
    var n = N[S.node], people = 1 + S.pax.filter(function (k) { return !PAX[k].dog; }).length;
    var bnb = (n.r === 'city' ? 75 : 60) + (people - 1) * 25, hostel = 26 * people;
    show('<div class="rt-place"><h3>' + T('Where to sleep?', '睡在哪里？') + '</h3></div><div class="rt-acts">' +
      btn('bnb', T('B&amp;B', '民宿'), money(bnb) + ' · ' + T('full energy, all moves back', '精力回满，招数全部恢复'), S.money < bnb) +
      btn('hostel', T('Hostel', '青年旅舍'), money(hostel) + ' · ' + T('energy 85, 2 uses back for each move', '精力 85，每招恢复 2 次'), S.money < hostel) +
      btn('car', T('Sleep in the Jazz', '睡在 Jazz 里'), (carry('blanket') ? T('free · under the tartan blanket', '免费 · 盖着格子毛毯') : T('free · stiff neck', '免费 · 落枕')) + T(' · each move gets ', ' · 每招恢复 ') + (1 + mod('carMoves')) + T(' back', ' 次')) + btn('back', T('Not yet', '先不睡'), '') + '</div>');
    wire({ bnb: function () { sleep(bnb, 100, 12, 'B&B'); }, hostel: function () { sleep(hostel, 85, 4, 'hostel'); }, car: function () { carry('blanket') ? sleep(0, 78, 2, 'car') : sleep(0, 60, -10, 'car'); }, back: function () { stop(); } });
  }
  function sleep(cost, energy, mood, kind) {
    var h0 = S.hour; S.money -= cost; S.day++; S.hour = kind === 'B&B' ? 8.5 : 8; if (kind === 'car') { energy = Math.min(energy + mod('carEnergy'), 98); mood += mod('carMood'); } S.energy = Math.max(S.energy, energy); if (S.mood > 60) S.mood -= Math.round((S.mood - 60) * 0.5); bump('mood', mood); // a night takes the edge off a great day S.slept++; var back = kind === 'B&B' ? 9 : kind === 'hostel' ? 2 : 1 + mod('carMoves'); Object.keys(S.uses).forEach(function (k) { S.uses[k] = Math.max(0, S.uses[k] - back); }); if (kind !== 'car' && trait('home')) bump('mood', 8); if (S.mum === 'often') { S.hour += 0.5; bump('mood', 4); } if (S.pax.indexOf('callum') >= 0) S.hour += 1;
    S.jobsDay = {}; dayWeather();
    var en = kind === 'car' ? 'Slept in the Jazz in ' : 'Slept at a ' + kind + ' in ', zh = kind === 'car' ? '在' + N[S.node].zh + '睡在了车里' : '在' + N[S.node].zh + '住了' + (kind === 'B&B' ? '民宿' : '青旅');
    log(en + N[S.node].en + '.', zh + '。');
    play('sleep', { kind: kind === 'B&B' ? 'bnb' : kind, h0: h0, cap: T('Good night…', '晚安……') }, 3600, function () { after({ sun: T('Morning. The sky is clear.', '早上好，天很晴。'), cloud: T('Morning. Grey but dry.', '早上好，阴天，但没下雨。'), rain: T('Morning. It\'s raining, obviously.', '早上好。下雨了，当然。') }[S.weather]); });
  }

  // ---- sunset, garage, passengers, the last day
  function dusk() {
    var m = 15 * (trait('stars') ? 2 : 1) + mod('dusk'); S.duskDay = S.day; S.hour += 1; m = Math.round(bump('mood', m)); bump('energy', 6); S.pax.forEach(function (k) { bond(k, 1); });
    log('Watched the light go in ' + N[S.node].en + '.', '在' + N[S.node].zh + '看着天色暗下来。');
    play('dusk', { cap: T('Nobody says much…', '谁都没怎么说话……') }, 5200, function () { // a good time for a story
      save(); var d = due(), end = function () { after(T('The bonnet was still warm. Mood +', '引擎盖还是热的。心情 +') + m + T('.', '。') + br(news())); }; if (d.length) tell(pick(d), end); else end();
    });
  }
  function br(s) { return s ? '<br>' + s : ''; }
  function price(v) { return Math.round(v * (trait('thrift') ? 0.85 : 1)); }
  function fixCost() { return price((100 - S.car) * 1.6 * pct('fix')); }
  // now and then a museum workshop hands you something off its own shelf
  function giftPart() {
    var ks = Object.keys(TALE.parts).filter(function (k) { return !part(k) && TALE.parts[k].cost <= 60; }); if (!ks.length) return '';
    var k = pick(ks), p = TALE.parts[k]; META.parts.push(k); if (!clash(k)) META.fit.push(k); saveMeta(); log('A museum gave you: ' + p.en + '.', '博物馆送了你：' + p.zh + '。');
    return '<br>' + p.i + ' ' + T('The workshop had a spare one going: ', '维修间正好多出一件，送给了你：') + esc(B(p)) + (fitted(k) ? T(' (fitted)', '（已装上）') : T(' (waiting at any garage)', '（到修车厂就能换上）'));
  }
  var bay = null, look = null; // the open workshop: which place on the car; look: a part being tried on
  function garage(msg, c) {
    var cost = fixCost(), map = { back: function () { c ? garage() : stop(); }, fix: function () { bay = null; fix(cost); } }, h = '', ks = Object.keys(TALE.parts), P = TALE.places;
    shut(); armed = null; cards = false; bay = c || 'all'; look = null; view = 1;
    if (c) ks.filter(function (k) { return TALE.parts[k].c === c; }).forEach(function (k, i) {
      var p = TALE.parts[k], cst = price(p.cost), own = part(k), on = fitted(k), poor = !own && S.money < cst, old = !on && clash(k), swap = old ? T(' · replaces: ', ' · 会换下') + B(TALE.parts[old]) : '';
      h += hot('x_' + k, 2 + i * 53, 103, 51, 45, { i: p.i, name: esc(B(p)), tag: on ? '✓' : own ? T('own', '已有') : money(cst), cls: 'pickc part' + (on ? ' fit' : own ? ' own' : '') + (p.g ? ' alt' : ''), dis: poor,
        label: B(p) + (own ? '' : ' · ' + money(cst)) + ' · ' + B(p.d) + swap + (on ? T(' · fitted, tap again to take it off', ' · 已装上，再点一下拆下来') : own ? T(' · yours, tap again to fit it', ' · 已经买过，再点一下装上') : poor ? T(' · not enough money', ' · 钱不够') : '') });
      map['x_' + k] = function () {
        var was = META.fit; META.fit = on ? was.filter(function (q) { return q !== k; }) : withPart(k);
        if (used() > cap()) { META.fit = was; return garage(T('The boot is too full to lose that space. Take something out first.', '后备厢太满了，少了这几格放不下。先拿点东西出来。'), c); }
        if (!own) { S.money -= cst; META.parts.push(k); S.hour += 0.5; log('Fitted: ' + p.en + '.', '装上了：' + p.zh + '。'); }
        S.fuel = Math.min(S.fuel, tank()); saveMeta(); save(); SND.sfx('spanner'); paint();
        garage(on ? esc(B(p)) + T(' is back on the shelf. It\'s still yours.', '拆下来了，还是你的。') : p.i + ' ' + esc(B(p)) + T(' fitted. ', '装好了：') + esc(B(p.d)) + T('.', '。') + (old ? T(' Off came: ', '换下了') + esc(B(TALE.parts[old])) + T('.', '。') : ''), c);
      };
    });
    else h += hot('fix', 246, 101, 70, 45, { i: '🔧', name: T('Fix her up', '把车修好'), tag: S.car > 94 ? '✓' : money(cost), cls: 'pickc', dis: S.car > 94 || S.money < cost, label: S.car > 94 ? T('Nothing to fix', '没什么要修的') : T('Fix her up', '把车修好') + ' · ' + money(cost) + ' · ' + T('car to 100', '车况修到 100') });
    Object.keys(P).forEach(function (k, i) { var n = ks.filter(function (q) { return TALE.parts[q].c === k && part(q); }).length; var ons = META.fit.filter(function (q) { return TALE.parts[q] && TALE.parts[q].c === k; }); h += slot(i, 'c_' + k, { i: P[k].i, tag: n + '/6', label: B(P[k]) + (ons.length ? T(': ', '：') + ons.map(function (q) { return B(TALE.parts[q]); }).join(T(', ', '、')) : ''), cls: c === k ? 'on' : ons.length ? 'has' : '' }); map['c_' + k] = function () { garage('', c === k ? null : k); }; });
    h += hot('back', 285, TY, 33, 33, { i: ICON.back, label: T('Back', '返回'), cls: 'tray' });
    panel.innerHTML = h; wire(map);
    caption(c ? esc(B(P[c])) : T('Garage', '修车厂'), msg || (c ? (P[c].note ? esc(B(P[c].note)) : T('These all go on together.', '这些都可以一起装。')) + ' ' + T('Tap to look, tap again to fit.', '点一下看用处，再点一下装上。') : T('Most parts go on together. What you buy stays until you start over.', '想装多少装多少，只有少数几种互相冲突的要选一件。买过的一直都在，除非重新开始。') + ' 🔩 ' + META.parts.length + '/' + ks.length));
  }
  // the workshop, with the Jazz twice the size and whatever you are looking at already on it
  function garageScene(t) {
    ART.indoors(); R(0, 0, W, H, '#4b5262'); for (var y = 0; y < 104; y += 9) { R(0, y, W, 1, '#414757'); for (var x = (y / 9 % 2) * 10; x < W; x += 20) R(x, y, 1, 9, '#414757'); }
    R(0, 92, W, 58, '#7a7f8a'); ART.dots(0, 92, W, 58, '#6c717c', 0.4); R(0, 92, W, 2, '#343a48');
    R(8, 48, 46, 34, '#2d3340'); for (var i = 0; i < 5; i++) { R(13 + i * 8, 52 + (i % 2) * 3, 3, 16, '#aeb6c2'); R(12 + i * 8, 51 + (i % 2) * 3, 5, 4, '#c8483a'); } R(272, 46, 42, 3, '#8a5a34'); R(272, 66, 42, 3, '#8a5a34'); for (i = 0; i < 3; i++) { C(279 + i * 13, 39, 6, '#1b1c21'); C(279 + i * 13, 39, 3, '#8a919c'); R(275 + i * 13, 57, 8, 9, ['#c8483a', '#e0a01c', '#2f7d4a'][i]); }
    var f = look ? withPart(look) : META.fit;
    bigCar(f);
    R(122, 82, 4, 26, '#c8323a'); R(222, 82, 4, 26, '#c8323a'); R(112, 80, 124, 3, '#e0453c'); R(112, 108, 124, 3, '#8a2a24');
  }
  function bigCar(f, k, x) {
    var top = ART.tall(S.ride, f) - 1; // small enough for whatever is on the roof
    k = Math.min(k || 2.1, 90 / (28.5 - top)); ART.jazz((x || 174) - 33, 98 - 28.5, { k: k, ride: S.ride, fit: f, off: 1, lift: 1, spin: 0 }, [driver()]);
  }
  function paxCard(k) {
    var p = PAX[k], t = TALE.pax[k], l = lvl(k), told = (S.px[k] || {}).told || 0, o = PMOVE[k];
    show('<div class="rt-place"><h3>' + esc(B(p)) + ' <small class="rt-lv">' + '★★★'.slice(0, l) + '☆☆☆'.slice(l) + ' → ' + esc(B(N[p.to])) + ' 💬' + told + '/3</small></h3><p class="rt-msg">' + esc(B(p.job)) + '</p><ul class="rt-traits"><li>' + o.i + ' ' + esc(B(o)) + '</li><li>🧩 ' + esc(B(SKILL[p.skill])) + '</li><li>😅 ' + esc(B(t.quirk)) + '</li><li class="' + (l > 1 ? '' : 'off') + '">★★ ' + esc(B(t.l2)) + '</li><li class="' + (l > 2 ? '' : 'off') + '">★★★ ' + esc(B(t.l3)) + '</li></ul></div><div class="rt-acts">' + btn('back', T('Back', '返回'), '') + (S.stems.length ? btn('give', T('Give flowers', '把花送给' + p.zh), S.gave[k] === S.day ? T('once a day is plenty', '一天送一次就够了') : S.stems.length < 3 ? T('a bunch takes 3, you have ' + S.stems.length, '一束要 3 朵，现在有 ' + S.stems.length + ' 朵') : T('3 flowers · closer · mood +4', '3 朵 · 更熟一点 · 心情 +4'), S.stems.length < 3 || S.gave[k] === S.day) : '') + btn('bye', T('Say goodbye here', '在这里道别'), T('frees a seat and boot space · mood −8', '腾出座位和后备厢 · 心情 −8')) + '</div>');
    wire({ back: function () { stop(); }, give: function () {
      var ks = S.stems.splice(-3); S.gave[k] = S.day; S.given++; bond(k, 2); bump('mood', 4); SND.sfx('pick'); log('Gave ' + p.en + ' a bunch of flowers.', '送了' + p.zh + '一束花。');
      after((p.dog ? T('Biscuit sniffs the ' + BLM.all[ks[2]].en.toLowerCase() + ', sneezes, and carries it round all day.', '饼干闻了闻' + BLM.all[ks[2]].zh + '，打了个喷嚏，然后叼着它走了一整天。') : esc(B(p)) + T(' looks at the flowers, then at you. "For me? You stopped for these?"', '看看花，又看看你：“给我的？你特意摘的？”')));
    }, bye: function () { S.pax.splice(S.pax.indexOf(k), 1); S['no_' + k] = 1; bump('mood', -8); log('Said goodbye to ' + p.en + ' in ' + N[S.node].en + '.', '在' + N[S.node].zh + '和' + p.zh + '道别了。'); after(k === 'biscuit' ? T('The nice people at the vet\'s will ring the farm. Biscuit watches you all the way to the corner.', '宠物诊所的好心人会给农场打电话。饼干一直看着你，直到你拐过街角。') : esc(B(p)) + T(' shoulders the bag. "It\'s fine. Really. Send a postcard."', '背起包：“没事，真的。记得寄明信片。”')); } });
  }
  var broke = null; // draws the breakdown again, now that a tow may be affordable
  window.roadToSkyeCheat = function () {
    META.cheat = !META.cheat; saveMeta(); purse(S); if (!picking()) save();
    if (idle()) bay ? garage('', bay === 'all' ? null : bay) : stop(); else if (curLeg && panel.querySelector('[data-a=tow]') && broke) broke();
    SND.sfx('ding'); caption('', META.cheat ? T('OJBK! The money never runs out.', 'OJBK！钱花不完了。') : T('OJBK off. Back to being broke.', 'OJBK 已关闭，回到穷光蛋生活。'));
    return META.cheat ? 'ON' : 'OFF';
  };
  function idle() { return !curLeg && !S.over && !(A && A.cb) && !picking(); }
  function missed() {
    S.missed = 1; save(); paint();
    show('<div class="rt-place"><h3>' + T('It\'s past eight on day ', '已经过了第 ') + LAST + T('', ' 天晚上八点') + '</h3><p class="rt-msg">' + T('Somewhere up there the first tune has started without you. You could turn round. Or you could go and see the place anyway.', '北边的某个地方，第一支舞曲已经响了，你不在场。你可以掉头回家，也可以还是去看看那个地方。') + '</p></div><div class="rt-acts">' + btn('on', T('Go to Skye anyway', '还是去斯凯岛'), T('two more days', '再开两天')) + (canHome() ? btn('home', '📞 ' + T('Ring Mum and go home', '打给妈妈，回家'), '') : '') + btn('quit', T('Call it here', '就到这里吧'), '') + '</div>');
    wire({ on: function () { stop(T('No clock to beat any more. The road feels wider.', '不用再赶时间了，路好像变宽了。')); }, home: goHome, quit: function () { S.over = 'late'; save(); ending(); } });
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
  function upgrade(s) { if (!TALE.car[s.ride]) s.ride = 'jazz'; s.traits = s.traits || []; s.uses = s.uses || {}; s.px = s.px || {}; s.close = s.close || []; s.news = s.news || []; s.asked = s.asked || {}; s.nudged = s.nudged || {}; s.fl = s.fl || {}; s.stems = s.stems || []; s.picked = s.picked || 0; s.given = s.given || 0; s.gave = s.gave || {}; s.path = s.path || []; s.tapes = s.tapes || [0]; s.tape = s.tape || 0; s.legs = s.legs || 0; s.busked = s.busked || 0; s.mum = s.mum || 'some'; if (s.mumLeft == null) s.mumLeft = s.momUsed ? 0 : 1; if (!s.boot) s.boot = [{ k: 'tape', u: 2 }, { k: 'flask', u: 2 }]; if (!s.perks) s.perks = []; s.xp = s.xp || 0; s.clean = s.clean || 0; s.trouble = s.trouble || {}; return purse(s); }
  function cap() { return ride().cap + (perk('pack') ? 2 : 0) + mod('cap'); }
  function used() { return S.boot.reduce(function (n, b) { return n + ITEM[b.k].size; }, 0) + S.pax.reduce(function (n, p) { return n + lug(p); }, 0); }
  function room4(n) { return used() + n <= cap(); }
  function carry(k) { return S.boot.some(function (b) { return b.k === k; }); }
  function useUp(b) { if (--b.u <= 0) S.boot.splice(S.boot.indexOf(b), 1); }
  function clears(o) { return T('clears ', '') + (o.n > 5 ? T('a whole run of ', '清一整串 ') : o.n > 1 ? T('up to ' + o.n + ' ', '最多清 ' + o.n + ' 个 ') : T('1 ', '清 1 个 ')) + (o.k ? o.k.map(function (k) { return KIND[k].i; }).join('') : T('of anything', '任意图标')); }
  function itemInfo(k) { var it = ITEM[k], a = []; if (it.n) a.push(clears(it)); if (it.tip) a.push(B(it.tip)); return a.join(T(', ', '，')); }
  var bootSel = null, bootBox = $('.rt-boot');
  function paintBoot() {
    var all = S.boot.map(function (b, i) { var it = ITEM[b.k]; return { s: it.size, h: '<button type="button" class="rt-item s' + it.size + (bootSel === b ? ' on' : '') + '" data-i="' + i + '" aria-pressed="' + (bootSel === b) + '" title="' + esc(B(it)) + '" aria-label="' + esc(B(it)) + '"><span>' + px(it.i) + '</span>' + (it.uses > 1 ? '<small>×' + b.u + '</small>' : '') + '</button>' }; })
      .concat(S.pax.map(function (p) { var l = LUG[p], nm = B(PAX[p]) + T(': ', '：') + T(l[2], l[3]); return { s: lug(p), h: '<span class="rt-item lug s' + lug(p) + '" role="img" title="' + esc(nm) + '" aria-label="' + esc(nm) + '"><span>' + px(l[0]) + '</span><small>' + esc(B(PAX[p])) + '</small></span>' }; }));
    all.sort(function (a, b) { return b.s - a.s; });
    var free = Math.max(0, cap() - used()), h = '<div class="rt-grid">' + all.map(function (x) { return x.h; }).join('') + new Array(free + 1).join('<i></i>') + '</div>';
    if (bootSel && S.boot.indexOf(bootSel) < 0) bootSel = null;
    if (bootSel) {
      var it = ITEM[bootSel.k], idle = !curLeg && !S.over && !(A && A.cb) && !picking();
      h += '<p><b>' + esc(B(it)) + '</b> ' + itemInfo(bootSel.k) + '</p>' + (idle ? '<div class="rt-boot-acts">' + (it.at ? '<button type="button" data-b="use" aria-label="' + T('Use now', '现在用') + '">' + px('✅') + '</button>' : '') + '<button type="button" data-b="drop" aria-label="' + T('Leave it here', '留在这里') + '">' + px('🗑️') + '</button></div>' : '');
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
      map['b_' + k] = function () { S.money -= price(it.cost); S.boot.push({ k: k, u: it.uses || 1 }); save(); paint(); shop(T('Into the boot: ', '放进后备厢：') + B(it) + T('.', '。')); };
      return btn('b_' + k, it.i + ' ' + esc(B(it)) + ' · ' + money(price(it.cost)), itemInfo(k) + ' · ' + (it.size > 1 ? T(it.size + ' spaces', '占 ' + it.size + ' 格') : T('1 space', '占 1 格')), S.money < price(it.cost) || !room4(it.size));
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
  // everyone's moves. max: how often before the next night's sleep
  var PMOVE = {
    nia: { i: '🔧', n: 4, k: ['car'], max: 2, en: 'Nia: "Pop the bonnet"', zh: '妮雅：“开引擎盖”' },
    tom: { i: '🗺️', n: 3, k: ['fuel', 'energy'], max: 2, en: 'Tom: "I know a way"', zh: '汤姆：“我认识路”' },
    mei: { i: '📷', calm: 1, max: 2, en: 'Mei: "Hold that light"', zh: '小美：“这个光线别动”' },
    priya: { i: '🍛', n: 3, k: ['energy', 'money'], max: 2, en: 'Priya: "Eat something"', zh: '普丽娅：“先吃点东西”' },
    callum: { i: '🎻', n: 2, max: 2, en: 'Callum: a quick reel', zh: '卡勒姆：来一段快舞曲' },
    ted: { i: '🚂', n: 3, k: ['money', 'energy'], max: 2, en: 'Ted: "Back in \'74…"', zh: '泰德：“七四年那会儿……”' },
    biscuit: { i: '🐕', n: 2, max: 2, en: 'Biscuit: woof', zh: '饼干：汪' }
  };
  var TIRED = 30, PUSH = 8; // below this energy you get one move fewer; a used-up move can be pushed for this much energy
  var RULE = {
    sheep: { en: 'They drift back: every second turn another one joins, unless Biscuit is watching.', zh: '羊会走回来：每两回合多一只，除非有饼干看着。' },
    flat: { en: 'Rusty nuts: icons marked ×2 need clearing twice. Nia or a spare wheel does it in one.', zh: '螺丝锈住了：标着 ×2 的要清两次。妮雅或备胎一次就行。' },
    roadworks: { en: 'Average speed check: one move a turn. One icon bites, and every second turn two do.', zh: '区间测速：每回合只能出一招。一个图标会发作，逢双数回合是两个。' },
    storm: { en: 'Hard to see: every move clears one icon fewer.', zh: '看不清路：每招都少清一个。' },
    pass: { en: 'He is not stopping: one more icon bites each turn.', zh: '他没打算停：每过一回合，多一个图标会发作。' },
    caravan: { en: 'Stuck behind it: every turn burns 0.4 L. Get down to 2 icons and you can overtake.', zh: '一直跟在后面：每回合多烧 0.4 升油。清到只剩 2 个就能超车。' },
    fog: { en: 'You only see what is right in front of you. Clearing an icon shows its neighbours.', zh: '只看得见眼前的图标。清掉一个，旁边的才会露出来。' },
    stag: { en: 'Easy now: one move a turn and it stays calm. Two or more and three icons bite.', zh: '轻一点：每回合只出一招它就很安静。出两招以上，会有三个图标发作。' }
  };
  var F = null, pops = [];
  function lvl(k) { var x = (S.px[k] || {}).xp || 0; return x >= 5 ? 3 : x >= 2 ? 2 : 1; }
  function bond(k, n) { var p = S.px[k] = S.px[k] || { xp: 0, told: 0 }, was = lvl(k); p.xp += n * ((trait('kind') ? 1.5 : 1) + mod('bond')); if (lvl(k) > was) { S.news.push(k); SND.sfx('ding'); } }
  function news() { var s = S.news.map(function (k) { return '⭐ ' + esc(B(PAX[k])) + T(' knows you better now (level ', '跟你更熟了（') + lvl(k) + T('): ', ' 级）：') + esc(B(TALE.pax[k]['l' + lvl(k)])) + T('.', '。'); }).join('<br>'); S.news = []; return s; }
  function moves() {
    var m = [{ id: 'steady', i: '🚗', n: perk('calm') ? 2 : 1, en: 'Steady hands', zh: '稳住方向盘' }, { id: 'ease', i: '🦶', n: 3 + mod('easeN'), k: ['fuel'], max: 3, en: 'Ease off', zh: '松一点油门' }, { id: 'breath', i: '🌬️', n: trait('quiet') ? 3 : 2, k: ['energy'], max: 3 + mod('breathMax'), en: 'Deep breath', zh: '深呼吸' }];
    if (perk('haggle')) m.push({ id: 'haggle', i: '🤝', n: 3, k: ['money'], max: 2, en: 'Sweet talk', zh: '好好说话' });
    if (perk('ear')) m.push({ id: 'ear', i: '👂', n: 3, k: ['car'], max: 2, en: 'Good ear', zh: '听声辨位' });
    S.pax.forEach(function (p) { var o = PMOVE[p], up = lvl(p) > 1 ? 1 : 0, x = { id: p, i: o.i, n: o.n && o.n + up, k: o.k, max: o.max + up, calm: o.calm, en: o.en, zh: o.zh }; if (p === 'biscuit' && F && F.tr.animal) x.n = 9; m.push(x); });
    S.boot.forEach(function (b, i) { var it = ITEM[b.k]; if (it.n) m.push({ id: 'i' + i, item: b, i: it.i, n: it.n, k: it.k, en: it.en, zh: it.zh }); });
    if (F && F.tr.id === 'storm' && !mod('rain')) m.forEach(function (x) { if (x.n) x.n = Math.max(1, x.n - 1); });
    m.forEach(function (x) { x.left = x.max ? x.max - (S.uses[x.id] || 0) : 99; });
    return m;
  }
  function fits(m, t) { return !m.k || m.k.indexOf(t.k) >= 0; }
  // the tapped icon and its neighbours to the right, as long as the move works on them
  function reach(m, i) { var out = []; if (!fits(m, F.row[i]) || (F.row[i].hid && m.k)) return out; for (var j = i; j < F.row.length && out.length < m.n && fits(m, F.row[j]); j++) out.push(j); return out; }
  function bites() { var id = F.tr.id; return F.calm || (F.turn === 1 && mod('early')) ? 0 : id === 'roadworks' ? (F.turn % 2 ? 1 : 2) : id === 'pass' ? Math.min(4, F.turn) : id === 'stag' ? (F.used > 1 ? 3 : 1) : F.turn > 1 ? 3 : 2; }
  // what bites is settled when the turn begins: clear it and it's gone, nothing moves up to take its place
  function mark(mid) { var n = bites(), set = !mid || F.calm || (F.tr.id === 'stag' && F.used === 2); F.row.forEach(function (t, i) { if (set) t.hot = i < n; if (i < Math.max(2, n)) t.hid = false; }); }
  function perTurn() { return Math.max(1, (F.tr.id === 'roadworks' ? 1 : 2) + (perk('quick') ? 1 : 0) - (S.energy < TIRED ? 1 : 0)); }
  function likely(l) { return TR.filter(function (t) { return t.when(l) && (S.trouble[t.id] || 0) < 2; }); }
  function trouble(tr, cont) {
    S.trouble[tr.id] = (S.trouble[tr.id] || 0) + 1;
    var n = tr.n + Math.min(2, Math.floor((S.day - 1) / 2)) - (rnd() < 0.5 ? 1 : 0), row = [], i, wild = tr.animal && S.pax.indexOf('biscuit') >= 0 && lvl('biscuit') > 2 ? 2 : 0;
    var xtra = { mway: 'fuel', country: 'energy', single: 'car' }[curLeg && curLeg.kind];
    for (i = 0; i < n - wild; i++) row.push({ k: rnd() < 0.12 ? pick(Object.keys(KIND)) : pick(tr.mix) });
    if (xtra) row.splice(Math.floor(rnd() * row.length), 0, { k: xtra });
    for (i = mod('tr_' + tr.id) + (tr.animal ? mod('tr_animal') : 0); i > 0 && row.length > 3; i--) row.pop();
    if (mod('lessCar')) for (i = 0; i < row.length; i++) if (row[i].k === 'car') { row.splice(i, 1); break; }
    if (tr.id === 'flat' && !mod('runflat')) { var c = 0; row.forEach(function (t) { if (t.k === 'car' && c < 2) { t.two = 1; c++; } }); }
    if (tr.id === 'fog' && !mod('fog')) row.forEach(function (t) { t.hid = true; });
    F = { tr: tr, row: row, n0: row.length, turn: 1, used: 0, did: {}, sel: null, lost: {}, cont: cont, calm: false, note: '', back: 0 };
    F.left = perTurn(); mark(); play('ev', { id: tr.id, gone: [] }, 1100, null, Infinity); SND.sfx(tr.id === 'sheep' ? 'baa' : tr.id === 'flat' ? 'thump' : tr.id === 'pass' || tr.id === 'caravan' ? 'horn' : 'thump'); paintFight();
  }
  function hitOf(k) { return KIND[k].hit - (k === 'car' ? mod('hitCar') : k === 'money' ? mod('hitMoney') : 0); }
  function hurt(k) {
    var v = hitOf(k); F.lost[k] = (F.lost[k] || 0) + 1; shakeT = NOW; SND.sfx('thump');
    if (k === 'money' && S.money < v) bump('mood', -6); else if (k === 'car' || k === 'fuel') S[k] = Math.max(0, S[k] - v); else bump(k, -v);
    pops.push({ s: '−' + (k === 'money' ? '£' + v : v + (k === 'fuel' ? 'L' : '')), x: 40 + (pops.length % 5) * 32, t: NOW + pops.length * 160, c: k === 'money' ? '#7dffb0' : k === 'fuel' ? '#ffd166' : k === 'car' ? '#ff8fab' : '#9be7ff' });
  }
  function lostText(o) { return Object.keys(o).map(function (k) { var v = o[k] * hitOf(k); return KIND[k].i + ' −' + (k === 'money' ? '£' + v : v + (k === 'fuel' ? 'L' : '')); }).join('  '); }
  function count(l) { var o = {}; l.forEach(function (t) { o[t.k] = (o[t.k] || 0) + 1; }); return o; }
  function paintFight() {
    var ms = moves(), sel = ms.filter(function (m) { return m.id === F.sel; })[0], kinds = {}, own = ms.filter(function (m) { if (S.pax.indexOf(m.id) >= 0 || (m.item && kinds[m.item.k])) return false; if (m.item) kinds[m.item.k] = 1; return true; }), pages = own.length > 8 ? Math.ceil(own.length / 7) : 1, map = {}, n = F.row.length, w = Math.min(31, 312 / n), seen = {}, h = '', at = 0;
    caption(esc(B(F.tr.nm)), (F.note ? F.note + '<br>' : F.turn === 1 && !F.used ? esc(B(F.tr)) + '<br>' : '') + '<i>' + esc(B(RULE[F.tr.id])) + '</i>'); shut();
    F.row.forEach(function (t, i) {
      var ok = sel && !sel.calm && reach(sel, i).length > 0, v = hitOf(t.k);
      h += hot(i, 160 - n * w / 2 + i * w + 1, 66, w - 2, 28, { at: 'data-t', i: t.hid ? '❔' : KIND[t.k].i, tag: t.hot ? '−' + v : t.two ? '×2' : '', cls: 'tok ' + (t.hid ? 'hid' : 'k-' + t.k) + (t.hot ? ' hot' : '') + (t.two ? ' two' : '') + (ok ? ' ok' : ''), dis: !ok,
        label: (t.hid ? T('hidden in the fog', '藏在雾里') : B(KIND[t.k])) + (t.two ? T(', needs clearing twice', '，要清两次') : '') + (t.hot ? T(', about to cost you ', '，马上要扣 ') + v : '') });
    });
    F.pg = (F.pg || 0) % pages; var shown = pages > 1 ? own.slice(F.pg * 7, F.pg * 7 + 7) : own;
    ms.forEach(function (m) {
      if (m.item) { if (seen[m.item.k]) return; seen[m.item.k] = 1; }
      var out = m.left <= 0, dis = !F.left || F.did[m.id] || (out && S.energy <= PUSH + 4) || (m.calm ? F.calm : !F.row.some(function (t, i) { return reach(m, i).length; })), pi = S.pax.indexOf(m.id);
      var o = { i: m.id === 'steady' ? '◎' : m.i, dis: dis, cls: (F.sel === m.id ? 'on ' : '') + (out ? 'out ' : ''), tag: m.item ? '×' + m.item.u : m.max ? (out ? '⚡−' + PUSH : dotsOf(m.left, m.max)) : '',
        label: B(m) + T(': ', '：') + (F.did[m.id] ? T('used this turn', '这回合用过了') : m.calm ? T('nothing bites this turn', '这回合什么都不发作') : clears(m)) + (out ? T('. Worn out: costs ⚡', '。用完了，硬撑要花 ⚡') + PUSH : '') };
      if (pi >= 0) { o.cls += 'face act'; h += hot('m_' + m.id, 6 + (pi + 1) * seatW(), 157, seatW() - 4, 40, o); } else if (shown.indexOf(m) >= 0) { o.name = m.k ? m.n > 5 ? KIND[m.k[0]].i : m.n + KIND[m.k[0]].i : String(m.n); h += slot(at++, 'm_' + m.id, o); }
      map['m_' + m.id] = function () { if (m.calm) { spent(m); F.calm = true; mark(); F.note = T('Click. For a moment, everything waits.', '咔嚓。有那么一刻，一切都停下来等着。'); return paintFight(); } F.sel = F.sel === m.id ? null : m.id; paintFight(); if (F.sel) caption('', esc(o.label)); };
    });
    if (pages > 1) { h += slot(7, 'more', { i: '🔁', tag: (F.pg + 1) + '/' + pages, label: T('More moves', '更多招数') }); map.more = function () { F.pg++; paintFight(); }; }
    h += hot('end', 283, TY, 34, 33, { i: '⏳', tag: F.left ? new Array(F.left + 1).join('●') : '', label: T('End the turn', '结束回合') + (F.left ? T('. Moves left: ', '。还能出招：') + F.left : ''), cls: 'tray' + (F.left ? '' : ' glow') });
    var had = document.activeElement && panel.contains(document.activeElement) && document.activeElement.getAttribute('data-a');
    panel.innerHTML = h; map.end = endTurn; armed = null; cards = false; wire(map);
    below('[data-t]', 146);
    if (had) { had = panel.querySelector('[data-a="' + had + '"]'); if (had) had.focus({ preventScroll: true }); }
    Array.prototype.forEach.call(panel.querySelectorAll('[data-t]'), function (b) {
      var i = +b.getAttribute('data-t'), lit = function (v) { if (sel) reach(sel, i).forEach(function (j) { panel.querySelector('[data-t="' + j + '"]').classList.toggle('aim', v); }); };
      b.onmouseenter = b.onfocus = function () { lit(true); }; b.onmouseleave = b.onblur = function () { lit(false); };
      b.onclick = function () {
        if (!sel) { caption('', T('First pick a move below, or tap someone in the car.', '先在下面选一招，或者点车里的人。')); return; }
        var hit = reach(sel, i), strong = sel.id === 'nia' || (sel.item && sel.item.k === 'wheel'); if (!hit.length) return;
        hit.slice().reverse().forEach(function (j) { var t = F.row[j]; if (t.two && !strong) { t.two = 0; return; } F.row.splice(j, 1); if (F.row[j]) F.row[j].hid = false; if (F.row[j - 1]) F.row[j - 1].hid = false; if (A && A.d.gone) A.d.gone.push({ x: 160 - n * w / 2 + j * w + 15, t: NOW }); });
        spent(sel); F.note = ''; mark(1);
        if (won()) return finish();
        paintFight();
      };
    });
  }
  function dotsOf(n, m) { return new Array(n + 1).join('●') + new Array(m - n + 1).join('○'); }
  function won() { return !F.row.length || (F.tr.id === 'caravan' && F.row.length <= 2); }
  function spent(m) {
    F.left--; F.used++; F.sel = null; F.did[m.id] = 1; moveFx = { id: m.id, k: m.item && m.item.k, i: m.i, t: NOW };
    SND.sfx({ nia: 'spanner', ear: 'spanner', mei: 'click', callum: 'fiddle', biscuit: 'woof' }[m.id] || 'clear');
    if (m.item) useUp(m.item); else if (m.max) { if (m.left > 0) S.uses[m.id] = (S.uses[m.id] || 0) + 1; else bump('energy', -PUSH); }
  }
  function endTurn() {
    var now = {}, before = F.lost, id = F.tr.id; F.lost = {};
    F.row = F.row.filter(function (t) { if (t.hot) { hurt(t.k); return false; } return true; });
    now = F.lost; F.lost = before; Object.keys(now).forEach(function (k) { F.lost[k] = (F.lost[k] || 0) + now[k]; });
    F.note = Object.keys(now).length ? T('That cost you: ', '代价：') + lostText(now) : T('Nothing got through.', '一点都没让它得逞。');
    if (id === 'caravan') S.fuel = Math.max(0, S.fuel - 0.4);
    if (id === 'sheep' && F.row.length && F.row.length < F.n0 && F.turn % 2 === 0 && F.back < 3 && S.pax.indexOf('biscuit') < 0 && !mod('noback')) { F.row.push({ k: 'energy' }); F.back++; F.note += ' ' + T('One wanders back.', '有一只又走回来了。'); SND.sfx('baa'); }
    S.hour += 1 / 6; F.turn++; F.used = 0; F.calm = false; F.sel = null; F.did = {}; F.left = perTurn();
    if (won() || S.fuel <= 0 || S.car <= 0 || S.energy <= 0) return finish();
    mark(); paintFight();
  }
  function finish() {
    var f = F, clean = !Object.keys(f.lost).length, had = points(), up10 = 0; F = null; if (A && A.k === 'ev') A.d.done = NOW;
    S.xp += clean ? 2 : 1; if (clean) { S.clean++; up10 = Math.round(bump('mood', 10)); SND.sfx('ding'); } else bump('mood', -3);
    S.pax.forEach(function (k) { bond(k, clean ? 2 : 1); }); var up = news();
    log(f.tr.nm.en + (clean ? ': handled without a scratch.' : ': got past it, at a price.'), f.tr.nm.zh + (clean ? '：毫发无伤地过去了。' : '：过去了，付出了点代价。'));
    paintHud(); paintBoot(); save();
    show('<div class="rt-place rt-event"><h3>' + (clean ? T('Not a scratch', '毫发无伤') : T('Through it', '总算过去了')) + '</h3><p class="rt-msg">' + esc(B(clean ? f.tr.ok : f.tr.bad)) + '</p><p class="rt-tip">' + (clean ? '💛 +' + up10 : lostText(f.lost)) + ' · ' + T('experience ', '经验 ') + '+' + (clean ? 2 : 1) + (points() > had ? '<br>🎓 ' + T('You\'ve learned something. Choose what at the next stop.', '你学到了点东西，到下一站可以选一项本领。') : '') + (up ? '<br>' + up : '') + '</p></div><div class="rt-acts">' + btn('on', T('Keep going', '继续开'), '') + '</div>');
    wire({ on: function () { resume(f.cont); } });
  }
  var redo = null; // draws the open story or question again when the language changes
  function resume(cont) { if (!curLeg) { talking = redo = null; return cont(); } A = null; redo = null; moving = true; talking = null; roadPanel(); cont(); }


  // ------------------------------------------------------------------ driving
  // motorway: fast and thirsty; country road: tiring; single track: slow and hard on the car
  var MWAY = 'bristol-cheltenham cheltenham-birmingham birmingham-manchester oxford-london london-birmingham oxford-birmingham bristol-cardiff bristol-swindon lakes-glasgow manchester-leeds edinburgh-glasgow sheffield-leeds durham-newcastle liverpool-blackpool manchester-blackpool blackpool-lakes chester-liverpool chester-manchester birmingham-shrewsbury'.split(' ');
  var ROAD = {
    mway: { i: '🛣️', en: 'motorway', zh: '高速', mph: 60, fuel: 1.12, tire: 0.85, wear: 0.9, d: { en: 'fast, thirsty', zh: '快，费油' } },
    country: { i: '🌳', en: 'country road', zh: '乡间路', mph: 46, fuel: 1, tire: 1.08, wear: 1, d: { en: 'pretty, tiring', zh: '风景好，费精力' } },
    single: { i: '🐑', en: 'single track', zh: '单行道', mph: 36, fuel: 1, tire: 1, wear: 1.5, d: { en: 'slow, hard on the car', zh: '慢，伤车' } }
  };
  function roadKind(a, b) { return MWAY.indexOf(a + '-' + b) >= 0 || MWAY.indexOf(b + '-' + a) >= 0 ? 'mway' : SLOW[a] || SLOW[b] ? 'single' : 'country'; }
  function legPlan(to, kind, scenic) {
    var miles = (ADJ[S.node].find(function (a) { return a[0] === to; }) || [0, 0])[1] * (scenic ? 1.12 : 1), r = ROAD[kind];
    if (has('nav')) miles *= 0.9; miles *= pct('miles'); miles = Math.round(miles);
    return { miles: miles, kind: kind, scenic: scenic, hours: miles / (r.mph * pct('mph') * (kind === 'single' && mod('single') ? 1.2 : 1)) + (S.pax.indexOf('tom') >= 0 ? 1 / 6 : 0) + (S.pax.indexOf('ted') >= 0 ? 1 / 6 : 0), fuel: miles / 11 * r.fuel * (perk('eco') ? 0.88 : 1) * pct('fuel') * (mod('solar') ? (S.weather === 'sun' && S.hour < 20 ? 0.75 : 0.88) : 1) * (S.pax.indexOf('nia') >= 0 ? 1.08 : 1) };
  }
  function askDrive(to) {
    if ((A && A.cb) || curLeg || S.over || picking()) return;
    var kind = roadKind(S.node, to), plans = [legPlan(to, kind)]; if (kind === 'mway') plans.push(legPlan(to, 'country', 1));
    var go = function (p) { return function () { drive(to, p.miles, p.hours, p.fuel, false, p.kind, p.scenic); }; }, short1 = plans[0].fuel > S.fuel;
    var risk = likely({ from: S.node, to: to });
    show('<h3>→ ' + esc(B(N[to])) + '</h3><p class="rt-msg">' + (short1 ? '⚠️ ' + T('Not enough fuel: ', '油不够：') + Math.round(S.fuel) + ' L. ' : '') + (N[to].toll ? '💷 ' + T('London charge £15. ', '伦敦拥堵费 £15。') : '') + (risk.length ? '👀 ' + risk.map(function (t) { return B(t.nm); }).join(T(', ', '、')) : '') + '</p>' + plans.map(function (p, i) { return btn(i ? 'scenic' : 'go', B(ROAD[p.kind]), p.miles + 'mi · ' + clock(p.hours).replace(/^0/, '') + ' · ' + Math.round(p.fuel) + 'L · ' + B(ROAD[p.kind].d) + (i ? T(' · mood +6', ' · 心情 +6') : '')); }).join('') + btn('back', T('Stay here', '留在这里'), ''));
    ICON.go = ROAD[kind].i; wire({ go: go(plans[0]), scenic: plans[1] && go(plans[1]), back: function () { stop(); } });
  }
  var timer = null, hurry = false;
  function roadPanel() { shut(); armed = null; cards = false; caption('', ''); panel.innerHTML = hot('fast', 242, TY, 74, 33, { i: hurry ? '🐇' : '🦶', tag: hurry ? '▶▶' : '▶', label: hurry ? T('Slow down and look', '慢下来看风景') : T('Put your foot down', '踩油门快进'), cls: 'tray' + (hurry ? ' on' : '') }) + radio(0); wire(radioMap({ fast: function () { hurry = !hurry; roadPanel(); } }, roadPanel)); }
  function drive(to, miles, hours, fuel, again, kind, scenic) {
    var old = curLeg, b0 = again && old ? old.done : 0; A = null;
    ICON.go = '🛣️'; view = 0;
    curLeg = { from: S.node, to: to, miles: miles, hours: hours, fuel: fuel, done: b0, f: 0, h0: again && old ? old.h0 : hours, fl: again && old ? old.fl : null, told: again && old && old.told, sides: again && old && old.sides, offs: again && old && old.offs, evented: !!again, talked: !!again, kind: kind || (old && old.kind) || roadKind(S.node, to), scenic: scenic || (old && old.scenic) };
    if (!again) { ENV.next = null; S.legs++; } moving = true; paint();
    var steps = Math.round(clamp(20 + miles / 6, 24, 40)), i = 0, r = ROAD[curLeg.kind], leg = curLeg;
    roadPanel();
    var progress = function () {
      if (curLeg !== leg) return;
      i++; var f = i / steps; leg.f = f; leg.done = b0 + f * (1 - b0);
      if (f > 0.32 && !ENV.next && N[to].r !== N[S.node].r) { ENV.next = N[to].r; ENV.nextAt = scroll; }
      var dh = hours / steps, night = (S.hour > 21 && !perk('owl')) ? Math.max(9, 14 - mod('night')) : 9;
      S.hour += dh; S.fuel -= fuel / steps; S.miles += miles / steps; bump('energy', -Math.round(dh * night * r.tire * (trait('vow') ? 0.88 : 1) * pct('tire') * (S.mood >= 80 ? 0.9 : S.mood < 30 ? 1.2 : 1) * (leg.kind === 'mway' ? 1 - mod('cruise') / 100 : 1) * 10) / 10);
      if (!(S.pax.indexOf('nia') >= 0 && lvl('nia') > 2)) S.car = clamp(S.car - miles / steps * 0.06 * r.wear * pct('wear') * (leg.kind === 'single' && mod('single') ? 0.5 : 1), 0, 100);
      paintHud();
      if (S.fuel <= 0) { S.fuel = 0; return stranded('fuel'); }
      if (S.car <= 0) return stranded('car');
      if (S.energy <= 0) { S.energy = 0; return nap(); }
      if (!leg.talked && f >= 0.16) { leg.talked = true; if (talk(progress)) return; }
      if (!leg.told && miles >= 60 && f >= 0.3 && f < 0.5) { leg.told = true; var d = due(); if (d.length) { tell(pick(d), progress); return; } }
      if (!leg.evented && f >= 0.5 && rnd() < Math.min(0.85, 0.35 + miles / 160) * (1 - mod('radar') / 100)) { leg.evented = true; return roadEvent(progress); }
      if (leg.evented && !again && !leg.twice && miles >= 80 && f >= 0.82) { leg.twice = true; if (rnd() < 0.5 * (1 - mod('radar') / 100)) return roadEvent(progress); }
      if (i >= steps) return arriveAt(to);
      timer = setTimeout(progress, hurry ? 70 : 210);
    };
    timer = setTimeout(progress, 300);
  }
  // ---- wildflowers go by while you drive. Tap one to pick it: no stopping, no menu
  var wild = (function () {
    var b = document.createElement('button'), box = document.createElement('div'), now = null, gone = [];
    b.type = 'button'; b.className = 'rt-h rt-wild'; b.hidden = true; box.className = 'rt-ui rt-wilds'; box.appendChild(b); panel.parentNode.insertBefore(box, capBox);
    var free = function () { return !!curLeg && moving && !F && !A && !!panel.querySelector('[data-a=fast]'); };
    var next = function () { // one you have not got yet, more often than not
      var r = ENV.next || N[curLeg.from].r, l = BLM.of(r), n = l.filter(function (k) { return !S.fl[k]; }); return pick(n.length && rnd() < 0.75 ? n : l);
    };
    var hide = function () { now = null; b.hidden = true; };
    b.addEventListener('click', function () {
      if (!now) return; var k = now.k, f = BLM.all[k], first = !S.fl[k], ever = !(META.fl && META.fl[k]), x = now.x;
      S.fl[k] = (S.fl[k] || 0) + 1; S.picked++; S.stems.push(k); S.stems = S.stems.slice(-9); var mu = Math.round(bump('mood', first ? 3 : 1));
      META.fl = META.fl || {}; META.fl[k] = (META.fl[k] || 0) + 1; saveMeta(); SND.sfx('pick');
      for (var i = 0; i < 14; i++) gone.push({ x: x + rnd() * 16 - 8, y: H - 20 + rnd() * 14, vx: rnd() * 60 - 40, vy: -20 - rnd() * 60, c: BLM.top(k), t: 0 });
      pops.push({ s: B(f) + (mu ? ' ❤+' + mu : ''), c: '#ffe9a8', x: (clamp(x, 60, 250) - 100) / 0.6, t: NOW });
      if (first) { say('jelly', B(f) + T(': ', '：') + B(f.d) + (ever ? T(' (new in the book)', '（花册里的新花）') : '')); if (kinds() === 8) log('Eight kinds of wildflower in the jar.', '罐子里有八种野花了。'); }
      paint(); hide();
    });
    return {
      hide: hide,
      move: function (dt) {
        gone = gone.filter(function (p) { p.t += dt / 1000; p.x += p.vx * dt / 1000; p.y += (p.vy + p.t * 120) * dt / 1000; return p.t < 1.1; });
        if (!curLeg) { if (now) hide(); return; }
        if (!free()) { b.hidden = true; return; }
        var leg = curLeg; if (!leg.fl) { leg.fl = leg.kind === 'mway' ? [0.24] : leg.scenic ? [0.08, 0.36, 0.64] : [0.1 + rnd() * 0.1, 0.52]; }
        if (!now && leg.fl.length && leg.done >= leg.fl[0]) { leg.fl.shift(); now = { k: next(), x: reduce ? 236 : W + 14, left: 2600 }; b.setAttribute('aria-label', T('Pick the ', '摘一朵') + B(BLM.all[now.k]).toLowerCase()); }
        if (!now) return;
        if (reduce) { now.left -= dt; if (now.left < 0) return hide(); } // with less motion it stands still for a moment instead of going by
        else { now.x -= dt * 0.13 * speed * 1.7 * (hurry ? 1.5 : 1); if (now.x < -16) return hide(); }
        b.hidden = false; b.style.left = (now.x - 24) / 3.2 + '%';
      },
      paint: function (t) {
        gone.forEach(function (p) { g.globalAlpha = Math.max(0, 1 - p.t); R(p.x, p.y, 2, 2, p.c); }); g.globalAlpha = 1;
        if (!now || b.hidden) return; var sw = Math.round(Math.sin(t / 300)); BLM.draw(now.k, now.x - 13, H - 2, 1, true, 0); BLM.draw(now.k, now.x + 13, H - 1, 1, true, 0); BLM.draw(now.k, now.x, H - 1, 2, true, sw);
        var s = Math.floor(t / 160) % 4; [[-15, -30], [13, -34], [17, -16], [-18, -14]].forEach(function (q, i) { if (i === s) { R(now.x + q[0] - 2, H + q[1], 5, 1, '#fffbe0'); R(now.x + q[0], H + q[1] - 2, 1, 5, '#fffbe0'); } });
      }
    };
  })();
  // somebody says something: a story, a question from the road, or just small talk
  function due() { return S.pax.filter(function (k) { var p = S.px[k] || { told: 0 }; return p.told < lvl(k); }); }
  function talk(cont) {
    var d = due();
    if (d.length) { tell(pick(d), cont); return true; }
    var q = TALE.think.filter(function (x) { return !S.asked[x.id]; });
    // the road asks about what you have been doing, if there is such a question
    var near = q.filter(function (x) { return (x.id === 'work' && S.museums.length) || (x.id === 'stay' && (S.pax.indexOf('biscuit') >= 0 || S.mood < 45)); }); if (near.length) q = near;
    if (q.length && S.thinkDay !== S.day && curLeg.miles >= 25 && rnd() < 0.7) { think(pick(q), cont); return true; }
    var who = pick(['jelly'].concat(S.pax)); say(who, T.apply(null, pick(TALE.chat[who]))); return false;
  }
  function pauseDrive() { moving = false; clearTimeout(timer); }
  function tell(k, cont) {
    var p = S.px[k] = S.px[k] || { xp: 0, told: 0 }, s = TALE.pax[k].story[p.told], n = p.told + 1; clearTimeout(timer); redo = function () { tell(k, cont); }; talking = { id: k, until: Infinity };
    show('<div class="rt-place rt-event rt-tale"><h3>' + esc(B(PAX[k])) + ' <small>' + n + '/3</small></h3><p class="rt-msg">' + esc(B(s)) + '</p></div><div class="rt-acts">' + btn('a0', esc(B(s.a)), T('closer · mood +4', '更熟一点 · 心情 +4')) + btn('a1', T('Keep your eyes on the road', '看着前面的路'), T('mood +6', '心情 +6')) + '</div>');
    var done = function (warm) { p.told++; bump('mood', warm ? 4 : 6); if (warm) bond(k, 1); if (p.told === 3 && S.close.indexOf(k) < 0) S.close.push(k); log(PAX[k].en + ' told you something (' + n + '/3).', PAX[k].zh + '跟你说了些心里话（' + n + '/3）。'); talking = null; redo = function () {}; var u = news(); if (u) { show('<div class="rt-place rt-event"><h3>' + esc(B(PAX[k])) + '</h3><p class="rt-tip">' + u + '</p></div><div class="rt-acts">' + btn('on', T('Keep going', '继续开'), '') + '</div>'); wire({ on: function () { resume(cont); } }); } else resume(cont); };
    wire({ a0: function () { say('jelly', B(s.a)); done(1); }, a1: function () { done(0); } });
  }
  function think(q, cont) {
    clearTimeout(timer); redo = function () { think(q, cont); }; talking = { id: 'jelly', until: Infinity }; S.asked[q.id] = 1; S.thinkDay = S.day;
    var map = {};
    show('<div class="rt-place rt-event rt-tale" data-think="1"><h3>' + T('Thinking out loud', '自言自语') + '</h3><p class="rt-msg">' + esc(B(q)) + '</p></div><div class="rt-acts">' + q.a.map(function (a, i) { var t = TALE.trait[a[0]]; map['a' + i] = function () { if (!trait(a[0])) S.traits.push(a[0]); log('You are: ' + t.en.toLowerCase() + '.', '你发现自己：' + t.zh + '。'); talking = null; paintHud(); save(); resume(cont); }; return btn('a' + i, esc(T(a[1], a[2])), t.i + ' ' + esc(B(t)) + T(': ', '：') + esc(B(t.d))); }).join('') + '</div>');
    wire(map);
  }
  function arriveAt(to) {
    var leg = curLeg; moving = false; bubble.classList.remove('on'); dawn();
    S.pax.forEach(function (k) { bond(k, 1); }); if (S.pax.indexOf('mei') >= 0) S.money = Math.max(0, S.money - 3); if (S.pax.indexOf('priya') >= 0) { bump('mood', -2); if (lvl('priya') > 2) bump('energy', 6); }
    var chewed = ''; if (S.pax.indexOf('biscuit') >= 0 && rnd() < 0.16) { var ch = S.boot.filter(function (b) { return ITEM[b.k].uses; }); if (ch.length) { var cb = pick(ch); chewed = '<br>🐕 ' + T('Biscuit has been at the ', '饼干咬过了') + B(ITEM[cb.k]).toLowerCase() + T('.', '。'); useUp(cb); } }
    if (leg) bump('mood', -Math.round((leg.h0 || leg.hours) * 4)); // the road is long
    if (leg && leg.scenic) bump('mood', 6); if (trait('loud')) bump('mood', 3);
    if (!S.path.some(function (q) { return (q[0] === S.node && q[1] === to) || (q[1] === S.node && q[0] === to); })) S.path.push([S.node, to]);
    S.node = to; curLeg = null; wild.hide();
    var first = !S.seen[to]; S.seen[to] = 1;
    if (first && trait('drift')) bump('mood', 6);
    bump('mood', mod('stopMood') + (first ? mod('newMood') : 0) + (S.hour >= 20 || S.hour < 6 ? mod('darkMood') : 0) + (N[to].r === 'high' ? mod('highMood') : 0) + (/high|lakes|wales|moor|coast/.test(N[to].r) ? mod('wildMood') : 0)); S.money += mod('ad');
    var msg = first ? T('First time here.', '第一次来这里。') : ''; msg += chewed;
    if (first && mod('haul') && cap() > used()) { var pay = cap() - used(); S.money += pay; msg += ' 📦 ' + T('Parcels dropped off: £' + pay + '.', '顺路的货送到了，赚了 £' + pay + '。'); }
    if (N[to].toll) { var tl = charge(N[to].toll); msg += ' ' + (tl < N[to].toll ? T('The £15 congestion charge took everything you had.', '£15 的拥堵费把你掏空了。') : T('Paid the £15 congestion charge.', '交了 £15 拥堵费。')); }
    var drops = [];
    S.pax.slice().forEach(function (k) {
      var p = PAX[k]; if (p.to !== to) return; drops.push(k);
      S.pax.splice(S.pax.indexOf(k), 1); S.delivered.push(k); S.money += p.pay; bump('mood', 12);
      if (lvl(k) > 1 && S.px[k].told > 1 && S.close.indexOf(k) < 0) S.close.push(k);
      if (S.close.indexOf(k) >= 0) { S.money += 15; bump('mood', 8); msg += '<br>💬 ' + T('You know each other properly now. ', '你们现在是真正的朋友了。') + '(+£15)'; } if (k === 'nia') S.car = clamp(S.car + 15, 0, 100);
      log('Dropped ' + p.en + ' off in ' + N[to].en + '.', '把' + p.zh + '送到了' + N[to].zh + '。');
      msg += '<br>' + esc(B(p.bye)) + (p.pay ? ' ' + T('(+' + money(p.pay) + ' for fuel)', '（+' + money(p.pay) + ' 油钱）') : '');
    });
    log('Arrived in ' + N[to].en + '.', '到了' + N[to].zh + '。');
    save(); paintHud(); play('arrive', { to: to, drop: drops, cap: T('Pulling into ', '开进了') + B(N[to]) + '…' }, 2400 + drops.length * 900, function () { stop(msg.trim().replace(/^<br>/, '')); });
  }
  function stranded(why, note) {
    moving = false; clearTimeout(timer); hold('broke', { why: why }); broke = function () { stranded(why, note); };
    var cost = 90, to = curLeg.to;
    var txt = why === 'fuel' ? T('The engine coughs and stops. Out of fuel on the hard shoulder.', '发动机咳了两声，停了。在应急车道上没油了。') : T('A bang, then smoke. The Jazz has had enough.', '砰的一声，然后冒烟了。Jazz 罢工了。');
    var can = S.money >= cost;
    show('<div class="rt-place"><h3>' + T('Stranded', '抛锚了') + '</h3><p class="rt-msg">' + (note || txt) + '</p></div><div class="rt-acts">' +
      btn('tow', T('Call recovery', '叫道路救援'), money(cost) + ' · ' + T('towed to ', '拖到') + esc(B(N[to])), !can) +
      (has('mech') && why === 'car' ? btn('nia', T('Let Nia have a look', '让妮雅看看'), T('free · 1 h', '免费 · 1 小时')) : '') +
      (why === 'fuel' && carry('jerry') ? btn('jerry', T('Use the jerry can', '用备用油桶'), T('free · 5 L', '免费 · 5 升')) : '') +
      (S.mumLeft > 0 ? btn('mum', T('Call Mum', '给妈妈打电话'), { often: T('she always picks up', '她一定会接'), some: T('she will probably pick up', '她多半会接'), rare: T('she might not pick up', '她不一定会接') }[S.mum]) : '') + (canHome() ? btn('home', T('"Mum, can you come and get me?"', '“妈，你能来接我吗？”'), T('ends the trip', '旅程就此结束')) : '') + '</div>' +
      (!can && S.mumLeft <= 0 && !(has('mech') && why === 'car') && !(why === 'fuel' && carry('jerry')) ? '<p class="rt-warn">' + (canHome() ? T('No money for a tow. Mum won\'t send more, but she would come and get you.', '没钱叫拖车了。妈妈不会再转钱，但她愿意来接你。') : T('No money, no Mum left to call…', '没钱了，妈妈也已经打过了……')) + '</p>' + '<div class="rt-acts">' + btn('end', T('That\'s the end of the road', '旅程到此结束'), '') + '</div>' : ''));
    wire({
      tow: function () { talking = null; S.money -= cost; S.hour += 3; if (why === 'fuel') S.fuel = 6; else S.car = 35; log('Towed to ' + N[to].en + '.', '被拖车拖到了' + N[to].zh + '。'); play('tow', { cap: T('The recovery truck arrives…', '救援车来了……') }, 2800, function () { arriveAt(to); }); },
      nia: function () { S.hour += 1; S.car = 45; log('Nia fixed the Jazz on the roadside.', '妮雅在路边修好了 Jazz。'); var lf = Math.max(0.05, 1 - (curLeg.f || 0)); drive(to, Math.round(curLeg.miles * lf), curLeg.hours * lf, curLeg.fuel * lf, true); },
      jerry: function () { useUp(S.boot.filter(function (b) { return b.k === 'jerry'; })[0]); S.fuel = 5; S.hour += 0.2; log('Saved by the jerry can.', '靠备用油桶救了一命。'); var lf = Math.max(0.05, 1 - (curLeg.f || 0)); drive(to, Math.round(curLeg.miles * lf), curLeg.hours * lf, curLeg.fuel * lf, true); },
      home: goHome,
      mum: function () { S.mumLeft--; if (rnd() < { often: 1, some: 0.75, rare: 0.45 }[S.mum]) { S.money += 120; bump('mood', -5); log('Called Mum. She sent £120.', '给妈妈打了电话，她转来 £120。'); note = T('"I\'ll send you something. Have you eaten?" £120 arrives, and a lecture.', '“我给你转点钱。吃饭了没？”£120 到账，外加一顿唠叨。'); } else { bump('mood', -8); log('Called Mum. No answer.', '给妈妈打了电话，没人接。'); note = T('It rings and rings. Then her voicemail, from three phones ago.', '一直响，一直响，然后是她三部手机以前录的语音信箱。'); } stranded(why, note); },
      end: function () { S.over = 'stranded'; save(); ending(); }
    });
  }
  function nap() {
    clearTimeout(timer); moving = false; A = null;
    show('<div class="rt-place"><h3>' + T('Too tired to drive', '太累了，开不动了') + '</h3><p class="rt-msg">' + T('You pull into a lay-by and close your eyes for a bit.', '你把车停进路边的临时停车带，闭眼睡了一会儿。') + '</p></div><div class="rt-acts">' + btn('ok', T('Nap for 3 hours', '睡 3 小时'), '') + '</div>');
    wire({ ok: function () { S.hour += 3; S.energy = 45; bump('mood', -8); log('Napped in a lay-by.', '在路边停车带打了个盹。'); var leg = curLeg, left = Math.max(0.05, 1 - (leg.f || 0)); S.hour -= 3; play('nap', { cap: T('Zzz…', '呼……') }, 2600, function () { S.hour += 3; moving = true; drive(leg.to, Math.round(leg.miles * left), leg.hours * left, leg.fuel * left, true); }); } });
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
      o: [{ en: 'Slow down for the rest of the trip', zh: '接下来开慢点', run: function () { S.hour += 0.3; if (rnd() < 0.35) { var f0 = charge(100); log('Speeding fine: ' + money(f0) + '.', '超速罚款 ' + money(f0) + '。'); return f0 < 100 ? T('A £100 fine. You pay ' + money(f0) + ', which is everything, and try not to think about the rest.', '罚款 £100。你把身上的 ' + money(f0) + ' 全交了，剩下的先不去想。') : T('A letter will arrive. £100. Ouch.', '罚单会寄到家里。£100，肉疼。'); } return T('No letter ever arrives. Lucky.', '罚单一直没来，运气不错。'); } }] },
    { id: 'services', when: function () { return S.fuel < 14; }, en: 'The fuel light is on. A motorway services sign says 2 miles.', zh: '油灯亮了，路牌显示 2 英里外有服务区。',
      o: [{ en: 'Fill up 15 L (pricey)', zh: '加 15 升（很贵）', sub: '£27', need: function () { return S.money >= 27; }, run: function () { S.money -= 27; S.fuel += 15; S.hour += 0.3; return T('£1.79 a litre. Highway robbery, literally.', '每升 £1.79，名副其实的拦路抢劫。'); } },
        { en: 'Push on and hope', zh: '硬撑着开', run: function () { return T('You start driving very gently.', '你开始轻轻地踩油门。'); } }] },
    { id: 'singalong', when: function () { return S.pax.length > 0; }, en: 'A song everyone knows comes on the radio.', zh: '电台里放了一首大家都会唱的歌。',
      o: [{ en: 'Everyone sings', zh: '一起大声唱', run: function () { bump('mood', trait('maker') ? 20 : 14); bump('energy', 5); return has('fiddle') ? T('Callum gets his fiddle out in the back. Dangerous. Glorious.', '卡勒姆在后座拿出了小提琴。很危险，但很棒。') : T('Badly, loudly, happily.', '唱得很烂，很大声，很开心。'); } },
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
    pauseDrive();
    var pool = EV.filter(function (e) { return e.when(curLeg) && (S.events[e.id] || 0) < 2; });
    var bad = likely(curLeg); if (bad.length && (!pool.length || rnd() < 0.6)) { if (S.pax.indexOf('tom') >= 0 && lvl('tom') > 2 && S.dodge !== S.day) { S.dodge = S.day; moving = true; say('tom', T('Left here. Trust me. There, all gone.', '这里左转，相信我。看，麻烦没了。')); return cont(); } return trouble(pick(bad), cont); }
    if (!pool.length) { moving = true; return cont(); }
    var e = pick(pool); S.events[e.id] = (S.events[e.id] || 0) + 1; play('ev', { id: e.id }, 1100, null, Infinity);
    var opts = e.o.filter(function (o) { return !o.need || o.need() || !/Nia|Biscuit|妮雅|饼干/.test(o.en + o.zh); });
    show('<div class="rt-place rt-event"><h3>' + T('On the way', '路上') + '</h3><p class="rt-msg">' + esc(B(e)) + '</p></div><div class="rt-acts">' +
      opts.map(function (o, i) { return btn('o' + i, esc(B(o)), o.sub || '', o.need && !o.need()); }).join('') + '</div>');
    var map = {};
    opts.forEach(function (o, i) {
      map['o' + i] = function () {
        var r = o.run(); S.car = clamp(S.car, 0, 100); S.fuel = clamp(S.fuel, 0, tank()); S.money = Math.max(-999, S.money);
        paintHud(); save();
        show('<div class="rt-place rt-event"><h3>' + T('On the way', '路上') + '</h3><p class="rt-msg">' + r + '</p></div><div class="rt-acts">' + btn('on', T('Keep going', '继续开'), '') + '</div>');
        wire({ on: function () { resume(cont); } });
      };
    });
    wire(map);
  }

  // ------------------------------------------------------------------ endings
  function arrive() {
    if (S.cards.indexOf('skye') < 0) S.cards.push('skye');
    if (!S.over) {
      if (S.missed || deadline()) S.over = trait('stars') || S.mood >= 65 ? 'stars' : 'late';
      else {
        var o = ['made'], withC = callum();
        if (S.close.length >= 3) o.push('friends'); if (withC && S.busked >= sets()) o.push('band'); if (kinds() >= 8) o.push('bloom');
        if (o.length > 1) {
          var map = {}, lab = { made: T('Go in and dance', '进去跳舞'), friends: T('Wait, whose voices are those?', '等等，那是谁的声音？'), band: T('Carry Callum\'s case to the stage', '帮卡勒姆把琴盒拎上台'), bloom: T('Find some jars for the flowers', '找几个瓶子，把花插上') };
          paint(); hold('end', { kind: 'made' }); show('<div class="rt-place"><h3>' + T('The village hall', '村礼堂') + '</h3><p class="rt-msg">' + T('Light under the door. A drum. You made it.', '门缝下透着光，有鼓声。你赶上了。') + '</p></div><div class="rt-acts">' + o.reverse().map(function (k) { map['e_' + k] = function () { S.over = k; save(); ending(); }; return btn('e_' + k, TALE.ends[k].i + ' ' + lab[k], ''); }).join('') + '</div>'); wire(map); return;
        }
        S.over = 'made';
      }
    }
    save(); ending();
  }
  var WIN = { made: 100, friends: 140, band: 130, bloom: 130, stars: 80, museum: 90, farm: 90, home: 20, late: 0, stranded: 0 };
  function score() { return S.cards.length * 10 + S.museums.length * 15 + S.delivered.length * 20 + S.close.length * 15 + S.clean * 8 + kinds() * 6 + Math.round(S.mood / 5) + (WIN[S.over] || 0) + clamp(Math.round((S.cash != null ? S.cash : S.money) / 10), 0, 60); }
  function album() { return '<div class="rt-album">' + Object.keys(TALE.ends).map(function (k) { var e = TALE.ends[k], got = META.ends.indexOf(k) >= 0; return '<div class="' + (got ? 'got' : '') + (S.over === k ? ' now' : '') + '"><i>' + (got ? e.i : '?') + '</i><b>' + (got ? esc(B(e)) : '???') + '</b><small>' + esc(B(e.hint)) + (progress(k) ? '<br><span class="go">' + progress(k) + '</span>' : '') + '</small></div>'; }).join('') + '</div>'; }
  function ending() {
    moving = false; curLeg = null; F = null; talking = null; if (!TALE.ends[S.over]) S.over = 'late';
    if (S.pax.indexOf('callum') >= 0 && WIN[S.over] >= 100) { S.pax.splice(S.pax.indexOf('callum'), 1); if (S.delivered.indexOf('callum') < 0) S.delivered.push('callum'); }
    if (META.ends.indexOf(S.over) < 0) { META.ends.push(S.over); saveMeta(); } visH = { made: 21.6, friends: 21.6, band: 21.6, bloom: 21.6, stars: 23, late: 23, museum: 23, farm: 6.6, home: 18, stranded: 20.6 }[S.over]; paint(); if (!A || A.k !== 'end' || A.d.kind !== S.over) hold('end', { kind: S.over });
    var e = TALE.ends[S.over], sc = score(), best = 0; try { best = +localStorage.getItem(BEST) || 0; if (sc > best && S.over !== 'stranded' && !META.cheat) localStorage.setItem(BEST, sc); } catch (x) {}
    show('<div class="rt-place rt-end"><h3>' + esc(B(e.t)) + '</h3><p class="rt-msg">' + esc(B(e.x)) + (S.over === 'made' && S.delivered.indexOf('callum') >= 0 ? ' ' + esc(B(PAX.callum.bye)) : '') + '</p>' +
      '<p class="rt-msg">⭐ ' + sc + (best ? ' <small>(' + T('best ', '最高 ') + Math.max(best, sc) + ')</small>' : '') + ' · 📮' + (S.cards.length + S.museums.length) + ' · 🧳' + S.delivered.length + ' · 💬' + S.close.length + ' · 🌼' + kinds() + ' · ✨' + S.clean + ' · ' + Math.round(S.miles) + 'mi</p></div>' + btn('again', T('Drive again', '再开一次'), T('new trip from Bristol, with the same car parts', '从布里斯托重新出发，车上的零件还在')));
    panel.innerHTML += hot('book', 283, TY, 33, 33, { i: '📖', tag: META.ends.length + '/' + Object.keys(TALE.ends).length, label: T('Travel book: endings found', '旅行手册：找到的结局'), cls: 'tray' }) + hot('peek', 0, 0, 320, 150, { cls: 'bare', label: T('Hide or show the words', '收起或展开文字') });
    if (!reduce) { capBox.classList.add('min'); setTimeout(function () { if (S.over) capBox.classList.remove('min'); }, 2600); }
    wire({ again: restart, book: function () { sheet.setAttribute('data-tab', 'ends'); open('book'); }, peek: function () { capBox.classList.toggle('min'); } });
  }
  function picking() { return !!panel.querySelector('[data-a=start], [data-a=next]'); }
  function showroom() {
    ART.indoors(); WAY.dealer();
    g.fillStyle = '#9298a6'; g.beginPath(); g.ellipse(160, 102, 100, 7, 0, 0, 7); g.fill(); g.fillStyle = '#e4e6ec'; g.beginPath(); g.ellipse(160, 100, 100, 7, 0, 0, 7); g.fill();
    bigCar(META.fit, { truck: 2.3, mpv: 2.4 }[S.ride] || 2.6, 160);
  }
  // Start over: nothing from before is kept, not the parts, the endings, the best score or the cheat.
  // "Drive again" after an ending calls restart() alone, and keeps them.
  function wipe() {
    META = { parts: [], ends: [], fit: [] }; SET.car = 'jazz'; SET.who = 'student'; SET.kit = 'mum'; SET.mum = 'some';
    saveMeta(); try { localStorage.removeItem(BEST); } catch (e) {} restart();
  }
  function restart() { try { localStorage.removeItem(KEY); } catch (e) {} clearTimeout(timer); clearTimeout(sayT); hint = false; bubble.classList.remove('on'); F = null; bootSel = null; A = null; curLeg = null; moving = false; talking = null; redo = null; ENV.next = null; S = fresh(); setRide(); visH = 9; S.weather = 'sun'; pickCar(); }
  // first which car, then who is in it
  function pickCar() {
    var h = '', map = {}, o = TALE.car, raw = function (v) { return lang() === 'zh' ? v.zh : v.en; }, now = ride(); // raw: these names are not to be swapped
    paint(); view = 0; shut(); armed = null; cards = false;
    var info = function (v) { return raw(v.d) + T('. Seats ' + (v.seats + 1) + ', boot ' + v.cap + '.', '。坐 ' + (v.seats + 1) + ' 人，后备厢 ' + v.cap + ' 格。'); };
    Object.keys(o).forEach(function (k, i) { var v = o[k]; h += hot('car:' + k, 3 + i * 63, 103, 61, 45, { at: 'data-set', i: v.i, name: k === 'saloon' ? T('Saloon', '豪华轿车') : esc(raw(v)), tag: '👤' + (v.seats + 1) + ' 🧳' + v.cap, label: raw(v) + T(': ', '：') + info(v), cls: 'pickc part car' + (SET.car === k ? ' fit' : '') }); });
    h += hot('next', 128, TY, 64, 33, { i: '➡️', label: T('Take this one', '就开这辆'), cls: 'tray glow' }) + hot('book', 283, TY, 33, 33, { i: '📖', label: T('Travel book and help', '旅行手册和玩法'), cls: 'tray' }) + hot('radio', 248, TY, 33, 33, { i: SND.isOn() ? '📻' : '🔇', label: T('Radio and sounds', '收音机和音效'), cls: 'tray' });
    panel.innerHTML = h; caption(esc(raw(now)) + T(':', '：'), esc(raw(now.d)) + T('. Parts fit any car.', '。改装件每辆车都通用。')); hold('cars'); setters(pickCar);
    map.next = function () { intro(); }; map.book = function () { open('book'); }; wire(radioMap(map, pickCar));
  }
  function setters(again) {
    Array.prototype.forEach.call(panel.querySelectorAll('[data-set]'), function (b) { var v = b.getAttribute('data-set').split(':'); b.setAttribute('aria-pressed', SET[v[0]] === v[1]); b.onclick = function () { SET[v[0]] = v[1]; META.set = SET; saveMeta(); S = fresh(); setRide(); S.weather = 'sun'; again(); if (v[0] !== 'car') caption('', esc(b.getAttribute('aria-label'))); var n = panel.querySelector('[data-set="' + v.join(':') + '"]'); if (n) n.focus({ preventScroll: true }); }; });
  }
  function intro() {
    paint(); view = 0; shut(); armed = null; cards = false;
    var h = '', map = {}, row = 0, desc = {};
    ['who', 'kit', 'mum'].forEach(function (key) { var o = TALE[key]; Object.keys(o).forEach(function (k, i) { var v = o[k], id = key + ':' + k; h += hot(id, 5 + i * 104, 60 + row * 29, 102, 27, { at: 'data-set', i: v.i, name: esc(B(v)), label: B(v) + T('. ', '。') + B(v.d), cls: 'opt' + (SET[key] === k ? ' on' : '') }); }); row++; });
    h += slot(0, 'cars', { i: TALE.car[S.ride].i, label: T('Change car', '换一辆车') }) + hot('start', 128, TY, 64, 33, { i: '🔑', label: T('Turn the key', '拧钥匙出发'), cls: 'tray glow' }) + hot('book', 283, TY, 33, 33, { i: '📖', label: T('Travel book and help', '旅行手册和玩法'), cls: 'tray' }) + hot('radio', 248, TY, 33, 33, { i: SND.isOn() ? '📻' : '🔇', label: T('Radio and sounds', '收音机和音效'), cls: 'tray' });
    panel.innerHTML = h; caption('', T('A ceilidh on Skye, evening of day ' + LAST + '. A light-blue Jazz, half a tank. Who\'s driving?', '第 ' + LAST + ' 天晚上，斯凯岛有一场舞会。一辆浅蓝色的 Jazz，半箱油。开车的是谁？'));
    hold('intro'); below('.opt', 149);
    setters(intro);
    map.start = function () { log('Left Bristol in the light-blue Jazz.', '开着浅蓝色的 Jazz 从布里斯托出发。'); save(); play('start', { cap: T('The Jazz starts first time. A good sign.', 'Jazz 一次就打着了火，好兆头。') }, 1900, function () { stop(T('Tap the road sign to drive on, the houses for town, or the view.', '点路牌去下一站，点房子进城，点风景就去看看。')); }); };
    map.cars = pickCar; map.book = function () { open('book'); }; wire(radioMap(map, intro));
  }
  Array.prototype.forEach.call(root.querySelectorAll('.rt-reset, .rt-again'), function (b) { b.addEventListener('click', function () { shut(); if (confirm(T('Start over from nothing? This trip, your car parts, flowers, endings and best score will all be cleared.', '从头开始？这一趟的进度、改装件、花册、结局和最高分都会清空。'))) wipe(); }); }); $('.rt-again').innerHTML = px('🔄') + $('.rt-again').innerHTML;

  // re-render text when the site language changes
  new MutationObserver(function () { var k = !sheet.hidden && sheet.getAttribute('data-k'); if (k) setTimeout(function () { open(k); }, 0); bubble.classList.remove('on'); if (A && A.cb) { paint(); return endAnim(A); } if (curLeg) { paint(); if (F) paintFight(); else if (redo) redo(); else if (moving) roadPanel(); } else if (redo) redo(); else if (S.over) ending(); else if (bay) garage('', bay === 'all' ? null : bay); else if (panel.querySelector('[data-a=next]')) pickCar(); else if (picking()) intro(); else stop(); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['data-lang'] });

  S = load() || null; var newTrip = !S; if (newTrip) S = fresh(); setRide();
  if (newTrip) { visH = 9; pickCar(); }
  else if (S.over) ending(); else if (visH = S.hour, true) stop(T('Welcome back. The Jazz is where you left it.', '欢迎回来，Jazz 还停在你离开的地方。'));
  if (/[?&]rtdebug/.test(location.search)) window.__rt = { fight: function () { return F; }, moves: moves, reach: reach, trouble: function (id) { curLeg = curLeg || { from: S.node, to: ADJ[S.node][0][0], miles: 30, hours: 1, fuel: 3, done: 0.9, evented: true, talked: true, kind: roadKind(S.node, ADJ[S.node][0][0]) }; trouble(TR.filter(function (t) { return t.id === id; })[0], function () { arriveAt(curLeg.to); }); }, drive: function (n, sc) { A = null; var to = ADJ[n][0][0]; curLeg = { from: n, to: to, miles: 30, hours: 1, fuel: 3, done: 0.3, kind: roadKind(n, to) }; moving = false; speed = 0; scroll = sc; }, play: play, hold: hold, meta: META, tell: tell, think: think, ends: function (k) { S.over = k; ending(); }, say: say, stop: stop, view: function (v) { view = v; stop(); }, open: open, S: function () { return S; }, set: function (o) { for (var k in o) S[k] = o[k]; } };
  requestAnimationFrame(frame);
})();
