import type {Task} from '../models'

export function moveToDay(dueAt:string,day:Date){
  const source=new Date(dueAt)
  const result=new Date(day)
  result.setHours(source.getHours(),source.getMinutes(),source.getSeconds(),source.getMilliseconds())
  if(result.getHours()!==source.getHours()||result.getMinutes()!==source.getMinutes()||result.getDate()!==day.getDate())
    throw Error('That time does not exist on this day. Edit the time first.')
  return result.toISOString()
}

export function reminderWindow(task:Task,previous:number,now:number){
  if(!task.dueAt||task.status==='done')return
  const due=Date.parse(task.dueAt)
  if(now>=due)return
  for(const hours of [1,24] as const){
    const at=due-hours*3600000
    if(previous<at&&at<=now&&Date.parse(task.createdAt)<=at)return hours
  }
}

