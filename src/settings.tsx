import {useLayoutEffect,useRef,useState} from 'react'
import {mode,offline} from './client.ts'
import {lanes,settings} from './types.ts'
import type {Direction,Lane,Snapshot} from './types.ts'
import type {Act} from './card.tsx'

declare const __VERSION__:string
const demo=mode==='demo'
export type Dialog='settings'|'about'|'reset'
type Props={
  state:Snapshot;act:Act;busy:string;error:string;fail:(text:string)=>void
  dialog:Dialog;modal:(kind:Dialog)=>void;close:()=>void;reset:()=>void
}
export function Settings({state,act,busy,error,fail,dialog,modal,close,reset}:Props){
  const [prefs,edit]=useState(()=>structuredClone(state.prefs))
  const ref=useRef<HTMLDialogElement>(null)
  useLayoutEffect(()=>{
    const el=ref.current!
    el.showModal()
    return ()=>el.close()
  },[])
  useLayoutEffect(()=>{
    ref.current?.querySelector('button')?.focus()
  },[dialog])
  useLayoutEffect(()=>{if(error)ref.current?.scrollTo(0,0)},[error])
  function patch(i:number,delta:Partial<Direction>){
    edit({...prefs,directions:prefs.directions.map((d,n)=>n===i?{...d,...delta}:d)})
  }
  return <dialog ref={ref} aria-labelledby="dialog-title" onCancel={()=>close()} onClick={e=>{if(e.target===ref.current)close()}}>
      <div className="sheet">
        <div className="dialogTitle"><h2 id="dialog-title">{dialog==='settings'?'偏好设置':dialog==='reset'?'重置演示记录？':offline?'离线演示':demo?'演示模式':'本地模式'}</h2>
          <button className="icon" aria-label="关闭" onClick={()=>close()}>关闭</button></div>
        {error&&<p role="alert" className="alert">{error}</p>}
        {dialog==='settings'?<form onSubmit={async e=>{
          e.preventDefault()
          try{const next=settings(prefs);if(await act({action:'prefs',prefs:next},'偏好已保存'))close()}
          catch(e){fail((e as Error).message)}
        }}>
          <p>每行一个英文关键词，以字母或数字开头。仅启用的词会用于 GitHub 搜索，请勿填写私人信息。修改会在下次生成时生效。</p>
          <div className="directions">{prefs.directions.map((d,i)=><div key={i} className="direction">
            <input aria-label={'关键词 '+(i+1)} value={d.keyword} maxLength={36} onChange={e=>patch(i,{keyword:e.target.value})}/>
            <select aria-label={'类型 '+(i+1)} value={d.lane} onChange={e=>patch(i,{lane:e.target.value as Lane})}>{Object.entries(lanes).map(([k,t])=><option key={k} value={k}>{t}</option>)}</select>
            <select aria-label={'优先级 '+(i+1)} value={d.priority} onChange={e=>patch(i,{priority:e.target.value as Direction['priority']})}>{['优先','关注','暂停'].map(t=><option key={t}>{t}</option>)}</select>
            <button type="button" className="icon" aria-label={'移除方向 '+(i+1)} disabled={prefs.directions.length===1} onClick={()=>edit({...prefs,directions:prefs.directions.filter((_,j)=>j!==i)})}>移除</button></div>)}</div>
          <button type="button" className="add" disabled={prefs.directions.length>=6} onClick={()=>edit({...prefs,directions:[...prefs.directions,{keyword:'',priority:'关注',lane:'focus'}]})}>添加方向</button>
          <div className="auto"><label><input type="checkbox" checked={prefs.auto} onChange={e=>edit({...prefs,auto:e.target.checked})}/>定时生成</label><input type="time" aria-label="本地生成时间" value={prefs.time} onChange={e=>edit({...prefs,time:e.target.value})} disabled={!prefs.auto}/></div>
          <small>{state.timerPaused?'本次从演示启动。勾选并保存后恢复定时，若今天已到点且尚未生成日报，将在一分钟内查询 GitHub。':'仅在本地服务运行时生效。按本机时间每天一次，错过时会在启动后补当天。'}</small>

          <div className="cta"><button type="button" className="secondary" onClick={()=>close()}>取消</button><button className="primary" disabled={!!busy}>保存设置</button></div>
        </form>:dialog==='reset'?<><p>将恢复三期样例，清空演示收藏和反馈。你自己生成的日报不受影响。</p>
          <div className="cta"><button className="secondary" onClick={()=>modal('about')}>取消</button><button className="primary" disabled={!!busy} onClick={async()=>{if(await act({action:'reset'},'演示已重置')){reset();close()}}}>确认重置</button></div></>:
        demo?<><p>这里有三期示例，星数和许可是示例快照。可试用筛选、收藏、反馈和导出。打开仓库链接会前往 GitHub。</p>
          <p>{offline?'收藏和反馈只保留到页面刷新。手动选择的主题仅本标签页记住。运行项目后可自选方向并生成真实日报。':state.timerPaused?'演示记录单独保存。本次启动已暂停本地定时。进入本地模式后可手动生成，或在偏好设置中开启并保存定时。':'演示记录单独保存。打开这个页面不会暂停已在运行的本地定时任务。'}</p>
          <div className="cta"><button className="secondary" onClick={()=>modal('reset')}>重置演示</button>
            {offline?<button className="primary" onClick={()=>close()}>继续体验</button>:<a href="/local" className="primary">进入本地模式</a>}</div></>:
          <><p>日报、收藏和偏好保存在这台电脑。生成日报和检查项目状态时请求 GitHub 公开接口。{state.timerPaused?'本次从演示启动，定时已暂停。':state.prefs.auto?'已开启定时生成。':'当前为手动生成。'}</p>
          <div className="cta"><a className="secondary" href="/demo">切换到演示</a><button className="primary" onClick={()=>modal('settings')}>偏好设置</button></div></>}
        {dialog==='about'&&<small>StarDaily · v{__VERSION__}</small>}
      </div>
    </dialog>
}
