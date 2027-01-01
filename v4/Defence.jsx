import {useImpactSort} from './ImpactSort'
import React,{useState} from 'react'
import {Shield,Users,Handshake} from 'lucide-react'
import {buildName} from './analysis.mjs'
import {Switch,usePreference} from './SquadNav'
import {defensiveImpact,setups,filters} from './defensive.mjs'

const labels={n:'All apps',matched:'Apps',actual:'GA/G',baseline:'Base GA/G',ga:'All GA/G',cs:'CS %',win:'Win %',
  dga:'GA/G Δ',dcs:'CS Δ (pp)',dwon:'Won/G Δ',dlost:'Lost/G Δ'}
const impact=['matched','dga','dcs','actual','baseline','n']
const outcomes=['n','matched','actual','baseline','dga','ga','cs','win']
function value(r,k){
  const v=r[k]
  if(v==null)return '—'
  if(k==='matched'){
    const sample=Math.min(v,r.unique)
    return <span title={r.unique+' unique comparison games'}>{v}
      {v>0&&sample<5&&<sup title="Small sample"> *</sup>}</span>
  }
  if(k==='n')return v
  if(k==='win'||k==='cs')return (100*v).toFixed(1)+'%'
  if(!k.startsWith('d'))return v.toFixed(2)
  const n=k==='dcs'?Number((100*v).toFixed(1)):Number(v.toFixed(2))
  const color=n===0?'inherit':(k==='dwon'||k==='dcs'?n>0:n<0)?'#57e3af':'#ff7589'
  return <b style={{color}}>{n>0?'+':''}{n.toFixed(k==='dcs'?1:2)}</b>
}
function columns(title,name,fields){
  return [[title,name,1],...fields.map(k=>[labels[k],r=>r[k],['actual','baseline','ga','dga','dlost'].includes(k)?1:-1])]
}
function Breakdown({title,rows,fields,name,selected,onPick,initial=1}){
  const sort=useImpactSort(columns(title,name,fields),initial)
  return <div className="defBlock">
    <div className="chemScroll"><table className="chemRows" aria-label={title}>
      <thead><tr>{sort.headers()}</tr></thead>
      <tbody>{sort.order(rows).map(r=><tr key={String(r.id)}><th scope="row">{onPick?<button className="link" aria-pressed={selected===r.id}
          onClick={()=>onPick(r.id)} style={{margin:0,textDecoration:selected===r.id?'underline':'none'}}>{name(r)}</button>:name(r)}</th>
        {fields.map(k=><td key={k}>{value(r,k)}</td>)}</tr>)}</tbody>
    </table></div>
  </div>
}
const pct=x=>x==null?'—':(100*x).toFixed(1)+'%'
const fmt=x=>x==null?'—':x.toFixed(2)
const palette=['#57e3af','#99ce88','#ffc35b','#ff9569','#ff617f']
function Details({r,names,average}){
  const s=r.shooting
  return <div className="defDetails">
    <h4>Goals conceded · {r.n} games</h4>
    <div className="gaBar">{r.bins.map((v,i)=><span key={i} style={{flex:v,background:palette[i]}}/>)}</div>
    <div className="gaKey">{r.bins.map((v,i)=><span key={i} style={{color:palette[i]}}>{i===4?'4+':i} · {v}</span>)}</div>
    <div className="defStats">
      <div><small>Stability (0–1)</small><b>{pct((r.bins[0]+r.bins[1])/r.n)}</b></div>
      <div><small>Collapse (4+)</small><b>{pct(r.bins[4]/r.n)}</b></div>
      <div><small>All GA/G</small><b>{fmt(r.ga)}</b></div>
    </div>
    <h4>Opposition shooting · {s.n}/{r.n} games</h4>
    <div className="defStats">
      <div><small>Shots/G</small><b>{fmt(s.shots)}</b></div>
      <div><small>On target/G</small><b>{fmt(s.target)}</b></div>
      <div><small>Conversion</small><b>{pct(s.conversion)}</b></div>
    </div>
    <div className="chemScroll"><table className="chemRows">
      <thead><tr><th>Discipline / game</th><th>Player</th><th>CM avg</th></tr></thead>
      <tbody>{['Possession won','Possession lost','Net possession','Def. third losses','Out of position','Def. third fouls'].map((label,i)=>{
        const v=r.metrics[i],a=average[i]
        const delta=v==null||a==null?0:(Number(fmt(v))-Number(fmt(a)))*([0,2].includes(i)?1:-1)
        return <tr key={label}><th scope="row">{label}</th>
          <td style={{color:delta>0?'#57e3af':delta<0?'#ff7589':'inherit'}}>{fmt(v)}</td><td>{fmt(a)}</td></tr>
      })}</tbody>
    </table></div>
    <Breakdown title="Archetype" rows={r.builds} name={p=>buildName(p.id)} fields={impact}/>
    <details className="defInfo"><summary>Comparison games ({r.unique} unique)</summary>
      {r.unique?<Breakdown title="Replacement" rows={r.replacements} name={p=>names[p.id]} fields={['n','ga','cs']}/>:<p>No comparable games.</p>}
    </details>
  </div>
}
export function Defence({archive,names,counters,Panel,Select,limit,filter,setup,setSetup}){
  const [pick,setPick]=useState(null)
  const [build,setBuild]=usePreference('defence.build',filters[0],filters)
  const [mode,setMode]=usePreference('defence.mode',0,[0,1])
  const data=React.useMemo(()=>defensiveImpact(archive,{limit,setup,filter:build,counters}),[archive,limit,setup,build,counters])
  const selected=data.players.find(r=>r.id===pick)||data.players[0]
  const rows=mode?data.builds:data.combinations
  return <>
    <Panel title="Defensive Impact" cls="chem defence" icon={Shield} action={filter}>
      <div className="defFilters">
        <Select label="Midfield setup" items={setups} value={setup} set={setSetup}/>
        <Select label="Archetype" items={filters} value={build} set={setBuild}/>
      </div>
      <details className="defInfo"><summary>ⓘ How impact is calculated</summary>
        <p>Midfielders count as CMs except Maestro and manually confirmed CAMs. The archetype filter selects appearances and lineups containing that build. CM averages include all qualifying builds in this window.</p>
        <p>GA/G and Base GA/G compare matched appearances with other CMs across the selected season at the same human count and with the same midfield partners. Each appearance counts equally. Lower GA/G Δ and higher clean sheet change (percentage points) are better.</p>
        <p>Apps counts comparable games. All apps includes unmatched games. Select a midfielder to see how their partners’ possession won and lost per game changed alongside them. GA/G Δ is the team change.</p>
        <p>Consistency and discipline include unmatched games. Shooting uses recorded opponent players only, excluding inconsistent shot counts and games where their goals differ from the scoreline. Conversion is goals divided by shots.</p>
      </details>
      {selected?<Breakdown title="Player" rows={data.players} name={r=>names[r.id]} fields={impact}
        selected={selected.id} onPick={setPick} initial={1+impact.indexOf('dga')}/>:<p>No qualifying midfielders. Try a wider window or another setup.</p>}
      {[...data.players,...(selected?.partners||[]),...(selected?.builds||[]),...rows].some(r=>r.matched&&Math.min(r.matched,r.unique)<5)&&<small>* Fewer than five matched appearances or unique comparison games.</small>}
    </Panel>
    {selected&&<Panel title="Midfield Partner Breakdown" cls="chem defence" icon={Handshake} action={<b>{names[selected.id]}</b>}>
      {selected.partners.length?<Breakdown title="Partner" rows={selected.partners} name={p=>names[p.id]}
        fields={['matched','dwon','dlost','dga','n']}/>:<p>No other human CMs played alongside {names[selected.id]} in this selection.</p>}
      <details className="defInfo">
        <summary>Player details · {names[selected.id]} ({selected.n} games)</summary>
        <Details r={selected} names={names} average={data.average}/>
      </details>
    </Panel>}
    <Panel title="Midfield Combinations" icon={Users} cls="chem defence">
      <details><summary>View combinations ({rows.length})</summary>
        <Switch label="Combinations" items={['Players','Archetypes']} value={mode} set={setMode}/>
        {rows.length?<Breakdown title="Midfield" rows={rows} name={r=>r.ids.map(id=>mode?buildName(id):names[id]).join(' + ')} fields={outcomes}/>:<p>No matching combinations.</p>}
        <small>Each CM needs a comparable replacement alongside the remaining partners. Each slot counts equally. Archetypes also require a different replacement build. All GA/G, CS and Win include unmatched games.</small>
      </details>
    </Panel>
  </>
}
