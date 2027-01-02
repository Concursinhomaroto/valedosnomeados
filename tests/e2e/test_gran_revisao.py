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
        assert r['fila']==todos.replace('cra,',''),r   # 64%: fica
        r=await page.evaluate(ENVIA,{'0':[['403682','Crase',12,10],['403701','Interpretação de Texto',20,16]]})
        assert r['fila']==todos.replace('cra,','').replace('int,',''),r
        r=await page.evaluate("()=>[db.revisions.int.filter(x=>x.completed).pop(),db.revisions.int.filter(x=>!x.completed).length,db.revisions.reg.length,todayStr()]")
        assert r[0]=={'date':r[3],'completed':True,'quality':4,'em':r[3],'g':1} and r[1]==1 and r[2]==2,r

        print('=== C) porquês, regência verbal, lei pelo número; resolução sem assunto próprio e lei dividida ficam ===')
        r=await page.evaluate(ENVIA,{'0':[['403682','Crase',12,10],['403701','Interpretação de Texto',20,16],['403684','Por que',10,9],['403657','Regência Verbal',10,3],
          ['413249','Conselhos (Lei 5.905/73)',31,25],['428159','Resoluções COFEN',40,40],['405861','Lei 7.498/86',20,20],['407294','Lei 8.080',20,20],['413335','Hepatite B',10,10]]})
        assert r['fila']=='at,d1,la,lb,meu,obr,r6,reg',r
        print('=== C2) dia ruim não prende: o trecho mais novo manda; dia bom antigo não tira quem erra agora ===')
        r=await page.evaluate("""()=>{const T=todayStr(),O=addDays(T,-1),s=simFindSub('reg'),i=['403657'],pega=(h,o)=>{db.granDias[T].s['403657']=h;db.granDias[O]=db.granDias[O]||{q:0,a:0,s:{}};db.granDias[O].s['403657']=o;return granContar(s,i).ok;};
          const r=[pega([10,9],[20,2]),pega([10,2],[10,10]),pega([5,5],[5,3]),pega([5,5],[5,2])];pega([10,3],[0,0]);return r;}""")
        assert r==[True,False,True,False],r

        print('=== C3) a volta: escada sempre marca a próxima, inclusive depois do último degrau, e antes da prova ===')
        r=await page.evaluate("""()=>{const T=todayStr(),t0=window.toast;window.toast=()=>{};const vai=(prova,boas)=>{db.examDate=prova;
            db.revisions.at=[...Array(boas)].map((_,n)=>({date:addDays(T,-300+n),completed:true,quality:4})).concat([{date:addDays(T,-1),completed:false}]);
            completeRev('at',boas,'gran',4);const p=db.revisions.at.filter(x=>!x.completed);return p.length===1?daysDiff(T,p[0].date):-1;};
          const o={sem:[0,2,4,6,12,30].map(n=>vai('',n)),prova:[0,2,4,6,12].map(n=>vai(addDays(T,66),n)),perto:vai(addDays(T,6),6),passou:vai(addDays(T,-5),6)};
          o.espalha=new Set([...'abcdefghijklmnopqrstuvwxyz'].map(c=>revAntesDaProva('s'+c,90))).size;
          db.examDate=addDays(T,66);o.dias=new Set([...Array(200)].map((_,n)=>revAntesDaProva('s'+n,90)));o.dias=[Math.min(...o.dias),Math.max(...o.dias),o.dias.size];
          db.examDate='';window.toast=t0;db.revisions.at=[{date:addDays(T,-20),completed:false}];return o;}""")
        assert r['sem']==[14,30,60,90,90,90],r
        assert r['prova'][:3]==[14,30,60] and all(52<=x<=63 for x in r['prova'][3:]),r
        assert r['perto']==90 and r['passou']==90 and r['dias']==[52,63,12],r

        print('=== C4) a volta pelo Gran começa em 7 dias e só sobe provando; se custou, repete o degrau ===')
        r=await page.evaluate("""()=>{const T=todayStr(),O=addDays(T,-1),D=JSON.stringify(db.granDias),B=JSON.stringify(db.granBaixas),R=JSON.stringify(db.revisions.reg),t0=window.toast;
          db.revisions.reg=[1,2,3,4].map(n=>({date:addDays(T,-90+n),completed:true,quality:4})).concat([{date:addDays(T,-1),completed:false}]);
          const vai=(h,o)=>{Object.values(db.granDias).forEach(d=>{if(d.s)delete d.s['403657'];});db.granDias[T].s['403657']=h;db.granDias[O]=db.granDias[O]||{q:0,a:0};db.granDias[O].s=db.granDias[O].s||{};if(o)db.granDias[O].s['403657']=o;granBaixar();
            const p=db.revisions.reg.find(x=>!x.completed),d=daysDiff(T,p.date);
            db.revisions.reg.forEach(x=>{if(x.completed){x.date=addDays(T,-60);x.em=x.date;}else x.date=addDays(T,-1);});return d;};
          const o=[vai([10,8]),vai([10,9]),vai([12,12]),vai([10,9],[20,2]),vai([10,9])];
          for(let i=0;i<8;i++)o.push(vai([10,10]));
          db.granDias=JSON.parse(D);db.granBaixas=JSON.parse(B);db.revisions.reg=JSON.parse(R);return o;}""")
        assert r==[7,14,21,21,30,45,60,90,90,90,90,90,90],r

        print('=== D) repetir não tira duas vezes; desfazer devolve e não sai de novo ===')
        n=await page.evaluate("()=>{const n=JSON.stringify(db.revisions);granBaixar();return n===JSON.stringify(db.revisions)}"); assert n
        r=await page.evaluate("""()=>{const xp=db.xp,b=db.granBaixas.find(x=>x.i==='cra').x;granDesfazer('cra');granBaixar();
          return [revCandidatos().some(c=>c.sub.id==='cra'),db.revisions.cra.length,xp-db.xp===b,db.granBaixas.some(x=>x.i==='cra')]}""")
        assert r==[True,2,True,False],r

        print('=== E) ligar à mão, desligar e mudar o número ===')
        r=await page.evaluate("""()=>{granLigar('meu','403682');const a=[!revCandidatos().some(c=>c.sub.id==='meu'),document.getElementById('modal-body').innerText.includes('sai da fila')];
          granLigar('obr','403684');granLigar('obr','');a.push(db.granVinc.obr,revCandidatos().some(c=>c.sub.id==='obr'));closeModal();return a;}""")
        assert r[0] and r[1] and r[2]=='-',r
        r=await page.evaluate("()=>{db.granDias[todayStr()].s['413357']=[5,5];granBaixar();const a=revCandidatos().some(c=>c.sub.id==='d1');granRevMinSalvar(5);return [a,revCandidatos().some(c=>c.sub.id==='d1')]}")
        assert r==[True,False],r

        print('=== F) a tela mostra o que saiu, o que falta e a ligação ===')
        r=await page.evaluate("()=>{showScreen('revisions');return document.getElementById('revisions-list').innerText}")
        assert '30%: fica até chegar a 80%' in r.replace('\n',' ') and 'saiu com' in r and 'desfazer' in r and 'ligar ao Gran' in r and 'de 5 questões' in r,r[:900]
        r=await page.evaluate("()=>{granLigacoes();const t=document.getElementById('modal-body').innerText;closeModal();return t}")
        assert 'Sem ligação' in r and 'Crase' in r,r

        print('=== G) tabela: dentro de um assunto nenhum código serve a dois tópicos ===')
        r=await page.evaluate("""()=>{const T=granTabela(),ruim=[];[...T.pre.map(x=>x[1]),...Object.values(T.ex),...Object.values(T.lei)].forEach(v=>v!=='-'&&v.split(',').forEach(i=>{if(!T.porId[i]&&!granLkTabela().nome[i])ruim.push(i)}));
          const m=granVincMapa();return [ruim,Object.values(T.ex).length>150,m.la||0,m.lb||0,m.at||0,m.r6||0];}""")
        assert r==[[],True,0,0,0,0],r
        print('=== H) o link abre o assunto do tópico, com a palavra dele; nunca o nome mais parecido ===')
        r=await page.evaluate("""()=>{const L=granLkTabela(),ruim=[];[...Object.values(L.ex),...L.pre.map(x=>x[1]),...Object.values(L.tema)].forEach(o=>o.ids.forEach(i=>{if(!/^\\d+$/.test(i)||/^Assunto /.test(granAssuntoNome(i))&&!GRAN_RAIZ[i])ruim.push(i)}));
          const D=granAppDisc('Enfermagem'),t={name:'Saúde da mulher'},u=n=>{const o=granAbre({id:'z',name:n},t,'Enfermagem',D);return granFiltroUrl(o.ids.map(i=>'x-'+i),o.q).split('assunto=')[1]};
          const a=[u('Partograma'),u('Puerpério'),u('Cuidados com bomba de infusão'),u('Res. Cofen 645/2020 (COFEN)')];db.granVinc={z:'413331'};a.push(u('Partograma'));delete db.granVinc;
          granAppDeSub('cra');const c=[...document.querySelectorAll('a[href*="filtro/concursos"]')].some(x=>x.href.includes('assunto=403682,409297'));return [ruim,a,c];}""")
        f='&desatualizada=0&anulada=0'
        assert r==[[],['405752'+f+'&query=partograma','433741'+f,'405752'+f+'&query=infus%C3%A3o%20bomba','405860,428159,394857'+f+'&query=645','413331'+f],True],r
        await page.evaluate("()=>closeModal()")
        await page.screenshot(path='/tmp/an/gr_dark.png',full_page=False)
        await page.set_viewport_size({'width':390,'height':844});await page.evaluate("()=>{document.documentElement.setAttribute('data-theme','light');renderRevisions()}")
        await page.wait_for_timeout(400);await page.screenshot(path='/tmp/an/gr_cel.png',full_page=False)
        await page.evaluate("()=>granAppDeSub('la')");await page.wait_for_timeout(300);await page.screenshot(path='/tmp/an/gr_modal.png')
        assert not real_errors(errs),real_errors(errs)
        await b.close();print('TUDO OK')

if __name__=="__main__":
    asyncio.run(main())
