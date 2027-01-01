// Loja: o Pix não some quando a página recarrega, e a origem da visita chega ao pedido.
// Worker de verdade com KV e Mercado Pago de mentira. Nada sai para a internet. Uso: node tests/e2e/loja_pix_recarrega.cjs
const fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const R=path.join(__dirname,'../..'),B='https://valedosnomeados.com.br',W='https://vdn-loja.nomeadodescomplicado.workers.dev';
let n=0;const ok=(c,t)=>{n++;console.log((c?'ok   ':'FALHA ')+t);if(!c)process.exitCode=1;};
(async()=>{
  fs.writeFileSync('/tmp/vdn-loja-teste.mjs',fs.readFileSync(R+'/loja/worker-vdn-loja.js'));
  const worker=(await import('/tmp/vdn-loja-teste.mjs')).default;
  const kv=new Map(),pg=new Map();let ref='';
  const env={MP_ACCESS_TOKEN:'x',ADMIN_KEY:'k',PEDIDOS:{get:async k=>kv.get(k)||null,put:async(k,v)=>void kv.set(k,v),delete:async k=>void kv.delete(k),
    list:async({prefix})=>({keys:[...kv.keys()].filter(k=>k.startsWith(prefix)).map(name=>({name}))})}};
  globalThis.fetch=async(u,o={})=>{ // Mercado Pago de mentira
    if(!String(u).startsWith('https://api.mercadopago.com/'))throw Error('rede: '+u);
    if(o.method==='POST'){const b=JSON.parse(o.body),id=pg.size+1;ref=b.external_reference;pg.set(String(id),{id,status:'pending',...b});
      return Response.json({id,point_of_interaction:{transaction_data:{qr_code:'PIX-COPIA-'+id,qr_code_base64:'iVBORw0KGgo='}}});}
    return Response.json(pg.get(String(u).split('/').pop()));};
  const b=await chromium.launch();let foraDoAr=false;
  const novo=async(extra={})=>{const c=await b.newContext({viewport:{width:390,height:844},...extra});const erros=[];
    await c.route('**/*',async r=>{const u=new URL(r.request().url());
      if(u.origin===W){if(foraDoAr)return r.abort();const q=r.request();const s=await worker.fetch(new Request(q.url(),{method:q.method(),headers:{Origin:B},body:q.postData()||undefined}),env);
        return r.fulfill({status:s.status,headers:Object.fromEntries(s.headers),body:Buffer.from(await s.arrayBuffer())});}
      if(u.origin!==B)return r.abort();
      let f=R+u.pathname;if(f.endsWith('/'))f+='index.html';if(!fs.existsSync(f)||fs.statSync(f).isDirectory())f+='.html'; // existe a pasta loja/ e a página loja.html
      return fs.existsSync(f)?r.fulfill({path:f}):r.fulfill({status:404});});
    const p=await c.newPage();p.on('pageerror',e=>erros.push(e.message));p.erros=erros;return p;};
  const comprar=async p=>{await p.fill('#nome','Ana Teste');await p.fill('#email','ana@exemplo.com');await p.click('#b-gerar');await p.waitForSelector('#s-pagar:not([hidden])');};
  const vendas=async()=>(await worker.fetch(new Request(W+'/vendas?adminKey=k'),env)).json();

  const p=await novo();
  await p.goto(B+'/cidades?utm_source=meta&utm_medium=pago&utm_campaign=conselhos-teste&utm_content=passeio%20<b>');
  await p.click('a[href="loja?p=cidade-conselhos"]');await p.waitForSelector('#s-produto:not([hidden])');await comprar(p);
  const copia=await p.inputValue('#copia');const pedido=new URL(p.url()).searchParams.get('pedido');
  await p.reload();await p.waitForSelector('#s-pagar:not([hidden])');
  ok(await p.inputValue('#copia')===copia,'recarregou com o Pix pendente: o mesmo código volta');
  foraDoAr=true;await p.reload();await p.waitForSelector('#s-pagar:not([hidden])');ok(true,'recarregou sem internet na loja: o código continua na tela');foraDoAr=false;
  const o=await novo();await o.goto(B+'/loja?pedido='+pedido);await o.waitForSelector('#s-espera:not([hidden])');
  ok((await o.getAttribute('#e-novo','href'))==='loja?p=cidade-conselhos','outro navegador, sem o código: espera e oferece outro Pix da mesma cidade');
  if(process.env.FOTO)await o.screenshot({path:process.env.FOTO});
  await p.evaluate(()=>{const g=JSON.parse(localStorage.vdn_pix);g.ate=Date.now()-1;localStorage.vdn_pix=JSON.stringify(g);});
  await p.waitForSelector('#s-espera:not([hidden])',{timeout:9000});ok(true,'Pix venceu com a página aberta: some o código vencido');
  pg.get('1').status='approved';
  await p.waitForSelector('#s-baixar:not([hidden])',{timeout:9000});await o.waitForSelector('#s-baixar:not([hidden])',{timeout:9000});
  ok((await p.getAttribute('#lista a','href'))==='cidade?pedido='+pedido,'pagou: as duas páginas liberam a cidade sozinhas');
  ok(await p.evaluate(()=>localStorage.vdn_pix===undefined),'código guardado é apagado depois do pagamento');
  let v=await vendas();ok(JSON.stringify(v[0].origem)==='{"source":"meta","medium":"pago","campaign":"conselhos-teste","content":"passeio b"}','venda mostra o anúncio de origem, sem sinais estranhos: '+JSON.stringify(v[0].origem));
  const i=await novo({userAgent:'Mozilla/5.0 (iPhone) Instagram 400.0'});
  await i.goto(B+'/loja?p=cofen');await i.waitForSelector('#s-produto:not([hidden])');await comprar(i);pg.get('2').status='approved';
  await i.waitForSelector('#s-baixar:not([hidden])',{timeout:9000});v=await vendas();
  ok(v.some(x=>x.produto==='cofen'&&x.origem.source==='instagram'),'PDF comprado pelo Instagram sem etiqueta: origem instagram');
  await o.goto(B+'/loja?pedido='+'0'.repeat(32));await o.waitForSelector('#s-erro:not([hidden])');ok((await o.textContent('#m-erro'))==='Pedido não encontrado.','pedido que não existe continua avisando');
  const s=await worker.fetch(new Request(W+'/criar',{method:'POST',body:JSON.stringify({produto:'cofen',nome:'A',email:'a@b.co',origem:'lixo'})}),env);
  ok(s.status===200&&!('origem' in JSON.parse(kv.get('p:'+(await s.json()).pedido))),'origem inválida não atrapalha a compra');
  for(const f of ['','hu','quiz','cronograma-ebserh'])await i.goto(B+'/'+f);
  ok(!p.erros.length&&!o.erros.length&&!i.erros.length,'sem erro de página '+[...p.erros,...o.erros,...i.erros]);
  await b.close();console.log(n+' casos');
})().catch(e=>{console.error(e);process.exit(1)});
