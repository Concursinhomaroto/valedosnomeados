/**
 * vdn-loja — venda avulsa de material em PDF (Pix via Mercado Pago), sem exigir login.
 *
 * Por que um Worker separado do vdn-pix: o vdn-pix libera PLANO na conta do app (precisa de
 * login). Aqui o comprador vem do Instagram e só quer o PDF: informa nome + e-mail, paga o Pix
 * e baixa. O "pedido" (id aleatório de 128 bits) é a chave de acesso ao download.
 *
 * Variáveis / segredos (Worker → Settings → Variables and Secrets):
 *   MP_ACCESS_TOKEN   (Segredo) mesmo access token de produção do Mercado Pago já usado no vdn-pix
 *   RESEND_API_KEY    (Segredo, OPCIONAL) para mandar o link por e-mail após o pagamento
 *   EMAIL_REMETENTE   (Texto, OPCIONAL) se faltar, sai de entrega@mail.valedosnomeados.com.br
 *   ADMIN_KEY         (Segredo) senha para listar as vendas (GET /vendas?adminKey=...)
 * Bindings:
 *   PEDIDOS  (KV Namespace)  guarda os pedidos
 *   ARQUIVOS (R2 Bucket)     guarda os PDFs (privados; só saem pelo /baixar depois de pago)
 * Webhook do Mercado Pago (Suas integrações → Webhooks): <url do worker>/webhook, evento "Pagamentos".
 *
 * Endpoints:
 *   GET  /produtos                 -> catálogo público (sem as chaves dos arquivos)
 *   POST /criar    {produto,nome,email,origem?}      -> {pedido, copiaCola, qrBase64, valor}
 *   GET  /status?pedido=ID         -> {pago, arquivos:[{i,nome}]}  (confere no MP se ainda pendente)
 *   GET  /baixar?pedido=ID&i=0     -> o PDF (só se pago)
 *   POST /webhook                  -> aviso do Mercado Pago
 *   GET  /vendas?adminKey=...      -> lista de pedidos pagos (com o link de cada comprador e de onde ele veio)
 *
 * Cidades 3D (tipo 'cidade'): não têm download. O link pessoal é cidade.html?pedido=ID, que usa:
 *   POST /cidade/entrar     {pedido,aparelho,tipo,trocar?} -> libera o aparelho (até N por compra)
 *   GET  /cidade/jogo       ?pedido&aparelho               -> o jogo (R2, só para aparelho liberado)
 *   GET  /cidade/progresso  ?pedido&aparelho               -> progresso guardado (cabeçalho X-Rev)
 *   POST /cidade/progresso  ?pedido&aparelho&base=REV      -> grava, se ninguém gravou antes (senão 409)
 *   POST /emails-pendentes  -> manda o link a quem comprou e ainda não recebeu o e-mail
 *   POST /cidade/enviar     ?arquivo=cidade-x.html.gz -> põe o arquivo no R2; só aceita os que têm o sha256 escrito em PRODUTOS ou PDFS_NOVOS
 *   GET  /cidade/voltar     ?pedido&adminKey=...&copia=N   -> lista ou devolve as cópias de segurança do progresso
 *   GET  /cidade/liberar    ?pedido&adminKey=...           -> zera os aparelhos de uma compra
 * Aparelhos e progresso ficam no R2, não no KV: o KV grátis só aceita 1.000 gravações por dia no
 * total e pode demorar um minuto para mostrar a gravação em outro lugar.
 */

// Preços e arquivos moram AQUI (o servidor é quem manda; o navegador nunca decide o valor).
// preco    = preço de lançamento. precoDe = preço normal, cobrado depois do fim do lançamento.
// promoAte = data/hora de fim da promoção (ISO, ex. '2027-01-11T23:59:00-03:00') ou null = sem fim.
// Passada a data, o valor cobrado passa a ser o precoDe sozinho. Para mudar o preço, edite só aqui.
const PRECO_LANCAMENTO = 19.99, PRECO_CHEIO = 29.99, PROMO_ATE = '2027-01-01T23:59:59-03:00';
function precoAtual(p) {
  return (p.promoAte && Date.now() > Date.parse(p.promoAte)) ? p.precoDe : p.preco;
}
// Pacote único COFEN + COREN-SP (mesmo conteúdo): comprando por qualquer um dos links
// (?p=cofen ou ?p=corensp) a pessoa recebe tudo, pelo mesmo valor.
const PACOTE = {
  titulo: 'Material COFEN + COREN-SP — Enfermeiro Fiscal (Quadrix)',
  preco: PRECO_LANCAMENTO, precoDe: PRECO_CHEIO, promoAte: PROMO_ATE,
  arquivos: [
    { nome: 'Sumário do edital', key: '00 - Sumário explicativo do edital - Cofen 412 e Coren-SP 407 (Enfermeiro Fiscal, Quadrix).pdf' },
    { nome: 'Língua Portuguesa', key: 'Língua Portuguesa.zip' },
    { nome: 'Raciocínio Lógico e Matemática', key: 'Raciocínio Lógico e Matemática.zip' },
    { nome: 'Direito Constitucional', key: 'Direito Constitucional.zip' },
    { nome: 'Direito Administrativo', key: 'Direito Administrativo.zip' },
    { nome: 'Legislação de Enfermagem', key: 'Legislação Enfermagem.zip' },
    { nome: 'Caderno de questões - Legislação de Enfermagem', key: 'Caderno de questões - Legislação de Enfermagem.zip' },
    { nome: 'Parte técnica do Fiscal', key: 'Parte técnica do Fiscal.zip' },
    { nome: 'Office e IA', key: 'Office e IA.zip' },
  ],
};
// Cidades 3D. dias = quanto dura o acesso, contado do pagamento. aparelhos = quantos podem usar o mesmo link.
// trocas = quantas vezes a pessoa mesma pode tirar um aparelho para pôr outro a cada 30 dias. Precisa existir:
// o Safari apaga o que o site guardou depois de uma semana sem uso, e aí o mesmo iPad volta como se fosse novo.
const CIDADE = { tipo: 'cidade', preco: 29.90, precoDe: 49.90, promoAte: PROMO_ATE, dias: 365, aparelhos: 2, trocas: 4 };
const PRODUTOS = {
  cofen: PACOTE, corensp: PACOTE,
  'cidade-conselhos': { ...CIDADE, titulo: 'Cidade 3D Conselhos: COFEN e COREN', jogo: 'cidade-conselhos.html.gz', bytes: 15878444,
    sha256: '3c0068ffbb75365cc417258a3aa2d86132ead6da3fcd1a431fefd6abc8f62840' },
  'cidade-hu': { ...CIDADE, titulo: 'Cidade 3D HU Brasil (Ebserh)', jogo: 'cidade-hu-brasil.html.gz', bytes: 16041857,
    sha256: 'fe2b2ef9b09c65afce6a49cfa5c2ff5cf77c968ce00440f7eeecf1d84446f974' },
};
// PDFs em versão nova que podem entrar por /cidade/enviar, cada um com a sua impressão digital.
const PDFS_NOVOS = {
  'Legislação Enfermagem.zip': '99d256575d6e01234433882685edc3f3cd21753b267389da9e7003e4747ea488',
  'Língua Portuguesa.zip': 'd30832a7c427e1c9178e03640e9ad520e8a115d3e3ef57476e697aaadd9e0e22',
};
const vende = p => !!p && (!!p.jogo || (p.arquivos || []).length > 0);

const ORIGENS = ['https://valedosnomeados.com.br', 'https://www.valedosnomeados.com.br', 'https://concursinhomaroto.github.io'];

function cors(req) {
  const o = req.headers.get('Origin') || '';
  return {
    'Access-Control-Allow-Origin': ORIGENS.includes(o) ? o : ORIGENS[0],
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Expose-Headers': 'X-Rev',
    'Vary': 'Origin',
  };
}
const json = (req, obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json', ...cors(req) } });

function novoId() {
  const b = crypto.getRandomValues(new Uint8Array(16));
  return [...b].map(x => x.toString(16).padStart(2, '0')).join('');
}
const idValido = s => /^[a-f0-9]{32}$/.test(s || '');
const emailValido = s => typeof s === 'string' && s.length <= 120 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);

// De onde veio a compra (landing-assets/origem.js). Vem do navegador, então só entra o que for texto curto e conhecido.
function origemDe(o) {
  const r = {};
  for (const k of ['source', 'medium', 'campaign', 'content']) {
    const v = o && typeof o[k] === 'string' ? o[k].replace(/[^\p{L}\p{N} ._:|-]/gu, '').trim().slice(0, 80) : '';
    if (v) r[k] = v;
  }
  return Object.keys(r).length ? r : null;
}

async function mp(env, caminho, opts = {}) {
  const r = await fetch('https://api.mercadopago.com' + caminho, {
    ...opts,
    headers: { Authorization: 'Bearer ' + env.MP_ACCESS_TOKEN, 'Content-Type': 'application/json', ...(opts.headers || {}) },
  });
  const corpo = await r.json().catch(() => ({}));
  return { ok: r.ok, corpo };
}

async function pegarPedido(env, id) {
  if (!idValido(id)) return null;
  const t = await env.PEDIDOS.get('p:' + id);
  return t ? JSON.parse(t) : null;
}

// Marca como pago só depois de conferir NO Mercado Pago (aprovado + valor + referência).
// Nunca confiamos no corpo do webhook, que qualquer um pode forjar.
async function conferirPagamento(env, pedido) {
  if (pedido.pago) return pedido;
  if (!pedido.paymentId) return pedido;
  const { ok, corpo } = await mp(env, '/v1/payments/' + pedido.paymentId);
  if (!ok) return pedido;
  const bate = corpo.status === 'approved'
    && corpo.external_reference === pedido.id
    && Math.abs(Number(corpo.transaction_amount) - pedido.valor) < 0.01;
  if (!bate) return pedido;
  pedido.pago = true;
  pedido.pagoEm = new Date().toISOString();
  await env.PEDIDOS.put('p:' + pedido.id, JSON.stringify(pedido));
  await env.PEDIDOS.put('v:' + pedido.pagoEm + ':' + pedido.id, '1'); // índice das vendas
  await env.PEDIDOS.put('m:' + pedido.id, '1'); // fila: sai daqui só quando o e-mail for aceito
  await enviarEmail(env, pedido);
  await enviarPendentes(env, 5);
  return pedido;
}

// Manda o que ficou na fila: compra feita antes de a chave existir, ou com o Resend fora do ar.
// Só escreve para o e-mail da própria compra e só uma vez, então a rota pode ser chamada por qualquer um.
async function enviarPendentes(env, limite) {
  if (!env.RESEND_API_KEY) return { ligado: false, enviados: 0 };
  let enviados = 0;
  const fila = await env.PEDIDOS.list({ prefix: 'm:', limit: limite });
  for (const k of fila.keys) {
    const p = await pegarPedido(env, k.name.slice(2));
    if (p && p.pago && !p.emailEm && await enviarEmail(env, p)) enviados++;
    else if (!p || p.emailEm) await env.PEDIDOS.delete(k.name);
  }
  return { ligado: true, enviados };
}

const linkDo = p => `https://valedosnomeados.com.br/${PRODUTOS[p.produto].jogo ? 'cidade' : 'loja'}?pedido=${p.id}`;

// O primeiro e-mail caiu no lixo eletrônico do Hotmail (26/12/2026) com o domínio todo autenticado. O texto era só uma
// frase e um link, com assunto de propaganda, que é o jeito de golpe. Agora diz o que foi comprado, quando e por que
// chegou, mostra o endereço por extenso e vai também em texto puro.
function textoDoEmail(pedido, prod, link) {
  const dia = ms => new Date(ms).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });
  const seguro = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const compra = dia(Date.parse(pedido.pagoEm)), valor = 'R$ ' + pedido.valor.toFixed(2).replace('.', ',');
  const prazo = prod.jogo
    ? `O link é só seu: abre em até ${prod.aparelhos} aparelhos e vale até ${dia(fimDo(pedido))}.`
    : 'O link não expira: você pode baixar de novo quando quiser.';
  const abrir = prod.jogo ? 'Abrir minha cidade' : 'Baixar meu material';
  const porque = `Você recebeu este e-mail porque comprou no site valedosnomeados.com.br em ${compra}.`;
  const dica = 'Se esta mensagem veio para o lixo eletrônico, marque como "não é lixo" para achar o link depois.';
  const oi = `Olá, ${pedido.nome}!`, pago = `Recebemos o seu pagamento de ${valor} em ${compra}. Este é o acesso da sua compra: ${prod.titulo}.`;
  return {
    subject: `Seu pedido no Vale dos Nomeados: ${prod.titulo}`,
    text: [oi, pago, `${abrir}: ${link}`, prazo, dica, 'Bons estudos!\nVale dos Nomeados', porque].join('\n\n'),
    html: `<!DOCTYPE html><html lang="pt-BR"><body style="margin:0;padding:24px;background:#fff;color:#15172b;font:16px/1.55 Arial,sans-serif"><div style="max-width:520px">`
      + `<p>${seguro(oi)}</p><p>${seguro(pago)}</p>`
      + `<p><a href="${link}" style="display:inline-block;padding:12px 20px;border-radius:8px;background:#3a4bd6;color:#fff;font-weight:bold;text-decoration:none">${abrir}</a></p>`
      + `<p style="font-size:14px;color:#4b5068">Se o botão não abrir, copie este endereço no navegador:<br><a href="${link}" style="color:#3a4bd6">${link}</a></p>`
      + `<p>${prazo}</p><p>${dica}</p><p>Bons estudos!<br>Vale dos Nomeados</p><p style="font-size:13px;color:#4b5068">${porque}</p></div></body></html>`,
  };
}

async function enviarEmail(env, pedido) {
  if (!env.RESEND_API_KEY) return false;
  const prod = PRODUTOS[pedido.produto];
  const link = linkDo(pedido);
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      // O aviso do Mercado Pago e a página conferem o pagamento quase juntos: a chave evita dois e-mails iguais.
      headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json', 'Idempotency-Key': 'entrega-' + pedido.id },
      body: JSON.stringify({
        from: env.EMAIL_REMETENTE || 'Vale dos Nomeados <entrega@mail.valedosnomeados.com.br>', to: pedido.email,
        ...textoDoEmail(pedido, prod, link),
      }),
    });
    if (!r.ok) return false;
    pedido.emailEm = new Date().toISOString();
    await env.PEDIDOS.put('p:' + pedido.id, JSON.stringify(pedido));
    await env.PEDIDOS.delete('m:' + pedido.id);
    return true;
  } catch (e) { return false; /* a página continua entregando; o pedido segue na fila do e-mail */ }
}

// ---------- Cidades 3D ----------
const fimDo = p => Date.parse(p.pagoEm) + (p.dias || CIDADE.dias) * 864e5;

// Confere pedido, pagamento e prazo. Devolve {p, prod} ou {erro: Response}.
async function cidadeDe(req, env, id) {
  let p = await pegarPedido(env, id);
  const prod = p && PRODUTOS[p.produto];
  if (!p || !prod || !prod.jogo) return { erro: json(req, { error: 'link' }, 404) };
  p = await conferirPagamento(env, p);
  if (!p.pago) return { erro: json(req, { error: 'pagamento' }, 402) };
  if (Date.now() > fimDo(p)) return { erro: json(req, { error: 'prazo', ate: fimDo(p), produto: p.produto }, 410) };
  return { p, prod };
}
async function lerAcesso(env, id) {
  const o = await env.ARQUIVOS.get('acesso/' + id + '.json');
  return o ? { etag: o.etag, d: await o.json() } : { etag: '', d: { ap: [], trocas: [] } };
}
// Grava só se ninguém mexeu desde a leitura: dois aparelhos entrando juntos não viram três.
const soSe = etag => etag ? { etagMatches: etag } : new Headers({ 'If-None-Match': '*' });
const gravarAcesso = (env, id, a) => env.ARQUIVOS.put('acesso/' + id + '.json', JSON.stringify(a.d), { onlyIf: soSe(a.etag) });
const liberado = async (env, id, ap) => idValido(ap) && (await lerAcesso(env, id)).d.ap.some(x => x.id === ap);

// Cópias de segurança do progresso. O R2 não guarda versões: gravou por cima, a anterior some. Então:
//  - na primeira gravação de cada dia, o progresso como estava vai para copia/<pedido>/<dia da semana, 0 a 6>.json
//  - se o novo for bem menor que o atual (alguém tocou em "apagar tudo", ou erro), o atual vai para copia/<pedido>/antes-de-encolher.json
// A cópia falhar nunca impede de gravar o progresso.
const diaBR = t => new Date(+new Date(t) - 3 * 36e5);
async function copiar(env, id, atual, novoTamanho) {
  const onde = [], dia = diaBR(atual.uploaded);
  if (dia.toISOString().slice(0, 10) !== diaBR(Date.now()).toISOString().slice(0, 10)) onde.push(dia.getUTCDay());
  if (atual.size > 2000 && novoTamanho < atual.size * 0.6) onde.push('antes-de-encolher');
  if (!onde.length) return;
  try {
    const o = await env.ARQUIVOS.get(atual.key);
    if (!o || o.etag !== atual.etag) return;
    const t = await o.text();
    for (const n of onde) await env.ARQUIVOS.put('copia/' + id + '/' + n + '.json', t);
  } catch (e) { console.error('copia', e); }
}

async function rotaCidade(req, env, url) {
  const q = k => url.searchParams.get(k);
  const rota = req.method + ' ' + url.pathname;

  if (rota === 'POST /cidade/enviar') {
    const nome = q('arquivo');
    const prod = Object.values(PRODUTOS).find(p => p.jogo && p.jogo === nome);
    const sha256 = prod ? prod.sha256 : Object.hasOwn(PDFS_NOVOS, nome) && PDFS_NOVOS[nome];
    if (!sha256) return new Response('Arquivo desconhecido', { status: 400 });
    // Não precisa de senha: o R2 confere a impressão digital e recusa qualquer arquivo que não seja exatamente este.
    const o = await env.ARQUIVOS.put(nome, req.body, { sha256, ...(prod && { customMetadata: { bytes: String(prod.bytes) } }) }).catch(() => null);
    if (!o) return new Response('O arquivo não é o esperado', { status: 400 });
    return json(req, { ok: true, tamanho: o.size, versao: o.etag });
  }

  if (rota === 'GET /cidade/liberar') {
    if (!env.ADMIN_KEY || q('adminKey') !== env.ADMIN_KEY) return new Response('Não autorizado', { status: 401 });
    if (!idValido(q('pedido'))) return new Response('Pedido inválido', { status: 400 });
    await env.ARQUIVOS.delete('acesso/' + q('pedido') + '.json');
    return new Response('Aparelhos zerados. O progresso continua guardado.');
  }

  // Devolve uma cópia de segurança ao comprador. Sem &copia=, lista as que existem. O progresso de agora é guardado antes.
  if (rota === 'GET /cidade/voltar') {
    if (!env.ADMIN_KEY || q('adminKey') !== env.ADMIN_KEY) return new Response('Não autorizado', { status: 401 });
    const id = q('pedido');
    if (!idValido(id)) return new Response('Pedido inválido', { status: 400 });
    if (!q('copia')) return json(req, (await env.ARQUIVOS.list({ prefix: 'copia/' + id + '/' })).objects.map(o => ({ copia: o.key.split('/')[2].slice(0, -5), de: o.uploaded, tamanho: o.size })));
    const c = await env.ARQUIVOS.get('copia/' + id + '/' + q('copia') + '.json');
    if (!c) return new Response('Cópia não encontrada', { status: 404 });
    const texto = await c.text(), hoje = await env.ARQUIVOS.get('progresso/' + id + '.json');
    if (hoje) await env.ARQUIVOS.put('copia/' + id + '/antes-de-voltar.json', await hoje.text());
    await env.ARQUIVOS.put('progresso/' + id + '.json', texto);
    return new Response('Pronto. Peça para a pessoa fechar e abrir a cidade.');
  }

  if (rota === 'POST /cidade/entrar') {
    const b = await req.json().catch(() => ({}));
    const { erro, p, prod } = await cidadeDe(req, env, b.pedido);
    if (erro) return erro;
    if (!idValido(b.aparelho)) return json(req, { error: 'aparelho' }, 400);
    const tipo = String(b.tipo || 'Aparelho').replace(/[^\p{L}\p{N} ]/gu, '').slice(0, 24), agora = Date.now();
    let a, meu;
    for (let i = 0; ; i++) {
      a = await lerAcesso(env, p.id);
      a.d.trocas = a.d.trocas.filter(t => agora - t < 30 * 864e5);
      meu = a.d.ap.find(x => x.id === b.aparelho);
      const resta = Math.max(0, prod.trocas - a.d.trocas.length);
      if (!meu && a.d.ap.length >= prod.aparelhos) {
        // o id dos aparelhos não sai daqui: quem está de fora só vê o tipo e as datas
        const sai = a.d.ap.findIndex(x => x.em === b.trocar);
        if (sai < 0 || !resta) return json(req, { error: 'aparelhos', limite: prod.aparelhos, resta, aparelhos: a.d.ap.map(x => ({ tipo: x.tipo, em: x.em, uso: x.uso })) }, 409);
        a.d.ap.splice(sai, 1); a.d.trocas.push(agora);
      }
      if (meu && agora - meu.uso < 36e5) break;            // já anotado nesta hora: não grava à toa
      if (!meu) { meu = { id: b.aparelho, tipo, em: agora }; a.d.ap.push(meu); }
      meu.uso = agora;
      if (await gravarAcesso(env, p.id, a)) break;
      if (i > 3) return json(req, { error: 'ocupado' }, 503);
    }
    const jogo = await env.ARQUIVOS.head(prod.jogo);
    if (!jogo) return json(req, { error: 'jogo' }, 503);
    return json(req, { titulo: prod.titulo, produto: p.produto, ate: fimDo(p), limite: prod.aparelhos, versao: jogo.etag, bytes: Number((jogo.customMetadata || {}).bytes) || 0,
      aparelhos: a.d.ap.map(x => ({ tipo: x.tipo, em: x.em, uso: x.uso, este: x.id === b.aparelho })) });
  }

  // Daqui para baixo, só aparelho já liberado.
  const { erro, p, prod } = await cidadeDe(req, env, q('pedido'));
  if (erro) return erro;
  if (!await liberado(env, p.id, q('aparelho'))) return json(req, { error: 'aparelhos' }, 403);

  if (rota === 'GET /cidade/jogo') {
    const o = await env.ARQUIVOS.get(prod.jogo);
    if (!o) return json(req, { error: 'jogo' }, 503);
    // Vai comprimido do jeito que está guardado; quem abre é o navegador.
    return new Response(o.body, { encodeBody: 'manual', headers: { 'Content-Type': 'text/html; charset=utf-8', 'Content-Encoding': 'gzip', 'Cache-Control': 'private, no-store, no-transform', ...cors(req) } });
  }
  const chave = 'progresso/' + p.id + '.json';
  if (rota === 'GET /cidade/progresso') {
    const o = await env.ARQUIVOS.get(chave);
    return new Response(o ? o.body : '', { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'private, no-store', 'X-Rev': o ? o.etag : '', ...cors(req) } });
  }
  if (rota === 'POST /cidade/progresso') {
    const d = await req.text();
    if (d.length > 6e6 || d[0] !== '{') return json(req, { error: 'tamanho' }, 413);
    const atual = await env.ARQUIVOS.head(chave);
    if ((atual ? atual.etag : '') !== (q('base') || '')) return json(req, { error: 'mudou' }, 409);
    if (atual) await copiar(env, p.id, atual, new TextEncoder().encode(d).length);
    const o = await env.ARQUIVOS.put(chave, d, { onlyIf: soSe(q('base')) });
    return o ? json(req, { rev: o.etag }) : json(req, { error: 'mudou' }, 409);
  }
  return new Response('Não encontrado', { status: 404 });
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req) });

    if (url.pathname === '/produtos' && req.method === 'GET') {
      const pub = {};
      for (const [k, p] of Object.entries(PRODUTOS)) pub[k] = { titulo: p.titulo, preco: precoAtual(p), precoDe: p.precoDe, emPromocao: precoAtual(p) < p.precoDe, promoAte: p.promoAte, disponivel: vende(p), ...(p.jogo && { tipo: p.tipo, dias: p.dias, aparelhos: p.aparelhos }) };
      return json(req, pub);
    }

    if (url.pathname === '/criar' && req.method === 'POST') {
      const b = await req.json().catch(() => ({}));
      const prod = PRODUTOS[b.produto];
      const nome = String(b.nome || '').trim().slice(0, 60);
      if (!vende(prod)) return json(req, { error: 'Produto indisponível' }, 400);
      if (!nome || !emailValido(b.email)) return json(req, { error: 'Informe nome e e-mail válidos' }, 400);
      const id = novoId();
      const valor = precoAtual(prod);
      const { ok, corpo } = await mp(env, '/v1/payments', {
        method: 'POST',
        headers: { 'X-Idempotency-Key': id },
        body: JSON.stringify({
          transaction_amount: valor,
          description: prod.titulo,
          payment_method_id: 'pix',
          external_reference: id,
          notification_url: url.origin + '/webhook',
          date_of_expiration: new Date(Date.now() + 30 * 60 * 1000).toISOString().replace('Z', '-00:00'),
          payer: { email: b.email, first_name: nome.split(' ')[0] },
        }),
      });
      const td = corpo && corpo.point_of_interaction && corpo.point_of_interaction.transaction_data;
      if (!ok || !td) return json(req, { error: 'Não foi possível gerar o Pix' }, 502);
      const origem = origemDe(b.origem);
      const pedido = { id, produto: b.produto, nome, email: b.email, valor, paymentId: corpo.id, pago: false, ...(prod.jogo && { dias: prod.dias }), ...(origem && { origem }), criadoEm: new Date().toISOString() };
      await env.PEDIDOS.put('p:' + id, JSON.stringify(pedido));
      return json(req, { pedido: id, copiaCola: td.qr_code, qrBase64: td.qr_code_base64, valor });
    }

    if (url.pathname === '/status' && req.method === 'GET') {
      let p = await pegarPedido(env, url.searchParams.get('pedido'));
      if (!p) return json(req, { error: 'Pedido não encontrado' }, 404);
      p = await conferirPagamento(env, p);
      const prod = PRODUTOS[p.produto];
      if (prod.jogo) return json(req, { pago: p.pago, emailEnviado: !!p.emailEm, titulo: prod.titulo, tipo: 'cidade', produto: p.produto, aparelhos: prod.aparelhos, ate: p.pago ? fimDo(p) : null, arquivos: [] });
      return json(req, { pago: p.pago, emailEnviado: !!p.emailEm, titulo: prod.titulo, arquivos: p.pago ? prod.arquivos.map((a, i) => ({ i, nome: a.nome })) : [] });
    }

    if (url.pathname === '/baixar' && req.method === 'GET') {
      let p = await pegarPedido(env, url.searchParams.get('pedido'));
      if (!p) return new Response('Pedido não encontrado', { status: 404 });
      p = await conferirPagamento(env, p);
      if (!p.pago) return new Response('Pagamento ainda não confirmado', { status: 402 });
      const arq = (PRODUTOS[p.produto].arquivos || [])[parseInt(url.searchParams.get('i') || '0', 10)];
      if (!arq) return new Response('Arquivo não encontrado', { status: 404 });
      const obj = (await env.ARQUIVOS.get(arq.key.normalize('NFC'))) || (await env.ARQUIVOS.get(arq.key.normalize('NFD')));
      if (!obj) return new Response('Arquivo indisponível', { status: 404 });
      return new Response(obj.body, {
        headers: {
          'Content-Type': arq.key.endsWith('.zip') ? 'application/zip' : 'application/pdf',
          'Content-Disposition': 'attachment; filename="' + arq.nome.replace(/[^\w\-. ]/g, '') + (arq.key.endsWith('.zip') ? '.zip' : '.pdf') + '"',
          'Cache-Control': 'private, no-store',
        },
      });
    }

    if (url.pathname.startsWith('/cidade/')) return rotaCidade(req, env, url);

    if (url.pathname === '/webhook' && req.method === 'POST') {
      const b = await req.json().catch(() => ({}));
      const pid = b && b.data && b.data.id;
      if (pid) {
        // Descobre o pedido pela referência do pagamento, consultando o próprio MP.
        const { ok, corpo } = await mp(env, '/v1/payments/' + encodeURIComponent(pid));
        if (ok && corpo.external_reference) {
          const p = await pegarPedido(env, corpo.external_reference);
          if (p) await conferirPagamento(env, p);
        }
      }
      return new Response('ok'); // sempre 200, senão o MP reenvia sem parar
    }

    if (url.pathname === '/emails-pendentes' && req.method === 'POST') return json(req, await enviarPendentes(env, 20));

    if (url.pathname === '/vendas' && req.method === 'GET') {
      if (!env.ADMIN_KEY || url.searchParams.get('adminKey') !== env.ADMIN_KEY) return new Response('Não autorizado', { status: 401 });
      const lista = await env.PEDIDOS.list({ prefix: 'v:', limit: 500 });
      const vendas = [];
      for (const k of lista.keys) {
        const p = await pegarPedido(env, k.name.split(':').pop());
        if (p) vendas.push({ data: p.pagoEm, produto: p.produto, valor: p.valor, nome: p.nome, email: p.email, origem: p.origem || null, link: linkDo(p) });
      }
      return json(req, vendas);
    }

    return new Response('Não encontrado', { status: 404 });
  },
};
