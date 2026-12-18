import React,{useState} from 'react'
import {buildName} from './analysis.mjs'

const defaults=['Win Rate','Goals','Assists','Second Assists','Possession Won','Possession Lost','Passes','Pass Accuracy','Man of the Match','Feedback Choose to Pass']
const label=key=>key==='feedbackChoseToPass'?'Feedback Choose to Pass':key.replace(/([a-z0-9])([A-Z])/g,'$1 $2').replace(/^./,c=>c.toUpperCase())

export function Explorer({games,names,mainRole,Select,counters}){
  const [window,setWindow]=useState('All games')
  const [kind,setKind]=useState('All archetypes')
  const [mode,setMode]=useState('Totals')
  const [query,search]=useState('')
  const [chosen,choose]=useState(defaults)
  const [sort,order]=useState(['Apps',-1])
  const options=[...new Set(games.flatMap(m=>m.pool.map(p=>buildName(p.build))))].sort()
  const selected=options.includes(kind)?kind:'All archetypes'
  const recent=games.slice(-Number(window.split(' ')[1])||0)
  const matches=selected==='All archetypes'?recent:recent.map(m=>({
    ...m,pool:m.pool.filter(p=>buildName(p.build)===selected)
  })).filter(m=>m.pool.length)
  const fields={
    Goals:p=>p.goals,Assists:p=>p.assists,Passes:p=>p.passes,
    'Man of the Match':p=>p.motm,'Possession Won':p=>p.won,'Possession Lost':p=>p.lost,
    'Inaccurate Passes':p=>p.attempts>=p.passes?p.attempts-p.passes:null,
    TESTpossessionLost:p=>p.attempts>=p.passes?p.lost+p.attempts-p.passes:null,
    'Pass Accuracy':p=>p.passes,'Pass Attempts':p=>p.attempts,'Tackles Made':p=>p.tackles,
    Shots:p=>p.shots,Rating:p=>p.rating,
    ...Object.fromEntries(counters.map((k,i)=>[label(k),p=>p.extra?.[i]])),
    'Win Rate':p=>p.win
  }
  const all=Object.keys(fields).sort()
  const found=all.filter(k=>k.toLowerCase().includes(query.trim().toLowerCase()))
  const stats=query.trim()?found:chosen.filter(k=>fields[k])
  const columns=['Player','Position','Apps',...stats]
  const rows=names.flatMap((name,id)=>{
    const apps=matches.flatMap(m=>m.pool.filter(p=>p.id===id).map(p=>({...p,win:m.w})))
    if(!apps.length)return []
    const row={Player:name,Position:mainRole(matches,id),Apps:apps.length}
    for(const k of stats){
      const values=apps.map(fields[k])
      const total=values.reduce((a,b)=>a+b,0)
      if(k==='Win Rate'){
        row[k]=100*total/apps.length
        continue
      }
      const attempts=apps.reduce((a,p)=>a+p.attempts,0)
      row[k]=values.some(v=>v==null)?null:k==='Pass Accuracy'?
        (attempts?total*100/attempts:null):total/(mode==='Totals'?1:apps.length)
    }
    return [row]
  })
  const [key,dir]=columns.includes(sort[0])?sort:['Apps',-1]
  rows.sort((a,b)=>a[key]==null?Number(b[key]!=null):b[key]==null?-1:
    dir*(typeof a[key]==='string'?a[key].localeCompare(b[key]):a[key]-b[key]))
  const format=(k,v)=>v==null?'—':typeof v==='string'?v:
    v.toLocaleString('en-GB',{maximumFractionDigits:2})+(k==='Pass Accuracy'||k==='Win Rate'?'%':'')
  return <section className="explorer">
    <div className="tools">
      <input type="search" aria-label="Search statistics" placeholder="Search all statistics" value={query} onChange={e=>search(e.target.value)}/>
      <Select label="Match window" items={['All games','Last 10','Last 5','Last 3','Last 1']} value={window} set={setWindow}/>
      <Select label="Archetype" items={['All archetypes',...options]} value={selected} set={setKind}/>
      <div className="squadviews" role="group" aria-label="Display"
        style={{flex:'1 0 215px',maxWidth:'100%',flexWrap:'nowrap',gap:0}}>
        {['Totals','Per appearance'].map((option,i)=>
          <button key={option} type="button" aria-pressed={mode===option}
            style={{flex:i?3:2,justifyContent:'center',minHeight:44,fontSize:'.84rem',
              padding:'8px 6px',borderRadius:i?'0 9px 9px 0':'9px 0 0 9px'}}
            onClick={()=>setMode(option)}>{option}</button>
        )}
      </div>
    </div>
    <details><summary>Choose statistics · {chosen.length} selected</summary>
      <div className="actions"><button onClick={()=>choose(defaults)}>Defaults</button><button onClick={()=>choose(all)}>Select all</button><button onClick={()=>choose([])}>Clear</button></div>
      <div className="choices">{found.map(k=><label key={k}><input type="checkbox" checked={chosen.includes(k)}
        onChange={e=>choose(e.target.checked?[...chosen,k]:chosen.filter(x=>x!==k))}/>{k}</label>)}</div>
    </details>
    {query.trim()&&<p>{found.length?'Showing all matches for your search. Clear it to return to selected columns.':'No matching statistics.'}</p>}
    {!rows.length?<p>No matching appearances. Try another archetype or a longer match window.</p>:
    <div className="statScroll" tabIndex={0}><table aria-label="Squad statistics">
      <thead><tr>{columns.map(k=><th key={k} aria-sort={key!==k?'none':dir===1?'ascending':'descending'}>
        <button onClick={()=>order([k,key===k?-dir:k==='Player'||k==='Position'?1:-1])}>{k}{key===k?(dir===1?' ↑':' ↓'):''}</button>
      </th>)}</tr></thead>
      <tbody>{rows.map(r=><tr key={r.Player}>{columns.map(k=><td key={k}>{format(k,r[k])}</td>)}</tr>)}</tbody>
    </table></div>}
    {!!rows.length&&<p>{matches.length} {selected==='All archetypes'?'club':'matching club'} {matches.length===1?'match':'matches'} · Scroll across for more stats. Tap a heading to sort. A dash means data is unavailable.</p>}
  </section>
}
