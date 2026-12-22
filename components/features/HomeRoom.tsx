'use client'
import {useState} from 'react'
import Link from 'next/link'
import {shop} from '../../lib/xp'
import {nextThemeChange} from '../../lib/time'
import {Room} from './Room'
import {useWork} from './Workspace'
import {Today} from './Work'
import {Panel,Progress} from '../pixel'
import {Hourglass} from './Hourglass'

export function Coins({value}:{value:number}){
 return <span className="coins"><svg width="22" height="22" viewBox="0 0 12 12" aria-hidden shapeRendering="crispEdges">
 <path fill="#633124" d="M3 0h6v1h2v2h1v6h-1v2H9v1H3v-1H1V9H0V3h1V1h2z"/>
 <path fill="#efa031" d="M3 1h6v2h2v6H9v2H3V9H1V3h2z"/><path fill="#fff295" d="M3 2h5v1H4v5H2V4h1zM6 4h2v4H6z"/></svg>{value} coins</span>
}
export default function HomeRoom(){
 const {data,player,repo,run,now,timer,cheer}=useWork()
 const [editing,setEditing]=useState(false)
 const [busy,setBusy]=useState(false)
 if(!player||!data)return <main className="p-6">Opening your room…</main>
 const night=data.theme==='night'
 const pose=cheer?'cheer':timer&&!timer.pausedAt?'study':'idle'
 const tasks=data.tasks.filter(t=>t.status!=='done').sort((a,b)=>(a.dueAt??'z').localeCompare(b.dueAt??'z'))
 return <main className="work homeRoom" data-theme={night?'Evening':'Day'}>
 <div className="roomWrap">
 <div className="roomNav">
 <Link href="/profile" className="playerLink"><strong>Level {player.level}</strong><Progress value={player.xp/player.needed} color="#a8c97f"/></Link>
 <Coins value={player.balance}/>
 <button title={data.settings.autoTheme===false?'Switch theme':'Preview until the next 6 AM or 6 PM'} onClick={()=>run(()=>repo.saveSettings({...data.settings,theme:night?'day':'night',previewUntil:data.settings.autoTheme===false?undefined:nextThemeChange(now)}))}>{night?'Day':'Evening'}</button>
 <Link href="/settings">Settings</Link>
 </div>
 <div className="stage">
 <Room night={night} items={data.purchases.filter(p=>p.equipped).map(p=>p.id)} pose={pose}/>
 <Link className="roomTarget boardTarget" href="/tasks" aria-label="Open task board"/>
 <Link className="roomTarget deskTarget" href="/focus" aria-label="Focus at desk"/>
 </div>
 <div className="roomActions">
 <Link href="/profile">Profile</Link>
 <button aria-pressed={editing} onClick={()=>setEditing(!editing)}>{editing?'Done':'Edit home'}</button>
 <Link href="/focus" className="primary">{timer?'View timer':'Start focus'}</Link>
 </div>
 {editing&&<section className="frame shop">
 <h2>Room decorations <Coins value={player.balance}/></h2>
 <p>Buying an item places it in your room. You can put it away and use it again for free.</p>
 {player.balance<0&&<p>Changes to logged time reduced your balance. Your items are still yours.</p>}
 <div className="inventory">{shop.map(item=>{
 const owned=data.purchases.find(p=>p.id===item.id)
 return <div key={item.id}><strong>{item.name}</strong>
 <button disabled={busy||(!owned&&item.cost>player.balance)} onClick={async()=>{
 setBusy(true);await run(()=>repo.decorate(item.id));setBusy(false)
 }}>{owned?owned.equipped?'Put away':'Place':'Buy · '+item.cost+' coins'}</button></div>
 })}</div></section>}
 <div className="workGrid">
 <Today/>
 <Panel title="Task board" icon="list">
 {tasks.slice(0,4).map(t=><div key={t.id} className="entry"><strong><i style={{background:t.color}}/> {t.title}</strong><Hourglass task={t} now={now}/></div>)}
 {!tasks.length&&<p className="mb-4">No open tasks.</p>}
 <Link href="/tasks" className="underline">Manage tasks</Link> · <Link href="/calendar" className="underline">View calendar</Link>
 </Panel></div>
 </div></main>
}

