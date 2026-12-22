import {describe,it,expect} from 'vitest'
import {addDays} from 'date-fns'
import {hour,summarize} from './stats'
import type {Task,Session} from '../models'

const today=new Date(2026,4,6)
const at=(days:number,h=0)=>new Date(+addDays(today,days)+h*hour).toISOString()
function session(id:string,startAt:string,endAt:string,taskId?:string):Session{
 return {id,name:'Read',startAt,endAt,taskId,color:'#123456',source:'manual'}
}
const task:Task={id:'1',title:'Books',priority:'low',status:'done',order:0,color:'#ff0000',subtasks:[],
 createdAt:at(-8),dueAt:at(-1,16),completedAt:at(-1,16)}
describe('focus stats',()=>{
 it('clips the first night and splits later nights without duplicating the session',()=>{
 const stats=summarize([session('a',at(-7,23),at(-6,1),'1'),session('b',at(-1,23),at(0,2),'1'),session('c',at(0,3),at(0,6))],[task],+today,7,1)
 expect(stats.days.map(d=>d.ms/hour)).toEqual([1,0,0,0,0,1,5])
 expect(stats.total).toBe(7*hour)
 expect(stats.average).toBe(hour)
 expect(stats.best?.ms).toBe(5*hour)
 expect(stats.sessions.map(s=>s.ms/hour)).toEqual([3,3,1])
 expect(stats.byTask.map(t=>[t.name,t.ms/hour])).toEqual([['Books',4],['No linked task',3]])
 })
 it('counts only completed tasks in range and excludes undated completions from the rate',()=>{
 const stats=summarize([], [task,{...task,id:'2',dueAt:at(-2)},{...task,id:'3',dueAt:undefined},
 {...task,id:'4',completedAt:at(-7)},{...task,id:'5',status:'todo'}],+today,7,0)
 expect([stats.completed,stats.onTime,stats.dated]).toEqual([3,1,2])
 expect(stats.best).toBeUndefined()
 })
 it.each([7,30,90])('keeps a 52-week history outside the %i-day range',count=>{
 const stats=summarize([session('old',at(-100),at(-100,3))],[],+today,count,0)
 expect(stats.days).toHaveLength(count)
 expect(stats.total).toBe(0)
 expect(stats.heat).toHaveLength(364)
 expect(stats.heat[0].date.getDay()).toBe(0)
 expect(stats.heat.reduce((n,d)=>n+d.ms,0)).toBe(3*hour)
 })
})

