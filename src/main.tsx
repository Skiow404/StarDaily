import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {flushSync} from 'react-dom'
import {createRoot} from 'react-dom/client'
import {request,mode,offline} from './client.ts'
import {markdown} from './select.ts'
import type {Issue,Project,Snapshot} from './types.ts'
import {Article,brief,shortTitle,toggleSave} from './card.tsx'
import type {Act} from './card.tsx'
import {Desk,filters,number} from './desk.tsx'
import type {Filter,Panel} from './desk.tsx'
import {Settings} from './settings.tsx'
import type {Dialog} from './settings.tsx'
import {useTheme,Woodcut} from './theme.tsx'
import {interrupt,startTurn,turn} from './motion.ts'

const demo=mode==='demo'
const mobile=matchMedia('(max-width:870px)')
function download(issue:Issue){
  const url=URL.createObjectURL(new Blob([markdown(issue)],{type:'text/markdown;charset=utf-8'}))
  const link=document.createElement('a')
  link.href=url
  link.download='StarDaily-'+issue.day+'.md'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(url),1500)
}

function App(){
  const [state,set]=useState<Snapshot>()
  const [busy,wait]=useState(''),[error,fail]=useState(''),[toast,say]=useState('')
  const [dialog,modal]=useState<Dialog>()
  const sequence=useRef(0)
  const saving=useRef(false)
  const theme=useTheme()
  async function refresh(){
    if(saving.current)return
    const id=++sequence.current
    try{
      const s=await request()
      if(id===sequence.current){set(s);fail('')}
    }catch(e){if(id===sequence.current)fail((e as Error).message)}
  }
  useEffect(()=>{void refresh()},[])
  useEffect(()=>{
    if(!toast)return
    const id=setTimeout(()=>say(''),2300)
    return ()=>clearTimeout(id)
  },[toast])
  useEffect(()=>{
    if(!state||demo||busy||dialog)return
    const id=setInterval(()=>{if(!document.hidden)void refresh()},60000)
    return ()=>clearInterval(id)
  },[state,busy,dialog])
  const act:Act=async(data,msg)=>{
    if(saving.current)return false
    saving.current=true
    ++sequence.current
    wait(String(data.action));fail('')
    try{
      const s=await request(data)
      set(s)
      if(msg)say(msg)
      return true
    }catch(e){fail((e as Error).message);return false}
    finally{saving.current=false;wait('')}
  }
  if(!state)return <main className="loading">{error?<><p role="alert">{error}</p><button onClick={refresh}>重新连接</button></>:<p role="status">正在读取日报…</p>}</main>
  return <Reader {...{state,theme,act,busy,error,fail,dialog,modal,refresh,toast}}/>
}

type Props={
  state:Snapshot;theme:ReturnType<typeof useTheme>;act:Act;busy:string;error:string;fail:(s:string)=>void
  dialog?:Dialog;modal:(d?:Dialog)=>void;refresh:()=>void;toast:string
}
function Reader({state,theme,act,busy,error,fail,dialog,modal,refresh,toast}:Props){
  const [phone,setPhone]=useState(mobile.matches)
  const [panel,setPanel]=useState<Panel>(),[query,search]=useState('')
  const [view,setView]=useState('today'),[filter,setFilter]=useState<Filter>('all')
  const [bookmarks,remember]=useState<Record<string,string>>({})
  const [expanded,expand]=useState(true)
  const stage=useRef<HTMLDivElement>(null)
  const opener=useRef<HTMLElement|null>(null)
  const returnY=useRef(0)
  const touch=useRef<{x:number;y:number;time:number;row:HTMLElement}|null>(null)
  const {issues,saved}=state
  const today=demo?issues[0]?.day:state.today
  const kept=view==='kept'
  const day=view==='today'?today:view
  const issue=issues.find(i=>i.day===day)
  const volume=issue?number(issues.length-issues.indexOf(issue)):null
  const latest=new Map(kept?issues.flatMap(i=>i.items).reverse().map(p=>[p.repo,p]):[])
  const total=kept?[...latest.values()].reverse().filter(p=>saved.includes(p.repo)):issue?.items??[]
  const shown=total.filter(p=>filter==='all'||p.lane===filter)
  const selected=shown.find(p=>p.repo===bookmarks[day])??(demo&&filter==='all'&&day===today?shown[2]:undefined)??shown[0]
  const open=!phone||expanded
  const current=panel==='search'||panel==='past'?panel:kept?'kept':day===today?'today':'past'
  const fresh=!kept&&!issue
  const paused=!demo&&state.timerPaused&&state.prefs.auto
  const focusRow=()=>stage.current?.querySelector<HTMLElement>('.here>button')
  const head=(kind:Panel)=>document.querySelector<HTMLButtonElement>('[data-tool="'+kind+'"]')

  useLayoutEffect(()=>{
    function resize(){interrupt();setPhone(mobile.matches);expand(true)}
    mobile.addEventListener('change',resize)
    return ()=>mobile.removeEventListener('change',resize)
  },[])
  useLayoutEffect(()=>{
    const margin=document.getElementById('margin'),index=document.getElementById('index')!
    const article=document.getElementById('article')
    if(!margin||!article)return
    function arrange(){
      const space=Math.min(index.offsetHeight,stage.current!.clientHeight-32)-article!.offsetHeight
      const pos=shown.length>1&&shown.length<=5?shown.indexOf(selected)/(shown.length-1):0
      margin!.style.paddingTop=Math.max(0,space)*pos+'px'
    }
    arrange()
    const observer=new ResizeObserver(arrange)
    for(const el of [index,article,stage.current!])observer.observe(el)
    return ()=>observer.disconnect()
  },[phone,panel,selected,shown.length,filter,view])

  function back(){
    interrupt()
    flushSync(()=>setPanel(undefined))
    stage.current!.scrollTop=returnY.current
    const trigger=opener.current
    const visible=(el:HTMLElement|null|undefined)=>el&&el.getBoundingClientRect().top>=0&&el.getBoundingClientRect().bottom<=innerHeight
    const row=focusRow()
    const target=visible(trigger)?trigger:visible(row)?row:stage.current
    target?.focus({preventScroll:true})
  }
  function pop(kind:Panel){
    if(kind===panel)return back()
    interrupt()
    if(!panel)returnY.current=stage.current!.scrollTop
    opener.current=head(kind)
    stage.current!.scrollTop=0
    setPanel(kind)
  }
  function tool(kind:Panel){
    return {'data-tool':kind,'aria-controls':panel===kind?'desk':undefined,'aria-expanded':panel===kind,onClick:()=>pop(kind)}
  }
  function choose(lane:Filter){
    interrupt()
    flushSync(()=>{setPanel(undefined);setFilter(lane);expand(true)})
    stage.current!.scrollTop=0
    head('lane')?.focus({preventScroll:true})
  }
  function locate(scroll=true){
    const row=focusRow()
    if(!row)return
    row.focus({preventScroll:true})
    if(!scroll)return
    if(phone)stage.current!.scrollTop+=row.getBoundingClientRect().top-18
    else row.scrollIntoView({block:'nearest'})
  }
  function visit(target:string,repo?:string){
    interrupt()
    flushSync(()=>{
      setPanel(undefined);setFilter('all');expand(true)
      setView(target===today?'today':target)
      if(repo)remember({...bookmarks,[target]:repo})
    })
    stage.current!.scrollTop=0
    if(focusRow())locate(!!repo)
    else stage.current!.querySelector<HTMLElement>('nav [aria-current]')?.focus({preventScroll:true})
  }
  function pick(p:Project,keys=false){
    if(!panel&&p===selected&&!phone)return
    const animate=startTurn(keys||!!panel,phone)
    flushSync(()=>{
      remember({...bookmarks,[day]:p.repo})
      expand(!!panel||keys||p!==selected||!open)
      setPanel(undefined)
    })
    locate()
    const article=document.getElementById('article'),row=focusRow()
    if(animate&&article&&row)turn(article,row,phone)
  }
  async function save(){
    if(!selected)return
    const next=shown[shown.indexOf(selected)+1]??shown[shown.indexOf(selected)-1]
    if(await toggleSave(selected,state,act)&&kept){
      if(next)remember(prev=>({...prev,kept:next.repo}))
      requestAnimationFrame(()=>{if(!document.querySelector('dialog[open],#desk')){
        if(focusRow())locate()
        else document.querySelector<HTMLElement>('.empty button')?.focus()
      }})
    }
  }
  async function generate(){
    if(await act({action:'generate'},'今日星选已生成'))visit('today')
  }
  function settings(){fail('');modal('settings')}
  function reset(){remember({});search('');visit('today')}
  useEffect(()=>{
    function keyboard(e:KeyboardEvent){
      if(dialog||e.ctrlKey||e.metaKey||e.altKey||e.isComposing||e.defaultPrevented)return
      const key=e.key.toLowerCase()
      if(key==='escape'){
        if(panel)back()
        else if(filter!=='all')choose('all')
        return
      }
      if(e.target instanceof HTMLInputElement)return
      if(key==='/'||key==='?'){e.preventDefault();pop(key==='/'?'search':'help');return}
      if(panel||!selected)return
      if(key==='s'&&!e.repeat&&open){e.preventDefault();void save();return}
      if(['arrowup','arrowdown','j','k'].includes(key)){
        e.preventDefault()
        const delta=key==='j'||key==='arrowdown'?1:-1
        pick(shown[(shown.indexOf(selected)+delta+shown.length)%shown.length],true)
      }
      if(key==='enter'&&!phone&&(e.target===document.body||e.target===focusRow())){
        e.preventDefault()
        window.open('https://github.com/'+selected.repo,'_blank','noopener,noreferrer')
      }
    }
    document.addEventListener('keydown',keyboard)
    return ()=>document.removeEventListener('keydown',keyboard)
  })
  const article=selected&&open&&!panel?<Article day={issue?.day} p={selected} {...{state,act,busy,phone,save}}/>:null
  const active=(key:string)=>current===key?'page' as const:undefined
  return <>
    <div id="stage" className="note" ref={stage} tabIndex={-1}>
      <div id="page" className={panel?'reading-tools':''} onClickCapture={e=>{
        // Inline expansion moves other controls under the finger. Ignore a second tap
        // at the same spot only when it would activate a different control.
        const event=e.nativeEvent
        if(!phone||!event.detail||!('pointerType' in event)||event.pointerType!=='touch')return
        const target=event.target as HTMLElement
        const previous=touch.current
        const {clientX:x,clientY:y,timeStamp:time}=event
        if(previous&&time-previous.time<320&&Math.hypot(previous.x-x,previous.y-y)<14&&!previous.row.contains(target)){
          e.preventDefault()
          e.stopPropagation()
          previous.row.focus({preventScroll:true})
          return
        }
        const row=target.closest<HTMLElement>('.item>button')
        touch.current=row?{x,y,time,row}:null
      }}>
        <header>
          <h1><button onClick={()=>visit('today')}>StarDaily</button></h1>
          <nav aria-label="阅读">
            <button aria-current={active('today')} onClick={()=>visit('today')}>今日</button>
            <button aria-current={active('past')} {...tool('past')}>往期</button>
            <button aria-current={active('kept')} onClick={()=>visit('kept')}>收藏</button>
            <button aria-current={active('search')} {...tool('search')}>搜索</button>
            <button id="lamp" aria-label={theme.dark?'开灯，切换到亮色':'关灯，切换到暗色'}
              onMouseDown={e=>{if(document.activeElement instanceof HTMLInputElement)e.preventDefault()}}
              onClick={theme.toggle}>{theme.dark?'开灯':'关灯'}</button>
          </nav>
        </header>
        <div id="mast">
          <div className="dateline">{kept?'收藏的 '+total.length+' 个项目':<>
            <time dateTime={day}>{day?.replaceAll('-','.')}</time>
            {volume&&<span>第 {volume} 期</span>}
          </>}</div>
          {!fresh&&<button {...tool('lane')} aria-label={'筛选项目，当前'+filters[filter]}>{filters[filter]}</button>}
        </div>
        <Woodcut dark={theme.dark}/>
        <main id="index" aria-label="项目选读">
          {paused&&<p className="pause">本次从演示启动，定时已暂停。可在偏好设置中保存以恢复。</p>}
          {fresh?<section className="empty setup">
            <h2>{issues.length?'今天的日报还没生成':'从你的第一期开始'}</h2>
            <p>选好关注方向，从 GitHub 找五个项目。只发送启用的公开搜索词。</p>
            <p className="keywords">{state.prefs.directions.filter(d=>d.priority!=='暂停').map(d=><span key={d.keyword}>{d.keyword}</span>)}</p>
            {state.lastError&&!error&&<p className="alert" role="alert">{state.lastError}</p>}
            <div className="cta"><button onClick={settings}>调整方向</button>
              <button className="primary" disabled={!!busy} onClick={generate}>{busy==='generate'?'正在检索 GitHub…':'生成今日日报'}</button>
            </div>
            <a href="/demo">先看演示</a>
          </section>:shown.length?shown.map(p=>{
            const here=selected===p&&open
            return <div className={'item'+(here?' here':'')} key={p.repo}>
              <button aria-current={here||undefined} aria-controls={here&&article?'article':undefined}
                aria-expanded={phone?here:undefined} onClick={e=>pick(p,!e.detail)} title={p.repo}>
                <span className="name">{shortTitle(p)}</span><span className="brief" dir="auto">{brief(p)}</span>
              </button>
              {phone&&here&&article}
            </div>
          }):<div className="empty">
            <p>{total.length?'这里没有符合筛选的项目。':'还没有收藏。在项目说明里点「收藏」就能留到这里。'}</p>
            {total.length?<button onClick={()=>choose('all')}>查看全部项目</button>:<button onClick={()=>visit('today')}>去看今日精选</button>}
          </div>}
        </main>
        {panel?<Desk key={panel} {...{panel,issues,selected,back,visit,query,search,filter,total,choose}} day={issue?.day}
          label={selected&&open?' '+shortTitle(selected):'列表'}/>:!phone&&<aside id="margin" aria-label="项目说明" aria-live="polite">{article}</aside>}
        <footer>
          {issue&&<button onClick={()=>download(issue)}>导出本期</button>}
          <button {...tool('help')}>快捷键</button>
          {!demo&&<button onClick={settings}>偏好设置</button>}
          <button className="mode" onClick={()=>{fail('');modal('about')}}>{offline?'离线演示':demo?'演示模式':'本地模式'}</button>
          {demo&&<span>{offline?'样例数据，刷新后重置收藏与反馈':'样例数据，记录单独保存'}</span>}
        </footer>
      </div>
    </div>
    {!dialog&&error?<div id="status" role="alert">{error} <button onClick={()=>{fail('');void refresh()}}>重新连接</button><button onClick={()=>fail('')}>关闭</button></div>:
      <div id="status" role="status">{busy==='check'?'正在检查维护状态…':toast}</div>}
    {dialog&&<Settings {...{dialog,state,act,busy,error,fail,modal,reset}} close={()=>{fail('');modal()}}/>}
  </>
}
document.addEventListener('DOMContentLoaded',()=>createRoot(document.getElementById('root')!).render(<App/>))
