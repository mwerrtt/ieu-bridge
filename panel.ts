import {createServer} from 'node:http'
import {randomBytes} from 'node:crypto'
import {execFile} from 'node:child_process'
import {readFile} from 'node:fs/promises'
import {calendar} from './calendar.ts'
import {once} from 'node:events'

export async function panel(token:string,open=true,apiPort=8741){
  const key=randomBytes(32).toString('hex')
  const feed='/feed/'+randomBytes(32).toString('hex')+'.ics'
  const template=new URL('./panel.html',import.meta.url)
  const server=createServer(async(req,res)=>{
    res.setHeader('Cache-Control','no-store')
    res.setHeader('Referrer-Policy','no-referrer')
    res.setHeader('Content-Security-Policy',"default-src 'none'; connect-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'")
    if(req.method!=='GET'||req.headers.host!=='127.0.0.1:'+req.socket.localPort||req.headers.origin||
       !['none','same-origin'].includes(String(req.headers['sec-fetch-site']??'none'))){
      res.writeHead(403).end();return
    }
    if(req.url==='/'){
      try{
        const html=await readFile(template)
        res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(html)
      }catch{res.writeHead(503).end('Panel okunamadı. Sayfayı yenile.')}
      return
    }
    const subscription=req.url===feed
    if(!subscription&&(req.headers.authorization!=='Bearer '+key||!/^\/v1\/(status|pending|courses|tests|assignments|announcements|calendar-link)$/.test(req.url??''))){
      res.writeHead(403).end();return
    }
    if(req.url==='/v1/calendar-link'){
      res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify({url:'http://'+req.headers.host+feed}))
      return
    }
    try{
      const path=subscription?'/v1/assignments':req.url
      const r=await fetch('http://127.0.0.1:'+apiPort+path,{headers:{Authorization:'Bearer '+token},redirect:'error',signal:AbortSignal.timeout(4000)})
      if(subscription){
        if(!r.ok){res.writeHead(503).end();return}
        const result=await r.json()
        const ics=calendar({assignments:result.items,capturedAt:result.capturedAt})
        res.writeHead(200,{'Content-Type':'text/calendar; charset=utf-8'}).end(ics)
        return
      }
      res.writeHead(r.status,{'Content-Type':'application/json'}).end(await r.text())
    }catch{res.writeHead(502).end()}
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const addr=server.address()
  if(!addr||typeof addr==='string')throw Error('Panel açılamadı')
  const url='http://127.0.0.1:'+addr.port+'/#'+key
  if(open){
    const command=process.platform==='darwin'?'open':process.platform==='win32'?'rundll32':'xdg-open'
    execFile(command,command==='rundll32'?['url.dll,FileProtocolHandler',url]:[url],err=>{
      if(err)console.log('Kişisel panel bağlantın',url)
    })
  }
  return {url,close(){server.close();server.closeAllConnections()}}
}
