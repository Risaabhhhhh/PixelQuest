export function Landscape(){
 return <svg aria-hidden className="scene" viewBox="0 0 400 96" preserveAspectRatio="xMidYMax slice" shapeRendering="crispEdges">
 <defs>
 <g id="pine"><path fill="#634334" d="M-2 0v-12h4V0z"/><path fill="var(--pine,#385c48)" d="M-10-5v-4h3v-4h-2v-3h3v-5h-1v-3h3v-5h2v-6h4v6h2v5h3v3H6v5h3v3H7v4h3v4z"/><path fill="var(--needle,#80a453)" d="M-8-9h3v-6h2v-5h2v-9h2v14H0v4h-5v2z"/></g>
 <g id="cloud" fill="var(--cloud)"><path d="M0 0v-3h5v-4h7v-4h12v3h5v5h8v3zM40-2h5v2h-5z"/></g>
 </defs>
 <g className="nightSky" fill="#fff2b7">
 {Array.from({length:48},(_,i)=><path key={i} className="twinkle" style={{animationDelay:-i*.41+'s'}} transform={`translate(${i*83%400} ${8+i*17%42})`} d={i%5?'M0 0h1v1H0z':'M0-2h1v2h2v1H1v2H0V1h-2V0h2z'}/>)}
 </g>
 <circle cx="269" cy="40" r="13" fill="#fff4bd"/>
 <circle className="nightSky" cx="274" cy="36" r="11" fill="var(--sky)"/>
 {[[27,32],[211,24],[332,27],[251,54]].map(([x,y],i)=><use key={x} href="#cloud" x={x} y={y} className="drift" style={{animationDelay:-i*5+'s'}}/>)}
 <path fill="var(--far)" d="M0 46h25v5h18v5h14v6h22v4h28v6h79v-5h18v-6h12v-6h10v-6h11v6h9v5h14v6h20v-7h18v-8h20v-7h22v-5h23v-6h37v63H0z"/>
 <path fill="var(--hill)" d="M0 57h28v6h18v5h29v5h52v6h87v-6h37v-4h44v-5h41v-5h64v37H0z"/>
 {[12,36,55,230,247,282,340,366,390].map((x,i)=><g key={x} transform={`translate(${x} ${81+i%3*3}) scale(${[1.4,1,.6,.5,.72,1,1.2,.9,1.6][i]})`}><use className="windPine" style={{animationDelay:-i*.24+'s'}} href="#pine"/></g>)}
 <path fill="var(--lawn)" d="M0 81h95v3h120v-3h50v-4h90v4h45v15H0z"/>
 <g transform="translate(288 38)">
 {[0,1,2].map(i=><path className="puff" key={i} style={{animationDelay:-i*1.6+'s'}} fill="#fff3dc" d="M37-5v-4h2v-2h4v2h2v3h-4v1z"/>)}
 <g className="cabin">
 <path fill="#4a2f2a" d="M0 25v-4h4v-5h4v-5h4V6h4V2h19v-6h8V8h3v6h4v6h4v6h-5v18H4V26z"/>
 <path fill="#d49150" d="M7 41V23h4v-6h4v-5h4V8h3v5h4v5h4v5h16v18z"/>
 <path fill="#b7503a" d="M22 5h19v6h3v5h4v5H32v-4h-4v-6h-4z"/>
 <path fill="#ff9960" d="M4 22v-4h4v-5h4V8h4V5h6v3h-5v5h-4v5H9v4zM27 8h13v3H27z"/>
 <path fill="#553333" d="M14 44V25h11v19zM32 26h12v11H32zM18 16h4v5h-4z"/>
 <path fill="#ffe38b" d="M34 28h3v7h-3zM39 28h3v7h-3zM21 34h2v2h-2z"/>
 <path fill="#edc481" d="M14 44h11v4h7v4h6v6H19v-5h-5z"/>
 </g>
 <g className="nightSky"><rect className="glow" fill="#ffd279" x="29" y="23" width="18" height="17"/><path fill="#ffdf7d" d="M18 16h4v5h-4zM21 34h2v2h-2z"/></g>
 <path fill="var(--glass,#b3e3e9)" d="M34 28h3v7h-3zM39 28h3v7h-3z"/>
 <path fill="#733833" d="M30 27h2v10h-2zM44 27h2v10h-2z"/>
 <g transform="translate(34 28)"><path className="curtain" fill="#fff6ce" d="M0 0h2v4h1v3h2v2H2V8H0V6h-1V3h1z"/></g>
 <g transform="translate(40 28)"><path className="curtain second" fill="#fff6ce" d="M0 0h2v4h1v2h3v2H2V7H0V5h-1V3h1z"/></g>
 </g>
 {Array.from({length:44},(_,i)=><path key={i} fill={['#fff4bf','#e88550','#689347'][i%3]} d={`M${i*71%400} ${85+i*13%10}h3v2h-3z`}/>)}
 {[21,185,234,278,325].map((x,i)=><g key={x} transform={`translate(${x} ${50+i%3*12})`}>
 <g className="gust" style={{animationDelay:-i*2.4+'s'}}>
 <path fill="#fff8db" opacity=".7" d="M-22 0h15v1h-15zM-13 3h9v1h-9z"/>
 <path className="leafSpin" fill={i%2?'#ffb45e':'#c7e576'} d="M-3 0h2v-2h4v2H1v2h-4z"/>
 </g></g>)}
 </svg>
}
