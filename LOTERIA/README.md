# 🍀 Lotofácil Intelligence

Ferramenta pessoal de **análise estatística dos resultados históricos da Lotofácil** e **geração de combinações de 15 dezenas** por seleção aleatória ponderada.

> **Aviso importante.** Os sorteios são independentes e, num sorteio justo, **toda combinação de 15 dezenas tem a mesma chance: 1 em 3.268.760**. Este programa descreve padrões dos concursos anteriores e os usa como critérios heurísticos de composição. Ele **não prevê resultados e não aumenta matematicamente a chance de ganhar**.

## Como usar

**Opção 1: abrir direto.** Baixe o repositório e dê dois cliques em `index.html`. Funciona offline, sem instalar nada.

**Opção 2: servidor local.**
```bash
python3 -m http.server 8080     # depois abra http://localhost:8080
```

Na primeira abertura, o app carrega automaticamente a **base inicial com os 100 concursos (3741 a 3840)**. Depois é só clicar em **GERAR 15 NÚMEROS PRA MIM**.

> A base inicial veio só com os números dos concursos e as dezenas. Apenas o 3840 tem data (27/11/2026). Nenhuma data foi inventada: você pode completar as datas em *Gerenciar concursos* (editando ou reimportando linhas com data).

## Seções

| Seção | O que faz |
|---|---|
| **Dashboard** | Resumo da janela: último concurso no volante 5×5, soma e repetição médias, dezenas de frequência alta e baixa, maiores atrasos, comparação entre frequência recente e histórica |
| **Gerador** | Três modos, botão principal, pesos ajustáveis, regras de composição, explicação automática da combinação, copiar, salvar e comparar |
| **Análise** | Frequência (10/20/50/100), atraso, recente × 100, pares/ímpares, repetição, soma, faixas, linhas e colunas, sequências e pares de dezenas (mapa de calor) |
| **Histórico** | Todos os concursos guardados, com busca e a marcação de quais estão na janela de análise |
| **Gerenciar concursos** | Cadastro manual com seletor de volante, edição, exclusão, importação por texto colado, exportação (TXT/CSV/JSON), backup e restauração |
| **Apostas salvas** | Data e hora, dezenas, modo, parâmetros (semente, pesos, regras e janela), pontuação, acertos no último concurso, comparação e exclusão |

### Importação

Um concurso por linha. Formatos aceitos:
```
3840 | 27/11/2026 | 01 - 02 - 05 - 06 - 07 - 08 - 09 - 12 - 13 - 14 - 15 - 17 - 18 - 23 - 25
| 3840 | 01 - 02 - 05 - 06 - 07 - 08 - 09 - 12 - 13 - 14 - 15 - 17 - 18 - 23 - 25 |
3840;27/11/2026;01;02;05;...
```
Validações: exatamente 15 dezenas, todas entre 01 e 25 e sem repetição; data real; nenhum concurso duplicado. Cada linha com problema aparece no relatório com o motivo. **Nada é descartado sem aviso.** Um concurso já cadastrado com dezenas diferentes é tratado como conflito, e não é sobrescrito.

### Janela de análise

A análise sempre usa os **últimos 100 concursos** (ordenados pelo número). Quando entra o 101º, o mais antigo sai da janela, mas **continua no histórico completo**. Toda inclusão, edição ou exclusão recalcula a análise na hora.

## Algoritmo de geração

1. **Indicadores por dezena** (normalizados de 0 a 1): frequência nos últimos 100, frequência recente (média de 10 e 20), frequência nos últimos 50 e atraso atual.
2. **Pontuação de cada dezena**: média ponderada desses indicadores, com os pesos configurados.
3. **Seleção aleatória ponderada sem reposição** (Efraimidis–Spirakis). O peso de seleção é `exp(T·(pontuação − média))`, e a "temperatura" `T` depende do modo. Assim, qualquer dezena pode ser escolhida e nenhuma é obrigatória.
4. **Avaliação da combinação completa.** Cada critério combinatório recebe uma nota pela *verossimilhança empírica suavizada* do valor observado na janela: divisão pares/ímpares, soma (faixas de 10 suavizadas), quantidade por faixa, repetição em relação ao último concurso, colunas e sequências consecutivas.
5. **Regras de composição** (opcionais e pouco rígidas): cada característica precisa estar entre o mínimo e o máximo **já observados** na janela.
6. São avaliados vários candidatos válidos por clique, dentro de um limite de 8.000 tentativas. O app mostra o melhor deles. Cada clique usa uma **semente criptográfica nova**, e a mesma combinação não se repete na sessão.
7. Com menos de 10 concursos, o gerador usa **distribuição uniforme** e avisa na tela.

**Pesos iniciais** (normalizados automaticamente e ajustáveis na interface):
frequência geral 20% · recente 20% · intermediária 10% · atraso 5% · pares/ímpares 10% · faixas 10% · soma 10% · repetição 5% · linhas, colunas e sequências 10%.

> Esses pesos são parâmetros heurísticos do gerador, **não são probabilidades** de uma dezena ser sorteada.

**Modos**

| Modo | Temperatura | Candidatos | Regras ativas |
|---|---|---|---|
| Equilibrado | 2,2 | 60 | todas |
| Frequência | 3,6 | 90 | todas; frequências ×2/×1,5, atraso ×0,4 |
| Aleatório controlado | 0,6 | 6 | apenas soma e pares/ímpares |

A **comparação com concursos anteriores** mostra os acertos em cada concurso, a melhor coincidência e a contagem de 11 a 15 acertos. Ao lado aparece o valor **esperado para qualquer combinação ao acaso** (distribuição hipergeométrica). Assim fica claro que coincidências passadas não são evidência de poder preditivo.

## Arquitetura

```
index.html              página única (sem build, sem dependências externas)
css/styles.css          tema escuro verde e dourado, responsivo
js/core/constants.js    constantes, pesos padrão, modos
js/core/rng.js          PRNG sfc32 com semente + semente criptográfica
js/core/parser.js       validação e importação de texto
js/core/stats.js        motor estatístico (funções puras)
js/core/generator.js    gerador ponderado, explicação e comparação
js/core/storage.js      IndexedDB → localStorage → memória + repositório/backup
js/data/seed.js         base inicial: 100 concursos fornecidos
js/ui/dom.js            utilidades de interface
js/ui/charts.js         gráficos SVG interativos (sem bibliotecas)
js/ui/views.js          as seis seções
js/ui/app.js            estado, navegação e ações
tests/*.test.js         testes unitários (node:test)
tests/e2e/e2e_test.py   teste de ponta a ponta no Chrome (Playwright)
```

Os dados ficam **só no seu navegador** (IndexedDB). Não há servidor, login nem serviço externo. Use *Baixar backup* para guardar uma cópia em JSON.

## Testes

```bash
npm test             # ou: node --test tests/*.test.js   (39 testes unitários)
npm run test:e2e     # requer: pip install playwright && python3 -m playwright install chromium
```

Os testes cobrem: importação de 100 concursos; inclusão do 101º e saída do mais antigo da janela; frequências e atrasos conferidos com contagem independente; soma, repetição, paridade e pares de dezenas; 15 dezenas distintas entre 01 e 25 em todos os modos; combinações novas a cada clique; diferença de comportamento entre os modos; efeito dos pesos; distribuição uniforme com poucos dados; persistência após fechar e reabrir o navegador; exportação, backup e restauração; funcionamento via `file://` e layout de celular.

## Licença

MIT. Uso pessoal e educativo. Jogue com responsabilidade.
