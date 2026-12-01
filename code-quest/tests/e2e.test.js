/* Testes de ponta a ponta no navegador (Playwright + Chromium).
 * Executar: node tests/e2e.test.js
 * Cobre: telas, arrastar e soltar (mouse e toque), encaixe, remoção, reorganização, REPETIR,
 * execução, pausa, reinício, colisão, conclusão, desbloqueio, salvamento, reset e layout em tablets/notebooks. */
'use strict';
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const serve = require('./serve.js');

const PORT = 8765;
const URL = `http://localhost:${PORT}/index.html`;
const KEY = 'codequest.save.v1';
const results = [];
async function step(name, fn) {
  const t0 = Date.now();
  try { await fn(); results.push({ name, ok: true, ms: Date.now() - t0 }); console.log('  ✔ ' + name); }
  catch (e) { results.push({ name, ok: false, err: e }); console.log('  ✘ ' + name + '\n      ' + (e && e.message)); }
}

function saveWith(done, extra) {
  const levels = {}, seen = {};
  for (let i = 1; i <= done; i++) levels[i] = { done: true, stars: 1, bestSteps: 99, bestBlocks: 99 };
  for (let i = 1; i <= 30; i++) seen[i] = true;
  return JSON.stringify(Object.assign({ version: 1, levels, seen, programs: {}, prefs: { sound: false, reducedMotion: true, speed: 'fast' } }, extra || {}));
}

async function dragTo(page, src, dst, opts = {}) {
  const a = await src.boundingBox(), b = await dst.boundingBox();
  const sx = a.x + Math.min(40, a.width / 2), sy = a.y + a.height / 2;
  const tx = b.x + (opts.dx != null ? opts.dx : 30), ty = b.y + (opts.dy != null ? opts.dy : 10);
  await page.mouse.move(sx, sy);
  await page.mouse.down();
  await page.mouse.move(sx + 10, sy + 5, { steps: 3 });
  await page.mouse.move(tx, ty, { steps: 12 });
  await page.waitForTimeout(60);
  await page.mouse.move(tx + 1, ty + 1, { steps: 2 });
  await page.mouse.up();
  await page.waitForTimeout(80);
}

async function touchDrag(page, cdp, src, dst) {
  const a = await src.boundingBox(), b = await dst.boundingBox();
  const sx = a.x + 30, sy = a.y + a.height / 2, tx = b.x + 30, ty = b.y + 12;
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: sx, y: sy }] });
  for (let i = 1; i <= 14; i++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: sx + (tx - sx) * i / 14, y: sy + (ty - sy) * i / 14 }] });
    await page.waitForTimeout(16);
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(100);
}

const prog = (page) => page.evaluate(() => CQ.App.editor().getProgram());
const types = (list) => list.map((n) => n.type === 'repeat' ? `R${n.count}(${types(n.children)})` : n.type[0].toUpperCase()).join(',');
async function openFresh(page, id) {
  await page.evaluate((id) => CQ.App.openLevel(id), id);
  await page.waitForTimeout(150);
  await page.evaluate(() => CQ.UI.closeAll());
}
async function loadRef(page, id) {
  await page.evaluate((id) => { const ed = CQ.App.editor(); ed.setProgram(CQ.Engine.parseDSL(CQ.Levels.get(id).ref)); ed.onChange('edit'); }, id);
}
async function waitState(page, s, timeout = 60000) {
  await page.waitForFunction((s) => CQ.App.state() === s, s, { timeout });
}

(async () => {
  const server = await serve(PORT);
  const browser = await chromium.launch();
  const errors = [];
  console.log('\nCODE QUEST — testes de ponta a ponta\n');

  /* ================= NOTEBOOK ================= */
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(URL);
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('outro.site.preferencia', 'manter'); });
  await page.reload();

  await step('Tela inicial com logotipo, personagem e 4 botões funcionais', async () => {
    assert.ok(await page.isVisible('#screen-title .logo'));
    assert.ok(await page.isVisible('#titleHero svg'));
    for (const id of ['#btnPlay', '#btnContinue', '#btnHow', '#btnOptions']) assert.ok(await page.isVisible(id), id);
    await page.click('#btnHow'); assert.ok(await page.isVisible('.modal-how')); await page.keyboard.press('Escape');
    await page.click('#btnOptions'); assert.ok(await page.isVisible('.modal-options')); await page.keyboard.press('Escape');
  });

  await step('JOGAR abre o mapa: 3 mundos, 30 fases, fase 1 atual e demais bloqueadas', async () => {
    await page.click('#btnPlay');
    assert.ok(await page.isVisible('#screen-map'));
    assert.equal(await page.locator('.world-card').count(), 3);
    assert.equal(await page.locator('.node').count(), 30);
    assert.equal(await page.locator('.node.current').count(), 1);
    assert.equal(await page.locator('.node.locked').count(), 29);
    assert.equal(await page.locator('.world-card.is-locked').count(), 2);
    await page.click('.node[data-level="2"]');
    assert.ok(await page.isVisible('#screen-map'), 'fase bloqueada não abre');
  });

  await step('Fase 1 abre com introdução e tutorial', async () => {
    await page.click('.node[data-level="1"]');
    await page.waitForSelector('.modal-intro');
    await page.click('.modal-intro .btn-primary');
    assert.ok(await page.isVisible('#screen-game'));
    assert.ok(await page.isVisible('.tut-hand'));
    assert.equal(await page.locator('#palette .blk').count(), 1);
  });

  await step('Arrastar bloco da caixa para a área de programação (mouse)', async () => {
    await dragTo(page, page.locator('#palette .blk-forward'), page.locator('#rootList'));
    assert.equal(types(await prog(page)), 'F');
    assert.equal(await page.locator('.tut-hand').count(), 0, 'tutorial some após o primeiro bloco');
  });

  await step('Tocar/clicar em um bloco da caixa adiciona ao final', async () => {
    await page.click('#palette .blk-forward');
    await page.click('#palette .blk-forward');
    assert.equal(types(await prog(page)), 'F,F,F');
    assert.match(await page.textContent('#counters'), /3 blocos/);
  });

  await step('Remover bloco pelo botão × e arrastando de volta para a caixa', async () => {
    await page.click('#rootList > .blk >> nth=0 >> .blk-del');
    assert.equal((await prog(page)).length, 2);
    await dragTo(page, page.locator('#rootList > .blk').first(), page.locator('#palette'), { dx: 60, dy: 120 });
    assert.equal((await prog(page)).length, 1);
    await page.click('#palette .blk-forward'); await page.click('#palette .blk-forward');
  });

  await step('Soltar fora de um lugar válido não faz o bloco desaparecer', async () => {
    const before = (await prog(page)).length;
    await dragTo(page, page.locator('#rootList > .blk').first(), page.locator('#boardWrap'), { dx: 100, dy: 100 });
    assert.equal((await prog(page)).length, before);
    assert.equal(await page.locator('.ghost').count(), 0);
  });

  await step('Executar destaca blocos, move o personagem e conclui a fase com 3 estrelas', async () => {
    await page.click('#btnRun');
    await page.waitForSelector('#rootList .blk.is-running', { timeout: 5000 });
    await page.waitForSelector('.modal-result', { timeout: 15000 });
    assert.equal(await page.locator('.modal-result .big-stars .star.on').count(), 3);
    assert.match(await page.textContent('.modal-result'), /Missão cumprida! Você está pensando como um programador!/);
    const save = JSON.parse(await page.evaluate((k) => localStorage.getItem(k), KEY));
    assert.equal(save.levels[1].done, true);
    assert.equal(save.levels[1].stars, 3);
  });

  await step('PRÓXIMA FASE desbloqueia e abre a fase 2', async () => {
    await page.click('#btnNext');
    await page.waitForTimeout(200);
    assert.equal(await page.evaluate(() => CQ.App.level().id), 2);
    await page.evaluate(() => CQ.UI.closeAll());
  });

  await step('Salvamento local: progresso, rascunho e CONTINUAR após recarregar', async () => {
    await page.click('#palette .blk-forward'); await page.click('#palette .blk-forward');
    await page.reload();
    assert.match(await page.textContent('#continueInfo'), /Fase 02/);
    await page.click('#btnContinue');
    await page.waitForTimeout(200);
    assert.equal(await page.evaluate(() => CQ.App.level().id), 2);
    assert.equal((await prog(page)).length, 2, 'rascunho recuperado');
    await page.click('#gameMap');
    assert.equal(await page.locator('.node.done').count(), 1);
    assert.equal(await page.locator('.node[data-level="1"] .star.on').count(), 3);
  });

  // libera fases para os próximos testes
  await page.evaluate((s) => localStorage.setItem('codequest.save.v1', s), saveWith(12));
  await page.reload();

  await step('Reorganizar blocos arrastando dentro da área de programação', async () => {
    await openFresh(page, 3);
    await page.evaluate(() => CQ.App.editor().clear());
    await page.click('#palette .blk-forward');
    await page.click('#palette .blk-right');
    assert.equal(types(await prog(page)), 'F,R');
    await dragTo(page, page.locator('#rootList > .blk-right'), page.locator('#rootList > .blk-forward'), { dx: 10, dy: -2 });
    assert.equal(types(await prog(page)), 'R,F');
  });

  await step('Giro não move o personagem e colisão interrompe com mensagem', async () => {
    await page.evaluate(() => { const ed = CQ.App.editor(); ed.setProgram(CQ.Engine.parseDSL('R F')); ed.onChange('edit'); });
    await page.click('#btnRun');
    await waitState(page, 'done');
    assert.ok(await page.isVisible('#feedback'));
    assert.match(await page.textContent('#feedback'), /Ops! Parece que encontramos uma parede/);
    assert.equal(await page.locator('#rootList .blk.is-error').count(), 1);
    const pos = await page.evaluate(() => document.querySelector('.hero-pos').getAttribute('transform'));
    assert.match(pos, /translate\(150(\.0)? 250(\.0)?\)/, 'personagem continua na casa inicial');
  });

  await step('Algoritmo incompleto recebe orientação sem entregar a solução', async () => {
    await page.evaluate(() => { const ed = CQ.App.editor(); ed.setProgram(CQ.Engine.parseDSL('F F')); ed.onChange('edit'); });
    await page.click('#btnRun');
    await waitState(page, 'done');
    assert.match(await page.textContent('#feedback'), /Não foi dessa vez|Observe a direção|perto/);
  });

  await step('Bloco REPETIR: arrastar, encaixar bloco dentro e editar quantidade', async () => {
    await openFresh(page, 13);
    await page.evaluate(() => CQ.App.editor().clear());
    await dragTo(page, page.locator('#palette .blk-repeat'), page.locator('#rootList'));
    assert.equal(types(await prog(page)), 'R3()');
    await dragTo(page, page.locator('#palette .blk-forward'), page.locator('#rootList .blk-repeat .blk-body .blk-list'), { dx: 20, dy: 6 });
    assert.equal(types(await prog(page)), 'R3(F)');
    await page.selectOption('#rootList .blk-repeat .blk-count', '8');
    assert.equal(types(await prog(page)), 'R8(F)');
    assert.match(await page.textContent('#counters'), /2 blocos/);
    assert.match(await page.textContent('#counters'), /8 comandos/);
  });

  await step('REPETIR executa e mostra a mensagem de economia de comandos', async () => {
    await page.click('#btnRun');
    await page.waitForSelector('.modal-result', { timeout: 20000 });
    assert.match(await page.textContent('.modal-result'), /economizou comandos utilizando uma estrutura de repetição/);
    assert.equal(await page.locator('.modal-result .big-stars .star.on').count(), 3);
    await page.evaluate(() => CQ.UI.closeAll());
  });

  await step('Selecionar REPETIR e tocar na caixa insere blocos dentro dele', async () => {
    await openFresh(page, 14);
    await page.evaluate(() => CQ.App.editor().clear());
    await page.click('#palette .blk-repeat');
    await page.click('#rootList .blk-repeat .blk-head .blk-txt');
    await page.click('#palette .blk-forward');
    await page.click('#palette .blk-left');
    assert.equal(types(await prog(page)), 'R3(F,L)');
  });

  await step('PAUSAR interrompe sem perder o programa e CONTINUAR retoma', async () => {
    await page.evaluate(() => CQ.Storage.setPref('reducedMotion', false));
    await openFresh(page, 12);
    await loadRef(page, 12);
    await page.click('#btnRun');
    await page.waitForTimeout(900);
    await page.click('#btnPause');
    await waitState(page, 'paused');
    await page.waitForTimeout(400);
    const t1 = await page.evaluate(() => document.querySelector('.hero-pos').getAttribute('transform'));
    await page.waitForTimeout(900);
    const t2 = await page.evaluate(() => document.querySelector('.hero-pos').getAttribute('transform'));
    assert.equal(t1, t2, 'personagem parado durante a pausa');
    assert.match(await page.textContent('#btnPause'), /CONTINUAR/);
    assert.equal((await prog(page)).length, 22);
    await page.click('#btnPause');
    await page.waitForSelector('.modal-result', { timeout: 30000 });
    await page.evaluate(() => CQ.UI.closeAll());
  });

  await step('REINICIAR EXECUÇÃO volta ao início mantendo os blocos', async () => {
    await openFresh(page, 12);
    await loadRef(page, 12);
    await page.click('#btnRun');
    await page.waitForTimeout(700);
    await page.click('#btnReset');
    await waitState(page, 'idle');
    await page.waitForTimeout(300);
    const t = await page.evaluate(() => document.querySelector('.hero-pos').getAttribute('transform'));
    assert.match(t, /translate\(150(\.0)? 750(\.0)?\)/);
    assert.equal((await prog(page)).length, 22);
  });

  await step('LIMPAR PROGRAMA pede confirmação e retira todos os blocos', async () => {
    await page.click('#btnClear');
    await page.click('#confirmCancel');
    assert.equal((await prog(page)).length, 22);
    await page.click('#btnClear');
    await page.click('#confirmOk');
    assert.equal((await prog(page)).length, 0);
  });

  await step('Ajuda mostra dicas progressivas, uma de cada vez', async () => {
    await page.click('#gameHelp');
    assert.equal(await page.locator('.hint.open').count(), 0);
    await page.click('#btnNextHint');
    assert.equal(await page.locator('.hint.open').count(), 1);
    await page.click('#btnNextHint'); await page.click('#btnNextHint');
    assert.equal(await page.locator('.hint.open').count(), 3);
    assert.ok(await page.isDisabled('#btnNextHint'));
    await page.keyboard.press('Escape');
  });

  await step('Teclado: Enter adiciona da caixa, Delete remove e Alt+↑ reorganiza', async () => {
    await openFresh(page, 5);
    await page.evaluate(() => CQ.App.editor().clear());
    await page.focus('#palette .blk-forward'); await page.keyboard.press('Enter');
    await page.focus('#palette .blk-left'); await page.keyboard.press('Enter');
    assert.equal(types(await prog(page)), 'F,L');
    await page.focus('#rootList > .blk-left'); await page.keyboard.press('Alt+ArrowUp');
    assert.equal(types(await prog(page)), 'L,F');
    await page.focus('#rootList > .blk-forward'); await page.keyboard.press('Delete');
    assert.equal(types(await prog(page)), 'L');
  });

  await step('As 30 fases são concluídas na interface com a solução de referência', async () => {
    await page.evaluate((s) => localStorage.setItem('codequest.save.v1', s), saveWith(0));
    await page.reload();
    for (let id = 1; id <= 30; id++) {
      await openFresh(page, id);
      await loadRef(page, id);
      await page.click('#btnRun');
      if (id < 30) {
        await page.waitForSelector('.modal-result', { timeout: 60000 });
        const stars = await page.locator('.modal-result .big-stars .star.on').count();
        assert.equal(stars, 3, 'fase ' + id);
        await page.evaluate(() => CQ.UI.closeAll());
        assert.ok(await page.evaluate((n) => CQ.Storage.isUnlocked(n), id + 1), 'desbloqueou ' + (id + 1));
      } else {
        await page.waitForSelector('.finale', { timeout: 60000 });
      }
    }
    assert.equal(await page.evaluate(() => CQ.Storage.doneCount()), 30);
    assert.equal(await page.evaluate(() => CQ.Storage.totalStars()), 90);
  });

  await step('Fase 30 tem animação de conclusão especial (final do jogo)', async () => {
    assert.ok(await page.isVisible('.finale'));
    assert.match(await page.textContent('.finale'), /MESTRE DOS ALGORITMOS/);
    await page.click('.finale [data-f="map"]');
    assert.equal(await page.locator('.node.done').count(), 30);
  });

  await step('REINICIAR PROGRESSO PARA OUTRA TURMA apaga só os dados do jogo', async () => {
    await page.click('#mapOptions');
    assert.match(await page.textContent('.modal-options'), /neste dispositivo e neste navegador/);
    await page.click('#optReset');
    assert.match(await page.textContent('.modal-confirm'), /Tem certeza de que deseja apagar o progresso salvo\? Essa ação apagará as fases concluídas e todas as estrelas conquistadas neste dispositivo\./);
    await page.click('#confirmCancel');
    assert.ok(await page.evaluate((k) => !!localStorage.getItem(k), KEY), 'cancelar mantém os dados');
    await page.click('#optReset');
    await page.click('#confirmOk');
    await page.waitForTimeout(200);
    assert.ok(await page.isVisible('#screen-title'), 'volta para a tela inicial');
    const keys = await page.evaluate(() => Object.keys(localStorage));
    assert.ok(!keys.some((k) => k.startsWith('codequest.')), 'nenhuma chave do jogo');
    assert.ok(keys.includes('outro.site.preferencia'), 'dados de outros sites preservados');
    await page.click('#btnPlay');
    assert.equal(await page.locator('.node.done').count(), 0);
    assert.equal(await page.locator('.node.current').count(), 1);
  });
  await ctx.close();

  /* ================= TABLETS E OUTRAS TELAS ================= */
  const screens = [
    { name: 'Notebook 1366×768', viewport: { width: 1366, height: 768 } },
    { name: 'Desktop 1920×1080', viewport: { width: 1920, height: 1080 } },
    { name: 'iPad horizontal 1024×768', viewport: { width: 1024, height: 768 }, hasTouch: true, isMobile: true },
    { name: 'iPad Air horizontal 1180×820', viewport: { width: 1180, height: 820 }, hasTouch: true, isMobile: true },
    { name: 'Tablet Android horizontal 1280×800', viewport: { width: 1280, height: 800 }, hasTouch: true, isMobile: true },
    { name: 'iPad vertical 768×1024', viewport: { width: 768, height: 1024 }, hasTouch: true, isMobile: true },
    { name: 'Celular 390×844', viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }
  ];
  for (const sc of screens) {
    await step(`Layout utilizável: ${sc.name}`, async () => {
      const c = await browser.newContext({ viewport: sc.viewport, hasTouch: !!sc.hasTouch, isMobile: !!sc.isMobile, deviceScaleFactor: 1 });
      const p = await c.newPage();
      p.on('pageerror', (e) => errors.push(sc.name + ': ' + e.message));
      await p.goto(URL);
      await p.evaluate((s) => localStorage.setItem('codequest.save.v1', s), saveWith(20));
      await p.reload();
      for (const scr of ['title', 'map']) {
        if (scr === 'map') await p.click('#btnPlay');
        const over = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        assert.ok(over <= 0, `${scr}: rolagem horizontal de ${over}px`);
      }
      await p.evaluate(() => CQ.App.openLevel(21)); await p.waitForTimeout(100); await p.evaluate(() => CQ.UI.closeAll());
      const over = await p.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth);
      assert.ok(over <= 0, `jogo: rolagem horizontal de ${over}px`);
      // controles e blocos visíveis e com área de toque adequada
      const vh = sc.viewport.height;
      for (const id of ['#btnRun', '#btnPause', '#btnReset', '#btnClear', '#gameHelp', '#gameOptions', '#gameMap']) {
        const bb = await p.locator(id).boundingBox();
        assert.ok(bb && bb.width >= 40 && bb.height >= 40, id + ' com área de toque');
        if (sc.viewport.width > 600) assert.ok(bb.y + bb.height <= vh + 1 && bb.y >= 0, id + ' visível sem rolar');
      }
      for (const b of await p.locator('#palette .blk').all()) {
        const bb = await b.boundingBox();
        assert.ok(bb.height >= 44, 'bloco grande o suficiente para o dedo: ' + bb.height);
      }
      const board = await p.locator('#boardWrap svg').boundingBox();
      assert.ok(board.width >= 200 && board.height >= 200, 'mapa visível: ' + Math.round(board.width) + 'x' + Math.round(board.height));
      if (sc.hasTouch) {
        const cdp = await c.newCDPSession(p);
        await p.evaluate(() => CQ.App.editor().clear());
        await touchDrag(p, cdp, p.locator('#palette .blk-forward'), p.locator('#rootList'));
        assert.equal(types(await prog(p)), 'F', 'arrastar com o dedo');
        await touchDrag(p, cdp, p.locator('#palette .blk-repeat'), p.locator('#rootList > .blk'));
        const t = types(await prog(p));
        assert.ok(t === 'R3(),F' || t === 'F,R3()', 'repetir por toque: ' + t);
        await p.locator('#rootList .blk-repeat .blk-body .blk-list').scrollIntoViewIfNeeded();
        await touchDrag(p, cdp, p.locator('#rootList > .blk-forward'), p.locator('#rootList .blk-repeat .blk-body .blk-list'));
        assert.equal(types(await prog(p)), 'R3(F)', 'encaixar dentro do REPETIR por toque');
      }
      await p.screenshot({ path: require('path').join(process.env.SHOTS || require('os').tmpdir(), 'cq-' + sc.viewport.width + 'x' + sc.viewport.height + '.png') });
      await c.close();
    });
  }

  await step('Nenhum erro de JavaScript durante os testes', async () => {
    assert.deepEqual(errors, []);
  });

  await browser.close();
  server.close();
  const fail = results.filter((r) => !r.ok);
  console.log(`\n${results.length - fail.length} de ${results.length} testes de ponta a ponta aprovados.`);
  process.exit(fail.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
