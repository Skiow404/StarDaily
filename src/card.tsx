import {mode} from './client.ts'
import {excerpt,lanes} from './types.ts'
import type {Snapshot,Project} from './types.ts'

export type Act=(data:Record<string,unknown>,msg?:string)=>Promise<boolean>
export const title=(p:Project)=>p.repo.split('/')[1]
export function shortTitle(p:Project){
  const name=mode==='demo'&&p.example?p.example.name:title(p)
  return name.length>26?name.slice(0,12)+'…'+name.slice(-8):name
}
export const summary=(p:Project)=>p.summary?.trim()||'项目暂无简介，请查看仓库说明。'
export function brief(p:Project){
  const text=summary(p)
  if(Array.from(text).length<=68)return text
  const first=excerpt(text,65)
  // Keep whole words where possible, including descriptions without spaces.
  const cut=first.lastIndexOf(' ')
  return (cut>=40?first.slice(0,cut):first).trimEnd()+'…'
}
export function toggleSave(p:Project,state:Snapshot,act:Act){
  const saved=state.saved.includes(p.repo)
  return act({action:'save',repo:p.repo,value:!saved},(saved?'已取消收藏 ':'已收藏 ')+shortTitle(p))
}

type Props={p:Project;state:Snapshot;act:Act;busy:string;day?:string;phone:boolean;save:()=>void}
export function Article({p,state,act,busy,day,phone,save}:Props){
  const saved=state.saved.includes(p.repo)
  const check=state.checks[p.repo]
  const priorVote=state.feedback.find(v=>v.repo===p.repo)
  const otherTopic=state.mode==='local'&&priorVote&&priorVote.topic!==p.topic
  const link='https://github.com/'+p.repo
  const local=state.mode==='local'
  const example=local?undefined:p.example
  const headline=local?(phone||title(p).length>26?'匹配「'+p.keyword+'」':title(p)):example?.headline||p.topic||title(p)
  const count=p.stars>=1000?(p.stars/1000).toFixed(1).replace(/\.0$/,'')+'k':String(p.stars)
  return <article id="article" aria-label={p.repo+' 的说明'}>
    <h2>{headline}</h2>
    <div className="byline">
      <a href={link} target="_blank" rel="noopener noreferrer">{p.repo}</a>
      <span>{p.lang||'语言未标注'}</span><span>{p.license||'许可待核实'}</span>
      {Number.isFinite(p.stars)&&<span title={p.stars.toLocaleString()+' stars'}>{count} stars</span>}
      {local&&<span>{lanes[p.lane]}{p.topic&&p.topic!==title(p)?' · '+p.topic:''}</span>}
    </div>
    <div className="story">
      {((phone&&!example)||brief(p)!==summary(p))&&<p dir="auto">{summary(p)}</p>}
      <p aria-label="为什么推荐">{p.reason}</p>
      <p aria-label="怎么上手">{p.tip}</p>
      {example?.code&&<pre><code>{example.code}</code></pre>}
      {local&&<div className="review">
        {check?<span className="status">{check.date} · {check.status} · {check.license}（对照最近收录）
          {check.status!=='不可访问'&&check.license!==p.license&&' · 与本期许可标注不同'}</span>:p.stale&&<span>久未更新</span>}
        <button aria-disabled={!!busy} onClick={()=>!busy&&act({action:'check',repo:p.repo},'维护状态已更新')}>检查维护状态</button>
      </div>}
    </div>
    {otherTopic&&<p className="review">该仓库已有反馈，作用于主题「{priorVote.topic}」。再点已选反馈可撤销。</p>}
    <div className="actions">
      <a href={link+'#readme'} target="_blank" rel="noopener noreferrer">阅读 README</a>
      <button aria-label={saved?'取消收藏':'收藏项目'} aria-pressed={saved} onClick={()=>{if(!busy)save()}} aria-disabled={!!busy}>{saved?'已收藏':'收藏'}</button>
      {(['useful','less'] as const).map((value,index)=>{
        const active=priorVote?.vote===value,label=index?'少推':'有用'
        return <button key={value} aria-disabled={!!busy} aria-pressed={active} title={active?'撤销反馈':label}
          onClick={()=>!busy&&act({action:'vote',repo:p.repo,day,value:active?null:value},active?'已撤销反馈':'已记录反馈，再点一次可撤销')}>{active?'已选'+label:label}</button>
      })}
    </div>
  </article>
}
