import Dexie, { liveQuery } from 'dexie'
import {studyStorage} from './study'
import {parseBackup,type Backup} from './backup'
import {shop,earnings,type Purchase,type Item} from '../xp'
import { defaults, settingsSchema, taskSchema, sessionSchema, timerInput,
  type ActiveTimer, type Settings, type Session, type Task } from '../models'
import { elapsedMs, iso, stretches, validateSession, targetEnd } from '../time'

export class LongTimerError extends Error {
  constructor(){ super('More than 12 hours worked. Confirm or trim the timer before saving.') }
}
type TimerDraft = Omit<ActiveTimer,'startedAt'|'pausedAt'|'pauses'>
const key = 'current'

export function createRepository(name='PixelQuest', clock=Date.now) {
  const db = new Dexie(name)
  db.version(1).stores({
    tasks:'id,order,dueAt,status', sessions:'id,startAt,endAt,taskId',
    timers:'', settings:''
  })
  db.version(2).stores({reminders:'key,expires'})
  db.version(3).stores({purchases:'id'})
  db.version(4).stores({subjects:'id,created',entries:'id,subjectId',files:'id'})
  const study=studyStorage(db)
  const purchases=db.table<Purchase,Item>('purchases')
  const reminders=db.table<{key:string,expires:number},string>('reminders')
  const tasks = db.table<Task,string>('tasks')
  const sessions = db.table<Session,string>('sessions')
  const settings = db.table<Settings,string>('settings')
  const timers = db.table<ActiveTimer,string>('timers')
  const active = () => timers.get(key)
  const write = <T>(fn:()=>Promise<T>) => db.transaction('rw',[tasks,sessions,timers],fn)

  async function checkTask(id?:string) {
    if (id && !await tasks.get(id)) throw Error('Linked task no longer exists')
  }
  async function current(now:number) {
    const t = await active()
    if (!t) throw Error('No active timer')
    if (now < Date.parse(t.pausedAt ?? t.pauses.at(-1)?.to ?? t.startedAt))
      throw Error('Clock is earlier than the last timer change')
    return t
  }
  return {
    study:study.api,
    close:()=>db.close(),
    backup:():Promise<Backup>=>db.transaction('r',db.tables,async()=>({
      version:1 as const,settings:(await settings.get(key))??defaults,timer:await active(),
      tasks:await tasks.toArray(),sessions:await sessions.toArray(),purchases:await purchases.toArray(),
      reminders:await reminders.toArray(),...await study.snapshot()
    })),
    replace:(input:unknown)=>db.transaction('rw',db.tables,async()=>{
      const b=parseBackup(input,clock())
      for(const table of db.tables)await table.clear()
      await study.restore(b)
      await tasks.bulkAdd(b.tasks)
      await sessions.bulkAdd(b.sessions)
      await purchases.bulkAdd(b.purchases)
      await reminders.bulkAdd(b.reminders)
      await settings.put(b.settings,key)
      if(b.timer)await timers.put(b.timer,key)
    }),
    decorate:(id:Item)=>db.transaction('rw',[sessions,purchases],async()=>{
      const item=shop.find(i=>i.id===id)
      if(!item)throw Error('Unknown decoration')
      const owned=await purchases.get(id)
      if(owned)return purchases.update(id,{equipped:!owned.equipped})
      const {coins}=earnings(await sessions.toArray())
      const spent=(await purchases.toArray()).reduce((n,p)=>n+p.cost,0)
      if(coins-spent<item.cost)throw Error('Not enough coins')
      await purchases.add({id,cost:item.cost,equipped:true})
    }),
    getSettings:async()=> (await settings.get(key)) ?? {...defaults},
    saveSettings:(value:Settings)=>settings.put(settingsSchema.parse(value),key),
    claimReminder:(id:string,dueAt:string,hours:1|24)=>db.transaction('rw',[tasks,reminders],async()=>{
      const t=await tasks.get(id)
      const expires=Date.parse(dueAt)
      const token=JSON.stringify([id,dueAt,hours])
      if(!t||t.status==='done'||t.dueAt!==dueAt||clock()>=expires||await reminders.get(token))return false
      await reminders.where('expires').belowOrEqual(clock()).delete()
      await reminders.add({key:token,expires})
      return true
    }),
    moveDeadline:(id:string,previous:string,dueAt:string)=>write(async()=>{
      const task=await tasks.get(id)
      if(!task||task.dueAt!==previous)throw Error('Deadline changed. Please try again.')
      await tasks.update(id,{dueAt:taskSchema.parse({...task,dueAt}).dueAt})
    }),
    listTasks:()=>tasks.orderBy('order').toArray(),
    watchBoard:(next:(board:{tasks:Task[],spent:Record<string,number>,theme:Settings['theme']})=>void,error:(e:unknown)=>void)=>
      liveQuery(()=>db.transaction('r',[tasks,sessions,settings],async()=>{
        const spent:Record<string,number>=Object.create(null)
        await sessions.where('taskId').aboveOrEqual('').each(s=>{
          if(s.taskId) spent[s.taskId]=(spent[s.taskId]??0)+Date.parse(s.endAt)-Date.parse(s.startAt)
        })
        return {tasks:await tasks.orderBy('order').toArray(),spent,theme:(await settings.get(key))?.theme??defaults.theme}
      })).subscribe({next,error}),
    reorder:(ids:string[])=>write(async()=>{
      const rows=await tasks.orderBy('order').toArray()
      const byId=new Map(rows.map(t=>[t.id,t]))
      const selected=new Set(ids)
      if(selected.size!==ids.length || ids.some(id=>!byId.has(id))) throw Error('Task list changed. Try again.')
      let i=0
      await tasks.bulkPut(rows.map((t,order)=>({
        ...(selected.has(t.id)?byId.get(ids[i++])!:t),order
      })))
    }),
    saveTask:(value:Task)=>write(async()=>{
      const task = taskSchema.parse(value)
      const previous = await tasks.get(task.id)
      task.completedAt = task.status === 'done'
        ? previous?.completedAt ?? iso(clock()) : undefined
      return tasks.put(task)
    }),
    deleteTask:(id:string)=>write(async()=>{
      const task=await tasks.get(id)
      if(!task) throw Error('This task was already deleted.')
      const linked=await sessions.where('taskId').equals(id).primaryKeys()
      await sessions.where('id').anyOf(linked).modify({taskId:undefined})
      const timer = await active()
      if (timer?.taskId === id) await timers.put({...timer,taskId:undefined},key)
      await tasks.delete(id)
      return ()=>write(async()=>{
        await tasks.add(task)
        await sessions.where('id').anyOf(linked).filter(s=>!s.taskId).modify({taskId:id})
        const currentTimer=await active()
        if(timer?.taskId===id && currentTimer && !currentTimer.taskId && currentTimer.startedAt===timer.startedAt)
          await timers.put({...currentTimer,taskId:id},key)
      })
    }),
    listSessions:()=>sessions.orderBy('startAt').toArray(),
    watchWork:(next:(v:{tasks:Task[],sessions:Session[],theme:Settings['theme'],settings:Settings,purchases:Purchase[]})=>void,error:(e:unknown)=>void)=>
      liveQuery(async()=>({tasks:await tasks.orderBy('order').toArray(),purchases:await purchases.toArray(),
        sessions:await sessions.orderBy('startAt').toArray(),settings:(await settings.get(key))??defaults,
        theme:(await settings.get(key))?.theme??defaults.theme})).subscribe({next,error}),
    deleteSession:(id:string)=>sessions.delete(id),
    saveSession:(value:Session)=>write(async()=>{
      const s = sessionSchema.parse(value)
      await checkTask(s.taskId)
      const now = clock()
      validateSession(s,await sessions.where('endAt').above(s.startAt).toArray(),now)
      const timer = await active()
      if (timer && stretches(timer,now).some(p=>p.startAt<s.endAt && p.endAt>s.startAt))
        throw Error('Overlaps with active timer “'+timer.name+'”')
      return sessions.put(s)
    }),
    active,
    watchTimer:(next:(t:ActiveTimer|undefined)=>void,error:(e:unknown)=>void)=>
      liveQuery(active).subscribe({next,error}),
    start:(draft:TimerDraft)=>write(async()=>{
      if (await active()) throw Error('A timer is already active')
      const input = timerInput.parse(draft)
      await checkTask(input.taskId)
      await timers.add({...input,startedAt:iso(clock()),pauses:[]},key)
    }),
    pause:()=>write(async()=>{
      const now = clock(), t = await current(now)
      if (t.pausedAt) throw Error('Already paused')
      await timers.put({...t,pausedAt:iso(now)},key)
    }),
    resume:()=>write(async()=>{
      const now = clock(), t = await current(now)
      if (!t.pausedAt) throw Error('Timer is running')
      t.pauses.push({from:t.pausedAt,to:iso(now)})
      delete t.pausedAt
      await timers.put(t,key)
    }),
    stop:(options:{trimAt?:number,confirmLong?:boolean,autoFor?:string}={})=>write(async()=>{
      if(options.autoFor){
        const latest=await active()
        if(!latest || latest.startedAt!==options.autoFor || targetEnd(latest)>clock())return []
      }
      const now = clock(), timer = await current(now)
      const end = Math.min(options.trimAt ?? now,targetEnd(timer))
      if (!Number.isFinite(end) || end > now || end <= Date.parse(timer.startedAt))
        throw Error('Choose an end within the timer range')
      if (elapsedMs(timer,end)>43200000 && !options.confirmLong) throw new LongTimerError()
      const {name,color,taskId} = timer
      const rows:Session[] = stretches(timer,end).map(range=>({
        ...range,name,color,taskId,id:crypto.randomUUID(),source:'timer'
      }))
      if (!rows.length) throw Error('No time worked')
      const existing = await sessions.where('endAt').above(timer.startedAt).toArray()
      for (const row of rows) validateSession(row,existing,now)
      await sessions.bulkAdd(rows)
      await timers.delete(key)
      return rows
    })
  }
}
export type Repository = ReturnType<typeof createRepository>

