import {useState} from 'react'
import {format} from 'date-fns'
import Link from 'next/link'
import type {Task,Session} from '../../lib/models'
import {useWork} from './Workspace'
import {taskPlan} from '../../lib/time/plan'
import {timeText,duration,hour} from '../../lib/time/stats'
import {SessionDialog} from './Work'
import {TaskEditor} from './TaskEditor'

export default function TaskLog({task}:{task:Task}){
 const {data,now,timer,elapsed,actions,repo,run}=useWork()
 const [editing,setEditing]=useState(false)
 const [session,setSession]=useState<Session|null>()
 const linked=timer?.taskId===task.id
 const live=linked?Math.min(elapsed,timer.targetMin?timer.targetMin*60000:Infinity):0
 const {entries,logged,goal,left,windowMs,remaining,pace}=taskPlan(task,data?.sessions??[],now,live)
 const done=task.status==='done'
 return <section className="taskLog" aria-label={task.title+' work log'}>
 <div className="logHead"><strong>{timeText(logged+live)}{goal?' / '+timeText(goal):''} worked</strong>
 <button onClick={()=>setEditing(true)}>{goal?'Edit target':'Set target'}</button></div>
 {goal>0&&<>
 <progress aria-label="Work target" value={Math.min(goal,logged+live)} max={goal}/>
 <div>{timeText(windowMs)} deadline window · {timeText(left)} work left</div>
 {!left?<strong>Target reached</strong>:!done&&remaining>0?
 <p>{left>remaining?'More work left than time available. Adjust the target or deadline.':
 remaining<hour*24?timeText(remaining)+' until deadline':timeText(Math.round(pace/60000)*60000)+' per day needed'}</p>:null}
 </>}
 <div className="logActions"><button onClick={()=>setSession(null)}>Log hours</button>
 {linked?<><Link href="/focus">{timer.pausedAt?'Paused':'Running'} · {timeText(live)}</Link><button onClick={()=>run(()=>actions.stop())}>Stop &amp; save</button></>:
 timer?<Link href="/focus">View active timer</Link>:
 <button onClick={()=>run(()=>actions.start({name:task.title,taskId:task.id,color:task.color}))}>Start timer</button>}</div>
 <details><summary>Work log ({entries.length})</summary>
 {!entries.length&&<p>Manual entries and saved timer sessions appear here.</p>}
 {entries.slice().reverse().map(s=><button key={s.id} onClick={()=>setSession(s)}>
 {format(s.startAt,'MMM d, HH:mm')} · {s.name} · {s.source} · {timeText(duration(s))}
 </button>)}</details>
 {session!==undefined&&<SessionDialog linked={task} initial={session??undefined} close={()=>setSession(undefined)}/>}
 {editing&&<TaskEditor task={task} isNew={false} close={()=>setEditing(false)} save={async t=>{await repo.saveTask(t)}}/>}
 </section>
}

