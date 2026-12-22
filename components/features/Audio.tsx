import {useEffect,useRef} from 'react'

export function Audio({sound,music,cheer}:{sound:boolean,music:boolean,cheer:boolean}){
 const engine=useRef<AudioContext|null>(null)
 useEffect(()=>{
   if(!sound&&!music){
     void engine.current?.close()
     engine.current=null
     return
   }
   if(!window.AudioContext)return
   const ctx=engine.current??new AudioContext()
   engine.current=ctx
   function note(midi:number,length:number,volume:number,delay=0,type:OscillatorType='square'){
     const osc=ctx.createOscillator(),gain=ctx.createGain()
     const t=ctx.currentTime+delay
     osc.type=type
     osc.frequency.value=440*2**((midi-69)/12)
     gain.gain.setValueAtTime(0,t)
     gain.gain.linearRampToValueAtTime(volume,t+.014)
     gain.gain.exponentialRampToValueAtTime(.0001,t+length)
     osc.connect(gain).connect(ctx.destination)
     osc.start(t);osc.stop(t+length+.01)
   }
   function gesture(e:Event){
     if(ctx.state==='suspended')void ctx.resume()
     if(sound&&(e.target as HTMLElement)?.closest('button,a,input[type=checkbox]'))note(76,.09,.022)
   }
   document.addEventListener('click',gesture)
   document.addEventListener('keydown',gesture)
   if(sound&&cheer)[60,64,67,72].forEach((n,i)=>note(n,.32,.032,i*.105))
   const melody=[72,0,76,79,0,76,74,0,69,72,0,76,0,74,72,0,67,0,71,74,76,0,79,0,77,76,0,72,0,69,67,0]
   let step=0
   const handle=music?window.setInterval(()=>{
     if(ctx.state!=='running')return
     const i=step++%melody.length
     if(i%4===0)note([48,52,45,48,43,47,41,43][i/4],1.65,.065,0,'triangle')
     if(melody[i])note(melody[i],.59,.012)
   },390):undefined
   return ()=>{
     window.clearInterval(handle)
     document.removeEventListener('click',gesture)
     document.removeEventListener('keydown',gesture)
   }
 },[sound,music,cheer])
 useEffect(()=>()=>{void engine.current?.close();engine.current=null},[])
 return null
}

