export const setups=['All setups','Single CM','Multiple CMs']
export const discipline=['possessionLostDefensiveThird','outOfPosition','foulsConcededDefensiveThird']

function group(items,key){
  const groups=new Map()
  for(const item of items){
    const id=key(item)
    if(!groups.has(id)) groups.set(id,[])
    groups.get(id).push(item)
  }
  return [...groups].map(([id,rows])=>({id,rows,n:rows.length})).sort((a,b)=>b.n-a.n)
}
function mean(rows,get){
  const values=rows.map(get).filter(Number.isFinite)
  return values.length?values.reduce((a,b)=>a+b,0)/values.length:null
}
export const filters=['All archetypes','Disruptor','Recycler','Marauder','Creator','Other']
const category=build=>({5:filters[1],7:filters[2],6:filters[3],9:filters[4]})[build]||'Other'
const ga=r=>r.game.ga
const clean=r=>Number(ga(r)===0)
const change=(r,get)=>get(r)-mean(r.others,get)
const unique=rows=>new Set(rows.flatMap(r=>r.others.map(o=>o.game))).size
function summary(rows){
  const matched=rows.filter(r=>r.others.length)
  return {
    n:rows.length,matched:matched.length,unique:unique(matched),
    ga:mean(rows,ga),cs:mean(rows,clean),win:mean(rows,r=>r.game.w),
    actual:mean(matched,ga),baseline:mean(matched,r=>mean(r.others,ga)),
    dga:mean(matched,r=>change(r,ga)),dcs:mean(matched,r=>change(r,clean))
  }
}
function metrics(rows,counters){
  const values=[p=>p.won,p=>p.lost,p=>p.won-p.lost,
    ...discipline.map(k=>p=>p.extra?.[counters.indexOf(k)])]
  return values.map(get=>mean(rows,r=>get(r.player)))
}
function shooting(rows){
  const valid=rows.filter(r=>r.game.shooting)
  const sum=get=>valid.reduce((s,r)=>s+get(r),0)
  const shots=sum(r=>r.game.shooting[0])
  return {n:valid.length,shots:mean(valid,r=>r.game.shooting[0]),
    target:mean(valid,r=>r.game.shooting[1]),conversion:shots?sum(ga)/shots:null}
}
// Hold each partner fixed in turn. Each slot has equal weight even when
// one player has played far more games with alternative partners.
function combination(unit,byBuild){
  const slots=unit.rows.map(r=>r.others.filter(o=>!byBuild||o.player.build!==r.player.build))
  if(slots.some(s=>!s.length))return null
  return {game:unit.game,baseline:mean(slots,s=>mean(s,ga)),comparisons:slots.flat()}
}
function combinations(units,byBuild){
  const ids=u=>u.rows.map(r=>byBuild?r.player.build:r.player.id).sort((a,b)=>a-b)
  return group(units,u=>ids(u).join(',')).map(({id,rows})=>{
    const matched=rows.map(u=>combination(u,byBuild)).filter(Boolean)
    const actual=mean(matched,ga),baseline=mean(matched,r=>r.baseline)
    return {id,ids:ids(rows[0]),n:rows.length,ga:mean(rows,ga),cs:mean(rows,clean),
      win:mean(rows,r=>r.game.w),actual,baseline,matched:matched.length,
      unique:new Set(matched.flatMap(r=>r.comparisons.map(o=>o.game))).size,
      dga:matched.length?actual-baseline:null}
  })
}
export function defensiveImpact(games,{limit=0,setup=setups[0],filter=filters[0],counters=[]}={}){
  const pools=new Map(),units=[],all=[]
  const selected=r=>filter===filters[0]||category(r.player.build)===filter
  for(const [i,game] of games.entries()){
    const cms=game.mids.filter(p=>p.build!==8&&(game.estimated||p.id!==game.cam)).sort((a,b)=>a.id-b.id)
    if(!cms.length || (setup===setups[1]&&cms.length!==1) || (setup===setups[2]&&cms.length<2))continue
    const rows=cms.map(player=>{
      const partners=cms.filter(p=>p!==player)
      const key=JSON.stringify([game.pool.length,partners.map(p=>p.id)])
      const row={game,player,partners,key,others:[]}
      if(!pools.has(key))pools.set(key,[])
      pools.get(key).push(row)
      return row
    })
    if(!limit||i>=games.length-limit){
      all.push(...rows)
      if(rows.some(selected))units.push({game,rows})
    }
  }
  for(const row of all){
    row.others=pools.get(row.key).filter(r=>!r.game.mids.some(p=>p.id===row.player.id))
  }
  const players=group(all.filter(selected),r=>r.player.id).map(({id,rows})=>{
    const pairs=rows.flatMap(r=>r.partners.map(p=>({r,p})))
    const partners=group(pairs,x=>x.p.id).map(({id,rows:pair})=>{
      const diff=k=>mean(pair,({r})=>r.others.length?change(r,x=>x.partners.find(p=>p.id===id)[k]):null)
      return {id,...summary(pair.map(x=>x.r)),dwon:diff('won'),dlost:diff('lost')}
    })
    const replacements=group([...new Set(rows.flatMap(r=>r.others))],r=>r.player.id)
      .map(g=>({id:g.id,n:g.n,ga:mean(g.rows,ga),cs:mean(g.rows,clean)}))
    return {id,...summary(rows),partners,replacements,metrics:metrics(rows,counters),shooting:shooting(rows),
      bins:[0,1,2,3,4].map(i=>rows.filter(r=>Math.min(4,ga(r))===i).length),
      builds:group(rows,r=>r.player.build).map(g=>({id:g.id,...summary(g.rows)}))}
  }).sort((a,b)=>(a.dga??Infinity)-(b.dga??Infinity)||b.n-a.n)
  return {players,average:metrics(all,counters),combinations:combinations(units,false),builds:combinations(units,true)}
}
