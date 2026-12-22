import {addDays,format,parseISO,startOfDay} from 'date-fns'
import type {Session,Task} from '../models'
import {groupDays} from '../time'

export const shop=[
 {id:'fern',name:'Window fern',cost:30},
 {id:'rug',name:'Lagoon rug',cost:90},
 {id:'lamp',name:'Honey lamp',cost:60},
 {id:'poster',name:'Mountain print',cost:45}
] as const
export type Item=typeof shop[number]['id']
export type Purchase={id:Item,cost:number,equipped:boolean}
const key=(date:Date)=>format(date,'yyyy-MM-dd')

export function earnings(sessions:Session[]){
 const days=groupDays(sessions)
 let coins=0,workXP=0
 for(const d of days.values()){
   const minutes=Math.min(720,Math.floor(d.totalMs/60000))
   coins+=minutes
   workXP+=10*Math.floor(minutes/15)
 }
 return {days,coins,workXP}
}

export function progress(sessions:Session[],tasks:Task[],purchases:Purchase[],goal:number,today:number){
 const {days,coins,workXP}=earnings(sessions)
 const done=tasks.filter(t=>t.status==='done')
 const timely=done.filter(t=>t.dueAt&&t.completedAt&&Date.parse(t.completedAt)<Date.parse(t.dueAt))
 const total=workXP+50*done.length+25*timely.length
 const level=Math.floor((1+Math.sqrt(1+8*total/100))/2)
 const xp=total-50*level*(level-1)
 const met=new Set([...days].filter(([,d])=>d.totalMs>=goal*60000).map(([date])=>date))
 let streak=0,best=0,run=0
 const date=startOfDay(today)
 const end=met.has(key(date))?date:addDays(date,-1)
 while(met.has(key(addDays(end,-streak))))streak++
 for(const day of [...met].sort()){
   run=met.has(key(addDays(parseISO(day),-1)))?run+1:1
   best=Math.max(best,run)
 }
 const badges=[
   {name:'First Task',hint:'Complete a task',earned:done.length>=1},
   {name:'First 10h',hint:'Log 10 hours in total',earned:coins>=600},
   {name:'7-Day Streak',hint:'Reach your goal 7 days in a row',earned:best>=7},
   {name:'100 Tasks',hint:'Complete 100 tasks',earned:done.length>=100},
   {name:'Early Bird',hint:'Start a session before 7 am',earned:sessions.some(s=>new Date(s.startAt).getHours()<7)},
   {name:'Deadline Slayer',hint:'Finish 10 tasks before their deadlines',earned:timely.length>=10}
 ]
 return {level,total,xp,needed:level*100,streak,best,badges,workXP,
   balance:coins-purchases.reduce((sum,p)=>sum+p.cost,0),coins}
}

