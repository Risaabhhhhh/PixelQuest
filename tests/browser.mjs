import { chromium } from 'playwright-core'
import { build } from 'esbuild'
import assert from 'node:assert/strict'

const bundle = await build({
  stdin:{contents:`
    import {createRepository} from './lib/db'
    import {createTimerStore} from './store/timer'
    import {elapsedMs,groupDays} from './lib/time'
    const repo = createRepository('PixelQuest-browser-test')
    const state = createTimerStore(repo)
    state.connect()
    Object.assign(window,{repo,state,elapsedMs,groupDays})
  `,resolveDir:process.cwd()},
  bundle:true,write:false
})
const browser = await chromium.launch({channel:'chrome'})
try {
  const context = await browser.newContext({timezoneId:'America/New_York'})
  await context.route('**/*',route=>route.fulfill({contentType:'text/html',body:'<!doctype html>'}))
  await context.addInitScript({content:bundle.outputFiles[0].text})
  const page = await context.newPage()
  const errors = []
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(5000)
  await page.goto('https://pixelquest.test/')
  await page.evaluate(async()=>{
    await repo.saveSettings({...await repo.getSettings(),theme:'night'})
    await state.start({name:'Read',color:'#aabbcc'})
  })
  await page.waitForFunction(()=>state.store.getState().timer)
  const start = await page.evaluate(()=>state.store.getState().timer.startedAt)
  await page.reload()
  await page.waitForFunction(()=>state.store.getState().timer)
  assert.equal(await page.evaluate(()=>state.store.getState().timer.startedAt),start)
  assert.equal(await page.evaluate(async()=>(await repo.getSettings()).theme),'night')
  const other = await context.newPage()
  await other.goto(page.url())
  await other.evaluate(()=>state.pause())
  await page.waitForFunction(()=>state.store.getState().timer?.pausedAt)
  await page.reload()
  await page.waitForFunction(()=>state.store.getState().timer?.pausedAt)
  assert(await page.evaluate(async()=>{
    const t = await repo.active()
    return elapsedMs(t,Date.now()+3600000)===Date.parse(t.pausedAt)-Date.parse(t.startedAt)
  }))
  await page.evaluate(()=>state.resume())
  await page.waitForFunction(()=>state.store.getState().timer?.pauses.length===1)
  await page.evaluate(()=>state.stop())
  await page.reload()
  assert.equal(await page.evaluate(async()=> (await repo.listSessions()).length),2)
  assert.equal(await page.evaluate(()=>repo.active()),undefined)
  for (const [month,date,hours] of [[2,8,23],[10,1,25]]) {
    assert.deepEqual(await page.evaluate(([m,d])=>{
      const days=groupDays([{startAt:new Date(2026,m,d-1,23).toISOString(),
        endAt:new Date(2026,m,d+1,1).toISOString()}])
      return Array.from(days.values(),day=>day.totalMs/3600000)
    },[month,date]),[1,hours,1])
  }
  assert.deepEqual(errors,[])
  console.log('Chrome passed: persistence, multi-tab pause, session split, DST')
} finally {await browser.close()}

