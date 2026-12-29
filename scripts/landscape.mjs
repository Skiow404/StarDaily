// A small, deterministic print landscape. Paths are generated locally at build time.
export function landscape() {
  let seed=701
  function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
  const n=x=>+x.toFixed(1)
  const svg=[`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 224" width="1200" height="224" preserveAspectRatio="none">
    <defs>
      <linearGradient id="sky" x2="0%" y2="100%"><stop stop-color="#a4c9c3"/><stop offset=".6" stop-color="#ffdfac"/><stop offset="1" stop-color="#ffe4b8"/></linearGradient>
      <linearGradient id="light"><stop offset="0" stop-color="#fcf6e9"/><stop offset=".24" stop-color="#fcf6e9"/><stop offset=".58" stop-color="#fcf6e9" stop-opacity="0"/></linearGradient>
      <linearGradient id="fog" x2="0%" y2="100%"><stop stop-color="#ffe8b8"/><stop offset=".3" stop-color="#fddca7"/><stop offset="1" stop-color="#90c1b6"/></linearGradient>
      <linearGradient id="sun" x2="0%" y2="100%"><stop stop-color="#fff7cb"/><stop offset="1" stop-color="#ffbc57"/></linearGradient>
      <radialGradient id="dawn"><stop stop-color="#ffe293"/><stop offset="1" stop-color="#ffe5af" stop-opacity="0"/></radialGradient>
      <filter id="paper"><feTurbulence type="fractalNoise" baseFrequency=".54" numOctaves="3" stitchTiles="stitch"/></filter>
      <path id="fir" d="M0 0L-1.3 6 -0.6 5.6 -2.2 9 -1 8.6 -3.6 13 -1.6 12 -4.6 16.6 -2 15.8 -5.2 20 -0.5 19.1 -0.4 22 0.5 22 0.5 19 5.3 20 2.1 15.8 4.6 16.6 1.6 12 3.6 13 1 8.6 2.5 9 0.6 5.6 1.3 6Z"/>
    </defs>
    <path fill="url(#sky)" d="M0 0H1200V224H0Z"/>
    <ellipse fill="url(#dawn)" cx="867" cy="99" rx="272" ry="132"/>
    <circle cx="867" cy="97" r="53" fill="url(#sun)"/>`]
  for(let i=0;i<23;i++){
    let x=395+random()*850,y=20+random()*92
    svg.push(`<path opacity="${n(.25+random()*.45)}" fill="#fff4d9" d="M${n(x-65)} ${n(y)}q25 -1 37 -3t21 -3q22 -8 35 0l42 3 47 1Z" transform="translate(0 ${n(random()*12)})"/>`)
  }
  for(const [x,y,s] of [[645,46,7],[675,35,4],[1048,22,6],[596,77,4],[762,26,2],[732,47,2],[936,36,3],[996,16,2]]){
    svg.push(`<path fill="#fff7db" transform="translate(${x} ${y}) scale(${s})" d="M0 -1Q.08 -.06 .8 0Q.08 .06 0 1Q-.08 .06 -.8 0Q-.08 -.06 0 -1"/>`)
  }
  function ridge(points,color,rough,trees=0){
    const a=[]
    function line(x,y,b,v) {
      if(b-x<4){a.push([n(x),n(y)]);return}
      const t=.38+.24*random()
      const u=x+(b-x)*t, w=y+(v-y)*t+(random()-.5)*Math.sqrt(b-x)*rough
      line(x,y,u,w);line(u,w,b,v)
    }
    for(let i=1;i<points.length;i++)line(...points[i-1],...points[i])
    const [x,y]=points.at(-1)
    const tip=x<1200?`L${x-39} ${y+6}L${x-130} 240`:'V240'
    svg.push(`<path fill="${color}" d="M${a.map(t=>t.join(' ')).join('L')}L${x} ${y}${tip}H${points[0][0]}Z"/>`)
    if(trees) {
      svg.push(`<g fill="${color}">`)
      for(const [tx,ty] of a){
        if(random()<.36)continue
        const size=trees*(.18+.9*random())
        svg.push(`<use href="#fir" transform="translate(${tx} ${n(ty-size*.78)}) scale(${(size/22).toFixed(2)})"/>`)
      }
      svg.push('</g>')
    }
  }
  ridge([[180,162],[360,86],[442,115],[582,74],[617,94],[691,85],[763,118],[792,106],[846,128],[905,106],[933,109],[1020,72],[1048,77],[1110,47],[1205,97]],'#c0bc9e',2.1)
  ridge([[205,122],[461,138],[540,111],[637,131],[724,100],[810,145],[868,139],[956,113],[998,121],[1082,75],[1205,48]],'#8ba9a1',1.7)
  ridge([[275,110],[399,144],[548,118],[694,156],[774,149],[847,165],[907,147],[1018,124],[1151,88],[1205,98]],'#639591',1.35)
  svg.push('<path fill="url(#fog)" d="M350 158 H1200 V224 H350Z"/>')
  for(let i=0;i<100;i++){
    const y=158+random()*66, x=871+(random()-.5)*(y-90)*1.5
    svg.push(`<path stroke="#fff4c0" opacity=".63" stroke-width="${n(.4+random()*1.6)}" d="M${n(x)} ${n(y)}h${n(random()*27)}"/>`)
  }
  ridge([[883,232],[928,182],[915,177],[959,159],[1051,137],[1113,100],[1205,69]],'#407e78',1.2,10)
  ridge([[115,140],[357,104],[484,110],[600,139],[697,146],[792,168],[821,174]],'#4e8a82',1.2,8)
  svg.push('<path d="M530 170L821 173L765 178L826 183Q879 191 791 197T803 229H480Z M1200 170L944 171Q831 179 905 185T888 199L842 209Q823 214 950 225H1200Z" fill="#669c90"/>')
  ridge([[173,160],[376,136],[488,144],[611,164],[690,170],[785,191]],'#2d6b64',1.1,16)
  ridge([[826,232],[881,210],[1010,165],[1066,153],[1205,96]],'#1f625c',1.2,23)
  ridge([[242,208],[479,159],[595,189],[666,200],[770,230]],'#18544e',1.35,27)
  ridge([[913,233],[1005,204],[1141,160],[1205,143]],'#113f3e',1.5,44)
  for(const [x,y,s] of [[1134,88,5],[1154,126,3.8],[1082,128,4],[1180,42,6.6],[1118,111,3.7],[1010,171,2],[504,127,3],[576,129,3.4],[589,147,2.6],[611,167,2]]){
    svg.push(`<use href="#fir" fill="#103f3c" transform="translate(${x} ${y}) scale(${s*.86} ${s})"/>`)
  }
  for(const [x,y,s] of [[735,68,.91],[764,58,.66],[779,76,.54],[710,78,.51]]){
    svg.push(`<path transform="translate(${x} ${y}) scale(${s})" d="M-12 -5Q-4 -4 0 1 Q4 -5 11 -6Q4 -3 0 4Q-5 -2 -12 -5" fill="#2e574f"/>`)
  }
  svg.push('<path fill="url(#light)" d="M0 0H1200V224H0Z"/><rect width="100%" height="100%" opacity=".16" filter="url(#paper)" style="mix-blend-mode:multiply"/></svg>')
  return svg.join('\n')
}
