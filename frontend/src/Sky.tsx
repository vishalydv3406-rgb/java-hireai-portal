// Original layered travel illustration. Keep the text side free of landmarks.
export default function Sky(){
 return <svg className="sky" aria-hidden="true" viewBox="0 0 820 360" preserveAspectRatio="none">
 <defs>
 <linearGradient id="sky" x1="0" x2=".1" y2="1"><stop stopColor="#99d9f9"/><stop offset=".48" stopColor="#ffead1"/><stop offset=".8" stopColor="#ffb977"/></linearGradient>
 <linearGradient id="fade"><stop stopColor="#edf4ff"/><stop offset=".13" stopColor="#edf4ff" stopOpacity=".93"/><stop offset=".55" stopColor="#edf4ff" stopOpacity="0"/></linearGradient>
 <linearGradient id="water" x2="0" y2="1"><stop stopColor="#fff3bb"/><stop offset="1" stopColor="#6bc8d9"/></linearGradient>
 <linearGradient id="shade"><stop stopColor="#ffebae" stopOpacity=".2"/><stop offset=".45" stopColor="#fff" stopOpacity="0"/><stop offset="1" stopColor="#531548" stopOpacity=".38"/></linearGradient>
 <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".63" numOctaves="3" stitchTiles="stitch"/></filter>
 <path id="pine" d="M0 0L-5 15L-2 14L-9 25L-5 24L-12 36L-6 34L-15 48L-2 45V53H2V45L15 48L7 34L12 36L5 24L9 25L3 14L5 15Z"/>
 <path id="envelope" d="M-12 60C-20 42-64 11-64-25C-64-105 64-105 64-25C64 11 20 42 12 60Z"/>
 <g id="balloon">
 <path d="M-11 56L-6 78H6L11 56M-5 56L-3 78M5 56L3 78" stroke="#462232" strokeWidth="1.4" fill="none"/>
 <path d="M-8 75H8L6 86H-6Z" fill="#492431"/><path d="M-7 76H1V84H-6Z" fill="#bc6030"/>
 <use href="#envelope" fill="currentColor"/>
 <path d="M-12 60C-22 29-53 5-53-25Q-53-84 0-85Q53-84 53-25C53 5 22 29 12 60Z" fill="#fff2c8"/>
 <path d="M-9 60C-17 30-37 1-37-26Q-37-84 0-85Q37-84 37-26C37 1 17 30 9 60Z" fill="currentColor"/>
 <path d="M-4 60Q-32-85 0-85Q32-85 4 60Z" fill="#fff6d9"/>
 <use href="#envelope" fill="url(#shade)"/><path d="M-16 53H16L12 62H-12Z" fill="currentColor"/>
 <path d="M-12 62H12" stroke="#522839" strokeWidth="2"/>
 </g>
 <path id="bird" d="M0 0Q8-1 12 5Q15-3 24-5Q16 0 13 8Z"/>
 </defs>
 <path fill="url(#sky)" d="M0 0H820V360H0Z"/>
 <circle cx="492" cy="195" r="78" fill="#fff5c7"/>
 <g fill="#fff9ec" opacity=".84">
 <path d="M255 112Q272 103 289 104Q309 72 352 84Q377 48 411 90Q447 82 464 103L518 112Z"/>
 <path d="M675 83Q693 73 720 73Q751 39 774 64Q799 55 820 42V83Z"/>
 <path d="M350 138H499L455 133L428 134L404 130Z"/>
 </g>
 <path fill="#ef9b72" d="M0 240L242 181L319 216L393 174L425 186L478 164L514 198L575 157L675 207L731 146L820 192V360H0Z"/>
 <path fill="#d17d71" d="M290 225L392 182L436 209L500 183L565 221L677 181L731 211L820 149V360H0Z"/>
 <path fill="#466d9c" d="M0 234L183 141L288 192L337 164L424 214L493 233L558 211L635 201L727 124L777 157L820 145V360H0Z"/>
 <path fill="#7ba8c1" d="M727 124L705 163L682 176L671 199L626 205ZM337 164L380 208L330 185L292 195ZM820 145L795 167L761 175Z"/>
 <path fill="#fdf3db" d="M683 161L727 124L766 150L738 143L727 152L723 144L715 155L710 149Z"/>
 <path fill="#26657a" d="M0 244L240 167Q300 178 382 219L480 247Q654 232 718 184L820 169V360H0Z"/>
 <path fill="url(#water)" d="M292 245Q490 234 680 244L574 257L565 273L698 286L726 360H234Z"/>
 <path fill="#fffbce" d="M402 246H600L438 250ZM491 254H584L537 257ZM444 276H574L488 280ZM480 314H611L578 318Z"/>
 <path fill="#389490" d="M0 222Q294 199 422 255L489 266Q377 276 363 302L0 360ZM820 187Q743 195 680 228L552 265L708 283L820 275Z"/>
 <path fill="#155467" d="M0 233L245 219L391 261L328 277Q512 271 563 288Q427 302 403 360H0ZM820 224L687 249L607 263Q746 278 629 300L820 337Z"/>
 <path fill="#103453" d="M0 261L220 241L372 299L492 311L354 360H0ZM820 234L721 265L702 294L546 327L491 360H820Z"/>
 <g fill="#103453">{Array.from({length:67},(_,i)=>{
 const x=633+i*3,h=(x-630)*(.17+.18*Math.abs(Math.sin(i*9)))+11
 return <use key={i} href="#pine" transform={'translate('+x+' '+(321-(x-633)*.44-h)+') scale('+h/48+')'}/>
 })}</g>
 <g fill="#0c2845">{[.9,1.3,.8,1.45,2.2,1.6,2.8,1.2,2.4,3.6].map((s,i)=><use key={i} href="#pine" transform={'translate('+(602+i*25)+' '+(359-i*7-49*s)+') scale('+s+')'}/>)}</g>
 <path fill="#0c2845" d="M564 360Q664 303 820 281V360Z"/>
 <g fill="#253a54"><use href="#bird" transform="translate(505 83) rotate(-10) scale(.8)"/><use href="#bird" transform="translate(535 66) scale(.55)"/><use href="#bird" transform="translate(524 101) scale(.43)"/></g>
 <g className="airships">
 <g transform="translate(440 123) scale(.39)" color="#2554de"><use className="float small" href="#balloon"/></g>
 <g transform="translate(757 68) scale(.28)" color="#f47929"><use className="float" href="#balloon"/></g>
 <g transform="translate(628 122) scale(1.13)" color="#fc4d22"><use className="float" href="#balloon"/></g>
 </g>
 <path d="M0 0H820V360H0Z" filter="url(#grain)" opacity=".09" style={{mixBlendMode:'multiply'}}/>
 <path fill="url(#fade)" d="M0 0H820V360H0Z"/>
 </svg>
}
