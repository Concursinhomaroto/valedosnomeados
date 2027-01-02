"""Estudo 3D (v400): a cidade chega em pedaços; internet que cai não joga fora o que já veio, e cópia ou endereço velho se conserta sozinho."""
import asyncio,sys,os
sys.path.insert(0,os.path.dirname(__file__))
from test_sala import async_playwright, setup_page, real_errors
from test_gran_ligado import seed

async def main():
    async with async_playwright() as p:
        b,page,errs=await setup_page(p,seed())
        await page.evaluate("""async()=>{window.N={};window.LE=[];window.CAI=new Set();window.AV=[];
          const pega=c=>c.split('/').reduce((o,k)=>o==null?null:o[k]??null,N);
          const poe=(c,v)=>{const l=c.split('/'),u=l.pop();l.reduce((o,k)=>o[k]=o[k]||{},N)[u]=JSON.parse(JSON.stringify(v));};window.POE=poe;
          currentUser={uid:'u',getIdToken:async()=>'k'};firebaseDB={goOffline(){},goOnline(){}};const ff=window.fetch;
          window.fetch=async(u,o)=>{const m=/^X:(.*)[.]json[?]shallow/.exec(u);if(!m)return ff(u,o);if(window.SEMREDE)throw 1;const v=pega(m[1]);return new Response(JSON.stringify(v&&typeof v==='object'?Object.fromEntries(Object.keys(v).map(k=>[k,true])):v));};
          userRef=c=>({toString:()=>'X:'+c,set:async v=>poe(c,v),once:async()=>{LE.push(c);if([...CAI].some(x=>c.endsWith(x)))throw 1;const v=pega(c);return{val:()=>v,exists:()=>v!=null};},on(){},off(){},remove:async()=>{},transaction:async f=>{poe(c,f(pega(c)));return{committed:true};}});
          const tt=window.toast;toast=(m,c)=>{AV.push(m);};
          const r=crypto.getRandomValues(new Uint8Array(60000));let s='';r.forEach(x=>s+=x.toString(16));
          const h='<!doctype html><html><head><title>Cidade teste</title></head><body><p id=v>OK'+s+'</p></body></html>';window.H=h;
          const b=zParaB64(await zComprimirTexto(h)),n=8,q=Math.ceil(b.length/n),P=[];for(let i=0;i<n;i++)P.push(b.slice(i*q,(i+1)*q));
          poe('vdn_3d/c1_2',P);db.estudo3d={c1:{nome:'Cidade teste',k:'',f:'c1_2',n,ts:1}};poe('vdn_v1/estudo3d/c1',db.estudo3d.c1);showScreen('estudo3d');}""")
        ped="()=>LE.filter(c=>c.startsWith('vdn_3d/')).map(c=>c.split('vdn_3d/')[1].replace('c1_2','novo'))"
        ok=lambda:page.wait_for_function("()=>e3Aberto&&e3Aberto.ok",timeout=8000)

        print('=== A) cai no meio: avisa, guarda o que veio e continua de onde parou ===')
        await page.evaluate("async()=>{CAI.add('c1_2/5');await e3Abrir('c1')}")
        assert await page.evaluate("()=>e3Aberto")is None
        av=await page.evaluate("()=>AV"); assert any('continua de onde parou' in a for a in av) and not any('deu errado' in a for a in av),av
        ja=await page.evaluate("async()=>{const r=[];for(let i=0;i<8;i++)if(await idbLer(e3Ped('c1_2',i)))r.push(i);return r}"); assert len(ja)>=5 and 5 not in ja,ja
        await page.evaluate("()=>{CAI.clear();LE.length=0;e3Abrir('c1')}"); await ok()
        l=await page.evaluate(ped); assert sorted(l)==[f'novo/{i}' for i in range(8) if i not in ja],l
        assert await page.evaluate("async()=>(await e3Texto(db.estudo3d.c1))===H"); await page.evaluate("()=>{e3Fechar();closeModal()}")

        print('=== B) já guardada: abre sem baixar nada ===')
        await page.evaluate("()=>{LE.length=0;e3Abrir('c1')}"); await ok(); assert await page.evaluate(ped)==[]; await page.evaluate("()=>{e3Fechar();closeModal()}")
        assert await page.evaluate("async()=>{for(let i=0;i<8;i++)if(await idbLer(e3Ped('c1_2',i)))return i;return -1}")==-1

        print('=== C) cópia estragada no aparelho: baixa de novo sozinha ===')
        await page.evaluate("async()=>{await idbGravar(e3Chave('c1_2'),{parts:['AAAA','BBBB']});LE.length=0;e3Abrir('c1')}"); await ok()
        assert len(await page.evaluate(ped))==8; await page.evaluate("()=>{e3Fechar();closeModal()}")

        print('=== D) trocada em outro aparelho: acha o arquivo novo ===')
        await page.evaluate("async()=>{db.estudo3d.c1={...db.estudo3d.c1,f:'c1_1',n:8};await idbGravar(e3Chave('c1_2'),null);e3Abrir('c1')}"); await ok()
        assert await page.evaluate("()=>db.estudo3d.c1.f")=='c1_2'; await page.evaluate("()=>{e3Fechar();closeModal()}")

        print('=== E) fechar durante o download não mostra erro ===')
        await page.evaluate("async()=>{await idbGravar(e3Chave('c1_2'),null);AV.length=0;const q=e3Abrir('c1');e3Fechar();await q}"); assert await page.evaluate("()=>AV")==[]
        print('=== F) o iPad regravou o endereço antigo (o caso de 01/01/2027): procura o arquivo mais novo e conserta a conta ===')
        await page.evaluate("async()=>{db.estudo3d.c1={...db.estudo3d.c1,f:'c1_1',n:8};POE('vdn_v1/estudo3d/c1',db.estudo3d.c1);POE('vdn_3d_ix/c1',null);await idbGravar(e3Chave('c1_2'),null);POE('vdn_3d/c1_3',['AAAA','BBBB']);e3Abrir('c1')}"); await ok()
        assert await page.evaluate("()=>[db.estudo3d.c1.f,db.estudo3d.c1.n,N.vdn_3d_ix.c1.f]")==['c1_2',8,'c1_2']; await page.evaluate("()=>{e3Fechar();closeModal()}")

        print('=== G) arquivo novo inalcançável: abre a versão guardada no aparelho ===')
        await page.evaluate("async()=>{POE('vdn_3d_ix/c1',{f:'c1_9',n:8,ts:9});POE('vdn_3d/c1_9',Array(8).fill('x'));CAI.add('c1_9/3');AV.length=0;e3Abrir('c1')}"); await ok()
        assert any('guardada' in a for a in await page.evaluate("()=>AV")); await page.evaluate("()=>{e3Fechar();closeModal();CAI.clear()}")

        print('=== H) trocar guarda o anterior e só apaga o de antes dele ===')
        await page.evaluate("async()=>{db.estudo3d.c1.f='c1_2';await e3Adicionar([new File([H],'c.html')],'c1')}")
        r=await page.evaluate("()=>[Object.keys(N.vdn_3d).includes('c1_2'),N.vdn_3d_ix.c1.f===db.estudo3d.c1.f,N.vdn_3d_ix.c1.a]"); assert r==[True,True,'c1_2'],r
        e=[x for x in real_errors(errs) if 'serviceWorker' not in x]; assert not e,e
        await b.close(); print('OK')
asyncio.run(main())
