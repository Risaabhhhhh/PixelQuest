'use client'
import {useEffect,useRef,useState} from 'react'
import {format} from 'date-fns'
import {Panel,Segments,Button,Icon} from '../pixel'
import {useWork,Banner} from './Workspace'
import {Notebook} from './Notebook'
import type {Subject,Entry} from '../../lib/db/study'
import {StateCard} from './StateCard'

function readPDF(file:File){
 return new Promise<string>((resolve,reject)=>{
   const reader=new FileReader()
   reader.onload=()=>{
     const raw=String(reader.result).split(',')[1]
     if(!raw?.startsWith('JVBERi0'))reject(Error(file.name+' is not a PDF.'))
     else resolve(raw)
   }
   reader.onerror=()=>reject(Error('Could not read '+file.name))
   reader.readAsDataURL(file)
 })
}
function PDF({id,title}:{id:string,title:string}){
 const {repo,setMessage}=useWork()
 const [url,setUrl]=useState('')
 useEffect(()=>{
   let stopped=false,link=''
   repo.study.pdf(id).then(blob=>{
     if(stopped)return
     link=URL.createObjectURL(blob);setUrl(link)
   }).catch(()=>setMessage('Unable to open this PDF.'))
   return ()=>{stopped=true;if(link)URL.revokeObjectURL(link)}
 },[id,repo,setMessage])
 return url?<div className="viewer">
 <div className="studyTools"><a href={url} target="_blank" rel="noopener noreferrer">Open in tab</a><a href={url} download={title}>Download</a></div>
 <iframe title={title} src={url}/></div>:<p>Opening PDF…</p>
}

function Desk({subject}:{subject:Subject}){
 const {repo,run,setMessage,timer,actions}=useWork()
 const [items,setItems]=useState<Entry[]>()
 const [tab,setTab]=useState('Notes')
 const [selected,select]=useState('')
 const [fileId,chooseFile]=useState('')
 const [search,setSearch]=useState('')
 const [chat,setChat]=useState('')
 const [loading,setLoading]=useState(false)
 const messages=useRef<HTMLDivElement>(null)
 useEffect(()=>{
   const sub=repo.study.watchEntries(subject.id,setItems,()=>setMessage('Could not load study materials.'))
   return ()=>sub.unsubscribe()
 },[subject.id,repo,setMessage])
 useEffect(()=>{
   const el=messages.current
   if(el)el.scrollTop=el.scrollHeight
 },[items?.length,tab])
 const notes=items?.filter(e=>e.kind==='note').reverse()??[]
 const files=items?.filter(e=>e.kind==='pdf')??[]
 const chats=items?.filter(e=>e.kind==='chat')??[]
 const note=notes.find(e=>e.id===selected)??notes[0]
 const pdf=files.find(e=>e.id===fileId)??files[0]
 const base=()=>({id:crypto.randomUUID(),subjectId:subject.id,created:Date.now()})
 function remove(id:string,kind:string){
   if(confirm('Delete this '+kind+' from '+subject.name+'?'))void run(()=>repo.study.removeEntry(id))
 }
 async function createNote(){
   const row=base()
   if(await run(()=>repo.study.addEntry({...row,kind:'note',title:'',body:'',strokes:[]}))){
     setSearch('');select(row.id);setTab('Notes')
   }
 }
 async function upload(list:File[]){
   setLoading(true)
   await run(async()=>{
     for(const file of list){
       const row=base()
       const content=await readPDF(file)
       await repo.study.addEntry({...row,kind:'pdf',size:file.size,title:file.name},content)
       chooseFile(row.id)
     }
   })
   setLoading(false)
 }
 return <section className="frame desk">
 <h2><Icon name="leaf"/>{subject.name}</h2>
 <div className="studyTools">
 <Segments label="Study tools" options={['Notes','PDFs','Chat']} value={tab} onChange={setTab}/>
 {!timer?<button onClick={()=>run(()=>actions.start({name:subject.name,color:'#7cc4a4'}))}>Start focus</button>:
 <a href="/focus">View timer</a>}
 </div>
 {!items?<p>Opening subject…</p>:tab==='Notes'?<>
 <div className="noteBar"><input className="field" type="search" aria-label="Search notes" placeholder="Search notes…" value={search} onChange={e=>setSearch(e.target.value)}/>
 <Button onClick={createNote}>+ New note</Button></div>
 {notes.length===0?<StateCard text="Start a note to write, dictate or sketch."/>:<>
 <div className="noteTabs">{notes.filter(n=>(n.title+' '+n.body).toLowerCase().includes(search.toLowerCase())).map(n=>
 <button key={n.id} aria-pressed={note?.id===n.id} onClick={()=>select(n.id)}>{n.title||n.body.slice(0,24)||'Untitled'}</button>)}</div>
 {note&&<Notebook key={note.id} note={note} remove={()=>remove(note.id,'note and sketch')}/>}</>}
 </>:tab==='PDFs'?<>
 <label className="block mt-4">Add PDFs<input className="field" type="file" disabled={loading} accept="application/pdf,.pdf" multiple onChange={e=>{
 const list=Array.from(e.target.files??[]);e.target.value='';void upload(list)
 }}/></label>
 <p>{loading?'Saving files…':'Stored in this browser and included in your JSON backup.'}</p>
 {files.map(f=><div key={f.id} className="pdfRow"><button aria-pressed={f.id===pdf?.id} onClick={()=>chooseFile(f.id)}>{f.title} · {Math.ceil(f.size/1024)} KB</button>
 <button aria-label={'Remove '+f.title} onClick={()=>remove(f.id,'PDF')}>×</button></div>)}
 {pdf&&<PDF key={pdf.id} id={pdf.id} title={pdf.title}/>}
 </>:<>
 <p className="my-4">A private chat with yourself for questions and quick thoughts. No AI or other participants.</p>
 <div className="messages" ref={messages} role="log" aria-label="Study chat">
 {!chats.length&&<p>What would you like to remember?</p>}
 {chats.map(c=><div key={c.id}><p>{c.body}</p><div className="studyTools">
 <time>{format(c.created,'MMM d · HH:mm')}</time>
 <button onClick={()=>run(async()=>{
 const row=base()
 await repo.study.addEntry({...row,kind:'note',title:c.body.slice(0,36),body:c.body,strokes:[]})
 select(row.id);setSearch('');setTab('Notes')
 })}>Save as note</button><button aria-label="Delete message" onClick={()=>remove(c.id,'message')}>×</button></div></div>)}</div>
 <form className="noteBar" onSubmit={async e=>{
 e.preventDefault()
 if(chat.trim()&&await run(()=>repo.study.addEntry({...base(),kind:'chat',body:chat})))setChat('')
 }}><input className="field" aria-label="Message" placeholder="Write a message…" value={chat} onChange={e=>setChat(e.target.value)}/><Button type="submit" disabled={!chat.trim()}>Send</Button></form>
 </>}
 </section>
}

export default function Subjects(){
 const {data,repo,run,setMessage}=useWork()
 const [subjects,setSubjects]=useState<Subject[]>()
 const [id,setId]=useState('')
 const [name,setName]=useState('')
 useEffect(()=>{
   const sub=repo.study.watchSubjects(setSubjects,()=>setMessage('Could not load subjects.'))
   return ()=>sub.unsubscribe()
 },[repo,setMessage])
 const active=subjects?.find(s=>s.id===id)??subjects?.[0]
 return <main className="work subjects" data-theme={data?.theme==='night'?'Evening':'Day'}><Banner/>
 <div className="wrap studyGrid">
 <Panel title="Subjects" icon="list">
 <form onSubmit={async e=>{
 e.preventDefault()
 const key=crypto.randomUUID()
 if(name.trim()&&await run(()=>repo.study.saveSubject({id:key,name,created:Date.now()}))){setName('');setId(key)}
 }}>
 <input aria-label="Subject name" className="field" required placeholder="e.g. Python" value={name} onChange={e=>setName(e.target.value)}/>
 <Button type="submit" disabled={!name.trim()}>+ Add subject</Button></form>
 <div className="subjectList">{subjects?.map(s=><button key={s.id} aria-pressed={active?.id===s.id} onClick={()=>setId(s.id)}>{s.name}</button>)}</div>
 {active&&<div className="studyTools">
 <button onClick={()=>{
 const next=prompt('Rename subject',active.name)?.trim()
 if(next)void run(()=>repo.study.saveSubject({...active,name:next}))
 }}>Rename</button>
 <button onClick={()=>{if(confirm('Delete '+active.name+' and all its notes, sketches, PDFs and messages? This cannot be undone.'))void run(()=>repo.study.removeSubject(active.id))}}>Delete</button></div>}
 </Panel>
 {active?<Desk key={active.id} subject={active}/>:<StateCard text={subjects?'Add a subject to start your notebook, PDF library and study chat.':'Loading subjects…'}/>}
 </div></main>
}

