import test from 'node:test'
import assert from 'node:assert/strict'
import {camGames,attackingImpact,attackingTrios} from './attacking.mjs'
const names=['A','B','C','D','E']
const game=(t,id,goals,build=5)=>({t,gf:goals+1,w:1,pool:[
  {role:'Forward',id,goals:1,shots:2},{role:'Forward',id:1,goals,shots:3},
  {role:'Midfielder',id:0,build:8,assists:1},{role:'Midfielder',id:4,build}
]})
test('adjusted impact matches CAM on both sides of the window',()=>{
  const games=camGames([game(1,2,1),game(2,2,6,9),game(3,3,3)],names)
  assert.equal(games[1].cam,null)
  assert.equal(games[0].cam,0)
  assert.equal(attackingImpact(games,1)[0].partners[0].goals,-0.5)
  for(const opt of [{adjusted:true},{camFilter:0}]){
    const rows=attackingImpact(games,1,opt)
    assert.equal(rows.length,1)
    assert.equal(rows[0].partners[0].goals,2)
  }
})
test('trios handle swapped strikers, overrides and exclusions',()=>{
  const games=[game(1,2,1),game(2,2,3)]
  games[1].pool.reverse()
  const archive=camGames(games,names)
  const [r]=attackingTrios(archive)
  assert.deepEqual([r.n,r.estimated,r.first,r.second,r.assists],[2,2,4,2,2])
  const tags={[archive[0].key]:'@ai',[archive[1].key]:'E'}
  const manual=camGames(games,names,tags,false)
  assert.deepEqual(manual.map(g=>g.cam),['ai',4])
  assert.equal(attackingTrios(manual,'ai')[0].n,1)
  assert.equal(attackingTrios(camGames(games,names,{},false)).length,0)
  assert.equal(camGames(games,names,{[archive[0].key]:'@unknown'})[0].cam,null)
})
