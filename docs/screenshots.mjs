import {launchBrowser} from '../browser.ts'
import {panel} from '../panel.ts'

// Synthetic fixture. No account, API token or local snapshot is used.
const demo=[
  [3,'ART 105','Renk ve kompozisyon','graded'],
  [6,'ENG 102','Makale özeti','late'],
  [8,'CS 204','Algoritma analizi','submitted'],
  [10,'DES 101','Tipografi eskizleri','pending'],
  [10,'ENG 102','Kısa sunum taslağı','pending'],
  [11,'CS 204','Ağaçlarda arama','pending'],
  [13,'MATH 201','Lineer cebir problem seti','pending'],
  [16,'ART 105','Kampüs fotoğraf serisi','pending'],
  [18,'CS 204','Dönem projesi raporu','pending'],
  [22,'DES 101','Portfolyo teslimi','pending']
].map(([d,course,title,status],i)=>({course,title,status,url:'https://learn.ieu.edu.tr/student/assignment/'+(i+1),
  dueAt:'2026-11-'+String(d).padStart(2,'0')+'T'+(i%2?'17:00':'23:59')+':00+03:00'}))
const ui=await panel('unused',false)
const browser=await launchBrowser(true)
try{
 const page=await browser.newPage({viewport:{width:1440,height:970},deviceScaleFactor:1.5,colorScheme:'light',reducedMotion:'reduce'})
 const capturedAt='2026-11-10T13:30:00+03:00'
 await page.clock.setFixedTime(new Date(capturedAt))
 await page.route('**/v1/*',route=>{
   const path=new URL(route.request().url()).pathname
   const items=path.endsWith('assignments')?demo:[]
   return route.fulfill({json:path.endsWith('status')?{state:'ready',capturedAt,nextSyncAt:'2026-11-10T13:45:00+03:00'}:
     {items,count:items.length,capturedAt,scope:'overview'}})
 })
 await page.goto(ui.url)
 await page.waitForSelector('article .badge')
 await page.screenshot({path:'docs/agenda.png',animations:'disabled'})
 await page.emulateMedia({colorScheme:'dark',reducedMotion:'reduce'})
 await page.locator('#export').click()
 await page.locator('dialog').screenshot({path:'docs/calendar.png',animations:'disabled'})
 await page.locator('#close').click()
 await page.locator('#strip .today').click()
 await page.locator('.layout > section').screenshot({path:'docs/today.png',animations:'disabled'})
}finally{await browser.close();ui.close()}
