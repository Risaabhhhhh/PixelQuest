import {addDays,format,startOfDay,startOfWeek} from 'date-fns'
import {groupDays} from './index'
import type {Session,Task,Settings} from '../models'

export const hour=3600000
export const duration=(s:Session)=>Date.parse(s.endAt)-Date.parse(s.startAt)
export function timeText(ms:number){
 const seconds=Math.round(ms/1000)
 if(ms>0&&seconds<1)return '<1s'
 if(seconds>0&&seconds<60)return seconds+'s'
 const minutes=Math.floor(seconds/60)
 return minutes<60?minutes+'m':Math.floor(minutes/60)+'h'+(minutes%60?' '+minutes%60+'m':'')
}

export function summarize(records:Session[],tasks:Task[],today:number,count:number,weekStartsOn:Settings['weekStartsOn']){
 const grouped=groupDays(records)
 const last=startOfDay(today)
 const first=addDays(last,1-count)
 const until=addDays(last,1)
 const dayAt=(date:Date)=>{
   const key=format(date,'yyyy-MM-dd')
   const entry=grouped.get(key)
   return {date,key,ms:entry?.totalMs??0,items:entry?.sessions??[]}
 }
 const days=Array.from({length:count},(_,i)=>dayAt(addDays(first,i)))
 const heatStart=addDays(startOfWeek(last,{weekStartsOn}),-51*7)
 const heat=Array.from({length:52*7},(_,i)=>dayAt(addDays(heatStart,i)))
 const total=days.reduce((n,d)=>n+d.ms,0)
 const best=total?days.reduce((a,b)=>b.ms>=a.ms?b:a):undefined
 const finished=tasks.filter(t=>t.status==='done'&&t.completedAt&&Date.parse(t.completedAt)>=+first&&Date.parse(t.completedAt)<+until)
 const dated=finished.filter(t=>t.dueAt)
 const onTime=dated.filter(t=>Date.parse(t.completedAt!)<=Date.parse(t.dueAt!)).length
 const byTask=new Map(tasks.map(t=>[t.id,t]))
 const byId=new Map<string,{id:string,name:string,color:string,ms:number}>()
 const sessions=records.filter(s=>Date.parse(s.startAt)<+until&&Date.parse(s.endAt)>+first).map(s=>{
   const ms=Math.min(Date.parse(s.endAt),+until)-Math.max(Date.parse(s.startAt),+first)
   const t=byTask.get(s.taskId??'')
   const id=t?.id??''
   byId.set(id,{id,name:t?.title??'No linked task',color:t?.color??'#ccb79b',ms:(byId.get(id)?.ms??0)+ms})
   return {...s,startAt:new Date(Math.max(+first,Date.parse(s.startAt))).toISOString(),ms}
 })
 return {days,heat,total,best,average:total/count,completed:finished.length,dated:dated.length,onTime,
   sessions:sessions.reverse(),byTask:[...byId.values()].sort((a,b)=>b.ms-a.ms)}
}
export type Summary=ReturnType<typeof summarize>
export type Day=Summary['days'][number]

