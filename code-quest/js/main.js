/* CODE QUEST — Controlador do jogo: telas, mapa, execução, progressão, ajuda e opções */
(function () {
  'use strict';
  var CQ = window.CQ;
  var Engine = CQ.Engine, Levels = CQ.Levels, Storage = CQ.Storage, Sfx = CQ.Sfx;
  var Art = CQ.Art, UI = CQ.UI, FX = CQ.FX;
  var ICON = UI.ICON;
  var $ = function (id) { return document.getElementById(id); };

  var SPEEDS = { slow: { ms: 900, label: 'Lenta' }, normal: { ms: 560, label: 'Normal' }, fast: { ms: 290, label: 'Rápida' } };
  var SPEED_ORDER = ['slow', 'normal', 'fast'];
  var OP_LABEL = { F: 'AVANÇAR', L: 'VIRAR À ESQUERDA', R: 'VIRAR À DIREITA' };
  var OP_TYPE = { F: 'forward', L: 'left', R: 'right' };
  var NODE_POS = [[18, 91], [47, 86], [77, 77], [57, 66], [24, 58], [38, 46], [72, 39], [64, 26], [32, 18], [60, 7]];

  var app = { level: null, par: 0, refBlocks: 0, state: 'idle', exec: null, hint: 0, tutorial: null, ranOnce: false };
  var board, editor;
  var parCache = {};

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function themeOf(level) { return level.special || Levels.worldOf(level.id).key; }
  function parOf(level) {
    if (!parCache[level.id]) {
      parCache[level.id] = { par: Engine.solve(level).cost, refBlocks: Engine.countBlocks(Engine.parseDSL(level.ref)) };
    }
    return parCache[level.id];
  }

  /* ================= PREFERÊNCIAS ================= */
  function applyPrefs() {
    var p = Storage.prefs();
    Sfx.setEnabled(p.sound);
    document.body.classList.toggle('reduced-motion', !!p.reducedMotion);
    if (board) board.setReduced(p.reducedMotion);
    FX.setReduced(p.reducedMotion);
    $('speedLbl').textContent = SPEEDS[p.speed].label;
  }

  /* ================= TELA INICIAL ================= */
  function renderTitle() {
    var info = $('continueInfo');
    if (Storage.hasProgress()) {
      var id = continueTarget();
      info.textContent = 'Fase ' + pad(id) + ' · ' + Storage.totalStars() + '★';
    } else {
      info.textContent = 'Começar da fase 01';
    }
  }

  function continueTarget() {
    var last = Storage.getLast();
    if (last && Storage.isUnlocked(last)) {
      if (Storage.isDone(last) && last < Levels.count && Storage.isUnlocked(last + 1) && !Storage.isDone(last + 1)) return last + 1;
      return last;
    }
    return Storage.currentLevel();
  }

  function goTitle() {
    stopExecution();
    renderTitle();
    UI.showScreen('screen-title');
  }

  /* ================= MAPA ================= */
  function worldEmblem(key) {
    var art = { forest: Art.DECOR.forest[0](0.2), temple: Art.DECOR.temple[0](), fortress: Art.DECOR.fortress[1]() }[key];
    return '<svg viewBox="-50 -55 100 100" aria-hidden="true">' + Art.defs() + art + '</svg>';
  }

  function trailPath() {
    var p = NODE_POS;
    var d = 'M' + p[0][0] + ' ' + p[0][1];
    for (var i = 1; i < p.length; i++) {
      var a = p[i - 1], b = p[i];
      var my = (a[1] + b[1]) / 2;
      d += ' C' + a[0] + ' ' + my + ' ' + b[0] + ' ' + my + ' ' + b[0] + ' ' + b[1];
    }
    return d;
  }

  function renderMap() {
    var html = '';
    var current = Storage.currentLevel();
    Levels.WORLDS.forEach(function (w) {
      var first = w.levels[0], last = w.levels[1];
      var locked = !Storage.isUnlocked(first);
      var stars = Storage.totalStars(first, last);
      var done = 0;
      for (var k = first; k <= last; k++) if (Storage.isDone(k)) done++;
      var nodes = '';
      for (var i = first; i <= last; i++) {
        var lv = Levels.get(i);
        var pos = NODE_POS[i - first];
        var st = Storage.isDone(i) ? 'done' : (Storage.isUnlocked(i) ? 'current' : 'locked');
        var label = 'Fase ' + i + ': ' + lv.name + (st === 'done' ? ', concluída, ' + Storage.starsOf(i) + ' de 3 estrelas' : st === 'current' ? ', fase atual' : ', bloqueada');
        nodes += '<button type="button" class="node ' + st + (i === 30 ? ' final' : '') + (pos[0] > 55 ? ' label-left' : '') + '" data-level="' + i + '" style="left:' + pos[0] + '%;top:' + pos[1] + '%" aria-label="' + label + '" title="' + pad(i) + ' — ' + lv.name + '">' +
          (st === 'current' && i === current ? '<span class="node-hero">' + Art.heroBadge(40) + '</span>' : '') +
          '<span class="node-num">' + (st === 'locked' ? ICON.lock : pad(i)) + '</span>' +
          (st === 'done' ? UI.starsHTML(Storage.starsOf(i), 3, 'node-stars') : '') +
          '<span class="node-name">' + lv.name + '</span></button>';
      }
      html += '<article class="world-card world-' + w.key + (locked ? ' is-locked' : '') + '" id="world-' + w.id + '">' +
        '<header class="world-head"><div class="world-emblem">' + worldEmblem(w.key) + '</div>' +
        '<div class="world-info"><small>MUNDO ' + w.id + ' · FASES ' + pad(first) + '–' + pad(last) + '</small><h2>' + w.name + '</h2><p>' + w.tagline + '</p></div></header>' +
        '<div class="world-meta"><span class="chip">' + ICON.check + ' ' + done + '/10 fases</span><span class="chip chip-gold">' + ICON.star + ' ' + stars + '/30</span></div>' +
        '<div class="trail"><svg class="trail-line" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' +
        '<path d="' + trailPath() + '" class="trail-bg"/><path d="' + trailPath() + '" class="trail-fg"/></svg>' + nodes + '</div>' +
        (locked ? '<div class="world-lock"><span class="lock-ico">' + ICON.lock + '</span><strong>Mundo bloqueado</strong><span>Conclua a fase ' + pad(first - 1) + ' para entrar no ' + w.short + '.</span></div>' : '') +
        '</article>';
    });
    $('mapWorlds').innerHTML = html;
    $('mapStars').innerHTML = ICON.star + '<span>' + Storage.totalStars() + '/90</span>';
    $('mapProgress').textContent = Storage.doneCount() + ' de 30 fases concluídas';
  }

  function showMap() {
    stopExecution();
    renderMap();
    UI.showScreen('screen-map');
    var cur = Storage.currentLevel();
    var w = Levels.get(cur).world;
    var card = $('world-' + w);
    if (card && card.scrollIntoView) setTimeout(function () { card.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); }, 60);
  }

  /* ================= FASE ================= */
  function openLevel(id) {
    if (!Storage.isUnlocked(id)) { UI.toast('Conclua a fase ' + pad(id - 1) + ' para desbloquear esta fase.'); return; }
    stopExecution();
    UI.closeAll();
    var level = Levels.get(id);
    var world = Levels.worldOf(id);
    var theme = themeOf(level);
    var pr = parOf(level);
    app.level = level; app.par = pr.par; app.refBlocks = pr.refBlocks; app.hint = 0; app.ranOnce = false;
    Storage.setLast(id);
    document.body.setAttribute('data-theme', theme);
    $('levelNum').textContent = pad(id);
    $('levelWorld').textContent = 'Mundo ' + world.id + ' · ' + world.name;
    $('levelName').textContent = level.name;
    updateLevelStars();
    board.load(level, theme);
    editor.setPalette(level.blocks);
    editor.setProgram(Storage.getProgram(id) || []);
    renderMission();
    hideFeedback();
    setState('idle');
    updateCounters();
    UI.showScreen('screen-game');
    if (!Storage.wasSeen(id)) showIntro(level, true);
    else maybeTutorial();
  }

  function updateLevelStars() {
    var s = Storage.starsOf(app.level.id);
    $('levelStars').innerHTML = UI.starsHTML(s, 3, 'top-stars');
  }

  function renderMission() {
    var lv = app.level;
    $('mission').innerHTML =
      '<div class="mission-goal"><svg viewBox="-50 -55 100 100" aria-hidden="true">' + Art.defs() + Art.goal(lv.goal, themeOf(lv), lv.id) + '</svg></div>' +
      '<div class="mission-text"><p class="mission-story">' + lv.story + '</p>' +
      '<p class="mission-obj"><span class="chip chip-goal">🎯 Objetivo: levar LUMI até ' + lv.goalLabel + '</span>' +
      '<span class="chip chip-gold" title="Referência de eficiência">' + ICON.star + ICON.star + ICON.star + ' até ' + app.par + ' comandos</span></p></div>' +
      '<button class="btn btn-icon btn-mission" id="btnMission" type="button" aria-label="Ver instruções da missão" title="Instruções da missão">' + ICON.info + '</button>';
    $('btnMission').addEventListener('click', function () { showIntro(app.level, false); });
  }

  function newBlocksHTML(level) {
    if (!level.newBlocks) return '';
    return level.newBlocks.map(function (t) {
      return '<div class="new-block"><span class="new-tag">NOVO BLOCO!</span>' + editor.blockHTML({ type: t, count: 3, children: [] }, true) +
        '<p>' + Levels.BLOCK_INFO[t].desc + (t === 'repeat' ? '. O fim da estrutura é marcado por FIM DA REPETIÇÃO.' : '.') + '</p></div>';
    }).join('');
  }

  function showIntro(level, first) {
    var world = Levels.worldOf(level.id);
    var worldStart = level.id === world.levels[0];
    var body = (worldStart && first ? '<div class="world-banner world-' + world.key + '"><small>BEM-VINDO AO MUNDO ' + world.id + '</small><strong>' + world.name + '</strong><span>' + world.description + '</span></div>' : '') +
      '<div class="intro">' +
      '<div class="intro-goal"><svg viewBox="-50 -60 100 104" aria-hidden="true">' + Art.defs() + Art.goal(level.goal, themeOf(level), level.id) + '</svg></div>' +
      '<div class="intro-text"><p class="intro-story">' + level.story + '</p><p class="intro-inst">' + level.instruction + '</p>' +
      '<p class="intro-obj"><strong>Objetivo:</strong> levar LUMI até ' + level.goalLabel + '.</p></div></div>' + newBlocksHTML(level);
    UI.modal({
      kicker: 'MUNDO ' + world.id + ' · FASE ' + pad(level.id), title: level.name, className: 'modal-intro theme-' + themeOf(level), body: body,
      onClose: function () { Storage.setSeen(level.id); maybeTutorial(); },
      actions: [{ label: first ? 'COMEÇAR MISSÃO' : 'VOLTAR À FASE', cls: 'btn-primary', icon: 'play' }]
    });
  }

  /* ---------- Tutorial da fase 1 ---------- */
  function maybeTutorial() {
    stopTutorial();
    if (!app.level || app.level.id !== 1 || editor.program.length || UI.stackSize()) return;
    var src = document.querySelector('#palette .blk');
    var dst = $('rootList');
    if (!src || !dst) return;
    var hand = document.createElement('div');
    hand.className = 'tut-hand';
    hand.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M18 4 C20.5 4 22 5.6 22 8 V22 L24 22 V18 C24 16 26 15 27.5 15 C29 15 30.5 16 30.5 18 V22.5 L32 22.5 V20 C32 18.3 33.5 17.3 35 17.3 C36.6 17.3 38 18.4 38 20 V24 L39 24 C40.8 24 42 25.5 42 27 V32 C42 40 37 45 29 45 H25 C20 45 17 42 14 38 L7 28 C6 26.5 6.5 24.5 8 23.6 C9.6 22.7 11.4 23.2 12.4 24.6 L14 27 V8 C14 5.6 15.5 4 18 4Z" fill="#fff" stroke="#1b2340" stroke-width="3" stroke-linejoin="round"/></svg>' +
      '<span class="tut-label">Arraste para cá!</span>';
    document.body.appendChild(hand);
    function place() {
      var a = src.getBoundingClientRect(), b = dst.getBoundingClientRect();
      var from = 'translate(' + (a.left + a.width * 0.45) + 'px,' + (a.top + a.height * 0.4) + 'px)';
      var to = 'translate(' + (b.left + 40) + 'px,' + (b.top + 20) + 'px)';
      if (hand.anim) hand.anim.cancel();
      if (hand.animate) {
        hand.anim = hand.animate([
          { transform: from, opacity: 0 }, { transform: from, opacity: 1, offset: 0.12 }, { transform: from + ' scale(.9)', offset: 0.22 },
          { transform: to + ' scale(.9)', offset: 0.7 }, { transform: to, opacity: 1, offset: 0.85 }, { transform: to, opacity: 0 }
        ], { duration: 2600, iterations: Infinity, easing: 'ease-in-out' });
      } else hand.style.transform = to;
    }
    place();
    app.tutorial = { el: hand, place: place };
    window.addEventListener('resize', place);
  }
  function stopTutorial() {
    if (app.tutorial) {
      window.removeEventListener('resize', app.tutorial.place);
      if (app.tutorial.el.parentNode) app.tutorial.el.parentNode.removeChild(app.tutorial.el);
      app.tutorial = null;
    }
  }

  /* ---------- Contadores ---------- */
  function updateCounters() {
    var p = editor.program;
    var c = Engine.compile(p);
    var cmds = c.error ? '—' : c.steps.length;
    var target = editor.target !== 'root' ? '<span class="target-note">↳ Tocar em um bloco adiciona dentro do REPETIR selecionado</span>' : '';
    $('counters').innerHTML = '<span class="chip" title="Quantidade de blocos montados">' + ICON.blocks + ' ' + Engine.countBlocks(p) + ' blocos</span>' +
      '<span class="chip" title="Comandos que serão executados (o REPETIR conta cada repetição)">' + ICON.play + ' ' + cmds + ' comandos</span>' + target;
    $('btnRun').classList.toggle('attention', app.level && app.level.id === 1 && p.length > 0 && !app.ranOnce);
  }

  /* ================= EXECUÇÃO ================= */
  function setState(s) {
    app.state = s;
    var run = $('btnRun'), pause = $('btnPause'), clear = $('btnClear');
    run.disabled = s === 'running' || s === 'paused';
    pause.disabled = !(s === 'running' || s === 'paused');
    pause.querySelector('.lbl').textContent = s === 'paused' ? 'CONTINUAR' : 'PAUSAR';
    pause.querySelector('.ico').innerHTML = s === 'paused' ? ICON.play : ICON.pause;
    pause.classList.toggle('is-continue', s === 'paused');
    clear.disabled = s === 'running' || s === 'paused';
    editor.setLocked(s === 'running' || s === 'paused');
    $('stage').classList.toggle('is-running', s === 'running');
    if (s === 'idle') setStatus('<span class="dot"></span>Monte seu algoritmo e clique em <b>EXECUTAR</b>.');
    if (s === 'paused') setStatus('<span class="dot paused"></span><b>Pausado.</b> Clique em CONTINUAR para seguir.');
  }

  function setStatus(html) { $('status').innerHTML = html; }

  function stepStatus(ev, i, total) {
    var t = OP_TYPE[ev.step.op];
    var loops = ev.step.loops.map(function (l) { return '<span class="chip chip-purple">REPETIR · volta ' + l.iter + ' de ' + l.count + '</span>'; }).join('');
    setStatus('<span class="dot running"></span><b>Executando:</b><span class="mini-blk blk-' + t + '">' + CQ.Editor.ICONS[t] + OP_LABEL[ev.step.op] + '</span>' +
      '<span class="step-count">comando ' + (i + 1) + ' de ' + total + '</span>' + loops);
  }

  function run() {
    Sfx.unlock();
    if (app.state === 'running' || app.state === 'paused') return;
    stopTutorial();
    hideFeedback();
    board.reset();
    editor.clearHighlight();
    var program = editor.getProgram();
    var res = Engine.run(app.level, program);
    if (res.outcome === 'empty' || res.outcome === 'error') {
      showFeedback(Engine.diagnose(app.level, program, res));
      setState('idle');
      return;
    }
    app.ranOnce = true;
    updateCounters();
    Storage.countAttempt(app.level.id);
    app.exec = { events: res.events, index: 0, result: res, program: program, cancelled: false, resume: null, total: res.events.length };
    setState('running');
    loop(app.exec);
  }

  function loop(ex) {
    if (ex.cancelled) return;
    if (ex.index >= ex.events.length) { finish(ex); return; }
    if (app.state === 'paused') { ex.resume = function () { ex.resume = null; loop(ex); }; return; }
    var ev = ex.events[ex.index];
    var ms = SPEEDS[Storage.prefs().speed].ms;
    editor.highlight(ev.step, ev.type === 'bump');
    stepStatus(ev, ex.index, ex.result.totalSteps);
    if (ev.type === 'turn') Sfx.turn(); else if (ev.type === 'bump') Sfx.bump(); else Sfx.step();
    board.play(ev, ms).then(function (ok) {
      if (!ok || ex.cancelled) return;
      ex.index++;
      var gap = ev.type === 'bump' || ex.index >= ex.events.length ? 0 : Math.round(ms * 0.18);
      setTimeout(function () { loop(ex); }, gap);
    });
  }

  function pauseOrContinue() {
    if (app.state === 'running') { setState('paused'); Sfx.click(); }
    else if (app.state === 'paused') {
      setState('running');
      Sfx.click();
      if (app.exec && app.exec.resume) app.exec.resume();
    }
  }

  function stopExecution() {
    if (app.exec) { app.exec.cancelled = true; app.exec = null; }
    stopTutorial();
  }

  function resetExecution(silent) {
    stopExecution();
    if (board && app.level) board.reset();
    editor.clearHighlight();
    hideFeedback();
    setState('idle');
    if (!silent) Sfx.click();
  }

  function finish(ex) {
    var res = ex.result;
    app.exec = null;
    if (res.outcome === 'success') { onSuccess(res, ex.program); return; }
    setState('done');
    var fb = Engine.diagnose(app.level, ex.program, res);
    showFeedback(fb);
    setStatus('<span class="dot error"></span>' + (res.outcome === 'crash' ? '<b>Colisão!</b> A execução foi interrompida.' : '<b>Fim do algoritmo.</b> LUMI não chegou ao objetivo.'));
  }

  /* ---------- Feedback ---------- */
  function showFeedback(fb) {
    var f = $('feedback');
    f.className = 'feedback tone-' + fb.tone;
    f.innerHTML = '<div class="fb-face">' + Art.heroBadge(46) + '</div><div class="fb-text"><strong>' + fb.title + '</strong>' +
      fb.tips.map(function (t) { return '<p>' + t + '</p>'; }).join('') + '</div>' +
      '<div class="fb-actions">' + (fb.tone === 'warn' ? '<button class="btn btn-sm btn-secondary" type="button" data-fb="retry">' + ICON.reset + 'Tentar de novo</button>' : '') +
      '<button class="btn btn-sm btn-light" type="button" data-fb="close">Entendi</button></div>';
    f.hidden = false;
    f.querySelector('[data-fb="close"]').addEventListener('click', hideFeedback);
    var r = f.querySelector('[data-fb="retry"]');
    if (r) r.addEventListener('click', function () { resetExecution(); });
  }
  function hideFeedback() { var f = $('feedback'); f.hidden = true; f.innerHTML = ''; }

  /* ---------- Vitória ---------- */
  function onSuccess(res, program) {
    var lv = app.level;
    var steps = res.executed;
    var blocks = Engine.countBlocks(program);
    var stars = Engine.stars(steps, app.par);
    var prevStars = Storage.starsOf(lv.id);
    var wasDone = Storage.isDone(lv.id);
    Storage.complete(lv.id, { stars: stars, steps: steps, blocks: blocks });
    setState('done');
    updateLevelStars();
    editor.clearHighlight();
    setStatus('<span class="dot good"></span><b>Objetivo alcançado!</b> ' + steps + ' comandos executados.');
    Sfx.win();
    var pt = board.heroScreenPoint();
    FX.burst(pt.x, pt.y, 90);
    var info = { level: lv, steps: steps, blocks: blocks, stars: stars, prevStars: prevStars, firstTime: !wasDone, usedRepeat: Engine.usesRepeat(program) };
    setTimeout(function () {
      if (lv.id === Levels.count) showFinale(info); else showResult(info);
    }, Storage.prefs().reducedMotion ? 200 : 900);
  }

  function showResult(info) {
    var lv = info.level;
    var two = Engine.twoStarLimit(app.par);
    var lines = '<p class="res-msg good">' + Engine.MSG.success + '</p>';
    if (info.usedRepeat) lines += '<p class="res-msg purple">' + Engine.MSG.repeat + '</p>';
    var tip = '';
    if (info.stars < 3) {
      tip = '<div class="res-tip">' + ICON.bulb + '<span>Para conquistar 3 estrelas, tente chegar ao objetivo executando até <b>' + app.par + ' comandos</b>' +
        (info.stars < 2 ? ' (com até ' + two + ' você ganha 2 estrelas)' : '') + '. Procure curvas ou passos desnecessários!</span></div>';
    } else {
      tip = '<div class="res-tip gold">' + ICON.star + '<span>Eficiência máxima! Você atingiu a referência de ' + app.par + ' comandos.</span></div>';
    }
    if (lv.blocks.indexOf('repeat') >= 0 && info.blocks > app.refBlocks) {
      tip += '<div class="res-tip purple">' + CQ.Editor.ICONS.repeat + '<span><b>Desafio extra:</b> com o REPETIR, dá para montar este algoritmo usando só ' + app.refBlocks + ' blocos. Você usou ' + info.blocks + '.</span></div>';
    } else if (lv.blocks.indexOf('repeat') >= 0 && info.usedRepeat) {
      tip += '<div class="res-tip purple">' + CQ.Editor.ICONS.repeat + '<span><b>Código compacto!</b> Seu algoritmo usou apenas ' + info.blocks + ' blocos.</span></div>';
    }
    var world = Levels.worldOf(lv.id);
    var worldDone = lv.id === world.levels[1] && info.firstTime;
    var next = Levels.WORLDS[world.id];
    var banner = worldDone && next ? '<div class="world-banner world-' + next.key + '"><small>MUNDO ' + world.id + ' CONCLUÍDO!</small><strong>Novo mundo desbloqueado: ' + next.name + '</strong><span>' + next.description + '</span></div>' : '';
    var body = '<div class="res-stars">' + UI.starsHTML(info.stars, 3, 'big-stars animate') + '</div>' +
      '<p class="res-sub">' + Engine.MSG.complete + '</p>' + banner + lines +
      '<div class="res-stats"><div><small>Comandos executados</small><strong>' + info.steps + '</strong></div>' +
      '<div><small>Referência ★★★</small><strong>até ' + app.par + '</strong></div>' +
      '<div><small>Blocos usados</small><strong>' + info.blocks + '</strong></div></div>' + tip +
      (info.prevStars > info.stars ? '<p class="res-note">Seu melhor resultado nesta fase continua salvo: ' + info.prevStars + ' estrela(s).</p>' : '');
    var m = UI.modal({
      kicker: 'FASE ' + pad(lv.id) + ' · ' + lv.name.toUpperCase(), title: 'Fase concluída!', className: 'modal-result', body: body, closeOnBackdrop: false,
      actions: [
        { label: 'JOGAR DE NOVO', cls: 'btn-ghost', icon: 'reset', onClick: function () { resetExecution(true); } },
        { label: 'MAPA', cls: 'btn-ghost', icon: 'map', onClick: function () { showMap(); } },
        { label: 'PRÓXIMA FASE', cls: 'btn-primary', icon: 'next', id: 'btnNext', onClick: function () { openLevel(lv.id + 1); } }
      ]
    });
    var starEls = m.el.querySelectorAll('.big-stars .star.on');
    for (var i = 0; i < starEls.length; i++) (function (k) { setTimeout(function () { Sfx.star(k); }, 250 + k * 260); })(i);
  }

  function showFinale(info) {
    var total = Storage.totalStars();
    var ov = document.createElement('div');
    ov.className = 'finale';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-label', 'Conclusão do jogo');
    ov.innerHTML = '<div class="finale-rays" aria-hidden="true"></div>' +
      '<div class="finale-card">' +
      '<div class="finale-art"><svg viewBox="-80 -90 160 140" aria-hidden="true">' + Art.defs() + '<g transform="translate(0 -10) scale(1.5)">' + Art.goal('portal', 'core', 30) + '</g>' +
      '<g class="hero cheer" data-dir="S" transform="translate(0 18) scale(.75)">' + Art.hero() + '</g></svg></div>' +
      '<small class="kicker">FASE 30 CONCLUÍDA</small>' +
      '<h2>PARABÉNS, MESTRE DOS ALGORITMOS!</h2>' +
      '<p>LUMI atravessou o Portal do Código Mestre! Você dominou sequências, orientação espacial e estruturas de repetição.</p>' +
      '<div class="finale-stats"><div><strong>' + Storage.doneCount() + '/30</strong><small>fases concluídas</small></div><div><strong>' + total + '/90</strong><small>estrelas conquistadas</small></div><div><strong>' + info.stars + '★</strong><small>na fase final</small></div></div>' +
      '<p class="finale-cert">Certificado de conclusão — CODE QUEST: Desafio dos Algoritmos</p>' +
      '<div class="finale-actions"><button class="btn btn-ghost" type="button" data-f="result">VER RESULTADO DA FASE</button><button class="btn btn-ghost" type="button" data-f="map">MAPA</button><button class="btn btn-primary" type="button" data-f="home">TELA INICIAL</button></div>' +
      '</div>';
    document.body.appendChild(ov);
    Sfx.fanfare();
    FX.fireworks(5200);
    setTimeout(function () { FX.rain(140); }, 600);
    function close() { FX.stop(); if (ov.parentNode) ov.parentNode.removeChild(ov); }
    ov.querySelector('[data-f="result"]').addEventListener('click', function () { close(); showResult(info); });
    ov.querySelector('[data-f="map"]').addEventListener('click', function () { close(); showMap(); });
    ov.querySelector('[data-f="home"]').addEventListener('click', function () { close(); goTitle(); });
    setTimeout(function () { var b = ov.querySelector('[data-f="home"]'); if (b) b.focus(); }, 50);
  }

  /* ================= AJUDA ================= */
  function showHelp() {
    var lv = app.level;
    if (!lv) return;
    var m;
    function body() {
      var h = '<p class="help-lead">As dicas ajudam você a pensar — a solução é sua! Abra uma de cada vez.</p><ol class="hints">';
      for (var i = 0; i < lv.hints.length; i++) {
        h += i < app.hint ? '<li class="hint open"><span class="hint-n">Dica ' + (i + 1) + '</span><p>' + lv.hints[i] + '</p></li>'
          : '<li class="hint closed"><span class="hint-n">Dica ' + (i + 1) + '</span><p>' + ICON.lock + ' Ainda escondida</p></li>';
      }
      h += '</ol><div class="legend"><h3>Lembre-se</h3><ul>' +
        '<li><span class="mini-blk blk-forward">' + CQ.Editor.ICONS.forward + 'AVANÇAR</span> anda 1 casa para onde LUMI está olhando.</li>' +
        (lv.blocks.indexOf('left') >= 0 ? '<li><span class="mini-blk blk-left">' + CQ.Editor.ICONS.left + 'ESQUERDA</span> e <span class="mini-blk blk-right">' + CQ.Editor.ICONS.right + 'DIREITA</span> só giram, não andam.</li>' :
          lv.blocks.indexOf('right') >= 0 ? '<li><span class="mini-blk blk-right">' + CQ.Editor.ICONS.right + 'DIREITA</span> só gira, não anda.</li>' : '') +
        (lv.blocks.indexOf('repeat') >= 0 ? '<li><span class="mini-blk blk-repeat">' + CQ.Editor.ICONS.repeat + 'REPETIR</span> executa os blocos de dentro várias vezes, até o FIM DA REPETIÇÃO.</li>' : '') +
        '<li>A seta azul no chão mostra a direção do personagem. Use <b>PAUSAR</b> para acompanhar com calma.</li></ul></div>';
      return h;
    }
    m = UI.modal({
      kicker: 'FASE ' + pad(lv.id) + ' · ' + lv.name, title: 'Ajuda', className: 'modal-help', body: body(),
      actions: [
        { label: app.hint < lv.hints.length ? 'MOSTRAR DICA ' + (app.hint + 1) : 'TODAS AS DICAS ABERTAS', cls: 'btn-primary', icon: 'bulb', id: 'btnNextHint',
          onClick: function () {
            if (app.hint < lv.hints.length) app.hint++;
            m.body.innerHTML = body();
            var b = document.getElementById('btnNextHint');
            b.innerHTML = '<span class="ico">' + ICON.bulb + '</span>' + (app.hint < lv.hints.length ? 'MOSTRAR DICA ' + (app.hint + 1) : 'TODAS AS DICAS ABERTAS');
            b.disabled = app.hint >= lv.hints.length;
            return false;
          } },
        { label: 'VOLTAR', cls: 'btn-ghost' }
      ]
    });
    if (app.hint >= lv.hints.length) document.getElementById('btnNextHint').disabled = true;
  }

  /* ================= COMO JOGAR ================= */
  function showHowTo() {
    var I = CQ.Editor.ICONS;
    var body = '<div class="howto">' +
      '<div class="how-step"><span class="how-n">1</span><div><h3>Observe o mapa</h3><p>Veja onde LUMI está, para onde a <b>seta azul</b> aponta e onde está o objetivo. Conte as casas do caminho.</p></div></div>' +
      '<div class="how-step"><span class="how-n">2</span><div><h3>Monte o algoritmo</h3><p><b>Arraste</b> os blocos da caixa BLOCOS para a área SEU ALGORITMO (ou <b>toque</b> neles). Arraste para reorganizar. Para remover, toque no × ou arraste o bloco de volta para a caixa de blocos.</p></div></div>' +
      '<div class="how-step"><span class="how-n">3</span><div><h3>Execute e observe</h3><p>Clique em <b>EXECUTAR</b>. Cada bloco brilha quando é executado. Use <b>PAUSAR</b>, <b>CONTINUAR</b> e <b>REINICIAR EXECUÇÃO</b> para analisar.</p></div></div>' +
      '<div class="how-step"><span class="how-n">4</span><div><h3>Ganhe estrelas</h3><p>★ chegou ao objetivo · ★★ solução mais eficiente · ★★★ atingiu a referência da fase. Você pode usar quantos blocos quiser!</p></div></div>' +
      '</div><div class="legend"><h3>Os blocos</h3><ul>' +
      '<li><span class="mini-blk blk-forward">' + I.forward + 'AVANÇAR</span> move 1 casa para a frente.</li>' +
      '<li><span class="mini-blk blk-left">' + I.left + 'VIRAR À ESQUERDA</span> gira 90° no sentido anti-horário, sem andar.</li>' +
      '<li><span class="mini-blk blk-right">' + I.right + 'VIRAR À DIREITA</span> gira 90° no sentido horário, sem andar.</li>' +
      '<li><span class="mini-blk blk-repeat">' + I.repeat + 'REPETIR [N] VEZES</span> repete os blocos encaixados dentro dele (de 2 a 10 vezes). A faixa <b>FIM DA REPETIÇÃO</b> mostra onde a estrutura termina.</li>' +
      '</ul><p class="legend-note">Dica: toque no cabeçalho de um REPETIR para selecioná-lo; depois, tocar em um bloco da caixa o coloca dentro dele. No teclado, use Tab, Enter, Delete e Alt+↑/↓.</p></div>';
    UI.modal({ title: 'Como jogar', kicker: 'CODE QUEST', className: 'modal-how', body: body, actions: [{ label: 'ENTENDI!', cls: 'btn-primary' }] });
  }

  /* ================= OPÇÕES ================= */
  function showOptions() {
    var inGame = document.getElementById('screen-game').classList.contains('is-active') && app.level;
    var p = Storage.prefs();
    var m;
    function sw(id, on, label, desc, ico) {
      return '<label class="opt-row"><span class="opt-ico">' + ICON[ico] + '</span><span class="opt-text"><strong>' + label + '</strong><small>' + desc + '</small></span>' +
        '<input type="checkbox" class="switch" id="' + id + '"' + (on ? ' checked' : '') + '></label>';
    }
    var body = '<div class="opt-group"><h3>Jogo</h3>' +
      sw('optSound', p.sound, 'Sons', 'Efeitos sonoros ao executar e ao vencer.', 'sound') +
      sw('optMotion', p.reducedMotion, 'Animações reduzidas', 'Menos movimento na tela (personagem ainda anda passo a passo).', 'motion') +
      '<div class="opt-row"><span class="opt-ico">' + ICON.speed + '</span><span class="opt-text"><strong>Velocidade da execução</strong><small>Ritmo dos movimentos do personagem.</small></span>' +
      '<div class="seg" role="group" aria-label="Velocidade">' + SPEED_ORDER.map(function (k) { return '<button type="button" class="seg-btn' + (p.speed === k ? ' on' : '') + '" data-speed="' + k + '">' + SPEEDS[k].label + '</button>'; }).join('') + '</div></div>' +
      '</div><div class="opt-group"><h3>Atalhos</h3><div class="opt-buttons">' +
      (inGame ? '<button type="button" class="btn btn-ghost" id="optRestartLevel">' + ICON.reset + 'Reiniciar fase atual</button>' : '') +
      '<button type="button" class="btn btn-ghost" id="optHowTo">' + ICON.help + 'Consultar instruções</button></div></div>' +
      '<div class="opt-info">' + ICON.info + '<p><b>Onde fica o progresso?</b> O progresso é salvo automaticamente <b>neste dispositivo e neste navegador</b>. Se o estudante usar outro dispositivo ou limpar os dados do navegador, o progresso não será compartilhado. Não há cadastro nem coleta de dados pessoais.</p></div>' +
      '<div class="opt-group danger-zone"><h3>Professor(a)</h3><p class="opt-small">Antes de uma nova turma usar este computador, apague o progresso salvo.</p>' +
      '<button type="button" class="btn btn-danger" id="optReset">' + ICON.trash + 'REINICIAR PROGRESSO PARA OUTRA TURMA</button></div>';
    m = UI.modal({ title: 'Opções', kicker: 'CONFIGURAÇÕES', className: 'modal-options', body: body, actions: [{ label: 'FECHAR', cls: 'btn-primary' }] });
    var el = m.el;
    el.querySelector('#optSound').addEventListener('change', function (e) { Storage.setPref('sound', e.target.checked); applyPrefs(); Sfx.click(); });
    el.querySelector('#optMotion').addEventListener('change', function (e) { Storage.setPref('reducedMotion', e.target.checked); applyPrefs(); });
    Array.prototype.forEach.call(el.querySelectorAll('.seg-btn'), function (b) {
      b.addEventListener('click', function () {
        Storage.setPref('speed', b.getAttribute('data-speed')); applyPrefs();
        Array.prototype.forEach.call(el.querySelectorAll('.seg-btn'), function (x) { x.classList.toggle('on', x === b); });
      });
    });
    var rl = el.querySelector('#optRestartLevel');
    if (rl) rl.addEventListener('click', function () {
      UI.confirm({ title: 'Reiniciar fase atual', text: 'Deseja retirar todos os blocos desta fase e voltar LUMI para o início? Suas estrelas continuam salvas.', okLabel: 'SIM, REINICIAR FASE', cancelLabel: 'CANCELAR' })
        .then(function (ok) { if (ok) { m.close(); resetExecution(true); editor.clear(); app.hint = 0; UI.toast('Fase reiniciada.'); } });
    });
    el.querySelector('#optHowTo').addEventListener('click', function () { showHowTo(); });
    el.querySelector('#optReset').addEventListener('click', function () {
      UI.confirm({
        title: 'Reiniciar progresso', danger: true,
        text: 'Tem certeza de que deseja apagar o progresso salvo? Essa ação apagará as fases concluídas e todas as estrelas conquistadas neste dispositivo.',
        okLabel: 'SIM, REINICIAR', cancelLabel: 'CANCELAR'
      }).then(function (ok) {
        if (!ok) return;
        stopExecution();
        Storage.resetAll();
        Storage.load();
        UI.closeAll();
        applyPrefs();
        app.level = null;
        goTitle();
        UI.toast('Progresso apagado. Tudo pronto para uma nova turma!', 'good');
      });
    });
  }

  /* ================= LIMPAR PROGRAMA ================= */
  function clearProgram() {
    if (!editor.program.length) { UI.toast('A área de programação já está vazia.'); return; }
    UI.confirm({ title: 'Limpar programa', text: 'Deseja retirar todos os blocos da área de programação?', okLabel: 'SIM, LIMPAR', cancelLabel: 'CANCELAR' })
      .then(function (ok) { if (ok) { resetExecution(true); editor.clear(); Sfx.remove(); maybeTutorial(); } });
  }

  function cycleSpeed() {
    var p = Storage.prefs();
    var next = SPEED_ORDER[(SPEED_ORDER.indexOf(p.speed) + 1) % SPEED_ORDER.length];
    Storage.setPref('speed', next);
    applyPrefs();
    UI.toast('Velocidade: ' + SPEEDS[next].label);
  }

  /* ================= INICIALIZAÇÃO ================= */
  function init() {
    Storage.load();
    Art.injectDefs();
    UI.fillIcons(document);
    $('titleBg').innerHTML = Art.titleScene();
    $('titleHero').innerHTML = Art.heroBadge(200);
    board = new CQ.Board($('boardWrap'));
    editor = new CQ.Editor({
      palette: $('palette'), workspace: $('workspace'), rootList: $('rootList'), trash: $('toolbox'), sfx: Sfx,
      onLocked: function () { UI.toast('Pause ou reinicie a execução para editar o algoritmo.'); },
      onChange: function (kind) {
        if (kind !== 'target' && app.level) Storage.setProgram(app.level.id, editor.getProgram());
        updateCounters();
        if (kind !== 'target' && kind !== 'count' && app.tutorial && editor.program.length) stopTutorial();
        if (kind !== 'target' && app.state === 'done') resetExecution(true);
      }
    });
    applyPrefs();
    renderTitle();

    $('btnPlay').addEventListener('click', function () { Sfx.unlock(); Sfx.click(); showMap(); });
    $('btnContinue').addEventListener('click', function () { Sfx.unlock(); Sfx.click(); openLevel(continueTarget()); });
    $('btnHow').addEventListener('click', showHowTo);
    $('btnOptions').addEventListener('click', showOptions);
    $('mapHome').addEventListener('click', goTitle);
    $('mapOptions').addEventListener('click', showOptions);
    $('gameMap').addEventListener('click', showMap);
    $('gameOptions').addEventListener('click', showOptions);
    $('gameHelp').addEventListener('click', showHelp);
    $('btnRun').addEventListener('click', run);
    $('btnPause').addEventListener('click', pauseOrContinue);
    $('btnReset').addEventListener('click', function () { resetExecution(); });
    $('btnClear').addEventListener('click', clearProgram);
    $('btnSpeed').addEventListener('click', cycleSpeed);
    $('mapWorlds').addEventListener('click', function (e) {
      var n = e.target.closest('.node');
      if (!n) return;
      var id = +n.getAttribute('data-level');
      if (n.classList.contains('locked')) { UI.toast('Fase bloqueada: conclua a fase ' + pad(id - 1) + ' primeiro.'); return; }
      Sfx.click();
      openLevel(id);
    });
    window.addEventListener('resize', function () { if (app.tutorial) app.tutorial.place(); });
    document.addEventListener('pointerdown', function () { Sfx.unlock(); }, { once: true });
    // Atalhos de teclado na fase
    document.addEventListener('keydown', function (e) {
      if (!$('screen-game').classList.contains('is-active') || UI.stackSize()) return;
      if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); run(); }
    });
    // API mínima para os testes automatizados (não exposta na interface)
    window.CQ.App = { openLevel: openLevel, showMap: showMap, goTitle: goTitle, state: function () { return app.state; }, editor: function () { return editor; }, level: function () { return app.level; } };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
