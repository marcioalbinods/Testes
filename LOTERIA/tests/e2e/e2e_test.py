"""
Teste de ponta a ponta no navegador real (Chrome/Chromium via Playwright).

Uso:  pip install playwright && python3 -m playwright install chromium
      python3 tests/e2e/e2e_test.py            (ou CHROME=/caminho/do/chrome python3 ...)

Cobre: carga inicial dos 100 concursos, geração nos três modos, cliques sucessivos,
salvar/comparar aposta, importação do 101º concurso (janela desliza), edição/exclusão,
exportação, backup/restauração, persistência após fechar e reabrir o navegador
e abertura direta pelo arquivo (file://).
"""
import functools, http.server, json, os, re, shutil, sys, tempfile, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
CHROME = os.environ.get("CHROME") or (shutil.which("google-chrome") or shutil.which("chromium") or None)
results = []


def check(name, cond, extra=""):
    results.append((name, bool(cond)))
    print(("  OK   " if cond else "  FALHA") + f" {name}" + (f" — {extra}" if extra else ""))


def serve():
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass
    handler = functools.partial(Quiet, directory=str(ROOT))
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, f"http://127.0.0.1:{srv.server_address[1]}/index.html"


def launch(p, profile):
    kw = dict(headless=True, args=["--no-sandbox"], accept_downloads=True, viewport={"width": 1300, "height": 900})
    if CHROME:
        kw["executable_path"] = CHROME
    return p.chromium.launch_persistent_context(profile, **kw)


def big_balls(pg):
    return [int(x) for x in pg.locator("#big-balls .ball").all_inner_texts()]


def generate(pg):
    pg.click("#btn-gerar")
    pg.wait_for_selector("#big-balls .ball", timeout=5000)
    pg.wait_for_timeout(100)
    return big_balls(pg)


def main():
    srv, url = serve()
    profile = tempfile.mkdtemp(prefix="lf-e2e-")
    errors = []
    with sync_playwright() as p:
        ctx = launch(p, profile)
        pg = ctx.pages[0] if ctx.pages else ctx.new_page()
        pg.on("pageerror", lambda e: errors.append(str(e)))
        pg.goto(url)
        pg.wait_for_selector("#view-dashboard.active .kpi")

        print("1. Base inicial")
        storage = pg.inner_text("#storage-info")
        check("armazenamento IndexedDB", "IndexedDB" in storage, storage)
        check("100 concursos carregados", pg.locator(".kpi .value").first.inner_text().strip() == "100")
        check("último concurso 3840", "3840" in pg.inner_text("#view-dashboard"))

        print("2. Gerador — três modos e cliques sucessivos")
        pg.click("[data-nav=gerador]")
        for mode in ["equilibrado", "frequencia", "aleatorio"]:
            pg.click(f"[data-mode={mode}]")
            combos = [generate(pg) for _ in range(4)]
            ok = all(len(c) == 15 and len(set(c)) == 15 and all(1 <= n <= 25 for n in c) and c == sorted(c) for c in combos)
            check(f"{mode}: 15 dezenas distintas 01–25 em ordem", ok)
            check(f"{mode}: cliques sucessivos geram combinações diferentes", len({tuple(c) for c in combos}) == 4, str(combos[0]))
            check(f"{mode}: modo exibido no resultado", pg.locator("#result-area .sub").first.inner_text().lower().startswith("modo"))
        txt = pg.inner_text("#result-area")
        check("explicação e aviso exibidos", "Esta combinação apresenta" in txt and "Não existe garantia" in txt)
        check("estatísticas da combinação exibidas", all(k in txt.upper() for k in ["PARES", "ÍMPARES", "SOMA TOTAL", "REPETIDAS DO ÚLTIMO"]))

        print("3. Salvar e comparar")
        pg.click("[data-mode=equilibrado]")
        combo = generate(pg)
        pg.click("[data-act=save]")
        pg.wait_for_timeout(300)
        pg.click("[data-act=compare]")
        pg.wait_for_selector(".modal")
        mtxt = pg.inner_text(".modal").lower()
        check("comparação mostra 100 concursos e faixas 11–15", "100" in mtxt and "15 acertos" in mtxt and "melhor coincidência" in mtxt)
        pg.click(".modal [data-close]")
        pg.click("[data-nav=apostas]")
        check("aposta salva listada", pg.locator(".item").count() == 1)
        saved = [int(x) for x in pg.locator(".item .ball").all_inner_texts()]
        check("aposta salva tem as mesmas dezenas", saved == combo, f"{saved} vs {combo}")

        print("4. Importação do 101º concurso e janela deslizante")
        pg.click("[data-nav=gerenciar]")
        pg.fill("#imp-text", "3841 | 28/11/2026 | 02 - 04 - 06 - 08 - 10 - 12 - 14 - 16 - 18 - 20 - 22 - 24 - 01 - 03 - 05\n"
                              "3842 | 29/11/2026 | 01 - 02 - 03\n"
                              "3840 | 01 - 02 - 05 - 06 - 07 - 08 - 09 - 12 - 13 - 14 - 15 - 17 - 18 - 23 - 25")
        pg.click("#imp-go")
        pg.wait_for_timeout(500)
        rep = pg.inner_text("#imp-report")
        check("relatório: 1 importado, 1 erro, 1 duplicado", re.search(r"1 concurso\(s\) importado", rep) and "1 linha(s) com erro" in rep and "1 duplicado" in rep, rep[:160])
        check("erro informado com motivo", "exatamente 15" in rep)
        pg.click("[data-nav=dashboard]")
        d = pg.inner_text("#view-dashboard")
        check("101 armazenados, janela 3742–3841", "101" in d and "3742–3841" in d)
        pg.click("[data-nav=historico]")
        pg.fill("#h-q", "3741")
        pg.wait_for_timeout(500)
        h = pg.inner_text("#view-historico")
        check("concurso 3741 preservado no histórico, fora da janela", "3741" in h and "só histórico" in h)

        print("5. Cadastro manual, edição e exclusão")
        pg.click("[data-nav=gerenciar]")
        pg.fill("#f-num", "3842")
        for n in [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]:
            pg.click(f"#f-vol .ball[data-n='{n}']")
        pg.click("#f-save")
        pg.wait_for_timeout(300)
        check("bloqueia cadastro com 14 dezenas", "exatamente 15" in pg.inner_text("#f-err"))
        pg.click("#f-vol .ball[data-n='25']")
        pg.click("#f-save")
        pg.wait_for_timeout(500)
        check("cadastra com 15 dezenas", pg.locator("[data-edit='3842']").count() == 1)
        pg.click("[data-edit='3842']")
        pg.fill("#f-dz", "01 02 03 04 05 06 07 08 09 10 11 12 13 14 16")
        pg.click("#f-save")
        pg.wait_for_timeout(500)
        row = pg.locator("tr", has=pg.locator("[data-edit='3842']")).inner_text()
        check("edição salva", "16" in row and "25" not in row.split("\n")[-1] if row else False, row.replace("\n", " ")[:120])
        pg.click("[data-del='3842']")
        pg.click(".modal [data-yes]")
        pg.wait_for_timeout(500)
        check("exclusão", pg.locator("[data-edit='3842']").count() == 0)

        print("6. Exportação e backup")
        with pg.expect_download() as dl:
            pg.click("[data-exp=txt]")
        txt_path = dl.value.path()
        lines = Path(txt_path).read_text(encoding="utf-8").strip().splitlines()
        check("exporta TXT com 101 linhas", len(lines) == 101, lines[-1] if lines else "")
        with pg.expect_download() as dl:
            pg.click("#bk-exp")
        bk_path = Path(tempfile.mkdtemp()) / "backup.json"
        dl.value.save_as(str(bk_path))
        bk = json.loads(bk_path.read_text(encoding="utf-8"))
        check("backup contém 101 concursos e 1 aposta", len(bk["concursos"]) == 101 and len(bk["apostas"]) == 1)

        pg.click("#wipe")
        pg.click(".modal [data-yes]")
        pg.wait_for_timeout(500)
        check("apagar tudo", "0" in pg.inner_text(".chip.green"))
        pg.set_input_files("#bk-file", str(bk_path))
        pg.click(".modal [data-yes]")
        pg.wait_for_timeout(800)
        check("restauração do backup", "101" in pg.inner_text(".chip.green"))

        print("7. Persistência após fechar e reabrir o navegador")
        ctx.close()
        ctx = launch(p, profile)
        pg = ctx.pages[0] if ctx.pages else ctx.new_page()
        pg.on("pageerror", lambda e: errors.append(str(e)))
        pg.goto(url)
        pg.wait_for_selector("#view-dashboard.active .kpi")
        check("concursos persistidos (101)", pg.locator(".kpi .value").first.inner_text().strip() == "101")
        pg.click("[data-nav=apostas]")
        check("aposta persistida", pg.locator(".item").count() == 1)
        ctx.close()

        print("8. Abertura direta pelo arquivo (file://)")
        prof2 = tempfile.mkdtemp(prefix="lf-file-")
        ctx = launch(p, prof2)
        pg = ctx.pages[0] if ctx.pages else ctx.new_page()
        pg.on("pageerror", lambda e: errors.append(str(e)))
        pg.goto((ROOT / "index.html").as_uri())
        pg.wait_for_selector("#view-dashboard.active .kpi")
        pg.click("[data-nav=gerador]")
        c = generate(pg)
        check("funciona via file:// e gera combinação", len(set(c)) == 15)
        print("   armazenamento em file://:", pg.inner_text("#storage-info"))

        print("9. Layout de celular")
        pg.set_viewport_size({"width": 390, "height": 844})
        pg.wait_for_timeout(200)
        overflow = pg.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1")
        check("sem rolagem horizontal em 390px", not overflow)
        ctx.close()

    srv.shutdown()
    check("nenhum erro de JavaScript na página", not errors, "; ".join(errors[:3]))
    falhas = [n for n, ok in results if not ok]
    print(f"\n{len(results) - len(falhas)}/{len(results)} verificações aprovadas.")
    sys.exit(1 if falhas else 0)


if __name__ == "__main__":
    main()
