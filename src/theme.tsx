import {useLayoutEffect,useRef,useState} from 'react'
import {showPrint} from './landscape.ts'

const key='StarDaily:theme'
const system=matchMedia('(prefers-color-scheme: dark)')
let choice:string|null=null
try{choice=sessionStorage.getItem(key)}catch{/* Storage may be disabled, including on file URLs. */}
function apply(){
  const theme=choice==='dark'||choice==='light'?choice:system.matches?'dark':'light'
  document.documentElement.dataset.theme=theme
  return theme==='dark'
}
apply()

export function useTheme(){
  const [dark,setDark]=useState(apply)
  useLayoutEffect(()=>{
    const sync=()=>setDark(apply())
    system.addEventListener('change',sync)
    return ()=>system.removeEventListener('change',sync)
  },[])
  function toggle(){
    choice=dark?'light':'dark'
    setDark(apply())
    try{sessionStorage.setItem(key,choice)}catch{/* Keep the in-memory choice. */}
  }
  return {dark,toggle}
}

export function Woodcut({dark}:{dark:boolean}){
  const host=useRef<HTMLDivElement>(null)
  useLayoutEffect(()=>{showPrint(host.current!,dark)},[dark])
  return <div ref={host} id="print" aria-hidden="true"/>
}
