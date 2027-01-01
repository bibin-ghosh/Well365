'use strict'
const activities={walk:'Walk / Run',yoga:'Yoga',med:'Meditation',gym:'Exercise',sport:'Games / Sports',water:'Water',weight:'Weight'}
const kinds=Object.keys(activities),movement=kinds.slice(0,5)
const periods={daily:'Daily',weekly:'Weekly',monthly:'Monthly',yearly:'Yearly',custom:'Ad hoc'}
const pad=n=>String(n).padStart(2,'0')
const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())
const today=()=>iso(new Date())
const dt=s=>new Date(s+'T12:00:00')
const dateOK=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&iso(dt(s))===s
const fmt=(s,style='dmy')=>dt(s).toLocaleDateString('en-GB',{weekday:style.includes('w')?'short':undefined,day:style.includes('d')?'numeric':undefined,month:style.includes('M')?'long':style.includes('m')?'short':undefined,year:style.includes('y')?'numeric':undefined})
function shift(s,n,unit='day'){
 const d=dt(s)
 if(unit==='month')d.setMonth(d.getMonth()+n,1)
 else if(unit==='year')d.setFullYear(d.getFullYear()+n,0,1)
 else d.setDate(d.getDate()+n)
 return iso(d)
}
const days=(a,b)=>Math.round((dt(b)-dt(a))/86400000)
const sequence=(a,b)=>Array.from({length:days(a,b)+1},(_,i)=>shift(a,i))
const sunday=s=>shift(s,-dt(s).getDay())
function range(p,s){
 let a=s,b=s
 if(p==='weekly'){a=shift(s,-((dt(s).getDay()+6)%7));b=shift(a,6)}
 if(p==='monthly'){a=s.slice(0,7)+'-01';b=shift(shift(a,1,'month'),-1)}
 if(p==='yearly'){a=s.slice(0,4)+'-01-01';b=s.slice(0,4)+'-12-31'}
 return [a,b]
}
const earlier=(a,b)=>a<b?a:b
const later=(a,b)=>a>b?a:b
const uid=()=>crypto.randomUUID()
const round=x=>Math.round((x+Number.EPSILON)*1000)/1000
const avg=vs=>vs.length?round(vs.reduce((a,b)=>a+b,0)/vs.length):null
const num=x=>x==null?'—':String(+x.toFixed(3))
function empty(profile,start=today()){
 return {version:1,profile,start,entries:[],goals:[],closed:[],snoozes:{},reminders:{
  daily:{enabled:true,time:'21:30',mode:'next',until:'06:00',delay:30,from:start},
  weight:{enabled:true,time:'06:30',mode:'delay',until:'09:00',delay:120,from:start}}}
}
const inRange=(e,a,b)=>e.date>=a&&e.date<=b
function totals(entries,a,b=a){
 const out={min:0,km:0,water:0,weight:null,by:{walk:0,yoga:0,med:0,gym:0,sport:0},active:0}
 const active=new Set()
 for(const e of entries){
  if(!inRange(e,a,b))continue
  if(e.type==='water')out.water+=e.value
  else if(e.type==='weight')out.weight=e.value
  else{out.min+=e.min;out.by[e.type]+=e.min;out.km+=e.km||0;active.add(e.date)}
 }
 out.active=active.size;out.km=round(out.km);out.water=round(out.water)
 return out
}
const activityLevel=(m,past)=>m>60?'super':m>=30?'active':m?'light':past?'rest':'empty'
function buckets(p,s,water=false){
 let [a,b]=range(p,s),out=[]
 while(a<=b){
  const end=p==='yearly'?range('monthly',a)[1]:p==='monthly'&&!water?earlier(b,range('weekly',a)[1]):a
  const label=p==='yearly'?fmt(a,'m'):p==='weekly'?fmt(a,'w'):water?fmt(a,'d'):'W'+(out.length+1)
  out.push({a,b:end,label});a=shift(end,1)
 }
 return out
}
function readings(db){
 const values=db.entries.filter(e=>e.type==='weight')
 if(db.profile.weight&&!values.some(e=>e.date===db.start))values.push({type:'weight',date:db.start,value:db.profile.weight,id:'baseline'})
 return values.sort((a,b)=>a.date.localeCompare(b.date))
}
function goalRange(g,s){return g.period==='custom'?[g.a,g.b]:range(g.period,s)}
function goalResult(db,g,s){
 let [a,b]=goalRange(g,s),value=0
 for(const e of db.entries)if(e.type===g.type&&inRange(e,a,b)&&(!g.place||g.place==='Both'||e.place===g.place))value+=e[g.unit]
 value=round(value)
 return {a,b,value,met:value>=g.target,remaining:round(Math.max(0,g.target-value)),percent:Math.min(100,value*100/g.target)}
}
const enabledGoal=(db,type)=>db.goals.find(g=>!g.off&&g.type===type)
function saveEntry(db,e){
 check(!db.closed.includes(e.date)&&!db.closed.includes(db.entries.find(x=>x.id===e.id)?.date),'Reopen the day first.')

 if(e.type==='weight'&&db.entries.some(v=>v.type==='weight'&&v.date===e.date&&v.id!==e.id))throw Error('A weight is already recorded for this Sunday. Edit it from the daily log.')
 const pos=db.entries.findIndex(v=>v.id===e.id)
 if(pos===-1)db.entries.push(e)
 else db.entries[pos]=e
 if(e.type==='weight')delete db.snoozes['weight:'+e.date]
}
function due(db,now=new Date()){
 const end=iso(now),out=[]
 const closed=new Set(db.closed),measured=new Set(readings(db).map(w=>w.date))
 for(const [k,r] of Object.entries(db.reminders)){
  if(!r.enabled)continue
  for(const d of sequence(r.from,end)){
   if(k==='weight'?dt(d).getDay()!==0||measured.has(d):closed.has(d))continue
   const id=k+':'+d
   const when=db.snoozes[id]||+new Date(d+'T'+r.time+':00')
   if(when<=+now)out.push({id,k,d,when})
  }
 }
 return out.sort((a,b)=>b.when-a.when)
}
function snoozeTime(r,now=new Date()){
 if(r.mode==='delay')return +now+r.delay*60000
 const stamp=new Date(shift(iso(now),r.mode==='next'?1:0)+'T'+r.until+':00')
 if(+stamp<=+now)stamp.setDate(stamp.getDate()+1)
 return +stamp
}
function check(ok,message='Invalid or incomplete Well365 data.'){if(!ok)throw Error(message)}
const positive=n=>Number.isFinite(n)&&n>0&&n<=100000000
const timeOK=t=>typeof t==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(t)
function validate(db){
 const ids=new Set()
 const idOK=id=>typeof id==='string'&&/^[a-z0-9-]{8,64}$/i.test(id)&&id!=='baseline'&&!ids.has(id)&&ids.add(id)
 const validDay=d=>dateOK(d)&&d>='1900-01-01'
 check(db.version===1&&validDay(db.start)&&db.profile&&typeof db.profile.name==='string'&&db.profile.name.trim()&&db.profile.name.length<=70&&positive(db.profile.height)&&(db.profile.weight===null||positive(db.profile.weight)))
 check(Array.isArray(db.closed)&&db.closed.every(validDay)&&Array.isArray(db.entries)&&Array.isArray(db.goals))
 const weights=new Set()
 for(const e of db.entries){
  check(idOK(e.id)&&validDay(e.date)&&kinds.includes(e.type))
  if(e.type==='weight'||e.type==='water'){
   check(positive(e.value))
   if(e.type==='weight'){check(dt(e.date).getDay()===0&&!weights.has(e.date));weights.add(e.date)}
  }else{
   check(positive(e.min)&&Number.isInteger(e.min)&&e.min<=1440)
   if(e.type==='walk')check(positive(e.km)&&['Outdoor','Treadmill'].includes(e.place))
   else check(e.km===undefined)
  }
 }
 for(const g of db.goals){
  check(idOK(g.id)&&kinds.includes(g.type)&&positive(g.target)&&validDay(g.created)&&(!g.off||validDay(g.off)))
  if(g.type==='weight'){check(validDay(g.b)&&validDay(g.a)&&g.a<g.b&&dt(g.b).getDay()===0&&positive(g.base));continue}
  check(Object.hasOwn(periods,g.period))
  if(g.period==='custom')check(validDay(g.a)&&validDay(g.b)&&g.a<=g.b)
  if(g.type==='water')check(g.period==='daily'&&g.unit==='value')
  else if(g.type==='walk')check(['km','min'].includes(g.unit)&&['Both','Outdoor','Treadmill'].includes(g.place))
  else check(g.unit==='min')
  if(g.unit==='min')check(Number.isInteger(g.target))
 }
 for(const k of ['water','weight'])check(db.goals.filter(g=>g.type===k&&!g.off).length<=1)
 check(Object.keys(db.reminders).sort().join(',')==='daily,weight')
 for(const r of Object.values(db.reminders))check(validDay(r.from)&&typeof r.enabled==='boolean'&&timeOK(r.time)&&timeOK(r.until)&&['delay','same','next'].includes(r.mode)&&positive(r.delay))
 check(db.snoozes&&Object.entries(db.snoozes).every(([k,v])=>/^(daily|weight):\d{4}-\d\d-\d\d$/.test(k)&&Number.isFinite(v)))
 return db
}
function photoReadings(raw){
 const text=raw.toLowerCase().replace(/(\d),(\d)/g,'$1.$2').replace(/\s+/g,' ')
 const distance=text.match(/(\d+(?:\.\d+)?)\s*(?:km\b|kilomet)/)||text.match(/distance\s*(?:\(km\)|km)?\s*[:\-]?\s*(\d+(?:\.\d+)?)/)
 const km=Number(distance?.[1])||null
 const times=[]
 function add(h,m,s){
  const seconds=Number(h||0)*3600+Number(m||0)*60+Number(s||0)
  if(seconds>0&&seconds<=86400&&!times.includes(seconds))times.push(seconds)
 }
 // A bare m is also used for elevation and map scale.
 for(const match of text.matchAll(/\b(?:(\d+)\s*h(?:rs?|ours?)?\s*)?(\d+)\s*(m(?:in(?:ute)?s?)?)(?:\s*([0-5]?\d)\s*s(?:ec(?:ond)?s?)?)?\b/g)){
  const before=text.slice(0,match.index)
  if(match[1]||match[4]||match[3]!=='m'||/(?:time|duration|km)\s*[:\-]?\s*$/.test(before))add(match[1],match[2],match[4])
 }
 for(const match of text.matchAll(/\b(?:time|duration|km)\s*[:\-]?\s*(\d+):([0-5]\d)(?::([0-5]\d))?\b(?![:\d]|\s*(?:am|pm)\b)/g)){
  if(match[3])add(match[1],match[2],match[3])
  else add(0,match[1],match[2])
 }
 return {km,times}
}
function photoMinutes(seconds){return Math.max(1,Math.round(seconds/60))}
function parsePhoto(raw){
 const {km,times}=photoReadings(raw)
 return {km,min:times.length===1?photoMinutes(times[0]):null}
}
