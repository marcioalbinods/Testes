"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const P = require("../js/core/parser.js");
const { seed } = require("./helpers.js");

test("reconhece o formato oficial com data", () => {
  const r = P.parseLine("3840 | 27/11/2026 | 01 - 02 - 05 - 06 - 07 - 08 - 09 - 12 - 13 - 14 - 15 - 17 - 18 - 23 - 25");
  assert.equal(r.ok, true);
  assert.deepEqual(r.contest, { concurso: 3840, data: "2026-11-27", dezenas: [1, 2, 5, 6, 7, 8, 9, 12, 13, 14, 15, 17, 18, 23, 25] });
});

test("reconhece linha de tabela sem data, ; e espaços, e ordena as dezenas", () => {
  assert.equal(P.parseLine("| 3839 | 01 - 03 - 04 - 05 - 07 - 08 - 09 - 10 - 12 - 14 - 15 - 18 - 19 - 21 - 24 |").contest.data, null);
  const r = P.parseLine("3000;2024-01-05;25;24;23;22;21;20;19;18;17;16;15;14;13;12;11");
  assert.equal(r.contest.data, "2024-01-05");
  assert.deepEqual(r.contest.dezenas, [11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25]);
  assert.equal(P.parseLine("3001 05/01/2024 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15").ok, true);
});

test("ignora cabeçalhos e separadores de tabela", () => {
  assert.equal(P.parseLine("| Sorteio | Números |").skip, true);
  assert.equal(P.parseLine("| --- | --- |").skip, true);
});

test("rejeita dados inválidos com mensagem clara", () => {
  const casos = [
    ["3840 | 01 - 02 - 03 - 04 - 05 - 06 - 07 - 08 - 09 - 10 - 11 - 12 - 13 - 14", /exatamente 15/],
    ["3840 | 01 - 02 - 03 - 04 - 05 - 06 - 07 - 08 - 09 - 10 - 11 - 12 - 13 - 14 - 26", /fora do intervalo/],
    ["3840 | 01 - 01 - 03 - 04 - 05 - 06 - 07 - 08 - 09 - 10 - 11 - 12 - 13 - 14 - 15", /repetidas/],
    ["3840 | 31/02/2026 | 01 - 02 - 03 - 04 - 05 - 06 - 07 - 08 - 09 - 10 - 11 - 12 - 13 - 14 - 15", /Data inválida/],
    ["01 - 02 - 03 - 04 - 05 - 06 - 07 - 08 - 09 - 10 - 11 - 12 - 13 - 14 - 15", /concurso não identificado/],
    ["3840 | 00 - 02 - 03 - 04 - 05 - 06 - 07 - 08 - 09 - 10 - 11 - 12 - 13 - 14 - 15", /fora do intervalo/]
  ];
  for (const [linha, re] of casos) {
    const r = P.parseLine(linha);
    assert.equal(r.ok, false, linha);
    assert.match(r.motivo, re, linha);
  }
});

test("importação reporta erros, duplicados e nunca descarta silenciosamente", () => {
  const existing = [{ concurso: 10, data: null, dezenas: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15] }];
  const text = [
    "| Sorteio | Números |",
    "| --- | --- |",
    "10 | 01 - 02 - 03 - 04 - 05 - 06 - 07 - 08 - 09 - 10 - 11 - 12 - 13 - 14 - 15", // igual ao existente
    "11 | 01 - 02 - 03 - 04 - 05 - 06 - 07 - 08 - 09 - 10 - 11 - 12 - 13 - 14 - 16",
    "11 | 01 - 02 - 03 - 04 - 05 - 06 - 07 - 08 - 09 - 10 - 11 - 12 - 13 - 14 - 17", // conflito no texto
    "12 | 01 - 02 - 03",                                                          // erro
    "10 | 02 - 03 - 04 - 05 - 06 - 07 - 08 - 09 - 10 - 11 - 12 - 13 - 14 - 15 - 16" // conflito com existente
  ].join("\n");
  const r = P.parseImport(text, existing);
  assert.equal(r.validos.length, 1);
  assert.equal(r.validos[0].concurso, 11);
  assert.equal(r.duplicados.length, 1);
  assert.equal(r.erros.length, 3);
  assert.equal(r.ignoradas, 2);
  assert.equal(r.total, 5);
  // toda linha de dados tem um destino reportado
  assert.equal(r.validos.length + r.duplicados.length + r.erros.length, r.total);
});

test("importação completa os dados: data nova para concurso já existente sem data", () => {
  const existing = [{ concurso: 5, data: null, dezenas: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15] }];
  const r = P.parseImport("5 | 02/01/2024 | 01 02 03 04 05 06 07 08 09 10 11 12 13 14 15", existing);
  assert.equal(r.validos.length, 1);
  assert.equal(r.validos[0].atualizaData, true);
});

test("a base de 100 concursos fornecida é válida e reimportável", () => {
  assert.equal(seed.length, 100);
  assert.equal(seed[0].concurso, 3741);
  assert.equal(seed[99].concurso, 3840);
  const nums = new Set(seed.map((c) => c.concurso));
  assert.equal(nums.size, 100);
  seed.forEach((c) => assert.deepEqual(P.validateContest(c), []));
  const r = P.parseImport(seed.map(P.formatLine).join("\n"), []);
  assert.equal(r.validos.length, 100);
  assert.equal(r.erros.length, 0);
});

test("alerta quando datas contradizem a ordem dos concursos", () => {
  const w = P.chronologyWarnings([
    { concurso: 1, data: "2024-01-10", dezenas: [] },
    { concurso: 2, data: "2024-01-05", dezenas: [] }
  ]);
  assert.equal(w.length, 1);
});
