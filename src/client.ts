import {examples} from '../examples/issues.ts'
import {defaults,localDay} from './types.ts'
import type {Snapshot,Vote} from './types.ts'
export const offline=location.protocol==='file:'
export const mode=offline||location.pathname==='/demo'?'demo':'local'
const memory:Snapshot={mode:'demo',today:localDay(),issues:examples(),saved:[],prefs:defaults,feedback:[],checks:{},lastError:''}
export async function request(action?:Record<string,unknown>):Promise<Snapshot> {
  if(offline){
    const repo=String(action?.repo)
    if(action?.action==='save')memory.saved=action.value?[...memory.saved,repo]:memory.saved.filter(s=>s!==repo)
    if(action?.action==='vote'){
      memory.feedback=memory.feedback.filter(v=>v.repo!==repo)
      if(action.value)memory.feedback.push({repo,topic:'',vote:action.value as Vote})
    }
    if(action?.action==='reset'){memory.saved=[];memory.feedback=[]}
    return structuredClone(memory)
  }
  let response
  try{ response=await fetch('/api/'+mode,action?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(action)}:{}) }
  catch{throw new Error('本地服务未连接，请重新启动 StarDaily。')}
  const payload=await response.json().catch(()=>{throw new Error('本地服务响应异常，请重新连接。')})
  if(!response.ok)throw new Error(payload.error||'请求未完成。')
  if(payload?.mode!==mode||!Array.isArray(payload.issues))throw new Error('本地服务响应异常，请重新连接。')
  return payload
}
