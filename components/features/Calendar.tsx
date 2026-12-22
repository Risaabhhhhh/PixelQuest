'use client'
import {useMemo,useState,useRef} from 'react'
import {format,addMonths,startOfMonth,getDaysInMonth,addDays,isSameDay,startOfWeek,differenceInCalendarDays,parseISO} from 'date-fns'
import {Banner,useWork} from './Workspace'
import {Hourglass} from './Hourglass'
import {Panel,Segments,colors} from '../pixel'
import Link from 'next/link'
import {groupDays,deadline} from '../../lib/time'
import {moveToDay} from '../../lib/time/calendar'
import type {Task} from '../../lib/models'
import {TaskEditor} from './TaskEditor'
import TaskLog from './TaskLog'
import './calendar.css'

function worked(ms:number){
 const minutes=Math.floor(ms/60000)
 if(!minutes)return ms?'<1m':'0m'
 return (minutes>=60?Math.floor(minutes/60)+'h ':'')+(minutes%60?minutes%60+'m':'')
}
function shade(ms:number){
 return ms===0?0:ms<7200000?1:ms<14400000?2:ms<21600000?3:4
}
function Flag({task}:{task:Task}){
 return <svg aria-hidden width="12" height="14" viewBox="0 0 12 14" shapeRendering="crispEdges">
 <path fill="#4a2f2a" d="M0 0h9v2h3v8H6V8H2v6H0z"/>
 <path fill={task.color} d="M2 1h6v2h3v6H7V7H2z"/></svg>
}

export default function Calendar(){
 const {data,now,repo,run}=useWork()
 const [picked,setPicked]=useState<number>()
 const [view,setView]=useState('Month')
 const [draft,setDraft]=useState<Task>()
 const [moving,setMoving]=useState<Task>()
 const [target,setTarget]=useState('')
 const [feedback,setFeedback]=useState('')
 const dragging=useRef<Task|null>(null)
 const days=useMemo(()=>groupDays(data?.sessions??[]),[data?.sessions])
 const date=picked??now
 const week=view==='Week'
 const weekStartsOn=data?.settings.weekStartsOn??1
 const first=week?startOfWeek(date,{weekStartsOn}):startOfMonth(date)
 const start=startOfWeek(first,{weekStartsOn})
 const tasks=useMemo(()=>(data?.tasks??[]).filter(t=>t.dueAt).sort((a,b)=>a.dueAt!.localeCompare(b.dueAt!)),[data?.tasks])
 const on=(day:number)=>tasks.filter(t=>isSameDay(t.dueAt!,day))
 const shown=picked===undefined?tasks:on(date)
 const key=(day:number)=>format(day,'yyyy-MM-dd')
 const dayData=days.get(key(date))
 const shift=(dir:number)=>setPicked(week?+addDays(date,dir*7):+addMonths(date,dir))
 async function move(t:Task,day:Date){
   if(!t.dueAt)return
   const due=t.dueAt
   if(await run(()=>repo.moveDeadline(t.id,due,moveToDay(due,day)))){
     setPicked(+day)
     setMoving(undefined)
     setFeedback(t.title+' moved to '+format(day,'MMM d, yyyy'))
   }
 }
 function add(){
   setDraft({id:crypto.randomUUID(),title:'',color:colors.Peach,priority:'medium',status:'todo',
    order:(data?.tasks.at(-1)?.order??-1)+1,subtasks:[],createdAt:new Date().toISOString(),dueAt:deadline(new Date(date))})
 }
 return <main className="work calendar" data-theme={data?.theme==='night'?'Evening':'Day'}><Banner/>
 {now>0&&data&&<div className="wrap workGrid">
 <Panel title="Calendar" icon="list">
 <Segments label="Calendar view" options={['Month','Week']} value={view} onChange={v=>{setView(v);setPicked(date)}}/>
 <div className="period">
 <button aria-label={'Previous '+view.toLowerCase()} onClick={()=>shift(-1)}>‹</button>
 <strong>{week?format(first,'MMM d')+' – '+format(addDays(first,6),'MMM d, yyyy'):format(date,'MMMM yyyy')}</strong>
 <button aria-label={'Next '+view.toLowerCase()} onClick={()=>shift(1)}>›</button></div>
 <div className={week?'month week':'month'}>
 {!week&&Array.from({length:7},(_,i)=><b key={i}>{format(addDays(start,i),'EEEEE')}</b>)}
 {Array.from({length:differenceInCalendarDays(first,start)},(_,i)=><span key={'blank'+i}/>)}
 {Array.from({length:week?7:getDaysInMonth(date)},(_,i)=>{
 const day=+addDays(first,i),due=on(day)
 const ms=days.get(key(day))?.totalMs??0
 const label=format(day,'PP')+' · '+due.length+' deadlines · '+worked(ms)+' worked'
 return <button key={day} data-day={key(day)} data-heat={shade(ms)} title={[label,...due.map(t=>t.title)].join(' · ')}
 aria-label={label} aria-pressed={picked!==undefined&&isSameDay(day,date)} aria-current={isSameDay(day,now)?'date':undefined}
 onClick={()=>{setPicked(day);setFeedback('')}}
 onDragOver={e=>{if(dragging.current){e.preventDefault();e.dataTransfer.dropEffect='move'}}}
 onDrop={e=>{e.preventDefault();if(dragging.current)void move(dragging.current,new Date(day));dragging.current=null}}>
 {week?format(day,'EEE d'):format(day,'d')}
 <span className="flags">{due.slice(0,week?4:2).map(t=><Flag key={t.id} task={t}/>)}{due.length>(week?4:2)?'+':''}</span>
 {week&&<span>{worked(ms)}</span>}
 </button>
 })}</div>
 <div className="legend">Hours {[0,1,2,3,4].map((n)=><span key={n}><i data-heat={n}/>{['0','<2','2+','4+','6+'][n]}</span>)}</div>
 <div className="flex flex-wrap gap-2"><button onClick={()=>setPicked(Date.now())}>Today</button><button onClick={()=>setPicked(undefined)}>All deadlines</button></div>
 <Link className="block mt-4 underline" href="/settings">Calendar &amp; reminder settings</Link>
 </Panel>
 <Panel title={picked===undefined?'All deadlines':format(date,'MMM d, yyyy')} icon="clock">
 <button className="primary w-full" onClick={add}>+ Add task{picked===undefined?' for today':''}</button>
 {feedback&&<p className="mt-3" role="status">{feedback}</p>}
 {picked!==undefined&&<div className="daylog">
 <strong>Sessions · {worked(dayData?.totalMs??0)} worked</strong>
 {!dayData&&<p>No sessions logged.</p>}
 {dayData?.sessions.map(s=><div key={s.id}><i style={{background:s.color}}/> {s.name}
 <p>{format(s.startAt,'HH:mm')} – {isSameDay(s.endAt,date)?format(s.endAt,'HH:mm'):'24:00'} · {worked(Date.parse(s.endAt)-Date.parse(s.startAt))}</p></div>)}
 </div>}
 {shown.length>0&&<p className="mt-4 text-base">Drag a task to a day or select Move.</p>}
 {shown.map(t=><div className="project" key={t.id}><div className="entry" draggable
 onDragStart={e=>{dragging.current=t;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',t.id)}}
 onDragEnd={()=>{dragging.current=null}}>
 <div className="details"><strong><i style={{background:t.color}}/> {t.title}</strong>
 {moving?.id===t.id?<form onSubmit={e=>{e.preventDefault();void move(moving,parseISO(target))}}>
 <label>New deadline<input className="field" required type="date" value={target} onChange={e=>setTarget(e.target.value)}/></label>
 <div className="flex flex-wrap gap-2"><button type="submit">Save</button><button type="button" onClick={()=>setMoving(undefined)}>Cancel</button></div>
 </form>:<button onClick={()=>{setMoving(t);setTarget(format(t.dueAt!,'yyyy-MM-dd'))}}>Move</button>}</div>
 <Hourglass task={t} now={now}/></div><TaskLog task={t}/></div>)}
 {!shown.length&&<p className="my-4">No deadlines here.</p>}
 <Link className="underline" href="/tasks">Manage tasks</Link>
 </Panel></div>}
 {draft&&<TaskEditor task={draft} isNew close={()=>setDraft(undefined)} save={async t=>{await repo.saveTask(t);if(t.dueAt)setPicked(Date.parse(t.dueAt))}} remove={async()=>{}}/>}
 </main>
}
