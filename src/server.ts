import {createServer} from 'node:http'
import {readFileSync,mkdirSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawn} from 'node:child_process'
import {openStore} from './storage.ts'
import type {Store} from './storage.ts'
import {examples} from '../examples/issues.ts'
import {isRepo,localDay,settings} from './types.ts'
import type {Snapshot} from './types.ts'
import {generate,inspect,PublicError} from './github.ts'

const root=fileURLToPath(new URL('../', import.meta.url))
export async function createApp(folder:string,transport:typeof fetch=fetch, args:string[]=[]) {
  mkdirSync(folder,{recursive:true})
  let timerPaused=args.includes('--demo')
  let library:Store|undefined
  const stores={
    get local(){return library??=openStore(join(folder,'library.sqlite'),'local')},
    demo:openStore(join(folder,'examples.sqlite'),'demo')
  }
  if(!(await stores.demo.read()).issues.length) stores.demo.resetExamples(examples())
  const assets=new Map(['/index.html','/app.js','/style.css','/mark.svg'].map(path=>[path,readFileSync(join(root,'dist',path))]))
  let busy=false, lastError='', attempted=''
  async function produce(){
    if(busy)throw new PublicError('正在生成，请稍后刷新。')
    busy=true
    try{
      const s=await stores.local.read()
      if(s.issues.some(i=>i.day===s.today))return
      const issue=await generate(s,transport)
      if(s.today!==localDay())throw new PublicError('日期已切换，请重新生成。')
      await stores.local.add(issue)
      lastError=''
    }catch(e){
      lastError=e instanceof PublicError?e.message:'生成未完成，请重试。'
      throw new PublicError(lastError)
    }finally{busy=false}
  }
  async function tick(){
    if(timerPaused || busy)return
    const {prefs,today,issues}=await stores.local.read()
    if(!prefs.auto || attempted===today || issues[0]?.day===today || new Date().toTimeString().slice(0,5)<prefs.time)return
    attempted=today
    await produce().catch(()=>{})
  }
  async function update(mode:Snapshot['mode'], body:Record<string,unknown>) {
    const store=stores[mode]
    if(body.action==='reset' && mode==='demo'){store.resetExamples(examples());return}
    if(body.action==='generate' && mode==='local')return produce()
    if(body.action==='prefs' && mode==='local'){
      if(busy)throw new PublicError('正在生成，请稍后保存。')
      let next
      try{next=settings(body.prefs)}catch(e){throw new PublicError((e as Error).message)}
      await store.configure(next)
      timerPaused=false
      attempted=''; lastError=''; return
    }
    const repo=body.repo
    if(!isRepo(repo))throw new PublicError('未知操作。')
    const {issues}=await store.read()
    // A repository can reappear with a different topic. Only trust stored issue data.
    // Undated requests from older clients and maintenance checks use the latest entry.
    const source=body.action==='vote'&&body.day!==undefined
      ?issues.find(i=>i.day===body.day)?.items
      :issues.flatMap(i=>i.items)
    const p=source?.find(x=>x.repo===repo)
    if(!p)throw new PublicError('未找到该项目。')
    if(body.action==='save' && typeof body.value==='boolean')return store.save(repo,body.value)
    if(body.action==='vote' && (body.value===null || body.value==='useful'||body.value==='less'))return store.vote(repo,p.topic,body.value)
    if(body.action==='check' && mode==='local')return store.review(repo,await inspect(p,transport))
    throw new PublicError('未知操作。')
  }
  const server=createServer(async(req,res)=>{
    const json=(code:number,value:unknown)=>{
      res.writeHead(code,{'Content-Type':'application/json; charset=utf-8'})
      res.end(JSON.stringify(value))
    }
    const host='127.0.0.1:'+req.socket.localPort
    res.setHeader('Cache-Control','no-store')
    res.setHeader('Content-Security-Policy',"default-src 'self'; connect-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'self'")
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Referrer-Policy','no-referrer')
    if(req.headers.host!==host || (req.headers.origin && req.headers.origin!=='http://'+host) ||
       req.headers['sec-fetch-site']==='cross-site' && req.headers['sec-fetch-mode']!=='navigate')return json(403,{error:'仅支持本机同源访问。'})
    try{
      const url=req.url??'/'
      const mode=url==='/api/demo'?'demo':url==='/api/local'?'local':null
      if(mode){
        if(req.method==='POST'){
          if(req.headers.origin!=='http://'+host || req.headers['content-type']!=='application/json')return json(403,{error:'不接受此请求。'})
          let raw=''
          req.setEncoding('utf8')
          for await (const c of req){ raw+=c; if(raw.length>8192)return json(413,{error:'内容过长。'}) }
          let payload
          try{payload=JSON.parse(raw)}catch{return json(400,{error:'格式无效。'})}
          if(!payload||typeof payload!=='object'||Array.isArray(payload))return json(400,{error:'格式无效。'})
          await update(mode,payload)
        }else if(req.method!=='GET')return json(405,{error:'请求方式无效。'})
        return json(200,{...await stores[mode].read(),...(timerPaused?{timerPaused}:{}),lastError:mode==='local'?lastError:''})
      }
      const path=['/','/demo','/local'].includes(url)?'/index.html':url
      const item=assets.get(path)
      if(!item||req.method!=='GET')return json(404,{error:'找不到该页面。'})
      if(path==='/mark.svg')res.setHeader('X-StarDaily-Timer',timerPaused?'paused':'active')
      res.setHeader('Content-Type',path.endsWith('.svg')?'image/svg+xml':path.endsWith('.css')?'text/css':path.endsWith('.js')?'text/javascript':'text/html; charset=utf-8')
      res.end(item)
    }catch(e){if(!res.headersSent)json(e instanceof PublicError?400:500,{error:e instanceof PublicError?e.message:'本地操作未完成。'})}
  })
  server.on('close',()=>{library?.close(); stores.demo.close()})
  return {server,tick}
}

export async function startServer(args:string[],folder:string,port:number,transport:typeof fetch=fetch,period=60000){
  const {server,tick}=await createApp(folder,transport,args)
  server.once('listening',()=>{
    const run=()=>tick().catch(()=>console.warn('定时检查未完成。'))
    const timer=setInterval(run,period)
    timer.unref()
    server.once('close',()=>clearInterval(timer))
    run()
  })
  server.listen(port,'127.0.0.1')
  return server
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const port=Number(process.env.STARDAILY_PORT||49377)
  if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Invalid STARDAILY_PORT')
  const args=process.argv.slice(2)
  const demo=args.includes('--demo')
  const server=await startServer(args,join(root,'data'),port)
  const url='http://127.0.0.1:'+port+(demo?'/demo':'/local')
  function openBrowser(){
    if(process.argv.includes('--open') && process.platform==='win32')
      spawn('rundll32.exe',['url.dll,FileProtocolHandler',url],{windowsHide:true,stdio:'ignore'}).unref()
  }
  server.once('error',async (err:NodeJS.ErrnoException)=>{
    if(err.code==='EADDRINUSE'){
      try{
        const r=await fetch(new URL('/mark.svg',url),{redirect:'error',signal:AbortSignal.timeout(1500)})
        if(r.ok && r.headers.get('X-StarDaily-Timer')===(demo?'paused':'active') &&
           await r.text()===readFileSync(join(root,'dist/mark.svg'),'utf8')){
          console.log('StarDaily 已运行 · '+url);openBrowser();return
        }
      }catch{}
    }
    console.error('启动失败（'+err.code+'）。请先关闭占用端口的服务，或设置 STARDAILY_PORT 后重试。')
    process.exitCode=1
  })
  server.once('listening',()=>{
    console.log('StarDaily · '+url+'  (Ctrl+C to stop)')
    openBrowser()
  })
}
