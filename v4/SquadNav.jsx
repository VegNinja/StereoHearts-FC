import React,{useState} from 'react'

export function usePreference(key,fallback,choices){
  const storageKey='stereohearts.400349.'+key
  const [value,set]=useState(()=>{
    try{
      const saved=JSON.parse(localStorage.getItem(storageKey))
      if(typeof saved===typeof fallback && (!choices||choices.includes(saved)))return saved
    }catch{}
    return fallback
  })
  return [value,next=>{
    set(next)
    try{localStorage.setItem(storageKey,JSON.stringify(next))}catch{}
  }]
}

export function Switch({label,items,value,set,primary=false}){
  return <div role="group" aria-label={label} className={'squadviews squadSwitch'+(primary?' primarySwitch':'')}>
    {items.map((item,i)=><button key={item} aria-pressed={value===i} onClick={()=>set(i)}>{item}</button>)}
  </div>
}
