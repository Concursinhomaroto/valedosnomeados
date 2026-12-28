# Celular (v390): quem acabou de assinar não pode ver botão de prova cortado, nem ser mandado treinar "ponto fraco" sem ter estudado;
# e o fluxograma abre em lista de leitura, com o desenho a um toque.
import asyncio, sys
sys.path.insert(0,'.')
from test_sala import async_playwright, setup_page, make_seed, real_errors
from test_gran_ligado import seed as cheio

async def main():
    async with async_playwright() as p:
        b,pg,er=await setup_page(p, make_seed())
        await pg.set_viewport_size({'width':390,'height':844})
        r=await pg.evaluate("""()=>{closeModal();onboardStep=1;renderOnboardStep();
          return [...document.querySelectorAll('#modal button')].filter(e=>e.getBoundingClientRect().right>innerWidth-8||e.scrollWidth>e.clientWidth+1).length}""")
        assert r==0, f'{r} botões cortados na primeira tela'
        for pl in ('ebserh','corendf','geral'):
            r=await pg.evaluate("""pl=>{closeModal();db.roteiro={plan:pl,ini:todayStr(),s:{},r:{},k:{},g:{},m:{}};showScreen('dashboard');renderDashboard();
              return {agora:document.querySelector('#p3-agora .p3-ag-tit').textContent,tipos:p3Hoje().l.map(x=>x.tipo)}}""",pl)
            print(pl,r)
            assert 'tema' in r['tipos'], f'{pl}: conta nova abriu sem nenhum tema'
            assert 'fracos' not in r['agora'] and 'em dia' not in r['agora'], f'{pl}: primeiro passo errado: {r["agora"]}'
        assert not real_errors(er), er
        await b.close()
        b,pg,er=await setup_page(p, cheio())
        await pg.set_viewport_size({'width':390,'height':844})
        src=open('test_fluxograma.py').read();ns={};exec(src[src.index('CONVERGE='):src.index('CICLO=')],ns)
        q="()=>{const e=document.querySelector('.fluxo-wrap.fluxo-open');return [e.querySelectorAll('[class*=fxl]').length>0,!!e.querySelector('svg')]}"
        sid=await pg.evaluate("""f=>{let k,t,s;for(k of db.kingdoms){t=(db.topics[k.id]||[]).find(x=>(x.subtopics||[]).length);if(t)break}
          s=t.subtopics[0];s.fluxograma={...f,origem:'ia',geradoEm:new Date().toISOString()};openKingdom(k);toggleTopic(t.id);toggleFluxo(s.id);return s.id}""",ns['CONVERGE'])
        await pg.wait_for_timeout(500); r=await pg.evaluate(q); print('celular',r); assert r==[True,False], r
        # v391: o estudo vem primeiro e o que é ajuste fica atrás de um botão
        vis="(s)=>[...document.querySelectorAll(s)].filter(e=>e.checkVisibility()).length"
        n=await pg.evaluate("()=>[...document.querySelector('.sub-item .sub-actions').querySelectorAll('button,summary')].filter(e=>e.checkVisibility()).length")
        assert n==3, f'tópico mostra {n} botões no celular'
        await pg.evaluate("()=>document.querySelector('.sub-item .sub-mais-b').click()")
        n=await pg.evaluate("()=>[...document.querySelector('.sub-item .sub-actions').querySelectorAll('button,summary')].filter(e=>e.checkVisibility()).length")
        assert n>=10, f'"Mais" só abriu {n} botões'
        await pg.evaluate("()=>{const p=addDays(todayStr(),-9);db.revFoco={};db.roteiro={plan:'ebserh',s:{},r:{},k:{},g:{},m:{}};Object.values(db.topics).flat().forEach(t=>(t.subtopics||[]).forEach(s=>{s.studied=true;s.studiedDate=p;db.revisions[s.id]=[{date:addDays(todayStr(),-2),completed:false}]}))}")
        topo=await pg.evaluate("()=>{showScreen('revisions');scrollTo(0,0);const e=document.querySelector('#revisions-list .rev-item');return e?e.getBoundingClientRect().top:-1}")
        print('fila começa em',topo); assert 0<topo<600, topo
        await pg.evaluate("()=>showScreen('roteiro')")
        assert await pg.evaluate(vis,'#roteiro-conteudo [data-plan]')==0
        await pg.evaluate("()=>document.querySelector('.rt-troca').click()")
        assert await pg.evaluate(vis,'#roteiro-conteudo [data-plan]')==4
        await pg.evaluate("()=>document.querySelector('#roteiro-conteudo [data-plan=geral]').click()")
        assert await pg.evaluate("()=>document.querySelector('.rt-troca span').textContent")=='Enfermeiro geral'
        assert await pg.evaluate(vis,'#roteiro-conteudo [data-plan]')==0
        await pg.evaluate("()=>navMaisAlternar(true)")
        tem=await pg.evaluate("()=>e3Lista().length>0"); assert (await pg.evaluate(vis,'#nav-estudo3d')==1)==tem
        await pg.evaluate("()=>{db.estudo3d={x1:{nome:'Hospital 3D',f:1}};navMaisAlternar(false);navMaisAlternar(true)}")
        assert await pg.evaluate(vis,'#nav-estudo3d')==1, 'quem tem material perdeu o Estudo 3D'
        await pg.evaluate("()=>navMaisAlternar(false)")
        await pg.set_viewport_size({'width':1366,'height':800})
        assert await pg.evaluate(vis,'.rt-troca,.sub-mais-b')==0
        await pg.evaluate("()=>{const k=db.kingdoms.find(k=>(db.topics[k.id]||[]).some(t=>(t.subtopics||[]).length));openKingdom(k)}")
        await pg.evaluate("s=>{const w=document.getElementById('fluxo-'+s);if(!w){const t=Object.values(db.topics).flat().find(t=>(t.subtopics||[]).some(x=>x.id===s));toggleTopic(t.id)}}",sid); await pg.wait_for_timeout(500)
        r=await pg.evaluate(q); print('computador',r); assert r==[False,True], r
        assert not real_errors(er), er
        await b.close(); print('OK')
asyncio.run(main())
