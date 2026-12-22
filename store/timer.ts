import { createStore } from 'zustand/vanilla'
import type { Repository } from '../lib/db'
import type { ActiveTimer } from '../lib/models'

type State = { ready:boolean, timer?:ActiveTimer, error?:unknown }

// IndexedDB owns the timer across tabs. Subscribe once on app mount.
export function createTimerStore(repo:Repository) {
  const store = createStore<State>(()=>({ready:false}))
  function connect() {
    const subscription = repo.watchTimer(
      timer=>store.setState({ready:true,timer,error:undefined}),
      error=>store.setState({ready:false,error})
    )
    return ()=>subscription.unsubscribe()
  }
  return {store,connect,start:repo.start,pause:repo.pause,resume:repo.resume,stop:repo.stop}
}

