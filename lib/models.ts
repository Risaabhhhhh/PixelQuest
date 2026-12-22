import { z } from 'zod'

const text = z.string().trim().min(1)
const color = z.string().regex(/^#[0-9a-f]{6}$/i)
export const instant = z.iso.datetime({offset:true}).transform(s => new Date(s).toISOString())
const minutes = z.number().int().positive()

export const taskSchema = z.object({
  id:text, title:text, notes:z.string().optional(), color,
  priority:z.enum(['low','medium','high']),
  status:z.enum(['todo','doing','done']),
  dueAt:instant.optional(), estimateMin:minutes.optional(),
  subtasks:z.array(z.object({id:text,title:text,done:z.boolean()})),
  order:z.number(), createdAt:instant, completedAt:instant.optional()
})
const work = z.object({name:text,color,taskId:text.optional()})
export const sessionSchema = work.extend({
  id:text,startAt:instant,endAt:instant,source:z.enum(['timer','manual'])
})
export const timerInput = work.extend({
  targetMin:minutes.optional(),goalNote:z.string().optional()
})
export const timerSchema = timerInput.extend({
  startedAt:instant,pausedAt:instant.optional(),
  pauses:z.array(z.object({from:instant,to:instant}))
})
export const settingsSchema = z.object({
  autoTheme:z.boolean().optional(),previewUntil:z.number().optional(),
  theme:z.enum(['night','day']),sound:z.boolean(),music:z.boolean().optional(),notifications:z.boolean().optional(),
  dailyGoalMin:minutes.max(1440),weekStartsOn:z.union([z.literal(0),z.literal(1)])
})
export type Task = z.infer<typeof taskSchema>
export type Session = z.infer<typeof sessionSchema>
export type ActiveTimer = z.infer<typeof timerSchema>
export type Settings = z.infer<typeof settingsSchema>
export const defaults:Settings = {theme:'day',sound:false,dailyGoalMin:480,weekStartsOn:1}

