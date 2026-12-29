// Dois aparelhos na mesma conta, um deles sem internet (v393). Nada do que os dois fizeram pode sumir.
// Rodar: node tests/e2e/dois_aparelhos.cjs [pedaço do nome do caso]
// O "servidor" fica aqui no Node e cada aparelho é um navegador separado, com um Firebase de mentira que imita o de verdade
// no que importa: mostra na hora o que mandou, guarda na fila sem internet, manda de novo ao voltar e responde da memória o que já ouve.
const fs=require('fs'),path=require('path');let chromium;
try{({chromium}=require('playwright'));}catch(e){({chromium}=require('/opt/node22/lib/node_modules/playwright'));}
const RAIZ=path.join(__dirname,'..','..'),APP=process.env.APP||path.join(RAIZ,'app/index.html'),HOJE='2026-12-28',U='users/U1/vdn_v1';
const copia=x=>x===undefined?null:JSON.parse(JSON.stringify(x));
const COMUM=`
const seg=p=>p.split('/').filter(Boolean);
const ler=(r,p)=>{let n=r;for(const s of seg(p)){if(n==null||typeof n!=='object')return null;n=n[s];}return n===undefined?null:n;};
const limpa=v=>{if(v===null||v===undefined)return null;if(typeof v!=='object')return v;if(v.__inc!==undefined)return v;
  const o={};let n=0,lista=true;Object.keys(v).sort().forEach(k=>{const x=limpa(v[k]);if(x!==null){o[k]=x;n++;if(!/^\\d+$/.test(k))lista=false;}});
  if(!n)return null;const mx=lista?Math.max(...Object.keys(o).map(Number)):0;
  if(lista&&n*2>mx){const a=[];for(let i=0;i<=mx;i++)a.push(o[i]===undefined?null:o[i]);return a;}return o;};
const por=(r,p,v)=>{const s=seg(p);let n=r;for(let i=0;i<s.length-1;i++){if(n[s[i]]==null||typeof n[s[i]]!=='object')n[s[i]]={};n=n[s[i]];}
  const u=s[s.length-1];if(v&&v.__inc!==undefined)v=(+n[u]||0)+v.__inc;v=limpa(v);if(v===null)delete n[u];else n[u]=v;};
const aplicar=(r,op)=>{op=JSON.parse(JSON.stringify(op));if(op.t==='set')por(r,op.p,op.v);else Object.keys(op.v).forEach(k=>por(r,op.p+'/'+k,op.v[k]));};
`;
const {ler,aplicar}=new Function(COMUM+'return {ler,aplicar};')();
function clienteFalso(){
  const C=window.__cli={net:true,fila:[],ouve:{},esperas:[],seq:0};
  const perto=(a,b)=>a===b||a.startsWith(b+'/')||b.startsWith(a+'/');
  const foto=v=>({val:()=>v===undefined?null:JSON.parse(JSON.stringify(v)),exists:()=>v!==null&&v!==undefined,child:c=>foto(ler({x:v},'x/'+c))});
  const ver=p=>{const o=C.ouve[p],r={};por(r,p,o.srv);C.fila.forEach(q=>{if(perto(q.op.p,p))aplicar(r,q.op);});return ler(r,p);};
  const avisar=(p,novo)=>{const o=C.ouve[p];if(!o||!o.tem)return;const v=ver(p),t=JSON.stringify(v);if(t===o.ult&&!novo)return;o.ult=t;o.cbs.forEach(f=>f(foto(v)));};
  C.chegou=(p,v)=>{if(!C.net||!C.ouve[p])return;C.ouve[p].srv=v;C.ouve[p].tem=true;avisar(p);};
  const pedir=async p=>{const v=await window.__srvOuvir(p);if(C.net&&C.ouve[p]){C.ouve[p].srv=v;C.ouve[p].tem=true;avisar(p);}};
  const mandar=async q=>{const ok=await window.__srvGravar(q.op,q.id);if(!ok||!C.net)return;const i=C.fila.indexOf(q);if(i<0)return;
    if(ok.nega){C.fila.splice(i,1);Object.keys(C.ouve).forEach(p=>{if(perto(q.op.p,p)&&C.ouve[p].tem){C.ouve[p].srv=ok.v[p]===undefined?null:ok.v[p];avisar(p);}});q.nao(new Error('PERMISSION_DENIED'));return;}
    C.fila.splice(i,1);Object.keys(C.ouve).forEach(p=>{if(perto(q.op.p,p)&&C.ouve[p].tem){const r={};por(r,p,C.ouve[p].srv);if(!ok.eco)aplicar(r,q.op);C.ouve[p].srv=ok.v[p]!==undefined?ok.v[p]:ler(r,p);}});q.ok();};
  const gravar=(op)=>new Promise((ok,nao)=>{const q={op:JSON.parse(JSON.stringify(op)),id:++C.seq,ok,nao};C.fila.push(q);
    Object.keys(C.ouve).forEach(p=>{if(perto(op.p,p))avisar(p,true);});if(C.net)mandar(q);});
  C.con=[];
  C.rede=async on=>{if(on===C.net)return;C.net=on;await window.__srvRede(on);
    if(on){for(const p of Object.keys(C.ouve))await pedir(p);C.con.forEach(f=>f(foto(true)));C.fila.slice().forEach(mandar);C.esperas.splice(0).forEach(f=>f());}
    else C.con.forEach(f=>f(foto(false)));};
  const ref=p=>({
    on(e,cb){if(p==='.info/connected'){C.con.push(cb);setTimeout(()=>cb(foto(C.net)),0);return cb;}if(p.startsWith('promo')){cb(foto(null));return cb;}
      const o=C.ouve[p]=C.ouve[p]||{cbs:[],tem:false};o.cbs.push(cb);if(o.tem)cb(foto(ver(p)));else if(C.net)pedir(p);return cb;},
    off(){delete C.ouve[p];},
    once(){const pai=Object.keys(C.ouve).find(k=>C.ouve[k].tem&&(p===k||p.startsWith(k+'/')));
      if(pai)return Promise.resolve(foto(ler({x:ver(pai)},'x'+p.slice(pai.length))));
      return new Promise(ok=>{const f=async()=>{const v=await window.__srvLer(p);if(C.net)ok(foto(v));else C.esperas.push(f);};if(C.net)f();else C.esperas.push(f);});},
    set:v=>gravar({t:'set',p,v:v===undefined?null:v}),update:v=>gravar({t:'up',p,v}),remove:()=>gravar({t:'set',p,v:null}),
    onDisconnect:()=>({remove(){},cancel(){},set(){}}),transaction:async f=>{for(;;){const n=await window.__srvLer(p),v=f(n);if(!C.net)return{committed:false};if(await window.__srvTroca(p,n,v))return{committed:true};}},push:()=>ref(p+'/k'+(++C.seq)),limitToLast(){return this;},child:c=>ref(p+'/'+c)});
  const database=()=>({ref:p=>ref(p||''),goOffline(){C.rede(false);},goOnline(){setTimeout(()=>C.rede(true),50);}});database.ServerValue={increment:n=>({__inc:n})};
  window.firebase={initializeApp(){},database,auth:()=>({onAuthStateChanged(cb){setTimeout(()=>cb({uid:'U1',email:'teste@exemplo.com',emailVerified:true,getIdToken:()=>Promise.resolve('x')}),10);},signOut:()=>Promise.resolve()})};
  window.DIA='2026-12-28';
}
const sub=i=>({id:'s'+i,name:'A'+i,priority:70});
const base=()=>({kingdoms:[{id:'k1',name:'Enf',icon:'x'},{id:'k2',name:'Port',icon:'x'}],topics:{k1:[{id:'t1',name:'U',icon:'x',subtopics:[sub(0),sub(1),sub(4)]}],k2:[{id:'t2',name:'P',icon:'x',subtopics:[sub(2),sub(3)]}]},
  revisions:{s0:[{date:'2027-01-10',completed:false}],s1:[{date:'2027-01-10',completed:false}]},flashcards:{f1:{id:'f1',mbId:'t1',pergunta:'a',resposta:'b',acertos:1,erros:0,ultimaRevisao:null},f2:{id:'f2',mbId:'t1',pergunta:'c',resposta:'d',acertos:0,erros:0}},
  xp:100,lifetimeSeconds:5000,examDate:'2027-02-28',sessions:{[HOJE]:600},kingdomSeconds:{k1:600},questoesPorDia:{[HOJE]:{n:10,c:8,x:2}},lastModified:1730000000000,onboardingCompleted:true,accountEmail:'teste@exemplo.com',studyNickname:'L',
  plan:'mensal',planType:'vitalicio',roteiro:{plan:'fiscal',s:{velho:'feito'}}});
// o que cada aparelho faz: os dois mexem na MESMA matéria, na mesma lista e no mesmo Roteiro
const ESTUDA={
  A:()=>{const s=db.topics.k1[0].subtopics.find(x=>x.id==='s0');s.studied=true;db.revisions.s0[0].completed=true;db.revisions.s0.push({date:'2027-01-20',completed:false});db.flashcards.fA={id:'fA',mbId:'t1',pergunta:'n',resposta:'n'};
    db.flashcards.f1.acertos++;db.flashcards.f1.ultimaRevisao='2026-12-28T10:00:00Z';db.roteiro.s.temaA='feito';db.sessions[DIA]+=300;db.lifetimeSeconds+=300;db.xp+=30;db.questoesPorDia[DIA].n+=5;db.questoesPorDia[DIA].c+=4;saveDB();saveFlush();},
  B:()=>{const s=db.topics.k1[0].subtopics.find(x=>x.id==='s1');s.studied=true;db.revisions.s1[0].completed=true;db.flashcards.fB={id:'fB',mbId:'t1',pergunta:'n',resposta:'n'};
    db.flashcards.f1.erros++;db.flashcards.f1.ultimaRevisao='2026-12-28T12:00:00Z';db.roteiro.s.temaB='feito';db.sessions[DIA]+=400;db.lifetimeSeconds+=400;db.xp+=40;db.questoesPorDia[DIA].n+=7;db.questoesPorDia[DIA].c+=6;saveDB();saveFlush();}};
const lerA=d=>{const s=i=>!!((d.topics.k1[0].subtopics.find(x=>x.id===i)||{}).studied),r=i=>!!(((d.revisions||{})[i]||[])[0]||{}).completed;return {topicoA:s('s0'),revA:r('s0'),cartaoA:!!d.flashcards.fA,rotA:!!d.roteiro.s.temaA,
  topicoB:s('s1'),revB:r('s1'),cartaoB:!!d.flashcards.fB,rotB:!!d.roteiro.s.temaB,velho:!!d.roteiro.s.velho,f1:[d.flashcards.f1.acertos,d.flashcards.f1.erros].join(),tempo:d.sessions[HOJE],total:d.lifetimeSeconds,xp:d.xp,q:d.questoesPorDia[HOJE].n,c:d.questoesPorDia[HOJE].c};};
const TUDO={topicoA:true,revA:true,cartaoA:true,rotA:true,topicoB:true,revB:true,cartaoB:true,rotB:true,velho:true,f1:'2,1',tempo:1300,total:5700,xp:170,q:22,c:18};
const SO_A={...TUDO,topicoB:false,revB:false,cartaoB:false,rotB:false,f1:'2,0',tempo:900,total:5300,xp:130,q:15,c:12};

const dorme=ms=>new Promise(r=>setTimeout(r,ms));
// ----- Com o SDK de verdade e o emulador do banco (EMU=pasta com db.jar rodando na 9000 e package/firebase-*-compat.js) -----
// Cada aparelho fala com o banco por um cano (proxy TCP) que dá para cortar, entupir em silêncio ou atrasar.
const EMU=process.env.EMU,net=require('net');let nsSeq=0;
async function mundoReal(M,b,seed){
  const ns='vale-'+process.pid+'-'+(++nsSeq),url=c=>`http://127.0.0.1:9000/${c}.json?ns=${ns}`,dono={Authorization:'Bearer owner'};
  const regras=fs.readFileSync(path.join(RAIZ,'firebase.rules.json'),'utf8');
  if(M.regra)await fetch(`http://127.0.0.1:9000/.settings/rules.json?ns=${ns}`,{method:'PUT',headers:dono,body:regras});
  let pronto=null;const semear=()=>pronto=pronto||fetch(url(U),{method:'PUT',headers:dono,body:JSON.stringify(ler(M.raiz,U))});
  const puxa=setInterval(async()=>{if(!pronto)return;try{const v=await(await fetch(url('users'),{headers:dono})).json();if(v)M.raiz={users:v};}catch(e){}},150);
  M.aparelho=async nome=>{
    await semear();await dorme(200);
    const ctx=await b.newContext({serviceWorkers:'block'}),a={nome,ctx,net:true,recusa:false,pg:null,socks:new Set()};M.apar.push(a);
    const srv=net.createServer(c=>{if(a.recusa||!a.net){if(a.recusa)c.destroy();else c.pause();return;}
      const s=net.connect(9000,'127.0.0.1');a.socks.add(c);
      c.on('data',d=>{if(!a.net||c.morto)return;if(M.lento===nome){setTimeout(()=>s.write(d),400);return;}s.write(d);});
      s.on('data',d=>{if(a.net&&!c.morto&&M.engole!==nome)c.write(d);});
      const fim=()=>{a.socks.delete(c);c.destroy();s.destroy();};[c,s].forEach(x=>{x.on('close',fim);x.on('error',fim);});});
    await new Promise(r=>srv.listen(0,'127.0.0.1',r));const porta=srv.address().port;a.srv=srv;
    const remendo=`;(()=>{const od=firebase.database;let d;firebase.database=Object.assign(function(){if(!d){d=od.call(firebase);d.useEmulator('127.0.0.1',${porta},{mockUserToken:{sub:'U1',email:'teste@exemplo.com'}});}return d;},{ServerValue:od.ServerValue});
      firebase.auth=()=>({onAuthStateChanged(cb){setTimeout(()=>cb({uid:'U1',email:'teste@exemplo.com',emailVerified:true,getIdToken:()=>Promise.resolve('x')}),10);},signOut:()=>Promise.resolve()});window.DIA='${HOJE}';})();`;
    await ctx.route('**/*',r=>{const u=new URL(r.request().url());if(u.protocol==='data:'||u.protocol==='blob:')return r.continue();
      if(u.port===String(porta))return r.continue();   // sem WebSocket o SDK cai para pedidos comuns
      const m=u.pathname.match(/firebase-(app|database)-compat\.js$/);if(m)return r.fulfill({contentType:'text/javascript',body:fs.readFileSync(path.join(EMU,'package',`firebase-${m[1]}-compat.js`),'utf8')+(m[1]==='database'?remendo:'')});
      if(u.pathname==='/app/index.html')return r.fulfill({contentType:'text/html; charset=utf-8',body:fs.readFileSync(APP,'utf8').replace(/databaseURL:\s*["'][^"']+["']/,`databaseURL:"https://${ns}.firebaseio.com"`)});
      const f=path.join(RAIZ,u.pathname);return u.hostname==='127.0.0.1'&&fs.existsSync(f)&&fs.statSync(f).isFile()?r.fulfill({path:f}):r.abort();});
    const corta=()=>[...a.socks].forEach(c=>c.destroy());
    a.abre=async(on=true)=>{corta();a.net=on;a.recusa=!on;a.pg=await ctx.newPage();a.pg.on('pageerror',e=>{if(!/selectedPixTier/.test(e))M.erros.push(nome+': '+e);});
      await a.pg.goto('http://127.0.0.1:8934/app/index.html');await a.pg.waitForFunction(()=>typeof db!=='undefined'&&db.kingdoms&&db.kingdoms.length>0,null,{timeout:15000});await dorme(2200);};
    a.fecha=async()=>{await a.pg.evaluate(()=>{window.dispatchEvent(new Event('pagehide'));});await dorme(500);await a.pg.close({runBeforeUnload:false});};
    a.rede=async on=>{a.net=true;a.recusa=!on;corta();await dorme(on?3000:400);};
    a.faz=(f,x)=>a.pg.evaluate(f,x);
    a.ve=async()=>lerA(await a.pg.evaluate(()=>JSON.parse(JSON.stringify(db))));
    return a;};
  M.fim=async()=>{clearInterval(puxa);for(const a of M.apar){await a.ctx.close();a.srv.close();[...a.socks].forEach(c=>c.destroy());}};
  return M;
}
function mundo(b,seed){
  const M={raiz:{users:{U1:{vdn_v1:seed}}},apar:[],erros:[],baixou:{},engole:false,regra:true,negou:0};
  const avisa=async op=>{for(const a of M.apar)if(a.net&&a.pg)for(const p of a.ouve)if(op.p===p||op.p.startsWith(p+'/')||p.startsWith(op.p+'/')){if(a.pg.isClosed())continue;await a.pg.evaluate(([p,v])=>window.__cli&&__cli.chegou(p,v),[p,copia(ler(M.raiz,p))]).catch(()=>{});}};
  M.aparelho=async nome=>{
    const ctx=await b.newContext({serviceWorkers:'block'}),a={nome,ctx,net:true,ouve:new Set(),feitos:new Set(),pg:null};M.apar.push(a);M.baixou[nome]=0;
    await ctx.exposeFunction('__srvLer',p=>{if(p===U)M.baixou[nome]++;return copia(ler(M.raiz,p));});
    await ctx.exposeFunction('__srvTroca',(p,n,v)=>{if(!a.net||JSON.stringify(copia(ler(M.raiz,p)))!==JSON.stringify(n))return false;const op={t:'set',p,v};aplicar(M.raiz,op);setTimeout(()=>avisa(op),0);return true;});
    await ctx.exposeFunction('__srvOuvir',p=>{a.ouve.add(p);if(p===U)M.baixou[nome]++;return copia(ler(M.raiz,p));});
    await ctx.exposeFunction('__srvRede',on=>{a.net=on;});
    await ctx.exposeFunction('__srvGravar',async(op,id)=>{if(M.lento===nome)await dorme(400);if(!a.net)return null;const ouve=[...a.ouve],v={},ver=()=>ouve.forEach(p=>{v[p]=copia(ler(M.raiz,p));});
      // a regra do syncVez (firebase.rules.json): só grava quem viu o último
      const vez=M.regra&&op.p===U?op.v&&op.v.syncVez:null;if(vez!=null&&vez!==(ler(M.raiz,U)||{}).lastModified){M.negou++;ver();return{nega:true,v};}
      aplicar(M.raiz,op);ver();
      if(M.engole===nome)return null;setTimeout(()=>avisa(op),0);return {v,eco:true};});
    await ctx.addInitScript('(()=>{'+COMUM+'('+clienteFalso+')();})();');
    await ctx.route('**/*',r=>{const u=new URL(r.request().url());if(u.protocol==='data:'||u.protocol==='blob:')return r.continue();
      const f=u.pathname==='/app/index.html'?APP:path.join(RAIZ,u.pathname);return u.hostname==='127.0.0.1'&&fs.existsSync(f)&&fs.statSync(f).isFile()?r.fulfill({path:f}):r.abort();});
    a.abre=async(net=true)=>{a.net=net;a.ouve.clear();a.pg=await ctx.newPage();a.pg.on('pageerror',e=>{if(!/selectedPixTier/.test(e))M.erros.push(nome+': '+e);});
      if(!net)await a.pg.addInitScript(()=>{window.__cli.net=false;});
      await a.pg.goto('http://127.0.0.1:8934/app/index.html');await a.pg.waitForFunction(()=>typeof db!=='undefined'&&db.kingdoms&&db.kingdoms.length>0,null,{timeout:15000});await dorme(1800);};
    a.fecha=async()=>{await a.pg.evaluate(()=>{window.dispatchEvent(new Event('pagehide'));});await dorme(500);await a.pg.close({runBeforeUnload:false});a.net=false;};
    a.rede=on=>a.pg.evaluate(on=>__cli.rede(on),on);
    a.faz=(f,x)=>a.pg.evaluate(f,x);
    a.ve=async()=>lerA(await a.pg.evaluate(()=>JSON.parse(JSON.stringify(db))));
    return a;};
  M.nuvem=()=>lerA(ler(M.raiz,U));M.cru=()=>ler(M.raiz,U);
  M.fim=async()=>{for(const a of M.apar)await a.ctx.close();};
  return M;
}
const dif=(r,e)=>Object.keys(e).filter(k=>JSON.stringify(r[k])!==JSON.stringify(e[k])).map(k=>`${k}: veio ${JSON.stringify(r[k])}, certo ${JSON.stringify(e[k])}`);
const CASOS={
  'fechado sem internet, o outro gravou depois':async(M,ok)=>{const a=await M.aparelho('A'),b=await M.aparelho('B');await a.abre();await b.abre();await a.rede(false);await a.faz(ESTUDA.A);await dorme(300);await a.fecha();
    await b.faz(ESTUDA.B);await dorme(1200);await b.fecha();await a.abre();await dorme(3500);ok('nuvem',M.nuvem(),TUDO);ok('tela A',await a.ve(),TUDO);await b.abre();await dorme(1500);ok('tela B',await b.ve(),TUDO);},
  'fechado sem internet, o outro gravou antes':async(M,ok)=>{const a=await M.aparelho('A'),b=await M.aparelho('B');await a.abre();await b.abre();await a.rede(false);await b.faz(ESTUDA.B);await dorme(1200);await a.faz(ESTUDA.A);await dorme(300);await a.fecha();
    await a.abre();await dorme(3500);ok('nuvem',M.nuvem(),TUDO);ok('tela A',await a.ve(),TUDO);ok('tela B',await b.ve(),TUDO);},
  'aberto o tempo todo, a internet volta':async(M,ok)=>{const a=await M.aparelho('A'),b=await M.aparelho('B');await a.abre();await b.abre();await a.rede(false);await a.faz(ESTUDA.A);await b.faz(ESTUDA.B);await dorme(1200);await a.rede(true);await dorme(4500);
    ok('nuvem',M.nuvem(),TUDO);ok('tela A',await a.ve(),TUDO);ok('tela B',await b.ve(),TUDO);},
  'aberto pela cópia (econômico), a internet volta':async(M,ok)=>{const a=await M.aparelho('A'),b=await M.aparelho('B');await a.abre();await a.fecha();await a.abre();await b.abre();const n=M.baixou.A;await a.rede(false);await a.faz(ESTUDA.A);await b.faz(ESTUDA.B);await dorme(1200);await a.rede(true);await dorme(6000);
    ok('nuvem',M.nuvem(),TUDO);ok('tela A',await a.ve(),TUDO);ok('tela B',await b.ve(),TUDO);ok('baixou uma vez só',{n:M.baixou.A-n},{n:1});},
  'os dois sem internet':async(M,ok)=>{const a=await M.aparelho('A'),b=await M.aparelho('B');await a.abre();await b.abre();await a.rede(false);await b.rede(false);await a.faz(ESTUDA.A);await b.faz(ESTUDA.B);await dorme(300);await a.fecha();await b.fecha();
    await a.abre();await dorme(3000);await a.fecha();await b.abre();await dorme(3500);ok('nuvem',M.nuvem(),TUDO);ok('tela B',await b.ve(),TUDO);await a.abre();await dorme(2000);ok('tela A',await a.ve(),TUDO);},
  'abriu já sem internet, em duas vezes':async(M,ok)=>{const a=await M.aparelho('A'),b=await M.aparelho('B');await a.abre();await a.fecha();await b.abre();await a.abre(false);await a.faz(ESTUDA.A);await dorme(300);await a.fecha();await b.faz(ESTUDA.B);await dorme(1200);
    await a.abre(false);await a.faz(()=>{db.sessions[DIA]+=60;db.lifetimeSeconds+=60;saveDB();saveFlush();});await dorme(300);await a.fecha();await a.abre();await dorme(3500);const e={...TUDO,tempo:1360,total:5760};ok('nuvem',M.nuvem(),e);ok('tela A',await a.ve(),e);},
  'só um aparelho, sem baixar tudo de novo':async(M,ok)=>{const a=await M.aparelho('A');await a.abre();await a.rede(false);await a.faz(ESTUDA.A);await dorme(300);await a.fecha();const n=M.baixou.A;await a.abre();await dorme(3000);
    ok('nuvem',M.nuvem(),SO_A);ok('tela',await a.ve(),SO_A);ok('não baixou',{n:M.baixou.A-n},{n:0});},
  'resposta perdida não conta em dobro':async(M,ok)=>{const a=await M.aparelho('A'),b=await M.aparelho('B');await a.abre();await b.abre();M.engole='A';await a.faz(ESTUDA.A);await dorme(500);await a.fecha();M.engole=false;ok('chegou lá',M.nuvem(),SO_A);
    await b.fecha();await b.abre();await dorme(1500);await b.faz(ESTUDA.B);await dorme(1200);await a.abre();await dorme(3500);ok('nuvem',M.nuvem(),TUDO);ok('tela A',await a.ve(),TUDO);},
  'apagar, tirar tempo e desmarcar':async(M,ok)=>{const s=M.cru();s.tempoAjustes=[{id:'a0',seg:1}];const a=await M.aparelho('A'),b=await M.aparelho('B');await a.abre();await b.abre();await a.rede(false);
    await a.faz(()=>{delete db.flashcards.f2;db.topics.k1[0].subtopics=db.topics.k1[0].subtopics.filter(x=>x.id!=='s4');db.sessions[DIA]-=200;db.lifetimeSeconds-=200;db.tempoAjustes.push({id:'aj1',seg:-200});saveDB();saveFlush();});await dorme(300);await a.fecha();
    await b.faz(ESTUDA.B);await b.faz(()=>{delete db.roteiro.s.velho;saveDB();saveFlush();});await dorme(1200);await a.abre();await dorme(3500);
    for(const [n,d] of [['nuvem',M.cru()],['tela A',await a.faz(()=>JSON.parse(JSON.stringify(db)))]])ok(n,{f2:!!d.flashcards.f2,fB:!!d.flashcards.fB,s4:d.topics.k1[0].subtopics.some(x=>x.id==='s4'),s1:!!d.topics.k1[0].subtopics.find(x=>x.id==='s1').studied,tempo:d.sessions[HOJE],total:d.lifetimeSeconds,aj:d.tempoAjustes.length,velho:!!d.roteiro.s.velho},
      {f2:false,fB:true,s4:false,s1:true,tempo:800,total:5200,aj:2,velho:false});},
  'cópia guardada pela versão anterior':async(M,ok)=>{const a=await M.aparelho('A');await a.abre();await a.faz(async()=>{cacheLocalSujo=false;clearTimeout(cacheLocalTimer);window.pendParaCopia=()=>null;gravarCacheLocalAgora();});await dorme(500);await a.pg.close();await a.abre();await a.faz(ESTUDA.A);await dorme(1500);
    ok('nuvem',M.nuvem(),SO_A);ok('tela',await a.ve(),SO_A);},
  'iPad acorda com a conexão morta e já estuda':async(M,ok)=>{const a=await M.aparelho('A'),b=await M.aparelho('B');await a.abre();await b.abre();a.net=false;await b.faz(ESTUDA.B);await dorme(1200);
    if(a.socks){a.socks.forEach(c=>{c.morto=true;});a.net=true;}await a.faz(()=>{syncEscondidoEm=Date.now()-60000;syncRevalidar('visivel');});await a.faz(ESTUDA.A);await dorme(6000);ok('nuvem',M.nuvem(),TUDO);ok('tela A',await a.ve(),TUDO);ok('tela B',await b.ve(),TUDO);},
  'sinal cai no meio do envio, sem o aparelho perceber':async(M,ok)=>{const a=await M.aparelho('A'),b=await M.aparelho('B');await a.abre();await b.abre();a.net=false;await a.faz(ESTUDA.A);await dorme(500);await b.faz(ESTUDA.B);await dorme(1200);
    await a.rede(false);await a.rede(true);await dorme(7000);ok('nuvem',M.nuvem(),TUDO);ok('tela A',await a.ve(),TUDO);ok('tela B',await b.ve(),TUDO);ok('recusou',{n:M.negou>0},{n:true});},
  'o mesmo, aberto pela cópia (econômico)':async(M,ok)=>{const a=await M.aparelho('A'),b=await M.aparelho('B');await a.abre();await a.fecha();await a.abre();await b.abre();a.net=false;await a.faz(ESTUDA.A);await dorme(500);await b.faz(ESTUDA.B);await dorme(1200);
    await a.rede(false);await a.rede(true);await dorme(8000);ok('nuvem',M.nuvem(),TUDO);ok('tela A',await a.ve(),TUDO);ok('tela B',await b.ve(),TUDO);},
  'chegou, a resposta se perdeu e o Firebase repete':async(M,ok)=>{const a=await M.aparelho('A'),b=await M.aparelho('B');await a.abre();await b.abre();M.engole='A';await a.faz(ESTUDA.A);await dorme(500);M.engole=false;await a.rede(false);await a.rede(true);await dorme(4000);ok('uma vez só',M.nuvem(),SO_A);
    await b.faz(ESTUDA.B);await dorme(3000);ok('nuvem',M.nuvem(),TUDO);ok('tela A',await a.ve(),TUDO);ok('tela B',await b.ve(),TUDO);},
  'os dois gravam no mesmo segundo':async(M,ok)=>{const a=await M.aparelho('A'),b=await M.aparelho('B');await a.abre();await b.abre();M.lento='A';await Promise.all([a.faz(ESTUDA.A),b.faz(ESTUDA.B)]);await dorme(500);M.lento=null;await dorme(6000);ok('nuvem',M.nuvem(),TUDO);ok('tela A',await a.ve(),TUDO);ok('tela B',await b.ve(),TUDO);},
  'cidade no Estudo 3D: um sem internet, outro estudando':async(M,ok)=>{const a=await M.aparelho('A'),b=await M.aparelho('B');await a.abre();await b.abre();
    const estuda=(ap,t,q)=>ap.faz(async([t,q])=>{const d=await e3Prog('j1');const s=JSON.parse(d.k||'{"t":{},"moedas":0}');s.t[t]={v:[0,1],q:{[q]:1}};window._a=window._a||{id:'j1',lido:d};const raw={k:JSON.stringify(s)};e3Mudou(window._a,raw,JSON.stringify(raw));e3Subir('j1');},[t,q]);
    const temas=async ap=>Object.keys(JSON.parse((await ap.faz(()=>e3Prog('j1'))).k).t).join();
    await estuda(a,'1','0');await dorme(1500);await a.rede(false);await estuda(a,'2','0');await dorme(300);await estuda(b,'3','0');await dorme(1500);await a.fecha();await a.abre();
    ok('A vê os três',{t:await temas(a)},{t:'1,2,3'});await dorme(3500);ok('nuvem',{t:Object.keys(JSON.parse(JSON.parse(ler(M.raiz,'users/U1/vdn_3d_prog/j1').d).k).t).join()},{t:'1,2,3'});ok('B vê os três',{t:await temas(b)},{t:'1,2,3'});},
  'cidade aberta nos dois ao mesmo tempo':async(M,ok)=>{const a=await M.aparelho('A'),b=await M.aparelho('B');await a.abre();await b.abre();
    for(const x of [a,b])await x.faz(async()=>{window._d=await e3Prog('j1');window._s={t:{}};window._a={id:'j1',lido:window._d};window.le=t=>{_s.t[t]={v:[0]};const raw={k:JSON.stringify(_s)};e3Mudou(_a,raw,JSON.stringify(raw));e3Subir('j1');};});
    for(const [x,t] of [[a,1],[b,2],[a,3],[b,4],[a,5]]){await x.faz(t=>le(t),t);await dorme(400);}await dorme(4500);
    ok('nuvem',{t:Object.keys(JSON.parse(JSON.parse(ler(M.raiz,'users/U1/vdn_3d_prog/j1').d).k).t).join()},{t:'1,2,3,4,5'});},
  'juntar: Gran, cidade, listas e textos':async(M,ok)=>{const a=await M.aparelho('A');await a.abre();const r=await a.faz(()=>{
      const J=x=>JSON.parse(JSON.stringify(x));clearTimeout(saveTimeout);
      Object.assign(db,{gran:{em:1,desde:'2026-12-01',c:{[DIA]:[10,8]},m:{[DIA]:[0,0]}},granDias:{[DIA]:{q:10,a:8,d:{},s:{}}},jogoQ:{[DIA]:{n:0,c:0,t:{},b:{}}},questoesPorDia:{[DIA]:{n:10,c:8,x:2}},goalHitDays:['x1'],fcReviewLog:[{date:DIA,ok:true}],
        roteiro:{plan:'fiscal',s:{},g:{t1:{[DIA]:{q:5,a:4}}},h:[0,2,2,2,2,2,0]},revReinosFora:[],dailyActivity:{[DIA]:{kingdoms:['k1'],flashcard:false}},redacoes:[{id:'r1',texto:'velho'}]});
      const b=syncMapaDe(db,false),s=J(db);
      // aqui: Gran leu 20, 3 à mão, cidade 4 num tema
      db.granDias[DIA]={q:20,a:15,d:{},s:{}};db.jogoQ[DIA]={n:4,c:3,t:{7:[4,3]},b:{}};db.gran.m[DIA]=[3,2];db.gran.c[DIA]=[17,13];db.questoesPorDia[DIA]={n:24,c:18,x:6};
      db.goalHitDays.push('x2');db.fcReviewLog.push({date:DIA,ok:true});db.roteiro.g.t1[DIA]={q:8,a:6};db.dailyActivity[DIA].kingdoms.push('k2');db.redacoes[0].texto='daqui';db.lastModified=2000;db.revReinosFora=['z'];
      // lá: Gran leu 30, cidade 6 em outro tema
      s.granDias[DIA]={q:30,a:21,d:{},s:{}};s.jogoQ[DIA]={n:6,c:6,t:{9:[6,6]},b:{}};s.gran.c[DIA]=[30,21];s.questoesPorDia[DIA]={n:36,c:27,x:9};
      s.goalHitDays.push('x3');s.fcReviewLog.push({date:DIA,ok:true});s.roteiro.g.t1[DIA]={q:7,a:6};s.dailyActivity[DIA]={kingdoms:['k1','k3'],flashcard:true};s.redacoes[0].texto='de la';s.redacoes.push({id:'r2',texto:'n'});s.lastModified=3000;s.examDate='2027-03-07';delete s.revReinosFora;
      juntarComServidor(b,s);
      return{q:db.questoesPorDia[DIA],gran:db.granDias[DIA].q,cid:db.jogoQ[DIA].n,metas:db.goalHitDays.join(),log:db.fcReviewLog.length,g:db.roteiro.g.t1[DIA],h:db.roteiro.h,ativ:db.dailyActivity[DIA].kingdoms.slice().sort().join(),fc:db.dailyActivity[DIA].flashcard,red:db.redacoes.map(x=>x.texto).join(),prova:db.examDate,fora:db.revReinosFora};});
    ok('resultado',r,{q:{n:40,c:30,x:10},gran:30,cid:10,metas:'x1,x3,x2',log:3,g:{q:10,a:8},h:[0,2,2,2,2,2,0],ativ:'k1,k2,k3',fc:true,red:'de la,n',prova:'2027-03-07',fora:['z']});},
  'os dois com internet ao mesmo tempo':async(M,ok)=>{const a=await M.aparelho('A'),b=await M.aparelho('B');await a.abre();await b.abre();await a.faz(ESTUDA.A);await dorme(1500);await b.faz(ESTUDA.B);await dorme(2500);ok('nuvem',M.nuvem(),TUDO);ok('tela A',await a.ve(),TUDO);ok('tela B',await b.ve(),TUDO);},
};
(async()=>{
  const b=await chromium.launch(EMU?{args:['--disable-features=LocalNetworkAccessChecks']}:{}),filtro=process.argv[2]||'';let ruim=0,certo=0;
  const nomes=Object.keys(CASOS).filter(n=>n.includes(filtro)),fila=nomes.slice(),saida={};
  await Promise.all([1,2,3,4].map(async()=>{while(fila.length){const n=fila.shift(),M=mundo(b,limpaSeed()),l=saida[n]=[];if(EMU){M.regra=!process.env.SEM_REGRA;await mundoReal(M,b);}
    try{await CASOS[n](M,(q,r,e)=>{if(EMU&&/baixou|recusou/.test(q))return;const d=dif(r,e);if(d.length)l.push(q+' → '+d.join('; '));else certo++;});}catch(e){l.push('quebrou: '+String(e).slice(0,300));}
    if(M.erros.length)l.push('erro na página: '+[...new Set(M.erros)].slice(0,3).join(' | '));await M.fim();}}));
  nomes.forEach(n=>{const l=saida[n];ruim+=l.length;console.log((l.length?'✗ ':'✓ ')+n+l.map(x=>'\n    '+x).join(''));});
  console.log(`\n${certo} conferências certas, ${ruim} erradas`);await b.close();process.exit(ruim?1:0);
})();
function limpaSeed(){const r={};aplicar(r,{t:'set',p:'x',v:base()});return r.x;}
