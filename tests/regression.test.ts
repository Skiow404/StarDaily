import test from 'node:test'
import type {TestContext} from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {spawnSync} from 'node:child_process'
import {copyFileSync,cpSync,existsSync,mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {dirname,join,resolve} from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'
import {examples} from '../examples/issues.ts'
import {candidate,generate} from '../src/github.ts'
import {key} from '../src/select.ts'
import {startServer} from '../src/server.ts'
import {openStore} from '../src/storage.ts'
import {defaults} from '../src/types.ts'
import {fixture,simulated} from './fake.ts'

const [a,b,x,c,d]=[1,2,3,4,5].map(n=>({...fixture(n),stargazers_count:2000-100*n}))
const overlap={database:[a,b,x],cli:[c],visualization:[x,d]}
function search(pages:Record<string,ReturnType<typeof fixture>[]>,reverse=false):typeof fetch{
  return async input=>{
    const word=new URL(String(input)).searchParams.get('q')!.split(' ')[0]
    const rows=pages[word]??[]
    return Response.json({items:reverse?[...rows].reverse():rows})
  }
}
async function blank(){
  const store=openStore(':memory:','local')
  try{return await store.read()}finally{store.close()}
}
test('one repository can move from discovery to focus, in either input order',async()=>{
  const state=await blank()
  for(const reverse of [false,true]){
    const {items}=await generate(state,search(overlap,reverse))
    assert.deepEqual(items.map(p=>p.repo),[a,b,x,c,d].map(f=>f.full_name))
    assert.deepEqual(items.map(p=>p.lane),['focus','focus','focus','workflow','explore'])
    assert.equal(new Set(items.map(p=>key(p.topic))).size,5)
  }
})
test('a repository may need a different search hit to free a shared topic',async()=>{
  const state=await blank()
  const [p,q]=[a,b].map(f=>({...f,topics:['cli','database']}))
  for(const reverse of [false,true]){
    const {items}=await generate(state,search({database:[p,q,x,c],cli:[p],visualization:[d]},reverse))
    assert.equal(new Set(items.map(item=>item.repo.toLowerCase())).size,5)
    assert.equal(new Set(items.map(item=>key(item.topic))).size,5)
    assert.equal(items.find(item=>item.repo===p.full_name)?.keyword,'cli')
    assert.equal(items.find(item=>item.repo===q.full_name)?.keyword,'database')
  }
})
test('recovery respects history, votes, health, topic normalization and the discovery cap',async()=>{
  const state=await blank()
  const issue=await generate(state,search(overlap))
  const target=issue.items.find(p=>p.repo===x.full_name)!
  const repo=target.repo.toUpperCase()
  await assert.rejects(generate({...state,issues:[{...issue,day:'2000-01-01',items:[target]}]},search(overlap)),/不足/)
  await assert.rejects(generate({...state,feedback:[{repo,topic:target.topic,vote:'less'}]},search(overlap)),/不足/)
  await assert.rejects(generate({...state,checks:{[repo]:{date:'',status:'已归档',license:'MIT'}}},search(overlap)),/不足/)
  await assert.rejects(generate(state,search({...overlap,visualization:[x,{...d,topics:['feature1']}]})),/不足/)
  await assert.rejects(generate(state,search({...overlap,database:[a,b]})),/不足/)
  const onlyFocus=await generate(state,search({database:[a,b,x,c,d],visualization:[x]}))
  assert.equal(onlyFocus.items.length,5)
  assert.equal(onlyFocus.items.filter(p=>p.lane==='explore').length,1)
})

function scratch(t:TestContext){
  const folder=mkdtempSync(join(tmpdir(),'stardaily-regression-'))
  t.after(()=>rmSync(folder,{recursive:true,force:true}))
  return folder
}
const period=20
async function launch(t:TestContext,args:string[],auto:boolean,transport:typeof fetch=simulated){
  const folder=mkdtempSync(join(tmpdir(),'stardaily-start-'))
  const file=join(folder,'library.sqlite')
  const seed=openStore(file,'local')
  const old=examples()[1],first=old.items[0]
  await seed.add(old)
  await seed.configure({...defaults,auto,time:'00:00'})
  await seed.save(first.repo,true)
  await seed.vote(first.repo,first.topic,'useful')
  const before=await seed.read()
  seed.close()
  let calls=0
  const server=await startServer(args,folder,0,async(u,o)=>{calls++;return transport(u,o)},period)
  t.after(async()=>{
    if(server.listening){server.close();await once(server,'close')}
    rmSync(folder,{recursive:true,force:true})
  })
  if(!server.listening)await once(server,'listening')
  const origin='http://127.0.0.1:'+(server.address() as {port:number}).port
  const post=(db:string,body:object)=>fetch(origin+'/api/'+db,{method:'POST',headers:{'Content-Type':'application/json',Origin:origin},body:JSON.stringify(body)})
  const read=async()=>{
    const store=openStore(file,'local')
    try{return await store.read()}finally{store.close()}
  }
  return {origin,post,read,before,count:()=>calls}
}
test('descriptions are shortened at a Unicode code point boundary',()=>{
  const direction=defaults.directions[0]
  const text='界'.repeat(239)+'🚀'
  const project=candidate({...fixture(1),description:text+'end'},direction)
  assert.equal(project?.summary,text)
  for(const cluster of ['👩‍💻','e\u0301','🇨🇳','👋🏽']){
    const prefix='界'.repeat(239)
    assert.equal(candidate({...fixture(1),description:prefix+cluster},direction)?.summary,prefix)
  }
  assert.match(candidate({...fixture(2),description:'  '},direction)!.summary,/暂无简介/)
  assert.equal(candidate({...fixture(3),license:undefined},direction),null)
})
test('four valid repositories never overwrite an existing library',async t=>{
  const app=await launch(t,[],false,search({...overlap,visualization:[x]}))
  const result=await app.post('local',{action:'generate'})
  assert.equal(result.status,400)
  assert.match((await result.json()).error,/不足/)
  assert.deepEqual(await app.read(),app.before)
})
test('check the >50 star threshold locally before writing an issue',async t=>{
  const last={...d,stargazers_count:0}
  const app=await launch(t,[],false,search({database:[a,b,x],cli:[c],visualization:[last]}))
  for(const stars of [0,50]){
    last.stargazers_count=stars
    assert.equal((await app.post('local',{action:'generate'})).status,400)
    assert.deepEqual(await app.read(),app.before)
  }
  last.stargazers_count=51
  assert.equal((await app.post('local',{action:'generate'})).status,200)
  const after=await app.read()
  assert.equal(after.issues.length,app.before.issues.length+1)
  assert.equal(after.issues[0].items.find(p=>p.repo===last.full_name)?.stars,51)
  assert.deepEqual(after.issues.slice(1),app.before.issues)
})
test('demo entry points keep a due timer paused across periods, including demo reset',async t=>{
  assert.match(readFileSync('Start.cmd','utf8'),/node src\/server\.ts --demo --open/)
  assert.match(JSON.parse(readFileSync('package.json','utf8')).scripts.demo,/node src\/server\.ts --demo/)
  const app=await launch(t,['--demo','--open'],true)
  assert.equal(app.count(),0)
  assert.equal((await fetch(app.origin+'/demo')).status,200)
  assert.equal((await app.post('demo',{action:'reset'})).status,200)
  await wait(4*period)
  assert.equal(app.count(),0)
  assert.deepEqual(await app.read(),app.before)
  assert.equal((await (await fetch(app.origin+'/api/local')).json()).timerPaused,true)
  await wait(2*period)
  assert.equal(app.count(),0)
  assert.equal((await app.post('local',{action:'generate'})).status,200)
  assert.equal(app.count(),4)
  assert.equal((await app.read()).issues.length,2)
})
test('demo alone need not create the local database',async t=>{
  const folder=mkdtempSync(join(tmpdir(),'stardaily-demo-'))
  const server=await startServer(['--demo'],folder,0,simulated,period)
  try{
    if(!server.listening)await once(server,'listening')
    await wait(3*period)
    assert(!existsSync(join(folder,'library.sqlite')))
  }finally{
    server.close();await once(server,'close')
    rmSync(folder,{recursive:true,force:true})
  }
})
test('normal startup and explicit local opt-in run a due timer once, disabled stays idle',async t=>{
  const normal=await launch(t,[],true)
  const disabled=await launch(t,[],false)
  const demo=await launch(t,['--demo'],true)
  assert.equal((await demo.post('local',{action:'prefs',prefs:demo.before.prefs})).status,200)
  for(const app of [normal,demo]){
    for(let i=0;i<50&&app.count()<4;i++)await wait(period)
    await wait(3*period)
    assert.equal(app.count(),4)
    assert.equal((await app.read()).issues.length,2)
  }
  assert.equal(disabled.count(),0)
  assert.deepEqual(await disabled.read(),disabled.before)
})
test('screenshots are documented and the browser no longer bundles an icon set',()=>{
  const notices=readFileSync('docs/NOTICES.md','utf8')
  for(const size of ['desktop','mobile'])for(const suffix of ['','-dark']){
    const name='images/'+size+suffix+'.png'
    assert(notices.includes(name)&&existsSync('docs/'+name))
  }
  assert(!readFileSync('dist/app.js','utf8').includes('lucide-react'))
})
test('full project and third-party notices survive bundling and a missing project notice fails release',t=>{
  const folder=scratch(t)
  const read=(file:string)=>readFileSync(file,'utf8').replaceAll('\r\n','\n')
  const html=read('dist/demo.html'), js=read('dist/app.js')
  const project=read('LICENSE')
  assert.match(project,/Copyright \(c\).*StarDaily contributors/)
  cpSync('dist',join(folder,'dist'),{recursive:true})
  for(const file of ['LICENSE','package.json','src/github.ts','package-lock.json',...['react','react-dom','scheduler'].map(name=>'node_modules/'+name+'/LICENSE')]){
    const dest=join(folder,file)
    mkdirSync(dirname(dest),{recursive:true})
    copyFileSync(file,dest)
    if(file.endsWith('LICENSE')){
      assert(html.includes(read(file)),file+' missing in HTML')
      assert(js.includes(read(file)),file+' missing in JS')
    }
  }
  const verify=()=>spawnSync(process.execPath,[resolve('scripts/check-release.mjs')],{cwd:folder,encoding:'utf8',windowsHide:true})
  const ok=verify()
  assert.equal(ok.status,0,ok.stderr)
  writeFileSync(join(folder,'dist/demo.html'),html.replace(project,'MIT License'))
  const missing=verify()
  assert.equal(missing.status,1)
  assert.match(missing.stderr,/Missing license: StarDaily in dist\/demo\.html/)
})
