import {createHash} from 'node:crypto'
import type {Snapshot} from './data.ts'

const utc=(s:string)=>new Date(s).toISOString().replace(/[-:]/g,'').split('.')[0]+'Z'
const escapeText=(s:string)=>s.replace(/\\/g,'\\\\').replace(/\r\n?|\n/g,'\\n').replace(/[,;]/g,c=>'\\'+c)
function fold(s:string){
  let out='', size=0
  for(const c of s){
    const bytes=Buffer.byteLength(c)
    if(size+bytes>75){out+='\r\n ';size=1}
    out+=c;size+=bytes
  }
  return out
}

export function calendar(data:Pick<Snapshot,'assignments'|'capturedAt'>){
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Bridge//Ogrenci//TR','CALSCALE:GREGORIAN','X-WR-CALNAME:Bridge Ödevleri','REFRESH-INTERVAL;VALUE=DURATION:PT15M']
  for(const x of data.assignments){
    if(!x.dueAt || !/^https:\/\/learn\.ieu\.edu\.tr\/student\/assignment\/\d+$/.test(x.url))continue
    const uid=createHash('sha256').update(x.url).digest('hex')
    const done=['graded','submitted'].includes(x.status)
    const name=[x.course,x.title].filter(Boolean).join(' · ')
    lines.push('BEGIN:VEVENT','UID:'+uid+'@bridge.local','DTSTAMP:'+utc(data.capturedAt),
      'LAST-MODIFIED:'+utc(data.capturedAt),'DTSTART:'+utc(x.dueAt),
      'SUMMARY:'+escapeText((done?'✓ ':'')+name),'URL:'+x.url,'TRANSP:TRANSPARENT','END:VEVENT')
  }
  return [...lines,'END:VCALENDAR',''].map(fold).join('\r\n')
}
