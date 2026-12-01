/* Testes do interpretador, da movimentação e do sistema de estrelas.
 * Executar: node --test tests/   (Node 18+) */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../js/engine.js');

const OPEN = { id: 't', dir: 'E', map: ['#####', '#S..G', '#.###', '#####'] };
const p = (s) => E.parseDSL(s);

test('AVANÇAR move uma casa na direção do personagem', () => {
  const r = E.run(OPEN, p('F'));
  assert.equal(r.events[0].type, 'move');
  assert.deepEqual([r.final.x, r.final.y, r.final.dir], [2, 1, 1]);
});

test('VIRAR À ESQUERDA gira 90° anti-horário sem mover', () => {
  const r = E.run(OPEN, p('L'));
  assert.equal(r.events[0].type, 'turn');
  assert.deepEqual([r.final.x, r.final.y], [1, 1]);
  assert.equal(r.final.dir, 0); // E -> N
  assert.equal(E.run(OPEN, p('L L')).final.dir, 3); // N -> W
});

test('VIRAR À DIREITA gira 90° horário sem mover', () => {
  const r = E.run(OPEN, p('R'));
  assert.deepEqual([r.final.x, r.final.y, r.final.dir], [1, 1, 2]); // E -> S
  assert.equal(E.run(OPEN, p('R R R R')).final.dir, 1);
});

test('giro nunca é interpretado como movimento', () => {
  const r = E.run(OPEN, p('L R L R R L'));
  assert.ok(r.events.every((e) => e.type === 'turn'));
  assert.deepEqual([r.final.x, r.final.y], [1, 1]);
});

test('colisão com parede interrompe a execução', () => {
  const r = E.run(OPEN, p('L F F F'));
  assert.equal(r.outcome, 'crash');
  assert.equal(r.events.length, 2);
  assert.equal(r.events[1].type, 'bump');
  assert.deepEqual([r.final.x, r.final.y], [1, 1]);
});

test('sair dos limites do mapa conta como colisão', () => {
  const r = E.run({ id: 'b', dir: 'W', map: ['SG'] }, p('F'));
  assert.equal(r.outcome, 'crash');
});

test('alcançar o objetivo conclui e para a execução', () => {
  const r = E.run(OPEN, p('F F F R R'));
  assert.equal(r.outcome, 'success');
  assert.equal(r.executed, 3);
});

test('algoritmo que termina antes do objetivo é "incompleto"', () => {
  assert.equal(E.run(OPEN, p('F')).outcome, 'incomplete');
});

test('programa vazio é detectado', () => {
  assert.equal(E.run(OPEN, []).outcome, 'empty');
  assert.equal(E.run(OPEN, p('3{}')).outcome, 'empty');
});

test('REPETIR executa os blocos internos N vezes', () => {
  const c = E.compile(p('3{F R}'));
  assert.equal(c.steps.length, 6);
  assert.deepEqual(c.steps.map((s) => s.op).join(''), 'FRFRFR');
  assert.equal(c.steps[4].loops[0].iter, 3);
  assert.equal(c.steps[4].loops[0].count, 3);
});

test('REPETIR aninhado é interpretado corretamente', () => {
  const c = E.compile(p('2{3{F} L}'));
  assert.equal(c.steps.map((s) => s.op).join(''), 'FFFLFFFL');
  assert.equal(c.steps[5].loops.length, 2);
  assert.equal(E.compile(p('2{2{2{2{F}}}}')).steps.length, 16);
});

test('quantidade de repetições limitada entre 2 e 10', () => {
  assert.equal(E.clampCount(1), 2);
  assert.equal(E.clampCount(0), 2);
  assert.equal(E.clampCount(99), 10);
  assert.equal(E.clampCount('7'), 7);
  assert.equal(E.clampCount('abc'), 3);
  const n = E.makeNode('repeat', 50);
  assert.equal(n.count, 10);
});

test('proteção contra execução excessiva', () => {
  const huge = p('10{10{10{10{F}}}}');
  const c = E.compile(huge);
  assert.equal(c.error, 'too-long');
  assert.equal(c.steps.length, 0);
  const r = E.run(OPEN, huge);
  assert.equal(r.outcome, 'error');
});

test('proteção contra aninhamento profundo demais', () => {
  let prog = [{ id: 'x', type: 'forward' }];
  for (let i = 0; i < 9; i++) prog = [{ id: 'r' + i, type: 'repeat', count: 2, children: prog }];
  assert.equal(E.compile(prog).error, 'too-deep');
});

test('sanitize remove dados inválidos do armazenamento', () => {
  const s = E.sanitize([{ type: 'forward' }, { type: 'jump' }, null, { type: 'repeat', count: 77, children: [{ type: 'left' }, { type: 'x' }] }]);
  assert.equal(s.length, 2);
  assert.equal(s[1].count, 10);
  assert.equal(s[1].children.length, 1);
  assert.ok(s[0].id);
  assert.deepEqual(E.sanitize('lixo'), []);
});

test('contagem de blocos e uso de repetição', () => {
  assert.equal(E.countBlocks(p('F 3{F L} R')), 5);
  assert.equal(E.usesRepeat(p('F F')), false);
  assert.equal(E.usesRepeat(p('2{F}')), true);
});

test('estrelas: REPETIR conta pelos comandos executados', () => {
  const lvl = { id: 's', dir: 'E', map: ['S.....G'] };
  const a = E.run(lvl, p('F F F F F F'));
  const b = E.run(lvl, p('6{F}'));
  assert.equal(a.executed, 6);
  assert.equal(b.executed, 6);
  assert.equal(E.stars(a.executed, 6), E.stars(b.executed, 6));
});

test('estrelas: 3 na referência, 2 perto, 1 apenas chegando', () => {
  assert.equal(E.stars(10, 10), 3);
  assert.equal(E.stars(9, 10), 3);
  assert.equal(E.stars(12, 10), 2);
  assert.equal(E.stars(13, 10), 1);
  assert.equal(E.stars(500, 10), 1);
  assert.equal(E.twoStarLimit(3), 5);
});

test('solução mais longa continua sendo aceita (sem limite de blocos)', () => {
  const r = E.run(OPEN, p('L R L R F R L F F'));
  assert.equal(r.outcome, 'success');
  assert.equal(E.stars(r.executed, E.solve(OPEN).cost), 1);
});

test('solucionador encontra o menor número de comandos', () => {
  assert.equal(E.solve(OPEN).cost, 3);
  const turnFirst = { id: 'u', dir: 'W', map: ['S..G'] };
  assert.equal(E.solve(turnFirst).cost, 5); // giro de 180° (2) + 3 avanços
});

test('diagnóstico pedagógico gera mensagens adequadas', () => {
  const crash = E.run(OPEN, p('F R F'));
  const d1 = E.diagnose(OPEN, p('F R F'), crash);
  assert.ok(d1.tips.includes(E.MSG.crash));
  const good = E.run(OPEN, p('3{F}'));
  const d2 = E.diagnose(OPEN, p('3{F}'), good);
  assert.ok(d2.tips.includes(E.MSG.success));
  assert.ok(d2.tips.includes(E.MSG.repeat));
  const lvlTurn = { id: 'v', dir: 'E', map: ['S.#', '#.#', '#G#'] };
  const inc = E.run(lvlTurn, p('F'));
  const d3 = E.diagnose(lvlTurn, p('F'), inc);
  assert.ok(d3.tips.includes(E.MSG.direction));
});
