# -*- coding: utf-8 -*-
# iPad: lançar as questões no próprio tópico tira da fila com a mesma regra e não conta em dobro quando o Gran é lido.
import asyncio, sys
sys.path.insert(0,'.')
from test_sala import async_playwright, setup_page, make_seed, real_errors
from test_gran_revisao import seed, ENVIA

async def main():
    async with async_playwright() as p:
        b,page,errs=await setup_page(p,seed())
        await page.evaluate("""()=>{db.revisions={};['cra','porq','reg','obr','meu','int','l5','r6','at','la','lb','v1','d1'].forEach(i=>{db.revisions[i]=[{date:addDays(todayStr(),-40),completed:true,quality:4},{date:addDays(todayStr(),-20),completed:false}];});
          db.questoesPorDia={};db.granDias={};db.granBaixas=[];db.examDate='';}""")
        LAN="""([i,q,a])=>{granAppDeSub(i);document.getElementById('gm-q').value=q;document.getElementById('gm-a').value=a;granMaoSalvar(i);
          const T=todayStr();return {na:revCandidatos().some(c=>c.sub.id===i),n:(db.questoesPorDia[T]||{}).n||0,c:(db.questoesPorDia[T]||{}).c||0,p:(db.revisions[i].find(x=>!x.completed)||{}).date,aberto:document.getElementById('modal').classList.contains('open')};}"""
        dia=await page.evaluate("()=>addDays(todayStr(),7)")

        print('=== A) sem Gran ligado: 80% sai e volta em 7 dias; pouco ou baixo fica; soma ===')
        await page.evaluate("()=>showScreen('revisions')")
        r=await page.evaluate(LAN,['meu',10,8]); assert r=={'na':False,'n':10,'c':8,'p':dia,'aberto':False},r
        r=await page.evaluate(LAN,['cra',6,6]); assert r['na'] and r['n']==16,r
        r=await page.evaluate(LAN,['cra',4,4]); assert not r['na'] and r['n']==20,r
        r=await page.evaluate(LAN,['porq',10,5]); assert r['na'] and r['n']==30,r
        for ruim in (['reg','',''],['reg',5,9],['reg',5,''],['reg',0,0],['reg',-3,0]):
            r=await page.evaluate(LAN,ruim); assert r['na'] and r['n']==30 and r['aberto'],(ruim,r)

        print('=== B) desfazer tira o número junto e dá para lançar certo ===')
        r=await page.evaluate("()=>{granDesfazer('meu');return [db.questoesPorDia[todayStr()].n,revCandidatos().some(c=>c.sub.id==='meu'),granMaoHoje('meu')];}")
        assert r==[20,True,None],r
        r=await page.evaluate(LAN,['meu',12,12]); assert not r['na'] and r['n']==32,r
        r=await page.evaluate("()=>{granMaoApagar('porq');return db.questoesPorDia[todayStr()].n;}"); assert r==22,r

        print('=== C) o Gran chega depois com as mesmas questões: não dobra, não tira de novo ===')
        r=await page.evaluate(ENVIA,{'0':[['403682','Crase',10,10],['1','Outro',12,12]]})
        x=await page.evaluate("()=>[db.questoesPorDia[todayStr()].n,db.revisions.cra.filter(r=>!r.completed).length,db.granBaixas.filter(b=>b.i==='cra').length]")
        assert x==[22,1,1],x

        print('=== D) já havia leitura do Gran de manhã: as do iPad somam na hora, e a leitura da noite não dobra ===')
        await page.evaluate("()=>{db.gran.em=1;granLidoEm=1;}")
        r=await page.evaluate(LAN,['reg',10,9]); assert not r['na'] and r['n']==32 and r['c']==31,r
        r=await page.evaluate(LAN,['int',5,5]); assert r['na'] and r['n']==37,r
        await page.evaluate(ENVIA,{'0':[['403682','Crase',10,10],['1','Outro',12,12],['403657','Regência',10,9],['403701','Interpretação de Texto',5,5]]})
        assert await page.evaluate("()=>db.questoesPorDia[todayStr()].n")==37
        await page.evaluate(ENVIA,{'0':[['403682','Crase',10,10],['1','Outro',12,12],['403657','Regência',10,9],['403701','Interpretação de Texto',8,8]]})
        assert await page.evaluate("()=>db.questoesPorDia[todayStr()].n")==40

        print('=== E) logo depois da leitura, lançar as mesmas não soma ===')
        r=await page.evaluate(LAN,['int',8,8]); assert r['n']==40 and r['na'],r

        r=await page.evaluate("()=>{const f=(o,c)=>{for(const k in o){if(o[k]===undefined)throw c+k;if(o[k]&&typeof o[k]==='object')f(o[k],c+k+'.');}};f({a:db.granMao,b:db.granBaixas,g:db.gran,r:db.revisions,q:db.questoesPorDia},'');return 'ok';}"); assert r=='ok'
        print('=== F) telas ===')
        await page.evaluate("()=>{closeModal();showScreen('revisions');}"); await page.wait_for_timeout(300)
        await page.screenshot(path='/tmp/an/gl_fila.png',full_page=True)
        await page.set_viewport_size({'width':390,'height':844})
        await page.click('text=✍️ já fiz, lançar >> nth=0'); await page.wait_for_timeout(300)
        assert await page.evaluate("()=>document.activeElement.id")=='gm-q'
        await page.evaluate("()=>document.querySelectorAll('.toast').forEach(t=>t.remove())"); await page.screenshot(path='/tmp/an/gl_cel.png')
        e=real_errors(errs); assert not e,e
        await b.close(); print('TUDO OK')
if __name__=='__main__': asyncio.run(main())
