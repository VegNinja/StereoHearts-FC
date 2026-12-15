// Only these projections for this club can be read. No user-supplied queries.
const api = 'https://dwsstahozfqnoxwdrhul.supabase.co/rest/v1/'
const fields = {
  matches: ['match_id::text,played_at,goals,result,match_type,opponent:raw_data->>opponentName,conceded:raw_data->>goalsAgainst','played_at,match_id'],
  match_player_stats: ['match_id::text,player_name,position,rating,goals,assists,shots,passes_made,pass_attempts,tackles_made,first:raw_data->>goalsFirstTime,wa:raw_data->>possessionWonAttackingThird,wm:raw_data->>possessionWonMiddleThird,wd:raw_data->>possessionWonDefensiveThird,la:raw_data->>possessionLostAttackingThird,lm:raw_data->>possessionLostMiddleThird,ld:raw_data->>possessionLostDefensiveThird','match_id,player_id'],
  club_records:['captured_at,skill:payload->>skillRating,gp:payload->>gamesPlayed','captured_at,id']
}
async function read(table,key,request){
  const [select,order]=fields[table]
  const url=new URL(table,api)
  url.search=new URLSearchParams({select,order,club_id:'eq.400349',limit:500})
  if(table==='club_records')url.searchParams.set('record_type','eq.overall_stats')
  const rows=[]
  for(let i=0;i<40;i++){
    url.searchParams.set('offset',rows.length)
    const response=await request(url,{headers:{apikey:key,Prefer:'count=exact'},redirect:'manual'})
    if(!response.ok)throw Error(table+' returned '+response.status)
    const page=await response.json()
    const total=response.headers.get('content-range')?.split('/')[1]
    rows.push(...page)
    if(!page.length || (total && total!=='*' ? rows.length>=Number(total) : page.length<500))return rows
  }
  throw Error('Page limit exceeded')
}
function num(v){
  if(v==null || v==='' || !Number.isFinite(+v)) throw Error('Missing numeric match field')
  return +v
}
export async function archive(key,request=fetch){
  const [matches,players,records]=await Promise.all(Object.keys(fields).map(t=>read(t,key,request)))
  const groups=new Map()
  for(const p of players){
    const id=String(p.match_id)
    if(!groups.has(id))groups.set(id,[])
    groups.get(id).push([p.player_name,p.position||'Unknown',...[p.rating,p.goals,p.assists,p.shots,p.passes_made,p.pass_attempts,p.tackles_made,p.first,p.wa].map(num),num(p.wa)+num(p.wm)+num(p.wd),num(p.la)+num(p.lm)+num(p.ld)])
  }
  const g=matches.map(m=>{
    const lineup=groups.get(String(m.match_id))
    if(!lineup?.length || !m.played_at || !['win','draw','loss'].includes(m.result))throw Error('Incomplete match')
    return [m.played_at,m.opponent||'Unknown club',num(m.goals),num(m.conceded),m.result,m.match_type,lineup.sort((a,b)=>b[2]-a[2])]
  })
  const ratings=records.filter(r=>r.skill!=null).map(r=>[r.captured_at,num(r.skill)])
  if(!g.length)throw Error('Empty archive')
  return {g,ratings}
}
async function allowed(auth,pass){
  if(!auth?.startsWith('Basic '))return false
  const hash=s=>crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))
  const expected='Basic '+btoa('club:'+pass)
  const [a,b]=await Promise.all([hash(auth),hash(expected)])
  return crypto.subtle.timingSafeEqual(a,b)
}
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer'}
export default {
  async fetch(req,env,ctx){
    const url=new URL(req.url)
    if(!['GET','HEAD'].includes(req.method))return new Response(null,{status:405,headers})
    if(!env.CLUB_PASSWORD || !env.SUPABASE_SECRET_KEY)return new Response('StereoHearts FC: setup pending. Configure the two Worker secrets.',{status:503,headers})
    if(!await allowed(req.headers.get('authorization'),env.CLUB_PASSWORD)){
      return new Response('Club sign-in required',{status:401,headers:{...headers,'WWW-Authenticate':'Basic realm="StereoHearts FC"'}})
    }
    if(url.pathname!=='/api/club'){
      const asset=await env.ASSETS.fetch(new Request(req.url,{method:req.method}))
      const out=new Response(asset.body,asset)
      for(const [k,v] of Object.entries(headers))out.headers.set(k,v)
      return out
    }
    try{
      const cacheKey=new Request(url.origin+'/api/club')
      const cached=await caches.default.match(cacheKey)
      if(cached)return new Response(cached.body,{headers:{...headers,'Content-Type':'application/json'}})
      const data=await archive(env.SUPABASE_SECRET_KEY)
      ctx.waitUntil(caches.default.put(cacheKey,Response.json(data,{headers:{'Cache-Control':'public,max-age=60'}})))
      return Response.json(data,{headers})
    }catch(error){
      console.error('Archive read failed',error.message)
      return Response.json({error:'Club data unavailable. Check the latest sync and Worker settings.'},{status:503,headers})
    }
  }
}
