/* Faixa que passa com as Atualizações 2026. Usada na página inicial e em cidades.html.
   Uma lista só, para as duas páginas nunca dizerem coisas diferentes.
   Para mudar: edite ITENS. Só entra o que foi conferido em fonte oficial (a fonte fica ao lado).
   `ate` = último dia em que a notícia vale; depois dele o item some sozinho. */
{
const ITENS=[
  {t:'COFEN: inscrições até 11/01/2027',ate:'2027-01-11'},                                   // edital 1/2026, Quadrix
  {t:'COFEN: prova em 28/02/2027',ate:'2027-02-28'},                                        // cofen.gov.br, edital 1/2026
  {t:'COREN-SP: inscrições até 11/01/2027',ate:'2027-01-11'},                               // quadrix.org.br/informacoes/3075
  {t:'COREN-SP: prova prevista para 07/03/2027',ate:'2027-03-07'},                          // portal.coren-sp.gov.br
  {t:'Lei 15.378/2026: Estatuto dos Direitos do Paciente'},                                 // planalto.gov.br
  {t:'Resolução Cofen 801/2026: prescrição de medicamentos pelo enfermeiro'},               // cofen.gov.br
  {t:'Portaria GM/MS 11.527/2026: Política Nacional de Qualidade e Segurança do Paciente'}, // gov.br/saude
  {t:'Resolução Cofen 810/2026: conciliação na fiscalização'},                              // cofen.gov.br
  {t:'Resolução Cofen 817/2026: enfrentamento ao racismo na Enfermagem'},                   // cofen.gov.br
  {t:'Resolução Cofen 818/2026: consulta rápida para a Atenção Primária'},                  // cofen.gov.br
  {t:'Vacinação 2026: pneumocócica 20-valente em transição com a 10-valente'}               // gov.br/saude, instrução normativa 2026
];
const d=new Date(),hoje=[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const vale=ITENS.filter(i=>!i.ate||i.ate>=hoje);
document.querySelectorAll('[data-faixa2026]').forEach(f=>{
  const lista=()=>{const u=document.createElement('ul');for(const i of vale){const l=document.createElement('li');l.textContent=i.t;u.append(l)}return u};
  const rolo=document.createElement('div');rolo.className='fx-rolo';
  const copia=lista();copia.setAttribute('aria-hidden','true'); // a segunda cópia só emenda o fim no começo
  rolo.append(lista(),copia);
  const selo=document.createElement('b');selo.textContent='Atualizações 2026';
  const pausa=document.createElement('button');pausa.type='button';pausa.setAttribute('aria-label','Parar a faixa');pausa.innerHTML='<i></i>';
  pausa.onclick=()=>{const p=f.classList.toggle('parada');pausa.setAttribute('aria-label',p?'Continuar a faixa':'Parar a faixa')};
  const janela=document.createElement('div');janela.className='fx-janela';janela.append(rolo);
  f.append(selo,janela,pausa);
  rolo.style.animationDuration=Math.round(rolo.scrollWidth/2/70)+'s'; // 70 px por segundo: dá para ler
});
}
