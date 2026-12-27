import {attackingImpact,signed} from './attacking.mjs'
import {Pitch} from './Pitch'
import React,{useMemo,useState} from 'react'
import {Handshake,Users} from 'lucide-react'
import {chemistry} from './chemistry.mjs'

const pct=(n,d=0)=>n==null?'—':(100*n).toFixed(d)+'%'
const delta=(n,d=1)=>n==null?'—':(n>0?'+' : '')+(100*n).toFixed(d)
const cols=[['n','Games'],['win','Win %'],['ppg','PPG'],['scored','GF/G'],['allowed','GA/G']]

export function Chemistry({games,names,Panel,Select,duel,...pitch}) {
  const {exact,inclusive,pairs,cells,ids}=useMemo(()=>chemistry(games),[games])
  const [mode,setMode]=useState('Exact lineup')
  const [size,setSize]=useState('All sizes')
  const [metric,setMetric]=useState('Win rate')
  const [pick,setPick]=useState('')
  const [[sort,dir],setSort]=useState(['win',-1])
  const [view,setView]=useState(0)
  const [lineup,setLineup]=useState({})
  const boost=metric==='Chemistry Boost'
  const selected=cells.get(pick)||pairs[0]
  const max=Math.max(6,...exact.map(r=>r.ids.length))
  const sizes=['All sizes',...Array.from({length:max-1},(_,i)=>(i+2)+' players')]
  const rows=(mode==='Exact lineup'?exact:inclusive)
    .filter(r=>size===sizes[0]||r.ids.length===parseInt(size))
    .sort((a,b)=>dir*(a[sort]-b[sort])||b.n-a.n||b.win-a.win)
  function cell(a,b) {
    const r=cells.get(a+','+b)
    const value=boost?r?.boost:r?.win
    const label=boost?delta(value,0):pct(value)
    const tone=value==null||a===b?0:boost?value:value-.5
    const title=[names[a],a!==b&&names[b],label+(boost&&value!=null?' pp':''),(r?.n||0)+' games'].filter(Boolean).join(' · ')
    return <td key={b}><button title={title} aria-label={title} disabled={!r||a===b}
      aria-pressed={!!r&&r===selected} onClick={()=>setPick(a+','+b)}
      style={{background:tone?'rgba('+(tone>0?'21,179,126':'220,46,71')+','+Math.min(.65,.12+Math.abs(tone)*1.4)+')':'#25262e'}}>
      {label}</button></td>
  }
  return <>
    <div className="squadviews chemModes">{["Overview","Positional Chemistry","Attacking Impact"].map((title,i)=><button key={title} aria-pressed={view===i} onClick={()=>setView(i)}>{title}</button>)}</div>
    {view===2?<Impact {...{games,names,Panel,Select}}/>:view===1?<Pitch {...{games,names,Panel,Select,lineup,setLineup,...pitch}}/>:<>
    <Panel title="Pair chemistry" icon={Handshake} cls="chem" action={<Select label="Matrix metric" items={['Win rate','Chemistry Boost']} value={metric} set={setMetric}/>}>
      <div className="chemScroll"><table className="chemGrid"><thead><tr><th>{boost?'Boost (pp)':'Win %'}</th>
        {ids.map(i=><th key={i}>{names[i]}</th>)}</tr></thead>
        <tbody>{ids.map(a=><tr key={a}><th scope="row">{names[a]}</th>{ids.map(b=>cell(a,b))}</tr>)}</tbody></table></div>
      {selected?<div className="chemDetail">
        <button className="link" onClick={()=>duel(...selected.ids)}>{selected.ids.map(i=>names[i]).join(' & ')} →</button>
        <div><small>Together · {selected.n}</small><b>{pct(selected.win,1)}</b></div>
        {selected.apart.map(x=><div key={x.id}><small>{names[x.id]} apart · {x.n}</small><b>{pct(x.win,1)}</b></div>)}
        <div title="Together minus the average of both win rates apart"><small>Chemistry Boost</small>
          <b style={{color:selected.boost>0?'#57e3af':selected.boost<0?'#ff7488':undefined}}>{delta(selected.boost)}{selected.boost!=null?' pp':''}</b></div>
      </div>:<p>No shared games this season.</p>}
    </Panel>
    <Panel title="Lineups" icon={Users} cls="chem" action={<div className="squadviews">
      {['Exact lineup','Inclusive lineup'].map(x=><button key={x} aria-pressed={mode===x} onClick={()=>setMode(x)}>{x}</button>)}
      <Select label="Human players" items={sizes} value={size} set={setSize}/>
    </div>}>
      <div className="chemScroll"><table className="chemRows"><thead><tr><th>Players</th>
        {cols.map(([k,label])=><th key={k} aria-sort={sort!==k?'none':dir===1?'ascending':'descending'}>
          <button onClick={()=>setSort([k,sort===k?-dir:k==='allowed'?1:-1])}>{label}{sort===k?(dir===1?' ↑':' ↓'):''}</button>
        </th>)}</tr></thead>
        <tbody>{rows.map(r=><tr key={r.ids.join(',')}><th scope="row">{r.ids.map(i=>names[i]).join(' · ')}</th>
          <td>{r.n}</td><td>{pct(r.win,1)}</td><td>{r.ppg.toFixed(2)}</td><td>{r.scored.toFixed(2)}</td><td>{r.allowed.toFixed(2)}</td></tr>)}</tbody>
      </table></div>
      {!rows.length&&<p>No matching lineups.</p>}
    </Panel>
    </>}
  </>
}

function Impact({games,names,Panel,Select}) {
  const [period,setPeriod]=useState('All games')
  const [pick,setPick]=useState(null)
  const rows=useMemo(()=>attackingImpact(games,Number(period.split(' ')[1])||0),[games,period])
  const selected=rows.find(r=>r.id===pick)||rows[0]
  const filter=<Select label="Match window" value={period} set={setPeriod} items={['All games','Last 10','Last 5','Last 3','Last 1']}/>
  function table(data,partners=false) {
    const fields=partners?['shots','goals','net']:['own','creative','net']
    return <div className="chemScroll"><table className="chemRows">
      <thead><tr><th>{partners?'Partner':'Player'}</th><th>Apps</th>
        <th>{partners?'Shots':'Individual'} Δ</th><th>{partners?'Goals':'Creative'} Δ</th>
        <th>{partners?'Team':'Net'} Δ</th></tr></thead>
      <tbody>{data.map(r=><tr key={r.id}>
        <th scope="row">{partners?names[r.id]:<button className="link" aria-pressed={selected.id===r.id}
          onClick={()=>setPick(r.id)} style={{margin:0,textDecoration:selected.id===r.id?'underline':'none'}}>{names[r.id]}</button>}</th>
        <td>{r.n}{(r.sparse||r.n<5)&&<sup title="Small sample"> *</sup>}</td>
        {fields.map(k=><td key={k} style={{color:Math.abs(r[k])<.005?'inherit':r[k]>0?'#57e3af':'#ff7589'}}>{signed(r[k])}</td>)}
      </tr>)}</tbody>
    </table></div>
  }
  return <>
    <Panel title="Striker Impact" cls="chem" icon={Users} action={filter}>
      <details style={{marginBottom:12}}><summary style={{cursor:'pointer'}}>ⓘ How impact is calculated</summary>
        <p>Only games with two human forwards count. Each appearance is compared with games where the same partner played with another forward at the same squad size, across the full season selection. The window covers recent club matches. Apps excludes games without a comparison.</p>
        <p>Individual measures the change in the forward’s goals per game. Creative measures the change for everyone else, including AI. Net combines both. Select a forward to see changes in partner shots, partner goals and total team goals.</p>
      </details>
      {selected?table(rows):<p>No comparable forward pairings in this window. Try a wider window or season selection.</p>}
      {rows.some(r=>r.sparse||r.partners.some(p=>p.n<5))&&<small>* Fewer than five appearances or fewer than five comparison games for a lineup.</small>}
    </Panel>
    {selected&&<Panel title="Strike Partner Breakdown" cls="chem" icon={Handshake} action={<b>{names[selected.id]}</b>}>
      {table(selected.partners,true)}
    </Panel>}
  </>
}
