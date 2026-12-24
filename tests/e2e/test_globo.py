# Globo do edital (v359): um ponto por tema do plano, acende ao concluir, para fora do Painel, toque mostra o tema.
import asyncio
from test_sala import async_playwright, setup_page, real_errors
from test_gran_ligado import seed

async def main():
    async with async_playwright() as p:
        b,page,errs=await setup_page(p,seed())
        await page.wait_for_timeout(400)
        r=await page.evaluate("""()=>{renderDashboard();const t=roteiroGet().globo(),pend=t.find(x=>!x.done&&!x.hoje);
          const antes=globoS.pts.filter(x=>x.done).length;db.roteiro.s[pend.id]={d:todayStr()};p3Render();
          return {n:t.length,pts:globoS.pts.length,antes,depois:globoS.pts.filter(x=>x.done).length,
            leg:document.getElementById('globo-leg').innerText,larg:globoS.cv.width};}""")
        print('   ',r)
        assert r['n']==r['pts']>50 and r['depois']==r['antes']+1 and r['larg']>0
        assert 'temas acesos' in r['leg']
        nome=await page.evaluate("""()=>{const p=globoS.pts.find(x=>x.f&&x.id!==globoS.sel&&x.q[2]>.6),c=globoS.cv.getBoundingClientRect();
          const m=globoPerto(p.sx,p.sy);globoS.sel=m.id;globoLegenda();return document.getElementById('globo-leg').innerText.includes(m.t);}""")
        assert nome
        await page.evaluate("()=>showScreen('questoes')"); await page.wait_for_timeout(300)
        assert await page.evaluate("()=>!globoS.rodando"), 'não pode animar fora do Painel'
        assert not real_errors(errs), real_errors(errs)
        await b.close(); print('OK')
asyncio.run(main())
