import {app,BrowserWindow,Menu,Tray,nativeImage,dialog,shell} from 'electron'
import {randomBytes} from 'node:crypto'
import {once} from 'node:events'
import {fileURLToPath} from 'node:url'
import {api} from '../api.ts'
import {panel} from '../panel.ts'
import {intervalMs,session} from '../session.ts'
import {student,inspect,readOverview} from '../collect.ts'
import {origin} from '../data.ts'

const smoke=process.argv.includes('--smoke-test')
const live=session()
let agenda:BrowserWindow,learn:BrowserWindow,tray:Tray
let quitting=false,timer:ReturnType<typeof setTimeout>|undefined
let closeServers=()=>{}
const icon=fileURLToPath(new URL('./icon.png',import.meta.url))

function show(){
  const win=live.status().state==='login'?learn:agenda
  if(!win||win.isDestroyed())return
  if(win.isMinimized())win.restore()
  win.show()
  win.focus()
}

function secure(win:BrowserWindow){
  const contents=win.webContents
  contents.session.setPermissionRequestHandler((_wc,_permission,reply)=>reply(false))
  contents.session.setPermissionCheckHandler(()=>false)
  contents.setWindowOpenHandler(({url})=>{
    if(win===agenda&&url.startsWith(student)&&new URL(url).origin===origin)void shell.openExternal(url)
    return {action:'deny'}
  })
  win.on('close',event=>{
    if(quitting)return
    if(live.status().state==='login'){app.quit();return}
    event.preventDefault()
    win.hide()
  })
}

async function start(){
  const token=randomBytes(32).toString('hex')
  const server=api(undefined,token,live)
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const addr=server.address()
  if(!addr||typeof addr==='string')throw Error()
  const ui=await panel(token,false,addr.port)
  closeServers=()=>{ui.close();server.close();server.closeAllConnections()}
  const prefs={sandbox:true,contextIsolation:true,nodeIntegration:false,backgroundThrottling:false}
  agenda=new BrowserWindow({width:1260,height:880,minWidth:400,minHeight:540,show:false,icon,
    webPreferences:{...prefs,partition:'agenda'}})
  learn=new BrowserWindow({width:1120,height:800,show:false,icon,
    webPreferences:{...prefs,partition:'learn'}})
  secure(agenda);secure(learn)
  agenda.webContents.on('will-navigate',e=>e.preventDefault())
  const wc=learn.webContents
  learn.setTitle('İEÜ Bridge · https://learn.ieu.edu.tr')
  learn.on('page-title-updated',event=>event.preventDefault())
  wc.session.on('will-download',e=>e.preventDefault())
  const guard=(event:Electron.Event,url:string)=>{
    if(new URL(url).origin!==origin)event.preventDefault()
  }
  wc.on('will-navigate',guard)
  wc.on('will-redirect',guard)
  const menu=Menu.buildFromTemplate([
    {label:'Bridge’i göster',click:show},
    {label:'Çıkış yap ve kapat',click:()=>app.quit()}
  ])
  tray=new Tray(nativeImage.createFromPath(icon).resize({width:18,height:18}))
  tray.setToolTip('İEÜ Bridge')
  tray.setContextMenu(menu)
  tray.on('click',show)
  await agenda.loadURL(ui.url)
  const active=()=>!wc.isDestroyed()&&wc.getURL().split(/[?#]/)[0]===student
  let signedIn=false
  const refresh=async()=>{
    await live.refresh(()=>readOverview({
      active,
      navigate:url=>wc.loadURL(url),
      inspect:kind=>wc.executeJavaScriptInIsolatedWorld(999,[{code:'('+inspect.toString()+')('+JSON.stringify(kind)+')'}])
    }),active)
    if(quitting)return
    if(!active()){app.quit();return}
    if(smoke){
      if(live.status().state!=='ready'||live.read().assignments.length!==1)app.exit(1)
      else {console.log('Bridge desktop smoke OK');app.quit()}
      return
    }
    timer=setTimeout(refresh,intervalMs)
  }
  wc.on('did-navigate',()=>{
    if(signedIn&&!active()&&!quitting){live.close();app.quit()}
  })
  wc.on('did-finish-load',async()=>{
    if(signedIn||quitting)return
    if(active()){
      signedIn=true
      learn.hide()
      const task=refresh()
      if(!smoke)agenda.show()
      await task
    }else if(wc.getURL().startsWith(origin+'/login')){
      await wc.executeJavaScriptInIsolatedWorld(999,[{code:`if(!document.documentElement.lang.startsWith('tr')&&!sessionStorage.getItem('bridge-tr')){
        sessionStorage.setItem('bridge-tr','1');document.querySelector('a[href*="lang=tr"]')?.click()
      }`}]).catch(()=>{})
    }
  })
  if(smoke){
    setTimeout(()=>app.exit(1),45000).unref()
    wc.session.protocol.handle('https',()=>new Response(`<a href="/student/courses/1">2026-1 ABC 101</a>
      <a href="/student/assignment/1">Ödev 2026-1 ABC 101 Son teslim 20 Ara 2026, 23:59 Bekliyor</a>
      <table><tr><td><a href="/student/exam-view?id=1&course=1">Test</a></td></tr></table>
      <a href="/student?ann=1">Deneme dersinin duyurusu</a>`,{headers:{'Content-Type':'text/html; charset=utf-8'}}))
  }else learn.show()
  await wc.loadURL(student)
}

if(!app.requestSingleInstanceLock())app.quit()
else{
  app.on('second-instance',show)
  app.on('activate',show)
  app.on('before-quit',()=>{
    quitting=true
    clearTimeout(timer)
    live.close()
    closeServers()
    tray?.destroy()
  })
  app.whenReady().then(start).catch(error=>{
    if(smoke){console.error(error);app.exit(1);return}
    if(!quitting)dialog.showErrorBox('Bridge','Learn açılamadı. İnternet bağlantını kontrol edip tekrar dene.')
    app.quit()
  })
}
