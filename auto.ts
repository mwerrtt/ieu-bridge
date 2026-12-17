import {launchBrowser} from './browser.ts'
import {collect, login} from './sync.ts'
import {origin, type Snapshot} from './data.ts'

import {session,intervalMs} from './session.ts'
export {session,intervalMs}

export async function automate(current:ReturnType<typeof session>,report:(s:Snapshot)=>void){
  const browser=await launchBrowser()
  try{
    const context=await browser.newContext({locale:'tr-TR',timezoneId:'Europe/Istanbul',acceptDownloads:false})
    const page=await context.newPage()
    const active=()=>!page.isClosed()&&page.url().split(/[?#]/)[0]===origin+'/student'
    let stopped=false
    let wake=()=>{}
    const stop=()=>{stopped=true;current.close();wake()}
    page.on('close',stop)
    browser.on('disconnected',stop)
    // Invalidate this API session if the student tab leaves Learn after sign-in.
    await login(page)
    page.on('framenavigated',frame=>{
      if(frame===page.mainFrame()&&!active())stop()
    })
    while(!stopped){
      await current.refresh(()=>collect(page),()=>!stopped&&active())
      if(stopped)break
      if(current.status().state==='ready')report(current.read())
      else console.error('Güncelleme başarısız. Türkçe görünümü ve bağlantıyı kontrol et.')
      console.log('Sonraki deneme',current.status().nextSyncAt)
      await new Promise<void>(resolve=>{
        const timer=setTimeout(resolve,intervalMs)
        wake=()=>{clearTimeout(timer);resolve()}
      })
    }
  }finally{current.close();await browser.close()}
}
