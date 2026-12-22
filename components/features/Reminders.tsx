import {useEffect,useRef,useState} from 'react'
import {format} from 'date-fns'
import {reminderWindow} from '../../lib/time/calendar'
import {useWork} from './Workspace'

export default function Reminders(){
 const {now,data,repo,setMessage}=useWork()
 const previous=useRef(Date.now())
 const [alerts,setAlerts]=useState<string[]>([])
 useEffect(()=>{
   if(!data||!now)return
   const from=previous.current
   previous.current=now
   for(const task of data.tasks){
     const hours=reminderWindow(task,from,now)
     const due=task.dueAt
     if(!hours||!due)continue
     void repo.claimReminder(task.id,due,hours).then(claimed=>{
       if(!claimed)return
       const text=task.title+' · Due '+format(due,'MMM d, HH:mm')+' · '+(hours===1?'1 hour':'1 day')+' reminder'
       setAlerts(list=>[...list,text])
       if(data.settings.notifications&&'Notification' in window&&Notification.permission==='granted'){
         try{new Notification('PixelQuest',{body:text,tag:task.id})}
         catch{setMessage('Browser notifications unavailable. In-app reminders remain on.')}
       }
     }).catch(()=>setMessage('Could not check deadline reminders.'))
   }
 },[data,now,repo,setMessage])
 return alerts.length?<div role="status" className="reminder frame">
 <strong>{alerts[0]}</strong>
 <button onClick={()=>setAlerts(list=>list.slice(1))}>Dismiss{alerts.length>1?' ('+alerts.length+')':''}</button>
 </div>:null
}

