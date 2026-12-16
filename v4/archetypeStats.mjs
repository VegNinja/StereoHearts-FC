// Use the counter names supplied with this archive, never fixed array offsets.
export function playerMetric(build,counters){
  const counter=key=>{
    const i=counters.indexOf(key)
    return p=>p.extra?.[i]
  }
  function perGame(label,read){
    return {label,format:row=>{
      const values=row.players.map(read)
      if(!values.length||!values.every(Number.isFinite))return '—'
      return (values.reduce((sum,v)=>sum+v,0)/values.length).toFixed(2)
    }}
  }
  switch(build){
    case 1: case 2: return perGame('Saves/G',counter('saves'))
    case 3: return perGame('Forward passes/G',counter('passesCompletedForward'))
    case 4: return perGame('Def. aerial wins/G',counter('aerialDuelsWonDefending'))
    case 5: return perGame('Tackles won/G',counter('tacklesWon'))
    case 6: return perGame('Poss. won/G',p=>p.won)
    case 7: return perGame('Interceptions/G',counter('interceptions'))
    case 9: return perGame('Assists/G',p=>p.assists)
    case 10: case 11: case 12: case 13:
      return perGame('G+A/G',p=>p.goals+p.assists)
    case 8: default: return {label:'Pass %',format:row=>row.pass}
  }
}

// A match counts once even if several players use the same archetype.
// If data is missing, only classify matches where presence is known.
export function splitByBuild(matches,id){
  const withBuild=[],withoutBuild=[]
  for(const game of matches){
    if(game.pool.some(p=>p.build===id))withBuild.push(game)
    else if(game.pool.every(p=>p.build>0))withoutBuild.push(game)
  }
  return [withBuild,withoutBuild]
}
