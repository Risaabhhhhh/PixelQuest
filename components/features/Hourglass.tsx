import {format} from 'date-fns'
import type {Task} from '../../lib/models'

export function Hourglass({task,now}:{task:Task,now:number}){
 if(!task.dueAt)return null
 const due=Date.parse(task.dueAt),left=due-now
 const ratio=Math.max(0,Math.min(1,left/Math.max(1,due-Date.parse(task.createdAt))))
 const done=task.status==='done'
 const sand=done?'#60883d':left<=0?'#ce493f':'#e99734'
 const secs=Math.ceil(Math.abs(left)/1000)
 const span=[Math.floor(secs/86400)+'d',Math.floor(secs/3600)%24+'h',Math.floor(secs/60)%60+'m',secs%60+'s'].slice(secs>=86400?0:secs>=3600?1:secs>=60?2:3).join(' ')
 return <span className={'sand '+(done?'':left<=0?'late':left<=86400000?'near':'')} title={format(due,'PPp')}>
 <svg aria-hidden width="28" height="36" viewBox="0 0 16 20" shapeRendering="crispEdges">
 <path fill="#50302a" d="M1 0h14v3h-1v3h-2v2h-2v4h2v2h2v3h1v3H1v-3h1v-3h2v-2h2V8H4V6H2V3H1z"/>
 <path fill="#ffecca" d="M3 1h10v1H3zM3 18h10v1H3z"/>
 <path fill="#fff9e8" d="M4 3h8v3h-2v2H9v4h1v2h2v3H4v-3h2v-2h1V8H6V6H4z"/>
 {Array.from({length:5},(_,i)=><g key={i} fill={sand}>
 {!done&&ratio>i/5&&<rect x={i<2?6:4} y={7-i} width={i<2?4:8} height="1"/>}
 {(done||1-ratio>i/5)&&<rect x={i<3?4:6} y={16-i} width={i<3?8:4} height="1"/>}</g>)}
 {!done&&left>0&&<path className="grain" fill={sand} d="M7 8h2v2H7z"/>}
 </svg>
 <span>{format(due,'MMM d, yyyy · HH:mm')}<br/>{done?'Completed':left<=0?'Overdue '+span:span+' left'}</span></span>
}

