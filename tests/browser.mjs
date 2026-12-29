import {chromium} from 'playwright-core'
import {createApp} from '../src/server.ts'
import {simulated} from './fake.ts'
import {once} from 'node:events'
import {mkdtempSync,rmSync,readFileSync,mkdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true})
const folder=mkdtempSync(join(tmpdir(),'stardaily-ui-'))
const {server}=await createApp(folder,simulated)
server.listen(0,'127.0.0.1')
await once(server,'listening')
const origin='http://127.0.0.1:'+server.address().port
const problems=[]
async function view(width,height){
  const page=await browser.newPage({viewport:{width,height}})
  page.setDefaultTimeout(5000)
  page.on('pageerror',e=>problems.push(e.message))
  page.on('request',r=>{if(![origin+'/','file:','data:','blob:'].some(s=>r.url().startsWith(s)))problems.push(r.url().slice(0,80))})
  page.on('console',m=>{if(m.type()==='error')problems.push(m.text().slice(0,120))})
  return page
}
const noOverflow=async page=>assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth))
const button=(loc,name)=>loc.getByRole('button',{name,exact:true})
async function capture(page,file){
 if(!process.argv.includes('--screenshots'))return
 mkdirSync('docs/images',{recursive:true})
 await page.screenshot({path:'docs/images/'+file+'.png',animations:'disabled'})
}
try{
 const p=await view(1366,923)
 await p.goto(origin+'/demo')
 const cards=p.locator('article')
 await cards.first().waitFor()
 assert.equal(await cards.count(),5)
 await noOverflow(p)
 await capture(p,'desktop')
 await button(p,'工作流 1').click();assert.equal(await cards.count(),1)
 await button(p,'全部 5').click()
 await button(cards.first(),'详情').click()
 await p.getByText('为什么推荐').waitFor()
 await button(cards.first(),'有用').click()
 await cards.first().locator('.actions [aria-pressed=true]').waitFor()
 await button(cards.first(),'有用').click()
 await cards.first().locator('.actions [aria-pressed=true]').waitFor({state:'hidden'})
 await button(cards.first(),'收藏项目').click()
 await button(cards.first(),'取消收藏').waitFor()
 await p.reload()
 await button(cards.first(),'取消收藏').waitFor()
 await p.getByRole('button',{name:/我的收藏/}).click()
 assert.equal(await cards.count(),1)
 await button(p,'往期日报').click()
 const search=p.getByRole('textbox',{name:'搜索项目'})
 await search.fill('mermaid')
 assert.equal(await p.locator('.archive').count(),1)
 await p.locator('.archive').click();assert.equal(await cards.count(),5)
 await button(p,'搜索本期').click();await search.fill('mermaid')
 assert.equal(await cards.count(),1)
 const dl=p.waitForEvent('download')
 await button(p,'导出日报').click()
 const download=await dl
 const md=readFileSync(await download.path(),'utf8')
 assert.equal(md.match(/^## /gm)?.length,5)
 assert(md.includes('mermaid-js/mermaid'))
 await button(p,'演示模式').click()
 await button(p,'重置演示').click()
 await button(p,'确认重置').click()
 await p.locator('dialog').waitFor({state:'hidden'})
 await button(cards.first(),'收藏项目').waitFor()
 await button(p,'演示模式').click()
 await p.getByText('进入本地模式',{exact:true}).click()
 await button(p,'调整方向').click()
 await p.getByLabel('关键词 1',{exact:true}).fill('rust')
 await button(p,'保存设置').click()
 await p.locator('.keywords').getByText('rust').waitFor()
 await button(p,'生成今日日报').click()
 await cards.first().waitFor()
 assert.equal(await cards.count(),5)
 await button(cards.first(),'详情').click()
 await button(cards.first(),'检查维护状态').click()
 await cards.first().locator('.status').waitFor()
 await button(cards.first(),'少推').click()
 await cards.first().locator('.actions [aria-pressed=true]').waitFor()
 console.log('PASS desktop · filters, details, feedback, save, history, search, Markdown, reset, preferences, generation, maintenance')
 await p.close()
 for(const w of [320,390,430,768,1024]){
  const q=await view(w,844)
  await q.goto(origin+'/demo')
  const first=q.locator('article').first()
  await first.waitFor()
  await noOverflow(q)
  if(w===390)await capture(q,'mobile')
  await button(first,'详情').click();await noOverflow(q)
  await button(q,'演示设置').click();await noOverflow(q)
  await button(q,'关闭').click()
  await q.goto(origin+'/local');await first.waitFor()
  await noOverflow(q);await button(q,'偏好设置').click()
  await q.locator('dialog[open]').waitFor()
  const size=await q.locator('dialog').evaluate(d=>[d.scrollWidth,d.clientWidth])
  assert(size[0]<=size[1],'dialog at '+w+': '+size.join('/'))
  await q.close()
 }
 console.log('PASS responsive · 320, 390, 430, 768, 1024')
 const f=await view(1200,800)
 await f.context().setOffline(true)
 await f.goto(pathToFileURL(resolve('dist/demo.html')).href)
 const first=f.locator('article').first()
 await button(first,'收藏项目').click()
 await button(first,'取消收藏').waitFor()
 assert.deepEqual(problems,[])
 console.log('PASS offline file, no unexpected requests or page errors')
}finally{
 await browser.close();server.close();await once(server,'close');rmSync(folder,{recursive:true,force:true})
}
