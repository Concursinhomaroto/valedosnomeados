# Seu Dário Oficial: como pôr uma novidade

O personagem mora na praça das três cidades 3D (HU Brasil, Conselhos e Vila Cidadã). Ele e as novidades ficam aqui, fora do arquivo do jogo:
publicou nesta pasta, todo mundo recebe na próxima vez que abrir a cidade. Não precisa trocar arquivo na loja nem baixar nada de novo.

- `novidades.json`: o conteúdo. É só ele que muda no dia a dia.
- `dario.js`: o personagem, a conversa e o aviso na aula. Só mexer para mudar o funcionamento.

## Campos de cada item (`itens`, a leva que entrou por último primeiro)
- `id`: único e para sempre (é o que marca "já li").
- `titulo`, `desde` (como será lido: "3/8/2026" ou "junho de 2026"), `norma`. Só entra o que foi conferido em fonte oficial.
- `era`, `ficou`, `mais` (opcional) e `curto`: frase que continua "Saiu no Dário:", em minúscula. Aceitam `**negrito**`.
- `temas`: números dos temas ligados, o principal primeiro. Tema que não existe na cidade é ignorado.
- `busca`: expressão que acha, dentro desses temas, os cartões e as questões que recebem o aviso. Se pega mais da metade da aula, o aviso fica só no primeiro cartão.
- `treino`: `q` (item de certo ou errado), `g` (`C` ou `E`), `e` (por que esse item está certo ou errado).
- `soAula` (opcional): `1` põe o aviso só nos cartões. Usar quando a questão cita o assunto, mas a mudança não explica a resposta dela.
- Ministério e sociedade médica com números diferentes: mostrar os dois, cada um com o seu nome.
- `rotulos` (opcional): dois nomes no lugar de "Era" e "Ficou", quando as duas regras valem ao mesmo tempo (ex.: `["Ministério","SBD"]`).
- `cidades` (opcional): `["hu","conselhos","vila"]`. Sem o campo, vale para todas.

## Correção de texto (`corrige`)
`[caminho, texto antigo, texto novo]`, com o caminho em `__app.T` (ex.: `52.c.3.b.1`). Só troca se o texto da cidade for exatamente o antigo.
Antigo `null` = acrescenta no fim da lista; serve também para cartão (`504.c.12`), questão (`504.q.20`) e pegadinha novos, sempre no fim.
Quarto campo (opcional): lista de cidades, como `["hu"]`; sem ele, vale para todas. Usar quando o assunto só cai em uma prova. Nunca mudar ordem nem quantidade de questões por aqui: o progresso conta pela posição.
Novidade que contraria a aula precisa das duas coisas: o item e a correção do texto velho.

## A cidade no celular (segundo bloco de `dario.js`)
Vai por aqui porque alcança as três cidades sem trocar o arquivo do jogo. Só liga com a tela até 600 px de largura, ou deitada até 480 px de altura com toque
(classe `cel` no `<html>`); iPad e computador não mudam. A aula fica só com o texto, e o fluxograma abre em tela cheia no botão "Ver em fluxograma" (classe `cel-fig`).
Cada cartão abre no texto; o fluxograma vale só para o cartão em que foi aberto, e tocar em um quadro volta para o texto naquele item (29/12/2026, reclamação de cliente).
O terceiro bloco redesenha o fluxograma com a frase inteira (o jogo cortava em uns 96 caracteres), em qualquer aparelho.
Mexeu nele: conferir em 390 px, em 320 px, deitado, e no iPad (tem de ficar igual).
