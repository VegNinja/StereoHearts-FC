// Only these projections for this club can be read. No user-supplied queries.
const api = 'https://dwsstahozfqnoxwdrhul.supabase.co/rest/v1/'
// Numeric EA counters only. Never forward the raw player record.
const counters = [
  "aerialDuelsWonAttacking",
  "aerialDuelsWonDefending",
  "cleanSheet",
  "cleanTackles",
  "cornersConceded",
  "cornersTaken",
  "crossesBlocked",
  "dangerousTackles",
  "dribblesBeat",
  "dribblesCarried",
  "dribblesCompleted",
  "dribblesSkillMoveBeat",
  "feedbackBestOptionTaken",
  "feedbackChoseToPass",
  "feedbackGoodOptionTaken",
  "feedbackNoGoodOption",
  "feedbackPickYourPass",
  "feedbackShouldHavePassedElsewhere",
  "feedbackUseTheBall",
  "firstTimePasses",
  "flairPasses",
  "foulsConceded",
  "foulsConcededDefensiveThird",
  "foulsWon",
  "goalsFirstTime",
  "goalsOffPost",
  "goalsWeakFoot",
  "goodDirectionSaves",
  "inPosition",
  "interceptions",
  "offsidePasses",
  "opponentsDispossessed",
  "outOfPosition",
  "outOfPositionSeverity1",
  "outOfPositionSeverity2",
  "outOfPositionSeverity3",
  "outOfPositionSeverity4",
  "outOfPositionSeverity5",
  "passesCompleted",
  "passesCompletedBackward",
  "passesCompletedCross",
  "passesCompletedDirectionUnknown",
  "passesCompletedForward",
  "passesCompletedLengthUnknown",
  "passesCompletedLong",
  "passesCompletedMedium",
  "passesCompletedShort",
  "passesCompletedSideways",
  "passesFailed",
  "passesFailedBackward",
  "passesFailedCross",
  "passesFailedDirectionUnknown",
  "passesFailedForward",
  "passesFailedLengthUnknown",
  "passesFailedLong",
  "passesFailedMedium",
  "passesFailedShort",
  "passesFailedSideways",
  "penaltiesConceded",
  "possessionLostAttackingThird",
  "possessionLostDefensiveThird",
  "possessionLostMiddleThird",
  "possessionWonAttackingThird",
  "possessionWonDefensiveThird",
  "possessionWonMiddleThird",
  "redCards",
  "saves",
  "secondAssists",
  "secondsPlayed",
  "shotsOffTarget",
  "shotsOffTargetInsideBox",
  "shotsOffTargetOutsideBox",
  "shotsOnTarget",
  "shotsOnTargetInsideBox",
  "shotsOnTargetOutsideBox",
  "shotsSaved",
  "slidingTacklesWon",
  "standingTacklesWon",
  "switchesOfPlay",
  "tackleAttempts",
  "tacklesLost",
  "tacklesWon",
  "throughBallAssists",
  "throughPasses",
  "yellowCards",
  "yellowCardsDelayed",
  "yellowCardsImmediate"
]
const projection = counters.map((key,i)=>'c'+i+':raw_data->>'+key).join(',')
const optional = v => v == null || v === '' || !Number.isFinite(+v) ? null : +v
const fields = {
  matches: ['match_id::text,played_at,goals,result,match_type,opponent:raw_data->>opponentName,conceded:raw_data->>goalsAgainst','played_at,match_id'],
  match_player_stats: ['player_id::text,match_id::text,player_name,position,rating,goals,assists,shots,passes_made,pass_attempts,tackles_made,first:raw_data->>goalsFirstTime,wa:raw_data->>possessionWonAttackingThird,wm:raw_data->>possessionWonMiddleThird,wd:raw_data->>possessionWonDefensiveThird,la:raw_data->>possessionLostAttackingThird,lm:raw_data->>possessionLostMiddleThird,ld:raw_data->>possessionLostDefensiveThird,man_of_the_match,'+projection,'match_id,player_id'],
  opponent_player_stats:['match_id::text,shots:raw_data->>shots,target:raw_data->>shotsOnTarget,off:raw_data->>shotsOffTarget,goals:raw_data->>goals','match_id,player_id'],
  builds:['match_id:payload->>matchId,player_id:payload->>playerId,build:payload->>archetypeid','captured_at,id'],
  club_records:['captured_at,skill:payload->>skillRating,gp:payload->>gamesPlayed','captured_at,id']
}
async function read(table,key,request){
  const [select,order]=fields[table]
  const url=new URL(table==='builds'?'club_records':table,api)
  url.search=new URLSearchParams({select,order,club_id:'eq.400349',limit:500})
  if(table==='club_records')url.searchParams.set('record_type','eq.overall_stats')
  if(table==='builds'){
    url.searchParams.set('record_type','eq.full_match_players')
    url.searchParams.set('payload->>clubId','eq.400349')
  }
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
const passesFailedIndex = counters.indexOf('passesFailed')
function TruePossessionLost(p, extra) {
  return num(p.la) + num(p.lm) + num(p.ld) + (extra[passesFailedIndex] ?? 0)
}

const tacklesWonIndex = counters.indexOf('tacklesWon')
const interceptionsIndex = counters.indexOf('interceptions')
const dispossessedIndex = counters.indexOf('opponentsDispossessed')

// Keep the individual EA counters intact for third-specific stats and awards.
function TruePossessionWon(p, extra) {
  return num(p.wa) + num(p.wm) + num(p.wd)
    + (extra[tacklesWonIndex] ?? num(p.tackles_made))
    + (extra[interceptionsIndex] ?? 0)
    + (extra[dispossessedIndex] ?? 0)
}

export async function archive(key,request=fetch){
  const [matches,players,opponents,builds,records]=await Promise.all(Object.keys(fields).map(t=>
    (t==='builds'||t==='opponent_player_stats')?read(t,key,request).catch(()=>{console.error(t+' unavailable');return []}):read(t,key,request)))
  const shooting=new Map()
  for(const p of opponents){
    const id=String(p.match_id)
    const totals=shooting.get(id)??{shots:0,target:0,goals:0,valid:true}
    const [shots,target,off,goals]=[p.shots,p.target,p.off,p.goals].map(optional)
    totals.valid &&= [shots,target,off,goals].every(n=>Number.isInteger(n)&&n>=0)
      && target+off===shots && goals<=target
    totals.shots+=shots
    totals.target+=target
    totals.goals+=goals
    shooting.set(id,totals)
  }
  const lookup=new Map(builds.map(b=>[b.match_id+':'+b.player_id,optional(b.build)]))
  const groups=new Map()
  for(const p of players){
    const id=String(p.match_id)
    if(!groups.has(id))groups.set(id,[])
    const extra = counters.map((_,i)=>optional(p['c'+i]))
    groups.get(id).push([p.player_name,p.position||'Unknown',...[p.rating,p.goals,p.assists,p.shots,p.passes_made,p.pass_attempts,p.tackles_made,p.first,p.wa].map(num),TruePossessionWon(p,extra),TruePossessionLost(p,extra),optional(p.man_of_the_match),extra,lookup.get(id+':'+p.player_id)??null])
  }
  const g=matches.map(m=>{
    const lineup=groups.get(String(m.match_id))
    if(!lineup?.length || !m.played_at || !['win','draw','loss'].includes(m.result))throw Error('Incomplete match')
    const o=shooting.get(String(m.match_id))
    const verified=o?.valid && o.goals===num(m.conceded) ? [o.shots,o.target] : null
    return [m.played_at,m.opponent||'Unknown club',num(m.goals),num(m.conceded),m.result,m.match_type,lineup.sort((a,b)=>b[2]-a[2]),verified]
  })
  const ratings=records.filter(r=>r.skill!=null).map(r=>[r.captured_at,num(r.skill)])
  if(!g.length)throw Error('Empty archive')
  return {g,ratings,counters}
}
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer'}
export default {
  async fetch(req,env,ctx){
    const url=new URL(req.url)
    if(!['GET','HEAD'].includes(req.method))return new Response(null,{status:405,headers})
    if(!env.SUPABASE_SECRET_KEY)return new Response('StereoHearts FC: setup pending. Configure SUPABASE_SECRET_KEY.',{status:503,headers})
    if(url.pathname!=='/api/club'){
      const asset=await env.ASSETS.fetch(new Request(req.url,{method:req.method}))
      const out=new Response(asset.body,asset)
      for(const [k,v] of Object.entries(headers))out.headers.set(k,v)
      return out
    }
    try{
      const cacheKey=new Request(url.origin+'/api/club?schema=7')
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
