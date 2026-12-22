import {Student} from './Student'

export function StateCard({text,retry}:{text:string,retry?:()=>void}){
 return <div className="stateCard frame" role={retry?'alert':'status'}>
 <svg aria-hidden width="88" height="108" viewBox="0 -3 32 40" shapeRendering="crispEdges"><Student pose="idle"/></svg>
 <p>{text}</p>
 {retry&&<button onClick={retry}>Try again</button>}
 </div>
}

