/* CODE QUEST — Motor do jogo
 * Interpretador de blocos, simulação de movimentos, solucionador (BFS),
 * cálculo de estrelas e diagnóstico pedagógico.
 * Funciona no navegador (window.CQ.Engine) e no Node (module.exports) para os testes.
 */
(function (root) {
  'use strict';
  var CQ = (root.CQ = root.CQ || {});

  var DIRS = ['N', 'E', 'S', 'W'];
  var DX = [0, 1, 0, -1];
  var DY = [-1, 0, 1, 0];
  var WALKABLE = { '.': 1, S: 1, G: 1, '=': 1, D: 1, ':': 1 };
  var LIMITS = { minRepeat: 2, maxRepeat: 10, maxSteps: 2000, maxDepth: 6 };
  var TYPES = { forward: 'F', left: 'L', right: 'R', repeat: 'REP' };

  var idCounter = 0;
  function newId() {
    idCounter += 1;
    return 'b' + idCounter.toString(36) + Math.random().toString(36).slice(2, 6);
  }

  function dirIndex(d) {
    if (typeof d === 'number') return ((d % 4) + 4) % 4;
    var i = DIRS.indexOf(String(d).toUpperCase());
    if (i < 0) throw new Error('Direção inválida: ' + d);
    return i;
  }
  function turnLeft(d) { return (d + 3) % 4; }
  function turnRight(d) { return (d + 1) % 4; }

  /* ---------- Mapa ---------- */
  function parseMap(level) {
    var rows = level.map;
    var h = rows.length;
    var w = rows[0].length;
    var start = null;
    var goal = null;
    var cells = [];
    for (var y = 0; y < h; y++) {
      if (rows[y].length !== w) throw new Error('Fase ' + level.id + ': linha ' + y + ' com largura diferente');
      cells.push(rows[y].split(''));
      for (var x = 0; x < w; x++) {
        var c = rows[y][x];
        if (c === 'S') { if (start) throw new Error('Fase ' + level.id + ': mais de um início'); start = { x: x, y: y }; }
        if (c === 'G') { if (goal) throw new Error('Fase ' + level.id + ': mais de um objetivo'); goal = { x: x, y: y }; }
      }
    }
    if (!start) throw new Error('Fase ' + level.id + ': sem início (S)');
    if (!goal) throw new Error('Fase ' + level.id + ': sem objetivo (G)');
    start.dir = dirIndex(level.dir);
    return { w: w, h: h, cells: cells, start: start, goal: goal };
  }

  function isWalkable(map, x, y) {
    if (x < 0 || y < 0 || x >= map.w || y >= map.h) return false;
    return !!WALKABLE[map.cells[y][x]];
  }

  /* ---------- Programa (árvore de blocos) ---------- */
  function clampCount(n) {
    n = parseInt(n, 10);
    if (isNaN(n)) n = 3;
    return Math.max(LIMITS.minRepeat, Math.min(LIMITS.maxRepeat, n));
  }

  function makeNode(type, count) {
    var n = { id: newId(), type: type };
    if (type === 'repeat') { n.count = clampCount(count == null ? 3 : count); n.children = []; }
    return n;
  }

  /** Limpa e valida um programa vindo do armazenamento local. */
  function sanitize(program, depth) {
    depth = depth || 0;
    if (!Array.isArray(program) || depth > LIMITS.maxDepth) return [];
    var out = [];
    for (var i = 0; i < program.length && i < 400; i++) {
      var n = program[i];
      if (!n || !TYPES[n.type]) continue;
      var m = { id: typeof n.id === 'string' && n.id ? n.id : newId(), type: n.type };
      if (n.type === 'repeat') { m.count = clampCount(n.count); m.children = sanitize(n.children, depth + 1); }
      out.push(m);
    }
    return out;
  }

  function cloneProgram(program) { return sanitize(JSON.parse(JSON.stringify(program || []))); }

  /** Converte a árvore de blocos em uma lista plana de comandos primitivos. */
  function compile(program) {
    var steps = [];
    var error = null;
    function walk(list, loops, depth) {
      if (error) return;
      if (depth > LIMITS.maxDepth) { error = 'too-deep'; return; }
      for (var i = 0; i < list.length; i++) {
        var n = list[i];
        if (error) return;
        if (n.type === 'repeat') {
          var count = clampCount(n.count);
          for (var k = 0; k < count; k++) {
            walk(n.children || [], loops.concat([{ id: n.id, iter: k + 1, count: count }]), depth + 1);
            if (error) return;
          }
        } else if (TYPES[n.type]) {
          if (steps.length >= LIMITS.maxSteps) { error = 'too-long'; return; }
          steps.push({ op: TYPES[n.type], blockId: n.id, loops: loops });
        }
      }
    }
    walk(program || [], [], 0);
    return { steps: error ? [] : steps, error: error };
  }

  function countBlocks(program) {
    var c = 0;
    (function walk(list) {
      for (var i = 0; i < list.length; i++) { c++; if (list[i].type === 'repeat') walk(list[i].children || []); }
    })(program || []);
    return c;
  }

  function usesRepeat(program) {
    return (program || []).some(function (n) { return n.type === 'repeat'; });
  }

  function hasEmptyRepeat(program) {
    return (program || []).some(function (n) {
      return n.type === 'repeat' && (!n.children || n.children.length === 0 || hasEmptyRepeat(n.children));
    });
  }

  function usedTypes(program, acc) {
    acc = acc || {};
    (program || []).forEach(function (n) { acc[n.type] = true; if (n.children) usedTypes(n.children, acc); });
    return acc;
  }

  /* ---------- Simulação ---------- */
  function simulate(map, steps) {
    var x = map.start.x, y = map.start.y, d = map.start.dir;
    var events = [];
    var outcome = 'incomplete';
    if (!steps.length) return { events: events, outcome: 'empty', executed: 0, final: { x: x, y: y, dir: d } };
    for (var i = 0; i < steps.length; i++) {
      var s = steps[i];
      var from = { x: x, y: y, dir: d };
      if (s.op === 'L') { d = turnLeft(d); events.push({ index: i, step: s, from: from, to: { x: x, y: y, dir: d }, type: 'turn' }); }
      else if (s.op === 'R') { d = turnRight(d); events.push({ index: i, step: s, from: from, to: { x: x, y: y, dir: d }, type: 'turn' }); }
      else {
        var nx = x + DX[d], ny = y + DY[d];
        if (!isWalkable(map, nx, ny)) {
          events.push({ index: i, step: s, from: from, to: from, target: { x: nx, y: ny }, type: 'bump' });
          outcome = 'crash';
          break;
        }
        x = nx; y = ny;
        var reached = x === map.goal.x && y === map.goal.y;
        events.push({ index: i, step: s, from: from, to: { x: x, y: y, dir: d }, type: reached ? 'goal' : 'move' });
        if (reached) { outcome = 'success'; break; }
      }
    }
    return { events: events, outcome: outcome, executed: events.length, final: { x: x, y: y, dir: d } };
  }

  function run(level, program) {
    var map = parseMap(level);
    var compiled = compile(program);
    if (compiled.error) return { map: map, error: compiled.error, events: [], outcome: 'error', executed: 0 };
    var sim = simulate(map, compiled.steps);
    sim.map = map;
    sim.totalSteps = compiled.steps.length;
    return sim;
  }

  /* ---------- Solucionador: menor número de comandos primitivos ---------- */
  function solve(level, from) {
    var map = level.cells ? level : parseMap(level);
    var s = from || map.start;
    var key = function (x, y, d) { return (y * map.w + x) * 4 + d; };
    var prev = {};
    var startKey = key(s.x, s.y, s.dir);
    prev[startKey] = null;
    var queue = [[s.x, s.y, s.dir]];
    var head = 0;
    while (head < queue.length) {
      var cur = queue[head++];
      var cx = cur[0], cy = cur[1], cd = cur[2];
      var ck = key(cx, cy, cd);
      if (cx === map.goal.x && cy === map.goal.y) {
        var ops = [];
        var k = ck;
        while (prev[k]) { ops.push(prev[k].op); k = prev[k].k; }
        ops.reverse();
        return { cost: ops.length, ops: ops };
      }
      var next = [
        [cx, cy, turnLeft(cd), 'L'],
        [cx, cy, turnRight(cd), 'R'],
        [cx + DX[cd], cy + DY[cd], cd, 'F']
      ];
      for (var i = 0; i < next.length; i++) {
        var n = next[i];
        if (n[3] === 'F' && !isWalkable(map, n[0], n[1])) continue;
        var nk = key(n[0], n[1], n[2]);
        if (nk in prev) continue;
        prev[nk] = { k: ck, op: n[3] };
        queue.push(n);
      }
    }
    return null;
  }

  /* ---------- Estrelas ---------- */
  function twoStarLimit(par) { return par + Math.max(2, Math.round(par * 0.2)); }
  function stars(executed, par) {
    if (executed <= par) return 3;
    if (executed <= twoStarLimit(par)) return 2;
    return 1;
  }

  /* ---------- Mini-linguagem para soluções de referência (testes) ---------- */
  function parseDSL(str) {
    var t = String(str).replace(/([{}])/g, ' $1 ').trim().split(/\s+/).filter(Boolean);
    var i = 0;
    function list() {
      var out = [];
      while (i < t.length && t[i] !== '}') {
        var tok = t[i++];
        if (/^\d+$/.test(tok)) {
          if (t[i++] !== '{') throw new Error('DSL: esperado { após ' + tok);
          var node = makeNode('repeat', +tok);
          node.count = +tok;
          node.children = list();
          if (t[i++] !== '}') throw new Error('DSL: esperado }');
          out.push(node);
        } else if (tok === 'F') out.push(makeNode('forward'));
        else if (tok === 'L') out.push(makeNode('left'));
        else if (tok === 'R') out.push(makeNode('right'));
        else throw new Error('DSL: token inválido ' + tok);
      }
      return out;
    }
    var p = list();
    if (i < t.length) throw new Error('DSL: } sobrando');
    return p;
  }

  /* ---------- Diagnóstico pedagógico ---------- */
  var MSG = {
    empty: 'Seu algoritmo está vazio. Arraste blocos da caixa BLOCOS para a área SEU ALGORITMO.',
    emptyRepeat: 'Há um bloco REPETIR vazio. Coloque blocos dentro dele para que ele tenha o que repetir.',
    crash: 'Ops! Parece que encontramos uma parede. Que tal revisar a sequência?',
    direction: 'Observe a direção para a qual seu personagem está olhando.',
    incomplete: 'Não foi dessa vez! Analise o percurso e tente novamente.',
    almost: 'Você chegou perto! Faltam poucos comandos para alcançar o objetivo.',
    success: 'Excelente! Seu algoritmo funcionou!',
    repeat: 'Boa! Você economizou comandos utilizando uma estrutura de repetição.',
    complete: 'Missão cumprida! Você está pensando como um programador!',
    tooLong: 'Esse algoritmo ficou grande demais (mais de ' + LIMITS.maxSteps + ' comandos). Revise os números dos blocos REPETIR.',
    tooDeep: 'Há blocos REPETIR demais um dentro do outro. Simplifique a estrutura.'
  };

  function diagnose(level, program, result) {
    var tips = [];
    var tone = 'warn';
    var title;
    if (result.outcome === 'error') {
      title = 'Vamos ajustar';
      tips.push(result.error === 'too-deep' ? MSG.tooDeep : MSG.tooLong);
    } else if (result.outcome === 'empty') {
      title = 'Vamos começar!';
      tips.push(hasEmptyRepeat(program) ? MSG.emptyRepeat : MSG.empty);
      tone = 'info';
    } else if (result.outcome === 'success') {
      title = 'Excelente!';
      tone = 'good';
      tips.push(MSG.success);
      if (usesRepeat(program)) tips.push(MSG.repeat);
    } else if (result.outcome === 'crash') {
      title = 'Colisão!';
      tips.push(MSG.crash);
      var last = result.events[result.events.length - 1];
      var p = last.from;
      var canTurn = isWalkable(result.map, p.x + DX[turnLeft(p.dir)], p.y + DY[turnLeft(p.dir)]) ||
        isWalkable(result.map, p.x + DX[turnRight(p.dir)], p.y + DY[turnRight(p.dir)]);
      if (canTurn) tips.push(MSG.direction);
    } else {
      title = 'Quase lá';
      var rest = solve(result.map, result.final);
      var types = usedTypes(program);
      var needsTurn = solve(level).ops.some(function (o) { return o !== 'F'; });
      if (needsTurn && !types.left && !types.right) {
        tips.push(MSG.incomplete);
        tips.push(MSG.direction);
      } else if (rest && rest.cost <= 3) {
        tips.push(MSG.almost);
      } else {
        tips.push(MSG.incomplete);
      }
      if (hasEmptyRepeat(program)) tips.push(MSG.emptyRepeat);
    }
    return { title: title, tips: tips, tone: tone };
  }

  var Engine = {
    DIRS: DIRS, DX: DX, DY: DY, LIMITS: LIMITS, MSG: MSG, TYPES: TYPES,
    dirIndex: dirIndex, turnLeft: turnLeft, turnRight: turnRight,
    parseMap: parseMap, isWalkable: isWalkable,
    makeNode: makeNode, sanitize: sanitize, cloneProgram: cloneProgram, clampCount: clampCount,
    compile: compile, simulate: simulate, run: run, solve: solve,
    countBlocks: countBlocks, usesRepeat: usesRepeat, hasEmptyRepeat: hasEmptyRepeat,
    stars: stars, twoStarLimit: twoStarLimit, parseDSL: parseDSL, diagnose: diagnose, newId: newId
  };
  CQ.Engine = Engine;
  if (typeof module !== 'undefined' && module.exports) module.exports = Engine;
})(typeof window !== 'undefined' ? window : globalThis);
