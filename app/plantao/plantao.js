/* Plantão da Confusão: teste dos personagens com voz (29/12/2026). Por enquanto só o dono da conta vê (o botão fica em Questões).
   Vozes gravadas em arquivos (audio/*.mp3), e não a voz do aparelho: assim é a mesma em qualquer iPad, celular ou computador.
   A boca segue o volume já medido na gravação (falas.json), sem depender do WebAudio, que no iPhone fica mudo com a chave de silêncio.
   Nada daqui entra nas estatísticas: é amostra. */
(function(){
const B='plantao/';let V='',D=null,F={},urls={},raiz=null,au=null,mudo=false,i=0,ac=0,fila=[],volta=null,raf=0,atual=null;
const NOME={caramelo:['Caramelo do Plantão','mora na porta da UPA'],susana:['SUSana','agente comunitária de saúde']};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),neg=s=>esc(s).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>');
const IC={x:'<svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg>',som:'<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9zM17 9q2 3 0 6M20 6q4 6 0 12"/></svg>',mudo:'<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6"/></svg>',
 play:'<svg viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z"/></svg>',pausa:'<svg viewBox="0 0 24 24"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>'};
const $=s=>raiz&&raiz.querySelector(s);
const placa=q=>`<div class="pl-placa">${NOME[q][0]}<small>${NOME[q][1]}</small></div>`;
function carrega(src,css){return new Promise((ok,no)=>{const e=document.createElement(css?'link':'script');if(css){e.rel='stylesheet';e.href=src;}else e.src=src;e.onload=ok;e.onerror=()=>no(new Error(src));document.head.appendChild(e);});}
async function prepara(){
  if(D)return;const j=a=>fetch(B+a+V).then(r=>{if(!r.ok)throw new Error(a);return r.json();});
  const[,,d,f]=await Promise.all([carrega(B+'plantao.css'+V,1),carrega(B+'figuras.js'+V),j('conteudo.json'),j('falas.json').catch(()=>({}))]);D=d;F=f;
}
// O áudio vem inteiro para a memória antes: no Safari, tocar depois de esperar a rede perde o toque da pessoa e é bloqueado
function baixa(ids){return Promise.all(ids.filter(x=>F[x]&&!urls[x]).map(x=>fetch(B+'audio/'+x+'.mp3'+V).then(r=>{if(!r.ok)throw 0;return r.blob();}).then(b=>{urls[x]=URL.createObjectURL(new Blob([b],{type:'audio/mpeg'}));}).catch(()=>{})));}
function boca(v){const e=atual&&raiz.querySelectorAll(`[data-quem="${atual.quem}"].pl-vivo`);if(!e)return;e.forEach(x=>{x.style.setProperty('--v',v.toFixed(2));x.style.setProperty('--g',(Math.sin(au.currentTime*2.6)*2.4*(v?1:0)).toFixed(2)+'deg');x.style.setProperty('--y',(-v*5).toFixed(1)+'px');});}
function quadro(){
  if(!raiz||!atual)return;const f=F[atual.id],t=au.currentTime,n=f.e.length,k=Math.min(n-1,Math.floor(t*25));boca((+f.e[k]||0)/9);
  const o=raiz.querySelectorAll('.pl-onda i');if(o.length&&atual.onda){const p=t/f.d*o.length;o.forEach((x,z)=>x.classList.toggle('on',z<p));const s=$('.pl-som span');if(s)s.textContent=tempo(f.d-t);}
  raf=requestAnimationFrame(quadro);
}
const tempo=s=>{s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
function bt(){const b=$('.pl-som button');if(b){const p=atual&&!au.paused;b.innerHTML=p?IC.pausa:IC.play;b.setAttribute('aria-label',p?'Pausar':'Ouvir');}}
function para(){cancelAnimationFrame(raf);if(au)au.pause();if(atual&&raiz){boca(0);raiz.querySelectorAll('.pl-vivo').forEach(x=>x.classList.remove('pl-fala'));}atual=null;bt();}
function toca(f,aoFim){   // f:{id,quem,onda}
  para();if(!urls[f.id]||mudo){if(aoFim)aoFim();return;}
  atual=f;volta=aoFim||null;au.src=urls[f.id];au.currentTime=0;
  raiz.querySelectorAll(`[data-quem="${f.quem}"].pl-vivo`).forEach(x=>x.classList.add('pl-fala'));
  const p=au.play();if(p)p.then(()=>{bt();cancelAnimationFrame(raf);quadro();}).catch(()=>{if(atual===f)para();});
}
function monta(corpo,quem){raiz.className='pl-'+quem+'-on';raiz.innerHTML=`<div class="pl-dentro">${corpo}</div>`;raiz.scrollTop=0;
  $('.pl-fecha').onclick=fecha;const s=$('.pl-mudo');if(s)s.onclick=()=>{mudo=!mudo;s.innerHTML=mudo?IC.mudo:IC.som;s.setAttribute('aria-label',mudo?'Ligar a voz':'Desligar a voz');if(mudo)para();};}
const topo=(t,s)=>`<div class="pl-topo"><h2>${t}<small>${s}</small></h2><button type="button" class="pl-red pl-mudo" aria-label="${mudo?'Ligar':'Desligar'} a voz">${mudo?IC.mudo:IC.som}</button><button type="button" class="pl-red pl-fecha" aria-label="Fechar">${IC.x}</button></div>`;
const boneco=(q,cl,h)=>`<div class="${cl} pl-vivo ${h||''}" data-quem="${q}">${PL_FIG[q]}</div>`;
function entrada(){
  i=0;ac=0;monta(`${topo('Plantão da Confusão','teste, só na sua conta')}<div class="pl-entrada"><div class="pl-dupla"><div>${boneco('caramelo','')}${placa('caramelo')}</div><div>${boneco('susana','')}${placa('susana')}</div></div>
   <h1>Eles contam o caso. Você julga.</h1><p class="pl-dito">São ${D.questoes.length} itens de certo ou errado, com a voz deles.</p><button type="button" class="pl-bt pl-am pl-vai">Começar</button></div>`,'susana');
  const b=$('.pl-vai');b.onclick=()=>{b.textContent='Pular a apresentação';b.onclick=()=>{para();questao();};const f=D.abre;let k=0;const prox=()=>{if(!raiz)return;if(k>=f.length||!urls[f[k].id]||mudo){questao();return;}const x=f[k++];$('.pl-dito').textContent='“'+x.t+'”';toca(x,prox);};prox();};
}
function onda(id){const e=(F[id]||{}).e;if(!e)return'';const n=34;return Array.from({length:n},(_,k)=>{const a=e.slice(Math.floor(k*e.length/n),Math.floor((k+1)*e.length/n)+1);return `<i style="height:${15+Math.max(...a)*9}%"></i>`;}).join('');}
const somHTML=id=>F[id]?`<div class="pl-som"><button type="button" aria-label="Ouvir">${IC.play}</button><div class="pl-onda" aria-hidden="true">${onda(id)}</div><span>${tempo(F[id].d)}</span></div>`:'';
function ligaSom(f){const b=$('.pl-som button');if(b)b.onclick=()=>{if(atual&&atual.id===f.id){if(au.paused){au.play().then(()=>{bt();quadro();}).catch(()=>{});}else{au.pause();cancelAnimationFrame(raf);boca(0);bt();}}else{if(mudo){mudo=false;const s=$('.pl-mudo');s.innerHTML=IC.som;s.setAttribute('aria-label','Desligar a voz');}toca(f);}};}
function palco(q,cx,humor){const outro=q.quem==='susana'?'caramelo':'susana';
  monta(`${topo('Plantão da Confusão',`${i+1} de ${D.questoes.length} · ${esc(q.materia)}`)}<div class="pl-prog"><i style="width:${(i+(humor?1:0))/D.questoes.length*100}%"></i></div>
   <div class="pl-palco"><div class="pl-cena">${boneco(q.quem,'pl-frente',humor)}<div class="pl-tras">${boneco(outro,'',humor)}</div>${placa(q.quem)}</div><div class="pl-cx">${cx}</div></div>`,q.quem);}
function questao(){
  const q=D.questoes[i],f={id:q.id,quem:q.quem,onda:1};
  palco(q,`<p class="pl-caso">${esc(q.caso)}</p>${somHTML(q.id)}<p class="pl-item">${esc(q.item)}</p><div class="pl-bts"><button type="button" class="pl-bt pl-c">Certo</button><button type="button" class="pl-bt pl-e">Errado</button></div>`);
  ligaSom(f);$('.pl-c').onclick=()=>responde('C');$('.pl-e').onclick=()=>responde('E');toca(f);
}
function responde(r){
  const q=D.questoes[i],ok=r===q.g;if(ok)ac++;const f={id:q.id+(ok?'-a':'-e'),quem:q.quem,onda:1},ult=i===D.questoes.length-1;
  palco(q,`<p class="pl-res ${ok?'pl-sim':'pl-nao'}" role="status">${ok?'Você acertou':'Você errou'}</p><p class="pl-gab">O item está <b>${q.g==='C'?'certo':'errado'}</b>: “${esc(q.item)}”</p><p class="pl-dito">${esc(ok?q.acertou:q.errou)}</p>${somHTML(f.id)}
   <div class="pl-guarde"><b class="pl-t">Para guardar</b>${neg(q.guarde)}<small>${esc(q.fonte)}</small></div><button type="button" class="pl-bt pl-am pl-vai">${ult?'Ver o resultado':'Próxima'}</button>`,ok?'pl-feliz':'pl-bravo');
  ligaSom(f);$('.pl-vai').onclick=()=>{i++;ult?final():questao();};toca(f);
}
function final(){
  const n=D.questoes.length,bom=ac/n>=.8,x=bom?D.fim.bom:D.fim.ruim;
  monta(`${topo('Plantão da Confusão','resultado')}<div class="pl-entrada"><div class="pl-dupla"><div>${boneco('caramelo','',bom?'pl-feliz':'')}${placa('caramelo')}</div><div>${boneco('susana','',bom?'pl-feliz':'pl-bravo')}${placa('susana')}</div></div>
   <h1>${ac} de ${n}</h1><p>“${esc(x.t)}”</p><button type="button" class="pl-bt pl-am pl-vai">Fazer de novo</button></div>`,x.quem);
  $('.pl-vai').onclick=()=>{para();i=0;ac=0;questao();};toca(x);
}
function tecla(e){if(e.key==='Escape')fecha();}
function fecha(){para();removeEventListener('keydown',tecla);document.body.style.overflow='';if(raiz)raiz.remove();raiz=null;}
window.PlantaoAbrir=async function(v){
  if(raiz)return;V='?v='+encodeURIComponent(v||'');await prepara();
  raiz=document.createElement('div');raiz.id='pl';raiz.setAttribute('role','dialog');raiz.setAttribute('aria-modal','true');raiz.setAttribute('aria-label','Plantão da Confusão');document.body.appendChild(raiz);document.body.style.overflow='hidden';addEventListener('keydown',tecla);
  if(!au){au=new Audio();au.preload='auto';au.onended=()=>{const c=volta;volta=null;para();if(c)c();};}
  entrada();const b=$('.pl-vai');b.disabled=true;b.textContent='Chamando os dois…';
  const q=D.questoes;await baixa([...D.abre.map(x=>x.id),q[0].id,q[0].id+'-a',q[0].id+'-e']);
  if(raiz&&b.isConnected){b.disabled=false;b.textContent='Começar';}
  baixa([...q.flatMap(x=>[x.id,x.id+'-a',x.id+'-e']),D.fim.bom.id,D.fim.ruim.id]);
};
})();
