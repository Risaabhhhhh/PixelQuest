import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
 for(const width of [360,1280]){
 const p=await browser.newPage({viewport:{width,height:900},deviceScaleFactor:.75})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 p.setDefaultTimeout(5500)
 await p.addInitScript(()=>{
   window.SpeechRecognition=class{
    start(){queueMicrotask(()=>this.onresult({resultIndex:0,results:[{isFinal:true,0:{transcript:'Test transcript'}}]}))}
    stop(){this.onend()}
    abort(){}
   }
 })
 const b=name=>p.getByRole('button',{name,exact:true})
 const field=name=>p.getByLabel(name,{exact:true})
 const fit=async()=>assert(await p.evaluate(()=>[...document.querySelectorAll('.viewport,.frame,.dock')].every(el=>el.scrollWidth<=el.clientWidth+1)))
 await p.goto((process.env.PIXEL_URL||'http://127.0.0.1:3054')+'/subjects')
 await field('Subject name').fill('Python')
 await b('+ Add subject').click()
 await b('+ New note').click()
 await field('Note title').fill('List comprehensions')
 await field('Note text').fill('squares = [i*i for i in range(8)]')
 await b('Dictate').click()
 await b('Stop dictation').click()
 await p.locator('.sketch svg').scrollIntoViewIfNeeded()
 const box=await p.locator('.sketch svg').boundingBox()
 await p.mouse.move(box.x+15,box.y+20)
 await p.mouse.down()
 await p.mouse.move(box.x+80,box.y+70,{steps:10})
 await p.mouse.move(box.x+155,box.y+10,{steps:10})
 await p.mouse.up()
 await b('Undo').click()
 await b('Redo').click()
 await p.getByText('Saved locally').waitFor()
 await p.reload()
 await p.locator('.sketch polyline').waitFor()
 assert.match(await field('Note text').inputValue(),/Test transcript/)
 await fit()
 await p.locator('.desk').evaluate(el=>el.scrollIntoView())
 await p.screenshot({path:'subjects-'+width+'.png'})
 await b('Chat').click()
 await field('Message').fill('Review iterators')
 await b('Send').click()
 await b('Save as note').click()
 await b('Review iterators').waitFor()
 await b('PDFs').click()
 await p.locator('input[type=file]').setInputFiles({name:'lesson.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Count 1 /Kids [3 0 R] >>\nendobj\n3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF')})
 await p.locator('iframe').waitFor()
 await fit()
 await field('Subject name').fill('Math')
 await b('+ Add subject').click()
 await p.getByRole('heading',{name:'Math'}).waitFor()
 assert.equal(await p.locator('.notebook').count(),0)
 await b('Python').click()
 await b('PDFs').click()
 await p.locator('iframe').waitFor()
 await b('Start focus').click()
 await p.locator('.chip').waitFor()
 assert.match(await p.locator('.chip').innerText(),/Python/)
 assert.deepEqual(errors,[])
 console.log(width,'passed')
 await p.close()
 }
}finally{await browser.close()}




