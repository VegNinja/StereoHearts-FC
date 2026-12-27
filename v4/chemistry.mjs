function record(ids) {
  return {ids,n:0,w:0,points:0,gf:0,ga:0}
}
function add(row,m) {
  row.n++
  row.w+=m.w
  row.points+=3*m.w+m.d
  row.gf+=m.gf
  row.ga+=m.ga
}
const rate=r=>r.n?r.w/r.n:null
export function chemistry(games) {
  const exact=new Map(), inclusive=new Map(), players=new Map()
  function count(map,ids,m) {
    const key=ids.join(',')
    if(!map.has(key))map.set(key,record(ids))
    add(map.get(key),m)
  }
  for(const m of games) {
    const ids=[...new Set(m.pool.map(p=>p.id))].sort((a,b)=>a-b)
    for(const id of ids) {
      if(!players.has(id))players.set(id,record([id]))
      add(players.get(id),m)
    }
    if(ids.length<2)continue
    count(exact,ids,m)
    function visit(start,group) {
      if(group.length>=2)count(inclusive,group,m)
      for(let k=start;k<ids.length;k++)visit(k+1,[...group,ids[k]])
    }
    visit(0,[])
  }
  const rows=map=>[...map.values()].map(r=>({...r,win:rate(r),ppg:r.points/r.n,scored:r.gf/r.n,allowed:r.ga/r.n}))
  const groups=rows(inclusive)
  const pairs=groups.filter(r=>r.ids.length===2).sort((a,b)=>b.n-a.n)
  const cells=new Map()
  for(const [id,r] of players)cells.set(id+','+id,{...r,win:rate(r),boost:null})
  for(const pair of pairs) {
    const [a,b]=pair.ids
    pair.apart=pair.ids.map(id=>{
      const p=players.get(id)
      const n=p.n-pair.n
      return {id,n,win:rate({n,w:p.w-pair.w})}
    })
    const [x,y]=pair.apart
    pair.boost=x.n&&y.n?pair.win-(x.win+y.win)/2:null
    cells.set(a+','+b,pair)
    cells.set(b+','+a,pair)
  }
  return {exact:rows(exact),inclusive:groups,pairs,cells,
    ids:[...players.keys()].sort((a,b)=>players.get(b).n-players.get(a).n)}
}
