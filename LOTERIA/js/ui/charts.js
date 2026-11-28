/* Gráficos SVG interativos, sem bibliotecas externas (funciona offline). */
(function (root) {
  "use strict";
  const LF = (root.LF = root.LF || {});

  let tip = null;
  function tooltip() {
    if (!tip) { tip = document.createElement("div"); tip.className = "tooltip"; document.body.appendChild(tip); }
    return tip;
  }
  function showTip(html, x, y) {
    const t = tooltip();
    t.innerHTML = html;
    t.classList.add("show");
    const r = t.getBoundingClientRect();
    let left = x + 14, top = y - r.height - 10;
    if (left + r.width > window.innerWidth - 8) left = x - r.width - 14;
    if (top < 8) top = y + 16;
    t.style.left = left + "px"; t.style.top = top + "px";
  }
  function hideTip() { if (tip) tip.classList.remove("show"); }
  window.addEventListener("scroll", hideTip, { passive: true });

  function niceMax(v) {
    if (v <= 0) return 1;
    const p = Math.pow(10, Math.floor(Math.log10(v)));
    const n = v / p;
    return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
  }

  function bindTips(container, tips) {
    container.querySelectorAll("[data-i]").forEach((el) => {
      const i = +el.getAttribute("data-i");
      const move = (e) => {
        const p = e.touches ? e.touches[0] : e;
        showTip(tips[i], p.clientX, p.clientY);
      };
      el.addEventListener("mousemove", move);
      el.addEventListener("mouseleave", hideTip);
      el.addEventListener("touchstart", move, { passive: true });
      el.addEventListener("touchend", () => setTimeout(hideTip, 1600));
    });
  }

  /**
   * Gráfico de barras verticais.
   * opts: { labels, values, tips, colors, ref:{value,label}, height, yFmt, series2 }
   */
  function bar(container, o) {
    const W = 760, H = o.height || 260, m = { t: 18, r: 12, b: 34, l: 40 };
    const n = o.values.length;
    const iw = W - m.l - m.r, ih = H - m.t - m.b;
    const allVals = o.values.concat(o.series2 ? o.series2.values : []).concat(o.ref ? [o.ref.value] : []);
    const max = niceMax(Math.max(...allVals, 0) * 1.08);
    const bw = iw / n;
    const y = (v) => m.t + ih - (v / max) * ih;
    const ticks = 4;
    let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${o.aria || "Gráfico de barras"}">`;
    for (let i = 0; i <= ticks; i++) {
      const v = (max / ticks) * i, yy = y(v);
      s += `<line class="grid-l" x1="${m.l}" x2="${W - m.r}" y1="${yy}" y2="${yy}"/>`;
      s += `<text x="${m.l - 6}" y="${yy + 4}" text-anchor="end">${o.yFmt ? o.yFmt(v) : Math.round(v * 10) / 10}</text>`;
    }
    const pad = Math.min(6, bw * 0.18);
    const two = !!o.series2;
    o.values.forEach((v, i) => {
      const x = m.l + i * bw + pad;
      const w = two ? (bw - pad * 2) / 2 : bw - pad * 2;
      const col = (o.colors && o.colors[i]) || "url(#gGreen)";
      s += `<rect class="bar" data-i="${i}" x="${x}" y="${y(v)}" width="${Math.max(w, 1)}" height="${Math.max(0, m.t + ih - y(v))}" rx="${Math.min(4, w / 3)}" fill="${col}"/>`;
      if (two) {
        const v2 = o.series2.values[i];
        s += `<rect class="bar" data-i="${i}" x="${x + w}" y="${y(v2)}" width="${Math.max(w, 1)}" height="${Math.max(0, m.t + ih - y(v2))}" rx="${Math.min(4, w / 3)}" fill="${o.series2.color || "#d9b45a"}"/>`;
      }
      if (n <= 31 || i % Math.ceil(n / 25) === 0) {
        s += `<text x="${m.l + i * bw + bw / 2}" y="${H - m.b + 16}" text-anchor="middle">${o.labels[i]}</text>`;
      }
      if (o.showValues) s += `<text x="${m.l + i * bw + bw / 2}" y="${y(v) - 5}" text-anchor="middle" style="fill:#e8f0ec;font-weight:700">${o.valueFmt ? o.valueFmt(v) : v}</text>`;
    });
    s += `<line class="axis" x1="${m.l}" x2="${W - m.r}" y1="${m.t + ih}" y2="${m.t + ih}"/>`;
    if (o.ref) {
      const yy = y(o.ref.value);
      s += `<line class="ref" x1="${m.l}" x2="${W - m.r}" y1="${yy}" y2="${yy}"/><text class="ref-t" x="${m.l + 6}" y="${yy - 6}" text-anchor="start" style="paint-order:stroke;stroke:#0b1411;stroke-width:4px">${o.ref.label}</text>`;
    }
    if (o.xTitle) s += `<text x="${m.l + iw / 2}" y="${H - 2}" text-anchor="middle" style="fill:#5f7a6e">${o.xTitle}</text>`;
    s += `</svg>`;
    container.innerHTML = `<div class="chart">${s}</div>`;
    if (o.tips) bindTips(container, o.tips);
  }

  /** Barras divergentes horizontais (positivo verde, negativo azul). */
  function diverging(container, o) {
    const rowH = 22, W = 760, m = { l: 46, r: 56 };
    const H = o.values.length * rowH + 20;
    const maxAbs = Math.max(...o.values.map(Math.abs), 1);
    const cx = m.l + (W - m.l - m.r) / 2, half = (W - m.l - m.r) / 2;
    let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${o.aria || "Gráfico divergente"}">`;
    s += `<line class="axis" x1="${cx}" x2="${cx}" y1="0" y2="${H - 10}"/>`;
    o.values.forEach((v, i) => {
      const y = 6 + i * rowH, w = (Math.abs(v) / maxAbs) * half;
      const x = v >= 0 ? cx : cx - w;
      s += `<text x="${m.l - 8}" y="${y + 13}" text-anchor="end" style="fill:#e8f0ec;font-weight:700">${o.labels[i]}</text>`;
      s += `<rect class="bar" data-i="${i}" x="${x}" y="${y}" width="${Math.max(w, 1.5)}" height="${rowH - 7}" rx="4" fill="${v >= 0 ? "url(#dG)" : "#5fa8e0"}"/>`;
      s += `<text x="${W - 6}" y="${y + 13}" text-anchor="end">${v > 0 ? "+" : ""}${o.fmt ? o.fmt(v) : v}</text>`;
    });
    s += `</svg>`;
    container.innerHTML = `<div class="chart">${s}</div>`;
    if (o.tips) bindTips(container, o.tips);
  }

  /** Mapa de calor 25x25 para pares de dezenas. */
  function heatmap(container, matrix, { expected = 0, size = 25 } = {}) {
    let mx = 0, mn = Infinity;
    for (let a = 1; a <= size; a++) for (let b = 1; b <= size; b++) if (a !== b) { mx = Math.max(mx, matrix[a][b]); mn = Math.min(mn, matrix[a][b]); }
    const tips = [];
    let html = `<div class="heat" style="grid-template-columns:18px repeat(${size},1fr)"><div class="h"></div>`;
    for (let b = 1; b <= size; b++) html += `<div class="h">${b}</div>`;
    for (let a = 1; a <= size; a++) {
      html += `<div class="h">${a}</div>`;
      for (let b = 1; b <= size; b++) {
        if (a === b) { html += `<div class="c" style="background:#0a1310"></div>`; continue; }
        const v = matrix[a][b];
        const t = mx > mn ? (v - mn) / (mx - mn) : 0.5;
        // verde escuro → dourado
        const r = Math.round(18 + t * (217 - 18)), g = Math.round(60 + t * (180 - 60)), bl = Math.round(45 + t * (90 - 45));
        const i = tips.length;
        tips.push(`<b>${String(a).padStart(2, "0")} & ${String(b).padStart(2, "0")}</b><br>${v} concursos juntos<br><span style="color:#8ea69b">esperado ≈ ${expected.toFixed(1)}</span>`);
        html += `<div class="c" data-i="${i}" style="background:rgb(${r},${g},${bl})"></div>`;
      }
    }
    html += `</div><div class="legend"><span><i style="background:rgb(18,60,45)"></i>menos vezes (${mn})</span><span><i style="background:rgb(217,180,90)"></i>mais vezes (${mx})</span></div>`;
    container.innerHTML = html;
    bindTips(container, tips);
  }

  /** Anel de pontuação 0–100. */
  function ring(score) {
    const r = 40, c = 2 * Math.PI * r, p = Math.max(0, Math.min(100, score || 0)) / 100;
    return `<div class="score-ring" title="Pontuação heurística da combinação (não é probabilidade)">
      <svg viewBox="0 0 92 92"><circle cx="46" cy="46" r="${r}" fill="none" stroke="#1f3029" stroke-width="7"/>
      <circle cx="46" cy="46" r="${r}" fill="none" stroke="url(#rg)" stroke-width="7" stroke-linecap="round" stroke-dasharray="${c * p} ${c}"/></svg>
      <div><b>${score == null ? "—" : Math.round(score)}</b><small>pontos</small></div></div>`;
  }

  LF.charts = { bar, diverging, heatmap, ring, hideTip };
})(typeof self !== "undefined" ? self : this);
