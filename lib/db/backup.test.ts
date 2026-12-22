import 'fake-indexeddb/auto'
import {test,expect} from 'vitest'
import {createRepository} from '.'
import {demoBackup,emptyBackup,parseBackup} from './backup'
import {taskPlan} from '../time/plan'
import {hour} from '../time/stats'
import {iso} from '../time'

test('10-day target sums both kinds of session and only includes live focus once',()=>{
 const now=Date.now()
 const task={...demoBackup(now).tasks[0],createdAt:iso(now),dueAt:iso(now+240*hour),estimateMin:7200}
 expect(taskPlan(task,[],now)).toMatchObject({left:120*hour,windowMs:240*hour,pace:12*hour})
 const sessions=demoBackup(now).sessions.slice(0,2).map(s=>({...s,taskId:task.id}))
 expect(taskPlan(task,sessions,now+24*hour,hour)).toMatchObject({logged:5*hour,left:114*hour,remaining:216*hour})
})
test('backup restores linked sessions, settings, reminders, decorations and a paused timer',async()=>{
 let now=Date.now()
 const repo=createRepository(crypto.randomUUID(),()=>now)
 const sample=demoBackup(now)
 await repo.replace(sample)
 await repo.saveSettings({...sample.settings,music:true,sound:true,theme:'night'})
 await repo.decorate('lamp')
 await repo.start({name:'Timer',taskId:'0',color:'#bb2244'})
 now+=1000
 await repo.pause()
 await repo.claimReminder('0',sample.tasks[0].dueAt!,24)
 const original=JSON.parse(JSON.stringify(await repo.backup()))
 await repo.replace(emptyBackup())
 expect(await repo.listTasks()).toHaveLength(0)
 await repo.replace(original)
 expect(JSON.parse(JSON.stringify(await repo.backup()))).toEqual(original)
 await expect(repo.replace({...original,tasks:[]})).rejects.toThrow()
 expect(await repo.listTasks()).toHaveLength(3)
 repo.close()
})
test('invalid imports do not allow unknown versions, duplicates, overlaps, future dates or malformed timers',()=>{
 const now=Date.now()
 const data=demoBackup(now)
 const row=data.sessions[0]
 for(const patch of [{version:42},{sessions:[row,row]},{sessions:[row,{...row,id:'other'}]},
 {sessions:[{...row,endAt:iso(now+1)}]},{timer:{startedAt:iso(now+1)}},{purchases:[{id:'rug',equipped:true,cost:-2}]}]){
  expect(()=>parseBackup({...data,...patch},now)).toThrow()
 }
})

