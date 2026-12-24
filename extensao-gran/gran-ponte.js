// Guarda no próprio navegador (chrome.storage) o que a página do Gran leu. Nada vai para outro site.
(function () {
  'use strict';
  const mandarConhecidos = () => chrome.storage.local.get('dias', r => {
    const c = {};
    Object.entries(r.dias || {}).forEach(([d, x]) => { c[d] = x.q; });
    window.postMessage({ vdnGran: 'conhecidos', dias: c }, location.origin);
  });
  let fila = Promise.resolve();   // uma gravação por vez, para um dia não apagar o outro
  const gravar = fn => { fila = fila.then(fn).catch(() => {}); };
  window.addEventListener('message', e => {
    if (e.source !== window || e.origin !== location.origin || !e.data) return;
    const m = e.data;
    if (m.vdnGran === 'oi') mandarConhecidos();
    else if (m.vdnGran === 'dia' && /^\d{4}-\d{2}-\d{2}$/.test(m.dia) && m.reg) gravar(async () => {
      const r = await chrome.storage.local.get('dias');
      const dias = r.dias || {};
      dias[m.dia] = m.reg;
      Object.keys(dias).sort().slice(0, -60).forEach(d => delete dias[d]);   // 60 dias bastam: o app guarda o resto
      await chrome.storage.local.set({ dias });
    });
    else if (m.vdnGran === 'fim') gravar(() => chrome.storage.local.set({ em: m.em, erro: '' }));
    else if (m.vdnGran === 'erro') gravar(() => chrome.storage.local.set({ erro: m.msg || 'erro' }));
  });
  mandarConhecidos();
})();
