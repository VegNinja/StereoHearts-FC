import {useImpactSort} from './ImpactSort'
import React,{useState} from 'react'
import {Shield,Users,ChevronDown} from 'lucide-react'
import {buildName} from './analysis.mjs'
import {defensiveImpact,setups} from './defensive.mjs'

const labels={n:'Apps',matched:'Matched',won:'Won/G',lost:'Lost/G',ga:'GA/G',cs:'CS %',win:'Win %',
  dga:'Δ GA/G',dcs:'Δ CS (pp)',dwon:'Δ Won/G',dlost:'Δ Lost/G'}
const impact=['n','matched','won','lost','dga','dcs']
const outcomes=['n','ga','cs','win']
function value(r,k){
  const v=r[k]
  if(v==null)return '—'
  if(k==='matched')return <span title={r.sparse?'Small comparison sample':undefined}>{v}{v>0&&r.sparse?'*':''}</span>
  if(k==='n')return v
  if(k==='win'||k==='cs')return (100*v).toFixed(1)+'%'
  if(!k.startsWith('d'))return v.toFixed(2)
  const n=k==='dcs'?Number((100*v).toFixed(1)):Number(v.toFixed(2))
  const color=n===0?'inherit':k==='dwon'?'inherit':(k==='dcs'?n>0:n<0)?'#57e3af':'#ff7589'
  return <b style={{color}}>{n>0?'+':''}{n.toFixed(k==='dcs'?1:2)}</b>
}
function columns(title,name,fields){
  return [[title,name,1],...fields.map(k=>[labels[k],r=>r[k],['lost','ga','dga','dlost'].includes(k)?1:-1])]
}
function Breakdown({title,rows,fields,name}){
  const sort=useImpactSort(columns(title,name,fields))
  return <div className="defBlock">
    <div className="chemScroll"><table className="chemRows" aria-label={title}>
      <thead><tr>{sort.headers()}</tr></thead>
      <tbody>{sort.order(rows).map(r=><tr key={String(r.id)}><th scope="row">{name(r)}</th>
        {fields.map(k=><td key={k}>{value(r,k)}</td>)}</tr>)}</tbody>
    </table></div>
  </div>
}
function Details({r,names}){
  return <div className="defDetails">
    <h4>Defensive Discipline · per game</h4>
    <div className="defStats">{['Def. third losses','Out of position','Def. third fouls'].map((k,i)=>
      <div key={k}><small>{k}</small><b>{r.discipline[i]?.toFixed(2)??'—'}</b></div>)}</div>
    {!!r.partners.length&&<Breakdown title="Midfield Partners" rows={r.partners} name={p=>names[p.id]} fields={['n','matched','dwon','dlost','dga']}/>}
    {!!r.cams.length&&<Breakdown title="CAM Chemistry" rows={r.cams} name={p=>p.id==null?'Unknown':p.id==='ai'?'AI CAM':names[p.id]} fields={['n','matched','ga','cs','win','dga']}/>}
    <Breakdown title="Archetype Breakdown" rows={r.builds} name={p=>buildName(p.id)} fields={['n','matched','won','lost','ga','dga','dcs']}/>
  </div>
}

export function Defence({archive,names,counters,Panel,Select,limit,filter,setup,setSetup,review,adjusted,setAdjusted,estimates,setEstimates}){
  const sort=useImpactSort(columns('Player',r=>names[r.id],impact),1+impact.indexOf('dga'))
  const [open,setOpen]=useState(null)
  const {players,combinations}=defensiveImpact(archive,{limit,setup,adjusted,counters})
  return <>
    <Panel title="Defensive Impact" cls="chem defence" icon={Shield}>
      <div className="defFilters">{filter}<Select label="Midfield setup" items={setups} value={setup} set={setSetup}/></div>
      <div className="defChecks">
        <label><input type="checkbox" checked={adjusted} onChange={e=>setAdjusted(e.target.checked)}/> CAM-adjusted</label>
        <label><input type="checkbox" checked={estimates} onChange={e=>setEstimates(e.target.checked)}/> Include estimates</label>
      </div>
      {review}
      <details className="defInfo"><summary>How impact is calculated</summary>
        <p>CMs are midfielders using Disruptor, Marauder or Recycler, excluding the assigned CAM. Single CM requires exactly one. Apps covers the selected club match window.</p>
        <p>Matched counts appearances with another CM in the same setup, with the same remaining CMs and human team size across the selected season. CAM-adjusted requires the same known CAM. Each matched appearance counts equally.</p>
        <p>Δ GA/G shows the change in goals conceded. Δ CS is the clean sheet change in percentage points. Partner changes refer to the partner. CAM Chemistry covers single-CM games. Raw averages include unmatched games.</p>
      </details>
      {players.length?<div className="defList">
        {sort.mobile}
        <div className="defLine defHeader">{sort.headers(true)}</div>
        {sort.order(players).map(r=><React.Fragment key={r.id}>
          <button className="defLine" aria-expanded={open===r.id} onClick={()=>setOpen(open===r.id?null:r.id)}>
            <strong><ChevronDown size={15}/>{names[r.id]}</strong>
            {impact.map(k=><span key={k}><small>{labels[k]}</small>{value(r,k)}</span>)}
          </button>
          {open===r.id&&<Details {...{r,names}}/>}
        </React.Fragment>)}
      </div>:<p>No qualifying midfielders in this window. Try All setups or a longer match window.</p>}
      {players.length>0&&<small>* Fewer than five matched apps or comparison games for a lineup. — No comparison or missing data.</small>}
    </Panel>
    <Panel title="Midfield Combinations" icon={Users} cls="chem defence">
      <details><summary>View combinations ({combinations.length})</summary>
        {combinations.length?<Breakdown title="Midfield" rows={combinations} name={r=>r.ids.map(id=>names[id]).join(' + ')} fields={outcomes}/>:<p>No matching combinations.</p>}
      </details>
    </Panel>
  </>
}
