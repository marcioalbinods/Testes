"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const ST = require("../js/core/storage.js");
const S = require("../js/core/stats.js");
const P = require("../js/core/parser.js");
const { seed } = require("./helpers.js");

function fakeLocalStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
}

const adapters = {
  memória: () => ST.memoryAdapter(),
  localStorage: () => ST.localStorageAdapter(fakeLocalStorage())
};

for (const [nome, make] of Object.entries(adapters)) {
  test(`[${nome}] importação de 100 concursos + 101º atualiza a janela`, async () => {
    const repo = new ST.Repository(make());
    const rep = await repo.importText(["| Sorteio | Números |", "| --- | --- |", ...seed.map(P.formatLine)].join("\n"));
    assert.equal(rep.inseridos, 100);
    assert.equal(rep.erros.length, 0);
    assert.equal(await repo.count(), 100);
    let a = S.analyze(await repo.contests());
    assert.equal(a.primeiro.concurso, 3741);
    await repo.addContest({ concurso: 3841, data: "2026-11-28", dezenas: [25, 24, 23, 22, 21, 20, 19, 18, 17, 16, 15, 14, 13, 12, 11] });
    const hist = await repo.contests();
    a = S.analyze(hist);
    assert.equal(hist.length, 101);
    assert.equal(a.janela, 100);
    assert.equal(a.primeiro.concurso, 3742);  // 3741 saiu da janela…
    assert.equal(hist[0].concurso, 3741);     // …mas continua no histórico
    assert.deepEqual(hist[100].dezenas, [11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25]);
  });

  test(`[${nome}] validações: duplicado, edição e exclusão`, async () => {
    const repo = new ST.Repository(make());
    const c = { concurso: 1, data: null, dezenas: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15] };
    await repo.addContest(c);
    await assert.rejects(repo.addContest(c), /já está cadastrado/);
    await assert.rejects(repo.addContest({ concurso: 2, dezenas: [1, 2, 3] }), /exatamente 15/);
    await repo.addContest({ ...c, concurso: 2 });
    await assert.rejects(repo.updateContest(2, { ...c, concurso: 1 }), /Já existe/);
    await repo.updateContest(2, { concurso: 3, data: "2024-02-29", dezenas: [11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25] });
    const all = await repo.contests();
    assert.deepEqual(all.map((x) => x.concurso), [1, 3]);
    assert.equal(all[1].data, "2024-02-29");
    await repo.deleteContest(1);
    assert.equal(await repo.count(), 1);
  });

  test(`[${nome}] apostas e backup/restauração`, async () => {
    const repo = new ST.Repository(make());
    await repo.importText(seed.map(P.formatLine).join("\n"));
    await repo.saveBet({ dezenas: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], modo: "equilibrado", pontuacao: 80, parametros: { semente: 1 } });
    await assert.rejects(repo.saveBet({ dezenas: [1, 1, 2] }), /inválida/);
    await repo.setMeta("settings", { mode: "frequencia" });
    const bk = JSON.parse(JSON.stringify(await repo.exportBackup()));
    assert.equal(bk.concursos.length, 100);
    assert.equal(bk.apostas.length, 1);

    const repo2 = new ST.Repository(make());
    const r = await repo2.restoreBackup(bk);
    assert.deepEqual(r, { concursos: 100, apostas: 1 });
    assert.deepEqual(await repo2.contests(), await repo.contests());
    assert.equal((await repo2.bets())[0].pontuacao, 80);
    assert.deepEqual(await repo2.getMeta("settings"), { mode: "frequencia" });

    // backup corrompido é rejeitado e não altera nada
    const ruim = JSON.parse(JSON.stringify(bk));
    ruim.concursos[3].dezenas = [1, 2, 3];
    await assert.rejects(repo2.restoreBackup(ruim), /Backup rejeitado/);
    assert.equal(await repo2.count(), 100);
    await assert.rejects(repo2.restoreBackup({ foo: 1 }), /não é um backup/);
  });
}
