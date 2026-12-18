import {Archetypes} from './Archetypes'
import {Sessions,Builds} from './Insights'
import {buildName} from './analysis.mjs'
import {Explorer} from './Explorer'
import {Compare} from './Compare'
import {honours} from './awards'
import React,{useState as use} from 'react'
import {createRoot} from 'react-dom/client'
import {House,Users, Swords, CalendarDays,Trophy, ChevronDown, ChevronRight, ChartNoAxesCombined, Shield,Star, TrendingUp,TrendingDown, Medal, X, Activity,Goal, Zap, Flame, Crown,Target,Handshake,UserRound,LockKeyhole,Flag, Gamepad2} from 'lucide-react'
const root=createRoot(document.querySelector('#root'))
async function start(){
  root.render(<main className="wrap"><h2>Loading StereoHearts FC…</h2></main>)
  try{
    const result=await fetch('/api/club',{cache:'no-store'})
    if(!result.ok)throw Error('Archive unavailable')
    renderClub(await result.json())
  }catch{
    root.render(<main className="wrap"><h1>StereoHearts FC</h1><p>Couldn’t load the match archive. Check the sync and Worker settings.</p><button onClick={start}>Try again</button></main>)
  }
}
function renderClub(archive){
const names=['VegNinja','Seannn2','DYLDESTRUCT']
for(const match of archive.g)for(const [name] of match[6])if(!names.includes(name))names.push(name)
const clubs=archive.g.map(g=>g[1])
const dateText=t=>new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'Europe/London'})
const periodOf=t=>Date.parse(t)<Date.parse('2026-12-03T00:00:00Z')?2:3
const clock=t=>new Date(t).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/London'})
const history=archive.ratings.map(([t,skill,gp],i)=>({t,skill,gp,date:dateText(t),delta:i?skill-archive.ratings[i-1][1]:0}))
const tabs=['Club Overview','Player profiles','Head to Head','Match history','Fun Stats','Squad Compare'],icons=[House,Users,Swords,CalendarDays,Trophy,Users]
const sum=(a,k)=>a.reduce((n,x)=>n+x[k],0), avg=(a,k)=>a.length?sum(a,k)/a.length:0, pct=(a,b)=>b?Math.round(a*100/b)+'%':'—',signed=n=>n>0?'+'+n:n, fmt=n=>n.toLocaleString('en-GB')
const allGames=archive.g.map(([t,opponent,gf,ga,result,type,players],opp)=>{
const res=result[0].toUpperCase()
const pool=players.map(([name,position,rating,goals,assists,shots,passes,attempts,tackles,first,high,won,lost,motm,extra,build])=>({id:names.indexOf(name),role:position[0].toUpperCase()+position.slice(1),rating,goals,assists,shots,passes,attempts,tackles,first,high,won,lost,motm,extra,build}))
return {t,opp,gf,ga,res,date:dateText(t),type:({leagueMatch:'League',playoffMatch:'Playoffs',friendlyMatch:'Friendly'})[type]||type,pool,w:+(res==='W'),d:+(res==='D'),l:+(res==='L')}
})
const limits=[2,1.5,3,100,10,100]
const fixtures=s=>allGames.filter(m=>!s||periodOf(m.t)===s).map((m,i)=>({...m,i}))
function mainRole(ms,id){
let roles=ms.flatMap(m=>m.pool.filter(p=>p.id===id).map(p=>p.role))
return ({Midfielder:'MID',Forward:'FWD',Defender:'DEF',Goalkeeper:'GK'})[roles.sort((a,b)=>roles.filter(v=>v===b).length-roles.filter(v=>v===a).length)[0]]||'—'
}
function stats(ms){let w=sum(ms,'w'),d=sum(ms,'d'),l=sum(ms,'l'),gf=sum(ms,'gf'),ga=sum(ms,'ga');return {w,d,l,gf,ga,gd:gf-ga,rate:pct(w,ms.length),ppg:ms.length?((3*w+d)/ms.length).toFixed(2):'—'}}
function player(ms,id){let a=ms.flatMap(m=>m.pool.filter(x=>x.id===id));return {id,Apps:a.length,Rating:a.length?avg(a,'rating').toFixed(2):'—',Goals:sum(a,'goals'),Assists:sum(a,'assists'),'Pass accuracy':pct(sum(a,'passes'),sum(a,'attempts')),'Possession won':sum(a,'won'),'Possession lost':sum(a,'lost')}}
function Crest(){return <svg className="crest" viewBox="0 0 110 126" aria-label="StereoHearts FC crest"><path fill="#fff" d="M55 1L107 17V61Q106 100 55 125Q4 100 3 61V17Z"/><path fill="#be001f" stroke="#16171b" strokeWidth="3" d="M55 7L101 21V61Q100 97 55 119Q10 97 9 61V21Z"/><path fill="#ee193c" d="M55 9L99 23V61Q98 96 55 117Z"/><text x="55" y="37" textAnchor="middle" fill="white" fontFamily="Title" fontSize="23" letterSpacing="3">SHFC</text><path fill="white" d="M55 99L23 68C7 46 37 30 55 51C73 30 103 46 87 68Z"/><path fill="none" stroke="#ce0023" strokeWidth="5" d="M16 66H40L46 57L53 80L62 51L68 66H95"/></svg>}
function Shirt({id}){return <svg className="shirt" viewBox="0 0 50 46"><path fill="#eb183b" d="M17 2Q25 9 33 2L42 5L49 17L40 22L37 18V44H13V18L10 22L1 17L8 5Z"/><path fill="#fff" d="M13 14H37V22H13Z"/><path fill="#a80c27" d="M17 2Q25 14 33 2Q25 6 17 2M13 18L17 38L37 44H13Z"/><text x="25" y="36" fontSize="16" textAnchor="middle" fill="white" fontFamily="Title">{names[id][0]}</text></svg>}
function Select({value,set,items,label}){return <label className="select"><select aria-label={label} value={value} onChange={e=>set(e.target.value)}>{items.map(x=><option key={x}>{x}</option>)}</select><ChevronDown size={15}/></label>}
function Metrics({obj}){return <div className="metrics">{Object.entries(obj).map(([k,v])=><div key={k}><small>{k}</small><strong>{v}</strong></div>)}</div>}
function Form({ms,open}){return <div className="form">{ms.map(m=><button key={m.i} className={m.res} title={clubs[m.opp]+' '+m.gf+'–'+m.ga} onClick={()=>open(m)}>{m.res}</button>)}</div>}
function Panel({title,icon:Icon,action,children,cls=''}){return <section className={cls}><header><h2><Icon/>{title}</h2>{action}</header>{children}</section>}
function Chart({games,open}){
const [range,set]=use(games.length<=5?'All syncs':'Last 10'),[idx,hover]=use(null),ms=games.slice(-Number(range.split(' ')[1])||0),last=ms.at(-1),diff=last.skill-ms[0].skill,lo=Math.floor((Math.min(...ms.map(x=>x.skill))-5)/20)*20,step=Math.ceil((Math.max(...ms.map(x=>x.skill))-lo+4)/40)*10
const trendColor=(delta,start)=>Math.abs(delta)<=start*0.005?'#ffcf40':delta>0?'#41d89c':'#ff4961'
const m=ms[idx]||last,color=trendColor(diff,ms[0].skill),change=idx===null?diff:m.delta,base=idx===null?ms[0].skill:m.skill-change
const percentage=base>0?' ('+signed(+(100*change/base).toFixed(2))+'%)':''
const scroll=React.useRef(null)
React.useLayoutEffect(()=>{const box=scroll.current;box.scrollLeft=box.scrollWidth},[range,games.at(-1).skill])
let X=i=>i*500/(Math.max(1,ms.length-1)),Y=m=>154-(m.skill-lo)*36/step,path=ms.map((m,i)=>(i?'L':'M')+X(i)+' '+Y(m)).join(' ')
return <Panel cls="chart" title="Skill rating" icon={Activity} action={<Select label="Rating period" items={games.length<=5?['All syncs']:['Last 5','Last 10','All syncs']} value={range} set={v=>{hover(null);set(v)}}/>}>
<div className="line" style={{flexWrap:'wrap'}}><strong>{fmt(m.skill)}</strong><b style={{color:trendColor(change,base)}}>{change>0?<TrendingUp size={17}/>:change<0?<TrendingDown size={17}/>:<span aria-label="Unchanged">→</span>}{signed(change)}{percentage}</b><small>{idx===null?'across '+ms.length+' syncs':m.date+' · '+clock(m.t)}</small></div>
<style>{`.chart .scrollchart .dot:after{background:var(--trend)}.chart .scrollchart .dot.active:after{box-shadow:0 0 0 5px var(--halo)}.chart .scrollchart .dot:hover .pointval{color:var(--trend)}`}</style>
<div className="scrollchart" style={{"--trend":color,"--halo":color+"33"}} ref={scroll} tabIndex={0} aria-label="Skill rating by sync, scroll horizontally for earlier dates"><div style={{minWidth:((ms.length-1)*49+84)+'px'}}><div className={"plot n"+ms.length} onMouseLeave={()=>hover(null)}><svg viewBox="0 0 500 164" preserveAspectRatio="none"><defs><linearGradient id="fill" x2="0" y2="1"><stop stopColor={color} stopOpacity=".4"/><stop offset="1" stopColor={color} stopOpacity="0"/></linearGradient></defs>{[0,1,2,3,4].map(i=><path key={i} d={'M0 '+(10+i*36)+'h500'} stroke="#34363c" strokeDasharray="4 4"/>)}{ms.length>1&&<path d={path+' L500 164 H0Z'} fill="url(#fill)"/>}<path d={path} fill="none" stroke={color} strokeWidth="3" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/></svg>
{[0,1,2,3,4].map(i=><span className="axis" key={i} style={{top:(154-i*36)/1.64+'%'}}>{fmt(lo+step*i)}</span>)}
{ms.map((v,i)=><button key={i} aria-label={'Sync '+v.date+' '+clock(v.t)+' rating '+v.skill} onFocus={()=>hover(i)} onBlur={()=>hover(null)} onMouseEnter={()=>hover(i)} onClick={()=>hover(i)} className={'dot '+(v===m?'active':'')} style={{left:X(i)/5+'%',top:Y(v)/1.64+'%'}}><span className={'pointval '+(Y(v)<126&&Y(v)>Y(ms[i-1]||v)&&Y(v)>Y(ms[i+1]||v)?'below':'')}>{fmt(v.skill)}</span></button>)}
{ms.map((v,i)=>i%2===0||i===ms.length-1?<small key={i} style={{left:X(i)/5+'%'}}>{v.date}</small>:null)}</div></div></div></Panel>}
function App(){
const [squadView,setSquadView]=use(0),[kind,filterBuild]=use('All archetypes')
const [page,go]=use(0),[season,seasonSet]=use('All Time'),[metric,sort]=use('Rating'),[filter,setFilter]=use('All results'),[match,open]=use(null),[id,choose]=use(0),[a,A]=use(0),[b,B]=use(1),[period,change]=use('All games')
let s=Number(season.at(-1))||0,ratings=history.filter(r=>!s||periodOf(r.t)===s),games=fixtures(s),pos=names.map((_,i)=>mainRole(games,i)),ms=page===1||page===2?games.slice(-Number(period.split(' ')[1])||0):games,st=stats(ms),players=names.map((_,i)=>player(ms,i)),rank=k=>players.slice().sort((x,y)=>(+y[k]||0)-(+x[k]||0)),has=(m,p)=>m.pool.some(x=>x.id===p),personal=ms.filter(m=>has(m,id)),duo=ms.filter(m=>has(m,a)&&has(m,b)),p=players[id]
function nav(i){setSquadView(0);open(null);go(i);window.scrollTo(0,0)}
function profile(i){if(page===0||page===4)change("All games");choose(i);nav(1)}
function link(i){return <button className="link" onClick={()=>nav(i)}>View all<ChevronRight size={16}/></button>}
function board(){return <Panel title="Top performers" icon={Medal} action={<Select label="Rank players by" items={['Rating','Goals','Assists','Apps']} value={metric} set={sort}/>}>
{rank(metric).map((x,i)=><button key={x.id} className={'row person '+(page===1&&id===x.id?'chosen':'')} onClick={()=>profile(x.id)}><small>{i+1}</small><Shirt id={x.id}/><b>{names[x.id]}</b><small>{pos[x.id]}</small><em className={metric==='Rating'&&+x.Rating>=8?'green':''}>{x[metric]}</em><ChevronRight/></button>)}{names.length>5&&<button className="more" onClick={()=>nav(5)}>Compare squad <ChevronRight size={15}/></button>}</Panel>}
function results(list){return list.slice().reverse().map(m=><button key={m.i} className="row fixture" onClick={()=>open(m)}><span className={m.res}>{m.res}</span><small>{m.date}</small><b className="home">StereoHearts FC</b><Crest/><strong>{m.gf} – {m.ga}</strong><Shield color={['#ffb733','#89c7ff','#bb89ff','#48cf94'][m.opp%4]} fill="currentColor"/><b>{clubs[m.opp]}</b><small className="gain">{m.type}</small><ChevronRight/></button>)}
function comparison(label,list){let r=stats(list);return <div className="split"><b>{label}</b><small>{list.length} games</small><span>{r.rate} wins</span><span>{r.ppg} PPG</span></div>}
function picker(x,set,y,swap){return <Select label={'Player '+(set===A?'one':'two')} value={names[x]} items={names} set={v=>{let i=names.indexOf(v);if(i===y)swap(x);set(i)}}/>}
let awards=honours(games,names,s||3)
const [role,setRole]=use('All positions'),[picks,setPicks]=use([0,1,2])
function duel(i,j){filterBuild('All archetypes');A(i);B(j);change('All games');setRole('All positions');nav(2)}
return <><div className="top"><div className="wrap bar"><button className="brand" onClick={()=>nav(0)}><Crest/>StereoHearts <i>FC</i></button><nav>{[0,5,2,4].map(i=>{let I=icons[i],t=tabs[i];return <button key={t} className={(page===i||i===0&&[1,3].includes(page))?'on':''} onClick={()=>nav(i)}><I size={18}/>{t}</button>})}</nav><Select label="Season" value={season} items={['All Time','Season 3','Season 2']} set={seasonSet}/></div></div>
<main className="wrap">{page!==0&&<header className="heading"><h1>{tabs[page]}</h1>{[1,3].includes(page)&&<button className="link" onClick={()=>nav(0)}>Club Overview</button>}</header>}
{page===0&&<>
<div className="hero"><div className="identity"><div className="badge"><Star fill="#ffd371" strokeWidth={0}/><Crest/></div><div><div className="eyebrow"><Gamepad2 size={17}/> FC 27 CLUBS <span>•</span> PS5 <span>•</span> ARCHIVE</div><h1>StereoHearts FC</h1><div className="sub"><Trophy size={17} color="#ffd371"/>All-time best · Elite<span/> <ChartNoAxesCombined size={18}/>{ratings.length?fmt(ratings.at(-1).skill):'—'} SR</div></div></div>
<div className="strip"><Metrics obj={{Played:ms.length,Wins:st.w,Draws:st.d,Losses:st.l,'Win rate':st.rate,'Goal diff.':signed(st.gd)}}/><div className="recent"><small>Recent form</small><Form ms={ms.slice(-10)} open={open}/></div></div></div>
<div className="grid">{ratings.length?<Chart key={season} games={ratings}/>:<Panel title="Skill rating" icon={Activity}><p>No ratings archived yet.</p></Panel>}{board()}</div><Sessions key={season} {...{games,names,stats,Panel,Select,Form,open,profile,dateText,clock}}/><Panel title="Recent matches" icon={CalendarDays} action={link(3)}>{results(ms.slice(-5))}</Panel></>}
{page===1&&<><div className="controls"><Select label="Match window" value={period} set={change} items={['All games','Last 10','Last 5','Last 3','Last 1']}/></div><Panel cls="squad" title={names[id]} icon={UserRound} action={<b>{pos[id]}</b>}><div className="pick"><Select label="Squad player" value={names[id]} items={names} set={v=>choose(names.indexOf(v))}/></div><Metrics obj={Object.fromEntries(Object.entries(p).slice(1))}/><h3>Team results</h3>{comparison('With',personal)}{comparison('Without',ms.filter(m=>!has(m,id)))}<button className="more" onClick={()=>duel(id,b===id?(id===0?1:0):b)}>Compare player <Swords size={16}/></button></Panel>
<Builds key={id} {...{personal,id,Panel,Select,stats}}/>
<section className="appearances">
  <details key={id}>
    <summary><h2><CalendarDays/>Appearances</h2><span>{personal.length}<ChevronDown size={18}/></span></summary>
    {personal.length?results(personal):<p>No appearances in this period.</p>}
  </details>
</section></>}
{page===5&&<div className="squadviews">{['Squad radar','Archetype Compare','Statistics Explorer'].map((v,i)=><button key={v} aria-pressed={squadView===i} onClick={()=>setSquadView(i)}>{v}</button>)}</div>}
{page===5&&squadView===1&&<Archetypes {...{games,names,Panel,Select,profile,results,stats,Shirt}} counters={archive.counters||[]}/>}
{page===5&&squadView===2&&<Explorer {...{games,names,mainRole,Select}} counters={archive.counters||[]}/>}
{(page===2||page===5&&squadView===0)&&<Compare {...{kind,filterBuild,limits,games,names,Panel,Select,comparison,a,b,picker,A,B,period,change,role,setRole,picks,setPicks}} duel={page===2}/>}
{page===3&&<Panel title="Match history" icon={CalendarDays} action={<Select label="Filter results" items={['All results','Wins','Draws','Losses']} value={filter} set={setFilter}/>}>{results(ms.filter(m=>filter[0]==='A'||filter[0]===m.res))}</Panel>}
{page===4&&<div className="awards">{awards.map(([title,desc,i,value,j],k)=><button key={title} disabled={i==null} onClick={()=>j!=null?duel(i,j):profile(i)}><span className="emoji">{['⭐','🎯','📈','🕳️','⚽','🤝','☁️','👑','🧠','🧳','📊','📐'][k]}</span><h2>{title}</h2><b>{names[i]||'—'}{j!=null&&<><br/>&amp; {names[j]}</>}</b><strong>{value}</strong><small>{desc}</small></button>)}</div>}
<footer>StereoHearts FC · v4.2 · Archived matches through {games.at(-1).date} {new Date(games.at(-1).t).getUTCFullYear()}</footer></main>
{match&&<div className="overlay" onClick={()=>open(null)}><dialog open aria-label="Match report" onClick={e=>e.stopPropagation()} onKeyDown={e=>e.key==='Escape'&&open(null)}><header><h2>{match.date} · Match {match.i+1}</h2><button autoFocus aria-label="Close" onClick={()=>open(null)}><X/></button></header><div className="score"><b>StereoHearts FC</b><strong>{match.gf}–{match.ga}</strong><b>{clubs[match.opp]}</b></div><p>{match.type} · {clock(match.t)} UK time</p><div className="report"><small>Player</small><small>G</small><small>A</small><small>Rating</small></div>{match.pool.map(x=><button className="report" key={x.id} onClick={()=>{change('All games');profile(x.id)}}><b>{names[x.id]} <small>{x.role} · {buildName(x.build)}</small></b>{[x.goals,x.assists,x.rating.toFixed(1)].map((z,j)=><span key={j}>{z}</span>)}</button>)}</dialog></div>}</>}
root.render(<App/>)
}
start()
