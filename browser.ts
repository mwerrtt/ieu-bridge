import {chromium,firefox} from 'playwright-core'
import {existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createRequire} from 'node:module'
import {dirname,join} from 'node:path'

export async function launchBrowser(headless=false,choice=process.env.IEU_BROWSER||'auto'){
  if(!['auto','firefox','chrome','edge'].includes(choice))throw Error('IEU_BROWSER için auto, firefox, chrome veya edge seç.')
  if(choice==='auto'||choice==='firefox'){
    if(!existsSync(firefox.executablePath())){
      console.log('İlk kullanım için Playwright Firefox indiriliyor…')
      const root=dirname(createRequire(import.meta.url).resolve('playwright-core/package.json'))
      try{
        execFileSync(process.execPath,[join(root,'cli.js'),'install','firefox'],{stdio:'inherit',env:{...process.env,PLAYWRIGHT_SKIP_BROWSER_GC:'1',PLAYWRIGHT_DOWNLOAD_CONNECTION_TIMEOUT:'120000'}})
      }catch{
        if(!existsSync(firefox.executablePath())&&choice==='firefox')throw Error('Firefox indirilemedi. İnternet bağlantısını kontrol et.')
      }
    }
    try{return await firefox.launch({headless})}
    catch(e){if(choice==='firefox')throw e}
  }
  for(const channel of choice==='auto'?['msedge','chrome']:[choice==='edge'?'msedge':'chrome']){
    try{return await chromium.launch({channel,headless})}catch(e){if(choice!=='auto')throw e}
  }
  throw Error('Tarayıcı açılamadı. Firefox indirmesini veya Edge ve Chrome kurulumunu kontrol et.')
}
