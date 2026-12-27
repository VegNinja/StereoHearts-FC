import React from 'react'
import {Goal, RotateCcw, ChevronDown} from 'lucide-react'
import {buildName} from './analysis.mjs'

const lines=[
  ['Forward','LS','RS'],
  ['Midfielder','CAM'],
  ['Midfielder','LCM','RCM'],
  ['Midfielder','CDM'],
  ['Defender','LB','LCB','RCB','RB'],
  ['Goalkeeper','GK']
]
const metrics=[
  ['Games',(_,n)=>n],
  ['Win rate',({w},n)=>100*w/n],
  ['Goals/game',({gf},n)=>gf/n],
  ['Conceded/game',({ga},n)=>ga/n],
  ['Goal diff/game',({gd},n)=>gd/n],
  ['Points/game',({w,d},n)=>(3*w+d)/n]
]
function format(value,i){
  if(value==null)return '—'
  if(i===0)return value
  if(i===1)return value.toFixed(1)+'%'
  return value.toFixed(2)
}

export function Pitch({games,names,Panel,Select,Shirt,results,stats,lineup,setLineup}){
  const picks=Object.values(lineup)
  const pool=games.flatMap(m=>m.pool)
  const matches=games.filter(m=>picks.every(({id,role,build})=>
    m.pool.some(p=>p.id===id&&p.role===role&&(!build||p.build===build))))
  const selected=stats(matches),club=stats(games)

  function slot(role,pos){
    const pick=lineup[pos]
    const players=pool.filter(p=>p.role===role)
    const ids=[...new Set(players.map(p=>p.id))].filter(id=>id===pick?.id||!picks.some(p=>p.id===id))
    const builds=[...new Set(players.filter(p=>p.id===pick?.id&&p.build>0).map(p=>p.build))]
    function choose(value){
      const next={...lineup}
      if(value==='')delete next[pos]
      else next[pos]={id:Number(value),role,build:null}
      setLineup(next)
    }
    return <div className="pitchSlot" key={pos}>
      <label className={'pitchPick'+(pick?' filled':'')+(!ids.length?' unavailable':'')}>
        {pick?<><Shirt id={pick.id}/><b>{names[pick.id]}</b></>:<span>{ids.length?'+':'–'}</span>}
        <small>{pos}</small>
        <select aria-label={pos+' player · '+role} disabled={!ids.length} value={pick?.id??''} onChange={e=>choose(e.target.value)}>
          <option value="">{pick?'Clear '+pos:pos+' · '+role}</option>
          {ids.map(id=><option key={id} value={id}>{names[id]}</option>)}
        </select>
      </label>
      {pick&&<Select label={pos+' archetype'} items={['Any archetype',...builds.map(buildName)]}
        value={pick.build?buildName(pick.build):'Any archetype'}
        set={name=>setLineup({...lineup,[pos]:{...pick,build:builds.find(b=>buildName(b)===name)}})}/>}
    </div>
  }
  return <Panel cls="pitchPanel" title="4-1-2-1-2" icon={Goal} action={<button className="link" disabled={!picks.length} onClick={()=>setLineup({})}><RotateCcw size={14}/> Reset</button>}>
    <div className="pitchLayout">
      <div className="pitchField">
        <svg viewBox="0 0 360 520" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 260H360 M78 0V74H282V0 M134 0V28H226V0 M78 520V446H282V520 M134 520V492H226V520"/>
          <circle cx="180" cy="260" r="54"/><circle cx="180" cy="260" r="3"/>
        </svg>
        {lines.map(([role,...positions])=><div key={positions[0]}>{positions.map(pos=>slot(role,pos))}</div>)}
      </div>
      <div className="pitchStats">
        <div className="pitchSummary"><h2>Lineup</h2><b aria-live="polite">{matches.length} matching {matches.length===1?'game':'games'}</b></div>
        <p>EA groups positions by role. CAM, CM and CDM all match midfielders. Empty slots allow any teammate.</p>
        {picks.length>0&&!matches.length&&<p role="status">No games together with these filters. Clear a player or try Any archetype.</p>}
        <table><thead><tr><th>Stat</th><th>Lineup</th><th>Club</th></tr></thead>
          <tbody>{metrics.map(([label,get],i)=>{
            const a=matches.length||!i?get(selected,matches.length):null
            const b=games.length||!i?get(club,games.length):null
            const diff=i&&a!=null&&b!=null?(a-b)*(i===3?-1:1):0
            return <tr key={label}><th scope="row">{label}</th><td style={{color:diff>0?'#57e3af':diff<0?'#ff7488':undefined}}>{format(a,i)}</td><td>{format(b,i)}</td></tr>
          })}</tbody>
        </table>
      </div>
    </div>
    {!!matches.length&&<details className="pitchGames"><summary>Matching fixtures ({matches.length}) <ChevronDown size={18}/></summary>{results(matches)}</details>}
  </Panel>
}
