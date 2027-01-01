import {build} from 'esbuild'
import fs from 'node:fs'
fs.mkdirSync('dist',{recursive:true})
const read=file=>fs.readFileSync(file,'utf8').replaceAll('\r\n','\n')
const {version}=JSON.parse(read('package.json'))
const bundle=await build({entryPoints:['src/main.tsx'],bundle:true,minify:true,format:'iife',platform:'browser',
  jsx:'automatic',legalComments:'inline',metafile:true,write:false,target:'es2022',
  define:{'process.env.NODE_ENV':'"production"',__VERSION__:JSON.stringify(version)}})
const packages=new Set(Object.keys(bundle.metafile.inputs).flatMap(file=>{
  const name=file.match(/^node_modules\/((?:@[^/]+\/)?[^/]+)\//)?.[1]
  return name?[name]:[]
}))
const licenses=[...packages].sort().map(name=>name+'\n'+read('node_modules/'+name+'/LICENSE')).join('\n')
const notices='StarDaily\n'+read('LICENSE')+'\nBundled browser dependencies\n'+licenses
const script='/*! StarDaily v'+version+'\n'+notices.replaceAll('*/','* /')+'*/\n'+bundle.outputFiles[0].text
const css=read('src/style.css'), mark=read('public/mark.svg')
// Set the theme before first paint. The same entry point mounts React after parsing.
const html=`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>StarDaily · 星选日报</title><meta name="referrer" content="no-referrer"><link rel="icon" href="mark.svg"><link rel="stylesheet" href="style.css"><script src="app.js"></script></head><body><div id="root"></div></body></html>`
for(const [name,value] of Object.entries({'index.html':html,'app.js':script,'mark.svg':mark,'style.css':css}))
  fs.writeFileSync('dist/'+name,value)
const inline=html.replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>')
  .replace('href="mark.svg"','href="data:image/svg+xml;base64,'+Buffer.from(mark).toString('base64')+'"')
  .replace('<script src="app.js"></script>',()=>'<script>'+script.replace(/<\/script/gi,'<\\/script')+'</script>')
  .replace('<title>',`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; connect-src 'none'; form-action 'none'; base-uri 'none'"><title>`)
fs.writeFileSync('dist/demo.html',inline)
console.log('Built StarDaily v'+version+' + offline demo.')
