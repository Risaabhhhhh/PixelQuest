import {useEffect,useRef,useState} from 'react'
import {format} from 'date-fns'
import {Button,Input,Swatches,colors} from '../pixel'
import {deadline} from '../../lib/time'
import type {Task} from '../../lib/models'

export function TaskEditor({task,isNew,close,save,remove}:{
 task:Task,isNew:boolean,close:()=>void,save:(t:Task)=>Promise<void>,remove?:()=>Promise<void>
}){
 const dialog=useRef<HTMLDialogElement>(null)
 const [date,setDate]=useState(task.dueAt?format(task.dueAt,'yyyy-MM-dd'):'')
 const [exact,setExact]=useState(task.dueAt)
 const [daysText,setDaysText]=useState('')
 const [time,setTime]=useState(task.dueAt && !task.dueAt.endsWith('.999Z')?format(task.dueAt,'HH:mm'):'')
 const [color,setColor]=useState(task.color)
 const [subs,setSubs]=useState(task.subtasks)
 const [error,setError]=useState('')
 const [busy,setBusy]=useState(false)
 useEffect(()=>{
   const el=dialog.current!
   el.showModal()
   return ()=>el.close()
 },[])
 async function commit(action:()=>Promise<void>){
   setBusy(true)
   try{await action();close()}catch{setError('Could not save changes. Please retry.');setBusy(false)}
 }
 return <dialog ref={dialog} aria-labelledby="editor-title" onCancel={close}>
 <form onSubmit={e=>{
   e.preventDefault()
   const data=new FormData(e.currentTarget)
   const title=String(data.get('title')).trim()
   if(!title)return setError('Enter a title.')
   const local=new Date(date+'T'+(time||'12:00'))
   if(date && (isNaN(+local)||format(local,'yyyy-MM-dd')!==date || (time && format(local,'HH:mm')!==time)))
     return setError('Choose a valid local date and time.')
   void commit(()=>save({...task,title,color,notes:String(data.get('notes')).trim(),
     priority:data.get('priority') as Task['priority'],status:data.get('status') as Task['status'],
     dueAt:date?exact??deadline(local,!!time):undefined,estimateMin:Math.round(Number(data.get('hours'))*60)+Number(data.get('estimate'))||undefined,
     subtasks:subs.filter(s=>s.title.trim())}))
 }}>
 <h2 id="editor-title">{isNew?'New task':'Edit task'}<button type="button" aria-label="Close" className="ml-auto" onClick={close}>×</button></h2>
 <label>Title<Input name="title" required autoFocus defaultValue={task.title}/></label>
 <div className="grid grid-cols-2 gap-x-3">
 <label>Priority<select className="field" name="priority" defaultValue={task.priority}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></label>
 <label>Status<select className="field" name="status" defaultValue={task.status}><option value="todo">To do</option><option value="doing">Doing</option><option value="done">Done</option></select></label>
 <label>Deadline<Input type="date" value={date} onChange={e=>{setExact(undefined);setDaysText('');setDate(e.target.value);if(!e.target.value)setTime('')}}/></label>
 <label>Time<Input type="time" disabled={!date} value={time} onChange={e=>{setExact(undefined);setDaysText('');setTime(e.target.value)}}/></label>
 </div>
 <label>Days from task creation<Input type="number" min="1" max="3650" value={daysText} placeholder="Set a deadline in days" onChange={e=>{
   setDaysText(e.target.value)
   const days=e.target.valueAsNumber
   if(!Number.isInteger(days)||days<1||days>3650)return
   const end=Date.parse(task.createdAt)+days*86400000
   setExact(new Date(end).toISOString())
   setDate(format(end,'yyyy-MM-dd'));setTime(format(end,'HH:mm'))
 }}/></label>
 <div className="grid grid-cols-2 gap-3">
 <label>Target hours<Input type="number" name="hours" min="0" step="0.01" placeholder="120" defaultValue={task.estimateMin?Math.floor(task.estimateMin/60):undefined}/></label>
 <label>Estimate (minutes)<Input type="number" name="estimate" min="0" placeholder="0" defaultValue={task.estimateMin?task.estimateMin%60:undefined}/></label>
 </div>
 <p className="mb-3 text-base">Hours and minutes are added together.</p>
 <label className="flex items-center gap-2 mb-3">Colour · {Object.entries(colors).find(([,v])=>v===color)?.[0]??color}<input type="color" aria-label="Custom colour" value={color} onChange={e=>setColor(e.target.value)}/></label>
 <Swatches value={color} onChange={setColor}/>
 <label className="block mt-5">Notes<textarea className="field" name="notes" defaultValue={task.notes}/></label>
 <strong>Subtasks</strong>
 {subs.map((s,i)=><div className="flex items-center gap-2" key={s.id}>
 <input type="checkbox" checked={s.done} aria-label={'Complete subtask '+(i+1)} onChange={()=>setSubs(subs.map(x=>x===s?{...x,done:!x.done}:x))}/>
 <Input aria-label={'Subtask '+(i+1)} value={s.title} onChange={e=>setSubs(subs.map(x=>x===s?{...x,title:e.target.value}:x))}/>
 <button type="button" aria-label={'Remove subtask '+(i+1)} onClick={()=>setSubs(subs.filter(x=>x!==s))}>×</button></div>)}
 <button type="button" className="mt-2" onClick={()=>setSubs([...subs,{id:crypto.randomUUID(),title:'',done:false}])}>+ Add subtask</button>
 {error&&<p role="alert">{error}</p>}
 <footer className="flex gap-3">{!isNew&&remove&&<button type="button" disabled={busy} onClick={()=>commit(remove)}>Delete</button>}<Button disabled={busy} type="submit">Save task</Button></footer>
 </form></dialog>
}

