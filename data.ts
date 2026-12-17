import {readFileSync, mkdirSync, renameSync, writeFileSync} from 'node:fs'
import {resolve,dirname} from 'node:path'
export const origin='https://learn.ieu.edu.tr'
export const defaultFile=resolve(import.meta.dirname,'.local/data.json')
export type Row={path:string,text:string}
export type Kind='courses'|'assignments'|'tests'|'announcements'
export const kinds:Kind[]=['courses','assignments','tests','announcements']
export type Rows=Record<Kind,Row[]>
const months='oca şub mar nis may haz tem ağu eyl eki kas ara'.split(' ')
const clean=(s:string)=>s.replace(/\s+/g,' ').trim()
function parseDate(date:string){
  const m=date.match(/^(\d{1,2}) (\p{L}+) (\d{4}),? (\d\d?):(\d\d)$/u)
  if(!m)return null
  const [,d,mon,y,h,min]=m
  const month=months.indexOf(mon.toLocaleLowerCase('tr').slice(0,3))+1
  if(!month||+d<1||+d>new Date(Date.UTC(+y,month,0)).getUTCDate()||+h>23||+min>59)return null
  return y+'-'+String(month).padStart(2,'0')+'-'+d.padStart(2,'0')+'T'+h.padStart(2,'0')+':'+min+':00+03:00'
}
export function parseAssignment(r:Row){
  const label=clean(r.text)
  const course=label.match(/\b\d{4}-\d+\s+([A-ZÇĞİÖŞÜ]{2,8})\s*(\d{3,4}[A-Z]?)\b/u)
  const due=label.match(/Son teslim\s*:?\s*(\d{1,2} \p{L}+ \d{4},? \d\d?:\d\d)/iu)
  const dueAt=due?parseDate(due[1]):null
  const tail=label.slice(due?due.index!+due[0].length:0).trim().toLocaleLowerCase('tr')
  const status=/değerlendirildi|notlandırıldı/.test(tail)?'graded':
    /gönderildi|teslim edildi/.test(tail)?'submitted':
    /gecikti|süresi doldu/.test(tail)?'late':
    /kaldı|bekleyen|bekliyor|bugün|yarın/.test(tail)?'pending':'unknown'
  return {title:label.slice(0,course?.index??due?.index??label.length).trim()||label,
    course:course?course[1]+' '+course[2]:null,dueAt,status,url:origin+r.path,
    ...(!dueAt||status==='unknown'?{sourceText:label}:{})}
}
const paths:Record<Kind,RegExp>={
  courses:/^\/student\/courses\/\d+$/,
  assignments:/^\/student\/assignment\/\d+$/,
  tests:/^\/student\/exam-view\?id=\d+&course=\d+$/,
  announcements:/^\/student(?:\/courses\/\d+#announcements|\?ann=\d+|#announcements)$/
}
export function build(rows:Rows,scope='overview',capturedAt=new Date().toISOString()){
  function unique(key:Kind){
    const result=new Map<string,Row>()
    for(const {path,text} of rows[key]){
      if(!paths[key].test(path)||!clean(text))continue
      const label=clean(text)
      result.set(key==='announcements'?path+' '+label:path,{path,text:label})
    }
    return [...result.values()]
  }
  const links=(key:Kind)=>unique(key).map(({text,path})=>({text,url:origin+path}))
  const assignments=unique('assignments').map(parseAssignment)
    .sort((a,b)=>(a.dueAt??'Z').localeCompare(b.dueAt??'Z'))
  return {scope,capturedAt,courses:links('courses'),assignments,tests:links('tests'),announcements:links('announcements')}
}
export type Snapshot=ReturnType<typeof build>
export function save(data:Snapshot,file=defaultFile){
  mkdirSync(dirname(file),{mode:0o700,recursive:true})
  const tmp=file+'.'+process.pid+'.tmp'
  writeFileSync(tmp,JSON.stringify(data,null,2),{mode:0o600,flag:'wx'})
  renameSync(tmp,file)
}
export function read(file=defaultFile):Snapshot {
  return JSON.parse(readFileSync(file,'utf8'))
}
export function select(data:Snapshot,key:Kind|'pending'){
  const items=key==='pending'?data.assignments.filter(x=>x.status==='pending'):data[key]
  return {capturedAt:data.capturedAt,scope:data.scope,count:items.length,items}
}
