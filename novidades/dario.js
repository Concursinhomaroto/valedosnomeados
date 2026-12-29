/* Seu Dário Oficial: o personagem que traz as mudanças de lei, vacina e protocolo para dentro da cidade 3D.
   Fica FORA do arquivo do jogo de propósito: quem abre o jogo (cidade.html na loja, módulo e3 no app) põe este código e o
   novidades.json junto, na hora de abrir. Assim uma novidade chega a todo mundo sem trocar nem baixar a cidade de novo.
   Como pôr uma novidade: novidades/LEIA-ME.md. Se algo aqui falhar, o jogo segue normal: nada fora deste arquivo depende dele. */
(()=>{
const D=window.__vdnNovidades;if(!D||!D.itens)return;
const ROSTO=4,NOME='Seu Dário Oficial',COR='#3a4bd6',LUGARES=[[7,27.4],[-7,27.4],[7.6,30],[-7.6,30],[0,25]];
let A,X,ga,L=[],npc=null,vendo=0;
const S=()=>{const s=A.S.dario=A.S.dario||{};s.v=s.v||{};s.r=s.r||{};return s},falta=()=>L.filter(n=>!S().v[n.id]).length;
const conta=n=>n===1?'1 novidade':n+' novidades';
const cena=()=>document.querySelector('#vdn-cena'),corpo=()=>cena().querySelector('.vc-c'),pe=()=>cena().querySelector('.vc-b');
const sai=()=>{const b=cena().querySelector('[data-x]');if(b)b.click()};

/* ---- conteúdo: corrige o que ficou velho na aula e avisa nas questões ---- */
function corrige(){(D.corrige||[]).forEach(([c,de,para,onde])=>{
  // o quarto campo, quando existe, limita às cidades da lista
  if(onde&&!onde.includes(D.cidade))return;const k=c.split('.'),u=k.pop(),o=k.reduce((o,x)=>o&&o[x],A.T);
  // só troca se o texto de agora for exatamente o antigo: cidade já corrigida, ou outra edição, fica como está
  if(o&&(de===null?o[u]===undefined:o[u]===de))o[u]=para})}
/* cartões de cada tema em que o aviso aparece; se a aula inteira é a norma, basta no primeiro */
function acha(n){const rx=new RegExp(n.busca);n.c={};n.temas=n.temas.filter(i=>A.T[i]&&A.T[i].c&&A.T[i].c.length);
  n.temas.forEach(i=>{const t=A.T[i],c=t.c.map((x,k)=>rx.test(JSON.stringify(x))?k:-1).filter(k=>k>=0);n.c[i]=c.length>t.c.length/2?[c[0]]:c;
    if(!n.soAula)(t.q||[]).forEach(q=>{if(rx.test(q.s+(q.a||[]).join(' ')+(q.e||'')))q.e=(q.e||'').trim()+`\n\n📰 **Saiu no Dário** (${n.desde}): ${n.curto}`})});
  n.aula=n.temas.find(i=>n.c[i].length)}
function naAula(){const f=window.__vdnLicao;window.__vdnLicao=(c,t,k)=>{if(f)f(c,t,k);try{L.filter(n=>n.c[t.i]&&n.c[t.i].includes(k)).forEach(n=>{
    const d=document.createElement('div');d.className='dario-av';d.innerHTML=`<b>📰 Saiu no Dário, tá valendo!</b><span>${X.Ve(n.curto[0].toUpperCase()+n.curto.slice(1))}</span><small>${X.ie(n.norma)}. Vale desde ${n.desde}.</small>`;c.prepend(d)})}catch(e){console.warn('dario aula',e)}}}

/* ---- conversa ---- */
const pessoa={n:NOME,u:COR,hom:1,tipo:'visita',calca:'#2d3340',get p(){return falta()?conta(falta())+' para ler':'Traz o que mudou'},
  // o jogo abre a conversa comum lendo esta fala; na volta, a conversa dele entra no lugar
  get dica(){queueMicrotask(()=>vendo?ver(vendo):lista());return'Saiu no Dário, tá valendo!'},get ft(){return{k:'_dario',i:ROSTO,a:A.W.andar}}};
function abre(id){vendo=id||0;window.__vdnDebug.irFalar({p:pessoa,id:'_dario',main:false,d:0,x:A.P.x,z:A.P.z+1.2})}
const bota=(html,bts)=>{corpo().innerHTML=html;pe().replaceChildren(...bts.map(([t,f,o])=>{const b=document.createElement('button');b.className='bt '+(o?'o':'c');b.textContent=t;b.onclick=f;return b}));corpo().scrollTop=0};
function lista(){vendo=0;const s=S(),f=falta();
  bota(`<p class="vc-fala">“${f?'Saiu no Dário, tá valendo! Material velho custa ponto, então vem cá que eu te conto o que mudou.':'Você está em dia comigo. Quando sair coisa nova, eu apareço com o jornal na mão.'}”</p><p class="meta">${f?conta(f)+' para ler':'Tudo lido'} · ${L.length} no jornal. Toque em uma para ver como era, como ficou e treinar.</p>`+
    L.map(n=>`<button class="lg-b dario-l" data-n="${n.id}"><i>${s.v[n.id]?(s.r[n.id]===0?'↻':'✓'):'!'}</i><span>${X.ie(n.titulo)}<small>Desde ${n.desde} · ${X.ie(n.norma)}</small></span></button>`).join(''),
    [...(f?[['Ler a próxima',()=>ver(L.find(n=>!s.v[n.id]).id),1]]:[]),['Até logo',sai,!f]]);
  corpo().querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>ver(b.dataset.n))}
function ver(id){vendo=0;const n=L.find(n=>n.id===id),s=S();if(!n)return lista();const nova=!s.v[id];if(nova){s.v[id]=1;X.ap(5)}X.Ho();placa();{const m=cena().querySelector('header small');if(m)m.textContent=pessoa.p}
  const prox=L.find(n=>!s.v[n.id]);
  bota(`<h2>${X.ie(n.titulo)}</h2><div class="dario-q"><b>${X.ie(n.rotulos?n.rotulos[0]:'Era')}</b><span>${X.Ve(n.era)}</span><b>${X.ie(n.rotulos?n.rotulos[1]:'Ficou')}</b><span>${X.Ve(n.ficou)}</span></div>${n.mais?`<p>${X.Ve(n.mais)}</p>`:''}<p class="meta">${X.ie(n.norma)}. Vale desde ${n.desde}.</p><h3>Treino: certo ou errado?</h3><p class="enun">${X.Ve(n.treino.q)}</p><div class="dario-r"><button class="bt c" data-r="C">Certo</button><button class="bt c" data-r="E">Errado</button></div>`,
    [...(prox?[['Próxima',()=>ver(prox.id),1]]:[]),...(n.aula!==undefined?[['Ver na aula',()=>{sai();A.aula(A.T[n.aula]);A.cartao(n.c[n.aula][0])}]]:[]),['Voltar',lista]]);
  corpo().querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{const ok=b.dataset.r===n.treino.g,d=document.createElement('div');
    // a primeira resposta conta como questão do tema, igual a qualquer outra do jogo
    if(s.r[id]===undefined&&n.aula!==undefined&&window.__vdnDia)window.__vdnDia(n.aula,1,ok);
    if(s.r[id]===undefined&&ok)X.ap(10);if(s.r[id]!==1)s.r[id]=ok?1:0;X.Ho();
    d.innerHTML=`<div class="res ${ok?'ok':'ko'}">${ok?'Isso!':'Ainda não.'} Gabarito: ${n.treino.g==='C'?'Certo':'Errado'}</div><p>${X.Ve(n.treino.e)}</p>`;corpo().querySelector('.dario-r').replaceWith(d);d.scrollIntoView({block:'nearest'})})}

/* ---- o boneco na praça ---- */
const eq=()=>window.__vdnDebug.eq(),noMundo=()=>npc&&eq().includes(npc);
const PELES=()=>X.Ne.PELES,CABS=()=>X.Ne.CAB;
function placa(){if(!npc)return;const f=!falta(),k=npc.id+':'+NOME;if(f)A.S.equipe[k]=1;else delete A.S.equipe[k];
  npc.tag.innerHTML=`<i>${f?'✓':'!'}</i><b>${NOME}</b><small>${X.ie(pessoa.p)}</small>`;npc.tag.classList.toggle('feito',f);npc.ring.material.color.set(f?'#59d38f':'#ffd873')}
function poe(){
  // o jogo refaz as pessoas a cada troca de andar; ele só fica na praça, como a madrinha e a Profa. Socorro
  if(!A.W.povo||A.W.andar<0||noMundo()||!eq().length||!eq()[0].g.parent)return;
  const livre=([x,z])=>A.W.livre(x,z,.55)&&!eq().some(n=>Math.hypot(n.x-x,n.z-z)<2)&&Math.hypot(A.P.x-x,A.P.z-z)>1;
  const p=LUGARES.find(livre);if(!p)return;const[x,z]=p,i=ROSTO;
  const g=X._c({npc:1,perto:1,pele:PELES()[(i*3+1)%PELES().length],cab:CABS()[(i*5)%CABS().length],fem:false,cabelo:'curto',tipo:'visita',calca:pessoa.calca,uni:COR});
  const chao=(o,m,y)=>{o.rotateX(-Math.PI/2);const r=new ga.Mesh(o,m);r.position.y=y;return r};
  g.add(chao(new ga.CircleGeometry(.34,20),new ga.MeshBasicMaterial({color:'#0b1020',transparent:true,opacity:.26,depthWrite:false}),.02));g.position.set(x,0,z);eq()[0].g.parent.add(g);
  const ring=chao(new ga.RingGeometry(.62,.76,36),new ga.MeshBasicMaterial({color:'#ffd873',transparent:true,opacity:.85,depthWrite:false,toneMapped:false}),.045);ring.position.x=x;ring.position.z=z;A.W.cena.add(ring);
  npc={p:pessoa,main:false,sala:{cx:x,s:1},sec:null,id:'_dario',k:0,g,x,z,ring,tag:document.createElement('button'),ph:2};
  npc.tag.className='vtag main';npc.tag.style.setProperty('--c',COR);npc.tag.onclick=()=>window.__vdnDebug.irFalar(npc);document.querySelector('#vdn-tags').append(npc.tag);eq().push(npc);placa()}
/* no cartão de missões, um botão enquanto houver novidade sem ler: vale em qualquer andar */
function botao(){const m=document.querySelector('#vdn-miss');if(!m||!m.firstChild)return;let b=m.querySelector('.dario-b');const f=falta();
  if(!f){if(b)b.remove();return}
  if(!b){b=document.createElement('button');b.className='bt c dario-b';b.onclick=()=>abre();m.append(b)}
  const t='📰 Seu Dário: '+conta(f);if(b.textContent!==t)b.textContent=t}

const css=`.dario-av{background:#ffe6ae;color:#22190a;border-left:6px solid ${COR};border-radius:12px;padding:10px 14px;margin:0 0 14px;display:grid;gap:3px}.dario-av small{opacity:.8}
/* o jogo quebra palavra em qualquer letra nas tabelas; na primeira coluna isso deixava "Que/m" */
td:first-child{overflow-wrap:break-word!important;word-break:normal!important}
.dario-q{display:grid;grid-template-columns:auto 1fr;gap:8px 14px;background:#fff;color:#22302b;border:1px solid #ddd3bd;border-radius:12px;padding:12px 14px;margin:10px 0;line-height:1.4}.dario-q b{color:${COR}}.dario-q span b{color:inherit}
.dario-l{display:flex;gap:10px;align-items:baseline}.dario-l i{font-style:normal;font-weight:700;color:${COR};width:1em;flex:none}.dario-r{display:flex;gap:10px;margin:10px 0}.dario-r .bt{min-height:44px;flex:1}.dario-b{display:block;margin-top:8px}`;
function liga(){X=A.X;ga=X.ga;A.S.equipe=A.S.equipe||{};
  corrige();
  L=D.itens.filter(n=>!n.cidades||n.cidades.includes(D.cidade)).map(n=>({...n,temas:n.temas||[]}));if(!L.length)return;
  L.forEach(acha);naAula();
  document.head.append(Object.assign(document.createElement('style'),{textContent:css}));
  setInterval(()=>{if(A.modo!=='mundo')return;try{poe();botao()}catch(e){console.warn('dario',e)}},700);
  window.__vdnDario={abre,lista:()=>L,falta}}
let v=0;const iv=setInterval(()=>{A=window.__app;if(A&&A.T&&A.T.length&&A.S&&window.__vdnDebug){clearInterval(iv);try{liga()}catch(e){console.warn('dario',e)}}else if(++v>600)clearInterval(iv)},200);
})();

/* ==================== A cidade no celular ====================
   Mora aqui, e não no jogo, pelo mesmo motivo do Dário: publicou no site, as três cidades recebem sem trocar arquivo.
   Só age em tela de celular (até 600 px de largura, ou deitada com até 480 de altura): iPad e computador ficam como estão.
   Na aula, o fluxograma dividia a tela com o texto e nenhum dos dois cabia. Agora o texto usa a tela toda, e o fluxograma
   (com a figura do corpo) abre em tela cheia num botão, passando os cartões por ele mesmo. */
(()=>{
const mq=matchMedia('(max-width:600px),(max-height:480px) and (pointer:coarse)'),q=s=>document.querySelector(s);
const BARRA=52,PE=66,TROCA={'Pense antes':'Pense','Mais sobre o tema':'Mais'};
const css=`
.cel #aula{width:100%;top:0;border:0;padding-top:env(safe-area-inset-top)}
.cel #aula header{padding:8px 12px 0}.cel #aula header .x{min-width:44px;min-height:44px}
.cel .abas{gap:2px;margin-top:4px;scrollbar-width:none}.cel .abas button{padding:10px 9px;flex:1 0 auto}
.cel #corpo{padding:14px 14px 22px}.cel #corpo table tr:first-child>*{font-size:.84em!important;padding-left:3px!important;padding-right:3px!important;word-break:normal!important;overflow-wrap:break-word!important}.cel #corpo .li{padding:9px 8px}
.cel #pe{padding:9px 10px calc(9px + env(safe-area-inset-bottom));gap:7px}.cel #pe .bt{padding:9px 12px;min-height:46px;line-height:1.1}
.cel #pe .m{white-space:nowrap;flex:1 0 auto}.cel #pe [data-toca]{flex:0 1 auto;min-width:0}
#cel-fx{display:none}.cel #cel-fx{display:flex;align-items:center;justify-content:center;gap:9px;width:100%;min-height:46px;margin:0 0 14px;border-radius:12px;border:2px solid #0f5c4a;background:#fff;color:#0f5c4a;font:600 1em var(--T)}
#cel-fx svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:2;stroke-linejoin:round;stroke-linecap:round}
#cel-topo{display:none}.cel.cel-fig #cel-topo{position:fixed;left:0;right:0;top:0;height:${BARRA}px;z-index:21;display:flex;align-items:center;gap:10px;padding:0 8px 0 14px;background:#0c4a3e;color:#fff;font:600 1.05em var(--T)}
#cel-topo b{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#cel-topo button{min-height:40px;padding:0 15px;border-radius:10px;background:#f2cf78;color:#22190a;font:700 1em var(--T);white-space:nowrap}
.cel.cel-fig #aula{top:auto}.cel.cel-fig #aula header,.cel.cel-fig #corpo{display:none}
.cel #vdnFx{top:${BARRA}px}.cel .fx-p h2{display:none}
.cel .fx-n .k{font-size:29px}.cel .fx-n .s{font-size:23px;line-height:1.2}.cel .fx-n .s:first-child{font-size:24px}.cel .fx-n.nome .k{font-size:25px}.cel .fx-n .k.cp{font-size:23px}
.cel .fx-b{left:0;bottom:0;padding:7px 10px;background:#eef2f1;border-top:1px solid #d3dcd8;width:100%;box-sizing:border-box;justify-content:center}
.cel #vdnVer.on{top:auto;bottom:calc(${PE+12}px + env(safe-area-inset-bottom));flex-wrap:wrap}.cel #vdnVer>b{flex:1 0 100%}
.cel #menu{left:8px;right:8px;transform:none;max-width:none;overflow-x:auto;scrollbar-width:none;justify-content:flex-start}
.cel #menu button,.cel #menu [data-p=dia]{display:flex;flex:1 0 41px;min-width:41px;padding:7px 1px;font-size:10.5px;letter-spacing:-.01em;position:relative}.cel #menu .n{right:0;top:3px;margin:0;font-size:10px}
.cel #vdn-miss{top:184px;max-width:150px}.cel #vdn-miss .bt{width:100%;padding:9px 6px}
.cel #vdn-cena,.cel #vdn-cena.larga{max-height:76vh}
.cel #capa{background:linear-gradient(0deg,rgba(8,66,56,.97) 46%,rgba(8,66,56,.8) 72%,transparent 96%)}.cel #capa p{font-size:1.02em;margin:10px 0 16px}.cel #capa .bt{padding:13px 20px;font-size:1.06em}
@media(max-width:370px){.cel #onde{font-size:.86em}.cel .abas button{padding:10px 6px;font-size:.86em}.cel #menu button,.cel #menu [data-p=dia]{min-width:37px;flex-basis:37px;font-size:9.5px}.cel #pe{gap:5px;padding-left:8px;padding-right:8px}.cel #vdn-miss .vm-s{display:none}}
@media(max-height:480px){.cel #aula header .set{display:none}.cel #aula h1{font-size:1em}.cel .abas{margin-top:0}.cel .abas button{padding:7px 12px;flex:0 0 auto}.cel #aula header{padding-top:8px}
.cel #menu{left:auto;right:10px;max-width:62vw}.cel #onde{top:10px}.cel #placar{top:auto;bottom:10px;right:170px}.cel #prox{top:72px}.cel #vdn-miss{top:72px}.cel #vdn-mudo{top:118px}.cel #joy{bottom:14px}.cel #mini{width:130px}
.cel #vdn-cena,.cel #vdn-cena.larga{max-height:88vh}.cel #aula .l1{align-items:center}.cel .fx-b{position:fixed;left:auto;right:12px;bottom:${PE+12}px;width:auto;flex-direction:column;padding:0;background:none;border:0}.cel #vdnVer>b{flex:1 1 auto}.cel #capa{background:linear-gradient(0deg,rgba(8,66,56,.97) 60%,rgba(8,66,56,.7))}.cel #capa p{display:none}}`;
let A,raiz,fig=false;const cel=()=>raiz.classList.contains('cel');
// o jogo calcula o espaço da cena e do fluxograma por aqui; no celular ele ganha a tela menos a barra de cima e a de baixo
function vista(){if(cel())A.A.vista={w:innerWidth,h:innerHeight,dir:0,baixo:BARRA+PE}}
function figura(v){v=!!v&&cel();if(v===fig)return;fig=v;raiz.classList.toggle('cel-fig',v);
  if(v){q('#cel-topo b').textContent=A.L?A.L.t.t:'';vista();if(window.__vdnFx)window.__vdnFx.mostra(true)}else{const c=q('#corpo');if(c)c.scrollTop=0}}
function abas(){const a=q('#aula .abas');if(!a||!cel())return;
  a.querySelectorAll('button').forEach(b=>{const t=TROCA[b.textContent];if(t){b.setAttribute('aria-label',b.textContent);b.textContent=t}});
  const on=a.querySelector('.on');if(on)a.scrollLeft=on.offsetLeft-a.offsetLeft-(a.clientWidth-on.offsetWidth)/2}
function liga(){raiz=document.documentElement;
  document.head.append(Object.assign(document.createElement('style'),{textContent:css}));
  const topo=document.createElement('div');topo.id='cel-topo';topo.innerHTML='<b></b><button type="button">Ler o texto</button>';topo.lastChild.onclick=()=>figura(false);document.body.append(topo);
  const muda=()=>{raiz.classList.toggle('cel',mq.matches);if(!mq.matches){figura(false);dispatchEvent(new Event('resize'))}else vista();abas()};
  addEventListener('resize',()=>{if(cel())vista()});mq.addEventListener('change',muda);muda();
  // o botão entra em cada cartão da aula, logo abaixo da trilha
  const lic=window.__vdnLicao;window.__vdnLicao=(c,t,k)=>{if(lic)lic(c,t,k);const b=document.createElement('button');b.id='cel-fx';b.type='button';
    b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3h8v5H8zM3 16h7v5H3zM14 16h7v5h-7zM12 8v4M6.5 16v-4h11v4"/></svg>Ver em fluxograma';b.onclick=()=>figura(true);
    const tr=c.querySelector('.trilha');tr?tr.after(b):c.prepend(b)};
  // cartão novo, fim da aula, outra aba ou saída: volta para o texto. Antes o fluxograma seguia aberto de um cartão para o outro,
  // e quem abria uma vez passava a aula inteira nele, achando que não existia texto.
  let ct=null,ck=-1;const c0=A.A.cartao;A.A.cartao=(t,k)=>{c0(t,k);if(t!==ct||k!==ck)figura(false);ct=t;ck=k};
  // tocou em um quadro do fluxograma: abre o texto completo, já naquele item
  q('#vdnFx').addEventListener('click',e=>{const b=cel()&&fig&&e.target.closest('[data-l]');if(!b)return;const n=b.dataset.l;figura(false);
    const it=q('#corpo [data-n="'+n+'"]');if(it)it.scrollIntoView({block:'center'})});
  const s0=A.A.solta;A.A.solta=()=>{figura(false);s0()};
  // com o texto cobrindo a tela, a cena de trás não precisa ser desenhada: economiza bateria
  const r0=A.R.render;A.R.render=function(c,m){if(cel()&&!fig&&c===A.A.cena&&A.modo==='aula')return;return r0.call(this,c,m)};
  const au=q('#aula');new MutationObserver(abas).observe(au,{childList:true});
  // o fim da aula não passa pelo gancho do cartão: sem o botão na tela, não há fluxograma para mostrar
  new MutationObserver(()=>{if(fig&&!q('#cel-fx'))figura(false)}).observe(au,{childList:true,subtree:true});au.addEventListener('click',()=>setTimeout(abas,0));
  // em Ajustes, a explicação de como andar falava só de teclado e mouse
  const cx=q('#cx');if(cx&&matchMedia('(pointer:coarse)').matches)new MutationObserver(()=>{cx.querySelectorAll('p').forEach(p=>{if(p.textContent.startsWith('Setas ou W'))
    p.textContent='Arraste o círculo no canto da tela para caminhar. Toque no chão, em uma pessoa ou em um prédio para ir até lá. Arraste o resto da tela para girar a câmera.'})}).observe(cx,{childList:true,subtree:true})}
let v=0;const iv=setInterval(()=>{A=window.__app;if(A&&A.A&&A.A.vista&&q('#aula')&&window.__vdnFx){clearInterval(iv);try{liga()}catch(e){console.warn('celular',e)}}else if(++v>600)clearInterval(iv)},150);
})();

/* ==================== O fluxograma com a frase inteira ====================
   O jogo cortava a frase de cada quadro em uns 96 caracteres, às vezes no meio ("...da União e do Estado (art."). Aqui o quadro é
   desenhado de novo com o texto todo, antes de aparecer na tela. Vale nas três cidades e em qualquer aparelho.
   Resumo escrito à mão (que não é pedaço da frase original) fica como está. */
(()=>{
const lim=s=>String(s).replace(/\*\*/g,'').replace(/\*([^*\d]{2,40})\*/g,'$1').replace(/\s+/g,' ').trim(),pt=s=>s.replace(/[\s.:;,]+$/,'');
function inteira(o){const B=lim(o.bruto||''),s=o.s||'';if(!B||!s||o.k==='Errado'&&!/ …$/.test(s))return s;
  if(/^•/.test(s))return document.documentElement.classList.contains('cel')?B:s;          // lista de palavras: no celular o texto não está ao lado
  const S=pt(lim(s).replace(/ …$/,''));const f=/[.!?]$/.exec(B);
  if(pt(B).toLowerCase().endsWith(S.toLowerCase()))return f&&S.length>20&&!/[.!?…]$/.test(s)?s+f[0]:s;   // sem o ponto final, a frase inteira parecia cortada
  if(S.length<15)return s;
  const i=B.toLowerCase().indexOf(S.toLowerCase());return i<0?s:s[0]+B.slice(i+1)}
function completa(a){let m=0;a.nos=a.nos.map(o=>{if(o.gr||o.v!==undefined)return o;
    if(o.cel){if(o.cel.length===2&&lim(o.cel[1]).length>90&&!(a.tab&&a.tab[o.n])){a.tab={...a.tab,[o.n]:['',o.cel[1]]};m=1}return o}
    const s=inteira(o);if(s===o.s)return o;m=1;return{...o,s,k:/^•/.test(o.s)&&s.toLowerCase().startsWith((o.k||'').toLowerCase())?'':o.k}});return m}
function liga(A){const F=window.__vdnFx,P=document.querySelector('#vdnFx .fx-p');let t=null,k=-1;
  const c0=A.A.cartao;A.A.cartao=(a,b)=>{c0(a,b);t=a;k=b};
  const ob=new MutationObserver(()=>{if(!t||typeof k!=='number'||k<0||k>=t.c.length||P.querySelector('[data-v]'))return;
    try{const a=F.arvore(t,k);if(!completa(a))return;const f=P.classList.contains('foco')&&P.querySelector('.fx-n.on');F.pinta(a,P.classList.contains('monta'));
      if(f){P.classList.remove('monta');P.classList.add('foco');P.querySelectorAll('[data-l="'+f.dataset.l+'"]').forEach(e=>e.classList.add('on'))}
    }catch(e){console.warn('fluxograma',e)}
    ob.takeRecords()});                                       // o desenho novo não pode chamar a si mesmo
  ob.observe(P,{childList:true});window.__vdnFxTodo={completa,inteira}}
let v=0;const iv=setInterval(()=>{const A=window.__app;if(A&&A.A&&A.A.cartao&&window.__vdnFx&&window.__vdnFx.pinta){clearInterval(iv);try{liga(A)}catch(e){console.warn('fluxograma',e)}}else if(++v>600)clearInterval(iv)},150);
})();
