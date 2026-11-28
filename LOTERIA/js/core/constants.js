/* Constantes e utilidades comuns da Lotofácil. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else (root.LF = root.LF || {}).constants = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const MIN_NUM = 1;
  const MAX_NUM = 25;
  const PICK = 15;
  const NUMBERS = Array.from({ length: MAX_NUM }, (_, i) => i + 1);

  /** Janela de análise padrão (últimos N concursos). */
  const ANALYSIS_WINDOW = 100;
  /** Abaixo disto, o gerador usa distribuição uniforme. */
  const MIN_CONTESTS_FOR_STATS = 10;
  const FREQ_WINDOWS = [10, 20, 50, 100];

  /** Faixas 01–05, 06–10, ... (coincidem com as linhas do volante 5x5). */
  const GROUPS = [
    [1, 5], [6, 10], [11, 15], [16, 20], [21, 25]
  ];
  const groupOf = (n) => Math.floor((n - 1) / 5); // 0..4 (também = linha)
  const rowOf = groupOf;
  const colOf = (n) => (n - 1) % 5; // 0..4
  const GROUP_LABELS = ["01–05", "06–10", "11–15", "16–20", "21–25"];
  const ROW_LABELS = ["Linha 1", "Linha 2", "Linha 3", "Linha 4", "Linha 5"];
  const COL_LABELS = ["Coluna 1", "Coluna 2", "Coluna 3", "Coluna 4", "Coluna 5"];

  /**
   * Pesos iniciais (percentuais). São parâmetros heurísticos do gerador,
   * NÃO probabilidades de sorteio.
   */
  const DEFAULT_WEIGHTS = Object.freeze({
    freqGeral: 20,
    freqRecente: 20,
    freqIntermediaria: 10,
    atraso: 5,
    paridade: 10,
    faixas: 10,
    soma: 10,
    repeticao: 5,
    estrutura: 10 // linhas, colunas e sequências
  });

  const WEIGHT_LABELS = {
    freqGeral: "Frequência geral (100)",
    freqRecente: "Frequência recente (10/20)",
    freqIntermediaria: "Frequência intermediária (50)",
    atraso: "Atraso",
    paridade: "Pares e ímpares",
    faixas: "Distribuição por faixas",
    soma: "Soma das dezenas",
    repeticao: "Repetição do concurso anterior",
    estrutura: "Linhas, colunas e sequências"
  };

  /** Critérios que pontuam dezenas individualmente. */
  const NUMBER_CRITERIA = ["freqGeral", "freqRecente", "freqIntermediaria", "atraso"];
  /** Critérios que pontuam a combinação completa. */
  const COMBO_CRITERIA = ["paridade", "faixas", "soma", "repeticao", "estrutura"];

  const MODES = Object.freeze({
    equilibrado: {
      id: "equilibrado",
      nome: "Modo Equilibrado",
      descricao: "Combina os critérios estatísticos de forma equilibrada.",
      temperatura: 2.2,   // força da ponderação na seleção das dezenas
      candidatos: 60,     // combinações válidas avaliadas por clique
      multiplicadores: {},
      regras: { soma: true, paridade: true, faixas: true, repeticao: true, sequencia: true }
    },
    frequencia: {
      id: "frequencia",
      nome: "Modo Frequência",
      descricao: "Dá maior peso à frequência histórica e recente.",
      temperatura: 3.6,
      candidatos: 90,
      multiplicadores: { freqGeral: 2, freqRecente: 2, freqIntermediaria: 1.5, atraso: 0.4 },
      regras: { soma: true, paridade: true, faixas: true, repeticao: true, sequencia: true }
    },
    aleatorio: {
      id: "aleatorio",
      nome: "Modo Aleatório Controlado",
      descricao: "Maior influência da aleatoriedade, mantendo só critérios básicos.",
      temperatura: 0.6,
      candidatos: 6,
      multiplicadores: {},
      regras: { soma: true, paridade: true, faixas: false, repeticao: false, sequencia: false }
    }
  });

  const pad2 = (n) => String(n).padStart(2, "0");
  const sum = (arr) => arr.reduce((a, b) => a + b, 0);
  const isEven = (n) => n % 2 === 0;

  return {
    MIN_NUM, MAX_NUM, PICK, NUMBERS, ANALYSIS_WINDOW, MIN_CONTESTS_FOR_STATS, FREQ_WINDOWS,
    GROUPS, GROUP_LABELS, ROW_LABELS, COL_LABELS, groupOf, rowOf, colOf,
    DEFAULT_WEIGHTS, WEIGHT_LABELS, NUMBER_CRITERIA, COMBO_CRITERIA, MODES,
    pad2, sum, isEven
  };
});
