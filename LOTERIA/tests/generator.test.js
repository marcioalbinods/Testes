"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const S = require("../js/core/stats.js");
const G = require("../js/core/generator.js");
const C = require("../js/core/constants.js");
const { seed, synthetic } = require("./helpers.js");

const analysis = S.analyze(seed);
const valid = (dz) => dz.length === 15 && new Set(dz).size === 15 && dz.every((d) => Number.isInteger(d) && d >= 1 && d <= 25) &&
  dz.every((d, i) => i === 0 || dz[i - 1] < d);

test("sempre 15 dezenas distintas entre 01 e 25, em ordem crescente (todos os modos)", () => {
  for (const mode of Object.keys(C.MODES)) {
    for (let i = 0; i < 300; i++) {
      const r = G.generate(analysis, { mode });
      assert.ok(valid(r.dezenas), `${mode}: ${r.dezenas}`);
      assert.ok(r.score >= 0 && r.score <= 100);
    }
  }
});

test("cliques sucessivos produzem combinações diferentes (nova semente a cada chamada)", () => {
  const keys = new Set(), seeds = new Set();
  for (let i = 0; i < 60; i++) {
    const r = G.generate(analysis, { mode: "equilibrado" });
    keys.add(r.dezenas.join(",")); seeds.add(r.seed);
  }
  assert.ok(seeds.size >= 59);
  assert.ok(keys.size >= 55, `apenas ${keys.size} combinações únicas`);
});

test("mesma semente → mesma combinação (reprodutível); semente diferente → muda", () => {
  const a = G.generate(analysis, { mode: "equilibrado", seed: 12345 });
  const b = G.generate(analysis, { mode: "equilibrado", seed: 12345 });
  const c = G.generate(analysis, { mode: "equilibrado", seed: 54321 });
  assert.deepEqual(a.dezenas, b.dezenas);
  assert.notDeepEqual(a.dezenas, c.dezenas);
});

test("não escolhe simplesmente as 15 mais frequentes", () => {
  const top15 = analysis.freq[100].ranking.slice(0, 15).map((r) => r.dezena).sort((x, y) => x - y).join(",");
  let iguais = 0;
  for (let i = 0; i < 100; i++) if (G.generate(analysis, { mode: "frequencia" }).dezenas.join(",") === top15) iguais++;
  assert.ok(iguais < 20, `top-15 repetido ${iguais} vezes`);
});

test("os três modos se comportam de forma distinta", () => {
  const ind = G.numberIndicators(analysis);
  const meanFreq = (mode) => {
    let s = 0;
    const n = 250;
    for (let i = 0; i < n; i++) {
      const r = G.generate(analysis, { mode });
      s += r.dezenas.reduce((a, d) => a + ind.norm.freqGeral[d - 1], 0) / 15;
    }
    return s / n;
  };
  const fFreq = meanFreq("frequencia"), fEq = meanFreq("equilibrado"), fAl = meanFreq("aleatorio");
  assert.ok(fFreq > fEq && fEq > fAl, `freq=${fFreq} eq=${fEq} ale=${fAl}`);
  // aleatório controlado: mais variedade entre combinações
  const spread = (mode) => {
    const uso = new Array(26).fill(0);
    for (let i = 0; i < 200; i++) G.generate(analysis, { mode }).dezenas.forEach((d) => uso[d]++);
    const v = uso.slice(1);
    return Math.max(...v) - Math.min(...v);
  };
  assert.ok(spread("aleatorio") < spread("frequencia"));
});

test("equilibrado respeita as regras de composição observadas", () => {
  const lim = G.buildRules(analysis);
  for (let i = 0; i < 200; i++) {
    const r = G.generate(analysis, { mode: "equilibrado" });
    assert.equal(r.regrasRelaxadas, false);
    const f = r.features;
    assert.ok(f.soma >= lim.soma.min && f.soma <= lim.soma.max);
    assert.ok(f.pares >= lim.pares.min && f.pares <= lim.pares.max);
    f.faixas.forEach((q, g) => assert.ok(q >= lim.faixas[g].min && q <= lim.faixas[g].max));
    assert.ok(f.repetidas >= lim.repeticao.min && f.repetidas <= lim.repeticao.max);
  }
});

test("pesos são normalizados; pesos zerados viram pesos iguais", () => {
  const w = G.effectiveWeights(C.DEFAULT_WEIGHTS, C.MODES.equilibrado);
  assert.ok(Math.abs(Object.values(w).reduce((a, b) => a + b, 0) - 1) < 1e-12);
  assert.ok(Math.abs(w.freqGeral - 0.2) < 1e-12);
  assert.ok(Math.abs(w.atraso - 0.05) < 1e-12);
  const z = G.effectiveWeights(Object.fromEntries(Object.keys(C.DEFAULT_WEIGHTS).map((k) => [k, 0])), C.MODES.equilibrado);
  Object.values(z).forEach((v) => assert.ok(Math.abs(v - 1 / 9) < 1e-12));
  const f = G.effectiveWeights(C.DEFAULT_WEIGHTS, C.MODES.frequencia);
  assert.ok(f.freqGeral > w.freqGeral);
});

test("pesos alteram o resultado: atraso alto favorece dezenas atrasadas", () => {
  const atr = analysis.atrasos.map((x) => x.atual);
  const media = (weights) => {
    let s = 0;
    for (let i = 0; i < 200; i++) s += G.generate(analysis, { mode: "equilibrado", weights }).dezenas.reduce((a, d) => a + atr[d - 1], 0);
    return s / 200;
  };
  const base = media(C.DEFAULT_WEIGHTS);
  const alto = media({ ...C.DEFAULT_WEIGHTS, atraso: 50, freqGeral: 0, freqRecente: 0, freqIntermediaria: 0 });
  assert.ok(alto > base, `atraso médio ${alto} vs ${base}`);
});

test("dados insuficientes → distribuição uniforme sinalizada", () => {
  const a = S.analyze(synthetic(5));
  const r = G.generate(a, {});
  assert.equal(r.uniforme, true);
  assert.equal(r.score, null);
  assert.ok(valid(r.dezenas));
  assert.match(G.explain(r, a), /distribuição uniforme/);
  const vazio = G.generate(S.analyze([]), {});
  assert.ok(valid(vazio.dezenas));
});

test("evita repetir combinações já geradas (lista avoid)", () => {
  const r1 = G.generate(analysis, { mode: "equilibrado", seed: 99 });
  const r2 = G.generate(analysis, { mode: "equilibrado", seed: 99, avoid: [r1.dezenas] });
  assert.notDeepEqual(r1.dezenas, r2.dezenas);
});

test("explicação usa os valores reais calculados", () => {
  const r = G.generate(analysis, { mode: "equilibrado" });
  const t = G.explain(r, analysis);
  assert.ok(t.includes(`${r.features.pares} dezena`));
  assert.ok(t.includes(`soma é ${r.features.soma}`));
  assert.ok(t.includes(`${r.features.repetidas} dezenas presentes no último concurso`));
});

test("comparação com concursos anteriores", () => {
  const ult = seed[seed.length - 1].dezenas;
  const cmp = G.compare(ult, seed);
  assert.equal(cmp.total, 100);
  assert.equal(cmp.melhor.acertos, 15);
  assert.equal(cmp.melhor.concurso, 3840);
  assert.equal(cmp.premiadas[15], 1);
  assert.equal(cmp.dist.reduce((a, b) => a + b, 0), 100);
  assert.ok(Math.abs(cmp.esperado.reduce((a, b) => a + b, 0) - 100) < 1e-9);
});

test("desempenho: 100 gerações em menos de 3 segundos", () => {
  const t = Date.now();
  for (let i = 0; i < 100; i++) G.generate(analysis, { mode: "frequencia" });
  assert.ok(Date.now() - t < 3000, `${Date.now() - t} ms`);
});
