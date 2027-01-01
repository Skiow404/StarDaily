import {Fragment,useLayoutEffect,useRef,useState} from 'react'
import {lanes} from './types.ts'
import type {Issue,Project,Lane} from './types.ts'
import {shortTitle} from './card.tsx'
import {showDesk} from './motion.ts'

const headings={past:'往期日报',search:'搜索日报',lane:'筛选项目',help:'快捷键'}
export type Panel=keyof typeof headings
export const filters={all:'全部项目',...lanes}
export type Filter='all'|Lane
export const number=(n:number)=>String(n).padStart(3,'0')
type Props={
  panel:Panel;back:()=>void;label:string;issues:Issue[];day?:string;selected?:Project
  total:Project[];filter:Filter;choose:(lane:Filter)=>void
  visit:(day:string,repo?:string)=>void;query:string;search:(s:string)=>void
}
export function Desk({panel,back,label,issues,day,selected,total,filter,choose,visit,query,search}:Props){
  const ref=useRef<HTMLElement>(null)
  const [scope,setScope]=useState(false)
  useLayoutEffect(()=>{
    const el=ref.current!
    const input=el.querySelector('input')
    ;(input||el.querySelector('button'))?.focus({preventScroll:true})
    input?.select()
    showDesk(el)
  },[panel])
  useLayoutEffect(()=>{ref.current?.querySelector('#matches')?.scrollTo(0,0)},[query,scope])
  const term=query.trim().toLowerCase()
  const hits=panel==='search'?issues.flatMap((issue,i)=>{
    const volume=number(issues.length-i)
    return issue.items.filter(p=>(!scope||total.includes(p))&&
      [issue.day,issue.day.replaceAll('-','.'),volume,p.repo,p.lang,p.license,p.topic,p.keyword,p.summary,p.reason,p.tip,lanes[p.lane],
        ...(issue.source==='demo'?[p.example?.name,p.example?.headline,p.example?.code]:[])]
        .join(' ').toLowerCase().includes(term)).map(p=>({p,volume,date:issue.day}))
  }):[]
  return <section id="desk" className="desk" ref={ref} aria-labelledby="deskTitle">
    <div className="desk-head"><h2 id="deskTitle">{headings[panel]}</h2><button onClick={back}>返回{label}</button></div>
    {panel==='past'&&(!issues.length?<p>还没有往期日报。</p>:issues.map((issue,i)=>{
      const [y,m,d]=issue.day.split('-'),volume=number(issues.length-i)
      return <Fragment key={issue.day}>
        {issue.day.slice(0,7)!==issues[i-1]?.day.slice(0,7)&&<h3>{y} 年 {Number(m)} 月</h3>}
        <div className="entry">
          <button className="issue" aria-current={day===issue.day?'date':undefined} aria-label={'打开第 '+volume+' 期，'+issue.day} onClick={()=>visit(issue.day)}>
            <time dateTime={issue.day}>{d}</time><span>第 {volume} 期</span>
          </button>
          <div className="titles">{issue.items.map(p=><button key={p.repo} aria-current={p===selected||undefined} title={p.repo}
            onClick={()=>visit(issue.day,p.repo)}>{shortTitle(p)}</button>)}</div>
        </div>
      </Fragment>
    }))}
    {panel==='search'&&<>
      <input aria-label="搜索项目" autoComplete="off" maxLength={100} placeholder="项目名、语言或日期" value={query}
        onChange={e=>search(e.target.value)} onKeyDown={e=>{
          if(e.key==='Enter'&&!e.nativeEvent.isComposing&&hits[0])visit(hits[0].date,hits[0].p.repo)
        }}/>
      {!!total.length&&<button className="scope" aria-pressed={scope} onClick={()=>setScope(!scope)}>{scope?'已限定 · ':'仅搜'}{day?'本期':'收藏'}</button>}
      <div id="matches" className="choices">{hits.length?hits.map(({p,volume,date})=>
        <button key={date+p.repo} onClick={()=>visit(date,p.repo)}><span>{p.repo}</span><small>第 {volume} 期</small></button>
      ):<p role="status">没有找到。试试项目名或编程语言。</p>}</div>
    </>}
    {panel==='lane'&&<div className="choices">
      {(Object.keys(filters) as Filter[]).map(lane=><button key={lane} aria-pressed={lane===filter} onClick={()=>choose(lane)}>
        {filters[lane]}<small>{lane==='all'?total.length:total.filter(p=>p.lane===lane).length}</small>
      </button>)}
    </div>}
    {panel==='help'&&<>
      <p>按 J、K 或上下方向键切换项目。按 S 收藏或取消收藏。</p>
      <p>桌面上，选中项目后按 Enter 打开仓库。窄屏时点项目名原位展开或收起。</p>
      <p>按 / 搜索，按 Enter 进入第一条结果。按 Esc 返回正文或清除筛选。按 ? 查看快捷键。</p>
      <p>「开灯 / 关灯」只在当前标签页记住选择。再点一次已选反馈可撤销。</p>
    </>}
  </section>
}
