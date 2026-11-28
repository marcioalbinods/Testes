/* Validação de concursos e importação por texto colado. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./constants.js"));
  else (root.LF = root.LF || {}).parser = factory(root.LF.constants);
})(typeof self !== "undefined" ? self : this, function (C) {
  "use strict";

  const DATE_BR = /(\d{1,2})[\/.](\d{1,2})[\/.](\d{4})/;
  const DATE_ISO = /(\d{4})-(\d{1,2})-(\d{1,2})/;

  /** Converte "27/11/2026" ou "2026-11-27" em ISO "2026-11-27". Retorna null se inválida. */
  function parseDate(str) {
    if (str == null || str === "") return null;
    const s = String(str).trim();
    let d, m, y;
    let mt = s.match(DATE_ISO);
    if (mt) { y = +mt[1]; m = +mt[2]; d = +mt[3]; }
    else if ((mt = s.match(DATE_BR))) { d = +mt[1]; m = +mt[2]; y = +mt[3]; }
    else return undefined; // formato não reconhecido
    if (y < 2003 || y > 2100 || m < 1 || m > 12 || d < 1) return undefined;
    const dt = new Date(Date.UTC(y, m - 1, d));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return undefined;
    return `${y}-${C.pad2(m)}-${C.pad2(d)}`;
  }

  function formatDate(iso) {
    if (!iso) return "—";
    const [y, m, d] = iso.split("-");
    return `${d}/${m}/${y}`;
  }

  /** Valida um concurso. Retorna lista de mensagens de erro (vazia = válido). */
  function validateContest(c) {
    const errs = [];
    if (!c || typeof c !== "object") return ["Registro vazio ou inválido."];
    if (!Number.isInteger(c.concurso) || c.concurso < 1) errs.push("Número do concurso ausente ou inválido.");
    if (c.data !== null && c.data !== undefined && parseDate(c.data) !== c.data) errs.push("Data inválida (use DD/MM/AAAA).");
    const dz = c.dezenas;
    if (!Array.isArray(dz)) { errs.push("Dezenas ausentes."); return errs; }
    if (dz.length !== C.PICK) errs.push(`Foram informadas ${dz.length} dezenas; são necessárias exatamente 15.`);
    const fora = dz.filter((n) => !Number.isInteger(n) || n < C.MIN_NUM || n > C.MAX_NUM);
    if (fora.length) errs.push(`Dezenas fora do intervalo 01–25: ${fora.join(", ")}.`);
    const seen = new Set(), rep = new Set();
    dz.forEach((n) => (seen.has(n) ? rep.add(n) : seen.add(n)));
    if (rep.size) errs.push(`Dezenas repetidas no mesmo concurso: ${[...rep].map(C.pad2).join(", ")}.`);
    return errs;
  }

  /** Normaliza (ordena dezenas) e devolve um novo objeto. */
  function normalizeContest(c) {
    return {
      concurso: c.concurso,
      data: c.data ? c.data : null,
      dezenas: [...c.dezenas].sort((a, b) => a - b)
    };
  }

  function isHeaderOrSeparator(line) {
    const t = line.replace(/[|\s]/g, "");
    if (!t) return true;
    if (/^[-:]+$/.test(t)) return true; // | --- | --- |
    return !/\d/.test(line); // cabeçalho sem dígitos (ex.: "| Sorteio | Números |")
  }

  /**
   * Interpreta uma linha. Formatos aceitos (exemplos):
   *   3840 | 27/11/2026 | 01 - 02 - 05 - ... - 25
   *   | 3840 | 01 - 02 - 05 - ... |            (tabela, sem data)
   *   3840;27/11/2026;01;02;05;...
   *   3840 27/11/2026 01 02 05 ...
   */
  function parseLine(rawLine) {
    const line = String(rawLine).trim();
    if (isHeaderOrSeparator(line)) return { skip: true };

    let rest = line;
    let data = null;
    const dm = rest.match(DATE_ISO) || rest.match(DATE_BR);
    if (dm) {
      const parsed = parseDate(dm[0]);
      if (parsed === undefined) return { ok: false, motivo: `Data inválida: "${dm[0]}".` };
      data = parsed;
      rest = rest.replace(dm[0], " ");
    }
    const tokens = rest.match(/\d+/g) || [];
    const ints = tokens.map(Number);
    if (ints.length === 0) return { ok: false, motivo: "Nenhum número encontrado." };
    if (ints.length === C.PICK && ints.every((n) => n <= C.MAX_NUM)) {
      return { ok: false, motivo: "Número do concurso não identificado (a linha tem só 15 dezenas)." };
    }
    const contest = { concurso: ints[0], data, dezenas: ints.slice(1) };
    const errs = validateContest(contest);
    if (errs.length) return { ok: false, motivo: errs.join(" "), concurso: contest.concurso };
    return { ok: true, contest: normalizeContest(contest) };
  }

  const sameNumbers = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

  /**
   * Analisa um bloco de texto colado.
   * @param {string} text
   * @param {Array} existing concursos já cadastrados
   * @returns {{validos, erros, duplicados, ignoradas, total}}
   */
  function parseImport(text, existing = []) {
    const byNum = new Map(existing.map((c) => [c.concurso, c]));
    const inPaste = new Map();
    const validos = [], erros = [], duplicados = [];
    let ignoradas = 0, total = 0;

    String(text).split(/\r?\n/).forEach((raw, idx) => {
      const linha = idx + 1;
      if (!raw.trim()) return;
      const r = parseLine(raw);
      if (r.skip) { ignoradas++; return; }
      total++;
      if (!r.ok) { erros.push({ linha, texto: raw.trim(), motivo: r.motivo }); return; }
      const c = r.contest;
      if (inPaste.has(c.concurso)) {
        const prev = inPaste.get(c.concurso);
        if (sameNumbers(prev.dezenas, c.dezenas)) {
          duplicados.push({ linha, concurso: c.concurso, motivo: "Repetido no próprio texto (idêntico) — considerado uma única vez." });
        } else {
          erros.push({ linha, texto: raw.trim(), motivo: `Concurso ${c.concurso} aparece mais de uma vez no texto com dezenas diferentes.` });
        }
        return;
      }
      inPaste.set(c.concurso, c);
      if (byNum.has(c.concurso)) {
        const ex = byNum.get(c.concurso);
        if (sameNumbers(ex.dezenas, c.dezenas)) {
          // mesmo resultado: só completa a data se a existente estiver vazia
          if (!ex.data && c.data) validos.push({ ...c, atualizaData: true });
          else duplicados.push({ linha, concurso: c.concurso, motivo: "Já cadastrado com as mesmas dezenas — não duplicado." });
        } else {
          erros.push({ linha, texto: raw.trim(), motivo: `Concurso ${c.concurso} já está cadastrado com dezenas diferentes. Edite-o manualmente se quiser corrigir.` });
        }
        return;
      }
      validos.push(c);
    });
    return { validos, erros, duplicados, ignoradas, total };
  }

  /** Verifica se as datas informadas respeitam a ordem dos números dos concursos. */
  function chronologyWarnings(contests) {
    const dated = contests.filter((c) => c.data).sort((a, b) => a.concurso - b.concurso);
    const warns = [];
    for (let i = 1; i < dated.length; i++) {
      if (dated[i].data < dated[i - 1].data) {
        warns.push(`Concurso ${dated[i].concurso} (${formatDate(dated[i].data)}) tem data anterior ao concurso ${dated[i - 1].concurso} (${formatDate(dated[i - 1].data)}).`);
      }
    }
    return warns;
  }

  function formatLine(c) {
    return `${c.concurso} | ${c.data ? formatDate(c.data) : ""} | ${c.dezenas.map(C.pad2).join(" - ")}`;
  }

  return { parseDate, formatDate, validateContest, normalizeContest, parseLine, parseImport, chronologyWarnings, formatLine };
});
