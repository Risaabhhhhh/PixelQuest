'use client'
import {createContext,useContext,useEffect,useMemo,useRef,useState,type ReactNode} from 'react'
import {startOfDay} from 'date-fns'
import {progress,type Purchase} from '../../lib/xp'
import {Student} from './Student'
import {usePathname,useRouter} from 'next/navigation'
import Link from 'next/link'
import {useStore} from 'zustand'
import {format} from 'date-fns'
import {createRepository,LongTimerError} from '../../lib/db'
import type {Task,Session,Settings} from '../../lib/models'
import {elapsedMs,targetEnd,roomTheme} from '../../lib/time'
import {createTimerStore} from '../../store/timer'
import {Landscape} from '../pixel/Landscape'
import Reminders from './Reminders'
import {Audio} from './Audio'
import {StateCard} from './StateCard'

export function clockText(ms:number){
 const s=Math.floor(Math.max(ms,0)/1000)
 return [...(s>=3600?[Math.floor(s/3600)]:[]),Math.floor(s/60)%60,s%60].map(n=>String(n).padStart(2,'0')).join(':')
}
function services(){
 const demo=typeof window!=='undefined'&&sessionStorage.getItem('pixel-demo')==='yes'
 const repo=createRepository(demo?'PixelQuest-Demo':'PixelQuest')
 return {repo,actions:createTimerStore(repo),demo}
}
type Data={tasks:Task[],sessions:Session[],theme:Settings['theme'],settings:Settings,purchases:Purchase[]}
function useRuntime(){
 const [{repo,actions,demo}]=useState(services)
 const {timer,ready,error}=useStore(actions.store)
 const [now,setNow]=useState(0)
 const [records,setData]=useState<Data>()
 const theme=records&&roomTheme(records.settings,now)
 const data=useMemo(()=>records&&theme?{...records,theme}:undefined,[records,theme])
 const [message,setMessage]=useState('')
 const [long,setLong]=useState(false)
 const [trim,setTrim]=useState('')
 const attempt=useRef('')
 useEffect(()=>{
   const tick=()=>setNow(Date.now())
   tick()
   const id=setInterval(tick,500)
   document.addEventListener('visibilitychange',tick)
   const disconnect=actions.connect()
   const sub=repo.watchWork(setData,()=>setMessage('Could not read local data. Reload to retry.'))
   return ()=>{sub.unsubscribe();disconnect();clearInterval(id);document.removeEventListener('visibilitychange',tick)}
 },[actions,repo])
 async function run(fn:()=>Promise<unknown>){
   try{setMessage('');await fn();setNow(Date.now());return true}
   catch(e){
     if(e instanceof LongTimerError){setTrim(format(new Date(),"yyyy-MM-dd'T'HH:mm"));setLong(true)}
     else setMessage(e instanceof Error?e.message:'Could not save changes.')
     return false
   }
 }
 useEffect(()=>{
   if(!timer){attempt.current='';setLong(false);return}
   if(now>=targetEnd(timer)&&attempt.current!==timer.startedAt){
     attempt.current=timer.startedAt
     void run(()=>actions.stop({autoFor:timer.startedAt}))
   }
 },[now,timer,actions])
 const elapsed=timer?elapsedMs(timer,now):0
 const display=timer?.targetMin?Math.ceil((timer.targetMin*60000-elapsed)/1000)*1000:elapsed
 const day=+startOfDay(now)
 const player=useMemo(()=>data?progress(data.sessions,data.tasks,data.purchases,data.settings.dailyGoalMin,day):undefined,[data,day])
 const previousLevel=useRef<number>(undefined)
 const [cheer,setCheer]=useState(false)
 useEffect(()=>{
   if(!player)return
   if(previousLevel.current && player.level>previousLevel.current)setCheer(true)
   previousLevel.current=player.level
 },[player])
 useEffect(()=>{
   if(!cheer)return
   const timeout=setTimeout(()=>setCheer(false),3500)
   return ()=>clearTimeout(timeout)
 },[cheer])
 return {repo,actions,demo,timer,now,data,elapsed,display,run,player,cheer,ready:ready&&!!data,
  message:error?'Timer storage unavailable':message,setMessage,long,trim,setTrim,setLong}
}
const Context=createContext<ReturnType<typeof useRuntime>|null>(null)
export function useWork(){return useContext(Context)!}
export function Banner(){
 const {now}=useWork()
 return <header><Landscape/><div className="wrap relative"><h1>PixelQuest</h1>
 {now>0&&<strong className="badge">{format(now,'EEEE, MMMM d')}</strong>}</div></header>
}
export function Workspace({children}:{children:ReactNode}){
 const state=useRuntime()
 const {timer,actions,run,display,message,setMessage,long,setLong,trim,setTrim}=state
 const path=usePathname(),router=useRouter()
 useEffect(()=>{
   function key(e:KeyboardEvent){
     if(e.key.toLowerCase()!=='s'||e.repeat||e.ctrlKey||e.altKey||e.metaKey||document.querySelector('dialog[open]')||
       (e.target as HTMLElement).matches('input,textarea,select,[contenteditable]'))return
     e.preventDefault()
     if(timer)void run(()=>actions.stop())
     else if(path==='/focus')document.querySelector<HTMLButtonElement>('#start-focus')?.click()
     else router.push('/focus')
   }
   if(path!=='/kit')window.addEventListener('keydown',key)
   return ()=>window.removeEventListener('keydown',key)
 })
 return <Context.Provider value={state}><div className={path==='/kit'?'':timer?'viewport timing':'viewport'}>
 {state.data&&state.demo&&<Link className="demoFlag" href="/settings">Demo · Exit in Settings</Link>}
 {path==='/kit'||state.ready?children:<main className="p-6"><StateCard text={message||'Opening your workspace…'} retry={message?()=>location.reload():undefined}/></main>}</div>
 {state.data&&<Audio sound={state.data.settings.sound} music={!!state.data.settings.music} cheer={state.cheer}/>}
 {path!=='/kit'&&!state.demo&&<Reminders/>}
 {state.cheer&&<div role="status" className="levelup"><svg width="58" height="70" viewBox="0 -4 32 40" shapeRendering="crispEdges"><Student pose="cheer"/></svg>Level {state.player?.level}!</div>}
 {path!=='/kit'&&<nav className="dock" aria-label="Main">
 {timer&&<Link className="chip" href="/focus">{timer.pausedAt?'Paused · ':''}{timer.name} · {clockText(display)}</Link>}
 {['Today','Focus','Tasks','Calendar','Subjects','Stats'].map((label,i)=>{
  const href=i?'/'+label.toLowerCase():'/'
  return <Link key={label} href={href} aria-current={path===href?'page':undefined}>{label}</Link>
 })}</nav>}
 {message&&<button role="alert" className="notice" onClick={()=>setMessage('')}>{message} ×</button>}
 {long&&timer&&<div className="review frame" role="alertdialog" aria-label="Review long timer">
 <p>Over 12 hours worked. Save everything or choose an earlier end.</p>
 <input className="field" aria-label="Trim end" type="datetime-local" value={trim} onChange={e=>setTrim(e.target.value)}/>
 <div className="flex flex-wrap gap-2"><button onClick={()=>run(()=>actions.stop({confirmLong:true}))}>Save all</button>
 <button onClick={()=>run(()=>actions.stop({trimAt:+new Date(trim),confirmLong:true}))}>Trim</button>
 <button onClick={()=>setLong(false)}>Cancel</button></div></div>}
 </Context.Provider>
}

