/* Motor de análise estatística. Todas as funções são puras. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./constants.js"));
  else (root.LF = root.LF || {}).stats = factory(root.LF.constants);
})(typeof self !== "undefined" ? self : this, function (C) {
  "use strict";

  const P_SORTEIO = C.PICK / C.MAX_NUM; // 0,6 — proporção esperada sob sorteio uniforme

  /* ---------- utilidades numéricas ---------- */
  function mean(a) { return a.length ? C.sum(a) / a.length : 0; }
  function median(a) {
    if (!a.length) return 0;
    const s = [...a].sort((x, y) => x - y), m = s.length >> 1;
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  }
  /** Desvio padrão amostral (n-1). */
  function stdev(a) {
    if (a.length < 2) return 0;
    const mu = mean(a);
    return Math.sqrt(a.reduce((acc, x) => acc + (x - mu) ** 2, 0) / (a.length - 1));
  }
  /** Quantil com interpolação linear (tipo 7). */
  function quantile(a, q) {
    if (!a.length) return 0;
    const s = [...a].sort((x, y) => x - y);
    const pos = (s.length - 1) * q, lo = Math.floor(pos), hi = Math.ceil(pos);
    return s[lo] + (s[hi] - s[lo]) * (pos - lo);
  }
  /** Histograma: Map valor → contagem. */
  function histogram(values) {
    const m = new Map();
    values.forEach((v) => m.set(v, (m.get(v) || 0) + 1));
    return m;
  }
  function histToSortedArray(h, total) {
    return [...h.entries()].sort((a, b) => b[1] - a[1] || (a[0] > b[0] ? 1 : -1))
      .map(([valor, qtd]) => ({ valor, qtd, pct: total ? (qtd / total) * 100 : 0 }));
  }
  function comb(n, k) {
    if (k < 0 || k > n) return 0;
    let r = 1;
    for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
    return r;
  }
  /** P(k acertos) para uma aposta de 15 dezenas num sorteio de 15 entre 25 (hipergeométrica). */
  function hitProbability(k) {
    return (comb(C.PICK, k) * comb(C.MAX_NUM - C.PICK, C.PICK - k)) / comb(C.MAX_NUM, C.PICK);
  }

  /* ---------- características de uma combinação ---------- */
  function runsOf(sorted) {
    const runs = [];
    let len = 1;
    for (let i = 1; i <= sorted.length; i++) {
      if (i < sorted.length && sorted[i] === sorted[i - 1] + 1) len++;
      else { runs.push(len); len = 1; }
    }
    return runs;
  }

  /**
   * Características estruturais de 15 dezenas.
   * @param {number[]} dezenas
   * @param {number[]|null} anterior dezenas do concurso anterior (para repetição)
   */
  function features(dezenas, anterior = null) {
    const s = [...dezenas].sort((a, b) => a - b);
    const faixas = [0, 0, 0, 0, 0], colunas = [0, 0, 0, 0, 0];
    let pares = 0;
    s.forEach((n) => {
      faixas[C.groupOf(n)]++;
      colunas[C.colOf(n)]++;
      if (C.isEven(n)) pares++;
    });
    const runs = runsOf(s);
    const seqRuns = runs.filter((r) => r >= 2);
    let repetidas = null;
    if (anterior) {
      const prev = new Set(anterior);
      repetidas = s.filter((n) => prev.has(n)).length;
    }
    return {
      pares, impares: s.length - pares,
      soma: C.sum(s),
      faixas, linhas: faixas.slice(), colunas,
      sequencias: seqRuns.length,              // nº de blocos consecutivos (≥2 dezenas)
      maiorSequencia: Math.max(...runs),        // maior bloco consecutivo
      dezenasEmSequencia: C.sum(seqRuns),
      repetidas
    };
  }

  /* ---------- frequência ---------- */
  function frequency(contests, n) {
    const slice = contests.slice(-n);
    const counts = new Array(C.MAX_NUM + 1).fill(0);
    slice.forEach((c) => c.dezenas.forEach((d) => counts[d]++));
    const total = slice.length;
    const esperado = total * P_SORTEIO;
    const dp = Math.sqrt(total * P_SORTEIO * (1 - P_SORTEIO)) || 1;
    const rows = C.NUMBERS.map((d) => {
      const qtd = counts[d];
      const z = total ? (qtd - esperado) / dp : 0;
      return {
        dezena: d, qtd,
        pct: total ? (qtd / total) * 100 : 0,
        z,
        classe: total === 0 ? "—" : z >= 0.5 ? "alta" : z <= -0.5 ? "baixa" : "intermediária"
      };
    });
    const ranking = [...rows].sort((a, b) => b.qtd - a.qtd || a.dezena - b.dezena);
    return { janela: n, concursos: total, esperado, rows, ranking, mais: ranking.slice(0, 5), menos: ranking.slice(-5).reverse() };
  }

  /* ---------- atraso ---------- */
  /**
   * Atraso atual: quantos concursos consecutivos (a partir do mais recente) a dezena não aparece.
   * Também calcula o maior atraso e o atraso médio observados no período.
   */
  function delays(contests) {
    const n = contests.length;
    return C.NUMBERS.map((d) => {
      let atual = 0;
      for (let i = n - 1; i >= 0; i--) { if (contests[i].dezenas.includes(d)) break; atual++; }
      const nuncaSaiu = atual === n && n > 0;
      // lacunas entre aparições
      let gap = 0, maior = 0;
      const gaps = [];
      let viu = false;
      contests.forEach((c) => {
        if (c.dezenas.includes(d)) { if (viu) gaps.push(gap); viu = true; gap = 0; }
        else { gap++; if (gap > maior) maior = gap; }
      });
      return { dezena: d, atual, maior, medio: mean(gaps), nuncaSaiu };
    });
  }

  /* ---------- análise completa ---------- */
  /**
   * @param {Array} history todos os concursos (qualquer ordem)
   * @param {number} windowSize tamanho da janela de análise (padrão 100)
   */
  function analyze(history, windowSize = C.ANALYSIS_WINDOW) {
    const all = [...history].sort((a, b) => a.concurso - b.concurso);
    const win = all.slice(-windowSize);
    const offset = all.length - win.length;
    const N = win.length;

    const feats = win.map((c, i) => {
      const prevIdx = offset + i - 1;
      const prev = prevIdx >= 0 ? all[prevIdx].dezenas : null;
      return { concurso: c.concurso, ...features(c.dezenas, prev) };
    });

    // A. frequências por janela
    const freq = {};
    C.FREQ_WINDOWS.forEach((w) => { freq[w] = frequency(win, w); });

    // C. atrasos (calculados sobre a janela)
    const atrasos = delays(win);
    const rankingAtraso = [...atrasos].sort((a, b) => b.atual - a.atual || a.dezena - b.dezena);

    // D. tendência recente vs 100
    const base = freq[100] || freq[C.FREQ_WINDOWS[C.FREQ_WINDOWS.length - 1]];
    const tendencia = C.NUMBERS.map((d) => {
      const p100 = base.rows[d - 1].pct, p10 = freq[10].rows[d - 1].pct, p20 = freq[20].rows[d - 1].pct;
      const delta = ((p10 - p100) + (p20 - p100)) / 2;
      return { dezena: d, p10, p20, p100, d10: p10 - p100, d20: p20 - p100, delta,
        sinal: delta >= 10 ? "acima" : delta <= -10 ? "abaixo" : "estável" };
    }).sort((a, b) => b.delta - a.delta);

    // E. pares/ímpares
    const paridadeHist = histogram(feats.map((f) => f.pares));
    const paridade = {
      hist: paridadeHist,
      ranking: histToSortedArray(paridadeHist, N).map((r) => ({ ...r, rotulo: `${r.valor} pares / ${C.PICK - r.valor} ímpares` })),
      mediaPares: mean(feats.map((f) => f.pares))
    };

    // F. repetição entre consecutivos
    const reps = feats.map((f) => f.repetidas).filter((v) => v !== null);
    const repeticaoHist = histogram(reps);
    const repeticao = {
      hist: repeticaoHist, amostras: reps.length,
      media: mean(reps), mediana: median(reps), min: reps.length ? Math.min(...reps) : 0, max: reps.length ? Math.max(...reps) : 0,
      ranking: histToSortedArray(repeticaoHist, reps.length)
    };

    // G. soma
    const somas = feats.map((f) => f.soma);
    const BIN = 10;
    const somaBinsHist = histogram(somas.map((s) => Math.floor(s / BIN) * BIN));
    const soma = {
      valores: somas,
      media: mean(somas), mediana: median(somas), min: somas.length ? Math.min(...somas) : 0, max: somas.length ? Math.max(...somas) : 0,
      desvio: stdev(somas), p05: quantile(somas, 0.05), p10: quantile(somas, 0.1), p25: quantile(somas, 0.25),
      p75: quantile(somas, 0.75), p90: quantile(somas, 0.9), p95: quantile(somas, 0.95),
      binSize: BIN, bins: somaBinsHist,
      faixas: histToSortedArray(somaBinsHist, N).map((r) => ({ ...r, rotulo: `${r.valor}–${r.valor + BIN - 1}` }))
    };

    // H/I. faixas, linhas e colunas
    const distPos = (key) => {
      const porPos = [0, 1, 2, 3, 4].map((g) => {
        const vals = feats.map((f) => f[key][g]);
        return { hist: histogram(vals), media: mean(vals) };
      });
      const padroes = histogram(feats.map((f) => f[key].join("-")));
      return { porPos, padroes: histToSortedArray(padroes, N).slice(0, 8) };
    };
    const faixas = distPos("faixas");
    const linhas = faixas; // no volante 5x5 as linhas coincidem com as faixas
    const colunas = distPos("colunas");

    // J. sequências
    const seqHist = histogram(feats.map((f) => f.sequencias));
    const maiorSeqHist = histogram(feats.map((f) => f.maiorSequencia));
    const sequencias = {
      hist: seqHist, maiorHist: maiorSeqHist,
      media: mean(feats.map((f) => f.sequencias)),
      mediaMaior: mean(feats.map((f) => f.maiorSequencia)),
      ranking: histToSortedArray(seqHist, N),
      rankingMaior: histToSortedArray(maiorSeqHist, N)
    };

    // K. pares de dezenas
    const matriz = Array.from({ length: C.MAX_NUM + 1 }, () => new Array(C.MAX_NUM + 1).fill(0));
    win.forEach((c) => {
      const d = c.dezenas;
      for (let i = 0; i < d.length; i++) for (let j = i + 1; j < d.length; j++) { matriz[d[i]][d[j]]++; matriz[d[j]][d[i]]++; }
    });
    const listaPares = [];
    for (let a = 1; a <= C.MAX_NUM; a++) for (let b = a + 1; b <= C.MAX_NUM; b++) listaPares.push({ a, b, qtd: matriz[a][b] });
    listaPares.sort((x, y) => y.qtd - x.qtd || x.a - y.a || x.b - y.b);
    const paresDezenas = {
      matriz, top: listaPares.slice(0, 20), bottom: listaPares.slice(-10).reverse(),
      esperado: N * (C.PICK * (C.PICK - 1)) / (C.MAX_NUM * (C.MAX_NUM - 1))
    };

    return {
      totalHistorico: all.length,
      janela: N,
      windowSize,
      primeiro: win[0] || null,
      ultimo: win[N - 1] || null,
      suficiente: N >= C.MIN_CONTESTS_FOR_STATS,
      contests: win,
      feats,
      freq, atrasos, rankingAtraso, tendencia,
      paridade, repeticao, soma, faixas, linhas, colunas, sequencias, paresDezenas
    };
  }

  return { mean, median, stdev, quantile, histogram, comb, hitProbability, runsOf, features, frequency, delays, analyze, P_SORTEIO };
});
