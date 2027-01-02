/* Meu dia, dentro da cidade 3D (v399): a mesma lista de "Para fazer hoje" e o mesmo cronograma da plataforma.
   O app põe este código junto na hora de abrir a cidade (e3MeuDia), fora do arquivo do jogo, e manda os dados por postMessage
   ({vdnDia:{...}}, feito em e3DiaDados). Nada é calculado aqui: horas, ordem e datas são só as do Roteiro, para nunca haver dois planos.
   Se algo aqui falhar, o jogo segue igual. */
(()=>{'use strict';
let A,X,D=null,chave='';
const $=s=>document.querySelector(s),esc=t=>X.ie(String(t||''));
const hoje=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const DS=['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'],dow=d=>new Date(d+'T12:00:00').getDay(),dm=d=>d.slice(8,10)+'/'+d.slice(5,7);
const hm=m=>m<60?m+' min':(m/60|0)+'h'+(m%60?String(m%60).padStart(2,'0'):'');
/* a mesma régua com que a plataforma marca o tema: 80% da aula ou 10 questões */
const extras=i=>Object.keys((A.S.qb||{})[i]||{}).length;
const bem=i=>{const t=A.T[i],e=A.est(t);return e.pronto||e.v>=e.n*.8||e.r+extras(i)>=Math.min(10,t.q.length||10)};
const temas=l=>(l||[]).filter(i=>A.T[i]&&A.T[i].c&&A.T[i].c.length);
/* questões de hoje no tema, repetidas também: é o que tira a revisão da fila */
const deHoje=l=>{const o=(A.S.dia||{})[hoje()]||{};return l.reduce((z,i)=>{const x=o[i]||[];return[z[0]+(+x[0]||0)+(+x[3]||0),z[1]+(+x[1]||0)+(+x[4]||0)]},[0,0])};
/* revisão de um assunto com várias aulas: a já estudada com menos questões hoje */
const rever=g=>{const j=g.filter(i=>A.est(A.T[i]).ini);return(j.length?j:g).slice().sort((a,b)=>deHoje([a])[0]-deHoje([b])[0])[0]};
const revisoes=k=>D&&D.rv?(D.rv[k]||[]).map(x=>({n:x[0],g:temas(x[1]),m:x[2],at:x[3],id:x[4],como:x[5],junto:x[6]})):[];
const revFeita=l=>{const[q,a]=deHoje(l);return q>=D.rq&&a*100>=D.rp*q};
const passos=()=>!D?[]:D.p.map(p=>{const g=temas(p.g),r=(p.r||[]).map(x=>({n:x[0],g:temas(x[1])}));
  return{...p,g,r,ok:!!p.ok||p.k==='tema'&&g.length>0&&!p.kn&&g.every(bem)||p.k==='rev'&&r.length>0&&r.length>=p.falta&&r.every(x=>x.g.length&&revFeita(x.g))}});
const prox=()=>passos().find(p=>!p.ok&&p.k!=='esc'&&p.k!=='cards')||null;
const abre=(i,aba)=>{X.qi();window.__vdnAbre(i);if(aba&&A.vaiAba)try{A.vaiAba(aba)}catch(e){}};
const painel=k=>{X.qi();X.nP[k]()};
const disc=p=>p.k==='fixo'&&p.f==='q'?A.T.find(t=>/COREN/i.test(p.t)?/^Estudo de caso/i.test(X.ze(t.t)):/^Reda[cç][aã]o/i.test(X.ze(t.t)))||A.T[/COREN/i.test(p.t)?511:510]:null;
/* [texto do botão, o que faz]; sem botão = é coisa que se faz na plataforma */
function acao(p){
  if(p.k==='tema'){if(!p.g.length)return null;const i=p.g.find(i=>!bem(i))??p.g[0],e=A.est(A.T[i]),q=p.kn||e.v>=e.n;return[q?'Questões':e.ini?'Continuar':'Abrir a aula',()=>abre(i,q?'q':'')]}
  if(p.k==='rev'){const x=p.r.find(x=>x.g.length&&!revFeita(x.g));return x?['Revisar',()=>abre(rever(x.g),'q')]:['Revisão da cidade',()=>painel('rev')]}
  if(p.k==='fraco')return['Treinar',()=>painel('treino')];
  if(p.k==='fixo'){const d=disc(p);if(d)return['Escrever',()=>abre(d.i)];if(p.f==='s')return['Abrir simulado',()=>painel('prova')];if(p.f==='w'||p.f==='r')return['Ver os erros',()=>painel('erro')]}
  return null}
function detalhe(p){
  if(p.k==='tema')return p.g.length?(p.kn?'Você marcou que já sabe: só questões':p.g.length>1?`${p.g.filter(bem).length} de ${p.g.length} aulas`:(e=>e.v<e.n?`Aula: ${e.v} de ${e.n} cartões. Depois, questões`:`Questões: ${Math.min(10,e.r+extras(p.g[0]))} de ${Math.min(10,A.T[p.g[0]].q.length)}`)(A.est(A.T[p.g[0]]))):'Este tema não tem aula na cidade: faça pelo Painel';
  if(p.k==='rev')return`${D.rq} questões com ${D.rp}% de acerto tiram o assunto da fila`;
  if(p.k==='esc')return'Uma frase, à mão. Fica no Painel da plataforma';
  if(p.k==='cards')return'Ficam no Painel da plataforma';
  if(p.k==='fraco')return'Questões do que você mais erra';
  return p.d||''}
function telaHoje(e){
  const L=passos(),f=L.filter(p=>p.ok).length,px=L.find(p=>!p.ok);
  const fal=D.pv.map(x=>{const n=Math.round((new Date(x[0]+'T12:00:00')-new Date(hoje()+'T12:00:00'))/864e5);return n<0?'':n?`${n===1?'Falta <b>1 dia</b>':`Faltam <b>${n} dias</b>`} para a prova ${esc(x[1])} (${dm(x[0])})`:`<b>Hoje é a prova ${esc(x[1])}</b>`}).filter(Boolean).join(' · ');
  e.innerHTML=(fal?`<p class="vd-f">${fal}</p>`:'')+(L.length?`<p class="meta">${DS[dow(hoje())]}, ${dm(hoje())}${D.min?` · ${hm(D.min)} de estudo`:''} · ${f} de ${L.length} passos feitos</p><div class="as-b"><i style="width:${f/L.length*100}%"></i></div>`+
   L.map((p,n)=>{const a=p.ok?null:acao(p);return`<div class="vd-p${p.ok?' f':p===px?' a':''}"><i>${p.ok?'✓':n+1}</i><span>${p.m?`<em>${esc(p.m)}</em>`:''}<b>${esc(p.t)}</b><small>${p.ok?'Feito':esc(detalhe(p))+(p.min?` · ${p.min} min`:'')}</small>${!p.ok&&p.r.length?p.r.map((x,j)=>{const z=deHoje(x.g);return x.g.length?`<button class="vd-r${revFeita(x.g)?' f':''}" data-r="${n}.${j}">${revFeita(x.g)?'✓ ':''}${esc(x.n)}<u>${z[0]?`${z[0]} de ${D.rq} hoje, ${Math.round(z[1]/z[0]*100)}%`:'fazer questões'}</u></button>`:`<span class="vd-r so">${esc(x.n)}<u>pelo Painel</u></span>`}).join(''):''}${p.k==='rev'&&revisoes('o').length+revisoes('l').length>p.r.length?`<button class="vd-tr" data-tr>Ver as ${revisoes('o').length+revisoes('l').length} revisões do dia</button>`:''}</span>${a&&!(p.k==='rev'&&p.r.length)?`<button class="bt ${p===px?'o':'c'}" data-v="${n}">${a[0]}</button>`:''}</div>`}).join('')+(px?'':'<p><b>Dia completo!</b> O que você viu hoje volta na revisão, na hora certa.</p>')
   :D.folga?'<p><b>Hoje é a sua folga.</b> Descansar também faz parte. Se quiser passear pela cidade assim mesmo, fique à vontade.</p>':'<p>Nada planejado para hoje.</p>')+
   '<p class="meta">É o mesmo cronograma da plataforma. O que você estuda aqui é marcado lá sozinho. Para mudar as horas ou a ordem: Roteiro, aba Cronograma.</p>';
  e.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>acao(L[+b.dataset.v])[1]());
  e.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{const[n,j]=b.dataset.r.split('.');abre(rever(L[+n].r[+j].g),'q')});
  const tr=e.querySelector('[data-tr]');if(tr)tr.onclick=()=>vaiPara(revisoes('o').length?'o':'r')}
let vaiPara=()=>{},volta='';
/* as duas filas do dia, iguais às do Painel: 'o' = do Roteiro (1, 7 e 30 dias), 'l' = gerais. Aula para reler, questões para dar baixa */
function telaRev(e,k){
  const L=revisoes(k),v=D.rv||{f:0,mais:0},rot=k==='o',f=rot?v.fo:v.f;
  e.innerHTML=(L.length?`<p class="meta">${L.length} ${L.length===1?'revisão':'revisões'} para hoje${f?` · ${f} ${f===1?'feita':'feitas'}`:''}. ${D.rq} questões com ${D.rp}% de acerto dão baixa sozinhas, aqui e na plataforma.${rot?' Se você só releu, toque em Feita.':''}</p>`+
    L.map((x,n)=>{const z=deHoje(x.g),ok=x.g.length&&revFeita(x.g);return`<div class="vd-p vd-rv${ok?' f':''}"><i>${ok?'✓':n+1}</i><span><em>${esc(x.m)}</em><b>${esc(x.n)}</b><small>${[x.como?esc(x.como):'',x.at>0?`atrasada há ${x.at} ${x.at===1?'dia':'dias'}`:'',!x.g.length?'sem aula na cidade: revise pelo Painel':z[0]?`${z[0]} de ${D.rq} questões hoje, ${Math.round(z[1]/z[0]*100)}%`:''].filter(Boolean).join(' · ')}${x.junto?`<br>${esc(x.junto)}`:''}</small></span>${ok?'':`<div class="vd-bs">${rot?`<button class="bt c" data-f="${n}">Feita</button>`:''}${x.g.length?`<button class="bt c" data-l="${n}">Aula</button><button class="bt o" data-q="${n}">Questões</button>`:''}</div>`}</div>`}).join('')
    :`<p><b>${rot?'Nenhuma revisão do Roteiro para hoje.':'Nenhuma revisão geral na vez hoje.'}</b>${f?` Você já fez ${f}.`:''}</p>${rot?'<p class="meta">Elas chegam 1, 7 e 30 dias depois que você estuda o tema.</p>':''}`)+(!rot&&v.mais?`<p class="meta">Mais ${v.mais} esperando a vez. Elas entram nos próximos dias, sem sumir.</p>`:'');
  e.querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>abre(rever(L[+b.dataset.l].g)));
  e.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>abre(rever(L[+b.dataset.q].g),'q'));
  e.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{b.disabled=true;b.textContent='Salvando';volta=k;parent.postMessage({vdn3d:'revRot',id:L[+b.dataset.f].id},'*')})}
const revDia=(l,um,mais)=>(l||[]).length?`<details class="vd-rd"><summary>${l.length} ${l.length===1?'revisão '+um:'revisões '+mais}</summary>${l.map(x=>{const g=temas(x[1]),h=`<em>${esc(x[2])}</em>${esc(x[0])}`;return g.length?`<button class="vd-t" data-a="${rever(g)}">${h}</button>`:`<span class="vd-t">${h}</span>`}).join('')}</details>`:'';
function telaSemanas(e){
  const W=[];D.s.forEach(o=>{const t=new Date(o.d+'T12:00:00');t.setDate(t.getDate()-(t.getDay()+6)%7);const s=t.toDateString(),u=W[W.length-1];u&&u.s===s?u.D.push(o):W.push({s,D:[o]})});
  e.innerHTML=(D.nota?`<p>${esc(D.nota)}</p>`:'')+(W.length?W.map((w,n)=>{const c=w.D.reduce((a,o)=>a+o.l.filter(x=>x[3]==='c').length,0),rv=w.D.reduce((a,o)=>a+(o.r||[]).length+(o.o||[]).length,0);
   return`<details class="vd-s"${n<1?' open':''}><summary><b>${dm(w.D[0].d)} a ${dm(w.D[w.D.length-1].d)}</b><small>${[c?c+(c===1?' tema':' temas'):'',rv?rv+(rv===1?' revisão':' revisões'):''].filter(Boolean).join(' · ')||'revisão e treino'}</small></summary>${w.D.map(o=>`<div class="vd-d"><b>${DS[dow(o.d)].slice(0,3)}<small>${dm(o.d)}</small></b><div>${o.l.map(x=>{const g=temas(x[2]),h=`<em>${esc(x[1])}</em>${esc(x[0])}`;return g.length?`<button class="vd-t" data-a="${g.find(i=>!bem(i))??g[0]}">${g.every(bem)?'✓ ':''}${h}</button>`:`<span class="vd-t">${h}</span>`}).join('')||`<span class="meta">${o.f?'Folga':'Revisão e treino'}</span>`}${revDia(o.o,'do Roteiro','do Roteiro')}${revDia(o.r,'geral','gerais')}</div></div>`).join('')}</details>`}).join(''):'<p>O plano terminou.</p>');
  e.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>abre(+b.dataset.a))}
function dia(){const av=$('#aviso');if(av)av.classList.remove('on');
  A.modal('Meu dia',e=>{if(!D){e.innerHTML='<p>O seu cronograma ainda está chegando da plataforma. Feche e abra de novo em alguns segundos.</p>';return}
    const vai=k=>{e.innerHTML=`<div class="vd-ab" role="tablist">${[['h','Hoje'],['o',`Revisões do Roteiro${revisoes('o').length?' ('+revisoes('o').length+')':''}`],['r',`Revisões gerais${revisoes('l').length?' ('+revisoes('l').length+')':''}`],['s','Próximas semanas']].map(([a,n])=>`<button role="tab" aria-selected="${a===k}" data-ab="${a}">${n}</button>`).join('')}</div><div></div>`;
      e.querySelectorAll('[data-ab]').forEach(b=>b.onclick=()=>vai(b.dataset.ab));if(k==='o'||k==='r')telaRev(e.lastElementChild,k==='o'?'o':'l');else(k==='h'?telaHoje:telaSemanas)(e.lastElementChild);e.scrollTop=0};vaiPara=vai;vai('h')},820)}
/* quadro do canto: o próximo passo do dia no lugar do plantão (que continua com a madrinha) */
function quadro(){const m=$('#vdn-miss');if(!m||!m.firstChild||!D)return;const L=passos(),f=L.filter(p=>p.ok).length,p=prox();
  const k=JSON.stringify([f,L.length,p&&p.t,D.folga]);let q=m.querySelector('.vd-q');if(q&&k===chave)return;chave=k;
  if(!q){q=document.createElement('div');q.className='vd-q';for(const x of[...m.children]){if(/^Missões/.test(x.textContent))break;x.style.display='none'}m.prepend(q)}
  const t=p?p.t:'';q.innerHTML=(L.length?`<div class="vm-t">Para fazer hoje <b>${f}</b> de ${L.length}</div><div class="vm-s">${p?esc(t.length>46?t.slice(0,44).trim()+'…':t):f===L.length?'Dia completo!':'O resto é no Painel'}</div>`:`<div class="vm-t">Hoje é <b>${D.folga?'folga':'dia livre'}</b></div>`)+`<button class="bt ${p?'o':'c'}">Ver o meu dia</button>`;
  q.querySelector('button').onclick=dia}
const css=`#menu [data-p=dia]{background:var(--ouro,#e3b341);color:#12342c;border-radius:12px}#menu [data-p=dia] svg{stroke:#12342c}#menu [data-p=busca]{background:none;color:#fff}#menu [data-p=busca] svg{stroke:#e8cd86}
.vd-ab{display:flex;gap:6px;margin:0 0 12px}.vd-ab button{flex:1;min-height:44px;border-radius:12px;border:2px solid #0b4a3e;color:#0b4a3e;background:none;font:700 1.02em var(--T)}.vd-ab [aria-selected=true]{background:#0b4a3e;color:#fff}
.vd-f{margin:0 0 6px}.vd-p{display:flex;gap:12px;align-items:center;padding:11px 12px;margin:8px 0;background:#fff;border:1px solid #dccfa9;border-radius:13px;color:#1c2b3a}.vd-p.a{border:2px solid #c99a2e;background:#fff3cf}.vd-p.f{opacity:.72;background:none}
.vd-p>i{flex:none;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:#0b4a3e;color:#fff;font:700 15px/1 var(--T)}.vd-p.f>i{background:#1f7a55}.vd-p>span{flex:1;min-width:0}.vd-p b{display:block;line-height:1.25}.vd-p small{display:block;margin-top:3px;color:#5b5340}.vd-p>.bt{flex:none}
.vd-p em,.vd-t em{display:block;font:700 .8em/1.3 var(--T);color:#1f6fb0}
.vd-r{display:flex;justify-content:space-between;align-items:center;gap:10px;width:100%;box-sizing:border-box;text-align:left;min-height:44px;margin-top:6px;padding:7px 12px;border:1.5px solid #0b4a3e;border-radius:10px;background:#fff;color:#1c2b3a;font:600 .95em/1.25 var(--T)}.vd-r u{flex:none;max-width:45%;text-align:right;text-decoration:none;color:#0b4a3e;font-weight:500}.vd-r.so{border-color:#dccfa9}.vd-r.f{opacity:.7}
.vd-tr{display:block;width:100%;min-height:44px;margin-top:6px;border:0;background:none;color:#0b4a3e;font:700 .95em var(--T);text-decoration:underline;cursor:pointer}.vd-bs{display:flex;gap:6px;flex:none}.vd-s .vd-rd summary{cursor:pointer;justify-content:flex-start;gap:0;min-height:40px;display:flex;align-items:center;color:#0b4a3e;font-weight:700;list-style:none}.vd-rd summary::-webkit-details-marker{display:none}.vd-rd summary:before{content:"▸";margin-right:6px}.vd-rd[open] summary:before{content:"▾"}
.vd-s{border:1px solid #dccfa9;border-radius:13px;background:#fff;margin:8px 0;padding:0 14px;color:#1c2b3a}.vd-s summary{cursor:pointer;min-height:46px;display:flex;align-items:center;justify-content:space-between;gap:10px;list-style:none}.vd-s summary::-webkit-details-marker{display:none}.vd-s small{color:#5b5340}.vd-s summary b:before{content:"▸ ";color:#0b4a3e}.vd-s[open] summary b:before{content:"▾ "}
.vd-d{display:flex;gap:12px;padding:9px 0;border-top:1px solid #eee3c6}.vd-d>b{flex:none;width:44px}.vd-d>b small{display:block;font-weight:500}.vd-d>div{flex:1;min-width:0}
.vd-t{display:block;box-sizing:border-box;width:100%;text-align:left;background:none;color:inherit;font:inherit;line-height:1.3;border-left:5px solid #dccfa9;padding:7px 0 7px 10px;margin:0 0 4px;min-height:44px}button.vd-t{border-left-color:#1f7a55}
@media(min-width:821px) and (max-width:1100px){#menu{gap:2px}#menu button{min-width:54px;padding:9px 7px}}
@media(max-width:820px){#menu [data-p=dia]{display:none}}
@media(max-width:600px){.vd-ab{flex-wrap:wrap}.vd-ab button{flex:1 0 45%}.vd-bs{flex-wrap:wrap}.vd-p{flex-wrap:wrap}.vd-p>.bt,.vd-bs{margin-left:42px}.vd-p>span{flex-basis:70%}}
@media(min-width:821px) and (max-width:1200px){#onde{max-width:272px;box-sizing:border-box}#onde b,#onde small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#onde small{display:block}}`;
window.addEventListener('message',e=>{if(e.source===parent&&e.data&&e.data.vdnDia&&Array.isArray(e.data.vdnDia.p)){D=e.data.vdnDia;chave='';if(volta){volta='';try{if($('.vd-ab'))vaiPara('o')}catch(x){}}if(A)try{quadro()}catch(x){console.warn('meu dia',x)}}});
function liga(){X=A.X;if(X.nP.dia)return;   // a cidade que já traz o próprio cronograma fica com ele
  document.head.append(Object.assign(document.createElement('style'),{textContent:css}));X.nP.dia=dia;
  // o jogo desenha o menu de novo (ao entrar e ao mudar de tela): o botão volta junto
  const m=$('#menu'),b=document.createElement('button');b.dataset.p='dia';
  b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="#e8cd86" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 5h14v15H5zM5 10h14M9 3v4M15 3v4M9 15l2 2 4-4"></path></svg>Meu dia';const menu=()=>{if(m&&!m.querySelector('[data-p=dia]')){b.onclick=dia;m.prepend(b)}};menu();if(m)new MutationObserver(menu).observe(m,{childList:true});
  /* "Próxima aula" e "Próximo tema" seguem o dia enquanto houver tema dele por fazer */
  const s0=window.__vdnSegue,p0=window.__vdnProx,fila=()=>passos().filter(p=>p.k==='tema'&&!p.ok&&!p.kn).flatMap(p=>p.g).filter(i=>!bem(i));
  if(s0)window.__vdnSegue=()=>{const i=fila()[0];i!==undefined?abre(i):s0()};
  if(p0)window.__vdnProx=t=>{const i=D&&D.p.some(p=>(p.g||[]).includes(t.i))?fila().find(i=>i!==t.i):undefined;return i!==undefined?A.T[i]:p0(t)};
  const q=()=>{try{quadro()}catch(e){console.warn('meu dia',e)}},o=$('#vdn-miss');if(o)new MutationObserver(()=>{if(!o.querySelector('.vd-q'))q()}).observe(o,{childList:true});
  setInterval(()=>{if(A.modo==='mundo')q()},1500);q()}
let v=0;const iv=setInterval(()=>{A=window.__app;if(A&&A.T&&A.T.length&&A.S&&A.X&&A.X.nP){clearInterval(iv);try{liga()}catch(e){console.warn('meu dia',e)}}else if(++v>600)clearInterval(iv)},200);
window.__vdnMeuDia={get dados(){return D},passos,acao};
})();
