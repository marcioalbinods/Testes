/* Validação automática das 30 fases: todas jogáveis, diferentes e com solução de referência ótima. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../js/engine.js');
const L = require('../js/levels.js');

const WALK = new Set(['.', 'S', 'G', '=', 'D', ':']);
const VALID = new Set(['.', 'S', 'G', '=', 'D', ':', '#', '~', 'X']);
const ALLOWED_BLOCKS = new Set(['forward', 'left', 'right', 'repeat']);

test('existem exatamente 30 fases, numeradas de 1 a 30', () => {
  assert.equal(L.LEVELS.length, 30);
  L.LEVELS.forEach((lv, i) => assert.equal(lv.id, i + 1));
});

test('três mundos com dez fases cada', () => {
  assert.equal(L.WORLDS.length, 3);
  for (const w of L.WORLDS) {
    const ls = L.LEVELS.filter((l) => l.world === w.id);
    assert.equal(ls.length, 10, w.name);
    assert.deepEqual([ls[0].id, ls[9].id], w.levels);
  }
});

test('todos os mapas são diferentes', () => {
  const seen = new Map();
  for (const lv of L.LEVELS) {
    const key = lv.map.join('|') + lv.dir;
    assert.ok(!seen.has(key), `Fase ${lv.id} igual à fase ${seen.get(key)}`);
    seen.set(key, lv.id);
  }
});

for (const lv of L.LEVELS) {
  test(`Fase ${String(lv.id).padStart(2, '0')} — ${lv.name}`, () => {
    // 1. metadados obrigatórios
    for (const k of ['name', 'story', 'instruction', 'goal', 'goalLabel', 'dir', 'map', 'blocks', 'hints', 'ref']) assert.ok(lv[k], `campo ${k}`);
    assert.equal(lv.hints.length, 3, 'três dicas progressivas');
    assert.ok(['N', 'E', 'S', 'W'].includes(lv.dir));
    lv.blocks.forEach((b) => assert.ok(ALLOWED_BLOCKS.has(b), 'bloco permitido: ' + b));
    // 2. mapa bem formado
    const w = lv.map[0].length;
    lv.map.forEach((row) => { assert.equal(row.length, w); [...row].forEach((c) => assert.ok(VALID.has(c), `caractere inválido "${c}"`)); });
    const map = E.parseMap(lv);
    assert.ok(map.w >= 5 && map.h >= 5);
    // 3. o objetivo é alcançável
    const sol = E.solve(lv);
    assert.ok(sol, 'existe pelo menos uma solução');
    assert.ok(sol.cost > 0);
    // 4. a solução encontrada pelo solucionador realmente funciona no interpretador
    const ops = sol.ops.map((o) => ({ F: 'forward', L: 'left', R: 'right' }[o]));
    const r1 = E.run(lv, ops.map((t) => E.makeNode(t)));
    assert.equal(r1.outcome, 'success');
    // 5. a solução de referência usa apenas os blocos da fase, chega ao objetivo e é ótima (3 estrelas possíveis)
    const ref = E.parseDSL(lv.ref);
    const used = new Set();
    (function walk(list) { list.forEach((n) => { used.add(n.type); if (n.children) walk(n.children); }); })(ref);
    used.forEach((t) => assert.ok(lv.blocks.includes(t), `referência usa bloco indisponível: ${t}`));
    const r2 = E.run(lv, ref);
    assert.equal(r2.outcome, 'success', 'referência alcança o objetivo');
    assert.equal(r2.executed, sol.cost, 'referência atinge a eficiência máxima');
    assert.equal(E.stars(r2.executed, sol.cost), 3);
    // 6. não existe atalho atravessando paredes: toda casa visitada é caminhável
    r2.events.filter((e) => e.type !== 'turn').forEach((e) => assert.ok(WALK.has(map.cells[e.to.y][e.to.x])));
    // 7. o objetivo não está na posição inicial
    assert.ok(!(map.start.x === map.goal.x && map.start.y === map.goal.y));
  });
}

test('progressão de blocos: AVANÇAR → curvas → REPETIR', () => {
  assert.deepEqual(L.get(1).blocks, ['forward']);
  assert.ok(L.get(3).blocks.includes('right'));
  assert.ok(L.get(4).blocks.includes('left'));
  assert.ok(!L.get(12).blocks.includes('repeat'));
  for (let i = 13; i <= 30; i++) assert.ok(L.get(i).blocks.includes('repeat'), 'REPETIR na fase ' + i);
});

test('fases com REPETIR têm referência compacta (repetição simplifica)', () => {
  for (let i = 13; i <= 30; i++) {
    const lv = L.get(i);
    const ref = E.parseDSL(lv.ref);
    if (!E.usesRepeat(ref)) continue;
    assert.ok(E.countBlocks(ref) < E.solve(lv).cost, `fase ${i}: REPETIR reduz a quantidade de blocos`);
  }
});

test('dificuldade cresce: fase final é a mais longa dos últimos mundos', () => {
  const cost = (id) => E.solve(L.get(id)).cost;
  assert.ok(cost(1) < cost(5) && cost(5) < cost(10));
  assert.ok(cost(30) >= 60);
});
