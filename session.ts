import type {Snapshot} from './data.ts'

export const intervalMs=15*60*1000

export function session(){
  let closed=false
  let data:Snapshot|undefined
  let state='login'
  let next:string|null=null
  return {
    read(){
      if(!data)throw Error('Veri hazır değil')
      return data
    },
    status:()=>({state,capturedAt:data?.capturedAt??null,nextSyncAt:next}),
    async refresh(load:()=>Promise<Snapshot>,connected:()=>boolean){
      if(state==='syncing'||state==='closed')return
      state='syncing'
      next=null
      try{
        const fresh=await load()
        if(closed)return
        if(!connected())throw Error('Oturum kapandı')
        data=fresh
        state='ready'
      }catch{
        if(closed)return
        if(connected())state='stale'
        else {data=undefined;state='login'}
      }
      next=new Date(Date.now()+intervalMs).toISOString()
    },
    close(){closed=true;state='closed';data=undefined;next=null}
  }
}

