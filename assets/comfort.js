/* Comfort: a jellyfish that hugs, sky lanterns, slow breathing and rain. One canvas, synthesized sound. */
(function () {
  'use strict';
  var root = document.documentElement;
  var $ = function (s) { return document.querySelector(s); };
  var each = function (l, f) { Array.prototype.forEach.call(l, f); };
  var zh = function () { return root.getAttribute('data-lang') === 'zh'; };
  var T = function (en, z) { return zh() ? z : en; };
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var rnd = function (a, b) { return a + Math.random() * (b - a); };
  var pick = function (a) { return a[(Math.random() * a.length) | 0]; };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var store = { get: function (k, d) { try { var v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }, set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };

  /* ------------------------------------------------------------------ canvas */
  var cv = $('#cel-fx'), ctx = cv.getContext('2d'), W = 0, H = 0, D = 1, P = [], raining = false, running = false, last = 0;
  var resize = function () { D = Math.min(1.5, window.devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * D; cv.height = H * D; ctx.setTransform(D, 0, 0, D, 0, 0); };
  resize(); addEventListener('resize', resize);
  var dot = (function () { var c = document.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,226,180,1)'); r.addColorStop(.3, 'rgba(255,180,110,.5)'); r.addColorStop(1, 'rgba(255,150,80,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return c; })();

  // a paper lantern with the words on it, painted once
  var paper = function (words) {
    var c = document.createElement('canvas'), w = 130, h = 170; c.width = w * 2; c.height = h * 2; var g = c.getContext('2d'); g.scale(2, 2);
    var body = function () { g.beginPath(); g.moveTo(30, 14); g.quadraticCurveTo(65, 2, 100, 14); g.quadraticCurveTo(124, 70, 104, 140); g.quadraticCurveTo(65, 152, 26, 140); g.quadraticCurveTo(6, 70, 30, 14); g.closePath(); };
    var r = g.createLinearGradient(0, 0, 0, 150); r.addColorStop(0, '#e8834a'); r.addColorStop(.55, '#ffb765'); r.addColorStop(1, '#fff0c0'); body(); g.fillStyle = r; g.fill();
    g.strokeStyle = '#b8562a55'; g.lineWidth = 1; [38, 92].forEach(function (x) { g.beginPath(); g.moveTo(x, 10); g.quadraticCurveTo(x < 65 ? x - 12 : x + 12, 75, x, 146); g.stroke(); });
    g.strokeStyle = '#8a3f20'; g.lineWidth = 2; g.beginPath(); g.moveTo(26, 140); g.quadraticCurveTo(65, 152, 104, 140); g.stroke();
    g.fillStyle = '#fffbe0'; g.beginPath(); g.ellipse(65, 143, 7, 10, 0, 0, 7); g.fill();
    // wrap: by letter for Chinese, by word otherwise
    var cjk = /[\u3400-\u9fff]/.test(words), size = 17, bits = cjk && words.length < 7 ? [words] : cjk ? words.split('') : words.split(/(\s+)/), lines = [''], font = function () { g.font = '600 ' + size + 'px system-ui, "PingFang SC", "Microsoft YaHei", sans-serif'; };
    var wrap = function () { lines = ['']; font(); bits.forEach(function (b) { var l = lines[lines.length - 1]; if (l && g.measureText(l + b).width > 80) lines.push(b.trim() ? b : ''); else lines[lines.length - 1] = l + b; }); };
    wrap(); while (size > 9 && (lines.length * size * 1.25 > 96 || lines.some(function (l) { return g.measureText(l).width > 86; }))) { size--; wrap(); }
    g.fillStyle = '#6a2c14'; g.textAlign = 'center'; g.textBaseline = 'middle'; lines.forEach(function (l, i) { g.fillText(l.trim(), 65, 74 + (i - (lines.length - 1) / 2) * size * 1.25); });
    return c;
  };
  // o: where it starts, { x, y, s }; without it a small one rises from below
  var lantern = function (words, o) { var x = o ? o.x : rnd(W * .04, W * .96); P.push({ k: 'lantern', im: o && o.im || paper(words), x: x, x0: x, y: o ? o.y : H + rnd(20, 200), v: o ? 1.15 : rnd(.7, 1.05), s: o ? o.s : rnd(.28, .5), h0: o ? o.y : H, t: o ? 0 : rnd(0, 6), life: 0 }); kick(); };
  var warm = function (n, hearts) { var r = go.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; if (reduce) n = Math.ceil(n / 4); for (var i = 0; i < n; i++) { var a = rnd(0, 6.283), q = r.width * rnd(.35, .62); P.push({ k: hearts && i % 3 === 0 ? 'heart' : 'mote', x: x + Math.cos(a) * q, y: y + Math.sin(a) * q, vx: Math.cos(a) * rnd(.1, .5), v: rnd(.25, .9), s: rnd(6, 13), t: rnd(0, 6), life: 0, max: rnd(150, 260) }); } kick(); };
  var heart = function (x, y, s) { ctx.beginPath(); ctx.moveTo(x, y + s * .7); ctx.bezierCurveTo(x - s * 1.3, y - s * .25, x - s * .6, y - s, x, y - s * .35); ctx.bezierCurveTo(x + s * .6, y - s, x + s * 1.3, y - s * .25, x, y + s * .7); ctx.fill(); };
  var held0 = function () { return $('.com-held').getBoundingClientRect(); };
  var shower = function () {
    for (var i = 0; i < (reduce ? 3 : 16); i++) (function (i) { setTimeout(function () { var a = rnd(.42, .62), v = rnd(9, 16); P.push({ k: 'meteor', x: rnd(-W * .1, W * .8), y: rnd(-40, H * .3), vx: Math.cos(a) * v, vy: Math.sin(a) * v, s: rnd(70, 170), life: 0, max: rnd(38, 70) }); kick(); }, i ? rnd(0, 5000) : 0); })(i);
    for (i = 0; i < (reduce ? 12 : 60); i++) P.push({ k: 'glint', x: rnd(0, W), y: rnd(0, H * .75), s: rnd(3, 9), t: rnd(0, 6), life: -rnd(0, 120), max: rnd(180, 330) }); kick();
  };
  var steam = function () { var n = 0, t = setInterval(function () { var r = held0(); for (var i = 0; i < 2; i++) P.push({ k: 'puff', x: r.left + r.width * rnd(.3, .65), y: r.top + r.height * .36, v: rnd(.5, 1), s: rnd(5, 10), t: rnd(0, 6), life: 0, max: rnd(90, 150) }); kick(); if (++n > (reduce ? 8 : 40)) clearInterval(t); }, 120); };
  var purrs = function () { for (var i = 0; i < 5; i++) setTimeout(function () { var r = held0(); P.push({ k: 'txt', w: zh() ? '呼噜' : 'purr', x: r.left + r.width * (Math.random() < .5 ? rnd(-.5, -.1) : rnd(1.1, 1.5)), y: r.top + r.height * rnd(.2, .6), v: .55, s: rnd(15, 21), t: rnd(0, 6), life: 0, max: 120 }); kick(); }, i * 900); };
  var gather = function (n) { var r = go.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; for (var i = 0; i < (reduce ? 4 : n); i++) { var a = rnd(0, 6.283), q = r.width * rnd(.9, 1.4); P.push({ k: 'in', x: x + Math.cos(a) * q, y: y + Math.sin(a) * q, tx: x, ty: y, s: rnd(5, 11), life: -rnd(0, 60), max: 170 }); } kick(); };
  var kick = function () { if (!running) { running = true; last = performance.now(); requestAnimationFrame(loop); } };
  var loop = function (now) {
    var dt = Math.max(0, Math.min(3, (now - last) / 16.667)), i, p; // the first frame can be stamped before kick()
    last = now; ctx.clearRect(0, 0, W, H);
    if (raining) for (i = Math.ceil((reduce ? .4 : 1.6) * W / 700 * dt); i-- > 0;) P.push({ k: 'drop', x: rnd(0, W + 60), y: -20, v: rnd(9, 15), s: rnd(8, 18), life: 0 });
    for (i = P.length - 1; i >= 0; i--) {
      p = P[i]; p.life += dt;
      if (p.k === 'drop') {
        p.y += p.v * dt; p.x -= p.v * .12 * dt; ctx.globalAlpha = .1 + p.v / 70; ctx.strokeStyle = '#c4d6f2'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + p.s * .12, p.y - p.s); ctx.stroke(); if (p.y > H + 20) P.splice(i, 1);
      } else if (p.k === 'lantern') {
        p.y -= p.v * dt; p.t += .012 * dt; p.x = p.x0 + Math.sin(p.t) * 26; var up = Math.max(0, Math.min(1, 1 - p.y / p.h0)), s = p.s * (1 - up * .45), a = Math.min(1, (p.y + 150) / 260); if (a <= 0) { P.splice(i, 1); continue; }
        ctx.globalAlpha = a * .5; ctx.drawImage(dot, p.x - 170 * s, p.y - 170 * s, 340 * s, 340 * s); ctx.globalAlpha = a;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.sin(p.t * 1.3) * .05); ctx.drawImage(p.im, -65 * s, -85 * s, 130 * s, 170 * s); ctx.restore();
      } else if (p.life >= p.max) { P.splice(i, 1); continue;
      } else if (p.life < 0) { continue; // waiting for its turn
      } else if (p.k === 'meteor') {
        p.x += p.vx * dt; p.y += p.vy * dt; var mv = Math.sqrt(p.vx * p.vx + p.vy * p.vy), tx = p.x - p.vx / mv * p.s, ty = p.y - p.vy / mv * p.s, mg = ctx.createLinearGradient(p.x, p.y, tx, ty); mg.addColorStop(0, '#ffffff'); mg.addColorStop(.2, '#cfe0ffaa'); mg.addColorStop(1, '#cfe0ff00');
        ctx.globalAlpha = Math.sin(p.life / p.max * Math.PI); ctx.strokeStyle = mg; ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(tx, ty); ctx.stroke(); ctx.drawImage(dot, p.x - 9, p.y - 9, 18, 18);
      } else if (p.k === 'glint') {
        ctx.globalAlpha = Math.sin(p.life / p.max * Math.PI) * (.55 + .45 * Math.sin(p.life / 9 + p.t)); ctx.fillStyle = '#fff6dc'; ctx.beginPath(); for (var e = 0; e < 8; e++) { var ea = e * Math.PI / 4, er = e % 2 ? p.s * .16 : p.s; ctx.lineTo(p.x + Math.cos(ea) * er, p.y + Math.sin(ea) * er); } ctx.fill();
      } else if (p.k === 'puff') {
        p.t += .04 * dt; p.y -= p.v * dt; p.x += Math.sin(p.t) * .35 * dt; p.s += .07 * dt; ctx.globalAlpha = Math.sin(p.life / p.max * Math.PI) * .22; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, 7); ctx.fill();
      } else if (p.k === 'txt') {
        p.t += .05 * dt; p.y -= p.v * dt; ctx.globalAlpha = Math.sin(p.life / p.max * Math.PI) * .9; ctx.fillStyle = '#ffd9b8'; ctx.font = '700 ' + p.s + 'px system-ui, "PingFang SC", "Microsoft YaHei", sans-serif'; ctx.textAlign = 'center'; ctx.fillText(p.w, p.x + Math.sin(p.t) * 5, p.y);
      } else if (p.k === 'in') {
        var gk = 1 - Math.pow(.982, dt); p.x += (p.tx - p.x) * gk; p.y += (p.ty - p.y) * gk; ctx.globalAlpha = Math.sin(p.life / p.max * Math.PI) * .8; ctx.drawImage(dot, p.x - p.s, p.y - p.s, p.s * 2, p.s * 2);
      } else {
        p.t += .03 * dt; p.y -= p.v * dt; p.x += (p.vx + Math.sin(p.t) * .3) * dt; var f = p.life / p.max; ctx.globalAlpha = Math.min(1, f * 6) * (1 - f) * .9;
        if (p.k === 'heart') { ctx.fillStyle = '#ffb0a0'; heart(p.x, p.y, p.s * .7); } else ctx.drawImage(dot, p.x - p.s, p.y - p.s, p.s * 2, p.s * 2);
      }
    }
    ctx.globalAlpha = 1;
    if (P.length || raining) requestAnimationFrame(loop); else { running = false; ctx.clearRect(0, 0, W, H); }
  };

  /* ------------------------------------------------------------------ sound: all of it quiet */
  var sfx = (function () {
    var AC = null, out = null, noise = null, on = store.get('com-sound', true), wet = null;
    var ok = function () { return on && AC; };
    var tone = function (t, f, peak, a, dec) { var o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + dec); o.connect(g); g.connect(out); o.start(t); o.stop(t + a + dec + .1); };
    var hiss = function (f) { var s = AC.createBufferSource(), l = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = noise; s.loop = true; l.type = 'lowpass'; l.frequency.value = f; g.gain.value = .0001; s.connect(l); l.connect(g); g.connect(out); s.start(); return { s: s, l: l, g: g }; };
    var api = {
      get on() { return on; },
      init: function () {
        if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
        var C = window.AudioContext || window.webkitAudioContext; if (!C) return; AC = new C(); out = AC.createGain(); out.gain.value = .5; out.connect(AC.destination);
        noise = AC.createBuffer(1, AC.sampleRate * 3, AC.sampleRate); var d = noise.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      },
      away: function (v) { if (AC) { if (v) AC.suspend(); else AC.resume(); } },
      set: function (v) { on = v; store.set('com-sound', v); api.rain(raining); },
      chord: function () { if (!ok()) return; var t = AC.currentTime + .02; pick([[261.6, 329.6, 392, 493.9], [220, 277.2, 329.6, 415.3], [174.6, 261.6, 329.6, 440]]).forEach(function (f, i) { tone(t + i * .16, f, .07, .5, 3.4); }); },
      chime: function () { if (!ok()) return; var t = AC.currentTime; [1046.5, 1318.5, 1568, 1975.5, 2093, 2637].forEach(function (f, i) { tone(t + i * .28 + Math.random() * .1, f, .035, .01, 1.8); }); },
      purr: function () { if (!ok()) return; var t = AC.currentTime, h = hiss(220), o = AC.createOscillator(), d = AC.createGain(); o.type = 'sine'; o.frequency.value = 24; d.gain.value = .11; o.connect(d); d.connect(h.g.gain); h.g.gain.setValueAtTime(.0001, t); for (var i = 0; i < 4; i++) { h.g.gain.linearRampToValueAtTime(.2, t + i * 1.3 + .6); h.g.gain.linearRampToValueAtTime(.05, t + i * 1.3 + 1.3); } h.g.gain.linearRampToValueAtTime(.0001, t + 5.4); o.start(t); d.gain.setTargetAtTime(0, t + 5, .15); o.stop(t + 5.6); h.s.stop(t + 5.6); },
      beat: function () { if (!ok()) return; var t = AC.currentTime + .05; for (var i = 0; i < 4; i++) { tone(t + i * 1.05, 58, .34, .02, .22); tone(t + i * 1.05 + .24, 50, .24, .02, .24); } },
      breath: function (sec, up) { if (!ok()) return; var h = hiss(up ? 380 : 900), t = AC.currentTime; h.l.frequency.linearRampToValueAtTime(up ? 1000 : 300, t + sec); h.g.gain.exponentialRampToValueAtTime(.045, t + sec * .45); h.g.gain.exponentialRampToValueAtTime(.0001, t + sec); h.s.stop(t + sec + .1); },
      rain: function (play) { if (wet) { wet.g.gain.setTargetAtTime(.0001, AC.currentTime, .4); wet.s.stop(AC.currentTime + 2); wet = null; } if (play && ok()) { wet = hiss(1500); wet.g.gain.setTargetAtTime(.05, AC.currentTime, 1.2); } }
    };
    return api;
  })();

  /* ------------------------------------------------------------------ what it says */
  var SAY = [
    { r: /病|疼|痛|发烧|感冒|sick|ill\b|pain|hurt|fever/i, en: ['Being ill is work enough. Do nothing else today.', 'Drink something warm and lie down.', 'Your body is busy. Let it get on with it.', 'Ask someone to bring you soup.'], zh: ['生病已经够累了，今天别的都不用做。', '喝点热的，躺下吧。', '身体在忙着修自己，让它慢慢来。', '请人帮你带份粥吧。'] },
    { r: /孤单|孤独|一个人|没人|lonely|alone/i, en: ['You are not bothering anyone. Send that message.', 'I am here. Stay as long as you like.', 'Somebody would be glad to hear from you tonight.', 'Leave a light on and some music playing.'], zh: ['找人说说话吧，不会打扰到谁的。', '我在这儿呢，想待多久都行。', '今晚会有人很高兴收到你的消息。', '留一盏灯，放点音乐。'] },
    { r: /考试|挂科|没考|面试|失败|被裁|工作|offer|exam|fail|interview|job/i, en: ['One bad day is not your whole record.', 'It did not work this time. That is all it says.', 'They saw you for half an hour. They missed a lot.', 'Tonight, dinner. Tomorrow, the next one.'], zh: ['一次没成，说明不了你这个人。', '这次不行就这次不行，先吃点好的。', '他们只见了你半小时，漏看了很多。', '今晚先吃饭，下一个明天再投。'] },
    { r: /没钱|穷|花钱|房租|broke\b|money|rent/i, en: ['Money comes back. Make a cheap, nice dinner tonight.', 'Write the number down. It is smaller on paper.', 'Plenty of good evenings cost nothing.'], zh: ['钱会慢慢回来的，今晚先做顿便宜又好吃的。', '把数字写在纸上，看着会小一点。', '好多开心的晚上，其实没花什么钱。'] },
    { r: /论文|审稿|拒稿|投稿|导师|paper|review|reject|supervisor/i, en: ['They turned down a draft. You are still here.', 'Maybe the reviewer slept badly. Fix it up and send it again.', 'Good papers get turned down all the time.', 'Read the comments tomorrow. Tonight they can wait.', 'Reviewer 2 has never been hugged.'], zh: ['被拒的是这一稿，不是你。', '审稿人昨晚可能也没睡好。改一改，再投。', '好论文也常常被拒。', '意见明天再看，今晚先放着。', '二号审稿人可能从来没被抱过。'] },
    { r: /累|困|睡|失眠|加班|tired|exhaust|sleep|overtime/i, en: ['Food first, then sleep. Everything else can queue.', 'You are allowed to stop before you are done.', 'Put the phone in another room tonight.', 'Even if you only lie there, it counts as rest.'], zh: ['先吃饭，再睡觉，别的都往后排。', '事情没做完，也可以先停下来。', '今晚把手机放到别的房间吧。', '睡不着就躺着，躺着也是休息。'] },
    { r: /实验|bug|代码|挂了|坏了|experiment|code|broke/i, en: ['The machine is being difficult. That is not on you.', 'Shut the lid and take a walk. It will still be there.', 'Now you know one more way it does not work.', 'It will probably make sense in the shower.'], zh: ['是机器不听话，不怪你。', '关上电脑出去走一圈，回来它还在那儿。', '至少知道了这条路走不通。', '洗个澡，说不定就想明白了。'] },
    { r: /想家|家里|爸|妈|home|mum|dad|family/i, en: ['Give them a ring. They are probably thinking of you too.', 'Cook the thing they always cook.', 'They would like a photo of your dinner.'], zh: ['打个电话回去吧，他们多半也在想你。', '做一道家里常做的菜吧。', '拍张晚饭发给他们，他们爱看。'] },
    { r: /分手|失恋|前任|break ?up|broke up|my ex/i, en: ['You do not have to be over it by any date.', 'Put the photos away. You need not delete them today.', 'You loved someone properly. That is a good thing to know how to do.'], zh: ['没有规定哪天之前必须放下。', '照片先收起来，不用今天就删。', '你认真喜欢过一个人，这很难得。'] },
    { r: /吵|生气|委屈|误会|朋友|fight|argu|angry|unfair|friend/i, en: ['Nobody has to win tonight. Sleep on it.', 'It hurts because you care. That is all right.', 'Write the message. Send it tomorrow.', 'You are allowed to be cross for a while.'], zh: ['今晚不用分出对错，先睡一觉。', '会难受，是因为你在乎，这没什么不好。', '想说的话先写下来，明天再发。', '你可以先气一会儿。'] },
    { r: /焦虑|紧张|压力|害怕|担心|anxi|nervous|stress|worr|scared|afraid/i, en: ['Only the next ten minutes. Leave the rest alone.', 'Name five things you can see from here.', 'Most of it will not happen.'], zh: ['先管接下来的十分钟，别的放一放。', '数一数，你现在能看见的五样东西。', '你担心的事，大部分不会发生。'] },
    { r: /猫|狗|宠物|去世|走了|cat|dog|pet|died|passed away/i, en: ['You miss them this much because you loved them this much.', 'Tell me about them. Or tell someone who knew them.', 'They had you. That was a lot.'], zh: ['有多想念，就有多爱过。', '跟认识他们的人，说说他们的事吧。', '有过你陪着，他们很幸福。'] },
    { r: null, en: ['That is enough for today. The rest can wait.', 'It is fine to be sad for a while. No hurry.', 'You have been holding on for a long time. Have a rest.', 'No need to explain. Come here.', 'You do not have to be fine by tomorrow.', 'You got through today. That counts.', 'Cry if you want to. I am waterproof.', 'Nothing needs deciding tonight.', 'You are doing better than it feels.', 'Some days are only for getting through.', 'The people who love you still do.', 'It is all right to say no to something tomorrow.'], zh: ['今天就到这儿吧，剩下的明天再说。', '难过一会儿没关系，不用急着好起来。', '你已经撑了很久了，歇一下。', '不用解释，先抱一下。', '明天也不一定要好起来。', '今天你也过来了，这就算数。', '想哭就哭，我是水母，不怕湿。', '今晚什么都不用决定。', '你做得比你以为的好。', '有些日子，过完就行。', '爱你的人，还是一样爱你。', '明天可以推掉一件事，没关系的。'] }
  ];
  // what it says with a cup, a kitten or a falling star, and one small thing to do
  var SOFT = {
    stars: { en: ['Make a wish. I will not ask.', 'That one was yours.', 'They fall all year. Nobody looks up.', 'Same sky over everyone you miss.'], zh: ['许个愿吧，我不问。', '刚才那颗是你的。', '其实每天都有流星，只是没人抬头。', '你想念的人，头顶也是这片天。'] },
    tea: { en: ['Careful, it is hot. Take your time.', 'Hold it in both hands for a while.', 'Two sugars. It is that sort of day.', 'Nothing to do until the cup is empty.'], zh: ['小心烫，慢慢喝。', '先用两只手捧一会儿。', '今天可以多放点糖。', '喝完这杯之前，什么都不用做。'] },
    cat: { en: ['It has decided to stay with you.', 'It cannot read emails either.', 'You may not move now. Those are the rules.', 'It likes you. It does not like many people.'], zh: ['它决定陪着你了。', '它也看不懂那些邮件。', '它睡着了，你现在不能动，这是规矩。', '它挺喜欢你的，它一般不喜欢人。'] }
  };
  var TIPS = { en: ['Have some water.', 'Open the window for a minute.', 'Let your shoulders drop.', 'Phone face down, ten minutes.', 'A hot shower helps.', 'Eat something warm.', 'Put on the soft jumper.', 'Play the song you always play.', 'Step outside and look up.', 'Early night?'], zh: ['喝口水吧。', '开一会儿窗。', '肩膀放松一下。', '手机扣过去，十分钟就好。', '去洗个热水澡。', '吃点热乎的。', '换上最软的那件衣服。', '放那首你常听的歌。', '出门抬头看看天。', '今晚早点睡？'] };
  var line = function (why, soft) { var s = soft ? SOFT[soft] : SAY.filter(function (q) { return q.r && why && q.r.test(why); })[0] || SAY[SAY.length - 1]; var l = s[zh() ? 'zh' : 'en'], x = pick(l); while (l.length > 1 && x === lastSaid) x = pick(l); return (lastSaid = x); }, lastSaid = '';
  var box = $('.cel-shout'), boxT = 0;
  var place = function () { var r = go.getBoundingClientRect(), h = $('.nav').offsetHeight, ok = r.top > h + 150 && r.top < innerHeight; box.style.top = ok ? h + 'px' : ''; box.style.bottom = ok ? innerHeight - r.top + 14 + 'px' : ''; box.classList.toggle('mid', !ok); root.classList.add('cel-saying'); };
  var hush = function () { clearTimeout(boxT); if (!box.innerHTML) return; root.classList.remove('cel-saying'); box.classList.add('out'); boxT = setTimeout(function () { box.innerHTML = ''; box.classList.remove('out'); }, 900); };
  document.addEventListener('pointerdown', function (e) { if (!e.target.closest('.com-go')) hush(); });
  var say = function (text, why, tip) {
    place();
    clearTimeout(boxT); box.classList.remove('out'); box.innerHTML = '<div class="s-wrap com-say">' + (why ? '<i>' + esc(why) + '</i>' : '') + '<b>' + esc(text).replace(/([，。、])(?!$)/g, '$1<wbr>') + '</b>' + (tip === false ? '' : '<small>' + esc(pick(TIPS[zh() ? 'zh' : 'en'])) + '</small>') + '</div>';
    boxT = setTimeout(hush, 5600);
  };
  var toastEl = $('.cel-toast'), toastT = 0;
  var toast = function (m) { toastEl.textContent = m; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('on'); }, 3200); };

  /* ------------------------------------------------------------------ diary, kept in this browser only */
  var log = store.get('com-log', []), list = $('#com-list'), clearBtn = $('#com-clear');
  // "Today 14:05", "Yesterday 09:30", then the date
  var fmt = function (t) {
    var d = new Date(t), n = new Date(), p = function (x) { return (x < 10 ? '0' : '') + x; }, day = function (x) { return new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(); }, ago = Math.round((day(n) - day(d)) / 864e5), hm = ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
    if (ago === 0) return T('Today', '今天') + hm; if (ago === 1) return T('Yesterday', '昨天') + hm;
    return (d.getFullYear() === n.getFullYear() ? '' : d.getFullYear() + '.') + p(d.getMonth() + 1) + '.' + p(d.getDate()) + hm;
  };
  var render = function (fresh) {
    $('#com-n').textContent = store.get('com-total', 0); $('#com-past').textContent = store.get('com-past', 0); clearBtn.hidden = !log.length;
    list.innerHTML = log.length ? log.slice(0, 12).map(function (e, i) {
      return '<li class="' + (fresh && !i ? 'new ' : '') + (e.ok ? 'past' : '') + '"><time>' + fmt(e.t) + '</time><span class="why">' + esc(e.r || T('No reason needed', '没写原因')) + '</span>' +
        (e.ok ? '<a class="com-ok" href="celebrate" data-i="' + i + '">' + T('Celebrate it', '去庆祝') + '</a>' : '<button type="button" class="com-ok" data-i="' + i + '">' + T('It passed', '过去了') + '</button>') + '</li>';
    }).join('') : '<li class="empty">' + T('Nothing here. Good.', '这里还是空的，挺好。') + '</li>';
  };
  var record = function (why) { log.unshift({ t: Date.now(), r: why }); log = log.slice(0, 200); store.set('com-log', log); store.set('com-total', store.get('com-total', 0) + 1); render(true); };
  list.addEventListener('click', function (e) {
    var b = e.target.closest('.com-ok'); if (!b) return; var q = log[+b.getAttribute('data-i')];
    if (b.tagName === 'A') { store.set('cel-last', (T('Got through it', '熬过来了') + (q.r ? T(': ', '：') + q.r : '')).slice(0, 40)); return; }
    q.ok = 1; store.set('com-log', log); store.set('com-past', store.get('com-past', 0) + 1); render(); sfx.init(); sfx.chord(); toast(T('Glad to hear it. That one deserves a celebration.', '太好了。这件事值得庆祝一下。'));
  });
  clearBtn.addEventListener('click', function () { if (!confirm(T('Clear everything here?', '确定清空这些记录吗？'))) return; log = []; store.set('com-log', log); store.set('com-total', 0); store.set('com-past', 0); render(); });

  /* ------------------------------------------------------------------ the four ways */
  var input = $('#com-why'), go = $('#com-go'), word = $('#com-word'), hint = $('#com-hint'), modeBtns = document.querySelectorAll('.cel-modes button');
  var MODES = { hug: ['Give me a hug', '抱抱我', 'tap, or hold for as long as you like', '点一下，或者按住，想抱多久都行'], lantern: ['Let it float away', '放一盏天灯', 'your words go up with it', '写下的话会跟着飘走'], breathe: ['Breathe with me', '跟我呼吸', 'four slow breaths, about a minute', '慢慢呼吸四次，大约一分钟'], rain: ['Listen to the rain', '听一会儿雨', 'tap again to stop it', '再点一下就停'],
    stars: ['Watch for falling stars', '看一会儿流星', 'tap and make a wish', '点一下，许个愿'], tea: ['Have some hot tea', '喝杯热茶', 'tap for a sip', '点一下，喝一口'], cat: ['Stroke the kitten', '摸摸小猫', 'tap, and it purrs', '点一下，它会打呼噜'] };
  var mode = store.get('com-mode', 'hug'); if (!MODES[mode]) mode = 'hug';
  var brN = 0, br = null, hugT = 0, downAt = 0, holdT = 0;
  var label = function () { if (br) return; var m = MODES[mode]; word.textContent = mode === 'rain' && raining ? T('Stop the rain', '让雨停下') : T(m[0], m[1]); hint.textContent = T(m[2], m[3]); go.setAttribute('aria-label', word.textContent); };
  // in lantern mode it holds one, with your words already on it
  var held = document.createElement('span'); held.className = 'com-held'; held.setAttribute('aria-hidden', 'true'); go.appendChild(held);
  var PROP = {
    tea: '<svg viewBox="0 0 130 170"><path d="M100 84c30-4 30 44-6 42" fill="none" stroke="#d8553f" stroke-width="10"/><path d="M22 66h84l-6 72q-2 14-16 14H44q-14 0-16-14z" fill="#e4654c"/><path d="M22 66h84l-1 12H23z" fill="#c94f39"/><ellipse cx="64" cy="66" rx="42" ry="9" fill="#8a4a24"/><ellipse cx="60" cy="64" rx="26" ry="4" fill="#b8703c"/><path d="M64 124c-26-16-14-32 0-20 14-12 26 4 0 20z" fill="#fff1dc"/></svg>',
    cat: '<svg viewBox="0 0 130 170"><path d="M104 134c26 4 26-34 10-36" fill="none" stroke="#a9a3b4" stroke-width="11" stroke-linecap="round" class="tail"/><ellipse cx="65" cy="124" rx="42" ry="34" fill="#c9c4d2"/><ellipse cx="65" cy="134" rx="24" ry="22" fill="#f4f0f8"/><path d="M28 62l4-34 24 16zM102 62l-4-34-24 16z" fill="#c9c4d2"/><path d="M34 52l2-14 12 9zM96 52l-2-14-12 9z" fill="#ffb0b8"/><ellipse cx="65" cy="70" rx="39" ry="32" fill="#c9c4d2"/><path d="M58 40l3 14M65 38v16M72 40l-3 14" stroke="#a9a3b4" stroke-width="4" stroke-linecap="round"/><g class="open" fill="#2b2530"><ellipse cx="50" cy="70" rx="5" ry="7"/><ellipse cx="80" cy="70" rx="5" ry="7"/><circle cx="52" cy="67" r="1.8" fill="#fff"/><circle cx="82" cy="67" r="1.8" fill="#fff"/></g><g class="shut" fill="none" stroke="#2b2530" stroke-width="3" stroke-linecap="round"><path d="M44 71q6 6 12 0M74 71q6 6 12 0"/></g><path d="M61 80h8l-4 5z" fill="#ff8a94"/><path d="M65 85q-5 7-10 2M65 85q5 7 10 2" fill="none" stroke="#2b2530" stroke-width="2.4" stroke-linecap="round"/><path d="M34 78l-16-3M34 84l-16 3M96 78l16-3M96 84l16 3" stroke="#8d8799" stroke-width="2" stroke-linecap="round"/><ellipse cx="48" cy="154" rx="12" ry="8" fill="#f4f0f8"/><ellipse cx="82" cy="154" rx="12" ry="8" fill="#f4f0f8"/></svg>'
  };
  var hold = function () { var on = mode === 'lantern'; go.classList.toggle('holds', on || !!PROP[mode]); if (PROP[mode]) held.innerHTML = PROP[mode]; if (on && !go.classList.contains('gone')) { held.innerHTML = ''; held.appendChild(paper(input.value.trim() || T('Off you go', '走吧'))); } };
  var paint = function () { hold(); each(modeBtns, function (b) { b.setAttribute('aria-checked', b.dataset.mode === mode ? 'true' : 'false'); }); label(); };
  var hugOn = function () { cv.style.zIndex = cv.style.opacity = ''; clearTimeout(hugT); go.classList.add('hug'); warm(26, true); sfx.beat(); if (navigator.vibrate) try { navigator.vibrate([30, 210, 24]); } catch (e) {} };
  var hugOff = function (ms, why, quiet) { hugT = setTimeout(function () { go.classList.remove('hug'); }, ms); sfx.chord(); say(line(why), why); if (!quiet) record(why); };
  var stopBreath = function (done) { if (!br) return; clearTimeout(br); br = null; clearInterval(brN); root.classList.remove('com-calm'); go.classList.remove('guided'); go.style.removeProperty('--b'); label(); if (done) { var why = input.value.trim(); sfx.chord(); warm(20); say(T('Well done. Take it slowly from here.', '做得很好，接下来慢慢来。'), '', false); record(why); } };
  var breathe = function () {
    var n = 0, steps = [[4, 1.16, 'Breathe in', '吸气'], [4, 1.16, 'Hold', '停一下'], [6, .9, 'Breathe out', '呼气']];
    go.classList.add('guided'); root.classList.add('com-calm'); hush();
    var next = function () {
      if (n >= 12) { stopBreath(true); return; }
      var s = steps[n % 3]; go.style.setProperty('--bt', s[0] + 's'); go.style.setProperty('--b', s[1]); word.textContent = T(s[2], s[3]); var left = s[0], round = Math.floor(n / 3) + 1, tell = function () { hint.textContent = left + ' · ' + T('breath ' + round + ' of 4', '第 ' + round + ' 次，共 4 次'); }; tell(); clearInterval(brN); brN = setInterval(function () { if (--left > 0) tell(); }, 1000); if (n % 3 !== 1) sfx.breath(s[0], n % 3 === 0); if (n % 3 === 0) gather(34); else if (n % 3 === 2) warm(30);
      n++; br = setTimeout(next, s[0] * 1000);
    };
    br = 1; next();
  };
  var act = function () {
    var why = input.value.trim(); sfx.init();
    if (mode === 'breathe') { if (br) stopBreath(); else breathe(); return; }
    if (mode === 'rain') { raining = !raining; cv.style.opacity = ''; go.classList.toggle('wet', raining); sfx.rain(raining); if (raining) kick(); label(); return; }
    if (SOFT[mode]) {
      cv.style.zIndex = cv.style.opacity = ''; say(line(why, mode), why); record(why);
      if (mode === 'stars') { sfx.chime(); shower(); }
      if (mode === 'tea') { sfx.chord(); steam(); }
      if (mode === 'cat') { sfx.purr(); go.classList.add('pet'); clearTimeout(hugT); hugT = setTimeout(function () { go.classList.remove('pet'); }, 5200); purrs(); warm(12, true); }
      return;
    }
    // lantern
    if (go.classList.contains('gone')) return; // still picking up the next one
    var r = held.getBoundingClientRect(); sfx.chord(); cv.style.zIndex = cv.style.opacity = ''; lantern('', { im: held.firstChild, x: r.left + r.width / 2, y: r.top + r.height / 2, s: r.width / 130 }); for (var i = 0; i < (reduce ? 2 : 9); i++) lantern('');
    go.classList.add('gone'); root.classList.add('com-calm'); hush(); warm(14); setTimeout(function () { root.classList.toggle('com-calm', !!br); go.classList.remove('gone'); hold(); cv.style.zIndex = 0; cv.style.opacity = .4; }, 5200); // the rest of them drift on behind the page
    record(why); input.value = ''; store.set('com-last', ''); toast(T('Up it goes. You can put it down now.', '飘走了，你可以先放下了。'));
  };
  var down = function () { if (downAt) return; downAt = performance.now(); if (mode === 'hug') { sfx.init(); hugOn(); hush(); word.textContent = T('Got you', '抱着呢'); holdT = setInterval(function () { warm(8, true); if ((performance.now() - downAt) % 4200 < 700) sfx.beat(); }, 700); } };
  var up = function (ok) { if (!downAt) return; clearInterval(holdT); downAt = 0; label(); if (mode === 'hug') { if (ok) hugOff(2600, input.value.trim()); else go.classList.remove('hug'); } else if (ok) act(); };
  go.addEventListener('pointerdown', function (e) { if (e.button > 0) return; e.preventDefault(); try { go.setPointerCapture(e.pointerId); } catch (x) {} down(); });
  go.addEventListener('pointerup', function () { up(true); }); go.addEventListener('pointercancel', function () { up(false); });
  go.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  go.addEventListener('keydown', function (e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) down(); } });
  go.addEventListener('keyup', function (e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); up(true); } });
  go.addEventListener('blur', function () { up(false); });
  go.addEventListener('click', function (e) { if (e.detail === 0 && !downAt) { if (mode === 'hug') { sfx.init(); hugOn(); hugOff(2600, input.value.trim()); } else act(); } }); // screen readers
  each(modeBtns, function (b) { b.addEventListener('click', function () { stopBreath(); mode = b.dataset.mode; store.set('com-mode', mode); paint(); if (innerWidth <= 600) b.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest', inline: 'center' }); }); });

  /* ------------------------------------------------------------------ the rest of the controls */
  input.value = store.get('com-last', '');
  input.addEventListener('input', function () { store.set('com-last', input.value); hold(); });
  input.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); input.blur(); if (mode === 'hug') { sfx.init(); hugOn(); hugOff(2600, input.value.trim()); } else act(); } });
  var IDEAS = [['Paper rejected', '论文被拒了'], ['So tired', '好累'], ['Experiment broke again', '实验又挂了'], ['Missing home', '想家了'], ['Had an argument', '和人吵架了'], ['Just sad', '就是难过'], ["Can't sleep", '睡不着'], ['Interview went badly', '面试没过'], ['Feeling anxious', '有点焦虑'], ['Caught a cold', '感冒了'], ['Feeling alone', '一个人有点孤单'], ['Broke up', '分手了'], ['Too much overtime', '又加班了'], ['Failed the exam', '考试没过'], ['Out of money', '没钱了']];
  // ideas under the box: phones slide through all of them, wider screens show a few and can ask for others
  var chips = $('.cel-chips'), chipAt = 0;
  var fillChips = function () {
    var all = innerWidth <= 600, n = all ? IDEAS.length : 6, h = '';
    for (var i = 0; i < n; i++) { var c = IDEAS[(chipAt + i) % IDEAS.length]; h += '<button type="button" data-en="' + esc(c[0]) + '" data-zh="' + esc(c[1]) + '"><span lang="en">' + esc(c[0]) + '</span><span lang="zh">' + esc(c[1]) + '</span></button>'; }
    chips.innerHTML = h + (all ? '' : '<button type="button" class="cel-more" aria-label="' + T('Other ideas', '换一批') + '" title="' + T('Other ideas', '换一批') + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 6.3M20 4v7h-7"/></svg></button>');
  };
  fillChips();
  chips.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; if (b.classList.contains('cel-more')) { chipAt = (chipAt + 6) % IDEAS.length; fillChips(); return; } input.value = b.getAttribute(zh() ? 'data-zh' : 'data-en'); store.set('com-last', input.value); hold(); });
  var soundBtn = $('#com-sound'), paintSound = function () { soundBtn.setAttribute('aria-pressed', sfx.on ? 'true' : 'false'); };
  soundBtn.addEventListener('click', function () { sfx.init(); sfx.set(!sfx.on); paintSound(); }); paintSound();
  $('#com-share').addEventListener('click', function () {
    var url = location.origin + location.pathname + '?hug=1', text = T('A hug for you.', '给你一个抱抱。');
    if (navigator.share) { navigator.share({ title: text, text: text, url: url }).catch(function () {}); return; }
    (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { toast(T('Link copied. Send them a hug.', '链接已复制，把抱抱发过去吧。')); }, function () { prompt(T('Copy this link', '复制这个链接'), url); });
  });
  var sync = function () { input.placeholder = input.getAttribute(zh() ? 'data-ph-zh' : 'data-ph-en'); label(); hold(); render(); };
  new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['data-lang'] });
  paint(); sync();
  document.addEventListener('visibilitychange', function () { sfx.away(document.hidden); }); // no rain from a tab nobody is looking at
  if (/[?&]hug=1/.test(location.search)) setTimeout(function () { hugOn(); hugT = setTimeout(function () { go.classList.remove('hug'); }, 4000); say(T('A friend sent you a hug.', '有个朋友给你送来一个抱抱。'), '', false); }, 800);
})();
