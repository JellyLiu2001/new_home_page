/* Road to Skye — words and numbers: who you are, what people say, what the car can wear, how it can end.
   Everybody here is made up. Every line has en and zh. */
window.RTStory = {
  // ---- before you leave
  // ---- what you drive. seats: passengers besides you; cap: boot spaces; e: effects, added up by mod() with the car parts
  // name takes the place of "Jazz" in every line of the game, hue of its colour. How each one looks: CARS in rt-art.js
  car: {
    jazz: { i: '🚙', en: 'Jazz', zh: 'Jazz', seats: 3, cap: 8, e: {}, name: { en: 'Jazz', zh: 'Jazz' }, hue: { en: 'light-blue', zh: '浅蓝色' }, d: { en: 'does a bit of everything, and is easy on fuel', zh: '什么都行，也省油' } },
    saloon: { i: '🚘', en: 'Luxury saloon', zh: '豪华轿车', seats: 3, cap: 5, e: { tire: -30, calm: 25, stopMood: 1, carEnergy: 12, fuel: 12 }, name: { en: 'saloon', zh: '豪华轿车' }, hue: { en: 'black', zh: '黑色' }, d: { en: '30% less tiring, mood drops slower, better sleep on board; 12% more fuel', zh: '最舒服：开车少累 30%，心情掉得慢，睡车里也更香；多耗 12% 的油' } },
    mpv: { i: '🚐', en: 'MPV', zh: 'MPV', seats: 5, cap: 6, stow: 1, e: { fuel: 15, mph: -4 }, name: { en: 'MPV', zh: 'MPV' }, hue: { en: 'green', zh: '绿色' }, d: { en: 'five hitchhikers, part of their luggage under the seats; 15% more fuel, 4% slower', zh: '能捎五个人，他们的行李有一格能塞座位底下；多耗 15% 的油，慢 4%' } },
    truck: { i: '🚚', en: 'Truck', zh: '卡车', seats: 1, cap: 16, e: { haul: 1, wear: -20, fuel: 22, mph: -8 }, name: { en: 'truck', zh: '卡车' }, hue: { en: 'yellow', zh: '黄色' }, d: { en: 'parcels pay £1 per empty space in every new town. Tough, slow, thirsty', zh: '顺路带货：每到一个新地方，每个空格赚 £1。耐开，但慢，也费油' } },
    sports: { i: '🏎️', en: 'Sports car', zh: '跑车', seats: 1, cap: 4, e: { mph: 28, stopMood: 2, fuel: 18, wear: 10 }, name: { en: 'sports car', zh: '跑车' }, hue: { en: 'red', zh: '红色' }, d: { en: '28% faster, mood +2 at each stop; 18% more fuel, wears 10% more', zh: '快 28%，每到一站心情 +2；多耗 18% 的油，多伤车 10%' } }
  },
  who: {
    student: { i: '📚', en: 'A student', zh: '学生', d: { en: '£120, and one driving skill already learned', zh: '£120，已经会一项驾驶本领' }, money: 120, xp: 4 },
    between: { i: '🎈', en: 'Between jobs', zh: '刚辞职', d: { en: '£110, mood never drops as fast', zh: '£110，心情掉得比较慢' }, money: 110, trait: 'loose' },
    paid: { i: '💼', en: 'Just been paid', zh: '刚发工资', d: { en: '£230, but you start tired (energy 70)', zh: '£230，但出发时就有点累（精力 70）' }, money: 230, energy: 70 }
  },
  kit: {
    mum: { i: '🧺', en: 'The bag Mum packed', zh: '妈妈收拾的袋子', d: { en: 'flask of tea, tartan blanket, sweets', zh: '热茶、格子毛毯、软糖' }, boot: ['flask', 'blanket', 'sweets'], money: 0 },
    tools: { i: '🧰', en: 'The garage shelf', zh: '车库架子上的东西', d: { en: 'gaffer tape and a spare wheel', zh: '强力胶带和备胎' }, boot: ['tape', 'wheel'], money: 0 },
    light: { i: '🎒', en: 'Travel light', zh: '轻装上路', d: { en: 'a flask, an empty boot and £40 more', zh: '一壶茶、空空的后备厢，外加 £40' }, boot: ['flask'], money: 40 }
  },
  mum: {
    often: { i: '📞', en: 'You ring Mum most days', zh: '几乎天天给妈妈打电话', d: { en: 'she always picks up, twice if needed; a call each night takes half an hour', zh: '她一定会接，最多能帮两次；每晚通话半小时' } },
    some: { i: '🎂', en: 'Birthdays and Christmas', zh: '生日和过年才打', d: { en: 'she will probably help, once', zh: '她多半会帮，只有一次' } },
    rare: { i: '🤐', en: 'It\'s complicated', zh: '一言难尽', d: { en: 'she might not pick up; you have £30 put by for that', zh: '她不一定接；你为此多备了 £30' } }
  },
  // ---- passengers: quirk (always), lv2 and lv3
  pax: {
    nia: { quirk: { en: 'Lead foot: "Go on, it can take it." Uses 8% more fuel', zh: '爱催油门：“踩呀，它受得了。”多耗 8% 的油' }, l2: { en: 'her move works once more and clears further', zh: '她的招多一次，也清得更多' }, l3: { en: 'the car no longer wears out on the road', zh: '开车不再损耗车况' },
      story: [
        { en: 'Nia taps the dashboard. "My tad had one of these. Same colour. He sold it the week I passed my test, so I wouldn\'t drive off." She laughs. "I bought a van."', zh: '妮雅敲了敲仪表台。“我爸以前也有一辆，颜色都一样。我考过驾照那个星期他就把它卖了，怕我开跑。”她笑了。“我后来买了辆面包车。”', a: { en: 'Did he forgive you?', zh: '他原谅你了吗？' } },
        { en: '"I run the garage now. His name\'s still on the sign. Customers ask for him, then look past me." She watches the hills. "I\'ve stopped minding. Mostly."', zh: '“现在修车厂是我在管，招牌上还是他的名字。客人一来就找他，眼睛直接越过我。”她看着窗外的山。“我已经不在意了。差不多吧。”', a: { en: 'Put your own name up', zh: '把你的名字挂上去' } },
        { en: '"We were going to climb Yr Wyddfa together, him and me. Every year it rained, or the phone rang." She holds up a small tin. "He\'s coming this time, whatever the weather does."', zh: '“我和他说好一起爬斯诺登峰。每年不是下雨，就是来了活。”她举起一个小铁盒。“这次不管什么天气，他都跟我上去。”', a: { en: 'I\'ll get you both there', zh: '我把你们俩都送到' } }] },
    tom: { quirk: { en: 'Has to stop and check the map: every drive takes 10 minutes longer', zh: '总要停下来看地图：每段路多花 10 分钟' }, l2: { en: 'his move works once more and clears further', zh: '他的招多一次，也清得更多' }, l3: { en: 'once a day he finds a way round trouble', zh: '每天有一次能带你绕开麻烦' },
      story: [
        { en: 'Tom unfolds the map over everybody. "People say paper maps are useless. But a phone only shows you where you are. This shows you where you aren\'t."', zh: '汤姆把地图摊开，盖住了所有人。“大家都说纸质地图没用。可是手机只告诉你你在哪里，这个能告诉你你不在哪里。”', a: { en: 'That\'s nearly profound', zh: '这话差点就很有哲理' } },
        { en: '"I failed second year," he says, very fast. "Nobody knows. My parents think I\'m on placement. I\'m going to cycle until I know what to tell them."', zh: '“我大二挂科了。”他说得很快。“没人知道，我爸妈以为我在实习。我打算一直骑，骑到想好怎么跟他们说为止。”', a: { en: 'Tell them the short version', zh: '跟他们说个简短版就行' } },
        { en: 'Tom holds up his phone. One message: "We know, love. Ring when you\'re ready. Is the bike all right?" He folds the map wrong four times.', zh: '汤姆举起手机，上面只有一条消息：“我们知道了，宝贝。准备好了就打电话。自行车没事吧？”他把地图叠错了四次。', a: { en: 'Pull over so he can ring', zh: '靠边停车，让他打电话' } }] },
    mei: { quirk: { en: 'Film is not cheap: £3 every drive', zh: '胶卷不便宜：每段路花 £3' }, l2: { en: 'her move works once more', zh: '她的招多一次' }, l3: { en: 'her prints sell for £30, not £15', zh: '她的照片能卖 £30，不是 £15' },
      story: [
        { en: 'Mei winds the camera on. "Thirty-six frames. That\'s all I get today. You\'d be amazed how much you look when you can\'t take a hundred."', zh: '小美过了一张片。“三十六张，今天就这么多。不能随手拍一百张的时候，你会惊讶自己看得有多仔细。”', a: { en: 'What was today\'s best?', zh: '今天最好的是哪张？' } },
        { en: '"My ex has the first zine. All the negatives, too. This one is lakes because lakes don\'t move out." A pause. "That was a joke. You can laugh."', zh: '“第一本小志在我前任那里，底片也都在。这一本拍湖，因为湖不会搬走。”她停了一下。“这是个笑话，你可以笑。”', a: { en: 'Laugh', zh: '笑了' } },
        { en: 'She points the camera at you, then lowers it. "I don\'t usually do people. People leave." Click. "There. Now you\'ve been somewhere."', zh: '她把镜头对着你，又放下。“我一般不拍人，人会走。”咔嚓。“好了，现在你在某个地方存在过了。”', a: { en: 'Can I have a copy?', zh: '能给我洗一张吗？' } }] },
    priya: { quirk: { en: 'Backseat driver: mood −2 every drive', zh: '爱在后座指挥：每段路心情 −2' }, l2: { en: 'her move works once more and clears further', zh: '她的招多一次，也清得更多' }, l3: { en: 'nobody goes hungry: energy +6 every drive', zh: '车上不会有人饿着：每段路精力 +6' },
      story: [
        { en: 'Priya passes round something wrapped in foil. "Rule one: no phone while eating. Rule two: no saying you\'re not hungry. It\'s insulting."', zh: '普丽娅递过来一包锡纸裹着的东西。“第一条：吃东西不许看手机。第二条：不许说不饿，那是在侮辱我。”', a: { en: 'Obey both rules', zh: '两条都遵守' } },
        { en: '"I\'ve cooked for four hundred people a night for six years. You know who\'s never eaten my food? My gran. She says restaurants are for people with no family."', zh: '“我连着六年，每晚给四百个人做饭。你知道谁从来没吃过我做的菜吗？我奶奶。她说餐馆是给没有家人的人去的。”', a: { en: 'So cook at her house', zh: '那就在她家做' } },
        { en: '"The kitchen offered me head chef. I said I\'d tell them Monday." She looks at the cool bag. "I think I want a small place. Eight tables. Gran at one of them, complaining."', zh: '“餐厅让我当主厨，我说星期一给答复。”她看着保温袋。“我想我要的是一家小店，八张桌子，奶奶坐其中一张，一直挑毛病。”', a: { en: 'Save me the ninth', zh: '给我留第九张' } }] },
    callum: { quirk: { en: 'Never up before nine: mornings start an hour later', zh: '九点前起不来：早上晚一小时出发' }, l2: { en: 'his move works once more and clears further', zh: '他的招多一次，也清得更多' }, l3: { en: 'busking earns half as much again', zh: '街头卖艺多赚一半' },
      story: [
        { en: 'Callum opens the case a crack and checks on the fiddle like it\'s a baby. "My great-gran\'s. It\'s been dropped in two lochs. It sounds better wet."', zh: '卡勒姆把琴盒打开一条缝，像看婴儿一样看了看小提琴。“我太奶奶的，掉进过两个湖里。湿的时候声音更好。”', a: { en: 'Which lochs?', zh: '哪两个湖？' } },
        { en: '"I missed that coach on purpose," he says somewhere in the dark. "Last year I froze. Four bars in. Two hundred folk, dead quiet, and my hand just stopped."', zh: '“那班大巴我是故意错过的。”他在黑暗里说。“去年我卡住了，刚拉四小节。两百个人，鸦雀无声，我的手就那么停了。”', a: { en: 'And now you\'re in this car', zh: '可你现在坐在这辆车上' } },
        { en: 'He plays the tune right through, window down, not looking at his hands once. At the end he says, "Aye. That\'ll do," and is quiet, and smiles for ten miles.', zh: '他开着窗把整首曲子拉完，一次都没看自己的手。拉完他说：“嗯，可以了。”然后就不说话了，笑了十英里。', a: { en: 'Say nothing', zh: '什么都不说' } }] },
    ted: { quirk: { en: 'Knows every public loo: each drive takes 10 minutes longer', zh: '认识每一个公共厕所：每段路多花 10 分钟' }, l2: { en: 'his move works once more and clears further', zh: '他的招多一次，也清得更多' }, l3: { en: 'museums let him, and you, in for free', zh: '博物馆让他免票，你也沾光' },
      story: [
        { en: '"Forty-one years on the East Coast line," says Ted. "Edinburgh to King\'s Cross and back. I\'ve been to London two thousand times and never seen the Tower."', zh: '“我在东海岸线上开了四十一年。”泰德说。“爱丁堡到国王十字，来来回回。伦敦我去过两千次，从来没见过伦敦塔。”', a: { en: 'What did you see?', zh: '那你看见了什么？' } },
        { en: '"There was a woman at Durham who waved every Tuesday. The 10:14. Eleven years. I never knew her name." He cleans his glasses. "Then one Tuesday she didn\'t."', zh: '“达勒姆有个女人，每个星期二都朝我挥手，10 点 14 分那班，挥了十一年。我一直不知道她叫什么。”他擦了擦眼镜。“后来有个星期二，她没来。”', a: { en: 'I bet she knew your train', zh: '她一定认得你的车' } },
        { en: '"My grandson wants to drive buses. His dad\'s upset about it." Ted grins properly for the first time. "I\'ve brought him my whistle. Don\'t tell his dad."', zh: '“我孙子想开公交车，他爸很不高兴。”泰德第一次真正笑开了。“我把我的哨子带给他了，别告诉他爸。”', a: { en: 'Your secret\'s safe', zh: '保证不说' } }] },
    biscuit: { quirk: { en: 'Chews things: now and then something in the boot loses a use', zh: '爱咬东西：后备厢里的东西偶尔会少一次使用次数' }, l2: { en: 'woofs once more and clears further', zh: '多叫一次，也清得更多' }, l3: { en: 'sheep and stags take one look and make room', zh: '羊和鹿看一眼就会让路' },
      story: [
        { en: 'Biscuit has worked out the window button. Down. Up. Down. Up. She looks at you after each one, to see if you\'ve noticed how clever she is.', zh: '饼干学会按车窗按钮了。降下来，升上去，降下来，升上去。每按一次她都看看你，想知道你有没有发现她多聪明。', a: { en: 'Tell her she\'s clever', zh: '夸她聪明' } },
        { en: 'You wake from a five-minute rest and she has herded everything loose in the car into one corner: a map, three crisps, your left shoe. She is sitting guard.', zh: '你歇了五分钟醒来，她已经把车里所有散着的东西赶到了一个角落：一张地图、三片薯片、你的左脚鞋。她坐在旁边守着。', a: { en: 'Count them with her', zh: '和她一起清点' } },
        { en: 'The air changes and she stands up on the seat, nose to the gap, shaking. She knows this smell. Then she turns round and puts her chin on your arm for a while.', zh: '空气变了，她在座位上站起来，鼻子贴着窗缝发抖。她认得这个味道。然后她转过身，把下巴搁在你胳膊上，搁了好一会儿。', a: { en: 'Drive slowly', zh: '开慢一点' } }] }
  },
  // small talk that just floats by
  chat: {
    jelly: [['Wipers, lights, tea. All present.', '雨刷、车灯、热茶，都在。'], ['I should have brought more socks.', '应该多带几双袜子的。'], ['Left at the big tree. Which big tree?', '大树那里左转。哪棵大树？'], ['Nobody knows where I am. Lovely.', '没人知道我在哪儿。真好。']],
    nia: [['Hear that? Good. You shouldn\'t.', '听见了吗？没有就对了。'], ['Second gear. Second. There you go.', '二挡。二挡。对了。'], ['I\'d never let a customer eat in here.', '客人要是敢在车里吃东西，我可不答应。']],
    tom: [['Contour lines! Look at them all!', '等高线！看，这么多！'], ['Technically we\'re not lost.', '严格来说我们没有迷路。'], ['That hill has a trig point.', '那座山上有个测量点。']],
    mei: [['Slow down. No, the light. Slow down.', '慢点。不是，我说光线。慢点。'], ['Blue car, grey road. Nice.', '蓝车，灰路。好看。'], ['Eleven frames left.', '还剩十一张。']],
    priya: [['Who wants the last samosa?', '最后一个咖喱角谁要？'], ['You\'re braking too late.', '你刹车太晚了。'], ['That pub has bad chips. I can tell.', '那家酒吧的薯条不行，我看得出来。']],
    callum: [['Five hours sleep. Plenty.', '睡了五个小时，够了。'], ['That\'s an A flat, that engine.', '这发动机是降 A 调的。'], ['Do you know the one about the kelpie?', '你听过水马的故事吗？']],
    ted: [['Used to be a line along there.', '那边以前有条铁路。'], ['There\'s a very decent loo in Thirsk.', '瑟斯克有个相当不错的厕所。'], ['We\'d be there by now, by rail.', '坐火车的话，现在已经到了。']],
    biscuit: [['Woof.', '汪。'], ['(sheep! sheep! sheep!)', '（羊！羊！羊！）'], ['(asleep, running in a dream)', '（睡着了，在梦里跑）']]
  },
  // ---- questions the road asks you. a: answers, each gives a trait
  trait: {
    loose: { i: '🎈', en: 'Easygoing', zh: '随遇而安', d: { en: 'mood drops a third slower', zh: '心情掉得慢三分之一' } },
    drift: { i: '🍂', en: 'Wanderer', zh: '爱晃荡', d: { en: 'mood +6 in every new town', zh: '每到一个新地方心情 +6' } },
    maker: { i: '🎼', en: 'Wants to play', zh: '想玩音乐', d: { en: 'busking and singing lift the mood more', zh: '卖艺和唱歌更开心' } },
    keeper: { i: '🔩', en: 'Loves old machines', zh: '喜欢老机器', d: { en: 'museums give energy, too', zh: '逛博物馆也会恢复精力' } },
    roots: { i: '🌾', en: 'Could stay somewhere', zh: '想在哪儿留下来', d: { en: 'odd jobs tire you less', zh: '打零工没那么累' } },
    home: { i: '🏠', en: 'A bit homesick', zh: '有点想家', d: { en: 'a proper bed gives extra mood', zh: '睡在正经床上心情更好' } },
    stars: { i: '🌌', en: 'In no hurry', zh: '不赶时间', d: { en: 'sunsets are worth twice as much', zh: '看日落的好处翻倍' } },
    vow: { i: '⏰', en: 'Said you\'d be there', zh: '说好了要到', d: { en: 'driving tires you 12% less', zh: '开车少累 12%' } },
    quiet: { i: '🤫', en: 'Good with silence', zh: '享受安静', d: { en: '"Deep breath" clears 3', zh: '「深呼吸」能清 3 个' } },
    loud: { i: '📻', en: 'Sings along', zh: '跟着唱', d: { en: 'mood +3 every drive', zh: '每段路心情 +3' } },
    kind: { i: '🫶', en: 'Good listener', zh: '会听人说话', d: { en: 'friends open up faster', zh: '朋友更快跟你熟起来' } },
    thrift: { i: '🪙', en: 'Counts the pennies', zh: '精打细算', d: { en: 'shops and garages 15% cheaper', zh: '小店和修车厂便宜 15%' } }
  },
  think: [
    { id: 'work', en: 'A long straight bit of road. What would you do all day, if nobody was counting?', zh: '一段又长又直的路。要是没人计较，你每天会做什么？', a: [['maker', 'Play music, badly, then less badly', '玩音乐，先是很烂，然后没那么烂'], ['keeper', 'Keep old machines running', '让老机器继续转下去'], ['drift', 'This, more or less', '差不多就是现在这样']] },
    { id: 'stay', en: 'A farmhouse with one light on. You could knock on that door and be somebody else by Friday.', zh: '一座农舍亮着一盏灯。你可以去敲门，到星期五就变成另一个人。', a: [['roots', 'You slow down, just a little', '你慢了一点点'], ['home', 'You think of your own kitchen', '你想起了自己家的厨房']] },
    { id: 'late', en: 'What if you get there and it\'s already over?', zh: '要是你到的时候，已经结束了呢？', a: [['stars', 'Then there\'ll be a sky', '那也还有一片天空'], ['vow', 'It won\'t be. You said you\'d come', '不会的。你说过会到']] },
    { id: 'radio', en: 'The signal goes behind a hill. Hiss, then nothing.', zh: '信号被山挡住了，先是沙沙声，然后什么都没有。', a: [['quiet', 'Leave it off for a while', '就这么关着一会儿'], ['loud', 'Fill in the chorus yourself', '副歌自己来唱']] },
    { id: 'sorry', en: 'There\'s a message you\'ve been meaning to answer since March.', zh: '有一条消息，你从三月起就一直想回。', a: [['kind', 'You know what to say now', '现在你知道该说什么了'], ['thrift', 'Later. Think about petrol prices', '以后再说，先想想油价']] }
  ],
  // ---- parts a garage can fit. Bought once, kept for every trip after. Parts go on together, unless they share a g:
  // one set of tyres, one ride height, one big load on the roof, one body colour.
  // e: what it does, added up by mod() in roadtrip.js
  places: {
    engine: { i: '⚙️', en: 'Engine', zh: '动力' },
    wheels: { i: '🛞', en: 'Wheels', zh: '轮胎', note: { en: 'One set of tyres at a time; the alloys go with any of them.', zh: '轮胎只能装一套，金色轮毂配哪套都行。' } },
    under: { i: '🔩', en: 'Underneath', zh: '底盘', note: { en: 'Lower or higher, not both. The rest all go on together.', zh: '短弹簧和升高底盘二选一，其他都能一起装。' } },
    lights: { i: '💡', en: 'Lights', zh: '灯光' },
    roof: { i: '🧳', en: 'Roof', zh: '车顶', note: { en: 'Room for one of box, bikes or tent. The rest fit around it.', zh: '行李箱、自行车架、帐篷三选一，其他都能一起装。' } },
    cabin: { i: '💺', en: 'Cabin', zh: '座舱' },
    gadget: { i: '📟', en: 'Gadgets', zh: '小装备' },
    paint: { i: '🎨', en: 'Looks', zh: '外观', note: { en: 'One body colour; the stripes and the advert go on top.', zh: '车身颜色选一种，彩虹条纹和广告可以贴在上面。' } }
  },
  parts: {
    tune: { c: 'engine', i: '⚙️', cost: 70, en: 'A proper service', zh: '深度保养', e: { fuel: -10 }, d: { en: '10% less fuel', zh: '省油 10%' } },
    filter: { c: 'engine', i: '🌬️', cost: 45, en: 'Sports air filter', zh: '运动空气滤芯', e: { mph: 6 }, d: { en: '6% faster', zh: '快 6%' } },
    turbo: { c: 'engine', i: '🌀', cost: 120, en: 'Little turbo', zh: '小涡轮', e: { mph: 15, fuel: 12 }, d: { en: '15% faster, 12% more fuel', zh: '快 15%，多耗 12% 的油' } },
    hybrid: { c: 'engine', i: '🔋', cost: 150, en: 'Hybrid kit', zh: '混动套件', e: { fuel: -22, mph: -4 }, d: { en: '22% less fuel, 4% slower', zh: '省油 22%，慢 4%' } },
    tank: { c: 'engine', i: '🛢️', cost: 85, en: 'Long-range tank', zh: '加大油箱', e: { tank: 10 }, d: { en: 'the tank holds 10 L more', zh: '油箱多装 10 升' } },
    remap: { c: 'engine', i: '💻', cost: 90, en: 'Engine remap', zh: '刷写电脑', e: { easeN: 1, mph: 4 }, d: { en: '"Ease off" clears 1 more; 4% faster', zh: '「松一点油门」多清 1 个，还快 4%' } },
    tyres: { c: 'wheels', g: 'tyre', i: '🛞', cost: 60, en: 'All-season tyres', zh: '全季节轮胎', e: { lessCar: 1 }, d: { en: 'every trouble starts with one 🔧 less', zh: '每次麻烦开始时少一个 🔧' } },
    winter: { c: 'wheels', g: 'tyre', i: '❄️', cost: 65, en: 'Winter tyres', zh: '雪地胎', e: { tr_storm: 2 }, d: { en: 'storms start with 2 icons fewer', zh: '暴雨开始时少 2 个图标' } },
    ecotyre: { c: 'wheels', g: 'tyre', i: '🍃', cost: 55, en: 'Eco tyres', zh: '低滚阻轮胎', e: { fuel: -7 }, d: { en: '7% less fuel', zh: '省油 7%' } },
    mud: { c: 'wheels', g: 'tyre', i: '🚜', cost: 75, en: 'Mud tyres', zh: '泥地胎', e: { single: 1 }, d: { en: 'single tracks are 20% faster and wear the car half as much', zh: '单行道快 20%，伤车减半' } },
    runflat: { c: 'wheels', g: 'tyre', i: '🔘', cost: 95, en: 'Run-flat tyres', zh: '防爆胎', e: { runflat: 1, tr_flat: 2 }, d: { en: 'flat tyres: no rusty nuts, 2 icons fewer', zh: '爆胎时螺丝不锈，还少 2 个图标' } },
    alloy: { c: 'wheels', i: '🌟', cost: 80, en: 'Gold alloys', zh: '金色轮毂', e: { newMood: 5 }, d: { en: 'mood +5 in every new town', zh: '每到一个新地方心情 +5' } },
    guard: { c: 'under', i: '🛡️', cost: 50, en: 'Sump guard', zh: '底盘护板', e: { hitCar: 2 }, d: { en: 'each 🔧 costs 5, not 7', zh: '每个 🔧 只扣 5，不是 7' } },
    springs: { c: 'under', g: 'height', i: '🏁', cost: 70, en: 'Lowering springs', zh: '短弹簧', e: { mph: 9, wear: 15 }, d: { en: '9% faster, but wears the car 15% more', zh: '快 9%，但多伤车 15%' } },
    lift: { c: 'under', g: 'height', i: '🐐', cost: 80, en: 'Raised ride', zh: '升高底盘', e: { wear: -35 }, d: { en: '35% less wear on the car', zh: '少伤车 35%' } },
    shocks: { c: 'under', i: '🧈', cost: 75, en: 'Buttery shocks', zh: '黄油减震', e: { tire: -12 }, d: { en: 'driving is 12% less tiring', zh: '开车少累 12%' } },
    brakes: { c: 'under', i: '🛑', cost: 60, en: 'Big brakes', zh: '大刹车', e: { tr_animal: 2 }, d: { en: 'sheep and stags start with 2 icons fewer', zh: '遇到羊和鹿时少 2 个图标' } },
    exhaust: { c: 'under', i: '🎷', cost: 65, en: 'Sports exhaust', zh: '运动排气', e: { stopMood: 2, tr_caravan: 2 }, d: { en: 'mood +2 at each stop; caravans hear you coming: 2 icons fewer', zh: '每到一站心情 +2；房车老远就听见你，少 2 个图标' } },
    lamps: { c: 'lights', i: '💡', cost: 40, en: 'Fog lamps', zh: '雾灯', e: { fog: 1, night: 2.5 }, d: { en: 'fog hides nothing, nights are less tiring', zh: '大雾遮不住图标，夜里开车也没那么累' } },
    led: { c: 'lights', i: '🔦', cost: 55, en: 'LED headlights', zh: 'LED 大灯', e: { night: 5 }, d: { en: 'driving at night is no more tiring than by day', zh: '夜里开车和白天一样不累' } },
    rally: { c: 'lights', i: '🔆', cost: 90, en: 'Rally lights', zh: '拉力射灯', e: { fog: 1, rain: 1 }, d: { en: 'fog hides nothing, and storms no longer weaken your moves', zh: '大雾遮不住图标，暴雨也不再削弱你的招' } },
    amber: { c: 'lights', i: '🚨', cost: 60, en: 'Amber beacon', zh: '黄色警示灯', e: { tr_pass: 2, tr_roadworks: 2 }, d: { en: 'tractors and roadworks start with 2 icons fewer', zh: '遇到拖拉机和修路时少 2 个图标' } },
    glow: { c: 'lights', i: '💜', cost: 50, en: 'Underglow', zh: '底盘氛围灯', e: { darkMood: 6 }, d: { en: 'mood +6 when you arrive after dark', zh: '天黑后到站心情 +6' } },
    fairy: { c: 'lights', i: '🎄', cost: 35, en: 'Fairy lights', zh: '小彩灯', e: { carMood: 12 }, d: { en: 'sleeping in the Jazz: mood +12', zh: '睡在车里心情 +12' } },
    box: { c: 'roof', g: 'load', i: '🧳', cost: 55, en: 'Roof box', zh: '车顶行李箱', e: { cap: 4 }, d: { en: 'the boot holds 4 more', zh: '后备厢多 4 格' } },
    rack: { c: 'roof', g: 'load', i: '🚲', cost: 40, en: 'Bike rack', zh: '自行车架', e: { cap: 2, sight: 0.5 }, d: { en: 'the boot holds 2 more; seeing the sights takes half an hour less', zh: '后备厢多 2 格，看景点少花半小时' } },
    tent: { c: 'roof', g: 'load', i: '⛺', cost: 110, en: 'Roof tent', zh: '车顶帐篷', e: { carEnergy: 35, carMoves: 1 }, d: { en: 'sleeping in the Jazz: energy 95, moves come back like a hostel', zh: '睡在车里精力到 95，招数恢复和青旅一样' } },
    solar: { c: 'roof', i: '☀️', cost: 95, en: 'Solar panel', zh: '太阳能板', e: { solar: 1 }, d: { en: '12% less fuel, 25% less when the sun is out', zh: '省油 12%，出太阳时省 25%' } },
    surf: { c: 'roof', i: '🏄', cost: 50, en: 'Surfboard', zh: '冲浪板', e: { wildMood: 4 }, d: { en: 'mood +4 at every stop by hills, lakes or the sea', zh: '每到山边、湖边或海边心情 +4' } },
    speaker: { c: 'roof', i: '📢', cost: 45, en: 'Loud hailer', zh: '大喇叭', e: { busk: 40, noback: 1 }, d: { en: 'busking pays 40% more, and sheep don\'t wander back', zh: '街头卖艺多赚 40%，羊也不会走回来' } },
    seats: { c: 'cabin', i: '🔥', cost: 45, en: 'Heated seats', zh: '座椅加热', e: { carMoves: 1 }, d: { en: 'sleeping in the Jazz brings moves back twice as well', zh: '睡在车里恢复的招数翻倍' } },
    bucket: { c: 'cabin', i: '💺', cost: 85, en: 'Bucket seats', zh: '赛车座椅', e: { tire: -15 }, d: { en: 'driving is 15% less tiring', zh: '开车少累 15%' } },
    fridge: { c: 'cabin', i: '🧊', cost: 60, en: 'Little fridge', zh: '车载小冰箱', e: { eat: 10 }, d: { en: 'meals give 10 more energy', zh: '吃饭多恢复 10 点精力' } },
    kettle: { c: 'cabin', i: '🫖', cost: 50, en: '12-volt kettle', zh: '车载热水壶', e: { rest: 10 }, d: { en: 'resting an hour gives 10 more energy', zh: '休息一小时多恢复 10 点精力' } },
    cups: { c: 'cabin', i: '🥤', cost: 35, en: 'Cup holders', zh: '杯架', e: { breathMax: 2 }, d: { en: '"Deep breath" can be used twice more', zh: '「深呼吸」多能用 2 次' } },
    curtain: { c: 'cabin', i: '🌙', cost: 45, en: 'Blackout curtains', zh: '遮光窗帘', e: { carEnergy: 18 }, d: { en: 'sleeping in the Jazz: 18 more energy', zh: '睡在车里多恢复 18 点精力' } },
    satnav: { c: 'gadget', i: '🧭', cost: 85, en: 'Sat nav', zh: '导航仪', e: { miles: -6 }, d: { en: 'every road is 6% shorter', zh: '每段路短 6%' } },
    dashcam: { c: 'gadget', i: '📹', cost: 55, en: 'Dashcam', zh: '行车记录仪', e: { hitMoney: 4 }, d: { en: 'each 💷 costs £4, not £8', zh: '每个 💷 只扣 £4，不是 £8' } },
    cruise: { c: 'gadget', i: '🎚️', cost: 80, en: 'Cruise control', zh: '定速巡航', e: { cruise: 30 }, d: { en: 'motorways are 30% less tiring', zh: '高速上少累 30%' } },
    radar: { c: 'gadget', i: '📡', cost: 75, en: 'Traffic radar', zh: '路况雷达', e: { radar: 33 }, d: { en: 'a third less trouble on the road', zh: '路上少三分之一的意外' } },
    cb: { c: 'gadget', i: '📟', cost: 130, en: 'CB radio', zh: '车载电台', e: { early: 1 }, d: { en: 'you\'re warned: nothing bites in the first turn', zh: '提前收到消息：第一回合什么都不发作' } },
    tools: { c: 'gadget', i: '🧰', cost: 70, en: 'Tool roll', zh: '随车工具包', e: { fix: -40 }, d: { en: 'garage repairs cost 40% less', zh: '修车便宜 40%' } },
    orange: { c: 'paint', g: 'body', i: '🍊', cost: 45, en: 'Jellyfish orange', zh: '水母橙', e: { stopMood: 3 }, d: { en: 'mood +3 at each stop', zh: '每到一站心情 +3' } },
    racing: { c: 'paint', g: 'body', i: '🏎️', cost: 60, en: 'Racing green', zh: '赛车绿', e: { mph: 3, calm: 20 }, d: { en: '3% faster, and mood drops a little slower', zh: '快 3%，心情掉得慢一点' } },
    tartan: { c: 'paint', g: 'body', i: '🧣', cost: 70, en: 'Tartan wrap', zh: '格子车衣', e: { highMood: 8 }, d: { en: 'mood +8 at each stop in the Highlands', zh: '在高地每到一站心情 +8' } },
    stars: { c: 'paint', g: 'body', i: '🌌', cost: 75, en: 'Starry night', zh: '星空涂装', e: { dusk: 12 }, d: { en: 'sunsets give 12 more mood', zh: '看日落心情多 +12' } },
    rainbow: { c: 'paint', i: '🌈', cost: 65, en: 'Rainbow stripes', zh: '彩虹条纹', e: { bond: 0.5 }, d: { en: 'passengers get closer to you faster', zh: '搭车的人跟你熟得更快' } },
    pie: { c: 'paint', i: '🥧', cost: 30, en: 'Pie shop advert', zh: '馅饼店广告', e: { ad: 4 }, d: { en: 'earns £4 at each stop', zh: '每到一站赚 £4' } }
  },
  // ---- endings, in the order of the album
  ends: {
    made: { i: '💃', en: 'The ceilidh', zh: '凯利舞会', hint: { en: 'Be on Skye in time.', zh: '准时到斯凯岛。' }, t: { en: 'You made it to the ceilidh!', zh: '你赶上了凯利舞会！' }, x: { en: 'The village hall is warm and loud. Someone teaches you Strip the Willow and you get it wrong in the best way.', zh: '村礼堂里又暖又热闹。有人教你跳“剥柳枝”，你跳错了，但跳得很开心。' } },
    friends: { i: '🔥', en: 'Everyone came', zh: '大家都来了', hint: { en: 'Get to know three friends properly, and be on time.', zh: '真正了解三位朋友，并且准时到。' }, t: { en: 'Everyone came', zh: '大家都来了' }, x: { en: 'You push open the door of the hall and they\'re all there. They took trains, a coach, a tractor. "You said Skye," they say, as if that explained it. It does.', zh: '你推开礼堂的门，他们全在。有人坐火车，有人坐大巴，还有人坐拖拉机来的。“你说了斯凯岛嘛。”他们说，好像这就是全部理由。确实是。' } },
    band: { i: '🎻', en: 'Second fiddle', zh: '第二把小提琴', hint: { en: 'Arrive with Callum, having busked twice.', zh: '和卡勒姆一起到，路上卖艺过两次。' }, t: { en: 'You\'re in the band', zh: '你加入了乐队' }, x: { en: 'Callum doesn\'t freeze. Halfway through the second set he nods at you, and at the spare tambourine. By midnight there\'s a tour of village halls, and it needs a driver.', zh: '卡勒姆没有卡住。第二轮演到一半，他朝你点点头，又看了看那只空着的铃鼓。到半夜，他们定下了一轮乡村礼堂巡演，正缺一个司机。' } },
    bloom: { i: '🌼', en: 'Flowers all the way', zh: '一路繁花', hint: { en: 'Bring eight kinds of wildflower to Skye, on time.', zh: '摘到八种野花，准时到斯凯岛。' }, t: { en: 'Flowers all the way', zh: '一路繁花' }, x: { en: 'You stand them in jam jars along every windowsill: the ones from the lanes, the ones from the walls, the ones from the wind. Someone asks where you got them all. "On the way," you say.', zh: '你把花插进果酱瓶，摆满了每一个窗台：有小路边的，有砖缝里的，也有海风里的。有人问，这么多花是哪儿来的？你说：“路上。”' } },
    stars: { i: '🌌', en: 'Too late, just in time', zh: '来晚了，刚刚好', hint: { en: 'Miss the ceilidh, but get to Skye in a good mood.', zh: '错过舞会，但还是开开心心地到了斯凯岛。' }, t: { en: 'Too late, just in time', zh: '来晚了，刚刚好' }, x: { en: 'The hall is dark. You turn off the lights and lie back on the bonnet, still warm. Then the whole northern sky goes green, slowly, like a curtain in a draught.', zh: '礼堂已经黑了。你关掉车灯，躺在还热着的引擎盖上。然后整片北方的天空慢慢变成绿色，像被风吹动的窗帘。' } },
    late: { i: '🌙', en: 'An empty hall', zh: '空荡荡的礼堂', hint: { en: 'Run out of days.', zh: '时间用完了。' }, t: { en: 'You missed the ceilidh…', zh: '你错过了舞会……' }, x: { en: 'By now the hall is dark and somebody is stacking chairs. But the sky up here is enormous, and the road was the point anyway.', zh: '这会儿礼堂已经熄灯了，有人在叠椅子。不过这里的天空大得不可思议，反正路上的一切才是意义。' } },
    museum: { i: '🚂', en: 'The night shift', zh: '博物馆夜班', hint: { en: 'See three museums on one trip. Two, if you love old machines.', zh: '一趟旅程逛三家博物馆。喜欢老机器的话，两家就够。' }, t: { en: 'You took the night shift', zh: '你接下了夜班' }, x: { en: 'They needed someone to walk round at night and check on the engines. The Jazz has its own space by the back door. You oil things. You say good night to all of them.', zh: '他们正缺一个晚上巡视、照看机器的人。Jazz 在后门有自己的车位。你给零件上油，然后跟它们一个一个说晚安。' } },
    farm: { i: '🐑', en: 'The farm at Glencoe', zh: '格伦科的农场', hint: { en: 'Get to know Biscuit, take her home, and don\'t leave.', zh: '跟饼干混熟，送她回家，然后别走。' }, t: { en: 'You stayed', zh: '你留了下来' }, x: { en: '"Just till the lambing\'s done," says the farmer. That was three lambings ago. Biscuit sleeps on the Jazz. The sheep no longer respect either of you.', zh: '“就帮到羊羔生完。”农场主说。那已经是三批羊羔以前的事了。饼干睡在 Jazz 上，羊已经不把你们俩当回事了。' } },
    home: { i: '🫖', en: 'Home for tea', zh: '回家喝茶', hint: { en: 'Homesick, broke, fed up or stuck? Ring Mum.', zh: '想家、没钱、心情差或者走投无路的时候，打给妈妈。' }, t: { en: 'Home for tea', zh: '回家喝茶' }, x: { en: 'She drives four hours in her slippers and doesn\'t say "I told you so" until the second roundabout. The kettle is already on. The Jazz follows on a trailer, looking sheepish.', zh: '她穿着拖鞋开了四个小时来接你，忍到第二个环岛才说“我早就跟你说过”。水已经烧上了。Jazz 跟在拖车上，一脸不好意思。' } },
    stranded: { i: '🛑', en: 'The hard shoulder', zh: '应急车道', hint: { en: 'No money, no fuel, no one to ring.', zh: '没钱、没油，也没人可打电话。' }, t: { en: 'The end of the road', zh: '旅程在这里结束了' }, x: { en: 'The Jazz rests on the hard shoulder. Somewhere north, the fiddles start without you.', zh: 'Jazz 停在应急车道上。北方的某个地方，小提琴声已经响起。' } }
  }
};
