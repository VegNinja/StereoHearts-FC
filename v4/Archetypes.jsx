import React,{useState} from 'react'
import {Layers,Users,ChevronRight,Activity,Diamond,Shield,Target,Zap,WandSparkles,Lightbulb,Footprints,Recycle,Orbit,Crosshair} from 'lucide-react'
import {buildName,summaries} from './analysis.mjs'
import {playerMetric,splitByBuild} from './archetypeStats.mjs'

const icons={4:Shield,5:Orbit,6:Footprints,7:Recycle,8:Diamond,9:Lightbulb,10:Zap,11:WandSparkles,12:Crosshair,13:Target}
const metrics=[['Win rate','wr',100],['Points / game','points',3],['Goals / game','scored'],['Conceded / game','against'],['Clean sheets','cs',100]]

function ResultsBar({title,values,cap}){
  const max=cap||Math.max(1,...values.filter(Number.isFinite))
  const display=v=>!Number.isFinite(v)?'—':cap===100?v.toFixed(1)+'%':v.toFixed(2)
  return <div className="twin">
    <div><b>{display(values[0])}</b><span>{title}</span><b>{display(values[1])}</b></div>
    <div>{values.map((v,i)=><i key={i}><em style={{width:(Number.isFinite(v)?100*v/max:0)+'%'}}/></i>)}</div>
  </div>
}

export function Archetypes({games,names,Panel,Select,profile,results,stats,Shirt,counters}){
  const [build,pick]=useState(5),[window,limit]=useState('All games'),[side,show]=useState('With')
  const [metric,rank]=useState('Games')
  const matches=games.slice(-Number(window.split(' ')[1])||0)
  const ids=[...new Set(games.flatMap(m=>m.pool.map(p=>p.build)).filter(i=>i>0))].sort((a,b)=>a-b)
  if(!ids.length)return <section><p>No archetype data for this season.</p></section>
  const id=ids.includes(build)?build:ids[0], name=buildName(id),Icon=icons[id]||Layers
  const groups=splitByBuild(matches,id)
  const missing=matches.length-groups[0].length-groups[1].length
  const team=groups.map(list=>{
    const {w,d,l,gf,ga}=stats(list),n=list.length
    if(!n)return {n,w,d,l}
    return {n,w,d,l,wr:100*w/n,points:(3*w+d)/n,scored:gf/n,against:ga/n,cs:list.filter(m=>!m.ga).length*100/n}
  })
  const players=summaries(groups[0],p=>p.build===id?p.id:undefined).sort((a,b)=>b.n-a.n)
  const stat=playerMetric(id,counters)
  const diff=team[0].wr-team[1].wr
  const list=ids.map(i=>{
    const played=matches.filter(m=>m.pool.some(p=>p.build===i))
    return {i,n:played.length,rate:played.length?100*played.filter(m=>m.w).length/played.length:0}
  }).filter(r=>r.n).sort((a,b)=>metric==='Games'?b.n-a.n:b.rate-a.rate||b.n-a.n)
  const reports=groups[side==='With'?0:1]

  return <div className="arch">
    <div className="archBar">
      <div className="archPick"><Icon/><Select label="Compare archetype" value={name} items={ids.map(buildName)} set={v=>pick(ids.find(i=>buildName(i)===v))}/></div>
      <Select label="Club match window" items={['All games','Last 10','Last 5','Last 3','Last 1']} value={window} set={limit}/>
    </div>
    <div className="archGrid">
      <div className="archStack">
        <Panel title="Team results" icon={Activity} cls="impact" action={Number.isFinite(diff)&&<span className="difference" title="Win rate difference">{diff>0?'+':''}{diff.toFixed(1)} pp</span>}>
          <div className="panes">{team.map(({w,d,l,n,wr},i)=><div key={i}>
            <b><i/>{i?'Without':'With'} {name}</b>
            <strong>{n?wr.toFixed(1)+'%':'—'}</strong>
            <small>{n} {n===1?'game':'games'} · {w}W {d}D {l}L</small>
          </div>)}</div>
          {metrics.map(([title,k,cap])=><ResultsBar key={k} title={title} values={team.map(t=>t[k])} cap={cap}/>)}
          {missing>0&&<p>Excluded {missing} {missing===1?'match':'matches'} with missing archetype data.</p>}
          <details key={id+'-'+window}>
            <summary>Match reports</summary>
            <div className="squadviews">{['With','Without'].map(s=><button key={s} aria-pressed={s===side} onClick={()=>show(s)}>{s} {name}</button>)}</div>
            {reports.length?results(reports):<p>No matches in this group.</p>}
          </details>
        </Panel>
        <Panel title={name+' players'} icon={Users} cls="wearers">
          {players.length?<><div className="wear"><small>Player</small><small>Apps</small><small>Rating</small><small>{stat.label}</small></div>
            {players.map(p=><button key={p.id} className="wear" onClick={()=>profile(p.id)}>
              <b><Shirt id={p.id}/>{names[p.id]}</b><span>{p.n}</span><span>{p.rating.toFixed(2)}</span><span>{stat.format(p)}</span><ChevronRight size={14}/>
            </button>)}</>:<p>No appearances in this window.</p>}
        </Panel>
      </div>
      <Panel title="Squad usage" cls="usage" icon={Layers} action={<Select label="Rank archetypes" items={['Games','Win rate']} value={metric} set={rank}/>}>
        {list.map(({i,n,rate})=>{
          const Symbol=icons[i]||Layers
          return <button className="choice" aria-pressed={i===id} key={i} onClick={()=>{
            pick(i)
            document.querySelector('.archBar').scrollIntoView({block:'start'})
          }}>
            <Symbol size={20}/>
            <div><b>{buildName(i)}</b><span><em style={{width:(metric==='Games'?n*100/matches.length:rate)+'%'}}/></span></div>
            <div><b>{metric==='Games'?n+' / '+matches.length:rate.toFixed(1)+'%'}</b><small>{metric==='Games'?rate.toFixed(1)+'% wins':n+(n===1?' game':' games')}</small></div>
          </button>
        })}
      </Panel>
    </div>
  </div>
}
