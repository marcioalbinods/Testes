"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const S = require("../js/core/stats.js");
const { seed, synthetic } = require("./helpers.js");

const c = (concurso, dezenas) => ({ concurso, data: null, dezenas });
const A = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];
const B = [11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25];
const M = [1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25, 2, 4];

test("frequência: contagens e percentuais calculados à mão", () => {
  const f = S.frequency([c(1, A), c(2, B), c(3, M)], 3);
  const q = (d) => f.rows[d - 1].qtd;
  assert.equal(q(1), 2);   // A, M
  assert.equal(q(11), 3);  // A, B, M
  assert.equal(q(16), 1);  // B
  assert.equal(q(25), 2);  // B, M
  assert.equal(q(6), 1);   // A
  assert.equal(f.rows[10].pct, 100);
  assert.equal(f.concursos, 3);
  assert.ok(Math.abs(f.esperado - 1.8) < 1e-12);
  // soma das contagens = 15 × concursos
  assert.equal(f.rows.reduce((s, r) => s + r.qtd, 0), 45);
});

test("frequência das janelas 10/20/50/100 confere com contagem independente na base real", () => {
  const a = S.analyze(seed);
  for (const w of [10, 20, 50, 100]) {
    const last = seed.slice(-w);
    for (let d = 1; d <= 25; d++) {
      const manual = last.filter((x) => x.dezenas.includes(d)).length;
      assert.equal(a.freq[w].rows[d - 1].qtd, manual, `dezena ${d}, janela ${w}`);
    }
  }
});

test("atraso: concursos consecutivos sem aparecer", () => {
  const d = S.delays([c(1, A), c(2, B), c(3, M)]);
  assert.equal(d[0].atual, 0);   // 1 saiu no último (M)
  assert.equal(d[5].atual, 2);   // 6 só saiu no concurso 1
  assert.equal(d[15].atual, 1);  // 16 saiu no 2, não no 3
  assert.equal(d[9].atual, 2);   // 10
  assert.equal(d[15].maior, 1);
  const d2 = S.delays([c(1, A), c(2, A)]);
  assert.equal(d2[24].atual, 2);
  assert.equal(d2[24].nuncaSaiu, true);
});

test("atraso na base real confere com busca reversa", () => {
  const a = S.analyze(seed);
  for (let d = 1; d <= 25; d++) {
    let k = 0;
    for (let i = seed.length - 1; i >= 0 && !seed[i].dezenas.includes(d); i--) k++;
    assert.equal(a.atrasos[d - 1].atual, k);
  }
});

test("características: pares, soma, faixas, colunas, sequências e repetição", () => {
  const f = S.features(A, B);
  assert.equal(f.pares, 7);
  assert.equal(f.impares, 8);
  assert.equal(f.soma, 120);
  assert.deepEqual(f.faixas, [5, 5, 5, 0, 0]);
  assert.deepEqual(f.colunas, [3, 3, 3, 3, 3]);
  assert.equal(f.sequencias, 1);
  assert.equal(f.maiorSequencia, 15);
  assert.equal(f.repetidas, 5);
  const g = S.features([1, 2, 4, 5, 6, 9, 11, 13, 15, 17, 19, 20, 21, 23, 25]);
  assert.equal(g.sequencias, 3);       // 1-2, 4-5-6, 19-20-21
  assert.equal(g.maiorSequencia, 3);
  assert.equal(g.repetidas, null);
});

test("estatísticas da soma: média, mediana, desvio padrão", () => {
  const a = S.analyze(seed);
  const somas = seed.map((x) => x.dezenas.reduce((s, v) => s + v, 0));
  const mu = somas.reduce((s, v) => s + v, 0) / somas.length;
  const sd = Math.sqrt(somas.reduce((s, v) => s + (v - mu) ** 2, 0) / (somas.length - 1));
  const sorted = [...somas].sort((x, y) => x - y);
  assert.ok(Math.abs(a.soma.media - mu) < 1e-9);
  assert.ok(Math.abs(a.soma.desvio - sd) < 1e-9);
  assert.equal(a.soma.mediana, (sorted[49] + sorted[50]) / 2);
  assert.equal(a.soma.min, sorted[0]);
  assert.equal(a.soma.max, sorted[99]);
  assert.equal([...a.soma.bins.values()].reduce((s, v) => s + v, 0), 100);
});

test("repetição entre concursos consecutivos e paridade somam a amostra", () => {
  const a = S.analyze(seed);
  assert.equal(a.repeticao.amostras, 99); // o primeiro da base não tem anterior
  let manual = 0;
  for (let i = 1; i < seed.length; i++) manual += seed[i].dezenas.filter((d) => seed[i - 1].dezenas.includes(d)).length;
  assert.ok(Math.abs(a.repeticao.media - manual / 99) < 1e-9);
  assert.equal([...a.paridade.hist.values()].reduce((s, v) => s + v, 0), 100);
});

test("pares de dezenas: matriz simétrica e total de pares = N × 105", () => {
  const a = S.analyze(seed);
  const m = a.paresDezenas.matriz;
  let tot = 0;
  for (let x = 1; x <= 25; x++) for (let y = x + 1; y <= 25; y++) { assert.equal(m[x][y], m[y][x]); tot += m[x][y]; }
  assert.equal(tot, 100 * 105);
  assert.equal(a.paresDezenas.esperado, 35);
});

test("janela: com 101 concursos o mais antigo sai da análise, mas fica no histórico", () => {
  const hist = synthetic(101, 1000);
  const a = S.analyze(hist, 100);
  assert.equal(a.totalHistorico, 101);
  assert.equal(a.janela, 100);
  assert.equal(a.primeiro.concurso, 1001);
  assert.equal(a.ultimo.concurso, 1100);
  // o mais antigo influencia apenas a repetição do primeiro da janela
  assert.equal(a.repeticao.amostras, 100);
});

test("análise atualiza ao adicionar um novo concurso", () => {
  const before = S.analyze(seed);
  const novo = { concurso: 3841, data: null, dezenas: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15] };
  const after = S.analyze([...seed, novo]);
  assert.equal(after.ultimo.concurso, 3841);
  assert.equal(after.primeiro.concurso, 3742);
  assert.equal(after.atrasos[24].atual, 1); // 25 não saiu em 3841, mas saiu em 3840
  assert.notDeepEqual(after.freq[10].rows.map((r) => r.qtd), before.freq[10].rows.map((r) => r.qtd));
});

test("probabilidades hipergeométricas somam 1 e P(15) = 1/3.268.760", () => {
  let s = 0;
  for (let k = 0; k <= 15; k++) s += S.hitProbability(k);
  assert.ok(Math.abs(s - 1) < 1e-12);
  assert.ok(Math.abs(S.hitProbability(15) - 1 / 3268760) < 1e-15);
  assert.equal(S.hitProbability(4), 0); // com 15 de 25, o mínimo de acertos é 5
});

test("análise vazia não quebra", () => {
  const a = S.analyze([]);
  assert.equal(a.janela, 0);
  assert.equal(a.suficiente, false);
});
