/* Utilidades de interface: elementos, bolas, toasts, modais, download, cópia. */
(function (root) {
  "use strict";
  const LF = (root.LF = root.LF || {});
  const C = LF.constants;

  const $ = (sel, el = document) => el.querySelector(sel);
  const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];

  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function ball(n, cls = "") { return `<span class="ball ${cls}">${C.pad2(n)}</span>`; }
  function balls(nums, cls = "", hitSet = null) {
    return `<div class="balls">${nums.map((n) => ball(n, hitSet && hitSet.has(n) ? cls.replace("off", "") + " gold" : cls)).join("")}</div>`;
  }
  /** Volante 5x5 com dezenas marcadas. */
  function volante(marked, { pick = false, hit = null } = {}) {
    const set = new Set(marked);
    return `<div class="volante ${pick ? "pick" : ""}">${C.NUMBERS.map((n) => {
      const on = set.has(n);
      const h = hit && hit.has(n);
      return `<span class="ball ${on ? (h ? "gold" : "") : "off"}" data-n="${n}" role="${pick ? "button" : "img"}" aria-pressed="${on}" aria-label="Dezena ${C.pad2(n)}${on ? " marcada" : ""}" ${pick ? 'tabindex="0"' : ""}>${C.pad2(n)}</span>`;
    }).join("")}</div>`;
  }

  function fmt(n, d = 1) { return Number(n).toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d }); }
  function fmtInt(n) { return Number(n).toLocaleString("pt-BR"); }
  function fmtDateTime(iso) {
    const d = new Date(iso);
    return d.toLocaleDateString("pt-BR") + " às " + d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  }

  function toast(msg, type = "ok", ms = 3200) {
    let box = $(".toasts");
    if (!box) { box = document.createElement("div"); box.className = "toasts"; box.setAttribute("role", "status"); document.body.appendChild(box); }
    const t = document.createElement("div");
    t.className = "toast " + (type === "err" ? "err" : "");
    t.textContent = msg;
    box.appendChild(t);
    setTimeout(() => t.remove(), ms);
  }

  /** Modal genérico. Retorna { el, close }. */
  function modal(title, html, { narrow = false, onClose } = {}) {
    const back = document.createElement("div");
    back.className = "modal-back show";
    back.innerHTML = `<div class="modal ${narrow ? "narrow" : ""}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="modal-head"><h2>${esc(title)}</h2><button class="btn sm ghost" data-close aria-label="Fechar">✕</button></div>
      <div class="modal-body">${html}</div></div>`;
    const close = () => { back.remove(); document.removeEventListener("keydown", onKey); onClose && onClose(); };
    const onKey = (e) => { if (e.key === "Escape") close(); };
    back.addEventListener("click", (e) => { if (e.target === back || e.target.closest("[data-close]")) close(); });
    document.addEventListener("keydown", onKey);
    document.body.appendChild(back);
    return { el: back, close };
  }

  /** Confirmação sem bloquear a página (substitui window.confirm). */
  function confirmBox(message, { ok = "Confirmar", danger = false } = {}) {
    return new Promise((resolve) => {
      let done = false;
      const m = modal("Confirmação", `<p>${esc(message)}</p><div class="btn-row" style="justify-content:flex-end;margin-top:16px">
        <button class="btn ghost" data-no>Cancelar</button><button class="btn ${danger ? "danger" : "primary"}" data-yes>${esc(ok)}</button></div>`,
        { narrow: true, onClose: () => { if (!done) resolve(false); } });
      m.el.querySelector("[data-yes]").addEventListener("click", () => { done = true; m.close(); resolve(true); });
      m.el.querySelector("[data-no]").addEventListener("click", () => { done = true; m.close(); resolve(false); });
      m.el.querySelector("[data-yes]").focus();
    });
  }

  function download(filename, content, mime = "application/json") {
    const blob = new Blob([content], { type: mime + ";charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 500);
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(text); return true; }
    } catch (e) { /* tenta o método alternativo */ }
    const ta = document.createElement("textarea");
    ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    ta.remove();
    return ok;
  }

  function stamp() {
    const d = new Date();
    return `${d.getFullYear()}${C.pad2(d.getMonth() + 1)}${C.pad2(d.getDate())}-${C.pad2(d.getHours())}${C.pad2(d.getMinutes())}`;
  }

  const ICONS = {
    dash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="9" rx="2"/><rect x="14" y="3" width="7" height="5" rx="2"/><rect x="14" y="12" width="7" height="9" rx="2"/><rect x="3" y="16" width="7" height="5" rx="2"/></svg>',
    gen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/></svg>',
    stats: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
    hist: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l4 2"/></svg>',
    manage: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
    bets: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21l-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>',
    save: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21l-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>',
    cmp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 3 4 7l4 4M4 7h16M16 21l4-4-4-4M20 17H4"/></svg>',
    redo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/></svg>'
  };

  LF.dom = { $, $$, esc, ball, balls, volante, fmt, fmtInt, fmtDateTime, toast, modal, confirmBox, download, copyText, stamp, ICONS };
})(typeof self !== "undefined" ? self : this);
