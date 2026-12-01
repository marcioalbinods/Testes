/* CODE QUEST — Utilitários de interface: ícones, telas, janelas modais e avisos */
(function (root) {
  'use strict';
  var CQ = (root.CQ = root.CQ || {});

  var P = function (d) { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '" fill="currentColor"/></svg>'; };
  var ICON = {
    play: P('M7 4 L20 12 L7 20Z'),
    pause: P('M6 4 H10 V20 H6Z M14 4 H18 V20 H14Z'),
    reset: P('M12 4 A8 8 0 1 1 4.6 9 L7.4 10.1 A5 5 0 1 0 12 7 V10 L7 5.5 L12 1Z'),
    trash: P('M9 3 H15 L16 5 H20 V8 H4 V5 H8Z M6 9 H18 L17 21 H7Z'),
    gear: P('M10.3 2 H13.7 L14.2 4.6 A7.6 7.6 0 0 1 16.3 5.8 L18.8 4.9 L20.5 7.8 L18.5 9.6 A7.6 7.6 0 0 1 18.5 12.4 L20.5 14.2 L18.8 17.1 L16.3 16.2 A7.6 7.6 0 0 1 14.2 17.4 L13.7 20 H10.3 L9.8 17.4 A7.6 7.6 0 0 1 7.7 16.2 L5.2 17.1 L3.5 14.2 L5.5 12.4 A7.6 7.6 0 0 1 5.5 9.6 L3.5 7.8 L5.2 4.9 L7.7 5.8 A7.6 7.6 0 0 1 9.8 4.6Z M12 8 A3 3 0 1 0 12 14 A3 3 0 1 0 12 8Z'),
    help: P('M12 2 A10 10 0 1 0 12 22 A10 10 0 1 0 12 2Z M11 17 H13 V19 H11Z M12 5 C15 5 16.5 7 16.5 9 C16.5 11.5 13 12 13 15 H11 C11 11 14.3 10.8 14.3 9 C14.3 8 13.4 7.2 12 7.2 C10.6 7.2 9.7 8 9.7 9.3 H7.5 C7.5 6.8 9.3 5 12 5Z'),
    bulb: P('M12 2 A7 7 0 0 1 16 14.7 V17 H8 V14.7 A7 7 0 0 1 12 2Z M9 18.5 H15 V20 A2 2 0 0 1 13 22 H11 A2 2 0 0 1 9 20Z'),
    home: P('M12 3 L22 12 H19 V21 H14 V15 H10 V21 H5 V12 H2Z'),
    map: P('M3 5 L9 3 L15 5 L21 3 V19 L15 21 L9 19 L3 21Z M9 5.2 V17 M15 7 V18.8'),
    continue: P('M4 4 H7 V20 H4Z M9 4 L21 12 L9 20Z'),
    blocks: P('M3 4 H10 V6 H13 V4 H21 V10 H3Z M3 13 H8 V15 H11 V13 H21 V20 H3Z'),
    code: P('M8 6 L2 12 L8 18 L9.5 16.5 L5 12 L9.5 7.5Z M16 6 L22 12 L16 18 L14.5 16.5 L19 12 L14.5 7.5Z'),
    flag: P('M5 2 H7 V22 H5Z M8 3 H20 L17 7.5 L20 12 H8Z'),
    speed: P('M12 4 A10 10 0 0 1 22 14 A10 10 0 0 1 21 18.4 H3 A10 10 0 0 1 2 14 A10 10 0 0 1 12 4Z M12 15.5 L16.5 8.5 L11 13.5Z'),
    star: P('M12 2 L15 8.6 L22 9.3 L16.7 14 L18.2 21 L12 17.4 L5.8 21 L7.3 14 L2 9.3 L9 8.6Z'),
    lock: P('M7 10 V7 A5 5 0 0 1 17 7 V10 H19 V21 H5 V10Z M9.5 10 H14.5 V7 A2.5 2.5 0 0 0 9.5 7Z'),
    close: P('M5 7 L7 5 L12 10 L17 5 L19 7 L14 12 L19 17 L17 19 L12 14 L7 19 L5 17 L10 12Z'),
    next: P('M5 4 L17 12 L5 20Z M17 4 H20 V20 H17Z'),
    check: P('M9 16.2 L4.8 12 L3.4 13.4 L9 19 L21 7 L19.6 5.6Z'),
    sound: P('M3 9 H7 L12 4 V20 L7 15 H3Z M15 8 A5 5 0 0 1 15 16 L14 14.5 A3 3 0 0 0 14 9.5Z'),
    motion: P('M3 12 H8 M4 7 H10 M4 17 H10 M14 6 A6 6 0 1 1 14 18 A6 6 0 1 1 14 6Z'),
    info: P('M12 2 A10 10 0 1 0 12 22 A10 10 0 1 0 12 2Z M11 10 H13 V17 H11Z M11 6 H13 V8 H11Z')
  };

  function fillIcons(scope) {
    var list = (scope || document).querySelectorAll('.ico[data-ico]');
    for (var i = 0; i < list.length; i++) {
      var k = list[i].getAttribute('data-ico');
      if (ICON[k] && !list[i].firstChild) list[i].innerHTML = ICON[k];
    }
  }

  function showScreen(id) {
    var s = document.querySelectorAll('.screen');
    for (var i = 0; i < s.length; i++) s[i].classList.toggle('is-active', s[i].id === id);
  }

  function starsHTML(n, total, cls) {
    total = total || 3;
    var h = '<span class="stars ' + (cls || '') + '" aria-label="' + n + ' de ' + total + ' estrelas">';
    for (var i = 0; i < total; i++) h += '<span class="star' + (i < n ? ' on' : '') + '">' + ICON.star + '</span>';
    return h + '</span>';
  }

  var stack = [];
  function modal(opts) {
    var rootEl = document.getElementById('modalRoot');
    var back = document.createElement('div');
    back.className = 'modal-backdrop' + (opts.backdropClass ? ' ' + opts.backdropClass : '');
    var id = 'm' + Math.random().toString(36).slice(2, 8);
    var box = document.createElement('div');
    box.className = 'modal ' + (opts.className || '');
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-labelledby', id);
    var head = '<div class="modal-head">' + (opts.kicker ? '<small class="kicker">' + opts.kicker + '</small>' : '') +
      '<h2 id="' + id + '">' + opts.title + '</h2>' +
      (opts.dismissable !== false ? '<button class="btn btn-icon modal-x" type="button" aria-label="Fechar">' + ICON.close + '</button>' : '') + '</div>';
    box.innerHTML = head + '<div class="modal-body"></div><div class="modal-actions"></div>';
    var body = box.querySelector('.modal-body');
    if (typeof opts.body === 'string') body.innerHTML = opts.body; else if (opts.body) body.appendChild(opts.body);
    var actions = box.querySelector('.modal-actions');
    var prevFocus = document.activeElement;
    var api = {
      el: box, body: body,
      close: function (reason) {
        if (!back.parentNode) return;
        back.parentNode.removeChild(back);
        document.removeEventListener('keydown', onKey, true);
        var idx = stack.indexOf(api); if (idx >= 0) stack.splice(idx, 1);
        if (opts.onClose) opts.onClose(reason);
        if (prevFocus && prevFocus.focus && document.contains(prevFocus)) { try { prevFocus.focus({ preventScroll: true }); } catch (e) {} }
      }
    };
    (opts.actions || []).forEach(function (a) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn ' + (a.cls || 'btn-ghost');
      b.innerHTML = (a.icon ? '<span class="ico">' + ICON[a.icon] + '</span>' : '') + a.label;
      if (a.id) b.id = a.id;
      b.addEventListener('click', function () {
        var keep = a.onClick ? a.onClick(api) === false : false;
        if (a.close !== false && !keep) api.close('action');
      });
      actions.appendChild(b);
    });
    if (!actions.children.length) actions.remove();
    function onKey(e) {
      if (stack[stack.length - 1] !== api) return;
      if (e.key === 'Escape' && opts.dismissable !== false) { e.preventDefault(); api.close('esc'); }
      if (e.key === 'Tab') {
        var f = box.querySelectorAll('button:not([disabled]), select, input, [tabindex="0"]');
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    }
    document.addEventListener('keydown', onKey, true);
    var x = box.querySelector('.modal-x');
    if (x) x.addEventListener('click', function () { api.close('x'); });
    back.addEventListener('pointerdown', function (e) { if (e.target === back && opts.dismissable !== false && opts.closeOnBackdrop !== false) api.close('backdrop'); });
    back.appendChild(box);
    rootEl.appendChild(back);
    stack.push(api);
    fillIcons(box);
    var focusEl = box.querySelector('.modal-actions .btn-primary, .modal-actions .btn-run, .modal-actions .btn') || box.querySelector('button');
    setTimeout(function () { if (focusEl) focusEl.focus({ preventScroll: true }); }, 30);
    return api;
  }

  function confirmBox(o) {
    return new Promise(function (resolve) {
      var done = false;
      modal({
        title: o.title, className: 'modal-sm modal-confirm' + (o.danger ? ' danger' : ''),
        body: '<p class="confirm-text">' + o.text + '</p>',
        onClose: function () { if (!done) resolve(false); },
        actions: [
          { label: o.cancelLabel || 'CANCELAR', cls: 'btn-ghost', id: 'confirmCancel', onClick: function () { done = true; resolve(false); } },
          { label: o.okLabel || 'OK', cls: o.danger ? 'btn-danger' : 'btn-primary', id: 'confirmOk', onClick: function () { done = true; resolve(true); } }
        ]
      });
    });
  }

  function closeAll() { while (stack.length) stack[stack.length - 1].close('all'); }

  var toastTimer;
  function toast(msg, tone) {
    var t = document.getElementById('toast');
    t.className = 'toast show ' + (tone || '');
    t.innerHTML = msg;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.className = 'toast'; }, 3200);
  }

  CQ.UI = { ICON: ICON, fillIcons: fillIcons, showScreen: showScreen, starsHTML: starsHTML, modal: modal, confirm: confirmBox, closeAll: closeAll, toast: toast, stackSize: function () { return stack.length; } };
})(window);
