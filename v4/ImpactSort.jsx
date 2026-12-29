import React,{useState} from 'react'

const collator=new Intl.Collator('en-GB',{numeric:true,sensitivity:'base'})

// Use the underlying values, keeping unavailable comparisons last in either direction.
export function useImpactSort(columns,initial=1){
  const [[index,direction],setSort]=useState([initial,columns[initial][2]??-1])
  const [label,get]=columns[index]
  function choose(i){
    setSort([i,i===index?-direction:columns[i][2]??-1])
  }
  function order(rows){
    return [...rows].sort((a,b)=>{
      const x=get(a),y=get(b)
      if(x==null||y==null)return Number(x==null)-Number(y==null)
      return direction*(typeof x==='string'?collator.compare(x,y):x-y)
    })
  }
  const arrow=direction===1?'↑':'↓'
  function headers(grid=false){
    return columns.map(([title],i)=>{
      const state=i!==index?'none':direction===1?'ascending':'descending'
      const button=<button className="impactSort" onClick={()=>choose(i)}
        aria-label={grid&&index===i?title+', '+state:title}>
        {title}<span aria-hidden="true">{index===i?arrow:'↕'}</span>
      </button>
      return grid?<span key={title}>{button}</span>:<th key={title} aria-sort={state}>{button}</th>
    })
  }
  const mobile=<div className="impactMobile">
    <label>Sort by <select value={index} onChange={e=>choose(Number(e.target.value))}>
      {columns.map(([title],i)=><option key={title} value={i}>{title}</option>)}
    </select></label>
    <button aria-label={'Sort '+label+(direction===1?' descending':' ascending')} onClick={()=>choose(index)}>
      {arrow} {direction===1?'Ascending':'Descending'}
    </button>
  </div>
  return {order,headers,mobile}
}
