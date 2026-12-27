// Each appearance is compared to the same partner playing with other
// forwards at the same squad size. Weight each matched appearance equally.
export function attackingImpact(games, limit=0) {
  const groups = new Map(), players = new Map()
  for (const [index,game] of games.entries()) {
    const forwards = game.pool.filter(p=>p.role==='Forward')
    if (forwards.length!==2) continue
    for (const [i,player] of forwards.entries()) {
      const partner=forwards[1-i]
      const key=partner.id+':'+game.pool.length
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
