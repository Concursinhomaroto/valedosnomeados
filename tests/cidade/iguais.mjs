// As regras de juntar o progresso existem em dois lugares: cidade.html (quem comprou) e app/index.html (Estudo 3D). Têm de ser as mesmas.
import fs from 'fs';const raiz=new URL('../../',import.meta.url);
const c=fs.readFileSync(new URL('cidade.html',raiz),'utf8'),a=fs.readFileSync(new URL('app/index.html',raiz),'utf8');
let x=c.slice(c.indexOf('const nada=x=>'),c.indexOf('// Até 28/12/2026 a junção estragava'));
for(const n of ['nada','obj','igual','juntarProg','juntar'])x=x.replace(new RegExp('\\b'+n+'\\b(?!:)','g'),n==='juntarProg'?'cidJuntarProg':'cid'+n[0].toUpperCase()+n.slice(1));
x=x.replace(/\b(DO_DIA|MEU)\b/g,'CID_$1');
const y=a.slice(a.indexOf('/*cid*/\n')+8,a.indexOf('/*fim cid*/'));
if(!x||x!==y){console.log('✗ as regras ficaram diferentes: copie de cidade.html');process.exit(1);}console.log('✓ mesmas regras nos dois lugares');
