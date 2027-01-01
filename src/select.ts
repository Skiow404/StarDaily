import { lanes } from './types.ts'
import type { Project, Feedback, Preferences, Health, Issue } from './types.ts'

export const key = (s:string) => s.normalize('NFKC').toLowerCase().replace(/[\s·、_-]/g,'')
type Ranked = {p:Project;score:number}

// A search hit is one possible repo–topic pairing. If the shortlist got stuck,
// try every allowed discovery choice and match the remaining repositories to
// distinct topics. Reassign earlier hits instead of enumerating C(pool, 5).
function recoverFive(ranked:Ranked[]):Ranked[] {
  const byRepo=new Map<string,Ranked[]>()
  const discoveries:Ranked[]=[]
  for(const hit of ranked){
    if(hit.p.lane==='explore'){discoveries.push(hit);continue}
    const repo=hit.p.repo.toLowerCase()
    if(!byRepo.has(repo))byRepo.set(repo,[])
    byRepo.get(repo)!.push(hit)
  }
  if(byRepo.size<4)return []
  for(const discovery of [...discoveries,undefined]){
    const reservedRepo=discovery?.p.repo.toLowerCase()
    const reservedTopic=discovery && key(discovery.p.topic)
    const matched=new Map<string,Ranked>()
    function assign(repo:string,visited:Set<string>):boolean {
      for(const hit of byRepo.get(repo)!){
        const topic=key(hit.p.topic)
        if(topic===reservedTopic || visited.has(topic))continue
        visited.add(topic)
        const previous=matched.get(topic)
        if(!previous || assign(previous.p.repo.toLowerCase(),visited)){
          matched.set(topic,hit)
          return true
        }
      }
      return false
    }
    for(const repo of byRepo.keys()){
      if(repo===reservedRepo || !assign(repo,new Set()))continue
      if(matched.size===(discovery?4:5))
        return discovery?[...matched.values(),discovery]:[...matched.values()]
    }
  }
  return []
}

export function rank(pool:Project[], prefs:Preferences, votes:Feedback[], history:Issue[], checks:Record<string,Health>={}) {
  const priorities = new Map(prefs.directions.map(d=>[d.keyword,d.priority]))
  const health = new Map(Object.entries(checks).map(([repo,check])=>[repo.toLowerCase(),check.status]))
  const blocked = new Set(history.slice(0,14).flatMap(i=>i.items.map(p=>p.repo.toLowerCase())))
  const signals = new Map<string,number>()
  for(const f of votes) {
    if(f.vote==='less') blocked.add(f.repo.toLowerCase())
    const k=key(f.topic)
    signals.set(k,(signals.get(k)||0)+(f.vote==='useful'?9:-23))
  }
  const ranked = pool.flatMap(p=>{
    const priority=priorities.get(p.keyword)
    const check=health.get(p.repo.toLowerCase())
    if(!priority || priority==='暂停' || blocked.has(p.repo.toLowerCase()) ||
       (check && check!=='正常' && check!=='久未更新')) return []
    const signal=Math.max(-38,Math.min(15,signals.get(key(p.topic))||0))
    const relevance=p.lane==='focus'?52:p.lane==='workflow'?32:12
    const quality=Math.min(6,Math.log10(1+p.stars)*1.5)
    const score=relevance+(priority==='优先'?12:0)+signal+quality-((p.stale||check==='久未更新')?25:0)
    return [{p,score}]
  }).sort((a,b)=>b.score-a.score)
  // Reserve a place in the shortlist for each search. Bound the exact search to C(18,5).
  const shortlist: typeof ranked=[]
  const repos=new Set<string>(), topics=new Set<string>()
  function take(r:typeof ranked[number]) {
    const repo=r.p.repo.toLowerCase(), t=key(r.p.topic)
    if(shortlist.length>=18 || repos.has(repo) || topics.has(t))return
    shortlist.push(r); repos.add(repo); topics.add(t)
  }
  for(const lane of ['focus','workflow','explore'])
    for(const d of prefs.directions.filter(x=>x.lane===lane)){
      const candidates=ranked.filter(r=>r.p.keyword===d.keyword)
      const before=shortlist.length
      for(const r of candidates){take(r); if(shortlist.length>=before+(lane==='explore'?1:2))break}
    }
  for(const r of ranked)take(r)
  if(shortlist.length<5 || shortlist.filter(r=>r.p.lane!=='explore').length<4){
    const recovered=recoverFive(ranked)
    if(recovered.length)return recovered.sort((a,b)=>b.score-a.score)
  }
  return shortlist.sort((a,b)=>b.score-a.score)
}

// Prefer 3 focus + 1 workflow + 1 discovery. Redistribute empty slots, never add a second discovery.
export function selectFive(...args:Parameters<typeof rank>):Project[] {
  const ranked=rank(...args)
  let selected:Project[]=[],bestSlots=-1,best=-Infinity
  const set:Project[]=[],counts=new Map<string,number>()
  function visit(index:number,score:number,needs:number,flow:number,explore:number) {
    if(set.length===5) {
      const slots=Math.min(3,needs)+Math.min(1,flow)+explore
      if(slots>bestSlots||(slots===bestSlots&&score>best)){
        bestSlots=slots; best=score; selected=set.slice()
      }
      return
    }
    for(let i=index;i<=ranked.length-(5-set.length);i++) {
      const {p,score:s}=ranked[i], n=counts.get(p.keyword)||0
      if(explore && p.lane==='explore')continue
      set.push(p); counts.set(p.keyword,n+1)
      visit(i+1,score+s-n*11,needs+Number(p.lane==='focus'),flow+Number(p.lane==='workflow'),explore+Number(p.lane==='explore'))
      counts.set(p.keyword,n); set.pop()
    }
  }
  visit(0,0,0,0,0)
  const order={focus:0,workflow:1,explore:2}
  return selected.sort((a,b)=>order[a.lane]-order[b.lane])
}
export function markdown(i: Issue) {
  const safe=(s:string)=>s.replace(/[\r\n]+/g,' ').replace(/[\\`*_[\]<>|]/g,'\\$&')
  return ['# 星选日报 · '+i.day, i.source==='demo'?'演示日报 · 示例统计，非实时数据':'GitHub 公开仓库 · 本地筛选',
    ...i.items.map((p,n)=>[
      '## '+(n+1)+'. ['+safe(p.repo)+'](https://github.com/'+p.repo+')',
      safe(p.summary||'项目暂无简介，请查看仓库说明。'),
      [lanes[p.lane],safe(p.lang||'语言未标注'),Number.isFinite(p.stars)?'★ '+p.stars:'',safe(p.license||'许可待核实')].filter(Boolean).join(' · '),
      '推荐理由　'+safe(p.reason),'如何开始　'+safe(p.tip),
      ...(i.source==='demo'&&p.example?.code?['    '+p.example.code.replace(/[\r\n]+/g,' ')]:[])
    ].join('\n\n'))].join('\n\n')+'\n'
}
