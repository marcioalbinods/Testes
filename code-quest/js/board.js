/* CODE QUEST — Renderização do mapa e animações do personagem */
(function (root) {
  'use strict';
  var CQ = (root.CQ = root.CQ || {});
  var Art = CQ.Art;
  var Engine = CQ.Engine;
  var NS = 'http://www.w3.org/2000/svg';
  var DIRS = ['N', 'E', 'S', 'W'];

  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

  function Board(container) {
    this.container = container;
    this.reduced = false;
    this.token = 0;
  }

  Board.prototype.setReduced = function (v) {
    this.reduced = !!v;
    if (this.svg) this.svg.classList.toggle('reduced', this.reduced);
  };

  Board.prototype.load = function (level, theme) {
    this.level = level;
    this.theme = theme;
    this.map = Engine.parseMap(level);
    var m = this.map;
    var W = m.w * 100, H = m.h * 100;
    var parts = [];
    parts.push(Art.defs());
    parts.push('<rect x="-14" y="-14" width="' + (W + 28) + '" height="' + (H + 34) + '" rx="30" fill="#0b1230" opacity=".55"/>');
    parts.push('<rect x="-10" y="-10" width="' + (W + 20) + '" height="' + (H + 20) + '" rx="26" class="board-frame frame-' + theme + '"/>');
    parts.push('<clipPath id="board-clip"><rect x="0" y="0" width="' + W + '" height="' + H + '" rx="18"/></clipPath>');
    var ground = [], tiles = [], decor = [];
    for (var y = 0; y < m.h; y++) {
      for (var x = 0; x < m.w; x++) {
        var c = m.cells[y][x];
        if (c === '~') ground.push(Art.waterCell(theme, x, y));
        else if (c === '=') ground.push(Art.bridgeCell(x, y));
        else if (c === 'X') ground.push(Art.laserCell(x, y));
        else ground.push(Art.groundCell(theme, x, y));
        if (c === '.' || c === 'S' || c === 'G' || c === 'D' || c === ':') tiles.push(Art.pathTile(theme, x, y, c));
        if (c === '#') decor.push(Art.decorFor(theme, x, y, level.id));
      }
    }
    parts.push('<g clip-path="url(#board-clip)">' + ground.join('') + '</g>');
    parts.push('<g class="tiles">' + tiles.join('') + '</g>');
    // marcador de início
    parts.push('<g transform="translate(' + (m.start.x * 100 + 50) + ' ' + (m.start.y * 100 + 50) + ')"><circle r="30" fill="none" stroke="#ffffff" stroke-opacity=".55" stroke-width="4" stroke-dasharray="4 8"/></g>');
    parts.push('<g class="trail"></g>');
    parts.push('<g class="decor-layer">' + decor.join('') + '</g>');
    parts.push('<g class="goal" transform="translate(' + (m.goal.x * 100 + 50) + ' ' + (m.goal.y * 100 + 50) + ')">' +
      '<circle class="goal-ring" r="40" fill="none" stroke="#fff6b0" stroke-width="4" stroke-dasharray="10 10"/>' +
      Art.goal(level.goal, theme, level.id) + '</g>');
    parts.push('<g class="fx-layer"></g>');
    parts.push('<g class="hero-wrap"><g class="hero-pos">' + Art.heroArrow() + '<g class="hero" data-dir="E">' + Art.hero() + '</g></g></g>');

    var vb = [-16, -46, W + 32, H + 70].join(' ');
    this.container.innerHTML = '<svg class="board theme-' + theme + (this.reduced ? ' reduced' : '') + '" viewBox="' + vb + '" role="img" aria-label="Mapa da fase ' + level.id + '">' + parts.join('') + '</svg>';
    this.svg = this.container.querySelector('svg');
    this.heroPos = this.svg.querySelector('.hero-pos');
    this.heroEl = this.svg.querySelector('.hero');
    this.arrowRot = this.svg.querySelector('.hero-arrow-rot');
    this.trail = this.svg.querySelector('.trail');
    this.fx = this.svg.querySelector('.fx-layer');
    this.goalEl = this.svg.querySelector('.goal');
    this.reset();
  };

  Board.prototype.reset = function () {
    this.token++;
    var s = this.map.start;
    this.state = { x: s.x, y: s.y, dir: s.dir, angle: s.dir * 90 };
    this.trail.innerHTML = '';
    this.fx.innerHTML = '';
    this.goalEl.classList.remove('collected');
    this.heroEl.classList.remove('cheer', 'bump', 'walking', 'turning', 'dizzy');
    this.svg.classList.remove('won');
    this.place(s.x * 100 + 50, s.y * 100 + 50);
    this.setDir(s.dir);
    this.setAngle(this.state.angle);
    this.addTrail(s.x, s.y);
  };

  Board.prototype.place = function (px, py) {
    this.heroPos.setAttribute('transform', 'translate(' + px.toFixed(1) + ' ' + py.toFixed(1) + ')');
  };
  Board.prototype.setDir = function (d) { this.heroEl.setAttribute('data-dir', DIRS[d]); };
  Board.prototype.setAngle = function (a) { this.arrowRot.setAttribute('transform', 'rotate(' + a.toFixed(1) + ')'); };

  Board.prototype.addTrail = function (x, y) {
    var c = document.createElementNS(NS, 'circle');
    c.setAttribute('cx', x * 100 + 50);
    c.setAttribute('cy', y * 100 + 50);
    c.setAttribute('r', 9);
    c.setAttribute('class', 'trail-dot');
    this.trail.appendChild(c);
  };

  Board.prototype.tween = function (dur, fn) {
    var self = this;
    var tok = this.token;
    return new Promise(function (resolve) {
      if (dur <= 0) { fn(1); resolve(tok === self.token); return; }
      var t0 = null;
      function frame(t) {
        if (tok !== self.token) { resolve(false); return; }
        if (t0 === null) t0 = t;
        var k = Math.min(1, (t - t0) / dur);
        fn(k);
        if (k < 1) root.requestAnimationFrame(frame); else resolve(true);
      }
      root.requestAnimationFrame(frame);
    });
  };

  Board.prototype.wait = function (ms) {
    var self = this, tok = this.token;
    return new Promise(function (r) { setTimeout(function () { r(tok === self.token); }, ms); });
  };

  /** Anima um evento da simulação. Retorna Promise<boolean> (false se foi cancelado). */
  Board.prototype.play = function (ev, dur) {
    var self = this;
    var st = this.state;
    var d = this.reduced ? Math.min(dur, 160) : dur;
    if (ev.type === 'turn') {
      var delta = ev.step.op === 'L' ? -90 : 90;
      var a0 = st.angle, a1 = st.angle + delta;
      st.angle = a1; st.dir = ev.to.dir;
      this.heroEl.classList.add('turning');
      var swapped = false;
      return this.tween(d * 0.8, function (k) {
        self.setAngle(a0 + (a1 - a0) * ease(k));
        if (!swapped && k >= 0.45) { swapped = true; self.setDir(ev.to.dir); }
      }).then(function (ok) { self.heroEl.classList.remove('turning'); if (!swapped) self.setDir(ev.to.dir); return ok; });
    }
    if (ev.type === 'move' || ev.type === 'goal') {
      var x0 = ev.from.x * 100 + 50, y0 = ev.from.y * 100 + 50;
      var x1 = ev.to.x * 100 + 50, y1 = ev.to.y * 100 + 50;
      st.x = ev.to.x; st.y = ev.to.y;
      this.heroEl.classList.add('walking');
      return this.tween(d, function (k) {
        var e = ease(k);
        self.place(x0 + (x1 - x0) * e, y0 + (y1 - y0) * e);
      }).then(function (ok) {
        self.heroEl.classList.remove('walking');
        if (ok) self.addTrail(ev.to.x, ev.to.y);
        if (ok && ev.type === 'goal') return self.celebrate().then(function () { return ok; });
        return ok;
      });
    }
    if (ev.type === 'bump') {
      var bx = ev.from.x * 100 + 50, by = ev.from.y * 100 + 50;
      var tx = ev.target.x * 100 + 50, ty = ev.target.y * 100 + 50;
      this.flashCell(ev.target.x, ev.target.y);
      return this.tween(d * 0.4, function (k) {
        var e = Math.sin(k * Math.PI) * 0.28;
        self.place(bx + (tx - bx) * e, by + (ty - by) * e);
      }).then(function (ok) {
        if (!ok) return false;
        self.impact((bx + tx) / 2, (by + ty) / 2);
        self.heroEl.classList.add('bump', 'dizzy');
        return self.wait(self.reduced ? 100 : 500).then(function (ok2) { self.heroEl.classList.remove('bump'); return ok2; });
      });
    }
    return Promise.resolve(true);
  };

  Board.prototype.flashCell = function (x, y) {
    var r = document.createElementNS(NS, 'rect');
    r.setAttribute('x', x * 100 + 4); r.setAttribute('y', y * 100 + 4);
    r.setAttribute('width', 92); r.setAttribute('height', 92); r.setAttribute('rx', 14);
    r.setAttribute('class', 'cell-flash');
    this.fx.appendChild(r);
  };

  Board.prototype.impact = function (x, y) {
    var g = document.createElementNS(NS, 'g');
    g.setAttribute('class', 'impact');
    g.setAttribute('transform', 'translate(' + x + ' ' + y + ')');
    g.innerHTML = '<path d="M0 -26 L7 -9 L25 -12 L12 1 L22 17 L4 10 L-6 26 L-8 8 L-26 4 L-11 -6 L-18 -22 L-3 -12Z" fill="#ffe14d" stroke="#1b2340" stroke-width="3" stroke-linejoin="round"/>' +
      '<text y="7" text-anchor="middle" font-size="22" font-weight="900" fill="#1b2340">!</text>';
    this.fx.appendChild(g);
  };

  Board.prototype.celebrate = function () {
    this.goalEl.classList.add('collected');
    this.setDir(2);
    this.heroEl.classList.add('cheer');
    this.svg.classList.add('won');
    var g = document.createElementNS(NS, 'g');
    g.setAttribute('class', 'sparkles');
    g.setAttribute('transform', 'translate(' + (this.state.x * 100 + 50) + ' ' + (this.state.y * 100 + 20) + ')');
    var s = '';
    for (var i = 0; i < 8; i++) {
      var a = (i / 8) * Math.PI * 2;
      s += '<path style="--dx:' + Math.round(Math.cos(a) * 70) + 'px;--dy:' + Math.round(Math.sin(a) * 70) + 'px" d="M0 -9 L3 -3 L9 0 L3 3 L0 9 L-3 3 L-9 0 L-3 -3Z" fill="' + ['#ffe14d', '#7ff9ff', '#ff6b8b', '#7dff9b'][i % 4] + '"/>';
    }
    g.innerHTML = s;
    this.fx.appendChild(g);
    return this.wait(this.reduced ? 150 : 700);
  };

  /** Centro do personagem em coordenadas da tela (para efeitos). */
  Board.prototype.heroScreenPoint = function () {
    var r = this.heroEl.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  };

  CQ.Board = Board;
})(typeof window !== 'undefined' ? window : globalThis);
