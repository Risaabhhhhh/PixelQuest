import type {Task,Session} from '../models'
import {duration,hour} from './stats'

export function taskPlan(task:Task,records:Session[],now:number,active=0){
 const entries=records.filter(s=>s.taskId===task.id)
 const logged=entries.reduce((sum,s)=>sum+duration(s),0)
 const goal=(task.estimateMin??0)*60000
 const left=Math.max(0,goal-logged-active)
 const due=task.dueAt?Date.parse(task.dueAt):now
 const windowMs=Math.max(0,due-Date.parse(task.createdAt))
 const remaining=Math.max(0,due-now)
 const pace=remaining?left*24*hour/remaining:0
 return {entries,logged,goal,left,windowMs,remaining,pace}
}

