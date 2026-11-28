/* Renderização das seis seções. Cada view recebe (elemento, App). */
(function (root) {
  "use strict";
  const LF = (root.LF = root.LF || {});
  const C = LF.constants, S = LF.stats, G = LF.generator, P = LF.parser, D = LF.dom, CH = LF.charts;
  const { esc, ball, balls, volante, fmt, fmtInt } = D;

  const head = (title, sub, right = "") => `<div class="topbar"><div><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ""}</div><div class="chips">${right}</div></div>`;

  function windowChips(a) {
    if (!a || !a.janela) return `<span class="chip warn">Nenhum concurso cadastrado</span>`;
    return `<span class="chip"><b>${fmtInt(a.totalHistorico)}</b> no histórico</span>
      <span class="chip gold">Janela: <b>${a.janela}</b> concursos (${a.primeiro.concurso}–${a.ultimo.concurso})</span>`;
  }

  function insufficient(a) {
    if (a && a.suficiente) return "";
    return `<div class="alert">Dados históricos insuficientes (${a ? a.janela : 0} concurso(s); mínimo ${C.MIN_CONTESTS_FOR_STATS}). O gerador está usando <b>distribuição uniforme</b> e as estatísticas têm pouco significado. Cadastre mais concursos em “Gerenciar concursos”.</div>`;
  }

  const classTag = (c) => `<span class="tag ${c}">${c}</span>`;

  /* ======================= DASHBOARD ======================= */
  function dashboard(el, App) {
    const a = App.analysis;
    if (!a.janela) {
      el.innerHTML = head("Dashboard", "Visão geral da análise") + insufficient(a) +
        `<div class="card empty">Nenhum concurso cadastrado. <br><br><button class="btn gold" data-go="gerenciar">Cadastrar concursos</button></div>`;
      return bindGo(el, App);
    }
    const u = a.ultimo, uf = a.feats[a.feats.length - 1];
    const f100 = a.freq[100];
    const hot = f100.mais, cold = f100.menos;
    const atr = a.rankingAtraso.slice(0, 5);
    const tendUp = a.tendencia.slice(0, 4), tendDown = a.tendencia.slice(-4).reverse();
    el.innerHTML = head("Dashboard", "Exploração estatística dos concursos cadastrados", windowChips(a)) + insufficient(a) + `
    <div class="grid g-4">
      <div class="card kpi"><div class="label">Concursos armazenados</div><div class="value">${fmtInt(a.totalHistorico)}</div><div class="hint">${a.janela} na janela de análise</div></div>
      <div class="card kpi"><div class="label">Último concurso</div><div class="value">${u.concurso}</div><div class="hint">${u.data ? P.formatDate(u.data) : "data não informada"}</div></div>
      <div class="card kpi"><div class="label">Soma média</div><div class="value">${fmt(a.soma.media)}</div><div class="hint">desvio padrão ${fmt(a.soma.desvio)} · de ${a.soma.min} a ${a.soma.max}</div></div>
      <div class="card kpi"><div class="label">Repetição média</div><div class="value">${fmt(a.repeticao.media)}</div><div class="hint">dezenas repetidas do concurso anterior</div></div>
    </div>

    <div class="grid g-2" style="margin-top:18px">
      <div class="card">
        <div class="card-head"><div><h2>Concurso ${u.concurso}</h2><p class="sub">Último resultado cadastrado</p></div><span class="chip">${uf.pares}P / ${uf.impares}I · soma ${uf.soma}${uf.repetidas != null ? ` · ${uf.repetidas} repetidas` : ""}</span></div>
        <div class="volante-wrap">${volante(u.dezenas)}
          <div style="flex:1;min-width:200px">
            <p class="sub" style="margin-bottom:8px">Faixas (01–05 … 21–25)</p>
            <div class="balls">${uf.faixas.map((q, i) => `<span class="chip"><b>${q}</b> ${C.GROUP_LABELS[i]}</span>`).join("")}</div>
            <p class="sub" style="margin:14px 0 8px">Colunas do volante</p>
            <div class="balls">${uf.colunas.map((q, i) => `<span class="chip"><b>${q}</b> C${i + 1}</span>`).join("")}</div>
          </div>
        </div>
      </div>
      <div class="card result" style="display:flex;flex-direction:column;justify-content:center">
        <h2 style="margin-bottom:6px">Pronto para uma nova combinação?</h2>
        <p class="sub">Seleção aleatória ponderada pelos indicadores da janela atual.</p>
        <button class="btn-hero" data-go="gerador" data-autogen="1">Gerar 15 números pra mim</button>
        <p class="faint small" style="margin-top:14px">Toda combinação de 15 dezenas tem a mesma chance num sorteio justo: 1 em ${fmtInt(G.TOTAL_COMBINACOES)}.</p>
      </div>
    </div>

    <div class="grid g-3" style="margin-top:18px">
      <div class="card"><h3>Frequência alta (100)</h3><p class="sub">Mais sorteadas na janela</p>${rankList(hot.map((r) => [r.dezena, `${r.qtd}× · ${fmt(r.pct, 0)}%`]))}</div>
      <div class="card"><h3>Frequência baixa (100)</h3><p class="sub">Menos sorteadas na janela</p>${rankList(cold.map((r) => [r.dezena, `${r.qtd}× · ${fmt(r.pct, 0)}%`]))}</div>
      <div class="card"><h3>Maiores atrasos</h3><p class="sub">Concursos seguidos sem aparecer</p>${rankList(atr.map((r) => [r.dezena, `${r.atual} concurso${r.atual === 1 ? "" : "s"}`]))}</div>
    </div>

    <div class="grid g-2" style="margin-top:18px">
      <div class="card"><h3>Frequência das 25 dezenas (100)</h3><p class="sub">Linha dourada = valor esperado sob sorteio uniforme (${fmt(f100.esperado, 0)})</p><div id="dash-freq"></div></div>
      <div class="card"><h3>Recente × histórico</h3><p class="sub">Diferença média (p.p.) entre os últimos 10/20 e os 100 concursos</p>
        <div class="grid g-2"><div><p class="small green-t" style="margin:0 0 6px">Acima do histórico</p>${rankList(tendUp.map((t) => [t.dezena, `${t.delta > 0 ? "+" : ""}${fmt(t.delta)} p.p.`]))}</div>
        <div><p class="small" style="margin:0 0 6px;color:var(--blue)">Abaixo do histórico</p>${rankList(tendDown.map((t) => [t.dezena, `${fmt(t.delta)} p.p.`]))}</div></div>
      </div>
    </div>
    <div class="disclaimer" style="margin-top:18px">Os resultados anteriores são tratados como amostra estatística. Os sorteios são independentes: frequências, atrasos e padrões passados não preveem o próximo resultado.</div>`;
    CH.bar(D.$("#dash-freq", el), {
      labels: C.NUMBERS.map(C.pad2), values: f100.rows.map((r) => r.qtd),
      colors: f100.rows.map((r) => (r.classe === "alta" ? "url(#gGold)" : r.classe === "baixa" ? "#2f6f8f" : "url(#gGreen)")),
      ref: { value: f100.esperado, label: "esperado" }, height: 230,
      tips: f100.rows.map((r) => `<b>Dezena ${C.pad2(r.dezena)}</b><br>${r.qtd} de ${f100.concursos} concursos (${fmt(r.pct)}%)<br>${r.classe}`)
    });
    bindGo(el, App);
  }

  function rankList(items) {
    return `<div class="list">${items.map(([n, txt], i) => `<div style="display:flex;align-items:center;gap:10px"><span class="faint small" style="width:14px">${i + 1}</span>${ball(n, "sm")}<span class="small">${txt}</span></div>`).join("")}</div>`;
  }

  function bindGo(el, App) {
    D.$$("[data-go]", el).forEach((b) => b.addEventListener("click", () => {
      App.go(b.dataset.go);
      if (b.dataset.autogen) App.actions.generate();
    }));
  }

  /* ======================= GERADOR ======================= */
  function gerador(el, App) {
    const a = App.analysis, st = App.settings;
    const mode = C.MODES[st.mode];
    const eff = G.effectiveWeights(st.weights, mode);
    el.innerHTML = head("Gerador de apostas", "Seleção aleatória ponderada com múltiplos critérios", windowChips(a)) + insufficient(a) + `
    <div class="card">
      <h2>1. Escolha o modo</h2><p class="sub">O modo altera a força da ponderação, a quantidade de candidatos avaliados e as regras ativas.</p>
      <div class="modes">${Object.values(C.MODES).map((m) => `<button class="mode ${m.id === st.mode ? "active" : ""}" data-mode="${m.id}" aria-pressed="${m.id === st.mode}"><b>${m.nome}</b><span>${m.descricao}</span></button>`).join("")}</div>
      <div style="margin-top:22px;text-align:center">
        <button class="btn-hero" id="btn-gerar">Gerar 15 números pra mim</button>
      </div>

      <details class="adv" id="adv">
        <summary>Pesos e regras de composição (avançado)</summary>
        <div class="adv-body">
          <p class="sub">Pesos são <b>parâmetros heurísticos</b> do gerador, normalizados automaticamente para 100%. Não são probabilidades de uma dezena ser sorteada.${mode.id === "frequencia" ? " No Modo Frequência, os critérios de frequência são multiplicados (×2 / ×1,5) e o atraso reduzido (×0,4)." : ""}</p>
          <div id="weights">${Object.keys(C.DEFAULT_WEIGHTS).map((k) => `
            <div class="range"><label for="w-${k}">${C.WEIGHT_LABELS[k]}</label>
              <input type="range" id="w-${k}" data-w="${k}" min="0" max="50" step="1" value="${st.weights[k]}">
              <span class="pct" data-pct="${k}">${fmt(eff[k] * 100, 1)}%</span></div>`).join("")}</div>
          <div class="grid g-2" style="margin-top:16px">
            <div>
              <p class="small muted" style="margin:0 0 8px">Regras de composição do modo atual (limites = mínimo e máximo observados na janela)</p>
              <div style="display:grid;gap:8px">
                ${[["soma", "Soma dentro do intervalo observado"], ["paridade", "Pares/ímpares em divisão já observada"], ["faixas", "Quantidade por faixa já observada"], ["repeticao", "Repetição do último concurso já observada"], ["sequencia", "Sequências consecutivas já observadas"]]
                  .map(([k, l]) => `<label class="check"><input type="checkbox" data-rule="${k}" ${(st.rules[st.mode] || mode.regras)[k] ? "checked" : ""}> ${l}</label>`).join("")}
              </div>
            </div>
            <div class="field"><label for="cand">Candidatos válidos avaliados por clique (${mode.nome}: padrão ${mode.candidatos})</label>
              <input class="input" type="number" id="cand" min="1" max="2000" value="${st.candidates[st.mode] || mode.candidatos}">
              <p class="small faint" style="margin:4px 0 0">Mais candidatos → combinações com pontuação maior, porém mais parecidas entre si. Limite: 8.000 tentativas por clique.</p>
            </div>
          </div>
          <div class="btn-row" style="margin-top:14px"><button class="btn sm" id="reset-w">Restaurar pesos e regras padrão</button></div>
        </div>
      </details>
    </div>
    <div id="result-area" style="margin-top:18px">${App.lastResult ? "" : `<div class="card empty">Clique em <b class="gold-t">GERAR 15 NÚMEROS PRA MIM</b> para criar uma combinação.</div>`}</div>`;

    D.$$("[data-mode]", el).forEach((b) => b.addEventListener("click", () => App.actions.setMode(b.dataset.mode)));
    D.$("#btn-gerar", el).addEventListener("click", () => App.actions.generate());
    const adv = D.$("#adv", el);
    if (App.ui.advOpen) adv.open = true;
    adv.addEventListener("toggle", () => (App.ui.advOpen = adv.open));
    D.$$("[data-w]", el).forEach((r) => r.addEventListener("input", () => {
      App.actions.setWeight(r.dataset.w, +r.value);
      const e2 = G.effectiveWeights(App.settings.weights, C.MODES[App.settings.mode]);
      D.$$("[data-pct]", el).forEach((s) => (s.textContent = fmt(e2[s.dataset.pct] * 100, 1) + "%"));
    }));
    D.$$("[data-rule]", el).forEach((c) => c.addEventListener("change", () => App.actions.setRule(c.dataset.rule, c.checked)));
    D.$("#cand", el).addEventListener("change", (e) => App.actions.setCandidates(+e.target.value));
    D.$("#reset-w", el).addEventListener("click", () => App.actions.resetWeights());
    if (App.lastResult) renderResult(D.$("#result-area", el), App, App.lastResult, false);
  }

  function renderResult(box, App, r, animate = true) {
    const a = App.analysis, f = r.features;
    const top = r.breakdown.slice(0, 3);
    const prev = a.ultimo ? new Set(a.ultimo.dezenas) : null;
    box.innerHTML = `
    <div class="card result">
      <div class="card-head" style="text-align:left">
        <div><h2>Sua combinação</h2><p class="sub">${C.MODES[r.mode].nome} · gerada em ${D.fmtDateTime(r.geradoEm)} · semente ${r.seed}</p></div>
        ${CH.ring(r.score)}
      </div>
      <div class="balls lg" id="big-balls">${r.dezenas.map((n, i) => `<span class="ball lg ${animate ? "pop" : ""}" style="animation-delay:${i * 45}ms" title="${esc((r.tags[n] || []).join(" · ") || "sem destaque estatístico")}">${C.pad2(n)}</span>`).join("")}</div>
      <p class="meta">${r.uniforme ? "Distribuição uniforme (dados insuficientes)." : `Pontuação estatística heurística: <b class="gold-t">${fmt(r.score)}</b>/100 · ${r.validas} candidato(s) válido(s) em ${r.tentativas} tentativa(s) · ${fmt(r.tempoMs, 0)} ms`}${r.regrasRelaxadas ? ` · <span class="red-t">regras relaxadas</span>` : ""}</p>
      <div class="btn-row" style="justify-content:center;margin-top:12px">
        <button class="btn primary" data-act="again">${D.ICONS.redo} Gerar outra combinação</button>
        <button class="btn" data-act="copy">${D.ICONS.copy} Copiar números</button>
        <button class="btn gold" data-act="save">${D.ICONS.save} Salvar aposta</button>
        <button class="btn" data-act="compare">${D.ICONS.cmp} Comparar com concursos anteriores</button>
      </div>

      <div class="stat-strip">
        <div class="stat"><div class="l">Pares</div><div class="v">${f.pares}</div></div>
        <div class="stat"><div class="l">Ímpares</div><div class="v">${f.impares}</div></div>
        <div class="stat"><div class="l">Soma total</div><div class="v">${f.soma}${a.janela ? ` <small>média ${fmt(a.soma.media, 0)}</small>` : ""}</div></div>
        <div class="stat"><div class="l">Repetidas do último</div><div class="v">${f.repetidas == null ? "—" : f.repetidas}${a.janela ? ` <small>média ${fmt(a.repeticao.media)}</small>` : ""}</div></div>
        <div class="stat"><div class="l">Sequências</div><div class="v">${f.sequencias} <small>maior ${f.maiorSequencia}</small></div></div>
      </div>

      <div class="grid g-2" style="margin-top:16px;text-align:left">
        <div class="stat">
          <div class="l" style="margin-bottom:8px">Quantidade por faixa / linha do volante</div>
          <div class="dist" style="grid-template-columns:repeat(5,1fr)">${f.faixas.map((q, i) => `<div style="background:var(--bg-2)"><div class="faint small">${C.GROUP_LABELS[i]}</div><b style="font-size:18px">${q}</b></div>`).join("")}</div>
          <div class="l" style="margin:12px 0 8px">Por coluna do volante</div>
          <div class="dist" style="grid-template-columns:repeat(5,1fr)">${f.colunas.map((q, i) => `<div style="background:var(--bg-2)"><div class="faint small">Coluna ${i + 1}</div><b style="font-size:18px">${q}</b></div>`).join("")}</div>
        </div>
        <div class="stat" style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">
          <div>${volante(r.dezenas, { hit: prev })}</div>
          <div class="small muted" style="flex:1;min-width:150px">Volante 5×5. <span class="gold-t">Dourado</span> = dezena que também saiu no último concurso${a.ultimo ? ` (${a.ultimo.concurso})` : ""}.</div>
        </div>
      </div>

      ${r.uniforme ? "" : `<div style="margin-top:18px;text-align:left">
        <h3>Critérios que mais influenciaram</h3>
        <p class="sub">Contribuição = peso normalizado × aderência da combinação ao critério. Destaques: ${top.map((t) => `<b>${esc(t.rotulo)}</b>`).join(", ")}.</p>
        <div class="bars">${r.breakdown.map((b) => `<div class="bar-row" title="peso ${fmt(b.peso * 100)}% · aderência ${fmt(b.score * 100, 0)}%"><span>${esc(b.rotulo)} <span class="faint">(${fmt(b.peso * 100, 0)}%)</span></span><div class="bar-track"><div class="bar-fill" style="width:${Math.min(100, b.score * 100)}%"></div></div><span class="num">${fmt(b.contribuicao)}</span></div>`).join("")}</div>
      </div>`}

      <div class="explain"><b>Análise da combinação.</b> ${esc(G.explain(r, a.janela ? a : null))}</div>
      <div class="disclaimer">${esc(G.AVISO)}</div>
    </div>`;
    box.querySelector('[data-act="again"]').addEventListener("click", () => App.actions.generate());
    box.querySelector('[data-act="copy"]').addEventListener("click", () => App.actions.copy(r.dezenas));
    box.querySelector('[data-act="save"]').addEventListener("click", () => App.actions.saveBet(r));
    box.querySelector('[data-act="compare"]').addEventListener("click", () => App.actions.compare(r.dezenas, "Combinação gerada"));
  }

  /** Animação discreta de "embaralhar" enquanto a combinação é calculada. */
  function spinBalls(box) {
    box.innerHTML = `<div class="card result"><h2>Calculando…</h2><p class="sub">Avaliando combinações candidatas</p><div class="balls lg">${Array.from({ length: 15 }, () => `<span class="ball lg spin">00</span>`).join("")}</div></div>`;
    const els = D.$$(".ball", box);
    const id = setInterval(() => els.forEach((e) => (e.textContent = C.pad2(1 + Math.floor(Math.random() * 25)))), 70);
    return () => clearInterval(id);
  }

  /* ======================= ANÁLISE ======================= */
  const TABS = [
    ["freq", "Frequência"], ["atraso", "Atraso"], ["recente", "Recente × 100"], ["paridade", "Pares e ímpares"],
    ["repeticao", "Repetição"], ["soma", "Soma"], ["faixas", "Faixas"], ["linhas", "Linhas e colunas"],
    ["seq", "Sequências"], ["pares", "Pares de dezenas"]
  ];

  function analise(el, App) {
    const a = App.analysis;
    if (!a.janela) { el.innerHTML = head("Análise estatística", "") + insufficient(a); return; }
    const tab = App.ui.analysisTab;
    el.innerHTML = head("Análise estatística", "Indicadores calculados sobre a janela dos últimos concursos — descrição do passado, não previsão.", windowChips(a)) + insufficient(a) +
      `<div class="tabs" role="tablist">${TABS.map(([k, l]) => `<button class="tab ${k === tab ? "active" : ""}" role="tab" aria-selected="${k === tab}" data-tab="${k}">${l}</button>`).join("")}</div><div id="tab-body"></div>`;
    D.$$("[data-tab]", el).forEach((b) => b.addEventListener("click", () => { App.ui.analysisTab = b.dataset.tab; analise(el, App); }));
    const body = D.$("#tab-body", el);
    ({ freq: tFreq, atraso: tAtraso, recente: tRecente, paridade: tParidade, repeticao: tRepeticao, soma: tSoma, faixas: tFaixas, linhas: tLinhas, seq: tSeq, pares: tPares })[tab](body, a, App, () => analise(el, App));
  }

  function tFreq(body, a, App, rerender) {
    const w = App.ui.freqWindow;
    const fr = a.freq[w];
    body.innerHTML = `<div class="card">
      <div class="card-head"><div><h2>Frequência geral — últimos ${w}</h2><p class="sub">${fr.concursos} concurso(s) considerados · esperado sob sorteio uniforme: ${fmt(fr.esperado)} aparições (60%). Classificação pelo desvio em relação ao esperado (|z| ≥ 0,5).</p></div>
      <div class="tabs" style="margin:0">${C.FREQ_WINDOWS.map((x) => `<button class="tab ${x === w ? "active" : ""}" data-fw="${x}">${x}</button>`).join("")}</div></div>
      <div id="c-freq"></div>
      <div class="legend"><span><i style="background:#d9b45a"></i>frequência alta</span><span><i style="background:#22c07a"></i>intermediária</span><span><i style="background:#2f6f8f"></i>baixa</span></div>
    </div>
    <div class="grid g-2" style="margin-top:18px">
      <div class="card"><h3>Mais e menos frequentes em cada janela</h3><p class="sub">Classificações descrevem o passado; não são previsões.</p>
        <div class="table-wrap"><table><thead><tr><th>Janela</th><th>Mais frequentes</th><th>Menos frequentes</th></tr></thead><tbody>
        ${C.FREQ_WINDOWS.map((x) => `<tr><td><b>${x}</b></td><td>${balls(a.freq[x].mais.map((r) => r.dezena), "xs")}</td><td>${balls(a.freq[x].menos.map((r) => r.dezena), "xs")}</td></tr>`).join("")}
        </tbody></table></div></div>
      <div class="card"><h3>Tabela — últimos ${w}</h3><p class="sub">Ordenada por quantidade</p>
        <div class="table-wrap" style="max-height:380px"><table><thead><tr><th>#</th><th>Dezena</th><th>Aparições</th><th>%</th><th>Classe</th></tr></thead><tbody>
        ${fr.ranking.map((r, i) => `<tr><td class="faint">${i + 1}</td><td>${ball(r.dezena, "xs")}</td><td>${r.qtd}</td><td>${fmt(r.pct)}%</td><td>${classTag(r.classe)}</td></tr>`).join("")}
        </tbody></table></div></div>
    </div>`;
    D.$$("[data-fw]", body).forEach((b) => b.addEventListener("click", () => { App.ui.freqWindow = +b.dataset.fw; rerender(); }));
    CH.bar(D.$("#c-freq", body), {
      labels: C.NUMBERS.map(C.pad2), values: fr.rows.map((r) => r.qtd),
      colors: fr.rows.map((r) => (r.classe === "alta" ? "url(#gGold)" : r.classe === "baixa" ? "#2f6f8f" : "url(#gGreen)")),
      ref: { value: fr.esperado, label: `esperado ${fmt(fr.esperado)}` }, showValues: true,
      tips: fr.rows.map((r) => `<b>Dezena ${C.pad2(r.dezena)}</b><br>${r.qtd} aparições em ${fr.concursos} (${fmt(r.pct)}%)<br>Classe: ${r.classe}`)
    });
  }

  function tAtraso(body, a) {
    const r = a.rankingAtraso;
    body.innerHTML = `<div class="grid g-2">
      <div class="card span-all"><h2>Atraso atual das dezenas</h2><p class="sub">Concursos consecutivos sem aparecer, contados a partir do concurso ${a.ultimo.concurso}. Zero = saiu no último.</p><div id="c-atr"></div></div>
      <div class="card span-all"><h3>Ranking de atraso</h3>
      <div class="table-wrap"><table><thead><tr><th>#</th><th>Dezena</th><th>Atraso atual</th><th>Maior atraso na janela</th><th>Intervalo médio entre aparições</th></tr></thead><tbody>
      ${r.map((x, i) => `<tr><td class="faint">${i + 1}</td><td>${ball(x.dezena, "xs")}</td><td><b>${x.atual}</b>${x.nuncaSaiu ? " (não saiu na janela)" : ""}</td><td>${x.maior}</td><td>${fmt(x.medio, 2)}</td></tr>`).join("")}
      </tbody></table></div></div></div>`;
    CH.bar(D.$("#c-atr", body), {
      labels: r.map((x) => C.pad2(x.dezena)), values: r.map((x) => x.atual), showValues: true,
      colors: r.map((x) => (x.atual >= 3 ? "url(#gGold)" : "url(#gGreen)")), height: 220,
      tips: r.map((x) => `<b>Dezena ${C.pad2(x.dezena)}</b><br>Atraso atual: ${x.atual}<br>Maior atraso: ${x.maior}<br>Intervalo médio: ${fmt(x.medio, 2)}`)
    });
  }

  function tRecente(body, a) {
    const t = a.tendencia;
    body.innerHTML = `<div class="card"><h2>Frequência recente comparada ao histórico</h2>
      <p class="sub">Para cada dezena: média de (% nos últimos 10 − % nos 100) e (% nos últimos 20 − % nos 100), em pontos percentuais. Variações curtas são esperadas mesmo em sorteios totalmente aleatórios.</p>
      <div id="c-rec"></div></div>
      <div class="card" style="margin-top:18px"><div class="table-wrap"><table><thead><tr><th>Dezena</th><th>% últimos 10</th><th>% últimos 20</th><th>% últimos 100</th><th>Δ10</th><th>Δ20</th><th>Leitura</th></tr></thead><tbody>
      ${t.map((x) => `<tr><td>${ball(x.dezena, "xs")}</td><td>${fmt(x.p10, 0)}%</td><td>${fmt(x.p20, 0)}%</td><td>${fmt(x.p100, 0)}%</td><td class="${x.d10 >= 0 ? "green-t" : ""}">${x.d10 > 0 ? "+" : ""}${fmt(x.d10)}</td><td class="${x.d20 >= 0 ? "green-t" : ""}">${x.d20 > 0 ? "+" : ""}${fmt(x.d20)}</td><td>${x.sinal === "acima" ? '<span class="tag alta">acima do histórico</span>' : x.sinal === "abaixo" ? '<span class="tag baixa">abaixo do histórico</span>' : '<span class="tag out">estável</span>'}</td></tr>`).join("")}
      </tbody></table></div></div>`;
    CH.diverging(D.$("#c-rec", body), {
      labels: t.map((x) => C.pad2(x.dezena)), values: t.map((x) => Math.round(x.delta * 10) / 10), fmt: (v) => fmt(v) + " p.p.",
      tips: t.map((x) => `<b>Dezena ${C.pad2(x.dezena)}</b><br>Últimos 10: ${fmt(x.p10, 0)}% · 20: ${fmt(x.p20, 0)}% · 100: ${fmt(x.p100, 0)}%`)
    });
  }

  function histChart(container, hist, total, { labelFmt = (v) => v, xTitle = "", min, max } = {}) {
    const keys = [...hist.keys()];
    const lo = min != null ? min : Math.min(...keys), hi = max != null ? max : Math.max(...keys);
    const xs = []; for (let v = lo; v <= hi; v++) xs.push(v);
    CH.bar(container, {
      labels: xs.map(labelFmt), values: xs.map((v) => hist.get(v) || 0), showValues: true, xTitle, height: 230,
      tips: xs.map((v) => `<b>${labelFmt(v)}</b><br>${hist.get(v) || 0} concurso(s) · ${fmt(((hist.get(v) || 0) / total) * 100)}%`)
    });
  }

  function rankTable(rows, label, total) {
    return `<div class="table-wrap" style="max-height:320px"><table><thead><tr><th>${label}</th><th>Concursos</th><th>%</th></tr></thead><tbody>
      ${rows.map((r) => `<tr><td><b>${esc(r.rotulo || r.valor)}</b></td><td>${r.qtd}</td><td>${fmt(r.pct)}%</td></tr>`).join("")}</tbody></table></div>`;
  }

  function tParidade(body, a) {
    const p = a.paridade;
    body.innerHTML = `<div class="grid g-2"><div class="card"><h2>Distribuição de pares por concurso</h2><p class="sub">O volante tem 12 pares e 13 ímpares. Média observada: ${fmt(p.mediaPares, 2)} pares (esperado uniforme: 7,2).</p><div id="c-par"></div></div>
      <div class="card"><h3>Distribuições mais recorrentes</h3><p class="sub">O gerador pontua cada combinação pela frequência histórica da sua divisão pares/ímpares.</p>${rankTable(p.ranking, "Divisão", a.janela)}</div></div>`;
    histChart(D.$("#c-par", body), p.hist, a.janela, { labelFmt: (v) => `${v}P/${15 - v}I`, xTitle: "quantidade de pares / ímpares" });
  }

  function tRepeticao(body, a) {
    const r = a.repeticao;
    body.innerHTML = `<div class="grid g-2"><div class="card"><h2>Dezenas repetidas do concurso anterior</h2>
      <p class="sub">${r.amostras} pares de concursos consecutivos · média <b>${fmt(r.media, 2)}</b> · mediana ${fmt(r.mediana, 1)} · mínimo ${r.min} · máximo ${r.max}. Sob sorteio uniforme a média esperada é 9.</p><div id="c-rep"></div></div>
      <div class="card"><h3>Distribuição das quantidades de repetição</h3>${rankTable(r.ranking.map((x) => ({ ...x, rotulo: `${x.valor} repetidas` })), "Repetidas", r.amostras)}</div></div>`;
    histChart(D.$("#c-rep", body), r.hist, r.amostras, { labelFmt: (v) => String(v), xTitle: "dezenas repetidas" });
  }

  function tSoma(body, a) {
    const s = a.soma;
    body.innerHTML = `<div class="grid g-4">
      <div class="card kpi"><div class="label">Média</div><div class="value">${fmt(s.media)}</div></div>
      <div class="card kpi"><div class="label">Mediana</div><div class="value">${fmt(s.mediana, 1)}</div></div>
      <div class="card kpi"><div class="label">Menor / maior</div><div class="value">${s.min} / ${s.max}</div></div>
      <div class="card kpi"><div class="label">Desvio padrão</div><div class="value">${fmt(s.desvio)}</div></div></div>
    <div class="grid g-2" style="margin-top:18px">
      <div class="card"><h2>Distribuição da soma (faixas de ${s.binSize})</h2><p class="sub">Soma possível: 120 a 270. 50% centrais entre ${fmt(s.p25, 0)} e ${fmt(s.p75, 0)}; 90% entre ${fmt(s.p05, 0)} e ${fmt(s.p95, 0)}.</p><div id="c-soma"></div></div>
      <div class="card"><h3>Faixas de soma mais recorrentes</h3><p class="sub">O gerador prioriza faixas observadas com suavização, sem excluir as demais (exceto pela regra opcional de limite).</p>${rankTable(s.faixas, "Faixa", a.janela)}</div></div>`;
    const keys = [...s.bins.keys()];
    const lo = Math.min(...keys), hi = Math.max(...keys), xs = [];
    for (let v = lo; v <= hi; v += s.binSize) xs.push(v);
    CH.bar(D.$("#c-soma", body), {
      labels: xs.map((v) => `${v}`), values: xs.map((v) => s.bins.get(v) || 0), showValues: true, height: 230, xTitle: "início da faixa de soma",
      tips: xs.map((v) => `<b>${v}–${v + s.binSize - 1}</b><br>${s.bins.get(v) || 0} concurso(s)`)
    });
  }

  function posTable(dist, labels, total) {
    let h = `<div class="dist"><div class="hd"></div>${[0, 1, 2, 3, 4, 5].map((k) => `<div class="hd">${k}</div>`).join("")}`;
    dist.porPos.forEach((p, i) => {
      h += `<div class="hd" style="text-align:left">${labels[i]}<br><span class="faint">média ${fmt(p.media, 2)}</span></div>`;
      for (let k = 0; k <= 5; k++) {
        const q = p.hist.get(k) || 0, pct = (q / total) * 100;
        h += `<div title="${labels[i]}: ${k} dezena(s) em ${q} concurso(s)" style="background:rgba(34,192,122,${Math.min(0.85, pct / 60)});${pct > 30 ? "color:#04150d;font-weight:700" : ""}">${fmt(pct, 0)}%</div>`;
      }
    });
    return h + "</div>";
  }
  const patternTable = (pad) => `<div class="table-wrap" style="max-height:300px"><table><thead><tr><th>Padrão</th><th>Concursos</th><th>%</th></tr></thead><tbody>${pad.map((r) => `<tr><td><b style="font-family:var(--mono)">${r.valor}</b></td><td>${r.qtd}</td><td>${fmt(r.pct)}%</td></tr>`).join("")}</tbody></table></div>`;

  function tFaixas(body, a) {
    body.innerHTML = `<div class="grid g-2"><div class="card"><h2>Quantidade de dezenas por faixa</h2><p class="sub">Percentual dos concursos com 0 a 5 dezenas em cada faixa. Esperado uniforme: 3 por faixa.</p>${posTable(a.faixas, C.GROUP_LABELS, a.janela)}</div>
      <div class="card"><h3>Padrões completos mais recorrentes</h3><p class="sub">Formato: 01–05 · 06–10 · 11–15 · 16–20 · 21–25</p>${patternTable(a.faixas.padroes)}</div></div>`;
  }

  function tLinhas(body, a) {
    body.innerHTML = `<div class="alert info">No volante 5×5 da Lotofácil, as <b>linhas</b> são 01–05, 06–10, 11–15, 16–20 e 21–25 — coincidem com as faixas. As <b>colunas</b> reúnem as dezenas de mesma posição (ex.: coluna 1 = 01, 06, 11, 16, 21).</div>
      <div class="grid g-2"><div class="card"><h2>Linhas</h2>${posTable(a.linhas, C.ROW_LABELS, a.janela)}<h3 style="margin-top:16px">Padrões de linha</h3>${patternTable(a.linhas.padroes.slice(0, 5))}</div>
      <div class="card"><h2>Colunas</h2>${posTable(a.colunas, C.COL_LABELS, a.janela)}<h3 style="margin-top:16px">Padrões de coluna</h3>${patternTable(a.colunas.padroes.slice(0, 5))}</div></div>`;
  }

  function tSeq(body, a) {
    const s = a.sequencias;
    body.innerHTML = `<div class="grid g-2">
      <div class="card"><h2>Blocos consecutivos por concurso</h2><p class="sub">Um bloco é uma sequência de 2+ dezenas seguidas (ex.: 05-06-07). Média: ${fmt(s.media, 2)} blocos.</p><div id="c-seq"></div></div>
      <div class="card"><h2>Tamanho da maior sequência</h2><p class="sub">Média: ${fmt(s.mediaMaior, 2)} dezenas seguidas.</p><div id="c-seq2"></div></div>
      <div class="card"><h3>Quantidade de blocos</h3>${rankTable(s.ranking.map((r) => ({ ...r, rotulo: `${r.valor} bloco(s)` })), "Blocos", a.janela)}</div>
      <div class="card"><h3>Maior sequência</h3>${rankTable(s.rankingMaior.map((r) => ({ ...r, rotulo: `${r.valor} dezenas seguidas` })), "Maior sequência", a.janela)}</div></div>`;
    histChart(D.$("#c-seq", body), s.hist, a.janela, { xTitle: "blocos consecutivos" });
    histChart(D.$("#c-seq2", body), s.maiorHist, a.janela, { xTitle: "dezenas na maior sequência" });
  }

  function tPares(body, a) {
    const p = a.paresDezenas;
    body.innerHTML = `<div class="alert info">Cada par de dezenas aparece junto, em média, em ${fmt(p.esperado)} dos ${a.janela} concursos. Pares acima disso refletem coincidências da amostra: correlação histórica não implica causalidade nem previsão.</div>
      <div class="grid g-2"><div class="card"><h2>Mapa de coocorrência</h2><p class="sub">Passe o mouse (ou toque) para ver quantas vezes cada par saiu junto.</p><div id="c-heat"></div></div>
      <div class="card"><h3>20 pares mais recorrentes</h3><div class="table-wrap" style="max-height:520px"><table><thead><tr><th>#</th><th>Par</th><th>Juntos</th><th>% dos concursos</th></tr></thead><tbody>
      ${p.top.map((x, i) => `<tr><td class="faint">${i + 1}</td><td><div class="balls">${ball(x.a, "xs")}${ball(x.b, "xs")}</div></td><td><b>${x.qtd}</b></td><td>${fmt((x.qtd / a.janela) * 100)}%</td></tr>`).join("")}
      </tbody></table></div><h3 style="margin-top:16px">10 pares menos recorrentes</h3><div class="table-wrap" style="max-height:260px"><table><tbody>${p.bottom.map((x) => `<tr><td><div class="balls">${ball(x.a, "xs")}${ball(x.b, "xs")}</div></td><td>${x.qtd} concursos</td></tr>`).join("")}</tbody></table></div></div></div>`;
    CH.heatmap(D.$("#c-heat", body), p.matriz, { expected: p.esperado });
  }

  /* ======================= HISTÓRICO ======================= */
  function historico(el, App) {
    const a = App.analysis;
    const all = [...App.history].sort((x, y) => y.concurso - x.concurso);
    const inWin = new Set(a.contests.map((c) => c.concurso));
    const q = (App.ui.histSearch || "").trim();
    const onlyWin = App.ui.histOnlyWin;
    let rows = all;
    if (onlyWin) rows = rows.filter((c) => inWin.has(c.concurso));
    if (q) {
      const nums = (q.match(/\d+/g) || []).map(Number);
      rows = rows.filter((c) => nums.every((n) => c.concurso === n || (n <= 25 && c.dezenas.includes(n))));
    }
    const PAGE = 50, pages = Math.max(1, Math.ceil(rows.length / PAGE));
    App.ui.histPage = Math.min(App.ui.histPage || 1, pages);
    const pg = App.ui.histPage;
    const featMap = new Map();
    const sorted = [...App.history].sort((x, y) => x.concurso - y.concurso);
    sorted.forEach((c, i) => featMap.set(c.concurso, S.features(c.dezenas, i > 0 ? sorted[i - 1].dezenas : null)));
    const slice = rows.slice((pg - 1) * PAGE, pg * PAGE);
    el.innerHTML = head("Histórico de concursos", "Histórico completo preservado. A análise usa apenas a janela dos últimos 100.", windowChips(a)) + `
      <div class="card">
        <div class="form-row" style="align-items:end;margin-bottom:14px">
          <div class="field"><label for="h-q">Buscar por concurso ou dezenas (ex.: “3800” ou “01 13 25”)</label><input class="input" id="h-q" value="${esc(q)}" placeholder="Digite números…"></div>
          <label class="check"><input type="checkbox" id="h-win" ${onlyWin ? "checked" : ""}> Somente concursos na janela de análise</label>
          <div class="small muted">${rows.length} resultado(s) · página ${pg} de ${pages}</div>
        </div>
        ${slice.length ? `<div class="table-wrap"><table><thead><tr><th>Concurso</th><th>Data</th><th>Dezenas</th><th>P/I</th><th>Soma</th><th>Repetidas</th><th>Janela</th></tr></thead><tbody>
        ${slice.map((c) => { const f = featMap.get(c.concurso); return `<tr><td><b>${c.concurso}</b></td><td>${P.formatDate(c.data)}</td><td>${balls(c.dezenas, "xs")}</td><td>${f.pares}/${f.impares}</td><td>${f.soma}</td><td>${f.repetidas == null ? "—" : f.repetidas}</td><td>${inWin.has(c.concurso) ? '<span class="tag alta">na análise</span>' : '<span class="tag out">só histórico</span>'}</td></tr>`; }).join("")}
        </tbody></table></div>` : `<div class="empty">Nenhum concurso encontrado.</div>`}
        <div class="btn-row" style="justify-content:center;margin-top:14px">
          <button class="btn sm" id="h-prev" ${pg <= 1 ? "disabled" : ""}>← Anterior</button>
          <button class="btn sm" id="h-next" ${pg >= pages ? "disabled" : ""}>Próxima →</button>
        </div>
      </div>`;
    const qi = D.$("#h-q", el);
    let t;
    qi.addEventListener("input", () => { clearTimeout(t); t = setTimeout(() => { App.ui.histSearch = qi.value; App.ui.histPage = 1; historico(el, App); const n = D.$("#h-q", el); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250); });
    D.$("#h-win", el).addEventListener("change", (e) => { App.ui.histOnlyWin = e.target.checked; App.ui.histPage = 1; historico(el, App); });
    D.$("#h-prev", el).addEventListener("click", () => { App.ui.histPage--; historico(el, App); });
    D.$("#h-next", el).addEventListener("click", () => { App.ui.histPage++; historico(el, App); });
  }

  /* ======================= GERENCIAR ======================= */
  function gerenciar(el, App) {
    const a = App.analysis;
    const ed = App.ui.editing; // concurso em edição (número) ou null
    const editC = ed != null ? App.history.find((c) => c.concurso === ed) : null;
    if (!App.ui.pick) App.ui.pick = new Set(editC ? editC.dezenas : []);
    const pick = App.ui.pick;
    const nextNum = App.history.length ? Math.max(...App.history.map((c) => c.concurso)) + 1 : "";
    const all = [...App.history].sort((x, y) => y.concurso - x.concurso);
    const warns = P.chronologyWarnings(App.history);
    const semData = App.history.filter((c) => !c.data).length;

    el.innerHTML = head("Gerenciar concursos", "Cadastro, edição, importação, exportação e backup", `<span class="chip green"><b>${fmtInt(App.history.length)}</b> concursos armazenados</span>` + (a.janela ? `<span class="chip gold">${a.janela} na janela</span>` : "")) +
      (warns.length ? `<div class="alert"><b>Atenção à ordem cronológica:</b><br>${warns.slice(0, 5).map(esc).join("<br>")}</div>` : "") +
      (semData ? `<div class="alert info">${semData} concurso(s) estão sem data (a base inicial foi fornecida apenas com números). As análises usam a ordem dos números dos concursos; datas podem ser completadas pela edição ou por importação.</div>` : "") + `
    <div class="grid g-2">
      <div class="card" id="form-card">
        <h2>${editC ? `Editar concurso ${editC.concurso}` : "Cadastrar concurso"}</h2><p class="sub">Clique nas dezenas do volante ou digite-as. Exatamente 15 dezenas distintas entre 01 e 25.</p>
        <div class="form-row">
          <div class="field"><label for="f-num">Número do concurso</label><input class="input" id="f-num" type="number" min="1" value="${editC ? editC.concurso : nextNum}"></div>
          <div class="field"><label for="f-data">Data do sorteio</label><input class="input" id="f-data" type="date" value="${editC && editC.data ? editC.data : ""}"></div>
        </div>
        <div class="field" style="margin-top:12px"><label for="f-dz">Dezenas (separadas por espaço, vírgula ou hífen)</label><input class="input" id="f-dz" value="${[...pick].sort((x, y) => x - y).map(C.pad2).join(" ")}" placeholder="01 02 05 06 07 …"></div>
        <div style="display:flex;gap:18px;align-items:center;margin-top:14px;flex-wrap:wrap">
          <div id="f-vol">${volante([...pick], { pick: true })}</div>
          <div><div class="kpi"><div class="label">Selecionadas</div><div class="value" id="f-count">${pick.size}/15</div></div><button class="btn sm ghost" id="f-clear">Limpar seleção</button></div>
        </div>
        <div id="f-err" class="report"></div>
        <div class="btn-row" style="margin-top:14px">
          <button class="btn primary" id="f-save">${editC ? "Salvar alterações" : "Cadastrar concurso"}</button>
          ${editC ? `<button class="btn ghost" id="f-cancel">Cancelar edição</button>` : ""}
        </div>
      </div>

      <div class="card">
        <h2>Importar vários concursos</h2>
        <p class="sub">Cole um concurso por linha. Formatos aceitos:<br><code>3840 | 27/11/2026 | 01 - 02 - 05 - … - 25</code><br><code>| 3840 | 01 - 02 - 05 - … - 25 |</code> (tabela, sem data) · também <code>;</code> <code>,</code> ou espaços.</p>
        <textarea class="input" id="imp-text" placeholder="3841 | 28/11/2026 | 01 - 02 - 03 - 04 - 05 - 06 - 07 - 08 - 09 - 10 - 11 - 12 - 13 - 14 - 15"></textarea>
        <div class="btn-row" style="margin-top:10px"><button class="btn gold" id="imp-go">Importar</button><button class="btn ghost" id="imp-clear">Limpar</button></div>
        <div id="imp-report" class="report">${App.ui.importReport || ""}</div>
      </div>
    </div>

    <div class="grid g-2" style="margin-top:18px">
      <div class="card"><h2>Exportar dados</h2><p class="sub">Baixe os concursos cadastrados.</p>
        <div class="btn-row"><button class="btn" data-exp="txt">Texto (formato de importação)</button><button class="btn" data-exp="csv">CSV</button><button class="btn" data-exp="json">JSON (concursos)</button></div></div>
      <div class="card"><h2>Backup e restauração</h2><p class="sub">Backup completo (concursos, apostas salvas e configurações) em JSON. A restauração valida o arquivo inteiro antes de substituir os dados.</p>
        <div class="btn-row"><button class="btn gold" id="bk-exp">Baixar backup</button><label class="btn" for="bk-file" style="cursor:pointer">Restaurar backup…</label><input type="file" id="bk-file" accept=".json,application/json" hidden></div>
        <div class="btn-row" style="margin-top:12px"><button class="btn sm" id="seed-restore">Recarregar base inicial (100 concursos)</button><button class="btn sm danger" id="wipe">Apagar todos os dados</button></div></div>
    </div>

    <div class="card" style="margin-top:18px">
      <div class="card-head"><div><h2>Concursos cadastrados</h2><p class="sub">${App.history.length} no total · os mais recentes primeiro</p></div></div>
      ${all.length ? `<div class="table-wrap"><table><thead><tr><th>Concurso</th><th>Data</th><th>Dezenas</th><th></th></tr></thead><tbody>
      ${all.map((c) => `<tr><td><b>${c.concurso}</b></td><td>${P.formatDate(c.data)}</td><td>${balls(c.dezenas, "xs")}</td><td><div class="btn-row" style="flex-wrap:nowrap"><button class="btn sm" data-edit="${c.concurso}">Editar</button><button class="btn sm danger" data-del="${c.concurso}">Excluir</button></div></td></tr>`).join("")}
      </tbody></table></div>` : `<div class="empty">Nenhum concurso cadastrado.</div>`}
    </div>`;

    // --- seletor de dezenas ---
    const dzInput = D.$("#f-dz", el);
    const sync = () => {
      D.$("#f-vol", el).innerHTML = volante([...pick], { pick: true });
      D.$("#f-count", el).textContent = `${pick.size}/15`;
      bindVol();
    };
    const bindVol = () => D.$$("#f-vol .ball", el).forEach((b) => {
      const toggle = () => {
        const n = +b.dataset.n;
        if (pick.has(n)) pick.delete(n);
        else { if (pick.size >= 15) { D.toast("Já há 15 dezenas selecionadas.", "err"); return; } pick.add(n); }
        dzInput.value = [...pick].sort((x, y) => x - y).map(C.pad2).join(" ");
        sync();
      };
      b.addEventListener("click", toggle);
      b.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } });
    });
    bindVol();
    dzInput.addEventListener("input", () => {
      const nums = (dzInput.value.match(/\d+/g) || []).map(Number);
      pick.clear(); nums.forEach((n) => { if (n >= 1 && n <= 25) pick.add(n); });
      sync();
    });
    D.$("#f-clear", el).addEventListener("click", () => { pick.clear(); dzInput.value = ""; sync(); });
    D.$("#f-save", el).addEventListener("click", async () => {
      const nums = (dzInput.value.match(/\d+/g) || []).map(Number);
      const dataV = D.$("#f-data", el).value || null;
      const c = { concurso: parseInt(D.$("#f-num", el).value, 10), data: dataV, dezenas: nums };
      const err = await App.actions.saveContest(c, editC ? editC.concurso : null);
      D.$("#f-err", el).innerHTML = err ? `<div class="err">✕ ${esc(err)}</div>` : "";
    });
    const cancel = D.$("#f-cancel", el);
    if (cancel) cancel.addEventListener("click", () => { App.ui.editing = null; App.ui.pick = null; gerenciar(el, App); });

    // --- importação ---
    D.$("#imp-go", el).addEventListener("click", () => App.actions.importText(D.$("#imp-text", el).value));
    D.$("#imp-clear", el).addEventListener("click", () => { D.$("#imp-text", el).value = ""; App.ui.importReport = ""; D.$("#imp-report", el).innerHTML = ""; });

    // --- exportação / backup ---
    D.$$("[data-exp]", el).forEach((b) => b.addEventListener("click", () => App.actions.exportContests(b.dataset.exp)));
    D.$("#bk-exp", el).addEventListener("click", () => App.actions.backup());
    D.$("#bk-file", el).addEventListener("change", (e) => { const f = e.target.files[0]; if (f) App.actions.restore(f); e.target.value = ""; });
    D.$("#seed-restore", el).addEventListener("click", () => App.actions.restoreSeed());
    D.$("#wipe", el).addEventListener("click", () => App.actions.wipe());

    // --- lista ---
    D.$$("[data-edit]", el).forEach((b) => b.addEventListener("click", () => {
      App.ui.editing = +b.dataset.edit; App.ui.pick = null; gerenciar(el, App);
      D.$("#form-card", el).scrollIntoView({ behavior: "smooth", block: "start" });
    }));
    D.$$("[data-del]", el).forEach((b) => b.addEventListener("click", () => App.actions.deleteContest(+b.dataset.del)));
  }

  function importReportHtml(rep) {
    let h = `<div class="${rep.erros.length ? "err" : "ok"}"><b>${rep.inseridos}</b> concurso(s) importado(s)${rep.datasAtualizadas ? ` · ${rep.datasAtualizadas} data(s) completada(s)` : ""} · <b>${rep.erros.length}</b> linha(s) com erro · ${rep.duplicados.length} duplicado(s) · ${rep.total} linha(s) de dados lidas${rep.ignoradas ? ` · ${rep.ignoradas} cabeçalho(s)/separador(es) ignorado(s)` : ""}.</div>`;
    if (rep.erros.length) h += `<div class="err"><b>Linhas não importadas (corrija e importe novamente):</b><ul>${rep.erros.map((e) => `<li>Linha ${e.linha}: ${esc(e.motivo)}<br><code>${esc(e.texto.slice(0, 120))}</code></li>`).join("")}</ul></div>`;
    if (rep.duplicados.length) h += `<div class="muted"><b>Duplicados (não gravados novamente):</b><ul>${rep.duplicados.map((d) => `<li>Linha ${d.linha} — concurso ${d.concurso}: ${esc(d.motivo)}</li>`).join("")}</ul></div>`;
    return h;
  }

  /* ======================= APOSTAS SALVAS ======================= */
  function apostas(el, App) {
    const bets = App.bets;
    const last = App.analysis.ultimo;
    el.innerHTML = head("Apostas salvas", "Combinações que você decidiu guardar", `<span class="chip gold"><b>${bets.length}</b> aposta(s)</span>`) +
      (bets.length ? `<div class="list">${bets.map((b) => {
        const hit = last ? new Set(last.dezenas) : null;
        const acertos = hit ? b.dezenas.filter((d) => hit.has(d)).length : null;
        const p = b.parametros || {};
        return `<div class="item">
          <div><div class="top"><b style="color:var(--text)">${D.fmtDateTime(b.geradoEm || b.criadoEm)}</b><span class="chip">${esc((C.MODES[b.modo] || {}).nome || b.modo)}</span>
            ${b.pontuacao != null ? `<span class="chip gold">${fmt(b.pontuacao)} pts</span>` : `<span class="chip">uniforme</span>`}
            ${acertos != null ? `<span class="chip ${acertos >= 11 ? "green" : ""}">${acertos} acerto(s) no concurso ${last.concurso}</span>` : ""}</div>
            ${balls(b.dezenas, "sm", hit)}
            <details style="margin-top:8px"><summary class="small muted" style="cursor:pointer">Parâmetros utilizados</summary>
              <div class="small muted" style="margin-top:6px">Semente ${p.semente} · temperatura ${p.temperatura != null ? fmt(p.temperatura, 1) : "—"} · candidatos ${p.candidatos || "—"} · janela ${p.janela ? `${p.janela.de}–${p.janela.ate} (${p.janela.n})` : "—"}<br>
              ${p.pesos ? "Pesos efetivos: " + Object.entries(p.pesos).map(([k, v]) => `${esc(C.WEIGHT_LABELS[k] || k)} ${fmt(v * 100, 1)}%`).join(" · ") : "Sem pesos (distribuição uniforme)"}<br>
              ${p.regras ? "Regras ativas: " + (Object.entries(p.regras).filter(([, v]) => v).map(([k]) => k).join(", ") || "nenhuma") : ""}</div>
              ${b.explicacao ? `<p class="small" style="margin:8px 0 0">${esc(b.explicacao)}</p>` : ""}</details>
          </div>
          <div class="btn-row" style="flex-direction:column">
            <button class="btn sm" data-cmp="${b.id}">${D.ICONS.cmp} Comparar</button>
            <button class="btn sm" data-cp="${b.id}">${D.ICONS.copy} Copiar</button>
            <button class="btn sm danger" data-rm="${b.id}">Excluir</button>
          </div></div>`;
      }).join("")}</div>` : `<div class="card empty">Nenhuma aposta salva ainda. Gere uma combinação e clique em <b class="gold-t">Salvar aposta</b>.<br><br><button class="btn gold" data-go="gerador">Ir para o gerador</button></div>`);
    D.$$("[data-cmp]", el).forEach((b) => b.addEventListener("click", () => { const x = bets.find((y) => y.id === +b.dataset.cmp); App.actions.compare(x.dezenas, "Aposta salva"); }));
    D.$$("[data-cp]", el).forEach((b) => b.addEventListener("click", () => { const x = bets.find((y) => y.id === +b.dataset.cp); App.actions.copy(x.dezenas); }));
    D.$$("[data-rm]", el).forEach((b) => b.addEventListener("click", () => App.actions.deleteBet(+b.dataset.rm)));
    bindGo(el, App);
  }

  /* ======================= COMPARAÇÃO (modal) ======================= */
  function comparison(App, dezenas, title) {
    const cmp = G.compare(dezenas, App.history);
    const set = new Set(dezenas);
    const m = D.modal(`Comparação — ${title}`, `
      ${balls(dezenas, "sm")}
      <div class="grid g-4" style="margin-top:16px">
        <div class="card kpi"><div class="label">Concursos comparados</div><div class="value">${cmp.total}</div><div class="hint">histórico completo</div></div>
        <div class="card kpi"><div class="label">Melhor coincidência</div><div class="value">${cmp.melhor ? cmp.melhor.acertos : "—"}</div><div class="hint">${cmp.melhor ? `concurso ${cmp.melhor.concurso}` : ""}</div></div>
        <div class="card kpi"><div class="label">Média de acertos</div><div class="value">${fmt(cmp.media, 2)}</div><div class="hint">esperado ao acaso: 9,00</div></div>
        <div class="card kpi"><div class="label">11+ acertos</div><div class="value">${[11, 12, 13, 14, 15].reduce((s, k) => s + cmp.premiadas[k], 0)}</div><div class="hint">esperado ao acaso: ${fmt([11, 12, 13, 14, 15].reduce((s, k) => s + cmp.esperado[k], 0), 1)}</div></div>
      </div>
      <div class="card" style="margin-top:16px"><h3>Concursos com 11 a 15 acertos</h3>
        <div class="dist" style="grid-template-columns:repeat(5,1fr)">${[11, 12, 13, 14, 15].map((k) => `<div style="background:var(--bg-2)"><div class="faint small">${k} acertos</div><b style="font-size:20px">${cmp.premiadas[k]}</b><div class="faint small">esperado ${fmt(cmp.esperado[k], 2)}</div></div>`).join("")}</div></div>
      <div class="card" style="margin-top:16px"><h3>Distribuição das coincidências</h3><p class="sub">Verde = observado · dourado = esperado para qualquer combinação ao acaso (distribuição hipergeométrica).</p><div id="cmp-chart"></div></div>
      <div class="disclaimer">Avaliação apenas retrospectiva: coincidências com sorteios passados não são evidência de capacidade preditiva.</div>
      <div class="card" style="margin-top:16px"><h3>Acertos por concurso</h3><div class="table-wrap" style="max-height:360px"><table><thead><tr><th>Concurso</th><th>Data</th><th>Acertos</th><th>Dezenas sorteadas (douradas = coincidências)</th></tr></thead><tbody>
      ${cmp.linhas.map((l) => `<tr><td><b>${l.concurso}</b></td><td>${P.formatDate(l.data)}</td><td><b class="${l.acertos >= 11 ? "gold-t" : ""}">${l.acertos}</b></td><td>${balls(l.dezenas, "xs off", set)}</td></tr>`).join("")}
      </tbody></table></div></div>`);
    const ks = []; for (let k = 3; k <= 15; k++) ks.push(k);
    CH.bar(D.$("#cmp-chart", m.el), {
      labels: ks.map(String), values: ks.map((k) => cmp.dist[k]), series2: { values: ks.map((k) => Math.round(cmp.esperado[k] * 10) / 10), color: "#d9b45a" },
      xTitle: "acertos", height: 220,
      tips: ks.map((k) => `<b>${k} acertos</b><br>Observado: ${cmp.dist[k]}<br>Esperado ao acaso: ${fmt(cmp.esperado[k], 2)}`)
    });
    return cmp;
  }

  LF.views = { dashboard, gerador, analise, historico, gerenciar, apostas, renderResult, spinBalls, comparison, importReportHtml };
})(typeof self !== "undefined" ? self : this);
