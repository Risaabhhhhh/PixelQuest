'use client'
import {StateCard} from '../components/features/StateCard'
export default function ErrorPage({reset}:{reset:()=>void}){
 return <main className="p-6"><StateCard text="This page couldn’t load. Your local records are still in this browser." retry={reset}/></main>
}

