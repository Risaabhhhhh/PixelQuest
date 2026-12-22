'use client'
import {useState,useRef,useEffect} from 'react'
import {format,startOfDay,addDays} from 'date-fns'
import Link from 'next/link'
import {Banner,useWork,clockText} from './Workspace'
import {Button,Panel,Swatches,colors,Input,Progress,Icon} from '../pixel'
import {groupDays} from '../../lib/time'
import type {Session,Task} from '../../lib/models'
import {Hourglass} from './Hourglass'

const stamp=(v:string|number)=>format(v,"yyyy-MM-dd'T'HH:mm:ss.SSS")
function Fields({initial,linked}:{initial?:Session,linked?:Task}){
 const {data}=useWork()
 const [color,setColor]=useState<string>(initial?.color??linked?.color??colors.Peach)
 const [name,setName]=useState(initial?.name??linked?.title??'')
 const [taskId,setTask]=useState(initial?.taskId??linked?.id??'')
 const selected=data?.tasks.find(t=>t.id===taskId)
 return <>
 <label>Linked task<select className="field" name="task" value={taskId} onChange={e=>{
 const task=data?.tasks.find(t=>t.id===e.target.value)
 setTask(e.target.value)
 if(task){setColor(task.color);if(!name||name===selected?.title)setName(task.title)}
 }}><option value="">No task</option>{data?.tasks.map(t=><option key={t.id} value={t.id}>{t.title}</option>)}</select></label>
 <label>Session name<Input name="name" required pattern=".*\S.*" value={name} onChange={e=>setName(e.target.value)} placeholder="What are you working on?"/></label>
 <label className="flex items-center gap-3 mb-3">Colour · {Object.entries(colors).find(([,v])=>v===color)?.[0]??color}
 <input type="color" name="color" aria-label="Custom colour" value={color} onChange={e=>setColor(e.target.value)}/></label>
 <Swatches value={color} onChange={setColor}/>
 </>
}
function values(form:HTMLFormElement){
 const d=new FormData(form)
 return {name:String(d.get('name')).trim(),taskId:String(d.get('task'))||undefined,color:String(d.get('color')),goalNote:String(d.get('goal')||'')}
}
function Timer(){
 const {actions,run,timer,elapsed,display,ready,data}=useWork()
 const [mode,setMode]=useState('25')
 const [custom,setCustom]=useState('30')
 const target=timer?timer.targetMin:mode==='Open'?undefined:Number(mode==='Custom'?custom:mode)
 return <Panel title="Focus" icon="clock">
 <form onSubmit={e=>{
 e.preventDefault()
 if(timer)return
 const draft=values(e.currentTarget)
 void run(()=>actions.start({...draft,targetMin:target}))
 }}>
 {!timer&&<>
 <Fields/>
 <label className="block mt-5">What will you finish?<Input name="goal" placeholder="Optional goal"/></label>
 <div className="modes">{['10','25','50','Custom','Open'].map(m=><button type="button" key={m} aria-pressed={mode===m} onClick={()=>setMode(m)}>{Number(m)?m+'m':m==='Open'?'Stopwatch':m}</button>)}</div>
 {mode==='Custom'&&<label>Minutes<Input type="number" min="1" max="1440" required value={custom} onChange={e=>setCustom(e.target.value)}/></label>}
 </>}
 <div className="inset my-4 text-center">
 {timer&&<><strong><i style={{background:timer.color}}/> {timer.name}</strong><p>{timer.goalNote}</p>
 <p>{data?.tasks.find(t=>t.id===timer.taskId)?.title} · {timer.pausedAt?'Paused':target?'Focusing':'Stopwatch'}</p></>}
 <div role="timer">{clockText(timer?display:(target||0)*60000)}</div>
 <Progress color={timer?.color??colors.Peach} value={target?Math.min(1,elapsed/(target*60000)):elapsed%3600000/3600000}/>
 </div>
 {!timer?<Button id="start-focus" type="submit" disabled={!ready}><Icon name="play"/>Start</Button>:
 <div className="flex gap-3"><Button onClick={()=>run(timer.pausedAt?actions.resume:actions.pause)}>{timer.pausedAt?'Resume':'Pause'}</Button>
 <Button variant="secondary" onClick={()=>run(()=>actions.stop())}>Stop</Button></div>}
 </form></Panel>
}
export function SessionDialog({initial,close,linked}:{initial?:Session,close:()=>void,linked?:Task}){
 const {repo}=useWork()
 const [byHours,setByHours]=useState(!!linked&&!initial)
 const dialog=useRef<HTMLDialogElement>(null)
 const [error,setError]=useState('')
 const [deleting,setDeleting]=useState(false)
 const [busy,setBusy]=useState(false)
 useEffect(()=>{const el=dialog.current!;el.showModal();return ()=>el.close()},[])
 return <dialog ref={dialog} aria-label="Session editor" onCancel={close}>
 <h2>{initial?'Edit session':'Add session'}<button className="ml-auto" onClick={close} aria-label="Close">×</button></h2>
 <form onSubmit={async e=>{
 e.preventDefault()
 const d=new FormData(e.currentTarget)
 setBusy(true)
 try{
 const time=(key:string)=>new Date(String(d.get(key))).toISOString()
 if(deleting&&initial)await repo.deleteSession(initial.id)
 else {
 const endAt=time('end')
 const startAt=byHours?new Date(Date.parse(endAt)-Math.round(Number(d.get('hours'))*3600000)).toISOString():time('start')
 await repo.saveSession({...values(e.currentTarget),source:initial?.source??'manual',id:initial?.id??crypto.randomUUID(),startAt,endAt})
 }
 close()
 }catch(err){setError(err instanceof Error?err.message:'Could not save session');setBusy(false)}
 }}>
 <Fields initial={initial} linked={linked}/>
 {!initial&&<label className="flex gap-2 my-5"><input type="checkbox" checked={byHours} onChange={()=>setByHours(!byHours)}/>Enter duration in hours</label>}
 {byHours?<label>Hours worked<Input type="number" required min="0.01" step="0.01" name="hours" placeholder="1.5"/></label>:
 <label className="block mt-5">Start time<Input required name="start" type="datetime-local" step="any" defaultValue={stamp(initial?.startAt??Date.now()-1800000)}/></label>}
 <label>End time<Input required name="end" type="datetime-local" step="any" defaultValue={stamp(initial?.endAt??Date.now())}/></label>
 {byHours&&<p className="mb-3">This logs one continuous block ending at the selected time.</p>}
 {error&&<p role="alert">{error}</p>}
 <div className="flex gap-2">{initial&&<button type="button" onClick={()=>setDeleting(!deleting)}>{deleting?'Cancel':'Delete'}</button>}
 <Button type="submit" formNoValidate={deleting} disabled={busy}>{deleting?'Confirm delete':'Save session'}</Button></div>
 </form></dialog>
}
function length(ms:number){
 const m=Math.floor(ms/60000)
 return m===0&&ms>0?Math.floor(ms/1000)+'s':Math.floor(m/60)+'h '+String(m%60).padStart(2,'0')+'m'
}
export function Today(){
 const {data,now}=useWork()
 const [edit,setEdit]=useState<Session|null>()
 const [hour,setHour]=useState<number>()
 const start=+startOfDay(now)
 const end=+addDays(start,1)
 const records=data?.sessions.filter(s=>Date.parse(s.endAt)>start&&Date.parse(s.startAt)<end)??[]
 const day=groupDays(records).get(format(now,'yyyy-MM-dd'))
 const rows=day?.sessions??[]
 const blocks=Array.from({length:24},(_,h)=>{
 const boundary=(n:number)=>{const d=new Date(start);d.setHours(n);return +d}
 const a=boundary(h),b=boundary(h+1)
 const items=rows.filter(s=>b>a&&Date.parse(s.endAt)>a&&Date.parse(s.startAt)<b)
 const stops=items.flatMap(s=>{
 const x=Math.max(0,(Date.parse(s.startAt)-a)/(b-a)*100),y=Math.min(100,(Date.parse(s.endAt)-a)/(b-a)*100)
 return ['transparent '+x+'%',s.color+' '+x+'% '+y+'%','transparent '+y+'%']
 })
 const label=String(h).padStart(2,'0')+':00'
 const detail=items.map(s=>s.name+' · '+format(s.startAt,'HH:mm')+'–'+format(s.endAt,'HH:mm')+' · '+length(Date.parse(s.endAt)-Date.parse(s.startAt))).join(', ')
 return {label,detail,background:items.length?'linear-gradient(to right,'+stops.join(',')+')':undefined}
 })
 return <Panel title="Today" icon="leaf">
 <p className="total">{length(day?.totalMs??0)} <small>/ 24h</small></p>
 <div className="hours">{blocks.map(({label,detail,background},i)=><button key={i} style={{backgroundImage:background}} aria-label={label+' '+detail} onMouseEnter={()=>setHour(i)} onFocus={()=>setHour(i)} onClick={()=>setHour(i)}/>)}</div>
 <div className="flex justify-between text-base"><span>00</span><span>06</span><span>12</span><span>18</span><span>24</span></div>
 <p className="hint">{hour===undefined?'Select an hour for details':blocks[hour].label+' · '+(blocks[hour].detail||'No work logged')}</p>
 <Button variant="secondary" onClick={()=>setEdit(null)}>+ Add session</Button>
 {!rows.length&&<p className="mt-4">No sessions logged today.</p>}
 {rows.map(s=><button className="entry" key={s.id} onClick={()=>setEdit(records.find(r=>r.id===s.id))}>
 <strong><i style={{background:s.color}}/> {s.name}</strong>
 <span>{format(s.startAt,'HH:mm')}–{Date.parse(s.endAt)===end?'24:00':format(s.endAt,'HH:mm')} · {length(Date.parse(s.endAt)-Date.parse(s.startAt))}</span></button>)}
 {edit!==undefined&&<SessionDialog initial={edit??undefined} close={()=>setEdit(undefined)}/>}
 </Panel>
}
export default function Work({focus=false}:{focus?:boolean}){
 const {data,ready,now}=useWork()
 const tasks=(data?.tasks??[]).filter(t=>t.dueAt&&t.status!=='done').sort((a,b)=>a.dueAt!.localeCompare(b.dueAt!))
 return <main className="work" data-theme={data?.theme==='night'?'Evening':'Day'}><Banner/>
 {!ready?<div className="wrap frame">Loading…</div>:<div className="wrap workGrid">
 {focus&&<Timer/>}<Today/>
 {!focus&&<Panel title="Deadlines" icon="clock">
 {tasks.slice(0,4).map(t=><div className="entry" key={t.id}><strong>{t.title}</strong><Hourglass task={t} now={now}/></div>)}
 {!tasks.length&&<p className="mb-4">No upcoming deadlines.</p>}
 <Link href="/calendar" className="underline">View calendar</Link>
 </Panel>}
 </div>}</main>
}


