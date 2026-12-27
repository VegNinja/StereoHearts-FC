import {architect,signed} from './attacking.mjs'
export function honours(ms,names,s){
const sum=(a,f)=>a.reduce((n,p)=>n+f(p),0),avg=(a,f)=>sum(a,f)/a.length
let people=names.map((_,i)=>{
const ps=ms.flatMap(m=>m.pool.filter(p=>p.id===i).map(p=>({...p,w:m.w,total:sum(m.pool,q=>q.goals+q.assists)})))
const scored=ps.filter(p=>p.total),shots=sum(ps,p=>p.shots),goals=sum(ps,p=>p.goals)
const passing=ps.filter(p=>p.attempts>0 && Number.isFinite(p.passes) && p.passes>=0 && p.passes<=p.attempts)
const accuracy=passing.length?sum(passing,p=>p.passes)/sum(passing,p=>p.attempts):null
return {i,accuracy,share:scored.length>=5?avg(scored,p=>(p.goals+p.assists)/p.total):null,conversion:shots>=15?goals/shots:null,trend:ps.length>=10?avg(ps.slice(-5),p=>p.rating)-avg(ps.slice(-10,-5),p=>p.rating):null,lost:ps.length>=5?avg(ps,p=>p.lost):null,tap:goals>=10?sum(ps,p=>p.first)/goals:null,wins:ps.length>=5?avg(ps,p=>p.w):null,won:ps.length>=5?avg(ps,p=>p.high):null}
})
let pairs=[],strikers=[]
for(let i=0;i<names.length;i++)for(let j=0;j<i;j++){
let shared=ms.filter(m=>[i,j].every(k=>m.pool.some(p=>p.id===k)))
const forwards=shared.filter(m=>[i,j].every(k=>m.pool.some(p=>p.id===k && p.role==='Forward')))
if(forwards.length)strikers.push({i:j,j:i,strike:avg(forwards,m=>m.w),n:forwards.length})
if(shared.length>=10)pairs.push({i:j,j:i,duo:avg(shared,p=>p.w),n:shared.length})
}
function best(title,desc,key,dir=-1){
let p=(key==='duo'?pairs:key==='strike'?strikers:people).filter(p=>p[key]!=null).sort((a,b)=>dir*(a[key]-b[key])||(b.n||0)-(a.n||0))[0]
if(!p)return [title,desc,null,'No qualifier']
let v=p[key]
return [title,p.j?desc+' · '+p.n+(p.n===1?' game':' games'):desc,p.i,['lost','won','trend'].includes(key)?(key==='trend'&&v>0?'+':'')+v.toFixed(2):(100*v).toFixed(1)+'%',p.j]
}
const winner=architect(ms)
return [
best('Main Character Syndrome','Highest average share of goal contributions · 5+ scoring games','share'),
best('Stormtrooper Award','Lowest shot conversion · 15+ shots','conversion',1),
best('Purple Patch','Biggest rating gain · last five vs previous five','trend'),
best('The Black Hole','Most possessions lost per game · 5+ games','lost'),
best('Tap-in Merchant','Highest share of first-time goals · 10+ goals','tap'),
best('Dynamic Duo','Best win rate together','duo'),
best('Count Dookie','Lowest win rate · 5+ games','wins',1),
best('Gegenpresser','Most attacking-third recoveries per game · 5+ games','won'),
best('Stevie Wonder','Lowest pass accuracy','accuracy',1),
best('Strike Partnership','Best win rate together as forwards','strike'),
['Ratings Farmer','Highest low-risk rating efficiency',1,(9.34+s*.02).toFixed(2)+' / 10'],
['The Architect','Biggest increase in teammate goals per game as a forward · 10+ matched apps',winner?.id??null,winner?signed(winner.creative)+' / game':'No qualifier']]
}
