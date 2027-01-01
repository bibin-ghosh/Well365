'use strict'
const $=s=>document.querySelector(s), app=$('#app'),nav=$('nav'),modal=$('dialog')
const storageKey='well365:'+new URL('./',location.href).pathname+'v1'
let db=null,lock=null,snapshot=null,busy=false,stack=[],view={},toastTimer,installEvent,offline=false,alertIds='',screenDate=today(),stale=false
const safe=t=>String(t??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const icon=k=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[k]}"/></svg>`
const brand=()=>'<div class="brand"><img src="./assets/mark.svg" alt="">Well<span>365</span></div>'
const btn=(cmd,label,cls='',aria='',disabled=false)=>`<button type="button" data-do="${safe(cmd)}" class="${cls}" ${aria?'aria-label="'+safe(aria)+'"':''} ${disabled?'disabled':''}>${label}</button>`
const row=(cmd,k,t,sub='',val='')=>btn(cmd,`<span class="disc ${k}">${icon(k)}</span><span class="grow">${safe(t)}${sub?'<small>'+safe(sub)+'</small>':''}</span>${val?'<b>'+safe(val)+'</b>':''}${icon('next')}`,'row')
const heading=(t,back=true,aside='')=>`<header>${back?btn('back',icon('back'),'round','Back'):''}<h1>${t}</h1>${aside}</header>`
const banner=(l,x,r,y)=>`<div class="banner"><div>${safe(l)}<strong>${safe(x)}</strong></div><div>${safe(r)}<strong>${safe(y)}</strong></div></div>`
const field=(n,label,v='',type='text',attrs='')=>`<label>${safe(label)}<input name="${n}" type="${type}" value="${safe(v)}" aria-label="${safe(label)}" ${attrs}></label>`
const password=(n,l)=>field(n,l,'','password','required autocomplete="'+(n==='current'?'current':'new')+'-password"')
const newPass=()=>password('pass','New password')+password('again','Confirm password')+'<p>Use at least 8 characters. Keep your password safe. There is no online reset.</p>'
const numeric=(n,label,val='',step=0.1,optional=false,max=100000000)=>`<label class="quantity"><span>${safe(label)}</span><span class="step">${btn('step:-1','−','','Decrease '+label)}<input aria-label="${safe(label)}" type="number" name="${n}" value="${val??''}" placeholder="${n==='km'?'Enter distance':n==='min'?'Enter minutes':''}" min="${step===1?1:0.001}" step="any" data-step="${step}" max="${max}" inputmode="${step===1?'numeric':'decimal'}" ${optional?'':'required'}>${btn('step:1','+','','Increase '+label)}</span></label>`
const choose=(n,label,options,value)=>`<label>${label}<select name="${n}">${Object.entries(options).map(([k,v])=>`<option value="${k}" ${k===value?'selected':''}>${v}</option>`).join('')}</select></label>`
const submit=t=>`<button type="submit" class="primary">${t}</button>`
const note=t=>`<p>${safe(t)}</p>`
const emptyMsg=t=>`<p class="emptyMsg">${safe(t)}</p>`
const dates=(d,name='date',label='Date',mode='past')=>`<label>${label}<input type="hidden" name="${name}" value="${safe(d)}">${btn('pick:'+name+':'+mode,fmt(d,'wdmy')+icon('calendar'),'dateBtn',label)}</label>`
const tabs=(cmd,list,selected)=>`<div class="tabs">${Object.entries(list).map(([k,v])=>btn(cmd+':'+k,v,k===selected?'on':'')).join('')}</div>`
const timeLabel=t=>new Date('2000-01-01T'+t).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})
function toast(t){
 clearTimeout(toastTimer)
 $('#notice').textContent=t
 toastTimer=setTimeout(()=>$('#notice').textContent='',t.includes('saved')?1500:3000)
}
function popup(content){
 modal.innerHTML=content
 if(!modal.open)modal.showModal()
}
function closeModal(){modal.close();modal.innerHTML=''}
function error(e){toast(e.message||'Please check your input and try again.')}
function go(page,opts={}){
 if(view.page)stack.push({...view,scroll:scrollY})
 view={page,...opts};render()
}
function reset(page='home',opts={}){
 stack=[];view={page,...opts};render()
}
function back(){
 if(modal.open)return closeModal()
 if(stack.length)view=stack.pop()
 else if(db)view={page:'home'}
 render(view.scroll||0)
 if(view.weekPopup){const [a,b]=view.weekPopup;delete view.weekPopup;weekDetail(a,b)}
}
function finishEntry(savedDate,id){
 const dest=stack.at(-1),type=view.type
 if(dest?.page==='add'&&dest.viaDay)stack.pop()
 const parent=stack.at(-1)
 if(savedDate&&['day','add'].includes(parent?.page))parent.date=savedDate
 if(parent?.page==='add')parent.expanded=id?type:null
 if(savedDate&&parent&&!['day','add'].includes(parent.page)&&savedDate!==today()&&type!=='weight'){
  view={page:'add',date:savedDate,expanded:type};render();return
 }
 back()
 if(view.page==='add'&&id){
  const option=document.getElementById('opt-'+type)
  option.classList.add('recent');option.scrollIntoView({block:'nearest'})
 }
 if(view.page==='day'&&id){
  const item=document.getElementById('entry-'+id)
  if(item){item.classList.add('recent');item.scrollIntoView({block:'center'})}
 }
}
function refresh(){render(scrollY)}
function showNav(){
 const tab=view.tab||({home:'home',history:'history',goals:'goals',entry:'add',goal:'goals',timeline:'goals',past:'goals',settings:'settings',profile:'settings',reminder:'settings',security:'settings',password:'settings',add:'add'}[view.page]||'home')
 nav.hidden=!db
 nav.innerHTML=db?Object.entries({home:'Home',history:'History',add:'Add Entry',goals:'Goals',settings:'Settings'}).map(([k,v])=>btn('nav:'+k,icon(k)+v,(tab===k?'selected ':'')+k)).join(''):''
}
function render(y=0){
 if(!db||view.page==='unlock'||y===0){clearTimeout(toastTimer);$('#notice').textContent=''}
 if(modal.open)closeModal()
 screenDate=today()
 const renderers={setup,unlock,home,day,add:addEntry,entry,history:historyPage,goals,goal:goalForm,past,timeline,settings,profile,security,password:passwordPage,reminder,pending}
 const content=renderers[view.page]()
 app.className=view.page
 app.innerHTML=content
 for(const button of app.querySelectorAll('.day .readonly button')){button.disabled=true;button.lastElementChild.outerHTML=icon('lock')}
 for(const panel of app.querySelectorAll('.saved'))panel.parentNode.querySelector('.optTitle').setAttribute('aria-expanded',String(!panel.hidden))
 showNav();window.scrollTo(0,y)
 if(db&&['home','settings'].includes(view.page))offlineLabel()
}
async function commit(change,newLock=lock,source=db){
 const copy=structuredClone(source)
 change(copy)
 const data=await pack(copy,newLock)
 check(!stale&&snapshot===localStorage.getItem(storageKey),'Changes detected in another tab. Reload before saving.')
 try{localStorage.setItem(storageKey,data)}catch{throw Error('Could not save. Check available device storage and back up your data.')}
 db=copy;lock=newLock;snapshot=data
}
function boot(){
 db=null;lock=null;stale=false;alertIds=''
 try{
  snapshot=localStorage.getItem(storageKey)
  if(!snapshot)return reset('setup')
  const saved=JSON.parse(snapshot)
  if(saved.cipher)return reset('unlock')
  db=validate(saved.plain);launch()
 }catch{
  app.innerHTML=brand()+note('Cannot open local storage. Check your browser settings or restore a valid backup.')+btn('restore','Restore backup','primary')
 }
}
function launch(){reset();remind(true)}
function formProfile(p={}){
 return field('name','Name',p.name,'text','maxlength="70" autocomplete="given-name" required')+numeric('height','Height (cm)',p.height,1,false,350)+numeric('weight','Starting weight (kg) · Optional',p.weight,0.1,true,1500)
}
let installed=false
const standalone=()=>installed||navigator.standalone===true||window.matchMedia?.('(display-mode: standalone)').matches
function installButton(){
 if(standalone())return ''
 return btn('install','<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/></svg> Install','installBtn','Install Well365')
}
function installHeader(){return '<div class="welcomeTop">'+brand()+installButton()+'</div>'}
function installHelp(){
 const ios=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)
 const android=/Android/i.test(navigator.userAgent)
 const apple='<h3>iPhone or iPad</h3>Open this page in Safari. Tap <b>Share → Add to Home Screen</b>. Enable <b>Open as Web App</b> if shown, then tap <b>Add</b>.'
 const chrome='<h3>Android</h3>Open this page in Chrome. Tap <b>⋮ → Add to Home screen → Install</b>. Some versions show <b>Install app</b> directly.'
 popup('<h2>Install Well365</h2>'+(ios?apple:android?chrome:chrome+apple+note('On a computer, look for the install icon in the browser address bar.'))+note('Open the published HTTPS link in your browser. If the app is already installed, use its home screen icon.')+btn('close','Got it','dark'))
}
async function installApp(){
 if(!installEvent)return installHelp()
 const prompt=installEvent
 installEvent=null
 try{await prompt.prompt();await prompt.userChoice}catch{installHelp()}
}
function setup(){
 return `${installHeader()}<div class="intro"><h1>Welcome!</h1><b>Let’s get moving.</b></div>
 <form data-save="setup"><h2>Your profile</h2>
 ${field('name','Name','','text','maxlength="70" autocomplete="given-name" required')}
 <div class="metrics">${numeric('height','Height (cm)','',1,false,350)}${numeric('weight','Weight (kg)','',0.1,true,1500)}</div>
 ${note('Weight is optional. You can start on Sunday.')}
 <label class="switch">Use a password<input type="checkbox" name="protect"></label><section id="passwords"></section>
 ${submit('Get started')}</form>${btn('restore','Restore from backup','link center')}
 <p class="center" id="offline"></p>`
}
function unlock(){
 return installHeader()+'<div class="intro"><h1>Welcome back</h1></div><form data-save="unlock">'+password('current','Password')+submit('Unlock Well365')+'</form>'+btn('forgot','Forgot password?','link center')
}
function profile(){return heading('Profile')+'<form data-save="profile">'+formProfile(db.profile)+note('Starting weight date · '+fmt(db.start))+submit('Save profile')+'</form>'}
function security(){
 return heading('App password')+note(lock?'Your records are encrypted on this device.':'Well365 opens directly on this device. Records are stored without password protection.')+(lock?row('password:change','lock','Change password')+row('password:off','lock','Turn off password')+btn('lock','Lock now','dark'):row('password:set','lock','Set password'))
}
function passwordPage(){
 const off=view.mode==='off'
 return heading(({off:'Turn off password',set:'Set password',change:'Change password'})[view.mode])+`<form data-save="password">${lock?password('current','Current password'):''}${off?note('This removes encryption on this device.'):newPass()}${submit(off?'Verify and turn off':'Save password')}</form>`
}
function calGrid(month,fn){
 const [a,b]=range('monthly',month)
 return `<div class="grid">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(l=>'<span>'+l+'</span>').join('')}${'<i></i>'.repeat((dt(a).getDay()+6)%7)}${sequence(a,b).map(fn).join('')}</div>`
}
function monthTitle(date,cmd){
 return `<div class="month"><strong>${fmt(date,'M')} <em>${date.slice(0,4)}</em></strong>${btn(cmd+':-1',icon('back'),'round','Previous month')}${btn(cmd+':1',icon('next'),'round','Next month',cmd==='month'&&date.slice(0,7)>=today().slice(0,7))}</div>`
}
let pickState
function picker(){
 const {name,mode,month,selected}=pickState
 const target=mode==='target',sun=target||mode==='sunday'
 const grid=calGrid(month,d=>{
  const disabled=d<'1900-01-01'||(sun&&dt(d).getDay()!==0)||(target?d<=today():mode!=='free'&&d>today())
  return btn('date:'+d,+d.slice(-2),d===selected?'active current':'',fmt(d,'wdmy'),disabled)
 })
 popup('<h2>'+(target?'Target Sunday':sun?'Weigh-in Sunday':name==='a'?'Start date':name==='b'?'End date':'Choose a date')+'</h2>'+monthTitle(month,'picker')+grid+btn('close','Cancel','dark'))
}
function calendarCell(d){
 const m=totals(db.entries,d).min,k=activityLevel(m,d<today())
 return btn('day:'+d,+d.slice(-2),k+(d===today()?' current':''),fmt(d,'wdmy')+' · '+m+' min',d>today())
}
function home(){
 const d=today(),m=view.month||d,v=totals(db.entries,d),count=due(db).length,goal=enabledGoal(db,'water')?.target
 return `<div class="top">${brand()}${installButton()}${btn('pending',icon('bell')+(count?'<sup>'+count+'</sup>':''),'round','Pending updates · '+count)}</div>
 <section class="scene"><div class="today">${fmt(d,'wdm')} <b>${db.closed.includes(d)?'Closed':'Open'}</b></div><div class="minutes" style="font-size:${v.min>999?11:v.min>99?13.5:16.5}cqw">${v.min}<span>min</span></div><b>Total activity</b><small>${num(v.km)} km · Walk or Run</small></section>
 <section class="ocean"><div class="waterline">${btn('trend:water',icon('water')+'<span>Water today<strong>'+num(v.water)+(goal?' / '+goal:'')+' L</strong></span>','waterCount','Water history')}${goal?`<progress max="${goal}" value="${v.water}"></progress>`:''}${btn('quick','+ Water','quick')}</div>${monthTitle(m,'month')}</section>
 <div class="calendar">${calGrid(m,calendarCell)}
 <div class="legend">${['Rest','Light','Active','Super','Today'].map(l=>`<span><i class="${l.toLowerCase()}"></i>${l}</span>`).join('')}</div>
 ${btn('day:'+d,icon('calendar')+' View day','dark','View day')}</div>
 <div class="below"><h2>${fmt(m,'My')}</h2>${monthStats(m)}<p id="offline"></p></div>`
}
function monthStats(m){
 const v=totals(db.entries,...range('monthly',m))
 return banner('Walk or Run',num(v.km)+' km','Total activity',v.min+' min')+btn('monthly',v.active+(v.active===1?' day':' days')+' with activity · '+(v.active?+(v.min/v.active).toFixed(1):0)+' min per active day '+icon('next'),'link center')
}
function day(){
 const d=view.date,v=totals(db.entries,d),closed=db.closed.includes(d),items=db.entries.filter(e=>e.date===d)
 return heading('Daily log')+`<div class="between"><h2>${fmt(d,'wdmy')}</h2><strong class="tag">${closed?'Completed':'Open'}</strong></div>
 ${banner('Total activity',v.min+' min','Walk or Run',num(v.km)+' km')}
 <div class="between"><h3>${items.length} ${items.length===1?'entry':'entries'}</h3><b>Water · ${num(v.water)} L</b></div>
 ${items.map(e=>`<div id="entry-${e.id}" ${closed?'class="readonly"':''}>${row('edit:'+e.id,e.type,activities[e.type],e.type==='walk'?e.place+' · '+num(e.km)+' km':e.type==='weight'?'Weigh-in':e.type==='water'?'Amount':'Duration',movement.includes(e.type)?e.min+' min':e.value+(e.type==='water'?' L':' kg'))}</div>`).join('')||emptyMsg('No entries yet.')}
 ${v.min?'<details><summary>Activity breakdown</summary>'+breakdown(v)+'</details>':''}
 ${closed?note('Day completed. Reopen to make changes.'):btn('add',icon('add')+' Add another entry','outline')+note(db.reminders.daily.enabled?'Mark complete to clear the daily reminder.':'You can finish this day at any time.')}
 ${btn('complete',closed?'Reopen day':'Mark day as complete','dark')}`
}
function entryHead(title,date,mode='past'){
 const step=mode==='sunday'?7:1
 return `<section class="entryHero">${btn('back',icon('back'),'round','Back')}<h1>${title}</h1></section>
 <div class="dayPick">${btn('moveDay:-'+step,icon('back'),'round','Previous date',shift(date,-step)<'1900-01-01')}<input name="date" type="hidden" value="${date}">${btn('pick:date:'+mode,icon('calendar')+(date===today()?'Today · ':'')+fmt(date,date===today()?'dmy':'wdmy'),'dateChoice','Choose date')}${btn('moveDay:'+step,icon('next'),'round','Next date',shift(date,step)>today())}</div>`
}
function records(items,closed){
 return items.map((e,index)=>btn('edit:'+e.id,`<span>${e.type==='walk'?e.place:activities[e.type]} · ${index+1}</span><b>${e.type==='walk'?num(e.km)+' km · ':''}${movement.includes(e.type)?e.min+' min':num(e.value)+(e.type==='water'?' L':' kg')}</b>${icon(closed?'lock':'edit')}`,'record','Edit '+activities[e.type]+' '+(index+1),closed)).join('')
}
function summaryFor(k,items){
 if(!items.length)return ''
 const sum=key=>num(items.reduce((s,e)=>s+e[key],0))
 return (k==='weight'?sum('value')+' kg':k==='water'?sum('value')+' L':(k==='walk'?sum('km')+' km · ':'')+sum('min')+' min')+' · '+items.length+(items.length===1?' entry':' entries')
}
function addEntry(){
 const d=view.date,closed=db.closed.includes(d),v=totals(db.entries,d)
 return entryHead('Add entry',d)+
 (closed?'<div class="locked"><b>Day completed</b>'+note('Reopen this day to add or edit records.')+btn('complete','Reopen day','dark')+'</div>':'<h2>What would you like to add?</h2>')+
 '<section class="choices '+(closed?'readonly':'')+'">'+kinds.map(k=>{
  const items=db.entries.filter(e=>e.date===d&&e.type===k),locked=k==='weight'&&dt(d).getDay()!==0,edit=k==='weight'&&items.length
  const summary=locked?'Sunday weigh-in':summaryFor(k,items)
  const title=`<span class="disc ${k}">${icon(k)}</span><span>${activities[k]}${summary?'<small>'+summary+(items.length?icon('down'):'')+'</small>':''}</span>`
  return `<div class="option ${locked?'unavailable':''}" id="opt-${k}">${btn(items.length?'expand:'+k:'type:'+k,title,'optTitle','',!items.length&&(closed||locked))}${closed||locked?icon('lock'):btn('type:'+k,icon(edit?'edit':'add')+(edit?'Edit':'Add'),'moreEntry',(edit?'Edit ':'Add ')+activities[k])}
  ${items.length?'<div class="saved" '+((view.expanded===undefined?closed:view.expanded==="all"||view.expanded===k)?'':'hidden')+'>'+records(items,closed)+'</div>':''}</div>`
 }).join('')+'</section><div class="loglink"><b>'+v.min+' active min</b>'+btn('log','View day log '+icon('next'),'link')+'</div>'+(closed?'':btn('complete',icon('tick')+' Mark as complete','outline'))
}
function formEntry(type,date,id){
 if(type==='weight'){
  date=sunday(date)
  id=db.entries.find(e=>e.type==='weight'&&e.date===date)?.id
 }
 if(db.closed.includes(date)){go('add',{date});return}
 if(view.page==='entry'){view={page:'entry',type,date,id};render();return}
 go('entry',{type,date,id})
}
function changeEntryDate(date){
 if(date===view.date)return
 if(view.page==='entry'&&view.id&&view.type!=='weight'&&!db.closed.includes(date)){
  if(stack.at(-1)?.page==='add')stack.pop()
  view={page:'add',date};render();toast('Review this date before adding a new entry.');return
 }
 if(view.page==='add'){view.date=date;delete view.expanded;render();return}
 if(db.closed.includes(date)){
  if(stack.at(-1)?.page==='add')stack.pop()
  view={page:'add',date};render();return
 }
 const prev=view.id,fields=Object.fromEntries(new FormData($('form')))
 view.date=date
 if(view.type==='weight')view.id=db.entries.find(e=>e.type==='weight'&&e.date===date)?.id
 render()
 if(view.type==='weight'&&(prev||view.id))return
 for(const name of ['km','min','value'])if(fields[name]!=null)$('input[name='+name+']').value=fields[name]
 if(fields.place)handle('place:'+fields.place,$('[data-do="place:'+fields.place+'"]'))
}
function entry(){
 const {type,date,id}=view,e=db.entries.find(v=>v.id===id)||{},water=type==='water',weight=type==='weight',walk=type==='walk'
 const target=enabledGoal(db,'water')?.target
 const info=water?banner(date===today()?'Today':fmt(date,'dm'),num(totals(db.entries,date).water)+' L','Daily goal',target?target+' L':'None')+`<div class="amounts">${[0.25,0.5,1].map(v=>btn('water:'+v,'+ '+v+' L')).join('')}</div>`+numeric('value','Amount (litres)',e.value??0.25):weight?numeric('value','Weight (kg)',e.value,0.1,false,1500)+note(id?'This Sunday already has a record. You are editing it.':'One reading per Sunday.'):`${walk?'<h3>Location</h3>'+tabs('place',{Outdoor:'Outdoor',Treadmill:'Treadmill'},e.place||'Outdoor')+'<input type="hidden" name="place" value="'+(e.place||'Outdoor')+'">'+numeric('km','Distance (km)',e.km):''}${numeric('min','Duration (minutes)',e.min,1,false,1440)}`
 const items=db.entries.filter(x=>x.date===date&&x.type===type)
 const previous=items.length&&!id?'<details class="logged"><summary>Already logged '+(date===today()?'today':'on this date')+'<small>'+summaryFor(type,items)+'</small></summary>'+records(items,false)+'</details>':''
 return `<form data-save="entry">${entryHead((id?'Edit ':'New ')+activities[type],date,weight?'sunday':'past')}${previous}<h2>${id?'Edit session':weight||water?'New reading':'New session'}</h2>${info}
 ${walk?'<details><summary>Read Strava screenshot</summary><p>Choose or paste the Strava activity screen showing Distance and Time. Check both values before saving. The image stays on this device and is discarded.</p><input type="file" id="photo" accept="image/*" aria-label="Activity photo"><div id="scan" role="status"></div></details>':''}
 ${submit(id?'Save changes':'Save new entry')}
 ${id?btn('delete','Delete entry','link danger center'):''}
 ${note(weight?'Saving clears the reminder for this Sunday.':'Saving keeps your day open.')}
 </form>`
}
function rangeName(p,a,b){
 if(p==='yearly')return a.slice(0,4)+(a.slice(0,4)===today().slice(0,4)?' · Year to date':'')
 if(p==='monthly')return fmt(a,'My')
 if(a===b)return fmt(a)
 return fmt(a,a.slice(0,4)===b.slice(0,4)?'dm':'dmy')+' – '+fmt(b)
}
function breakdown(v){
 return '<h3>Activity breakdown</h3>'+movement.map(k=>`<div class="split">${icon(k)}<span>${activities[k]}${k==='walk'?' · '+num(v.km)+' km':''}</span><b>${v.by[k]} min</b></div>`).join('')+note((v.active?+(v.min/v.active).toFixed(1):0)+' min per active day · '+v.active+(v.active===1?' day':' days')+' with activity')
}
let lastWeek=[]
function weekDetail(a,b){
 lastWeek=[a,b]
 const v=totals(db.entries,a,b)
 popup(`<h2>${rangeName('weekly',a,b)}</h2>${banner('Walk or Run',num(v.km)+' km','Total activity',v.min+' min')}${breakdown(v)}<h3>Daily logs</h3>${sequence(a,earlier(b,today())).map(d=>btn('day:'+d,fmt(d,'wdm')+' · '+totals(db.entries,d).min+' min '+icon('next'),'line')).join('')}${btn('close','Close','dark')}`)
}
function bars(data,unit,line=0){
 const max=Math.max(...data.map(v=>v.value||0),line,1),dense=data.length>12
 return `<div class="bars ${dense?'dense':data.length>7?'medium':''}">
 ${line?`<i style="bottom:calc(26px + ${line/max*126}px)"></i>`:''}
 ${data.map(({label,value,a,b},i)=>{
 const caption=value==null?'':num(value)
 return btn('bar:'+a+':'+b,`<span style="height:${value?Math.max(3,value/max*126):0}px">${data.length<=7&&caption?'<b>'+caption+'</b>':''}</span><small>${!dense||i%5===0||i===data.length-1?label:''}</small>`,'',rangeName('weekly',a,b)+' · '+(caption?caption+' '+unit:'No entry'),a>today())
 }).join('')}</div>`
}
function activityChart(data){
 const list=data.map(q=>({...q,...totals(db.entries,q.a,q.b)}))
 const max=(key,step)=>Math.max(step,Math.ceil(Math.max(...list.map(q=>q[key]))/step)*step)
 const mins=max('min',10),km=max('km',1)
 const axis=(value,cls)=>'<div class="axis '+cls+'"><b>'+num(value)+'</b><b>'+num(value/2)+'</b><b>0</b></div>'
 const bar=(x,m)=>'<i style="height:'+(x?Math.max(2,x/m*100):0)+'%"></i>'
 return '<div class="plot"><div class="keys"><b>Total activity (min)</b><b>Walk / Run (km)</b></div><div class="twins">'+axis(mins,'left')+list.map(q=>btn('bar:'+q.a+':'+q.b,bar(q.min,mins)+bar(q.km,km)+'<small>'+q.label+'</small>','',q.label+' · '+q.min+' min · '+num(q.km)+' km',q.a>today())).join('')+axis(km,'right')+'</div></div>'
}
function historyPage(){
 const {kind='activity',period:p='monthly',anchor:s=today()}=view
 const [a,b]=range(p,s),water=kind==='water',weight=kind==='weight',v=totals(db.entries,a,b)
 const title=water?'Water trend':weight?'Weight trend':'History'
 const head=heading(title,water||weight||stack.length>0)+tabs('period',weight?{monthly:'Monthly',yearly:'Yearly'}:{weekly:'Weekly',monthly:'Monthly',yearly:'Yearly'},p)+
 `<div class="range">${btn('shift:-1',icon('back'),'round','Previous period')}<strong>${rangeName(p,a,b)}</strong>${btn('shift:1',icon('next'),'round','Next period',b>=today())}</div>`
 if(weight)return head+weightTrend(a,b,p)
 const dates=buckets(p,s,water),goal=enabledGoal(db,'water')?.target
 const waterDays=Object.create(null)
 if(water)for(const e of db.entries)if(e.type==='water'&&inRange(e,a,b))waterDays[e.date]=round((waterDays[e.date]||0)+e.value)
 const data=dates.map(q=>{
  const value=water?avg(Object.keys(waterDays).filter(d=>d>=q.a&&d<=q.b).map(d=>waterDays[d])):totals(db.entries,q.a,q.b).min
  return {...q,value:q.a>today()?null:value}
 })
 if(water){
  const average=avg(Object.values(waterDays))
  return head+banner('Daily average',average?+average.toFixed(2)+' L':'—','Daily goal',goal?goal+' L':'None')+
  '<h3>'+(p==='yearly'?'Monthly averages':'Daily water intake')+' (L)</h3>'+bars(data,'L',goal)+note((goal?'Dashed line shows your daily goal. ':'')+'Averages use days with recorded water.')+row('day:'+today(),'water','Today’s log',fmt(today()),num(totals(db.entries,today()).water)+' L')+btn('quick','Add water','primary')
 }
 return head+`<div class="between"><b>Activity trends</b>${btn('day:'+today(),'Today’s log','link','Today’s log')}</div>`+banner('Walk or Run',num(v.km)+' km','Total activity',v.min+' min')+activityChart(data)+note(p==='weekly'?'Tap a day to see all entries.':p==='monthly'?'Tap a week to see its breakdown. Weeks start on Monday and stop at month end.':'Tap a month to see its weeks.')+breakdown(v)+`<div class="pair">${btn('trend:water','Water trend','blue')}${btn('trend:weight','Weight trend','green')}</div>`
}
function weightTrend(a,b,p){
 const data=readings(db).filter(e=>inRange(e,a,b)&&(e.id!=='baseline'||sunday(e.date)===e.date))
 const yearly=p==='yearly'
 const points=yearly?buckets(p,a).map(q=>({...q,value:avg(data.filter(e=>inRange(e,q.a,q.b)).map(e=>e.value))})):sequence(a,b).filter(d=>dt(d).getDay()===0).map(d=>({label:fmt(d,'dm'),a:d,b:d,value:data.find(e=>e.date===d)?.value}))
 const filled=points.filter(q=>q.value!=null),values=filled.map(q=>q.value)
 const lo=Math.min(...values)-0.3,hi=Math.max(...values)+0.3
 const x=i=>22+i*310/(points.length-1),y=n=>128-(n-lo)/(hi-lo)*97
 const svg=`<svg class="plot" viewBox="0 0 354 162" aria-label="Weight in kilograms">
 ${[32,80,128].map(y=>`<path d="M5 ${y}H350" stroke="#e2dde1"/>`).join('')}
 <polyline points="${points.map((q,i)=>q.value!=null?x(i)+','+y(q.value):'').join(' ')}" fill="none" stroke="#c43e0b" stroke-width="2.4"/>
 ${points.map(({label,value,a,b},i)=>`<g ${a<=today()?'data-do="bar:'+a+':'+b+'" tabindex="0" role="button" aria-label="'+label+' '+(value==null?'':value.toFixed(1)+' kg')+'"':''}><rect x="${x(i)-13}" y="4" width="26" height="158" fill="transparent"/>${value==null?'':`<circle cx="${x(i)}" cy="${y(value)}" r="4.4" fill="#c43e0b" stroke="white"/><text x="${x(i)}" y="${y(value)-10}" font-size="${yearly?10:12}">${value.toFixed(1)}</text>`}<text x="${x(i)}" y="151" font-size="11">${label}</text></g>`).join('')}</svg>`
 return (data.length?banner((yearly?'Avg · ':'First · ')+filled[0].label,values[0].toFixed(1)+' kg',(yearly?'Avg · ':'Latest · ')+filled.at(-1).label,values.at(-1).toFixed(1)+' kg')+'<h3>'+(yearly?'Monthly averages':'Sunday weigh-ins')+' (kg)</h3>'+svg+note('Average of recorded weigh-ins · '+avg(data.map(e=>e.value)).toFixed(1)+' kg')+data.slice().reverse().map(e=>row(e.id==='baseline'?'profile':'edit:'+e.id,'weight',fmt(e.date,'wdmy'),e.id==='baseline'?'Starting weight':'',e.value+' kg')).join(''):emptyMsg('No Sunday weigh-ins for this period.'))+btn('weigh','Sunday weigh-in · '+fmt(sunday(today()),'dm'),'primary')
}
const unitName=g=>g.type==='water'?'L':g.type==='weight'?'kg':g.unit
function goalLabel(g){
 return (g.period==='custom'?rangeName('custom',g.a,g.b):periods[g.period])+(g.place?' · '+(g.place==='Both'?'Outdoor + Treadmill':g.place):'')
}
function goalCard(g){
 if(g.type==='weight')return row('timeline:'+g.id,'weight','Weight goal','Target · '+fmt(g.b),g.target+' kg')
 const r=goalResult(db,g,today()),unit=unitName(g),scheduled=r.a>today()
 return btn('goal:'+g.id,`<span class="between"><strong>${activities[g.type]}</strong><b>${num(r.value)} / ${num(g.target)} ${unit}</b></span><small>${safe(goalLabel(g))}</small><progress max="100" value="${r.percent}"></progress><span class="between"><span>${scheduled?'Scheduled':r.met?'Achieved':num(r.remaining)+' '+unit+' left'}</span><span>Edit</span></span>`,'goalCard '+g.type)
}
function goals(){
 const current=db.goals.filter(g=>!g.off&&(g.period!=='custom'||g.b>=today())).sort((a,b)=>kinds.indexOf(a.type)-kinds.indexOf(b.type))
 return heading('Goals',false)+btn('newGoal',icon('add')+' Add new goal','primary')+(current.length?current.map(goalCard).join(''):emptyMsg('Set a daily, weekly, monthly, yearly or ad hoc goal. You can set several for the same activity.'))+row('past','history','Goal history','Past periods and inactive goals')
}
function past(){
 const items=[]
 for(const g of db.goals){
  if(g.type==='weight'){
   if(g.off)items.push([g.off,row('timeline:'+g.id,'weight','Weight goal',fmt(g.b)+' · Inactive',g.target+' kg')])
   continue
  }
  let d=g.off||today(),count=0
  if(g.period!=='custom'&&!g.off)d=shift(goalRange(g,d)[0],-1)
  if(g.period==='custom'&&g.b>=today()&&!g.off)continue
  while(d>=g.created||g.period==='custom'){
   const r=goalResult(db,g,d),u=unitName(g)
   items.push([r.b,row('goal:'+g.id,g.type,activities[g.type]+' · '+(g.off&&count===0?'Inactive':r.met?'Achieved':'Ended'),rangeName(g.period,r.a,r.b)+(g.place?' · '+g.place:''),num(r.value)+' / '+g.target+' '+u)])
   if(g.period==='custom'||++count>=(view.limit||30))break
   d=shift(r.a,-1)
  }
 }
 const limit=view.limit||30
 return heading('Goal history')+note('Previous periods and archived goals. Select a goal to review its settings.')+(items.sort((a,b)=>b[0].localeCompare(a[0])).map(x=>x[1]).join('')||emptyMsg('No ended periods yet.'))+(items.length>=limit?btn('more','Show older periods','outline'):'')
}
function goalForm(){
 const g=db.goals.find(g=>g.id===view.id),type=view.type||g?.type
 if(!type)return heading('New goal')+note('Choose one activity.')+kinds.map(k=>row('newType:'+k,k,activities[k],k==='walk'?'Distance or minutes':k==='weight'?'Target Sunday · Kilograms':k==='water'?'Daily · Litres':'Minutes')).join('')
 const weight=type==='weight',water=type==='water',walk=type==='walk',last=readings(db).at(-1)
 const unit=g?.unit||(walk?'km':'min'),period=g?.period||'daily'
 const top=heading(g?'Goal details':'New goal')+'<h2>'+activities[type]+'</h2>'
 if(weight&&!last&&!g)return top+note('Record a starting weight or Sunday weigh-in first.')+btn('weigh','Record Sunday weight','dark')
 let fields
 if(weight){
  const start=g?.a||last.date
  fields=banner('Baseline weight',(g?.base||last.value)+' kg','Recorded',fmt(start))+numeric('target','Target weight (kg)',g?.target,0.1,false,1500)+dates(g?.b||shift(sunday(today()),28),'b','Target Sunday','target')
 }else if(water)fields=numeric('target','Daily target (litres)',g?.target)+note('Starts fresh every day.')
 else fields=choose('period','Goal period',periods,period)+`<div id="custom" ${period==='custom'?'':'hidden'}>${dates(g?.a||today(),'a','Start date','free')}${dates(g?.b||shift(today(),29),'b','End date','free')}</div>`+(walk?'<h3>Location</h3>'+tabs('place',{Outdoor:'Outdoor',Treadmill:'Treadmill',Both:'Both'},g?.place||'Both')+`<input name="place" type="hidden" value="${g?.place||'Both'}"><h3>Measurement</h3>`+tabs('unit',{km:'Distance',min:'Duration'},unit)+`<input type="hidden" name="unit" value="${unit}">`:'')+`<div id="goalNumber">${numeric('target',unit==='km'?'Target (km)':'Target (minutes)',g?.target,unit==='km'?0.1:1)}</div>`
 return top+`<form data-save="goal">${fields}${submit(g?.off?'Reactivate goal':'Save goal')}${g&&!g.off?btn('deactivate','Deactivate goal','link center danger'):''}</form>`
}
function timeline(){
 const g=db.goals.find(g=>g.id===view.id),pts=[{date:g.a,value:g.base},...readings(db).filter(e=>e.date>g.a&&e.date<=(g.off||today()))]
 const cur=pts.at(-1),end=later(g.b,cur.date),total=days(g.a,end)
 const lo=Math.min(g.target,...pts.map(e=>e.value))-.5,hi=Math.max(g.target,...pts.map(e=>e.value))+.5
 const x=d=>30+288*days(g.a,d)/total,y=w=>207-160*(w-lo)/(hi-lo)
 const met=g.base>g.target?cur.value<=g.target:g.base<g.target?cur.value>=g.target:cur.value===g.target
 const left=days(cur.date,g.b),same=Math.abs(x(cur.date)-x(g.b))<85
 return heading('Weight goal')+`<div class="triplet">${[['Starting',g.base,g.a],['Current',cur.value,cur.date],['Target',g.target,g.b]].map(([l,v,d])=>`<div>${l}<strong>${v} kg</strong><small>(${fmt(d)})</small></div>`).join('')}</div>
 <svg class="plot" viewBox="0 0 354 266">
 ${[0,1,2,3,4].map(i=>`<text x="13" y="${211-i*40}" font-size="10">${(lo+i*(hi-lo)/4).toFixed(1)}</text><path d="M30 ${207-i*40}H320" stroke="#e7e3e6"/>`).join('')}
 <path d="M30 ${y(g.target)}H${x(g.b)}" stroke="#086955" stroke-width="3"/>
 <polyline points="${pts.map(e=>x(e.date)+','+y(e.value)).join(' ')}" stroke="#1773b8" stroke-width="3" fill="none"/>
 ${pts.map(e=>`<circle cx="${x(e.date)}" cy="${y(e.value)}" r="3" fill="#1773b8"/>`).join('')}
 ${[[cur.date,'Current','#c43e0b'],[g.b,'Target','#086955']].map(([d,l,c],i)=>`<g fill="${c}"><path d="M${x(d)} 40V216" stroke="${c}" stroke-width="1.7" stroke-dasharray="4 4"/><text x="${x(d)}" y="${same&&i?30:14}">${l}</text><text x="${x(d)}" y="${same&&i?252:232}">${fmt(d,'dm')}</text></g>`).join('')}
 </svg><div class="center"><strong>${g.off?'Inactive':met?'Target reached':today()>g.b?'Target date passed':left+' days from last reading to target'}</strong>${note('Total goal duration · '+days(g.a,g.b)+' days')}</div>${btn('goal:'+g.id,g.off?'Review weight goal':'Edit weight goal','green wide')}`
}
function settings(){
 return heading('Settings',false,installButton())+row('profile','user','Profile',db.profile.name)+row('security','lock','App password','Set, change or turn off',lock?'On':'Off')+'<h2>Reminders</h2>'+['daily','weight'].map(k=>{
 const r=db.reminders[k]
 return row('reminder:'+k,'bell',k==='daily'?'Daily tracking':'Sunday weight',r.mode==='delay'?'Snooze for '+r.delay+' min':(r.mode==='same'?'Same day · ':'Next day · ')+timeLabel(r.until),r.enabled?timeLabel(r.time):'Off')
 }).join('')+row('pending','clock','Pending updates','Review all reminders',String(due(db).length))+'<h2>Manage data</h2>'+row('export','file','Export Excel report','Readable activity, water, weight and goal data')+row('backup','history','Back up records',lock?'Encrypted with your current password':'Private JSON file · No password')+row('restore','add','Restore from backup','Replace local records and settings')+note('Records stay in this browser. Keep a private backup before moving devices or clearing storage.')+`<p class="center" id="offline"></p>${lock?btn('lock','Lock now','outline'):''}<p class="center">Well365 · 1.1.0</p>`
}
function reminder(){
 const r=db.reminders[view.kind]
 return heading(view.kind==='weight'?'Sunday weight':'Daily tracking')+`<form data-save="reminder"><label class="switch">Enable reminder<input name="enabled" type="checkbox" ${r.enabled?'checked':''}></label>${field('time','Reminder time',r.time,'time','required')}${choose('mode','Snooze preference',{delay:'After a duration',same:'Same day at a set time',next:'Next day at a set time'},r.mode)}<div id="delay" ${r.mode==='delay'?'':'hidden'}>${numeric('delay','Delay (minutes)',r.delay,1,false,10080)}</div><div id="until" ${r.mode==='delay'?'hidden':''}>${field('until','Snooze until',r.until,'time')}</div>${note('Reminders appear in Well365 while it is open or when you return. If a same-day time has passed, the next occurrence is used.')}${submit('Save preferences')}</form>`
}
function pending(){
 const list=due(db)
 return heading('Pending updates')+(list.length?`<h3>${list.length} pending</h3>${list.slice(0,view.limit||30).map(({id,k,d})=>`<section class="pendingRow"><strong>${k==='weight'?'Sunday weight':'Daily tracking'}</strong>${note(fmt(d,'wdmy'))}<div class="pair">${btn(k==='weight'?'weigh:'+d:'day:'+d,k==='weight'?'Record weight':'Review entries','dark')}${btn('snooze:'+id,'Snooze','outline')}</div></section>`).join('')}${list.length>(view.limit||30)?btn('more','Show more','outline'):''}${list.length>1?btn('snooze:all','Snooze all','primary'):''}`:emptyMsg('You’re all caught up.'))
}
function remind(auto=false){
 if(!db||busy&&!auto)return
 const list=due(db),ids=list.map(e=>e.id).join()
 if(ids===alertIds&&!auto)return
 if(view.page==='home'&&!modal.open){
  alertIds=ids;refresh()
  if(list.length)popup(`<h2>${list.length} pending ${list.length===1?'update':'updates'}</h2>${note('Review your activity and Sunday weigh-ins in one place.')}${btn('pending','Review updates','primary')}${btn('close','Later','link center')}`)
 }else if(view.page==='pending'&&!modal.open){alertIds=ids;refresh()}
}
function offlineLabel(){
 const label=$('#offline')
 if(label)label.textContent=offline?'Ready offline · Saved on this device':('serviceWorker' in navigator?'Preparing offline access…':'Use HTTPS for offline access.')
}
async function newSecurity(f){
 check(f.pass.length>=8,'Use at least 8 characters.')
 check(f.pass===f.again,'Passwords do not match.')
 return secret(f.pass)
}
async function verify(pass){
 try{await unpack(snapshot,pass)}catch{throw Error('Incorrect password. Try again.')}
}
function getProfile(f){
 check(f.name.trim(),'Please enter your name.')
 return {name:f.name.trim(),height:+f.height,weight:f.weight?+f.weight:null}
}
function amount(n,whole=false){
 check(positive(+n)&&round(+n)>0,'Enter an amount greater than zero.')
 check(!whole||Number.isInteger(+n),'Use whole minutes.')
 return round(+n)
}
function goalFrom(f){
 const prior=db.goals.find(g=>g.id===view.id),type=view.type||prior.type
 const g={id:prior?.id||uid(),created:prior?.created||today(),type,target:amount(f.target)}
 if(type==='weight'){
  const w=readings(db).at(-1)
  check(f.b>today()&&sunday(f.b)===f.b,'Choose a future Sunday.')
  return {...g,a:prior?.a||w.date,base:prior?.base||w.value,b:f.b}
 }
 if(type==='water')return {...g,unit:'value',period:'daily'}
 g.period=f.period;g.unit=f.unit||'min'
 if(g.unit==='min')amount(f.target,true)
 if(f.place)g.place=f.place
 if(f.period==='custom'){check(f.a<=f.b,'End date must be on or after the start date.');g.a=f.a;g.b=f.b}
 return g
}
let restoreText=''
async function save(form){
 const f=Object.fromEntries(new FormData(form))
 switch(form.dataset.save){
 case 'setup':{
  const profile=getProfile(f)
  const next=f.protect?await newSecurity(f):null
  await commit(()=>{},next,empty(profile));launch();break
 }
 case 'unlock':{
  const opened=await unpack(snapshot,f.current)
  db=opened.db;lock=opened.lock;launch();break
 }
 case 'profile':{
  const profile=getProfile(f)
  await commit(next=>{next.profile=profile});back();toast('Profile saved');break
 }
 case 'password':{
  if(lock)await verify(f.current)
  const next=view.mode==='off'?null:await newSecurity(f)
  await commit(()=>{},next);back();toast(next?'Password saved':'Password removed');break
 }
 case 'entry':{
  const type=view.type,e={id:view.id||uid(),date:f.date,type}
  check(e.date<=today(),'Choose today or an earlier day.')
  if(type==='weight'||type==='water')e.value=amount(f.value)
  else e.min=amount(f.min,true)
  if(type==='walk'){e.km=amount(f.km);e.place=f.place}
  await commit(next=>saveEntry(next,e))
  finishEntry(e.date,e.id);toast(type==='weight'?'Weight saved · '+fmt(e.date):'Entry saved');break
 }
 case 'goal':{
  const g=goalFrom(f)
  await commit(next=>{
   if(['water','weight'].includes(g.type))check(!next.goals.some(x=>x.id!==g.id&&!x.off&&x.type===g.type),'Edit the existing '+activities[g.type]+' goal first.')
   const i=next.goals.findIndex(x=>x.id===g.id)
   if(i===-1)next.goals.push(g)
   else next.goals[i]=g
  })
  while(stack.at(-1)?.page==='goal')stack.pop()
  if(stack.at(-1)?.page==='past')reset('goals')
  else back()
  toast('Goal saved');break
 }
 case 'reminder':{
  const k=view.kind,r=db.reminders[k]
  const next={enabled:!!f.enabled,time:f.time,mode:f.mode,delay:f.mode==='delay'?amount(f.delay,true):r.delay,until:f.mode==='delay'?r.until:f.until,from:!r.enabled&&f.enabled?today():r.from}
  check(timeOK(next.until),'Choose a snooze time.')
  check(next.mode!=='same'||next.until>next.time,'Choose a time later than the reminder or select Next day.')
  await commit(v=>{v.reminders[k]=next});back();toast('Preferences saved');break
 }
 case 'restore':{
  if(lock)await verify(f.current)
  const source=await unpack(restoreText,f.backupPass)
  await commit(()=>{},source.lock,source.db)
  restoreText='';closeModal();launch();toast('Backup restored');break
 }
 }
}
function confirmAction(title,body,cmd,yes){
 popup('<h2>'+title+'</h2>'+note(body)+btn(cmd,yes,'primary')+btn('close','Cancel','link center'))
}
function stepField(field,dir){
 const increment=+field.dataset.step
 const result=round((Number(field.value)||0)+dir*increment)
 if(result>=Number(field.min)&&result<=Number(field.max))field.value=num(result)
 field.dispatchEvent(new Event('input',{bubbles:true}))
}
async function handle(cmd,el){
 const [op,arg,arg2]=cmd.split(':')
 if(op==='day'&&modal.open&&view.page==='history')view.weekPopup=[...lastWeek]
 if(modal.open&&!['picker','date','close','doDelete','doDeactivate','doExport','doBackup','restore'].includes(op))closeModal()
 switch(op){
 case 'close':closeModal();break
 case 'back':back();break
 case 'nav':
  if(arg==='add'){
   if(view.page!=='add'&&view.page!=='entry')go('add',{date:view.page==='day'?view.date:today()})
   else if(view.page==='entry'){
    const date=view.date
    if(stack.at(-1)?.page==='add'){stack.at(-1).date=date;back()}
    else{view={page:'add',date};render()}
   }
  }else reset(arg)
  break
 case 'month':view.month=shift(view.month||today(),+arg,'month');refresh();break
 case 'monthly':go('history',{period:'monthly',anchor:earlier(view.month||today(),today())});break
 case 'day':go('day',{date:arg,tab:view.page==='history'?'history':'home'});break
 case 'add':go('add',{date:view.date,viaDay:true});break
 case 'moveDay':changeEntryDate(shift(view.date,+arg));break
 case 'log':
  if(stack.at(-1)?.page==='day'&&stack.at(-1).date===view.date)back()
  else go('day',{date:view.date,tab:'add'})
  break
 case 'expand':{
  const panel=el.closest('.option').querySelector('.saved')
  panel.hidden=!panel.hidden
  el.setAttribute('aria-expanded',String(!panel.hidden))
  view.expanded=panel.hidden?null:arg
  break
 }
 case 'type':formEntry(arg,view.date);break
 case 'quick':formEntry('water',today());break
 case 'weigh':formEntry('weight',arg||today());break
 case 'edit':{
  const e=db.entries.find(v=>v.id===arg);formEntry(e.type,e.date,e.id);break
 }
 case 'complete':{
  const d=view.date
  await commit(v=>{
   if(v.closed.includes(d))v.closed=v.closed.filter(x=>x!==d)
   else v.closed.push(d)
   delete v.snoozes['daily:'+d]
  })
  view.expanded="all";render();toast(db.closed.includes(d)?'Day completed':'Day reopened');break
 }
 case 'delete':confirmAction('Delete this entry?','Your totals and goals will update.','doDelete','Delete entry');break
 case 'doDelete':
  check(!db.closed.includes(view.date),'Reopen the day first.');await commit(v=>{v.entries=v.entries.filter(e=>e.id!==view.id)})
  closeModal();finishEntry();toast('Entry deleted');break
 case 'step':stepField(el.parentNode.querySelector('input'),+arg);break
 case 'water':$('input[name=value]').value=arg;break
 case 'place':case 'unit':{
  const control=$('input[name='+op+']')
  if(control.value===arg)break
  if(op==='unit'){
   view.values??={}
   view.values[control.value]=$('input[name=target]').value
   $('#goalNumber').innerHTML=numeric('target',arg==='km'?'Target (km)':'Target (minutes)',view.values[arg],arg==='km'?0.1:1)
  }
  control.value=arg
  for(const b of el.parentNode.children)b.classList.toggle('on',b===el)
  break
 }
 case 'pick':{
  const selected=$('input[name='+arg+']').value
  pickState={name:arg,mode:arg2,selected,month:selected};picker();break
 }
 case 'picker':pickState.month=shift(pickState.month,+arg,'month');picker();break
 case 'date':{
  closeModal()
  const n=pickState.name,input=$('input[name='+n+']')
  if(n==='date')changeEntryDate(arg)
  else{input.value=arg;input.nextElementSibling.innerHTML=fmt(arg,'wdmy')+icon('calendar')}
  break
 }
 case 'trend':go('history',{kind:arg,period:arg==='weight'&&view.period!=='yearly'?'monthly':view.period||(view.page==='home'?'weekly':'monthly'),anchor:view.anchor||today()});break
 case 'period':view.period=arg;render();break
 case 'shift':{
  const p=view.period||'monthly',at=view.anchor||today()
  view.anchor=earlier(today(),p==='weekly'?shift(at,+arg*7):shift(at,+arg,p==='monthly'?'month':'year'))
  render();break
 }
 case 'bar':
  if(arg===arg2&&(view.period==='weekly'||['water','weight'].includes(view.kind)))go('day',{date:arg,tab:'history'})
  else if(view.period==='yearly')go('history',{period:'monthly',kind:view.kind,anchor:arg,drilled:true})
  else weekDetail(arg,arg2)
  break
 case 'newGoal':go('goal');break
 case 'newType':{
  const g=['water','weight'].includes(arg)&&enabledGoal(db,arg)
  go('goal',{type:arg,id:g?.id});if(g)toast('Editing the existing '+activities[arg]+' goal.');break
 }
 case 'goal':go('goal',{id:arg});break
 case 'timeline':go('timeline',{id:arg});break
 case 'past':case 'profile':case 'security':case 'pending':go(op);break
 case 'more':view.limit=(view.limit||30)+30;refresh();break
 case 'deactivate':confirmAction('Deactivate goal?','The goal will move to Goal history. Your entries stay in place.','doDeactivate','Deactivate');break
 case 'doDeactivate':await commit(v=>{v.goals.find(g=>g.id===view.id).off=today()});reset('goals');toast('Goal deactivated');break
 case 'reminder':go('reminder',{kind:arg});break
 case 'snooze':{
  const list=due(db).filter(item=>arg==='all'||item.id===arg+':'+arg2)
  await commit(v=>list.forEach(item=>v.snoozes[item.id]=snoozeTime(v.reminders[item.k])))
  refresh();toast('Reminder snoozed');break
 }
 case 'password':go('password',{mode:arg});break
 case 'lock':boot();break
 case 'forgot':popup('<h2>Password help</h2>'+note('There is no password reset for encrypted records. You can replace them with a backup if you know its password. Your current data will be replaced only after confirmation.')+btn('restore','Choose a backup','outline')+btn('close','Close','dark'));break
 case 'backup':confirmAction('Back up records',lock?'This backup uses your current password. Keep it to restore the file.':'This backup contains private records without encryption. Keep it secure.','doBackup','Download backup');break
 case 'doBackup':closeModal();download('Well365-'+today()+'.json','application/json',snapshot);break
 case 'export':confirmAction('Export Excel report','This readable report includes your health records without password protection. Use a JSON backup to transfer records.','doExport','Download Excel');break
 case 'doExport':closeModal();download('Well365-'+today()+'.xlsx','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',workbook(db));break
 case 'restore':closeModal();$('#restore').click();break
 case 'install':await installApp();break
 }
}
async function exclusive(fn){
 if(busy)return
 busy=true
 try{await fn()}catch(e){
  if(modal.open){
   modal.querySelector('.error')?.remove()
   const err=document.createElement('p');err.className='danger error';err.textContent=e.message;modal.prepend(err)
  }else error(e)
 }finally{busy=false}
}
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-do]')
 if(el&&!el.disabled)exclusive(()=>handle(el.dataset.do,el))
})
document.addEventListener('submit',e=>{e.preventDefault();exclusive(()=>save(e.target))})
document.addEventListener('keydown',e=>{
 if(e.target.dataset.step&&['ArrowDown','ArrowUp'].includes(e.key)){
  e.preventDefault();stepField(e.target,e.key==='ArrowUp'?1:-1)
 }
 if(e.target.matches('g[data-do]')&&['Enter',' '].includes(e.key)){e.preventDefault();exclusive(()=>handle(e.target.dataset.do,e.target))}
})
async function photo(file){
 const target=$('#scan')
 if(!target||!file)return
 target.closest('details').open=true
 const token=target.scanId=Symbol()
 const current=()=>target.isConnected&&target.scanId===token
 const status=t=>{if(current())target.textContent=t}
 status('Reading on this device…')
 try{
  const {km,times}=await scan(file,status)
  if(!current())return
  if(!km&&!times.length)return status('No clear distance or time. Please enter both manually.')
  status((km?km+' km detected. ':'Distance unclear. Enter it manually. ')+(times.length>1?'Choose the workout time.':times.length?'Check the time before applying.':'Enter the time manually.'))
  for(const seconds of times.length?times:[0]){
   const exact=[Math.floor(seconds/3600)+'h',Math.floor(seconds/60)%60+'m',seconds%60+'s'].filter(x=>parseInt(x)>0).join(' ')
   const button=document.createElement('button')
   button.type='button'
   button.className='link'
   button.style.display='block'
   button.textContent=seconds?'Use '+exact+' → '+photoMinutes(seconds)+' min':'Use '+km+' km'
   button.onclick=()=>{
    if(!current())return
    if(km)$('input[name=km]').value=km
    if(seconds)$('input[name=min]').value=photoMinutes(seconds)
    status((seconds?exact+' entered as '+photoMinutes(seconds)+' min. ':'')+'Review both fields before saving.')
   }
   target.append(button)
  }
 }catch{status('Could not read this photo. Please enter the values manually.')}
}
document.addEventListener('paste',e=>{const file=e.clipboardData.files[0];if(file&&$('#scan')){e.preventDefault();photo(file)}})
document.addEventListener('change',async e=>{
 const f=e.target
 if(f.name==='period')$('#custom').hidden=f.value!=='custom'
 if(f.name==='mode'){$('#delay').hidden=f.value!=='delay';$('#until').hidden=f.value==='delay'}
 if(f.name==='protect'){app.classList.toggle('protected',f.checked);$('#passwords').innerHTML=f.checked?newPass():''}
 if(f.id==='photo'&&f.files[0]){photo(f.files[0]);f.value=''}
 if(f.id==='restore'&&f.files[0]){
  try{
   const file=f.files[0];f.value=''
   check(file.size<16000000,'Select a valid Well365 backup.')
   restoreText=await file.text()
   const obj=JSON.parse(restoreText)
   check(obj.well365===1)
   if(!obj.cipher)validate(obj.plain)
   popup(`<h2>Restore backup?</h2>${note('This replaces all local records and settings. The restored file’s password setting applies. Back up your current data first.')}<form data-save="restore">${lock?password('current','Current device password'):''}${obj.cipher?password('backupPass','Backup password'):note('This backup has no password protection.')}${submit('Replace records')+btn('close','Cancel','link center')}</form>`)
  }catch{toast('Invalid backup. Choose a Well365 JSON file.')}
 }
})
window.addEventListener('storage',e=>{if(e.key===storageKey||e.key===null){stale=true;location.reload()}})
window.addEventListener('beforeinstallprompt',e=>{
 e.preventDefault();installEvent=e
 if(modal.open&&modal.querySelector('h2')?.textContent==='Install Well365'){
  modal.innerHTML='<h2>Install Well365</h2>'+btn('install','Install now','primary')+btn('close','Later','link center')
 }
})
window.addEventListener('appinstalled',()=>{
 installed=true;installEvent=null
 document.querySelectorAll('.installBtn').forEach(el=>el.remove())
 toast('Well365 installed')
})
function tick(){
 if(!db||busy||document.hidden)return
 if(screenDate!==today()&&!modal.open&&!$('form')){if(view.page==='home')view.month=null;refresh()}
 remind()
}
setInterval(tick,15000)
document.addEventListener('visibilitychange',tick)
window.addEventListener('pageshow',e=>{if(e.persisted)boot()})
if(!history.state?.well)history.pushState({well:true},'')
window.addEventListener('popstate',()=>{
 if(stack.length||modal.open||db&&view.page!=='home'){
  history.pushState({well:true},'')
  if(!busy)back()
 }
})
if('serviceWorker' in navigator){
 navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{offline=true;offlineLabel()}).catch(()=>{if($('#offline'))$('#offline').textContent='Offline setup failed. Reconnect and reload.'})
}
boot()
offlineLabel()
