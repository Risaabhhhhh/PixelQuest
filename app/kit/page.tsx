'use client'
import {useState,useEffect} from 'react'
import {Panel,Button,Input,Segments,Tag,Progress,Icon,Swatches,colors} from '../../components/pixel'
import {Landscape} from '../../components/pixel/Landscape'

export default function Kit(){
 const [theme,setTheme]=useState('Day')
 const [duration,setDuration]=useState('25 min')
 const [color,setColor]=useState<string>(colors.Peach)
 const [name,setName]=useState('Study session')
 const [running,setRunning]=useState(false)
 const [elapsed,setElapsed]=useState(0)
 const [done,setDone]=useState(false)
 const total=parseInt(duration)*60
 const left=total-elapsed
 useEffect(()=>{
   if(!running)return
   const start=Date.now()-elapsed*1000
   const id=setInterval(()=>{
     const seconds=Math.floor((Date.now()-start)/1000)
     setElapsed(Math.min(seconds,total))
     if(seconds>=total)setRunning(false)
   },250)
   return ()=>clearInterval(id)
 },[running,total])
 function reset(){setRunning(false);setElapsed(0)}
 const selected=Object.entries(colors).find(([,c])=>color===c)?.[0]??color
 return <main data-theme={theme}>
 <header><Landscape/><div className="wrap relative flex items-start justify-between">
 <div><h1>PixelQuest</h1><strong className="badge">UI Kit</strong></div>
 <Segments label="Theme" options={['Day','Evening']} value={theme} onChange={setTheme}/>
 </div></header>
 <div className="wrap grid gap-6 md:grid-cols-2 pt-7 pb-12">
 <Panel icon="clock" title="Focus preview">
 <Segments label="Duration" options={['10 min','25 min','50 min']} value={duration} onChange={s=>{reset();setDuration(s)}}/>
 <div className="inset text-center my-5">
 <strong className="flex justify-center gap-2 items-center break-all"><i style={{background:color}}/>{name.trim()||'Untitled'}</strong>
 <div role="timer">{[Math.floor(left/60),left%60].map(v=>String(v).padStart(2,'0')).join(':')}</div>
 <Progress color={color} value={elapsed/total}/>
 </div>
 <div className="flex gap-3"><Button onClick={()=>{if(!left)setElapsed(0);setRunning(!running)}}><Icon name={running?'pause':'play'}/>{running?'Pause':elapsed&&left?'Resume':'Start'}</Button><Button variant="secondary" onClick={reset}>Reset</Button></div>
 </Panel>
 <Panel icon="leaf" title="Session colours">
 <label>Session name<Input maxLength={40} value={name} onChange={e=>setName(e.target.value)}/></label>
 <div className="flex items-center justify-between mb-3">Colour<Tag>{selected}</Tag></div>
 <Swatches value={color} onChange={setColor}/>
 <label className="flex items-center gap-3 mt-5 cursor-pointer"><input aria-label="Custom colour" type="color" value={color} onChange={e=>setColor(e.target.value)}/>Custom colour</label>
 </Panel>
 <Panel icon="list" title="Task controls">
 <label className="flex gap-3 items-center"><input type="checkbox" checked={done} onChange={e=>setDone(e.target.checked)}/><span className={done?'line-through':''}>Water the plants</span><Tag>{done?'Done':'Today'}</Tag></label>
 </Panel>
 <Panel icon="heart" title="Progress & tags">
 <div className="flex gap-2 mb-4 items-center"><Tag>Level 3</Tag><Tag>7 days</Tag><strong className="ml-auto">180 / 300 XP</strong></div>
 <Progress value={0.6} color={colors.Grass}/>
 </Panel>
 </div></main>
}
