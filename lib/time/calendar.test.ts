import {test,expect} from 'vitest'
import {moveToDay,reminderWindow} from './calendar'
import type {Task} from '../models'
import {iso} from '.'

const hour=3600000
const task:Task={id:'one',title:'Learn',color:'#bbaabb',order:0,priority:'medium',subtasks:[],
  createdAt:iso(0),dueAt:iso(48*hour),status:'todo'}
test('reminders fire once per crossing, with the latest threshold after sleep',()=>{
  expect(reminderWindow(task,23*hour,24*hour)).toBe(24)
  expect(reminderWindow(task,24*hour,25*hour)).toBeUndefined()
  expect(reminderWindow(task,23*hour,47*hour)).toBe(1)
  expect(reminderWindow(task,46*hour,48*hour)).toBeUndefined()
  expect(reminderWindow({...task,status:'done'},23*hour,24*hour)).toBeUndefined()
  expect(reminderWindow({...task,createdAt:iso(25*hour)},23*hour,26*hour)).toBeUndefined()
})
test('date changes preserve explicit times and local end of day',()=>{
 for(const ms of [new Date(2026,0,1,23,59,59,999),new Date(2026,0,1,8,15)]){
  const moved=new Date(moveToDay(ms.toISOString(),new Date(2026,6,14)))
  expect(moved.getDate()).toBe(14)
  expect(moved.getMonth()).toBe(6)
  expect(moved.toTimeString().slice(0,8)).toBe(ms.toTimeString().slice(0,8))
  expect(moved.getMilliseconds()).toBe(ms.getMilliseconds())
 }
})

