import {test} from 'node:test'
import assert from 'node:assert/strict'
import {attackingImpact,architect} from './attacking.mjs'

function match(id,goals,partnerGoals,shots) {
  return {gf:goals+partnerGoals,pool:[
    {id,role:'Forward',goals,shots:4},
    {id:2,role:'Forward',goals:partnerGoals,shots}
  ]}
}
const a=match(0,1,2,4), b=match(1,3,1,2)
test('recent club games use all comparable matches but exclude same pair and other sizes',()=>{
  const games=[b,{...b,gf:9,pool:[...b.pool,{id:4}]},a,a]
  const [row]=attackingImpact(games,1)
  assert.deepEqual([row.id,row.n,row.own,row.creative,row.net],[0,1,-2,1,-1])
  assert.equal(row.partners[0].shots,2)
  assert.deepEqual(attackingImpact([...games,{pool:[]}],1),[])
  assert.deepEqual(attackingImpact([a,a]),[])
})
test('Architect requires 10 matched appearances and positive creative impact',()=>{
  const games=[b,...Array(9).fill(a)]
  assert.equal(architect(games),undefined)
  assert.equal(architect([...games,a]).id,0)
  assert.equal(architect([a,...Array(10).fill(b)]),undefined)
})
