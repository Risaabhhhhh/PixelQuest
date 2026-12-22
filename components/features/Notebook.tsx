import {useEffect,useRef,useState} from 'react'
import type {PointerEvent} from 'react'
import {useWork} from './Workspace'
import type {Note,Stroke} from '../../lib/db/study'

type Recognition={
 continuous:boolean,lang:string,stop:()=>void,abort:()=>void,start:()=>void,
 onresult:(event:{resultIndex:number,results:ArrayLike<{isFinal:boolean,0:{transcript:string}}>})=>void,
 onerror:(event:{error:string})=>void,onend:()=>void
}
type Voice=new()=>Recognition
function Dictate({append}:{append:(s:string)=>void}){
 const [listening,setListening]=useState(false)
 const [error,setError]=useState('')
 const active=useRef<Recognition|null>(null)
 useEffect(()=>()=>{const mic=active.current;active.current=null;mic?.abort()},[])
 const speech=window as Window & {SpeechRecognition?:Voice,webkitSpeechRecognition?:Voice}
 const API=speech.SpeechRecognition??speech.webkitSpeechRecognition
 if(!API)return <p>Voice dictation is unavailable in this browser. You can use your keyboard’s microphone.</p>
 function toggle(){
   if(active.current){active.current.stop();return}
   if(!API)return
   setError('')
   const mic=new API()
   mic.continuous=true
   mic.lang=navigator.language
   mic.onresult=e=>{
    if(active.current!==mic)return
    for(let i=e.resultIndex;i<e.results.length;i++)if(e.results[i].isFinal)append(e.results[i][0].transcript)
   }
   mic.onerror=e=>setError('Dictation stopped ('+e.error+'). Check microphone permission and connection.')
   mic.onend=()=>{active.current=null;setListening(false)}
   try{active.current=mic;mic.start();setListening(true)}catch{active.current=null;setError('Could not start voice dictation.')}
 }
 return <><button onClick={toggle} aria-pressed={listening}>{listening?'Stop dictation':'Dictate'}</button>
 <p>Live speech adds text to this note. Your browser may send audio to its speech service.</p>
 {error&&<p role="alert">{error}</p>}</>
}

function Sketch({strokes,save}:{strokes:Stroke[],save:(s:Stroke[])=>void}){
 const [ink,setInk]=useState('#4a2f2a')
 const [draft,setDraft]=useState<Stroke>()
 const pointer=useRef<number|null>(null)
 const pending=useRef<Stroke|null>(null)
 const [redo,setRedo]=useState<Stroke[]>([])
 function point(e:PointerEvent<SVGSVGElement>):[number,number]{
   const box=e.currentTarget.getBoundingClientRect()
   return [Math.round((e.clientX-box.left)*800/box.width),Math.round((e.clientY-box.top)*440/box.height)]
 }
 function finish(e:PointerEvent<SVGSVGElement>){
   if(pointer.current!==e.pointerId||!pending.current)return
   save([...strokes,pending.current])
   pointer.current=null;pending.current=null;setDraft(undefined);setRedo([])
 }
 return <div className="sketch">
 <div className="studyTools">
 {Object.entries({Ink:'#4a2f2a',Red:'#bf3428',Blue:'#205694',Green:'#23734f'}).map(([name,c])=>
 <button className="ink" key={name} style={{background:c}} aria-label={name+' pen'} aria-pressed={ink===c} onClick={()=>setInk(c)}>{ink===c?'✓':''}</button>)}
 <button disabled={!strokes.length} onClick={()=>{setRedo([...redo,strokes[strokes.length-1]]);save(strokes.slice(0,-1))}}>Undo</button>
 <button disabled={!redo.length} onClick={()=>{save([...strokes,redo[redo.length-1]]);setRedo(redo.slice(0,-1))}}>Redo</button>
 <button disabled={!strokes.length} onClick={()=>{if(confirm('Clear this sketch?')){setRedo(strokes.slice().reverse());save([])}}}>Clear</button>
 </div>
 <svg viewBox="0 0 800 440" aria-label="Sketch pad" role="img"
 onPointerDown={e=>{
 if(pointer.current!==null||e.button!==0)return
 pointer.current=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId)
 pending.current={ink,points:[point(e)]};setDraft(pending.current)
 }} onPointerMove={e=>{
 if(pointer.current!==e.pointerId||!pending.current)return
 pending.current.points.push(point(e));setDraft({...pending.current})
 }} onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish}>
 {(draft?[...strokes,draft]:strokes).map((s,i)=>s.points.length===1?
 <circle key={i} cx={s.points[0][0]} cy={s.points[0][1]} r="2" fill={s.ink}/>:
 <polyline key={i} fill="none" stroke={s.ink} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" points={s.points.join(' ')}/>)}
 </svg></div>
}

export function Notebook({note,remove}:{note:Note,remove:()=>void}){
 const {repo}=useWork()
 const [draft,setDraft]=useState(note)
 const current=useRef(note)
 const [status,setStatus]=useState('Saved locally')
 const revision=useRef(0)
 function update(patch:Partial<Pick<Note,'title'|'body'|'strokes'>>){
   const next={...current.current,...patch}
   current.current=next;setDraft(next)
   const id=++revision.current
   setStatus('Saving…')
   const {body,title,strokes}=next
   void repo.study.editNote(note.id,{body,title,strokes}).then(()=>{
     if(id===revision.current)setStatus('Saved locally')
   }).catch(()=>setStatus('Save failed. Copy your work before leaving.'))
 }
 return <div className="notebook">
 <input className="field" aria-label="Note title" placeholder="Note title" value={draft.title} onChange={e=>update({title:e.target.value})}/>
 <textarea className="field paper" aria-label="Note text" placeholder="Write notes, paste code or dictate…" value={draft.body} onChange={e=>update({body:e.target.value})}/>
 <div className="studyTools"><span role="status">{status}</span><button onClick={remove}>Delete note</button></div>
 <div className="voice"><Dictate append={text=>update({body:current.current.body+(current.current.body?' ':'')+text.trim()})}/></div>
 <h3>Sketch pad</h3>
 <Sketch strokes={draft.strokes} save={strokes=>update({strokes})}/>
 </div>
}

