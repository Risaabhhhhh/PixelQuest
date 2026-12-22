import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
 for(const width of [1280,360]){
 const page=await browser.newPage({timezoneId:'UTC',viewport:{width,height:900},deviceScaleFactor:.75})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 page.setDefaultTimeout(5000)
 await page.clock.install({time:new Date('2026-05-04T17:00:00Z')})
 await page.addInitScript(()=>{
  window.notices=[]
  window.Notification=class {
    static permission='default'
    static async requestPermission(){this.permission='granted';return 'granted'}
    constructor(title,options){window.notices.push(options.body)}
  }
 })
 const button=name=>page.getByRole('button',{name,exact:true})
 const field=name=>page.getByLabel(name,{exact:true})
 const day=n=>page.locator('[data-day="2026-05-0'+n+'"]')
 const fit=async()=>assert(await page.evaluate(()=>[...document.querySelectorAll('.viewport,dialog,.frame')].every(el=>el.scrollWidth<=el.clientWidth+1)))
 await page.goto(process.env.CALENDAR_URL||'http://127.0.0.1:3054/')
 await button('+ Add session').click()
 await field('Session name').fill('Sketches')
 await field('Start time').fill('2026-05-03T23:00')
 await field('End time').fill('2026-05-04T04:00')
 await button('Save session').click()
 await page.locator('dialog').waitFor({state:'hidden'})
 await page.getByRole('link',{name:'Calendar',exact:true}).click()
 await day(4).click()
 await page.getByText('Sessions · 4h worked').waitFor()
 assert.equal(await day(3).getAttribute('data-heat'),'1')
 assert.equal(await day(4).getAttribute('data-heat'),'3')
 await button('+ Add task').click()
 assert.equal(await field('Deadline').inputValue(),'2026-05-04')
 await field('Title').fill('Sketch review')
 await field('Time').fill('17:02')
 await button('Save task').click()
 await page.locator('.entry').waitFor()
 await fit()
 if(width>500)await page.locator('.entry').dragTo(day(5))
 else{
   await button('Move').click()
   await field('New deadline').fill('2026-05-05')
   await fit()
   await button('Save').click()
 }
 await page.getByText(/moved to May 5/).waitFor()
 await page.locator('.sand').getByText(/17:02/).waitFor()
 await day(5).locator('svg').waitFor()
 await page.locator('.viewport').evaluate(el=>el.scrollTop=el.scrollHeight)
 await page.screenshot({path:'month-'+width+'.png'})
 await button('Week').click()
 assert.equal(await page.locator('.week button').count(),7)
 await button('Next week').click()
 await page.locator('[data-day="2026-05-12"]').waitFor()
 await button('Previous week').click()
 await fit()
 await page.getByText('Calendar & reminder settings').click()
 await button('Sunday').click()
 await button('Enable browser notifications').click()
 await button('Disable browser notifications').waitFor()
 await page.getByText('Back to calendar').click()
 await button('Week').click()
 assert.equal(await page.locator('.week button').first().getAttribute('data-day'),'2026-05-03')
 await day(5).click()
 await page.locator('.viewport').evaluate(el=>el.scrollTop=el.scrollHeight)
 await page.screenshot({path:'week-'+width+'.png'})
 await page.clock.fastForward(125000)
 await page.locator('.reminder').getByText(/1 day reminder/).waitFor()
 await button('Dismiss').click()
 await page.clock.fastForward(23*3600000)
 await page.locator('.reminder').getByText(/1 hour reminder/).waitFor()
 assert.equal(await page.evaluate(()=>window.notices.length),2)
 assert.deepEqual(errors,[])
 console.log(width,'passed')
 await page.close()
 }
}finally{await browser.close()}

