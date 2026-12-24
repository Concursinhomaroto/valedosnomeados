# -*- coding: utf-8 -*-
# Questões do Gran tiram a revisão da fila, mas só a do tópico certo: crase não tira os porquês,
# interpretação não tira regência. Dá para desfazer, trocar a ligação e mudar o número de questões.
import asyncio, sys
sys.path.insert(0,'.')
from test_sala import async_playwright, setup_page, make_seed, real_errors

def mb(i,n): return {'id':i,'name':n,'priority':70,'studied':True,'studiedAt':'2026-01-01'}
def seed():
    return make_seed({'studyNickname':'Leo',
      'kingdoms':[{'id':'k1','name':'Português','icon':'📘','color':'#22d3ee'},{'id':'k2','name':'Enfermagem','icon':'💉','color':'#22d3ee'}],
      'topics':{'k1':[{'id':'t1','name':'Sintaxe','icon':'📘','subtopics':[mb('cra','Crase'),mb('porq','Uso do porquê'),mb('reg','Regência'),
                      mb('obr','Crase obrigatória em locuções adverbiais/prepositivas femininas e com pronomes'),mb('meu','Meu tópico inventado')]},
                      {'id':'t2','name':'Interpretação Textual','icon':'📘','subtopics':[mb('int','Compreensão e interpretação de textos (fidelidade ao texto)')]}],
                'k2':[{'id':'t3','name':'Legislação de Enfermagem','icon':'📘','subtopics':[mb('l5','Lei nº 5.905/1973: criação do Cofen'),mb('r6','Resolução COFEN nº 696/2022 - Telenfermagem'),mb('at','Atualizações da 8080/90')]},
                      {'id':'t4','name':'Leis repetidas','icon':'📘','subtopics':[mb('la','Lei 7.498/1986: art. 11'),mb('lb','Lei 7.498/1986: art. 15')]},
                      {'id':'t5','name':'Vacinação','icon':'📘','subtopics':[mb('v1','Hepatite B')]},
                      {'id':'t6','name':'Doenças Infectocontagiosas','icon':'📘','subtopics':[mb('d1','Hepatite B')]}]},
      'roteiro':{'plan':'geral','s':{},'r':{},'k':{},'g':{}}})

ENVIA="""async(s)=>{granVMem=null;const d={};Object.keys(s).forEach(n=>{const S={};let q=0,a=0;
    s[n].forEach(([i,nm,x,y])=>{S[i]={n:nm,m:'403587',q:x,a:y};q+=x;a+=y;});
    d[addDays(todayStr(),-n)]={q,a,m:{'403587':{n:'Língua Portuguesa',q,a}},s:S};});
  window.postMessage({vdnGran:'dados',dias:d,em:Date.now(),erro:''},location.origin);await new Promise(r=>setTimeout(r,400));
  return {fila:revCandidatos().map(c=>c.sub.id).sort().join(),b:(db.granBaixas||[]).map(b=>[b.i,b.q,b.a])};}"""

async def main():
    async with async_playwright() as p:
        b,page,errs=await setup_page(p,seed())
        await page.evaluate("""()=>{db.revisions={};['cra','porq','reg','obr','meu','int','l5','r6','at','la','lb','v1','d1'].forEach(i=>
          db.revisions[i]=[{date:addDays(todayStr(),-40),completed:true,quality:4},{date:addDays(todayStr(),-20),completed:false}]);}""")
        todos='at,cra,d1,int,l5,la,lb,meu,obr,porq,r6,reg,v1'

        print('=== A) menos de 10 não tira; questão velha não conta ===')
        r=await page.evaluate(ENVIA,{'0':[['403682','Crase',9,9]],'9':[['403682','Crase',30,30]]})
        assert r=={'fila':todos,'b':[]},r

        print('=== B) crase tira só crase; interpretação não tira regência ===')
        r=await page.evaluate(ENVIA,{'0':[['403682','Crase',12,10]]})
        assert r['fila']==todos.replace('cra,','') and r['b']==[['cra',12,10]],r
        r=await page.evaluate(ENVIA,{'0':[['403682','Crase',12,10],['403701','Interpretação de Texto',11,7]]})
        assert r['fila']==todos.replace('cra,','').replace('int,',''),r
        r=await page.evaluate("()=>[db.revisions.int.filter(x=>x.completed).pop(),db.revisions.int.filter(x=>!x.completed).length,db.revisions.reg.length,todayStr()]")
        assert r[0]=={'date':r[3],'completed':True,'quality':3,'em':r[3]} and r[1]==1 and r[2]==2,r

        print('=== C) porquês, regência verbal, lei pelo número; resolução sem assunto próprio e lei dividida ficam ===')
        r=await page.evaluate(ENVIA,{'0':[['403682','Crase',12,10],['403701','Interpretação de Texto',11,7],['403684','Por que',10,9],['403657','Regência Verbal',10,3],
          ['413249','Conselhos (Lei 5.905/73)',31,25],['428159','Resoluções COFEN',40,40],['405861','Lei 7.498/86',20,20],['407294','Lei 8.080',20,20],['413335','Hepatite B',10,10]]})
        assert r['fila']=='at,d1,la,lb,meu,obr,r6',r
        q=await page.evaluate("()=>{const p=db.revisions.reg.find(x=>!x.completed).date;return [db.revisions.reg[1].quality,p>todayStr()&&p<=addDays(todayStr(),7)]}")
        assert q==[1,True],q

        print('=== D) repetir não tira duas vezes; desfazer devolve e não sai de novo ===')
        n=await page.evaluate("()=>{const n=JSON.stringify(db.revisions);granBaixar();return n===JSON.stringify(db.revisions)}"); assert n
        r=await page.evaluate("""()=>{const xp=db.xp,b=db.granBaixas.find(x=>x.i==='cra').x;granDesfazer('cra');granBaixar();
          return [revCandidatos().some(c=>c.sub.id==='cra'),db.revisions.cra.length,xp-db.xp===b,db.granBaixas.some(x=>x.i==='cra')]}""")
        assert r==[True,2,True,False],r

        print('=== E) ligar à mão, desligar e mudar o número ===')
        r=await page.evaluate("""()=>{granLigar('meu','403682');const a=[!revCandidatos().some(c=>c.sub.id==='meu'),document.getElementById('modal-body').innerText.includes('sai da revisão')];
          granLigar('obr','403684');granLigar('obr','');a.push(db.granVinc.obr,revCandidatos().some(c=>c.sub.id==='obr'));closeModal();return a;}""")
        assert r[0] and r[1] and r[2]=='-',r
        r=await page.evaluate("()=>{db.granDias[todayStr()].s['413357']=[5,5];granBaixar();const a=revCandidatos().some(c=>c.sub.id==='d1');granRevMinSalvar(5);return [a,revCandidatos().some(c=>c.sub.id==='d1')]}")
        assert r==[True,False],r

        print('=== F) a tela mostra o que saiu, o que falta e a ligação ===')
        r=await page.evaluate("()=>{showScreen('revisions');return document.getElementById('revisions-list').innerText}")
        assert 'saiu com' in r and 'desfazer' in r and 'ligar a um assunto do Gran' in r and 'de 5 questões' in r,r[:900]
        r=await page.evaluate("()=>{granLigacoes();const t=document.getElementById('modal-body').innerText;closeModal();return t}")
        assert 'Sem ligação' in r and 'Crase' in r,r

        print('=== G) tabela: dentro de um assunto nenhum código serve a dois tópicos ===')
        r=await page.evaluate("""()=>{const T=granTabela(),ruim=[];[...T.pre.map(x=>x[1]),...Object.values(T.ex),...Object.values(T.lei)].forEach(v=>v!=='-'&&v.split(',').forEach(i=>{if(!T.porId[i])ruim.push(i)}));
          const m=granVincMapa();return [ruim,Object.values(T.ex).length>150,m.la||0,m.lb||0,m.at||0,m.r6||0];}""")
        assert r==[[],True,0,0,0,0],r
        await page.evaluate("()=>closeModal()")
        await page.screenshot(path='/tmp/an/gr_dark.png',full_page=False)
        await page.set_viewport_size({'width':390,'height':844});await page.evaluate("()=>{document.documentElement.setAttribute('data-theme','light');renderRevisions()}")
        await page.wait_for_timeout(400);await page.screenshot(path='/tmp/an/gr_cel.png',full_page=False)
        await page.evaluate("()=>granAppDeSub('la')");await page.wait_for_timeout(300);await page.screenshot(path='/tmp/an/gr_modal.png')
        assert not real_errors(errs),real_errors(errs)
        await b.close();print('TUDO OK')

if __name__=="__main__":
    asyncio.run(main())
