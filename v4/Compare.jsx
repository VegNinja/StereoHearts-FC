import {buildName} from './analysis.mjs'
import React,{useState} from 'react'
import {Activity,Users,Handshake} from 'lucide-react'
const colors=['#ff405c','#69b7ff','#42dbad','#ffc658','#c498ff','#fb8f4e']
const sum=(a,k)=>a.reduce((n,x)=>n+x[k],0)
const labels=['Goals','Assists','Conversion','Poss. lost','Poss. won','Passes']
const show=(x,i)=>x==null?'—':i===2?Math.round(x*100)+'%':x.toFixed(2)
export function Compare({kind,filterBuild,limits,games,names,Panel,Select,comparison,duel,a,b,picker,A,B,period,change,role,setRole,picks,setPicks}){
const [axis,setAxis]=useState(0)
const options=[...new Set(games.flatMap(m=>m.pool.map(p=>buildName(p.build))))].sort()
const fits=p=>(kind==='All archetypes'||buildName(p.build)===kind)&&(role==='All positions'||p.role===role)
const filtered=kind!=='All archetypes'||role!=='All positions'
const count=Number(period.split(' ')[1])||Infinity
const data=names.map((name,id)=>{
let list=games.flatMap(m=>m.pool.filter(p=>p.id===id&&fits(p)).map(p=>({...p,w:m.w}))).slice(-count)
let n=list.length,val=k=>sum(list,k)/n,rate=sum(list,'shots')?sum(list,'goals')/sum(list,'shots'):null
return {name,id,n,values:n?[val('goals'),val('assists'),rate,val('lost'),val('won'),val('passes')]:[],battle:n?[val('goals'),val('assists'),val('tackles'),sum(list,'attempts')?sum(list,'passes')/sum(list,'attempts')*100:NaN,val('rating'),val('w')*100]:[]}
})
const rows=picks.map(i=>data[i]).filter(x=>x.n),max=labels.map((_,i)=>i===2?1:Math.max(.001,...rows.map(x=>x.values[i])))
const point=(i,r)=>[180+Math.sin(Math.PI*i/3)*r,144-Math.cos(Math.PI*i/3)*r],poly=r=>labels.map((_,i)=>point(i,r).join(',')).join(' ')
const x=data[a],y=data[b],both=x.n&&y.n,has=(m,id)=>m.pool.some(p=>p.id===id&&fits(p))
const score=(l,r)=>l.battle.filter((v,i)=>+v.toFixed(2)>+r.battle[i].toFixed(2)).length
const archetypeControl=<Select label="Archetype" value={kind} set={filterBuild} items={[...new Set(["All archetypes",...options,kind])]}/>
const windowControl=<Select label="Appearance window" value={period} set={change} items={['All games','Last 10','Last 5','Last 3','Last 1']}/>
return <><div className="controls compareFilters">
  {duel?archetypeControl:windowControl}
  <Select label="Position" value={role} set={setRole} items={['All positions','Forward','Midfielder','Defender','Goalkeeper']}/>
  {duel?windowControl:archetypeControl}
</div>
{duel?<><section className="compare"><header>{picker(a,A,b,B)}<b>VS</b>{picker(b,B,a,A)}</header>
<div className="duelscore"><small>{x.n} apps</small>{both?<strong>{score(x,y)} – {score(y,x)}</strong>:null}<small>{y.n} apps</small></div>
{both?['Goals / game','Assists / game','Tackles / game','Pass completion','Match rating','Win rate'].map((label,i)=>{
const u=+x.battle[i].toFixed(2),v=+y.battle[i].toFixed(2),s=i<3?Math.max(limits[i],...data.filter(r=>r.n).map(r=>Math.ceil(r.battle[i]*2)/2)):limits[i],unit=[3,5].includes(i)?'%':''
const fmt=z=>Number.isFinite(z)?(unit?z+unit:z.toFixed(2)):'—'
const bar=z=><i>{Number.isFinite(z)&&<span style={{width:Math.min(100,100*z/s)+'%'}}/>}</i>
return <div className="versus" key={i}><div><b>{fmt(u)} {u>v?'✓':''}</b><span className="statlabel">{label}<small>0 – {s}{unit}</small></span><b>{v>u?'✓ ':''}{fmt(v)}</b></div><div className="bars">{bar(u)}{bar(v)}</div></div>})
:<p>No matching appearances for {[x,y].filter(r=>!r.n).map(r=>r.name).join(' or ')}. {data.some(r=>r.n)?'Available players: '+data.filter(r=>r.n).map(r=>r.name).join(', ')+'.':'Try another position or archetype.'}</p>}
{both>0&&<p className="scaleNote">The scales start at 0 and go up to 2 goals, 1.5 assists and 3 tackles per game. They expand if anyone in the filtered squad exceeds those marks.</p>}</section><Panel title="Player chemistry" icon={Handshake}>{[2,1,0].map(n=><React.Fragment key={n}>{comparison((filtered?['Neither matches','One matches','Both match']:['Neither','One playing','Together'])[n],games.slice(-count).filter(m=>Number(has(m,a))+Number(has(m,b))===n))}</React.Fragment>)}<p>Team results over {Number.isFinite(count)?'the last '+count+' club matches':'all selected matches'}{filtered?' using the selected filters':''}. The comparison above uses each player’s latest qualifying appearances.</p></Panel></>:<>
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
