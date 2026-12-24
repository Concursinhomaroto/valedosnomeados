# -*- coding: utf-8 -*-
# Erro de fora (menu Compartilhar, extensão) não assusta; erro do app avisa. Os dois ficam anotados.
import asyncio, sys
sys.path.insert(0,'.')
from test_sala import async_playwright, setup_page, make_seed
async def main():
    async with async_playwright() as p:
        b,page,errs=await setup_page(p,make_seed({}))
        await page.evaluate("()=>{errosAnotados=0;errosVistos.clear();lastWarningAt=0;window.G=[];window.A=[];userRef=c=>({set:v=>{G.push([c,v]);return Promise.resolve();}});toast=m=>A.push(m);}")
        await page.evaluate("""async()=>{const d=e=>dispatchEvent(new ErrorEvent('error',e)),fora=new Error('de fora');fora.stack='x@safari-extension://abc:1:1';
          d({message:'Script error.',filename:'',error:null});d({message:'de fora',error:fora,filename:''});d({message:'ResizeObserver loop limit exceeded',filename:location.href});
          Promise.reject(new DOMException('x','AbortError'));Promise.reject(undefined);await new Promise(r=>setTimeout(r,100));}""")
        r=await page.evaluate("()=>[A.length,G.length]"); assert r==[0,5],r
        await page.evaluate("()=>{setTimeout(()=>openKingdom(null),0);}"); await page.wait_for_timeout(200)
        r=await page.evaluate("()=>[A.length,G.length,G[5][0].startsWith('vdn_erros/'),G[5][1].msg,JSON.stringify(G).includes('undefined:')]")
        assert r[:3]==[1,6,True] and 'null' in r[3],r
        await page.evaluate("()=>{for(let i=0;i<30;i++)erroAnotar('erro',new Error('n'+i));}"); assert await page.evaluate("()=>G.length")==10
        await b.close(); print('TUDO OK')
asyncio.run(main())
