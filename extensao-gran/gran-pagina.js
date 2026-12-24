// Roda dentro da página do Gran Questões, com a sua própria sessão. Lê só os números do
// "Meu desempenho" (quantas questões e acertos por dia, matéria e assunto). Não lê enunciado,
// não responde nada, e a credencial da sessão nunca sai desta página: ela só é reapresentada
// ao próprio Gran, nas mesmas consultas que o painel dele faz.
(function () {
  'use strict';
  const API = 'https://rota-api.grancursosonline.com.br/v1/dashboard/';
  const API_HOST = 'rota-api.grancursosonline.com.br';
  const PAUSA_MS = 300;              // espaço entre consultas, para não pesar no site
  const INTERVALO_MS = 5 * 60000;    // com a página aberta, confere a cada 5 minutos
  const DEPOIS_DE_RESPONDER_MS = 60000;
  const DIAS_PRIMEIRA = 40, DIAS_ROTINA = 4;

  let cab = null;        // cabeçalhos da última consulta que a própria página fez
  let rodando = false, ultima = 0, conhecidos = null, agendado = null;

  const urlApi = u => { try { return new URL(u, location.href).host === API_HOST; } catch (e) { return false; } };

  const abrir = XMLHttpRequest.prototype.open;
  const porCab = XMLHttpRequest.prototype.setRequestHeader;
  const enviar = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.open = function (m, u) {
    this.__vdn = urlApi(u) ? { m: String(m).toUpperCase(), h: {} } : null;
    return abrir.apply(this, arguments);
  };
  XMLHttpRequest.prototype.setRequestHeader = function (k, v) {
    if (this.__vdn) this.__vdn.h[k] = v;
    return porCab.apply(this, arguments);
  };
  XMLHttpRequest.prototype.send = function () {
    const x = this.__vdn;
    if (x) this.addEventListener('load', () => {
      if (this.status < 200 || this.status >= 300) return;
      const aut = Object.keys(x.h).find(k => k.toLowerCase() === 'authorization');
      if (aut && x.h[aut]) { cab = x.h; if (!ultima) agendar(2500); }
      if (x.m !== 'GET' && ultima) agendar(DEPOIS_DE_RESPONDER_MS);   // provavelmente respondeu uma questão
    });
    return enviar.apply(this, arguments);
  };

  function agendar(ms) {
    clearTimeout(agendado);
    agendado = setTimeout(sincronizar, ms);
  }
  const pausa = ms => new Promise(r => setTimeout(r, ms));
  async function ler(caminho) {
    const h = {};
    Object.keys(cab).forEach(k => { if (!/^content-type$/i.test(k)) h[k] = cab[k]; });
    const r = await fetch(API + caminho, { headers: h });
    if (!r.ok) throw new Error('Gran respondeu ' + r.status);
    const j = await r.json();
    await pausa(PAUSA_MS);
    return Array.isArray(j && j.data) ? j.data : [];
  }
  const periodo = d => 'datas%5B%5D=' + encodeURIComponent(d + 'T12:00:00.000Z') + '&datas%5B%5D=' + encodeURIComponent(d + 'T12:00:00.000Z');
  const iso = br => { const p = String(br).split('/'); return p.length === 3 ? '20' + p[2].slice(-2) + '-' + p[1] + '-' + p[0] : ''; };
  const num = v => Math.max(0, parseInt(v, 10) || 0);

  async function sincronizar() {
    if (rodando || !cab || conhecidos === null) return;
    rodando = true;
    try {
      // ao abrir o Gran olha os últimos 40 dias (uma consulta só); depois, os últimos 4
      const dias = await ler('rendimento?dias=' + (ultima ? DIAS_ROTINA : DIAS_PRIMEIRA));
      for (const x of dias) {
        const dia = iso(x.dia), q = num(x.respondidas), a = num(x.acertos);
        if (!dia || !q || q === conhecidos[dia]) continue;   // dia sem novidade não gera consulta
        const reg = { q, a, m: {}, s: {} };
        for (const m of await ler('rendimento/disciplina?' + periodo(dia))) {
          reg.m[m.id] = { n: String(m.nome || ''), q: num(m.total), a: num(m.acerto) };
          for (const s of await ler('rendimento/' + encodeURIComponent(m.id) + '/arvore?' + periodo(dia))) {
            reg.s[s.id] = { n: String(s.nome || ''), m: m.id, q: num(s.total), a: num(s.acerto) };
          }
        }
        // nos dias recentes a separação por matéria pode demorar a aparecer lá: tenta de novo na próxima vez
        if (Object.keys(reg.m).length || Date.now() - Date.parse(dia) > 5 * 864e5) conhecidos[dia] = q;
        // entrega dia a dia: se a página fechar no meio, o que já foi lido não se perde
        window.postMessage({ vdnGran: 'dia', dia, reg }, location.origin);
      }
      ultima = Date.now();
      window.postMessage({ vdnGran: 'fim', em: ultima }, location.origin);
    } catch (e) {
      ultima = ultima || 1;
      window.postMessage({ vdnGran: 'erro', msg: String(e && e.message || e).slice(0, 120) }, location.origin);
    } finally { rodando = false; }
  }

  window.addEventListener('message', e => {
    if (e.source !== window || e.origin !== location.origin || !e.data || e.data.vdnGran !== 'conhecidos') return;
    conhecidos = e.data.dias || {};
    if (cab && !ultima) agendar(500);
  });
  setInterval(() => { if (ultima && !document.hidden) sincronizar(); }, INTERVALO_MS);
  window.postMessage({ vdnGran: 'oi' }, location.origin);
})();
