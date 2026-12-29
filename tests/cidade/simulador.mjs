// Dois aparelhos de um comprador contra o Worker de verdade (loja/worker-vdn-loja.js) com KV e R2 de mentira. Nada sai para a internet.
// node tests/cidade/progresso.mjs            testa os arquivos como estão
// node tests/cidade/progresso.mjs velho      testa a versão do último commit, para comparar
// REAL=/caminho/cidade-hu.html               usa o jogo de verdade no lugar do jogo de mentira
import fs from 'fs';import {createRequire} from 'module';import {execSync} from 'child_process';import crypto from 'crypto';
const {chromium}=createRequire(import.meta.url)('playwright');
const R=new URL('../../',import.meta.url).pathname;const velho=process.argv[2]==='velho';
const html=velho?execSync('git show HEAD:cidade.html',{cwd:R}).toString():fs.readFileSync(R+'cidade.html','utf8');
fs.writeFileSync('/tmp/vdn-worker-teste.mjs',velho?execSync('git show HEAD:loja/worker-vdn-loja.js',{cwd:R}):fs.readFileSync(R+'loja/worker-vdn-loja.js'));
const W=(await import('/tmp/vdn-worker-teste.mjs?'+Date.now())).default;
let desloca=0;                                     // para fingir outro dia
const agora=Date.now.bind(Date);Date.now=()=>agora()+desloca;
const st=new Map(),kv=new Map();
const o=(k,v)=>({key:k,...v,size:v.b.length,body:v.b,text:async()=>v.b.toString(),json:async()=>JSON.parse(v.b)});
const env={ADMIN_KEY:'x',PEDIDOS:{get:async k=>kv.get(k)??null,put:async(k,v)=>void kv.set(k,v),delete:async k=>void kv.delete(k),list:async()=>({keys:[]})},
 ARQUIVOS:{get:async k=>st.has(k)?o(k,st.get(k)):null,head:async k=>st.has(k)?o(k,st.get(k)):null,delete:async k=>void st.delete(k),
 list:async({prefix})=>({objects:[...st].filter(([k])=>k.startsWith(prefix)).map(([k,v])=>o(k,v))}),
 put:async(k,v,op={})=>{const a=st.get(k),c=op.onlyIf;if(c instanceof Headers?a:(c&&c.etagMatches&&(!a||a.etag!==c.etagMatches)))return null;
  const b=Buffer.from(v),x={b,etag:crypto.createHash('md5').update(b).update(String(Math.random())).digest('hex'),uploaded:new Date(Date.now()),customMetadata:op.customMetadata};st.set(k,x);return o(k,x);}}};
const ped='a'.repeat(32),K='tropicalia.hu.v1';
const zera=()=>{st.clear();kv.clear();const jogo=process.env.REAL?fs.readFileSync(process.env.REAL):Buffer.from('<html><head></head><body>jogo<script>onmessage=e=>localStorage.setItem("'+K+'",JSON.stringify(e.data))</script></body></html>');
 st.set('cidade-hu-brasil.html.gz',{b:jogo,etag:'j1',uploaded:new Date(),customMetadata:{bytes:String(jogo.length)}});
 kv.set('p:'+ped,JSON.stringify({id:ped,produto:'cidade-hu',pago:true,pagoEm:new Date().toISOString(),dias:365}));};
let corta=null;
const br=await chromium.launch();const erros=[];
async function aparelho(){const c=await br.newContext();
 await c.route('**/*',async r=>{const q=r.request(),u=new URL(q.url());
  if(u.protocol==='blob:')return r.continue();
  if(u.hostname.startsWith('vdn-loja')){
   if(corta==='antes'&&u.pathname.endsWith('progresso')&&q.method()==='GET')return r.abort();
   const x=await W.fetch(new Request(q.url(),{method:q.method(),headers:{Origin:'https://valedosnomeados.com.br'},body:q.method()==='POST'?q.postDataBuffer():undefined}),env);
   if(corta==='resposta'&&u.pathname.endsWith('progresso')&&q.method()==='POST')return r.abort();
   const h=Object.fromEntries(x.headers);delete h['content-encoding'];return r.fulfill({status:x.status,headers:h,body:Buffer.from(await x.arrayBuffer())});}
  if(/^\/cidade(\.html)?$/.test(u.pathname))return r.fulfill({contentType:'text/html',body:html});
  if(u.pathname.startsWith('/novidades/'))return r.fulfill({status:404,body:''});
  const f=R+u.pathname.slice(1);return fs.existsSync(f)&&u.pathname!=='/'?r.fulfill({path:f}):r.abort();});
 return c;}
async function abre(c){const p=await c.newPage();p.on('pageerror',e=>erros.push(String(e)));await p.goto('https://valedosnomeados.com.br/cidade.html?pedido='+ped);
 await p.waitForFunction(()=>document.getElementById('tela').hidden||document.querySelector('#miolo button'),null,{timeout:60000});return p;}
const joga=async(p,s)=>{await p.evaluate(s=>quadro.contentWindow.postMessage(s,'*'),s);await p.waitForTimeout(120);};
const manda=async p=>{await p.evaluate(()=>mandar());await p.waitForTimeout(150);};
const tem=p=>p.evaluate(K=>JSON.parse(P.d[K]||'{}'),K);
const serv=()=>{const x=st.get('progresso/'+ped+'.json');return x?JSON.parse(JSON.parse(x.b)[K]||'{}'):null;};
let ok=0,mal=0;const ve=(n,c,x)=>{c?ok++:mal++;console.log(c?'  certo ':'  ERRO  ',n,c?'':JSON.stringify(x));};
const S=()=>({nome:'Ana',xp:100,t:{1:{v:[0,1,2],q:{0:1,1:0}}},erro:{'1.1':0},rev:{1:{d:20000,n:0}},treino:{a:[5,5]},dia:{'2026-12-28':{1:[12,9,4]}},cr:{x:{},h:[0,60,60,60,60,60,120],dia:{d:20815,t:[1,2],r:[],s:0}},cenas:{plantao:{r:{4:'0100'}}},volta:{a:0,x:1,z:1,ts:5}});
const copia=x=>JSON.parse(JSON.stringify(x));
export {zera,aparelho,abre,joga,manda,tem,serv,ve,S,copia,st,br,erros,env,W,ped,K};
export const set=(k,v)=>{if(k==='corta')corta=v;else desloca=v;};export const fim=async()=>{await br.close();console.log(ok,'certos,',mal,'erros; pageerror:',erros.length,erros.slice(0,3));process.exit(mal?1:0);};
