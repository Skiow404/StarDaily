import {useEffect,useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {BookMarked,CalendarDays,Archive,Bookmark,ChevronDown,ChevronLeft,ChevronRight,Check,Download,Inbox,LoaderCircle,Plus,Search,SlidersHorizontal,Sparkles,Trash2,X,Sun,ArrowRight,RotateCcw} from 'lucide-react'
import {Card} from './card.tsx'
import {request,mode,offline} from './client.ts'
import {markdown} from './select.ts'
import {lanes,settings} from './types.ts'
import type {Direction,Issue,Lane,Preferences,Snapshot} from './types.ts'
const tabs=['今日精选','往期日报','我的收藏'], icons=[Sun,Archive,Bookmark]
const demo=mode==='demo'
const dateName=(day:string)=>new Intl.DateTimeFormat('zh-CN',{year:'numeric',month:'long',day:'numeric',weekday:'long'}).format(new Date(day+'T12:00:00')).replace('星期','  星期')
const number=(n:number)=>String(n).padStart(3,'0')
function download(issue:Issue) {
  const url=URL.createObjectURL(new Blob([markdown(issue)],{type:'text/markdown;charset=utf-8'}))
  const link=document.createElement('a')
  link.href=url; link.download='StarDaily-'+issue.day+'.md'; link.click()
  setTimeout(()=>URL.revokeObjectURL(url),1500)
}
function App(){
  const [state,set]=useState<Snapshot>()
  const [tab,setTab]=useState(0),[detail,openDay]=useState('')
  const [filter,choose]=useState<Lane|'all'>('all')
  const [search,query]=useState(''),[searching,showSearch]=useState(false)
  const [busy,wait]=useState(''),[error,fail]=useState(''),[toast,say]=useState('')
  const [dialog,modal]=useState<''|'settings'|'about'|'reset'>('')
  const [prefs,edit]=useState<Preferences>()
  const ref=useRef<HTMLDialogElement>(null)
  const refresh=()=>request().then(s=>{set(s);fail('')}).catch(e=>fail(e.message))
  useEffect(()=>{void refresh()},[])
  useEffect(()=>{
    if(!dialog)return
    const el=ref.current!;el.showModal()
    return ()=>el.close()
  },[dialog])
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
  function go(t:number,day=''){
    setTab(t);openDay(day);choose('all');query('');showSearch(false);fail('')
    window.scrollTo({top:0})
  }
  async function act(data:Record<string,unknown>,msg?:string){
    if(busy)return false
    wait(String(data.action));fail('')
    try{
      const s=await request(data);set(s)
      if(msg)say(msg)
      return true
    }catch(e){fail((e as Error).message);return false}
    finally{wait('')}
  }
  if(!state)return <div className="loading">{error?<><p>{error}</p><button onClick={refresh}>重新连接</button></>:<LoaderCircle className="spin"/>}</div>
  const {issues,saved}=state
  const issue=tab===0?issues.find(i=>i.day===state.today)??(demo?issues[0]:undefined):issues.find(x=>x.day===detail)
  const all=[...new Map(issues.flatMap(i=>i.items).reverse().map(p=>[p.repo,p])).values()].reverse()
  const total=tab===2?all.filter(p=>saved.includes(p.repo)):(issue?.items??[])
  const match=(p:typeof all[number])=>[p.repo,p.summary,p.keyword,p.lang,p.topic,p.license].join(' ').toLowerCase().includes(search.trim().toLowerCase())
  const shown=total.filter(p=>(filter==='all'||p.lane===filter)&&match(p))
  const archive=issues.filter(i=>i.day.includes(search.trim())||i.items.some(match))
  const heading=detail?'往期星选':tab===0?'今日星选':tabs[tab]
  const volume=issue?issues.length-issues.indexOf(issue):issues.length+1
  const listing=tab===1&&!detail
  const fresh=tab===0&&!issue
  const gen=async()=>{if(await act({action:'generate'},'今日星选已生成'))go(0)}
  const settingsDialog=()=>{edit(structuredClone(state.prefs));modal(demo?'about':'settings');fail('')}
  function patch(i:number,delta:Partial<Direction>){
    if(prefs)edit({...prefs,directions:prefs.directions.map((d,n)=>n===i?{...d,...delta}:d)})
  }
  const notice=error||(!demo&&fresh?state.lastError:'')
  const empty=<div className="empty"><Inbox size={36}/><h2>{search||filter!=='all'?'没有匹配的项目':tab===2?'还没有收藏':'还没有往期日报'}</h2>
    <button className="secondary" onClick={()=>{if(filter!=='all'||search){choose('all');query('')}else go(0)}}>{search||filter!=='all'?'清除筛选':'看看今日精选'}</button></div>
  return <>
    <header><div className="wrap top">
      <button className="brand" aria-label="StarDaily 首页" onClick={()=>go(0)}><i/>StarDaily</button>
      <nav>{tabs.map((t,n)=>{const Icon=icons[n];return <button key={t} aria-current={tab===n?'page':undefined} onClick={()=>go(n)}><Icon size={17}/>{t}{n===2&&!!saved.length&&<small>{saved.length}</small>}</button>})}</nav>
      <div className="settings">
        <button className={'mode '+mode} onClick={()=>modal('about')}><i/>{demo?'演示模式':'本地模式'}<ChevronDown size={13}/></button>
        <button className="prefs" onClick={settingsDialog} aria-label={demo?'演示设置':'偏好设置'} title={demo?'演示设置':'偏好设置'}><SlidersHorizontal size={18}/><span>设置</span></button>
      </div>
    </div></header>
    <main className="wrap">
      <section className="hero">
        <div className="edition"><i/>{tab===2?'BOOKMARKS':listing?'ARCHIVE':'VOL. '+number(volume)}</div>
        <h1>{heading}<span>✦</span></h1>
        <div className="date">{tab===2?<><BookMarked size={16}/>收藏了 {total.length} 个项目</>:listing?<><Archive size={16}/>共归档 {issues.length} 期</>:<><CalendarDays size={16}/>{dateName(issue?.day??state.today)}</>}</div>
      </section>
      {notice&&!dialog&&<p className="alert" role="alert">{notice}</p>}
      {!demo&&state.timerPaused&&state.prefs.auto&&<p className="alert">本次从演示启动，定时生成已暂停。可手动生成，或在偏好设置中保存以恢复定时。</p>}
      {fresh?<section className="empty setup">
        <Sparkles size={32}/><h2>从你的第一期开始</h2>
        <p>选择关注方向，生成五个项目。仅向 GitHub 发送启用的公开搜索词。</p>
        <div className="keywords">{state.prefs.directions.filter(d=>d.priority!=='暂停').map(d=><span key={d.keyword}>{d.keyword}</span>)}</div>
        <div className="cta"><button className="secondary" onClick={settingsDialog}><SlidersHorizontal size={16}/>调整方向</button>
        <button className="primary" disabled={!!busy} onClick={gen}>{busy?<><LoaderCircle className="spin" size={16}/>正在检索 GitHub…</>:<><Sparkles size={16}/>生成今日日报</>}</button></div>
        <a className="subtle" href="/demo">先看演示 <ArrowRight size={15}/></a>
      </section>:<>
        {detail&&<button className="back" onClick={()=>go(1)}><ChevronLeft size={16}/>返回往期日报</button>}
        <div className="toolbar">
          {!listing&&<div className="filters">{(['all','focus','workflow','explore'] as const).map(k=><button key={k} aria-pressed={filter===k} onClick={()=>choose(k)}>{k==='all'?'全部':lanes[k]} <span>{k==='all'?total.length:total.filter(p=>p.lane===k).length}</span></button>)}</div>}
          <div className="tools">
            {(searching||listing||tab===2)?<label className="search"><Search size={17}/><input autoFocus={searching} value={search} onChange={e=>query(e.target.value)} placeholder={listing?'搜索日期或项目':'搜索项目'} aria-label="搜索项目" onKeyDown={e=>{if(e.key==='Escape'){query('');showSearch(false)}}}/>
              {(search||searching)&&<button className="icon" aria-label="清空搜索" onClick={()=>{query('');showSearch(false)}}><X size={15}/></button>}</label>:
              <button className="icon find" aria-label="搜索本期" onClick={()=>showSearch(true)}><Search size={18}/></button>}
            {issue&&<button className="export" aria-label="导出日报" title="下载本期 Markdown" onClick={()=>download(issue)}><Download size={16}/>导出日报</button>}
          </div>
        </div>
        <section className="list">{listing?(archive.length?archive.map(i=><button className="archive" key={i.day} onClick={()=>go(1,i.day)}>
          <span className="edition">VOL. {number(issues.length-issues.indexOf(i))}</span><div><strong>{dateName(i.day)}</strong><p>{i.items.map(p=>p.repo.split('/')[1]).join('  ·  ')}</p></div><ChevronRight size={18}/></button>):empty):
          (shown.length?shown.map(p=><Card key={p.repo} p={p} state={state} act={act} busy={busy}/>):empty)}
        </section>
      </>}
      <footer><span>StarDaily　/　v0.1.0</span>{demo?<button onClick={()=>modal('about')}>{offline?'演示数据 · 非实时统计':'演示数据 · 进入本地模式'}{!offline&&<ArrowRight size={14}/>}</button>:<a href="/demo">查看离线演示</a>}</footer>
    </main>
    {toast&&<div className="toast" role="status"><Check size={16}/>{toast}</div>}
    {dialog&&<dialog ref={ref} onCancel={()=>modal('')} onClick={e=>{if(e.target===ref.current)modal('')}}>
      <div className="sheet">
        <div className="dialogTitle"><h2>{dialog==='settings'?'偏好设置':dialog==='reset'?'重置演示记录？':demo?'离线演示':'本地模式'}</h2>
          <button className="icon" aria-label="关闭" onClick={()=>modal('')}><X size={19}/></button></div>
        {dialog==='settings'&&prefs?<form onSubmit={async e=>{
          e.preventDefault()
          try{const next=settings(prefs);if(await act({action:'prefs',prefs:next},'偏好已保存'))modal('')}
          catch(e){fail((e as Error).message)}
        }}>
          <p>每行一个英文关键词。仅启用的词会用于 GitHub 搜索，请勿填写私人信息。修改会在下次生成时生效。</p>
          <div className="directions">{prefs.directions.map((d,i)=><div key={i} className="direction">
            <input aria-label={'关键词 '+(i+1)} value={d.keyword} maxLength={36} onChange={e=>patch(i,{keyword:e.target.value})}/>
            <select aria-label={'类型 '+(i+1)} value={d.lane} onChange={e=>patch(i,{lane:e.target.value as Lane})}>{Object.entries(lanes).map(([k,t])=><option key={k} value={k}>{t}</option>)}</select>
            <select aria-label={'优先级 '+(i+1)} value={d.priority} onChange={e=>patch(i,{priority:e.target.value as Direction['priority']})}>{['优先','关注','暂停'].map(t=><option key={t}>{t}</option>)}</select>
            <button type="button" className="icon" aria-label={'移除方向 '+(i+1)} disabled={prefs.directions.length===1} onClick={()=>edit({...prefs,directions:prefs.directions.filter((_,j)=>j!==i)})}><Trash2 size={15}/></button></div>)}</div>
          <button type="button" className="add" disabled={prefs.directions.length>=6} onClick={()=>edit({...prefs,directions:[...prefs.directions,{keyword:'',priority:'关注',lane:'focus'}]})}><Plus size={16}/>添加方向</button>
          <div className="auto"><label><input type="checkbox" checked={prefs.auto} onChange={e=>edit({...prefs,auto:e.target.checked})}/>定时生成</label><input type="time" aria-label="本地生成时间" value={prefs.time} onChange={e=>edit({...prefs,time:e.target.value})} disabled={!prefs.auto}/></div>
          <small>{state.timerPaused?'本次从演示启动。勾选并保存后恢复定时，若今天已到点且尚未生成日报，将在一分钟内查询 GitHub。':'仅在本地服务运行时生效。按本机时间每天一次，错过时会在启动后补当天。'}</small>
          {error&&<p className="alert">{error}</p>}
          <div className="cta"><button type="button" className="secondary" onClick={()=>modal('')}>取消</button><button className="primary" disabled={!!busy}>保存设置</button></div>
        </form>:dialog==='reset'?<><p>将恢复三期样例，清空演示收藏和反馈。你自己生成的日报不受影响。</p>
          <div className="cta"><button className="secondary" onClick={()=>modal('about')}>取消</button><button className="primary" onClick={async()=>{if(await act({action:'reset'},'演示已重置')){go(0);modal('')}}}>确认重置</button></div></>:
        demo?<><p>这里有三期示例，星数和许可是示例快照。可试用筛选、收藏、反馈和导出。打开仓库链接会前往 GitHub。</p>
          <p>{offline?'单文件预览中的操作只保留到页面刷新。运行项目后可自选方向并生成真实日报。':state.timerPaused?'演示记录单独保存。本次启动已暂停本地定时。进入本地模式后可手动生成，或在偏好设置中开启并保存定时。':'演示记录单独保存。打开这个页面不会暂停已在运行的本地定时任务。'}</p>
          <div className="cta"><button className="secondary" onClick={()=>modal('reset')}><RotateCcw size={15}/>重置演示</button>
            {offline?<button className="primary" onClick={()=>modal('')}>继续体验</button>:<a href="/local" className="primary">进入本地模式<ArrowRight size={16}/></a>}</div></>:
          <><p>日报、收藏和偏好保存在这台电脑。生成日报和检查项目状态时请求 GitHub 公开接口。{state.timerPaused?'本次从演示启动，定时已暂停。':state.prefs.auto?'已开启定时生成。':'当前为手动生成。'}</p>
          <div className="cta"><a className="secondary" href="/demo">切换到演示</a><button className="primary" onClick={settingsDialog}>偏好设置</button></div></>}
      </div>
    </dialog>}
  </>
}
createRoot(document.getElementById('root')!).render(<App/>)
