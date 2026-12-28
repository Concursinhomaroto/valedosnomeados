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
