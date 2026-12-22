'use client'
import Link from 'next/link'
import {Banner,useWork} from './Workspace'
import {Student} from './Student'
import {Panel,Progress} from '../pixel'
import {Coins} from './HomeRoom'

export default function Profile(){
 const {data,player:p,cheer}=useWork()
 return <main className="work" data-theme={data?.theme==='night'?'Evening':'Day'}><Banner/>
 {p&&<div className="wrap workGrid">
 <Panel title="Profile" icon="heart">
 <div className="avatar"><svg viewBox="0 -5 32 42" width="112" height="148" shapeRendering="crispEdges"><Student pose={cheer?'cheer':'idle'}/></svg>
 <div><strong>Level {p.level}</strong><p>{p.total} XP earned</p><Coins value={p.balance}/></div></div>
 <div className="my-4">{p.xp} / {p.needed} XP to level {p.level+1}</div>
 <Progress color="#a8c97f" value={p.xp/p.needed}/>
 <div className="inset my-5"><strong>{p.streak} day streak</strong><p>Best streak · {p.best} days</p>
 <p>Daily goal · {data?.settings.dailyGoalMin} minutes</p></div>
 <p>Earn 10 XP per 15 minutes and 1 coin per minute for the first 12 hours each day. Complete a task for 50 XP and earn 25 more for finishing early.</p>
 <Link href="/" className="underline block mt-4">Back to room</Link>
 </Panel>
 <Panel title="Badges" icon="leaf">
 {p.badges.map((b,i)=><div className="award" key={b.name}>
 <svg width="44" height="52" viewBox="0 0 18 22" shapeRendering="crispEdges" aria-hidden>
 <path fill="#4a2f2a" d="M4 1h10v2h2v2h2v8h-2v2h-1v7l-6-3-6 3v-7H2v-2H0V5h2V3h2z"/>
 <path fill={b.earned?'#e67548':'#a9907c'} d="M4 12h10v8l-5-3-5 3z"/>
 <path fill={b.earned?['#efb442','#84c78a','#e59186','#b2a1e4','#82c6df','#ffa057'][i]:'#e1ccb0'} d="M5 2h8v2h2v2h2v6h-2v2h-2v2H5v-2H3v-2H1V6h2V4h2z"/>
 <path fill={b.earned?'#fff2ad':'#876a52'} d={b.earned?'M8 4h2v3h4v2h-2v4l-3-2-3 2V9H4V7h4z':'M6 8V5h6v3h1v5H5V8zM8 8h2V6H8z'}/>
 </svg>
 <div><strong>{b.name}</strong><p>{b.hint}</p></div><span>{b.earned?'Earned':'Locked'}</span></div>)}
 </Panel></div>}</main>
}

