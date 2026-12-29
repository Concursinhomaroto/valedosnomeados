# Loja de PDFs (venda avulsa pelo Instagram)

Fluxo: link da bio → `loja?p=cofen` (ou `?p=corensp`) → nome + e-mail → Pix (Mercado Pago) → o Worker confirma
Pacote único COFEN + COREN-SP: os dois links vendem o mesmo conteúdo (ver `PACOTE` no Worker).
o pagamento direto no Mercado Pago → a página libera o download dos PDFs (e manda o link por e-mail, se configurado).
Sem login. O id do pedido (128 bits) é a chave do download; os PDFs ficam privados no R2.

## Publicar o Worker `vdn-loja` (Cloudflare)
1. Workers & Pages → Create → Worker `vdn-loja` → colar `worker-vdn-loja.js`.
2. KV: criar namespace `vdn-loja-pedidos` → Binding `PEDIDOS`.
3. R2: criar bucket `vdn-loja-arquivos` → Binding `ARQUIVOS`; subir os PDFs (ex.: `cofen/infograficos.pdf`).
4. Em `PRODUTOS` (topo do Worker), preencher `arquivos: [{nome, key}]` de cada produto.
5. Secret `MP_ACCESS_TOKEN` (o mesmo do vdn-pix) e `ADMIN_KEY`. E-mail com o link depois da compra: secret `RESEND_API_KEY` (o domínio mail.valedosnomeados.com.br já está cadastrado no Resend).
6. Mercado Pago → Suas integrações → Webhooks: URL `https://<worker>/webhook`, evento Pagamentos.
7. Se a URL do Worker não for `vdn-loja.nomeadodescomplicado.workers.dev` (já publicado), ajustar `LOJA_URL` em `loja.html`.

## Preço
Só no topo do Worker: `PRECO_LANCAMENTO` (19,99), `PRECO_CHEIO` (29,99, vale depois do lançamento), `PROMO_ATE` (data de fim ou `null`).
Promoção hoje vai até 01/01/2027 23:59 (Brasília); depois cobra o preço cheio sozinho.

## E-mail com o link
O link vai sempre, sem a pessoa escolher. Sem `RESEND_API_KEY`, ou se o envio falhar, o pedido fica na fila (`m:<pedido>` no KV). A fila anda a cada venda; para mandar na hora: `POST /emails-pendentes`.

## Links para o Instagram
`https://valedosnomeados.com.br/loja?p=cofen` e `...?p=corensp`.

## Cidades 3D (R$ 29,90 até 01/01/2027, depois R$ 49,90; 1 ano, 2 aparelhos)
Endereços sem `.html` (28/12/2026): os arquivos continuam `cidades.html`, `loja.html` e `cidade.html`, e o endereço antigo segue abrindo.
Página de venda: `cidades`. Compra: `loja?p=cidade-conselhos` e `loja?p=cidade-hu`. Quem compra recebe `cidade?pedido=<id>`, o link pessoal.
- Jogos no R2, na raiz do bucket: `cidade-conselhos.html.gz` e `cidade-hu-brasil.html.gz` (HTML único comprimido com gzip). Trocar o arquivo pelo de mesmo nome, no painel do R2, já é a atualização. Dá para enviar também por `POST /cidade/enviar?arquivo=<nome>`, que só aceita o arquivo com o `sha256` escrito em `PRODUTOS`: versão nova pede atualizar `sha256` e `bytes` lá. ZIP de PDF novo entra do mesmo jeito, com o `sha256` em `PDFS_NOVOS`.
- O Worker guarda no R2 `acesso/<pedido>.json` (aparelhos) e `progresso/<pedido>.json`.
- Cliente sem trocas: `GET /cidade/liberar?pedido=<id>&adminKey=...` zera os aparelhos (precisa do secret `ADMIN_KEY`, hoje não configurado).
- Preço, prazo, aparelhos e trocas: constante `CIDADE`, no topo do Worker.
