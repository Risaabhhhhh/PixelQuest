import {z} from 'zod'
import {subjectSchema,entrySchema,pdfSchema} from './study'
import {defaults,sessionSchema,taskSchema,timerSchema,settingsSchema} from '../models'
import {shop} from '../xp'
import {stretches,targetEnd,validateSession,iso} from '../time'
import {addDays,startOfDay} from 'date-fns'

const schema=z.object({
 subjects:z.array(subjectSchema).default([]),entries:z.array(entrySchema).default([]),files:z.array(pdfSchema).default([]),
 version:z.literal(1),tasks:z.array(taskSchema),sessions:z.array(sessionSchema),
 settings:settingsSchema,timer:timerSchema.optional(),
 purchases:z.array(z.object({id:z.enum(['fern','rug','lamp','poster']),cost:z.number().int().nonnegative(),equipped:z.boolean()})),
 reminders:z.array(z.object({key:z.string(),expires:z.number()}))
})
export type Backup=z.infer<typeof schema>
export function emptyBackup():Backup{
 return {version:1,tasks:[],sessions:[],settings:{...defaults},purchases:[],reminders:[],subjects:[],entries:[],files:[]}
}
export function parseBackup(input:unknown,now=Date.now()){
 const result=schema.safeParse(input)
 if(!result.success)throw Error('Invalid PixelQuest backup. Check the file format and version.')
 const b=result.data
 function unique(ids:string[]){
   if(new Set(ids).size!==ids.length)throw Error('Duplicate records in backup.')
 }
 unique(b.tasks.map(t=>t.id))
 unique(b.subjects.map(s=>s.id))
 unique(b.entries.map(e=>e.id))
 unique(b.files.map(f=>f.id))
 const subjects=new Set(b.subjects.map(s=>s.id))
 const files=new Set(b.files.map(f=>f.id))
 for(const entry of b.entries){
   if(!subjects.has(entry.subjectId))throw Error('Missing subject.')
   if(entry.kind==='pdf'&&!files.delete(entry.id))throw Error('Missing PDF.')
 }
 if(files.size)throw Error('Unlinked PDF.')
 unique(b.sessions.map(s=>s.id))
 unique(b.purchases.map(p=>p.id))
 unique(b.reminders.map(r=>r.key))
 for(const p of b.purchases)if(shop.find(item=>item.id===p.id)?.cost!==p.cost)throw Error('Invalid purchase.')
 const ids=new Set(b.tasks.map(t=>t.id))
 for(const task of b.tasks){
   unique(task.subtasks.map(s=>s.id))
   if((task.status==='done')!==!!task.completedAt)throw Error('Inconsistent task completion.')
 }
 function check(id?:string){if(id&&!ids.has(id))throw Error('Missing linked task.')}
 const t=b.timer
 if(t){
   check(t.taskId)
   let last=t.startedAt
   for(const p of t.pauses){
     if(p.from<last||p.to<p.from)throw Error('Invalid pause history.')
     last=p.to
   }
   if((t.pausedAt&&t.pausedAt<last)||Date.parse(t.pausedAt??last)>now)throw Error('Invalid timer dates.')
 }
 const active=t?stretches(t,Math.min(now,targetEnd(t))):[]
 b.sessions.sort((a,b)=>a.startAt.localeCompare(b.startAt))
 for(const [i,s] of b.sessions.entries()){
   check(s.taskId)
   validateSession(s,i?[b.sessions[i-1]]:[],now)
   if(active.some(a=>a.startAt<s.endAt&&a.endAt>s.startAt))throw Error('Active timer overlaps a saved session.')
 }
 return b
}
export function demoBackup(now:number){
 const b=emptyBackup()
 const today=startOfDay(now)
 const names=['Sketchbook studies','Research notes','Portfolio']
 const palette=['#f2a877','#7cc4a4','#a79adb']
 names.forEach((title,i)=>{
   b.tasks.push({id:String(i),title,color:palette[i],priority:i===0?'high':'medium',status:i===2?'done':'doing',
    order:i,subtasks:[],estimateMin:i===0?7200:1800,createdAt:iso(+addDays(today,-20)),
    dueAt:iso(now+(10-i*4)*86400000),completedAt:i===2?iso(+today):undefined})
 })
 for(let i=1;i<=45;i++){
   const start=+addDays(today,-i)+8*3600000
   for(let j=0;j<3;j++){
     const at=start+j*4*3600000
     b.sessions.push({id:i+'-'+j,taskId:String(j),name:names[j],color:palette[j],source:j?'manual':'timer',
       startAt:iso(at),endAt:iso(at+(1+(i+j)%4)*3600000)})
   }
 }
 return b
}

