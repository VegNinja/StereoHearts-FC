import React,{useState,useEffect,useRef} from 'react'
import {Activity,ChevronDown,ChevronRight,Users,Layers,CalendarDays,Handshake,X} from 'lucide-react'
import {buildName} from './analysis.mjs'

const sum=(rows,key)=>rows.reduce((n,p)=>n+p[key],0)
const finite=Number.isFinite
const percent=(n,d)=>d?100*n/d:null
const metrics={
  rating:'Rating',goals:'Goals',assists:'Assists',second:'Second assists',
  shots:'Shots',conversion:'Conversion',passes:'Completed passes',attempts:'Pass attempts',
  accuracy:'Pass accuracy',won:'Possession won',lost:'Possession lost',
  tackles:'Tackles',interceptions:'Interceptions',win:'Win rate'
}
function average(rows,key){
  if(!rows.length)return null
  if(key==='accuracy')return percent(sum(rows,'passes'),sum(rows,'attempts'))
  if(key==='conversion')return percent(sum(rows,'goals'),sum(rows,'shots'))
  const values=rows.map(p=>p[key]).filter(finite)
  return values.length?values.reduce((a,b)=>a+b,0)/values.length:null
}
function format(value,key,single=false){
  if(!finite(value))return '—'
  if(['accuracy','conversion','win'].includes(key))return Math.round(value)+'%'
  return value.toFixed(single?(key==='rating'?1:0):2)
}

const trends=['rating','goals','assists','accuracy','won','lost','win']
function Trend({personal,id,Panel,Select,open}){
  const [key,set]=useState('rating')
  const [cursor,move]=useState(null)
  const apps=personal.map(m=>({...m.pool.find(p=>p.id===id),win:m.w}))
  const data=apps.map((_,i)=>average(apps.slice(Math.max(0,i-4),i+1),key))
  const values=data.filter(finite),lo=Math.min(...values),hi=Math.max(...values)
  const x=i=>data.length===1?50:2+96*i/(data.length-1)
  const y=v=>hi===lo?50:90-80*(v-lo)/(hi-lo)
  const i=cursor??data.length-1
  const path=data.map((v,j)=>finite(v)?(finite(data[j-1])?'L':'M')+x(j)+' '+y(v):'').join(' ')
  return <Panel cls="insights personaltrend" title="Form" icon={Activity} action={<Select label="Trend metric" items={trends.map(k=>metrics[k])} value={metrics[key]} set={v=>set(trends.find(k=>metrics[k]===v))}/>}>
    {!apps.length?<p>No appearances in this period.</p>:<>
      <button className="readout" onClick={()=>open(personal[i])}>
        <strong>{format(data[i],key)}</strong><small>{Math.min(i+1,5)}-appearance average · {personal[i].date}</small><ChevronRight size={16}/>
      </button>
      {values.length?<div className="trendplot">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {[10,50,90].map(h=><path key={h} d={'M0 '+h+' H100'} stroke="var(--border)" vectorEffect="non-scaling-stroke"/>)}
          <path d={path} fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
          <path d={'M'+x(i)+' 0 V100'} stroke="#ffffff55" vectorEffect="non-scaling-stroke"/>
        </svg>
        {data.map((v,j)=>finite(v)&&(j===i||data.length<=20||(!finite(data[j-1])&&!finite(data[j+1])))&&<i key={j} style={{left:x(j)+'%',top:y(v)+'%'}}/>)}
        {data.length>1&&<input type="range" min="0" max={data.length-1} value={i} onChange={e=>move(+e.target.value)} aria-label="Appearance" aria-valuetext={personal[i].date+' '+format(data[i],key)}/>}
      </div>:<p>No data for this metric.</p>}
      <div className="trenddates"><small>{personal[0].date}</small><small>Rolling 5</small><small>{personal.at(-1).date}</small></div>
    </>}
  </Panel>
}
function Fold({title,icon:Icon,count,children}){
  return <section className="appearances"><details><summary><h2><Icon/>{title}</h2><span>{count}<ChevronDown size={18}/></span></summary>{children}</details></section>
}
export function ProfileDetails({ms,personal,id,names,stats,comparison,results,Builds,Panel,Select,open}){
  const mates=names.flatMap((name,j)=>{
    if(j===id)return []
    const games=personal.filter(m=>m.pool.some(p=>p.id===j))
    const n=games.length
    return n?[{name,n,...stats(games)}]:[]
  }).sort((a,b)=>b.n-a.n||b.ppg-a.ppg)
  const without=ms.filter(m=>!m.pool.some(p=>p.id===id))
  return <>
    <Trend {...{personal,id,Panel,Select,open}}/>
    <Fold title="With / Without" icon={Users}>{comparison('With',personal)}{comparison('Without',without)}</Fold>
    <Fold title="Archetypes" icon={Layers}>{personal.length?<Builds {...{personal,id,Panel,Select,stats}}/>:<p>No appearances in this period.</p>}</Fold>
    <Fold title="Player chemistry" icon={Handshake} count={mates.length}>
      {mates.length?<table className="mates"><thead><tr>{['Teammate','Apps','Win %','GF/G','GA/G','PPG'].map(k=><th key={k}>{k}</th>)}</tr></thead>
      <tbody>{mates.map(r=><tr key={r.name}><td>{r.name}</td><td>{r.n}</td><td>{r.rate}</td><td>{(r.gf/r.n).toFixed(2)}</td><td>{(r.ga/r.n).toFixed(2)}</td><td>{r.ppg}</td></tr>)}</tbody></table>:<p>No shared appearances in this period.</p>}
    </Fold>
    <Fold title="Appearances" icon={CalendarDays} count={personal.length}>{personal.length?results(personal):<p>No appearances in this period.</p>}</Fold>
  </>
}

const groups={
  Overview:{goals:'G',assists:'A',rating:'Rating'},
  Attacking:{goals:'G',assists:'A',second:'2A',shots:'Shots',conversion:'Conv.'},
  Passing:{passes:'Made',attempts:'Att.',accuracy:'Acc.',lost:'Lost'},
  Defending:{won:'Won',tackles:'Tackles',interceptions:'Int.'}
}
export function MatchReport({match,games,names,clubs,counters,clock,close,profile}){
  const dialog=useRef(null)
  const [group,set]=useState('Overview'),[active,toggle]=useState(null)
  useEffect(()=>{
    const el=dialog.current
    el.showModal()
    return ()=>el.close()
  },[])
  const enrich=p=>({...p,second:p.extra?.[counters.indexOf('secondAssists')],interceptions:p.extra?.[counters.indexOf('interceptions')]})
  const keys=Object.keys(groups[group])
  const others=games.filter(m=>m.i!==match.i).flatMap(m=>m.pool.filter(p=>p.id===active).map(enrich))
  return <dialog className="matchsheet" ref={dialog} aria-label="Match report" onCancel={close} onClick={e=>{
    const b=dialog.current.getBoundingClientRect()
    if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)close()
  }}>
    <header><h2>{match.date} · Match {match.i+1}</h2><button aria-label="Close" onClick={close}><X/></button></header>
    <div className="score"><b>StereoHearts FC</b><strong>{match.gf}–{match.ga}</strong><b>{clubs[match.opp]}</b></div>
    <p>{match.type} · {clock(match.t)} UK time</p>
    <div className="categories">{Object.keys(groups).map(k=><button key={k} aria-pressed={k===group} onClick={()=>set(k)}>{k}</button>)}</div>
    <div style={{'--cols':keys.length}}>
      <div className="sheetrow"><small>Player</small>{keys.map(k=><small key={k} title={metrics[k]}>{groups[group][k]}</small>)}</div>
      {match.pool.map(raw=>{
        const p=enrich(raw),expanded=p.id===active
        return <React.Fragment key={p.id}>
          <button className="sheetrow" aria-expanded={expanded} onClick={()=>toggle(expanded?null:p.id)}>
            <span><b>{names[p.id]}</b> {!!p.motm&&<em>★ MOTM</em>}<small>{p.role} · {buildName(p.build)}</small></span>
            {keys.map(k=><span key={k} className={k==='rating'&&p.rating>=8?'green':''}>{format(average([p],k),k,true)}</span>)}
          </button>
          {expanded&&<div className="benchmark">
            {others.length?<>
              <div><small>Other apps ({others.length})</small><small>Match</small><small>Avg</small></div>
              {keys.map(k=>{
                const v=average([p],k),avg=average(others,k)
                const dir=finite(v)&&finite(avg)&&format(v,k)!==format(avg,k)?Math.sign(v-avg):0
                const good=k==='lost'?dir<0:dir>0
                return <div key={k}><span>{metrics[k]}</span><b className={dir?(good?'green':'red'):''}>{format(v,k,true)} {dir>0?'↑':dir<0?'↓':''}</b><span>{format(avg,k)}</span></div>
              })}
            </>:<p>No other appearances in this selection.</p>}
            <button className="more" onClick={()=>profile(p.id)}>View profile <ChevronRight size={16}/></button>
          </div>}
        </React.Fragment>
      })}
    </div>
  </dialog>
}
