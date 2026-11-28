/* Controlador da aplicação: estado, navegação e ações. */
(function (root) {
  "use strict";
  const LF = (root.LF = root.LF || {});
  const C = LF.constants, S = LF.stats, G = LF.generator, P = LF.parser, ST = LF.storage, D = LF.dom, V = LF.views;

  const NAV = [
    ["dashboard", "Dashboard", D.ICONS.dash, "Início"],
    ["gerador", "Gerador", D.ICONS.gen, "Gerar"],
    ["analise", "Análise", D.ICONS.stats, "Análise"],
    ["historico", "Histórico", D.ICONS.hist, "Histórico"],
    ["gerenciar", "Gerenciar concursos", D.ICONS.manage, "Concursos"],
    ["apostas", "Apostas salvas", D.ICONS.bets, "Apostas"]
  ];

  const defaultSettings = () => ({ mode: "equilibrado", weights: { ...C.DEFAULT_WEIGHTS }, rules: {}, candidates: {} });

  const App = {
    repo: null,
    history: [],
    bets: [],
    analysis: S.analyze([]),
    settings: defaultSettings(),
    lastResult: null,
    generatedKeys: [],
    current: "dashboard",
    dirty: new Set(),
    ui: { analysisTab: "freq", freqWindow: 100, histPage: 1, histSearch: "", histOnlyWin: false, editing: null, pick: null, importReport: "", advOpen: false },
    busy: false,

    async init() {
      const adapter = await ST.createAdapter();
      this.repo = new ST.Repository(adapter);
      D.$("#storage-info").textContent = `Dados locais · ${adapter.tipo}`;
      if (adapter.tipo === "memória") D.toast("Armazenamento persistente indisponível neste navegador: os dados serão perdidos ao fechar.", "err", 8000);

      // Primeira execução: carrega a base de 100 concursos fornecida.
      const seeded = await this.repo.getMeta("seedLoaded", false);
      if (!seeded && (await this.repo.count()) === 0 && Array.isArray(LF.seed)) {
        await this.repo.db.putMany("contests", LF.seed.map(P.normalizeContest));
        await this.repo.setMeta("seedLoaded", true);
        setTimeout(() => D.toast(`Base inicial carregada: ${LF.seed.length} concursos (${LF.seed[0].concurso}–${LF.seed[LF.seed.length - 1].concurso}).`), 400);
      }
      const saved = await this.repo.getMeta("settings", null);
      if (saved) this.settings = { ...defaultSettings(), ...saved, weights: { ...C.DEFAULT_WEIGHTS, ...(saved.weights || {}) } };

      this.renderNav();
      await this.reload();
      D.$("#loading").remove();
      const fromHash = (location.hash || "").replace("#", "");
      this.go(NAV.some((n) => n[0] === fromHash) ? fromHash : "dashboard");
      window.addEventListener("hashchange", () => {
        const h = location.hash.replace("#", "");
        if (h !== this.current && NAV.some((n) => n[0] === h)) this.go(h);
      });
    },

    renderNav() {
      D.$("#nav").innerHTML = NAV.map(([id, label, icon, short]) => `<button class="nav-btn" data-nav="${id}" aria-label="${label}">${icon}<span class="nl-full">${label}</span><span class="nl-short">${short}</span></button>`).join("");
      D.$$("[data-nav]").forEach((b) => b.addEventListener("click", () => this.go(b.dataset.nav)));
    },

    /** Recarrega dados do armazenamento e recalcula a análise (janela automática dos últimos 100). */
    async reload() {
      const prevKey = this.history.map((c) => c.concurso + ":" + c.dezenas.join(",")).join("|");
      this.history = await this.repo.contests();
      const newKey = this.history.map((c) => c.concurso + ":" + c.dezenas.join(",")).join("|");
      if (prevKey !== newKey) this.lastResult = null; // combinação anterior foi avaliada com outra janela
      this.bets = await this.repo.bets();
      this.analysis = S.analyze(this.history, C.ANALYSIS_WINDOW);
      NAV.forEach(([id]) => this.dirty.add(id));
      if (this.current) this.render(this.current);
    },

    go(view) {
      this.current = view;
      D.$$(".view").forEach((v) => v.classList.toggle("active", v.id === "view-" + view));
      D.$$("[data-nav]").forEach((b) => b.classList.toggle("active", b.dataset.nav === view));
      if (location.hash !== "#" + view) history.replaceState(null, "", "#" + view);
      document.title = `${NAV.find((n) => n[0] === view)[1]} · Lotofácil Intelligence`;
      LF.charts.hideTip();
      if (this.dirty.has(view)) this.render(view);
      window.scrollTo({ top: 0 });
    },

    render(view) {
      const el = D.$("#view-" + view);
      if (!el) return;
      V[view](el, this);
      this.dirty.delete(view);
    },

    async persistSettings() { await this.repo.setMeta("settings", this.settings); },

    actions: {}
  };

  const A = App.actions;

  /* ---------- gerador ---------- */
  A.setMode = async (m) => {
    App.settings.mode = m;
    await App.persistSettings();
    App.render("gerador");
  };
  A.setWeight = (k, v) => { App.settings.weights[k] = v; clearTimeout(A._wt); A._wt = setTimeout(() => App.persistSettings(), 300); };
  A.setRule = async (k, on) => {
    const m = App.settings.mode;
    App.settings.rules[m] = { ...C.MODES[m].regras, ...(App.settings.rules[m] || {}), [k]: on };
    await App.persistSettings();
  };
  A.setCandidates = async (n) => {
    if (!Number.isFinite(n) || n < 1) n = C.MODES[App.settings.mode].candidatos;
    App.settings.candidates[App.settings.mode] = Math.min(2000, Math.round(n));
    await App.persistSettings();
  };
  A.resetWeights = async () => {
    App.settings.weights = { ...C.DEFAULT_WEIGHTS };
    App.settings.rules = {}; App.settings.candidates = {};
    await App.persistSettings();
    App.render("gerador");
    D.toast("Pesos e regras restaurados para o padrão.");
  };

  A.generate = async () => {
    if (App.busy) return;
    App.busy = true;
    if (App.current !== "gerador") App.go("gerador");
    const el = D.$("#view-gerador");
    const btn = D.$("#btn-gerar", el);
    if (btn) { btn.disabled = true; btn.classList.add("busy"); }
    const area = D.$("#result-area", el);
    const stop = V.spinBalls(area);
    area.scrollIntoView({ behavior: "smooth", block: window.innerWidth < 860 ? "start" : "nearest" });
    const started = performance.now();
    try {
      await new Promise((r) => setTimeout(r, 30)); // deixa a animação começar
      const st = App.settings, m = st.mode;
      const result = G.generate(App.analysis, {
        mode: m,
        weights: st.weights,
        rules: st.rules[m],
        candidates: st.candidates[m],
        avoid: App.generatedKeys.slice(-200).map((k) => k.split(",").map(Number))
      });
      App.generatedKeys.push(result.dezenas.join(","));
      const wait = Math.max(0, 650 - (performance.now() - started));
      await new Promise((r) => setTimeout(r, wait));
      App.lastResult = result;
      stop();
      V.renderResult(area, App, result, true);
    } catch (e) {
      stop();
      area.innerHTML = `<div class="alert">Erro ao gerar a combinação: ${D.esc(e.message)}</div>`;
      console.error(e);
    } finally {
      App.busy = false;
      if (btn) { btn.disabled = false; btn.classList.remove("busy"); }
    }
  };

  A.copy = async (dz) => {
    const ok = await D.copyText(dz.map(C.pad2).join(" - "));
    D.toast(ok ? "Números copiados: " + dz.map(C.pad2).join(" ") : "Não foi possível copiar automaticamente.", ok ? "ok" : "err");
  };

  A.saveBet = async (r) => {
    const key = r.dezenas.join(",") + "|" + r.geradoEm;
    if (App.bets.some((b) => b.dezenas.join(",") + "|" + b.geradoEm === key)) { D.toast("Esta combinação já está salva."); return; }
    const a = App.analysis;
    await App.repo.saveBet({
      dezenas: r.dezenas,
      modo: r.mode,
      pontuacao: r.score,
      geradoEm: r.geradoEm,
      explicacao: G.explain(r, a.janela ? a : null),
      parametros: {
        semente: r.seed, temperatura: r.temperatura ?? null, pesos: r.pesos, pesosUsuario: { ...App.settings.weights },
        regras: r.regrasAtivas || null, candidatos: App.settings.candidates[r.mode] || C.MODES[r.mode].candidatos,
        uniforme: r.uniforme, regrasRelaxadas: r.regrasRelaxadas,
        janela: a.janela ? { de: a.primeiro.concurso, ate: a.ultimo.concurso, n: a.janela } : null,
        caracteristicas: r.features
      }
    });
    App.bets = await App.repo.bets();
    App.dirty.add("apostas");
    D.toast("Aposta salva em “Apostas salvas”.");
  };

  A.deleteBet = async (id) => {
    if (!(await D.confirmBox("Excluir esta aposta salva?", { ok: "Excluir", danger: true }))) return;
    await App.repo.deleteBet(id);
    App.bets = await App.repo.bets();
    App.render("apostas");
    D.toast("Aposta excluída.");
  };

  A.compare = (dz, title) => {
    if (!App.history.length) { D.toast("Cadastre concursos para comparar.", "err"); return; }
    V.comparison(App, dz, title);
  };

  /* ---------- concursos ---------- */
  A.saveContest = async (c, originalNum) => {
    try {
      if (originalNum != null) await App.repo.updateContest(originalNum, c);
      else await App.repo.addContest(c);
      const isNew = originalNum == null;
      App.ui.editing = null; App.ui.pick = null;
      await App.reload();
      D.toast(isNew ? `Concurso ${c.concurso} cadastrado. Análise atualizada.` : `Concurso ${c.concurso} atualizado. Análise recalculada.`);
      return null;
    } catch (e) {
      return e.message;
    }
  };

  A.deleteContest = async (num) => {
    if (!(await D.confirmBox(`Excluir o concurso ${num}? A análise será recalculada.`, { ok: "Excluir", danger: true }))) return;
    await App.repo.deleteContest(num);
    if (App.ui.editing === num) { App.ui.editing = null; App.ui.pick = null; }
    await App.reload();
    D.toast(`Concurso ${num} excluído.`);
  };

  A.importText = async (text) => {
    if (!text.trim()) { D.toast("Cole os concursos no campo de importação.", "err"); return; }
    const rep = await App.repo.importText(text);
    App.ui.importReport = V.importReportHtml(rep);
    await App.reload();
    D.toast(`${rep.inseridos} importado(s), ${rep.erros.length} erro(s).`, rep.erros.length ? "err" : "ok", 5000);
    return rep;
  };

  A.exportContests = (fmtType) => {
    const list = App.history;
    if (!list.length) { D.toast("Não há concursos para exportar.", "err"); return; }
    const name = `lotofacil-concursos-${D.stamp()}`;
    if (fmtType === "json") D.download(name + ".json", JSON.stringify(list, null, 2));
    else if (fmtType === "csv") {
      const head = ["concurso", "data", ...Array.from({ length: 15 }, (_, i) => `d${i + 1}`)].join(";");
      D.download(name + ".csv", "﻿" + [head, ...list.map((c) => [c.concurso, c.data ? P.formatDate(c.data) : "", ...c.dezenas.map(C.pad2)].join(";"))].join("\n"), "text/csv");
    } else D.download(name + ".txt", list.map(P.formatLine).join("\n"), "text/plain");
    D.toast(`Exportados ${list.length} concursos.`);
  };

  A.backup = async () => {
    const data = await App.repo.exportBackup();
    D.download(`lotofacil-backup-${D.stamp()}.json`, JSON.stringify(data, null, 2));
    D.toast(`Backup gerado: ${data.concursos.length} concursos e ${data.apostas.length} apostas.`);
    return data;
  };

  A.restore = async (file) => {
    try {
      const text = await file.text();
      let obj;
      try { obj = JSON.parse(text); } catch (e) { throw new Error("O arquivo não é um JSON válido."); }
      if (!(await D.confirmBox(`Restaurar este backup? Os dados atuais (${App.history.length} concursos, ${App.bets.length} apostas) serão substituídos.`, { ok: "Restaurar" }))) return;
      const r = await App.repo.restoreBackup(obj);
      await App.repo.setMeta("seedLoaded", true);
      const s = await App.repo.getMeta("settings", null);
      App.settings = s ? { ...defaultSettings(), ...s, weights: { ...C.DEFAULT_WEIGHTS, ...(s.weights || {}) } } : defaultSettings();
      App.lastResult = null;
      await App.reload();
      D.toast(`Backup restaurado: ${r.concursos} concursos e ${r.apostas} apostas.`);
    } catch (e) {
      D.modal("Não foi possível restaurar", `<div class="alert" style="white-space:pre-line">${D.esc(e.message)}</div><p class="small muted">Nenhum dado foi alterado.</p>`, { narrow: true });
    }
  };

  A.restoreSeed = async () => {
    const text = LF.seed.map(P.formatLine).join("\n");
    const rep = await App.repo.importText(text);
    await App.repo.setMeta("seedLoaded", true);
    App.ui.importReport = V.importReportHtml(rep);
    await App.reload();
    D.toast(`Base inicial: ${rep.inseridos} concurso(s) adicionados, ${rep.duplicados.length} já existiam, ${rep.erros.length} conflito(s).`, rep.erros.length ? "err" : "ok", 5000);
  };

  A.wipe = async () => {
    if (!(await D.confirmBox("Apagar TODOS os concursos, apostas e configurações deste navegador? Faça um backup antes se quiser guardar os dados.", { ok: "Apagar tudo", danger: true }))) return;
    await App.repo.clearAll();
    await App.repo.setMeta("seedLoaded", true); // não recarrega a base automaticamente
    App.settings = defaultSettings();
    App.lastResult = null; App.ui.importReport = "";
    await App.reload();
    D.toast("Todos os dados foram apagados.");
  };

  LF.app = App;
  document.addEventListener("DOMContentLoaded", () => App.init().catch((e) => {
    console.error(e);
    const l = D.$("#loading");
    if (l) l.innerHTML = `<div class="alert">Falha ao iniciar: ${D.esc(e.message)}</div>`;
  }));
})(typeof self !== "undefined" ? self : this);
