import { addDays, endOfDay, format, startOfDay } from 'date-fns'
import type { ActiveTimer, Session, Settings } from '../models'

export function roomTheme(settings:Settings,now:number){
  if(settings.autoTheme===false || (settings.previewUntil??0)>now)return settings.theme
  const hour=new Date(now).getHours()
  return hour>=6&&hour<18?'day':'night'
}

export function nextThemeChange(now:number){
  const date=new Date(now)
  const hour=date.getHours()
  return date.setHours(hour<6?6:hour<18?18:30,0,0,0)
}

export const iso = (ms:number) => new Date(ms).toISOString()
export const deadline = (local:Date, hasTime=false) =>
  (hasTime ? local : endOfDay(local)).toISOString()

export function deadlineState(dueAt:string, now:number) {
  const remaining = Date.parse(dueAt) - now
  return remaining < 0 ? 'overdue' : remaining <= 86400000 ? 'soon' : 'on-track'
}

export function validateSession(s:Session, others:Session[], now:number) {
  const start = Date.parse(s.startAt), end = Date.parse(s.endAt)
  if (!(end > start)) throw Error('End must be after start')
  if (end > now) throw Error('Sessions cannot be in the future')
  const conflict = others.find(o => o.id !== s.id &&
    Date.parse(o.startAt) < end && Date.parse(o.endAt) > start)
  if (conflict) throw Error('Overlaps with “' + conflict.name + '”')
}

// Use local calendar boundaries, including 23- and 25-hour days.
export function groupDays(records:Session[]) {
  const days = new Map<string,{totalMs:number, sessions:Session[]}>()
  for (const s of records) {
    let start = Date.parse(s.startAt)
    const end = Date.parse(s.endAt)
    while (start < end) {
      const key = format(start,'yyyy-MM-dd')
      const next = Math.min(end, +startOfDay(addDays(startOfDay(start),1)))
      const day = days.get(key) ?? {totalMs:0,sessions:[]}
      day.totalMs += next-start
      day.sessions.push({...s,startAt:iso(start),endAt:iso(next)})
      days.set(key,day)
      start = next
    }
  }
  return days
}

export function stretches(timer:ActiveTimer, until:number) {
  let cursor = Date.parse(timer.startedAt)
  const result:{startAt:string,endAt:string}[] = []
  function append(end:number) {
    if (end > cursor) result.push({startAt:iso(cursor),endAt:iso(end)})
  }
  for (const pause of timer.pauses) {
    append(Math.min(until,Date.parse(pause.from)))
    cursor = Date.parse(pause.to)
  }
  append(timer.pausedAt ? Math.min(until,Date.parse(timer.pausedAt)) : until)
  return result
}

export function elapsedMs(timer:ActiveTimer, now:number) {
  return stretches(timer,now).reduce((sum,s)=>sum+Date.parse(s.endAt)-Date.parse(s.startAt),0)
}

export function targetEnd(t:ActiveTimer){
  if(!t.targetMin)return Infinity
  let end=Date.parse(t.startedAt)+t.targetMin*60000
  for(const p of t.pauses){
    if(Date.parse(p.from)>=end)break
    end+=Date.parse(p.to)-Date.parse(p.from)
  }
  return t.pausedAt && Date.parse(t.pausedAt)<end ? Infinity : end
}

