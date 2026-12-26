"""O que é estudado no jogo 3D vira check, revisão e tema do Roteiro na plataforma; o que não existe é criado na matéria certa."""
import asyncio,sys,os,json
sys.path.insert(0,os.path.dirname(__file__))
from test_sala import async_playwright, setup_page, real_errors
from test_gran_ligado import make_seed

def sub(i,n,**k): return {'id':i,'name':n,'priority':70,'studied':False,**k}
def seed():
    return make_seed({'studyNickname':'Leo',
      'kingdoms':[{'id':'kS','name':'Saúde Pública','icon':'🏥','color':'#22d3ee'},{'id':'kE','name':'Enfermagem','icon':'💉','color':'#22d3ee'},{'id':'kA','name':'Dir. Administrativo','icon':'⚖️','color':'#22d3ee'},{'id':'kP','name':'Português','icon':'📖','color':'#22d3ee'}],
      'topics':{'kS':[{'id':'t1','name':'Políticas de equidade e saúde de populações específicas','icon':'x','subtopics':[sub('neg','PNSIPN: Política Nacional de Saúde Integral da População Negra')]}],
        'kE':[{'id':'t2','name':'Legislação de Enfermagem','icon':'x','subtopics':[sub('etica','Resolução COFEN nº 564/2017 (Código de Ética)'),sub('l59','Lei nº 5.905/1973: criação do Cofen e dos Corens')]}],
        'kA':[],'kP':[{'id':'t3','name':'Sintaxe','icon':'x','subtopics':[sub('crase','Crase'),sub('porque','Uso do porquê'),sub('reg','Regência')]}]},
      'roteiro':{'plan':'fiscal','s':{},'r':{},'k':{},'g':{}}})

TEMAS=[['Saúde da População Negra (Portaria 992)',12,25],['Res. Cofen 564/2017: Código de Ética',12,20],['Crase',4,50],['Regência',4,55],['Remédio que não existe na tabela',4,10],
       ['Direitos sociais',10,20],['Lei 5.905/1973: Cofen e Corens',12,20],['Caça ao erro',4,30]]
HTML="""<!doctype html><html><head><title>Jogo</title></head><body><script>
window.__app={T:%s.map((t,i)=>({i,t:t[0],c:Array(t[1]),q:Array(t[2])}))};
window.poe=o=>localStorage.setItem('hospital3d.v1',JSON.stringify(o));</script></body></html>"""%json.dumps(TEMAS)

async def main():
    async with async_playwright() as p:
        b,page,errs=await setup_page(p,seed())
        i=await page.evaluate("async h=>{showScreen('estudo3d');await e3Adicionar([new File([h],'J.html',{type:'text/html'})]);return e3Lista()[0].id}",HTML)
        quadro=lambda:next(f for f in page.frames if f!=page.main_frame and f.url.startswith('blob:'))
        async def joga(S):
            await page.evaluate("i=>e3Abrir(i)",i); await page.wait_for_function("()=>e3Aberto&&e3Aberto.ok&&e3Aberto.temas",timeout=9000)
            await quadro().evaluate("S=>poe(S)",S); await page.wait_for_timeout(300)
            await page.evaluate("()=>{e3Fechar();closeModal()}"); await page.wait_for_timeout(200)
        val=lambda js,*a: page.evaluate(js,*a)
        T=await val("()=>todayStr()"); dia=await val("()=>Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5)")

        print('=== A) estudou meia aula: check no tópico, revisão marcada, e entra na fila mesmo fora do foco ===')
        assert not await val("()=>revNoFoco(db.topics.kS[0],db.kingdoms[0])")
        await joga({'t':{'0':{'v':[0,1,2,3,4,5]},'1':{'v':[0,1]},'2':{'v':[0,1,2,3]},'4':{'v':[0,1,2,3]},'7':{'v':[0,1,2,3]}},'rev':{}})
        r=await val("()=>['neg','etica','crase','porque'].map(id=>{const s=simFindSub(id);return [s.studied,s.studiedAt||'',(db.revisions[id]||[]).map(r=>r.date).join()]})")
        d7=await val("()=>addDays(todayStr(),7)")
        assert r[0]==[True,T,d7] and r[2]==[True,T,d7] and r[1][0]is False and r[3][0]is False,r   # duas cartas de doze não contam; crase não leva os porquês
        assert await val("()=>revPool().map(s=>s.id).includes('neg')")
        assert await val("()=>Object.keys(db.roteiro.s)")==[]   # regência e crase: um só tema do Roteiro, falta a regência
        assert await val("()=>Object.values(db.topics).flat().flatMap(t=>t.subtopics).length")==6   # título fora da tabela e treino solto não criam nada

        print('=== B) Roteiro fecha quando todas as partes foram estudadas; tópico que faltava é criado; dia do estudo vem do jogo ===')
        S={'t':{'0':{'v':[0,1,2,3,4,5]},'1':{'v':list(range(11))},'2':{'v':[0,1,2,3]},'3':{'v':[0,1,2,3]},'5':{'v':list(range(6))}},'rev':{'1':{'d':dia-1,'n':0}}}
        await joga(S)
        r=await val("()=>[db.roteiro.s,simFindSub('etica').studiedAt,(db.topics.kA||[]).map(t=>[t.name,t.subtopics.map(s=>[s.name,s.studied])])]")
        ontem2=await val("()=>addDays(todayStr(),-2)")
        assert r[0]=={'fpor04':{'d':T},'fenf04':{'d':ontem2},'fenf05':{'d':ontem2}} and r[1]==ontem2,r
        assert r[2]==[['Direito Constitucional',[['Direitos sociais',True]]]],r[2]
        r=await val("()=>Object.values(db.estudo3d)[0].p"); assert r['t']==8 and r['e']==5 and sum(m[2] for m in r['m'])==8,r   # o resumo da cidade usa a mesma regra
        n=await val("()=>JSON.stringify([db.jogo,db.topics,db.roteiro.s])"); await joga(S)
        assert n==await val("()=>JSON.stringify([db.jogo,db.topics,db.roteiro.s])")   # abrir de novo não repete nada

        print('=== C) o cartão mostra e desfaz, e o desfeito não volta ===')
        t=await page.inner_text('#jogo-marcou'); assert 'População Negra' in t and 'Regência verbal e nominal e crase' in t,t
        await val("()=>{jogoDesfazer('s','neg');jogoDesfazer('r','fpor04')}"); await joga(S)
        assert await val("()=>[simFindSub('neg').studied,!!db.revisions.neg,!!db.roteiro.s.fpor04]")==[False,False,False]

        print('=== D) revisão vencida: só sai com 10 questões e 80% no jogo ===')
        await val("()=>{db.revisions.etica=[{date:todayStr(),completed:false}]}")
        S['dia']={T:{'1':[12,8,0]}}; await joga(S)
        assert await val("()=>db.revisions.etica.filter(r=>r.completed).length")==0 and await val("()=>db.jogoDias[todayStr()].etica")==[12,8]
        assert await val("()=>Object.keys(db.roteiro.r.fenf04||{}).length")==0
        S['dia']={T:{'1':[30,26,0]}}; await joga(S)
        r=await val("()=>Object.values(db.estudo3d)[0].p"); assert r['dq']==30 and r['d']==T and 'Código de Ética' in r['u'],r
        assert '30 questões hoje' in await val("()=>{showScreen('dashboard');const t=document.getElementById('p3-dia').innerText;showScreen('estudo3d');return t}")
        r=await val("()=>db.revisions.etica"); assert r[0]['completed'] and r[1]['date']>T,r
        assert list(await val("()=>Object.keys(db.roteiro.r.fenf04||{})"))==['1']   # a de 1 dia; a de 7 ainda não venceu

        print('=== E) toda a tabela é válida ===')
        r=await val("""()=>{const T=jogoTabela(),ids=new Set(Object.keys(T.dest)),ruim=[];const ve=(k,l)=>l.forEach(n=>{if(!ids.has(n))ruim.push(k+':'+n)});
          Object.entries(T.ex).concat(T.pre,Object.entries(T.lei)).forEach(([k,l])=>ve(k,l));Object.entries(T.rot).forEach(([k,g])=>{g.forEach(l=>ve(k,l));if(jogoNomeRot(k)==='Tema do Roteiro')ruim.push(k)});
          return [Object.keys(T.tit).length,ids.size,ruim]}""")
        assert r==[531,531,[]],r
        print('=== F) um pedaço do assunto não marca o assunto inteiro ===')
        r=await val("""()=>{const P='Política Nacional de Atenção Básica (Portaria 2.436/2017)',j=(s,t)=>jogoTemasDe({name:s},{name:t}).join();return [j('PNAB: gestão, financiamento e responsabilidades das esferas de governo',P),
          j('PNAB: UBS, população adscrita e tipos de equipe',P),j('Risco do Petróleo e Fatores Para Saúde','Gerenciamento de Resíduos'),j('RDC 222/2018 - Resíduos','Gerenciamento de Resíduos'),j('Anexação de arquivos','Uso de correio eletrônico'),j(P,'Políticas de Saúde').split(',').length]}""")
        assert r==['458','454,316','','269,314','356',8],r
        print('=== G) as questões do jogo somam no dia, nas matérias e no tema; nada conta duas vezes ===')
        ONT=await val("()=>addDays(todayStr(),-1)")
        S={'t':{'1':{'q':{str(k):int(k>1) for k in range(12)}},'2':{'q':{'0':1,'1':0}},'7':{'q':{'0':1}}},'rev':{'2':{'d':dia,'n':0}},'dia':{T:{'1':[8,6,3],'7':[1,1,0]}}}
        await joga(S)   # o progresso guardado passa a ser este; agora zera a conta
        await val("()=>{delete db.jogoQ;delete db.jogo.h;db.questoesPorDia={[todayStr()]:{n:20,c:15,x:5}};db.granDias={[todayStr()]:{q:20,a:15,d:{'405752':[20,15]},s:{}}};db.gran={em:Date.now(),desde:todayStr(),c:{[todayStr()]:[20,15]},m:{}};db.roteiro.g={}}")
        await joga(S); q=lambda:val("()=>[db.questoesPorDia,db.jogoQ]")
        r=await q()   # 20 do Gran + 9 do dia + 4 do tema 1 de antes do diário (a revisão não diz o dia); as 2 de crase foram ontem
        assert r[0]=={T:{'n':33,'c':26,'x':7},ONT:{'n':2,'c':1,'x':1}},r
        await joga(S); assert r==await q(),'abrir de novo contou outra vez'
        S['dia'][T]['1']=[10,8,3]; await joga(S); r=await q(); assert r[0][T]=={'n':35,'c':28,'x':7},r
        velho={**S,'dia':{T:{'1':[3,1,0]}}}; await joga(velho); assert r==await q(),'aparelho atrasado mexeu na conta'
        r=await val("()=>{granReceber({dias:{[todayStr()]:{q:25,a:20,d:{},s:{}}}});return db.questoesPorDia[todayStr()]}"); assert r=={'n':40,'c':33,'x':7},r   # o Gran soma só o que é dele
        r=await val("()=>{const o=granPeriodo(30);return [o.d['405752'],o.d['403587'],o.q,o.j]}"); assert r==[[15,13],[2,1],42,17],r   # o treino solto conta na matéria da sala dele
        assert await val("()=>jogoDoRoteiro('fenf04')")==[14,12]
        t=await val("()=>{showScreen('questoes');const t=document.getElementById('questoes-content').innerText;showScreen('estudo3d');return t}"); assert '15 na Cidade 3D' in t and 'Gran e cidade' in t,t[:400]
        print('=== H) questão repetida antes de 7 dias não soma, mas vale como revisão ===')
        antes=await q(); await val("()=>{db.revisions.etica=[{date:todayStr(),completed:false}];delete db.roteiro.r.fenf04}")
        S['dia'][T]['1']=[10,8,3,3,3]; await joga(S); assert antes==await q(),'repetida somou'
        assert await val("()=>[db.jogoDias[todayStr()].etica,db.revisions.etica[0].completed]")==[[13,11],True]
        await val("()=>{db.revisions.etica=[{date:todayStr(),completed:false}]}")
        S['dia'][T]['1']=[10,8,3,30,6]; await joga(S); assert not await val("()=>db.revisions.etica[0].completed"),'errou as repetidas e saiu da fila'
        print('=== I) questões extras (S.qb) marcam o assunto, sem somar de novo no dia ===')
        assert await val("()=>[jogoTemasDe({name:'Processo Transexualizador no SUS'},{name:'x'}),jogoTabela().tit[granNomeLimpo('Processo Transexualizador no SUS e direitos da população trans')]]")==[['534'],'534']
        antes=await q(); e0=await val("()=>Object.values(db.estudo3d)[0].p.q"); S['t']['0']={}; S['qb']={'0':{'x1':1,'x2':1,'x3':0,'x4':1,'x5':1}}; await joga(S)
        r=await val("()=>[Object.values(db.estudo3d)[0].p.q]"); assert r==[e0+5],(r,e0); assert antes==await q()
        print('=== J) lista com buracos (Firebase) e desconto negativo não travam a conta ===')
        await val("()=>{const r=db.jogoQ[todayStr()],l=[];Object.entries(r.t).forEach(([k,x])=>{if(+k>=0)l[+k]=x});r.t=JSON.parse(JSON.stringify(l));r.b={1:[-2,-1]};r.n-=2+4;}")
        n0=await val("()=>db.jogoQ[todayStr()].n"); S['dia'][T]['1'][0]+=1; await joga(S); r=await val("()=>[db.jogoQ[todayStr()].n,granPeriodo(30).q>0]"); assert r[1] and r[0]>=n0,r
        ruins=[e for e in real_errors(errs) if 'serviceWorker' not in e]; assert not ruins,ruins
        await b.close(); print('TUDO OK')

if __name__=="__main__":
    asyncio.run(main())
