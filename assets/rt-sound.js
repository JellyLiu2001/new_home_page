/* Road to Skye — the car radio and a few road noises, all made with Web Audio (no sound files).
   Silent until the player turns it on. Each tape is a short tune written as scale steps. */
window.RTSound = (function () {
  'use strict';
  var KEY = 'road-to-skye-sound', ctx = null, master, music, fx, timer = null, step = 0, next = 0, tape = 0, on = false, eng = null, rainN = null, NB;
  try { on = localStorage.getItem(KEY) === '1'; } catch (e) {}
  var MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10], DOR = [0, 2, 3, 5, 7, 9, 10], MIX = [0, 2, 4, 5, 7, 9, 10], o = null;
  // ch: one chord per bar (scale step); lead: eighth notes, o is a rest
  var TAPES = [
    { en: 'M5, Windows Down', zh: '开着窗走 M5', bpm: 104, root: 55, sc: MAJ, ch: [0, 4, 5, 3], beat: 'rock', wave: 'square',
      lead: [4, o, 4, 5, 4, 2, o, 1, 2, o, o, 1, 2, 4, o, o, 5, o, 5, 6, 7, 5, o, 4, 5, 4, 2, o, 1, o, 0, o] },
    { en: 'Rain on the A82', zh: 'A82 公路的雨', bpm: 72, root: 50, sc: MIN, ch: [0, 5, 2, 6], beat: 'slow', wave: 'triangle',
      lead: [7, o, o, 6, o, o, 4, o, 5, o, o, 4, o, 2, o, o, 4, o, o, 2, o, o, 1, o, 0, o, 1, o, 2, o, o, o] },
    { en: 'Reel for a Blue Jazz', zh: '献给蓝色 Jazz 的里尔舞曲', bpm: 126, root: 57, sc: MIX, ch: [0, 0, 6, 0], beat: 'reel', wave: 'sawtooth',
      lead: [0, 2, 4, 2, 5, 4, 2, 4, 7, 4, 5, 4, 2, 4, 1, 2, 6, 4, 6, 8, 6, 5, 4, 5, 7, 5, 4, 2, 1, 2, 0, o] },
    { en: 'Services, 3 a.m.', zh: '凌晨三点的服务区', bpm: 84, root: 48, sc: DOR, ch: [0, 3, 0, 4], beat: 'lofi', wave: 'triangle',
      lead: [o, o, 4, o, 6, 5, 4, o, o, 2, o, 4, o, o, o, o, o, o, 7, o, 6, o, 4, 5, 4, o, 2, o, 0, o, o, o] },
    { en: 'Last Light, Glencoe', zh: '格伦科最后的光', bpm: 66, root: 52, sc: MAJ, ch: [0, 3, 5, 4], beat: 'none', wave: 'sine',
      lead: [2, o, 4, o, 7, o, o, o, 6, o, 4, o, 5, o, o, o, 4, o, 2, o, 5, o, 4, o, 1, o, 2, o, 0, o, o, o] },
    { en: 'Ferry Not Required', zh: '不用坐渡轮', bpm: 116, root: 53, sc: MAJ, ch: [0, 5, 3, 4], beat: 'rock', wave: 'triangle',
      lead: [0, 0, 4, o, 4, 5, o, 4, 2, 2, o, 1, 0, o, 2, o, 3, 3, 5, o, 5, 7, o, 5, 4, o, 2, o, 1, 2, 1, o] }
  ];
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function note(t, s, oct) { var n = t.sc.length; return hz(t.root + t.sc[((s % n) + n) % n] + 12 * (Math.floor(s / n) + oct)); }
  function boot() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    try { ctx = new AC(); } catch (e) { return false; }
    master = ctx.createGain(); master.gain.value = 0.55; var comp = ctx.createDynamicsCompressor(); master.connect(comp); comp.connect(ctx.destination);
    music = ctx.createGain(); music.gain.value = 0.5; var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3400; music.connect(lp); lp.connect(master); // the radio is a small speaker
    fx = ctx.createGain(); fx.gain.value = 0.8; fx.connect(master);
    NB = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); var d = NB.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return true;
  }
  function tone(f, t, len, type, vol, to, f2) { var a = ctx.createOscillator(), v = ctx.createGain(); a.type = type; a.frequency.setValueAtTime(f, t); if (f2) a.frequency.exponentialRampToValueAtTime(f2, t + len); v.gain.setValueAtTime(0.0001, t); v.gain.linearRampToValueAtTime(vol, t + Math.min(0.02, len / 4)); v.gain.exponentialRampToValueAtTime(0.0001, t + len); a.connect(v); v.connect(to); a.start(t); a.stop(t + len + 0.02); return a; }
  function noise(t, len, freq, q, vol, to, type) { var b = ctx.createBufferSource(), f = ctx.createBiquadFilter(), v = ctx.createGain(); b.buffer = NB; b.loop = true; f.type = type || 'bandpass'; f.frequency.value = freq; f.Q.value = q; v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(0.0001, t + len); b.connect(f); f.connect(v); v.connect(to); b.start(t, Math.random() * 0.5); b.stop(t + len + 0.02); }
  function play(t, i, at, d) {
    var bar = Math.floor(i / 8) % t.ch.length, c = t.ch[bar], k = i % 8, n = t.lead[i % t.lead.length], again = Math.floor(i / 32) % 4;
    if (k === 0) [0, 2, 4].forEach(function (s) { tone(note(t, c + s, 0), at, d * 7.6, 'triangle', 0.05, music); });
    if (t.beat === 'reel' ? k % 4 === 0 : k === 0 || k === 5 || (t.beat === 'rock' && k === 3)) tone(note(t, c, -1), at, d * 2, 'triangle', 0.22, music);
    if (n != null && again !== 3) tone(note(t, n, 1), at, d * (t.beat === 'reel' ? 0.9 : 1.7), t.wave, t.wave === 'square' ? 0.035 : t.wave === 'sawtooth' ? 0.045 : 0.1, music);
    if (again === 3 || t.beat === 'none' || t.beat === 'lofi') tone(note(t, c + [0, 2, 4, 7, 4, 2, 4, 2][k], 1), at, d * 1.4, 'sine', 0.045, music);
    if (t.beat === 'none') return;
    if (k === 0 || (k === 4 && t.beat !== 'slow') || (t.beat === 'lofi' && k === 3)) tone(120, at, 0.14, 'sine', 0.4, music, 44);
    if (t.beat === 'reel' ? k % 2 === 1 : (t.beat === 'slow' ? k === 4 : k === 2 || k === 6)) noise(at, 0.12, 1900, 0.7, t.beat === 'reel' ? 0.06 : 0.16, music);
    if (t.beat !== 'slow' || k % 2 === 0) noise(at, 0.04, 7500, 1, 0.05, music, 'highpass');
  }
  function tick() { if (!ctx || !on || document.hidden) return; var t = TAPES[tape], d = 30 / t.bpm; if (next < ctx.currentTime) next = ctx.currentTime + 0.06; while (next < ctx.currentTime + 0.25) { play(t, step, next, step % 2 && t.beat === 'lofi' ? d * 0.8 : d); next += t.beat === 'lofi' ? (step % 2 ? d * 0.8 : d * 1.2) : d; step++; } }
  function run() { if (!on || !boot()) return; if (!timer) timer = setInterval(tick, 90); }
  function set(v) { on = v; try { localStorage.setItem(KEY, v ? '1' : '0'); } catch (e) {} if (on) run(); else { clearInterval(timer); timer = null; drive(0, 0); } }
  function drive(speed, rain) { // engine hum and rain on the roof
    if (!ctx || !on) { if (eng) eng.v.gain.value = 0; if (rainN) rainN.gain.value = 0; return; }
    if (!eng) { var a = ctx.createOscillator(), f = ctx.createBiquadFilter(), v = ctx.createGain(); a.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 190; v.gain.value = 0; a.connect(f); f.connect(v); v.connect(fx); a.start(); eng = { a: a, v: v }; var b = ctx.createBufferSource(), h = ctx.createBiquadFilter(); b.buffer = NB; b.loop = true; h.type = 'highpass'; h.frequency.value = 1400; rainN = ctx.createGain(); rainN.gain.value = 0; b.connect(h); h.connect(rainN); rainN.connect(fx); b.start(); }
    eng.a.frequency.setTargetAtTime(48 + speed * 34, ctx.currentTime, 0.3); eng.v.gain.setTargetAtTime(speed ? 0.09 : 0, ctx.currentTime, 0.2); rainN.gain.setTargetAtTime(rain * 0.012, ctx.currentTime, 0.4);
  }
  var FX = {
    baa: function (t) { var a = tone(420, t, 0.5, 'sawtooth', 0.09, fx, 330), l = ctx.createOscillator(), v = ctx.createGain(); l.frequency.value = 26; v.gain.value = 45; l.connect(v); v.connect(a.frequency); l.start(t); l.stop(t + 0.5); },
    woof: function (t) { [0, 0.19].forEach(function (d) { tone(420, t + d, 0.11, 'square', 0.1, fx, 150); noise(t + d, 0.08, 700, 1, 0.16, fx); }); },
    thump: function (t) { tone(130, t, 0.22, 'sine', 0.6, fx, 40); noise(t, 0.12, 300, 0.8, 0.3, fx); },
    ding: function (t) { [76, 83, 88].forEach(function (m, i) { tone(hz(m), t + i * 0.08, 0.4, 'triangle', 0.13, fx); }); },
    pick: function (t) { [84, 88, 91].forEach(function (m, i) { tone(hz(m), t + i * 0.05, 0.22, 'sine', 0.12, fx); }); },
    click: function (t) { noise(t, 0.03, 3200, 2, 0.4, fx); noise(t + 0.09, 0.05, 2200, 2, 0.3, fx); },
    clear: function (t) { tone(hz(72), t, 0.12, 'triangle', 0.13, fx); tone(hz(79), t + 0.07, 0.16, 'triangle', 0.13, fx); },
    spanner: function (t) { for (var i = 0; i < 4; i++) noise(t + i * 0.09, 0.03, 4200, 6, 0.4, fx); },
    horn: function (t) { tone(392, t, 0.28, 'square', 0.05, fx); tone(494, t, 0.28, 'square', 0.05, fx); },
    fiddle: function (t) { [0, 2, 4, 7, 5, 4].forEach(function (s, i) { tone(note(TAPES[2], s, 1), t + i * 0.09, 0.12, 'sawtooth', 0.06, fx); }); }
  };
  function sfx(k) { if (!on || !ctx || !FX[k]) return; try { FX[k](ctx.currentTime + 0.01); } catch (e) {} }
  document.addEventListener('pointerdown', function () { if (on) run(); }, { passive: true });
  return { tapes: TAPES, isOn: function () { return on; }, toggle: function () { set(!on); return on; }, tape: function (i) { if (i !== tape) { tape = i; step = 0; } }, drive: drive, sfx: sfx, ok: !!(window.AudioContext || window.webkitAudioContext) };
})();
