/* CODE QUEST — Editor de programação em blocos
 * Arrastar e soltar com Pointer Events (mouse, touchpad e toque), encaixe com indicador visual,
 * blocos REPETIR com blocos internos (aninhamento), remoção, reorganização e teclado.
 */
(function (root) {
  'use strict';
  var CQ = (root.CQ = root.CQ || {});
  var Engine = CQ.Engine;
  var DRAG_THRESHOLD = 6;

  var ICONS = {
    forward: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 L20 12 H15 V21 H9 V12 H4Z" fill="currentColor"/></svg>',
    left: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 21 V13 A5 5 0 0 0 14 8 H9 V3 L2 10 L9 17 V12 H14 A1 1 0 0 1 15 13 V21Z" fill="currentColor"/></svg>',
    right: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21 V13 A5 5 0 0 1 10 8 H15 V3 L22 10 L15 17 V12 H10 A1 1 0 0 0 9 13 V21Z" fill="currentColor"/></svg>',
    repeat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 2 L21 6 L17 10 V7 H7 A2 2 0 0 0 5 9 V12 H3 V9 A4 4 0 0 1 7 5 H17Z M7 22 L3 18 L7 14 V17 H17 A2 2 0 0 0 19 15 V12 H21 V15 A4 4 0 0 1 17 19 H7Z" fill="currentColor"/></svg>',
    end: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5 H9 V15 H19 V19 H5Z" fill="currentColor"/></svg>'
  };
  var LABEL = { forward: 'AVANÇAR', left: 'VIRAR À ESQUERDA', right: 'VIRAR À DIREITA', repeat: 'REPETIR' };

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }

  function countSelect(value, disabled) {
    var s = '<select class="blk-count no-drag" aria-label="Quantidade de repetições"' + (disabled ? ' disabled tabindex="-1"' : '') + '>';
    for (var i = Engine.LIMITS.minRepeat; i <= Engine.LIMITS.maxRepeat; i++) s += '<option value="' + i + '"' + (i === value ? ' selected' : '') + '>' + i + '</option>';
    return s + '</select>';
  }

  function Editor(opts) {
    this.palette = opts.palette;
    this.ws = opts.workspace;
    this.rootList = opts.rootList;
    this.trash = opts.trash;
    this.onChange = opts.onChange || function () {};
    this.onLocked = opts.onLocked || function () {};
    this.sfx = opts.sfx || {};
    this.program = [];
    this.types = [];
    this.locked = false;
    this.target = 'root';   // lista que recebe blocos tocados na caixa de ferramentas
    this.drag = null;
    this.pending = null;
    this.indicator = el('div', 'drop-indicator');
    this.indicator.setAttribute('aria-hidden', 'true');
    document.body.appendChild(this.indicator);
    var self = this;
    this._move = function (e) { self.onMove(e); };
    this._up = function (e) { self.onUp(e); };
    this._cancel = function (e) { self.onCancel(e); };
    this.palette.addEventListener('pointerdown', function (e) { self.onDown(e); });
    this.ws.addEventListener('pointerdown', function (e) { self.onDown(e); });
    this.palette.addEventListener('keydown', function (e) { self.onPaletteKey(e); });
    this.ws.addEventListener('keydown', function (e) { self.onWorkspaceKey(e); });
    this.ws.addEventListener('change', function (e) { self.onCountChange(e); });
    this.ws.addEventListener('click', function (e) { self.onWorkspaceClick(e); });
    this.palette.addEventListener('click', function (e) { self.onPaletteClick(e); });
  }

  /* ---------- Modelo ---------- */
  Editor.prototype.listById = function (id) {
    if (id === 'root') return this.program;
    var n = this.find(id);
    return n && n.node.type === 'repeat' ? n.node.children : null;
  };

  Editor.prototype.find = function (id, list, parentId) {
    list = list || this.program;
    parentId = parentId || 'root';
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return { node: list[i], list: list, index: i, parentId: parentId };
      if (list[i].children) {
        var r = this.find(id, list[i].children, list[i].id);
        if (r) return r;
      }
    }
    return null;
  };

  Editor.prototype.depthOf = function (listId) {
    var d = 0, id = listId;
    while (id !== 'root') { var f = this.find(id); if (!f) break; d++; id = f.parentId; }
    return d;
  };

  Editor.prototype.setPalette = function (types) {
    this.types = types.slice();
    var html = '';
    for (var i = 0; i < types.length; i++) {
      var t = types[i];
      var info = CQ.Levels.BLOCK_INFO[t];
      html += '<div class="pal-item">' + this.blockHTML({ type: t, count: 3, children: [] }, true) + '<p class="pal-desc">' + info.desc + '</p></div>';
    }
    this.palette.innerHTML = html;
  };

  Editor.prototype.setProgram = function (p) {
    this.program = Engine.sanitize(p || []);
    this.target = 'root';
    this.render();
  };

  Editor.prototype.getProgram = function () { return Engine.cloneProgram(this.program); };

  Editor.prototype.setLocked = function (v) {
    this.locked = !!v;
    this.ws.classList.toggle('locked', this.locked);
    this.palette.classList.toggle('locked', this.locked);
    var sels = this.ws.querySelectorAll('select');
    for (var i = 0; i < sels.length; i++) sels[i].disabled = this.locked;
  };

  /* ---------- Renderização ---------- */
  Editor.prototype.blockHTML = function (n, inPalette) {
    var t = n.type;
    var attrs = ' data-type="' + t + '"' + (inPalette ? ' role="button" tabindex="0" aria-label="Bloco ' + LABEL[t] + ': toque para adicionar ou arraste"' :
      ' data-id="' + n.id + '" tabindex="0" role="listitem" aria-label="' + LABEL[t] + (t === 'repeat' ? ' ' + n.count + ' vezes' : '') + '"');
    var del = inPalette ? '' : '<button class="blk-del no-drag" type="button" aria-label="Remover bloco" title="Remover bloco">×</button>';
    if (t !== 'repeat') {
      return '<div class="blk blk-' + t + '"' + attrs + '><span class="blk-ico">' + ICONS[t] + '</span><span class="blk-txt">' + LABEL[t] + '</span>' + del + '</div>';
    }
    var inner = '';
    if (!inPalette) for (var i = 0; i < n.children.length; i++) inner += this.blockHTML(n.children[i], false);
    return '<div class="blk blk-repeat' + (this.target === n.id && !inPalette ? ' is-target' : '') + '"' + attrs + '>' +
      '<div class="blk-head"><span class="blk-ico">' + ICONS.repeat + '</span><span class="blk-txt">REPETIR</span>' + countSelect(n.count, inPalette) +
      '<span class="blk-txt">VEZES</span><span class="loop-badge" aria-hidden="true"></span>' + del + '</div>' +
      '<div class="blk-body"><div class="blk-list" data-list="' + (inPalette ? 'palette' : n.id) + '" role="list" data-empty="' + (inPalette ? 'blocos aqui dentro' : 'Arraste blocos para dentro') + '">' + inner + '</div></div>' +
      '<div class="blk-foot"><span class="blk-ico sm">' + ICONS.end + '</span><span>FIM DA REPETIÇÃO</span></div>' +
      '</div>';
  };

  Editor.prototype.render = function () {
    var html = '';
    for (var i = 0; i < this.program.length; i++) html += this.blockHTML(this.program[i], false);
    this.rootList.innerHTML = html;
    this.rootList.classList.toggle('is-target', this.target === 'root' && this.hasRepeat());
    if (this.locked) this.setLocked(true);
  };

  Editor.prototype.hasRepeat = function () { return Engine.usesRepeat(this.program); };

  Editor.prototype.changed = function (kind) {
    this.render();
    this.onChange(kind || 'edit');
  };

  /* ---------- Operações ---------- */
  Editor.prototype.add = function (type, listId, index) {
    listId = listId || this.target || 'root';
    var list = this.listById(listId);
    if (!list) { listId = 'root'; list = this.program; }
    if (type === 'repeat' && this.depthOf(listId) >= Engine.LIMITS.maxDepth - 1) { listId = 'root'; list = this.program; }
    var node = Engine.makeNode(type);
    if (index == null || index > list.length) index = list.length;
    list.splice(index, 0, node);
    this.changed('add');
    this.flash(node.id);
    return node;
  };

  Editor.prototype.remove = function (id) {
    var f = this.find(id);
    if (!f) return;
    f.list.splice(f.index, 1);
    if (this.target === id || !this.listById(this.target)) this.target = 'root';
    if (this.sfx.remove) this.sfx.remove();
    this.changed('remove');
  };

  Editor.prototype.move = function (id, delta) {
    var f = this.find(id);
    if (!f) return;
    var j = f.index + delta;
    if (j < 0 || j >= f.list.length) return;
    f.list.splice(f.index, 1);
    f.list.splice(j, 0, f.node);
    this.changed('move');
    this.focusBlock(id);
  };

  Editor.prototype.clear = function () {
    this.program = [];
    this.target = 'root';
    this.changed('clear');
  };

  Editor.prototype.focusBlock = function (id) {
    var b = this.ws.querySelector('.blk[data-id="' + id + '"]');
    if (b) b.focus({ preventScroll: false });
  };

  Editor.prototype.flash = function (id) {
    var b = this.ws.querySelector('.blk[data-id="' + id + '"]');
    if (!b) return;
    b.classList.add('just-added');
    setTimeout(function () { b.classList.remove('just-added'); }, 500);
    if (b.scrollIntoView) b.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };

  /* ---------- Destaque durante a execução ---------- */
  Editor.prototype.clearHighlight = function () {
    var a = this.ws.querySelectorAll('.is-running, .is-looping, .is-error');
    for (var i = 0; i < a.length; i++) a[i].classList.remove('is-running', 'is-looping', 'is-error');
    var b = this.ws.querySelectorAll('.loop-badge');
    for (var j = 0; j < b.length; j++) b[j].textContent = '';
  };

  Editor.prototype.highlight = function (step, isError) {
    this.clearHighlight();
    if (!step) return;
    for (var i = 0; i < step.loops.length; i++) {
      var l = step.loops[i];
      var r = this.ws.querySelector('.blk[data-id="' + l.id + '"]');
      if (r) { r.classList.add('is-looping'); var badge = r.querySelector('.loop-badge'); if (badge) badge.textContent = l.iter + '/' + l.count; }
    }
    var b = this.ws.querySelector('.blk[data-id="' + step.blockId + '"]');
    if (b) {
      b.classList.add(isError ? 'is-error' : 'is-running');
      var wr = this.ws.getBoundingClientRect(), br = b.getBoundingClientRect();
      if (br.top < wr.top + 10 || br.bottom > wr.bottom - 10) this.ws.scrollTop += (br.top - wr.top) - wr.height / 2 + br.height / 2;
    }
  };

  /* ---------- Toque / clique / teclado ---------- */
  Editor.prototype.onPaletteClick = function (e) {
    if (this.suppressClick) { this.suppressClick = false; return; }
    var b = e.target.closest('.blk');
    if (!b || this.locked) { if (this.locked) this.onLocked(); return; }
    this.add(b.getAttribute('data-type'));
    if (this.sfx.drop) this.sfx.drop();
  };

  Editor.prototype.onPaletteKey = function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var b = e.target.closest('.blk');
    if (!b) return;
    e.preventDefault();
    if (this.locked) { this.onLocked(); return; }
    this.add(b.getAttribute('data-type'));
  };

  Editor.prototype.onWorkspaceClick = function (e) {
    if (this.suppressClick) { this.suppressClick = false; return; }
    if (this.locked) return;
    var del = e.target.closest('.blk-del');
    if (del) { this.remove(del.closest('.blk').getAttribute('data-id')); return; }
    if (e.target.closest('select')) return;
    var rep = e.target.closest('.blk-repeat');
    var newTarget = rep ? rep.getAttribute('data-id') : 'root';
    if (rep && this.target === newTarget && e.target.closest('.blk-head')) newTarget = 'root';
    if (newTarget !== this.target) { this.target = newTarget; this.render(); this.onChange('target'); }
  };

  Editor.prototype.onWorkspaceKey = function (e) {
    var b = e.target.closest('.blk');
    if (!b || e.target.tagName === 'SELECT' || this.locked) return;
    var id = b.getAttribute('data-id');
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); this.remove(id); }
    else if (e.altKey && e.key === 'ArrowUp') { e.preventDefault(); this.move(id, -1); }
    else if (e.altKey && e.key === 'ArrowDown') { e.preventDefault(); this.move(id, 1); }
    else if (e.key === 'Enter' && b.classList.contains('blk-repeat')) { e.preventDefault(); this.target = this.target === id ? 'root' : id; this.render(); this.focusBlock(id); this.onChange('target'); }
  };

  Editor.prototype.onCountChange = function (e) {
    if (!e.target.classList.contains('blk-count')) return;
    var b = e.target.closest('.blk');
    var f = this.find(b.getAttribute('data-id'));
    if (!f) return;
    f.node.count = Engine.clampCount(e.target.value);
    this.onChange('count');
  };

  /* ---------- Arrastar e soltar ---------- */
  Editor.prototype.onDown = function (e) {
    if (e.button != null && e.button > 0) return;
    var b = e.target.closest('.blk');
    if (!b || e.target.closest('.no-drag')) return;
    if (b.closest('.palette') && b.parentElement.closest('.blk')) return;
    if (this.locked) { this.onLocked(); return; }
    if (this.drag || this.pending) this.cleanup();
    var r = b.getBoundingClientRect();
    this.pending = { el: b, fromPalette: !!b.closest('.palette'), x: e.clientX, y: e.clientY, offX: e.clientX - r.left, offY: e.clientY - r.top, w: r.width, pointerId: e.pointerId };
    root.addEventListener('pointermove', this._move, { passive: false });
    root.addEventListener('pointerup', this._up);
    root.addEventListener('pointercancel', this._cancel);
    if (e.pointerType === 'mouse') e.preventDefault();
  };

  Editor.prototype.onMove = function (e) {
    if (this.pending && !this.drag) {
      if (e.pointerId !== this.pending.pointerId) return;
      var dx = e.clientX - this.pending.x, dy = e.clientY - this.pending.y;
      if (Math.sqrt(dx * dx + dy * dy) < DRAG_THRESHOLD) return;
      this.startDrag(e);
    }
    if (!this.drag || e.pointerId !== this.drag.pointerId) return;
    e.preventDefault();
    this.drag.cx = e.clientX; this.drag.cy = e.clientY;
    this.positionGhost();
    this.updateTarget();
  };

  Editor.prototype.startDrag = function (e) {
    var p = this.pending;
    this.pending = null;
    var node, origin = null;
    if (p.fromPalette) {
      node = Engine.makeNode(p.el.getAttribute('data-type'));
    } else {
      var f = this.find(p.el.getAttribute('data-id'));
      if (!f) return;
      node = f.node;
      origin = { listId: f.parentId, index: f.index };
      f.list.splice(f.index, 1);
      p.el.classList.add('drag-source');
    }
    var ghost = p.el.cloneNode(true);
    ghost.classList.remove('drag-source', 'is-target', 'just-added');
    ghost.classList.add('ghost');
    ghost.removeAttribute('tabindex');
    ghost.style.width = Math.min(p.w, 320) + 'px';
    document.body.appendChild(ghost);
    document.body.classList.add('is-dragging');
    if (!p.fromPalette) this.trash.classList.add('trash-active');
    this.drag = { node: node, origin: origin, fromPalette: p.fromPalette, ghost: ghost, offX: Math.min(p.offX, 60), offY: Math.min(p.offY, 26), pointerId: p.pointerId, cx: e.clientX, cy: e.clientY, slot: null, overTrash: false, sourceEl: p.el };
    if (this.sfx.pick) this.sfx.pick();
    this.positionGhost();
    this.updateTarget();
    this.startAutoScroll();
  };

  Editor.prototype.positionGhost = function () {
    var d = this.drag;
    d.ghost.style.transform = 'translate(' + (d.cx - d.offX) + 'px,' + (d.cy - d.offY) + 'px) rotate(-2deg)';
  };

  Editor.prototype.collectSlots = function () {
    var slots = [];
    var lists = this.ws.querySelectorAll('.blk-list');
    for (var i = 0; i < lists.length; i++) {
      var list = lists[i];
      if (list.closest('.drag-source')) continue;
      var listId = list.getAttribute('data-list');
      if (this.drag.node.type === 'repeat' && listId !== 'root' && this.depthOf(listId) >= Engine.LIMITS.maxDepth - 1) continue;
      var kids = [];
      for (var k = 0; k < list.children.length; k++) {
        var c = list.children[k];
        if (c.classList.contains('blk') && !c.classList.contains('drag-source')) kids.push(c);
      }
      var lr = list.getBoundingClientRect();
      for (var j = 0; j <= kids.length; j++) {
        var y;
        if (j < kids.length) y = kids[j].getBoundingClientRect().top;
        else if (kids.length) y = kids[kids.length - 1].getBoundingClientRect().bottom;
        else y = lr.top + 4;
        slots.push({ listId: listId, index: j, x: lr.left, y: y, w: lr.width });
      }
    }
    return slots;
  };

  Editor.prototype.updateTarget = function () {
    var d = this.drag;
    var wr = this.ws.getBoundingClientRect();
    var inside = d.cx >= wr.left - 40 && d.cx <= wr.right + 40 && d.cy >= wr.top - 20 && d.cy <= wr.bottom + 20;
    var tr = this.trash.getBoundingClientRect();
    d.overTrash = !d.fromPalette && !inside && d.cx >= tr.left && d.cx <= tr.right && d.cy >= tr.top && d.cy <= tr.bottom;
    d.ghost.classList.toggle('will-delete', d.overTrash);
    this.trash.classList.toggle('trash-hover', d.overTrash);
    if (!inside) { d.slot = null; this.indicator.classList.remove('show'); return; }
    var gx = d.cx - d.offX + 8, gy = d.cy - d.offY;
    var slots = this.collectSlots();
    var best = null, bestScore = Infinity;
    for (var i = 0; i < slots.length; i++) {
      var s = slots[i];
      var dx = gx - s.x;
      var score = Math.abs(gy - s.y) + (dx < -10 ? Math.abs(dx) * 1.2 : Math.abs(dx) * 0.35);
      if (score < bestScore) { bestScore = score; best = s; }
    }
    d.slot = best;
    if (best) {
      var w = Math.max(120, Math.min(best.w, wr.right - best.x - 8));
      this.indicator.style.transform = 'translate(' + best.x + 'px,' + (best.y - 4) + 'px)';
      this.indicator.style.width = w + 'px';
      this.indicator.classList.add('show');
    }
  };

  Editor.prototype.startAutoScroll = function () {
    var self = this;
    function tick() {
      if (!self.drag) return;
      var wr = self.ws.getBoundingClientRect();
      var y = self.drag.cy;
      var inX = self.drag.cx > wr.left - 40 && self.drag.cx < wr.right + 40;
      if (inX && y < wr.top + 36 && y > wr.top - 60) { self.ws.scrollTop -= 10; self.updateTarget(); }
      else if (inX && y > wr.bottom - 36 && y < wr.bottom + 60) { self.ws.scrollTop += 10; self.updateTarget(); }
      self.drag.raf = root.requestAnimationFrame(tick);
    }
    this.drag.raf = root.requestAnimationFrame(tick);
  };

  Editor.prototype.onUp = function (e) {
    if (this.pending && e.pointerId === this.pending.pointerId) { this.pending = null; this.detach(); return; }
    if (!this.drag || e.pointerId !== this.drag.pointerId) return;
    var d = this.drag;
    this.suppressClick = true;
    var self = this;
    setTimeout(function () { self.suppressClick = false; }, 60);
    if (d.slot) {
      var list = this.listById(d.slot.listId) || this.program;
      list.splice(Math.min(d.slot.index, list.length), 0, d.node);
      if (this.sfx.drop) this.sfx.drop();
      this.cleanup();
      this.changed(d.fromPalette ? 'add' : 'move');
      this.flash(d.node.id);
    } else if (d.overTrash) {
      if (this.target === d.node.id) this.target = 'root';
      if (this.sfx.remove) this.sfx.remove();
      this.cleanup();
      this.changed('remove');
    } else {
      this.restore();
    }
  };

  Editor.prototype.onCancel = function (e) {
    if (this.pending) { this.pending = null; this.detach(); return; }
    if (this.drag && (!e || e.pointerId === this.drag.pointerId)) this.restore();
  };

  /** Solto fora de um lugar válido: o bloco volta para onde estava (nunca desaparece). */
  Editor.prototype.restore = function () {
    var d = this.drag;
    if (d && d.origin) {
      var list = this.listById(d.origin.listId) || this.program;
      list.splice(Math.min(d.origin.index, list.length), 0, d.node);
    }
    this.cleanup();
    this.render();
  };

  Editor.prototype.detach = function () {
    root.removeEventListener('pointermove', this._move);
    root.removeEventListener('pointerup', this._up);
    root.removeEventListener('pointercancel', this._cancel);
  };

  Editor.prototype.cleanup = function () {
    this.detach();
    if (this.drag) {
      if (this.drag.raf) root.cancelAnimationFrame(this.drag.raf);
      if (this.drag.ghost && this.drag.ghost.parentNode) this.drag.ghost.parentNode.removeChild(this.drag.ghost);
      if (this.drag.sourceEl) this.drag.sourceEl.classList.remove('drag-source');
    }
    this.drag = null;
    this.pending = null;
    this.indicator.classList.remove('show');
    this.trash.classList.remove('trash-active', 'trash-hover');
    document.body.classList.remove('is-dragging');
  };

  Editor.ICONS = ICONS;
  Editor.LABEL = LABEL;
  CQ.Editor = Editor;
})(typeof window !== 'undefined' ? window : globalThis);
