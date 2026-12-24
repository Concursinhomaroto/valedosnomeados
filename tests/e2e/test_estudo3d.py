"""Estudo 3D: guardar um HTML, abrir isolado, manter o progresso entre aberturas e versões, somar o tempo."""
import asyncio,sys,os
sys.path.insert(0,os.path.dirname(__file__))
from test_sala import async_playwright, setup_page, real_errors
from test_gran_ligado import seed

HTML="""<!doctype html><html><head><title>Informática 3D: teste</title></head><body><p id=v></p><script>
let n=0;try{n=+(localStorage.getItem('x')||0)}catch(e){n=-1}
localStorage.setItem('x',n+1);history.replaceState(null,'','#1.1');
let conta='bloqueada';try{conta=parent.document.title}catch(e){}
document.getElementById('v').textContent='VERSAO n='+n+' conta='+conta+' tag=</scr'+'ipt>';</script></body></html>"""

async def main():
    async with async_playwright() as p:
        b,page,errs=await setup_page(p,seed())
        add="""async([h,t])=>{showScreen('estudo3d');await e3Adicionar([new File([h],'Enfermagem 3D.html',{type:'text/html'})],t||undefined);return e3Lista();}"""
        quadro=lambda:next(f for f in page.frames if f!=page.main_frame and f.url.startswith('blob:'))
        async def texto():
            await page.wait_for_function("()=>e3Aberto&&e3Aberto.ok"); await page.wait_for_timeout(200)
            return await quadro().evaluate("()=>document.getElementById('v').textContent")

        print('=== A) guarda, acha a matéria e abre isolado ===')
        l=await page.evaluate(add,[HTML.replace('VERSAO','v1'),None])
        assert len(l)==1 and l[0]['nome']=='Informática 3D: teste' and l[0]['k']=='k1',l
        i=l[0]['id']
        await page.evaluate("i=>e3Abrir(i)",i); t=await texto()
        assert t=='v1 n=0 conta=bloqueada tag=</script>',t
        await page.evaluate("()=>e3Fechar()"); assert not await page.query_selector('#e3-tela')

        print('=== B) o progresso volta, inclusive depois de trocar a versão ===')
        await page.evaluate("i=>e3Abrir(i)",i); assert 'n=1' in await texto(); await page.evaluate("()=>e3Fechar()")
        l=await page.evaluate(add,[HTML.replace('VERSAO','v2'),i]); assert len(l)==1 and l[0]['id']==i and l[0]['k']=='k1',l
        await page.evaluate("i=>e3Abrir(i)",i); t=await texto(); assert t.startswith('v2 n=2'),t

        print('=== B2) o material recebe os temas mais errados, já com o nome que o hospital usa ===')
        await page.evaluate("()=>e3Fechar()")
        await page.evaluate("""()=>{db.granNomes={...(db.granNomes||{}),z1:'Métodos de esterilização',mz1:'405752',z2:'Microsoft Excel',mz2:'405030',z3:'Dengue',mz3:'405752',z4:'Emprego do Sinal Indicativo de Crase',mz4:'403587',z5:'Aquisição da Escrita',mz5:'403587'};
          db.granDias={[todayStr()]:{q:30,a:14,d:{},s:{z1:[10,4],z2:[10,1],z3:[10,9],z4:[10,4],z5:[10,1]}}};}""")
        h=HTML.replace('VERSAO','v3').replace('<script>',"<script>addEventListener('message',e=>{if(e.data.vdnFracos)window.R=e.data.vdnFracos});",1)
        await page.evaluate(add,[h,i]); await page.evaluate("i=>e3Abrir(i)",i); await texto()
        r=await quadro().evaluate("()=>window.R")
        assert {x['assunto'] for x in r}=={'cme i','desinfeccao','= excel: formulas','= excel: dados e graficos','= crase'} and len(r)==20 and all(not x['materia'] for x in r),r

        print('=== B3) a página recarregou com o material aberto: volta sozinho, com o progresso; no máximo 2 vezes seguidas ===')
        idx=await page.evaluate("()=>db.estudo3d")
        async def recarrega(clica=False):
            # o ponto gravado agora mesmo não pode se perder: recarrega sem esperar o envio para a nuvem
            await quadro().evaluate("()=>localStorage.setItem('ponto','andar3')"); await page.wait_for_timeout(150)
            await page.reload(); await page.wait_for_timeout(300)
            if clica: await page.mouse.click(5,5)
            await page.evaluate("x=>{firebaseReady=true;db.estudo3d=x;}",idx); await page.wait_for_timeout(1500)
        await page.evaluate("()=>{e3Aberto.seg=40;e3Marcar(e3Aberto)}")
        await recarrega(); await texto()
        assert await quadro().evaluate("()=>localStorage.getItem('ponto')")=='andar3'
        r=await page.evaluate("()=>[e3Aberto.id,e3Aberto.seg>=40,e3Aberto.voltas,e3Aberto.url]"); assert r==[i,True,1,''],r
        await recarrega(); assert await page.evaluate("()=>e3Aberto&&e3Aberto.voltas")==2
        await recarrega(); assert await page.evaluate("()=>e3Aberto")is None
        await page.evaluate("i=>e3Abrir(i)",i); await texto()
        await recarrega(clica=True); assert await page.evaluate("()=>e3Aberto")is None
        await page.evaluate("i=>e3Abrir(i)",i); await texto()
        r=await page.evaluate("""async()=>{const f=window.fetch;let n=0;window.fetch=async()=>{n++;return new Response("vdn-shell-v99999")};
          const tt=window.toast;let av=0;window.toast=()=>{av++};await appConferirVersao();window.fetch=f;window.toast=tt;return [n,av];}""")
        assert r==[1,0],r   # versão nova no ar não derruba o material aberto
        await page.evaluate("()=>{e3Fechar();closeModal()}"); assert await page.evaluate("()=>sessionStorage.getItem('vdn_3d_aberto')")is None
        await page.evaluate("i=>e3Abrir(i)",i); await texto()

        print('=== C) o tempo é oferecido já preenchido ===')
        r=await page.evaluate("""()=>{e3Aberto.seg=1500;e3Fechar();const v=i=>document.getElementById(i).value,o=[v('tm-reino'),v('tm-m'),document.getElementById('modal-title').innerText];
          const a=db.sessions[todayStr()]||0;tmSalvar();return o.concat((db.sessions[todayStr()]||0)-a);}""")
        assert r[0]=='k1' and r[1]=='25' and 'Somar' in r[2] and r[3]==1500,r

        print('=== D) apagar pede confirmação e limpa ===')
        r=await page.evaluate("i=>{closeModal();e3Editar(i);e3Apagar(i);const a=e3Lista().length;e3Apagar(i);return [a,e3Lista().length];}",i)
        assert r==[1,0],r
        # aviso do próprio Playwright dentro do quadro isolado, não do app
        ruins=[e for e in real_errors(errs) if 'serviceWorker' not in e]; assert not ruins,ruins
        await b.close(); print('TUDO OK')

if __name__=="__main__":
    asyncio.run(main())
