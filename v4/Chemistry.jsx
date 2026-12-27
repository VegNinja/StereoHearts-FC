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
  const [positional,showPitch]=useState(false)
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
    <div className="squadviews chemModes">{["Overview","Positional Chemistry"].map((title,i)=><button key={title} aria-pressed={positional===!!i} onClick={()=>showPitch(!!i)}>{title}</button>)}</div>
    {positional?<Pitch {...{games,names,Panel,Select,lineup,setLineup,...pitch}}/>:<>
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
