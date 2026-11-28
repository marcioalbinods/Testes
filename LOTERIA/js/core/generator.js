/*
 * Gerador de combinações por seleção aleatória ponderada com múltiplos critérios.
 *
 * Os pesos e pontuações são parâmetros HEURÍSTICOS para compor combinações
 * parecidas com o histórico. Não representam probabilidade de sorteio: em um
 * sorteio justo, toda combinação de 15 dezenas tem a mesma chance (1 em 3.268.760).
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("./constants.js"), require("./stats.js"), require("./rng.js"));
  } else {
    const LF = (root.LF = root.LF || {});
    LF.generator = factory(LF.constants, LF.stats, LF.rng);
  }
})(typeof self !== "undefined" ? self : this, function (C, S, R) {
  "use strict";

  const TOTAL_COMBINACOES = S.comb(C.MAX_NUM, C.PICK); // 3.268.760

  /** Normaliza pesos (percentuais ou não) para somarem 1, aplicando multiplicadores do modo. */
  function effectiveWeights(weights, mode) {
    const w = { ...C.DEFAULT_WEIGHTS, ...(weights || {}) };
    const mult = (mode && mode.multiplicadores) || {};
    const out = {};
    let tot = 0;
    Object.keys(C.DEFAULT_WEIGHTS).forEach((k) => {
      const v = Math.max(0, Number(w[k]) || 0) * (mult[k] != null ? mult[k] : 1);
      out[k] = v; tot += v;
    });
    if (tot <= 0) { // tudo zerado → pesos iguais
      Object.keys(out).forEach((k) => (out[k] = 1 / Object.keys(out).length));
      return out;
    }
    Object.keys(out).forEach((k) => (out[k] /= tot));
    return out;
  }

  function minMax(arr) {
    const mn = Math.min(...arr), mx = Math.max(...arr);
    if (mx - mn < 1e-12) return arr.map(() => 0.5);
    return arr.map((v) => (v - mn) / (mx - mn));
  }

  /** Indicadores por dezena, normalizados em [0,1] (índice 0 = dezena 1). */
  function numberIndicators(analysis) {
    const f = analysis.freq;
    const raw = {
      freqGeral: f[100].rows.map((r) => r.pct),
      freqRecente: f[10].rows.map((r, i) => (r.pct + f[20].rows[i].pct) / 2),
      freqIntermediaria: f[50].rows.map((r) => r.pct),
      atraso: analysis.atrasos.map((a) => a.atual)
    };
    const norm = {};
    Object.keys(raw).forEach((k) => (norm[k] = minMax(raw[k])));
    return { raw, norm };
  }

  /** Pontuação individual de cada dezena (média ponderada dos critérios por dezena). */
  function numberScores(ind, w) {
    const keys = C.NUMBER_CRITERIA;
    const tw = keys.reduce((a, k) => a + w[k], 0);
    return C.NUMBERS.map((_, i) => (tw > 0 ? keys.reduce((a, k) => a + w[k] * ind.norm[k][i], 0) / tw : 0.5));
  }

  /** Verossimilhança empírica suavizada: (qtd(v)+α)/(max+α) ∈ (0,1]. */
  function likelihood(hist, v, alpha = 0.5) {
    if (!hist || hist.size === 0) return 0.5;
    let mx = 0; hist.forEach((q) => (mx = Math.max(mx, q)));
    return ((hist.get(v) || 0) + alpha) / (mx + alpha);
  }

  /** Pontuação da soma usando as faixas de 10 com suavização entre faixas vizinhas. */
  function sumScore(soma, sumStats) {
    const b = sumStats.binSize, bins = sumStats.bins;
    if (!bins || bins.size === 0) return 0.5;
    const val = (k) => bins.get(k) || 0;
    const smooth = (k) => 0.25 * val(k - b) + 0.5 * val(k) + 0.25 * val(k + b);
    let mx = 0; bins.forEach((_, k) => (mx = Math.max(mx, smooth(k))));
    const k = Math.floor(soma / b) * b;
    return (smooth(k) + 0.25) / (mx + 0.25);
  }

  /** Limites "observados" usados nas regras de composição (pouco rígidas). */
  function buildRules(analysis) {
    const feats = analysis.feats;
    const range = (vals) => ({ min: Math.min(...vals), max: Math.max(...vals) });
    const reps = feats.map((f) => f.repetidas).filter((v) => v !== null);
    return {
      soma: range(feats.map((f) => f.soma)),
      pares: range(feats.map((f) => f.pares)),
      faixas: [0, 1, 2, 3, 4].map((g) => range(feats.map((f) => f.faixas[g]))),
      repeticao: reps.length ? range(reps) : { min: 0, max: 15 },
      sequencias: range(feats.map((f) => f.sequencias)),
      maiorSequencia: range(feats.map((f) => f.maiorSequencia))
    };
  }

  function checkRules(ft, limits, active) {
    const falhas = [];
    const inR = (v, r) => v >= r.min && v <= r.max;
    if (active.soma && !inR(ft.soma, limits.soma)) falhas.push("soma");
    if (active.paridade && !inR(ft.pares, limits.pares)) falhas.push("paridade");
    if (active.faixas && ft.faixas.some((q, g) => !inR(q, limits.faixas[g]))) falhas.push("faixas");
    if (active.repeticao && ft.repetidas !== null && !inR(ft.repetidas, limits.repeticao)) falhas.push("repeticao");
    if (active.sequencia && (!inR(ft.sequencias, limits.sequencias) || !inR(ft.maiorSequencia, limits.maiorSequencia))) falhas.push("sequencia");
    return falhas;
  }

  /** Amostragem ponderada sem reposição (Efraimidis–Spirakis). */
  function weightedSample(weights, k, rand) {
    const keys = weights.map((w, i) => ({ i, key: Math.log(Math.max(rand(), 1e-300)) / Math.max(w, 1e-12) }));
    keys.sort((a, b) => b.key - a.key);
    return keys.slice(0, k).map((o) => o.i + 1).sort((a, b) => a - b);
  }

  /** Avalia uma combinação completa segundo todos os critérios. */
  function evaluate(dezenas, ctx) {
    const { analysis, ind, w, bounds, ultimo } = ctx;
    const ft = S.features(dezenas, ultimo);
    const sc = {};
    C.NUMBER_CRITERIA.forEach((k) => {
      const m = dezenas.reduce((a, d) => a + ind.norm[k][d - 1], 0) / dezenas.length;
      const { lo, hi } = bounds[k];
      sc[k] = hi - lo < 1e-12 ? 0.5 : Math.min(1, Math.max(0, (m - lo) / (hi - lo)));
    });
    sc.paridade = likelihood(analysis.paridade.hist, ft.pares);
    sc.soma = sumScore(ft.soma, analysis.soma);
    sc.faixas = S.mean(ft.faixas.map((q, g) => likelihood(analysis.faixas.porPos[g].hist, q)));
    sc.repeticao = ft.repetidas === null ? 0.5 : likelihood(analysis.repeticao.hist, ft.repetidas);
    sc.estrutura = S.mean([
      S.mean(ft.colunas.map((q, g) => likelihood(analysis.colunas.porPos[g].hist, q))),
      likelihood(analysis.sequencias.hist, ft.sequencias),
      likelihood(analysis.sequencias.maiorHist, ft.maiorSequencia)
    ]);
    let total = 0;
    Object.keys(w).forEach((k) => (total += w[k] * sc[k]));
    return { ft, sc, total: total * 100 };
  }

  /** Média mínima/máxima possível de cada indicador para 15 dezenas (para reescalar). */
  function indicatorBounds(ind) {
    const b = {};
    C.NUMBER_CRITERIA.forEach((k) => {
      const s = [...ind.norm[k]].sort((x, y) => x - y);
      b[k] = { lo: S.mean(s.slice(0, C.PICK)), hi: S.mean(s.slice(-C.PICK)) };
    });
    return b;
  }

  const key = (d) => d.join(",");

  /**
   * Gera uma combinação.
   * @param {object} analysis resultado de stats.analyze
   * @param {object} opts { mode, weights, seed, candidates, maxAttempts, rules, avoid }
   */
  function generate(analysis, opts = {}) {
    const mode = C.MODES[opts.mode] || C.MODES.equilibrado;
    const seed = opts.seed != null ? opts.seed >>> 0 : R.newSeed();
    const rand = R.createRng(seed);
    const maxAttempts = opts.maxAttempts || 8000;
    const avoid = new Set((opts.avoid || []).map(key));
    const t0 = (typeof performance !== "undefined" ? performance : Date).now();

    // Dados insuficientes → distribuição uniforme, sem critérios.
    if (!analysis || !analysis.suficiente) {
      let dz;
      let tries = 0;
      do { dz = weightedSample(new Array(C.MAX_NUM).fill(1), C.PICK, rand); tries++; } while (avoid.has(key(dz)) && tries < 50);
      const ultimo = analysis && analysis.ultimo ? analysis.ultimo.dezenas : null;
      return {
        dezenas: dz, seed, mode: mode.id, uniforme: true, score: null, breakdown: [],
        features: S.features(dz, ultimo), tentativas: tries, validas: tries, regrasRelaxadas: false,
        pesos: null, geradoEm: new Date().toISOString(), tempoMs: 0, tags: {}
      };
    }

    const w = effectiveWeights(opts.weights, mode);
    const ind = numberIndicators(analysis);
    const ns = numberScores(ind, w);
    const nsMean = S.mean(ns);
    const T = opts.temperatura != null ? opts.temperatura : mode.temperatura;
    const selWeights = ns.map((s) => Math.exp(T * (s - nsMean) * 2));
    const ctx = { analysis, ind, w, bounds: indicatorBounds(ind), ultimo: analysis.ultimo ? analysis.ultimo.dezenas : null };
    const limits = buildRules(analysis);
    const active = { ...mode.regras, ...(opts.rules || {}) };
    const wanted = Math.max(1, opts.candidates || mode.candidatos);

    let best = null, bestAny = null, tentativas = 0, validas = 0;
    const vistos = new Set();
    while (tentativas < maxAttempts && validas < wanted) {
      tentativas++;
      const dz = weightedSample(selWeights, C.PICK, rand);
      const k = key(dz);
      if (avoid.has(k) || vistos.has(k)) continue;
      vistos.add(k);
      const ev = evaluate(dz, ctx);
      const falhas = checkRules(ev.ft, limits, active);
      if (!bestAny || ev.total > bestAny.ev.total) bestAny = { dz, ev, falhas };
      if (falhas.length) continue;
      validas++;
      if (!best || ev.total > best.ev.total) best = { dz, ev, falhas };
    }
    const escolhido = best || bestAny;
    const regrasRelaxadas = !best;

    const breakdown = Object.keys(w).map((k) => ({
      criterio: k, rotulo: C.WEIGHT_LABELS[k], peso: w[k], score: escolhido.ev.sc[k], contribuicao: w[k] * escolhido.ev.sc[k] * 100
    })).sort((a, b) => b.contribuicao - a.contribuicao);

    // Motivo de destaque por dezena (para explicar a composição)
    const tags = {};
    escolhido.dz.forEach((d) => {
      const i = d - 1, t = [];
      const fr = analysis.freq[100].rows[i], r10 = analysis.freq[10].rows[i], at = analysis.atrasos[i];
      if (fr.classe === "alta") t.push("frequência alta (100)");
      if (fr.classe === "baixa") t.push("frequência baixa (100)");
      if (r10.classe === "alta") t.push("alta nos últimos 10");
      if (at.atual >= 3) t.push(`atrasada há ${at.atual}`);
      if (ctx.ultimo && ctx.ultimo.includes(d)) t.push("saiu no último");
      tags[d] = t;
    });

    return {
      dezenas: escolhido.dz, seed, mode: mode.id, uniforme: false,
      score: escolhido.ev.total, breakdown, features: escolhido.ev.ft, scores: escolhido.ev.sc,
      tentativas, validas, regrasRelaxadas, falhas: escolhido.falhas, limites: limits, regrasAtivas: active,
      pesos: w, temperatura: T, numberScores: ns,
      geradoEm: new Date().toISOString(),
      tempoMs: (typeof performance !== "undefined" ? performance : Date).now() - t0,
      tags
    };
  }

  const br = (v, d = 1) => Number(v).toFixed(d).replace(".", ",");

  /** Texto explicativo calculado a partir dos valores reais da combinação. */
  function explain(result, analysis) {
    const f = result.features;
    const frases = [];
    frases.push(`Esta combinação apresenta ${f.pares} dezena${f.pares === 1 ? "" : "s"} par${f.pares === 1 ? "" : "es"} e ${f.impares} ímpar${f.impares === 1 ? "" : "es"}.`);
    if (analysis && analysis.janela) {
      const pctPar = ((analysis.paridade.hist.get(f.pares) || 0) / analysis.janela) * 100;
      frases.push(`Essa divisão ocorreu em ${pctPar.toFixed(0)}% dos ${analysis.janela} concursos analisados.`);
      const s = analysis.soma;
      let pos;
      if (f.soma >= s.p25 && f.soma <= s.p75) pos = "dentro da faixa central historicamente observada";
      else if (f.soma >= s.p05 && f.soma <= s.p95) pos = "dentro da faixa historicamente observada, fora do miolo central";
      else if (f.soma >= s.min && f.soma <= s.max) pos = "numa região pouco frequente, mas já observada";
      else pos = "fora do intervalo observado na janela";
      frases.push(`Sua soma é ${f.soma}, ${pos} (média ${br(s.media)}; 50% centrais entre ${Math.round(s.p25)} e ${Math.round(s.p75)}).`);
    } else {
      frases.push(`Sua soma é ${f.soma}.`);
    }
    if (f.repetidas !== null) {
      frases.push(`Foram selecionadas ${f.repetidas} dezenas presentes no último concurso e ${C.PICK - f.repetidas} que não apareceram nele.`);
    }
    const vazias = f.faixas.filter((q) => q === 0).length;
    frases.push(vazias === 0
      ? `A combinação tem dezenas nas cinco faixas do volante (${f.faixas.join("-")}).`
      : `A distribuição por faixas é ${f.faixas.join("-")}, com ${vazias} faixa${vazias > 1 ? "s" : ""} sem dezenas.`);
    frases.push(f.sequencias
      ? `Há ${f.sequencias} bloco${f.sequencias > 1 ? "s" : ""} de dezenas consecutivas; o maior tem ${f.maiorSequencia} dezenas.`
      : "Não há dezenas consecutivas.");
    if (result.uniforme) frases.push("Como os dados históricos são insuficientes, as dezenas foram sorteadas com distribuição uniforme.");
    if (result.regrasRelaxadas) frases.push("Nenhuma tentativa atendeu a todas as regras de composição; foi exibida a melhor combinação encontrada.");
    return frases.join(" ");
  }

  const AVISO = "A análise considera exclusivamente padrões históricos. Não existe garantia de que essas características se repitam no próximo sorteio.";

  /** Compara uma aposta com uma lista de concursos. */
  function compare(dezenas, contests) {
    const set = new Set(dezenas);
    const linhas = contests.map((c) => ({ concurso: c.concurso, data: c.data, acertos: c.dezenas.filter((d) => set.has(d)).length, dezenas: c.dezenas }))
      .sort((a, b) => b.concurso - a.concurso);
    const dist = new Array(C.PICK + 1).fill(0);
    linhas.forEach((l) => dist[l.acertos]++);
    const melhor = linhas.reduce((m, l) => (!m || l.acertos > m.acertos ? l : m), null);
    const premiadas = {};
    [11, 12, 13, 14, 15].forEach((k) => (premiadas[k] = dist[k]));
    const esperado = dist.map((_, k) => S.hitProbability(k) * linhas.length);
    return { linhas, dist, melhor, premiadas, esperado, total: linhas.length, media: S.mean(linhas.map((l) => l.acertos)) };
  }

  return { generate, explain, compare, evaluate, effectiveWeights, numberIndicators, numberScores, weightedSample, buildRules, checkRules, likelihood, AVISO, TOTAL_COMBINACOES };
});
