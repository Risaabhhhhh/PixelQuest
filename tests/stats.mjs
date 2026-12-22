import { chromium } from 'playwright-core'
import { build } from 'esbuild'
import assert from 'node:assert/strict'
const seed=await build({stdin:{resolveDir:process.cwd(),contents:`
 import {createRepository} from './lib/db'
 window.populate=async()=>{
 const repo=createRepository()
 const at=(day,h)=>new Date(Date.UTC(2026,4,6-day,h)).toISOString()
 const names=['Field notes','Colour studies','Illustration']
 const colors=['#7cc4a4','#f2a877','#a79adb']
 for(let j=0;j<3;j++)await repo.saveTask({id:String(j),title:names[j],color:colors[j],priority:'medium',status:'done',
 order:j,createdAt:at(12,0),dueAt:j===0?at(1,1):at(-1,0),subtasks:[]})
 for(let d=0;d<125;d++){
 const total=d<7?[7,4,9,6,3,8,5][d]:d%9
 let start=7
 for(let j=0;j<3;j++){
 const n=Math.floor((total+j)/3)
 if(n)await repo.saveSession({id:d+'-'+j,taskId:String(j),name:names[j],color:colors[j],source:'manual',startAt:at(d,start),endAt:at(d,start+n)})
 start+=n
 }
 }
 repo.close()
 }
`},bundle:true,write:false})
const browser=await chromium.launch({channel:'chrome'})
try{
 for(const width of [1280,360]){
 const p=await browser.newPage({timezoneId:'UTC',viewport:{width,height:900},deviceScaleFactor:.75})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 p.setDefaultTimeout(6000)
 await p.clock.install({time:new Date('2026-05-06T20:00:00Z')})
 await p.goto(process.env.STATS_URL||'http://127.0.0.1:3054/stats')
 const btn=name=>p.getByRole('button',{name,exact:true})
 const fit=async()=>assert(await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('.viewport,.frame,.dock')].every(e=>e.scrollWidth<=e.clientWidth+1)&&document.querySelector('.dock').getBoundingClientRect().left>=0))
 await p.getByText('No time logged',{exact:false}).waitFor()
 await p.addScriptTag({content:seed.outputFiles[0].text})
 await p.evaluate(()=>window.populate())
 await p.locator('dd').getByText('42h',{exact:true}).waitFor()
 assert.deepEqual(await p.locator('dd').allTextContents(),['42h','6h','9h','3','67%'])
 await p.locator('.statGrid').evaluate(el=>el.scrollIntoView())
 await fit()
 await p.screenshot({path:'stats-'+width+'.png'})
 await btn('Trend').click()
 assert.equal(await p.locator('.plot title').count(),0)
 await btn('Bars').click()
 assert.equal(await p.locator('.plot title').count(),21)
 await btn('Tasks').click()
 assert.equal(await p.locator('.breakRow').count(),3)
 for(const range of [30,90]){
 await btn(range+' days').click()
 assert.equal(await p.locator('.daily input').getAttribute('max'),String(range-1))
 await fit()
 }
 await p.getByLabel('Inspect day').press('Home')
 await p.getByLabel('Inspect date').press('End')
 await p.locator('.heatWrap').evaluate(el=>el.scrollIntoView())
 await p.screenshot({path:'history-'+width+'.png'})
 await btn('Edit daily goal').click()
 await p.getByLabel('Daily goal (minutes)').fill('360')
 await btn('Save').click()
 await p.reload()
 await p.getByText('Goal · 6h').waitFor()
 assert.deepEqual(errors,[])
 console.log(width,'passed')
 await p.close()
 }
}finally{await browser.close()}

