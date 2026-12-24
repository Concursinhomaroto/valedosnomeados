# Rede poliárquica (v360): um ponto por tema do plano, todas as matérias uma vez só, acende ao concluir, para fora do Painel.
import asyncio
from test_sala import async_playwright, setup_page, real_errors
from test_gran_ligado import seed

async def main():
    async with async_playwright() as p:
        b,page,errs=await setup_page(p,seed())
        await page.wait_for_timeout(400)
        r=await page.evaluate("""()=>{renderDashboard();const t=roteiroGet().rede(),pend=t.find(x=>!x.done&&!x.hoje);
          const antes=redeS.pts.filter(x=>x.done&&!x.k).length;db.roteiro.s[pend.id]={d:todayStr()};p3Render();
          return {n:t.length,pts:redeS.pts.filter(x=>!x.k).length,antes,depois:redeS.pts.filter(x=>x.done&&!x.k).length,
            leg:document.getElementById('rede-leg').innerText,larg:redeS.cv.width};}""")
        print('   ',r)
        assert r['n']==r['pts']>50 and r['depois']==r['antes']+1 and r['larg']>0
        assert 'temas acesos' in r['leg']
        nome=await page.evaluate("""()=>{const p=redeS.pts.find(x=>x.id!==redeS.sel);
          const m=redePerto(p.sx,p.sy);redeS.sel=m.id;redeLegenda();return document.getElementById('rede-leg').innerText.includes(m.t);}""")
        assert nome
        # ninguém encosta em ninguém nem sai do quadro, e nenhuma matéria aparece duas vezes
        g=await page.evaluate("""()=>{const n=redeS.nuc,ruim=[];n.forEach((a,i)=>{if(a.x-a.r<-1||a.x+a.r>redeS.w+1||a.y-a.r<-1||a.y+a.r>redeS.h+1)ruim.push('fora '+a.nome);
          n.slice(i+1).forEach(b=>{if(Math.hypot(a.x-b.x,a.y-b.y)<a.r+b.r)ruim.push(a.nome+' x '+b.nome)})});return {ruim,nomes:n.map(x=>x.curto)};}""")
        print('   ',g); assert not g['ruim'] and len(set(g['nomes']))==len(g['nomes'])
        await page.evaluate("()=>showScreen('questoes')"); await page.wait_for_timeout(300)
        assert await page.evaluate("()=>!redeS.rodando"), 'não pode animar fora do Painel'
        assert not real_errors(errs), real_errors(errs)
        await b.close(); print('OK')
asyncio.run(main())
