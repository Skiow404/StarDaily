import type { Direction, Project, Health, Snapshot, Issue } from './types.ts'
import { excerpt, isRepo, localDay } from './types.ts'
import { selectFive } from './select.ts'

type Repo = {
  full_name:string; description?:string; language?:string; license?:{spdx_id?:string}
  archived?:boolean; disabled?:boolean; fork?:boolean; private?:boolean
  stargazers_count:number; pushed_at:string; topics?:string[]
}
export class PublicError extends Error {}
type Requester = typeof fetch
const validLicense = (id?:string) => !!id && !['NOASSERTION','NONE','UNKNOWN'].includes(id.toUpperCase()) && /^[a-z\d.+-]{2,55}$/i.test(id)
const stale = (date:string) => Date.now()-Date.parse(date)>365*86400000
async function request(path:string,transport:Requester,signal?:AbortSignal) {
  const abort=AbortSignal.timeout(16000)
  let response:Response
  try{
    response=await transport('https://api.github.com'+path,{
      headers:{Accept:'application/vnd.github+json','User-Agent':'StarDaily-Local/0.2.0'},
      redirect:'error',signal:signal?AbortSignal.any([abort,signal]):abort
    })
  } catch {throw new PublicError('连接 GitHub 失败，请检查网络后重试。已保存的日报可离线阅读。')}
  if(response.status===403||response.status===429)throw new PublicError('GitHub 暂时限制请求，请稍后再试。')
  if(response.status===404)return null
  if(!response.ok)throw new PublicError('GitHub 返回 '+response.status+'，本次未写入。')
  return response.json()
}
export function candidate(r:Repo,d:Direction):Project|null {
  const id=r?.license?.spdx_id
  if(!r || !isRepo(r.full_name) || r.private || r.disabled || r.fork || r.archived || !validLicense(id) ||
     !Number.isSafeInteger(r.stargazers_count) || r.stargazers_count<=50 || !Number.isFinite(Date.parse(r.pushed_at)))return null
  const topics=Array.isArray(r.topics)?r.topics.filter(t=>typeof t==='string' && /^[a-z\d-]{1,50}$/i.test(t)):[]
  const matches=topics.includes(d.keyword)
  const topic=topics.find(t=>t!==d.keyword && t!==r.language?.toLowerCase() && !['opensource','open-source','awesome','hacktoberfest','library'].includes(t)) || r.full_name.split('/')[1]
  const description=String(r.description||'').replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]+/g,' ').trim()
  const summary=excerpt(description,240)||'项目暂无简介，请查看仓库说明。'
  return {repo:r.full_name,topic,keyword:d.keyword,lane:d.lane,license:id!,stars:r.stargazers_count,summary,
    lang:r.language||'未标注',pushed:r.pushed_at.slice(0,10),stale:stale(r.pushed_at),
    reason:(matches?'仓库标签包含':'仓库搜索匹配')+'「'+d.keyword+'」，属于你的'+(d.priority==='优先'?'优先':'关注')+'方向。'+
        '最近推送于 '+r.pushed_at.slice(0,10)+'。'+(stale(r.pushed_at)?'超过一年未更新，采用前建议确认维护情况。':''),
    tip:'查看 README 中的安装条件和使用示例，确认 '+id+' 许可适合你的用途，再尝试最小示例。'}
}
export async function generate(s:Snapshot,transport:Requester=fetch,signal?:AbortSignal):Promise<Issue> {
  if(s.mode!=='local')throw new PublicError('离线演示不连接 GitHub。')
  if(s.issues.some(i=>i.day===s.today))throw new PublicError('今天的日报已生成。')
  const pool:Project[]=[]
  const enabled=s.prefs.directions.filter(d=>d.priority!=='暂停')
  // Only explicitly configured keywords leave this machine. No free-form notes or project history.
  for(const d of enabled) {
    const params=new URLSearchParams({q:d.keyword+' in:name,description,topics stars:>50 archived:false fork:false is:public',sort:'stars',order:'desc',per_page:'60'})
    const data=await request('/search/repositories?'+params,transport,signal)
    if(!Array.isArray(data?.items))throw new PublicError('GitHub 未返回有效的搜索结果。')
    for(const item of data.items){
      const p=candidate(item,d)
      if(p)pool.push(p)
    }
  }
  const items=selectFive(pool,s.prefs,s.feedback.slice(0,250),s.issues,s.checks)
  if(items.length!==5)throw new PublicError('去重和许可证筛选后不足五个主题。请加入更宽泛的英文方向再生成。')
  return {day:s.today,source:'github',items,created:new Date().toISOString()}
}
export async function inspect(p:Project,transport:Requester=fetch):Promise<Health> {
  if(!isRepo(p.repo))throw new PublicError('仓库名称无效。')
  const r:Repo|null=await request('/repos/'+p.repo,transport)
  const license=r?.license?.spdx_id||'未标注'
  const status=!r?'不可访问':r.archived?'已归档':r.disabled?'已禁用':!validLicense(license)?'许可待核实':
    license!==p.license?'许可变化':stale(r.pushed_at)?'久未更新':'正常'
  return {status,date:localDay(),license}
}
