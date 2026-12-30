import {build} from 'esbuild'
import fs from 'node:fs'
import {landscape} from './landscape.mjs'
fs.mkdirSync('dist',{recursive:true})
const projectLicense=fs.readFileSync('LICENSE','utf8').replaceAll('\r\n','\n')
const licenses=['react','react-dom','scheduler','lucide-react'].map(name=>{
  const text=fs.readFileSync('node_modules/'+name+'/LICENSE','utf8').replaceAll('\r\n','\n')
  return name+'\n'+text
}).join('\n')
const notices='StarDaily\n'+projectLicense+'\nBundled browser dependencies\n'+licenses
const attribution='/*! '+notices.replaceAll('*/','* /')+'*/\n'
const css=fs.readFileSync('src/style.css','utf8')
const mark=fs.readFileSync('public/mark.svg','utf8')
const view=landscape()
const script=attribution+(await build({entryPoints:['src/main.tsx'],bundle:true,minify:true,format:'iife',platform:'browser',
  jsx:'automatic',legalComments:'inline',write:false,target:'es2022',define:{'process.env.NODE_ENV':'"production"'}})).outputFiles[0].text
const html=`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>StarDaily · 星选日报</title><meta name="referrer" content="no-referrer"><link rel="icon" href="mark.svg"><link rel="stylesheet" href="style.css"></head><body><div id="root"></div><script src="app.js"></script></body></html>`
for(const [name,value] of Object.entries({'index.html':html,'app.js':script,'mark.svg':mark,'horizon.svg':view,'style.css':css}))
  fs.writeFileSync('dist/'+name,value)
const svgURL=svg=>'data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64')
const inline=html.replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css.replaceAll('horizon.svg',svgURL(view)).replaceAll('mark.svg',svgURL(mark))+'</style>')
  .replace('href="mark.svg"','href="'+svgURL(mark)+'"')
  .replace('<script src="app.js"></script>',()=>'<script>'+script.replace(/<\/script/gi,'<\\/script')+'</script>')
fs.writeFileSync('dist/demo.html',inline)
console.log('Built StarDaily + offline demo.')
