"use strict";
const seed = require("../js/data/seed.js");

/** Gera n concursos sintéticos determinísticos (apenas para testes; nunca usados como dados reais). */
function synthetic(n, start = 1, seedVal = 7) {
  const { createRng } = require("../js/core/rng.js");
  const rand = createRng(seedVal);
  const out = [];
  for (let i = 0; i < n; i++) {
    const pool = Array.from({ length: 25 }, (_, k) => k + 1);
    for (let j = pool.length - 1; j > 0; j--) { const r = Math.floor(rand() * (j + 1)); [pool[j], pool[r]] = [pool[r], pool[j]]; }
    out.push({ concurso: start + i, data: null, dezenas: pool.slice(0, 15).sort((a, b) => a - b) });
  }
  return out;
}

module.exports = { seed, synthetic };
