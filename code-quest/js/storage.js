/* CODE QUEST — Salvamento local (localStorage)
 * Todos os dados do jogo ficam em chaves que começam com "codequest." — o reset apaga só essas chaves.
 */
(function (root) {
  'use strict';
  var CQ = (root.CQ = root.CQ || {});
  var PREFIX = 'codequest.';
  var KEY = PREFIX + 'save.v1';
  var TOTAL = 30;

  function storage() {
    try { return root.localStorage || null; } catch (e) { return null; }
  }

  function prefersReducedMotion() {
    try { return !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; }
  }

  function defaults() {
    return {
      version: 1,
      levels: {},       // { "1": { done, stars, bestSteps, bestBlocks, attempts } }
      programs: {},     // rascunho do algoritmo de cada fase
      lastLevel: null,  // última fase acessada
      seen: {},         // fases cuja introdução já foi vista
      prefs: { sound: true, reducedMotion: prefersReducedMotion(), speed: 'normal' },
      finished: false
    };
  }

  var data = defaults();

  function load() {
    data = defaults();
    var s = storage();
    if (!s) return data;
    try {
      var raw = s.getItem(KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          data.levels = parsed.levels && typeof parsed.levels === 'object' ? parsed.levels : {};
          data.programs = parsed.programs && typeof parsed.programs === 'object' ? parsed.programs : {};
          data.lastLevel = parsed.lastLevel || null;
          data.seen = parsed.seen || {};
          data.finished = !!parsed.finished;
          if (parsed.prefs) {
            if (typeof parsed.prefs.sound === 'boolean') data.prefs.sound = parsed.prefs.sound;
            if (typeof parsed.prefs.reducedMotion === 'boolean') data.prefs.reducedMotion = parsed.prefs.reducedMotion;
            if (['slow', 'normal', 'fast'].indexOf(parsed.prefs.speed) >= 0) data.prefs.speed = parsed.prefs.speed;
          }
        }
      }
    } catch (e) { /* dados corrompidos: começa do zero sem quebrar o jogo */ }
    return data;
  }

  function save() {
    var s = storage();
    if (!s) return false;
    try { s.setItem(KEY, JSON.stringify(data)); return true; } catch (e) { return false; }
  }

  function levelState(id) { return data.levels[id] || null; }
  function isDone(id) { var l = data.levels[id]; return !!(l && l.done); }
  function isUnlocked(id) { return id === 1 || isDone(id - 1) || isDone(id); }
  function starsOf(id) { var l = data.levels[id]; return l ? l.stars || 0 : 0; }

  function totalStars(from, to) {
    var t = 0;
    for (var i = from || 1; i <= (to || TOTAL); i++) t += starsOf(i);
    return t;
  }
  function doneCount() { var c = 0; for (var i = 1; i <= TOTAL; i++) if (isDone(i)) c++; return c; }

  /** Primeira fase desbloqueada e ainda não concluída (a "fase atual"). */
  function currentLevel() {
    for (var i = 1; i <= TOTAL; i++) if (!isDone(i)) return i;
    return TOTAL;
  }

  function hasProgress() {
    return doneCount() > 0 || !!data.lastLevel;
  }

  function complete(id, result) {
    var prev = data.levels[id] || { done: false, stars: 0, bestSteps: null, bestBlocks: null, attempts: 0 };
    var improved = !prev.done || result.stars > prev.stars;
    prev.done = true;
    prev.stars = Math.max(prev.stars || 0, result.stars);
    prev.bestSteps = prev.bestSteps == null ? result.steps : Math.min(prev.bestSteps, result.steps);
    prev.bestBlocks = prev.bestBlocks == null ? result.blocks : Math.min(prev.bestBlocks, result.blocks);
    data.levels[id] = prev;
    if (id === TOTAL) data.finished = true;
    save();
    return { improved: improved, state: prev };
  }

  function countAttempt(id) {
    var prev = data.levels[id] || { done: false, stars: 0, bestSteps: null, bestBlocks: null, attempts: 0 };
    prev.attempts = (prev.attempts || 0) + 1;
    data.levels[id] = prev;
    save();
  }

  function setLast(id) { data.lastLevel = id; save(); }
  function setSeen(id) { data.seen[id] = true; save(); }
  function wasSeen(id) { return !!data.seen[id]; }
  function getProgram(id) { return data.programs[id] || null; }
  function setProgram(id, program) { data.programs[id] = program; save(); }
  function prefs() { return data.prefs; }
  function setPref(k, v) { data.prefs[k] = v; save(); }

  /** Apaga SOMENTE as chaves do CODE QUEST (prefixo "codequest."). */
  function resetAll() {
    var s = storage();
    if (s) {
      try {
        var keys = [];
        for (var i = 0; i < s.length; i++) { var k = s.key(i); if (k && k.indexOf(PREFIX) === 0) keys.push(k); }
        keys.forEach(function (k) { s.removeItem(k); });
      } catch (e) { /* ignora */ }
    }
    data = defaults();
  }

  var Storage = {
    PREFIX: PREFIX, KEY: KEY,
    load: load, save: save, resetAll: resetAll,
    levelState: levelState, isDone: isDone, isUnlocked: isUnlocked, starsOf: starsOf,
    totalStars: totalStars, doneCount: doneCount, currentLevel: currentLevel, hasProgress: hasProgress,
    complete: complete, countAttempt: countAttempt,
    setLast: setLast, getLast: function () { return data.lastLevel; },
    setSeen: setSeen, wasSeen: wasSeen, getProgram: getProgram, setProgram: setProgram,
    prefs: prefs, setPref: setPref, isFinished: function () { return data.finished; },
    _data: function () { return data; }
  };
  CQ.Storage = Storage;
  if (typeof module !== 'undefined' && module.exports) module.exports = Storage;
})(typeof window !== 'undefined' ? window : globalThis);
