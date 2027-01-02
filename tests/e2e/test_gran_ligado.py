# -*- coding: utf-8 -*-
# O que é respondido no Gran entra sozinho (sem contar em dobro o que foi digitado) e qualquer
# tema do Edital pode ser puxado para hoje, saindo da data antiga.
import asyncio, sys
sys.path.insert(0,'.')
from test_sala import async_playwright, setup_page, make_seed, real_errors

def seed():
    return make_seed({'studyNickname':'Leo',
      'kingdoms':[{'id':'k1','name':'Enfermagem','icon':'💉','color':'#22d3ee'}],
      'topics':{'k1':[{'id':'t1','name':'Legislação','icon':'⚔️','subtopics':[
          {'id':'s1','name':'Lei 5.905','priority':70,'studied':True}]}]},
      'roteiro':{'plan':'fiscal','s':{},'r':{},'k':{},'g':{}}})

ENVIA="""async(d)=>{window.postMessage({vdnGran:'dados',dias:d,em:Date.now(),erro:''},location.origin);
  await new Promise(r=>setTimeout(r,300));}"""

async def main():
    async with async_playwright() as p:
        b,page,errs=await setup_page(p,seed())
        dias=await page.evaluate("()=>[0,1,2].map(n=>addDays(todayStr(),-n))")
        hoje,ontem,ante=dias

        print('=== A) primeira ligação: o digitado antes não soma em dobro ===')
        await page.evaluate("""([h,o])=>{db.questoesPorDia={[o]:{n:20,c:15,x:5},[h]:{n:10,c:8,x:2}};}""",[hoje,ontem])
        reg=lambda q,a,ids:{'q':q,'a':a,'m':{'405752':{'n':'Enfermagem','q':q,'a':a}},'s':{i:{'n':n,'m':'405752','q':x,'a':y} for i,n,x,y in ids}}
        env={ontem:reg(50,40,[('413249','Conselhos Federal e Regionais',30,20),('428410','Úlcera arterial e venosa',20,20)]),
             hoje:reg(12,9,[('413249','Conselhos Federal e Regionais',12,9)]),
             ante:reg(7,7,[('405861','Lei 7.498',7,7)])}
        await page.evaluate(ENVIA,env)
        r=await page.evaluate("()=>db.questoesPorDia")
        assert r[ontem]=={'n':50,'c':40,'x':10},r
        assert r[hoje]=={'n':12,'c':9,'x':3},r
        assert r[ante]=={'n':7,'c':7,'x':0},r

        print('=== B) repetir não muda; total menor não apaga; aumento entra ===')
        await page.evaluate(ENVIA,env)
        assert await page.evaluate("()=>db.questoesPorDia")==r
        await page.evaluate(ENVIA,{ontem:reg(3,1,[]),hoje:reg(30,20,[('413249','Conselhos',30,20)])})
        q=await page.evaluate("()=>db.questoesPorDia")
        assert q[ontem]['n']==50 and q[hoje]=={'n':30,'c':20,'x':10},q

        print('=== C) lançar à mão depois não dobra; questão do próprio app soma ===')
        q=await page.evaluate("""()=>{const d=db.questoesPorDia[todayStr()];
          d.n+=5;d.c+=5;granDigitado(5,5);const a={...db.questoesPorDia[todayStr()]};
          const it={};questoesDiaContar(it,'C');return [a,db.questoesPorDia[todayStr()].n];}""")
        assert q[0]['n']==30 and q[1]==31,q

        print('=== D) as questões chegam ao tema certo do plano ===')
        await page.evaluate("()=>{showScreen('roteiro');document.querySelector('[data-tab=\"edital\"]').click();}")
        ed="""t=>{const tr=[...document.querySelectorAll('#rt-main tr')].find(x=>x.innerText.includes(t));
          return {txt:tr.innerText,q:tr.querySelectorAll('td')[2].innerText,p:tr.querySelectorAll('td')[3].innerText,pux:tr.classList.contains('rt-pux')};}"""
        x=await page.evaluate(ed,'Lei 5.905/1973')
        assert x['q']=='60' and x['p']=='67%',x

        print('=== E) estudar agora um tema de outro mês: vem para hoje e sai da data antiga ===')
        T='Diagramas e conjuntos'
        x=await page.evaluate(ed,T); assert 'previsto' in x['txt'] or 'depois do fim' in x['txt'],x
        await page.evaluate("""t=>{const tr=[...document.querySelectorAll('#rt-main tr')].find(x=>x.innerText.includes(t));tr.querySelector('[data-rtago]').click();}""",T)
        x=await page.evaluate(ed,T); assert x['pux'] and 'na lista de hoje' in x['txt'],x
        r=await page.evaluate("""t=>{const g=roteiroGet();const itens=g.hojeResumo().itens;const sem=[];
          for(let i=0;i<12;i++){const n=(g.semanaHTML(i).split(t).length-1);if(n)sem.push([i,n]);}
          return {hoje:itens.filter(x=>x.t.includes(t)).length,sem,crono:ftRunning,id:itens.find(x=>x.t.includes(t)).id};}""",T)
        assert r['hoje']==1 and r['sem']==[[0,1]] and r['crono'],r

        print('=== F) marcar como feito no próprio Edital ===')
        await page.evaluate("""t=>{const tr=[...document.querySelectorAll('#rt-main tr')].find(x=>x.innerText.includes(t));tr.querySelector('[data-tog]').click();}""",T)
        r=await page.evaluate("id=>({s:db.roteiro.s[id],adi:db.roteiro.adi,done:roteiroGet().hojeResumo().itens.find(x=>x.id===id).done})",r['id'])
        assert r['s'] and r['done'] and not r['adi'],r

        print('=== G) devolver para a data ===')
        r=await page.evaluate("""()=>{const g=roteiroGet();g.estudarAgora('frl04');const a=!!db.roteiro.adi.frl04;
          document.querySelector('[data-rtdev="frl04"]').click();return [a,db.roteiro.adi.frl04||null];}""")
        assert r==[True,None],r

        print('=== H) digitar questões não marca o tema como feito ===')
        r=await page.evaluate("""()=>{document.querySelector('[data-tab="hoje"]').click();
          const i=document.querySelector('#rt-main .rt-card:not(.rt-done) [data-qa][data-f="q"]');const id=i.dataset.qa;
          i.value='10';i.dispatchEvent(new Event('change',{bubbles:true}));
          const antes=!!db.roteiro.s[id];roteiroGet().alternar(id);const q=db.roteiro.s[id].q;closeModal();roteiroGet().alternar(id);
          return [antes,q,db.roteiro.g[id][todayStr()].q];}""")
        assert r==[False,10,10],r

        print('=== I) revisões: só o que cai na prova do plano ativo ===')
        r=await page.evaluate("""()=>{db.roteiro.s.esp01={d:addDays(todayStr(),-8)};showScreen('dashboard');
          const fora=roteiroGet().revsHoje(15).lista.map(x=>x.id);
          db.roteiro.plan='ebserh';const a=roteiroGet().revsHoje(15);renderDashboard();roteiroRevFeita('esp01',1);
          const o=[fora,a.lista.map(x=>x.id+x.ns.join('+')),document.getElementById('hoje-revisoes').innerText.includes('Semiologia'),db.roteiro.r.esp01];
          db.roteiro.plan='fiscal';return o;}""")
        assert r[0]==[] and r[1]==['esp011+7'] and r[2] and r[3]['1'],r
        r=await page.evaluate("""()=>{const d=addDays(todayStr(),-3),dois=()=>revCandidatos().map(c=>c.sub.id).sort().join();
          const mk=(id,n)=>({id,name:n,icon:'x',subtopics:[{id:'s'+id,name:n+' a',studied:true,studiedAt:d}]});
          db.topics.k1=[mk('t1','Legislação de Enfermagem'),mk('t2','Pediatria e estética')];
          ['st1','st2'].forEach(s=>db.revisions[s]=[{date:d,completed:false}]);
          const o={fiscal:dois(),pausados:[...fcTopicosPausados()].join()};
          db.roteiro.plan='ebserh';o.ebserh=dois();db.roteiro.plan='fiscal';
          revFocoAbrir();document.querySelector('#rev-foco-l [data-t="t2"]').click();revFocoSalvar();o.escolha=dois();o.g=JSON.stringify(db.revFoco);
          revFocoSalvar(true);o.volta=dois();o.revs=db.revisions.st2[0].date===d;return o;}""")
        assert r=={'fiscal':'st1','pausados':'t2','ebserh':'st1,st2','escolha':'st1,st2','g':'{"fiscal":{"t2":1}}','volta':'st1','revs':True},r

        print('=== J) tela Questões e o ZIP do banco ===')
        r=await page.evaluate("""async()=>{ACERVO_PRONTO=true;db.acervo=[
            {questao:'Pergunta?',alternativas:[{letra:'A',texto:'sim'},{letra:'B',texto:'não'}],correta:'A',explicacao:'porque sim',kingdomName:'Saúde/Pública',topicName:'Lei: 8.080',subName:'Princípios'},
            {questao:'Item.',correta:'CERTO',kingdomName:'Saúde/Pública',topicName:'Lei: 8.080',subName:'Princípios'}];
          showScreen('questoes');const t=document.getElementById('questoes-content').innerText;
          const z=new Uint8Array(await (await zipMontar(bancoArquivos())).arrayBuffer());let s='';z.forEach(x=>s+=String.fromCharCode(x));
          return {t,nav:document.getElementById('nav-simgeral').classList.contains('active'),z:btoa(s)};}""")
        assert r['nav'] and 'Gran lido' in r['t'] and 'Enfermagem' in r['t'] and 'Conselhos' in r['t'],r['t']
        import base64,io,zipfile
        z=zipfile.ZipFile(io.BytesIO(base64.b64decode(r['z']))); assert z.testzip() is None
        assert 'Saúde Pública/Lei 8.080.txt' in z.namelist(),z.namelist()
        assert 'A) sim' in z.read('Saúde Pública/Lei 8.080.txt').decode('utf-8-sig')

        assert not real_errors(errs),real_errors(errs)
        await b.close(); print('TUDO OK')

if __name__=="__main__":
    asyncio.run(main())
