import { expect, test } from 'vitest'
import { groupDays, elapsedMs, iso, validateSession, deadline, deadlineState } from '.'
import type { Session } from '../models'

const hour=3600000
const day=+new Date(2026,0,12)
function row(start:number,end:number,color='#123456'):Session {
  return {id:String(start),name:'Reading',color,source:'manual',
    startAt:iso(day+start*hour),endAt:iso(day+end*hour)}
}

test('three coloured four-hour sessions stay distinct',()=>{
  const result=groupDays([row(0,4),row(4,8,'#ff9999'),row(8,12,'#9999ff')]).get('2026-01-12')
  expect(result?.totalMs).toBe(12*hour)
  expect(new Set(result?.sessions.map(s=>s.color)).size).toBe(3)
})
test('local midnight splits exactly without an empty trailing day',()=>{
  const days=groupDays([row(23,25)])
  expect([...days.keys()]).toEqual(['2026-01-12','2026-01-13'])
  expect([...days.values()].map(d=>d.totalMs)).toEqual([hour,hour])
  expect(groupDays([row(23,24)]).size).toBe(1)
})
test.each([[2,1],[1,1],[1,27]])('reject invalid range %i to %i',(a,b)=>{
  expect(()=>validateSession(row(a,b),[],day+24*hour)).toThrow()
})
test('touching intervals and self edits are valid, enclosing overlaps are named',()=>{
  const check=(s:Session)=>validateSession(s,[row(1,3)],day+24*hour)
  check(row(0,1)); check(row(3,4)); check(row(1,4))
  expect(()=>check(row(0,4))).toThrow('Reading')
})
test('sleep and an open pause use timestamps',()=>{
  const timer={startedAt:iso(0),name:'Read',color:'#112233',pauses:[{from:iso(hour),to:iso(2*hour)}]}
  expect(elapsedMs(timer,5*hour)).toBe(4*hour)
  expect(elapsedMs({...timer,pausedAt:iso(3*hour)},10*hour)).toBe(2*hour)
})
test('local end of day and deadline states',()=>{
  expect(deadline(new Date(day))).toBe(iso(day+24*hour-1))
  expect(deadlineState(iso(day),day-24*hour-1)).toBe('on-track')
  expect(deadlineState(iso(day),day-24*hour)).toBe('soon')
  expect(deadlineState(iso(day),day+1)).toBe('overdue')
})

