// Each appearance is compared to the same partner playing with other
// forwards at the same squad size. Weight each matched appearance equally.
export function attackingImpact(games, limit=0, {camFilter="all",adjusted=false}={}) {
  const groups = new Map(), players = new Map()
  for (const [index,game] of games.entries()) {
    const forwards = game.pool.filter(p=>p.role==='Forward')
    if (forwards.length!==2) continue
    if (camFilter!=='all' && camFilter!==game.cam) continue
    if (adjusted && game.cam==null) continue
    for (const [i,player] of forwards.entries()) {
      const partner=forwards[1-i]
      const key=partner.id+':'+game.pool.length+(adjusted?':'+game.cam:'')
      if (!groups.has(key)) groups.set(key,[])
      groups.get(key).push({index,player,partner,gf:game.gf})
    }
  }
  for (const group of groups.values()) {
    for (const {index,player,partner,gf} of group) {
      if (limit && index<games.length-limit) continue
      const others=group.filter(row=>row.player.id!==player.id)
      if (!others.length) continue
      const mean=fn=>others.reduce((total,row)=>total+fn(row),0)/others.length
      const own=player.goals-mean(r=>r.player.goals)
      const net=gf-mean(r=>r.gf)
      const goals=partner.goals-mean(r=>r.partner.goals)
      const shots=partner.shots-mean(r=>r.partner.shots)
      if (!players.has(player.id)) players.set(player.id,{id:player.id,n:0,own:0,net:0,partners:new Map()})
      const row=players.get(player.id)
      row.n++
      row.own+=own
      row.net+=net
      if (!row.partners.has(partner.id)) row.partners.set(partner.id,{id:partner.id,n:0,shots:0,goals:0,net:0})
      const pair=row.partners.get(partner.id)
      pair.n++
      pair.shots+=shots
      pair.goals+=goals
      pair.net+=net
      if (others.length<5) row.sparse=pair.sparse=true
    }
  }
  return Array.from(players.values(),r=>({
    ...r,own:r.own/r.n,creative:(r.net-r.own)/r.n,net:r.net/r.n,
    partners:Array.from(r.partners.values(),p=>({
      ...p,shots:p.shots/p.n,goals:p.goals/p.n,net:p.net/p.n
    })).sort((a,b)=>b.n-a.n)
  })).sort((a,b)=>b.net-a.net||b.n-a.n)
}

export function signed(value) {
  return Math.abs(value)<0.005?'0.00':(value>0?'+':'')+value.toFixed(2)
}

export function architect(games) {
  return attackingImpact(games).filter(r=>r.n>=10 && r.creative>1e-10)
    .sort((a,b)=>b.creative-a.creative||b.n-a.n)[0]
}

// EA reports broad roles. Never use attacking output to infer the CAM.
export function camGames(games,names,tags={},estimates=true){
  return games.map(game=>{
    const mids=game.pool.filter(p=>p.role==='Midfielder')
    const candidates=mids.filter(p=>p.build>=8 && p.build<=13)
    const key=JSON.stringify([game.t,game.gf,game.ga,game.pool.map(p=>names[p.id]).sort()])
    const tag=tags[key]
    const manual=mids.find(p=>names[p.id]===tag)
    const guess=estimates && candidates.length===1 && mids.every(p=>p===candidates[0] || (p.build>=3 && p.build<=7))
    const cam=tag==='@ai'?'ai':tag==='@unknown'?null:manual?.id??(guess?candidates[0].id:null)
    return {...game,mids,key,cam,estimated:!manual && typeof cam==='number',
      forwards:game.pool.filter(p=>p.role==='Forward').sort((a,b)=>a.id-b.id)}
  })
}

export function attackingTrios(games,camFilter='all'){
  const groups=new Map()
  for(const {forwards,mids,cam,estimated,gf,w} of games){
    if(forwards.length!==2 || cam==null || (camFilter!=='all' && camFilter!==cam)) continue
    const [a,b]=forwards
    const key=[a.id,b.id,cam].join(':')
    if(!groups.has(key)) groups.set(key,{key,a:a.id,b:b.id,cam,n:0,team:0,first:0,second:0,assists:0,wins:0,estimated:0})
    const row=groups.get(key)
    row.n++
    row.team+=gf
    row.first+=a.goals
    row.second+=b.goals
    row.assists+=mids.find(p=>p.id===cam)?.assists??0
    row.wins+=w
    if(estimated) row.estimated++
  }
  return [...groups.values()].sort((a,b)=>b.n-a.n || b.team/b.n-a.team/a.n)
}
