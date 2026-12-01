/* CODE QUEST — Efeitos sonoros sintetizados (Web Audio), sem arquivos externos. */
(function (root) {
  'use strict';
  var CQ = (root.CQ = root.CQ || {});
  var ctx = null;
  var enabled = true;

  function ac() {
    if (!ctx) {
      var C = root.AudioContext || root.webkitAudioContext;
      if (!C) return null;
      try { ctx = new C(); } catch (e) { return null; }
    }
    if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} }
    return ctx;
  }

  function tone(freq, dur, opts) {
    if (!enabled) return;
    var c = ac();
    if (!c) return;
    opts = opts || {};
    var t0 = c.currentTime + (opts.delay || 0);
    var o = c.createOscillator();
    var g = c.createGain();
    o.type = opts.type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (opts.to) o.frequency.exponentialRampToValueAtTime(opts.to, t0 + dur);
    var vol = (opts.vol || 0.12);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }

  var Sfx = {
    setEnabled: function (v) { enabled = !!v; },
    unlock: function () { ac(); },
    pick: function () { tone(520, 0.08, { type: 'triangle', vol: 0.08 }); },
    drop: function () { tone(380, 0.1, { type: 'triangle', vol: 0.1, to: 300 }); },
    remove: function () { tone(300, 0.14, { type: 'sawtooth', vol: 0.05, to: 160 }); },
    step: function () { tone(440, 0.07, { type: 'square', vol: 0.035 }); },
    turn: function () { tone(660, 0.09, { type: 'triangle', vol: 0.06, to: 820 }); },
    bump: function () { tone(140, 0.25, { type: 'sawtooth', vol: 0.09, to: 70 }); },
    click: function () { tone(700, 0.05, { type: 'sine', vol: 0.06 }); },
    win: function () {
      [523, 659, 784, 1046].forEach(function (f, i) { tone(f, 0.22, { type: 'triangle', vol: 0.1, delay: i * 0.11 }); });
    },
    star: function (i) { tone(880 + i * 220, 0.18, { type: 'sine', vol: 0.1 }); },
    fanfare: function () {
      [392, 523, 659, 784, 659, 784, 1046].forEach(function (f, i) { tone(f, 0.28, { type: 'triangle', vol: 0.11, delay: i * 0.14 }); });
    }
  };
  CQ.Sfx = Sfx;
})(typeof window !== 'undefined' ? window : globalThis);
