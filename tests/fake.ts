export function fixture(n:number) {
  return {full_name:'fixtures/tool-'+n,description:'Example tool '+n,language:'Rust',stargazers_count:30000-n,
    pushed_at:new Date().toISOString(),topics:['feature-'+n],license:{spdx_id:'MIT'}}
}
export const simulated:typeof fetch = async (input,opts)=>{
  const url=new URL(String(input))
  if(url.origin!=='https://api.github.com'||opts?.redirect!=='error') throw Error('Unexpected destination')
  if(url.pathname.startsWith('/repos/'))return Response.json(fixture(1))
  const word=url.searchParams.get('q')!.split(' ')[0]
  const index=['database','developer-tools','cli','visualization','rust'].indexOf(word)
  return Response.json({items:Array.from({length:20},(_,i)=>fixture((index+1)*100+i))})
}
