import {test,expect} from 'vitest'
import {addDays} from 'date-fns'
import {progress} from '.'
import type {Session,Task} from '../models'
const today=+new Date(2026,4,8)
function work(day:number,minutes:number,start=360):Session{
 const at=+addDays(today,day)+start*60000
 return {name:'Research',color:'#ff9966',id:String(at),source:'manual',startAt:new Date(at).toISOString(),endAt:new Date(at+minutes*60000).toISOString()}
}
const done:Task={id:'t',title:'Essay',status:'done',priority:'low',order:0,color:'#ff9966',createdAt:new Date(today).toISOString(),completedAt:new Date(today+1).toISOString(),dueAt:new Date(today+2).toISOString(),subtasks:[]}
const stats=(s:Session[],tasks:Task[]=[])=>progress(s,tasks,[],60,today)
test('full quarters combine within each local day, and work is capped separately from completions',()=>{
 expect(stats([work(0,7),work(0,8,370)]).workXP).toBe(10)
 expect(stats([work(0,800)],[done])).toMatchObject({total:555,workXP:480,coins:720,level:3,xp:255,needed:300})
 expect(stats([work(0,150)])).toMatchObject({level:2,xp:0,needed:200})
 expect(stats([work(0,450)])).toMatchObject({level:3,xp:0})
 expect(stats([],[{...done,status:'todo'}]).total).toBe(0)
 expect(stats([],[{...done,dueAt:done.completedAt}]).total).toBe(50)
})
test('unfinished today preserves yesterday’s streak and longest streak survives a gap',()=>{
 const week=Array.from({length:7},(_,i)=>work(-1-i,90))
 expect(stats([...week,work(0,5)])).toMatchObject({streak:7,best:7})
 expect(stats([...week,work(0,60)]).streak).toBe(8)
 expect(stats(week.slice(1)).streak).toBe(0)
 expect(stats(week,Array.from({length:100},(_,i)=>({...done,id:String(i)}))).badges.every(b=>b.earned)).toBe(true)
 expect(stats([]).badges.some(b=>b.earned)).toBe(false)
})
test('midnight splits reward caps, spending remains after edits',()=>{
 expect(stats([work(-1,1440,720)])).toMatchObject({coins:1440,workXP:960})
 expect(progress([],[],[{id:'fern',equipped:false,cost:30}],60,today).balance).toBe(-30)
})

