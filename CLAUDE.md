# Vale dos Nomeados — guia para o Claude

Plataforma de estudo (PT-BR) para concursos, com foco no Enfermeiro Ebserh/HU Brasil (banca FGV).
Dono do projeto: Leonardo. Responda sempre em português, direto, sem enrolação.

## Autorização permanente
O usuário autorizou: **"Você pode comitar tudo! Não precisa perguntar."** Isso vale para commit, push, abrir PR e
fazer merge (squash) na branch base. Não crie PR sem que o trabalho esteja pronto e testado.

## Estrutura
- `app/index.html` — **o app inteiro em um arquivo só** (~39 mil linhas: HTML, CSS e JS vanilla). Quase tudo é aqui.
- `sw.js` — service worker (cache do "shell"). HTML é rede-primeiro.
- `firebase.rules.json` — regras do Realtime Database (`users/$uid` aceita escrita do dono em qualquer filho).
- Branch base: `claude/vale-nomeados-refactor-j08emy`. Repositório: `Concursinhomaroto/valedosnomeados`.
- Outros HTMLs na raiz (landing, termos, concursos por banca) são páginas públicas, não o app.

## Fluxo de trabalho (sempre)
1. `git fetch` e `git checkout -B <branch-nova> origin/claude/vale-nomeados-refactor-j08emy`.
2. Editar. Em arquivo grande, usar script Python com `assert h.count(trecho)==1` antes de cada troca
   (evita trocar no lugar errado ou duplicar). Âncoras repetidas já causaram bug.
3. **Subir a versão nas DUAS pontas, sempre juntas**: `const APP_VERSION='vNNN'` em `app/index.html` e
   `CACHE_NAME = 'vdn-shell-vNNN'` em `sw.js`. O app compara os dois para se atualizar sozinho (iPad antigo).
4. Testar no navegador (ver abaixo) antes de publicar.
5. Commit, push, PR, merge squash. Sem a CLI `gh pr`: use `gh api repos/.../pulls` (REST). Se der "merge conflicts"
   porque a branch já foi squash-mergeada antes, crie branch nova a partir da base ou use `git merge -s ours`.
6. Mensagens de commit e PR terminam com as linhas de atribuição pedidas pela sessão.

## Como testar
- Playwright/Chromium já instalado. Bloquear rede externa: `page.route(/firebase|gstatic|jsdelivr|googletagmanager|cdnjs|emailjs|fonts\./, r=>r.abort())`.
- Abrir `file:///.../app/index.html`, esperar ~2 s, chamar `applyDefaults()` e depois as funções/telas.
- **Sempre checar `pageerror`.** Um erro de sintaxe (ex.: `const` declarada duas vezes depois de merge) derruba o
  app inteiro: foi o que deixou o iPad preso em "Verificando sessão...".
- Para sync entre dois aparelhos: simular com um Firebase falso em memória (dois clientes lógicos).
- Screenshots: olhar de verdade (claro, escuro, 390 px de largura).

## Arquitetura de dados e sincronização (as armadilhas)
- Estado em `db` (objeto global). `saveDB()` → debounce 0,8 s → `saveFlush()` → manda o diff para o Firebase
  (`users/{uid}/vdn_v1`, via `syncGravarDoDb` contra `syncBase`) e agenda a cópia local.
- **Cópia local (IndexedDB) tem espera de 15 s** (`gravarCacheLocal` → `cacheLocalDescarregar`) e grava na hora ao
  esconder/fechar a página. Antes era a cada save e custava ~100 ms por vez.
- Abertura "pela cópia local" (modo econômico): `abriuCedo`, `servidorVisto`, `nuvemPendente`, `lmLocalNoBoot`,
  `vigiar('lastModified')`, `irAoVivo`, `ligarOuvinteCompleto`.
- **`lastModified` não prova igualdade** (o último a gravar sobrescreve, e qualquer saveDB muda). Por isso existe o
  carimbo por aparelho `vdn_sync/<deviceId>` (`SYNC_DEVICE_ID`, `syncCarimbar`, `syncVigiarCarimbos`, vistos em
  `localStorage vdn_sync_seen`). `syncRevalidar` (volta do segundo plano/online/ciclo de 90 s) também consulta os carimbos.
- Safari/iPad: socket morto após dormir → `goOffline/goOnline` em `syncRevalidar`. PWA antigo → `appConferirVersao`.
- Estatísticas de tempo mescladas por máximo (`estatJuntar`), protegidas por `tmAjustesNovos` para não ressuscitar
  tempo removido à mão. **Soma entre aparelhos (v328):** contadores de tempo (`EST_SOMA_ESC`/`EST_SOMA_MAPA`) vão ao Firebase como `ServerValue.increment(delta)` (`syncSomaOuValor` em `syncGravarDoDb`); no aparelho que recebe, `estatDeltas/estatAplicarDeltas` somam o que mudou localmente. Delta negativo (remoção manual) grava o valor absoluto. Testado em `sim3.js` (T5).
- **Questões ao salvar o cronômetro (v342):** `sqCampos/sqLancar/sqModal/sqSoTempo`. Miniboss (`saveTimer`) e livre (`floatTimerSave`) abrem
  "Questões feitas/acertos" (opcional) → soma em `db.questoesPorDia`; com chefão, os campos ficam no modal de `ftOferecerRevisao`.
- Tempo: `db.sessions[data]`, `lifetimeSeconds`, `kingdomSeconds`, `subTotalSeconds`, `times`, cronômetro livre
  (`ftRunning`, `floatTimerSave`), ajuste manual (`abrirTempoManual`, `db.tempoAjustes`), pausa de cronômetro esquecido.
- **Erros do iPad (v366):** `erroAnotar` grava os 10 primeiros erros de cada abertura em `users/{uid}/vdn_erros/<aparelho>`; o aviso vermelho só sai se `erroDoApp`.
- **Quem não viu o servidor não grava (v392):** internet lenta em aparelho sem cópia mostra "ainda estão chegando" e espera; antes abria em branco em 12 s e esse branco subia por cima da conta. Vale para a nuvem e para a cópia
  local (`saveFlush`), e `semEstudo` impede cópia vazia de vencer. Teste: `tests/e2e/internet_lenta.cjs`.
- **Dois aparelhos, um sem internet (v393):** a cópia local leva `_pend` (o que falta confirmar e o valor de ANTES). Ao voltar, `juntarComServidor(base,data)` compara base, aqui e lá: só um mudou, vale ele; os dois,
  `juntarValor` (contador soma, lista junta, "feito" vence, mudar vence apagar). `db.syncEnv[aparelho]` vai no mesmo envio e diz o que chegou (não conta em dobro). Sem internet ou sem conferir (`syncQueda`, `syncEsperaTudo`) nada sobe.
  Contador novo que os dois aparelhos somam precisa entrar em `JUNTA_SOMA`; número lido de fora pelos dois (Gran, cidade), em `JUNTA_MAIOR`. Teste: `node tests/e2e/dois_aparelhos.cjs`
  (19 casos; com `EMU=pasta` usa o SDK de verdade e o emulador do banco: `db.jar` na porta 9000 e `package/firebase-*-compat.js` do npm).
- **A vez (v394):** todo envio leva `syncVez` = o `lastModified` que este aparelho viu. A regra em `firebase.rules.json` recusa se outro gravou no meio (inclusive o envio que o Firebase repete sozinho quando o sinal cai), e `syncRecusou`
  junta e tenta de novo. **Regra publicada no console em 02/01/2027** (e conferida: envio em dia entra, atrasado é recusado); mudou o arquivo, publicar lá à mão. Quem gravar em `vdn_v1` por fora do `syncGravarDoDb` e mudar o estudo precisa mudar o `lastModified`.
- **Progresso do Estudo 3D (v394):** `e3Prog/e3Mudou/e3Subir` juntam os aparelhos com as regras de `cidade.html` (copiadas; `node tests/cidade/iguais.mjs` confere) e gravam por `transaction`.
- Firebase não aceita `undefined`: apagar a chave em vez de gravar `undefined`.
- Acervo de questões é salvo à parte (gzip em fatias, `vdn_acervoz`) e **não entra** no registro principal nem no backup.
- Redesenho por snapshot remoto é agrupado em 1 s (`redesenharComDadosNovos2`).

## Backup
- Duas cópias rotativas (`vdn_v1_bkp/a|b`, meta em `vdn_v1_bkpMeta`, assinaturas em `vdn_v1_bkpSig`). Uma por dia, ao
  iniciar o estudo (`estudoDoDiaIniciou`) ou se estiver parado há 2+ dias. Envio **em lotes de ~1,5 MB**, e a data só
  entra na meta no fim. Sem acervo/provas/histórico/dicas. Erro da última tentativa fica em `localStorage vdn_bkp_erro`
  e aparece no modal; o modal mostra a versão do app. `forcarBackupAgora` espera até 2 min e mostra o erro real.

## Roteiro (cronograma de 16 semanas) — `db.roteiro`
- Tela `screen-roteiro` + card "Roteiro de hoje" no topo da coluna direita do Painel + barra fixa de ritmo + selo no menu.
- Dados do plano num `<script type="application/json" id="roteiro-dados">`; mapa de links do Gran em `id="roteiro-gran"`.
- Código em um bloco `roteiroMontar()` (fecha o estado em `st = db.roteiro`: `{s, r, k, plan, granUrl?}`). Todas as classes
  CSS são prefixadas `rt-` (não colidir com o resto). Cálculo memoizado (`memoDe`) por chave do estado + dia.
- Dois planos: `ebserh` (FGV, 16 semanas, começa 07/12/2026) e `geral`. Revisões 1/7/30 dias; "só revisar" = 7/30.
- Não confundir com `db.cronograma` (Agenda por hora), que é outro sistema.
- **Gran Questões:** cada tema liga a páginas de assunto `https://questoes.grancursosonline.com.br/questoes-de-concursos/<slug>`.
  Mapeamento por semelhança de nome a partir do sitemap público, corrigido à mão, 291 páginas verificadas (200).
  A lista de questões é protegida por Cloudflare para robôs (só o navegador do usuário abre). Banca não vai na URL:
  FCC, FGV, CEBRASPE, IDECAN, AOCP ficam como botões de copiar. O usuário tem conta no Gran (nunca pedir login/senha).
  **Placar (v329):** o usuário faz as questões no Gran (banco sempre atualizado), então o app NÃO guarda enunciados novos.
  No modal do Gran há "Lançar resultado" (questões/acertos) → `db.roteiro.g[idTema][data]={q,a}` (somado em `qaOf`/`atividades`) e
  `db.questoesPorDia`. "Pontos fracos" do Roteiro abre o Gran. Botão "Tamanho do app" na tela Acervo (`tamanhoAppAbrir`).
  **Gran por reino/chefão/miniboss (v332):** botões `granAppAbrir(tipo,id)` nas telas de reino; busca por semelhança de nome
  em `#gran-indice` (6 mil slugs públicos: enfermagem, SUS, português, RL, matemática, adm., constitucional, informática).
  **Auditoria Roteiro × minibosses (v334):** botão no topo da tela do Roteiro; vínculo manual/sugerido em `db.roteiro.m[idTema]`
  (`['T:idChefão']` = chefão inteiro, ids de miniboss, ou `[]` = não precisa). Base para "repassar no Roteiro = revisar" e para
  unificar a lista do Painel (planejado: Roteiro conduz + revisões do dia com teto; reorganizar atrasadas com teto diário).
  **Hoje unificado (v339):** o card "Hoje" antigo fica escondido (`body.hoje-unico`, link "painel antigo" volta); o card do
  Roteiro traz embaixo `#hoje-revisoes` = revisões do dia até o TETO `db.revTeto` (padrão 15, `revPorDia()` o respeita).
  "Reorganizar atrasadas" (`revReorganizarAplicar`, desfaz com `db.revReorgUndo`) só muda a DATA da revisão pendente.
  Marcar tema no Roteiro abre `repassarModal` (minibosses ligados por `db.roteiro.m` com revisão vencida → `completeRev`).
  Usuário decidiu NÃO suprimir o acervo (pouco peso). O que incha o app é `topics` (7,7 MB) e `flashcards`.
  Aposentar o acervo/treino interno ainda NÃO foi feito (depende de medir o tamanho real na conta dele).

## Gran ligado (v354)
- Leonardo faz as questões **só no Gran**. `extensao-gran/` é uma extensão do Chrome (MV3) que lê o "Meu desempenho" na página do Gran e
  entrega ao app por `postMessage` (`{vdnGran:'dados',dias}`). Nunca lê enunciado nem guarda a credencial. O app oferece o ZIP em
  `app/gran-vale.zip`: **ao mudar a extensão, refazer o ZIP** (pasta `gran-vale/` dentro) e pedir para ele reinstalar.
- App: `granReceber` → `db.granDias[dia]={q,a,d:{disciplina:[q,a]},s:{assunto:[q,a]}}`, `db.granNomes`, `db.gran={em,desde,c,m}`.
  Em `questoesPorDia` vale o **maior** entre digitado e Gran (`granCreditar`); quem lança à mão chama `granDigitado(q,a)`.
  Total menor vindo do Gran não apaga (lá dá para limpar o histórico). A separação por matéria só existe nos últimos ~10 dias.
- **iPad/celular (v363):** o Gran só aceita um aparelho por vez: entrar no iPad derruba o computador, e aí a extensão fica muda. Por isso existe o favorito do
  Safari (`granFavorito`, botão "Fez no iPad?" em Questões): roda na página do Gran, lê pelo `$nuxt.$axios` dela (nunca toca na credencial) e volta para o app com
  `#gran=<base64>`. O script no topo do `<head>` tira isso do endereço e guarda em `localStorage vdn_gran_ipad`; `granDoIpad` lança. A chave `db.gran.k` evita link alheio.
- **Lançar no tópico (v364):** ele achou o favorito difícil. Na fila de revisão, "já fiz, lançar" pede só feitas e certas (`granMaoSalvar`), com a mesma regra de saída,
  até para tópico sem ligação. `db.granMao[dia][tópico]=[feitas,certas,base lida,certas da base]`; `db.gran.p[dia]` = total esperado do dia. Quando o Gran é lido, vale o maior.
- **Revisão sai com o Gran (v361/v362):** `granBaixar()` roda a cada leitura; com `db.granRevMin` (10) questões e `db.granRevPct` (80%) de acerto no
  assunto ligado, conclui a revisão vencida do tópico. Abaixo disso ele FICA (pedido do Leonardo). Toda baixa marca a volta pela escada (7 a 90 dias, repetindo
  90; só sobe com baixas provadas, `revisions[].g`; se `custou`, repete o degrau) e `revAntesDaProva` puxa para 14 a 3 dias antes de `db.examDate` o que voltaria depois dela. Nenhum tópico some sozinho. Ligação em `granVincMapa`: `db.granVinc[sub]` (à mão, `'-'` = não) →
  tabela `#gran-vinculos` → nome idêntico. **Nunca ligar por semelhança** (crase não pode tirar os porquês); dois tópicos do mesmo assunto no mesmo
  código = nenhum. Desfazer: `db.granBaixas` (7 dias). `revisions[].em` = dia em que foi feita. Revisões do Roteiro não entram.
- **Link para as questões (v404):** abrir é uma coisa, dar baixa é outra. `granAbre` decide o que o botão abre: ligação à mão, depois `#gran-links` (`tópico=códigos?palavras`, `#tema=` do Roteiro, `~código=nome`), depois a ligação certa e,
  na falta, a matéria inteira com as palavras do nome. Nunca o nome mais parecido. O endereço do Gran aceita `&query=` (várias palavras = OU), e **assunto pai não traz as questões dos filhos**: escrever os filhos. Só `#gran-vinculos` tira da fila.
  Conferir links no Gran um por vez: abrir muitas páginas juntas fez a lista de questões parar de carregar.
- Tema ← assunto: calculado na hora (`granAuto()` no closure do Roteiro) pelo mapa `#roteiro-gran`; não é gravado. `qaOf` usa o maior por dia.
- Tela `screen-questoes` (botão "Questões" do menu, id `nav-simgeral`). Treinar, Provas, Caderno, Acervo e Dicas continuam, com link lá embaixo.
  `bancoBaixarTudo` gera o banco inteiro em ZIP (texto por matéria/chefão + `banco-completo.json`), para infográficos e resumos.
- **Estudar agora no Edital:** `db.roteiro.adi[idTema]=data` puxa o tema para hoje (fica até ser feito ou devolvido) e `compute()` libera a data antiga.
- O Painel inclui até 1/3 do teto com revisões do Roteiro (`revsHoje`), só do plano ativo (v356).
- `IGUAIS` liga temas do Fiscal aos equivalentes dos outros planos (aviso no Edital para marcar "só revisar").
- v353: minibosses só são montados ao abrir o chefão (`topicoMontarSubs`); `renderSimGeralScreen` só desenha a aba da frente.

## Cronograma pessoal (v385)
- Aba **Cronograma** do Roteiro (`vCrono`): horas por dia da semana (`db.roteiro.h`, dom=0, 0 = folga), dia da montagem (`hd`), "começar pela base" (`base`, ordem em `BASE`, a mesma dos
  professores da cidade) e treino de escrita (`esc:0` desliga). **Sem `h`, nada muda:** valem as datas do plano. Com `h`, `computeMeu` distribui os mesmos temas por fila única (`p` fixo desde `hd`,
  para marcar um tema não embaralhar o dia), `fixosNoTempo` tira discursiva e revisão da folga, e `ritmo` conta a partir de `hd`. O Firebase devolve `h` como lista: `rtSync` conserta.
- **Para fazer hoje** = passos numerados (`passos()` no Roteiro → `p3Passo`): escrita, revisões (umas 3 em 30 min), temas (aula, questões, erros), discursiva/simulado, reforço, flashcards. O AGORA é o primeiro
  passo não feito. O card antigo (`#p3-pn-rot`) fica escondido no Painel novo.
- "Aula na cidade": `e3Abrir(id,null,[temas])` → o calço clica em `#ent` e chama `__vdnAbre` no primeiro tema não concluído. Depende desses dois nomes no jogo. Temas em `naCidade` (`> roteiro` da `#jogo-vinculos`).

- **Meu dia na cidade (v399, pedido dela: levar à plataforma o que a HU ganhou):** `app/cidade-dia.js` entra junto ao abrir a cidade (`e3MeuDia`) e recebe `{vdnDia}` de `e3DiaDados`: os passos de `p3Dia()` (a mesma conta do Painel)
  e `roteiroGet().agenda()` até a prova. **Nada é calculado na cidade**, para não haver dois planos; horas só se mudam na aba Cronograma. Teste: `test_meu_dia.py`. A Vila Cidadã v23 traz 816 questões (770 da FGV) e 2 cartões a mais, no fim das
  listas; `nv` e `q0` impedem que tema já concluído reabra. Fonte e regras: `hospital3d/cidade/` nos arquivos do projeto.

- **Revisar na cidade (v402, pedido dela):** toda revisão tem "Na cidade" (`revCidadeBt` → `revNaCidade` → `e3Abrir(id,null,temas,true)`): fila de Revisões, lista e passo do Painel, tela de revisão e as duas janelas do Gran. Só aparece se a conta tem a cidade
  e o assunto tem aula lá (`cidTemasDe`). No "Meu dia" da cidade, aba Revisões = a fila do dia (`rv`, a mesma do Painel, até o teto) com Aula e Questões, e em Próximas semanas cada dia traz as revisões já marcadas (`revMarcadas` e `agenda().s[].r`).
- **Revisões do Roteiro e gerais (v403, pedido dela):** duas listas separadas na tela Revisões, no Painel e no "Meu dia" (`rv.o` e `rv.l`). `revSeparar()` decide: tópico com todas as aulas dentro de um tema do Roteiro que também venceu fica só na do Roteiro ("vale também para"),
  e sai junto na baixa (`revBaixarJunto`, com "desfazer" em `db.granBaixas`, campo `rt`). Tema com 1 e 7 dias vencidos é uma linha e uma baixa só. A aba do Roteiro não mudou; "Feita" na cidade volta por `{vdn3d:'revRot',id}`.

## Editais: vínculo automático (v404)
- `edVincular(e,ix)` roda a cada desenho da tela Editais. `edAchar` só liga com certeza, nesta ordem: o que já foi ligado à mão em outro edital (`a.manual`), nome igual, mesma norma (número e ano, `edNormas`; apelido de lei em `ED_LEIS`)
  e mesmas palavras sem ordem, plural e palavra vazia (`ED_VAZIAS`), com siglas e sinônimos em `ED_SIN`. **Semelhança nunca liga**, vira palpite em "Conferir e ligar" (`edConferir`). Faltou um nome comum? Acrescentar em `ED_SIN`, não afrouxar a regra.
- Item que cobra duas leis guarda a segunda em `a.mais`; use sempre `edSubsDe(a)`/`edRefs(a)`, nunca só `a.subId`. `a.nao` = desligado de propósito. A matéria feita para uma prova (Fiscal, Ebserh) só tem preferência no edital dela (`edDaProva`).
- `edDaMateria`: edital vazio recebe uma matéria inteira como conteúdo (COFEN e COREN-SP; "(SP)"/"(COFEN)" no nome separa as provas; `a.fixo` não ensina os outros editais). Teste: `test_vinculo_auto.py`.

## Painel (dashboard) — layout
- **iPad (v387):** entre 769 e 1180 px, "Para fazer hoje" usa a largura toda com os botões em coluna à direita, Tempo e Rumo ficam lado a lado e o dia de hoje ocupa duas casas na semana; até 900 px (em pé),
  a cabine vira uma coluna. Regras no fim de `#visual-futuro`. Botão com toque tem 36 px à vista e 44 px de área. O print do computador dela é o modelo.
- **Celular (v390):** até 700 px o fluxograma abre em lista (`fluxoRenderLista`; "Ver o desenho" mostra o desenho), porque o desenho encolhido ficava com letra de 6 px. Em conta nova, sem revisão a fazer, o passo de
  questões vem depois do tema (`vago`), e plano que abre em dia sem tema mostra já o primeiro dia. No iPhone, `maximum-scale=1` só impede o zoom ao tocar num campo. Regras no fim de `#visual-futuro`; teste em `test_celular_novo.py`.
  **v391 (até 768 px):** ajustes da fila de revisão fechados em `.rev-aj`; planos do Roteiro atrás de `.rt-troca`; tópico mostra Estudar, Questões e "Mais" (`subMais`; botão que deve ficar à vista leva `data-sempre`);
  "Estudo 3D" some do menu de quem não tem material (`navMaisAlternar`). No computador e no iPad nada mudou.
- **Previsto não é contado (v387):** dar baixa num passo nunca soma tempo; o Tempo de estudo só vem de cronômetro (ou tempo manual). Passo feito mostra "feito", sem minutos, para não confundir.
- **v386:** Rumo à prova fica embaixo do Tempo de estudo, na coluna ao lado dos passos; o gráfico cresce para completar a altura (`p3GraficoAjusta`). Conferir sempre em 1080x810 com toque (o iPad dela).
- **Painel v3 (v340, repaginado na v356):** `body.painel3` (`p3Ativo/p3Alternar`; link "usar o painel antigo" volta). **Nada fica fechado**
  (pedido do Leonardo: "se eu precisar clicar para ver, não tem lógica"). `p3Montar` MOVE contêineres existentes para a nova estrutura.
  Ordem (v357): AGORA (baixo) → 4 números → Para fazer hoje (temas do Roteiro + `#p3-dia`: linhas de Revisões, Flashcards e Questões, sem abas) |
  Tempo de estudo → Minha semana (`semanaHTML(off)`) → Suas matérias (`p3MateriasRender`: tempo, acerto nas questões do Gran, revisar, cards; `P3_PAR`
  liga disciplina do Gran à matéria do app) | pilha Rumo à prova + Conquistas → totais em uma linha.
  "Por que você erra" saiu a pedido (só existe no painel antigo). Linha com barra: usar `p3Linha`; cartão: `.p3-cx` + `.p3-tit`; duas colunas: `.p3-duas`.
- **Desempenho do Roteiro (v357):** `vDesemp()` = números, "O que melhorar primeiro", "Por matéria", "Está melhorando?" (8 semanas), temas abaixo da meta.
- **Onde você mais erra (v357):** `granFracos` (3+ questões, menos de 80%, 45 dias), filtro por matéria; `db.granNomes['m'+id]` guarda a disciplina do assunto.
- **Estudo 3D (v357):** `screen-estudo3d`, módulo `e3*`. Os HTMLs do Leonardo são dele: ficam na conta (`users/{uid}/vdn_3d/{f}/{i}`, gzip em fatias, com cópia
  no IndexedDB), nunca no repositório. Índice em `db.estudo3d`, progresso em `vdn_3d_prog/{id}`. O HTML roda em iframe com `sandbox` sem `allow-same-origin`
  (não enxerga a conta) e recebe um localStorage de mentira por `postMessage`. Ao fechar, oferece lançar o tempo.
- **Dificuldades para o 3D (v368):** ao abrir, `e3MandarFracos` manda ao iframe `{vdnFracos:[{materia:'',assunto,acerto}]}` (de `granFracos`, 45 dias). O hospital-jogo casa por
  pedaço do título do tema; `E3_PONTE` traduz o nome do Gran para esse pedaço (sem tema = não manda). Repetição na lista = peso. Mudou título no hospital? Conferir a tabela.
  **v370:** o jogo ganhou a universidade (5º e 6º andar; na v371, 512 temas; a v373 já traz os 22 da Ebserh, 512 a 533). Matéria do Gran com tabela própria em `E3_PONTE_M` (por id da disciplina; vale a primeira linha que bater); `'= título'` casa só com o título inteiro.
  Os 3D avulsos (Informática, Português, RL, Constitucional) saíram da conta a pedido dele; o progresso antigo ficou em `users/{uid}/vdn_3d_antigos`.
- **Material baixado em pedaços (v400):** `e3Baixar` busca fatia por fatia e guarda cada uma no aparelho (`b_<f>_<i>`); internet que cai continua de onde parou, cópia estragada é refeita e índice velho (cidade trocada em outro aparelho)
  é perguntado à conta. Antes era um pedido só de 60 s, e o iPad não abria a cidade logo depois de uma troca. Falha fica em `vdn_erros` (tipo `3d`). Teste: `test_estudo3d_baixar.py`.
- **Endereço do arquivo 3D (v401):** quem manda é `vdn_3d_ix/{id}` (`{f,n,ts}`), gravado só por `e3Adicionar`. O `f` de `db.estudo3d[id]` pode voltar ao antigo: o registro sobe inteiro com o resumo `p`, e o iPad com a cidade aberta
  regravava o endereço do arquivo já apagado (ela ficou sem abrir em 01/01/2027). `e3Achar` lista `vdn_3d` e usa o mais novo inteiro; `e3Guardada` abre a cópia do aparelho; a troca mantém o arquivo anterior. Tudo no `test_estudo3d_baixar.py`.
- **Recarga com o 3D aberto (v369):** o iPad recarrega a página quando falta memória. `e3Marcar` guarda em `sessionStorage` o que estava aberto e `e3Voltar` reabre (até 3 min
  depois, no máximo 2 voltas seguidas, nunca se a pessoa já tocou na tela). `appConferirVersao` não recarrega com `e3Aberto`. Progresso: aparelho na hora, nuvem com 1,5 s.
- **Estudou no jogo, marca aqui (v372):** o calço manda a lista de temas do jogo (`vdn3d:'temas'`) e `jogoLer` cruza com o progresso salvo (`S.t`). Tabela `#jogo-vinculos`: tema → matéria e
  assunto; tópico → temas (basta um); `> roteiro` → temas (`,` = todos, `/` = ou). O nome do assunto só vale em linha `assunto>tópico` (v374; antes, um pedaço da PNAB marcava a PNAB inteira). Casa pelo TÍTULO inteiro, nunca por semelhança: tema novo ou renomeado no jogo precisa entrar na tabela.
  Metade da aula ou 5 questões = tópico estudado (revisão em 7 dias) e fora da regra do foco (`revSubNoFoco`); Roteiro pede 80% da aula ou 10 questões. Tema sem tópico na conta: `jogoCriar` cria na hora
  (autorizado por ele). Estado em `db.jogo` (`'-'` = desfeito, não volta). Se o jogo gravar `S.dia[data][tema]=[questões,acertos,cartões]`, isso vira `db.jogoDias` e a revisão vencida sai com 10 questões e 80%.
- **Questões do jogo contam (v376):** `jogoContar` soma `S.dia` em `questoesPorDia`, com o que já foi somado em `db.jogoQ[dia]={n,c,t:{nº do tema:[q,a]},b}` (`b` = respondidas antes de o jogo
  ter diário, lançadas uma vez só, `db.jogo.h`). Só cresce. São questões à parte das do Gran (somam, não disputam pelo maior): `granCreditar` as desconta do que é "digitado". `granPeriodo` já devolve
  Gran + cidade em `q`, `a` e `d` (não em `s`), e `qaOf` soma por tema. Modo novo no jogo só conta se chamar `__vdnDia(tema,1,acertou)` na primeira tentativa.
  **Repetidas (v377):** `S.dia[data][tema]=[questões,acertos,cartões,repetidas,acertos nas repetidas]`. A mesma questão antes de 7 dias vai nas duas últimas (quem separa é o jogo): não soma
  em conta nenhuma, mas vale para tirar a revisão da fila (`jogoFeitas`).
- **Tempo da cidade por assunto (v388):** o calço avisa a aula aberta (`__app.L.t.i`) e o tema de cada resposta (`S.dia`), sem mexer no jogo; `a.tp` soma segundos por tema (`jogoTempo*`). Ao fechar, ela confirma os
  minutos de cada assunto e `jogoTempoLancar` grava no tópico (`jogoTempoDestino`) e na matéria, com um registro só em `tempoAjustes` (partes em `l:[[matéria,tópico,seg]]`). Sem confirmar, fica em `localStorage ..._3d_tempo`
  e aparece um aviso no Estudo 3D. Caminhada entra só no total do dia. Tempo de antes: `jogoTempoVelhos` divide pelas questões do dia, só se ela mandar. Com outro cronômetro ligado, a cidade não conta.
- **Questões extras do jogo (v378):** o banco do computador fica fora do HTML, em lotes de uns 300 por tema em `users/{uid}/vdn_3d_bq/d/t{tema}/{lote}` e índice em `/i` (`bq*`); vai um lote por pedido, o com menos respostas em `S.qb`. Entra por "Adicionar material 3D" com
  `.json` (`{"372":[{id,s,g,a,e,f,c}]}` ou lista com `tema`); o tema do arquivo substitui o guardado. O jogo recebe `{vdnBancoTem:{tema:quantas}}`, pede `{vdnBanco:{n,pede:[..]}}` (até 12) e recebe `{vdnBanco:{n,temas}}` ou `{n,erro:1}`.
  Respostas em `S.qb[tema][id]`, dentro do progresso: o id de uma questão nunca pode mudar.
- **Organização (v375, "fique à vontade para organizar"):** Estudo 3D = cidade em destaque (`e3EhCidade`) com o resumo `db.estudo3d[id].p` gravado por `jogoResumo` (só muda ao abrir o jogo),
  "Marcado pelo jogo" agrupado por matéria; linha "Cidade 3D" em Para fazer hoje; fila de revisão com abas por matéria (`revFilaMat`, só filtra a vista); trocar de tela abre no topo.
- **Foco da prova (v356):** `revNoFoco(t,k)` filtra `revCandidatos`, `revPool` e `fcTopicosPausados`. Com o plano `fiscal`, só entram os chefões do
  COFEN/COREN (`REV_FOCO`, por nome); a pessoa ajusta em "escolher" (`db.revFoco[plano][idChefão]`). Nada é apagado nem remarcado.
  `revDue` do Roteiro só olha os temas do plano ativo.
- "Plano" (de assunto) está em `RECURSOS_DESLIGADOS`: some do menu, dados guardados.
- Grade de duas colunas (`.dash-col-hoje` e `.dash-diag`), equilibradas por `dashBalancear()`. O card do roteiro fica no
  topo da coluna direita para não deixar vazio embaixo.
- Preferência do usuário (repetida várias vezes): **compacto, organizado, sem espaço vazio, sem blocos duplicados**,
  e botões de ferramenta agrupados (Tempo manual, Sincronizar, backup no canto direito do título).

## Site e venda (v380)
- `index.html` = página de venda, só enfermagem por enquanto (pedido do Leonardo). Não prometer o que o app não faz: sem redação por IA, sem depoimentos (os antigos não eram reais),
  sem "poucas vagas" fixo (o vitalício só aparece com `promo/lifetime` ativo). **As cidades são o produto principal da página e a plataforma é o complemento** (pedido dela em 01/01/2027: "a plataforma hoje é só um anexo"); continuam vendidas à parte.
  Em `#precos` vêm primeiro as duas cidades (texto e números iguais aos de `cidades.html`: mudou lá, mudar aqui; preço lido de `/produtos`) e depois os planos.
  Os números de "Qual é a sua prova?" (`PLANOS`) são copiados do `#roteiro-dados`: mudou lá, mudar aqui.
- **Conta nova (v381):** o site manda `?prova=` (plano do Roteiro) e `?plano=` (preço escolhido). `db.roteiro.ini` = dia do cadastro: `loadPlan` anda as datas dos planos `ebserh` e `geral`
  em semanas inteiras para a pessoa começar na semana dela; o `fiscal` não anda (prova marcada) e sai do site depois de 07/03/2027. Conta sem `ini` fica como sempre foi.
- **Quatro editais (v383, pedido da dona da conta):** COFEN, COREN-SP, COREN-DF e HU Brasil são os divulgados primeiro. O `corendf` é **pré-edital** (só a banca é conhecida, Instituto ACCESS): plano montado
  em tempo de execução a partir do `fiscal`, logo depois de `DATA`, com os mesmos ids de tema, sem data de prova e com 12 semanas. Saiu o edital: criar a lista própria no JSON e tirar "pré-edital" do site e do app.
  Em conta com `ini`, `temasSemNota` tira do título dos temas o ponto fraco da dona do plano.
- **Outras páginas públicas (27/12/2026):** `landing-assets/paginas.css` é o visual de `hu.html`, `quiz.html`, `termos.html`, `privacidade.html` e dos avisos (`inss`, `pf`, `pm`, `professor`, `trt`: só dizem que o foco agora é
  enfermagem, `noindex`). `loja.html` tem o CSS dentro dela. Os números dos planos também estão em `quiz.html` (`PLANOS`) e `hu.html`. O diagnóstico manda `?prova=` pela página inicial.
- **Cidades à venda (27/12/2026):** `cidades.html` (venda) → `loja.html?p=cidade-conselhos|cidade-hu` (Pix) → `cidade.html?pedido=` (o link pessoal, onde se joga). Tudo no Worker `vdn-loja`: R$ 29,90 até 01/01/2027 e depois R$ 49,90, 1 ano,
  2 aparelhos. Os jogos são `cidade-conselhos.html.gz` e `cidade-hu-brasil.html.gz` na raiz do R2 da loja, **nunca no repositório**; trocar o arquivo lá atualiza todo mundo. Aparelhos em `acesso/`, progresso em `progresso/`.
  Mexeu no Worker aqui: colar também no editor da Cloudflare (não publica sozinho). A página inicial também vende as duas.
- **Progresso do comprador (28/12/2026):** `juntar(a,b,base)` em `cidade.html` só escolhe onde os DOIS aparelhos mudaram; lista nova no jogo cujo valor depende da posição já cai no maior por posição, lista de "já vistos"
  que deva somar precisa entrar na regra (`v`, `cr.dia.t`). O Worker guarda cópias em `copia/<pedido>/` (uma por dia da semana e `antes-de-encolher`), devolvidas por `/cidade/voltar`. Mexeu em qualquer um: `node tests/cidade/progresso.mjs`.
- **HU Brasil nova (28/12/2026):** a cidade da HU traz o visual da Vila Cidadã (gente real, cores vivas) e o "Meu dia": cronograma por horas da semana, 1ª volta (o que mais cai na FGV) e 2ª volta (o resto do edital 3/2024), sem data de prova.
  Fonte atual da HU: `hospital3d/cidade-venda/hu-fgv-2026-12-28/` nos arquivos do projeto (com 816 questões a mais, 770 reais da FGV; 8.090 no total). Questão nova entra sempre no fim da lista do tema, senão o progresso de quem comprou troca de lugar. O arquivo entra por `curl` em `/cidade/enviar`, depois de publicar bytes e sha256 no editor da Cloudflare.
- **Conselhos com o mesmo visual (29/12/2026, "O visual é para ser igual em todos"):** a cidade dos Conselhos também virou Vila Cidadã, com "Meu dia" por prova (COFEN 28/02/2027, COREN-SP 07/03/2027, as duas, ou COREN-DF sem data),
  discursiva uma vez por semana, reta final sem tema novo e "O que o fiscal confere" no fim de 89 temas. Fonte e `LEIA.txt`: `hospital3d/cidade-venda/conselhos-vila-2026-12-29/` nos arquivos do projeto. Mudou a data da prova: `faz_crono.py` (`CR_COF`, `CR_CSP`)
  e o cartão da edição em `cidades.html`. **Uma cidade nunca é montada na pasta da outra:** sobra de `src/` da HU tirou a Delegacia e quebrou o Mapa no teste (o `faz.sh` agora copia a fonte limpa).
- **Seu Dário Oficial (v389, 28/12/2026, pedido dela):** personagem que traz as mudanças de norma nas três cidades. Código e conteúdo em `novidades/` (`dario.js`, `novidades.json`, regras no `LEIA-ME.md` de lá),
  injetados na abertura por `cidade.html` (`novidades()`) e pelo app (`e3Dario`), fora do arquivo do jogo. **Mudou uma norma: editar o JSON e publicar o site; não remontar a cidade nem trocar arquivo na loja.** Avisa também na aula e nas questões,
  e `corrige` troca texto velho da aula. Só o que foi conferido em fonte oficial. Também acrescenta cartão e questão no fim do tema e pode valer só para uma cidade (Portaria Anvisa 80/2026: tema 504, só na HU, 8.104 questões).
- **Cidade no celular (28/12/2026):** segundo bloco de `novidades/dario.js`, só até 600 px (ou deitado): aula só com o texto e fluxograma em tela cheia por um botão. iPad e computador não mudam. Ver o `LEIA-ME.md` de lá.
  Cartão novo abre sempre no texto, e o terceiro bloco mostra a frase inteira nos quadros do fluxograma (29/12/2026): o jogo cortava um terço dos cartões.
- **Visual de `cidades.html` (27/12/2026, aprovado):** cartaz de rua em tons calmos (creme `--sol`, rosa, verde, azul), letra Archivo estreita, contorno grosso e sombra dura. Vale também para `index.html`
  ("a cidade ficou mais bonita que a página inicial"); o relevo animado do topo saiu. Amarelo forte foi recusado.
  **Site claro (pedido dela no mesmo dia):** as outras páginas públicas usam as mesmas cores (creme, branco, azul, verde), com letra Oxanium. Os nomes das variáveis ficaram os antigos (`--ambar` = azul de destaque, `--gelo` = verde).
  As fotos `landing-assets/tela-*.webp` são do app no tema claro com conta de exemplo; roteiro para refazer em `/mnt/project-files/site-venda/fonte-telas/`.
  **Faixa "Atualizações 2026":** lista única em `landing-assets/faixa-2026.js` para as duas páginas; só entra o que foi conferido em fonte oficial, e item com `ate` some sozinho depois da data.
- **Fotos de `cidades.html` (29/12/2026):** são da cidade dos Conselhos atual (Vila Cidadã). Scripts em `site-venda/fonte-cartaz/2026-12-29/` e as fotos antigas em `site-venda/fotos-antigas-2026-12-29/`, nos arquivos do projeto. Mudou o visual do jogo ou o número de questões: refazer.
- **Endereços sem `.html` (28/12/2026, pedido dela):** o GitHub Pages abre `/cidades` a partir de `cidades.html`. Links entre páginas, `canonical`, sitemap e e-mail da loja usam a forma
  curta, e um script no topo de cada página tira o `.html` de quem chega por link antigo. **Os arquivos não mudam de nome** (há `cidade.html?pedido=` no e-mail de quem comprou). Página nova: copiar esse script.
- **Cronograma grátis da HU Brasil (01/01/2027, isca do Instagram):** `cronograma-ebserh.html` entrega `landing-assets/cronograma/` (PDF de 28 páginas e as páginas em `.webp` para ler ali mesmo), sem cadastro nem pagamento. Quem comenta EU QUERO
  recebe esse endereço no direct: **não mudar o endereço nem exigir cadastro**. Gerado do plano `ebserh` do Roteiro; fonte e como refazer em `instagram/cronograma-ebserh/fonte/` nos arquivos do projeto. Saiu o edital novo: refazer o PDF e as imagens.
- **Loja: Pix e origem da venda (01/01/2027):** o código do Pix fica em `localStorage vdn_pix` até vencer (30 min), porque no celular a página recarrega na volta do banco. `landing-assets/origem.js` (em toda página pública que
  leva à loja; página nova também) guarda `utm_*` ou o site de origem na aba, e `/criar` grava em `pedido.origem`, que sai em `/vendas`. **Nunca pôr Analytics, Clarity ou pixel na `loja.html` ou `cidade.html` mandando o endereço da página:**
  o `?pedido=` é a chave de acesso do comprador. Teste: `node tests/e2e/loja_pix_recarrega.cjs`.
- O mapa da página (`mapa()`) liga as partes do app; ligação nova só entra se existir de verdade.
- Marca: V em duas faces com um ponto âmbar (`#ic-vale`, `icons/`), slogan "Do edital à nomeação, um dia de cada vez". O nome continua.
- Teste vencido: Roteiro, Questões e Estudo 3D também entram em `LOCKED_SCREENS`; no Painel e na matéria qualquer botão abre o pagamento, menos sincronizar, backup e abas do gráfico.

## Caramelo do Plantão e SUSana (v398, teste)
- Moram **dentro da cidade 3D** (pedido dela): banco na praça, "Plantão da Confusão". `e3Plantao()` põe `app/plantao/` junto ao abrir a Vila Cidadã, fora do arquivo do jogo, como o Dário; só com `isAdmin()`. Nada disso está nas cidades à venda.
- `corpo3d.js` esculpe os dois na hora (sem modelo para baixar); `cidade.js` = conversa, voz, câmera e movimento; `figuras.js` = rosto no painel; `conteudo.json` (casos e falas; `tema` é o título exato da aula na cidade); `audio/` e `falas.json` (abertura da boca, 25 por segundo).
- Só a primeira resposta de cada caso conta como questão do tema (`__vdnDia`). A câmera da conversa entra envolvendo `A.R.render`.
- **Voz: português do Brasil.** A primeira saiu com sotaque de Portugal e ela reclamou. Fala nova: gravar e conferir com o classificador de sotaque e com a transcrição (roteiro em `personagens/vozes/`, nos arquivos do projeto), depois refazer o `falas.json`.
- **SUSana fala como drag queen (v397, pedido dela):** voz original, debochada, mais feminina que masculina e em 1,25x (v398, escolha dela entre três amostras; a primeira, de homem afeminado, ela achou masculina) ("mulher", "mana", "babado", "dá teu nome"). Pabllo Vittar é só inspiração de energia: nunca clonar nem usar gravação de pessoa real. A graça é o carisma dela, nunca zombar de drag ou travesti.
- Sem logotipo do SUS e sem lembrar o Tenente Brutus (boina, farda). Item novo só com lei conferida.

## Desempenho (medido, iPad ≈ 4x mais lento)
- Maiores custos: `renderFlashcardsScreen` (~530 ms com 6000 cards), `renderDashboard` (~250 ms), `structuredClone` do banco.
- Contagem de flashcards vencidos é memoizada (`fcVencidosContagemCalc`).
- O monitor de travadas usa `longtask` quando existe; atraso de ~750 ms com aba coberta é throttling do navegador, não travada.

## Estilo
- **Visual futurista (v359, pedido do Leonardo: "algo que a gente nunca viu"):** `<style id="visual-futuro">` fica depois de todo o CSS e vence na
  cascata: mexa ali. Azul-gelo = interface, âmbar (`--agora`) = AGORA/hoje; verde/laranja/vermelho seguem o semáforo. Letra Oxanium (`--tec`, embutida)
  só em títulos, menu e números. Ícone de interface é traço: `ico('nome')` / `#ic-nome` (Lucide), não emoji; emoji só no que é dado dele (matérias,
  conquistas). Botão primário no escuro tem letra escura.
- **Cabine e rede poliárquica (v360):** `.cab` no topo do Painel, escura nos dois temas. O globo da v359 saiu a pedido: ele quer a ideia de poliarquia do
  SUS, sem topo nem centro, com todas as matérias ligadas. `rede*` (canvas 2D): cada matéria é um núcleo igual, os temas (`roteiroGet().rede()`) ficam em volta;
  aceso = feito, âmbar = hoje. Matérias do app fora do plano entram com os assuntos (`REDE_PAR` evita repetir). Só anima com o Painel à vista.
- **Vocabulário (v358, decisão do Leonardo: "Moderno, com níveis e conquistas"):** nada de medieval na tela. Reino = **matéria**, chefão = **assunto**,
  miniboss = **tópico**. Os nomes internos NÃO mudaram (`kingdoms`, `topics`, `subtopics`, `reino*`, `chefao*`, chaves do banco) e os comentários antigos
  usam os termos velhos: não "corrigir" identificadores. Níveis em `LEVEL_TITLES`; títulos em `ACHIEVEMENTS_REGISTRY` (ids intocados). Sem dragão, espada,
  castelo nem fonte Cinzel. A marca "Vale dos Nomeados" continua.
- **Duas cores (v382, escolha da dona da conta):** azul-noite (escuro, as mesmas cores do site) e **branco e azul** (claro), trocadas no botão Tema. O claro fica no fim de `#visual-futuro`, sempre com
  `:root[data-theme="light"]`; o atributo é escrito já no `<head>`, mesmo sem escolha salva. No claro, só a cabine e o topo de Questões são escuros. Cor nova com número fixo: conferir nos dois.
- Tema claro/escuro via variáveis (`--panel`, `--border`, `--text`, `--muted`, `--accent`, `--green-t`, `--red-t`...).
  Cores de texto de aviso: usar as variáveis `-t`. Conferir contraste nos dois temas.
- Comentários em português explicando o **porquê** (a base inteira segue isso).
- Funções globais usadas por `onclick` precisam ficar no escopo global do script principal.
