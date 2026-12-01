# 🛡️ CODE QUEST — Desafio dos Algoritmos

Jogo educacional de **programação em blocos** para estudantes do **6º e 7º ano do Ensino Fundamental II**.
O estudante conduz LUMI, um pequeno robô explorador, por mapas quadriculados montando algoritmos com blocos visuais.
São **30 fases** em **3 mundos**, com dificuldade progressiva, sistema de estrelas, dicas e salvamento automático no navegador.

> Inspirado pedagogicamente nas atividades de labirinto de programação visual. A identidade visual, os personagens,
> os cenários e as fases são originais.

**Jogar online:** https://marcioalbinods.github.io/Testes/code-quest/

---

## 🎯 Objetivo pedagógico

O jogo desenvolve o **pensamento computacional** por meio de:

- **Sequências**: organizar comandos na ordem correta;
- **Orientação espacial**: girar para a esquerda e para a direita *do personagem* (não da tela);
- **Planejamento de algoritmos**: analisar o percurso antes de executar;
- **Depuração**: identificar e corrigir erros com a execução passo a passo, a pausa e as mensagens de feedback;
- **Estruturas de repetição**: perceber padrões e simplificar algoritmos com o bloco REPETIR (inclusive um dentro do outro);
- **Eficiência**: comparar soluções pela quantidade de comandos executados (sistema de estrelas).

### Os três mundos

| Mundo | Fases | Foco |
|---|---|---|
| 🌳 **Floresta dos Algoritmos** | 01–10 | Sequências, AVANÇAR, curvas, orientação espacial, primeiros labirintos |
| 🏛️ **Templo dos Códigos** | 11–20 | Percursos longos, introdução e consolidação do REPETIR (escadarias, espirais, ameias, zigue-zague) |
| 🏰 **Fortaleza Digital** | 21–30 | Planejamento, eficiência, repetições aninhadas e o grande desafio final |

Cada fase tem número, nome, história, objetivo visual, posição e orientação inicial, mapa, obstáculos,
blocos disponíveis, instrução, 3 dicas progressivas e referência de eficiência.

### Os blocos (apenas cinco elementos)

| Bloco | Cor | O que faz |
|---|---|---|
| ⬆️ **AVANÇAR** | azul | move 1 casa na direção em que LUMI está olhando |
| ↰ **VIRAR À ESQUERDA** | verde | gira 90° no sentido anti-horário, sem andar |
| ↱ **VIRAR À DIREITA** | laranja | gira 90° no sentido horário, sem andar |
| 🔁 **REPETIR [N] VEZES** | roxo | repete os blocos encaixados dentro dele (de 2 a 10 vezes) |
| ⌞ **FIM DA REPETIÇÃO** | roxo | marca onde termina a estrutura de repetição (faz parte do REPETIR) |

Cada bloco tem ícone **e** texto, então as cores não são a única forma de identificá-los.

### Estrelas (sem limite de blocos)

O estudante pode usar **quantos blocos quiser**: qualquer solução que chegue ao objetivo conclui a fase.

- ★ chegou ao objetivo;
- ★★ solução mais eficiente (até 20% acima da referência, mínimo de 2 comandos a mais);
- ★★★ atingiu a referência de eficiência da fase.

A referência é o **menor número de comandos primitivos** (avanços e giros) que leva ao objetivo, calculado
automaticamente por busca em largura. O REPETIR conta pelos comandos que ele **executa**, não pelo bloco visual.
O REPETIR nunca é obrigatório; ele é apresentado como ferramenta para organizar o algoritmo, e o resultado mostra um
"desafio extra" de quantidade de blocos quando o aluno pode compactar a solução.

---

## 🕹️ Como jogar

1. Clique em **JOGAR** e escolha uma fase desbloqueada no mapa (ou **CONTINUAR** para voltar de onde parou).
2. Observe onde LUMI está, para onde a **seta azul** no chão aponta e onde fica o objetivo.
3. **Arraste** blocos da caixa **BLOCOS** para a área **SEU ALGORITMO**, ou **toque/clique** neles para adicioná-los ao final.
   - Arraste blocos já montados para reorganizar a sequência.
   - Para encaixar blocos dentro de um REPETIR, solte-os na faixa roxa, ou toque no cabeçalho do REPETIR para selecioná-lo e depois toque nos blocos da caixa.
   - Para remover: toque no **×** do bloco ou arraste-o de volta para a caixa de blocos.
   - Escolha o número de repetições no seletor do REPETIR.
4. Clique em **EXECUTAR**. Cada bloco brilha quando é executado, e a barra de status mostra o comando atual e a volta do REPETIR.
5. Use **PAUSAR / CONTINUAR**, **REINICIAR EXECUÇÃO** (LUMI volta ao início e os blocos continuam) e **LIMPAR PROGRAMA**.
6. Ficou com dúvida? O botão **AJUDA** mostra até 3 dicas, uma de cada vez, sem entregar a solução.

Teclado: `Tab` navega, `Enter` adiciona um bloco da caixa, `Delete` remove, `Alt+↑/↓` reorganiza, `Ctrl+Enter` executa.

---

## 💻 Como executar localmente

O jogo é feito só com HTML, CSS e JavaScript e não precisa de instalação.

- **Opção 1:** abra o arquivo `code-quest/index.html` direto no navegador.
- **Opção 2 (servidor local, recomendado):** com o [Node.js](https://nodejs.org) instalado, rode dentro da pasta `code-quest`:

```bash
npm start
```

Depois acesse `http://localhost:8080/`.

## 🧪 Testes automatizados

```bash
npm test
```

Executa 57 testes (Node 18+, sem dependências) do interpretador e das fases:
movimento, giros, colisão, limites do mapa, REPETIR simples e aninhado, limites de 2 a 10, proteção contra loops excessivos,
estrelas e, para **cada uma das 30 fases**: mapa válido, objetivo alcançável, solução encontrada pelo solucionador,
solução de referência usando só os blocos da fase e com eficiência máxima (3 estrelas possíveis), e mapas todos diferentes.

```bash
npm run test:e2e
```

Testes de ponta a ponta no navegador ([Playwright](https://playwright.dev) com Chromium; instale com `npm i -D playwright && npx playwright install chromium`).
Cobrem telas, arrastar e soltar com mouse e com toque, encaixe dentro do REPETIR, remoção, reorganização, teclado,
execução, pausa, reinício, colisão, conclusão e desbloqueio, salvamento e recuperação, reset para outra turma,
a conclusão das 30 fases pela interface e o layout em notebook, desktop, iPad (horizontal e vertical), tablet Android e celular.

---

## 🌐 Como publicar no GitHub Pages

1. No repositório do GitHub, abra **Settings → Pages**.
2. Em **Build and deployment → Source**, escolha **Deploy from a branch**.
3. Selecione a branch `main` e a pasta `/ (root)` e clique em **Save**.
4. Em alguns minutos o jogo fica disponível em `https://<seu-usuario>.github.io/<nome-do-repositorio>/code-quest/`.

Como o jogo não tem backend nem etapa de build, qualquer hospedagem de arquivos estáticos funciona.

---

## 🧑‍🏫 Como resetar o progresso (nova turma)

O progresso é salvo **automaticamente neste dispositivo e neste navegador** (localStorage), sem login, cadastro, servidor ou coleta de dados pessoais.
Fica salvo: fases concluídas e desbloqueadas, estrelas, melhor resultado de eficiência, última fase acessada, o algoritmo em andamento de cada fase e as preferências.

Antes de uma nova turma usar o computador:

1. Clique no ícone de **engrenagem (OPÇÕES)**, que fica na tela inicial, no mapa ou dentro de uma fase.
2. Clique em **REINICIAR PROGRESSO PARA OUTRA TURMA**.
3. Confirme em **SIM, REINICIAR**.

O jogo apaga **somente** os dados do CODE QUEST (chaves que começam com `codequest.`), sem afetar outros sites, e volta para a tela inicial.

> Se o estudante usar outro dispositivo ou limpar os dados do navegador, o progresso não será compartilhado.

No menu de opções também há: sons, animações reduzidas, velocidade da execução, **reiniciar fase atual** e **consultar instruções**.

---

## 🛠️ Tecnologias e organização

- **HTML5, CSS3 e JavaScript** puro (sem frameworks e sem dependências em tempo de execução);
- **SVG** para todas as ilustrações (personagem, objetivos, terrenos e decorações originais), com o mesmo contorno e a mesma paleta;
- **Pointer Events** para arrastar e soltar com mouse, touchpad e tela de toque;
- **Web Audio API** para efeitos sonoros sintetizados (sem arquivos de áudio);
- **Canvas** para confetes e fogos de artifício;
- **localStorage** para o salvamento;
- **GitHub Pages** para hospedagem.

```
code-quest/
├── index.html          telas: inicial, mapa e jogo
├── css/style.css       identidade visual, temas dos mundos e responsividade
├── js/
│   ├── engine.js       interpretador de blocos, movimentação, colisão, solucionador, estrelas e feedback
│   ├── levels.js       dados das 30 fases e dos 3 mundos
│   ├── blocks.js       editor de blocos (arrastar, encaixar, REPETIR aninhado, teclado)
│   ├── board.js        renderização do mapa e animações (andar, girar, colidir, comemorar)
│   ├── art.js          ilustrações SVG originais
│   ├── storage.js      salvamento local e reset
│   ├── audio.js        efeitos sonoros
│   ├── fx.js           partículas (confete e fogos)
│   ├── ui.js           ícones, janelas e avisos
│   └── main.js         controle das telas, progressão, ajuda, opções e final
├── tests/
│   ├── engine.test.js  testes do interpretador
│   ├── levels.test.js  validação automática das 30 fases
│   ├── e2e.test.js     testes no navegador
│   └── serve.js        servidor estático local
└── assets/favicon.svg
```

O interpretador aceita REPETIR aninhado com segurança: limita a profundidade a 6 níveis e o total a 2.000 comandos,
o que evita execução infinita ou excessiva.
