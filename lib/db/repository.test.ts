import 'fake-indexeddb/auto'
import {test,expect,afterEach} from 'vitest'
import {createRepository,LongTimerError} from '.'
import {iso} from '../time'
import type {Task,Session} from '../models'

let now=0
const dbs:ReturnType<typeof createRepository>[]=[]
function open(name:string=crypto.randomUUID()){
  const repo=createRepository(name,()=>now)
  dbs.push(repo)
  return repo
}
afterEach(()=>{now=0;dbs.splice(0).forEach(db=>db.close())})
const work={name:'Art',color:'#abcdef'}
const session:Session={...work,id:'s',startAt:iso(1),endAt:iso(5),source:'manual'}
const task:Task={id:'a',title:'Draw',color:work.color,priority:'low',status:'todo',createdAt:iso(0),order:1,subtasks:[]}
test('concurrent decoration purchases cannot overspend and owned items can be toggled',async()=>{
  const a=open('decor'),b=open('decor')
  now=60*60000
  await a.saveSession({...session,startAt:iso(0),endAt:iso(now)})
  const result=await Promise.allSettled([a.decorate('fern'),b.decorate('poster')])
  expect(result.filter(r=>r.status==='fulfilled')).toHaveLength(1)
  await a.deleteSession('s')
  await a.decorate(result[0].status==='fulfilled'?'fern':'poster')
  await expect(a.decorate('rug')).rejects.toThrow('Not enough coins')
})

test('tabs share reminder claims and rescheduling rejects stale updates',async()=>{
 const a=open('calendar'),b=open('calendar')
 const due=iso(86400000)
 await a.saveTask({...task,dueAt:due})
 const claims=await Promise.all([a.claimReminder('a',due,24),b.claimReminder('a',due,24)])
 expect(claims.filter(Boolean)).toHaveLength(1)
 await b.moveDeadline('a',due,iso(172800000))
 expect(await a.claimReminder('a',due,1)).toBe(false)
 await expect(a.moveDeadline('a',due,iso(1))).rejects.toThrow('changed')
 expect((await a.listTasks())[0].dueAt).toBe(iso(172800000))
})

test('sleeping countdown ends at target, excluding pauses, once across tabs',async()=>{
  const db=open()
  await db.start({...work,targetMin:1})
  now=10000
  await db.pause()
  now=90000
  expect(await db.stop({autoFor:iso(0)})).toEqual([])
  await db.resume()
  now=300000
  await Promise.all([db.stop({autoFor:iso(0)}),db.stop({autoFor:iso(0)})])
  const rows=await db.listSessions()
  expect(rows.map(s=>[s.startAt,s.endAt])).toEqual([[iso(0),iso(10000)],[iso(90000),iso(140000)]])
  expect(await db.active()).toBeUndefined()
})

test('concurrent starts and writes serialize',async()=>{
  const a=open('race'),b=open('race')
  now=10
  const saves=await Promise.allSettled([a.saveSession(session),b.saveSession({...session,id:'t'})])
  expect(saves.filter(s=>s.status==='fulfilled')).toHaveLength(1)
  const starts=await Promise.allSettled([a.start(work),b.start(work)])
  expect(starts.filter(s=>s.status==='fulfilled')).toHaveLength(1)
})
test('paused gaps accept manual time, active stretches reject it',async()=>{
  const db=open()
  await db.start(work)
  now=1
  await db.pause()
  now=5
  await db.saveSession(session)
  await db.resume()
  now=10
  await expect(db.saveSession({...session,endAt:iso(6)})).rejects.toThrow('Art')
  expect((await db.stop()).map(s=>[s.startAt,s.endAt])).toEqual([[iso(0),iso(1)],[iso(5),iso(10)]])
  expect(await db.listSessions()).toHaveLength(3)
})
test.each([true,false])('long timer retained until confirmed or trimmed %s',async confirm=>{
  const db=open()
  await db.start(work)
  now=13*3600000
  await expect(db.stop()).rejects.toBeInstanceOf(LongTimerError)
  expect(await db.active()).toBeDefined()
  expect(await db.listSessions()).toHaveLength(0)
  const [saved]=await db.stop(confirm?{confirmLong:true}:{trimAt:43200000})
  expect(saved.endAt).toBe(iso(confirm?now:43200000))
  expect(await db.active()).toBeUndefined()
})
test('deletion unlinks both history and running work',async()=>{
  const db=open()
  await db.saveTask(task)
  now=10
  await db.saveSession({...session,taskId:'a'})
  await db.start({...work,taskId:'a'})
  const undo=await db.deleteTask('a')
  expect((await db.listSessions())[0].taskId).toBeUndefined()
  expect((await db.active())?.taskId).toBeUndefined()
  expect(await db.listTasks()).toEqual([])
  await undo()
  expect((await db.listSessions())[0].taskId).toBe('a')
  expect((await db.active())?.taskId).toBe('a')
})
test('filtered reorder keeps hidden records in their slots',async()=>{
  const db=open()
  for(const [order,id] of ['a','b','c'].entries())await db.saveTask({...task,id,order})
  await db.reorder(['c','a'])
  expect((await db.listTasks()).map(t=>t.id)).toEqual(['c','b','a'])
})
test('completion date is stable on edit and cleared on reopening',async()=>{
  const db=open()
  const done={...task,status:'done' as const}
  await db.saveTask(done)
  now=5
  await db.saveTask(done)
  expect((await db.listTasks())[0].completedAt).toBe(iso(0))
  await db.saveTask(task)
  expect((await db.listTasks())[0].completedAt).toBeUndefined()
})

