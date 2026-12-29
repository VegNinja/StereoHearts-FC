import './attacking.test.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import worker,{archive} from './worker.mjs'
import {Miniflare,convertV4MiniflareOptions} from 'miniflare'
const match={match_id:'100',opponent:'Test FC',goals:1,conceded:'0',played_at:'2026-12-03T01:00:00Z',result:'win',match_type:'leagueMatch'}
const player={man_of_the_match:1,c0:"3",match_id:'100',player_name:'Test',rating:8,position:'forward',goals:1,assists:0,shots:2,passes_made:9,pass_attempts:10,tackles_made:1,first:1,wa:'2',wm:0,wd:2,la:3,lm:1,ld:0}
const records={matches:[match],match_player_stats:[player],club_records:[{captured_at:match.played_at,skill:'1800'}]}
test('read only the fixed club and combine all thirds',async()=>{
 const data=await archive('test',async(url,options)=>{
  assert.equal(url.searchParams.get('club_id'),'eq.400349')
  assert.equal(options.headers.apikey,'test')
  assert.equal(options.method,undefined)
  return Response.json(records[url.pathname.split('/').pop()])
 })
 const row=data.g[0][6][0]
 assert.deepEqual(row.slice(10,14),[2,5,4,1])
 assert.equal(row[14].length,data.counters.length)
 assert.deepEqual(row[14].slice(0,2),[3,null])
 assert.equal(data.ratings[0][1],1800)
})
test('Possession Won combines all thirds, tackles won, interceptions and opponents dispossessed once',async()=>{
 const data=await archive('test',async url=>{
  if(!url.pathname.endsWith('/match_player_stats'))return Response.json(records[url.pathname.split('/').pop()])
  const row={...player,wm:'1',tackles_made:9}
  for(const field of url.searchParams.get('select').split(',')){
   const [alias,key]=field.split(':raw_data->>')
   if(key==='tacklesWon')row[alias]='4'
   if(key==='interceptions')row[alias]='6'
   if(key==='opponentsDispossessed')row[alias]='3'
  }
  return Response.json([row])
 })
 const row=data.g[0][6][0]
 assert.deepEqual(row.slice(10,13),[2,18,4])
 assert.equal(row[14][data.counters.indexOf('tacklesWon')],4)
 assert.equal(row[14][data.counters.indexOf('interceptions')],6)
 assert.equal(row[14][data.counters.indexOf('opponentsDispossessed')],3)
})
test('Possession Lost adds EA failed passes once, even with zero pass attempts',async()=>{
 const data=await archive('test',async url=>{
  if(!url.pathname.endsWith('/match_player_stats'))return Response.json(records[url.pathname.split('/').pop()])
  const row={...player,la:3,lm:2,ld:1,pass_attempts:0,passes_made:0}
  for(const field of url.searchParams.get('select').split(',')){
   const [alias,key]=field.split(':raw_data->>')
   if(key==='passesFailed')row[alias]='5'
   if(key==='passesFailedForward')row[alias]='3'
  }
  return Response.json([row])
 })
 const row=data.g[0][6][0]
 assert.equal(row[12],11)
 assert.equal(row[14][data.counters.indexOf('passesFailed')],5)
})
test('reject incomplete syncs',async()=>{
 await assert.rejects(archive('test',async url=>Response.json(url.pathname.endsWith('/matches')?[match]:[])),/Incomplete/)
})
test('Public dashboard serves assets and read-only stats without login', async t=>{
 const mf=new Miniflare(convertV4MiniflareOptions({workers:[{name:'club',modules:true,scriptPath:'worker.mjs',compatibilityDate:'2026-06-01',
   bindings:{SUPABASE_SECRET_KEY:'example'},
   serviceBindings:{ASSETS:async req=>new Response(req.headers.has('Authorization')?'leaked':'asset')},
   outboundService:async req=>Response.json(records[new URL(req.url).pathname.split('/').pop()])}]}))
 t.after(()=>mf.dispose())
 const host='http://example.com'
 for(const path of ['/','/app.js']){
   const response=await mf.dispatchFetch(host+path)
   assert.equal(response.status,200)
   assert.equal(response.headers.has('WWW-Authenticate'),false)
   assert.equal(await response.text(),'asset')
 }
 for(let i=0;i<2;i++){
   const response=await mf.dispatchFetch(host+'/api/club')
   assert.equal(response.status,200)
   const data=await response.json()
   assert.equal(data.g[0][1],'Test FC')
   assert.ok(!JSON.stringify(data).includes('example'))
 }
 assert.equal((await mf.dispatchFetch(host+'/api/club',{method:'POST'})).status,405)
})
test('Missing Supabase key shows setup instructions without a challenge', async()=>{
 const response=await worker.fetch(new Request('https://example.com/'),{},{})
 assert.equal(response.status,503)
 assert.equal(response.headers.has('WWW-Authenticate'),false)
 assert.match(await response.text(),/SUPABASE_SECRET_KEY/)
})

import {sessions,summaries,buildName} from './analysis.mjs'
test('session gap spans midnight and resets at an hour',()=>{
 const games=['23:45','00:06','01:06'].map((t,i)=>({t:'2026-12-0'+(i?2:1)+'T'+t+':00Z'}))
 assert.deepEqual(sessions(games),[[games[2]],games.slice(0,2)])
 assert.deepEqual(sessions([]),[])
})
test('build IDs use match and player together and stay numeric',async()=>{
 const m={...match,match_id:'101'}
 const p={...player,player_id:'9900'}
 const data=await archive('test',async url=>{
   if(url.searchParams.get('record_type')==='eq.full_match_players'){
     assert.equal(url.searchParams.get('payload->>clubId'),'eq.400349')
     return Response.json([{match_id:'100',player_id:'9900',build:'5'},{match_id:'100',player_id:'8888',build:'6'}])
   }
   return Response.json(url.pathname.endsWith('/matches')?[match,m]:url.pathname.endsWith('/match_player_stats')?[p,{...p,match_id:'101'}]:[])
 })
 assert.deepEqual(data.g.map(m=>buildName(m[6][0][15])),['Disruptor','Unknown'])
 assert.equal(buildName(6),'Marauder')
 assert.equal(buildName(7),'Recycler')
 assert.ok(!JSON.stringify(data).includes('9900'))
})
test('performance summaries weight accuracy by attempts and handle single games',()=>{
 const p={id:0,rating:7,passes:2,attempts:2,won:2,lost:3,goals:0,assists:1}
 const games=[{pool:[p]},{pool:[{...p,rating:8,passes:3,attempts:8}]}]
 const [r]=summaries(games,p=>p.id)
 assert.equal(r.pass,'50%')
 assert.equal(r.delta,1)
 assert.equal(r.rating,7.5)
 assert.equal(summaries(games.slice(1),p=>p.id)[0].delta,null)
})

import {playerMetric,splitByBuild} from './archetypeStats.mjs'

test('separate matches by presence, counting duplicates once and skipping unknown absences',()=>{
 const duo={pool:[{build:5},{build:5}]}, other={pool:[{build:8}]}
 const partial={pool:[{build:null},{build:7}]}
 assert.deepEqual(splitByBuild([duo,other,partial],5),[[duo],[other]])
 assert.deepEqual(splitByBuild([duo,other,partial],7),[[partial],[duo,other]])
 assert.deepEqual(splitByBuild([duo],5),[[duo],[]])
})

test('player statistics are per appearance on the chosen build, never per club match',()=>{
 const app={id:0,build:7,passes:8,attempts:10,rating:7,goals:1,assists:2,won:3,lost:1,extra:[2,3,4,5,6]}
 const games=[{pool:[app,{...app,id:1}]},{pool:[{...app,passes:2,attempts:2,extra:[1,0,2,0,0]}]},
   {pool:[{...app,build:10,extra:[100,100,100,100,100]}]}]
 const [row]=summaries(games,p=>p.build===7?p.id:undefined)
 const keys=['saves','aerialDuelsWonDefending','interceptions','passesCompletedForward','tacklesWon']
 const expected=['1.50','1.50','2.50','1.50','3.00','3.00','3.00','83%','2.00','3.00','3.00','3.00','3.00']
 expected.forEach((value,index)=>assert.equal(playerMetric(index+1,keys).format(row),value,buildName(index+1)))
 assert.equal(playerMetric(7,keys).label,'Interceptions/G')
 assert.equal(playerMetric(7,[]).format(row),'—')
 assert.equal(playerMetric(7,keys).format({players:[app,{extra:[]}]}),'—')
})


import {chemistry} from './chemistry.mjs'
test('exact and inclusive lineups deduplicate players and count draws',()=>{
  const game=(w,d,...ids)=>({w,d,gf:2,ga:1,pool:ids.map(id=>({id}))})
  const c=chemistry([game(1,0,1,0,0),game(0,1,0,1,2),game(0,0,0,2),game(1,0,1,3)])
  const pair=c.cells.get('0,1')
  assert.equal(c.exact.find(r=>r.ids.join(',')==='0,1').n,1)
  assert.equal(pair,c.cells.get('1,0'))
  assert.equal(pair.n,2)
  assert.equal(pair.ppg,2)
  assert.equal(pair.win,.5)
  assert.equal(pair.boost,0)
  assert.equal(c.cells.get('0,0').win,1/3)
  assert.equal(c.cells.get('1,3').boost,null)
  assert.equal(c.cells.get('0,3'),undefined)
})
