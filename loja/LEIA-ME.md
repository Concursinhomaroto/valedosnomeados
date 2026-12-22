# Loja de PDFs (venda avulsa pelo Instagram)

Fluxo: link da bio → `loja.html?p=cofen` (ou `?p=corensp`) → nome + e-mail → Pix (Mercado Pago) → o Worker confirma
Pacote único COFEN + COREN-SP: os dois links vendem o mesmo conteúdo (ver `PACOTE` no Worker).
o pagamento direto no Mercado Pago → a página libera o download dos PDFs (e manda o link por e-mail, se configurado).
Sem login. O id do pedido (128 bits) é a chave do download; os PDFs ficam privados no R2.

## Publicar o Worker `vdn-loja` (Cloudflare)
1. Workers & Pages → Create → Worker `vdn-loja` → colar `worker-vdn-loja.js`.
2. KV: criar namespace `vdn-loja-pedidos` → Binding `PEDIDOS`.
3. R2: criar bucket `vdn-loja-arquivos` → Binding `ARQUIVOS`; subir os PDFs (ex.: `cofen/infograficos.pdf`).
4. Em `PRODUTOS` (topo do Worker), preencher `arquivos: [{nome, key}]` de cada produto.
5. Secret `MP_ACCESS_TOKEN` (o mesmo do vdn-pix) e `ADMIN_KEY`. Opcional: `RESEND_API_KEY` + `EMAIL_REMETENTE`.
6. Mercado Pago → Suas integrações → Webhooks: URL `https://<worker>/webhook`, evento Pagamentos.
7. Se a URL do Worker não for `vdn-loja.nomeadodescomplicado.workers.dev` (já publicado), ajustar `LOJA_URL` em `loja.html`.

## Preço
Só no topo do Worker: `PRECO_LANCAMENTO` (19,99), `PRECO_CHEIO` (29,99, vale depois do lançamento), `PROMO_ATE` (data de fim ou `null`).
Promoção hoje vai até 01/01/2027 23:59 (Brasília); depois cobra o preço cheio sozinho.
Passada a data, cobra o preço cheio sozinho.

## Links para o Instagram
`https://valedosnomeados.com.br/loja.html?p=cofen` e `...?p=corensp`.
