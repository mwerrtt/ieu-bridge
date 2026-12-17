import {launchBrowser} from './browser.ts'
import {origin, save} from './data.ts'
import type {Page} from 'playwright-core'

import {student,readOverview,inspect} from './collect.ts'

export async function collect(page:Page){
  return readOverview({
    navigate:url=>page.goto(url,{waitUntil:'domcontentloaded',timeout:30000}),
    active:()=>!page.isClosed()&&page.url().split(/[?#]/)[0]===student,
    inspect:kind=>page.evaluate(inspect,kind)
  })
}
export async function sync(){
  const browser=await launchBrowser()
  try{
    const ctx=await browser.newContext({locale:'tr-TR',timezoneId:'Europe/Istanbul',acceptDownloads:false})
    const page=await ctx.newPage()
    await login(page)
    const data=await collect(page)
    save(data)
    return data
  }finally{await browser.close()}
}

export async function login(page:Page){
    console.error('Açılan geçici Learn penceresinde IEULearn’e giriş yap. Türkçe arayüzü kullan. En fazla 5 dakika beklenir.')
    await page.goto(origin+'/student',{waitUntil:'domcontentloaded'})
    if(new URL(page.url()).pathname==='/login'){
      const tr=page.locator('a[href*="lang=tr"]:visible')
      if(await tr.count())await tr.first().click()
    }
    await page.waitForURL(u=>u.origin===origin&&u.pathname==='/student',{timeout:300000})
}
