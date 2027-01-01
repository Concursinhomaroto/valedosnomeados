// De onde a pessoa veio (anúncio, post, busca). Fica só enquanto a aba está aberta e segue junto com o pedido na loja,
// para a dona saber qual divulgação vende. Sem identificar ninguém: guarda só nomes de campanha ou o nome do site de origem.
// Sem isto a origem se perde: o anúncio abre /cidades, e é em /loja que a compra acontece.
(function () {
  var CHAVE = 'vdn_origem';
  var q = new URLSearchParams(location.search), o = {};
  ['source', 'medium', 'campaign', 'content'].forEach(function (k) {
    var v = (q.get('utm_' + k) || '').trim().slice(0, 80);
    if (v) o[k] = v;
  });
  function ler() { try { return JSON.parse(sessionStorage.getItem(CHAVE)); } catch (e) { return null; } }
  if (!o.source) {
    if (ler()) return; // já sabemos: andar pelo site não muda a origem
    var host = '';
    try { host = new URL(document.referrer).hostname.replace(/^www\./, ''); } catch (e) {}
    // O Instagram e o Facebook muitas vezes abrem sem dizer de onde vieram; o navegador de dentro deles se identifica.
    if (/instagram/i.test(host + navigator.userAgent)) o.source = 'instagram';
    else if (/facebook|FBAN|FBAV/i.test(host + navigator.userAgent)) o.source = 'facebook';
    else if (host && host !== location.hostname.replace(/^www\./, '')) o.source = host.slice(0, 80);
    else o.source = 'direto';
    o.medium = 'sem-etiqueta';
  }
  try { sessionStorage.setItem(CHAVE, JSON.stringify(o)); } catch (e) {}
})();
