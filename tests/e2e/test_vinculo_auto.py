# v404: o edital se liga sozinho ao mesmo assunto escrito de outro jeito, e só a ele.
# O que não dá certeza vira sugestão em "Conferir e ligar"; o que foi desligado à mão não volta.
import asyncio, sys
sys.path.insert(0,'.')
from test_sala import async_playwright, setup_page, make_seed, real_errors

def T(i,n,*subs): return {'id':i,'name':n,'icon':'📘','priority':2,'subtopics':[{'id':f'{i}_{j}','name':s,'priority':70,'studied':True} for j,s in enumerate(subs)]}
def A(*n): return [{'id':'a'+str(abs(hash(x))),'nome':x,'subId':None,'prev':0} for x in n]
CERTO={
 'Uso da crase':'Crase','2.5. Regência nominal e verbal':'Regência','Emprego dos sinais de pontuação e sua função no texto':'Pontuação',
 'PNAB':'Política Nacional de Atenção Básica (Portaria 2.436/2017)','Humanização no atendimento (PNH)':'Política Nacional de Humanização',
 'Agentes públicos: Regime Jurídico Único (Lei nº 8.112/1990 e suas alterações)':'Lei nº 8.112/1990: servidores federais',
 'Leis nº 8.080/1990 e nº 8.142/1990':'Lei 8080/90 + Decreto 8142/90','Manejo em PCR':None,'DEA':'Desfibrilador Automático Externo (DEA)',
 'Gerenciamento de resíduos (RDC ANVISA nº 222/2018)':'RDC 222/2018 - Resíduos de Serviços de Saúde','Imunização':'Vacinação',
 'Lei do exercício profissional':'Lei nº 7.498/1986: exercício da Enfermagem',
 # nunca por semelhança
 'Resolução CNS nº 453/2012':None,'Lei nº 8.745/1993':None,'Decreto nº 7.508/2011; Decreto nº 1.232/1994':None,'Uso do porquê':'Uso do porquê',
 'Princípios':None,'Linguagem':None,'Vacina da gripe':None,'Administração de materiais':None,'Atenção Básica':None}
def seed():
    return make_seed({'studyNickname':'R','studyCharacter':'ash',
     'kingdoms':[{'id':'p','name':'Português','icon':'✏️'},{'id':'e','name':'Enfermagem','icon':'💉'},{'id':'f','name':'Fiscal COREN-SP e COFEN','icon':'📋'}],
     'topics':{'p':[T('p1','Sintaxe','Crase','Regência','Pontuação','Uso do porquê'),T('p2','Textos','Funções da linguagem')],
      'e':[T('e1','Legislação','Lei nº 7.498/1986: exercício da Enfermagem','Resolução COFEN nº 453 de 2014 - Terapia Nutricional','Lei nº 8.112/1990: servidores federais','Política Nacional de Humanização'),
           T('e2','Lei 8080/90','Objetivos do SUS'),T('e3','Decreto 8142/90','Conselhos','Conferências'),T('e4','Decreto 7508/11','Regiões'),
           T('e5','Política Nacional de Atenção Básica (Portaria 2.436/2017)','PNAB: equipes','PNAB: gestão'),T('e6','Vacinação','BCG','Influenza'),
           T('e7','Urgência','Desfibrilador Automático Externo (DEA)','RCP em adulto: todos os cuidados'),T('e8','Administração em Enfermagem','Auditoria'),T('e9','Resíduos','RDC 222/2018 - Resíduos de Serviços de Saúde')],
      'f':[T('f1','Língua Portuguesa (SP e COFEN)','✅ Crase','Textos digitais (SP)','Redação (COFEN)'),T('f2','Gestão (COFEN)','Liderança')]},
     'editais':[{'id':'e1','nome':'Ministério','cargo':'Enfermeiro','banca':'X','data':'2099-01-17','icon':'📝','color':'#6c47ff','status':'inscrito',
        'disciplinas':[{'id':'d1','nome':'Geral','questoes':20,'assuntos':A(*CERTO)}]},
       {'id':'e2','nome':'COREN-SP','orgao':'COREN-SP','banca':'Quadrix','data':'2099-03-07','icon':'🩺','color':'#2563eb','status':'inscrito','disciplinas':[]}]})
LE="()=>{const o={};edFind('e1').disciplinas[0].assuntos.forEach(a=>o[a.nome]=edAlvoNome(a)||null);return o}"
async def main():
    async with async_playwright() as pw:
        browser,page,errors=await setup_page(pw, seed())
        try:
            await page.evaluate("()=>{showScreen('editais');edToggleConteudo('e1')}");await page.wait_for_timeout(300)
            r=await page.evaluate(LE);dif={k:(r[k],v) for k,v in CERTO.items() if r[k]!=v}
            assert not dif, dif
            assert await page.evaluate("()=>{const a=edFind('e1').disciplinas[0].assuntos.find(x=>/8.142/.test(x.nome));return edSubsDe(a).length+' '+edEstado(a)}")=='3 estudado'
            print('✓ liga o mesmo assunto escrito de outro jeito, e nada por semelhança')
            # desligado à mão não volta; "deixar no automático" religa
            await page.evaluate("()=>{const a=edFind('e1').disciplinas[0].assuntos[0];edAbrirVinculo('e1','d1',a.id);edDesvincular();renderEditais()}")
            assert (await page.evaluate(LE))['Uso da crase'] is None
            await page.evaluate("()=>{const a=edFind('e1').disciplinas[0].assuntos[0];edAbrirVinculo('e1','d1',a.id);edVoltarAuto()}")
            assert (await page.evaluate(LE))['Uso da crase']=='Crase'
            print('✓ desligar vale, e dá para voltar ao automático')
            # conferir e ligar
            await page.evaluate("()=>edConferir('e1')");await page.wait_for_timeout(200)
            n=await page.evaluate("()=>document.querySelectorAll('#ed-conf select').length")
            assert n==sum(v is None for v in CERTO.values()), n
            await page.evaluate("()=>{const s=document.querySelector('#ed-conf select[aria-label*=\"Manejo em PCR\"]');s.value='s:e7_1';if(s.value!=='s:e7_1')throw Error('RCP não foi sugerido');edConfConta();edConfSalvar()}")
            assert (await page.evaluate(LE))['Manejo em PCR']=='RCP em adulto: todos os cuidados'
            # o que foi ligado à mão ensina o próximo edital
            ap=await page.evaluate("()=>{const e={nome:'Outro',disciplinas:[{id:'x',nome:'E',questoes:0,assuntos:[{id:'y',nome:'12. Manejo em PCR'}]}]};edVincular(e);return edAlvoNome(e.disciplinas[0].assuntos[0])}")
            assert ap=='RCP em adulto: todos os cuidados', ap
            print('✓ conferir e ligar, e o próximo edital já vem ligado')
            # edital vazio que já existe como matéria
            await page.evaluate("()=>edToggleConteudo('e2')");await page.wait_for_timeout(100)
            await page.evaluate("()=>edDaMateria('e2')")
            d=await page.evaluate("()=>{renderEditais();return edFind('e2').disciplinas.map(d=>d.nome+': '+d.assuntos.map(a=>a.nome+'='+a.subId).join(', '))}")
            assert d==['Língua Portuguesa: Crase=f1_0, Textos digitais=f1_1'], d
            assert (await page.evaluate("()=>{const e={nome:'Outro',disciplinas:[{id:'x',nome:'P',assuntos:[{id:'y',nome:'Crase'}]}]};edVincular(e);return e.disciplinas[0].assuntos[0].subId}"))=='p1_0'
            print('✓ COREN-SP recebe a matéria dele, sem o que é só do COFEN')
            assert not real_errors(errors), real_errors(errors)
            print('OK')
        finally:
            await browser.close()
asyncio.run(main())
