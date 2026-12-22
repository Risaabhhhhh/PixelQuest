'use client'
import {useMemo,useState} from 'react'
import {format,startOfDay} from 'date-fns'
import Link from 'next/link'
import {useWork,Banner} from './Workspace'
import {Segments,Panel,Button} from '../pixel'
import {summarize,timeText,hour,duration,type Day,type Summary} from '../../lib/time/stats'

function DayDetail({day}:{day:Day}){
 return <div className="dayDetail">
 <strong>{format(day.date,'EEE, MMM d, yyyy')} · {timeText(day.ms)}</strong>
 {!day.ms&&<span>No work logged</span>}
 {day.items.map(s=><span key={s.id}><i style={{background:s.color}}/> {s.name} · {timeText(duration(s))}</span>)}
 </div>
}

function Daily({days,goal}:{days:Day[],goal:number}){
 const [index,select]=useState(days.length-1)
 const [mode,setMode]=useState('Both')
 const max=Math.max(2,Math.ceil(Math.max(goal,...days.map(d=>d.ms))/hour/2)*2)*hour
 const y=(ms:number)=>200-Math.round(ms/max*200)
 const width=900/days.length
 const inset=Math.max(1,Math.floor(width*.15))
 const labels=days.length===7?days.map((_,i)=>i):[0,Math.floor(days.length/3),Math.floor(days.length*2/3),days.length-1]
 return <Panel title="Daily focus" icon="clock">
 <div className="chartTools"><Segments label="Chart style" options={['Both','Trend','Bars']} value={mode} onChange={setMode}/>
 <span className="goalKey">Goal · {timeText(goal)}</span></div>
 <div className="plot">
 <div className="scale">{[max,max/2,0].map(n=><span key={n}>{n/hour}h</span>)}</div>
 <svg viewBox="0 -5 900 211" preserveAspectRatio="none" shapeRendering="crispEdges" role="img" aria-label="Daily work hours with a dashed goal line">
 <rect x={index*width} width={width} height="200" fill="#eac68c" opacity=".55"/>
 {[0,50,100,150,200].map(v=><rect key={v} y={v} width="900" height="1" fill="#c4a578"/>)}
 {days.map((d,i)=>{
 let total=0
 const x=i*width
 return <g key={d.key}>
 {mode!=='Trend'&&d.items.map(s=>{
 const base=y(total)
 total+=duration(s)
 return <rect key={s.id} x={x+inset} y={y(total)} width={width-2*inset} height={base-y(total)} fill={s.color}>
 <title>{s.name} · {timeText(duration(s))}</title></rect>
 })}
 </g>
 })}
 {Array.from({length:45},(_,i)=><rect key={i} x={i*20} y={y(goal)-1} width="12" height="3" fill="#95411f"/>)}
 {mode!=='Bars'&&days.map((d,i)=>{
 const here=y(d.ms),prev=y(days[i-1]?.ms??d.ms)
 return <g key={d.key} fill="#4a2f2a">
 <rect x={width*i} y={here-2} height="4" width={width}/>
 {i>0&&<rect x={width*i-2} y={Math.min(here,prev)-2} height={Math.abs(here-prev)+4} width="4"/>}
 </g>
 })}
 {days.map((d,i)=><rect key={d.key} x={width*i} width={width} height="201" fill="transparent" onPointerMove={()=>select(i)} onClick={()=>select(i)}/>)}
 </svg>
 <div className={days.length===7?'axis weekdays':'axis'}>{labels.map(i=><span key={i}>{format(days[i].date,days.length===7?'EEE':'MMM d')}</span>)}</div>
 </div>
 <label className="scrub">Inspect day<input type="range" min="0" max={days.length-1} value={index}
 aria-valuetext={format(days[index].date,'PP')+' '+timeText(days[index].ms)} onChange={e=>select(+e.target.value)}/></label>
 <DayDetail day={days[index]}/>
 </Panel>
}

const shades=['#eadab5','#d1df96','#a6cd79','#72b57d','#388064']
function Heatmap({heat,today}:{heat:Day[],today:number}){
 const last=heat.findLastIndex(d=>+d.date<=today)
 const [picked,setPicked]=useState(last)
 const active=Math.min(last,picked)
 return <Panel title="52 weeks of focus" icon="leaf">
 <div className="heatWrap">
 {[0,26].map(offset=><div className="heatHalf" key={offset}>
 <div className="months">{heat.slice(offset*7,(offset+26)*7).map((d,i)=>i%7===0&&d.date.getDate()<=7?
 <span key={d.key} style={{left:'calc('+(i/7/25*100)+'% - '+(i/7/25*32)+'px)'}}>{format(d.date,'MMM')}</span>:null)}</div>
 <svg viewBox="0 0 312 84" shapeRendering="crispEdges" role="img" aria-label={'Activity from '+format(heat[offset*7].date,'PP')}>
 {heat.slice(offset*7,(offset+26)*7).map((d,i)=>{
 const n=offset*7+i
 if(n>last)return null
 const fill=shades[!d.ms?0:d.ms<2*hour?1:d.ms<4*hour?2:d.ms<6*hour?3:4]
 return <rect key={d.key} x={Math.floor(i/7)*12+1} y={i%7*12+1} width="10" height="10" fill={fill}
 stroke={n===active?'#4a2f2a':'none'} strokeWidth="2" onPointerMove={()=>setPicked(n)} onClick={()=>setPicked(n)}>
 <title>{format(d.date,'PP')} · {timeText(d.ms)}</title></rect>
 })}
 </svg></div>)}
 </div>
 <div className="heatKey">{shades.map((color,i)=><span key={color}><i style={{background:color}}/> {['0','<2h','2h+','4h+','6h+'][i]}</span>)}</div>
 <label className="scrub">Inspect date<input type="range" min="0" max={last} value={active} aria-valuetext={format(heat[active].date,'PP')+' '+timeText(heat[active].ms)} onChange={e=>setPicked(+e.target.value)}/></label>
 <DayDetail day={heat[active]}/>
 </Panel>
}

function Breakdown({stats}:{stats:Summary}){
 const [mode,setMode]=useState('Sessions')
 const rows:Array<Summary['sessions'][number]|Summary['byTask'][number]>=mode==='Sessions'?stats.sessions:stats.byTask
 return <Panel title="Time breakdown" icon="list">
 <Segments label="Breakdown" options={['Sessions','Tasks']} value={mode} onChange={setMode}/>
 {!rows.length&&<p className="mt-5">No time logged in this period. <Link href="/focus" className="underline">Add a session</Link></p>}
 <div className="breakList">
 {rows.map(r=><div key={r.id} className="breakRow">
 <strong><i style={{background:r.color}}/> {r.name}</strong><span>{timeText(r.ms)}</span>
 {'startAt' in r&&<span>{format(r.startAt,'MMM d · HH:mm')} – {format(r.endAt,'MMM d · HH:mm')}</span>}
 <svg viewBox="0 0 100 5" preserveAspectRatio="none" aria-hidden shapeRendering="crispEdges"><rect width="100" height="5" fill="#e4d0a7"/><rect width={100*r.ms/stats.total} height="5" fill={r.color}/></svg>
 </div>)}
 </div>
 </Panel>
}

export default function Stats(){
 const {data,now,repo,run}=useWork()
 const [range,setRange]=useState('7 days')
 const [editing,setEditing]=useState(false)
 const today=+startOfDay(now)
 const stats=useMemo(()=>data?summarize(data.sessions,data.tasks,today,parseInt(range),data.settings.weekStartsOn):null,[data,today,range])
 return <main className="work stats" data-theme={data?.theme==='night'?'Evening':'Day'}><Banner/>
 {stats&&data&&<div className="wrap statGrid">
 <section className="frame wide">
 <div className="statHead"><div><h2>Focus stats</h2>{format(stats.days[0].date,'MMM d')} – {format(today,'MMM d, yyyy')}</div>
 <Segments label="Period" options={['7 days','30 days','90 days']} value={range} onChange={setRange}/></div>
 <dl>{[
 ['Total focus',timeText(stats.total),'Logged time'],
 ['Daily average',timeText(stats.average),'All days'],
 ['Best day',stats.best?timeText(stats.best.ms):'—',stats.best?format(stats.best.date,'MMM d'):'No sessions'],
 ['Tasks done',stats.completed,'Completed'],
 ['On time',stats.dated?Math.round(100*stats.onTime/stats.dated)+'%':'—',stats.dated?stats.onTime+' of '+stats.dated+' dated':'No dated tasks']
 ].map(([title,value,note])=><div key={title}><dt>{title}</dt><dd>{value}</dd><span>{note}</span></div>)}</dl>
 </section>
 <div className="daily"><Daily key={range} days={stats.days} goal={data.settings.dailyGoalMin*60000}/>
 {editing?<form className="goalEdit" onSubmit={async e=>{
 e.preventDefault()
 const minutes=Number(new FormData(e.currentTarget).get('minutes'))
 if(await run(()=>repo.saveSettings({...data.settings,dailyGoalMin:minutes})))setEditing(false)
 }}>
 <label>Daily goal (minutes)<input className="field" type="number" name="minutes" defaultValue={data.settings.dailyGoalMin} min={1} max={1440} required/></label>
 <Button type="submit">Save</Button><Button variant="secondary" onClick={()=>setEditing(false)}>Cancel</Button></form>:
 <button className="goalEdit" onClick={()=>setEditing(true)}>Edit daily goal</button>}</div>
 <Breakdown stats={stats}/>
 <div className="wide"><Heatmap key={today+'-'+data.settings.weekStartsOn} heat={stats.heat} today={today}/></div>
 </div>}
 </main>
}

