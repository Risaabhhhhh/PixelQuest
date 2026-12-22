import {useState,useEffect,useRef} from 'react'
import {format} from 'date-fns'
import {createRepository} from '../../lib/db'
import {demoBackup,emptyBackup,parseBackup,type Backup} from '../../lib/db/backup'
import {useWork} from './Workspace'
import {Panel,Button} from '../pixel'

type Action={kind:'Reset'|'Import',backup:Backup}

export function DataControls(){
 const {repo,run,demo,timer}=useWork()
 const [pending,setPending]=useState<Action>()
 const [busy,setBusy]=useState(false)
 const [status,setStatus]=useState('')
 const dialog=useRef<HTMLDialogElement>(null)
 useEffect(()=>{if(pending)dialog.current?.showModal()},[pending])
 async function exportData(){
   const snapshot=await repo.backup()
   const url=URL.createObjectURL(new Blob([JSON.stringify(snapshot,null,2)],{type:'application/json'}))
   const anchor=document.createElement('a')
   anchor.download='pixelquest-'+(demo?'demo-':'')+format(Date.now(),'yyyy-MM-dd-HHmmss')+'.json'
   anchor.href=url
   anchor.click()
   setTimeout(()=>URL.revokeObjectURL(url),15000)
 }
 async function switchDemo(){
   if(demo){
     await repo.replace(emptyBackup())
     sessionStorage.removeItem('pixel-demo')
   }else{
     const sample=createRepository('PixelQuest-Demo')
     try{await sample.replace(demoBackup(Date.now()))}finally{sample.close()}
     sessionStorage.setItem('pixel-demo','yes')
   }
   location.assign('/')
 }
 return <>
 <Panel title="Backup & restore" icon="list">
 <p>Records are saved in this browser. Download a JSON backup before changing devices or clearing site data.</p>
 <div className="settingsActions">
 <Button onClick={()=>run(exportData)}>Export JSON</Button>
 <label>Import JSON<input className="field" type="file" accept=".json,application/json" onChange={async e=>{
   const file=e.target.files?.[0]
   e.target.value=''
   if(!file)return
   setStatus('')
   await run(async()=>{
     const text=await file.text()
     let raw:unknown
     try{raw=JSON.parse(text)}catch{throw Error('Could not read JSON. Your data is unchanged.')}
     setPending({kind:'Import',backup:parseBackup(raw)})
   })
 }}/></label>
 <button onClick={()=>setPending({kind:'Reset',backup:emptyBackup()})}>Reset {demo?'demo':'local'} data</button>
 </div>
 {status&&<p role="status">{status}</p>}
 <dialog ref={dialog} aria-labelledby="confirm-title" onCancel={()=>setPending(undefined)}>
 <h2 id="confirm-title">{pending?.kind} {demo?'demo':'local'} data?</h2>
 {pending?.kind==='Import'&&<p>Backup contains {pending.backup.tasks.length} tasks and {pending.backup.sessions.length} sessions.</p>}
 <p className="my-4">This replaces all current subjects, notes, PDFs, chat, tasks, sessions, settings, timers and purchases in {demo?'the demo':'your workspace'}. This cannot be undone.</p>
 <div className="flex flex-wrap gap-3">
 <button autoFocus disabled={busy} onClick={()=>{dialog.current?.close();setPending(undefined)}}>Cancel</button>
 <Button disabled={busy} onClick={async()=>{
   if(!pending)return
   setBusy(true)
   dialog.current?.close()
   const ok=await run(()=>repo.replace(pending.backup))
   setStatus(ok?pending.kind+' complete.':'No changes made.')
   setBusy(false);setPending(undefined)
 }}>Confirm {pending?.kind.toLowerCase()}</Button>
 </div></dialog>
 </Panel>
 <Panel title="Demo workspace" icon="leaf">
 <p>{demo?'You are using sample data. Leaving the demo removes its records and returns you to your own workspace.':'Explore sample tasks and 45 days of activity in a separate database. Your own records stay in place.'}</p>
 {timer&&<p className="my-3">Stop your timer before switching workspaces.</p>}
 <button className="primary mt-4" disabled={!!timer||busy} onClick={async()=>{setBusy(true);await run(switchDemo);setBusy(false)}}>{demo?'Remove demo & return':'Load demo data'}</button>
 </Panel></>
}

