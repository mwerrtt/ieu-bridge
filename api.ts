import {createServer} from 'node:http'
import {randomBytes} from 'node:crypto'
import {kinds,read,select,defaultFile} from './data.ts'
import type {session} from './session.ts'
const names=[...kinds,'pending'] as const
export function api(file=defaultFile,token:string=randomBytes(32).toString("hex"),live?:ReturnType<typeof session>){
  return createServer((req,res)=>{
    res.setHeader('Content-Type','application/json; charset=utf-8')
    res.setHeader('Cache-Control','no-store')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Cross-Origin-Resource-Policy','same-origin')
    function send(code:number,value:unknown){res.writeHead(code);res.end(JSON.stringify(value))}
    if(req.headers.host!=='127.0.0.1:'+req.socket.localPort || req.headers.origin ||
       (req.headers['sec-fetch-site']&&!['none','same-origin'].includes(String(req.headers['sec-fetch-site']))))
      return send(403,{error:'Yalnız yerel erişim'})
    if(req.headers.authorization!=='Bearer '+token)return send(401,{error:'API anahtarı gerekli'})
    if(req.method!=='GET')return send(405,{error:'Salt okunur'})
    if(req.url==='/')return send(200,{routes:['/v1/status',...names.map(n=>'/v1/'+n)]})
    if(req.url==='/v1/status')return send(200,live?.status()??{state:'offline-copy'})
    const name=names.find(n=>req.url==='/v1/'+n)
    if(!name)return send(404,{error:'Bilinmeyen yol'})
    try{
      const result=select(live?live.read():read(file),name)
      send(200,live?{...result,state:live.status().state}:result)
    }catch{send(503,{error:'Veri hazır değil',state:live?.status().state})}
  })
}
