import {build} from 'esbuild'
import {mkdir,copyFile,writeFile,readFile} from 'node:fs/promises'
const {version}=JSON.parse(await readFile('package.json','utf8'))
await mkdir('out',{recursive:true})
await build({entryPoints:['desktop/main.ts'],bundle:true,platform:'node',format:'esm',
  external:['electron'],outfile:'out/main.mjs',target:'node24'})
await copyFile('panel.html','out/panel.html')
await copyFile('desktop/icon.png','out/icon.png')
await writeFile('out/package.json',JSON.stringify({name:'ieu-bridge',productName:'IEU Bridge',version,
  main:'main.mjs',author:'mwerrtt',description:'IEULearn ders ajandası'}))
