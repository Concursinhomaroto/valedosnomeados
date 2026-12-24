# -*- coding: utf-8 -*-
# Questões feitas no iPad: o favorito lê o desempenho na página do Gran e volta para o app com os números no endereço.
import asyncio, sys
sys.path.insert(0,'.')
from urllib.parse import unquote
from test_sala import async_playwright, setup_page, make_seed, real_errors, BASE

GRAN='https://questoes.grancursosonline.com.br/'
# Página do Gran de mentira, com o mesmo $nuxt.$axios que a de verdade expõe
FALSO="""<meta charset=utf-8><body><script>
window.pedidos=[];window.erro=0;window.logado=true;
const dia=n=>{const d=new Date(Date.now()-n*864e5);return[d.getDate(),d.getMonth()+1].map(x=>String(x).padStart(2,'0')).join('/')+'/'+d.getFullYear();};
const iso=n=>dia(n).split('/').reverse().join('-');
window.$nuxt={$store:{state:{auth:{get loggedIn(){return logado;}}}},$axios:{get:async u=>{pedidos.push(u);
  if(erro){const e=new Error('x');e.response={status:erro};throw e;}
  let d=[];const hoje=u.includes(iso(0));
  if(u.includes('?dias='))d=[{dia:dia(1),respondidas:'5',acertos:'3'},{dia:dia(0),respondidas:window.qHoje||12,acertos:'11'},{dia:dia(2),respondidas:0,acertos:0}];
  else if(u.includes('/disciplina'))d=[{id:403587,nome:'Língua Portuguesa',total:hoje?(window.qHoje||12):5,acerto:hoje?11:3}];
  else if(u.includes('/403587/arvore'))d=[{id:403682,nome:'Crase “à” ção',total:hoje?(window.qHoje||12):5,acerto:hoje?11:3}];
  return{data:{data:d}};}}};
</script>"""

async def main():
    async with async_playwright() as p:
        seed=make_seed({'studyNickname':'Leo','gran':{'em':1,'desde':'2026-01-01','k':'chave1'},
          'kingdoms':[{'id':'k1','name':'Português','icon':'📘','color':'#22d3ee'}],
          'topics':{'k1':[{'id':'t1','name':'Sintaxe','icon':'📘','subtopics':[{'id':'cra','name':'Crase','priority':70,'studied':True}]}]}})
        b,page,errs=await setup_page(p,seed)
        cod=await page.evaluate("()=>granFavoritoTexto()")
        assert cod.startswith('javascript:') and '\n' not in cod and ' ' not in cod
        js=unquote(cod[11:]); print('tamanho do favorito',len(cod))
        await page.context.grant_permissions(['clipboard-read','clipboard-write'])
        await page.evaluate("()=>{showScreen('questoes');granIpadModal();}")
        await page.screenshot(path='/tmp/an/ip_modal.png')
        await page.set_viewport_size({'width':390,'height':844}); await page.wait_for_timeout(300)
        await page.screenshot(path='/tmp/an/ip_cel.png')

        ctx=await b.new_context(viewport={'width':820,'height':700}); g=await ctx.new_page(); ido=[]
        await g.route('**/*',lambda r:r.fulfill(content_type='text/html',body=FALSO if 'grancursos' in r.request.url else '<body>vale'))
        txt="()=>document.getElementById('vdn-env').innerText"

        print('=== A) fora do Gran abre o Gran; sem conta avisa; erro avisa ===')
        await g.goto('https://exemplo.com/'); await g.evaluate(js); await g.wait_for_url(GRAN+'**')
        await g.evaluate("()=>{logado=false;window._st=setTimeout;window.setTimeout=(f,n)=>_st(f,n/20)}"); await g.evaluate(js); await g.wait_for_timeout(1800); assert 'Entre na sua conta' in await g.evaluate(txt)
        await g.evaluate("()=>{window._n=$nuxt;$nuxt=undefined}"); await g.evaluate(js); await g.wait_for_timeout(400); assert 'Esperando o Gran' in await g.evaluate(txt)
        await g.wait_for_timeout(5000); t=await g.evaluate(txt); assert 'não terminou de abrir' in t and 'Abrir o Painel do Gran' in t,t
        await g.evaluate("()=>{logado=true;erro=500}"); await g.evaluate(js); await g.wait_for_timeout(200); await g.evaluate("()=>{$nuxt=_n}"); await g.wait_for_timeout(300)
        assert 'não respondeu' in await g.evaluate(txt); await g.evaluate("()=>{window.setTimeout=_st}")
        await g.evaluate("()=>{logado=true;erro=401}"); await g.evaluate(js); await g.wait_for_timeout(300); assert 'Entre na sua conta' in await g.evaluate(txt)
        await g.evaluate("()=>{erro=500}"); await g.evaluate(js); await g.wait_for_timeout(300); assert 'não respondeu' in await g.evaluate(txt)

        print('=== B) lê, mostra e envia ===')
        await g.evaluate("()=>{erro=0;pedidos=[]}"); await g.evaluate(js); await g.wait_for_timeout(1800)
        t=await g.evaluate(txt); assert '17 questões lidas, em 2 dias' in t,t
        assert await g.evaluate("()=>pedidos.length")==5
        await g.screenshot(path='/tmp/an/ip_gran.png')
        await g.click('text=Enviar para o Vale'); await g.wait_for_url('https://valedosnomeados.com.br/**')
        h1='#'+g.url.split('#')[1]; assert g.url.startswith('https://valedosnomeados.com.br/app/#gran='),g.url

        print('=== C) de novo sem nada novo; depois só o dia que mudou ===')
        await g.goto(GRAN); await g.evaluate(js); await g.wait_for_timeout(600); assert 'Nenhuma questão nova' in await g.evaluate(txt)
        await g.evaluate("()=>{qHoje=20}"); await g.evaluate(js); await g.wait_for_timeout(1200)
        t=await g.evaluate(txt); assert '20 questões lidas, em 1 dia.' in t,t

        print('=== D) o app recebe, limpa o endereço e não conta em dobro ===')
        await page.goto('about:blank'); await page.goto(BASE+h1)
        assert '#' not in page.url
        await page.wait_for_timeout(6000)
        est="()=>{const T=todayStr(),O=addDays(T,-1);return [db.granDias[T],db.granDias[O].q,db.questoesPorDia[T].n,db.granNomes['403682'],localStorage.getItem('vdn_gran_ipad'),(document.querySelector('.screen.active')||{}).id];}"
        r=await page.evaluate(est)
        assert r==[{'q':12,'a':11,'d':{'403587':[12,11]},'s':{'403682':[12,11]}},5,12,'Crase “à” ção',None,'screen-questoes'],r
        r=await page.evaluate("async(h)=>{localStorage.setItem('vdn_gran_ipad',h);granDoIpad();return db.questoesPorDia[todayStr()].n;}",h1[6:]); assert r==12,r

        print('=== E) chave de outra conta ou texto estragado não entra ===')
        r=await page.evaluate("""()=>{const T=todayStr(),b=o=>btoa(JSON.stringify(o)).replace(/=+$/,'').replace(/\\+/g,'-').replace(/\\//g,'_');
          localStorage.setItem('vdn_gran_ipad',b({k:'outra',dias:{[T]:{q:900,a:900,m:{},s:{}}}})+'.lixo');granDoIpad();return [db.questoesPorDia[T].n,localStorage.getItem('vdn_gran_ipad')];}""")
        assert r==[12,None],r
        e=real_errors(errs); assert not e,e
        await b.close(); print('TUDO OK')
asyncio.run(main())
