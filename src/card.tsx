import { useState } from 'react'
import { Star, ArrowUpRight, Bookmark, Check, ThumbsUp, ThumbsDown, ShieldCheck, ChevronDown, BookOpen, RefreshCw,
  Zap, Aperture, Database, GitBranch, PenTool, Code2, Terminal, Boxes, Layers, FolderGit2, Workflow, ChartColumn, Monitor, FileCode, Search, Scale } from 'lucide-react'
import {lanes} from './types.ts'
import type {Snapshot,Project} from './types.ts'
const icons=[Zap,Aperture,Database,GitBranch,PenTool,Monitor,Terminal,Boxes,Search,Workflow,Layers,FileCode,ChartColumn,FolderGit2,Code2]
const colors:Record<string,string>={Rust:'#c88154',TypeScript:'#3178c6','C++':'#e57497',JavaScript:'#e6bd22',Go:'#00a9bb',Python:'#3975a5',Shell:'#7baa3e',Java:'#a95833',HTML:'#e34c26',CSS:'#8052c1'}
const banners=['astral-sh/uv','immich-app/immich','duckdb/duckdb','jesseduffield/lazygit','excalidraw/excalidraw']
export const stars=(n:number)=>n>=1000?(n/1000).toFixed(1).replace(/\.0$/,'')+'k':String(n)
export type Act=(data:Record<string,unknown>,msg?:string)=>Promise<boolean>
type Props={p:Project;state:Snapshot;act:Act;busy:string}
export function Card({p,state,act,busy}:Props){
  const [open,setOpen]=useState(false)
  const [owner,title]=p.repo.split('/')
  const i=banners.indexOf(p.repo),idx=i<0?[...p.repo].reduce((a,x)=>a+x.charCodeAt(0),0)%10+5:i
  const Icon=icons[idx]
  const saved=state.saved.includes(p.repo), vote=state.feedback.find(v=>v.repo===p.repo)?.vote
  const check=state.checks[p.repo]
  const link='https://github.com/'+p.repo
  const disabled=!!busy
  return <article className={'card'+(open?' expanded':'')}>
    <div className={'tile t'+(idx%7)}><Icon size={26} strokeWidth={2} fill={idx===0?'currentColor':'none'}/></div>
    <div className="cardmain">
      <div className="project-line">
        <a className="repo" href={link} target="_blank" rel="noreferrer"><span>{owner} / </span><b>{title}</b><ArrowUpRight size={16}/></a>
        <span className={'tag '+p.lane}>{lanes[p.lane]}</span>
      </div>
      <p className="summary">{p.summary}</p>
      <div className="meta">
        <span><i className={'lang '+(Object.hasOwn(colors,p.lang)?p.lang.replaceAll('+','p'):'')}/>{p.lang}</span>
        <span><Scale size={14}/>{p.license}</span>
        <span className="topic"># {p.topic}</span>
        {(p.stale||check)&&<span className="status">{check?.status??'久未更新'}</span>}
      </div>
    </div>
    <div className="signals">
      <span className="stars" title={p.stars.toLocaleString()+' stars'}><Star size={16} fill="currentColor"/>{stars(p.stars)}</span>
      <button className={'icon save'+(saved?' active':'')} aria-label={saved?'取消收藏':'收藏项目'} aria-pressed={saved} title={saved?'取消收藏':'收藏项目'} disabled={disabled}
        onClick={()=>act({action:'save',repo:p.repo,value:!saved},saved?'已取消收藏':'已加入我的收藏')}><Bookmark size={19} fill={saved?'currentColor':'none'}/></button>
    </div>
    <div className="actions">
      {(['useful','less'] as const).map((v,i)=>{
        const active=v===vote, label=i?'少推':'有用', V=i?ThumbsDown:ThumbsUp
        return <button key={v} disabled={disabled} aria-pressed={active} title={active?'撤销反馈':label} className={active?'selected':''}
          onClick={()=>act({action:'vote',repo:p.repo,value:active?null:v},active?'已撤销反馈':state.mode==='demo'?'已记录演示反馈':i?'将减少同主题推荐':'将优先考虑同主题项目')}>
          <V size={15}/>{label}</button>
      })}
      <button className="details" aria-expanded={open} onClick={()=>setOpen(!open)}>{open?'收起':'详情'}<ChevronDown size={15}/></button>
    </div>
    {open&&<div className="more">
      <div><h3><ShieldCheck size={16}/>为什么推荐</h3><p>{p.reason}</p></div>
      <div><h3><Check size={16}/>怎么上手</h3><p>{p.tip}</p></div>
      <div className="checkrow">
        <a target="_blank" rel="noreferrer" href={link+'#readme'}><BookOpen size={15}/>阅读 README<ArrowUpRight size={14}/></a>
        {state.mode==='local'&&<button disabled={disabled} onClick={()=>act({action:'check',repo:p.repo},'维护状态已更新')}><RefreshCw size={14} className={busy==='check'?'spin':''}/>检查维护状态</button>}
        {check&&<small>{check.date} · {check.status} · {check.license}</small>}
      </div>
    </div>}
  </article>
}
