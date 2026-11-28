/*
 * Armazenamento local persistente.
 *  - IndexedDB (preferencial)
 *  - localStorage (alternativa automática)
 *  - memória (testes / navegação privada sem armazenamento)
 * + Repositório com as regras de negócio (validação, duplicidade, backup).
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./constants.js"), require("./parser.js"));
  else { const LF = (root.LF = root.LF || {}); LF.storage = factory(LF.constants, LF.parser); }
})(typeof self !== "undefined" ? self : this, function (C, P) {
  "use strict";

  const DB_NAME = "lotofacil-intelligence";
  const DB_VERSION = 1;
  const BACKUP_FORMAT = "lotofacil-intelligence-backup";
  const BACKUP_VERSION = 1;

  /* ---------------- adaptadores ---------------- */

  function memoryAdapter() {
    const stores = { contests: new Map(), bets: new Map(), meta: new Map() };
    let seq = 0;
    const clone = (v) => JSON.parse(JSON.stringify(v));
    return {
      tipo: "memória",
      async getAll(store) { return [...stores[store].values()].map(clone); },
      async get(store, k) { const v = stores[store].get(k); return v === undefined ? undefined : clone(v); },
      async put(store, val) {
        const v = clone(val);
        if (store === "bets" && v.id == null) v.id = ++seq;
        if (store === "bets") seq = Math.max(seq, v.id);
        const k = store === "contests" ? v.concurso : store === "bets" ? v.id : v.key;
        stores[store].set(k, v);
        return k;
      },
      async putMany(store, vals) { for (const v of vals) await this.put(store, v); },
      async delete(store, k) { stores[store].delete(k); },
      async clear(store) { stores[store].clear(); }
    };
  }

  function localStorageAdapter(ls) {
    const PREFIX = DB_NAME + ":";
    const load = (s) => { try { return JSON.parse(ls.getItem(PREFIX + s) || "[]"); } catch (e) { return []; } };
    const save = (s, arr) => ls.setItem(PREFIX + s, JSON.stringify(arr));
    const keyOf = (s, v) => (s === "contests" ? v.concurso : s === "bets" ? v.id : v.key);
    return {
      tipo: "localStorage",
      async getAll(s) { return load(s); },
      async get(s, k) { return load(s).find((v) => keyOf(s, v) === k); },
      async put(s, val) {
        const arr = load(s);
        const v = { ...val };
        if (s === "bets" && v.id == null) v.id = arr.reduce((m, b) => Math.max(m, b.id), 0) + 1;
        const k = keyOf(s, v);
        const i = arr.findIndex((x) => keyOf(s, x) === k);
        if (i >= 0) arr[i] = v; else arr.push(v);
        save(s, arr);
        return k;
      },
      async putMany(s, vals) { for (const v of vals) await this.put(s, v); },
      async delete(s, k) { save(s, load(s).filter((v) => keyOf(s, v) !== k)); },
      async clear(s) { save(s, []); }
    };
  }

  function idbAdapter(idb) {
    let dbp = null;
    const open = () => {
      if (dbp) return dbp;
      dbp = new Promise((res, rej) => {
        const req = idb.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains("contests")) db.createObjectStore("contests", { keyPath: "concurso" });
          if (!db.objectStoreNames.contains("bets")) db.createObjectStore("bets", { keyPath: "id", autoIncrement: true });
          if (!db.objectStoreNames.contains("meta")) db.createObjectStore("meta", { keyPath: "key" });
        };
        req.onsuccess = () => res(req.result);
        req.onerror = () => rej(req.error);
        req.onblocked = () => rej(new Error("IndexedDB bloqueado por outra aba."));
      });
      return dbp;
    };
    const tx = async (store, mode, fn) => {
      const db = await open();
      return new Promise((res, rej) => {
        const t = db.transaction(store, mode);
        const os = t.objectStore(store);
        let out;
        Promise.resolve(fn(os, (v) => (out = v))).catch(rej);
        t.oncomplete = () => res(out);
        t.onerror = () => rej(t.error);
        t.onabort = () => rej(t.error || new Error("Transação abortada"));
      });
    };
    const reqP = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    return {
      tipo: "IndexedDB",
      open,
      getAll: (s) => tx(s, "readonly", async (os, set) => set(await reqP(os.getAll()))),
      get: (s, k) => tx(s, "readonly", async (os, set) => set(await reqP(os.get(k)))),
      put: (s, v) => tx(s, "readwrite", async (os, set) => {
        const val = { ...v };
        if (s === "bets" && val.id == null) delete val.id;
        set(await reqP(os.put(val)));
      }),
      putMany: (s, vals) => tx(s, "readwrite", (os) => { vals.forEach((v) => os.put(v)); }),
      delete: (s, k) => tx(s, "readwrite", (os) => { os.delete(k); }),
      clear: (s) => tx(s, "readwrite", (os) => { os.clear(); })
    };
  }

  /** Escolhe o melhor adaptador disponível. */
  async function createAdapter() {
    const g = typeof globalThis !== "undefined" ? globalThis : {};
    if (g.indexedDB) {
      try { const a = idbAdapter(g.indexedDB); await a.open(); return a; } catch (e) { /* cai para o próximo */ }
    }
    try {
      if (g.localStorage) { g.localStorage.setItem("__lf_test", "1"); g.localStorage.removeItem("__lf_test"); return localStorageAdapter(g.localStorage); }
    } catch (e) { /* sem localStorage */ }
    return memoryAdapter();
  }

  /* ---------------- repositório ---------------- */

  class Repository {
    constructor(adapter) { this.db = adapter; }

    async contests() {
      return (await this.db.getAll("contests")).sort((a, b) => a.concurso - b.concurso);
    }

    async count() { return (await this.db.getAll("contests")).length; }

    /** Adiciona um concurso validado. Lança Error com mensagem clara se inválido/duplicado. */
    async addContest(c, { allowReplace = false } = {}) {
      const errs = P.validateContest(c);
      if (errs.length) throw new Error(errs.join(" "));
      const n = P.normalizeContest(c);
      if (!allowReplace && (await this.db.get("contests", n.concurso))) {
        throw new Error(`O concurso ${n.concurso} já está cadastrado.`);
      }
      await this.db.put("contests", n);
      return n;
    }

    /** Edita um concurso (permite trocar o número, desde que não colida). */
    async updateContest(originalNum, c) {
      const errs = P.validateContest(c);
      if (errs.length) throw new Error(errs.join(" "));
      const n = P.normalizeContest(c);
      if (n.concurso !== originalNum && (await this.db.get("contests", n.concurso))) {
        throw new Error(`Já existe o concurso ${n.concurso}.`);
      }
      if (n.concurso !== originalNum) await this.db.delete("contests", originalNum);
      await this.db.put("contests", n);
      return n;
    }

    async deleteContest(num) { await this.db.delete("contests", num); }

    /** Importa texto colado. Retorna relatório completo (nada é descartado silenciosamente). */
    async importText(text) {
      const existing = await this.contests();
      const rep = P.parseImport(text, existing);
      const toSave = rep.validos.map((c) => ({ concurso: c.concurso, data: c.data, dezenas: c.dezenas }));
      if (toSave.length) await this.db.putMany("contests", toSave);
      rep.inseridos = rep.validos.filter((c) => !c.atualizaData).length;
      rep.datasAtualizadas = rep.validos.filter((c) => c.atualizaData).length;
      return rep;
    }

    async bets() { return (await this.db.getAll("bets")).sort((a, b) => (b.criadoEm || "").localeCompare(a.criadoEm || "")); }
    async saveBet(bet) {
      if (!Array.isArray(bet.dezenas) || bet.dezenas.length !== C.PICK || new Set(bet.dezenas).size !== C.PICK ||
          bet.dezenas.some((d) => !Number.isInteger(d) || d < 1 || d > 25)) throw new Error("Aposta inválida.");
      return this.db.put("bets", { ...bet, criadoEm: bet.criadoEm || new Date().toISOString() });
    }
    async deleteBet(id) { await this.db.delete("bets", id); }

    async getMeta(key, def = null) { const v = await this.db.get("meta", key); return v ? v.value : def; }
    async setMeta(key, value) { await this.db.put("meta", { key, value }); }

    async exportBackup() {
      return {
        formato: BACKUP_FORMAT, versao: BACKUP_VERSION, exportadoEm: new Date().toISOString(),
        concursos: await this.contests(),
        apostas: await this.bets(),
        meta: await this.db.getAll("meta")
      };
    }

    /** Restaura um backup. Valida tudo antes de gravar; se houver erro, nada é alterado. */
    async restoreBackup(obj) {
      if (!obj || obj.formato !== BACKUP_FORMAT) throw new Error("Arquivo não é um backup do Lotofácil Intelligence.");
      if (!Array.isArray(obj.concursos)) throw new Error("Backup sem a lista de concursos.");
      const erros = [];
      const nums = new Set();
      const concursos = obj.concursos.map((c, i) => {
        const e = P.validateContest(c);
        if (nums.has(c && c.concurso)) e.push("concurso duplicado no backup");
        nums.add(c && c.concurso);
        if (e.length) erros.push(`Concurso #${i + 1} (${c && c.concurso}): ${e.join(" ")}`);
        return e.length ? null : P.normalizeContest(c);
      });
      const apostas = Array.isArray(obj.apostas) ? obj.apostas : [];
      apostas.forEach((b, i) => {
        if (!b || !Array.isArray(b.dezenas) || b.dezenas.length !== 15 || new Set(b.dezenas).size !== 15 || b.dezenas.some((d) => d < 1 || d > 25)) erros.push(`Aposta #${i + 1}: dezenas inválidas.`);
      });
      if (erros.length) throw new Error("Backup rejeitado:\n" + erros.slice(0, 20).join("\n") + (erros.length > 20 ? `\n… e mais ${erros.length - 20}` : ""));
      await this.db.clear("contests");
      await this.db.clear("bets");
      await this.db.clear("meta");
      if (concursos.length) await this.db.putMany("contests", concursos);
      if (apostas.length) await this.db.putMany("bets", apostas);
      const meta = Array.isArray(obj.meta) ? obj.meta.filter((m) => m && typeof m.key === "string") : [];
      if (meta.length) await this.db.putMany("meta", meta);
      return { concursos: concursos.length, apostas: apostas.length };
    }

    async clearAll() { await this.db.clear("contests"); await this.db.clear("bets"); await this.db.clear("meta"); }
  }

  return { createAdapter, memoryAdapter, localStorageAdapter, idbAdapter, Repository, BACKUP_FORMAT };
});
