import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {once} from 'node:events'
import {createApp} from '../src/server.ts'
import {examples} from '../examples/issues.ts'
import {settings,defaults,isRepo} from '../src/types.ts'
import {openStore} from '../src/storage.ts'
import {selectFive,rank,markdown} from '../src/select.ts'
import {candidate,generate,inspect} from '../src/github.ts'
import {fixture,simulated} from './fake.ts'
const history=examples()
const pool=history.flatMap(i=>i.items)
const prefs=settings({...defaults,directions:[...defaults.directions,{keyword:'self-hosted',priority:'优先',lane:'focus'}]})
test('preferences reject duplicate, paused-only and unsafe search terms',()=>{
  for(const keyword of ['test:test','a/b','x y','<foo>','a@b','https://example.org','a?b']){
    assert.throws(()=>settings({...prefs,directions:[{...prefs.directions[0],keyword}]}))
  }
  assert.throws(()=>settings({...prefs,directions:[]}))
  assert.throws(()=>settings({...prefs,directions:[prefs.directions[0],prefs.directions[0]]}))
  assert.throws(()=>settings({...prefs,time:'29:65'}))
  assert.throws(()=>settings({...prefs,directions:prefs.directions.map(d=>({...d,priority:'暂停'}))}))
  assert.throws(()=>settings({...prefs,directions:prefs.directions.map(d=>({...d,lane:'explore'}))}))
  assert.equal(settings({...prefs,extra:'ignored'}).directions.length,5)
})
test('malformed repository paths and unsupported metadata are skipped',()=>{
  for(const v of ['a/b/c','a/..','https://example.org','a/a?b','a/','./b','a/../b','a#b/x','a/a%2fb'])assert(!isRepo(v))
  for(const item of [{fork:true},{archived:true},{private:true},{disabled:true},{license:{spdx_id:'NOASSERTION'}},{pushed_at:'?'}])
    assert.equal(candidate({...fixture(1),...item},prefs.directions[0]),null)
})
test('five slots, normalized topics, and stable ordering',()=>{
  const items=selectFive([...pool,...pool],prefs,[],[])
  assert.deepEqual(items.map(x=>x.lane),['focus','focus','focus','workflow','explore'])
  assert.equal(new Set(items.map(x=>x.repo)).size,5)
  const dup=pool.map((x,n)=>({...x,topic:n%2?'To-pic':'to PIC'}))
  assert.equal(selectFive(dup,prefs,[],[]).length,0)
  assert.equal(selectFive(pool.filter(x=>x.lane==='focus'),prefs,[],[]).length,5)
})
test('history is bounded by 14 issues and feedback affects rank',()=>{
  const recent=Array.from({length:14},()=>history[0])
  const names=rank(pool,prefs,[],[...recent,history[1]]).map(r=>r.p.repo)
  assert(!names.includes(pool[0].repo));assert(names.includes(pool[5].repo))
  const {repo,topic}=pool[0]
  const normal=rank(pool,prefs,[],[]).find(x=>x.p.repo===repo)!.score
  assert.equal(rank(pool,prefs,[{repo,topic,vote:'useful'}],[]).find(x=>x.p.repo===repo)!.score,normal+9)
  assert(!rank(pool,prefs,[{repo,topic,vote:'less'}],[]).some(x=>x.p.repo===repo))
  assert(!rank(pool,prefs,[],[],{[repo]:{date:'',status:'已归档',license:'MIT'}}).some(x=>x.p.repo===repo))
})
test('export contains only this issue and escapes untrusted Markdown',()=>{
  const i=structuredClone(history[0]);i.items[0].summary='<script> [x](https://example.org)\n# test'
  const text=markdown(i)
  assert(!text.includes('<script>'));assert(!text.includes('[x]('));assert.equal(text.match(/^## /gm)?.length,5)
  assert(text.includes(i.day))
})
test('demo code is never exported for a GitHub issue, including an older sparse snapshot',()=>{
  const issue=structuredClone(history[0])
  assert(markdown(issue).includes('uv sync --locked'))
  issue.source='github'
  issue.items[0].license=''
  issue.items[0].summary=''
  const text=markdown(issue)
  assert(!text.includes('uv sync --locked'))
  assert.match(text,/许可待核实/)
  assert.match(text,/项目暂无简介/)
})
test('one local row per day, demo reset cannot operate on local store',async t=>{
  const s=openStore(':memory:','local');t.after(()=>s.close())
  assert.throws(()=>s.resetExamples(history))
  assert(await s.add(history[0]));assert(!await s.add(history[0]))
  const {repo,topic}=pool[0];await s.save(repo,true);await s.vote(repo,topic,'useful')
  assert.deepEqual((await s.read()).saved,[repo])
  await s.vote(repo,topic,null);await s.save(repo,false)
  assert.equal((await s.read()).feedback.length,0);assert.equal((await s.read()).saved.length,0)
})
test('only active public search words are sent; second issue differs',async t=>{
  const s=openStore(':memory:','local');t.after(()=>s.close())
  const state=await s.read()
  state.prefs={...prefs,directions:[...prefs.directions,{keyword:'ignored',lane:'focus',priority:'暂停'}]}
  state.saved=['hidden/favorite']
  const calls:string[]=[]
  const first=await generate(state,async (req,options)=>{
    const url=new URL(String(req))
    calls.push(url.href);assert.equal(options?.body,undefined)
    assert.equal(url.pathname,'/search/repositories');assert.equal(url.protocol,'https:')
    return simulated(req,options)
  })
  assert.equal(calls.length,5);assert(!calls.join('').match(/favorite|ignored/))
  const second=await generate({...state,today:'2030-02-01',issues:[{...first,day:'2030-01-31'}]},simulated)
  assert(first.items.every(p=>!second.items.some(q=>p.repo===q.repo)))
  await assert.rejects(generate({...state,issues:[first]},simulated),/已生成/)
})
test('network error, quota or insufficient candidates never return a partial issue',async t=>{
  const s=openStore(':memory:','local');t.after(()=>s.close())
  const state=await s.read()
  await assert.rejects(generate(state,async()=>{throw Error()}),/连接/)
  await assert.rejects(generate(state,async()=>new Response('',{status:403})),/限制/)
  await assert.rejects(generate(state,async()=>Response.json({items:[fixture(1)]})),/不足/)
  await assert.rejects(generate({...state,mode:'demo'},simulated),/离线/)
  assert.equal((await s.read()).issues.length,0)
})
test('repository status includes unavailability, license changes, archive and age',async()=>{
  const check=async (fields:object)=> (await inspect(pool[2],async()=>Response.json({...fixture(1),...fields}))).status
  assert.equal(await check({}),'正常')
  assert.equal(await check({license:null}),'许可待核实')
  assert.equal(await check({license:{spdx_id:'ISC'}}),'许可变化')
  assert.equal(await check({archived:true}),'已归档')
  assert.equal(await check({pushed_at:'2000-01-01'}),'久未更新')
  assert.equal((await inspect(pool[2],async()=>new Response('',{status:404}))).status,'不可访问')
})
test('same-origin boundaries, demo separation, timer, restart and rollback',async t=>{
  const folder=mkdtempSync(join(tmpdir(),'daily-tests-'))
  let calls=0
  const app=await createApp(folder,async (u,o)=>{calls++;return simulated(u,o)})
  const {server,tick}=app
  t.after(async()=>{if(server.listening){server.close();await once(server,'close')}rmSync(folder,{recursive:true,force:true})})
  server.listen(0,'127.0.0.1');await once(server,'listening')
  const port=(server.address() as {port:number}).port
  const origin='http://127.0.0.1:'+port
  const post=(db:string,body:object,from=origin)=>fetch(origin+'/api/'+db,{method:'POST',headers:{'Content-Type':'application/json',Origin:from},body:JSON.stringify(body)})
  const get=async (db:string)=>(await fetch(origin+'/api/'+db)).json()
  assert.equal((await fetch(origin+'/data/library.sqlite')).status,404)
  assert.equal((await post('local',{action:'generate'},'https://example.org')).status,403)
  assert.equal((await post('local',{action:'reset'})).status,400)
  assert.equal((await post('demo',{action:'generate'})).status,400)
  assert.equal((await post('demo',{action:'check',repo:pool[0].repo})).status,400)
  await tick();assert.equal(calls,0)
  assert.equal((await post('local',{action:'prefs',prefs:{...defaults,auto:true,time:'00:00'}})).status,200)
  await tick();await tick();assert.equal(calls,4)
  const live=await get('local')
  assert.equal(live.issues.length,1)
  assert.equal((await post('local',{action:'save',repo:live.issues[0].items[0].repo,value:true})).status,200)
  const before=await get('local')
  await post('demo',{action:'save',value:true,repo:pool[0].repo})
  assert.equal((await get('demo')).saved.length,1)
  await post('demo',{action:'reset'})
  assert.deepEqual(await get('local'),before);assert.equal((await get('demo')).saved.length,0)
  server.close();await once(server,'close')
  const again=openStore(join(folder,'library.sqlite'),'local')
  try{assert.deepEqual(await again.read(),before)}finally{again.close()}
})
