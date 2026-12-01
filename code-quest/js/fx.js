/* CODE QUEST — Efeitos de partículas (confete e fogos) em canvas */
(function (root) {
  'use strict';
  var CQ = (root.CQ = root.CQ || {});
  var canvas, ctx, parts = [], timers = [], running = false, reduced = false, dpr = 1;
  var COLORS = ['#ffd23f', '#7ff9ff', '#ff6b8b', '#7dff9b', '#b57bff', '#ff9f43'];

  function setup() {
    canvas = document.getElementById('fx');
    if (!canvas) return false;
    ctx = canvas.getContext('2d');
    resize();
    root.addEventListener('resize', resize);
    return true;
  }
  function resize() {
    if (!canvas) return;
    dpr = Math.min(2, root.devicePixelRatio || 1);
    canvas.width = root.innerWidth * dpr;
    canvas.height = root.innerHeight * dpr;
  }

  function loop() {
    if (!parts.length) { running = false; ctx.clearRect(0, 0, canvas.width, canvas.height); return; }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i];
      p.vy += p.g; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life -= 1;
      if (p.life <= 0 || p.y > root.innerHeight + 40) { parts.splice(i, 1); continue; }
      ctx.save();
      ctx.globalAlpha = Math.min(1, p.life / 30);
      ctx.translate(p.x * dpr, p.y * dpr);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.c;
      if (p.shape === 0) ctx.fillRect(-p.s * dpr, -p.s * 0.5 * dpr, p.s * 2 * dpr, p.s * dpr);
      else { ctx.beginPath(); ctx.arc(0, 0, p.s * dpr * 0.8, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    }
    root.requestAnimationFrame(loop);
  }
  function start() { if (!running) { running = true; root.requestAnimationFrame(loop); } }

  var FX = {
    setReduced: function (v) { reduced = !!v; },
    burst: function (x, y, n) {
      if (reduced || (!canvas && !setup())) return;
      n = n || 70;
      for (var i = 0; i < n; i++) {
        var a = Math.random() * Math.PI * 2, sp = 3 + Math.random() * 7;
        parts.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 4, g: 0.22, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3,
          s: 3 + Math.random() * 4, c: COLORS[i % COLORS.length], life: 70 + Math.random() * 50, shape: i % 3 === 0 ? 1 : 0 });
      }
      start();
    },
    rain: function (n) {
      if (reduced || (!canvas && !setup())) return;
      for (var i = 0; i < (n || 120); i++) {
        parts.push({ x: Math.random() * root.innerWidth, y: -20 - Math.random() * 300, vx: (Math.random() - 0.5) * 2, vy: 2 + Math.random() * 3, g: 0.05,
          rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.2, s: 3 + Math.random() * 4, c: COLORS[i % COLORS.length], life: 260, shape: 0 });
      }
      start();
    },
    stop: function () {
      timers.forEach(clearInterval); timers = []; parts = [];
    },
    fireworks: function (ms) {
      if (reduced) return;
      var self = this, t = 0;
      var id = setInterval(function () {
        t += 450;
        self.burst(root.innerWidth * (0.15 + Math.random() * 0.7), root.innerHeight * (0.15 + Math.random() * 0.35), 60);
        if (t >= (ms || 4000)) clearInterval(id);
      }, 450);
      timers.push(id);
    }
  };
  CQ.FX = FX;
})(window);
