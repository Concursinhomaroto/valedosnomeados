"""O "Meu dia" da cidade 3D mostra exatamente o Para fazer hoje do Painel, e o que é estudado lá vira feito nos dois lados."""
import asyncio,sys,os,json
sys.path.insert(0,os.path.dirname(__file__))
from test_sala import async_playwright, setup_page, real_errors
from test_jogo_marca import seed
# jogo de mentira com 600 temas: o do dia fica na posição que a tabela #jogo-vinculos diz
HTML="""<!doctype html><html><head><title>Cidade</title></head><body><nav id="menu"><button data-p="busca">Assuntos</button></nav><div id="vdn-miss"><div class="vm-t">Plantão do dia</div><div class="vm-t">Missões 0 de 9</div></div><div id="m"></div><script>
const c=Array(10).fill({t:'x'}),q=Array(20).fill({s:'x'}),S={t:{},rev:{}};const T=[...Array(600)].map((_,i)=>({i,t:'Tema '+i,c,q}));T[12].t='Lei 5.905/1973: Cofen e Corens';
window.__vdnAbre=i=>{window.aberto=i};window.__app={T,S,modo:'mundo',est:t=>{const v=((S.t[t.i]||{}).v||[]).length;return{v,n:10,r:0,ok:0,pronto:false,ini:v>0}},vaiAba(){},
 modal:(t,f)=>{const m=document.getElementById('m');m.innerHTML='';f(m)},X:{nP:{},ie:s=>s,ze:s=>s,qi(){}}};
window.poe=()=>localStorage.setItem('hospital3d.v1',JSON.stringify(S));</script></body></html>"""
async def main():
    async with async_playwright() as p:
        s=seed();s['roteiro']['h']=[120]*7
        b,page,errs=await setup_page(p,s)
        # um dia com tema que existe na cidade, seja qual for a data do teste
        await page.evaluate("()=>{db.roteiro.hd=todayStr();db.roteiro.adi={fenf01:todayStr()}}")
        i=await page.evaluate("async h=>{showScreen('estudo3d');await e3Adicionar([new File([h],'Cidade.html',{type:'text/html'})]);return e3Lista()[0].id}",HTML)
        await page.evaluate("i=>e3Abrir(i)",i);await page.wait_for_function("()=>e3Aberto&&e3Aberto.ok&&e3Aberto.temas",timeout=9000)
        f=next(f for f in page.frames if f!=page.main_frame and f.url.startswith('blob:'))
        await f.wait_for_function("()=>window.__vdnMeuDia&&__vdnMeuDia.dados&&document.querySelector('.vd-q')",timeout=9000)
        print('=== A) a mesma lista dos dois lados ===')
        # o que o Painel manda fazer, na mesma ordem
        a=await page.evaluate("()=>p3Dia().ps.map(x=>[x.tipo,!!x.ok])");c=await f.evaluate("()=>__vdnMeuDia.passos().map(x=>[x.k,x.ok])")
        assert a==c and a,(a,c)
        assert await f.evaluate("()=>document.querySelector('#menu').firstChild.dataset.p")=='dia'
        print('=== B) o botão volta quando o jogo redesenha o menu ===')
        await f.evaluate("()=>{document.querySelector('#menu').innerHTML='<button>x</button>'}");await page.wait_for_timeout(100)
        assert await f.evaluate("()=>!!document.querySelector('#menu [data-p=dia]')")
        print('=== C) estudar o tema na cidade marca nos dois ===')
        g=await f.evaluate("()=>{const p=__vdnMeuDia.passos().find(p=>p.k==='tema'&&p.g.includes(12));if(!p)return [0,__vdnMeuDia.passos().map(p=>[p.t,p.g])];__vdnMeuDia.acao(p)[1]();return [p.t,window.aberto]}")
        assert g and g[1]==12,g
        await f.evaluate("()=>{__app.S.t[12]={v:[0,1,2,3,4,5,6,7,8,9]};poe()}");await page.wait_for_timeout(2500)
        r=await page.evaluate("t=>p3Dia().ps.find(x=>x.t===t).ok",g[0]);assert r
        assert await f.evaluate("t=>__vdnMeuDia.passos().find(x=>x.t===t).ok",g[0])
        print('=== D) as telas abrem ===')
        await f.evaluate("()=>document.querySelector('.vd-q button').click()");assert 'passos feitos' in await f.inner_text('#m')
        await f.evaluate("()=>document.querySelector('[data-ab=s]').click()");assert await f.evaluate("()=>document.querySelectorAll('.vd-s').length")>0
        print('=== E) as revisões: fila do dia e próximas no cronograma da cidade ===')
        await page.evaluate("""()=>{const T=todayStr(),p=(id,d)=>{const s=simFindSub(id);s.studied=true;s.studiedAt=addDays(T,-20);(db.jogo=db.jogo||{}).f={...((db.jogo||{}).f||{}),[id]:1};db.revisions[id]=[{date:d,completed:false}];};
          p('etica',addDays(T,-3));p('neg',addDays(T,2));saveDB();e3MandarDia(document.getElementById('e3-quadro'));}""")
        await f.wait_for_function("()=>__vdnMeuDia.dados.rv.l.some(x=>/564/.test(x[0]))",timeout=5000)
        d=await f.evaluate("()=>[__vdnMeuDia.dados.rv.l.find(x=>/564/.test(x[0])),__vdnMeuDia.dados.s.filter(x=>x.r.some(y=>/Negra/.test(y[0]))).map(x=>x.d)]")
        assert d[0][1]==[14] or len(d[0][1])>0 and d[0][3]==3,d
        assert d[1]==[await page.evaluate("()=>addDays(todayStr(),2)")],d
        await f.evaluate("()=>{document.querySelector('.vd-q button').click();document.querySelector('[data-ab=r]').click()}")
        t=await f.inner_text('#m');assert '564/2017' in t and 'atrasada há 3 dias' in t,t
        await f.evaluate("()=>{window.aberto=null;[...document.querySelectorAll('.vd-rv')].find(x=>/564/.test(x.innerText)).querySelector('[data-l]').click()}")
        assert await f.evaluate("()=>window.aberto")==d[0][1][0]
        await f.evaluate("()=>document.querySelector('.vd-q button').click()");await f.evaluate("()=>document.querySelector('[data-ab=s]').click()")
        assert 'Negra' in await f.evaluate("()=>[...document.querySelectorAll('.vd-rd')].map(x=>x.textContent).join()")
        print('=== F) da fila da plataforma direto para a aula ===')
        await page.evaluate("()=>{e3Fechar();closeModal();showScreen('revisions')}");await page.wait_for_timeout(400)
        assert await page.evaluate("()=>{const e=[...document.querySelectorAll('#revisions-list .rev-item')].find(x=>/564/.test(x.innerText)).querySelector('.bt-cid');e.click();return !!e3Aberto}")
        await page.wait_for_function("()=>e3Aberto&&e3Aberto.ok&&e3Aberto.temas",timeout=9000)
        f=next(f for f in page.frames if f!=page.main_frame and f.url.startswith('blob:'))
        await f.wait_for_function("n=>window.aberto===n",arg=d[0][1][0],timeout=9000)
        # sem a cidade na conta, nenhum botão
        assert await page.evaluate("()=>{const g=db.estudo3d;db.estudo3d={};const r=revCidadeBt([14],'');db.estudo3d=g;return r}")==''
        print('=== G) revisões do Roteiro: lista própria, uma linha por tema, e o tópico igual não repete nas gerais ===')
        r=await page.evaluate("""()=>{const T=todayStr(),p=(id,d)=>{const s=simFindSub(id);s.studied=true;s.studiedAt=addDays(T,-20);db.jogo.f[id]=1;db.revisions[id]=[{date:d,completed:false}];};
          db.roteiro.s.fenf04={d:addDays(T,-8)};p('crase',T);saveDB();renderRevisions();e3MandarDia(document.getElementById('e3-quadro'));const s=revSeparar();
          return [s.todas.filter(x=>x.id==='fenf04').map(x=>x.ns),s.gerais.map(x=>x.sub.id),(s.de.fenf04||[]).map(x=>x.id),document.getElementById('rev-roteiro').innerText]}""")
        assert r[0]==[[1,7]] and 'crase' in r[1] and 'etica' not in r[1] and r[2]==['etica'] and 'vale também para' in r[3],r
        await f.wait_for_function("()=>__vdnMeuDia.dados.rv.o.some(x=>x[4]==='fenf04')",timeout=5000)
        await f.evaluate("()=>{document.querySelector('.vd-q button').click();document.querySelector('[data-ab=r]').click()}")
        t=await f.inner_text('#m');assert 'Crase' in t and '564' not in t,t
        await f.evaluate("()=>document.querySelector('[data-ab=o]').click()")
        t=await f.inner_text('#m');assert 'revisão de 1 dia e 7 dias' in t,t
        n=await f.evaluate("()=>document.querySelectorAll('.vd-rv').length")
        await f.evaluate("()=>document.querySelectorAll('.vd-rv')[__vdnMeuDia.dados.rv.o.findIndex(x=>x[4]==='fenf04')].querySelector('[data-f]').click()")
        await page.wait_for_timeout(600)
        r=await page.evaluate("()=>[Object.keys(db.roteiro.r.fenf04),db.revisions.etica.filter(x=>!x.completed).map(x=>x.date>todayStr()),db.granBaixas.find(b=>b.i==='etica').rt]")
        assert r==[['1','7'],[True],'fenf04'],r
        assert await f.evaluate("()=>document.querySelectorAll('.vd-rv').length")==n-1   # a tela se refaz sozinha
        await page.evaluate("()=>granDesfazer('etica')")
        assert await page.evaluate("()=>revSeparar().gerais.some(x=>x.sub.id==='etica')")
        assert not real_errors(errs),errs
        print('TUDO OK');await b.close()
asyncio.run(main())
