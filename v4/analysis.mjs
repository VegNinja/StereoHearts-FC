const labels=['Unknown','Shot Stopper','Sweeper Keeper','Progressor','Boss','Disruptor','Marauder','Recycler','Maestro','Creator','Spark','Magician','Finisher','Target']
export const provisional=id=>[1,2,3,7,9,12].includes(id)
export const buildName=id=>!id?'Unknown':(labels[id]||'ID '+id)+(provisional(id)?'*':'')

export function sessions(games){
  const groups=[]
  for(const m of games){
    const last=groups.at(-1)
    if(!last||Date.parse(m.t)-Date.parse(last.at(-1).t)>=3600000)groups.push([m])
    else last.push(m)
  }
  return groups.reverse()
}

export function summaries(games,key){
  const groups=new Map()
  for(const game of games)for(const p of game.pool){
    const id=key(p)
    if(id===undefined)continue
    if(!groups.has(id))groups.set(id,{id,games:[],players:[]})
    const group=groups.get(id)
    group.games.push(game)
    group.players.push(p)
  }
  return [...groups.values()].map(({id,games,players})=>{
    const n=players.length,total=k=>players.reduce((s,p)=>s+p[k],0)
    const passes=total('attempts')
    return {id,games,n,rating:total('rating')/n,goals:total('goals'),assists:total('assists'),
      pass:passes?Math.round(total('passes')*100/passes)+'%':'—',won:total('won')/n,lost:total('lost')/n,
      delta:n>1?players.at(-1).rating-players[0].rating:null}
  })
}
