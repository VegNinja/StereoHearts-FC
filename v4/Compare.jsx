import {buildName} from './analysis.mjs'
import React,{useState} from 'react'
import {Activity,Users,Handshake} from 'lucide-react'
const colors=['#ff405c','#69b7ff','#42dbad','#ffc658','#c498ff','#fb8f4e']
const sum=(a,k)=>a.reduce((n,x)=>n+x[k],0)
const labels=['Goals','Assists','Conversion','Poss. lost','Poss. won','Passes']
const show=(x,i)=>x==null?'—':i===2?Math.round(x*100)+'%':x.toFixed(2)
export function Compare({kind,filterBuild,counters,games,names,Panel,Select,comparison,duel,a,b,A,B,period,change,role,setRole,picks,setPicks}){
const [axis,setAxis]=useState(0)
const options=[...new Set(games.flatMap(m=>m.pool.map(p=>buildName(p.build))))].sort()
const all='All archetypes'
const [chosen,setChosen]=useState([all,all])
const same=a===b
const positions=[...new Set(['All positions','Forward','Midfielder','Defender','Goalkeeper',...games.flatMap(m=>m.pool.map(p=>p.role)).filter(Boolean),role])]
const inRole=p=>role==='All positions'||p.role===role
const eligible=games.flatMap(m=>m.pool.filter(inRole).map(p=>({...p,w:m.w})))
function builds(id){
  const counts=new Map()
  for(const p of eligible){
    if(p.id!==id||!p.build||buildName(p.build)==='Unknown')continue
    const name=buildName(p.build)
    counts.set(name,(counts.get(name)||0)+1)
  }
  return [...counts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))
}
const choices=[builds(a),builds(b)]
const selected=choices.map((list,i)=>list.some(([k])=>k===chosen[i])?chosen[i]:all)
const invalid=same&&choices[0].length<2
if(same&&(selected.includes(all)||selected[0]===selected[1])){
  selected[0]=choices[0][0]?.[0]
  selected[1]=choices[0][1]?.[0]
}
function side(id,i){
  const other=i?a:b
  const label=i?'two':'one'
  const players=names
  const items=[...choices[i]]
  if(!same)items.unshift([all])
  const display=items.map(([k,n])=>k===all?k:k+' ('+n+')')
  return <div style={{display:'grid',gap:8,minWidth:0}}>
    <Select label={'Player '+label} items={players} value={names[id]} set={name=>{
      const next=names.indexOf(name)
      const updated=[...selected]
      updated[i]=all
      setChosen(next===other||invalid?[all,all]:updated)
      if(i)B(next)
      else A(next)
    }}/>
    {!invalid&&<Select label={'Archetype '+label} items={display}
      value={display[items.findIndex(([k])=>k===selected[i])]}
      set={v=>{
        const next=[...selected]
        next[i]=items[display.indexOf(v)][0]
        if(same&&next[i]===selected[1-i])next[1-i]=selected[i]
        setChosen(next)
      }}/>}
  </div>
}
const fits=(p,build)=>build===all||buildName(p.build)===build
const filtered=selected.some(k=>k!==all)||role!=='All positions'
const count=Number(period.split(' ')[1])||Infinity
const second=counters.indexOf('secondAssists'),interceptions=counters.indexOf('interceptions')
const metrics=[
  {label:'Goals / game',key:'goals',min:2},
  {label:'Assists / game',key:'assists',min:1.5},
  {label:'Second assists / game',counter:second,min:1},
  {label:'Tackles / game',key:'tackles',min:3},
  {label:'Interceptions / game',counter:interceptions,min:1},
  {label:'Possession lost / game',key:'lost',min:1,lower:true},
  {label:'Pass completion',limit:100,unit:'%',calc:list=>sum(list,'attempts')?100*sum(list,'passes')/sum(list,'attempts'):NaN},
  {label:'Match rating',key:'rating',limit:10},
  {label:'Win rate',limit:100,unit:'%',calc:list=>100*sum(list,'w')/list.length}
]
function summary(id,build){
const name=names[id]
const list=eligible.filter(p=>p.id===id&&fits(p,build)).slice(-count)
let n=list.length,val=k=>sum(list,k)/n,rate=sum(list,'shots')?sum(list,'goals')/sum(list,'shots'):null
return {name,id,n,values:n?[val('goals'),val('assists'),rate,val('lost'),val('won'),val('passes')]:[],battle:n&&duel?metrics.map(({key,counter,calc})=>{
  if(calc)return calc(list)
  const values=list.map(p=>key?p[key]:p.extra?.[counter])
  return values.every(Number.isFinite)?values.reduce((a,b)=>a+b,0)/n:NaN
}):[]}
}
const data=names.map((_,id)=>summary(id,duel?all:kind))
const rows=picks.map(i=>data[i]).filter(x=>x.n),max=labels.map((_,i)=>i===2?1:Math.max(.001,...rows.map(x=>x.values[i])))
const point=(i,r)=>[180+Math.sin(Math.PI*i/3)*r,144-Math.cos(Math.PI*i/3)*r],poly=r=>labels.map((_,i)=>point(i,r).join(',')).join(' ')
const x=summary(a,selected[0]),y=summary(b,selected[1]),both=x.n>0&&y.n>0
const has=(m,id,build)=>m.pool.some(p=>p.id===id&&inRole(p)&&fits(p,build))
const wins=(l,r,i)=>{
  const left=+l.battle[i].toFixed(2),right=+r.battle[i].toFixed(2)
  return metrics[i].lower?left<right:left>right
}
const score=(l,r)=>metrics.filter((_,i)=>wins(l,r,i)).length
const archetypeControl=<Select label="Archetype" value={kind} set={filterBuild} items={[...new Set(["All archetypes",...options,kind])]}/>
const windowControl=<Select label="Appearance window" value={period} set={change} items={['All games','Last 10','Last 5','Last 3','Last 1']}/>
return <><div className="controls compareFilters" style={duel?{display:"flex",flexWrap:"nowrap"}:undefined}>
  {!duel&&windowControl}
  <Select label="Position" value={role} set={setRole} items={positions}/>
  {duel?windowControl:archetypeControl}
</div>
{duel?<><section className="compare"><header style={{display:'grid',gridTemplateColumns:'minmax(0,1fr) auto minmax(0,1fr)',gap:8}}>
<style>{'.compare header select{width:100%;min-width:0;max-width:100%;text-overflow:ellipsis}.compare header div select{font-size:.8rem;padding-left:7px;padding-right:24px}'}</style>
{side(a,0)}<b>VS</b>{side(b,1)}</header>
{invalid?<p>Choose another player or position. Comparing one player requires two recorded archetypes.</p>:<>
<div className="duelscore"><small>{x.n} apps</small>{both?<strong>{score(x,y)} – {score(y,x)}</strong>:null}<small>{y.n} apps</small></div>
{both&&Math.min(x.n,y.n)<5&&<small style={{color:'#ffc658'}}>Small sample · Fewer than 5 appearances on one or both sides.</small>}
{both?metrics.map(({label,min,limit,unit=''},i)=>{
const u=+x.battle[i].toFixed(2),v=+y.battle[i].toFixed(2)
const s=limit??Math.max(min,...[...data,x,y].map(r=>r.battle[i]).filter(Number.isFinite).map(z=>Math.ceil(z*2)/2))
const fmt=z=>Number.isFinite(z)?(unit?z+unit:z.toFixed(2)):'—'
const bar=z=><i>{Number.isFinite(z)&&<span style={{width:Math.min(100,100*z/s)+'%'}}/>}</i>
return <div className="versus" key={i}><div><b>{fmt(u)} {wins(x,y,i)?'✓':''}</b><span className="statlabel">{label}<small>0 – {s}{unit}</small></span><b>{wins(y,x,i)?'✓ ':''}{fmt(v)}</b></div><div className="bars">{bar(u)}{bar(v)}</div></div>})
:<p>No matching appearances for {[x,y].filter(r=>!r.n).map(r=>r.name).join(' or ')}. {data.some(r=>r.n)?'Available players: '+data.filter(r=>r.n).map(r=>r.name).join(', ')+'.':'Try another position or archetype.'}</p>}
{both&&<p className="scaleNote">Lower possession lost wins. All other categories favour higher values. Per-game scales expand to fit the filtered squad.</p>}</>}</section>{!same&&<Panel title="Player chemistry" icon={Handshake}>{[2,1,0].map(n=><React.Fragment key={n}>{comparison((filtered?['Neither matches','One matches','Both match']:['Neither','One playing','Together'])[n],games.slice(-count).filter(m=>Number(has(m,a,selected[0]))+Number(has(m,b,selected[1]))===n))}</React.Fragment>)}<p>Team results over {Number.isFinite(count)?'the last '+count+' club matches':'all selected matches'}{filtered?' using the selected filters':''}. The comparison above uses each player’s latest qualifying appearances.</p></Panel>}</>:<>
<section className="selection"><div className="pills">{data.map(({name,id,n})=><button key={id} aria-pressed={picks.includes(id)} style={{'--c':colors[id%colors.length]}} onClick={()=>setPicks(picks.includes(id)?picks.filter(j=>j!==id):[...picks.slice(-5),id])}><i/>{name}<small>{n}</small></button>)}</div></section>
{rows.length?<div className="grid radargrid"><Panel title="Squad radar" icon={Activity}><svg className="radar" viewBox="0 0 360 384" aria-label="Six-axis comparison">
<g transform="translate(18,62.4) scale(.9)">{[22,44,66,88,110].map(r=><polygon key={r} points={poly(r)} fill="none" stroke="#3a3d49"/>)}
{labels.map((_,i)=><line key={i} x1="180" y1="144" x2={point(i,110)[0]} y2={point(i,110)[1]} stroke="#393d46"/>)}
{rows.map(({id,values})=>{let pts=values.map((v,i)=>point(i,110*v/max[i]));return <g key={id} stroke={colors[id%colors.length]} fill={colors[id%colors.length]}><polygon points={pts.join(' ')} fillOpacity=".10" strokeWidth="2"/>{pts.map(([cx,cy],i)=>values[i]!=null&&<circle key={i} cx={cx} cy={cy} r={axis===i?5:3}><title>{names[id]} · {labels[i]} {show(values[i],i)}</title></circle>)}</g>})}
</g>
{labels.map((k,i)=>{
const x=[180,295,295,180,65,65][i],y=[17,80,282,338,282,80][i],cols=Math.min(rows.length,3)
return <g key={k} textAnchor="middle" onClick={()=>setAxis(i)}>
<text x={x} y={y} fill={axis===i?'#ff6178':'#e5e6eb'}>{k}</text>
{rows.map(({id,name,values},j)=><text key={id} x={x+(j%3-(Math.min(cols,rows.length-3*Math.floor(j/3))-1)/2)*43} y={y+19+Math.floor(j/3)*17} fontSize="13" fontWeight="700" fill={colors[id%colors.length]}>{show(values[i],i)}<title>{name} · {k}</title></text>)}
</g>})}</svg></Panel>
<Panel title="Breakdown" icon={Users} action={<Select label="Radar statistic" items={labels} value={labels[axis]} set={k=>setAxis(labels.indexOf(k))}/>}>
{rows.slice().sort((a,b)=>axis===3?a.values[axis]-b.values[axis]:b.values[axis]-a.values[axis]).map(r=><div className="statrow" key={r.id}><div><b>{r.name}</b> <small>{r.n} apps</small><b>{show(r.values[axis],axis)}</b></div><div><i style={{background:colors[r.id%colors.length],width:100*r.values[axis]/max[axis]+'%'}}/></div></div>)}
<p>Figures per appearance, except conversion which uses a 100% scale. Each other axis uses the highest selected value. Lower possession lost is better.</p></Panel></div>:<section><p>{picks.length?'No appearances for these players with these filters.':'Select players to compare.'}</p></section>}
{picks.some(i=>!data[i].n)&&rows.length>0&&<small>No matching appearances for {picks.filter(i=>!data[i].n).map(i=>names[i]).join(', ')}.</small>}
</>}</>}
