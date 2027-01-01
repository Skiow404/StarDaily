import {readFileSync,readdirSync,lstatSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {existsSync} from 'node:fs'
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).split('\0').filter(Boolean)
function list(dir=''){
  return readdirSync(dir||'.',{withFileTypes:true}).flatMap(e=>{
    if(!dir&&['.git','node_modules','dist','data'].includes(e.name))return []
    const f=dir+e.name
    return e.isDirectory()?list(f+'/'):[f]
  })
}
const files=existsSync('.git')?git('ls-files','-z','--cached','--others','--exclude-standard'):list()
const patterns=[
 /(?:[A-Z]:[\\/]+(?:Users|Projects|Documents|Repos|Downloads)[\\/]|\/(?:Users|home)\/[^/\s]+\/)/i,
 /(?:gh[pousr]_[a-z0-9_]{24,}|github_pat_[a-z0-9_]{32,}|sk-[a-z0-9_-]{32,}|AKIA[A-Z0-9]{16})/i,
 /-----BEGIN [A-Z ]*PRIVATE KEY-----|https?:\/\/[^/\s@]+:[^/\s@]+@/,
 /(?:appgprj_[0-9a-z]{10,}|[a-z0-9-]+\.chatgpt\.site|authorization\s*:\s*bearer\s+[a-z0-9.=_-]{8,})/i
]
const issues=[]
function scan(file,output=false){
  if(!output&&!/^(?:(?:src|tests|examples|scripts)\/[\w.-]+\.(?:tsx?|mjs|css)|public\/mark\.svg|docs\/(?:[\w.-]+\.md|images\/(?:sunrise\.svg|(?:desktop|mobile)(?:-dark)?\.png))|(?:package(?:-lock)?|tsconfig)\.json|Start\.cmd|LICENSE|[A-Z.-]+\.md|\.gitignore|\.gitattributes|\.npmrc)$/.test(file))issues.push('Unexpected file: '+file)
  const info=lstatSync(file)
  if(!info.isFile()||info.size>2_000_000){issues.push('Unexpected size or link: '+file);return}
  if(file.endsWith('.png'))return
  const value=readFileSync(file,'utf8')
  if(patterns.some(p=>p.test(value)))issues.push('Review required: '+file)
  if(file==='dist/app.js'||file==='dist/demo.html'){
    const content=value.replaceAll('\r\n','\n')
    for(const name of ['StarDaily','react','react-dom','scheduler']){
      const path=name==='StarDaily'?'LICENSE':'node_modules/'+name+'/LICENSE'
      const license=readFileSync(path,'utf8').replaceAll('\r\n','\n')
      if(!license.trim()||!content.includes(name+'\n'+license))issues.push('Missing license: '+name+' in '+file)
    }
  }
}
for(const f of files)scan(f)
for(const f of ['dist/app.js','dist/demo.html','dist/index.html','dist/style.css','dist/mark.svg'])scan(f,true)
const pkg=JSON.parse(readFileSync('package.json')),lock=JSON.parse(readFileSync('package-lock.json'))
if(pkg.version!==lock.version || pkg.version!==lock.packages[''].version ||
   !readFileSync('src/github.ts','utf8').includes('StarDaily-Local/'+pkg.version) ||
   !['dist/demo.html','dist/app.js'].every(f=>readFileSync(f,'utf8').includes('StarDaily v'+pkg.version)))issues.push('Version mismatch')
for(const v of Object.values(lock.packages)){
  if(v.resolved&&(!v.integrity||new URL(v.resolved).origin!=='https://registry.npmjs.org'))issues.push('Review package source')
}
if(issues.length){console.error(issues.join('\n'));process.exitCode=1}
else console.log('PASS · '+files.length+' source files and 5 build outputs. Review screenshots and history separately.')
