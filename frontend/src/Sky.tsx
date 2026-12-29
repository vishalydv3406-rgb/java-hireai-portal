export default function Sky(){
 return <svg className="sky" aria-hidden="true" viewBox="0 0 700 320" preserveAspectRatio="xMaxYMid slice">
 <defs>
 <linearGradient id="sky" x2=".4" y2="1"><stop stopColor="#9785fc"/><stop offset=".52" stopColor="#f7aecb"/><stop offset=".85" stopColor="#ffd998"/></linearGradient>
 <linearGradient id="sun" x2="0" y2="1"><stop stopColor="#fff9cf"/><stop offset="1" stopColor="#ffcf68"/></linearGradient>
 <g id="balloon">
 <path d="M-10 48L-6 65H6L10 48" fill="none" stroke="#512650" strokeWidth="2"/>
 <path d="M-8 63H8L6 73H-6Z" fill="#482360"/>
 <path d="M-10 51C-19 35-47 15-47-10A47 46 0 1 1 47-10C47 15 19 35 10 51Z" fill="#ef4857"/>
 <path d="M-8 51C-16 27-31 16-31-11Q-31-54 0-56Q31-54 31-11C31 16 16 27 8 51Z" fill="#ffb63c"/>
 <path d="M-3 51Q-25-44 0-56Q25-44 3 51Z" fill="#fff1bb"/>
 <path d="M0-56C75-48 48 15 10 51H-10L-18 40Q49 6 0-56" fill="#b23256" opacity=".23"/>
 </g>
 <path id="pine" d="M0 0L-8 20H-5L-12 34H-7L-16 51H16L7 34H12L5 20H8Z"/>
 </defs>
 <path fill="url(#sky)" d="M0 0H700V320H0Z"/>
 <circle cx="449" cy="164" r="92" fill="#fff6bf" opacity=".18"/><circle cx="449" cy="164" r="72" fill="url(#sun)"/>
 <g fill="#fff" opacity=".64"><path d="M269 117q7-12 27-10q19-32 46-4q27-3 35 14Z"/><path d="M513 76q13-14 30-10q21-35 52-4q26-3 38 14Z"/><path d="M148 65q9-9 19-8q13-22 34-2q16 0 21 10Z"/></g>
 <path fill="#e482ac" d="M0 236L167 164L235 191L322 137L429 210L557 153L578 163L671 102L700 120V320H0Z"/>
 <path fill="#ffc8b2" d="M322 137l-48 30 39-12 15 7-2-9 44 17ZM671 102l-62 42 55-21 16 10-3-13 23 8v-8Z"/>
 <path fill="#ae64c3" d="M0 162L124 201L215 151L310 212L351 191L432 231L535 190L620 211L700 163V320H0Z"/>
 <path fill="#7251c6" d="M0 195Q132 124 300 226T700 178V320H0Z"/>
 <path fill="#4b36a3" d="M0 231Q220 195 367 274Q538 261 700 174V320H0Z"/>
 <path fill="#ffbe85" d="M485 220Q577 225 425 264Q360 281 502 320H356Q297 277 418 254Q554 225 485 220"/>
 <g fill="#342679">{Array.from({length:25},(_,i)=><use key={i} href="#pine" transform={'translate('+(490+i*10)+' '+(275-i*3.2-(i*17%41))+') scale('+(1+i%5*.23)+')'}/>)}</g>
 <path fill="#342679" d="M480 320Q575 268 700 202V320Z"/>
 <g className="float"><use href="#balloon" transform="translate(365 80) scale(.89)"/></g>
 <g className="float small"><use href="#balloon" transform="translate(562 126) scale(.39)"/></g>
 <path d="M457 70q6-3 10 3q3-7 10-7m7 22q7-3 10 3q3-7 10-7m-21-36q5-2 9 3q3-6 9-6" fill="none" stroke="#4a326c" strokeWidth="2.6" strokeLinecap="round"/>
 </svg>
}
