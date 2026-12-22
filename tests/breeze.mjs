import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try {
 for(const width of [1280,360]){
 const p=await browser.newPage({viewport:{width,height:850},timezoneId:'Asia/Kolkata'})
 p.setDefaultTimeout(5000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.clock.install({time:new Date('2026-05-05T05:59:30+05:30')})
 await p.goto((process.env.PIXEL_URL||'http://127.0.0.1:3054')+'/focus')
 const check=async name=>p.locator('main[data-theme="'+name+'"]').waitFor()
 await check('Evening')
 await p.clock.fastForward(31000)
 await check('Day')
 const motion=async()=>p.locator('.scene').evaluate(el=>el.getAnimations({subtree:true}).map(a=>a.animationName))
 for(const name of ['pineSway','billow','crosswind','skyDrift'])assert((await motion()).includes(name))
 const snap=async name=>p.locator('header').screenshot({path:'breeze-'+name+'-'+width+'.png'})
 await snap('day')
 await p.getByRole('link',{name:'Tasks',exact:true}).click()
 await p.locator('.board').waitFor()
 await check('Day')
 await p.clock.fastForward(12*3600000)
 await check('Evening')
 assert((await motion()).includes('glimmer'))
 await snap('night')
 await p.emulateMedia({reducedMotion:'reduce'})
 assert.deepEqual(await motion(),[])
 assert.deepEqual(errors,[])
 console.log(width,'passed')
 await p.close()
 }
}finally{await browser.close()}
