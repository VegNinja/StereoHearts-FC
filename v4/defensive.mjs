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
const conceded=r=>r.game.ga
const clean=r=>Number(r.game.ga===0)
function change(r,get){
  const baseline=mean(r.others,get)
  return baseline==null?null:get(r)-baseline
}
function summary(rows){
  const matched=rows.filter(r=>r.others.length)
  return {
    n:rows.length, matched:matched.length,
    sparse:matched.length<5 || matched.some(r=>r.others.length<5),
    won:mean(rows,r=>r.player.won),lost:mean(rows,r=>r.player.lost),
    ga:mean(rows,conceded),cs:mean(rows,clean),win:mean(rows,r=>r.game.w),
    dga:mean(matched,r=>change(r,conceded)),dcs:mean(matched,r=>change(r,clean))
  }
}

// A replacement must play with the same other CMs and human team size.
// Compare each appearance separately so frequent lineups get no extra weight.
export function defensiveImpact(games,{limit=0,setup=setups[0],adjusted=true,counters=[]}={}){
  const pools=new Map(), appearances=[], units=[]
  for(const [i,game] of games.entries()){
    const cms=game.mids.filter(p=>[5,6,7].includes(p.build)&&p.id!==game.cam).sort((a,b)=>a.id-b.id)
    if(!cms.length || (setup===setups[1]&&cms.length!==1) || (setup===setups[2]&&cms.length<2))continue
    const recent=!limit||i>=games.length-limit
    if(recent)units.push({game,cms})
    for(const player of cms){
      const partners=cms.filter(p=>p!==player)
      const key=JSON.stringify([game.pool.length,partners.map(p=>p.id),adjusted?game.cam:null])
      const row={game,player,partners,key,others:[]}
      if(recent)appearances.push(row)
      if(adjusted&&game.cam==null)continue
      if(!pools.has(key))pools.set(key,[])
      pools.get(key).push(row)
    }
  }
  for(const row of appearances){
    row.others=(pools.get(row.key)||[]).filter(r=>r.player.id!==row.player.id && !r.game.pool.some(p=>p.id===row.player.id&&p.role==='Midfielder'))
  }
  const players=group(appearances,r=>r.player.id).map(({id,rows})=>{
    const pairs=rows.flatMap(r=>r.partners.map(p=>({r,p})))
    const partners=group(pairs,x=>x.p.id).map(({id,rows:pair})=>{
      const diff=k=>mean(pair,({r})=>change(r,x=>x.partners.find(p=>p.id===id)[k]))
      return {id,...summary(pair.map(x=>x.r)),dwon:diff('won'),dlost:diff('lost')}
    })
    return {id,...summary(rows),partners,
      discipline:discipline.map(k=>mean(rows,r=>r.player.extra?.[counters.indexOf(k)])),
      builds:group(rows,r=>r.player.build).map(g=>({id:g.id,...summary(g.rows)})),
      cams:group(rows.filter(r=>!r.partners.length),r=>r.game.cam).map(g=>({id:g.id,...summary(g.rows)}))
    }
  }).sort((a,b)=>(a.dga??Infinity)-(b.dga??Infinity)||b.n-a.n)
  const combinations=group(units,r=>r.cms.map(p=>p.id).join(',')).map(({id,rows})=>({
    id,ids:rows[0].cms.map(p=>p.id),n:rows.length,ga:mean(rows,conceded),cs:mean(rows,clean),win:mean(rows,r=>r.game.w)
  }))
  return {players,combinations}
}
