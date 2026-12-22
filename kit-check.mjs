import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
 for(const width of [360,768,1440]){
 const page=await browser.newPage({viewport:{width,height:900},deviceScaleFactor:0.6})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.goto('http://127.0.0.1:3054/kit',{waitUntil:'networkidle'})
 await page.screenshot({path:'kit-'+width+'.png',fullPage:true})
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 const button=name=>page.getByRole('button',{name,exact:true})
 await button('Evening').press('Enter')
 assert.equal(await page.locator('main').getAttribute('data-theme'),'Evening')
 await button('Mint').click()
 await page.getByText('Mint',{exact:true}).waitFor()
 await button('10 min').click()
 await button('Start').click()
 await page.getByText('09:59').waitFor({timeout:4000})
 await button('Pause').click()
 await button('Reset').click()
 assert.equal(await page.getByRole('timer').innerText(),'10:00')
 assert.deepEqual(errors,[]); console.log(width,"passed")
 await page.close()
 }
} finally {await browser.close()}

