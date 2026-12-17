import {build,kinds,origin,type Kind,type Row,type Rows} from './data.ts'

export const student=origin+'/student'
export type View={rows:Row[],empty:boolean}
export type Reader={
  navigate:(url:string)=>Promise<unknown>
  inspect:(kind:Kind)=>Promise<View>
  active:()=>boolean
}

// Runs inside the Learn document. Only visible labels and same-origin links leave it.
export function inspect(kind:Kind):View{
  const selectors={
    courses:'a[href*="/student/courses/"]',
    assignments:'a[href*="/student/assignment/"]',
    tests:'a[href*="/student/exam-view"]',
    announcements:'a[href*="#announcements"]:not([href$="/student#announcements"]):not([href="#announcements"]),a[href*="/student?ann="]:not([href$="#"])'
  }
  const rows:Row[]=[]
  for(const a of document.querySelectorAll<HTMLAnchorElement>(selectors[kind])){
    if(!a.getClientRects().length||getComputedStyle(a).visibility==='hidden')continue
    const u=new URL(a.href)
    if(u.origin!==location.origin)continue
    let text=(a.innerText||a.getAttribute('aria-label')||a.textContent||'').trim()
    if(kind==='courses'&&!/^\d{4}-\d+\s/.test(text))continue
    if(kind==='tests'){
      const tr=a.closest('tr')
      if(!tr)continue
      text=Array.from(tr.querySelectorAll('td')).slice(0,5).map(c=>c.innerText).join(' · ')
    }
    if(kind==='announcements'&&(text.length<=18||/okunmamış duyuru yok/i.test(text)))continue
    rows.push({path:u.pathname+u.search+(kind==='tests'?'':u.hash),text})
  }
  const empty=kind==='assignments'&&location.hash==='#assignments'&&
    document.body.innerText.split('\n').some(s=>/^(?:henüz )?(?:atanmış |kayıtlı )?ödev(?:iniz)? (?:yok(?:tur)?|bulunmamaktadır|bulunamadı)[.!]?$/i.test(s.trim()))
  return {rows,empty}
}

export async function readOverview(reader:Reader){
  const rows:Rows={courses:[],assignments:[],tests:[],announcements:[]}
  const hashes={courses:'',assignments:'#assignments',tests:'#exams',announcements:'#announcements'}
  const missed:Kind[]=[]
  let empty=false
  for(const kind of kinds){
    try{
      await reader.navigate(student+hashes[kind])
      const until=Date.now()+18000
      while(reader.active()){
        const view=await reader.inspect(kind)
        if(view.rows.length||view.empty){
          rows[kind]=view.rows
          if(kind==='assignments')empty=view.empty&&!view.rows.length
          break
        }
        if(Date.now()>=until)throw Error('Liste okunamadı')
        await new Promise(resolve=>setTimeout(resolve,300))
      }
      if(!reader.active())throw Error('Learn oturumu sona erdi.')
      if((kind==='tests'||kind==='announcements')&&!build(rows)[kind].length)missed.push(kind)
    }catch(error){
      if(!reader.active()||kind==='courses'||kind==='assignments')throw error
      missed.push(kind)
    }
  }
  const data=build(rows,missed.length?'overview; unavailable: '+missed.join(', '):'overview')
  if(!data.courses.length||(!empty&&!data.assignments.some(x=>x.course&&x.dueAt&&x.status!=='unknown')))
    throw Error('Liste eksik veya görünüm değişmiş. Türkçe öğrenci ekranını kontrol et.')
  return data
}
