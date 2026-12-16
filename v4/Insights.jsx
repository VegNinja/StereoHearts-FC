import React,{useState} from 'react'
import {CalendarDays,Layers} from 'lucide-react'
import {sessions,summaries,buildName,provisional} from './analysis.mjs'

export function Sessions({games,names,stats,Panel,Select,Form,open,profile,dateText,clock}){
  const [index,set]=useState(0)
  const groups=sessions(games)
  if(!groups.length)return null
  const labels=groups.map(([m])=>dateText(m.t)+' · '+clock(m.t))
  const ms=groups[index],s=stats(ms)
  const team=summaries(ms,p=>p.id).sort((a,b)=>b.rating-a.rating||b.n-a.n)
  const minimum=Math.ceil(ms.length/2)
  const winners=team.filter(r=>r.n>=minimum)
  const top=winners.filter(r=>r.rating.toFixed(2)===winners[0].rating.toFixed(2))
  const afterLoss=groups.flatMap(g=>g.filter((m,i)=>g[i-1]?.l))
  const bands=[['Games 1–3',groups.flatMap(g=>g.slice(0,3))],['Games 4–6',groups.flatMap(g=>g.slice(3,6))],['Games 7+',groups.flatMap(g=>g.slice(6))],['After a loss',afterLoss]]
  return <Panel title="Sessions" icon={CalendarDays} cls="insights" action={<Select label="Session start" items={labels} value={labels[index]} set={v=>set(labels.indexOf(v))}/>}>
    <div className="night">
      <div><strong>{s.w}W · {s.d}D · {s.l}L</strong><small>{s.gf} scored · {s.ga} conceded · {s.ppg} PPG</small>
        <Form ms={ms} open={open}/></div>
      {!!top.length&&<div className="mvp"><small>Session MVP · {top[0].rating.toFixed(2)}</small>
        {top.map(r=><button key={r.id} onClick={()=>profile(r.id)}>{names[r.id]}</button>)}</div>}
    </div>
    <details><summary>Player performances</summary>
      <div className="insrow"><small>Player</small><small>Apps</small><small>G</small><small>A</small><small>Rating</small><small>Change</small></div>
      {team.map(r=><button key={r.id} className="insrow" onClick={()=>profile(r.id)}><b>{names[r.id]}</b><span>{r.n}</span><span>{r.goals}</span><span>{r.assists}</span><b>{r.rating.toFixed(2)}</b><span className={r.delta>0?'green':r.delta<0?'red':''}>{r.delta==null?'—':(r.delta>0?'+':'')+r.delta.toFixed(1)}</span></button>)}
      <p>Change compares first and last ratings. MVP goes to the highest average over at least half the session.</p>
    </details>
    <details><summary>Across all {groups.length} sessions</summary>
      <div className="insrow trend"><small>Match</small><small>Played</small><small>Win rate</small><small>PPG</small></div>
      {bands.filter(([,list])=>list.length).map(([label,list])=><div key={label} className="insrow trend"><b>{label}</b><span>{list.length}</span><span>{stats(list).rate}</span><b>{stats(list).ppg}</b></div>)}
      <p>A gap of an hour starts a new session. Only longer sessions contribute to later games. After a loss counts the next game within that session.</p>
    </details>
  </Panel>
}

export function Builds({personal,id,names,Panel,Select,stats}){
  const [mode,set]=useState('Attack')
  if(!personal.length)return null
  const rows=summaries(personal,p=>p.id===id?p.build??null:undefined).sort((a,b)=>b.n-a.n)
  const attack=mode==='Attack'
  return <Panel title="Archetypes" icon={Layers} cls="insights" action={<Select label="Archetype stats" items={['Attack','Possession']} value={mode} set={set}/>}>
    <div className="insrow build"><small>Build</small><small>Apps</small><small>Rating</small>{(attack?['G/G','A/G','Win %']:['Pass %','Won/G','Lost/G']).map(k=><small key={k}>{k}</small>)}</div>
    {rows.map(r=><div className="insrow build" key={String(r.id)}><b>{buildName(r.id)}</b><span>{r.n}</span><b>{r.rating.toFixed(2)}</b>
      {(attack?[(r.goals/r.n).toFixed(2),(r.assists/r.n).toFixed(2),stats(r.games).rate]:[r.pass,r.won.toFixed(2),r.lost.toFixed(2)]).map((v,i)=><span key={i}>{v}</span>)}</div>)}
    <p>{names[id]} · {attack?'Goals and assists per appearance, plus team win rate.':'Pass completion and possession won and lost per appearance.'}{rows.some(r=>provisional(r.id))?' * Provisional name.':''}</p>
  </Panel>
}
