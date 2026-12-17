import {test} from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {createServer} from 'node:http'
import {panel} from '../panel.ts'

test('Takvim aboneliği yeni tarihi aynı kimlikle sunar ve gizli adresi korur',async t=>{
  let dueAt='2026-11-10T17:00:00+03:00'
  const api=createServer((req,res)=>{
    if(req.url!=='/v1/assignments'||req.headers.authorization!=='Bearer fixture')return res.writeHead(403).end()
    res.end(JSON.stringify({capturedAt:'2026-11-10T12:00:00Z',items:[
      {dueAt,course:'ABC 101',title:'Ödev, bir\r\nEND:VEVENT',url:'https://learn.ieu.edu.tr/student/assignment/3'},
      {dueAt:null,title:'Saat yok',url:'https://learn.ieu.edu.tr/student/assignment/4'}
    ]}))
  })
  api.listen(0,'127.0.0.1')
  await once(api,'listening')
  t.after(()=>{api.close();api.closeAllConnections()})
  const addr=api.address()
  assert.ok(addr&&typeof addr!=='string')
  const ui=await panel('fixture',false,addr.port)
  t.after(()=>ui.close())
  const {origin,hash}=new URL(ui.url)
  const link=origin+'/v1/calendar-link'
  assert.equal((await fetch(link)).status,403)
  const {url}=await (await fetch(link,{headers:{Authorization:'Bearer '+hash.slice(1)}})).json()
  assert.equal((await fetch(url+'x')).status,403)
  assert.equal((await fetch(url,{headers:{Origin:'https://example.org'}})).status,403)
  const first=await (await fetch(url)).text()
  assert.equal(first.match(/^END:VEVENT/gm)?.length,1)
  assert.match(first,/DTSTART:20261110T140000Z/)
  dueAt='2026-11-11T10:30:00+03:00'
  const second=await (await fetch(url)).text()
  assert.match(second,/DTSTART:20261111T073000Z/)
  assert.equal(first.match(/UID:.+/)?.[0],second.match(/UID:.+/)?.[0])
})
