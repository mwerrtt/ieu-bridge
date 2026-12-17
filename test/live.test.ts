import {test} from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {launchBrowser} from '../browser.ts'
import {api} from '../app.ts'
import {session} from '../auto.ts'
import {origin,build} from '../data.ts'
import {collect} from '../sync.ts'

test('TCP üzerinden anahtar, ayrı oturumlar, kesinti ve çıkış',async t=>{
  const a=session(), b=session()
  const start=async (live:ReturnType<typeof session>,key:string)=>{
    const server=api('unused',key,live)
    server.listen(0,'127.0.0.1')
    await once(server,'listening')
    t.after(()=>{server.close();server.closeAllConnections()})
    const addr=server.address()
    if(!addr||typeof addr==='string')throw Error()
    return (token=key,path='courses')=>fetch('http://127.0.0.1:'+addr.port+'/v1/'+path,
      {headers:token?{authorization:'Bearer '+token}:{}})
  }
  const first=await start(a,'first'),second=await start(b,'second')
  assert.equal((await first('')).status,401)
  assert.equal((await second('first')).status,401)
  assert.equal((await first()).status,503)
  const load=async (text:string)=>build({courses:[{path:'/student/courses/1',text}],tests:[],assignments:[],announcements:[]})
  await a.refresh(()=>load('A'),()=>true)
  await b.refresh(()=>load('B'),()=>true)
  assert.equal((await (await first()).json()).items[0].text,'A')
  assert.equal((await (await second()).json()).items[0].text,'B')
  await a.refresh(async()=>{throw Error()},()=>true)
  assert.equal((await (await first()).json()).state,'stale')
  await a.refresh(()=>load('C'),()=>false)
  assert.equal((await first()).status,503)
  await b.refresh(async()=>{b.close();return load('D')},()=>true)
  assert.equal(b.status().state,'closed')
  assert.equal((await second()).status,503)
})

test('Tarayıcı ile örnek öğrenci ekranında art arda iki okuma',async t=>{
  const browser=await launchBrowser(true)
  t.after(()=>browser.close())
  const page=await browser.newPage()
  await page.route('**/*',route=>route.fulfill({contentType:'text/html',body:`
    <a href="/student/courses/1">2026-1 ABC 100</a>
    <div id="assignments"><a href="/student/assignment/1">Deneme 2026-1 ABC 100 Son teslim 21 Ara 2026, 13:00 Bekliyor</a></div>
    <table id="exams"><tr><td><a href="/student/exam-view?id=1&course=1">Quiz</a></td></tr></table>
    <div id="announcements"><a href="/student?ann=1">Ders hakkında yeni duyuru</a></div>
    <script>
    function render(){for(const el of document.querySelectorAll('[id]'))el.hidden=location.hash!=='#'+el.id}
    onhashchange=render;render()
    </script>`}))
  await page.goto(origin+'/student')
  for(let i=0;i<2;i++){
    const data=await collect(page)
    assert.equal(data.assignments[0].status,'pending')
    assert.equal(data.tests.length,1)
    assert.equal(data.announcements.length,1)
  }
})

test('Panel erişim anahtarı, liste geçişleri ve sayfayı yeniden yükleme',async t=>{
  const {panel}=await import('../panel.ts')
  const ui=await panel('test-only',false)
  t.after(()=>ui.close())
  const url=new URL(ui.url)
  assert.equal((await fetch(url.origin+'/v1/status')).status,403)
  const browser=await launchBrowser(true)
  t.after(()=>browser.close())
  const page=await browser.newPage()
  await page.route('**/v1/*',route=>{
    assert.equal(route.request().headers().authorization,'Bearer '+url.hash.slice(1))
    const name=new URL(route.request().url()).pathname.split('/').pop()
    const now=new Date().toISOString()
    return route.fulfill({json:name==='status'?{state:'ready',capturedAt:now,nextSyncAt:now}:
      {scope:'overview',count:1,items:[{text:name+' <b>deneme</b>',status:'pending',dueAt:'2099-12-20T23:59:00+03:00',url:origin+'/student'}]}})
  })
  await page.goto(ui.url)
  await page.waitForSelector('article a',{timeout:5000})
  assert.equal(page.url(),url.origin+'/')
  assert.match(await page.locator('article.pending .badge').innerText(),/gün kaldı/)
  const examples=await page.evaluate(`(()=>{
    const now=Date.parse('2026-12-17T23:30:00+03:00')
    return ['17T23:50','18T00:30','20T12:00','16T20:00','17T23:30'].map(t=>
      countdown({status:'pending',dueAt:'2026-12-'+t+':00+03:00'},now))
  })()`)
  assert.deepEqual(examples,['Bugün, 20 dk kaldı','Yarın, 1 sa kaldı','3 gün kaldı','1 gün gecikti','Süre doldu'])
  assert.equal(await page.locator('article b').count(),0)
  await page.click('#export')
  const [file]=await Promise.all([page.waitForEvent('download',{timeout:5000}),page.locator('#options button').first().click()])
  const {readFileSync}=await import('node:fs')
  const cal=readFileSync(await file.path(),'utf8')
  assert.match(cal,/DTSTART:20991220T205900Z/)
  assert.equal(cal.match(/BEGIN:VEVENT/g)?.length,1)
  assert.ok(cal.split('\r\n').every(line=>Buffer.byteLength(line)<=75))
  await page.getByRole('button',{name:/Duyurular/}).click()
  assert.match(await page.locator('article a').innerText(),/^announcements/)
  await page.reload()
  await page.waitForSelector('article a',{timeout:5000})
})
