import {useImpactSort} from './ImpactSort'
import {Switch,usePreference} from './SquadNav'
import {Defence} from './Defence'
import {setups} from './defensive.mjs'
import {attackingImpact,signed,camGames,attackingTrios} from './attacking.mjs'
import {Pitch} from './Pitch'
import React,{useMemo,useState} from 'react'
import {Handshake,Users} from 'lucide-react'
import {chemistry} from './chemistry.mjs'

const pct=(n,d=0)=>n==null?'—':(100*n).toFixed(d)+'%'
const delta=(n,d=1)=>n==null?'—':(n>0?'+' : '')+(100*n).toFixed(d)
const cols=[['n','Games'],['win','Win %'],['ppg','PPG'],['scored','GF/G'],['allowed','GA/G']]

export function Chemistry({games,names,Panel,Select,duel,counters,...pitch}) {
  const {exact,inclusive,pairs,cells,ids}=useMemo(()=>chemistry(games),[games])
  const [mode,setMode]=useState('Exact lineup')
  const [size,setSize]=useState('All sizes')
  const [metric,setMetric]=useState('Win rate')
  const [pick,setPick]=useState('')
  const [[sort,dir],setSort]=useState(['win',-1])
  const [view,setView]=usePreference('chemistry',0,[0,1,2])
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
    <Switch label="Chemistry" items={['Overview','Positional Chemistry','Player Impact']} value={view} set={setView}/>
    {view===2?<Impact {...{games,names,Panel,Select,counters}}/>:view===1?<Pitch {...{games,names,Panel,Select,lineup,setLineup,...pitch}}/>:<>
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

const camStorage='stereohearts.400349.cams.v1'
const windows=['All games','Last 10','Last 5','Last 3','Last 1']
function Impact({games,names,Panel,Select,counters}) {
  const [side,setSide]=usePreference('impact.side',0,[0,1])
  const [setup,setSetup]=usePreference('impact.setup',setups[0],setups)
  const [defAdjust,setDefAdjust]=usePreference('impact.defAdjust',true)
  const [period,setPeriod]=usePreference('impact.period',windows[0],windows)
  const [pick,setPick]=useState(null)
  const [tags,setTags]=useState(()=>{try{return JSON.parse(localStorage.getItem(camStorage))||{}}catch{return {}}})
  const [saved,setSaved]=useState(true)
  const [savedChoice,setChoice]=usePreference('impact.cam','All CAMs')
  const [adjust,setAdjust]=usePreference('impact.adjust',false)
  const [estimates,setEstimates]=usePreference('impact.estimates',true)
  const limit=Number(period.split(' ')[1])||0
  const archive=useMemo(()=>camGames(games,names,tags,estimates),[games,names,tags,estimates])
  const windowGames=archive.slice(-limit).filter(g=>side===1||g.forwards.length===2)
  const options=['All CAMs','AI CAM',...new Set(archive.filter(g=>g.forwards.length===2).flatMap(g=>g.mids.map(p=>names[p.id])))]
  const choice=options.includes(savedChoice)?savedChoice:'All CAMs'
  const camFilter=choice==='All CAMs'?'all':choice==='AI CAM'?'ai':names.indexOf(choice)
  const adjusted=adjust || camFilter!=='all'
  const rows=useMemo(()=>attackingImpact(archive,limit,{camFilter,adjusted}),[archive,limit,camFilter,adjusted])
  const trios=attackingTrios(windowGames,camFilter)
  const count=k=>trios.reduce((n,r)=>n+r[k],0)
  function tagGame(key,value){
    const next={...tags}
    if(value) next[key]=value
    else delete next[key]
    setTags(next)
    try{localStorage.setItem(camStorage,JSON.stringify(next));setSaved(true)}catch{setSaved(false)}
  }
  const selected=rows.find(r=>r.id===pick)||rows[0]
  const filter=<Select label="Match window" value={period} set={setPeriod} items={windows}/>
  const byPlayer=r=>names[r.id]
  const apps=['Apps',r=>r.n]
  const strikerSort=useImpactSort([['Player',byPlayer,1],apps,['Individual Δ',r=>r.own],
    ['Creative Δ',r=>r.creative],['Net Δ',r=>r.net]],4)
  const partnerSort=useImpactSort([['Partner',byPlayer,1],apps,['Shots Δ',r=>r.shots],
    ['Goals Δ',r=>r.goals],['Team Δ',r=>r.net]])
  const trioSort=useImpactSort([['ST1',r=>names[r.a],1],['ST2',r=>names[r.b],1],
    ['CAM',r=>r.cam==='ai'?'AI':names[r.cam],1],apps,['Est.',r=>r.estimated],
    ['Team G/G',r=>r.team/r.n],['ST1 G/G',r=>r.first/r.n],['ST2 G/G',r=>r.second/r.n],
    ['CAM A/G',r=>r.cam==='ai'?null:r.assists/r.n],['Win %',r=>r.wins/r.n]],3)
  function table(data,partners=false) {
    const sort=partners?partnerSort:strikerSort
    const fields=partners?['shots','goals','net']:['own','creative','net']
    return <div className="chemScroll"><table className="chemRows">
      <thead><tr>{sort.headers()}</tr></thead>
      <tbody>{sort.order(data).map(r=><tr key={r.id}>
        <th scope="row">{partners?names[r.id]:<button className="link" aria-pressed={selected.id===r.id}
          onClick={()=>setPick(r.id)} style={{margin:0,textDecoration:selected.id===r.id?'underline':'none'}}>{names[r.id]}</button>}</th>
        <td>{r.n}{(r.sparse||r.n<5)&&<sup title="Small sample"> *</sup>}</td>
        {fields.map(k=><td key={k} style={{color:Math.abs(r[k])<.005?'inherit':r[k]>0?'#57e3af':'#ff7589'}}>{signed(r[k])}</td>)}
      </tr>)}</tbody>
    </table></div>
  }
  const review=<details style={{margin:'12px 0'}}><summary style={{cursor:'pointer'}}>Review CAMs ({windowGames.length})</summary>
        <p>EA only records midfielders. We estimate CAM when one uses Maestro, Creator, Spark, Magician, Finisher or Target and all others use defensive builds. Assign AI manually. Changes apply on this browser.</p>
        {!saved&&<p role="alert">Browser storage unavailable. Changes only apply until you leave this view.</p>}
        <div style={{maxHeight:310,overflow:'auto'}}>{windowGames.slice().reverse().map(g=>
          <div key={g.key} style={{display:'flex',flexWrap:'wrap',alignItems:'center',justifyContent:'space-between',gap:6,padding:'8px 0'}}>
            <small>{g.date} · {new Date(g.t).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/London'})} · {g.gf}–{g.ga}<br/>{g.forwards.map(p=>names[p.id]).join(' + ')}</small>
            <label className="select"><select aria-label={'CAM '+g.t} value={tags[g.key]||''} onChange={e=>tagGame(g.key,e.target.value)}>
              <option value="">{g.estimated?'Est. '+names[g.cam]:'Auto' + (tags[g.key]?'':' · Unknown')}</option>
              <option value="@unknown">Unknown</option><option value="@ai">AI CAM</option>
              {g.mids.map(p=><option key={p.id} value={names[p.id]}>{names[p.id]}</option>)}
            </select></label>
          </div>)}</div>
      </details>
  const toggle=<Switch label="Player impact" items={['Attacking','Defensive']} value={side} set={setSide}/>
  if(side===1)return <>{toggle}<Defence {...{archive,counters,names,Panel,Select,filter,limit,setup,setSetup,review,estimates,setEstimates}} adjusted={defAdjust} setAdjusted={setDefAdjust}/></>
  return <>
    {toggle}
    <Panel title="Striker Impact" cls="chem" icon={Users} action={filter}>
      <div style={{display:'flex',flexWrap:'wrap',gap:14,alignItems:'center',marginBottom:12}}>
        <Select label="CAM" value={choice} set={setChoice} items={options}/>
        <label><input type="checkbox" checked={adjusted} disabled={camFilter!=='all'} onChange={e=>setAdjust(e.target.checked)}/> CAM-adjusted</label>
        <label><input type="checkbox" checked={estimates} onChange={e=>setEstimates(e.target.checked)}/> Include estimates</label>
      </div>
      <small>{count('n')} of {windowGames.length} two-forward games match a CAM · {count('estimated')} estimated</small>
      {review}
      <details style={{marginBottom:12}}><summary style={{cursor:'pointer'}}>ⓘ How impact is calculated</summary>
        <p>Only games with two human forwards count. Each appearance is compared with games where the same partner played with another forward at the same squad size, across the full season selection. The window covers recent club matches. Apps excludes games without a comparison. CAM-adjusted also requires the same CAM and excludes unknowns. Selecting a CAM applies this automatically. Unadjusted impact includes all games with a comparison, regardless of CAM.</p>
        <p>Individual measures the change in the forward’s goals per game. Creative measures the change for everyone else, including AI. Net combines both. Select a forward to see changes in partner shots, partner goals and total team goals.</p>
      </details>
      {selected?table(rows):<p>No comparable forward pairings in this window. Try a wider window or season selection.</p>}
      {rows.some(r=>r.sparse||r.partners.some(p=>p.n<5))&&<small>* Fewer than five appearances or fewer than five comparison games for a lineup.</small>}
    </Panel>
    {selected&&<Panel title="Strike Partner Breakdown" cls="chem" icon={Handshake} action={<b>{names[selected.id]}</b>}>
      {table(selected.partners,true)}
    </Panel>}
    <Panel title="Attacking Trios" icon={Users} cls="chem">
      <details><summary style={{cursor:'pointer'}}>View combinations ({trios.length})</summary>
        <p>All assigned or included estimated games in this window, even without a comparison. ST1 and ST2 follow player order, not pitch side.</p>
        {trios.length?<div className="chemScroll"><table className="chemRows">
          <thead><tr>{trioSort.headers()}</tr></thead>
          <tbody>{trioSort.order(trios).map(r=><tr key={r.key}>
            <th scope="row">{names[r.a]}</th><td>{names[r.b]}</td><td>{r.cam==='ai'?'AI':names[r.cam]}</td>
            <td>{r.n}</td><td>{r.estimated}</td>
            {['team','first','second','assists'].map(k=><td key={k}>{k==='assists'&&r.cam==='ai'?'—':(r[k]/r.n).toFixed(2)}</td>)}
            <td>{pct(r.wins/r.n)}</td>
          </tr>)}</tbody>
        </table></div>:<p>No trios match. Check Review CAMs or widen the window.</p>}
      </details>
    </Panel>
  </>
}
