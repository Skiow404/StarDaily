export type Lane = 'focus' | 'workflow' | 'explore'
export type Priority = '优先' | '关注' | '暂停'
export type Vote = 'useful' | 'less'
export type Direction = { keyword: string; priority: Priority; lane: Lane }
export type Preferences = { directions: Direction[]; auto: boolean; time: string }
export type Project = {
  repo: string; topic: string; lang: string; stars: number; license: string
  summary: string; reason: string; tip: string; keyword: string; lane: Lane
  pushed: string; stale?: boolean
  example?: { name:string; headline:string; code?:string }
}
export type Issue = { day: string; items: Project[]; created: string; source: 'demo' | 'github' }
export type Feedback = { repo: string; topic: string; vote: Vote }
export type Health = { status: '正常'|'已归档'|'已禁用'|'不可访问'|'久未更新'|'许可变化'|'许可待核实'; date: string; license: string }
export type Snapshot = {
  mode: 'demo' | 'local'; today: string; issues: Issue[]; saved: string[]
  prefs: Preferences; feedback: Feedback[]; checks: Record<string, Health>
  lastError: string; timerPaused?: boolean
}
export const lanes: Record<Lane,string> = { focus: '重点关注', workflow: '工作流', explore: '探索' }
export const defaults: Preferences = {
  auto: false, time: '09:00', directions: [
    {keyword: 'database', priority:'优先', lane:'focus'},
    {keyword: 'developer-tools', priority:'优先', lane:'focus'},
    {keyword: 'cli', priority:'关注', lane:'workflow'},
    {keyword: 'visualization', priority:'关注', lane:'explore'}
  ]
}
// Limit code points without splitting an accent or a joined emoji.
const graphemes=typeof Intl.Segmenter==='function'?new Intl.Segmenter():undefined
export function excerpt(text:string,limit:number){
  if(text.length<=limit)return text
  const prefix=Array.from(text).slice(0,limit).join('')
  const boundary=graphemes?.segment(text).containing(prefix.length)?.index
  return boundary===undefined?prefix:text.slice(0,boundary)
}
export function localDay(now=new Date()) {
  return [now.getFullYear(), String(now.getMonth()+1).padStart(2,'0'), String(now.getDate()).padStart(2,'0')].join('-')
}
export function isRepo(x: unknown): x is string {
  return typeof x === 'string' && /^[a-z\d-]{1,80}\/[a-z\d_.-]{1,150}$/i.test(x) && !/\/\.\.?$/.test(x)
}
export function settings(data: unknown): Preferences {
  const obj = data as Preferences
  if (!obj || !Array.isArray(obj.directions) || !obj.directions.length || obj.directions.length>6 ||
      typeof obj.auto!=='boolean' || typeof obj.time!=='string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(obj.time))
    throw new Error('请填写 1 到 6 个方向和有效时间。')
  const seen = new Set<string>()
  const directions = obj.directions.map(d=>{
    if (!d || typeof d.keyword!=='string' || !/^[a-z0-9][\w.+#-]{0,35}$/i.test(d.keyword.trim()) ||
        !['优先','关注','暂停'].includes(d.priority) || !Object.hasOwn(lanes,d.lane) || typeof d.lane!=='string')
      throw new Error('请输入英文技术关键词，例如 rust、cli 或 machine-learning。')
    const keyword = d.keyword.trim().toLowerCase()
    if (seen.has(keyword)) throw new Error('方向不能重复。')
    seen.add(keyword)
    return {keyword,priority:d.priority,lane:d.lane}
  })
  if (!directions.some(d=>d.priority!=='暂停' && d.lane!=='explore')) throw new Error('请至少启用一个重点关注或工作流方向。')
  return {directions,auto:obj.auto,time:obj.time}
}
