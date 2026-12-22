'use client'
import {useState,useEffect,useRef} from 'react'
import {format,isSameDay} from 'date-fns'
import {createRepository} from '../../lib/db'
import type {Task,Settings} from '../../lib/models'
import {Hourglass} from './Hourglass'
import {Button,Icon,Input,colors,Tag} from '../pixel'
import {Landscape} from '../pixel/Landscape'
import {TaskEditor} from './TaskEditor'

const filters=['All','Today','Upcoming','Overdue','Done']
const rank={high:0,medium:1,low:2}
function duration(m:number){
 return (m>=60?Math.floor(m/60)+'h ':'')+(m%60||m===0?m%60+'m':'')
}
function Sprout(){
 return <svg aria-hidden width="80" height="80" viewBox="0 0 20 20" shapeRendering="crispEdges">
 <path fill="#4a2f2a" d="M9 10V8H5V7H3V5H2V2h6v1h2v2h1V3h2V1h6v5h-2v2h-4v2h4v4h-1v4h-2v1H6v-1H4v-4H3v-4z"/>
 <path fill="#a8c97f" d="M4 3h3v1h2v3H6V6H4zM12 5h2V3h3v2h-2v2h-3z"/>
 <path fill="#f2a877" d="M4 11h12v2H4zM6 14h8v3H6z"/>
 <path fill="#4a2f2a" d="M7 14h1v2H7zM12 14h1v2h-1zM9 16h2v1H9z"/>
 </svg>
}
export default function Board(){
 const [repo]=useState(()=>createRepository())
 const [data,setData]=useState<{tasks:Task[],spent:Record<string,number>,theme:Settings['theme']}>()
 const [now,setNow]=useState(0)
 const [error,setError]=useState('')
 const [filter,setFilter]=useState('All')
 const [search,setSearch]=useState('')
 const [sort,setSort]=useState('Manual')
 const [title,setTitle]=useState('')
 const [edit,setEdit]=useState<Task>()
 const [undo,setUndo]=useState<{id:string,restore:()=>Promise<void>}[]>([])
 const [burst,setBurst]=useState(0)
 const quick=useRef<HTMLInputElement>(null)
 const drag=useRef('')
 useEffect(()=>{
   setNow(Date.now())
   const tick=setInterval(()=>setNow(Date.now()),1000)
   const sub=repo.watchBoard(setData,()=>setError('Could not load tasks. Reload to retry.'))
   function shortcut(e:KeyboardEvent){
     if(e.key.toLowerCase()==='n'&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!document.querySelector('dialog[open]')&&
      !(e.target as HTMLElement)?.matches('input,textarea,select,[contenteditable]')){
       e.preventDefault();quick.current?.focus()
     }
   }
   window.addEventListener('keydown',shortcut)
   return ()=>{clearInterval(tick);sub.unsubscribe();window.removeEventListener('keydown',shortcut)}
 },[repo])
 const tasks=data?.tasks??[]
 function matches(t:Task,f:string){
   if(f==='All')return true
   if(f==='Done')return t.status==='done'
   if(t.status==='done'||!t.dueAt)return false
   if(f==='Today')return isSameDay(t.dueAt,now)
   if(f==='Overdue')return Date.parse(t.dueAt)<now
   return Date.parse(t.dueAt)>now&&!isSameDay(t.dueAt,now)
 }
 const visible=tasks.filter(t=>matches(t,filter)&&[t.title,t.notes,...t.subtasks.map(s=>s.title)].join(' ').toLowerCase().includes(search.toLowerCase().trim()))
 if(sort==='Priority')visible.sort((a,b)=>rank[a.priority]-rank[b.priority])
 if(sort==='Deadline')visible.sort((a,b)=>(a.dueAt??'z').localeCompare(b.dueAt??'z'))
 const manual=sort==='Manual'
 const draft=():Task=>({id:crypto.randomUUID(),title:title.trim(),status:'todo',priority:'medium',color:colors.Peach,
  subtasks:[],order:(tasks.at(-1)?.order??-1)+1,createdAt:new Date().toISOString()})
 async function run(fn:()=>Promise<unknown>){
   try{await fn()}catch{setError('Could not update tasks. Please retry.')}
 }
 async function save(t:Task){
   const before=tasks.find(x=>x.id===t.id)
   await repo.saveTask(t)
   if(!before){setTitle('');setFilter('All');setSearch('')}
   if(t.status==='done'&&before?.status!=='done')setBurst(Date.now())
 }
 function move(id:string,to:number){
   const ids=visible.map(t=>t.id)
   const from=ids.indexOf(id)
   if(!manual||from<0||to<0||to>=ids.length||from===to)return
   ids.splice(from,1);ids.splice(to,0,id)
   void run(()=>repo.reorder(ids))
 }
 const last=undo.at(-1)
 return <main className="board" data-theme={data?.theme==='night'?'Evening':'Day'}>
 <header><Landscape/><div className="wrap relative"><h1>PixelQuest</h1>
 {now>0&&<strong className="badge">{format(now,'EEEE, MMMM d')}</strong>}</div></header>
 <div className="wrap boardGrid">
 <aside className="frame">
 <h2><Icon name="leaf"/>My tasks</h2>
 <nav aria-label="Filter tasks">{filters.map(f=><button key={f} aria-pressed={f===filter} onClick={()=>setFilter(f)}>{f}<span>{tasks.filter(t=>matches(t,f)).length}</span></button>)}</nav>
 </aside>
 <section className="frame min-w-0">
 <h2><Icon name="list"/>Task board<Button variant="secondary" onClick={()=>setEdit(draft())}>New task</Button></h2>
 <form className="quick" onSubmit={e=>{e.preventDefault();if(title.trim())void run(()=>save(draft()))}}>
 <input className="field" aria-label="Quick add" ref={quick} placeholder="Add a task… (N)" value={title} onChange={e=>setTitle(e.target.value)}/>
 <Button type="submit" disabled={!title.trim()||!data}><Icon name="plus"/>Add</Button></form>
 <div className="quick"><Input type="search" aria-label="Search tasks" placeholder="Search tasks…" value={search} onChange={e=>setSearch(e.target.value)}/>
 <select className="field" aria-label="Sort tasks" value={sort} onChange={e=>setSort(e.target.value)}><option>Manual</option><option>Deadline</option><option>Priority</option></select></div>
 {error&&<p role="alert">{error}</p>}
 {!visible.length&&<div className="empty"><Sprout/>{!data?'Loading tasks…':tasks.length?'No matching tasks':'Add your first task above.'}</div>}
 {visible.map((t,i)=>{
   const done=t.status==='done'
   return <article key={t.id} data-id={t.id} style={{borderLeftColor:t.color}}
     onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();move(drag.current,i)}}>
    <div className="row">
    {manual&&<span className="grip" aria-hidden draggable onDragStart={e=>{drag.current=t.id;e.dataTransfer.setData('text/plain',t.id)}}
      onDragEnd={()=>drag.current=''}
      onPointerDown={e=>{if(e.pointerType!=='mouse')e.currentTarget.setPointerCapture(e.pointerId)}}
      onPointerUp={e=>{if(e.pointerType!=='mouse'){
       const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('article')?.dataset.id
       move(t.id,visible.findIndex(x=>x.id===target))
      }}}>⠿</span>}
    <input aria-label={'Complete '+t.title} type="checkbox" checked={done} onChange={()=>run(()=>save({...t,status:done?'todo':'done'}))}/>
    <button className={'taskTitle '+(done?'line-through':'')} onClick={()=>setEdit(t)}>{t.title}</button>
    {manual&&<div className="arrows"><button aria-label={'Move up '+t.title} disabled={!i} onClick={()=>move(t.id,i-1)}>↑</button><button aria-label={'Move down '+t.title} disabled={i===visible.length-1} onClick={()=>move(t.id,i+1)}>↓</button></div>}
    </div>
    <div className="meta"><Tag>{t.priority}</Tag>{t.status!=='todo'&&<Tag>{done?'Done':'Doing'}</Tag>}
    {t.dueAt&&<Hourglass task={t} now={now}/>}
    <span>{duration(Math.floor((data?.spent[t.id]??0)/60000))}{t.estimateMin?' / '+duration(t.estimateMin):' spent'}</span></div>
    {t.subtasks.map(s=><label className="sub" key={s.id}><input type="checkbox" checked={s.done} onChange={()=>run(()=>save({...t,subtasks:t.subtasks.map(x=>x===s?{...x,done:!x.done}:x)}))}/>{s.title}</label>)}
   </article>
 })}
 </section></div>
 {edit&&<TaskEditor task={edit} isNew={!tasks.some(x=>x.id===edit.id)} close={()=>setEdit(undefined)} save={save}
 remove={async()=>{const restore=await repo.deleteTask(edit.id);setUndo(u=>[...u,{id:edit.id,restore}])}}/>}
 {last&&<div className="toast" role="status">Task deleted<button onClick={()=>run(async()=>{await last.restore();setUndo(u=>u.filter(x=>x!==last))})}>Undo</button><button aria-label="Dismiss" onClick={()=>setUndo(u=>u.slice(0,-1))}>×</button></div>}
 {!!burst&&<div className="burst" key={burst} aria-hidden onAnimationEnd={()=>setBurst(0)}>{Array.from({length:24},(_,i)=><span key={i} style={{background:Object.values(colors)[i%12],transform:'rotate('+i*15+'deg) translateY('+(80+i%5*22)+'px)'}}/>)}</div>}
 </main>
}


