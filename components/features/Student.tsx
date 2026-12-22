export function Student({pose}:{pose:'idle'|'study'|'cheer'}){
 const cheer=pose==='cheer',study=pose==='study'
 return <g className={'student '+pose}>
 <path fill="#40263a" d="M7 19h18v13h-2v3h-6v-4h-2v4H9v-3H7z"/>
 <path fill="#486277" d="M10 27h12v5h-4v-3h-4v3h-4z"/>
 <path fill="#f6ce99" d="M9 32h5v1H9zM18 32h5v1h-5z"/>
 <path fill="#477e70" d="M9 19h14v9H9z"/>
 <path fill="#92c588" d="M10 21h11v5H10z"/>
 <path fill="#fff0b0" d="M13 20h6v2h-2v2h-2v-2h-2z"/>
 {[0,1].map(i=><g key={i} transform={i?'translate(32 0) scale(-1 1)':undefined}>
 {cheer?<><path fill="#40263a" d="M1 13h5v4h3v3h2v6H6v-3H3v-4H1z"/><path fill="#ffc08a" d="M2 14h3v4H2z"/><path fill="#92c588" d="M4 18h4v3h2v3H7v-2H4z"/></>:
 <g className={study&&i?'writing':''}><path fill="#40263a" d="M7 20h3v4h3v5H6v-2H4v-5h3z"/><path fill="#75aa79" d="M7 22h2v3h2v2H6v-4h1z"/>
 <path fill="#ffc08a" d="M9 25h3v3H9z"/></g>}
 </g>)}
 <g className="head">
 <path fill="#3c2332" d="M5 19H3V8h2V5h3V3h4V1h9v2h4v3h3v4h1v8h-3v3h-5v1H11v-1H5z"/>
 <path fill="#814033" d="M5 16V8h2V6h3V4h4V3h6v2h4v2h2v4h1v6h-3v2H7v-3z"/>
 <path fill="#b95f37" d="M6 10V8h3V6h5V4h5v2h4v3h-6V8h-6v2z"/>
 <path fill="#ed9750" d="M9 7h4v1H9zM15 5h4v1h-4z"/>
 <path fill="#f6a477" d="M8 13h3v-3h2v2h4V9h2v2h3v2h2v5h-3v2H11v-2H8z"/>
 <path fill="#ffd19a" d="M9 14h4v-1h5v-2h1v2h3v5h-2v1h-8v-1H9z"/>
 <path fill="#ef8665" d="M9 16h3v1H9zM20 16h3v1h-3z"/>
 <path className="eyes" fill="#3c2332" d={cheer?'M11 15h1v-1h2v1h1v1h-4zM18 15h1v-1h2v1h1v1h-4zM15 17h3v2h-3z':study?'M11 15h3v1h-3zM18 15h3v1h-3z':'M12 13h2v3h-2zM19 13h2v3h-2zM15 17h3v1h-3z'}/>
 <path fill="#608b45" d="M18 4V1h3v2h2V1h4v3h-4v2h-3V4z"/><path fill="#b9da65" d="M19 1h2v2h-2zM23 2h3v1h-3z"/>
 </g></g>
}

