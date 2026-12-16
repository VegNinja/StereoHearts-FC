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
 assert.deepEqual(row.slice(10,14),[2,4,4,1])
 assert.equal(row[14].length,data.counters.length)
 assert.deepEqual(row[14].slice(0,2),[3,null])
 assert.equal(data.ratings[0][1],1800)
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
 assert.equal(buildName(7),'Recycler*')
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
