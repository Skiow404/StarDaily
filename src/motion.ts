const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const animations=new Set<Animation>()
let lastTurn=-Infinity
let outgoing:HTMLElement|undefined

function glide(el:Element,frames:Keyframe[],duration:number,delay=0,easing='cubic-bezier(.2,.7,.22,1)'){
  const a=el.animate(frames,{duration,delay,easing,fill:'backwards'})
  animations.add(a)
  a.addEventListener('finish',()=>animations.delete(a))
  return a
}

export function interrupt(){
  for(const a of animations)a.cancel()
  animations.clear()
  outgoing?.remove()
  outgoing=undefined
}
reduced.addEventListener('change',interrupt)

export function startTurn(keyboard:boolean,phone:boolean){
  const now=performance.now()
  const rush=now-lastTurn<(animations.size?235:175)
  lastTurn=now
  interrupt()
  if(keyboard||rush||reduced.matches||!Element.prototype.animate)return false
  const prior=document.getElementById('article')
  if(prior&&!phone){
    const box=prior.getBoundingClientRect(), page=document.getElementById('page')!
    const grid=page.getBoundingClientRect()
    if(box.bottom>=0&&box.top<=innerHeight){
      const ghost=prior.cloneNode(true) as HTMLElement
      ghost.removeAttribute('id')
      ghost.inert=true
      ghost.setAttribute('aria-hidden','true')
      ghost.className='outgoing'
      Object.assign(ghost.style,{left:box.left-grid.left+'px',top:box.top-grid.top+'px',width:box.width+'px',height:box.height+'px'})
      page.append(ghost)
      outgoing=ghost
      glide(ghost,[{opacity:1,transform:'none'},{opacity:0,transform:'translateX(-16px)'}],68,0,'cubic-bezier(.19,.46,.33,1)').onfinish=()=>ghost.remove()
    }
  }
  return true
}

export function turn(article:HTMLElement,row:HTMLElement,phone:boolean){
  if(phone){
    glide(article,[{opacity:0,transform:'translateY(-9px)',clipPath:'inset(0 0 72%)'},
      {opacity:1,transform:'none',clipPath:'inset(0)'}],220,0,'cubic-bezier(.2,.7,.2,1)')
    return
  }
  const heading=article.querySelector('h2')!, t=heading.getBoundingClientRect()
  const range=document.createRange()
  range.selectNodeContents(row.querySelector('.brief')!)
  const lines=Array.from(range.getClientRects())
  const r=lines.at(-1)??row.getBoundingClientRect()
  const dx=Math.max(0,t.left-Math.max(r.right,...lines.map(l=>l.right))-13)
  const dy=Math.max(0,Math.min(article.offsetHeight,r.top+r.height*.5-t.top-t.height*.5))
  const move=(x:number,y:number)=>[{transform:`translate3d(${-x}px,${y}px,0)`},{transform:'translate3d(0,0,0)'}]
  const fade=[{opacity:0},{opacity:1}]
  glide(heading,move(Math.min(61,dx),Math.min(t.height*.54,dy*.25)),112,14,'cubic-bezier(.18,.53,.21,1)')
  glide(heading,fade,63,15,'cubic-bezier(.4,0,.22,1)')
  // Let the heading settle before the body starts travelling.
  for(const [selector,start,len,slide] of [['.byline',72,110,17],['.story',117,171,42],['.actions',183,147,22]] as const){
    const el=article.querySelector(selector)!
    const y=(selector==='.story'?1:.55)*Math.min(22,dy*.13)
    glide(el,fade,83,start,'cubic-bezier(.35,0,.35,1)')
    glide(el,move(Math.min(slide,dx+1),y),len-18,start+18,'cubic-bezier(.25,.20,.18,1)')
  }
}

export function showDesk(desk:HTMLElement){
  if(!reduced.matches&&typeof Element.prototype.animate==='function')
    glide(desk,[{opacity:.05,clipPath:'inset(0 0 85% 0)',transform:'translateY(-12px)'},{opacity:1,clipPath:'inset(0)',transform:'none'}],220,35)
}
