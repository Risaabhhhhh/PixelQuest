'use client'
import {useEffect,useState} from 'react'
import Link from 'next/link'
import {Banner,useWork} from '../../components/features/Workspace'
import {Panel,Button,Segments} from '../../components/pixel'
import {DataControls} from '../../components/features/DataControls'

export default function Settings(){
 const {data,repo,run}=useWork()
 const [permission,setPermission]=useState<NotificationPermission|'unsupported'>('unsupported')
 useEffect(()=>{
   document.title='Settings | PixelQuest'
   function sync(){setPermission('Notification' in window?Notification.permission:'unsupported')}
   sync()
   window.addEventListener('focus',sync)
   return ()=>window.removeEventListener('focus',sync)
 },[])
 const settings=data?.settings
 const enabled=settings?.notifications&&permission==='granted'
 return <main className="work" data-theme={data?.theme==='night'?'Evening':'Day'}><Banner/>
 {settings&&<div className="wrap workGrid">
 <Panel title="Room & sound" icon="heart">
 <Segments label="Room theme" options={['Auto','Day','Evening']} value={settings.autoTheme!==false?'Auto':settings.theme==='day'?'Day':'Evening'} onChange={v=>run(()=>repo.saveSettings({...settings,autoTheme:v==='Auto',previewUntil:undefined,theme:v==='Day'?'day':'night'}))}/>
 <p className="mt-3 text-base">Auto switches to day at 6 AM and evening at 6 PM, local time. The room button previews the other theme until the next switch.</p>
 <label className="flex gap-3 my-5"><input type="checkbox" checked={settings.sound} onChange={e=>run(()=>repo.saveSettings({...settings,sound:e.target.checked}))}/>8-bit sound effects</label>
 <label className="flex gap-3 mb-5"><input type="checkbox" checked={!!settings.music} onChange={e=>run(()=>repo.saveSettings({...settings,music:e.target.checked}))}/>Lo-fi chiptune</label>
 <Link href="/" className="underline">Back to room</Link>
 </Panel>
 <Panel title="Daily goal" icon="clock">
 <form key={settings.dailyGoalMin} onSubmit={e=>{
   e.preventDefault()
   const dailyGoalMin=Number(new FormData(e.currentTarget).get('goal'))
   void run(()=>repo.saveSettings({...settings,dailyGoalMin}))
 }}>
 <label>Daily goal (minutes)<input type="number" className="field" name="goal" min="1" max="1440" defaultValue={settings.dailyGoalMin} required/></label>
 <p className="mb-4">Current goal · {Math.floor(settings.dailyGoalMin/60)}h {settings.dailyGoalMin%60}m</p>
 <Button type="submit">Save goal</Button>
 </form></Panel>
 <Panel title="Calendar settings" icon="list">
 <p className="mb-3">Start the week on</p>
 <Segments label="First day" options={['Monday','Sunday']} value={settings.weekStartsOn?'Monday':'Sunday'}
 onChange={v=>run(()=>repo.saveSettings({...settings,weekStartsOn:v==='Sunday'?0:1}))}/>
 <Link href="/calendar" className="block underline mt-6">Back to calendar</Link>
 </Panel>
 <Panel title="Deadline reminders" icon="clock">
 <p>In-app reminders appear 1 day and 1 hour before each unfinished task is due. Reminders only work while PixelQuest is open.</p>
 <p className="my-4">Browser notifications show the task title and deadline on your device.</p>
 {permission==='unsupported'?<p>This browser does not support notifications.</p>:permission==='denied'?<p>Notifications are blocked. Allow them in your browser’s site settings to enable them here.</p>:
 <Button onClick={()=>run(async()=>{
 const result=enabled?'granted':await Notification.requestPermission()
 setPermission(result)
 await repo.saveSettings({...settings,notifications:!enabled&&result==='granted'})
 })}>{enabled?'Disable':'Enable'} browser notifications</Button>}
 </Panel>
 <DataControls/>
 </div>}</main>
}

