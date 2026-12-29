/* Plantão da Confusão, dentro da cidade 3D (v396): Caramelo e SUSana num banco da praça, falando com voz e mexendo a boca.
   Entra como o Seu Dário: o app põe este código junto na hora de abrir a cidade (e3Plantao), fora do arquivo do jogo.
   Por enquanto só na conta da dona. Se algo aqui falhar, o jogo segue igual. Recebe window.__vdnPlantao={d:conteudo,f:falas,b:endereço da pasta}.
   A voz é arquivo gravado (audio/*.mp3), igual em qualquer aparelho; a boca segue o volume já medido (falas.json, 25 por segundo). */
(()=>{
const E=window.__vdnPlantao;if(!E||!E.d||!window.PL_3D)return;
const D=E.d,F=E.f||{},ID='_plantao',NOME='Caramelo e SUSana',COR='#c4163f',LUGARES=[[9.2,32.2],[8.6,31.4],[-8.8,32],[0,31.6]],PRACA=19;
const QUEM={caramelo:'Caramelo do Plantão',susana:'SUSana'},H=Math.hypot;
let A,X,T,K=null,c,s,npc=null,foco=0,cp=null,ct=null,au=null,urls={},atual=null,volta=null,mudo=false,aberto=false,humor='',quemFala='caramelo',t0=0,boca=0,passo=null;
const cena=()=>document.querySelector('#vdn-cena'),corpo=()=>cena().querySelector('.vc-c'),pe=()=>cena().querySelector('.vc-b'),$=q=>cena().querySelector(q);
const eq=()=>window.__vdnDebug.eq(),feitas=()=>D.questoes.filter(q=>A.S.equipe[ID+':'+q.id]).length;
const tema=q=>A.T.findIndex(t=>t.t===q.tema);

/* ---- voz ---- */
// tudo vem para a memória antes: no Safari, esperar a rede depois do toque faz o som ser bloqueado
const baixa=ids=>Promise.all(ids.filter(x=>F[x]&&!urls[x]).map(x=>fetch(E.b+'audio/'+x+'.mp3?v='+E.v).then(r=>{if(!r.ok)throw 0;return r.blob()}).then(b=>{urls[x]=URL.createObjectURL(new Blob([b],{type:'audio/mpeg'}))}).catch(()=>{})));
function para(){if(au)au.pause();atual=null;botaoVoz()}
function toca(f,fim){para();quemFala=f.quem;rosto();if(mudo||!urls[f.id]){if(fim)fim();return}atual=f;volta=fim||null;au.src=urls[f.id];au.currentTime=0;const p=au.play();botaoVoz();if(p)p.then(botaoVoz).catch(()=>{if(atual===f)para()})}
function botaoVoz(){const b=aberto&&cena()&&$('.pl-ouvir');if(b){const on=atual&&au&&!au.paused;b.textContent=on?'❚❚ Pausar':'▶ Ouvir de novo';b.hidden=!urls[b.dataset.id]}}
function ligaVoz(f){const b=$('.pl-ouvir');if(b)b.onclick=()=>{if(atual&&atual.id===f.id&&!au.paused){para();return}mudo=false;som();toca(f)}}
function som(){const b=$('.pl-mudo');if(b){b.textContent=mudo?'🔇':'🔊';b.setAttribute('aria-label',mudo?'Ligar a voz':'Desligar a voz')}}

/* ---- conversa, no painel da própria cidade ---- */
const pessoa={n:NOME,u:COR,tipo:'visita',get p(){const f=feitas(),n=D.questoes.length;return f>=n?'Plantão da Confusão, em dia':'Plantão da Confusão, '+(n-f)+' para julgar'},get dica(){queueMicrotask(entrada);return'Quer ouvir?'}};
const bota=(html,bts)=>{corpo().innerHTML=html;pe().replaceChildren(...bts.map(([t,f,o])=>{const b=document.createElement('button');b.className='bt '+(o?'o':'c');b.textContent=t;b.onclick=f;return b}));corpo().scrollTop=0};
/* no alto do painel, o rosto e o nome de quem está falando */
function rosto(sub){const h=aberto&&cena()&&$('header');if(!h)return;const r=h.querySelector('.pl-rosto');if(r.dataset.q!==quemFala){r.dataset.q=quemFala;r.innerHTML=window.PL_FIG[quemFala];h.querySelector('b').textContent=QUEM[quemFala]}if(sub)h.querySelector('small').textContent=sub}
function entrada(){
  if(!cena())return;aberto=true;foco=1;humor='';cena().classList.add('pl-painel');document.documentElement.classList.add('pl-conversa');mudo=!A.S.cfg.som;
  const h=$('header'),i=h.firstElementChild,d=document.createElement('div');d.className='pl-rosto';i.replaceWith(d);
  const m=document.createElement('button');m.className='x pl-mudo';m.onclick=()=>{mudo=!mudo;som();if(mudo)para()};h.insertBefore(m,h.querySelector('[data-x]'));som();
  quemFala='caramelo';rosto('Plantão da Confusão');
  const[a,b]=D.abre;bota(`<p class="vc-fala">“${X.ie(a.t)}”</p><p class="meta">Eles contam o caso com a voz deles e você julga: certo ou errado. São ${D.questoes.length} casos.</p>`,[['Chamando os dois…',()=>{},1]]);
  const vai=pe().firstChild;vai.disabled=true;
  if(!au){au=new Audio();au.preload='auto';au.onended=()=>{const f=volta;volta=null;para();if(f)f()}}
  const q=proxima();
  baixa([a.id,b.id,q.id,q.id+'-a',q.id+'-e']).then(()=>{if(!aberto||!vai.isConnected)return;vai.disabled=false;vai.textContent='Conta aí!';
    vai.onclick=()=>{toca(a,()=>{if(!aberto||!vai.isConnected)return;corpo().querySelector('.vc-fala').textContent='“'+b.t+'”';toca(b,()=>vai.isConnected&&questao(q))});if(mudo||!atual)return questao(q);vai.textContent='Ir para o caso';vai.onclick=()=>questao(q)};
    baixa(D.questoes.flatMap(x=>[x.id,x.id+'-a',x.id+'-e']).concat(D.fim.bom.id,D.fim.ruim.id))})}
/* começa pela primeira que falta; com todas feitas, recomeça a rodada */
let rodada=null;
function proxima(){if(!rodada||!rodada.l.length){const l=D.questoes.filter(q=>!A.S.equipe[ID+':'+q.id]);rodada={l:(l.length?l:D.questoes).slice(),n:l.length||D.questoes.length,ok:0}}return rodada.l[0]}
const ouvir=id=>`<button class="bt c pl-ouvir" data-id="${id}" hidden>▶ Ouvir de novo</button>`;
function questao(q){humor='';const f={id:q.id,quem:q.quem};quemFala=q.quem;rosto(`${rodada.n-rodada.l.length+1} de ${rodada.n} · ${q.materia}`);
  bota(`<p class="vc-fala">“${X.ie(q.caso)}”</p>${ouvir(q.id)}<h3>Certo ou errado?</h3><p class="enun">${X.ie(q.item)}</p>`,[['Certo',()=>responde(q,'C')],['Errado',()=>responde(q,'E')]]);
  pe().classList.add('pl-ce');ligaVoz(f);toca(f);botaoVoz()}
function responde(q,r){const ok=r===q.g,i=tema(q),k=ID+':'+q.id,f={id:q.id+(ok?'-a':'-e'),quem:q.quem};pe().classList.remove('pl-ce');
  // só a primeira resposta conta como questão do tema, igual a qualquer outra da cidade
  if(!A.S.equipe[k]){A.S.equipe[k]=1;if(i>=0&&window.__vdnDia)window.__vdnDia(i,1,ok);X.ap(ok?10:5);X.Ho()}
  if(ok)rodada.ok++;rodada.l.shift();humor=ok?'feliz':'bravo';t0=performance.now();const fim=!rodada.l.length;placa();
  bota(`<div class="res ${ok?'ok':'ko'}">${ok?'Você acertou!':'Ainda não.'} O item está ${q.g==='C'?'certo':'errado'}.</div><p class="enun">${X.ie(q.item)}</p><p class="vc-fala">“${X.ie(ok?q.acertou:q.errou)}”</p>${ouvir(f.id)}<h3>Para guardar</h3><p>${X.Ve(q.guarde)}</p><p class="meta">${X.ie(q.fonte)}</p>`,
    [[fim?'Ver o resultado':'Próximo caso',()=>fim?final():questao(proxima()),1],...(i>=0?[['Ver na aula',()=>{sai();A.aula(A.T[i])}]]:[])]);
  ligaVoz(f);toca(f);botaoVoz()}
function final(){const n=rodada.n,ac=rodada.ok,bom=ac/n>=.8,x=bom?D.fim.bom:D.fim.ruim;rodada=null;humor=bom?'feliz':'';t0=performance.now();quemFala=x.quem;rosto('Plantão da Confusão');
  bota(`<h2>${ac} de ${n}</h2><p class="vc-fala">“${X.ie(x.t)}”</p>${ouvir(x.id)}`,[['Fazer de novo',()=>questao(proxima())],['Até logo',sai,1]]);ligaVoz(x);toca(x);botaoVoz()}
const sai=()=>{const b=cena()&&$('[data-x]');if(b)b.click()};
function fechou(){document.documentElement.classList.remove('pl-conversa');aberto=false;foco=0;humor='';volta=null;para();placa()}

/* ---- os dois na praça ---- */
function placa(){if(!npc)return;const f=feitas()>=D.questoes.length,k=ID+':'+NOME;if(f)A.S.equipe[k]=1;else delete A.S.equipe[k];
  npc.tag.innerHTML=`<i>${f?'✓':'!'}</i><b>${NOME}</b><small>${X.ie(pessoa.p)}</small>`;npc.tag.classList.toggle('feito',f)}
/* esculpe um pedaço por vez, para a cidade não engasgar ao abrir */
const passos=[()=>{K={p:window.PL_3D(T)}},()=>{c=K.p.caramelo()},()=>{s=K.p.susana()},()=>{const b=K.p.posto(),g=new T.Group;c.g.position.set(-.45,.445,0);c.g.rotation.y=.12;s.g.position.set(.45,.445,-.08);s.g.rotation.y=-.12;g.add(b,c.g,s.g);K.g=g;K.p=null}];
function poe(){
  if(!A.W.povo||A.W.andar!==PRACA||!eq().length||!eq()[0].g.parent)return;
  if(passos.length){passos.shift()();return}
  if(npc&&eq().includes(npc)&&K.g.parent===A.W.cena)return;
  const p=LUGARES.find(([x,z])=>[-1,0,1].every(k=>A.W.livre(x+k,z,.4)&&A.W.livre(x+k,z+1,.3))&&!eq().some(n=>H(n.x-x,n.z-z)<2)&&H(A.P.x-x,A.P.z-z)>1.6);if(!p)return;
  const[x,z]=p,gira=Math.atan2(2.4-x,40-z)*.8,fx=x+Math.sin(gira)*1.15,fz=z+Math.cos(gira)*1.15;K.g.position.set(x,0,z);K.g.rotation.y=gira;A.W.cena.add(K.g);
  if(A.W.col)A.W.col.push([x-1,x+1,z-.55,z+.55]);
  // para o jogo, quem conversa é uma pessoa de pé na frente do banco; ela existe só para isso e não aparece
  const g=X._c({npc:1,perto:1,pele:X.Ne.PELES[0],cab:X.Ne.CAB[0],fem:false,cabelo:'curto',tipo:'visita',uni:COR});g.children.forEach(k=>{k.visible=false});g.position.set(fx,0,fz);eq()[0].g.parent.add(g);
  const o=new T.RingGeometry(.5,.62,36);o.rotateX(-Math.PI/2);const ring=new T.Mesh(o,new T.MeshBasicMaterial({color:'#ffd873',transparent:true,opacity:.85,depthWrite:false,toneMapped:false}));ring.position.set(fx,.045,fz);A.W.cena.add(ring);
  npc={p:pessoa,main:false,sala:{cx:x,s:1},sec:null,id:ID,k:0,g,x:fx,z:fz,ring,tag:document.createElement('button'),ph:2};
  npc.tag.className='vtag main';npc.tag.style.setProperty('--c',COR);npc.tag.onclick=()=>window.__vdnDebug.irFalar(npc);document.querySelector('#vdn-tags').append(npc.tag);eq().push(npc);placa();
  // o cachorro da rua se chamava Caramelo; dois confundiam
  const B=window.__vdnBichos&&window.__vdnBichos.B;if(B)B.forEach(b=>{if(b.nome==='Caramelo')b.nome='Paçoca'})}

/* ---- movimento: respira, pisca, abana o rabo, olha para quem chega; quem fala mexe a boca e gesticula ---- */
const perto=(a,b,k)=>a+(b-a)*k;let ant=0;
function anima(q,b,t,dt,fala,v){const m=Math.min(1,dt*9),fz=(performance.now()-t0)/1000,q0=q===c?0:2.1;
  q.quei.rotation.x=perto(q.quei.rotation.x,fala?v*q.abre:humor==='feliz'?.22:0,Math.min(1,dt*22));
  q.pal.visible=(t+q0)%4.3<.13;const br=humor==='bravo'&&quemFala===b,fe=humor==='feliz';
  q.sob.position.y=perto(q.sob.position.y,.235+(br?-.022:fe?.016:fala?v*.012:0),m);
  let gy=0,gx=0,gz=0;if(npc&&!aberto){const dx=A.P.x-K.g.position.x,dz=A.P.z-K.g.position.z;if(H(dx,dz)<9){const a=Math.atan2(dx,dz)-K.g.rotation.y;gy=Math.max(-.7,Math.min(.7,Math.atan2(Math.sin(a),Math.cos(a))))}else gy=Math.sin(t*.4+q0)*.35}
  if(aberto&&!fala)gy=b==='caramelo'?.42:-.42;
  if(fala){gx=Math.sin(t*2.6)*.05-v*.07;gz=Math.sin(t*1.7)*(q===s?.09:.05);gy=Math.sin(t*1.1)*.12}
  if(br&&fz<2.4)gy+=Math.sin(fz*13)*.16;
  const r=q.cabeca.rotation;r.x=perto(r.x,gx,m);r.y=perto(r.y,gy,m);r.z=perto(r.z,gz,m);
  q.g.position.y=.445+(fe&&fz<1.3?Math.abs(Math.sin(fz*7))*.07:0);q.g.scale.y=1+Math.sin(t*2+q0)*.008;
  if(q===c)q.rabo.rotation.y=Math.sin(t*(fe?14:fala?9:4))*(fe?.7:.35);
  else{q.rabo.rotation.x=Math.sin(t*1.3)*.06;const g=fala?1:0;q.asa.rotation.z=perto(q.asa.rotation.z,-.62-g*(.35+Math.sin(t*5.2)*.3)-(fe?.5+Math.sin(t*16)*.25:0),m);q.asa.rotation.x=perto(q.asa.rotation.x,.25-g*.35,m);const p=br&&fz<2.4?Math.sin(fz*17)*.14:fala?Math.sin(t*3.1)*.04:0;q.prancha.rotation.z=-.1+p;q.asaD.rotation.z=.42+p*.6}}
function quadro(){const agora=performance.now()/1000,dt=Math.min(.1,agora-ant);ant=agora;
  if(aberto&&(!cena()||getComputedStyle(cena()).display==='none'||!$('.pl-rosto')))fechou();
  boca=0;if(atual&&au&&!au.paused){const e=F[atual.id].e;boca=(+e[Math.min(e.length-1,Math.floor(au.currentTime*25))]||0)/9}
  const h=aberto&&$('.pl-rosto .pl-fig');if(h)h.style.setProperty('--v',boca.toFixed(2));
  const on=K&&K.g&&K.g.parent&&A.W.andar===PRACA&&A.W.cena===K.g.parent;if(!on)return;
  K.g.visible=H(A.P.x-K.g.position.x,A.P.z-K.g.position.z)<34;if(!K.g.visible)return;
  if(npc){npc.g.children.forEach(k=>{k.visible=false})}
  anima(c,'caramelo',agora,dt,!!atual&&atual.quem==='caramelo',boca);anima(s,'susana',agora,dt,!!atual&&atual.quem==='susana',boca)}
const frente=p=>{const g=K.g,a=-g.rotation.y,x=p.x-g.position.x,z=p.z-g.position.z,u=x*Math.cos(a)+z*Math.sin(a),w=z*Math.cos(a)-x*Math.sin(a);return Math.abs(u)<1.6&&w>.3&&w<5};
/* na conversa, a câmera fica de frente para o banco; ao sair, a do jogo volta sozinha */
function camera(cam){const g=K&&K.g;if(!foco||!g||!g.parent){cp=null;return}
  const lado=innerWidth>820,estreita=innerWidth/innerHeight<.75,d=lado?3.5:estreita?4.6:3.6,f=quemFala==='susana'?.13:-.13,a=g.rotation.y;
  const p=new T.Vector3(f*2.2,1.32,d).applyAxisAngle(new T.Vector3(0,1,0),a).add(g.position),o=new T.Vector3(f,lado?1.12:estreita?.74:.9,0).applyAxisAngle(new T.Vector3(0,1,0),a).add(g.position);
  if(!cp){cp=cam.position.clone();ct=o.clone()}cp.lerp(p,.09);ct.lerp(o,.09);cam.position.copy(cp);cam.lookAt(ct);cam.updateMatrixWorld()}

const css=`#vdn-cena .pl-rosto{width:58px;height:58px;flex:none;border-radius:50%;overflow:hidden;background:#ffd021;border:2px solid #fff}#vdn-cena .pl-rosto[data-q=caramelo]{background:#55c3f5}.pl-rosto .pl-fig{width:112%;margin:2% 0 0 -6%;display:block}
.pl-fig{overflow:hidden}.pl-fig g,.pl-fig path{transform-box:view-box}.pl-caramelo .pl-queixo{transform:translateY(calc((var(--v,0) - 1)*46px))}.pl-susana .pl-queixo{transform:translateY(calc((var(--v,0) - 1)*40px + 4px))}.pl-palp{opacity:0}
#vdn-cena .pl-mudo{font-size:19px}.pl-ouvir{min-height:44px;margin:0 0 6px}#vdn-cena .pl-ce .bt{flex:1;min-height:52px}#vdn-cena.pl-painel header small{display:block;font-size:.86em;line-height:1.25}
/* no celular os dois precisam de lugar: some o que está em cima da cena e o painel para em 60% da tela */
.cel #vdn-cena.pl-painel{max-height:60vh}.cel.pl-conversa :is(#menu,#onde,#placar,#prox,#vdn-mudo){visibility:hidden}`;
function liga(){X=A.X;T=X.ga;A.S.equipe=A.S.equipe||{};document.head.append(Object.assign(document.createElement('style'),{textContent:css}));
  const r=A.R,r0=r.render;r.render=function(sc,cam){let some=[];try{if(cam===A.cam){camera(cam);
    // o boneco de quem joga e quem estiver passando entre a câmera e o banco não tampam os dois
    if(foco&&cp)some=A.W.cena.children.concat(npc.g.parent.children).filter(k=>k!==K.g&&k!==npc.g&&k.visible&&!k.isLight&&(H(k.position.x-A.P.x,k.position.z-A.P.z)<.05||k.userData&&k.userData.seed!==undefined&&frente(k.position)))}}catch(e){foco=0}
    some.forEach(k=>{k.visible=false});try{return r0.call(this,sc,cam)}finally{some.forEach(k=>{k.visible=true})}};
  let erros=0;const vai=()=>{try{if(A.modo==='mundo'||aberto)quadro()}catch(e){if(++erros<3)console.warn('plantao',e)}requestAnimationFrame(vai)};vai();
  setInterval(()=>{if(A.modo!=='mundo')return;try{poe()}catch(e){if(++erros<3)console.warn('plantao',e)}},500);
  window.__vdnPlantaoVer={abre:()=>window.__vdnDebug.irFalar(npc),get npc(){return npc},get g(){return K&&K.g},get voz(){return atual&&!au.paused?atual.id:''},get boca(){return boca},ossos:()=>[c,s]}}
let v=0;const iv=setInterval(()=>{A=window.__app;if(A&&A.T&&A.T.length&&A.S&&window.__vdnDebug){clearInterval(iv);try{liga()}catch(e){console.warn('plantao',e)}}else if(++v>600)clearInterval(iv)},200);
})();
