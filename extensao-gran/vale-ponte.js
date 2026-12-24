// Entrega ao Vale dos Nomeados os dias lidos no Gran, assim que o app estiver pronto e sempre que chegar algo novo.
(function () {
  'use strict';
  const entregar = () => chrome.storage.local.get(['dias', 'em', 'erro'], r =>
    window.postMessage({ vdnGran: 'dados', dias: r.dias || {}, em: r.em || 0, erro: r.erro || '' }, location.origin));
  window.addEventListener('message', e => {
    if (e.source === window && e.origin === location.origin && e.data && e.data.vdnGran === 'pronto') entregar();
  });
  let t = null;
  chrome.storage.onChanged.addListener(() => { clearTimeout(t); t = setTimeout(entregar, 1500); });
  entregar();
})();
