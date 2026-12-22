import {Student} from './Student'
import type {Item} from '../../lib/xp'

function Plant({x,y,scale=1}:{x:number,y:number,scale?:number}){
 return <g transform={`translate(${x} ${y}) scale(${scale})`}>
 <path fill="#4b3236" d="M-7 0v4h1v5h2v2h8V9h2V4h1V0z"/>
 <path fill="#d56845" d="M-6 1H6v2H5v5H3v2h-6V8h-2V3h-1z"/>
 <path fill="#ffb866" d="M-6 1H6v2H-6zM-4 4h2v4h-2z"/>
 {[-62,62,-32,32,0].map((a,i)=><g key={a} transform={`rotate(${a}) translate(0 ${i%2?2:0})`}>
 <path fill="#33583e" d="M-1 0v-5h-3v-7h2v-3h4v3h2v7H1v5z"/>
 <path fill={i%2?'#76a84e':'#9ac853'} d="M-3-7v-5h2v-2h2v3h2v4H1v2h-2v-2z"/>
 <path fill="#537c40" d="M0-11h1v7H0z"/></g>)}
 </g>
}

export function Room({night,items,pose}:{night:boolean,items:Item[],pose:'study'|'idle'|'cheer'}){
 const lamp=items.includes('lamp')
 const rug=items.includes('rug')
 const ink='#502e34'
 return <svg className="roomArt" viewBox="0 0 240 142" role="img" aria-label={'Study room · '+pose} shapeRendering="crispEdges">
 <defs>
 <pattern id="wallpaper" width="12" height="12" patternUnits="userSpaceOnUse">
 <rect width="12" height="12" fill="#f5be80"/><path fill="#efad73" d="M0 0h2v12H0zM7 4h2v2h2v2H9v2H7V8H5V6h2z"/>
 </pattern>
 <pattern id="floor" width="58" height="20" patternUnits="userSpaceOnUse">
 <rect width="58" height="20" fill="#ad5d40"/><path fill="#d98550" d="M1 1h57v9H1zM0 11h29v9H0zM30 11h28v9H30z"/>
 <path fill="#f4a966" d="M1 1h57v1H1zM0 11h29v1H0zM30 11h28v1H30zM14 5h16v1H14zM3 16h9v1H3z"/>
 <path fill="#bd6e45" d="M39 6h14v1H39zM18 15h7v1h-7zM36 18h18v1H36zM3 4h1v1H3zM3 8h1v1H3z"/>
 </pattern>
 </defs>
 <rect width="240" height="142" fill="url(#wallpaper)"/>
 <rect y="72" width="240" height="70" fill="url(#floor)"/>
 <path fill={ink} d="M0 0h240v7H0zM0 66h240v10H0zM0 0h6v75H0zM234 0h6v75h-6z"/>
 <path fill="#a45739" d="M0 1h240v4H0zM0 68h240v6H0zM1 4h4v65H1zM235 4h4v65h-4z"/>
 <path fill="#e49857" d="M0 1h240v1H0zM0 68h240v2H0z"/>
 <rect x="80" y="12" width="80" height="50" fill={ink}/>
 <rect x="83" y="15" width="74" height="44" fill={night?'#55477f':'#8adcec'}/>
 <circle cx="139" cy="25" r="7" fill="#fff5b6"/>
 {night?<g fill="#fff4c8">{Array.from({length:21},(_,i)=><rect key={i} x={85+i*19%68} y={16+i*11%23} width="1" height="1"/>)}</g>:
 <path fill="#fff9db" d="M85 24h8v-3h8v3h4v2h5v3H85zM126 34h8v-3h12v3h9v2h-29z"/>}
 <path fill={night?'#474276':'#77b895'} d="M83 42h7v-4h7v-4h8v4h5v3h6v4h8v-3h7v-3h11v4h15v16H83z"/>
 <path fill={night?'#31345a':'#548958'} d="M83 47h5v-4h6v4h6v3h6v-3h7v5h16v-5h6v-3h6v4h4v-7h4v-4h8v22H83z"/>
 <path fill="#8abe58" d="M84 50h9v3h12v3h28v-4h8v-2h10v-3h5v12H84z"/>
 <path fill="#774031" d="M118 13h4v46h-4zM82 36h76v3H82zM77 58h86v6H77z"/>
 <path fill="#da8749" d="M119 14h1v44h-1zM78 58h84v3H78z"/>
 {[0,1].map(side=><g key={side} transform={side?'translate(240 0) scale(-1 1)':undefined}>
 <path fill={ink} d="M71 9h30v7h-4v8h-3v8h-4v8h-4v5h3v14H73V14h-2z"/>
 <path fill="#bd5040" d="M74 13h24v2h-3v8h-3v8h-4v8h-4v7h3v11H75z"/>
 <path fill="#ec8056" d="M76 14h5v17h-2v9h-3zM85 14h6v7h-2v8h-3v6h-3v-8h2zM76 45h4v11h-4z"/>
 <path fill="#ffca68" d="M73 40h13v4H73zM72 10h28v2H72z"/>
 </g>)}
 {!night&&<path fill="#ffe697" opacity=".32" d="M93 76h57l49 66H55z"/>}
 <path fill="#814033" d="M59 91h122v39H59z"/>
 <path fill={rug?'#398886':'#b4493c'} d="M60 90h120v38H60z"/>
 <path fill="none" stroke="#ffce80" strokeWidth="2" d="M64 94h112v30H64zM69 98h102v22H69z"/>
 {Array.from({length:14},(_,i)=><path key={i} fill="#ffe2a0" d={`M56 ${91+i*2.7}h4v1h-4zM180 ${91+i*2.7}h4v1h-4z`}/>)}
 {[76,92,108,124,140,156].map(x=><path key={x} fill={rug?'#a4e2be':'#ec8752'} transform={`translate(${x} 114)`} d="M0 0h3v-2h3v2h3v2H6v2H3v-2H0z"/>)}
 <g transform="translate(13 24)">
 <rect x="1" y="4" width="48" height="58" fill="#864339"/>
 <rect width="48" height="58" fill={ink}/>
 <rect x="2" y="2" width="44" height="54" fill="#ad6140"/>
 {[0,1,2].map(j=><g key={j} transform={`translate(4 ${j*17+4})`}>
 <rect width="40" height="14" fill="#653431"/>
 {Array.from({length:8},(_,i)=>{
 const h=8+(i*7+j*3)%7
 return <g key={i} transform={`translate(${i*5} ${14-h})`}><rect width="4" height={h} fill={['#cc6447','#62a583','#efa851','#95708a','#efc587'][(i+j)%5]}/><path fill="#ffe3a2" d="M0 2h4v1H0zM1 4h1v3H1z"/></g>
 })}
 <rect x="-3" y="14" width="46" height="2" fill="#e99953"/>
 </g>)}
 </g>
 <Plant x={26} y={17} scale={.65}/>
 <path fill={ink} d="M39 14h16v10H39z"/><path fill="#e67742" d="M40 15h14v3H40z"/><path fill="#fce5a0" d="M41 19h13v3H41z"/>
 <Plant x={60} y={85} scale={1.65}/>
 {items.includes('fern')&&<Plant x={99} y={49} scale={.9}/>}
 <g transform="translate(173 16)">
 <rect width="50" height="35" fill={ink}/><rect x="2" y="2" width="46" height="31" fill="#f0a655"/>
 <rect x="4" y="4" width="42" height="27" fill="#ab5e3e"/>
 {items.includes('poster')?<><rect x="5" y="5" width="40" height="25" fill="#7baecd"/><circle cx="34" cy="12" r="5" fill="#ffd16a"/>
 <path fill="#465472" d="M5 30V26l12-15 10 12 6-5 12 10v2z"/><path fill="white" d="M12 17l5-6 5 6-5-2z"/></>:
 [0,1,2].map((i)=><g key={i} transform={`translate(${6+i*13} ${7+i%2*5})`}>
 <rect width="11" height="14" fill={['#fff1be','#ffbd6b','#c9db9b'][i]}/>
 <path fill="#b17955" d="M2 5h7v1H2zM2 8h5v1H2zM2 11h6v1H2z"/><rect x="4" y="-1" width="3" height="3" fill="#933a34"/></g>)}
 </g>
 <path fill={ink} d="M188 66h42v21h-42z"/><path fill="#c27042" d="M190 69h38v16h-38z"/>
 <path fill="#824334" d="M208 68h2v18h-2zM190 76h38v2h-38z"/><path fill="#ffcd64" d="M198 71h4v2h-4zM217 71h4v2h-4zM198 80h4v2h-4zM217 80h4v2h-4z"/>
 <Plant x={212} y={58} scale={.8}/>
 <g transform="translate(104 47)"><Student pose={pose}/></g>
 <path fill="#803d32" d="M81 101h78v5H81z"/>
 <path fill={ink} d="M78 74h84v17h-5v12h-8V91H91v12h-8V91h-5z"/>
 <path fill="#a95637" d="M80 76h80v13H80zM85 90h4v11h-4zM151 90h4v11h-4z"/>
 <path fill="#eea356" d="M80 75h80v10H80z"/>
 <path fill="#ffca74" d="M80 84h80v2H80zM97 78h7v1h-7zM140 80h10v1h-10z"/>
 <path fill="#8a4834" d="M106 74h28v10h-28z"/><path fill="#fff0bb" d="M107 73h11v1h4v-1h11v9h-11v1h-4v-1h-11z"/>
 <path fill="#cf965c" d="M119 74h2v8h-2zM109 76h7v1h-7zM109 79h6v1h-6zM124 76h7v1h-7zM124 79h5v1h-5z"/>
 {pose==='study'&&<g className="writing"><path fill="#553035" d="M125 79l7-9h2v2l-7 7z"/><rect x="129" y="71" width="5" height="4" fill="#ffc28c"/></g>}
 <path fill={ink} d="M141 70h9v2h3v5h-3v2h-9z"/><path fill="#7fb9a7" d="M142 72h7v6h-7zM150 73h2v3h-2z"/>
 <path fill="#fff1d0" className="steam" d="M144 67h2v-4h-2v-3h1v2h2v6h-3z"/>
 <g transform="translate(186 107)">
 <path fill="#9c583d" d="M0 7h32v4H0z"/>
 <path fill={ink} d="M0 2h3v-5h3v-5h3v3h8v-3h3v5h6v3h3v4h4v4H3V6H0z"/>
 <path fill="#f59b46" d="M2 3h3v-5h2v-3h2v2h8v-2h2v4h6v2h2v5H4z"/>
 <path fill="#ffdf9a" d="M6 3h4V1h5v2h4v3H6zM23 5h8v2h-8z"/>
 <path fill={ink} d="M7 0h4v1H7zM14 0h4v1h-4zM12 2h2v1h-2z"/>
 </g>
 {night&&<><rect width="240" height="142" fill="#261643" opacity=".5"/><circle cx="94" cy="71" r="36" fill="#ffab32" opacity=".13"/><circle cx="94" cy="71" r="23" fill="#ffdb67" opacity=".19"/></>}
 <path fill={ink} d="M89 76v-2h4V62h-9v-5h3v-5h3v-3h9v3h3v5h3v5h-9v12h4v3H89z"/>
 <path fill={lamp?'#ffad25':'#8cc37b'} d="M87 60v-2h2v-5h3v-2h5v2h3v5h3v2z"/>
 <path fill="#ffe57b" d="M89 61h12v2H89zM94 63h1v11h-1zM91 75h7v1h-7z"/>
 {lamp&&<path fill="#fff9bb" d="M93 54h3v3h-3zM89 58h2v2h-2zM98 57h2v2h-2z"/>}
 </svg>
}

