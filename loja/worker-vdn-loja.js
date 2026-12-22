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
 *   EMAIL_REMETENTE   (Texto, OPCIONAL) ex.: "Vale dos Nomeados <loja@valedosnomeados.com.br>"
 *   ADMIN_KEY         (Segredo) senha para listar as vendas (GET /vendas?adminKey=...)
 * Bindings:
 *   PEDIDOS  (KV Namespace)  guarda os pedidos
 *   ARQUIVOS (R2 Bucket)     guarda os PDFs (privados; só saem pelo /baixar depois de pago)
 * Webhook do Mercado Pago (Suas integrações → Webhooks): <url do worker>/webhook, evento "Pagamentos".
 *
 * Endpoints:
 *   GET  /produtos                 -> catálogo público (sem as chaves dos arquivos)
 *   POST /criar    {produto,nome,email}      -> {pedido, copiaCola, qrBase64, valor}
 *   GET  /status?pedido=ID         -> {pago, arquivos:[{i,nome}]}  (confere no MP se ainda pendente)
 *   GET  /baixar?pedido=ID&i=0     -> o PDF (só se pago)
 *   POST /webhook                  -> aviso do Mercado Pago
 *   GET  /vendas?adminKey=...      -> lista de pedidos pagos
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
const PRODUTOS = { cofen: PACOTE, corensp: PACOTE };

const ORIGENS = ['https://valedosnomeados.com.br', 'https://www.valedosnomeados.com.br', 'https://concursinhomaroto.github.io'];

function cors(req) {
  const o = req.headers.get('Origin') || '';
  return {
    'Access-Control-Allow-Origin': ORIGENS.includes(o) ? o : ORIGENS[0],
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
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
  await enviarEmail(env, pedido);
  return pedido;
}

async function enviarEmail(env, pedido) {
  if (!env.RESEND_API_KEY || !env.EMAIL_REMETENTE) return;
  const prod = PRODUTOS[pedido.produto];
  const link = `https://valedosnomeados.com.br/loja.html?pedido=${pedido.id}`;
  try {
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: env.EMAIL_REMETENTE, to: pedido.email,
        subject: 'Seu material chegou: ' + prod.titulo,
        html: `<p>Olá, ${pedido.nome.replace(/[<>&]/g, '')}! Pagamento confirmado.</p><p><a href="${link}">Clique aqui para baixar seu material</a></p><p>Guarde este e-mail: o link continua valendo.</p>`,
      }),
    });
  } catch (e) { /* o download na página continua funcionando sem o e-mail */ }
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req) });

    if (url.pathname === '/produtos' && req.method === 'GET') {
      const pub = {};
      for (const [k, p] of Object.entries(PRODUTOS)) pub[k] = { titulo: p.titulo, preco: precoAtual(p), precoDe: p.precoDe, emPromocao: precoAtual(p) < p.precoDe, promoAte: p.promoAte, disponivel: p.arquivos.length > 0 };
      return json(req, pub);
    }

    if (url.pathname === '/criar' && req.method === 'POST') {
      const b = await req.json().catch(() => ({}));
      const prod = PRODUTOS[b.produto];
      const nome = String(b.nome || '').trim().slice(0, 60);
      if (!prod || !prod.arquivos.length) return json(req, { error: 'Produto indisponível' }, 400);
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
      const pedido = { id, produto: b.produto, nome, email: b.email, valor, paymentId: corpo.id, pago: false, criadoEm: new Date().toISOString() };
      await env.PEDIDOS.put('p:' + id, JSON.stringify(pedido));
      return json(req, { pedido: id, copiaCola: td.qr_code, qrBase64: td.qr_code_base64, valor });
    }

    if (url.pathname === '/status' && req.method === 'GET') {
      let p = await pegarPedido(env, url.searchParams.get('pedido'));
      if (!p) return json(req, { error: 'Pedido não encontrado' }, 404);
      p = await conferirPagamento(env, p);
      const prod = PRODUTOS[p.produto];
      return json(req, { pago: p.pago, titulo: prod.titulo, arquivos: p.pago ? prod.arquivos.map((a, i) => ({ i, nome: a.nome })) : [] });
    }

    if (url.pathname === '/baixar' && req.method === 'GET') {
      let p = await pegarPedido(env, url.searchParams.get('pedido'));
      if (!p) return new Response('Pedido não encontrado', { status: 404 });
      p = await conferirPagamento(env, p);
      if (!p.pago) return new Response('Pagamento ainda não confirmado', { status: 402 });
      const arq = PRODUTOS[p.produto].arquivos[parseInt(url.searchParams.get('i') || '0', 10)];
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

    if (url.pathname === '/vendas' && req.method === 'GET') {
      if (!env.ADMIN_KEY || url.searchParams.get('adminKey') !== env.ADMIN_KEY) return new Response('Não autorizado', { status: 401 });
      const lista = await env.PEDIDOS.list({ prefix: 'v:', limit: 500 });
      const vendas = [];
      for (const k of lista.keys) {
        const p = await pegarPedido(env, k.name.split(':').pop());
        if (p) vendas.push({ data: p.pagoEm, produto: p.produto, valor: p.valor, nome: p.nome, email: p.email });
      }
      return json(req, vendas);
    }

    return new Response('Não encontrado', { status: 404 });
  },
};
