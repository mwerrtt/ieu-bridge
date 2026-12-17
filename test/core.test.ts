import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,statSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {once} from 'node:events'
import {Duplex} from 'node:stream'
import {build,parseAssignment,save,read,select} from '../data.ts'
import {api,createMcp} from '../app.ts'
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {InMemoryTransport} from '@modelcontextprotocol/sdk/inMemory.js'
const row=(text:string,id=1)=>({path:'/student/assignment/'+id,text:'Örnek Grup 2026-1 ABC 100 Deneme 1 Son teslim '+text})
const a=row('20 Ara 2026, 23:59 3 gün kaldı')
const b=row('19 Ara 2026, 12:00 2 gün kaldı',2)
const demo=build({courses:[{path:'/student/courses/42',text:'2026-1 ABC 100 Deneme 1'}],
  assignments:[a,b,a,row('15 Ara 2026, 12:10 Gönderildi',3),{path:'https://example.org',text:'x'}],
  announcements:[{path:'/student/courses/42#announcements',text:'Ders duyurusu'}],
  tests:[{path:'/student/exam-view?id=10&course=42',text:'Alıştırma'}]})
test('Tarih, ders kodu ve İstanbul saati',()=>{
  const parsed=parseAssignment(a)
  assert.equal(parsed.dueAt,'2026-12-20T23:59:00+03:00')
  assert.equal(parsed.course,'ABC 100')
  assert.equal(parsed.title,'Örnek Grup')
})
test('Belirsiz tarihe veya duruma tahmin eklemez',()=>{
  const item=parseAssignment(row('31 Şub 2026, 12:00 Belirsiz'))
  assert.equal(item.dueAt,null)
  assert.equal(item.status,'unknown')
  assert.ok(item.sourceText)
})
test('Teslim edilen, geciken ve değerlendirilen ayrılır',()=>{
  for(const [text,status] of [['Gönderildi','submitted'],['Gecikti','late'],['Değerlendirildi','graded']]){
    assert.equal(parseAssignment(row('09 Eyl 2026, 09:01 '+text)).status,status)
  }
})
test('Yinelenen ve dış bağlantılar elenir, bekleyenler sıralanır',()=>{
  assert.equal(demo.assignments.length,3)
  assert.equal(select(demo,'pending').count,2)
  assert.ok(demo.assignments[1].url.endsWith('/2'))
  for(const key of ['tests','courses','announcements'] as const)assert.equal(demo[key].length,1)
})
function temporary(t:any){
  const dir=mkdtempSync(join(tmpdir(),'ieu-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  return join(dir,'data.json')
}
test('Yerel HTTP salt okunur ve yalnız yerel istemciye açık',async t=>{
  const file=temporary(t)
  const server=api(file,'test')
  // Feed raw HTTP through Node's HTTP parser without opening a TCP port.
  async function call(method='GET',path='/v1/pending',headers=''){
    let output=''
    const socket=new Duplex({read(){},write(chunk,enc,cb){output+=chunk.toString();cb()}})
    Object.defineProperty(socket,'localPort',{value:8741})
    const done=once(socket,'finish')
    server.emit('connection',socket)
    socket.push(method+' '+path+' HTTP/1.0\r\nHost: 127.0.0.1:8741\r\nAuthorization: Bearer test\r\n'+headers+'Connection: close\r\n\r\n')
    await done
    socket.destroy()
    return {status:Number(output.split(' ')[1]),body:JSON.parse(output.split('\r\n\r\n')[1])}
  }
  assert.equal((await call()).status,503)
  save(demo,file)
  if(process.platform!=='win32')assert.equal(statSync(file).mode&0o777,0o600)
  assert.deepEqual(read(file),demo)
  assert.deepEqual((await call()).body,select(demo,'pending'))
  assert.equal((await call('POST')).status,405)
  assert.equal((await call('GET','/v1/pending','Origin: https://example.org\r\n')).status,403)
  assert.equal((await call('GET','/v1/pending/x')).status,404)
})
test('MCP istemcisi beş aracı bulur ve listeyi okur',async t=>{
  const file=temporary(t)
  const [a,b]=InMemoryTransport.createLinkedPair()
  const server=await createMcp(file)
  const client=new Client({name:'test',version:'1'})
  await server.connect(a)
  await client.connect(b)
  t.after(async()=>{await client.close();await server.close()})
  assert.equal((await client.listTools()).tools.length,5)
  assert.equal((await client.callTool({name:'list_courses',arguments:{}})).isError,true)
  save(demo,file)
  const res=await client.callTool({name:'list_pending',arguments:{}})
  assert.deepEqual(JSON.parse((res.content as any)[0].text),select(demo,'pending'))
})
