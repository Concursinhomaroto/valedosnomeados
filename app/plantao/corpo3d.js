/* Caramelo e SUSana em 3D, para a cidade. Tudo é esculpido na hora por conta (massinha: bolas e rolos que se fundem),
   sem baixar modelo: pesa poucos KB. Cada um devolve as peças que se mexem (cabeça, boca, asa, rabo, pálpebra). */
window.PL_3D=(T)=>{
const {Vector3:V3,Euler,Quaternion}=T,H=Math.hypot,cor=c=>{const k=new T.Color(c);return[k.r,k.g,k.b]};
class Peca{constructor(){this.p=[];this.n=[];this.c=[];this.i=[]}
 /* massinha. prims: {e:[x,y,z],r:[a,b,c],g:[giro]} bola achatada · {a:[..],b:[..],r:[r1,r2]} rolo · {o:[x,y,z],R,r} argola. c = cor, k = quanto funde.
    tinta: [{e,r,g,c}] pinta a região por cima, sem mudar a forma */
 massa(prims,tinta=[],cel=.016){
  const prep=q=>{if(q.g){q.q=new Quaternion().setFromEuler(new Euler(...q.g)).invert()}q.cc=cor(q.c);return q};prims.forEach(prep);tinta.forEach(prep);const v=new V3;
  const d1=(q,x,y,z)=>{if(q.e){v.set(x-q.e[0],y-q.e[1],z-q.e[2]);if(q.q)v.applyQuaternion(q.q);const[a,b,c]=q.r,k0=H(v.x/a,v.y/b,v.z/c),k1=H(v.x/a/a,v.y/b/b,v.z/c/c);return k1<1e-6?-Math.min(a,b,c):k0*(k0-1)/k1}
   if(q.o){const u=H(x-q.o[0],z-q.o[2])-q.R;return H(u,(y-q.o[1])*(q.ach||1))-q.r}
   const[ax,ay,az]=q.a,bx=q.b[0]-ax,by=q.b[1]-ay,bz=q.b[2]-az,t=Math.max(0,Math.min(1,((x-ax)*bx+(y-ay)*by+(z-az)*bz)/(bx*bx+by*by+bz*bz)));return H(x-ax-bx*t,y-ay-by*t,z-az-bz*t)-(q.r[0]+(q.r[1]-q.r[0])*t)};
  const F=(x,y,z)=>{let d=9;for(const q of prims){const e=d1(q,x,y,z),k=q.k??.03;if(k<=0){d=Math.min(d,e);continue}const h=Math.max(k-Math.abs(d-e),0)/k;d=Math.min(d,e)-h*h*k*.25}return d};
  const lo=[9,9,9],hi=[-9,-9,-9];for(const q of prims){const m=q.e?[[q.e,Math.max(...q.r)]]:q.o?[[q.o,q.R+q.r]]:[[q.a,q.r[0]],[q.b,q.r[1]]];for(const[c,r]of m)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],c[k]-r-cel*2);hi[k]=Math.max(hi[k],c[k]+r+cel*2)}}
  const N=[0,1,2].map(k=>Math.ceil((hi[k]-lo[k])/cel)+1),[nx,ny,nz]=N,S=new Float32Array(nx*ny*nz),id=(i,j,k)=>i+nx*(j+ny*k);
  for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)S[id(i,j,k)]=F(lo[0]+i*cel,lo[1]+j*cel,lo[2]+k*cel);
  const vi=new Int32Array(nx*ny*nz).fill(-1),e=cel*.4;
  for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){let m=0,sx=0,sy=0,sz=0,n=0;const g=[];for(let c=0;c<8;c++){const s=S[id(i+(c&1),j+(c>>1&1),k+(c>>2))];g.push(s);if(s<0)m|=1<<c}if(!m||m===255)continue;
   for(const[a,b]of[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]]){if((g[a]<0)===(g[b]<0))continue;const t=g[a]/(g[a]-g[b]);sx+=(a&1)+((b&1)-(a&1))*t;sy+=(a>>1&1)+((b>>1&1)-(a>>1&1))*t;sz+=(a>>2)+((b>>2)-(a>>2))*t;n++}
   let x=lo[0]+(i+sx/n)*cel,y=lo[1]+(j+sy/n)*cel,z=lo[2]+(k+sz/n)*cel;let gx=F(x+e,y,z)-F(x-e,y,z),gy=F(x,y+e,z)-F(x,y-e,z),gz=F(x,y,z+e)-F(x,y,z-e);const l=H(gx,gy,gz)||1;gx/=l;gy/=l;gz/=l;const d=F(x,y,z);x-=gx*d;y-=gy*d;z-=gz*d;
   vi[id(i,j,k)]=this.p.length/3;this.p.push(x,y,z);this.n.push(gx,gy,gz);
   let w=0,cr=0,cg=0,cb=0;for(const q of prims){const f=Math.exp(-Math.max(0,d1(q,x,y,z))/(q.m??.005));w+=f;cr+=q.cc[0]*f;cg+=q.cc[1]*f;cb+=q.cc[2]*f}cr/=w;cg/=w;cb/=w;
   for(const q of tinta){const f=Math.max(0,Math.min(1,.5-d1(q,x,y,z)/(q.m??.012)));cr+=(q.cc[0]-cr)*f;cg+=(q.cc[1]-cg)*f;cb+=(q.cc[2]-cb)*f}this.c.push(cr,cg,cb)}
  const q4=(a,b,c,d,f)=>f?this.i.push(a,c,b,b,c,d):this.i.push(a,b,c,b,d,c);
  for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const s=S[id(i,j,k)]<0;
   if(s!==S[id(i+1,j,k)]<0)q4(vi[id(i,j-1,k-1)],vi[id(i,j,k-1)],vi[id(i,j-1,k)],vi[id(i,j,k)],!s);
   if(s!==S[id(i,j+1,k)]<0)q4(vi[id(i-1,j,k-1)],vi[id(i,j,k-1)],vi[id(i-1,j,k)],vi[id(i,j,k)],s);
   if(s!==S[id(i,j,k+1)]<0)q4(vi[id(i-1,j-1,k)],vi[id(i,j-1,k)],vi[id(i-1,j,k)],vi[id(i,j,k)],!s)}
  return this}
 geo(g,c,pos=[0,0,0],giro,esc=[1,1,1]){giro=giro||[0,0,0];const m=new T.Matrix4().compose(new V3(...pos),new Quaternion().setFromEuler(new Euler(...giro)),new V3(...esc));g.applyMatrix4(m);const b=this.p.length/3,a=g.attributes,k=cor(c);this.p.push(...a.position.array);this.n.push(...a.normal.array);for(let i=0;i<a.position.count;i++)this.c.push(...k);for(const i of g.index.array)this.i.push(b+i);g.dispose();return this}
 bola(p,r,c,giro,s=16){r=r.length?r:[r,r,r];return this.geo(new T.SphereGeometry(1,s,Math.round(s*.75)),c,p,giro,r)}
 caixa(p,t,c,giro){return this.geo(new T.BoxGeometry(...t),c,p,giro)}
 anel(p,R,r,c,giro){return this.geo(new T.TorusGeometry(R,r,8,22),c,p,giro)}
 malha(mat,sombra){const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.setIndex(this.i);g.computeBoundingSphere();const m=new T.Mesh(g,mat);m.castShadow=!!sombra;return m}}
const pelo=new T.MeshStandardMaterial({vertexColors:true,roughness:.78,metalness:0}),liso=new T.MeshStandardMaterial({vertexColors:true,roughness:.32,metalness:0});
const grupo=(p,...f)=>{const g=new T.Group;g.position.set(...p);f.forEach(x=>g.add(x));return g};
const INK='#10152e';
/* olhos: branco, íris e pupila afundadas umas nas outras, com brilho */
const olhos=(x,y,z,r,iris,ab=.0)=>{const o=new Peca,pal=new Peca;for(const s of[-1,1]){const dx=Math.sin(ab)*s,dz=Math.cos(ab);o.bola([s*x,y,z],r,'#ffffff');o.bola([s*x+dx*r*.42-s*.12*r,y-.02*r,z+dz*r*.42],r*.68,iris);o.bola([s*x+dx*r*.72-s*.14*r,y-.02*r,z+dz*r*.72],r*.45,'#0a0c18');o.bola([s*x+dx*r*1.02+r*.05,y+r*.27,z+dz*r*1.02],r*.14,'#ffffff',0,8)}return o.malha(liso)};
const palpebras=(x,y,z,r,c)=>{const o=new Peca;for(const s of[-1,1])o.bola([s*x,y,z],r*1.2,c);const m=o.malha(pelo);m.visible=false;return m};

function caramelo(){const L='#d98a3a',E='#b9682a',C='#f7e2bd',J='#17b07c',R='#f23f6c';
 const corpo=new Peca().massa([
  {e:[0,.2,-.12],r:[.19,.18,.21],c:L},{a:[0,.25,-.05],b:[0,.5,.05],r:[.175,.145],c:J,k:.05},
  {e:[-.165,.15,.0],r:[.085,.14,.165],c:L,k:.03},{e:[.165,.15,.0],r:[.085,.14,.165],c:L,k:.03},{e:[-.185,.04,.165],r:[.06,.042,.1],c:C},{e:[.185,.04,.165],r:[.06,.042,.1],c:C},
  {a:[-.09,.43,.1],b:[-.092,.07,.2],r:[.066,.05],c:L,k:.02},{a:[.09,.43,.1],b:[.092,.07,.2],r:[.066,.05],c:L,k:.02},{e:[-.092,.04,.235],r:[.062,.043,.085],c:C,k:.03},{e:[.092,.04,.235],r:[.062,.043,.085],c:C,k:.03},
  {a:[0,.5,.05],b:[0,.68,.09],r:[.125,.12],c:L,k:.04}],
  [{e:[-.09,.42,.1],r:[.11,.14,.16],c:J},{e:[.09,.42,.1],r:[.11,.14,.16],c:J},{e:[0,.42,.0],r:[.25,.13,.25],c:J}],.019);
 /* unhas, lenço rosa de bolinhas e crachá */
 for(const s of[-1,1])for(const k of[-1,0,1]){corpo.bola([s*.092+k*.032,.03,.312],[.011,.011,.013],INK,0,8);corpo.bola([s*.185+k*.031,.03,.257],[.01,.01,.012],INK,0,8)}
 corpo.massa([{o:[0,.59,.07],R:.135,r:.042,ach:.8,c:R},{a:[0,.53,.21],b:[0,.42,.238],r:[.07,.012],c:R,k:.05},{a:[-.06,.55,.19],b:[0,.43,.238],r:[.035,.012],c:R},{a:[.06,.55,.19],b:[0,.43,.238],r:[.035,.012],c:R}],[],.0155);
 for(let k=0;k<9;k++){const a=-1.6+k*.4;corpo.bola([Math.sin(a)*.176,.592,.07+Math.cos(a)*.176],[.015,.015,.005],'#ffffff',[0,a,0],10)}for(const[x,y,z]of[[-.04,.515,.272],[.04,.515,.272],[0,.468,.264]])corpo.bola([x,y,z],[.013,.013,.006],'#ffffff',[.35,x*8,0],10);
 corpo.caixa([-.115,.385,.232],[.078,.055,.008],'#ffffff',[-.12,-.35,0]).caixa([-.115,.407,.235],[.078,.014,.009],'#2456e6',[-.12,-.35,0]).bola([-.133,.38,.232],[.012,.013,.012],L,0,8);
 const rabo=grupo([0,.13,-.3],new Peca().massa([{a:[0,0,0],b:[0,.07,-.14],r:[.042,.04],c:L},{a:[0,.07,-.14],b:[0,.22,-.17],r:[.04,.036],c:L},{a:[0,.22,-.17],b:[0,.31,-.1],r:[.036,.022],c:C}],[],.016).malha(pelo));
 const cab=new Peca().massa([
  {e:[0,.15,.02],r:[.185,.17,.165],c:L},{e:[-.085,.075,.075],r:[.098,.09,.09],c:L,k:.05},{e:[.085,.075,.075],r:[.098,.09,.09],c:L,k:.05},
  {e:[0,.092,.18],r:[.092,.066,.125],c:C,k:.05},{e:[-.045,.066,.2],r:[.066,.055,.088],c:C,k:.02},{e:[.045,.066,.2],r:[.066,.055,.088],c:C,k:.02},
  {e:[-.125,.33,-.01],r:[.062,.135,.034],g:[-.1,0,.32],c:E,k:.03},{e:[.13,.285,.0],r:[.07,.06,.04],g:[0,0,-.5],c:E,k:.03},{e:[.2,.225,.035],r:[.055,.105,.032],g:[-.25,0,.35],c:E,k:.03},
  {a:[0,.3,.03],b:[-.035,.385,.05],r:[.028,.006],c:L},{a:[0,.3,.03],b:[.01,.4,.03],r:[.028,.006],c:L},{a:[0,.3,.03],b:[.045,.37,.045],r:[.026,.006],c:L}],
  [{e:[0,.25,.14],r:[.032,.13,.12],c:C,m:.016},{e:[-.13,.34,.04],r:[.034,.095,.035],g:[-.1,0,.32],c:'#f3a797'},{e:[0,.04,.17],r:[.062,.024,.12],c:'#5a0f22'}],.0155);
 cab.bola([0,.135,.3],[.045,.033,.03],INK).bola([-.014,.153,.32],[.013,.006,.007],'#8d93ad',0,8);
 for(const s of[-1,1])for(const[a,b]of[[.062,.075],[.085,.06],[.07,.045]])cab.bola([s*a,b,.283-a*.42],.0055,E,0,6);
 const quei=grupo([0,.045,.09],new Peca().massa([{e:[0,-.014,.09],r:[.066,.03,.1],c:C},{e:[0,-.01,.0],r:[.07,.035,.05],c:C}],[{e:[0,.03,.09],r:[.052,.034,.085],c:'#6b1026',m:.006}],.0125).bola([0,.01,.1],[.037,.011,.075],'#ff7d95').malha(pelo));
 const sob=grupo([0,.235,.165],new Peca().massa([-1,1].flatMap(s=>[{a:[s*.075-.036,-.004,0],b:[s*.075,.008,.008],r:[.011,.013],c:'#6d3510'},{a:[s*.075,.008,.008],b:[s*.075+.036,-.002,0],r:[.013,.01],c:'#6d3510'}]),[],.0075).malha(pelo));
 const pal=palpebras(.076,.165,.138,.05,E),cabeca=grupo([0,.66,.09],cab.malha(pelo,1),olhos(.076,.165,.138,.05,'#7a3d12',.12),pal,quei,sob);
 return{g:grupo([0,0,0],corpo.malha(pelo,1),rabo,cabeca),cabeca,quei,pal,sob,rabo,abre:.62}}

function susana(){const V='#e8243c',A='#2456e6',Y='#ffc91f',W='#fff8ef',B='#fbeac4',K='#262c45';
 const corpo=new Peca().massa([{e:[0,.4,0],r:[.165,.245,.155],c:A},{e:[0,.19,-.02],r:[.13,.12,.125],c:V,k:.04},{a:[0,.55,0],b:[0,.68,.0],r:[.125,.125],c:V,k:.03},
   {e:[-.075,.09,.01],r:[.055,.075,.06],c:V},{e:[.075,.09,.01],r:[.055,.075,.06],c:V}],
  [{e:[0,.44,.2],r:[.066,.16,.09],c:'#ffffff',m:.016},{e:[0,.7,.05],r:[.2,.13,.2],c:V}],.018);
 /* cordão, crachá, bolsos, canetas, pés */
 for(const s of[-1,1]){corpo.geo(new T.CylinderGeometry(.006,.006,.2,6),'#12b37a',[s*.028,.48,.153],[-.12,0,s*-.28]);
  corpo.geo(new T.CylinderGeometry(.018,.016,.07,8),'#6f7488',[s*.075,.035,.015]);for(const k of[-.5,0,.5])corpo.bola([s*.075+Math.sin(k)*.05,.014,.02+Math.cos(k)*.055],[.016,.014,.05],'#6f7488',[0,k,0],10);corpo.bola([s*.075,.014,-.035],[.015,.013,.035],'#6f7488',0,8)}
 corpo.caixa([0,.365,.168],[.07,.085,.01],'#ffffff',[.02,0,0]).bola([0,.38,.172],[.017,.017,.006],V,0,10).caixa([0,.345,.173],[.044,.008,.004],K);
 corpo.caixa([.108,.34,.128],[.066,.06,.012],'#1a43bd',[.05,.72,0]).geo(new T.CylinderGeometry(.006,.006,.06,6),Y,[.1,.385,.143]).geo(new T.CylinderGeometry(.006,.006,.06,6),'#ff4f79',[.12,.383,.13]);
 /* rabo de arara: três penas compridas */
 const rabo=grupo([0,.14,-.12],new Peca().massa([{a:[0,0,0],b:[0,-.42,-.2],r:[.05,.014],c:V,k:.01},{a:[-.03,0,0],b:[-.065,-.33,-.16],r:[.045,.014],c:A,k:.01},{a:[.03,0,0],b:[.065,-.33,-.16],r:[.045,.014],c:A,k:.01},{a:[0,0,.01],b:[0,-.2,-.11],r:[.055,.03],c:Y,k:.01}],[],.0165).malha(pelo));
 const asa=s=>new Peca().massa([{e:[s*.015,-.05,0],r:[.045,.12,.1],c:V},{a:[s*.02,-.1,-.01],b:[s*.03,-.24,-.035],r:[.07,.05],c:Y,k:.03},{a:[s*.025,-.16,.03],b:[s*.035,-.33,.02],r:[.04,.018],c:A,k:.012},{a:[s*.025,-.17,-.02],b:[s*.035,-.36,-.045],r:[.04,.018],c:A,k:.012},{a:[s*.025,-.16,-.07],b:[s*.035,-.32,-.105],r:[.038,.016],c:A,k:.012}],[],.0145);
 const asaE=grupo([-.145,.55,0],asa(-1).malha(pelo));asaE.rotation.set(.25,.3,-.62);
 const asaD=grupo([.145,.55,0],asa(1).malha(pelo));asaD.rotation.set(-1.05,-.25,.42);
 const pr=new Peca().caixa([0,0,0],[.19,.25,.014],'#ff8a1f').caixa([0,-.008,.009],[.16,.205,.006],'#ffffff').caixa([0,.12,.014],[.07,.028,.014],'#9fb0cc');for(let k=0;k<4;k++)pr.caixa([.018,.06-k*.042,.014],[.09,.009,.003],K).bola([-.055,.06-k*.042,.013],[.01,.01,.004],k<3?'#12b37a':'#ff4f79',0,8);
 const prancha=grupo([.235,.36,.235],pr.malha(liso));prancha.rotation.set(-.3,.28,-.1);
 const cab=new Peca().massa([{e:[0,.145,0],r:[.165,.17,.16],c:V},{e:[0,.03,0],r:[.128,.09,.125],c:V,k:.05},
   {a:[0,.28,-.01],b:[-.01,.42,-.06],r:[.04,.012],c:V},{a:[.0,.28,.02],b:[.02,.41,.02],r:[.036,.01],c:V},{a:[-.03,.27,.03],b:[-.065,.375,.03],r:[.032,.01],c:V}],
  [{e:[-.085,.125,.115],r:[.085,.083,.1],c:W,m:.01},{e:[.085,.125,.115],r:[.085,.083,.1],c:W,m:.01}],.0155);
 for(const s of[-1,1])for(let k=0;k<3;k++)cab.bola([s*(.118-k*.007),.092-k*.021,.112-k*.004],[.024,.0042,.012],V,[0,s*.8,s*.12],8);
 for(const s of[-1,1])cab.anel([s*.155,.0,.03],.036,.0085,'#f5b81c',[0,s*.45,0]);
 for(let k=0;k<5;k++){const a=k*1.2566;cab.bola([.1+Math.cos(a)*.034,.3+Math.sin(a)*.034,.075],[.026,.026,.013],'#ff8fc7',[-.35,.3,0],10)}cab.bola([.102,.3,.088],.016,Y,0,10);
 cab.massa([{a:[0,.15,.115],b:[0,.125,.215],r:[.07,.056],c:B,k:.03},{a:[0,.125,.215],b:[0,.055,.268],r:[.056,.034],c:B,k:.03},{a:[0,.055,.268],b:[0,-.02,.262],r:[.034,.007],c:B,k:.02}],[{e:[0,-.015,.275],r:[.06,.055,.05],c:K,m:.02}],.0135);
 for(const s of[-1,1])cab.bola([s*.022,.185,.178],[.007,.007,.007],K,0,8);
 const quei=grupo([0,.055,.09],new Peca().massa([{a:[0,-.012,.03],b:[0,-.03,.12],r:[.052,.03],c:K,k:.03}],[{e:[0,.03,.08],r:[.036,.045,.06],c:'#6b1026',m:.006}],.0115).bola([0,.006,.085],[.022,.013,.04],'#ff7d95',[.25,0,0]).malha(liso));
 const sob=grupo([0,.235,.135],new Peca().massa([-1,1].flatMap(s=>[{a:[s*.092-.036,-.006,-.004*s],b:[s*.092,.007,.006],r:[.007,.0105],c:INK},{a:[s*.092,.007,.006],b:[s*.092+.036,-.004,.004*s],r:[.0105,.007],c:INK}]),[],.007).malha(pelo));
 for(const s of[-1,1])for(let k=0;k<3;k++)cab.geo(new T.CylinderGeometry(.002,.0045,.038,5),INK,[s*(.134+k*.004),.2-k*.013,.128-k*.006],[.5,0,-s*(.75+k*.28)]);
 const pal=palpebras(.092,.165,.112,.046,'#9b5cff'),cabeca=grupo([0,.69,0],cab.malha(pelo,1),olhos(.092,.165,.112,.046,'#f5a800',.28),pal,quei,sob);
 return{g:grupo([0,0,0],corpo.malha(pelo,1),rabo,asaE,asaD,prancha,cabeca),cabeca,quei,pal,sob,rabo,asa:asaE,prancha,asaD,abre:.75}}

/* o banco onde os dois ficam, com a placa */
function posto(){const M='#c98a4b',N='#a96d35',o=new Peca;
 for(const z of[-.17,0,.17])o.caixa([0,.42,z],[1.7,.05,.155],z?M:'#d3975a');for(const x of[-.7,.7]){o.caixa([x,.2,-.17],[.08,.4,.08],N).caixa([x,.2,.17],[.08,.4,.08],N).caixa([x,.33,0],[.06,.07,.3],N);o.caixa([x*1.08,0.92,-.34],[.07,1.84,.07],'#2b3560')}
 const c=document.createElement('canvas');c.width=1024;c.height=280;const k=c.getContext('2d');k.fillStyle=INK;k.fillRect(0,0,1024,280);k.fillStyle='#ffd021';k.fillRect(16,16,992,248);k.fillStyle=INK;k.textAlign='center';k.textBaseline='middle';
 k.font='800 118px "Archivo Narrow","Arial Narrow",Arial,sans-serif';k.fillText('PLANTÃO DA CONFUSÃO',512,112,930);k.font='700 52px "Arial Narrow",Arial,sans-serif';k.fillText('Caramelo e SUSana contam. Você julga.',512,207,900);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;const p=new T.Mesh(new T.PlaneGeometry(1.95,.533),new T.MeshStandardMaterial({map:t,roughness:.7}));p.position.set(0,1.86,-.29);
 o.caixa([0,1.86,-.32],[1.99,.573,.05],INK);return grupo([0,0,0],o.malha(pelo,1),p)}
return{caramelo,susana,posto}};
