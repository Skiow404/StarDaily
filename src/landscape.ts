// A seeded woodcut. Both prints share the same ridges, forest and shoreline.
type Points=number[][]
function engraving(el:HTMLCanvasElement,W:number,H:number){
  let seed=114941;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),r=(lo:number,hi:number)=>lo+(hi-lo)*rand();
  const c=el.getContext('2d')!
  el.width=W*2;el.height=H*2;c.scale(2,2);c.lineCap='round';c.lineJoin='round'
  const path=(a:Points,color:string,w=1,fill=true)=>{
    if(!a.length)return
    c.beginPath();a.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))
    if(fill){c.fillStyle=color;c.closePath();c.fill()}else{c.strokeStyle=color;c.lineWidth=w;c.stroke()}
  }
  const line=(a:Points,color:string,w=1)=>path(a,color,w,false)
  const box=(x:number,y:number,w:number,h:number,color:string)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
  const dot=(x:number,y:number,s:number,color:string)=>{c.beginPath();c.arc(x,y,s,0,Math.PI*2);c.fillStyle=color;c.fill()}
  const jig=(pts:Points,s:number,detail=.9)=>{
    const noisy:Points=[]
    function branch(a:number[],b:number[],z:number){
      if(b[0]-a[0]<detail){noisy.push(a);return}
      const m=[(a[0]+b[0])/2,(a[1]+b[1])/2+r(-z,z)]
      branch(a,m,z*.62);branch(m,b,z*.62)
    }
    for(let i=1;i<pts.length;i++)branch(pts[i-1],pts[i],s)
    return noisy.concat([pts.at(-1)!])
  }
  function at(p:Points,x:number){
    let i=1,j=p.length-1
    while(i<j){const k=(i+j)>>1;if(p[k][0]<x)i=k+1;else j=k}
    const [ax,ay]=p[i-1],[bx,by]=p[i];return ay+(by-ay)*(x-ax)/(bx-ax)
  }
  function pine(x:number,y:number,h:number,col:string,tilt=0){
    const a=x+tilt,tip=y-h
    line([[a,tip],[x,y]],col,Math.max(.5,h/75))
    const n=Math.max(10,Math.round(h/3.5)),size=h*r(.105,.215)
    for(let sign of [-1,1]){
      let p=[[a,tip]]
      for(let i=1;i<=n;i++){
        const f=i/n,xx=x+tilt*(1-f),yy=tip+h*.95*f, spread=sign*size*(f**.8)*r(.58,1.25)
        p.push([xx+spread*.35,yy-h*.095*f],[xx+spread,yy+r(-.014,.021)*h],[xx+spread*r(.15,.56),yy-r(.005,.056)*h])
        if(h>53)for(let k=0;k<4;k++){
          const q=r(.45,1.06)
          line([[xx+spread*q,yy-(1-q)*h*.08],[xx+spread*q*1.15,yy+r(.002,.032)*h]],col,r(.65,1.7))
        }
      }
      path([...p,[x,y-h*.04]],col)
    }
  }
  function forest(a:Points,col:string,max:number,step=2.3){
    for(let x=a[0][0];x<a.at(-1)![0];x+=r(step*.4,step*1.6)){
      const y=at(a,x),k=Math.max(.18,Math.abs(x-681)/695)
      pine(x,y+1.8,r(.22,1)*max*k+3,col,r(-.5,.5))
    }
  }
  const bird=(x:number,y:number,s:number,col:string)=>{c.save();c.translate(x,y);c.scale(s,s);c.rotate(r(-.28,.28));c.fillStyle=col;c.beginPath();c.moveTo(-14,-6);c.quadraticCurveTo(-4,-6,0,0);c.quadraticCurveTo(5,-7,16,-6);c.quadraticCurveTo(5,-5,0,3);c.quadraticCurveTo(-6,-4,-14,-6);c.fill();c.restore()}
  return {c,r,rand,box,path,dot,line,jig,at,pine,forest,bird}
}
// 同一块木版，按照前后景分三次上色。沿用原稿的轮廓、刀路、松树与水线。
function daylightPrint(el:HTMLCanvasElement,paper:string) {
  const W=1280,H=234
  const ink='#263f43', vermilion='#ce5638'
  const {c,r,rand,box,path,dot,line,jig,at,pine,forest,bird}=engraving(el,W,H)
  dot(861,72,55,vermilion)
  for(let i=0;i<33;i++){const y=r(47,125);box(r(786,923),y,r(10,100),r(.4,2.3),paper)}
  for(let i=0;i<150;i++)box(r(30,W-20),r(30,175),r(2,62),r(.25,.7),'#734e3229')

  function ridgeLine(pts:Points,noise:number,space:number,weight:number,face:string,edge:string,shadow:string) {
    const ridge=jig(pts,noise,1.4)
    path([...ridge,[pts.at(-1)![0],H+8],[pts[0][0],H+8]],face)
    line(ridge,edge,weight)
    for(let x=pts[0][0]+2;x<pts.at(-1)![0]-2;x+=r(space*.75,space*1.25)){
      const y=at(ridge,x),slope=(at(ridge,x+5)-at(ridge,x-5))/10
      const shade=Math.min(1,Math.max(.04,.46+slope*.63+.25*Math.cos(x*.095)))
      let xx=x,yy=y
      const len=r(16,100)*(.25+shade)
      // 多留出迎光面。阴面的浅色套印不越过山脊。
      const points=[]
      for(let j=0;j<len;j+=5){
        const nx=xx-r(1.4,5.8),ny=yy+r(3,7)
        if(nx<pts[0][0]||ny<at(ridge,nx)+.5)break
        if(rand()>.16)line([[xx,yy],[nx,ny]],edge,(.35+shade*1.1)*weight*(1-j/(len*1.35)))
        points.push([nx,ny]);xx=nx;yy=ny
      }
      if(points.length>2 && shade>.48){
        const retreat=Math.min(4,space*1.48)
        const reverse=points.slice(1).reverse().map(([a,b])=>[a+retreat,b+.6])
        path([ ...points,...reverse ],shadow)
      }
    }
    return ridge
  }
  ridgeLine([[5,192],[185,111],[270,137],[396,60],[475,102],[668,80],[751,129],[888,102],[951,123],[1100,67],[1260,168]],14,4,1.2,'#f3efe3','#7c8e8d','#a4b5b639')
  const tall=ridgeLine([[0,209],[95,176],[205,132],[240,148],[356,111],[437,137],[556,55],[606,70],[653,36],[731,107],[765,101],[858,161],[968,133],[1082,95],[1217,155],[1280,157]],12,2.6,1.42,paper,'#385159','#5475844f')
  for(let i=0;i<40;i++){let x=r(350,800),y=at(tall,x);line([[x,y+1],[x-4,y+8],[x-9,y+12],[x-24,y+28]],'#29434f',r(.8,1.25))}
  ridgeLine([[0,221],[187,173],[285,157],[431,184],[533,142],[686,182],[766,190],[943,157],[1112,139],[1279,201]],7,2.65,1.2,'#dce1db','#49616a','#71888d47')
  for(let i=0;i<190;i++){const x=r(0,W),y=r(144,210);box(x,y,r(25,140),r(1,4.4),paper)}
  box(0,200,W,44,paper)
  for(let i=0;i<380;i++){
    const y=r(198,232),x=r(50,1200)
    box(x,y,r(3,76),r(.5,1.35),Math.abs(x-833)<38 && y>215?'#c36943ad':'#455c62ae')
  }
  for(const side of [
    [[-1,222],[190,198],[220,189],[355,196],[470,203],[658,207],[710,210]],
    [[758,208],[818,199],[925,180],[1010,168],[1084,165],[1181,190],[1290,205]]]){
    const p=jig(side,4),land='#395356'
    path([...p,[p.at(-1)![0],218],[p[0][0],222]],land)
    forest(p,land,38,3.5)
  }
  for(let i=0;i<140;i++)box(r(0,1264),r(205,231),r(2,60),r(.5,2.6),paper)
  for(let i=0;i<26;i++){let x=r(982,1230);pine(x,r(212,224),r(25,98)*(1-Math.abs(x-1090)/230),ink,r(-3,4))}
  for(const [x,y,h] of [[91,224,80],[105,224,129],[122,228,72],[157,223,100],[41,226,61],[1122,222,131],[1160,220,160],[1180,216,91]])pine(x,y,h,ink,r(-3,3))
  for(const a of [[264,72,1.05],[310,58,.84],[347,74,.57],[227,45,.6]])bird(a[0],a[1],a[2],ink)
  const pixels=c.getImageData(0,0,el.width,el.height),a=pixels.data
  for(let i=0;i<a.length;i+=4){
    if(!a[i+3])continue
    const noise=(rand()+rand()-1)*(a[i]>235?8:38)
    a[i]+=noise;a[i+1]+=noise;a[i+2]+=noise
  }
  c.putImageData(pixels,0,0)
}

function nightPrint(el:HTMLCanvasElement,paper:string) {
  const W=1280,H=234, ink="#e8e0cc", rust="#e58862"
  const {c,r,rand,box,path,dot,line,jig,at,pine,forest,bird}=engraving(el,W,H)
  // A spot ink, and engraved slopes whose hatch follows the cuts in the ridge.
  dot(861,72,55,rust)
  for(let i=0;i<33;i++){const y=r(47,125);box(r(786,923),y,r(10,100),r(.4,2.3),paper)}
  for(let i=0;i<150;i++){let x=r(30,W-20);box(x,r(30,175),r(2,62),r(.25,.7),ink+'35')}
  function etched(pts:Points,noise:number,space:number,weight:number) {
    const ridge=jig(pts,noise,1.4)
    path([...ridge,[pts.at(-1)![0],H+8],[pts[0][0],H+8]],paper)
    line(ridge,ink,weight)
    for(let x=pts[0][0]+2;x<pts.at(-1)![0]-2;x+=r(space*.75,space*1.25)){
      const y=at(ridge,x),slope=(at(ridge,x+5)-at(ridge,x-5))/10
      const shade=Math.min(1,Math.max(.04, .46+slope*.63+.25*Math.cos(x*.095)))
      let xx=x,yy=y
      const len=r(16,100)*(.25+shade)
      for(let j=0;j<len;j+=5){
        let nx=xx-r(1.4,5.8),ny=yy+r(3,7)
        if(nx<pts[0][0]||ny<at(ridge,nx)+.5)break
        if(rand()>.16)line([[xx,yy],[nx,ny]],ink,(.35+shade*1.1)*weight*(1-j/(len*1.35)))
        xx=nx;yy=ny
      }
    }
    return ridge
  }
  etched([[5,192],[185,111],[270,137],[396,60],[475,102],[668,80],[751,129],[888,102],[951,123],[1100,67],[1260,168]],14,4,.85)
  const tall=etched([[0,209],[95,176],[205,132],[240,148],[356,111],[437,137],[556,55],[606,70],[653,36],[731,107],[765,101],[858,161],[968,133],[1082,95],[1217,155],[1280,157]],12,2.6,1.36)
  for(let i=0;i<40;i++){let x=r(350,800),y=at(tall,x);line([[x,y+1],[x-4,y+8],[x-9,y+12],[x-24,y+28]],ink,r(.8,1.25))}
  etched([[0,221],[187,173],[285,157],[431,184],[533,142],[686,182],[766,190],[943,157],[1112,139],[1279,201]],7,2.65,1.12)
  for(let i=0;i<190;i++){let x=r(0,W),y=r(144,210);box(x,y,r(25,140),r(1,4.4),paper)}
  box(0,200,W,44,paper)
  for(let i=0;i<380;i++){const y=r(198,232),x=r(50,1200);box(x,y,r(3,76),r(.5,1.35),ink)}
  for(let side of [
    [[-1,222],[190,198],[220,189],[355,196],[470,203],[658,207],[710,210]],
    [[758,208],[818,199],[925,180],[1010,168],[1084,165],[1181,190],[1290,205]]]){
    const p=jig(side,4);path([...p,[p.at(-1)![0],218],[p[0][0],222]],ink);forest(p,ink,38,3.5)
  }
  for(let i=0;i<140;i++)box(r(0,1264),r(205,231),r(2,60),r(.5,2.6),paper)
  for(let i=0;i<26;i++){let x=r(982,1230);pine(x,r(212,224),r(25,98)*(1-Math.abs(x-1090)/230),ink,r(-3,4))}
  for(const [x,y,h] of [[91,224,80],[105,224,129],[122,228,72],[157,223,100],[41,226,61],[1122,222,131],[1160,220,160],[1180,216,91]])pine(x,y,h,ink,r(-3,3))
  for(const a of [[264,72,1.05],[310,58,.84],[347,74,.57],[227,45,.6]])bird(a[0],a[1],a[2],ink)
  // Fine random dots, like ink on uncoated paper.
  const pixels=c.getImageData(0,0,el.width,el.height),a=pixels.data
  for(let i=0;i<a.length;i+=4){if(!a[i+3])continue;const noise=(rand()+rand()-1)*36;a[i]+=noise;a[i+1]+=noise;a[i+2]+=noise}
  c.putImageData(pixels,0,0)
}

const prints=new Map<string,HTMLCanvasElement>()
export function showPrint(host:HTMLElement,dark:boolean){
  const paper=getComputedStyle(host).getPropertyValue('--print-surface').trim()
  let canvas=prints.get(paper)
  if(!canvas){
    canvas=document.createElement('canvas')
    if(!canvas.getContext('2d'))return
    if(dark)nightPrint(canvas,paper);else daylightPrint(canvas,paper)
    prints.set(paper,canvas)
  }
  host.replaceChildren(canvas)
}
