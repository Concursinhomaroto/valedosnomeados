/* Caramelo do Plantão e SUSana: os dois personagens, desenhados em SVG.
   Desenho (e não foto) porque a boca, a pálpebra e a asa precisam se mexer junto com a voz, e assim pesa quase nada.
   Peças que se mexem: .pl-boca (abre com o volume da voz), .pl-olho (pisca), .pl-sob (sobrancelha), .pl-cab (cabeça), .pl-braco. */
(function(){
const T='#0b1230';
const tr=(w=7)=>`stroke="${T}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const caramelo=`<svg viewBox="0 0 400 430" class="pl-fig pl-caramelo" role="img" aria-label="Caramelo do Plantão, um vira-lata caramelo de bandana rosa">
 <g class="pl-corpo">
  <path d="M62 440C58 352 96 306 150 296L250 296C306 306 344 352 340 440Z" fill="#19bd84" ${tr()}/>
  <path d="M62 440C60 384 74 350 98 326C104 360 100 400 104 440Z" fill="#0f9a69"/>
  <path d="M106 440C104 408 105 384 98 356M296 440C298 408 297 384 304 356" fill="none" ${tr(5)}/>
  <path d="M232 372h50v44q-25 12-50 0Z" fill="#15a873" ${tr(5)}/>
  <path d="M142 292C150 336 176 360 200 372C224 360 250 336 258 292Z" fill="#e79a45" ${tr(6)}/>
  <path d="M168 330q32 20 64 0q-10 26-32 38q-22-12-32-38Z" fill="#fbe3bd"/>
  <path d="M118 282C150 318 250 318 282 282L292 306C268 330 236 338 214 340L200 392L172 338C146 334 124 322 108 306Z" fill="#ff4f79" ${tr()}/>
  <g fill="#ffd3de"><circle cx="150" cy="316" r="5.5"/><circle cx="182" cy="328" r="5.5"/><circle cx="216" cy="326" r="5.5"/><circle cx="250" cy="313" r="5.5"/><circle cx="198" cy="354" r="5.5"/></g>
  <g transform="rotate(-5 142 396)"><rect x="112" y="372" width="66" height="42" rx="7" fill="#fff" ${tr(5)}/><rect x="112" y="372" width="66" height="13" rx="6" fill="#2456e6"/><path d="M112 385h66" ${tr(4)}/><circle cx="127" cy="399" r="7" fill="#e79a45"/><path d="M141 395h27M141 403h18" stroke="${T}" stroke-width="4" stroke-linecap="round"/></g>
 </g>
 <g class="pl-cab">
  <g class="pl-orelha1"><path d="M118 118C96 74 88 34 98 16C128 22 164 52 176 84Z" fill="#c9742a" ${tr()}/><path d="M124 100C110 72 106 50 109 38C128 46 146 64 156 82Z" fill="#ffb3a6"/></g>
  <g class="pl-orelha2"><path d="M238 78C268 44 318 44 334 78C346 104 344 140 326 158C304 150 284 128 276 104Z" fill="#c9742a" ${tr()}/><path d="M276 104C292 96 312 92 334 96" fill="none" ${tr(5)}/></g>
  <path d="M184 78q-12-28 6-44q0 14 12 18q0-14 18-18q-12 18 0 44" fill="#eda14a" ${tr(6)}/>
  <path d="M200 66C268 64 306 112 306 172C306 236 262 290 200 290C138 290 94 236 94 172C94 112 132 64 200 66Z" fill="#eda14a" ${tr()}/>
  <path d="M94 172C94 236 138 290 200 290C158 272 124 226 122 170C120 134 132 100 152 80C114 98 94 134 94 172Z" fill="#d4822f" opacity=".75"/>
  <path d="M180 72C188 98 188 118 184 140C194 150 206 150 216 140C212 118 212 98 222 71C208 64 192 65 180 72Z" fill="#fbe3bd"/>
  
  <g class="pl-boca-tudo">
   <g class="pl-queixo"><path d="M152 226C156 276 178 292 200 292C222 292 244 276 248 226Z" fill="#fbe3bd" ${tr(6)}/>
    <path d="M162 226C166 264 182 278 200 278C218 278 234 264 238 226Z" fill="#6b1026"/><path class="pl-lingua" d="M174 262C178 244 222 244 226 262C218 276 208 279 200 279C192 279 182 276 174 262Z" fill="#ff7d95"/></g>
   <path d="M200 168C236 162 268 190 264 220C260 246 222 250 200 234C178 250 140 246 136 220C132 190 164 162 200 168Z" fill="#fff0d6" ${tr(6)}/>
   <path d="M200 206V234" ${tr(6)}/>
   <g fill="#c9742a"><circle cx="160" cy="216" r="3.6"/><circle cx="150" cy="226" r="3.4"/><circle cx="168" cy="229" r="3.4"/><circle cx="240" cy="216" r="3.6"/><circle cx="250" cy="226" r="3.4"/><circle cx="232" cy="229" r="3.4"/></g>
   <path d="M170 182C172 166 228 166 230 182C230 198 212 210 200 210C188 210 170 198 170 182Z" fill="${T}"/><path d="M182 179q9-7 20-5" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".85"/>
  </g>
  <g class="pl-olho"><ellipse cx="152" cy="146" rx="23" ry="25" fill="#fff" ${tr(6)}/><ellipse cx="248" cy="146" rx="23" ry="25" fill="#fff" ${tr(6)}/>
   <g class="pl-iris"><circle cx="157" cy="150" r="14" fill="#6b3410"/><circle cx="243" cy="150" r="14" fill="#6b3410"/><circle cx="157" cy="150" r="8" fill="${T}"/><circle cx="243" cy="150" r="8" fill="${T}"/><circle cx="163" cy="143" r="5" fill="#fff"/><circle cx="249" cy="143" r="5" fill="#fff"/></g></g>
  <g class="pl-palp"><path d="M126 148C126 112 178 112 178 148Z" fill="#d4822f" ${tr(6)}/><path d="M222 148C222 112 274 112 274 148Z" fill="#d4822f" ${tr(6)}/></g>
  <path class="pl-sob pl-sob1" d="M128 112Q148 98 172 110" fill="none" stroke="#8a4513" stroke-width="11" stroke-linecap="round"/>
  <path class="pl-sob pl-sob2" d="M228 104Q252 86 274 100" fill="none" stroke="#8a4513" stroke-width="11" stroke-linecap="round"/>
 </g></svg>`;
const susana=`<svg viewBox="0 0 400 430" class="pl-fig pl-susana" role="img" aria-label="SUSana, uma arara vermelha de colete azul e prancheta">
 <g class="pl-corpo">
  <path d="M84 440C76 352 110 292 158 280L242 280C290 292 324 352 316 440Z" fill="#fff" ${tr()}/>
  <path d="M84 440C76 352 108 298 150 283C160 330 168 388 168 440Z" fill="#2456e6" ${tr()}/><path d="M316 440C324 352 292 298 250 283C240 330 232 388 232 440Z" fill="#2456e6" ${tr()}/>
  <path d="M96 420C94 372 108 332 132 310C124 352 122 392 126 440H96Z" fill="#1a43bd"/>
  <path d="M246 380h48v40h-50Z" fill="#1f4dd2" ${tr(5)}/><path d="M255 370v24" stroke="#ffd021" stroke-width="8" stroke-linecap="round"/><path d="M269 368v26" stroke="#ff4f79" stroke-width="8" stroke-linecap="round"/>
  <path d="M158 284C170 330 190 352 200 366C212 350 230 330 242 284" fill="none" stroke="#12b37a" stroke-width="8"/><rect x="178" y="362" width="44" height="54" rx="7" fill="#fff" ${tr(5)}/><circle cx="200" cy="382" r="10" fill="#ff3b4e"/><path d="M188 402h24" stroke="${T}" stroke-width="5" stroke-linecap="round"/>
 </g>
 <g class="pl-asa-quadril"><path d="M102 306C52 312 14 350 22 392C30 414 58 420 86 410C96 380 104 346 118 326Z" fill="#ff3b4e" ${tr()}/><path d="M26 374C40 350 70 338 100 340L88 408C58 420 28 412 22 392Z" fill="#ffd021" ${tr(5)}/><path d="M22 392C32 370 62 366 94 372L86 410C58 422 30 414 22 392Z" fill="#2456e6" ${tr(5)}/><path d="M46 378L44 409M68 373L68 413" ${tr(5)}/></g>
 <g class="pl-braco"><g transform="rotate(9 330 330)"><rect x="286" y="268" width="92" height="116" rx="9" fill="#ff8a1f" ${tr()}/><rect x="297" y="284" width="70" height="90" rx="3" fill="#fff" ${tr(4)}/><rect x="314" y="259" width="36" height="18" rx="6" fill="#9fb0cc" ${tr(5)}/><path d="M308 306l5 6 9-11M308 328l5 6 9-11" fill="none" stroke="#12b37a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M330 307h26M330 329h26M330 351h20" stroke="${T}" stroke-width="4.5" stroke-linecap="round"/><path d="M308 345l12 12m0-12l-12 12" stroke="#ff4f79" stroke-width="5" stroke-linecap="round"/></g>
  <path d="M294 308C330 322 356 350 372 392C350 414 306 416 282 402C276 366 278 336 294 308Z" fill="#ff3b4e" ${tr()}/><path d="M284 366C312 356 340 358 362 370L372 392C350 414 306 416 282 402Z" fill="#ffd021" ${tr(5)}/><path d="M282 386C312 376 344 378 372 392C350 416 306 418 282 402Z" fill="#2456e6" ${tr(5)}/></g>
 <g class="pl-cab">
  <path d="M156 58C140 34 146 14 160 4C166 18 172 22 180 28C182 12 194 2 208 0C206 14 212 22 218 30C228 18 242 16 252 20C246 34 246 44 244 58Z" fill="#ff3b4e" ${tr()}/>
  <path d="M200 40C268 40 304 92 302 158C300 230 262 296 200 298C138 296 100 230 98 158C96 92 132 40 200 40Z" fill="#ff3b4e" ${tr()}/>
  <path d="M98 158C100 230 138 296 200 298C156 280 128 226 124 164C120 114 136 74 160 50C118 66 96 110 98 158Z" fill="#d81f3a" opacity=".8"/>
  <path d="M112 166C108 120 138 98 172 108C192 116 196 132 200 146C204 132 208 116 228 108C262 98 292 120 288 166C284 206 262 226 240 222L160 222C138 226 116 206 112 166Z" fill="#fff6ee" ${tr(5)}/>
  <g stroke="#ff3b4e" stroke-width="4" stroke-linecap="round" fill="none"><path d="M124 186q10 6 22 4M130 202q12 5 24 1M276 186q-10 6-22 4M270 202q-12 5-24 1"/></g>
  <g class="pl-boca-tudo">
   <g class="pl-queixo"><path d="M162 218C160 262 180 284 200 284C220 284 240 262 238 218Z" fill="#26304f" ${tr(6)}/><path d="M172 216C172 250 186 266 200 266C214 266 228 250 228 216Z" fill="#6b1026"/><path d="M182 250C186 232 214 232 218 250C212 262 206 266 200 266C194 266 188 262 182 250Z" fill="#ff7d95"/></g>
   <path d="M200 138C240 138 258 170 254 204C252 220 240 226 228 224C218 224 212 234 206 252C203 260 197 260 194 252C188 234 182 224 172 224C160 226 148 220 146 204C142 170 160 138 200 138Z" fill="#fff0cf" ${tr()}/>
   <path d="M160 196C162 172 176 154 196 150" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"/><path d="M206 252C212 234 218 224 228 224C240 226 252 220 254 204C240 214 222 208 212 216C204 224 202 238 200 256Z" fill="#26304f" opacity=".9"/>
   <circle cx="184" cy="160" r="4.5" fill="${T}"/><circle cx="216" cy="160" r="4.5" fill="${T}"/>
  </g>
  <g class="pl-olho"><ellipse cx="148" cy="142" rx="24" ry="25" fill="#fff" ${tr(6)}/><ellipse cx="252" cy="142" rx="24" ry="25" fill="#fff" ${tr(6)}/>
   <g class="pl-iris"><circle cx="153" cy="146" r="14" fill="#f5a800"/><circle cx="247" cy="146" r="14" fill="#f5a800"/><circle cx="153" cy="146" r="8.5" fill="${T}"/><circle cx="247" cy="146" r="8.5" fill="${T}"/><circle cx="159" cy="139" r="5" fill="#fff"/><circle cx="253" cy="139" r="5" fill="#fff"/></g>
   <path d="M126 132l-15-9M130 122l-11-14M274 132l15-9M270 122l11-14" ${tr(6)}/></g>
  <g class="pl-palp"><path d="M121 143C121 107 175 107 175 143Z" fill="#9b5cff" ${tr(6)}/><path d="M225 143C225 107 279 107 279 143Z" fill="#9b5cff" ${tr(6)}/></g>
  <path class="pl-sob pl-sob1" d="M124 100Q146 84 172 98" fill="none" stroke="${T}" stroke-width="9" stroke-linecap="round"/>
  <path class="pl-sob pl-sob2" d="M228 92Q254 72 278 88" fill="none" stroke="${T}" stroke-width="9" stroke-linecap="round"/>
  <g class="pl-brinco"><circle cx="100" cy="222" r="19" fill="none" stroke="${T}" stroke-width="15"/><circle cx="100" cy="222" r="19" fill="none" stroke="#ffd021" stroke-width="7"/><circle cx="300" cy="222" r="19" fill="none" stroke="${T}" stroke-width="15"/><circle cx="300" cy="222" r="19" fill="none" stroke="#ffd021" stroke-width="7"/></g>
  <g transform="translate(292 52)" class="pl-flor">${[0,72,144,216,288].map(a=>`<ellipse cx="0" cy="-17" rx="12" ry="15" fill="#ff8fc7" ${tr(5)} transform="rotate(${a})"/>`).join('')}<circle r="9" fill="#ffd021" ${tr(4)}/></g>
 </g></svg>`;
window.PL_FIG={caramelo,susana};
})();
